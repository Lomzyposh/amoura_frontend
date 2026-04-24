import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Pressable,
  Dimensions,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { patchMe } from "@/app/api";

const { width } = Dimensions.get("window");

export default function Step8Finish() {
  const router = useRouter();
  const { setUser } = useAuth();

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const intro = Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]);

    intro.start();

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

    return () => {
      intro.stop();
    };
  }, [scaleAnim, opacityAnim, glowAnim]);

  const handleStart = async () => {
    const updatedUser = await patchMe({
      onboardingStep: 8, // ✅ last completed step (marks onboarding done)
    });
    await setUser(updatedUser);
    try {
      router.replace("/main/home");
    } catch (err) {
      console.log("Finish navigation error:", err);
    }
  };

  return (
    <LinearGradient
      colors={["#0B132B", "#2E1A3F", "#1A0E24"]}
      start={{ x: 0, y: 1 }}
      end={{ x: 1, y: 0 }}
      style={styles.bg}
    >
      <StatusBar barStyle="light-content" />

      {/* Glow blob */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glowBlob,
          {
            opacity: glowAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.18, 0.42],
            }),
            transform: [
              {
                scale: glowAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.96, 1.08],
                }),
              },
            ],
          },
        ]}
      />

      <View style={styles.container}>
        {/* Check circle */}
        <Animated.View
          style={[
            styles.circleOuter,
            {
              transform: [{ scale: scaleAnim }],
              opacity: opacityAnim,
            },
          ]}
        >
          <View style={styles.circleInner}>
            <Ionicons name="checkmark" size={44} color="#0B132B" />
          </View>
        </Animated.View>

        <Animated.Text style={[styles.title, { opacity: opacityAnim }]}>
          Your Profile is Ready!
        </Animated.Text>

        <Animated.Text style={[styles.subtitle, { opacity: opacityAnim }]}>
          You’re all set — now let’s help you meet someone special ✨
        </Animated.Text>

        <Pressable onPress={handleStart}>
          <View style={styles.btnOuter}>
            <LinearGradient
              colors={["#EBD7FF", "#E1BEE7", "#D6B4FF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.btnGradient}
            >
              <View style={styles.btnPressable}>
                <View style={styles.btnLeft}>
                  <Text style={styles.startText}>Start Connecting</Text>
                </View>

                <View style={styles.btnPill}>
                  <Ionicons name="chevron-forward" size={18} color="#0B132B" />
                </View>
              </View>
            </LinearGradient>
          </View>
        </Pressable>

        <Text style={styles.footerHint}>Welcome to Amoura 💜</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  glowBlob: {
    position: "absolute",
    width: 380,
    height: 380,
    borderRadius: 380,
    backgroundColor: "rgba(225,190,231,0.9)",
    top: "18%",
    alignSelf: "center",
  },

  container: {
    alignItems: "center",
    paddingHorizontal: 24,
    width: "100%",
  },

  circleOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.35)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 22,
    shadowColor: "#E1BEE7",
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },

  circleInner: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "rgba(235,215,255,0.95)",
    borderWidth: 1,
    borderColor: "rgba(11,19,43,0.12)",
    justifyContent: "center",
    alignItems: "center",
  },

  title: {
    fontSize: 34,
    fontWeight: "900",
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: 10,
    fontFamily: "serif",
    letterSpacing: 0.2,
  },

  subtitle: {
    fontSize: 16,
    color: "rgba(255,255,255,0.86)",
    textAlign: "center",
    marginBottom: 34,
    lineHeight: 22,
  },

  btnOuter: {
    width: width * 0.86,
    borderRadius: 20,
    overflow: "hidden",
  },

  btnGradient: {
    borderRadius: 20,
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

  startText: {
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

  footerHint: {
    marginTop: 16,
    color: "rgba(255,255,255,0.62)",
    fontSize: 12,
    fontWeight: "700",
  },
});
