import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Image,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Animated,
  Dimensions,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useMessage, MatchItem } from "@/contexts/MessageContext";

const { width } = Dimensions.get("window");

// ── Helpers ──────────────────────────────────────────────────────────────────
function timeAgo(iso?: string | null) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString("en", { month: "short", day: "numeric" });
}

function isOnline(lastActiveAt?: string | null) {
  if (!lastActiveAt) return false;
  return Date.now() - new Date(lastActiveAt).getTime() < 5 * 60 * 1000; // 5 min
}

// ── Match bubble (horizontal scroll row) ─────────────────────────────────────
function MatchBubble({ item, onPress }: { item: any; onPress: () => void }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const online = isOnline(item.otherUser?.lastActiveAt);

  const onPressIn = () =>
    Animated.spring(scaleAnim, { toValue: 0.92, useNativeDriver: true, speed: 30 }).start();
  const onPressOut = () =>
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 30 }).start();

  return (
    <Pressable onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut}>
      <Animated.View style={[styles.bubbleItem, { transform: [{ scale: scaleAnim }] }]}>
        <View style={styles.bubbleAvatarWrap}>
          <Image source={{ uri: item.avatarUri }} style={styles.bubbleAvatar} />
          {online && <View style={styles.bubbleOnlineDot} />}
          <LinearGradient
            colors={["rgba(236,72,153,0.55)", "rgba(168,85,247,0.55)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.bubbleRing}
          />
        </View>
        <Text style={styles.bubbleName} numberOfLines={1}>
          {item.otherUser?.name?.split(" ")[0] ?? "—"}
        </Text>
        {!item.lastMessage && (
          <View style={styles.newBadge}>
            <Text style={styles.newBadgeText}>new</Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

// ── Chat row ──────────────────────────────────────────────────────────────────
function ChatRow({
  item,
  myUserId,
  onChatPress,
  onAvatarPress,
}: {
  item: any;
  myUserId: string;
  onChatPress: () => void;
  onAvatarPress: () => void;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const other = item.otherUser;
  const last = item.lastMessage;
  const online = isOnline(other?.lastActiveAt);

  const isMine =
    last?.fromUser && myUserId && String(last.fromUser) === String(myUserId);
  const hasUnread =
    last &&
    myUserId &&
    last.fromUser &&
    String(last.fromUser) !== String(myUserId) &&
    (!Array.isArray(last.readBy) || !last.readBy.includes(myUserId));

  const readBy = Array.isArray(last?.readBy) ? last.readBy : [];
  const isRead = isMine && other?._id ? readBy.includes(other._id) : false;

  const onPressIn = () =>
    Animated.spring(scaleAnim, { toValue: 0.975, useNativeDriver: true, speed: 40 }).start();
  const onPressOut = () =>
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 40 }).start();

  const previewText = last?.text?.trim()
    ? isMine
      ? `You: ${last.text}`
      : last.text
    : "Matched — say hello 👋";

  return (
    <Pressable onPress={onChatPress} onPressIn={onPressIn} onPressOut={onPressOut}>
      <Animated.View style={[styles.chatRow, { transform: [{ scale: scaleAnim }] }]}>
        {/* Avatar — tappable to view profile */}
        <Pressable onPress={onAvatarPress} style={styles.avatarPressable}>
          <View style={styles.avatarWrap}>
            <Image source={{ uri: item.avatarUri }} style={styles.avatar} />
            {online && <View style={styles.onlineDot} />}
          </View>
        </Pressable>

        {/* Content */}
        <View style={styles.chatContent}>
          <View style={styles.chatTopRow}>
            <Text style={[styles.chatName, hasUnread && styles.chatNameUnread]} numberOfLines={1}>
              {other?.name ?? "Someone"}
            </Text>
            <Text style={[styles.chatTime, hasUnread && styles.chatTimeUnread]}>
              {timeAgo(last?.createdAt || item.lastMessageAt || item.createdAt)}
            </Text>
          </View>

          <View style={styles.chatBottomRow}>
            {isMine && (
              <Ionicons
                name={isRead ? "checkmark-done" : "checkmark"}
                size={14}
                color={isRead ? "#EC4899" : "rgba(255,255,255,0.35)"}
                style={{ marginRight: 4 }}
              />
            )}
            <Text
              style={[styles.chatPreview, hasUnread && styles.chatPreviewUnread]}
              numberOfLines={1}
            >
              {previewText}
            </Text>
            {hasUnread && <View style={styles.unreadPill} />}
          </View>
        </View>

        {/* Profile arrow hint */}
        <Pressable onPress={onAvatarPress} style={styles.profileArrow}>
          <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.22)" />
        </Pressable>
      </Animated.View>
    </Pressable>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function ChatListScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { matches, loadingMatches, errorMatches, refreshMatches, myUserId, getAvatar } =
    useMessage();

  const [q, setQ] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    refreshMatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Enrich matches with avatar URI
  const enriched = useMemo(
    () => matches.map((m) => ({ ...m, avatarUri: getAvatar(m) })),
    [matches]
  );

  // Recent matches with NO messages yet — shown as bubbles
  const newMatches = useMemo(
    () => enriched.filter((m) => !m.lastMessage),
    [enriched]
  );

  // All matches filtered by search
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return enriched;
    return enriched.filter((m) =>
      (m.otherUser?.name ?? "").toLowerCase().includes(s)
    );
  }, [enriched, q]);

  const navigateToChat = (matchId: string) =>
    router.push({ pathname: "/chat/[matchId]", params: { matchId } });

  const navigateToProfile = (userId: string) =>
    router.push({ pathname: "/about/[id]", params: { id: userId, source: "chat" } });

  const totalUnread = useMemo(
    () =>
      enriched.filter((m) => {
        const last = m.lastMessage;
        return (
          last &&
          myUserId &&
          last.fromUser &&
          String(last.fromUser) !== String(myUserId) &&
          (!Array.isArray(last.readBy) || !last.readBy.includes(myUserId))
        );
      }).length,
    [enriched, myUserId]
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <View style={styles.headerTitleRow}>
            <Text style={styles.brand}>Messages</Text>
            {totalUnread > 0 && (
              <View style={styles.headerBadge}>
                <Text style={styles.headerBadgeText}>{totalUnread}</Text>
              </View>
            )}
          </View>
          <Text style={styles.headerSub}>
            {enriched.length > 0
              ? `${enriched.length} match${enriched.length !== 1 ? "es" : ""}`
              : "Your matches will appear here"}
          </Text>
        </View>

        <Pressable
          style={styles.composeBtn}
          onPress={() => router.push("/main/home" as any)}
        >
          <Ionicons name="flame" size={18} color="#EC4899" />
        </Pressable>
      </View>

      {/* ── Search Bar ── */}
      <View style={[styles.searchWrap, searchFocused && styles.searchWrapFocused]}>
        <Ionicons
          name="search"
          size={15}
          color={searchFocused ? "#EC4899" : "rgba(255,255,255,0.4)"}
        />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search matches…"
          placeholderTextColor="rgba(255,255,255,0.32)"
          style={styles.searchInput}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          returnKeyType="search"
        />
        {q.length > 0 && (
          <Pressable onPress={() => setQ("")}>
            <Ionicons name="close-circle" size={16} color="rgba(255,255,255,0.4)" />
          </Pressable>
        )}
      </View>

      {/* ── New Matches Row (bubble scroll) ── */}
      {newMatches.length > 0 && !q && (
        <View style={styles.bubblesSection}>
          <Text style={styles.sectionLabel}>New Matches</Text>
          <FlatList
            data={newMatches}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(m) => m._id}
            contentContainerStyle={styles.bubblesContent}
            renderItem={({ item }) => (
              <MatchBubble
                item={item}
                onPress={() => navigateToChat(item._id)}
              />
            )}
          />
        </View>
      )}

      {/* ── Divider ── */}
      {newMatches.length > 0 && !q && (
        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerLabel}>Conversations</Text>
          <View style={styles.divider} />
        </View>
      )}

      {/* ── Chat List ── */}
      <FlatList
        data={filtered}
        keyExtractor={(m) => m._id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom + 80, 100) },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={loadingMatches}
            onRefresh={refreshMatches}
            tintColor="#EC4899"
          />
        }
        ItemSeparatorComponent={() => <View style={{ height: 2 }} />}
        renderItem={({ item }) => (
          <ChatRow
            item={item}
            myUserId={myUserId}
            onChatPress={() => navigateToChat(item._id)}
            onAvatarPress={() =>
              item.otherUser?._id && navigateToProfile(item.otherUser._id)
            }
          />
        )}
        ListEmptyComponent={
          loadingMatches ? (
            <View style={styles.emptyWrap}>
              <ActivityIndicator size="large" color="#EC4899" />
            </View>
          ) : (
            <EmptyState
              hasError={!!errorMatches}
              error={errorMatches}
              onDiscover={() => router.push("/main/home" as any)}
              hasQuery={q.length > 0}
            />
          )
        }
      />
    </SafeAreaView>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyState({
  hasError,
  error,
  onDiscover,
  hasQuery,
}: {
  hasError: boolean;
  error: string;
  onDiscover: () => void;
  hasQuery: boolean;
}) {
  if (hasQuery) {
    return (
      <View style={styles.emptyWrap}>
        <Ionicons name="search-outline" size={40} color="rgba(255,255,255,0.18)" />
        <Text style={styles.emptyTitle}>No results</Text>
        <Text style={styles.emptySub}>Try a different name</Text>
      </View>
    );
  }

  return (
    <View style={styles.emptyWrap}>
      <LinearGradient
        colors={["rgba(236,72,153,0.15)", "rgba(168,85,247,0.10)"]}
        style={styles.emptyIconWrap}
      >
        <Ionicons name="heart-outline" size={36} color="#EC4899" />
      </LinearGradient>

      <Text style={styles.emptyTitle}>No conversations yet</Text>
      <Text style={styles.emptySub}>
        When you match with someone, your chat will appear here.
      </Text>

      {hasError && <Text style={styles.emptyError}>{error}</Text>}

      <Pressable
        style={({ pressed }) => [styles.discoverBtn, pressed && { opacity: 0.88 }]}
        onPress={onDiscover}
      >
        <LinearGradient
          colors={["#EC4899", "#A855F7"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.discoverBtnGrad}
        >
          <Ionicons name="flame" size={16} color="#fff" />
          <Text style={styles.discoverBtnText}>Start Swiping</Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#070A17",
  },

  // ── Header ──
  header: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  brand: {
    fontSize: 26,
    color: "#fff",
    fontWeight: "900",
    letterSpacing: -0.3,
  },

  headerBadge: {
    backgroundColor: "#EC4899",
    borderRadius: 999,
    minWidth: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },

  headerBadgeText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "900",
  },

  headerSub: {
    marginTop: 3,
    color: "rgba(255,255,255,0.45)",
    fontSize: 12.5,
    fontWeight: "600",
  },

  composeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(236,72,153,0.12)",
    borderWidth: 1,
    borderColor: "rgba(236,72,153,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },

  // ── Search ──
  searchWrap: {
    marginHorizontal: 16,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    backgroundColor: "rgba(255,255,255,0.045)",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  searchWrapFocused: {
    borderColor: "rgba(236,72,153,0.4)",
    backgroundColor: "rgba(236,72,153,0.05)",
  },

  searchInput: {
    flex: 1,
    color: "rgba(255,255,255,0.92)",
    fontWeight: "600",
    fontSize: 14,
  },

  // ── Bubble row ──
  bubblesSection: {
    paddingTop: 4,
    paddingBottom: 8,
  },

  sectionLabel: {
    paddingHorizontal: 20,
    marginBottom: 12,
    color: "rgba(255,255,255,0.5)",
    fontSize: 11.5,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },

  bubblesContent: {
    paddingHorizontal: 16,
    gap: 16,
  },

  bubbleItem: {
    alignItems: "center",
    width: 72,
  },

  bubbleAvatarWrap: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginBottom: 7,
    position: "relative",
  },

  bubbleAvatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
  },

  bubbleRing: {
    position: "absolute",
    inset: -3,
    borderRadius: 34,
    opacity: 0.85,
    // ring effect via border
    borderWidth: 2,
    borderColor: "transparent",
  },

  bubbleOnlineDot: {
    position: "absolute",
    right: 1,
    bottom: 1,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: "#22C55E",
    borderWidth: 2,
    borderColor: "#070A17",
    zIndex: 2,
  },

  bubbleName: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
    maxWidth: 68,
  },

  newBadge: {
    marginTop: 4,
    backgroundColor: "rgba(236,72,153,0.9)",
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },

  newBadgeText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },

  // ── Divider ──
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    marginTop: 6,
    marginBottom: 8,
    gap: 10,
  },

  divider: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.07)",
  },

  dividerLabel: {
    color: "rgba(255,255,255,0.35)",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },

  // ── Chat list ──
  listContent: {
    paddingHorizontal: 12,
    paddingTop: 4,
  },

  chatRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 20,
    gap: 12,
    marginVertical: 1,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },

  avatarPressable: {
    // gives a slightly bigger tap zone
  },

  avatarWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    position: "relative",
  },

  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.08)",
  },

  onlineDot: {
    position: "absolute",
    right: 1,
    bottom: 1,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: "#22C55E",
    borderWidth: 2.5,
    borderColor: "#070A17",
    zIndex: 2,
  },

  chatContent: {
    flex: 1,
    gap: 5,
  },

  chatTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },

  chatName: {
    flex: 1,
    color: "rgba(255,245,232,0.82)",
    fontWeight: "700",
    fontSize: 15,
  },

  chatNameUnread: {
    color: "#fff",
    fontWeight: "900",
  },

  chatTime: {
    color: "rgba(255,255,255,0.36)",
    fontSize: 11.5,
    fontWeight: "600",
  },

  chatTimeUnread: {
    color: "#EC4899",
    fontWeight: "800",
  },

  chatBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },

  chatPreview: {
    flex: 1,
    color: "rgba(255,255,255,0.46)",
    fontSize: 13,
    fontWeight: "500",
  },

  chatPreviewUnread: {
    color: "rgba(255,255,255,0.82)",
    fontWeight: "700",
  },

  unreadPill: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#EC4899",
    marginLeft: 6,
    flexShrink: 0,
  },

  profileArrow: {
    paddingLeft: 6,
    paddingVertical: 8,
  },

  // ── Empty ──
  emptyWrap: {
    paddingTop: 60,
    paddingHorizontal: 28,
    alignItems: "center",
    gap: 12,
  },

  emptyIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },

  emptyTitle: {
    color: "#fff",
    fontSize: 19,
    fontWeight: "900",
    textAlign: "center",
  },

  emptySub: {
    color: "rgba(255,255,255,0.52)",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
    maxWidth: 280,
  },

  emptyError: {
    color: "rgba(255,100,100,0.9)",
    fontSize: 13,
    textAlign: "center",
    fontWeight: "700",
  },

  discoverBtn: {
    marginTop: 8,
    borderRadius: 16,
    overflow: "hidden",
  },

  discoverBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 13,
  },

  discoverBtnText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 14.5,
    letterSpacing: 0.2,
  },
});
