import { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme, spacing, radius, formatINR } from "@/src/theme";
import { useAuth } from "@/src/auth";
import { api } from "@/src/api";

export default function Profile() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut, refresh } = useAuth();
  const [editing, setEditing] = useState(false);
  const profile = user?.profile || {};

  const [form, setForm] = useState({
    monthly_income: String(profile.monthly_income || 0),
    monthly_expenses: String(profile.monthly_expenses || 0),
    current_savings: String(profile.current_savings || 0),
    current_investments: String(profile.current_investments || 0),
    monthly_sip: String(profile.monthly_sip || 0),
    debts: String(profile.debts || 0),
    goal_year: String(profile.goal_year || 2035),
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.updateProfile({
        ...profile,
        monthly_income: parseFloat(form.monthly_income) || 0,
        monthly_expenses: parseFloat(form.monthly_expenses) || 0,
        current_savings: parseFloat(form.current_savings) || 0,
        current_investments: parseFloat(form.current_investments) || 0,
        monthly_sip: parseFloat(form.monthly_sip) || 0,
        debts: parseFloat(form.debts) || 0,
        goal_year: parseInt(form.goal_year) || 2035,
      });
      await refresh();
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace("/(auth)/welcome");
  };

  const rows = [
    { key: "monthly_income", label: "Monthly Income", icon: "wallet" },
    { key: "monthly_expenses", label: "Monthly Expenses", icon: "card" },
    { key: "current_savings", label: "Savings", icon: "save" },
    { key: "current_investments", label: "Investments", icon: "trending-up" },
    { key: "monthly_sip", label: "Monthly SIP", icon: "repeat" },
    { key: "debts", label: "Debts", icon: "alert-circle" },
    { key: "goal_year", label: "Goal Year", icon: "flag", raw: true },
  ];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.surface }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} testID="profile-screen">
        <View style={[styles.cover, { paddingTop: insets.top + 30 }]}>
          <LinearGradient colors={["rgba(16,185,129,0.2)", "rgba(9,9,11,1)"]} style={StyleSheet.absoluteFill} />
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user?.name?.[0] || "A").toUpperCase()}</Text>
          </View>
          <Text style={styles.coverName}>{user?.name}</Text>
          <Text style={styles.coverEmail}>{user?.email}</Text>
          <View style={styles.cityPill}>
            <Ionicons name="location" size={12} color={theme.brandPrimary} />
            <Text style={styles.cityText}>{profile.city} · {profile.risk_appetite}</Text>
          </View>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Financial Profile</Text>
          {!editing ? (
            <Pressable onPress={() => setEditing(true)} testID="profile-edit-button">
              <Text style={styles.linkBtn}>Edit</Text>
            </Pressable>
          ) : (
            <Pressable onPress={save} disabled={saving} testID="profile-save-button">
              {saving ? <ActivityIndicator color={theme.brandPrimary} size="small" /> : <Text style={styles.linkBtn}>Save</Text>}
            </Pressable>
          )}
        </View>

        {rows.map((r) => (
          <View key={r.key} style={styles.row} testID={`profile-row-${r.key}`}>
            <View style={styles.rowIcon}>
              <Ionicons name={r.icon as any} size={18} color={theme.brandPrimary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>{r.label}</Text>
              {editing ? (
                <TextInput
                  testID={`profile-input-${r.key}`}
                  value={(form as any)[r.key]}
                  onChangeText={(v) => setForm({ ...form, [r.key]: v })}
                  keyboardType="numeric"
                  style={styles.rowInput}
                />
              ) : (
                <Text style={styles.rowValue}>
                  {r.raw ? (profile as any)[r.key] : formatINR(Number((profile as any)[r.key] || 0))}
                </Text>
              )}
            </View>
          </View>
        ))}

        <Pressable style={styles.signOut} onPress={handleSignOut} testID="profile-signout-button">
          <Ionicons name="log-out-outline" size={18} color={theme.error} />
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>

        <Text style={styles.footer}>AURA Wealth Copilot · v1.0</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  cover: { alignItems: "center", paddingBottom: spacing.xl, paddingHorizontal: spacing.xl, marginBottom: spacing.xl, overflow: "hidden" },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: theme.brandPrimary, alignItems: "center", justifyContent: "center", marginBottom: spacing.md, borderWidth: 3, borderColor: theme.surfaceTertiary },
  avatarText: { color: theme.onBrandPrimary, fontSize: 36, fontWeight: "600" },
  coverName: { color: theme.onSurface, fontSize: 22, fontWeight: "600" },
  coverEmail: { color: theme.onSurfaceSecondary, fontSize: 13, marginTop: 4 },
  cityPill: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: spacing.md, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: theme.brandTertiary },
  cityText: { color: theme.brandPrimary, fontSize: 12, fontWeight: "600" },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.xl, marginBottom: spacing.md },
  sectionTitle: { color: theme.onSurface, fontSize: 16, fontWeight: "600" },
  linkBtn: { color: theme.brandPrimary, fontSize: 14, fontWeight: "600" },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginHorizontal: spacing.xl, paddingVertical: spacing.md, borderBottomWidth: 0.5, borderBottomColor: theme.divider },
  rowIcon: { width: 36, height: 36, borderRadius: radius.pill, backgroundColor: theme.brandTertiary, alignItems: "center", justifyContent: "center" },
  rowLabel: { color: theme.onSurfaceSecondary, fontSize: 12, marginBottom: 2 },
  rowValue: { color: theme.onSurface, fontSize: 15, fontWeight: "500" },
  rowInput: { color: theme.onSurface, fontSize: 15, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: theme.brandPrimary },
  signOut: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: spacing.sm, marginTop: spacing.xl, marginHorizontal: spacing.xl, paddingVertical: 14, borderRadius: radius.md, borderWidth: 1, borderColor: theme.error },
  signOutText: { color: theme.error, fontSize: 14, fontWeight: "600" },
  footer: { color: theme.onSurfaceSecondary, fontSize: 11, textAlign: "center", marginTop: spacing.xl },
});
