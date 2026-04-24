// app/utils/onboarding.ts

export const FINAL_ONBOARDING_STEP = 8;

export const onboardingRoutes = {
  1: "/screens/signup/Step1Basic",
  2: "/screens/signup/Step2DOB",
  3: "/screens/signup/Step3Gender",
  4: "/screens/signup/Step4Preferences",
  5: "/screens/signup/Step5Hobbies",
  6: "/screens/signup/Step6Photos",
  7: "/screens/signup/Step7Bio",
  8: "/screens/signup/Step8Finish",
} as const;

export function getNextOnboardingRoute(step?: number) {
  const safeStep = Number(step) || 0;
  const nextStep = safeStep + 1;

  return (
    onboardingRoutes[nextStep as keyof typeof onboardingRoutes] ??
    onboardingRoutes[1]
  );
}
