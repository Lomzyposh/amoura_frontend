import React, { useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Animated,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from "react-native";
import Checkbox from "expo-checkbox";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { postJSON } from "../../api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "@/contexts/AuthContext";

export default function Step1Basic() {
  const router = useRouter();
  const { login } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [checked, setChecked] = useState(false);

  const [focusField, setFocusField] = useState<
    "name" | "email" | "pass" | "confirm" | null
  >(null);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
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
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -8,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 8,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 70,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const passwordStatus = useMemo(() => {
    if (!pass && !confirm) return null;
    if (!pass || !confirm) return "incomplete";
    if (pass === confirm) return "match";
    return "mismatch";
  }, [pass, confirm]);


  const handleNext = async () => {
    if (
      !fullName.trim() ||
      !email.trim() ||
      !pass.trim() ||
      !confirm.trim() ||
      !checked ||
      pass !== confirm
    ) {
      shake();
      return;
    }

    try {
      const res = await postJSON("/auth/register", {
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password: pass,
      });

      // ✅ sets token + user in context & storage
      await login(res.token, res.user);

      // ✅ let the GLOBAL GUARD choose the right next screen
      router.replace("/");
    } catch (err: any) {
      console.log("Register error:", err);
      shake();
    }
  };

  const canContinue =
    fullName.trim() &&
    email.trim() &&
    pass.trim() &&
    confirm.trim() &&
    checked &&
    pass === confirm;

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
          {/* Soft floating glow */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.glowBlob,
              {
                opacity: glowAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.22, 0.45],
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
            style={[styles.card, { transform: [{ translateX: shakeAnim }] }]}
          >
            {/* Step indicator */}
            <View style={styles.topRow}>
              <View style={styles.stepBadge}>
                <View style={styles.stepDot} />
                <Text style={styles.stepBadgeText}>Step 1 of 5</Text>
              </View>

              <View style={styles.brandMini}>
                <Ionicons name="heart-outline" size={16} color="#EBD7FF" />
              </View>
            </View>

            {/* Page heading */}
            <Text style={styles.title}>Create your account</Text>
            <Text style={styles.subtitle}>
              Let’s set up your profile. This helps us personalize your Amoura
              experience.
            </Text>

            {/* FORM FIELDS */}
            <View style={{ marginTop: 10 }}>
              {/* Full Name */}
              <Text style={styles.label}>Full Name</Text>
              <View
                style={[
                  styles.inputShell,
                  focusField === "name" && styles.inputShellFocused,
                ]}
              >
                <LinearGradient
                  colors={[
                    "rgba(225,190,231,0.20)",
                    "rgba(225,190,231,0.06)",
                    "rgba(11,19,43,0.0)",
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.inputGlow}
                />

                <Ionicons
                  name="person-outline"
                  size={20}
                  color={
                    focusField === "name"
                      ? "rgba(235,215,255,0.95)"
                      : "rgba(235,215,255,0.75)"
                  }
                  style={styles.icon}
                />

                <TextInput
                  placeholder="Enter your full name"
                  placeholderTextColor="rgba(255,255,255,0.45)"
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  onFocus={() => setFocusField("name")}
                  onBlur={() => setFocusField(null)}
                  returnKeyType="next"
                />
              </View>

              {/* Email */}
              <Text style={styles.label}>Email Address</Text>
              <View
                style={[
                  styles.inputShell,
                  focusField === "email" && styles.inputShellFocused,
                ]}
              >
                <LinearGradient
                  colors={[
                    "rgba(225,190,231,0.20)",
                    "rgba(225,190,231,0.06)",
                    "rgba(11,19,43,0.0)",
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.inputGlow}
                />

                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={
                    focusField === "email"
                      ? "rgba(235,215,255,0.95)"
                      : "rgba(235,215,255,0.75)"
                  }
                  style={styles.icon}
                />

                <TextInput
                  placeholder="example@mail.com"
                  placeholderTextColor="rgba(255,255,255,0.45)"
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  onFocus={() => setFocusField("email")}
                  onBlur={() => setFocusField(null)}
                  returnKeyType="next"
                />
              </View>

              {/* Password */}
              <Text style={styles.label}>Password</Text>
              <View
                style={[
                  styles.inputShell,
                  focusField === "pass" && styles.inputShellFocused,
                ]}
              >
                <LinearGradient
                  colors={[
                    "rgba(225,190,231,0.20)",
                    "rgba(225,190,231,0.06)",
                    "rgba(11,19,43,0.0)",
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.inputGlow}
                />

                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={
                    focusField === "pass"
                      ? "rgba(235,215,255,0.95)"
                      : "rgba(235,215,255,0.75)"
                  }
                  style={styles.icon}
                />

                <TextInput
                  placeholder="Create password"
                  placeholderTextColor="rgba(255,255,255,0.45)"
                  secureTextEntry
                  style={styles.input}
                  value={pass}
                  onChangeText={setPass}
                  onFocus={() => setFocusField("pass")}
                  onBlur={() => setFocusField(null)}
                  returnKeyType="next"
                />
              </View>

              {/* Confirm Password */}
              <View style={styles.confirmRow}>
                <Text style={styles.label}>Confirm Password</Text>

                {passwordStatus === "match" && (
                  <View style={styles.statusPill}>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={14}
                      color="rgba(215,255,225,0.95)"
                    />
                    <Text style={styles.statusPillText}>Matched</Text>
                  </View>
                )}

                {passwordStatus === "mismatch" && (
                  <View style={[styles.statusPill, styles.statusPillBad]}>
                    <Ionicons
                      name="close-circle-outline"
                      size={14}
                      color="rgba(255,210,210,0.95)"
                    />
                    <Text
                      style={[
                        styles.statusPillText,
                        { color: "rgba(255,210,210,0.95)" },
                      ]}
                    >
                      Not matching
                    </Text>
                  </View>
                )}
              </View>

              <View
                style={[
                  styles.inputShell,
                  focusField === "confirm" && styles.inputShellFocused,
                  passwordStatus === "mismatch" && styles.inputShellDanger,
                ]}
              >
                <LinearGradient
                  colors={[
                    "rgba(225,190,231,0.20)",
                    "rgba(225,190,231,0.06)",
                    "rgba(11,19,43,0.0)",
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.inputGlow}
                />

                <Ionicons
                  name="shield-checkmark-outline"
                  size={20}
                  color={
                    focusField === "confirm"
                      ? "rgba(235,215,255,0.95)"
                      : "rgba(235,215,255,0.75)"
                  }
                  style={styles.icon}
                />

                <TextInput
                  placeholder="Re-enter password"
                  placeholderTextColor="rgba(255,255,255,0.45)"
                  secureTextEntry
                  style={styles.input}
                  value={confirm}
                  onChangeText={setConfirm}
                  onFocus={() => setFocusField("confirm")}
                  onBlur={() => setFocusField(null)}
                  returnKeyType="done"
                />
              </View>
            </View>

            {/* TERMS CHECKBOX */}
            <View style={styles.checkboxRow}>
              <View style={styles.checkboxShell}>
                <Checkbox
                  value={checked}
                  onValueChange={setChecked}
                  color={checked ? "#EBD7FF" : undefined}
                />
              </View>

              <Text style={styles.checkText}>
                I agree to the{" "}
                <Text style={styles.link}>Terms & Conditions</Text>
              </Text>
            </View>

            {/* Continue Button */}
            <Pressable onPress={handleNext} disabled={!canContinue}>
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

            <Text style={styles.bottomText}>
              Already have an account?{" "}
              <Text
                style={styles.link}
                onPress={() => router.push("/screens/login")}
              >
                Log In
              </Text>
            </Text>
          </Animated.View>

          <Text style={styles.bottomHint}>
            Your story starts here ✨ (no pressure… okay small pressure 😄)
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },

  bg: {
    flex: 1,
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 1,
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
    color: "#FFFFFF",
    fontWeight: "800",
    letterSpacing: 0.2,
    marginBottom: 8,
    fontFamily: "serif",
  },

  subtitle: {
    fontSize: 14,
    color: "rgba(229,231,235,0.88)",
    marginBottom: 10,
    lineHeight: 21,
  },

  label: {
    color: "rgba(229,231,235,0.82)",
    fontSize: 13,
    marginBottom: 8,
    marginTop: 10,
    letterSpacing: 0.25,
  },

  confirmRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },

  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(215,255,225,0.10)",
    borderWidth: 1,
    borderColor: "rgba(215,255,225,0.22)",
  },

  statusPillBad: {
    backgroundColor: "rgba(255,210,210,0.10)",
    borderColor: "rgba(255,210,210,0.20)",
  },

  statusPillText: {
    color: "rgba(215,255,225,0.95)",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  inputShell: {
    width: "100%",
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.20)",
    backgroundColor: "rgba(9, 13, 28, 0.62)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    overflow: "hidden",
  },

  inputShellFocused: {
    borderColor: "rgba(235,215,255,0.55)",
    backgroundColor: "rgba(9, 13, 28, 0.72)",
    shadowColor: "#E1BEE7",
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },

  inputShellDanger: {
    borderColor: "rgba(255, 170, 170, 0.45)",
  },

  inputGlow: {
    ...StyleSheet.absoluteFillObject,
    opacity: 1,
  },

  icon: {
    marginRight: 10,
  },

  input: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 15,
    paddingVertical: 0,
  },

  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
    marginBottom: 18,
    gap: 10,
  },

  checkboxShell: {
    width: 34,
    height: 34,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.14)",
  },

  checkText: {
    flex: 1,
    color: "rgba(255,255,255,0.84)",
    fontSize: 14,
    lineHeight: 19,
  },

  link: {
    color: "rgba(235,215,255,0.95)",
    fontWeight: "800",
    textDecorationLine: "underline",
    textDecorationColor: "rgba(235,215,255,0.70)",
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

  bottomText: {
    marginTop: 14,
    color: "rgba(255,255,255,0.80)",
    fontSize: 14,
    textAlign: "center",
  },

  bottomHint: {
    marginTop: 18,
    color: "rgba(255,255,255,0.62)",
    fontSize: 12,
    textAlign: "center",
    paddingHorizontal: 18,
  },
});
