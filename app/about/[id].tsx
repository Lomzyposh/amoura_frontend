import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
  StatusBar,
  ActivityIndicator,
  Modal,
  Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLikes } from "@/contexts/LikesContext";
import { API_URL } from "@/utils/apiUrl";
import AsyncStorage from "@react-native-async-storage/async-storage";

const { width, height } = Dimensions.get("window");
const API_BASE = (API_URL || "http://localhost:5000").replace(/\/+$/, "");

// ── Types ────────────────────────────────────────────────────────────────────
type Photo = { url: string; order?: number };

type ProfileUser = {
  _id: string;
  name?: string;
  age?: number;
  bio?: string;
  photos?: Photo[];
  isVerified?: boolean;
  lastActiveAt?: string;
  gender?: string;
  interests?: string[];
  location?: { coordinates?: number[] };
};

// ── Helpers ──────────────────────────────────────────────────────────────────
function getPhotoUrl(url?: string) {
  if (!url)
    return "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const path = url.startsWith("/") ? url : `/${url}`;
  return `${API_BASE}${path}`;
}

function sortedPhotos(user?: ProfileUser): string[] {
  const list = (user?.photos || [])
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((p) => getPhotoUrl(p.url));

  return list.length
    ? list
    : ["https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg"];
}

async function getToken() {
  return AsyncStorage.getItem("amoura_token");
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function ProfileDetailScreen() {
  const { id, source } = useLocalSearchParams<{
    id: string;
    source?: string;
  }>();
  const { incoming, outgoing, likeBack, passUser, superLikeUser } = useLikes();

  const [activeIndex, setActiveIndex] = useState(0);
  const [working, setWorking] = useState(false);
  const [fetchedUser, setFetchedUser] = useState<ProfileUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [showOptions, setShowOptions] = useState(false);
  const [actionResult, setActionResult] = useState<
    "liked" | "passed" | "superliked" | null
  >(null);

  // ── Try to find user in likes context first (like-you screen)
  const contextUser = useMemo(() => {
    const all = [...incoming, ...outgoing];
    return all.find((u) => u._id === id);
  }, [id, incoming, outgoing]);

  // ── If not in context (came from home swipe deck), fetch from API
  useEffect(() => {
    if (contextUser || !id) return;

    const fetchUser = async () => {
      setLoadingUser(true);
      setFetchError("");
      try {
        const token = await getToken();
        const res = await fetch(`${API_BASE}/users/profile/${id}`, {
          headers: { Authorization: token ? `Bearer ${token}` : "" },
        });
        const text = await res.text();
        const data = JSON.parse(text);
        if (!res.ok) throw new Error(data?.message || "Failed to load profile");
        setFetchedUser(data.user ?? data);
      } catch (e: any) {
        setFetchError(e?.message || "Could not load this profile");
      } finally {
        setLoadingUser(false);
      }
    };

    fetchUser();
  }, [id, contextUser]);

  const user: ProfileUser | undefined = contextUser ?? fetchedUser ?? undefined;
  const photos = sortedPhotos(user);

  // ── Photo scroll tracker
  const onImageScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    setActiveIndex(Math.round(x / (width - 24)));
  };

  // ── Action handlers ──────────────────────────────────────────────────────
  const handleLike = async () => {
    if (!user || working) return;
    setWorking(true);
    try {
      await likeBack(user._id);
      setActionResult("liked");
      setTimeout(() => router.back(), 900);
    } catch (e: any) {
      Alert.alert("Error", e?.message || "Could not like this profile");
    } finally {
      setWorking(false);
    }
  };

  const handlePass = async () => {
    if (!user || working) return;
    setWorking(true);
    try {
      await passUser(user._id);
      setActionResult("passed");
      setTimeout(() => router.back(), 700);
    } catch (e: any) {
      Alert.alert("Error", e?.message || "Could not pass this profile");
    } finally {
      setWorking(false);
    }
  };

  const handleSuperLike = async () => {
    if (!user || working) return;
    setWorking(true);
    try {
      await superLikeUser(user._id);
      setActionResult("superliked");
      setTimeout(() => router.back(), 900);
    } catch (e: any) {
      Alert.alert("Error", e?.message || "Could not super like");
    } finally {
      setWorking(false);
    }
  };

  // ── Loading state ────────────────────────────────────────────────────────
  if (loadingUser) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.emptyWrap}>
          <ActivityIndicator size="large" color="#EC4899" />
          <Text style={[styles.emptyTitle, { marginTop: 16, fontSize: 16 }]}>
            Loading profile…
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Error / not found ────────────────────────────────────────────────────
  if (!user) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.emptyWrap}>
          <Ionicons name="person-outline" size={48} color="#ccc" />
          <Text style={styles.emptyTitle}>Profile not found</Text>
          {!!fetchError && (
            <Text style={styles.emptySubtext}>{fetchError}</Text>
          )}
          <Pressable onPress={() => router.back()} style={styles.backOnlyBtn}>
            <Text style={styles.backOnlyBtnText}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── Action result overlay ────────────────────────────────────────────────
  const resultConfig = {
    liked: { icon: "heart", color: "#EC4899", label: "Liked!" },
    passed: { icon: "close", color: "#6B7280", label: "Passed" },
    superliked: { icon: "star", color: "#F59E0B", label: "Super Liked!" },
  } as const;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      {/* ── Action Result Overlay ── */}
      {!!actionResult && (
        <View style={styles.resultOverlay}>
          <Ionicons
            name={resultConfig[actionResult].icon as any}
            size={72}
            color={resultConfig[actionResult].color}
          />
          <Text
            style={[
              styles.resultLabel,
              { color: resultConfig[actionResult].color },
            ]}
          >
            {resultConfig[actionResult].label}
          </Text>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── Photo Gallery ── */}
        <View style={styles.topCard}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onImageScroll}
            scrollEventThrottle={16}
          >
            {photos.map((photo, index) => (
              <View key={`${photo}-${index}`} style={styles.imagePage}>
                <Image source={{ uri: photo }} style={styles.heroImage} />
              </View>
            ))}
          </ScrollView>

          {/* Back + Options */}
          <View style={styles.topOverlay}>
            <Pressable onPress={() => router.back()} style={styles.iconBtn}>
              <Ionicons name="chevron-back" size={22} color="#fff" />
            </Pressable>

            <Pressable
              style={styles.iconBtn}
              onPress={() => setShowOptions(true)}
            >
              <Ionicons name="ellipsis-horizontal" size={20} color="#fff" />
            </Pressable>
          </View>

          {/* Photo dots */}
          {photos.length > 1 && (
            <View style={styles.dotsWrap}>
              {photos.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    index === activeIndex && styles.dotActive,
                  ]}
                />
              ))}
            </View>
          )}

          <LinearGradient
            colors={[
              "rgba(0,0,0,0)",
              "rgba(0,0,0,0.12)",
              "rgba(0,0,0,0.48)",
              "rgba(0,0,0,0.86)",
            ]}
            locations={[0, 0.42, 0.7, 1]}
            style={styles.bottomFade}
          />

          {/* Name, age, chips */}
          <View style={styles.heroInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.nameText}>{user.name || "Unknown"}</Text>
              {user.age != null && (
                <Text style={styles.ageText}>{user.age}</Text>
              )}
              {user.isVerified && (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color="#60A5FA"
                  style={{ marginLeft: 4, marginBottom: 2 }}
                />
              )}
            </View>

            <View style={styles.chipsRow}>
              <View style={styles.smallChip}>
                <Ionicons name="location-outline" size={12} color="#fff" />
                <Text style={styles.smallChipText}>Nearby</Text>
              </View>

              {(user.interests?.length ?? 0) > 0 && (
                <View style={styles.smallChip}>
                  <Ionicons name="flash-outline" size={12} color="#FACC15" />
                  <Text style={styles.smallChipText}>
                    {user.interests!.length} Interest
                    {user.interests!.length !== 1 ? "s" : ""}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* ── Bio Section ── */}
        {!!user.bio && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Bio</Text>
            <Text style={styles.sectionText}>{user.bio}</Text>
          </View>
        )}

        {/* ── About Me Section ── */}
        {!!user.gender && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>About Me</Text>
            <View style={styles.tagWrap}>
              {user.gender && (
                <View style={styles.tag}>
                  <Text style={styles.tagText}>
                    {user.gender.charAt(0).toUpperCase() + user.gender.slice(1)}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* ── Interests Section ── */}
        {(user.interests?.length ?? 0) > 0 && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Interests</Text>
            <View style={styles.tagWrap}>
              {user.interests!.map((interest, idx) => (
                <View key={idx} style={styles.tag}>
                  <Text style={styles.tagText}>{interest}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Spacer for action bar */}
        <View style={{ height: 120 }} />
      </ScrollView>

      {/* ── Action Bar (Like / Pass / Super) ── */}
      <View style={styles.actionBar}>
        <Pressable
          style={[styles.actionBtn, styles.passBtn]}
          onPress={handlePass}
          disabled={working || !!actionResult}
        >
          <Ionicons name="close" size={28} color="#E11D48" />
        </Pressable>

        <Pressable
          style={[styles.actionBtn, styles.likeBtnLarge]}
          onPress={handleLike}
          disabled={working || !!actionResult}
        >
          {working ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Ionicons name="heart" size={30} color="#fff" />
          )}
        </Pressable>

        <Pressable
          style={[styles.actionBtn, styles.superBtn]}
          onPress={handleSuperLike}
          disabled={working || !!actionResult}
        >
          <Ionicons name="star" size={26} color="#F59E0B" />
        </Pressable>
      </View>

      {/* ── Options Modal (Report / Block) ── */}
      <Modal
        visible={showOptions}
        transparent
        animationType="slide"
        onRequestClose={() => setShowOptions(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowOptions(false)}
        >
          <View style={styles.optionsSheet}>
            <View style={styles.optionsHandle} />

            <Text style={styles.optionsTitle}>Options</Text>

            <Pressable
              style={styles.optionRow}
              onPress={() => {
                setShowOptions(false);
                router.push({
                  pathname: "/settings/report-user",
                  params: { userId: user._id, userName: user.name },
                } as any);
              }}
            >
              <Ionicons name="flag-outline" size={20} color="#E11D48" />
              <Text style={[styles.optionText, { color: "#E11D48" }]}>
                Report {user.name}
              </Text>
            </Pressable>

            <Pressable
              style={styles.optionRow}
              onPress={() => {
                setShowOptions(false);
                Alert.alert(
                  "Block User",
                  `Block ${user.name}? They won't be able to see you or message you.`,
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Block",
                      style: "destructive",
                      onPress: async () => {
                        try {
                          const token = await getToken();
                          await fetch(`${API_BASE}/blocks`, {
                            method: "POST",
                            headers: {
                              "Content-Type": "application/json",
                              Authorization: token ? `Bearer ${token}` : "",
                            },
                            body: JSON.stringify({ blockedUserId: user._id }),
                          });
                          router.back();
                        } catch {}
                      },
                    },
                  ],
                );
              }}
            >
              <Ionicons name="ban-outline" size={20} color="#6B7280" />
              <Text style={styles.optionText}>Block {user.name}</Text>
            </Pressable>

            <Pressable
              style={[styles.optionRow, { marginTop: 8 }]}
              onPress={() => setShowOptions(false)}
            >
              <Text style={[styles.optionText, { color: "#9CA3AF" }]}>
                Cancel
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const CARD_MARGIN = 12;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#070A17",
  },

  scrollContent: {
    paddingBottom: 20,
  },

  // ── Photo card ──
  topCard: {
    marginHorizontal: CARD_MARGIN,
    marginTop: CARD_MARGIN,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "#0F1324",
    height: height * 0.54,
  },

  imagePage: {
    width: width - CARD_MARGIN * 2,
    height: height * 0.54,
  },

  heroImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  topOverlay: {
    position: "absolute",
    top: 14,
    left: 14,
    right: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(20,25,45,0.9)",
    alignItems: "center",
    justifyContent: "center",
  },

  dotsWrap: {
    position: "absolute",
    top: 16,
    alignSelf: "center",
    flexDirection: "row",
    gap: 6,
  },

  dot: {
    width: 40,
    height: 4,
    borderRadius: 99,
    backgroundColor: "#2A2F45",
  },

  dotActive: {
    backgroundColor: "#E5E7EB",
  },

  bottomFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 200,
  },

  heroInfo: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 18,
  },

  nameRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginBottom: 10,
  },

  nameText: {
    fontSize: 26,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  ageText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#C7CAD1",
    marginBottom: 2,
  },

  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  smallChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },

  smallChipText: {
    color: "#E5E7EB",
    fontSize: 13,
    fontWeight: "500",
  },

  // ── Section cards ──
  sectionCard: {
    marginHorizontal: CARD_MARGIN,
    marginTop: 12,
    backgroundColor: "#0F1324",
    borderRadius: 24,
    padding: 18,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#E5E7EB",
    marginBottom: 10,
  },

  sectionText: {
    fontSize: 15,
    lineHeight: 24,
    color: "#C7CAD1",
  },

  tagWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },

  tag: {
    backgroundColor: "#1A1F36",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },

  tagText: {
    fontSize: 14,
    color: "#E5E7EB",
    fontWeight: "500",
  },

  // ── Action bar ──
  actionBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 22,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 20,
  },

  actionBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#1A1F36",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },

  passBtn: {
    backgroundColor: "#1A1F36",
  },

  likeBtnLarge: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#EC4899",
  },

  superBtn: {
    backgroundColor: "#1A1F36",
  },

  // ── Empty / error ──
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    gap: 12,
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#E5E7EB",
    textAlign: "center",
  },

  emptySubtext: {
    fontSize: 14,
    color: "#9CA3AF",
    textAlign: "center",
    maxWidth: 280,
  },

  backOnlyBtn: {
    marginTop: 8,
    backgroundColor: "#1A1F36",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },

  backOnlyBtnText: {
    color: "#fff",
    fontWeight: "700",
  },

  // ── Result overlay ──
  resultOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(7,10,23,0.96)",
    zIndex: 99,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },

  resultLabel: {
    fontSize: 26,
    fontWeight: "900",
  },

  // ── Options modal ──
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },

  optionsSheet: {
    backgroundColor: "#0F1324",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingBottom: 36,
    paddingHorizontal: 20,
  },

  optionsHandle: {
    width: 40,
    height: 4,
    borderRadius: 99,
    backgroundColor: "#2A2F45",
    alignSelf: "center",
    marginBottom: 16,
  },

  optionsTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#E5E7EB",
    marginBottom: 12,
  },

  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: "#1A1F36",
  },

  optionText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#C7CAD1",
  },
});
