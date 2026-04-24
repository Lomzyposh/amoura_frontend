import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TextInput,
  ImageBackground,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { postJSON } from "../api";
import { useAuth } from "@/contexts/AuthContext";

const LoginScreen: React.FC = () => {
  const router = useRouter();
  const { login } = useAuth();

  // Animations
  const loginScale = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  // Form state
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [focusField, setFocusField] = useState<"email" | "password" | null>(
    null
  );

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2400,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 2400,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [glowAnim]);

  const animateScale = (toValue: number) => {
    Animated.spring(loginScale, {
      toValue,
      friction: 5,
      tension: 160,
      useNativeDriver: true,
    }).start();
  };

  const shakeCard = () => {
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

  const handleLogin = async () => {
    if (!email.trim() || !pass.trim()) {
      setError("Please fill in both email and password.");
      shakeCard();
      return;
    }

    try {
      setError(null);

      const res = await postJSON("/auth/login", {
        email: email.trim(),
        password: pass,
      });

      await login(res.token, res.user);

      // ✅ replace prevents the user from going "back" to login screen
      router.replace("/");
    } catch (err: any) {
      console.log("Login error:", err.message);
      setError(err.message || "Unable to login, try again.");
      shakeCard();
    }
  };

  const handleGoToSignup = () => {
    router.push("/screens/signup/Step1Basic");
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

      {/* ✨ Rich Step1-style overlay with depth */}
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

      {/* Soft vignette */}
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
          {/* Floating glow behind card */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.glowBlob,
              {
                opacity: glowAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.25, 0.48],
                }),
                transform: [
                  {
                    scale: glowAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.96, 1.05],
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
            {/* Badge */}
            <View style={styles.badge}>
              <View style={styles.badgeDot} />
              <Ionicons name="sparkles-outline" size={16} color="#EBD7FF" />
              <Text style={styles.badgeText}>Welcome to Amoura</Text>
            </View>

            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>
              Sign in to reconnect, continue conversations, and pick up right
              where you left off.
            </Text>

            {error && (
              <View style={styles.errorBox}>
                <View style={styles.errorIconWrap}>
                  <Ionicons name="warning-outline" size={16} color="#FFD1D1" />
                </View>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* EMAIL */}
            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>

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
                  placeholder="example@email.com"
                  placeholderTextColor="rgba(255,255,255,0.45)"
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  onFocus={() => setFocusField("email")}
                  onBlur={() => setFocusField(null)}
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* PASSWORD */}
            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>

              <View
                style={[
                  styles.inputShell,
                  focusField === "password" && styles.inputShellFocused,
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
                    focusField === "password"
                      ? "rgba(235,215,255,0.95)"
                      : "rgba(235,215,255,0.75)"
                  }
                  style={styles.icon}
                />

                <TextInput
                  placeholder="••••••••"
                  placeholderTextColor="rgba(255,255,255,0.45)"
                  secureTextEntry={!passwordVisible}
                  style={styles.input}
                  value={pass}
                  onChangeText={setPass}
                  onFocus={() => setFocusField("password")}
                  onBlur={() => setFocusField(null)}
                  returnKeyType="done"
                />

                <Pressable
                  onPress={() => setPasswordVisible((prev) => !prev)}
                  hitSlop={10}
                  style={styles.eyeBtn}
                >
                  <Ionicons
                    name={passwordVisible ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color="rgba(255,255,255,0.88)"
                  />
                </Pressable>
              </View>
            </View>

            {/* FORGOT PASSWORD */}
            <Pressable style={styles.forgotWrapper}>
              <Text style={styles.forgot}>Forgot password?</Text>
            </Pressable>

            {/* LOGIN BUTTON */}
            <Animated.View
              style={[
                styles.btnOuter,
                {
                  transform: [{ scale: loginScale }],
                },
              ]}
            >
              <LinearGradient
                colors={["#EBD7FF", "#E1BEE7", "#D6B4FF"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.btnGradient}
              >
                <Pressable
                  style={styles.btnPressable}
                  onPressIn={() => animateScale(1.03)}
                  onPressOut={() => animateScale(1)}
                  onPress={handleLogin}
                >
                  <View style={styles.btnLeft}>
                    <Text style={styles.btnText}>Log in</Text>
                  </View>

                  <View style={styles.btnPill}>
                    <Ionicons name="arrow-forward" size={16} color="#0B132B" />
                  </View>
                </Pressable>
              </LinearGradient>
            </Animated.View>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>new here?</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* SIGN UP */}
            <View style={styles.footerRow}>
              <Text style={styles.accountText}>Don’t have an account?</Text>
              <Pressable onPress={handleGoToSignup} hitSlop={10}>
                <Text style={styles.signUp}>Sign up</Text>
              </Pressable>
            </View>
          </Animated.View>

          <Text style={styles.bottomHint}>
            Love is a login away ✨ (okay okay… I’ll behave)
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bg: { flex: 1 },

  overlay: {
    ...StyleSheet.absoluteFillObject,
  },

  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.18)",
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
    top: "18%",
    alignSelf: "center",
    filter: undefined as any, // ignored in RN; keeps TS quiet in some setups
  },

  // Premium glass card
  card: {
    width: "100%",
    maxWidth: 440,
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingVertical: 22,

    backgroundColor: "rgba(12, 18, 40, 0.62)",
    borderWidth: 1,
    borderColor: "rgba(235, 215, 255, 0.22)",

    shadowColor: "#E1BEE7",
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },

    // subtle inner feel
    overflow: "hidden",
  },

  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(11,19,43,0.62)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.30)",
    marginBottom: 14,
  },

  badgeDot: {
    width: 7,
    height: 7,
    borderRadius: 99,
    backgroundColor: "rgba(235,215,255,0.95)",
  },

  badgeText: {
    color: "rgba(249,250,251,0.92)",
    fontSize: 12,
    letterSpacing: 0.45,
    marginLeft: 4,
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
    marginBottom: 16,
    lineHeight: 21,
  },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(255, 120, 120, 0.12)",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 170, 170, 0.35)",
  },

  errorIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 170, 170, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 170, 170, 0.24)",
  },

  errorText: {
    color: "rgba(255, 220, 220, 0.95)",
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },

  field: {
    width: "100%",
    marginTop: 10,
  },

  label: {
    color: "rgba(229,231,235,0.82)",
    fontSize: 13,
    marginBottom: 8,
    marginTop: 6,
    letterSpacing: 0.25,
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

  eyeBtn: {
    height: 40,
    width: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.14)",
  },

  forgotWrapper: {
    width: "100%",
    alignItems: "flex-end",
    marginTop: 10,
    marginBottom: 16,
  },

  forgot: {
    color: "rgba(235,215,255,0.95)",
    fontSize: 13,
    fontWeight: "700",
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
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(11,19,43,0.12)",
    borderWidth: 1,
    borderColor: "rgba(11,19,43,0.12)",
  },

  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
    marginBottom: 10,
  },

  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(235,215,255,0.18)",
  },

  dividerText: {
    color: "rgba(229,231,235,0.75)",
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },

  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
    paddingBottom: 2,
  },

  accountText: {
    color: "rgba(255,255,255,0.84)",
    fontSize: 14,
    marginRight: 6,
  },

  signUp: {
    color: "rgba(235,215,255,0.95)",
    fontSize: 14,
    fontWeight: "800",
    textDecorationLine: "underline",
    textDecorationColor: "rgba(235,215,255,0.75)",
  },

  bottomHint: {
    marginTop: 18,
    color: "rgba(255,255,255,0.62)",
    fontSize: 12,
    textAlign: "center",
    paddingHorizontal: 18,
  },
});
