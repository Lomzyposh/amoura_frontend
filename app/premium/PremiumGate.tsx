import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { PremiumFeature, usePremium } from "@/contexts/PremiumContext";

// ── Props ─────────────────────────────────────────────────────────────────────
type Props = {
  feature: PremiumFeature;
  // What to show when unlocked
  children: React.ReactNode;
  // Custom message for the lock overlay
  title?: string;
  subtitle?: string;
  // How to render the lock — "overlay" blurs content, "banner" shows inline
  mode?: "overlay" | "banner" | "card";
  style?: ViewStyle;
};

// ── Component ─────────────────────────────────────────────────────────────────
export default function PremiumGate({
  feature,
  children,
  title,
  subtitle,
  mode = "overlay",
  style,
}: Props) {
  const { hasFeature } = usePremium();
  const router = useRouter();

  // If user has the feature — just render children
  if (hasFeature(feature)) return <>{children}</>;

  const goUpgrade = () => router.push("/premium/upgrade" as any);

  // ── Banner mode (inline, no overlay) ────────────────────────────────────
  if (mode === "banner") {
    return (
      <Pressable onPress={goUpgrade}>
        <LinearGradient
          colors={["rgba(236,72,153,0.12)", "rgba(168,85,247,0.10)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.banner, style]}
        >
          <View style={styles.bannerIcon}>
            <Ionicons name="diamond" size={16} color="#EC4899" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>{title ?? "Premium feature"}</Text>
            <Text style={styles.bannerSub}>
              {subtitle ?? "Upgrade to unlock this feature"}
            </Text>
          </View>
          <View style={styles.bannerBadge}>
            <Text style={styles.bannerBadgeText}>Upgrade</Text>
          </View>
        </LinearGradient>
      </Pressable>
    );
  }

  // ── Card mode (standalone card) ──────────────────────────────────────────
  if (mode === "card") {
    return (
      <Pressable onPress={goUpgrade} style={[styles.cardWrap, style]}>
        <LinearGradient
          colors={["rgba(236,72,153,0.15)", "rgba(168,85,247,0.10)", "rgba(7,10,23,0.95)"]}
          style={styles.cardGrad}
        >
          <View style={styles.cardIconWrap}>
            <LinearGradient colors={["#EC4899", "#A855F7"]} style={styles.cardIconBg}>
              <Ionicons name="diamond" size={22} color="#fff" />
            </LinearGradient>
          </View>
          <Text style={styles.cardTitle}>{title ?? "Premium Feature"}</Text>
          <Text style={styles.cardSub}>
            {subtitle ?? "Upgrade to Premium to unlock this feature"}
          </Text>
          <LinearGradient
            colors={["#EC4899", "#A855F7"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.cardBtn}
          >
            <Ionicons name="diamond" size={14} color="#fff" />
            <Text style={styles.cardBtnText}>Get Premium</Text>
          </LinearGradient>
        </LinearGradient>
      </Pressable>
    );
  }

  // ── Overlay mode (default) — show blurred children underneath ───────────
  return (
    <View style={[styles.overlayWrap, style]}>
      {/* Blurred content underneath */}
      <View style={styles.blurContent} pointerEvents="none">
        {children}
      </View>

      {/* Lock overlay */}
      <Pressable style={styles.lockOverlay} onPress={goUpgrade}>
        <LinearGradient
          colors={[
            "rgba(7,10,23,0.3)",
            "rgba(7,10,23,0.6)",
            "rgba(7,10,23,0.88)",
          ]}
          style={styles.lockGrad}
        >
          <View style={styles.lockIconWrap}>
            <LinearGradient
              colors={["#EC4899", "#A855F7"]}
              style={styles.lockIconBg}
            >
              <Ionicons name="diamond" size={20} color="#fff" />
            </LinearGradient>
          </View>

          <Text style={styles.lockTitle}>{title ?? "Premium Only"}</Text>
          <Text style={styles.lockSub}>
            {subtitle ?? "Upgrade to unlock this feature"}
          </Text>

          <LinearGradient
            colors={["#EC4899", "#A855F7"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.lockBtn}
          >
            <Ionicons name="diamond" size={14} color="#fff" />
            <Text style={styles.lockBtnText}>Get Premium</Text>
          </LinearGradient>
        </LinearGradient>
      </Pressable>
    </View>
  );
}

// ── Inline upgrade nudge (tiny, used in headers etc) ──────────────────────────
export function PremiumBadge({ onPress }: { onPress?: () => void }) {
  const router = useRouter();
  return (
    <Pressable
      onPress={onPress ?? (() => router.push("/premium/upgrade" as any))}
    >
      <LinearGradient
        colors={["#EC4899", "#A855F7"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.badge}
      >
        <Ionicons name="diamond" size={11} color="#fff" />
        <Text style={styles.badgeText}>Premium</Text>
      </LinearGradient>
    </Pressable>
  );
}

// ── Swipe limit banner (used on home screen) ──────────────────────────────────
export function SwipeLimitBanner({
  remaining,
  onUpgrade,
}: {
  remaining: number;
  onUpgrade: () => void;
}) {
  const pct = remaining / 30; // 30 = FREE_SWIPE_LIMIT
  const isLow = remaining <= 5;
  const isDone = remaining === 0;

  return (
    <Pressable onPress={onUpgrade}>
      <LinearGradient
        colors={
          isDone
            ? ["rgba(239,68,68,0.15)", "rgba(239,68,68,0.08)"]
            : isLow
            ? ["rgba(245,158,11,0.15)", "rgba(245,158,11,0.08)"]
            : ["rgba(255,255,255,0.05)", "rgba(255,255,255,0.03)"]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.swipeBanner}
      >
        <Ionicons
          name={isDone ? "alert-circle" : isLow ? "warning" : "infinite"}
          size={16}
          color={isDone ? "#EF4444" : isLow ? "#F59E0B" : "rgba(255,255,255,0.5)"}
        />
        <Text style={[styles.swipeBannerText, isDone && { color: "#EF4444" }, isLow && { color: "#F59E0B" }]}>
          {isDone
            ? "No swipes left today — Upgrade for unlimited"
            : `${remaining} swipe${remaining !== 1 ? "s" : ""} left today`}
        </Text>
        {(isLow || isDone) && (
          <View style={styles.swipeUpgradeChip}>
            <Text style={styles.swipeUpgradeChipText}>Upgrade</Text>
          </View>
        )}
      </LinearGradient>
    </Pressable>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  // Banner
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(236,72,153,0.25)",
    padding: 14,
  },
  bannerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(236,72,153,0.12)",
    borderWidth: 1,
    borderColor: "rgba(236,72,153,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  bannerTitle: { color: "#fff", fontWeight: "800", fontSize: 14, marginBottom: 2 },
  bannerSub: { color: "rgba(255,255,255,0.5)", fontSize: 12 },
  bannerBadge: {
    backgroundColor: "rgba(236,72,153,0.2)",
    borderWidth: 1,
    borderColor: "rgba(236,72,153,0.4)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  bannerBadgeText: { color: "#EC4899", fontWeight: "900", fontSize: 12 },

  // Card
  cardWrap: { borderRadius: 22, overflow: "hidden" },
  cardGrad: { padding: 24, alignItems: "center", borderRadius: 22 },
  cardIconWrap: { marginBottom: 14 },
  cardIconBg: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { color: "#fff", fontSize: 18, fontWeight: "900", marginBottom: 8 },
  cardSub: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 13.5,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 18,
    maxWidth: 240,
  },
  cardBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 16,
  },
  cardBtnText: { color: "#fff", fontWeight: "900", fontSize: 14 },

  // Overlay
  overlayWrap: { position: "relative", overflow: "hidden" },
  blurContent: { opacity: 0.15 },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
  lockGrad: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  lockIconWrap: { marginBottom: 14 },
  lockIconBg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  lockTitle: { color: "#fff", fontSize: 17, fontWeight: "900", marginBottom: 6 },
  lockSub: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 16,
    maxWidth: 220,
  },
  lockBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 14,
  },
  lockBtnText: { color: "#fff", fontWeight: "900", fontSize: 13.5 },

  // Badge
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: { color: "#fff", fontSize: 11, fontWeight: "900" },

  // Swipe banner
  swipeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    marginHorizontal: 16,
    marginBottom: 8,
  },
  swipeBannerText: {
    flex: 1,
    color: "rgba(255,255,255,0.6)",
    fontSize: 12.5,
    fontWeight: "600",
  },
  swipeUpgradeChip: {
    backgroundColor: "rgba(236,72,153,0.2)",
    borderWidth: 1,
    borderColor: "rgba(236,72,153,0.4)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  swipeUpgradeChipText: { color: "#EC4899", fontWeight: "900", fontSize: 11 },
});
