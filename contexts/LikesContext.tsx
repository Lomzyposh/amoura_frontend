import React, { createContext, useContext, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/utils/apiUrl";

const API_BASE = (API_URL || "http://localhost:5000").replace(/\/+$/, "");

export type DeckUser = {
  _id: string;
  name?: string;
  age?: number;
  bio?: string;
  photos?: { url: string; order?: number }[];
  isVerified?: boolean;
  lastActiveAt?: string;
};

type LikesState = {
  incoming: DeckUser[];
  outgoing: DeckUser[];
  loadingIncoming: boolean;
  loadingOutgoing: boolean;
  errorIncoming: string;
  errorOutgoing: string;
  refreshIncoming: () => Promise<void>;
  refreshOutgoing: () => Promise<void>;
  likeBack: (userId: string) => Promise<{ matched?: any }>;
  passUser: (userId: string) => Promise<void>;
  superLikeUser: (userId: string) => Promise<any>;
};

const LikesContext = createContext<LikesState | null>(null);

async function getToken() {
  return AsyncStorage.getItem("amoura_token");
}

async function safeJson(res: Response) {
  const text = await res.text();
  const trimmed = text.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    throw new Error(`Server returned non-JSON (${res.status})`);
  }
  return JSON.parse(trimmed);
}

export function LikesProvider({ children }: { children: React.ReactNode }) {
  const [incoming, setIncoming] = useState<DeckUser[]>([]);
  const [outgoing, setOutgoing] = useState<DeckUser[]>([]);

  const [loadingIncoming, setLoadingIncoming] = useState(false);
  const [loadingOutgoing, setLoadingOutgoing] = useState(false);

  const [errorIncoming, setErrorIncoming] = useState("");
  const [errorOutgoing, setErrorOutgoing] = useState("");

  const refreshIncoming = async () => {
    setErrorIncoming("");
    setLoadingIncoming(true);
    try {
      const token = await getToken();
      const res = await fetch(`${API_BASE}/likes/you`, {
        headers: { Authorization: token ? `Bearer ${token}` : "" },
      });
      const data = await safeJson(res);
      if (!res.ok) throw new Error(data?.message || "Failed to load likes");
      setIncoming(Array.isArray(data.users) ? data.users : []);
    } catch (e: any) {
      setIncoming([]);
      setErrorIncoming(e?.message || "Failed to load incoming likes");
    } finally {
      setLoadingIncoming(false);
    }
  };

  const refreshOutgoing = async () => {
    setErrorOutgoing("");
    setLoadingOutgoing(true);
    try {
      const token = await getToken();
      const res = await fetch(`${API_BASE}/likes/me`, {
        headers: { Authorization: token ? `Bearer ${token}` : "" },
      });
      const data = await safeJson(res);
      if (!res.ok)
        throw new Error(data?.message || "Failed to load your likes");
      setOutgoing(Array.isArray(data.users) ? data.users : []);
    } catch (e: any) {
      setOutgoing([]);
      setErrorOutgoing(e?.message || "Failed to load outgoing likes");
    } finally {
      setLoadingOutgoing(false);
    }
  };

  // Like back = swipe "like"
  const likeBack = async (userId: string) => {
    const token = await getToken();
    const res = await fetch(`${API_BASE}/swipes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
      },
      body: JSON.stringify({ toUser: userId, direction: "like" }),
    });

    const data = await safeJson(res);
    if (!res.ok)
      throw new Error(data?.error || data?.message || "Swipe failed");

    // remove from incoming
    setIncoming((prev) => prev.filter((u) => u._id !== userId));

    // if match happened, also remove from outgoing (optional safety)
    setOutgoing((prev) => prev.filter((u) => u._id !== userId));

    return data;
  };

  // Super Like user
  const superLikeUser = async (userId: string) => {
    const token = await getToken();

    const res = await fetch(`${API_BASE}/swipes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
      },
      body: JSON.stringify({ toUser: userId, direction: "superlike" }),
    });

    const data = await safeJson(res);

    if (!res.ok)
      throw new Error(data?.error || data?.message || "Super like failed");

    // remove user from lists after superlike
    setIncoming((prev) => prev.filter((u) => u._id !== userId));
    setOutgoing((prev) => prev.filter((u) => u._id !== userId));

    return data;
  };

  // Pass user = swipe "pass"
  const passUser = async (userId: string) => {
    const token = await getToken();
    const res = await fetch(`${API_BASE}/swipes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
      },
      body: JSON.stringify({ toUser: userId, direction: "pass" }),
    });

    const data = await safeJson(res);
    if (!res.ok) throw new Error(data?.error || data?.message || "Pass failed");

    // remove from both lists (depends where you used it)
    setIncoming((prev) => prev.filter((u) => u._id !== userId));
    setOutgoing((prev) => prev.filter((u) => u._id !== userId));
  };

  const value = useMemo(
    () => ({
      incoming,
      outgoing,
      loadingIncoming,
      loadingOutgoing,
      errorIncoming,
      errorOutgoing,
      refreshIncoming,
      refreshOutgoing,
      likeBack,
      passUser,
      superLikeUser,
    }),
    [
      incoming,
      outgoing,
      loadingIncoming,
      loadingOutgoing,
      errorIncoming,
      errorOutgoing,
    ],
  );

  return (
    <LikesContext.Provider value={value}>{children}</LikesContext.Provider>
  );
}

export function useLikes() {
  const ctx = useContext(LikesContext);
  if (!ctx) throw new Error("useLikes must be used inside LikesProvider");
  return ctx;
}
