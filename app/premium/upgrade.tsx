import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Dimensions,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { usePremium } from "@/contexts/PremiumContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/utils/apiUrl";

const { width } = Dimensions.get("window");
const API_BASE = (API_URL || "http://localhost:5000").replace(/\/+$/, "");

// ── Plan config ───────────────────────────────────────────────────────────────
const PLANS = [
  {
    id: "premium",
    label: "Premium",
    price: "₦2,500",
    period: "/ month",
    badge: null,
    color: "#EC4899",
    gradient: ["#EC4899", "#A855F7"] as const,
    description: "Everything you need to find your match",
  },
  {
    id: "premium_plus",
    label: "Premium+",
    price: "₦5,000",
    period: "/ month",
    badge: "BEST VALUE",
    color: "#F59E0B",
    gradient: ["#F59E0B", "#EF4444"] as const,
    description: "All features + priority in discovery",
  },
] as const;

// ── Feature list ──────────────────────────────────────────────────────────────
const FEATURES = [
  {
    icon: "eye",
    title: "See who likes you",
    desc: "View everyone who liked your profile — no blur, no guessing.",
    color: "#EC4899",
  },
  {
    icon: "infinite",
    title: "Unlimited swipes",
    desc: "Free accounts get 30 swipes/day. Go unlimited with Premium.",
    color: "#A855F7",
  },
  {
    icon: "options",
    title: "Advanced filters",
    desc: "Filter by age range, distance, and gender preferences.",
    color: "#60A5FA",
  },
  {
    icon: "eye-off",
    title: "Incognito mode",
    desc: "Disappear from discovery. Only people you like can see you.",
    color: "#34D399",
  },
  {
    icon: "bar-chart",
    title: "Profile analytics",
    desc: "See how many people viewed your profile and liked you.",
    color: "#FBBF24",
  },
] as const;

