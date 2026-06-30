import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { LineChart } from "react-native-gifted-charts";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme, spacing, radius, formatINR } from "@/src/theme";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";

export default function Dashboard() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const [forecast, setForecast] = useState<any>(null);
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [f, i] = await Promise.all([api.forecast(), api.insights()]);
      setForecast(f);
      setInsights(i);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.surface }]}>
        <ActivityIndicator color={theme.brandPrimary} size="large" />
      </View>
    );
  }

  const timeline = forecast?.baseline?.timeline ?? [];
  const chartData = timeline.map((t: any, idx: number) => ({
    value: t.net_worth / 100000, // in Lakhs
    label: idx % Math.ceil(timeline.length / 5) === 0 ? String(t.year) : "",
    dataPointText: "",
  }));

  const startNW = forecast?.baseline?.starting_net_worth ?? 0;
  const finalNW = forecast?.baseline?.final_net_worth ?? 0;
  const gain = finalNW - startNW;
  const gainPct = startNW ? ((gain / Math.abs(startNW)) * 100).toFixed(0) : "0";
  const goalYear = forecast?.profile?.goal_year ?? 2035;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.surface }}
      contentContainerStyle={{ paddingBottom: 120, paddingTop: insets.top + 12 }}
      refreshControl={<RefreshControl tintColor={theme.brandPrimary} refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      testID="dashboard-screen"
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back</Text>
          <Text style={styles.name}>{user?.name?.split(" ")[0] || "Investor"}</Text>
        </View>
        <View style={styles.riskBadge}>
          <Ionicons name="shield-checkmark" size={14} color={theme.brandPrimary} />
          <Text style={styles.riskText}>Risk {insights?.risk_score ?? "—"}</Text>
        </View>
      </View>

      <View style={styles.heroCard}>
        <LinearGradient
          colors={["rgba(16,185,129,0.25)", "rgba(16,185,129,0.05)", "rgba(9,9,11,0)"]}
          style={StyleSheet.absoluteFill}
        />
        <Text style={styles.heroLabel}>NET WORTH TODAY</Text>
        <Text style={styles.heroValue} testID="dashboard-networth-value">{formatINR(startNW)}</Text>

        <View style={styles.heroRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroSubLabel}>Projected {goalYear}</Text>
            <Text style={styles.heroSubValue}>{formatINR(finalNW)}</Text>
          </View>
          <View style={[styles.gainPill, gain >= 0 ? styles.gainUp : styles.gainDown]}>
            <Ionicons name={gain >= 0 ? "trending-up" : "trending-down"} size={14} color={gain >= 0 ? theme.success : theme.error} />
            <Text style={[styles.gainText, { color: gain >= 0 ? theme.success : theme.error }]}>
              {gain >= 0 ? "+" : ""}{gainPct}%
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.chartCard}>
        <Text style={styles.cardTitle}>Wealth Projection</Text>
        <Text style={styles.cardSub}>Net worth in ₹ Lakhs</Text>
        {chartData.length > 1 && (
          <LineChart
            data={chartData}
            curved
            areaChart
            startFillColor={theme.brandPrimary}
            endFillColor={theme.surface}
            startOpacity={0.5}
            endOpacity={0.05}
            color={theme.brandPrimary}
            thickness={2.5}
            hideDataPoints
            xAxisColor={theme.border}
            yAxisColor="transparent"
            yAxisTextStyle={{ color: theme.onSurfaceSecondary, fontSize: 10 }}
            xAxisLabelTextStyle={{ color: theme.onSurfaceSecondary, fontSize: 10 }}
            noOfSections={4}
            initialSpacing={8}
            spacing={Math.max(30, 280 / chartData.length)}
            rulesColor={theme.divider}
            rulesType="solid"
            height={180}
          />
        )}
      </View>

      <Pressable
        style={styles.actionRow}
        onPress={() => router.push("/(tabs)/scenarios")}
        testID="dashboard-cta-scenarios"
      >
        <View style={styles.actionIcon}>
          <Ionicons name="flask" size={20} color={theme.brandPrimary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.actionTitle}>Run a What-If</Text>
          <Text style={styles.actionSub}>Test life decisions, see future outcomes.</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.onSurfaceSecondary} />
      </Pressable>

      <Pressable
        style={styles.actionRow}
        onPress={() => router.push("/(tabs)/copilot")}
        testID="dashboard-cta-copilot"
      >
        <View style={styles.actionIcon}>
          <Ionicons name="sparkles" size={20} color={theme.brandPrimary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.actionTitle}>Ask your AI Copilot</Text>
          <Text style={styles.actionSub}>&quot;If I move to Mumbai, what changes?&quot;</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.onSurfaceSecondary} />
      </Pressable>

      <Text style={styles.sectionTitle}>Insights</Text>
      {(insights?.insights ?? []).map((it: any, idx: number) => (
        <View key={idx} style={styles.insightCard} testID={`insight-card-${idx}`}>
          <View style={[
            styles.insightDot,
            it.type === "warning" && { backgroundColor: "rgba(245,158,11,0.15)" },
            it.type === "success" && { backgroundColor: theme.brandTertiary },
            it.type === "info" && { backgroundColor: "rgba(228,228,231,0.08)" },
          ]}>
            <Ionicons
              name={it.type === "warning" ? "warning" : it.type === "success" ? "checkmark-circle" : "information-circle"}
              size={18}
              color={it.type === "warning" ? theme.warning : it.type === "success" ? theme.brandPrimary : theme.info}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.insightTitle}>{it.title}</Text>
            <Text style={styles.insightBody}>{it.body}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.xl, marginBottom: spacing.lg },
  greeting: { color: theme.onSurfaceSecondary, fontSize: 13, marginBottom: 2 },
  name: { color: theme.onSurface, fontSize: 22, fontWeight: "600" },
  riskBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: theme.brandTertiary, borderWidth: 1, borderColor: theme.brandPrimary },
  riskText: { color: theme.brandPrimary, fontSize: 12, fontWeight: "600" },
  heroCard: { marginHorizontal: spacing.xl, padding: spacing.xl, borderRadius: radius.lg, backgroundColor: theme.surfaceSecondary, borderWidth: 1, borderColor: theme.border, overflow: "hidden", marginBottom: spacing.lg },
  heroLabel: { color: theme.onSurfaceSecondary, fontSize: 11, letterSpacing: 2, fontWeight: "600", marginBottom: spacing.sm },
  heroValue: { color: theme.onSurface, fontSize: 40, fontWeight: "500", marginBottom: spacing.lg },
  heroRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroSubLabel: { color: theme.onSurfaceSecondary, fontSize: 11, letterSpacing: 1.5, marginBottom: 4 },
  heroSubValue: { color: theme.onSurface, fontSize: 20, fontWeight: "600" },
  gainPill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill },
  gainUp: { backgroundColor: theme.brandTertiary },
  gainDown: { backgroundColor: "rgba(239,68,68,0.15)" },
  gainText: { fontSize: 13, fontWeight: "700" },
  chartCard: { marginHorizontal: spacing.xl, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: theme.surfaceSecondary, borderWidth: 1, borderColor: theme.border, marginBottom: spacing.lg },
  cardTitle: { color: theme.onSurface, fontSize: 16, fontWeight: "600" },
  cardSub: { color: theme.onSurfaceSecondary, fontSize: 12, marginBottom: spacing.md },
  actionRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, marginHorizontal: spacing.xl, backgroundColor: theme.surfaceSecondary, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, marginBottom: spacing.sm },
  actionIcon: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: theme.brandTertiary, alignItems: "center", justifyContent: "center" },
  actionTitle: { color: theme.onSurface, fontSize: 15, fontWeight: "600" },
  actionSub: { color: theme.onSurfaceSecondary, fontSize: 12, marginTop: 2 },
  sectionTitle: { color: theme.onSurface, fontSize: 18, fontWeight: "600", marginTop: spacing.xl, marginBottom: spacing.md, paddingHorizontal: spacing.xl },
  insightCard: { flexDirection: "row", gap: spacing.md, padding: spacing.lg, marginHorizontal: spacing.xl, backgroundColor: theme.surfaceSecondary, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, marginBottom: spacing.sm },
  insightDot: { width: 36, height: 36, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  insightTitle: { color: theme.onSurface, fontSize: 14, fontWeight: "600", marginBottom: 2 },
  insightBody: { color: theme.onSurfaceSecondary, fontSize: 13, lineHeight: 18 },
});
