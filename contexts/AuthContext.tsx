import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getMe } from "@/app/api";

type User = {
  _id?: string;
  id?: string;
  email?: string;
  name?: string;
  onboardingStep?: number;
  // ...others
};

type AuthContextValue = {
  user: User | null;
  token: string | null;
  isLoggedIn: boolean;
  loading: boolean;
  login: (token: string, user?: User) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;

  // ✅ add this so pages can update in-memory + storage after patchMe
  setUser: (user: User | null) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = "amoura_token";
const USER_KEY = "amoura_user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userState, setUserState] = useState<User | null>(null);
  const [tokenState, setTokenState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const isLoggedIn = !!tokenState;

  // ✅ helper: keep AsyncStorage + state in sync
  const setUser = async (nextUser: User | null) => {
    try {
      if (nextUser) {
        await AsyncStorage.setItem(USER_KEY, JSON.stringify(nextUser));
      } else {
        await AsyncStorage.removeItem(USER_KEY);
      }
      setUserState(nextUser);
    } catch (e) {
      console.log("setUser error:", e);
      setUserState(nextUser);
    }
  };

  const refreshSession = async () => {
    try {
      setLoading(true);

      const storedToken = await AsyncStorage.getItem(TOKEN_KEY);
      setTokenState(storedToken);

      const storedUser = await AsyncStorage.getItem(USER_KEY);
      if (storedUser) {
        setUserState(JSON.parse(storedUser));
      }

      if (!storedToken) {
        await setUser(null);
        return;
      }

      const freshUser = await getMe();
      await setUser(freshUser);
    } catch (err) {
      console.log("refreshSession error:", err);
      setTokenState(null);
      await AsyncStorage.removeItem(TOKEN_KEY);
      await setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // Call refresh on mount
  useEffect(() => {
    refreshSession();
  }, []);

  const login = async (token: string, user?: User) => {
    setLoading(true);
    try {
      if (!token) throw new Error("No token provided");

      // 1) store token + update state immediately
      await AsyncStorage.setItem(TOKEN_KEY, token);
      setTokenState(token);

      // 2) set user immediately if provided (instant UI)
      if (user) {
        await setUser(user);
      }

      // 3) then fetch fresh user as source of truth (optional but recommended)
      //    If getMe() relies on AsyncStorage for token, it will work now.
      try {
        const freshUser = await getMe();
        await setUser(freshUser);
      } catch (e) {
        // if getMe fails but we already have user, keep them logged in
        console.log("getMe after login failed:", e);
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await AsyncStorage.removeItem(TOKEN_KEY);
      await AsyncStorage.removeItem(USER_KEY);
      setTokenState(null);
      setUserState(null);
    } finally {
      setLoading(false);
    }
  };

  const value = useMemo(
    () => ({
      user: userState,
      token: tokenState,
      isLoggedIn,
      loading,
      login,
      logout,
      refreshSession,
      setUser,
    }),
    [userState, tokenState, isLoggedIn, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
