import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { usePremium } from "@/contexts/PremiumContext";
import PremiumGate from "@/app/premium/PremiumGate";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/utils/apiUrl";

const API_BASE = (API_URL || "http://localhost:5000").replace(/\/+$/, "");

type Stats = {
  profileViewsTotal: number;
  profileViewsThisWeek: number;
  likesReceivedTotal: number;
  likesReceivedThisWeek: number;
  matchesTotal: number;
  matchesThisWeek: number;
  superLikesReceived: number;
};

function StatCard({
  icon,
  label,
  value,
  sub,
  color,
  change,
}: {
  icon: string;
  label: string;
  value: string | number;
  sub?: string;
  color: string;
  change?: number;
}) {
  return (
    <View style={[styles.statCard, { borderColor: `${color}25` }]}>
      <View style={[styles.statIcon, { backgroundColor: `${color}18`, borderColor: `${color}30` }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {sub && <Text style={styles.statSub}>{sub}</Text>}
      {change !== undefined && (
        <View style={[styles.changePill, { backgroundColor: change >= 0 ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)" }]}>
          <Ionicons
            name={change >= 0 ? "trending-up" : "trending-down"}
            size={11}
            color={change >= 0 ? "#22C55E" : "#EF4444"}
          />
          <Text style={[styles.changeText, { color: change >= 0 ? "#22C55E" : "#EF4444" }]}>
            {Math.abs(change)} this week
          </Text>
        </View>
      )}
    </View>
  );
}

export default function AnalyticsScreen() {
  const router = useRouter();
  const { hasFeature } = usePremium();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");

  const fetchStats = async () => {
    setErr("");
    try {
      const token = await AsyncStorage.getItem("amoura_token");
      const res = await fetch(`${API_BASE}/premium/analytics`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to load analytics");
      const data = await res.json();
      setStats(data);
    } catch (e: any) {
      setErr(e?.message || "Could not load analytics");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchStats(); }, []);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={20} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Analytics</Text>
        <View style={{ width: 40 }} />
      </View>

      <PremiumGate
        feature="analytics"
        mode="card"
        title="Profile Analytics"
        subtitle="See who viewed your profile and how many likes you received. Upgrade to Premium to unlock."
        style={styles.gateCard}
      >
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color="#EC4899" size="large" />
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => { setRefreshing(true); fetchStats(); }}
                tintColor="#EC4899"
              />
            }
            contentContainerStyle={styles.scroll}
          >
            {/* Summary hero */}
            <LinearGradient
              colors={["rgba(236,72,153,0.18)", "rgba(168,85,247,0.12)", "rgba(7,10,23,0.0)"]}
              style={styles.summaryCard}
            >
              <Text style={styles.summaryTitle}>Your profile is active 🔥</Text>
              <Text style={styles.summarySub}>
                Here's how your profile performed
              </Text>
            </LinearGradient>

            {err ? (
              <Text style={styles.err}>{err}</Text>
            ) : (
              <>
                {/* Stats grid */}
                <View style={styles.grid}>
                  <StatCard
                    icon="eye"
                    label="Profile Views"
                    value={stats?.profileViewsTotal ?? 0}
                    sub="All time"
                    color="#60A5FA"
                    change={stats?.profileViewsThisWeek}
                  />
                  <StatCard
                    icon="heart"
                    label="Likes Received"
                    value={stats?.likesReceivedTotal ?? 0}
                    sub="All time"
                    color="#EC4899"
                    change={stats?.likesReceivedThisWeek}
                  />
                  <StatCard
                    icon="people"
                    label="Matches"
                    value={stats?.matchesTotal ?? 0}
                    sub="All time"
                    color="#22C55E"
                    change={stats?.matchesThisWeek}
                  />
                  <StatCard
                    icon="flash"
                    label="Super Likes"
                    value={stats?.superLikesReceived ?? 0}
                    sub="Received"
                    color="#F59E0B"
                  />
                </View>

                {/* Tips */}
                <View style={styles.tipsCard}>
                  <Text style={styles.tipsTitle}>💡 Boost your profile</Text>
                  <View style={styles.tip}>
                    <Ionicons name="images-outline" size={15} color="#60A5FA" />
                    <Text style={styles.tipText}>
                      Profiles with 4+ photos get 3× more likes
                    </Text>
                  </View>
                  <View style={styles.tip}>
                    <Ionicons name="create-outline" size={15} color="#A855F7" />
                    <Text style={styles.tipText}>
                      A bio increases your match rate by 40%
                    </Text>
                  </View>
                  <View style={styles.tip}>
                    <Ionicons name="flash-outline" size={15} color="#F59E0B" />
                    <Text style={styles.tipText}>
                      Adding interests helps match with compatible people
                    </Text>
                  </View>
                </View>
              </>
            )}

            <View style={{ height: 80 }} />
          </ScrollView>
        )}
      </PremiumGate>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#070A17" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 14,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { color: "#fff", fontSize: 18, fontWeight: "900" },

  gateCard: { flex: 1, margin: 16 },

  loadingWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80 },

  scroll: { paddingHorizontal: 16 },

  summaryCard: {
    borderRadius: 22,
    padding: 20,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "rgba(236,72,153,0.15)",
  },
  summaryTitle: { color: "#fff", fontSize: 19, fontWeight: "900", marginBottom: 4 },
  summarySub: { color: "rgba(255,255,255,0.55)", fontSize: 13.5 },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 18,
  },
  statCard: {
    width: "47%",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  statIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  statValue: { color: "#fff", fontSize: 28, fontWeight: "900" },
  statLabel: { color: "rgba(255,255,255,0.55)", fontSize: 12.5, fontWeight: "600" },
  statSub: { color: "rgba(255,255,255,0.3)", fontSize: 11 },
  changePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  changeText: { fontSize: 11, fontWeight: "800" },

  tipsCard: {
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    padding: 16,
    gap: 12,
  },
  tipsTitle: { color: "#fff", fontWeight: "800", fontSize: 14.5 },
  tip: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  tipText: { flex: 1, color: "rgba(255,255,255,0.6)", fontSize: 13, lineHeight: 18 },

  err: { color: "rgba(255,100,100,0.9)", textAlign: "center", fontWeight: "700", padding: 20 },
});
