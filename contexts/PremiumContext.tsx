import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/utils/apiUrl";

const API_BASE = (API_URL || "http://localhost:5000").replace(/\/+$/, "");

// ── Types ─────────────────────────────────────────────────────────────────────
export type PremiumPlan = "free" | "premium" | "premium_plus";

export type PremiumFeature =
  | "see_likes"          // See who liked you (unblurred)
  | "unlimited_swipes"   // No daily swipe cap
  | "advanced_filters"   // Age / km / gender filters
  | "incognito_mode"     // Only visible to people you like
  | "analytics";         // Profile views + like analytics

// How many free swipes per day
export const FREE_SWIPE_LIMIT = 30;

// Which features each plan unlocks
const PLAN_FEATURES: Record<PremiumPlan, PremiumFeature[]> = {
  free: [],
  premium: [
    "see_likes",
    "unlimited_swipes",
    "advanced_filters",
    "incognito_mode",
    "analytics",
  ],
  premium_plus: [
    "see_likes",
    "unlimited_swipes",
    "advanced_filters",
    "incognito_mode",
    "analytics",
  ],
};

// ── Context shape ─────────────────────────────────────────────────────────────
type PremiumCtx = {
  plan: PremiumPlan;
  isPremium: boolean;
  hasFeature: (f: PremiumFeature) => boolean;

  // Swipe tracking
  swipesUsedToday: number;
  swipesRemaining: number;
  canSwipe: boolean;
  recordSwipe: () => Promise<void>;

  // Incognito
  incognitoEnabled: boolean;
  toggleIncognito: () => Promise<void>;

  loading: boolean;
  refresh: () => Promise<void>;
};

const Ctx = createContext<PremiumCtx | null>(null);

const SWIPE_KEY = "amoura_swipes_today";
const SWIPE_DATE_KEY = "amoura_swipes_date";
const INCOGNITO_KEY = "amoura_incognito";

// ── Provider ──────────────────────────────────────────────────────────────────
export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const [plan, setPlan] = useState<PremiumPlan>("free");
  const [loading, setLoading] = useState(true);
  const [swipesUsedToday, setSwipesUsedToday] = useState(0);
  const [incognitoEnabled, setIncognitoEnabled] = useState(false);

  // ── Fetch premium status from backend ─────────────────────────────────────
  const refresh = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("amoura_token");
      if (!token) { setPlan("free"); return; }

      const res = await fetch(`${API_BASE}/premium/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("not premium");
      const data = await res.json();
      setPlan(data.plan ?? "free");
    } catch {
      setPlan("free");
    } finally {
      setLoading(false);
    }
  };

  // ── Load daily swipe count from local storage ──────────────────────────────
  const loadSwipes = async () => {
    const today = new Date().toDateString();
    const savedDate = await AsyncStorage.getItem(SWIPE_DATE_KEY);
    if (savedDate !== today) {
      await AsyncStorage.setItem(SWIPE_DATE_KEY, today);
      await AsyncStorage.setItem(SWIPE_KEY, "0");
      setSwipesUsedToday(0);
    } else {
      const raw = await AsyncStorage.getItem(SWIPE_KEY);
      setSwipesUsedToday(parseInt(raw ?? "0", 10));
    }

    const incognito = await AsyncStorage.getItem(INCOGNITO_KEY);
    setIncognitoEnabled(incognito === "true");
  };

  useEffect(() => {
    refresh();
    loadSwipes();
  }, []);

  const isPremium = plan !== "free";

  const hasFeature = (f: PremiumFeature) =>
    PLAN_FEATURES[plan].includes(f);

  const swipesRemaining = isPremium ? 999 : Math.max(0, FREE_SWIPE_LIMIT - swipesUsedToday);

  const canSwipe = isPremium || swipesUsedToday < FREE_SWIPE_LIMIT;

  const recordSwipe = async () => {
    if (isPremium) return; // unlimited — don't track
    const next = swipesUsedToday + 1;
    setSwipesUsedToday(next);
    await AsyncStorage.setItem(SWIPE_KEY, String(next));
  };

  const toggleIncognito = async () => {
    const next = !incognitoEnabled;
    setIncognitoEnabled(next);
    await AsyncStorage.setItem(INCOGNITO_KEY, String(next));

    // Also push to backend so discover endpoint can respect it
    try {
      const token = await AsyncStorage.getItem("amoura_token");
      if (!token) return;
      await fetch(`${API_BASE}/users/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ incognitoMode: next }),
      });
    } catch {}
  };

  const value = useMemo(
    () => ({
      plan,
      isPremium,
      hasFeature,
      swipesUsedToday,
      swipesRemaining,
      canSwipe,
      recordSwipe,
      incognitoEnabled,
      toggleIncognito,
      loading,
      refresh,
    }),
    [plan, loading, swipesUsedToday, incognitoEnabled]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePremium() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePremium must be used inside PremiumProvider");
  return ctx;
}
