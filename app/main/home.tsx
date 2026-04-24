import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  Dimensions,
  Pressable,
  Animated,
  PanResponder,
  ActivityIndicator,
  StatusBar,
  Modal,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { API_URL } from "@/utils/apiUrl";
import { useRouter } from "expo-router";
import { usePremium, FREE_SWIPE_LIMIT } from "@/contexts/PremiumContext";
import { SwipeLimitBanner } from "@/app/premium/PremiumGate";
import FilterModal from "@/app/premium/FilterModal";

const { width, height } = Dimensions.get("window");
const API_BASE = API_URL || "http://localhost:5000";

type DeckUser = {
  _id: string;
  name?: string;
  age?: number;
  bio?: string;
  photos?: { url: string; order?: number }[];
  interests?: string[];
  gender?: string;
};

async function getToken() {
  return AsyncStorage.getItem("amoura_token");
}

function mainPhoto(u: DeckUser) {
  const p = (u.photos || [])
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0];

  if (!p?.url)
    return "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg";

  if (p.url.startsWith("http://") || p.url.startsWith("https://")) return p.url;

  const base = API_BASE.replace(/\/+$/, "");
  const path = p.url.startsWith("/") ? p.url : `/${p.url}`;
  return `${base}${path}`;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function ageLabel(a?: number) {
  if (a === null || a === undefined) return "";
  const v = Number(a);
  return Number.isFinite(v) ? String(v) : "";
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [deck, setDeck] = useState<DeckUser[]>([]);
  const [i, setI] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshingDeck, setRefreshingDeck] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const [showHelp, setShowHelp] = useState(false);
  const { canSwipe, swipesRemaining, recordSwipe, hasFeature } = usePremium();
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    minAge: 18,
    maxAge: 50,
    maxDistanceKm: 50,
    gender: "",
  });

  // ── Track whether the touch started a swipe gesture ──────────────────────
  // This prevents a tap-to-navigate from firing when the user is swiping.
  const didSwipeRef = useRef(false);
  const position = useRef(new Animated.ValueXY()).current;
  const router = useRouter();

  const current = deck[i];
  const next = deck[i + 1];

  const SWIPE_X = 120;
  const SWIPE_Y = 120;

  const rotate = position.x.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ["-8deg", "0deg", "8deg"],
    extrapolate: "clamp",
  });

  const cardOpacity = position.x.interpolate({
    inputRange: [-width, 0, width],
    outputRange: [0.96, 1, 0.96],
    extrapolate: "clamp",
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [0, 90, 170],
    outputRange: [0, 0.65, 1],
    extrapolate: "clamp",
  });

  const passOpacity = position.x.interpolate({
    inputRange: [-170, -90, 0],
    outputRange: [1, 0.65, 0],
    extrapolate: "clamp",
  });

  const superOpacity = position.y.interpolate({
    inputRange: [-170, -90, 0],
    outputRange: [1, 0.65, 0],
    extrapolate: "clamp",
  });

  const nextCardScale = position.x.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: [0.985, 1, 0.985],
    extrapolate: "clamp",
  });

  const nextCardTranslateY = position.x.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: [10, 0, 10],
    extrapolate: "clamp",
  });

  const swipeTips = [
    { key: "pass", label: "Pass", icon: "close", hint: "Swipe left or tap ✕" },
    {
      key: "super",
      label: "Super like",
      icon: "star",
      hint: "Swipe up or tap ★",
    },
    {
      key: "like",
      label: "Like",
      icon: "heart",
      hint: "Swipe right or tap ♥",
    },
    {
      key: "view",
      label: "View profile",
      icon: "person",
      hint: "Tap the card to see full profile",
    },
  ] as const;

  const resetCard = () => position.setValue({ x: 0, y: 0 });

  const safeJson = async (res: Response) => {
    const text = await res.text();
    const trimmed = text.trim();
    if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
      throw new Error(
        `Server returned non-JSON (${res.status}). Check API_URL. Preview: ${trimmed.slice(0, 100)}`,
      );
    }
    return JSON.parse(trimmed);
  };

  const fetchDeck = async (initial = false) => {
    setErr("");
    if (initial) setLoading(true);
    else setRefreshingDeck(true);

    try {
      const token = await getToken();
      const params = new URLSearchParams({
        ...(filters.minAge && { minAge: String(filters.minAge) }),
        ...(filters.maxAge && { maxAge: String(filters.maxAge) }),
        ...(filters.maxDistanceKm && {
          maxDistance: String(filters.maxDistanceKm),
        }),
        ...(filters.gender && { gender: filters.gender }),
      });
      const res = await fetch(
        `${API_BASE}/users/discover?${params.toString()}`,
        {
          headers: { Authorization: token ? `Bearer ${token}` : "" },
        },
      );
      const data = await safeJson(res);
      if (!res.ok) throw new Error(data?.message || "Failed to load deck");
      setDeck(Array.isArray(data.users) ? data.users : []);
      setI(0);
      resetCard();
    } catch (e: any) {
      setDeck([]);
      setErr(e?.message || "Could not load deck");
    } finally {
      if (initial) setLoading(false);
      else setRefreshingDeck(false);
    }
  };

  useEffect(() => {
    fetchDeck(true);
  }, []);

  const sendSwipe = async (
    toUser: string,
    direction: "like" | "pass" | "superlike",
  ) => {
    const token = await getToken();
    const res = await fetch(`${API_BASE}/swipes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
      },
      body: JSON.stringify({ toUser, direction }),
    });
    const data = await safeJson(res);
    if (!res.ok)
      throw new Error(data?.error || data?.message || "Swipe failed");
    return data;
  };

  const goNext = () => {
    setI((prev) => {
      const nextIndex = prev + 1;
      if (nextIndex >= deck.length - 2) fetchDeck(false);
      return nextIndex;
    });
    resetCard();
  };

  const animateOff = (x: number, y: number, onDone: () => void) => {
    Animated.spring(position, {
      toValue: { x, y },
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start(onDone);
  };

  const handleDecision = async (
    direction: "like" | "pass" | "superlike",
    xOut: number,
    yOut: number,
  ) => {
    if (!current || sending) return;
    setSending(true);
    setErr("");
    animateOff(xOut, yOut, () => {});
    try {
      await sendSwipe(current._id, direction);
      await recordSwipe();
      goNext();
    } catch (e: any) {
      Animated.spring(position, {
        toValue: { x: 0, y: 0 },
        useNativeDriver: true,
        friction: 6,
      }).start();
      setErr(e?.message || "Swipe failed. Try again.");
    } finally {
      setSending(false);
    }
  };

  // ── Pan responder with swipe-detection ──────────────────────────────────
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,

        onMoveShouldSetPanResponder: (_, g) => {
          // Only claim the gesture if it moved significantly
          const isSwipe = Math.abs(g.dx) > 12 || Math.abs(g.dy) > 12;
          if (isSwipe) didSwipeRef.current = true;
          return !sending && isSwipe;
        },

        onPanResponderMove: (_, g) => {
          const rx = g.dx * (1 - Math.min(Math.abs(g.dx) / 900, 0.35));
          const ry = g.dy * (1 - Math.min(Math.abs(g.dy) / 900, 0.35));
          position.setValue({ x: rx, y: ry });
        },

        onPanResponderRelease: (_, g) => {
          const like = g.dx > SWIPE_X;
          const pass = g.dx < -SWIPE_X;
          const superlike = g.dy < -SWIPE_Y;

          if (like) return handleDecision("like", width + 260, g.dy);
          if (pass) return handleDecision("pass", -width - 260, g.dy);
          if (superlike)
            return handleDecision("superlike", g.dx, -height - 260);

          // Not a full swipe — snap back
          Animated.spring(position, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: true,
            friction: 6,
          }).start(() => {
            // Reset swipe flag AFTER animation so tap doesn't fire
            didSwipeRef.current = false;
          });
        },

        onPanResponderTerminate: () => {
          didSwipeRef.current = false;
          Animated.spring(position, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: true,
            friction: 6,
          }).start();
        },
      }),
    [current?._id, sending],
  );

  // ── Navigate to profile detail ───────────────────────────────────────────
  const navigateToProfile = () => {
    if (!current || sending || didSwipeRef.current) return;
    router.push({
      pathname: "/about/[id]",
      params: { id: current._id, source: "home" },
    });
  };

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
        <StatusBar barStyle="light-content" />
        <LinearGradient
          colors={["#070A17", "#0B1022", "#111827"]}
          style={styles.screenBg}
        >
          <View style={styles.center}>
            <View style={styles.loaderOrb}>
              <ActivityIndicator size="large" color="#fff" />
            </View>
            <Text style={styles.loadingTitle}>Finding profiles</Text>
            <Text style={styles.loadingSub}>Please wait a moment…</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  // ── Empty deck ────────────────────────────────────────────────────────────
  if (!current) {
    return (
      <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
        <StatusBar barStyle="light-content" />
        <LinearGradient
          colors={["#070A17", "#0B1022", "#111827"]}
          style={styles.screenBg}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.brand}>Amoura</Text>
              <Text style={styles.headerHint}>Discover nearby profiles</Text>
            </View>
          </View>

          <View style={styles.emptyWrap}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="sparkles" size={28} color="#F6D2E1" />
            </View>
            <Text style={styles.emptyTitle}>No more profiles</Text>
            <Text style={styles.emptySub}>
              Refresh to check for new people around you.
            </Text>
            <Pressable
              style={styles.primaryBtn}
              onPress={() => fetchDeck(true)}
            >
              {refreshingDeck ? (
                <ActivityIndicator color="#FFD9E8" />
              ) : (
                <Text style={styles.primaryText}>Refresh</Text>
              )}
            </Pressable>
            {!!err && <Text style={styles.err}>{err}</Text>}
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  // ── Main card stack ───────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <StatusBar barStyle="light-content" />

      <LinearGradient
        colors={["#070A17", "#0B1022", "#111827"]}
        style={styles.screenBg}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>Amoura</Text>
            <Text style={styles.headerHint}>Discover nearby profiles</Text>
          </View>

          <View style={styles.headerRight}>
            <Pressable
              style={styles.helpBtn}
              onPress={() =>
                hasFeature("advanced_filters")
                  ? setShowFilters(true)
                  : router.push("/premium/upgrade" as any)
              }
            >
              <Ionicons
                name={
                  hasFeature("advanced_filters") ? "options" : "options-outline"
                }
                size={18}
                color={
                  hasFeature("advanced_filters")
                    ? "#EC4899"
                    : "rgba(255,255,255,0.55)"
                }
              />
            </Pressable>
            <Pressable style={styles.helpBtn} onPress={() => setShowHelp(true)}>
              <Ionicons
                name="help-circle-outline"
                size={20}
                color="rgba(255,255,255,0.88)"
              />
            </Pressable>

            <View style={styles.pill}>
              <Text style={styles.pillText}>
                {clamp(deck.length - i, 0, 999)} left
              </Text>
            </View>
          </View>
        </View>

        {!hasFeature("unlimited_swipes") && swipesRemaining <= 10 && (
          <SwipeLimitBanner
            remaining={swipesRemaining}
            onUpgrade={() => router.push("/premium/upgrade" as any)}
          />
        )}

        {/* Deck area */}
        <View style={styles.deckArea}>
          {/* Next card (background) */}
          {!!next && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.card,
                styles.cardShadow,
                styles.nextCard,
                {
                  transform: [
                    { scale: nextCardScale },
                    { translateY: nextCardTranslateY },
                  ],
                },
              ]}
            >
              <Image source={{ uri: mainPhoto(next) }} style={styles.image} />
              <LinearGradient
                colors={[
                  "rgba(0,0,0,0)",
                  "rgba(0,0,0,0.15)",
                  "rgba(0,0,0,0.45)",
                  "rgba(0,0,0,0.85)",
                  "rgba(0,0,0,0.98)",
                ]}
                locations={[0, 0.4, 0.65, 0.85, 1]}
                style={styles.cardGradient}
              />
              <View style={styles.cardFooter}>
                <View style={styles.nameRow}>
                  <Text style={styles.name}>{next.name ?? "Someone"}</Text>
                  <Text style={styles.age}>{ageLabel(next.age)}</Text>
                </View>
                <Text style={styles.bio} numberOfLines={2}>
                  {next.bio ?? " "}
                </Text>
              </View>
            </Animated.View>
          )}

          {/* Current card — swipeable + tappable */}
          <Animated.View
            {...panResponder.panHandlers}
            style={[
              styles.card,
              styles.cardShadow,
              {
                opacity: cardOpacity,
                transform: [...position.getTranslateTransform(), { rotate }],
              },
            ]}
          >
            <Image source={{ uri: mainPhoto(current) }} style={styles.image} />

            <LinearGradient
              colors={[
                "rgba(0,0,0,0)",
                "rgba(0,0,0,0.10)",
                "rgba(0,0,0,0.40)",
                "rgba(0,0,0,0.84)",
              ]}
              locations={[0, 0.45, 0.72, 1]}
              style={styles.cardGradient}
            />

            {/* Swipe badges */}
            <View pointerEvents="none" style={styles.badgeLayer}>
              <Animated.View
                style={[
                  styles.floatingBadge,
                  styles.likeBadge,
                  { opacity: likeOpacity },
                ]}
              >
                <View style={styles.floatingBadgeIconWrap}>
                  <Ionicons name="heart" size={14} color="#FF4D8D" />
                </View>
                <Text style={styles.floatingBadgeText}>LIKE</Text>
              </Animated.View>

              <Animated.View
                style={[
                  styles.floatingBadge,
                  styles.passBadge,
                  { opacity: passOpacity },
                ]}
              >
                <View style={styles.floatingBadgeIconWrap}>
                  <Ionicons name="close" size={15} color="#FF4D8D" />
                </View>
                <Text style={styles.floatingBadgeText}>PASS</Text>
              </Animated.View>

              <Animated.View
                style={[
                  styles.floatingBadge,
                  styles.superBadge,
                  { opacity: superOpacity },
                ]}
              >
                <View style={styles.floatingBadgeIconWrap}>
                  <Ionicons name="star" size={14} color="#FF4D8D" />
                </View>
                <Text style={styles.floatingBadgeText}>SUPER LIKE</Text>
              </Animated.View>
            </View>

            {/* Card info */}
            <View style={styles.cardFooter}>
              <View style={styles.infoChipsRow}>
                <View style={styles.infoChip}>
                  <Ionicons name="location-outline" size={12} color="#fff" />
                  <Text style={styles.infoChipText}>Nearby</Text>
                </View>
                {(current.interests?.length ?? 0) > 0 && (
                  <View style={styles.infoChip}>
                    <Ionicons name="flash-outline" size={12} color="#FACC15" />
                    <Text style={styles.infoChipText}>
                      {current.interests!.length} interest
                      {current.interests!.length !== 1 ? "s" : ""}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.nameRow}>
                <Text style={styles.name}>{current.name ?? "Someone"}</Text>
                <Text style={styles.age}>{ageLabel(current.age)}</Text>
              </View>

              <Text style={styles.bio} numberOfLines={3}>
                {current.bio ?? " "}
              </Text>

              {/* ── TAP TO VIEW PROFILE ── */}
              <Pressable
                style={styles.viewProfileHint}
                onPress={navigateToProfile}
                disabled={sending}
              >
                <Text style={styles.viewProfileHintText}>
                  Tap to view full profile
                </Text>
                <Ionicons
                  name="chevron-up-outline"
                  size={14}
                  color="rgba(255,255,255,0.7)"
                />
              </Pressable>
            </View>
          </Animated.View>
        </View>

        {/* Action buttons */}
        <View style={styles.actionsWrap}>
          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              styles.actionBtnPass,
              pressed && styles.pressed,
            ]}
            onPress={() => handleDecision("pass", -width - 260, 0)}
            disabled={sending}
          >
            <Ionicons name="close" size={24} color="#fff" />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              styles.actionBtnSuper,
              styles.actionBtnMiddle,
              pressed && styles.pressed,
            ]}
            onPress={() => handleDecision("superlike", 0, -height - 260)}
            disabled={sending}
          >
            <Ionicons name="star" size={22} color="#fff" />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              styles.actionBtnLike,
              pressed && styles.pressed,
            ]}
            onPress={() => handleDecision("like", width + 260, 0)}
            disabled={sending}
          >
            <Ionicons name="heart" size={22} color="#fff" />
          </Pressable>
        </View>

        {!!err && <Text style={styles.errBottom}>{err}</Text>}

        {/* Help modal */}
        <Modal
          visible={showHelp}
          transparent
          animationType="fade"
          onRequestClose={() => setShowHelp(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCardWrap}>
              <LinearGradient
                colors={[
                  "rgba(255,245,232,0.08)",
                  "rgba(235,215,255,0.06)",
                  "rgba(10,14,30,0.96)",
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.modalCard}
              >
                <View style={styles.modalHeader}>
                  <View style={styles.modalCrest}>
                    <Ionicons
                      name="sparkles"
                      size={16}
                      color="rgba(235,215,255,0.92)"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalTitle}>How it works</Text>
                    <Text style={styles.modalSub}>
                      Swipe or use the buttons below the card.
                    </Text>
                  </View>
                </View>

                <View style={styles.tipsBox}>
                  {swipeTips.map((t, index) => (
                    <View
                      key={t.key}
                      style={[
                        styles.tipRow,
                        index === 0 && { borderTopWidth: 0 },
                      ]}
                    >
                      <View style={styles.tipIcon}>
                        <Ionicons
                          name={t.icon as any}
                          size={t.icon === "close" ? 18 : 16}
                          color="rgba(255,255,255,0.92)"
                        />
                      </View>
                      <View style={styles.tipTextWrap}>
                        <Text style={styles.tipText}>{t.label}</Text>
                        <Text style={styles.tipHint}>{t.hint}</Text>
                      </View>
                    </View>
                  ))}
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.modalBtnOuter,
                    pressed && { transform: [{ scale: 0.98 }], opacity: 0.92 },
                  ]}
                  onPress={() => setShowHelp(false)}
                >
                  <LinearGradient
                    colors={[
                      "rgba(235,215,255,0.22)",
                      "rgba(234,208,247,0.12)",
                      "rgba(255,255,255,0.06)",
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.modalBtn}
                  >
                    <Text style={styles.modalBtnText}>Got it</Text>
                  </LinearGradient>
                </Pressable>
              </LinearGradient>
            </View>
          </View>
        </Modal>
      </LinearGradient>
      <FilterModal
        visible={showFilters}
        filters={filters}
        onChange={setFilters}
        onClose={() => setShowFilters(false)}
        onApply={(f) => {
          setFilters(f);
          setShowFilters(false);
          fetchDeck(true); // re-fetch with new filters
        }}
      />
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const CARD_WIDTH = width - 32;
const CARD_HEIGHT = height * 0.68;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#070A17" },
  screenBg: { flex: 1 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 22,
  },
  loaderOrb: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
  },
  loadingTitle: {
    marginTop: 18,
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
  },
  loadingSub: {
    marginTop: 6,
    color: "rgba(255,255,255,0.62)",
    fontSize: 13,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: {
    fontSize: 28,
    color: "#F6D2E1",
    fontWeight: "900",
    letterSpacing: 0.2,
  },
  headerHint: {
    marginTop: 4,
    color: "rgba(255,255,255,0.62)",
    fontSize: 12.5,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  helpBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  pill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  pillText: {
    color: "rgba(255,255,255,0.88)",
    fontWeight: "800",
    fontSize: 12,
  },
  deckArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 20,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 28,
    overflow: "hidden",
    marginTop: 10,
  },
  nextCard: {
    position: "absolute",
    opacity: 0.22,
  },
  cardShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.34,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
    elevation: 12,
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
    opacity: 0.88,
  },
  cardGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 520,
  },
  badgeLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 30,
  },
  floatingBadge: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: "#FF4D8D",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 9,
  },
  floatingBadgeIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  floatingBadgeText: {
    fontSize: 11.5,
    fontWeight: "900",
    color: "#fff",
    letterSpacing: 0.6,
  },
  likeBadge: { left: 20, top: "45%" },
  passBadge: { right: 20, top: "45%" },
  superBadge: { alignSelf: "center", bottom: 160 },
  cardFooter: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 86,
  },
  infoChipsRow: {
    flexDirection: "row",
    marginBottom: 10,
    gap: 8,
  },
  infoChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    alignSelf: "flex-start",
  },
  infoChipText: {
    color: "#fff",
    fontSize: 11.5,
    fontWeight: "700",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  name: {
    fontSize: 30,
    fontWeight: "900",
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  age: {
    fontSize: 23,
    fontWeight: "800",
    color: "rgba(255,255,255,0.88)",
    textShadowColor: "rgba(0,0,0,0.35)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
    marginBottom: 2,
  },
  bio: {
    marginTop: 8,
    fontSize: 13.5,
    color: "rgba(255,255,255,0.95)",
    lineHeight: 19,
    maxWidth: "92%",
  },
  viewProfileHint: {
    position: "absolute",
    top: -38,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: "#070a179f",
  },
  viewProfileHintText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontWeight: "600",
  },
  actionsWrap: {
    position: "absolute",
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 30,
  },
  actionBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
  },
  actionBtnMiddle: { width: 68, height: 68, borderRadius: 34 },
  actionBtnPass: { borderColor: "rgba(255,107,129,0.36)" },
  actionBtnSuper: { borderColor: "rgba(255,215,130,0.36)" },
  actionBtnLike: { borderColor: "rgba(255,77,141,0.45)" },
  pressed: { opacity: 0.9, transform: [{ scale: 0.97 }] },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 26,
  },
  emptyIconWrap: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  emptyTitle: {
    marginTop: 18,
    color: "#fff",
    fontSize: 22,
    fontWeight: "900",
  },
  emptySub: {
    marginTop: 8,
    color: "rgba(255,255,255,0.66)",
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 300,
  },
  primaryBtn: {
    marginTop: 18,
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    backgroundColor: "rgba(255,77,141,0.18)",
    minWidth: 100,
    alignItems: "center",
  },
  primaryText: {
    color: "#FFD9E8",
    fontWeight: "900",
    letterSpacing: 0.2,
  },
  err: {
    marginTop: 14,
    color: "rgba(255,120,120,0.96)",
    textAlign: "center",
  },
  errBottom: {
    color: "rgba(255,120,120,0.92)",
    textAlign: "center",
    paddingBottom: 8,
    fontSize: 12.5,
    paddingHorizontal: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.62)",
    justifyContent: "center",
    padding: 16,
  },
  modalCardWrap: {
    borderRadius: 22,
    shadowColor: "#E1BEE7",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  modalCard: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.18)",
    paddingVertical: 18,
    paddingHorizontal: 16,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 14,
  },
  modalCrest: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.18)",
  },
  modalTitle: {
    color: "rgba(255,245,232,0.95)",
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 6,
  },
  modalSub: {
    color: "rgba(255,255,255,0.68)",
    fontSize: 13,
    lineHeight: 18,
  },
  tipsBox: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "rgba(255,255,255,0.03)",
    overflow: "hidden",
    marginBottom: 14,
  },
  tipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
  },
  tipIcon: {
    width: 36,
    height: 36,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.16)",
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  tipTextWrap: { flex: 1 },
  tipText: {
    color: "rgba(255,255,255,0.92)",
    fontSize: 13.8,
    fontWeight: "900",
  },
  tipHint: {
    marginTop: 2,
    color: "rgba(255,255,255,0.55)",
    fontSize: 12,
    lineHeight: 16,
  },
  modalBtnOuter: { borderRadius: 18, overflow: "hidden" },
  modalBtn: {
    height: 50,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.22)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBtnText: {
    color: "rgba(255,245,232,0.95)",
    fontWeight: "900",
    fontSize: 14,
    letterSpacing: 0.3,
  },
});
