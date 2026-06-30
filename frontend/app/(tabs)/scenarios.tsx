import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, ActivityIndicator, Modal, KeyboardAvoidingView, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LineChart } from "react-native-gifted-charts";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { theme, spacing, radius, formatINR } from "@/src/theme";
import { api } from "@/src/api";

const PRESETS = [
  { name: "Move to Mumbai", icon: "business", extra_monthly_expense: 25000, extra_monthly_sip: 0, one_time_expense: 50000, income_change_pct: 10, years: 10 },
  { name: "Buy a Car (₹12L)", icon: "car", extra_monthly_expense: 18000, extra_monthly_sip: 0, one_time_expense: 300000, income_change_pct: 0, years: 10 },
  { name: "Boost SIP ₹10k", icon: "trending-up", extra_monthly_expense: 0, extra_monthly_sip: 10000, one_time_expense: 0, income_change_pct: 0, years: 10 },
  { name: "Career switch +30%", icon: "rocket", extra_monthly_expense: 0, extra_monthly_sip: 0, one_time_expense: 0, income_change_pct: 30, years: 10 },
];

export default function Scenarios() {
  const insets = useSafeAreaInsets();
  const [scenarios, setScenarios] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    extra_monthly_expense: "",
    one_time_expense: "",
    extra_monthly_sip: "",
    income_change_pct: "",
    years: "10",
  });

  const load = async () => {
    try {
      const list = await api.listScenarios();
      setScenarios(list);
    } catch {}
    setLoading(false);
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const openPreset = (p: any) => {
    setForm({
      name: p.name,
      extra_monthly_expense: String(p.extra_monthly_expense),
      one_time_expense: String(p.one_time_expense),
      extra_monthly_sip: String(p.extra_monthly_sip),
      income_change_pct: String(p.income_change_pct),
      years: String(p.years),
    });
    setError("");
    setModal(true);
  };

  const openBlank = () => {
    setForm({ name: "", extra_monthly_expense: "", one_time_expense: "", extra_monthly_sip: "", income_change_pct: "", years: "10" });
    setError("");
    setModal(true);
  };

  const submit = async () => {
    if (!form.name.trim()) {
      setError("Give your scenario a name");
      return;
    }
    setCreating(true);
    setError("");
    try {
      await api.createScenario({
        name: form.name.trim(),
        description: "",
        extra_monthly_expense: parseFloat(form.extra_monthly_expense) || 0,
        one_time_expense: parseFloat(form.one_time_expense) || 0,
        extra_monthly_sip: parseFloat(form.extra_monthly_sip) || 0,
        income_change_pct: parseFloat(form.income_change_pct) || 0,
        years: parseInt(form.years) || 10,
      });
      setModal(false);
      load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCreating(false);
    }
  };

  const del = async (id: string) => {
    await api.deleteScenario(id);
    load();
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.surface }} testID="scenarios-screen">
      <ScrollView contentContainerStyle={{ paddingBottom: 120, paddingTop: insets.top + 12 }}>
        <View style={styles.header}>
          <Text style={styles.h1}>Scenarios Lab</Text>
          <Text style={styles.h1Sub}>What if your life took a different path?</Text>
        </View>

        <Text style={styles.sectionTitle}>Quick Start</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetRow}>
          {PRESETS.map((p) => (
            <Pressable
              key={p.name}
              testID={`scenario-preset-${p.name}`}
              style={styles.preset}
              onPress={() => openPreset(p)}
            >
              <Ionicons name={p.icon as any} size={22} color={theme.brandPrimary} />
              <Text style={styles.presetText}>{p.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Pressable style={styles.customBtn} onPress={openBlank} testID="scenario-create-custom-button">
          <Ionicons name="add-circle" size={22} color={theme.brandPrimary} />
          <Text style={styles.customBtnText}>Build a custom scenario</Text>
        </Pressable>

        <Text style={styles.sectionTitle}>Your Simulations</Text>
        {loading ? (
          <ActivityIndicator color={theme.brandPrimary} style={{ marginTop: spacing.xl }} />
        ) : scenarios.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="flask-outline" size={42} color={theme.onSurfaceSecondary} />
            <Text style={styles.emptyTitle}>No scenarios yet</Text>
            <Text style={styles.emptySub}>Tap a preset above or build a custom what-if to see your future.</Text>
          </View>
        ) : (
          scenarios.map((s) => <ScenarioCard key={s.id} s={s} onDelete={() => del(s.id)} />)
        )}
      </ScrollView>

      <Modal visible={modal} transparent animationType="slide" onRequestClose={() => setModal(false)}>
        <KeyboardAvoidingView style={styles.modalRoot} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Pressable style={styles.modalBackdrop} onPress={() => setModal(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.modalTitle}>New scenario</Text>
            <ScrollView>
              <Field label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} testID="scenario-form-name" />
              <Field label="Extra monthly expense (₹)" value={form.extra_monthly_expense} onChange={(v) => setForm({ ...form, extra_monthly_expense: v })} keyboard="numeric" testID="scenario-form-exp" />
              <Field label="One-time expense (₹)" value={form.one_time_expense} onChange={(v) => setForm({ ...form, one_time_expense: v })} keyboard="numeric" testID="scenario-form-onetime" />
              <Field label="Extra monthly SIP (₹)" value={form.extra_monthly_sip} onChange={(v) => setForm({ ...form, extra_monthly_sip: v })} keyboard="numeric" testID="scenario-form-sip" />
              <Field label="Income change (%)" value={form.income_change_pct} onChange={(v) => setForm({ ...form, income_change_pct: v })} keyboard="numeric" testID="scenario-form-income" />
              <Field label="Years to simulate" value={form.years} onChange={(v) => setForm({ ...form, years: v })} keyboard="numeric" testID="scenario-form-years" />
              {!!error && <Text style={styles.error}>{error}</Text>}
              <Pressable style={styles.primaryBtn} onPress={submit} disabled={creating} testID="scenario-form-submit">
                {creating ? <ActivityIndicator color={theme.onBrandPrimary} /> : <Text style={styles.primaryBtnText}>Run Simulation</Text>}
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function Field({ label, value, onChange, keyboard, testID }: any) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChange}
        keyboardType={keyboard || "default"}
        placeholderTextColor={theme.onSurfaceSecondary}
        style={styles.fieldInput}
      />
    </View>
  );
}

