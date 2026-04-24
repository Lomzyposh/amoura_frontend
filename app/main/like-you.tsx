import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  Pressable,
  FlatList,
  RefreshControl,
  Modal,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useLikes, DeckUser } from "@/contexts/LikesContext";
import { usePremium } from "@/contexts/PremiumContext";
import { useRouter } from "expo-router";
import { API_URL } from "@/utils/apiUrl";
import { BlurView } from "expo-blur";

const API_BASE = (API_URL || "http://localhost:5000").replace(/\/+$/, "");
const { width } = Dimensions.get("window");
const CARD_W = (width - 14 * 2 - 12) / 2;

function mainPhoto(u: DeckUser) {
  const p = (u.photos || [])
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0];
  if (!p?.url)
    return "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg";
  if (p.url.startsWith("http://") || p.url.startsWith("https://")) return p.url;
  const path = p.url.startsWith("/") ? p.url : `/${p.url}`;
  return `${API_BASE}${path}`;
}

function ageLabel(a?: number) {
  if (a === null || a === undefined) return "—";
  const v = Number(a);
  return Number.isFinite(v) ? String(v) : "—";
}

type TabKey = "incoming" | "outgoing";

export default function LikeYouScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isPremium, hasFeature } = usePremium();
  const canSeeLikes = hasFeature("see_likes");

  const {
    incoming,
    outgoing,
    loadingIncoming,
    loadingOutgoing,
    errorIncoming,
    errorOutgoing,
    refreshIncoming,
    refreshOutgoing,
    likeBack,
    passUser,
    superLikeUser,
  } = useLikes();

  const [tab, setTab] = useState<TabKey>("incoming");
  const [selected, setSelected] = useState<DeckUser | null>(null);
  const [busyId, setBusyId] = useState<string>("");

  const list = tab === "incoming" ? incoming : outgoing;
  const loading = tab === "incoming" ? loadingIncoming : loadingOutgoing;
  const error = tab === "incoming" ? errorIncoming : errorOutgoing;

  useEffect(() => {
    refreshIncoming();
    refreshOutgoing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onRefresh = () =>
    tab === "incoming" ? refreshIncoming() : refreshOutgoing();

  const headerCount = useMemo(() => ({
    a: incoming.length,
    b: outgoing.length,
  }), [incoming.length, outgoing.length]);

  const doLikeBack = async (userId: string) => {
    if (busyId) return;
    setBusyId(userId);
    try { await likeBack(userId); } finally { setBusyId(""); }
  };
  const doSuperLike = async (userId: string) => {
    if (busyId) return;
    setBusyId(userId);
    try { await superLikeUser(userId); } finally { setBusyId(""); }
  };
  const doPass = async (userId: string) => {
    if (busyId) return;
    setBusyId(userId);
    try { await passUser(userId); } finally { setBusyId(""); }
  };

  // ── Card renderer ────────────────────────────────────────────────────────
  const renderCard = ({ item, index }: { item: DeckUser; index: number }) => {
    const isIncoming = tab === "incoming";
    const isBusy = busyId === item._id;

    // For free users on "Liked You" tab: blur all cards except first 3
    const shouldBlur = !canSeeLikes && isIncoming && index >= 3;

    return (
      <Pressable
        style={styles.cardWrap}
        onPress={() => !shouldBlur && setSelected(item)}
      >
        <View style={styles.card}>
          <Image source={{ uri: mainPhoto(item) }} style={styles.cardImg} />

          {/* Blur overlay for free users */}
          {shouldBlur && (
            <View style={styles.blurOverlay}>
              <LinearGradient
                colors={["rgba(7,10,23,0.4)", "rgba(7,10,23,0.85)"]}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.blurLockWrap}>
                <Pressable
                  style={styles.blurLockBtn}
                  onPress={() => router.push("/premium/upgrade" as any)}
                >
                  <LinearGradient
                    colors={["#EC4899", "#A855F7"]}
                    style={styles.blurLockGrad}
                  >
                    <Ionicons name="diamond" size={14} color="#fff" />
                    <Text style={styles.blurLockText}>Unlock</Text>
                  </LinearGradient>
                </Pressable>
              </View>
            </View>
          )}

          <LinearGradient
            colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.10)", "rgba(0,0,0,0.55)", "rgba(0,0,0,0.88)"]}
            locations={[0, 0.45, 0.75, 1]}
            style={styles.cardGrad}
          />

          {!!item.isVerified && (
            <View style={styles.verifiedPill}>
              <Ionicons name="checkmark-circle" size={14} color="#EAD0F7" />
              <Text style={styles.verifiedText}>Verified</Text>
            </View>
          )}

          <View style={styles.cardFooter}>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                {shouldBlur ? "Premium" : (item.name ?? "Someone")}
              </Text>
              <Text style={styles.age}>
                {shouldBlur ? "🔒" : ageLabel(item.age)}
              </Text>
            </View>

            {!shouldBlur && (
              <Text style={styles.bio} numberOfLines={2}>
                {item.bio ?? " "}
              </Text>
            )}

            <View style={styles.actionsRow}>
              {!shouldBlur && (
                <Pressable
                  disabled={isBusy}
                  onPress={() => doPass(item._id)}
                  style={[styles.actionBtn, styles.passBtn]}
                >
                  <Ionicons name="close" size={16} color="#fff" />
                  <Text style={styles.actionText}>Pass</Text>
                </Pressable>
              )}

              {isIncoming && !shouldBlur ? (
                <>
                  <Pressable
                    disabled={isBusy}
                    onPress={() => doLikeBack(item._id)}
                    style={[styles.actionBtn, styles.likeBtn]}
                  >
                    <Ionicons name="heart" size={16} color="#fff" />
                    <Text style={styles.actionText}>{isBusy ? "..." : "Like back"}</Text>
                  </Pressable>
                  <Pressable
                    disabled={isBusy}
                    onPress={() => doSuperLike(item._id)}
                    style={[styles.actionBtn, styles.superLikeBtn]}
                  >
                    <Ionicons name="flash" size={16} color="#fff" />
                    <Text style={styles.actionText}>Super</Text>
                  </Pressable>
                </>
              ) : !shouldBlur ? (
                <View style={styles.waitingPill}>
                  <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.8)" />
                  <Text style={styles.waitingText}>Waiting</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  // ── Premium upsell at bottom of the grid (for free users) ────────────────
  const ListFooter = () => {
    if (canSeeLikes || tab !== "incoming" || incoming.length < 3) return null;
    return (
      <Pressable
        style={styles.upsellCard}
        onPress={() => router.push("/premium/upgrade" as any)}
      >
        <LinearGradient
          colors={["rgba(236,72,153,0.14)", "rgba(168,85,247,0.10)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.upsellGrad}
        >
          <LinearGradient colors={["#EC4899", "#A855F7"]} style={styles.upsellIconBg}>
            <Ionicons name="diamond" size={22} color="#fff" />
          </LinearGradient>
          <Text style={styles.upsellTitle}>
            +{Math.max(0, incoming.length - 3)} more people liked you
          </Text>
          <Text style={styles.upsellSub}>
            Upgrade to Premium to see everyone who liked you
          </Text>
          <LinearGradient
            colors={["#EC4899", "#A855F7"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.upsellBtn}
          >
            <Ionicons name="diamond" size={14} color="#fff" />
            <Text style={styles.upsellBtnText}>Unlock All Likes</Text>
          </LinearGradient>
        </LinearGradient>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: 10 }]}>
        <View>
          <Text style={styles.brand}>Amoura</Text>
          <Text style={styles.sub}>Likes & sparks around you</Text>
        </View>
        {/* Premium badge if free user */}
        {!isPremium && (
          <Pressable
            style={styles.premiumHeaderBtn}
            onPress={() => router.push("/premium/upgrade" as any)}
          >
            <LinearGradient colors={["#EC4899", "#A855F7"]} style={styles.premiumHeaderGrad}>
              <Ionicons name="diamond" size={12} color="#fff" />
              <Text style={styles.premiumHeaderText}>Get Premium</Text>
            </LinearGradient>
          </Pressable>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabsWrap}>
        <Pressable
          onPress={() => setTab("incoming")}
          style={[styles.tab, tab === "incoming" && styles.tabActive]}
        >
          <Text style={[styles.tabText, tab === "incoming" && styles.tabTextActive]}>
            Liked You
          </Text>
          <View style={styles.countPill}>
            <Text style={styles.countText}>{headerCount.a}</Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => setTab("outgoing")}
          style={[styles.tab, tab === "outgoing" && styles.tabActive]}
        >
          <Text style={[styles.tabText, tab === "outgoing" && styles.tabTextActive]}>
            Your Likes
          </Text>
          <View style={styles.countPill}>
            <Text style={styles.countText}>{headerCount.b}</Text>
          </View>
        </Pressable>
      </View>

      {/* Free user — "Liked You" notice */}
      {!canSeeLikes && tab === "incoming" && incoming.length > 0 && (
        <Pressable
          style={styles.seeLikesBanner}
          onPress={() => router.push("/premium/upgrade" as any)}
        >
          <Ionicons name="eye-off-outline" size={16} color="#EC4899" />
          <Text style={styles.seeLikesText}>
            You can see <Text style={{ fontWeight: "900", color: "#fff" }}>3 of {incoming.length}</Text> — upgrade to see all
          </Text>
          <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.4)" />
        </Pressable>
      )}

      {/* List */}
      <FlatList
        data={canSeeLikes ? list : (tab === "incoming" ? list : list)}
        keyExtractor={(u) => u._id}
        numColumns={2}
        contentContainerStyle={{
          paddingHorizontal: 14,
          paddingBottom: Math.max(insets.bottom, 14),
          paddingTop: 12,
        }}
        columnWrapperStyle={{ gap: 12 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor="#EAD0F7" />
        }
        renderItem={renderCard}
        ListFooterComponent={<ListFooter />}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>
              {tab === "incoming" ? "No new likes yet" : "No likes sent yet"}
            </Text>
            <Text style={styles.emptySub}>
              {tab === "incoming"
                ? "When someone likes you, they'll appear here."
                : "Start swiping on Discover — your likes will live here."}
            </Text>
          </View>
        }
      />

      {/* Profile Preview Modal */}
      <Modal
        visible={!!selected}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setSelected(null)} />
          {!!selected && (
            <View style={styles.modalCardWrap}>
              <LinearGradient
                colors={["rgba(255,245,232,0.10)", "rgba(235,215,255,0.08)", "rgba(10,14,30,0.96)"]}
                style={styles.modalCard}
              >
                <Image source={{ uri: mainPhoto(selected) }} style={styles.modalImg} />
                <View style={{ padding: 14 }}>
                  <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
                    <Text style={styles.modalName}>{selected.name ?? "Someone"}</Text>
                    <Text style={styles.modalAge}>{ageLabel(selected.age)}</Text>
                  </View>
                  <Text style={styles.modalBio}>{selected.bio ?? " "}</Text>

                  <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
                    <Pressable
                      onPress={() => { setSelected(null); doPass(selected._id); }}
                      style={[styles.modalBtn, styles.modalBtnPass]}
                    >
                      <Ionicons name="close" size={16} color="#fff" />
                      <Text style={styles.modalBtnText}>Pass</Text>
                    </Pressable>

                    {tab === "incoming" ? (
                      <Pressable
                        onPress={() => { setSelected(null); doLikeBack(selected._id); }}
                        style={[styles.modalBtn, styles.modalBtnLike]}
                      >
                        <Ionicons name="heart" size={16} color="#fff" />
                        <Text style={styles.modalBtnText}>Like back</Text>
                      </Pressable>
                    ) : (
                      <View style={[styles.modalBtn, { opacity: 0.6 }]}>
                        <Ionicons name="time-outline" size={16} color="#fff" />
                        <Text style={styles.modalBtnText}>Waiting</Text>
                      </View>
                    )}
                  </View>
                  {!!error && <Text style={styles.err}>{error}</Text>}
                </View>
              </LinearGradient>
            </View>
          )}
          <Pressable style={{ flex: 1 }} onPress={() => setSelected(null)} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#070A17" },
  header: { paddingHorizontal: 18, paddingBottom: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { fontSize: 26, color: "#EAD0F7", fontWeight: "900", letterSpacing: 0.2 },
  sub: { marginTop: 4, color: "rgba(255,255,255,0.60)", fontSize: 12.5 },
  premiumHeaderBtn: { borderRadius: 999, overflow: "hidden" },
  premiumHeaderGrad: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7 },
  premiumHeaderText: { color: "#fff", fontSize: 12, fontWeight: "900" },

  tabsWrap: { flexDirection: "row", gap: 10, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 6 },
  tab: { flex: 1, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", backgroundColor: "rgba(255,255,255,0.04)", paddingVertical: 12, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tabActive: { borderColor: "rgba(234,208,247,0.28)", backgroundColor: "rgba(234,208,247,0.10)" },
  tabText: { color: "rgba(255,255,255,0.72)", fontWeight: "900", fontSize: 12.5 },
  tabTextActive: { color: "rgba(255,245,232,0.95)" },
  countPill: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", backgroundColor: "rgba(0,0,0,0.25)" },
  countText: { color: "rgba(255,255,255,0.82)", fontWeight: "900", fontSize: 12 },

  seeLikesBanner: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 14, marginBottom: 8, backgroundColor: "rgba(236,72,153,0.08)", borderWidth: 1, borderColor: "rgba(236,72,153,0.2)", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  seeLikesText: { flex: 1, color: "rgba(255,255,255,0.65)", fontSize: 13 },

  cardWrap: { flex: 1 },
  card: { height: 240, borderRadius: 20, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", backgroundColor: "#000" },
  cardImg: { width: "100%", height: "100%", resizeMode: "cover" },
  cardGrad: { position: "absolute", left: 0, right: 0, bottom: 0, height: 150 },

  blurOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 10, alignItems: "center", justifyContent: "flex-end", paddingBottom: 16 },
  blurLockWrap: { alignItems: "center" },
  blurLockBtn: { borderRadius: 14, overflow: "hidden" },
  blurLockGrad: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 9 },
  blurLockText: { color: "#fff", fontWeight: "900", fontSize: 13 },

  verifiedPill: { position: "absolute", top: 10, left: 10, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: "rgba(234,208,247,0.30)", backgroundColor: "rgba(0,0,0,0.30)", flexDirection: "row", alignItems: "center", gap: 6 },
  verifiedText: { color: "rgba(255,255,255,0.86)", fontWeight: "900", fontSize: 11.5 },

  cardFooter: { position: "absolute", left: 10, right: 10, bottom: 10 },
  nameRow: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  name: { flex: 1, color: "#fff", fontSize: 16, fontWeight: "900" },
  age: { color: "rgba(255,255,255,0.85)", fontSize: 13.5, fontWeight: "800" },
  bio: { marginTop: 6, color: "rgba(255,255,255,0.70)", fontSize: 12, lineHeight: 16 },

  actionsRow: { marginTop: 10, flexDirection: "row", gap: 6, alignItems: "center" },
  actionBtn: { flex: 1, height: 32, borderRadius: 12, borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", backgroundColor: "rgba(255,255,255,0.06)", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  passBtn: { borderColor: "rgba(239,68,68,0.30)" },
  likeBtn: { borderColor: "rgba(234,208,247,0.30)" },
  superLikeBtn: { borderColor: "rgba(147,197,253,0.55)", backgroundColor: "rgba(59,130,246,0.15)" },
  actionText: { color: "rgba(255,255,255,0.88)", fontWeight: "900", fontSize: 11 },
  waitingPill: { flex: 1, height: 32, borderRadius: 12, borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", backgroundColor: "rgba(0,0,0,0.22)", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  waitingText: { color: "rgba(255,255,255,0.70)", fontWeight: "900", fontSize: 11 },

  upsellCard: { marginTop: 16, borderRadius: 22, overflow: "hidden" },
  upsellGrad: { padding: 24, alignItems: "center", gap: 10, borderRadius: 22, borderWidth: 1, borderColor: "rgba(236,72,153,0.2)" },
  upsellIconBg: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  upsellTitle: { color: "#fff", fontSize: 17, fontWeight: "900", textAlign: "center" },
  upsellSub: { color: "rgba(255,255,255,0.55)", fontSize: 13, textAlign: "center", lineHeight: 19 },
  upsellBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 14 },
  upsellBtnText: { color: "#fff", fontWeight: "900", fontSize: 14 },

  emptyWrap: { paddingTop: 60, paddingHorizontal: 16, alignItems: "center" },
  emptyTitle: { color: "rgba(255,245,232,0.95)", fontSize: 18, fontWeight: "900", marginBottom: 8 },
  emptySub: { color: "rgba(255,255,255,0.62)", textAlign: "center", lineHeight: 20 },
  err: { marginTop: 12, color: "rgba(255,120,120,0.95)", textAlign: "center", fontWeight: "800" },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.62)", justifyContent: "center", padding: 16 },
  modalCardWrap: { borderRadius: 22, overflow: "hidden", borderWidth: 1, borderColor: "rgba(235,215,255,0.18)" },
  modalCard: { borderRadius: 22, overflow: "hidden" },
  modalImg: { width: "100%", height: 260, resizeMode: "cover" },
  modalName: { color: "rgba(255,245,232,0.95)", fontSize: 18, fontWeight: "900" },
  modalAge: { color: "rgba(255,255,255,0.80)", fontSize: 14, fontWeight: "800" },
  modalBio: { marginTop: 8, color: "rgba(255,255,255,0.70)", lineHeight: 19 },
  modalBtn: { flex: 1, height: 44, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", backgroundColor: "rgba(255,255,255,0.06)", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  modalBtnPass: { borderColor: "rgba(239,68,68,0.30)" },
  modalBtnLike: { borderColor: "rgba(234,208,247,0.30)" },
  modalBtnText: { color: "rgba(255,255,255,0.90)", fontWeight: "900" },
});
