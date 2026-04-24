import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  Dimensions,
  ScrollView,
  Alert,
  ActivityIndicator,
  Animated,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { uploadToCloudinary } from "@/utils/cloudinary";
import { addPhoto, removePhoto, getMe } from "@/app/api";
import { useAuth } from "@/contexts/AuthContext";
import { usePremium } from "@/contexts/PremiumContext";
import { PremiumBadge } from "@/app/premium/PremiumGate";

const { width } = Dimensions.get("window");

// ── Types ─────────────────────────────────────────────────────────────────────
type Photo = { url: string; order?: number } | string;

type FullUser = {
  _id?: string;
  name?: string;
  email?: string;
  gender?: string;
  bio?: string;
  age?: number;
  dob?: string;
  interests?: string[];
  interestedIn?: string[];
  photos?: Photo[];
  isVerified?: boolean;
  location?: { type?: string; coordinates?: number[] };
  onboardingStep?: number;
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function photoUrl(p: Photo): string {
  const raw = typeof p === "string" ? p : (p?.url ?? "");
  if (!raw)
    return "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg";
  if (raw.startsWith("http")) return raw;
  return `${raw}`;
}

function computeAge(dob?: string, age?: number): number | null {
  if (dob) {
    const years = Math.floor(
      (Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 60 * 60 * 1000),
    );
    return years > 0 ? years : null;
  }
  return age ?? null;
}

function capitalize(s?: string) {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function completionPercent(u: FullUser | null): number {
  if (!u) return 0;
  const checks = [
    !!u.name,
    !!u.bio,
    !!u.gender,
    (u.interests?.length ?? 0) > 0,
    (u.photos?.length ?? 0) > 0,
    !!u.location?.coordinates?.length,
    (u.interestedIn?.length ?? 0) > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

// ── Sub-components ─────────────────────────────────────────────────────────────
function InfoPill({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={styles.infoPill}>
      <Ionicons name={icon as any} size={13} color="rgba(255,255,255,0.7)" />
      <Text style={styles.infoPillText}>{label}</Text>
    </View>
  );
}

function SectionCard({
  title,
  children,
  action,
  onAction,
}: {
  title: string;
  children: React.ReactNode;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {action && (
          <Pressable onPress={onAction}>
            <Text style={styles.sectionAction}>{action}</Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

function StatItem({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// ── Main Screen ────────────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const router = useRouter();
  const { user: authUser, setUser: setAuthUser, refreshSession } = useAuth();
  const [user, setUser] = useState<FullUser | null>(null);
  const [uploading, setUploading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { isPremium, hasFeature, incognitoEnabled, toggleIncognito } =
    usePremium();

  const progressAnim = useRef(new Animated.Value(0)).current;

  // ── Load user ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (authUser) {
      setUser(authUser as FullUser);
    }
    // Always fetch fresh from API
    fetchFresh();
  }, []);

  const fetchFresh = async () => {
    try {
      const fresh = await getMe();
      setUser(fresh);
      await setAuthUser(fresh);
    } catch {}
  };

  // ── Animate progress bar when user loads ──────────────────────────────────
  useEffect(() => {
    const pct = completionPercent(user);
    Animated.timing(progressAnim, {
      toValue: pct / 100,
      duration: 900,
      useNativeDriver: false,
    }).start();
  }, [user]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchFresh();
    setRefreshing(false);
  };

  // ── Photo upload ───────────────────────────────────────────────────────────
  const pickAndUpload = async () => {
    try {
      setUploading(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.92,
        allowsEditing: true,
        aspect: [3, 4],
      });

      if (!result.canceled) {
        const uri = result.assets[0].uri;
        // console.log("Image Local URI:", uri);
        const uploadedUrl = await uploadToCloudinary(uri);
        // console.log("Cloudinary URL:", uploadedUrl);
        const res = await addPhoto(uploadedUrl);
        const updated = { ...(user || {}), photos: res.photos } as FullUser;
        setUser(updated);
        await setAuthUser(updated as any);
      }
    } catch (err: any) {
      Alert.alert("Upload failed", err.message || "Please try again");
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async (p: Photo) => {
    const url = photoUrl(p);
    Alert.alert("Remove photo", "Delete this photo from your profile?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            const res = await removePhoto({ url });
            const updated = { ...(user || {}), photos: res.photos } as FullUser;
            setUser(updated);
            await setAuthUser(updated as any);
          } catch (err: any) {
            Alert.alert("Remove failed", err.message || "Try again");
          }
        },
      },
    ]);
  };

  // ── Logout ─────────────────────────────────────────────────────────────────
  const handleLogout = async () => {
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.multiRemove(["amoura_token", "amoura_user"]);
          router.replace("/screens/login");
        },
      },
    ]);
  };

  // ── Derived data ───────────────────────────────────────────────────────────
  const initials =
    user?.name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "A";

  const age = computeAge(user?.dob, user?.age);
  const photos = user?.photos ?? [];
  const mainPhoto = photos.length > 0 ? photoUrl(photos[0]) : null;
  const completion = completionPercent(user);

  const hasLocation = !!user?.location?.coordinates?.length;
  const locationLabel = hasLocation ? "Location set" : "Location not set";

  const joinYear = user?._id
    ? new Date(parseInt(user._id.slice(0, 8), 16) * 1000).getFullYear()
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      {/* ── Fixed top bar ── */}
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>My Profile</Text>
        <Pressable
          style={styles.settingsBtn}
          onPress={() => router.push("/settings/settings")}
        >
          <Ionicons
            name="settings-outline"
            size={20}
            color="rgba(255,255,255,0.85)"
          />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── Hero card ── */}
        <View style={styles.heroCard}>
          {/* Background photo or gradient */}
          {mainPhoto ? (
            <Image
              source={{ uri: mainPhoto }}
              style={styles.heroBg}
              blurRadius={18}
            />
          ) : (
            <LinearGradient
              colors={["#1a0533", "#0B132B", "#070A17"]}
              style={styles.heroBg}
            />
          )}
          <LinearGradient
            colors={["rgba(7,10,23,0)", "rgba(7,10,23,0.7)", "rgba(7,10,23,1)"]}
            style={styles.heroFade}
          />

          {/* Avatar */}
          <View style={styles.avatarArea}>
            <Pressable style={styles.avatarWrap} onPress={pickAndUpload}>
              {mainPhoto ? (
                <Image source={{ uri: mainPhoto }} style={styles.avatarImg} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitials}>{initials}</Text>
                </View>
              )}
              <View style={styles.cameraOverlay}>
                {uploading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons name="camera" size={16} color="#fff" />
                )}
              </View>
            </Pressable>

            {/* Verified badge */}
            {user?.isVerified && (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark-circle" size={14} color="#60A5FA" />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            )}
          </View>

          {/* Name + meta */}
          <View style={styles.heroInfo}>
            <View style={styles.heroNameRow}>
              <Text style={styles.heroName}>{user?.name ?? "Your Name"}</Text>
              {age != null && <Text style={styles.heroAge}>{age}</Text>}
            </View>

            <View style={styles.pillsRow}>
              {user?.gender && (
                <InfoPill
                  icon="person-outline"
                  label={capitalize(user.gender)}
                />
              )}
              {hasLocation && (
                <InfoPill icon="location-outline" label="Location on" />
              )}
              {joinYear && (
                <InfoPill
                  icon="calendar-outline"
                  label={`Joined ${joinYear}`}
                />
              )}
            </View>

            {isPremium && (
              <View style={styles.premiumHeroBadge}>
                <Ionicons name="diamond" size={13} color="#F59E0B" />
                <Text style={styles.premiumHeroBadgeText}>Premium Member</Text>
              </View>
            )}
            {!isPremium && (
              <Pressable onPress={() => router.push("/premium/upgrade")}>
                <LinearGradient
                  colors={["rgba(236,72,153,0.18)", "rgba(168,85,247,0.12)"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.premiumHeroPrompt}
                >
                  <Ionicons name="diamond" size={13} color="#EC4899" />
                  <Text style={styles.premiumHeroPromptText}>
                    Upgrade to Premium
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={12}
                    color="rgba(255,255,255,0.4)"
                  />
                </LinearGradient>
              </Pressable>
            )}
          </View>
        </View>

        {/* ── Profile completion ── */}
        <View style={styles.completionCard}>
          <View style={styles.completionTop}>
            <Text style={styles.completionTitle}>Profile strength</Text>
            <Text style={styles.completionPct}>{completion}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0%", "100%"],
                  }),
                  backgroundColor:
                    completion < 40
                      ? "#F59E0B"
                      : completion < 70
                        ? "#EC4899"
                        : "#22C55E",
                },
              ]}
            />
          </View>
          {completion < 100 && (
            <Pressable
              style={styles.completeBtn}
              onPress={() => router.push("/settings/edit-profile")}
            >
              <Text style={styles.completeBtnText}>
                {completion < 50
                  ? "Complete your profile →"
                  : "Improve your profile →"}
              </Text>
            </Pressable>
          )}
        </View>

        {/* ── Stats ── */}
        <View style={styles.statsRow}>
          <StatItem value="—" label="Likes" />
          <View style={styles.statDivider} />
          <StatItem value="—" label="Matches" />
          <View style={styles.statDivider} />
          <StatItem value={joinYear?.toString() ?? "—"} label="Joined" />
        </View>

        {/* ── Bio ── */}
        <SectionCard
          title="Bio"
          action="Edit"
          onAction={() => router.push("/settings/edit-profile")}
        >
          <Text style={styles.bioText}>
            {user?.bio?.trim() || "Add a bio to let people know who you are ✨"}
          </Text>
        </SectionCard>

        {/* ── Photos ── */}
        <SectionCard
          title={`Photos (${photos.length})`}
          action="Add"
          onAction={pickAndUpload}
        >
          {photos.length === 0 ? (
            <Pressable style={styles.addPhotoPrompt} onPress={pickAndUpload}>
              {uploading ? (
                <ActivityIndicator color="#EC4899" />
              ) : (
                <>
                  <Ionicons name="images-outline" size={28} color="#EC4899" />
                  <Text style={styles.addPhotoPromptText}>
                    Add your first photo
                  </Text>
                </>
              )}
            </Pressable>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {/* Add button */}
              <Pressable
                style={styles.photoAddThumb}
                onPress={pickAndUpload}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator color="#EC4899" />
                ) : (
                  <Ionicons name="add" size={26} color="#EC4899" />
                )}
              </Pressable>

              {photos.map((p, idx) => (
                <Pressable
                  key={idx}
                  onLongPress={() => handleRemove(p)}
                  style={styles.photoThumb}
                >
                  <Image
                    source={{ uri: photoUrl(p) }}
                    style={styles.photoImg}
                  />
                  {idx === 0 && (
                    <View style={styles.mainBadge}>
                      <Text style={styles.mainBadgeText}>Main</Text>
                    </View>
                  )}
                </Pressable>
              ))}
            </ScrollView>
          )}
          {photos.length > 0 && (
            <Text style={styles.photoHint}>
              Long-press a photo to remove it
            </Text>
          )}
        </SectionCard>

        {/* ── Interests ── */}
        {(user?.interests?.length ?? 0) > 0 && (
          <SectionCard
            title="Interests"
            action="Edit"
            onAction={() => router.push("/settings/edit-profile")}
          >
            <View style={styles.tagsWrap}>
              {user!.interests!.map((tag, idx) => (
                <View key={idx} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>
          </SectionCard>
        )}

        {/* ── Personal details ── */}
        <SectionCard
          title="Details"
          action="Edit"
          onAction={() => router.push("/settings/edit-profile")}
        >
          <DetailRow
            icon="person-outline"
            label="Gender"
            value={capitalize(user?.gender) || "Not set"}
          />
          <DetailRow
            icon="heart-outline"
            label="Looking for"
            value={user?.interestedIn?.map(capitalize).join(", ") || "Not set"}
          />
          <DetailRow
            icon="mail-outline"
            label="Email"
            value={user?.email || "—"}
          />
        </SectionCard>

        {/* ── Location ── */}
        <SectionCard
          title="Location"
          action={hasLocation ? "Update" : "Enable"}
          onAction={() => router.push("/settings/location" as any)}
        >
          <Pressable
            style={styles.locationRow}
            onPress={() => router.push("/settings/location" as any)}
          >
            <View
              style={[
                styles.locationIconWrap,
                hasLocation && styles.locationIconWrapActive,
              ]}
            >
              <Ionicons
                name="location"
                size={20}
                color={hasLocation ? "#EC4899" : "rgba(255,255,255,0.4)"}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.locationLabel}>
                {hasLocation ? "Location enabled" : "Location not set"}
              </Text>
              <Text style={styles.locationSub}>
                {hasLocation
                  ? "People near you can discover your profile"
                  : "Enable to show your distance to other users"}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color="rgba(255,255,255,0.3)"
            />
          </Pressable>
        </SectionCard>

        <SectionCard title="Incognito Mode">
          <Pressable
            style={styles.locationRow} // reuse locationRow style
            onPress={() => {
              if (hasFeature("incognito_mode")) {
                toggleIncognito();
              } else {
                router.push("/premium/upgrade");
              }
            }}
          >
            <View
              style={[
                styles.locationIconWrap,
                incognitoEnabled && styles.locationIconWrapActive,
              ]}
            >
              <Ionicons
                name={incognitoEnabled ? "eye-off" : "eye-off-outline"}
                size={20}
                color={incognitoEnabled ? "#EC4899" : "rgba(255,255,255,0.4)"}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.locationLabel}>
                {incognitoEnabled ? "Incognito on" : "Incognito off"}
              </Text>
              <Text style={styles.locationSub}>
                {incognitoEnabled
                  ? "Only people you like can see your profile"
                  : "Enable to hide from discovery"}
              </Text>
            </View>
            {hasFeature("incognito_mode") ? (
              <View
                style={[
                  styles.toggleTrack,
                  incognitoEnabled && styles.toggleTrackOn,
                ]}
              >
                <View
                  style={[
                    styles.toggleThumb,
                    incognitoEnabled && styles.toggleThumbOn,
                  ]}
                />
              </View>
            ) : (
              <View style={styles.premiumLockBadge}>
                <Ionicons name="diamond" size={11} color="#EC4899" />
                <Text style={styles.premiumLockText}>Premium</Text>
              </View>
            )}
          </Pressable>
        </SectionCard>

        <SectionCard title="Analytics">
          <Pressable
            style={styles.locationRow}
            onPress={() => {
              if (hasFeature("analytics")) {
                router.push("/premium/analytics");
              } else {
                router.push("/premium/upgrade");
              }
            }}
          >
            <View
              style={[
                styles.locationIconWrap,
                hasFeature("analytics") && styles.locationIconWrapActive,
              ]}
            >
              <Ionicons
                name="bar-chart"
                size={20}
                color={
                  hasFeature("analytics") ? "#EC4899" : "rgba(255,255,255,0.4)"
                }
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.locationLabel}>Profile Analytics</Text>
              <Text style={styles.locationSub}>
                {hasFeature("analytics")
                  ? "View profile views and likes received"
                  : "Upgrade to see who viewed your profile"}
              </Text>
            </View>
            {hasFeature("analytics") ? (
              <Ionicons
                name="chevron-forward"
                size={16}
                color="rgba(255,255,255,0.3)"
              />
            ) : (
              <View style={styles.premiumLockBadge}>
                <Ionicons name="diamond" size={11} color="#EC4899" />
                <Text style={styles.premiumLockText}>Premium</Text>
              </View>
            )}
          </Pressable>
        </SectionCard>

        {/* ── Quick settings links ── */}
        <SectionCard title="Account">
          <QuickLink
            icon="create-outline"
            label="Edit profile"
            onPress={() => router.push("/settings/edit-profile")}
          />
          <QuickLink
            icon="shield-checkmark-outline"
            label="Verification"
            onPress={() => router.push("/settings/verification")}
          />
          <QuickLink
            icon="notifications-outline"
            label="Notifications"
            onPress={() => router.push("/settings/notifications")}
          />
          <QuickLink
            icon="lock-closed-outline"
            label="Change password"
            onPress={() => router.push("/settings/change-password")}
          />
        </SectionCard>

        {/* ── Logout ── */}
        <Pressable
          style={({ pressed }) => [
            styles.logoutBtn,
            pressed && { opacity: 0.85 },
          ]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={18} color="#fff" />
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Small components ──────────────────────────────────────────────────────────
function DetailRow({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIconWrap}>
        <Ionicons name={icon as any} size={16} color="rgba(255,255,255,0.55)" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

function QuickLink({
  icon,
  label,
  onPress,
}: {
  icon: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.quickLink,
        pressed && { backgroundColor: "rgba(255,255,255,0.04)" },
      ]}
      onPress={onPress}
    >
      <View style={styles.quickLinkIcon}>
        <Ionicons name={icon as any} size={17} color="#EAD0F7" />
      </View>
      <Text style={styles.quickLinkText}>{label}</Text>
      <Ionicons
        name="chevron-forward"
        size={15}
        color="rgba(255,255,255,0.28)"
      />
    </Pressable>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const CARD_BG = "rgba(255,255,255,0.04)";
const BORDER = "rgba(255,255,255,0.08)";

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#070A17" },

  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },

  topBarTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: "#fff",
    letterSpacing: -0.3,
  },

  settingsBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },

  scrollContent: {
    paddingBottom: 20,
  },

  // ── Hero ──
  heroCard: {
    marginHorizontal: 16,
    borderRadius: 28,
    overflow: "hidden",
    height: 260,
    marginBottom: 14,
  },

  heroBg: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
  },

  heroFade: {
    ...StyleSheet.absoluteFillObject,
  },

  avatarArea: {
    position: "absolute",
    top: 20,
    left: 20,
    alignItems: "center",
  },

  avatarWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    overflow: "hidden",
    borderWidth: 3,
    borderColor: "#EC4899",
  },

  avatarImg: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  avatarFallback: {
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(15,23,42,0.9)",
    alignItems: "center",
    justifyContent: "center",
  },

  avatarInitials: {
    fontSize: 32,
    fontWeight: "900",
    color: "#EC4899",
  },

  cameraOverlay: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#EC4899",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#070A17",
  },

  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
    backgroundColor: "rgba(96,165,250,0.18)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(96,165,250,0.3)",
  },

  verifiedText: {
    color: "#60A5FA",
    fontSize: 11,
    fontWeight: "800",
  },

  heroInfo: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
  },

  heroNameRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginBottom: 10,
  },

  heroName: {
    fontSize: 26,
    fontWeight: "900",
    color: "#fff",
  },

  heroAge: {
    fontSize: 22,
    fontWeight: "700",
    color: "rgba(255,255,255,0.7)",
    marginBottom: 2,
  },

  pillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  infoPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },

  infoPillText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    fontWeight: "600",
  },

  // ── Completion ──
  completionCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: CARD_BG,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
  },

  completionTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },

  completionTitle: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 13,
    fontWeight: "700",
  },

  completionPct: {
    color: "#EC4899",
    fontSize: 14,
    fontWeight: "900",
  },

  progressTrack: {
    height: 5,
    borderRadius: 99,
    backgroundColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    borderRadius: 99,
  },

  completeBtn: {
    marginTop: 10,
  },

  completeBtnText: {
    color: "#EAD0F7",
    fontSize: 12.5,
    fontWeight: "800",
  },

  // ── Stats ──
  statsRow: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: CARD_BG,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    paddingVertical: 18,
  },

  statItem: {
    flex: 1,
    alignItems: "center",
  },

  statDivider: {
    width: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
  },

  statValue: {
    color: "#fff",
    fontSize: 19,
    fontWeight: "900",
  },

  statLabel: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 12,
    marginTop: 3,
    fontWeight: "600",
  },

  // ── Section card ──
  sectionCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: CARD_BG,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },

  sectionTitle: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 15,
  },

  sectionAction: {
    color: "#EC4899",
    fontSize: 13,
    fontWeight: "800",
  },

  // ── Bio ──
  bioText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 14.5,
    lineHeight: 22,
  },

  // ── Photos ──
  addPhotoPrompt: {
    height: 110,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "rgba(236,72,153,0.35)",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(236,72,153,0.05)",
  },

  addPhotoPromptText: {
    color: "#EC4899",
    fontWeight: "700",
    fontSize: 13,
  },

  photoAddThumb: {
    width: 86,
    height: 110,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "rgba(236,72,153,0.35)",
    borderStyle: "dashed",
    backgroundColor: "rgba(236,72,153,0.06)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  photoThumb: {
    width: 86,
    height: 110,
    borderRadius: 14,
    overflow: "hidden",
    marginRight: 10,
    position: "relative",
  },

  photoImg: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  mainBadge: {
    position: "absolute",
    bottom: 6,
    left: 6,
    backgroundColor: "rgba(236,72,153,0.85)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },

  mainBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "900",
  },

  photoHint: {
    marginTop: 10,
    color: "rgba(255,255,255,0.3)",
    fontSize: 11.5,
    textAlign: "center",
  },

  // ── Interests ──
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  tag: {
    backgroundColor: "rgba(236,72,153,0.12)",
    borderWidth: 1,
    borderColor: "rgba(236,72,153,0.25)",
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },

  tagText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 13,
    fontWeight: "600",
  },

  // ── Details ──
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.05)",
  },

  detailIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    justifyContent: "center",
  },

  detailLabel: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 11.5,
    fontWeight: "600",
    marginBottom: 2,
  },

  detailValue: {
    color: "rgba(255,255,255,0.88)",
    fontSize: 14,
    fontWeight: "600",
  },

  // ── Location ──
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },

  locationIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },

  locationIconWrapActive: {
    backgroundColor: "rgba(236,72,153,0.12)",
    borderColor: "rgba(236,72,153,0.28)",
  },

  locationLabel: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14.5,
    marginBottom: 2,
  },

  locationSub: {
    color: "rgba(255,255,255,0.48)",
    fontSize: 12.5,
    lineHeight: 17,
  },

  // ── Quick links ──
  quickLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.05)",
  },

  quickLinkIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "rgba(234,208,247,0.1)",
    borderWidth: 1,
    borderColor: "rgba(234,208,247,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },

  quickLinkText: {
    flex: 1,
    color: "#fff",
    fontWeight: "700",
    fontSize: 14.5,
  },

  // ── Logout ──
  logoutBtn: {
    marginHorizontal: 16,
    marginTop: 8,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(239,68,68,0.15)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.3)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  logoutText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
  },
  toggleTrack: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.12)",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  toggleTrackOn: {
    backgroundColor: "rgba(236,72,153,0.4)",
    borderWidth: 1,
    borderColor: "rgba(236,72,153,0.6)",
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  toggleThumbOn: {
    backgroundColor: "#EC4899",
    alignSelf: "flex-end",
  },
  premiumLockBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(236,72,153,0.12)",
    borderWidth: 1,
    borderColor: "rgba(236,72,153,0.25)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  premiumLockText: {
    color: "#EC4899",
    fontSize: 11,
    fontWeight: "900",
  },
  premiumHeroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 8,
    backgroundColor: "rgba(245,158,11,0.15)",
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.3)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  premiumHeroBadgeText: {
    color: "#F59E0B",
    fontSize: 12,
    fontWeight: "900",
  },
  premiumHeroPrompt: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(236,72,153,0.25)",
    alignSelf: "flex-start",
  },
  premiumHeroPromptText: {
    color: "#EC4899",
    fontSize: 12,
    fontWeight: "900",
  },
});
