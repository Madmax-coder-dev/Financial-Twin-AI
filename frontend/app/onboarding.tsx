import { useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme, spacing, radius } from "@/src/theme";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";

const cities = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Pune", "Chennai", "Kolkata"];
const risk = ["conservative", "moderate", "aggressive"];

export default function Onboarding() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [data, setData] = useState({
    age: "28",
    city: "Bengaluru",
    monthly_income: "150000",
    monthly_expenses: "70000",
    current_savings: "300000",
    current_investments: "500000",
    monthly_sip: "20000",
    debts: "0",
    risk_appetite: "moderate",
    goal_year: "2035",
  });

  const setField = (k: string, v: string) => setData({ ...data, [k]: v });

  const next = () => setStep((s) => s + 1);
  const prev = () => setStep((s) => Math.max(0, s - 1));

  const submit = async () => {
    setError("");
    setLoading(true);
    try {
      await api.updateProfile({
        age: parseInt(data.age) || 28,
        city: data.city,
        monthly_income: parseFloat(data.monthly_income) || 0,
        monthly_expenses: parseFloat(data.monthly_expenses) || 0,
        current_savings: parseFloat(data.current_savings) || 0,
        current_investments: parseFloat(data.current_investments) || 0,
        monthly_sip: parseFloat(data.monthly_sip) || 0,
        debts: parseFloat(data.debts) || 0,
        risk_appetite: data.risk_appetite,
        goal_year: parseInt(data.goal_year) || 2035,
        expected_return_pct: 12,
        inflation_pct: 6,
        salary_growth_pct: 8,
        currency: "INR",
      });
      await refresh();
      router.replace("/(tabs)");
    } catch (e: any) {
      setError(e.message || "Could not save");
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    {
      title: "About you",
      subtitle: "We'll use this to model your digital twin.",
      fields: [
        { key: "age", label: "Age", keyboard: "numeric" as const, prefix: "" },
        { key: "city", label: "City", keyboard: "default" as const, prefix: "", options: cities },
      ],
    },
    {
      title: "Income & Expenses",
      subtitle: "Monthly figures in ₹.",
      fields: [
        { key: "monthly_income", label: "Monthly Income", keyboard: "numeric" as const, prefix: "₹" },
        { key: "monthly_expenses", label: "Monthly Expenses", keyboard: "numeric" as const, prefix: "₹" },
      ],
    },
    {
      title: "Wealth today",
      subtitle: "Approximate is fine.",
      fields: [
        { key: "current_savings", label: "Savings (bank/FD)", keyboard: "numeric" as const, prefix: "₹" },
        { key: "current_investments", label: "Investments (stocks/MF)", keyboard: "numeric" as const, prefix: "₹" },
        { key: "monthly_sip", label: "Monthly SIP", keyboard: "numeric" as const, prefix: "₹" },
        { key: "debts", label: "Outstanding debts", keyboard: "numeric" as const, prefix: "₹" },
      ],
    },
    {
      title: "Goals & risk",
      subtitle: "How aggressive should your twin invest?",
      fields: [
        { key: "risk_appetite", label: "Risk appetite", keyboard: "default" as const, prefix: "", options: risk },
        { key: "goal_year", label: "Target year", keyboard: "numeric" as const, prefix: "" },
      ],
    },
  ];

  const current = steps[step];
  const isLast = step === steps.length - 1;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.surface }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.progressRow}>
          {steps.map((_, i) => (
            <View key={i} style={[styles.dot, i <= step && styles.dotActive]} />
          ))}
        </View>

        <Text style={styles.stepLabel}>STEP {step + 1} OF {steps.length}</Text>
        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.subtitle}>{current.subtitle}</Text>

        {current.fields.map((f: any) => (
          <View key={f.key} style={styles.field}>
            <Text style={styles.label}>{f.label}</Text>
            {f.options ? (
              <View style={styles.chipRow}>
                {f.options.map((opt: string) => (
                  <Pressable
                    key={opt}
                    testID={`onboarding-chip-${f.key}-${opt}`}
                    onPress={() => setField(f.key, opt)}
                    style={[styles.chip, (data as any)[f.key] === opt && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, (data as any)[f.key] === opt && styles.chipTextActive]}>
                      {opt[0].toUpperCase() + opt.slice(1)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <View style={styles.inputRow}>
                {f.prefix ? <Text style={styles.prefix}>{f.prefix}</Text> : null}
                <TextInput
                  testID={`onboarding-input-${f.key}`}
                  value={(data as any)[f.key]}
                  onChangeText={(v) => setField(f.key, v)}
                  keyboardType={f.keyboard}
                  placeholder="0"
                  placeholderTextColor={theme.onSurfaceSecondary}
                  style={styles.input}
                />
              </View>
            )}
          </View>
        ))}

        {!!error && <Text style={styles.error}>{error}</Text>}

        <View style={styles.actions}>
          {step > 0 && (
            <Pressable style={styles.ghost} onPress={prev} testID="onboarding-back-button">
              <Ionicons name="chevron-back" size={20} color={theme.onSurface} />
              <Text style={styles.ghostText}>Back</Text>
            </Pressable>
          )}
          {!isLast ? (
            <Pressable style={[styles.primary, { flex: 1 }]} onPress={next} testID="onboarding-next-button">
              <Text style={styles.primaryText}>Continue</Text>
              <Ionicons name="arrow-forward" size={20} color={theme.onBrandPrimary} />
            </Pressable>
          ) : (
            <Pressable style={[styles.primary, { flex: 1 }]} onPress={submit} disabled={loading} testID="onboarding-finish-button">
              {loading ? <ActivityIndicator color={theme.onBrandPrimary} /> : <>
                <Text style={styles.primaryText}>Build my twin</Text>
                <Ionicons name="sparkles" size={20} color={theme.onBrandPrimary} />
              </>}
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, paddingTop: 80, paddingBottom: 60 },
  progressRow: { flexDirection: "row", gap: 6, marginBottom: spacing.xl },
  dot: { flex: 1, height: 4, borderRadius: 2, backgroundColor: theme.surfaceTertiary },
  dotActive: { backgroundColor: theme.brandPrimary },
  stepLabel: { color: theme.brandPrimary, letterSpacing: 2, fontSize: 11, fontWeight: "700", marginBottom: spacing.sm },
  title: { color: theme.onSurface, fontSize: 30, fontWeight: "600", marginBottom: spacing.sm },
  subtitle: { color: theme.onSurfaceSecondary, fontSize: 15, marginBottom: spacing["2xl"] },
  field: { marginBottom: spacing.lg },
  label: { color: theme.onSurfaceSecondary, fontSize: 12, letterSpacing: 1.5, marginBottom: spacing.sm, textTransform: "uppercase" },
  inputRow: { flexDirection: "row", alignItems: "center", backgroundColor: theme.surfaceSecondary, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, paddingHorizontal: spacing.lg },
  prefix: { color: theme.onSurfaceSecondary, fontSize: 16, marginRight: spacing.sm },
  input: { flex: 1, paddingVertical: 16, color: theme.onSurface, fontSize: 16 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: { paddingHorizontal: spacing.lg, paddingVertical: 10, borderRadius: radius.pill, backgroundColor: theme.surfaceSecondary, borderWidth: 1, borderColor: theme.border },
  chipActive: { backgroundColor: theme.brandTertiary, borderColor: theme.brandPrimary },
  chipText: { color: theme.onSurfaceSecondary, fontSize: 14 },
  chipTextActive: { color: theme.brandPrimary, fontWeight: "600" },
  error: { color: theme.error, marginBottom: spacing.md },
  actions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.xl },
  ghost: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: theme.border, gap: spacing.xs },
  ghostText: { color: theme.onSurface, fontSize: 15 },
  primary: { backgroundColor: theme.brandPrimary, paddingVertical: 18, borderRadius: radius.lg, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: spacing.sm },
  primaryText: { color: theme.onBrandPrimary, fontSize: 16, fontWeight: "700" },
});