function ScenarioCard({ s, onDelete }: any) {
  const baseTL = s.result.baseline.timeline as any[];
  const scenTL = s.result.scenario.timeline as any[];
  const baseData = baseTL.map((t) => ({ value: t.net_worth / 100000 }));
  const scenData = scenTL.map((t) => ({ value: t.net_worth / 100000 }));
  const delta = s.result.delta_net_worth;
  const positive = delta >= 0;

  return (
    <View style={styles.card} testID={`scenario-card-${s.id}`}>
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{s.name}</Text>
          <Text style={styles.cardMeta}>
            Baseline {formatINR(s.result.baseline.final_net_worth)} → Scenario {formatINR(s.result.scenario.final_net_worth)}
          </Text>
        </View>
        <Pressable onPress={onDelete} testID={`scenario-delete-${s.id}`}>
          <Ionicons name="trash-outline" size={18} color={theme.onSurfaceSecondary} />
        </Pressable>
      </View>

      <View style={styles.deltaPill}>
        <Ionicons name={positive ? "arrow-up" : "arrow-down"} size={14} color={positive ? theme.success : theme.error} />
        <Text style={[styles.deltaText, { color: positive ? theme.success : theme.error }]}>
          {positive ? "+" : ""}{formatINR(delta)} vs baseline
        </Text>
      </View>

      <LineChart
        data={baseData}
        data2={scenData}
        curved
        hideDataPoints
        color={theme.onSurfaceSecondary}
        color2={theme.brandPrimary}
        thickness={2}
        thickness2={2.5}
        xAxisColor={theme.border}
        yAxisColor="transparent"
        yAxisTextStyle={{ color: theme.onSurfaceSecondary, fontSize: 10 }}
        noOfSections={3}
        initialSpacing={6}
        spacing={Math.max(22, 260 / baseData.length)}
        rulesColor={theme.divider}
        rulesType="solid"
        height={140}
        adjustToWidth
      />
      <View style={styles.legendRow}>
        <Legend color={theme.onSurfaceSecondary} label="Baseline" />
        <Legend color={theme.brandPrimary} label="Scenario" />
      </View>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.xl, marginBottom: spacing.lg },
  h1: { color: theme.onSurface, fontSize: 28, fontWeight: "600" },
  h1Sub: { color: theme.onSurfaceSecondary, fontSize: 14, marginTop: 4 },
  sectionTitle: { color: theme.onSurface, fontSize: 16, fontWeight: "600", paddingHorizontal: spacing.xl, marginTop: spacing.lg, marginBottom: spacing.md },
  presetRow: { paddingHorizontal: spacing.xl, gap: spacing.md },
  preset: { width: 140, padding: spacing.lg, borderRadius: radius.md, backgroundColor: theme.surfaceSecondary, borderWidth: 1, borderColor: theme.border, gap: spacing.sm, flexShrink: 0 },
  presetText: { color: theme.onSurface, fontSize: 13, fontWeight: "600" },
  customBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, marginHorizontal: spacing.xl, marginTop: spacing.md, paddingVertical: 14, borderRadius: radius.md, backgroundColor: theme.brandTertiary, borderWidth: 1, borderColor: theme.brandPrimary },
  customBtnText: { color: theme.brandPrimary, fontWeight: "700" },
  card: { marginHorizontal: spacing.xl, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: theme.surfaceSecondary, borderWidth: 1, borderColor: theme.border, marginBottom: spacing.md },
  cardHeader: { flexDirection: "row", alignItems: "flex-start", marginBottom: spacing.md },
  cardTitle: { color: theme.onSurface, fontSize: 16, fontWeight: "600", marginBottom: 2 },
  cardMeta: { color: theme.onSurfaceSecondary, fontSize: 12 },
  deltaPill: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: theme.surfaceTertiary, marginBottom: spacing.md },
  deltaText: { fontSize: 12, fontWeight: "700" },
  legendRow: { flexDirection: "row", gap: spacing.lg, marginTop: spacing.sm },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: theme.onSurfaceSecondary, fontSize: 12 },
  empty: { alignItems: "center", padding: spacing["2xl"], marginHorizontal: spacing.xl, borderRadius: radius.lg, borderWidth: 1, borderColor: theme.border, borderStyle: "dashed", gap: spacing.md },
  emptyTitle: { color: theme.onSurface, fontSize: 16, fontWeight: "600" },
  emptySub: { color: theme.onSurfaceSecondary, fontSize: 13, textAlign: "center" },
  modalRoot: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  modalSheet: { backgroundColor: theme.surfaceSecondary, padding: spacing.xl, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: "85%" },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: theme.surfaceTertiary, alignSelf: "center", marginBottom: spacing.lg },
  modalTitle: { color: theme.onSurface, fontSize: 22, fontWeight: "600", marginBottom: spacing.lg },
  fieldLabel: { color: theme.onSurfaceSecondary, fontSize: 11, letterSpacing: 1.5, marginBottom: 6, textTransform: "uppercase" },
  fieldInput: { backgroundColor: theme.surfaceTertiary, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 14, color: theme.onSurface, fontSize: 15 },
  primaryBtn: { backgroundColor: theme.brandPrimary, paddingVertical: 16, borderRadius: radius.lg, alignItems: "center", marginTop: spacing.md, marginBottom: spacing.xl },
  primaryBtnText: { color: theme.onBrandPrimary, fontSize: 16, fontWeight: "700" },
  error: { color: theme.error, marginBottom: spacing.sm },
});
