import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Dimensions,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { patchMe } from "../../api";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";

const { width } = Dimensions.get("window");
const CARD_MAX = 440;

export default function Step7Bio() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [bio, setBio] = useState("");
  const [focused, setFocused] = useState(false);

  const glowAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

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

  const canContinue = bio.trim().length >= 20;

  const genrateBio = () => {
    const sampleBios = [
      "Easygoing, curious, and always open to good conversations.",
      "Enjoys the simple things in life and meaningful connections.",
      "Here for genuine vibes, laughter, and good energy.",
      "A mix of calm moments and spontaneous adventures.",
      "Loves learning new things and meeting interesting people.",
      "Kind heart, open mind, and a soft spot for good company.",
      "Taking life one day at a time and enjoying the journey.",
      "Big on honesty, good communication, and positive vibes.",
      "Enjoys quiet moments, deep talks, and random laughs.",
      "Just someone who values real connections and shared smiles.",
    ];
    const randomBio = sampleBios[Math.floor(Math.random() * sampleBios.length)];
    setBio(randomBio);
  };

  const handleContinue = async () => {
    if (!canContinue) {
      shake();
      return;
    }

    try {
      const updatedUser = await patchMe({
        bio,
        onboardingStep: 7, // ✅ last completed step
      });

      await setUser(updatedUser);
      router.push("/screens/signup/Step8Finish");
    } catch (err: any) {
      console.log("Bio update error:", err.message);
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
                <Text style={styles.stepBadgeText}>Step 7 of 8</Text>
              </View>

              <View style={styles.brandMini}>
                <Ionicons name="create-outline" size={16} color="#EBD7FF" />
              </View>
            </View>

            {/* Header */}
            <View style={styles.headerBubble}>
              <View style={styles.headerIcon}>
                <Ionicons name="sparkles" size={16} color="#0B132B" />
              </View>
              <Text style={styles.headerTitle}>About You</Text>
            </View>

            <Text style={styles.subtitle}>
              Share something short and sweet. People love a vibe check 😄
            </Text>

            {/* Bio input */}
            <View style={styles.bioContainer}>
              <View
                style={[styles.bioBoxWrap, focused && styles.bioBoxFocused]}
              >
                <TextInput
                  style={styles.bioBox}
                  placeholder="Write something that reflects your personality..."
                  placeholderTextColor="rgba(255,255,255,0.45)"
                  multiline
                  maxLength={200}
                  value={bio}
                  onChangeText={setBio}
                  textAlignVertical="top"
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                />
              </View>

              <View style={styles.metaRow}>
                <View style={styles.helperPill}>
                  <Ionicons
                    name={
                      canContinue ? "checkmark-circle" : "information-circle"
                    }
                    size={16}
                    color={
                      canContinue
                        ? "rgba(235,215,255,0.95)"
                        : "rgba(255,255,255,0.75)"
                    }
                  />
                  <Text style={styles.helperText}>
                    {canContinue ? "Good bio!" : "Minimum 20 characters"}
                  </Text>
                </View>

                <Text style={styles.charCount}>{bio.length}/200</Text>
              </View>
            </View>

            <Pressable onPress={genrateBio}>
              <View style={styles.generateBtnOuter}>
                <LinearGradient
                  colors={["rgba(235,215,255,0.15)", "rgba(225,190,231,0.10)"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.generateBtnGradient}
                >
                  <View style={styles.generateBtnContent}>
                    <Ionicons name="filter" size={16} color="#EBD7FF" />
                    <Text style={styles.generateBtnText}>Generate Bio</Text>
                  </View>
                </LinearGradient>
              </View>
            </Pressable>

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

            <Text style={styles.bottomHint}>
              Try: “I’m the type that…” or “My perfect weekend is…” ✨
            </Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const cardWidth = Math.min(width * 0.92, CARD_MAX);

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
    maxWidth: cardWidth,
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

  headerBubble: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "rgba(235,215,255,0.10)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.18)",
    marginTop: 6,
    marginBottom: 12,
    gap: 10,
  },

  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(235,215,255,0.92)",
    borderWidth: 1,
    borderColor: "rgba(11,19,43,0.12)",
  },

  headerTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
    fontFamily: "serif",
    letterSpacing: 0.2,
  },

  subtitle: {
    fontSize: 14,
    color: "rgba(229,231,235,0.88)",
    textAlign: "center",
    marginBottom: 14,
    lineHeight: 21,
  },

  bioContainer: {
    width: "100%",
    marginBottom: 16,
  },

  bioBoxWrap: {
    width: "100%",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.20)",
    backgroundColor: "rgba(9, 13, 28, 0.62)",
    overflow: "hidden",
  },

  bioBoxFocused: {
    borderColor: "rgba(235,215,255,0.55)",
    backgroundColor: "rgba(9, 13, 28, 0.72)",
    shadowColor: "#E1BEE7",
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },

  bioBox: {
    height: 170,
    padding: 16,
    color: "#fff",
    fontSize: 15,
    lineHeight: 20,
  },

  metaRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
    fontWeight: "800",
  },

  charCount: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 12,
    fontWeight: "700",
  },

  generateBtnOuter: {
    marginTop: 10,
    marginBottom: 6,
    borderRadius: 14,
    overflow: "hidden",
  },

  generateBtnGradient: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.22)",
  },

  generateBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },

  generateBtnText: {
    color: "#EBD7FF",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  btnOuter: {
    width: "100%",
    borderRadius: 18,
    overflow: "hidden",
    marginTop: 6,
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
    marginTop: 12,
    textAlign: "center",
    color: "rgba(255,255,255,0.62)",
    fontSize: 12,
    fontWeight: "700",
  },
});
