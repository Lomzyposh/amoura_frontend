import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  ScrollView,
  TextInput,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { patchMe } from "../../api";
import { useAuth } from "@/contexts/AuthContext";

export default function Step5Hobbies() {
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [focusSearch, setFocusSearch] = useState(false);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  const router = useRouter();
  const { setUser } = useAuth();

  const hobbies = [
    "Reading",
    "Music",
    "Gym",
    "Cooking",
    "Gaming",
    "Movies",
    "Dancing",
    "Fashion",
    "Travel",
    "Photography",
    "Art",
    "Writing",
    "Swimming",
    "Tech",
    "Pets",
  ];

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2600,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 2600,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [glowAnim]);

  const animate = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.08,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: -10,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -8,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 8,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 80,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const toggleHobby = (item: string) => {
    animate();
    if (selected.includes(item)) {
      setSelected(selected.filter((h) => h !== item));
    } else {
      setSelected([...selected, item]);
    }
  };

  const filteredHobbies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return hobbies;
    return hobbies.filter((h) => h.toLowerCase().includes(q));
  }, [search]);

  const canContinue = selected.length >= 2;

  const handleContinue = async () => {
    if (!canContinue) {
      shake();
      return;
    }

    try {
     const updatedUser = await patchMe({
      interests: selected, // <-- your field(s)
      onboardingStep: 5,          // ✅ last completed step
    });

    await setUser(updatedUser);
      router.push("/");
    } catch (err: any) {
      console.log("Hobbies update error:", err.message);
      shake();
    }
  };

  return (
    <ImageBackground
      source={{
        uri: "https://cdn.pixabay.com/photo/2017/07/31/18/11/people-2559659_1280.jpg",
      }}
      style={styles.bg}
      resizeMode="cover"
    >
      <StatusBar barStyle="light-content" />

      <LinearGradient
        colors={[
          "rgba(11,19,43,0.92)",
          "rgba(46,26,63,0.92)",
          "rgba(26,14,36,0.95)",
        ]}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={styles.overlay}
      />

      <View style={styles.vignette} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* floating glow */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.glowBlob,
              {
                opacity: glowAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.2, 0.45],
                }),
                transform: [
                  {
                    scale: glowAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.96, 1.06],
                    }),
                  },
                ],
              },
            ]}
          />

          <Animated.View
            style={[
              styles.card,
              {
                transform: [{ translateX: shakeAnim }],
              },
            ]}
          >
            {/* Step badge */}
            <View style={styles.topRow}>
              <View style={styles.stepBadge}>
                <View style={styles.stepDot} />
                <Text style={styles.stepBadgeText}>Step 5 of 6</Text>
              </View>

              <View style={styles.brandMini}>
                <Ionicons name="sparkles-outline" size={16} color="#EBD7FF" />
              </View>
            </View>

            {/* Title */}
            <Text style={styles.title}>What are your interests?</Text>
            <Text style={styles.subtitle}>
              Pick at least <Text style={styles.subStrong}>2</Text> hobbies that
              describe you best.
            </Text>

            {/* Search bar */}
            <View
              style={[styles.searchBar, focusSearch && styles.searchBarFocused]}
            >
              <Ionicons
                name="search-outline"
                size={20}
                color="rgba(235,215,255,0.9)"
              />
              <TextInput
                placeholder="Search hobbies..."
                placeholderTextColor="rgba(255,255,255,0.45)"
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                onFocus={() => setFocusSearch(true)}
                onBlur={() => setFocusSearch(false)}
              />

              {!!search.trim() && (
                <Pressable
                  onPress={() => setSearch("")}
                  hitSlop={10}
                  style={styles.clearBtn}
                >
                  <Ionicons
                    name="close"
                    size={16}
                    color="rgba(255,255,255,0.85)"
                  />
                </Pressable>
              )}
            </View>

            {/* Selected helper */}
            <View style={styles.helperRow}>
              <View style={styles.helperPill}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={16}
                  color="rgba(235,215,255,0.92)"
                />
                <Text style={styles.helperText}>
                  Selected:{" "}
                  <Text style={styles.helperStrong}>{selected.length}</Text>
                </Text>
              </View>

              {selected.length > 0 && (
                <Pressable onPress={() => setSelected([])} hitSlop={10}>
                  <Text style={styles.link}>Clear</Text>
                </Pressable>
              )}
            </View>

            {/* Chips */}
            <ScrollView
              style={{ marginTop: 14, maxHeight: 230 }}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.chipContainer}>
                {filteredHobbies.map((item, index) => {
                  const active = selected.includes(item);

                  return (
                    <Pressable key={index} onPress={() => toggleHobby(item)}>
                      <Animated.View
                        style={[
                          styles.chip,
                          active ? styles.chipActive : styles.chipInactive,
                          { transform: [{ scale: active ? scaleAnim : 1 }] },
                        ]}
                      >
                        <Ionicons
                          name={active ? "checkmark" : "add"}
                          size={14}
                          color={active ? "#0B132B" : "rgba(255,255,255,0.9)"}
                          style={{ marginRight: 8 }}
                        />
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? "#0B132B" : "#FFFFFF" },
                          ]}
                        >
                          {item}
                        </Text>
                      </Animated.View>
                    </Pressable>
                  );
                })}

                {filteredHobbies.length === 0 && (
                  <View style={styles.emptyState}>
                    <Ionicons
                      name="search-outline"
                      size={18}
                      color="rgba(235,215,255,0.85)"
                    />
                    <Text style={styles.emptyStateText}>
                      No hobbies match “{search}”.
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>

            {/* Continue Button */}
            <Pressable onPress={handleContinue} disabled={!canContinue}>
              <View
                style={[styles.btnOuter, { opacity: canContinue ? 1 : 0.55 }]}
              >
                <LinearGradient
                  colors={["#EBD7FF", "#E1BEE7", "#D6B4FF"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.btnGradient}
                >
                  <View style={styles.btnPressable}>
                    <View style={styles.btnLeft}>
                      <Text style={styles.btnText}>Continue</Text>
                    </View>

                    <View style={styles.btnPill}>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color="#0B132B"
                      />
                    </View>
                  </View>
                </LinearGradient>
              </View>
            </Pressable>
          </Animated.View>

          <Text style={styles.bottomHint}>
            Your hobbies are your “hello” before you even say hi 😄✨
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },

  bg: { flex: 1 },

  overlay: {
    ...StyleSheet.absoluteFillObject,
  },

  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.16)",
  },

  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 44,
    paddingHorizontal: 18,
  },

  glowBlob: {
    position: "absolute",
    width: 340,
    height: 340,
    borderRadius: 340,
    backgroundColor: "rgba(225,190,231,0.85)",
    top: "14%",
    alignSelf: "center",
  },

  card: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    backgroundColor: "rgba(12, 18, 40, 0.62)",
    borderRadius: 28,
    paddingVertical: 22,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: "rgba(235, 215, 255, 0.22)",
    shadowColor: "#E1BEE7",
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    overflow: "hidden",
  },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  stepBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(11,19,43,0.62)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.30)",
  },

  stepDot: {
    width: 7,
    height: 7,
    borderRadius: 99,
    backgroundColor: "rgba(235,215,255,0.95)",
  },

  stepBadgeText: {
    color: "rgba(249,250,251,0.92)",
    fontSize: 11,
    letterSpacing: 0.7,
  },

  brandMini: {
    width: 34,
    height: 34,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.14)",
  },

  title: {
    fontSize: 30,
    fontWeight: "800",
    color: "#FFFFFF",
    fontFamily: "serif",
    letterSpacing: 0.2,
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 14,
    color: "rgba(229,231,235,0.88)",
    marginBottom: 10,
    lineHeight: 21,
  },

  subStrong: {
    color: "rgba(235,215,255,0.95)",
    fontWeight: "900",
  },

  searchBar: {
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.20)",
    backgroundColor: "rgba(9, 13, 28, 0.62)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    overflow: "hidden",
    marginTop: 8,
  },

  searchBarFocused: {
    borderColor: "rgba(235,215,255,0.55)",
    backgroundColor: "rgba(9, 13, 28, 0.72)",
    shadowColor: "#E1BEE7",
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },

  searchInput: {
    flex: 1,
    color: "#fff",
    fontSize: 15,
    marginLeft: 10,
  },

  clearBtn: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.14)",
  },

  helperRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },

  helperPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(235,215,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.16)",
  },

  helperText: {
    color: "rgba(235,215,255,0.9)",
    fontSize: 12.5,
    fontWeight: "700",
  },

  helperStrong: {
    color: "#EBD7FF",
    fontWeight: "900",
  },

  link: {
    color: "rgba(235,215,255,0.95)",
    fontWeight: "900",
    textDecorationLine: "underline",
    textDecorationColor: "rgba(235,215,255,0.65)",
  },

  chipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    paddingBottom: 6,
  },

  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    margin: 7,
  },

  chipInactive: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderColor: "rgba(235,215,255,0.16)",
  },

  chipActive: {
    backgroundColor: "rgba(235,215,255,0.95)",
    borderColor: "rgba(11,19,43,0.12)",
  },

  chipText: {
    fontSize: 14.5,
    fontWeight: "800",
  },

  emptyState: {
    width: "100%",
    marginTop: 10,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: "rgba(235,215,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.16)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  emptyStateText: {
    color: "rgba(235,215,255,0.88)",
    fontSize: 12.5,
    fontWeight: "700",
  },

  btnOuter: {
    width: "100%",
    borderRadius: 18,
    overflow: "hidden",
    marginTop: 16,
  },

  btnGradient: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(11,19,43,0.18)",
  },

  btnPressable: {
    height: 58,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "space-between",
    flexDirection: "row",
  },

  btnLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  btnText: {
    color: "#0B132B",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 0.2,
  },

  btnPill: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(11,19,43,0.12)",
    borderWidth: 1,
    borderColor: "rgba(11,19,43,0.12)",
  },

  bottomHint: {
    marginTop: 18,
    color: "rgba(255,255,255,0.62)",
    fontSize: 12,
    textAlign: "center",
    paddingHorizontal: 18,
  },
});
