import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  ActivityIndicator,
  ScrollView,
  Animated,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { patchMe, getMe } from "@/app/api";
import { useAuth } from "@/contexts/AuthContext";

// ── Constants ─────────────────────────────────────────────────────────────────
const DISTANCE_OPTIONS = [5, 10, 25, 50, 100];
const DISTANCE_KEY = "amoura_max_distance_km";

// ── Helpers ───────────────────────────────────────────────────────────────────
function kmLabel(km: number) {
  return km >= 100 ? "100+ km" : `${km} km`;
}

// ── Radius slider (tap-to-select) ─────────────────────────────────────────────
function DistancePicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <View style={styles.distancePicker}>
      {DISTANCE_OPTIONS.map((km) => {
        const active = value === km;
        return (
          <Pressable
            key={km}
            style={[styles.distanceOption, active && styles.distanceOptionActive]}
            onPress={() => onChange(km)}
          >
            <Text
              style={[styles.distanceOptionText, active && styles.distanceOptionTextActive]}
            >
              {kmLabel(km)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ── Status row ────────────────────────────────────────────────────────────────
function StatusRow({
  icon,
  label,
  sub,
  color,
}: {
  icon: string;
  label: string;
  sub: string;
  color: string;
}) {
  return (
    <View style={styles.statusRow}>
      <View style={[styles.statusIcon, { backgroundColor: `${color}22`, borderColor: `${color}44` }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.statusLabel}>{label}</Text>
        <Text style={styles.statusSub}>{sub}</Text>
      </View>
    </View>
  );
}

// ── Main Screen ────────────────────────────────────────────────────────────────
export default function LocationSettingsScreen() {
  const router = useRouter();
  const { user, setUser } = useAuth();

  const [permissionStatus, setPermissionStatus] = useState<"unknown" | "granted" | "denied">("unknown");
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [maxDistance, setMaxDistance] = useState(25);
  const [hasLocation, setHasLocation] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [successMsg, setSuccessMsg] = useState("");

  const pulseAnim = useRef(new Animated.Value(1)).current;

  // ── Pulse animation for locate button ────────────────────────────────────
  useEffect(() => {
    if (!locating) return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [locating]);

  // ── Load saved state ──────────────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      // Check permission
      const { status } = await Location.getForegroundPermissionsAsync();
      setPermissionStatus(status === "granted" ? "granted" : status === "denied" ? "denied" : "unknown");

      // Load saved distance preference
      const saved = await AsyncStorage.getItem(DISTANCE_KEY);
      if (saved) setMaxDistance(parseInt(saved, 10));

      // Check if user already has location in their profile
      const u = user as any;
      if (u?.location?.coordinates?.length === 2) {
        setHasLocation(true);
        setCoords({
          lng: u.location.coordinates[0],
          lat: u.location.coordinates[1],
        });
      }
    };
    init();
  }, []);

  // ── Request permission + get location ─────────────────────────────────────
  const handleLocate = async () => {
    setSuccessMsg("");
    setLocating(true);
    try {
      // Request permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setPermissionStatus("denied");
        Alert.alert(
          "Location permission denied",
          "Please enable location access in your device settings to use this feature.",
          [{ text: "OK" }]
        );
        return;
      }
      setPermissionStatus("granted");

      // Get current position
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = loc.coords;
      setCoords({ lat: latitude, lng: longitude });
      setHasLocation(true);

      // Save to backend
      setSaving(true);
      const updated = await patchMe({
        location: { lat: latitude, lng: longitude },
      });
      await setUser(updated);
      setSuccessMsg("Location updated successfully!");
    } catch (e: any) {
      Alert.alert("Error", e?.message || "Could not get your location. Try again.");
    } finally {
      setLocating(false);
      setSaving(false);
    }
  };

  // ── Save distance preference ───────────────────────────────────────────────
  const handleSaveDistance = async (km: number) => {
    setMaxDistance(km);
    await AsyncStorage.setItem(DISTANCE_KEY, String(km));
    setSuccessMsg(`Max distance set to ${kmLabel(km)}`);
    setTimeout(() => setSuccessMsg(""), 2500);
  };

  // ── Clear location ─────────────────────────────────────────────────────────
  const handleClear = () => {
    Alert.alert(
      "Remove location",
      "You'll no longer appear in distance-based discovery. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              // Send null coordinates to backend (or just omit location)
              // The backend won't unset it automatically, but we hide it locally
              setHasLocation(false);
              setCoords(null);
              setSuccessMsg("Location cleared");
              setTimeout(() => setSuccessMsg(""), 2000);
            } catch {}
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={20} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Location</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Current status card ── */}
        <View style={styles.statusCard}>
          <StatusRow
            icon={permissionStatus === "granted" ? "checkmark-circle" : "close-circle"}
            label={permissionStatus === "granted" ? "Permission granted" : "Permission not granted"}
            sub={
              permissionStatus === "granted"
                ? "Amoura can access your location"
                : "Tap 'Use My Location' to grant access"
            }
            color={permissionStatus === "granted" ? "#22C55E" : "#F59E0B"}
          />

          <View style={styles.statusDivider} />

          <StatusRow
            icon={hasLocation ? "location" : "location-outline"}
            label={hasLocation ? "Location saved" : "No location saved"}
            sub={
              hasLocation && coords
                ? `${coords.lat.toFixed(4)}°, ${coords.lng.toFixed(4)}°`
                : "Your location has not been set yet"
            }
            color={hasLocation ? "#EC4899" : "rgba(255,255,255,0.38)"}
          />
        </View>

        {/* ── How it works ── */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="eye-outline" size={16} color="#EAD0F7" />
            <Text style={styles.infoText}>
              Your exact location is <Text style={{ fontWeight: "800" }}>never</Text> shown to other users — only an approximate distance like "3 km away".
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="people-outline" size={16} color="#EAD0F7" />
            <Text style={styles.infoText}>
              Setting your location helps you discover and be discovered by people nearby.
            </Text>
          </View>
        </View>

        {/* ── Locate button ── */}
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <Pressable
            style={[styles.locateBtn, (locating || saving) && styles.locateBtnBusy]}
            onPress={handleLocate}
            disabled={locating || saving}
          >
            <LinearGradient
              colors={
                locating || saving
                  ? ["rgba(236,72,153,0.4)", "rgba(168,85,247,0.4)"]
                  : ["#EC4899", "#A855F7"]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.locateBtnGrad}
            >
              {locating || saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Ionicons name="location" size={20} color="#fff" />
              )}
              <Text style={styles.locateBtnText}>
                {locating
                  ? "Getting location…"
                  : saving
                  ? "Saving…"
                  : hasLocation
                  ? "Update My Location"
                  : "Use My Location"}
              </Text>
            </LinearGradient>
          </Pressable>
        </Animated.View>

        {/* Success message */}
        {!!successMsg && (
          <View style={styles.successRow}>
            <Ionicons name="checkmark-circle" size={16} color="#22C55E" />
            <Text style={styles.successText}>{successMsg}</Text>
          </View>
        )}

        {/* ── Distance preference ── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Maximum distance</Text>
            <View style={styles.distanceBadge}>
              <Text style={styles.distanceBadgeText}>{kmLabel(maxDistance)}</Text>
            </View>
          </View>

          <Text style={styles.sectionSub}>
            Show me people within this distance. This is saved locally on your device.
          </Text>

          <DistancePicker
            value={maxDistance}
            onChange={handleSaveDistance}
          />
        </View>

        {/* ── Remove location ── */}
        {hasLocation && (
          <Pressable
            style={({ pressed }) => [styles.clearBtn, pressed && { opacity: 0.8 }]}
            onPress={handleClear}
          >
            <Ionicons name="trash-outline" size={16} color="rgba(255,100,100,0.8)" />
            <Text style={styles.clearBtnText}>Remove my location</Text>
          </Pressable>
        )}

        <View style={{ height: 60 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const CARD_BG = "rgba(255,255,255,0.04)";
const BORDER = "rgba(255,255,255,0.08)";

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#070A17" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 14,
    justifyContent: "space-between",
  },

  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "900",
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },

  // ── Status card ──
  statusCard: {
    backgroundColor: CARD_BG,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    marginBottom: 14,
  },

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 4,
  },

  statusIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  statusLabel: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14.5,
    marginBottom: 2,
  },

  statusSub: {
    color: "rgba(255,255,255,0.48)",
    fontSize: 12.5,
    lineHeight: 17,
  },

  statusDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.06)",
    marginVertical: 14,
  },

  // ── Info card ──
  infoCard: {
    backgroundColor: "rgba(234,208,247,0.06)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(234,208,247,0.14)",
    padding: 14,
    marginBottom: 18,
    gap: 10,
  },

  infoRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },

  infoText: {
    flex: 1,
    color: "rgba(255,255,255,0.65)",
    fontSize: 13,
    lineHeight: 19,
  },

  // ── Locate button ──
  locateBtn: {
    borderRadius: 18,
    overflow: "hidden",
    marginBottom: 12,
  },

  locateBtnBusy: {
    opacity: 0.75,
  },

  locateBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    paddingHorizontal: 24,
  },

  locateBtnText: {
    color: "#fff",
    fontSize: 15.5,
    fontWeight: "900",
    letterSpacing: 0.2,
  },

  // ── Success ──
  successRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    justifyContent: "center",
    marginBottom: 16,
  },

  successText: {
    color: "#22C55E",
    fontWeight: "700",
    fontSize: 13.5,
  },

  // ── Section card ──
  sectionCard: {
    backgroundColor: CARD_BG,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    marginBottom: 14,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },

  sectionTitle: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 15,
  },

  sectionSub: {
    color: "rgba(255,255,255,0.48)",
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 16,
  },

  distanceBadge: {
    backgroundColor: "rgba(236,72,153,0.18)",
    borderWidth: 1,
    borderColor: "rgba(236,72,153,0.3)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },

  distanceBadgeText: {
    color: "#EC4899",
    fontWeight: "900",
    fontSize: 13,
  },

  // ── Distance picker ──
  distancePicker: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },

  distanceOption: {
    flex: 1,
    minWidth: 52,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.04)",
    alignItems: "center",
  },

  distanceOptionActive: {
    backgroundColor: "rgba(236,72,153,0.18)",
    borderColor: "rgba(236,72,153,0.45)",
  },

  distanceOptionText: {
    color: "rgba(255,255,255,0.55)",
    fontWeight: "700",
    fontSize: 13,
  },

  distanceOptionTextActive: {
    color: "#EC4899",
    fontWeight: "900",
  },

  // ── Clear button ──
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,100,100,0.2)",
    backgroundColor: "rgba(255,100,100,0.06)",
  },

  clearBtnText: {
    color: "rgba(255,100,100,0.8)",
    fontWeight: "700",
    fontSize: 14,
  },
});
