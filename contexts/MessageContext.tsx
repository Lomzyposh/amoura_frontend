import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { decode as b64decode } from "base-64";
import { API_URL } from "@/utils/apiUrl";
import { io, Socket } from "socket.io-client";

const ROOT = (API_URL || "http://localhost:5000").replace(/\/+$/, "");
const API = `${ROOT}`;

export type MatchItem = {
  _id: string;
  otherUser?: {
    _id: string;
    name?: string;
    photos?: { url: string; order?: number }[];
    isVerified?: boolean;
    lastActiveAt?: string;
  };
  lastMessageAt?: string | null;
  createdAt?: string;
};

export type MessageItem = {
  _id: string;
  match: string;
  fromUser: string;
  text?: string;
  imageUrl?: string;
  readBy?: string[];
  createdAt: string;
};

type MatchWithPreview = MatchItem & {
  lastMessage?: MessageItem | null;
};

type MessageCtx = {
  myUserId: string;

  matches: MatchWithPreview[];
  loadingMatches: boolean;
  errorMatches: string;
  refreshMatches: () => Promise<void>;

  getMessages: (
    matchId: string,
    cursor?: string,
  ) => Promise<{ messages: MessageItem[]; nextCursor: string | null }>;

  sendMessage: (matchId: string, text: string) => Promise<MessageItem>;
  markRead: (matchId: string) => Promise<void>;

  getAvatar: (match: MatchItem) => string;
  socket: Socket | null;
};

const Ctx = createContext<MessageCtx | null>(null);

async function getToken() {
  return AsyncStorage.getItem("amoura_token");
}

async function safeJson(res: Response) {
  const text = await res.text();
  const trimmed = text.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    throw new Error(`Server returned non-JSON (${res.status}).`);
  }
  return JSON.parse(trimmed);
}

function decodeJwtId(token: string) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return "";

    // base64url -> base64
    let payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    // pad
    while (payload.length % 4) payload += "=";

    const json = JSON.parse(b64decode(payload));
    return json?.id || json?._id || json?.userId || "";
  } catch {
    return "";
  }
}

export function MessageProvider({ children }: { children: React.ReactNode }) {
  const [myUserId, setMyUserId] = useState("");
  const [matches, setMatches] = useState<MatchWithPreview[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [errorMatches, setErrorMatches] = useState("");

  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    const SOCKET_URL = API_URL.replace("/api", "");
    const s = io(SOCKET_URL);

    setSocket(s);

    s.on("connect", () => {
      console.log("Socket connected:", s.id);
    });

    s.on("newMessage", (msg: MessageItem) => {
      // Update match preview instantly
      setMatches((prev) => {
        const updated = prev.map((m) =>
          m._id === msg.match
            ? {
                ...m,
                lastMessage: msg,
                lastMessageAt: msg.createdAt,
              }
            : m,
        );

        // Re-sort by latest activity
        updated.sort((a, b) => {
          const ta = new Date(
            a.lastMessage?.createdAt || a.lastMessageAt || a.createdAt || 0,
          ).getTime();

          const tb = new Date(
            b.lastMessage?.createdAt || b.lastMessageAt || b.createdAt || 0,
          ).getTime();

          return tb - ta;
        });

        return [...updated];
      });
    });

    return () => {
      s.disconnect();
    };
  }, []);

  const getAvatar = (m: MatchItem) => {
    const u = m.otherUser;
    const p = (u?.photos || [])
      .slice()
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0];

    if (!p?.url) {
      return "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg";
    }

    if (p.url.startsWith("http://") || p.url.startsWith("https://"))
      return p.url;

    const path = p.url.startsWith("/") ? p.url : `/${p.url}`;
    return `${ROOT}${path}`;
  };

  const refreshMatches = async () => {
    setErrorMatches("");
    setLoadingMatches(true);

    try {
      const token = await getToken();
      if (!token) throw new Error("No token found. Please login.");

      const uid = decodeJwtId(token);
      if (uid) setMyUserId(uid);

      // 1) matches list
      const res = await fetch(`${API}/matches`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await safeJson(res);
      if (!res.ok) throw new Error(data?.message || "Failed to load matches");

      const baseMatches: MatchItem[] = Array.isArray(data.matches)
        ? data.matches
        : [];

      // 2) last message preview (MVP approach)
      const withPreview: MatchWithPreview[] = await Promise.all(
        baseMatches.map(async (m) => {
          try {
            const r = await fetch(`${API}/messages/${m._id}?limit=1`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            const d = await safeJson(r);

            const msgs = Array.isArray(d.messages) ? d.messages : [];
            const last = msgs.length ? msgs[msgs.length - 1] : null;

            return { ...m, lastMessage: last };
          } catch {
            return { ...m, lastMessage: null };
          }
        }),
      );

      // sort newest activity first
      withPreview.sort((a, b) => {
        const ta = new Date(
          a.lastMessage?.createdAt || a.lastMessageAt || a.createdAt || 0,
        ).getTime();
        const tb = new Date(
          b.lastMessage?.createdAt || b.lastMessageAt || b.createdAt || 0,
        ).getTime();
        return tb - ta;
      });

      setMatches(withPreview);
      if (socket) {
        withPreview.forEach((m) => {
          socket.emit("join", m._id);
        });
      }
    } catch (e: any) {
      setMatches([]);
      setErrorMatches(e?.message || "Could not load matches");
    } finally {
      setLoadingMatches(false);
    }
  };

  const getMessages = async (matchId: string, cursor?: string) => {
    const token = await getToken();
    if (!token) throw new Error("No token found. Please login.");

    const url = cursor
      ? `${API}/messages/${matchId}?limit=30&cursor=${encodeURIComponent(
          cursor,
        )}`
      : `${API}/messages/${matchId}?limit=30`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await safeJson(res);
    if (!res.ok) throw new Error(data?.message || "Failed to load messages");

    return {
      messages: Array.isArray(data.messages) ? data.messages : [],
      nextCursor: data.nextCursor ?? null,
    };
  };

  const sendMessage = async (matchId: string, text: string) => {
    const token = await getToken();
    if (!token) throw new Error("No token found. Please login.");

    const res = await fetch(`${API}/messages/${matchId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text }),
    });

    const data = await safeJson(res);
    if (!res.ok) throw new Error(data?.message || "Failed to send message");

    const msg: MessageItem = data.message;

    // update preview instantly
    setMatches((prev) =>
      prev.map((m) =>
        m._id === matchId
          ? { ...m, lastMessage: msg, lastMessageAt: msg.createdAt }
          : m,
      ),
    );

    return msg;
  };

  const markRead = async (matchId: string) => {
    const token = await getToken();
    if (!token) return;

    await fetch(`${API}/messages/${matchId}/read`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  };

  const value = useMemo(
    () => ({
      myUserId,
      matches,
      loadingMatches,
      errorMatches,
      refreshMatches,
      getMessages,
      sendMessage,
      markRead,
      getAvatar,
      socket,
    }),
    [myUserId, matches, loadingMatches, errorMatches, socket],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMessage() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useMessage must be used inside MessageProvider");
  return ctx;
}
