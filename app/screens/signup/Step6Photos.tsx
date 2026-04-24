import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  Animated,
  Dimensions,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { patchMe } from "../../api";
import { uploadToCloudinary } from "@/utils/cloudinary";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";

const { width } = Dimensions.get("window");
const CARD_MAX = 440;

export default function Step6Photos() {
  const router = useRouter();
  const { setUser } = useAuth();

  const [photos, setPhotos] = useState<(string | null)[]>([
    null,
    null,
    null,
    null,
    null,
  ]);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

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

  const pickImage = async (index: number) => {
    animate();

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      const arr = [...photos];
      arr[index] = uri;
      setPhotos(arr);
    }
  };

  const canContinue = photos.some((p) => p !== null);

  const handleSkip = async () => {
    try {
      // ✅ Mark step as completed even without photos
      const updatedUser = await patchMe({
        onboardingStep: 6,
        photos: [], // optional; only include if your backend expects it
      });

      await setUser(updatedUser);

      // ✅ let the global guard route them to Step7
      router.replace("/");
    } catch (err: any) {
      console.log("Skip photos error:", err.message);
    }
  };

  const handleContinue = async () => {
    if (!canContinue) return;

    try {
      const selected = photos.filter((p) => p !== null) as string[];

      const uploadedUrls: string[] = [];
      for (const uri of selected) {
        const url = await uploadToCloudinary(uri);
        uploadedUrls.push(url);
      }

      const formatted = uploadedUrls.map((url, index) => ({
        url,
        order: index,
      }));

      const updatedUser = await patchMe({
        photos: formatted, // <-- your uploaded photo URLs/ids
        onboardingStep: 6, // ✅ last completed step
      });

      await setUser(updatedUser);
      router.push("/");
    } catch (err: any) {
      console.log("Photo upload error:", err.message);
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

          <View style={styles.card}>
            {/* Step badge */}
            <View style={styles.topRow}>
              <View style={styles.stepBadge}>
                <View style={styles.stepDot} />
                <Text style={styles.stepBadgeText}>Step 6 of 7</Text>
              </View>

              <View style={styles.brandMini}>
                <Ionicons name="images-outline" size={16} color="#EBD7FF" />
              </View>
            </View>
            <Pressable onPress={handleSkip} style={styles.skipBtn}>
              <Text style={styles.skipText}>Skip for now</Text>
            </Pressable>

            {/* Title */}
            <Text style={styles.title}>Add your photos</Text>
            <Text style={styles.subtitle}>
              Your first photo is your main profile picture.
            </Text>

            {/* MAIN IMAGE LARGE */}
            <Pressable
              onPress={() => pickImage(0)}
              style={[
                styles.mainPhoto,
                !photos[0] && styles.emptyBox,
                photos[0] && styles.filledBox,
              ]}
            >
              {photos[0] ? (
                <>
                  <Image source={{ uri: photos[0] }} style={styles.photoMain} />
                  <View style={styles.mainTag}>
                    <Ionicons name="star" size={12} color="#0B132B" />
                    <Text style={styles.mainTagText}>Main</Text>
                  </View>
                  <View style={styles.editOverlay}>
                    <Ionicons name="pencil" size={14} color="#0B132B" />
                  </View>
                </>
              ) : (
                <View style={styles.emptyInner}>
                  <View style={styles.plusRing}>
                    <Ionicons
                      name="add"
                      size={26}
                      color="rgba(255,255,255,0.9)"
                    />
                  </View>
                  <Text style={styles.emptyText}>Tap to add main photo</Text>
                </View>
              )}
            </Pressable>

            {/* 2 MEDIUM IMAGES */}
            <View style={styles.row}>
              {[1, 2].map((i) => (
                <Pressable
                  key={i}
                  onPress={() => pickImage(i)}
                  style={[
                    styles.mediumPhoto,
                    !photos[i] && styles.emptyBox,
                    photos[i] && styles.filledBox,
                  ]}
                >
                  {photos[i] ? (
                    <>
                      <Image source={{ uri: photos[i] }} style={styles.photo} />
                      <View style={styles.editOverlaySmall}>
                        <Ionicons name="pencil" size={13} color="#0B132B" />
                      </View>
                    </>
                  ) : (
                    <Ionicons
                      name="add"
                      size={22}
                      color="rgba(255,255,255,0.75)"
                    />
                  )}
                </Pressable>
              ))}
            </View>

            {/* 2 SMALL IMAGES */}
            <View style={styles.row}>
              {[3, 4].map((i) => (
                <Pressable
                  key={i}
                  onPress={() => pickImage(i)}
                  style={[
                    styles.smallPhoto,
                    !photos[i] && styles.emptyBox,
                    photos[i] && styles.filledBox,
                  ]}
                >
                  {photos[i] ? (
                    <>
                      <Image source={{ uri: photos[i] }} style={styles.photo} />
                      <View style={styles.editOverlaySmall}>
                        <Ionicons name="pencil" size={13} color="#0B132B" />
                      </View>
                    </>
                  ) : (
                    <Ionicons
                      name="add"
                      size={20}
                      color="rgba(255,255,255,0.75)"
                    />
                  )}
                </Pressable>
              ))}
            </View>

            {/* Continue Button */}
            <Pressable disabled={!canContinue} onPress={handleContinue}>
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

            <Text style={styles.tip}>
              Tip: Add at least 3 photos for better matches ✨
            </Text>
          </View>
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

  skipBtn: {
    alignSelf: "flex-end",
    marginTop: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.18)",
  },

  skipText: {
    color: "rgba(235,215,255,0.92)",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.3,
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

  title: {
    fontSize: 30,
    color: "#fff",
    fontWeight: "800",
    fontFamily: "serif",
    marginBottom: 6,
  },

  subtitle: {
    fontSize: 14,
    color: "rgba(229,231,235,0.88)",
    marginBottom: 14,
    lineHeight: 21,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    gap: 12,
  },

  mainPhoto: {
    width: "100%",
    height: cardWidth * 0.62,
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  mediumPhoto: {
    width: (cardWidth - 52) / 2,
    height: 132,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  smallPhoto: {
    width: (cardWidth - 52) / 2,
    height: 112,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  emptyBox: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderColor: "rgba(235,215,255,0.16)",
  },

  filledBox: {
    borderColor: "rgba(235,215,255,0.55)",
    backgroundColor: "rgba(9, 13, 28, 0.52)",
  },

  emptyInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  plusRing: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(235,215,255,0.18)",
  },

  emptyText: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 13,
    fontWeight: "700",
  },

  photoMain: {
    width: "100%",
    height: "100%",
  },

  photo: {
    width: "100%",
    height: "100%",
  },

  mainTag: {
    position: "absolute",
    left: 12,
    top: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(235,215,255,0.92)",
    borderWidth: 1,
    borderColor: "rgba(11,19,43,0.12)",
  },

  mainTagText: {
    color: "#0B132B",
    fontSize: 12,
    fontWeight: "900",
  },

  editOverlay: {
    position: "absolute",
    right: 12,
    top: 12,
    width: 36,
    height: 36,
    borderRadius: 14,
    backgroundColor: "rgba(235,215,255,0.92)",
    borderWidth: 1,
    borderColor: "rgba(11,19,43,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },

  editOverlaySmall: {
    position: "absolute",
    right: 10,
    top: 10,
    width: 32,
    height: 32,
    borderRadius: 13,
    backgroundColor: "rgba(235,215,255,0.92)",
    borderWidth: 1,
    borderColor: "rgba(11,19,43,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },

  btnOuter: {
    width: "100%",
    borderRadius: 18,
    overflow: "hidden",
    marginTop: 18,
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

  tip: {
    marginTop: 12,
    textAlign: "center",
    color: "rgba(255,255,255,0.62)",
    fontSize: 12,
    fontWeight: "700",
  },
});