// ── Component ─────────────────────────────────────────────────────────────────
export default function PremiumUpgradeScreen() {
  const router = useRouter();
  const { plan, refresh } = usePremium();
  const [selected, setSelected] = useState<"premium" | "premium_plus">("premium");
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      // ── PAYSTACK INTEGRATION POINT ──────────────────────────────────────
      // When ready, initialize a Paystack transaction here:
      //
      // const token = await AsyncStorage.getItem("amoura_token");
      // const res = await fetch(`${API_BASE}/premium/initiate`, {
      //   method: "POST",
      //   headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      //   body: JSON.stringify({ plan: selected }),
      // });
      // const { authorizationUrl, reference } = await res.json();
      // Open authorizationUrl in WebBrowser, then verify reference
      // ────────────────────────────────────────────────────────────────────

      // For now — simulate a successful upgrade (remove this in production)
      const token = await AsyncStorage.getItem("amoura_token");
      await fetch(`${API_BASE}/premium/activate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ plan: selected }),
      });

      await refresh();
      Alert.alert(
        "Welcome to Premium! 🎉",
        "Your account has been upgraded. Enjoy all premium features.",
        [{ text: "Let's go!", onPress: () => router.back() }]
      );
    } catch (e: any) {
      Alert.alert("Upgrade failed", e?.message || "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const alreadyPremium = plan !== "free";

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={20} color="rgba(255,255,255,0.8)" />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Hero */}
        <LinearGradient
          colors={["rgba(236,72,153,0.18)", "rgba(168,85,247,0.10)", "transparent"]}
          style={styles.heroGrad}
        >
          <View style={styles.crownWrap}>
            <LinearGradient colors={["#F59E0B", "#EC4899"]} style={styles.crownBg}>
              <Ionicons name="diamond" size={32} color="#fff" />
            </LinearGradient>
          </View>
          <Text style={styles.heroTitle}>Amoura Premium</Text>
          <Text style={styles.heroSub}>
            Unlock every feature and find your match faster
          </Text>
        </LinearGradient>

        {/* Already premium */}
        {alreadyPremium && (
          <View style={styles.activeCard}>
            <Ionicons name="checkmark-circle" size={20} color="#22C55E" />
            <Text style={styles.activeText}>
              You're on <Text style={{ color: "#22C55E", fontWeight: "900" }}>{plan === "premium_plus" ? "Premium+" : "Premium"}</Text> — all features unlocked!
            </Text>
          </View>
        )}

        {/* Features */}
        <Text style={styles.sectionLabel}>What you get</Text>
        <View style={styles.featuresList}>
          {FEATURES.map((f) => (
            <View key={f.icon} style={styles.featureRow}>
              <View style={[styles.featureIcon, { backgroundColor: `${f.color}22`, borderColor: `${f.color}44` }]}>
                <Ionicons name={f.icon as any} size={18} color={f.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Plan selector */}
        {!alreadyPremium && (
          <>
            <Text style={styles.sectionLabel}>Choose your plan</Text>
            <View style={styles.plansRow}>
              {PLANS.map((p) => (
                <Pressable
                  key={p.id}
                  style={[styles.planCard, selected === p.id && styles.planCardActive]}
                  onPress={() => setSelected(p.id)}
                >
                  {p.badge && (
                    <LinearGradient colors={p.gradient} style={styles.planBadge}>
                      <Text style={styles.planBadgeText}>{p.badge}</Text>
                    </LinearGradient>
                  )}
                  {selected === p.id && (
                    <View style={styles.planCheckmark}>
                      <Ionicons name="checkmark-circle" size={18} color={p.color} />
                    </View>
                  )}
                  <Text style={[styles.planName, selected === p.id && { color: p.color }]}>
                    {p.label}
                  </Text>
                  <Text style={styles.planPrice}>{p.price}</Text>
                  <Text style={styles.planPeriod}>{p.period}</Text>
                  <Text style={styles.planDesc}>{p.description}</Text>
                </Pressable>
              ))}
            </View>

            {/* CTA */}
            <Pressable
              style={[styles.ctaBtn, loading && { opacity: 0.7 }]}
              onPress={handleUpgrade}
              disabled={loading}
            >
              <LinearGradient
                colors={selected === "premium_plus" ? ["#F59E0B", "#EF4444"] : ["#EC4899", "#A855F7"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.ctaGrad}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="diamond" size={18} color="#fff" />
                    <Text style={styles.ctaText}>
                      Get {selected === "premium_plus" ? "Premium+" : "Premium"}
                    </Text>
                  </>
                )}
              </LinearGradient>
            </Pressable>

            <Text style={styles.disclaimer}>
              Subscription renews monthly. Cancel anytime. Paystack handles payment securely.
            </Text>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#070A17" },

  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    alignItems: "flex-end",
  },

  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },

  scroll: { paddingHorizontal: 16 },

  heroGrad: {
    borderRadius: 24,
    alignItems: "center",
    paddingVertical: 28,
    paddingHorizontal: 20,
    marginBottom: 20,
  },

  crownWrap: { marginBottom: 14 },

  crownBg: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },

  heroTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: "#fff",
    letterSpacing: -0.3,
    marginBottom: 8,
  },

  heroSub: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 14.5,
    textAlign: "center",
    lineHeight: 21,
    maxWidth: 260,
  },

  activeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(34,197,94,0.1)",
    borderWidth: 1,
    borderColor: "rgba(34,197,94,0.25)",
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
  },

  activeText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
  },

  sectionLabel: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 11.5,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 14,
  },

  featuresList: {
    gap: 12,
    marginBottom: 28,
  },

  featureRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    padding: 14,
  },

  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  featureTitle: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 14.5,
    marginBottom: 3,
  },

  featureDesc: {
    color: "rgba(255,255,255,0.52)",
    fontSize: 13,
    lineHeight: 18,
  },

  plansRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },

  planCard: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.1)",
    padding: 16,
    position: "relative",
  },

  planCardActive: {
    borderColor: "rgba(236,72,153,0.6)",
    backgroundColor: "rgba(236,72,153,0.08)",
  },

  planBadge: {
    position: "absolute",
    top: -10,
    alignSelf: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },

  planBadgeText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  planCheckmark: {
    position: "absolute",
    top: 10,
    right: 10,
  },

  planName: {
    color: "rgba(255,255,255,0.7)",
    fontWeight: "900",
    fontSize: 15,
    marginBottom: 6,
    marginTop: 8,
  },

  planPrice: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "900",
  },

  planPeriod: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },

  planDesc: {
    color: "rgba(255,255,255,0.48)",
    fontSize: 12,
    lineHeight: 17,
  },

  ctaBtn: {
    borderRadius: 18,
    overflow: "hidden",
    marginBottom: 12,
  },

  ctaGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 17,
  },

  ctaText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 0.3,
  },

  disclaimer: {
    color: "rgba(255,255,255,0.3)",
    fontSize: 11.5,
    textAlign: "center",
    lineHeight: 17,
  },
});
