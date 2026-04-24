import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { patchMe } from "../../api";
import { useAuth } from "@/contexts/AuthContext";

export default function Step4Preference() {
  const [selected, setSelected] = useState<string | null>(null);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  const router = useRouter();
  const { setUser } = useAuth();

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
        toValue: 1.06,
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

  const options = [
    {
      label: "Men",
      value: "male",
      icon: "male-outline",
      desc: "Show me people who identify as men.",
    },
    {
      label: "Women",
      value: "female",
      icon: "female-outline",
      desc: "Show me people who identify as women.",
    },
    {
      label: "Everyone",
      value: "everyone",
      icon: "people-outline",
      desc: "Show me all available matches.",
    },
  ];

  const handleNext = async () => {
    if (!selected) {
      shake();
      return;
    }

    try {
      const updatedUser = await patchMe({
        interestedIn: [selected],
        onboardingStep: 4,
      });
      await setUser(updatedUser);

      router.replace("/");
    } catch (err: any) {
      console.log("Preference update error:", err.message);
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
                <Text style={styles.stepBadgeText}>Step 4 of 5</Text>
              </View>

              <View style={styles.brandMini}>
                <Ionicons name="heart-outline" size={16} color="#EBD7FF" />
              </View>
            </View>

            {/* Title */}
            <Text style={styles.title}>Who are you interested in?</Text>
            <Text style={styles.subtitle}>
              Select what best fits your preference.
            </Text>

            {/* Options */}
            <View style={styles.optionWrapper}>
              {options.map((opt, index) => {
                const active = selected === opt.value;

                return (
                  <Pressable
                    key={index}
                    onPress={() => {
                      setSelected(opt.value);
                      animate();
                    }}
                    style={{ width: "100%" }}
                  >
                    <Animated.View
                      style={[
                        styles.optionCard,
                        active && styles.optionCardActive,
                        { transform: [{ scale: active ? scaleAnim : 1 }] },
                      ]}
                    >
                      <View style={styles.optionLeft}>
                        <View
                          style={[
                            styles.optionIconWrap,
                            active && styles.optionIconWrapActive,
                          ]}
                        >
                          <Ionicons
                            name={opt.icon as any}
                            size={18}
                            color={
                              active
                                ? "rgba(11,19,43,0.95)"
                                : "rgba(235,215,255,0.9)"
                            }
                          />
                        </View>

                        <View style={{ flex: 1 }}>
                          <Text style={styles.optionText}>{opt.label}</Text>
                          <Text style={styles.optionDesc}>{opt.desc}</Text>
                        </View>
                      </View>

                      <View
                        style={[
                          styles.checkRing,
                          active && styles.checkRingActive,
                        ]}
                      >
                        {active && (
                          <Ionicons
                            name="checkmark"
                            size={14}
                            color="#0B132B"
                          />
                        )}
                      </View>
                    </Animated.View>
                  </Pressable>
                );
              })}
            </View>

            {/* Continue Button */}
            <Pressable disabled={!selected} onPress={handleNext}>
              <View style={[styles.btnOuter, { opacity: selected ? 1 : 0.55 }]}>
                <LinearGradient
                  colors={["#EBD7FF", "#E1BEE7", "#D6B4FF"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.btnGradient}
                >
                  <View style={styles.btnPressable}>
                    <View style={styles.btnLeft}>
                      {/* <Ionicons
                        name="arrow-forward-circle-outline"
                        size={18}
                        color="#0B132B"
                        style={{ marginRight: 8 }}
                      /> */}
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
            Pick your vibe — Amoura will do the matchmaking magic ✨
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
    marginBottom: 14,
    lineHeight: 21,
  },

  optionWrapper: {
    width: "100%",
    marginTop: 8,
    marginBottom: 16,
  },

  optionCard: {
    width: "100%",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.20)",
    backgroundColor: "rgba(9, 13, 28, 0.58)",
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    overflow: "hidden",
  },

  optionCardActive: {
    borderColor: "rgba(235,215,255,0.55)",
    backgroundColor: "rgba(225,190,231,0.16)",
  },

  optionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    paddingRight: 12,
  },

  optionIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.14)",
  },

  optionIconWrapActive: {
    backgroundColor: "rgba(235,215,255,0.9)",
    borderColor: "rgba(11,19,43,0.10)",
  },

  optionText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 4,
  },

  optionDesc: {
    color: "rgba(229,231,235,0.82)",
    fontSize: 13,
    lineHeight: 18,
  },

  checkRing: {
    width: 28,
    height: 28,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.24)",
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },

  checkRingActive: {
    backgroundColor: "rgba(235,215,255,0.95)",
    borderColor: "rgba(11,19,43,0.12)",
  },

  btnOuter: {
    width: "100%",
    borderRadius: 18,
    overflow: "hidden",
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
