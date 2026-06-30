import { useState, useRef, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme, spacing, radius } from "@/src/theme";
import { api } from "@/src/api";

type Msg = { id: string; role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "If I move to Mumbai, buy a car, and invest ₹10k/month, where will I be in 2035?",
  "Can I afford a ₹1.5 Cr home in 5 years?",
  "How do I retire at 50?",
  "Should I prepay my loan or invest more?",
];

export default function Copilot() {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    (async () => {
      try {
        const hist = await api.chatHistory();
        const recent = hist.slice(-50).map((m: any) => ({ id: m.id, role: m.role, content: m.content }));
        setMessages(recent);
        if (hist.length) setSessionId(hist[hist.length - 1].session_id);
      } catch {}
    })();
  }, []);

  const send = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    const userMsg: Msg = { id: `u-${Date.now()}`, role: "user", content: msg };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const res = await api.chat(msg, sessionId);
      setSessionId(res.session_id);
      setMessages((m) => [...m, { id: `a-${Date.now()}`, role: "assistant", content: res.reply }]);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e: any) {
      setMessages((m) => [...m, { id: `e-${Date.now()}`, role: "assistant", content: `⚠️ ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.surface }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
    >
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.brandDot}>
          <Ionicons name="sparkles" size={16} color={theme.onBrandPrimary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Financial Twin</Text>
          <Text style={styles.headerSub}>Your Personal Financial Copilot</Text>
        </View>
      </View>

      {messages.length === 0 ? (
        <ScrollView contentContainerStyle={styles.emptyWrap} testID="copilot-empty">
          <Ionicons name="sparkles" size={48} color={theme.brandPrimary} />
          <Text style={styles.emptyTitle}>Ask me anything</Text>
          <Text style={styles.emptySub}>Your private wealth manager that knows your full financial picture.</Text>
          <View style={styles.suggestWrap}>
            {SUGGESTIONS.map((s, idx) => (
              <Pressable
                key={idx}
                testID={`copilot-suggestion-${idx}`}
                style={styles.suggest}
                onPress={() => send(s)}
              >
                <Text style={styles.suggestText}>{s}</Text>
                <Ionicons name="arrow-forward" size={14} color={theme.brandPrimary} />
              </Pressable>
            ))}
          </View>
        </ScrollView>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: spacing.xl, paddingBottom: 20 }}
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.role === "user" ? styles.userBubble : styles.aiBubble]}>
              {item.role === "assistant" && (
                <View style={styles.aiBadge}>
                  <Ionicons name="sparkles" size={10} color={theme.brandPrimary} />
                  <Text style={styles.aiBadgeText}>AURA</Text>
                </View>
              )}
              <Text style={item.role === "user" ? styles.userText : styles.aiText}>{item.content}</Text>
            </View>
          )}
          ListFooterComponent={loading ? (
            <View style={[styles.bubble, styles.aiBubble]}>
              <View style={styles.aiBadge}>
                <Ionicons name="sparkles" size={10} color={theme.brandPrimary} />
                <Text style={styles.aiBadgeText}>AURA</Text>
              </View>
              <View style={{ flexDirection: "row", gap: 6, paddingVertical: 6 }}>
                <View style={styles.thinkingDot} />
                <View style={styles.thinkingDot} />
                <View style={styles.thinkingDot} />
              </View>
            </View>
          ) : null}
        />
      )}

      <View style={[styles.composer, { paddingBottom: insets.bottom + 90 }]}>
        <TextInput
          testID="copilot-input"
          value={input}
          onChangeText={setInput}
          placeholder="Ask about your future…"
          placeholderTextColor={theme.onSurfaceSecondary}
          style={styles.composerInput}
          multiline
          maxLength={500}
        />
        <Pressable
          testID="copilot-send-button"
          style={[styles.sendBtn, (!input.trim() || loading) && { opacity: 0.4 }]}
          onPress={() => send()}
          disabled={!input.trim() || loading}
        >
          {loading ? <ActivityIndicator color={theme.onBrandPrimary} size="small" /> : <Ionicons name="arrow-up" size={20} color={theme.onBrandPrimary} />}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xl, paddingBottom: spacing.md, borderBottomWidth: 0.5, borderBottomColor: theme.border },
  brandDot: { width: 36, height: 36, borderRadius: radius.pill, backgroundColor: theme.brandPrimary, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: theme.onSurface, fontSize: 17, fontWeight: "600" },
  headerSub: { color: theme.onSurfaceSecondary, fontSize: 11, marginTop: 2 },
  emptyWrap: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.md, paddingBottom: 200 },
  emptyTitle: { color: theme.onSurface, fontSize: 24, fontWeight: "600", marginTop: spacing.md },
  emptySub: { color: theme.onSurfaceSecondary, fontSize: 14, textAlign: "center", maxWidth: 280, marginBottom: spacing.lg },
  suggestWrap: { width: "100%", gap: spacing.sm, marginTop: spacing.md },
  suggest: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: spacing.md, gap: spacing.sm, backgroundColor: theme.surfaceSecondary, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border },
  suggestText: { color: theme.onSurface, fontSize: 13, flex: 1 },
  bubble: { padding: spacing.md, borderRadius: radius.lg, marginBottom: spacing.md, maxWidth: "92%" },
  userBubble: { backgroundColor: theme.brandPrimary, alignSelf: "flex-end", borderBottomRightRadius: 4 },
  userText: { color: theme.onBrandPrimary, fontSize: 15, lineHeight: 22 },
  aiBubble: { backgroundColor: theme.surfaceSecondary, alignSelf: "flex-start", borderBottomLeftRadius: 4, borderWidth: 1, borderColor: theme.border },
  aiText: { color: theme.onSurface, fontSize: 15, lineHeight: 22 },
  aiBadge: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 6 },
  aiBadgeText: { color: theme.brandPrimary, fontSize: 9, fontWeight: "700", letterSpacing: 1 },
  thinkingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.brandPrimary, opacity: 0.6 },
  composer: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: 0.5, borderTopColor: theme.border, backgroundColor: theme.surface, alignItems: "flex-end" },
  composerInput: { flex: 1, backgroundColor: theme.surfaceSecondary, borderRadius: radius.lg, paddingHorizontal: spacing.lg, paddingVertical: 12, color: theme.onSurface, fontSize: 15, maxHeight: 120, borderWidth: 1, borderColor: theme.border },
  sendBtn: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: theme.brandPrimary, alignItems: "center", justifyContent: "center" },
});
