import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Platform,
  Keyboard,
  KeyboardEvent,
  Image,
  ActivityIndicator,
  Animated,
  StatusBar,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMessage, MessageItem } from "@/contexts/MessageContext";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function dedupeMessages(list: MessageItem[]): MessageItem[] {
  const map = new Map<string, MessageItem>();
  for (const m of list) map.set(String(m._id), m);
  return Array.from(map.values());
}

function isOnline(lastActiveAt?: string | null) {
  if (!lastActiveAt) return false;
  return Date.now() - new Date(lastActiveAt).getTime() < 5 * 60 * 1000;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDateLabel(iso: string) {
  const now = new Date();
  const d = new Date(iso);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((todayStart - dStart) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return d.toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric" });
}

function isSameDay(a: string, b: string) {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

const TIMESTAMP_GAP_MS = 8 * 60 * 1000;
const PINK = "#EC4899";
const BG = "#070A17";
const BAR_BG = "#0B0F1F";

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────
function DateDivider({ label }: { label: string }) {
  return (
    <View style={s.dateDivRow}>
      <View style={s.dateDivLine} />
      <Text style={s.dateDivText}>{label}</Text>
      <View style={s.dateDivLine} />
    </View>
  );
}

const Bubble = React.memo(function Bubble({
  item,
  isMine,
  isFirst,
  isLast,
  showTime,
}: {
  item: MessageItem;
  isMine: boolean;
  isFirst: boolean;
  isLast: boolean;
  showTime: boolean;
}) {
  const readBy = Array.isArray(item.readBy) ? item.readBy : [];
  const isRead = isMine && readBy.length > 0;

  const mineRadius = {
    borderTopLeftRadius: 20,
    borderTopRightRadius: isFirst ? 20 : 6,
    borderBottomRightRadius: isLast ? 6 : 6,
    borderBottomLeftRadius: 20,
  };
  const theirRadius = {
    borderTopLeftRadius: isFirst ? 20 : 6,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
    borderBottomLeftRadius: isLast ? 6 : 6,
  };

  return (
    <View
      style={[
        s.bubbleRow,
        isMine ? s.bubbleRowRight : s.bubbleRowLeft,
        { marginBottom: isLast ? 10 : 2 },
      ]}
    >
      <View
        style={[
          s.bubble,
          isMine ? s.bubbleMine : s.bubbleTheirs,
          isMine ? mineRadius : theirRadius,
        ]}
      >
        <Text style={[s.bubbleText, isMine ? s.bubbleTextMine : s.bubbleTextTheirs]}>
          {item.text ?? ""}
        </Text>

        {(showTime || isMine) && (
          <View style={[s.bubbleFoot, { justifyContent: isMine ? "flex-end" : "flex-start" }]}>
            {showTime && (
              <Text style={[s.bubbleTimeText, isMine && { color: "rgba(255,255,255,0.55)" }]}>
                {formatTime(item.createdAt)}
              </Text>
            )}
            {isMine && (
              <Ionicons
                name={isRead ? "checkmark-done" : "checkmark"}
                size={13}
                color={isRead ? "#FCA5C5" : "rgba(255,255,255,0.45)"}
              />
            )}
          </View>
        )}
      </View>
    </View>
  );
});

function EmptyConvo({ avatarUri, name }: { avatarUri?: string; name?: string }) {
  return (
    <View style={s.emptyWrap}>
      <View style={s.emptyAvatarRing}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={s.emptyAvatar} />
        ) : (
          <View style={[s.emptyAvatar, s.emptyAvatarPlaceholder]}>
            <Ionicons name="person" size={36} color="rgba(255,255,255,0.3)" />
          </View>
        )}
      </View>

      <View style={s.emptyMatchPill}>
        <Ionicons name="heart" size={13} color={PINK} />
        <Text style={s.emptyMatchPillText}>It's a match!</Text>
      </View>

      <Text style={s.emptyTitle}>Say hello to {name?.split(" ")[0] ?? "them"} 👋</Text>
      <Text style={s.emptySub}>
        You both liked each other. Break the ice —{" "}
        <Text style={s.emptyHighlight}>"Hey"</Text> is all it takes.
      </Text>

      {["👋 Hey!", "😊 You seem interesting!", "☕ Coffee sometime?"].map((q) => (
        <View key={q} style={s.quickChip}>
          <Text style={s.quickChipText}>{q}</Text>
        </View>
      ))}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main screen
// ─────────────────────────────────────────────────────────────────────────────
type ListItem =
  | { kind: "date"; key: string; label: string }
  | {
      kind: "msg";
      key: string;
      msg: MessageItem;
      isMine: boolean;
      isFirst: boolean;
      isLast: boolean;
      showTime: boolean;
    };

export default function ChatRoomScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { matches, getMessages, sendMessage, markRead, myUserId, socket, getAvatar } =
    useMessage();

  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [atBottom, setAtBottom] = useState(true);

  // ── Keyboard height tracking — the reliable approach ─────────────────────
  // Instead of KeyboardAvoidingView (which has platform quirks), we listen
  // to keyboard events and animate a bottom margin on the body.
  const kbAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const onShow = (e: KeyboardEvent) => {
      const h = e.endCoordinates.height;
      // On iOS, subtract safe-area bottom because SafeAreaView already handles it.
      // We use a raw View (not SafeAreaView) for the root so we control this precisely.
      const offset = Platform.OS === "ios" ? h - insets.bottom : h;
      Animated.timing(kbAnim, {
        toValue: offset,
        duration: Platform.OS === "ios" ? e.duration ?? 220 : 200,
        useNativeDriver: false,
      }).start();
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    };

    const onHide = (e: KeyboardEvent) => {
      Animated.timing(kbAnim, {
        toValue: 0,
        duration: Platform.OS === "ios" ? e.duration ?? 200 : 180,
        useNativeDriver: false,
      }).start();
    };

    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const sub1 = Keyboard.addListener(showEvent, onShow);
    const sub2 = Keyboard.addListener(hideEvent, onHide);
    return () => {
      sub1.remove();
      sub2.remove();
    };
  }, [insets.bottom]);

  const sendBtnScale = useRef(new Animated.Value(1)).current;
  const listRef = useRef<FlatList>(null);

  // ── Match info ────────────────────────────────────────────────────────────
  const match = useMemo(() => matches.find((m) => m._id === matchId), [matches, matchId]);
  const otherUser = match?.otherUser;
  const avatarUri = match ? getAvatar(match) : undefined;
  const online = isOnline(otherUser?.lastActiveAt);

  // ── Build list items with date dividers + grouping ────────────────────────
  const listItems = useMemo((): ListItem[] => {
    const items: ListItem[] = [];
    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];
      const prev = messages[i - 1];
      const next = messages[i + 1];
      const isMine = String(m.fromUser) === String(myUserId);
      const prevMine = prev ? String(prev.fromUser) === String(myUserId) : null;
      const nextMine = next ? String(next.fromUser) === String(myUserId) : null;

      if (!prev || !isSameDay(prev.createdAt, m.createdAt)) {
        items.push({ kind: "date", key: `date-${i}-${m.createdAt}`, label: formatDateLabel(m.createdAt) });
      }

      const isFirst = prevMine === null || prevMine !== isMine;
      const isLast = nextMine === null || nextMine !== isMine || (next && !isSameDay(m.createdAt, next.createdAt));
      const showTime =
        !next ||
        !isSameDay(m.createdAt, next.createdAt) ||
        new Date(next.createdAt).getTime() - new Date(m.createdAt).getTime() > TIMESTAMP_GAP_MS;

      items.push({ kind: "msg", key: String(m._id), msg: m, isMine, isFirst: !!isFirst, isLast: !!isLast, showTime });
    }
    return items;
  }, [messages, myUserId]);

  // ── Load messages ─────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    if (!matchId) return;
    setErr("");
    setLoading(true);
    try {
      const res = await getMessages(String(matchId));
      setMessages(dedupeMessages(res.messages));
      setCursor(res.nextCursor);
      await markRead(String(matchId));
      setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 120);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load chat");
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => { load(); }, [load]);

  // ── Socket ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket || !matchId) return;
    socket.emit("join", String(matchId));
    const handle = (msg: MessageItem) => {
      if (String(msg.match) !== String(matchId)) return;
      setMessages((prev) => {
        const updated = dedupeMessages([...prev, msg]);
        if (atBottom) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
        return updated;
      });
      if (String(msg.fromUser) !== String(myUserId)) markRead(String(matchId));
    };
    socket.on("newMessage", handle);
    return () => { socket.off("newMessage", handle); };
  }, [socket, matchId, myUserId, atBottom]);

  // ── Load older ────────────────────────────────────────────────────────────
  const loadOlder = async () => {
    if (!cursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await getMessages(String(matchId), cursor);
      setMessages((prev) => dedupeMessages([...res.messages, ...prev]));
      setCursor(res.nextCursor);
    } catch {}
    finally { setLoadingOlder(false); }
  };

  // ── Send ──────────────────────────────────────────────────────────────────
  const send = async () => {
    const t = text.trim();
    if (!t || sending) return;
    setSending(true);
    setErr("");
    Animated.sequence([
      Animated.spring(sendBtnScale, { toValue: 0.85, useNativeDriver: true, speed: 60, bounciness: 0 }),
      Animated.spring(sendBtnScale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 10 }),
    ]).start();
    try {
      const msg = await sendMessage(String(matchId), t);
      setText("");
      setMessages((prev) => dedupeMessages([...prev, msg]));
      await markRead(String(matchId));
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to send");
    } finally {
      setSending(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  const renderItem = ({ item }: { item: ListItem }) => {
    if (item.kind === "date") return <DateDivider label={item.label} />;
    return <Bubble item={item.msg} isMine={item.isMine} isFirst={item.isFirst} isLast={item.isLast} showTime={item.showTime} />;
  };

  // Composer height: icon(36) + 2*6 padding + border = ~50px base + bottom inset
  const composerPaddingBottom = Math.max(insets.bottom, 16);
  // The list needs bottom padding = composer area height so last msg is visible
  const composerHeight = 50 + 10 + composerPaddingBottom; // inner + paddingTop + paddingBottom

  return (
    // Raw View, not SafeAreaView — we handle insets manually for precise control
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* ── Top bar ── */}
      <View style={s.topBar}>
        <Pressable onPress={() => router.push("/main/chat" as any)} style={s.backBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </Pressable>

        <Pressable
          style={s.profilePressable}
          onPress={() =>
            otherUser?._id &&
            router.push({ pathname: "/about/[id]", params: { id: otherUser._id, source: "chat" } })
          }
          hitSlop={4}
        >
          <View style={s.headerAvatarWrap}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={s.headerAvatar} />
            ) : (
              <View style={[s.headerAvatar, s.headerAvatarPlaceholder]}>
                <Ionicons name="person" size={18} color="rgba(255,255,255,0.4)" />
              </View>
            )}
            {online && <View style={s.onlineDot} />}
          </View>

          <View style={s.headerTextCol}>
            <Text style={s.headerName} numberOfLines={1}>{otherUser?.name ?? "Chat"}</Text>
            <Text style={[s.headerSub, online && { color: "#4ADE80" }]}>
              {online ? "Active now" : "Tap to view profile"}
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={13} color="rgba(255,255,255,0.22)" style={{ marginLeft: 2 }} />
        </Pressable>

        <Pressable style={s.moreBtn} hitSlop={8}>
          <Ionicons name="ellipsis-horizontal" size={20} color="rgba(255,255,255,0.6)" />
        </Pressable>
      </View>

      {/* ── Body: shifts up with keyboard ── */}
      <Animated.View style={[s.body, { marginBottom: kbAnim }]}>

        {/* Message list */}
        <FlatList
          ref={listRef}
          data={listItems}
          keyExtractor={(item) => item.key}
          renderItem={renderItem}
          contentContainerStyle={[s.listContent, { paddingBottom: composerHeight + 8 }]}
          keyboardShouldPersistTaps="handled"
          onScroll={(e) => {
            const { contentSize, contentOffset, layoutMeasurement } = e.nativeEvent;
            setAtBottom(contentSize.height - contentOffset.y - layoutMeasurement.height < 60);
          }}
          scrollEventThrottle={80}
          ListHeaderComponent={
            loadingOlder ? (
              <View style={s.loadOlderWrap}><ActivityIndicator size="small" color="rgba(255,255,255,0.35)" /></View>
            ) : cursor ? (
              <Pressable onPress={loadOlder} style={s.loadOlderBtn}>
                <Text style={s.loadOlderText}>Load earlier messages</Text>
              </Pressable>
            ) : null
          }
          ListEmptyComponent={
            loading ? (
              <View style={s.centeredWrap}><ActivityIndicator size="large" color={PINK} /></View>
            ) : (
              <EmptyConvo avatarUri={avatarUri} name={otherUser?.name} />
            )
          }
        />

        {/* Scroll-to-bottom pill */}
        {!atBottom && !loading && (
          <Pressable
            style={[s.scrollPill, { bottom: composerHeight + 8 }]}
            onPress={() => listRef.current?.scrollToEnd({ animated: true })}
          >
            <Ionicons name="chevron-down" size={16} color="#fff" />
            <Text style={s.scrollPillText}>Latest</Text>
          </Pressable>
        )}

        {/* Error banner */}
        {!!err && (
          <View style={s.errBanner}>
            <Ionicons name="alert-circle-outline" size={14} color="#FCA5A5" />
            <Text style={s.errText}>{err}</Text>
          </View>
        )}

        {/* ── Composer — absolutely pinned to bottom of animated body ── */}
        <View style={[s.composerContainer, { paddingBottom: composerPaddingBottom }]}>
          <View style={s.composerInner}>
            <Pressable style={s.composerIconBtn} hitSlop={6}>
              <Ionicons name="happy-outline" size={22} color="rgba(255,255,255,0.4)" />
            </Pressable>

            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Message…"
              placeholderTextColor="rgba(255,255,255,0.28)"
              style={s.composerInput}
              multiline
              blurOnSubmit={false}
              returnKeyType="default"
            />

            <Animated.View style={{ transform: [{ scale: sendBtnScale }] }}>
              <Pressable
                onPress={send}
                disabled={sending || !text.trim()}
                style={[s.sendBtn, (!text.trim() || sending) && s.sendBtnOff]}
              >
                {sending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons name="arrow-up" size={19} color={text.trim() ? "#fff" : "rgba(255,255,255,0.3)"} />
                )}
              </Pressable>
            </Animated.View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BG,
  },

  // ── Top bar
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: BAR_BG,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.08)",
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 10,
  },

  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
  },

  profilePressable: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 2,
  },

  headerAvatarWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    position: "relative",
  },

  headerAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.07)",
  },

  headerAvatarPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },

  onlineDot: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#4ADE80",
    borderWidth: 2,
    borderColor: BAR_BG,
  },

  headerTextCol: { flex: 1 },

  headerName: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 15,
    letterSpacing: -0.1,
  },

  headerSub: {
    color: "rgba(255,255,255,0.38)",
    fontSize: 11.5,
    marginTop: 1,
    fontWeight: "500",
  },

  moreBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },

  // ── Body (keyboard-shift container)
  body: {
    flex: 1,
    position: "relative",
  },

  // ── Message list
  listContent: {
    paddingHorizontal: 14,
    paddingTop: 16,
    flexGrow: 1,
  },

  centeredWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
  },

  loadOlderWrap: {
    paddingVertical: 14,
    alignItems: "center",
  },

  loadOlderBtn: {
    alignSelf: "center",
    marginBottom: 14,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.12)",
  },

  loadOlderText: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 12,
    fontWeight: "700",
  },

  // ── Bubbles
  bubbleRow: {
    flexDirection: "row",
    marginBottom: 2,
  },

  bubbleRowRight: {
    justifyContent: "flex-end",
    paddingLeft: "18%",
  },

  bubbleRowLeft: {
    justifyContent: "flex-start",
    paddingRight: "18%",
  },

  bubble: {
    paddingHorizontal: 13,
    paddingTop: 9,
    paddingBottom: 7,
    maxWidth: "100%",
  },

  bubbleMine: {
    backgroundColor: PINK,
  },

  bubbleTheirs: {
    backgroundColor: "rgba(255,255,255,0.085)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.1)",
  },

  bubbleText: {
    fontSize: 15,
    lineHeight: 21,
  },

  bubbleTextMine: { color: "#fff", fontWeight: "400" },
  bubbleTextTheirs: { color: "rgba(255,255,255,0.9)", fontWeight: "400" },

  bubbleFoot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 3,
  },

  bubbleTimeText: {
    color: "rgba(0,0,0,0.28)",
    fontSize: 10.5,
    fontWeight: "600",
  },

  // ── Date divider
  dateDivRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 18,
    paddingHorizontal: 2,
  },

  dateDivLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(255,255,255,0.1)",
  },

  dateDivText: {
    color: "rgba(255,255,255,0.32)",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },

  // ── Scroll pill
  scrollPill: {
    position: "absolute",
    alignSelf: "center",
    // center horizontally
    alignItems: "center",
    left: 0,
    right: 0,
    marginHorizontal: "auto",
    width: 90,
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: PINK,
    shadowColor: PINK,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
    zIndex: 20,
  },

  scrollPillText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "800",
  },

  // ── Error
  errBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,80,80,0.1)",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,100,100,0.2)",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },

  errText: {
    color: "#FCA5A5",
    fontSize: 12.5,
    fontWeight: "600",
    flex: 1,
  },

  // ── Composer
  composerContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: BAR_BG,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.07)",
    paddingHorizontal: 12,
    paddingTop: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 12,
  },

  composerInner: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.055)",
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.1)",
    paddingLeft: 6,
    paddingRight: 6,
    paddingVertical: 6,
    minHeight: 50,
  },

  composerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },

  composerInput: {
    flex: 1,
    color: "rgba(255,255,255,0.92)",
    fontSize: 15,
    fontWeight: "400",
    lineHeight: 21,
    maxHeight: 130,
    paddingTop: Platform.OS === "ios" ? 7 : 4,
    paddingBottom: Platform.OS === "ios" ? 7 : 4,
    paddingHorizontal: 0,
    textAlignVertical: "center",
  },

  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: PINK,
    shadowColor: PINK,
    shadowOpacity: 0.5,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },

  sendBtnOff: {
    backgroundColor: "rgba(255,255,255,0.08)",
    shadowOpacity: 0,
    elevation: 0,
  },

  // ── Empty convo
  emptyWrap: {
    alignItems: "center",
    paddingTop: 50,
    paddingHorizontal: 30,
    gap: 14,
  },

  emptyAvatarRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2.5,
    borderColor: "rgba(236,72,153,0.4)",
    padding: 3,
    marginBottom: 4,
  },

  emptyAvatar: {
    width: "100%",
    height: "100%",
    borderRadius: 45,
  },

  emptyAvatarPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
  },

  emptyMatchPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(236,72,153,0.14)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(236,72,153,0.3)",
  },

  emptyMatchPillText: {
    color: PINK,
    fontWeight: "800",
    fontSize: 13,
  },

  emptyTitle: {
    color: "#fff",
    fontSize: 19,
    fontWeight: "800",
    textAlign: "center",
  },

  emptySub: {
    color: "rgba(255,255,255,0.48)",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
  },

  emptyHighlight: {
    color: PINK,
    fontWeight: "700",
  },

  quickChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.14)",
    backgroundColor: "rgba(255,255,255,0.05)",
  },

  quickChipText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 13.5,
    fontWeight: "600",
  },
});
