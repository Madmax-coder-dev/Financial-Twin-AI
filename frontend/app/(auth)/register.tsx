import { useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme, spacing, radius } from "@/src/theme";
import { useAuth } from "@/src/auth";

export default function Register() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    if (!name.trim() || !email.trim() || password.length < 6) {
      setError("Enter name, valid email, and password (6+ chars).");
      return;
    }
    setLoading(true);
    try {
      await signUp(email.trim().toLowerCase(), password, name.trim());
      router.replace("/onboarding");
    } catch (e: any) {
      setError(e.message || "Sign up failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.surface }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} style={styles.back} testID="register-back-button">
          <Ionicons name="chevron-back" size={26} color={theme.onSurface} />
        </Pressable>
        <Text style={styles.title}>Create account</Text>
        <Text style={styles.subtitle}>Build your financial digital twin in 60 seconds.</Text>

        <View style={styles.field}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            testID="register-name-input"
            value={name}
            onChangeText={setName}
            placeholder="Arjun Mehta"
            placeholderTextColor={theme.onSurfaceSecondary}
            style={styles.input}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            testID="register-email-input"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={theme.onSurfaceSecondary}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            testID="register-password-input"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="At least 6 characters"
            placeholderTextColor={theme.onSurfaceSecondary}
            style={styles.input}
          />
        </View>
        {!!error && <Text style={styles.error} testID="register-error">{error}</Text>}

        <Pressable testID="register-submit-button" style={styles.primary} onPress={submit} disabled={loading}>
          {loading ? <ActivityIndicator color={theme.onBrandPrimary} /> : <Text style={styles.primaryText}>Create account</Text>}
        </Pressable>

        <Pressable onPress={() => router.replace("/(auth)/login")} style={styles.linkRow} testID="register-goto-login">
          <Text style={styles.linkMuted}>Already have an account? </Text>
          <Text style={styles.link}>Sign in</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.xl, paddingTop: 80 },
  back: { width: 40, height: 40, justifyContent: "center", marginBottom: spacing.lg },
  title: { color: theme.onSurface, fontSize: 32, fontWeight: "600", marginBottom: spacing.sm },
  subtitle: { color: theme.onSurfaceSecondary, fontSize: 15, marginBottom: spacing["2xl"] },
  field: { marginBottom: spacing.lg },
  label: { color: theme.onSurfaceSecondary, fontSize: 12, letterSpacing: 1.5, marginBottom: spacing.sm, textTransform: "uppercase" },
  input: { backgroundColor: theme.surfaceSecondary, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: 16, color: theme.onSurface, fontSize: 16, borderWidth: 1, borderColor: theme.border },
  error: { color: theme.error, marginBottom: spacing.md },
  primary: { backgroundColor: theme.brandPrimary, paddingVertical: 18, borderRadius: radius.lg, alignItems: "center", marginTop: spacing.md },
  primaryText: { color: theme.onBrandPrimary, fontSize: 16, fontWeight: "700" },
  linkRow: { flexDirection: "row", justifyContent: "center", marginTop: spacing.xl },
  linkMuted: { color: theme.onSurfaceSecondary, fontSize: 14 },
  link: { color: theme.brandPrimary, fontSize: 14, fontWeight: "600" },
});
