import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ImageBackground,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  StatusBar,
  Animated,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { patchMe } from "../../api";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";

export default function Step2DOB() {
  const router = useRouter();
  const { setUser } = useAuth();

  const [dob, setDob] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [focusLike, setFocusLike] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  // Age limits
  const today = new Date();
  const minDate = new Date(1950, 0, 1); // Jan 1, 1950
  const maxDate = new Date(
    today.getFullYear() - 18,
    today.getMonth(),
    today.getDate()
  ); // must be 18+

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

  const handleOpenPicker = () => {
    setFocusLike(true);
    setShowPicker(true);
  };

  const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowPicker(false);
      setFocusLike(false);
    }

    if (event.type === "set" && selectedDate) {
      setDob(selectedDate);
    }

    if (event.type === "dismissed") {
      setFocusLike(false);
    }
  };

  const isAdult = (date: Date | null) => {
    if (!date) return false;
    return date <= maxDate;
  };

  const canContinue = dob !== null && isAdult(dob);

  const handleNext = async () => {
    if (!canContinue || !dob) {
      shake();
      return;
    }

    try {
      const updatedUser = await patchMe({
        dob: dob.toISOString(),
        onboardingStep: 2,
      });

      // ✅ Update AuthContext + AsyncStorage with fresh user
      await setUser(updatedUser);

      router.replace("/");
    } catch (err: any) {
      console.log("DOB update error:", err.message);
      shake();
    }
  };

  const formatDob = (date: Date | null) => {
    if (!date) return "Select your date of birth";
    return date.toLocaleDateString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const helperTone = dob ? (isAdult(dob) ? "good" : "bad") : "neutral";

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
            {/* Step badge + tiny icon */}
            <View style={styles.topRow}>
              <View style={styles.stepBadge}>
                <View style={styles.stepDot} />
                <Text style={styles.stepBadgeText}>Step 2 of 5</Text>
              </View>

              <View style={styles.brandMini}>
                <Ionicons name="calendar-outline" size={16} color="#EBD7FF" />
              </View>
            </View>

            {/* Heading */}
            <Text style={styles.title}>When’s your birthday?</Text>
            <Text style={styles.subtitle}>
              We use this to confirm you’re 18+ and to help personalize your
              experience. Your age isn’t shown by default.
            </Text>

            {/* DOB Field */}
            <View style={styles.form}>
              <Text style={styles.label}>Date of Birth</Text>

              <Pressable onPress={handleOpenPicker}>
                <View
                  style={[
                    styles.inputShell,
                    focusLike && styles.inputShellFocused,
                    !dob && styles.inputShellEmpty,
                    dob && !isAdult(dob) && styles.inputShellDanger,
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
                    name="gift-outline"
                    size={20}
                    color="rgba(235,215,255,0.85)"
                    style={styles.icon}
                  />

                  <Text
                    style={[
                      styles.dobText,
                      !dob && { color: "rgba(255,255,255,0.55)" },
                    ]}
                  >
                    {formatDob(dob)}
                  </Text>

                  <View style={styles.chevWrap}>
                    <Ionicons
                      name="chevron-down"
                      size={18}
                      color="rgba(255,255,255,0.78)"
                    />
                  </View>
                </View>
              </Pressable>

              {/* Helper pill */}
              <View
                style={[
                  styles.helperPill,
                  helperTone === "good" && styles.helperPillGood,
                  helperTone === "bad" && styles.helperPillBad,
                ]}
              >
                <Ionicons
                  name={
                    helperTone === "good"
                      ? "checkmark-circle-outline"
                      : helperTone === "bad"
                      ? "close-circle-outline"
                      : "information-circle-outline"
                  }
                  size={16}
                  color={
                    helperTone === "good"
                      ? "rgba(215,255,225,0.95)"
                      : helperTone === "bad"
                      ? "rgba(255,210,210,0.95)"
                      : "rgba(235,215,255,0.9)"
                  }
                />
                <Text
                  style={[
                    styles.helperText,
                    helperTone === "good" && styles.helperTextGood,
                    helperTone === "bad" && styles.helperTextBad,
                  ]}
                >
                  You must be at least{" "}
                  <Text style={styles.helperHighlight}>18 years old</Text> to
                  use Amoura.
                </Text>
              </View>
            </View>

            {/* Continue button */}
            <Pressable disabled={!canContinue} onPress={handleNext}>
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
          </Animated.View>

          <Text style={styles.bottomHint}>
            Time to tell Amoura your “origin story” 📅✨
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Native Date Picker */}
      {showPicker && (
        <DateTimePicker
          value={dob || maxDate}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={handleChange}
          minimumDate={minDate}
          maximumDate={maxDate}
        />
      )}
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

  form: {
    marginBottom: 16,
  },

  label: {
    color: "rgba(229,231,235,0.82)",
    fontSize: 13,
    marginBottom: 8,
    letterSpacing: 0.25,
  },

  inputShell: {
    width: "100%",
    height: 56,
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

  inputShellEmpty: {
    borderColor: "rgba(235,215,255,0.18)",
  },

  inputShellDanger: {
    borderColor: "rgba(255, 170, 170, 0.45)",
  },

  inputGlow: {
    ...StyleSheet.absoluteFillObject,
  },

  icon: {
    marginRight: 10,
  },

  dobText: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 15,
  },

  chevWrap: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.14)",
  },

  helperPill: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: "rgba(235,215,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.16)",
  },

  helperPillGood: {
    backgroundColor: "rgba(215,255,225,0.10)",
    borderColor: "rgba(215,255,225,0.18)",
  },

  helperPillBad: {
    backgroundColor: "rgba(255,210,210,0.10)",
    borderColor: "rgba(255,210,210,0.18)",
  },

  helperText: {
    flex: 1,
    fontSize: 12.5,
    color: "rgba(235,215,255,0.88)",
    lineHeight: 17,
  },

  helperTextGood: {
    color: "rgba(215,255,225,0.92)",
  },

  helperTextBad: {
    color: "rgba(255,220,220,0.92)",
  },

  helperHighlight: {
    color: "#EBD7FF",
    fontWeight: "800",
    textDecorationLine: "underline",
    textDecorationColor: "rgba(235,215,255,0.55)",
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
