import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Slider from "@react-native-community/slider";

// ── Types ─────────────────────────────────────────────────────────────────────
export type Filters = {
  minAge: number;
  maxAge: number;
  maxDistanceKm: number;
  gender: string; // "" = all, "male", "female", "nonbinary"
};

type Props = {
  visible: boolean;
  filters: Filters;
  onChange: (f: Filters) => void;
  onClose: () => void;
  onApply: (f: Filters) => void;
};

const GENDER_OPTIONS = [
  { label: "Everyone", value: "" },
  { label: "Women", value: "female" },
  { label: "Men", value: "male" },
  { label: "Non-binary", value: "nonbinary" },
];

const DISTANCE_PRESETS = [5, 10, 25, 50, 100];

// ── Component ─────────────────────────────────────────────────────────────────
export default function FilterModal({ visible, filters, onClose, onApply }: Props) {
  const [local, setLocal] = useState<Filters>(filters);

  const update = (patch: Partial<Filters>) =>
    setLocal((prev) => ({ ...prev, ...patch }));

  const reset = () =>
    setLocal({ minAge: 18, maxAge: 50, maxDistanceKm: 50, gender: "" });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        {/* Handle */}
        <View style={styles.handle} />

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Filters</Text>
          <Pressable onPress={reset} style={styles.resetBtn}>
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* ── Age range ── */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="calendar-outline" size={16} color="#EC4899" />
              <Text style={styles.sectionTitle}>Age range</Text>
              <Text style={styles.sectionValue}>
                {local.minAge} – {local.maxAge}
              </Text>
            </View>

            <View style={styles.sliderRow}>
              <Text style={styles.sliderLabel}>Min: {local.minAge}</Text>
              <Slider
                style={styles.slider}
                minimumValue={18}
                maximumValue={local.maxAge - 1}
                step={1}
                value={local.minAge}
                onValueChange={(v) => update({ minAge: Math.round(v) })}
                minimumTrackTintColor="#EC4899"
                maximumTrackTintColor="rgba(255,255,255,0.12)"
                thumbTintColor="#EC4899"
              />
            </View>

            <View style={styles.sliderRow}>
              <Text style={styles.sliderLabel}>Max: {local.maxAge}</Text>
              <Slider
                style={styles.slider}
                minimumValue={local.minAge + 1}
                maximumValue={80}
                step={1}
                value={local.maxAge}
                onValueChange={(v) => update({ maxAge: Math.round(v) })}
                minimumTrackTintColor="#EC4899"
                maximumTrackTintColor="rgba(255,255,255,0.12)"
                thumbTintColor="#EC4899"
              />
            </View>
          </View>

          {/* ── Distance ── */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="location-outline" size={16} color="#60A5FA" />
              <Text style={styles.sectionTitle}>Max distance</Text>
              <Text style={styles.sectionValue}>
                {local.maxDistanceKm >= 100 ? "100+ km" : `${local.maxDistanceKm} km`}
              </Text>
            </View>

            <View style={styles.presetRow}>
              {DISTANCE_PRESETS.map((d) => (
                <Pressable
                  key={d}
                  style={[
                    styles.presetChip,
                    local.maxDistanceKm === d && styles.presetChipActive,
                  ]}
                  onPress={() => update({ maxDistanceKm: d })}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      local.maxDistanceKm === d && styles.presetChipTextActive,
                    ]}
                  >
                    {d >= 100 ? "100+" : d} km
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* ── Gender ── */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="people-outline" size={16} color="#A855F7" />
              <Text style={styles.sectionTitle}>Show me</Text>
            </View>

            <View style={styles.genderRow}>
              {GENDER_OPTIONS.map((g) => (
                <Pressable
                  key={g.value}
                  style={[
                    styles.genderChip,
                    local.gender === g.value && styles.genderChipActive,
                  ]}
                  onPress={() => update({ gender: g.value })}
                >
                  {local.gender === g.value && (
                    <Ionicons name="checkmark" size={13} color="#EC4899" />
                  )}
                  <Text
                    style={[
                      styles.genderChipText,
                      local.gender === g.value && styles.genderChipTextActive,
                    ]}
                  >
                    {g.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={{ height: 12 }} />
        </ScrollView>

        {/* Apply */}
        <Pressable
          onPress={() => onApply(local)}
          style={styles.applyBtn}
        >
          <LinearGradient
            colors={["#EC4899", "#A855F7"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.applyGrad}
          >
            <Text style={styles.applyText}>Apply Filters</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    backgroundColor: "#0B132B",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 36,
    maxHeight: "82%",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 99,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignSelf: "center",
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: { color: "#fff", fontSize: 18, fontWeight: "900" },
  resetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.07)",
  },
  resetText: { color: "rgba(255,255,255,0.6)", fontWeight: "700", fontSize: 13 },

  section: {
    marginBottom: 22,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    padding: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  sectionTitle: { flex: 1, color: "#fff", fontWeight: "800", fontSize: 14.5 },
  sectionValue: { color: "#EC4899", fontWeight: "900", fontSize: 13.5 },

  sliderRow: { marginBottom: 8 },
  sliderLabel: { color: "rgba(255,255,255,0.55)", fontSize: 12, marginBottom: 4 },
  slider: { width: "100%", height: 36 },

  presetRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  presetChipActive: {
    borderColor: "rgba(236,72,153,0.5)",
    backgroundColor: "rgba(236,72,153,0.12)",
  },
  presetChipText: { color: "rgba(255,255,255,0.6)", fontWeight: "700", fontSize: 13 },
  presetChipTextActive: { color: "#EC4899", fontWeight: "900" },

  genderRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  genderChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  genderChipActive: {
    borderColor: "rgba(236,72,153,0.5)",
    backgroundColor: "rgba(236,72,153,0.12)",
  },
  genderChipText: { color: "rgba(255,255,255,0.6)", fontWeight: "700", fontSize: 13 },
  genderChipTextActive: { color: "#EC4899", fontWeight: "900" },

  applyBtn: { borderRadius: 18, overflow: "hidden", marginTop: 10 },
  applyGrad: { paddingVertical: 16, alignItems: "center" },
  applyText: { color: "#fff", fontSize: 15.5, fontWeight: "900" },
});
