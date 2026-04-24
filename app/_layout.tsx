// app/_layout.tsx — ADD PremiumProvider wrapper
// Replace your existing _layout.tsx with this

import React, { useEffect } from "react";
import { Slot, useRouter, useSegments } from "expo-router";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LikesProvider } from "@/contexts/LikesContext";
import { MessageProvider } from "../contexts/MessageContext";
import { PremiumProvider } from "@/contexts/PremiumContext"; // ← ADD THIS
import {
  FINAL_ONBOARDING_STEP,
  getNextOnboardingRoute,
} from "@/utils/onboarding";

function GlobalAuthGuard() {
  const router = useRouter();
  const segments = useSegments();
  const { loading, isLoggedIn, user } = useAuth();

  const PROTECTED_AFTER_ONBOARDING = new Set([
    "main",
    "settings",
    "chat",
    "profile",
    "premium", // ← ADD THIS so premium routes are protected
  ]);

  const ONBOARDING_ROOT = "screens";

  useEffect(() => {
    if (loading) return;

    const currentPath = "/" + segments.join("/");
    const root = segments[0];

    if (!isLoggedIn) {
      if (PROTECTED_AFTER_ONBOARDING.has(root)) {
        router.replace("/");
      }
      return;
    }

    if (!user) return;

    const step = Number(user.onboardingStep ?? 0);
    const done = step >= FINAL_ONBOARDING_STEP;

    if (!done) {
      const target = getNextOnboardingRoute(step);
      if (root !== ONBOARDING_ROOT && currentPath !== target) {
        router.replace(target);
      } else if (root === ONBOARDING_ROOT && currentPath !== target) {
        router.replace(target);
      }
      return;
    }

    if (root === ONBOARDING_ROOT || root === undefined) {
      if (currentPath !== "/main/home") router.replace("/main/home");
      return;
    }
  }, [loading, isLoggedIn, user, segments]);

  return null;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <PremiumProvider>
        <LikesProvider>
          <MessageProvider>
            <GlobalAuthGuard />
            <Slot />
          </MessageProvider>
        </LikesProvider>
      </PremiumProvider>
    </AuthProvider>
  );
}
