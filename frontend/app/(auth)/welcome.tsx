import { View, Text, StyleSheet, Pressable, ImageBackground } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme, spacing, radius } from "@/src/theme";

export default function Welcome() {
  const router = useRouter();
  return (
    <View style={styles.container} testID="welcome-screen">
      <ImageBackground
        source={{ uri: "https://images.unsplash.com/photo-1709626011485-6fe000ea2dbc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjV8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGdlb21ldHJpYyUyMGRhcmslMjBlbWVyYWxkJTIwbHV4dXJ5fGVufDB8fHx8MTc4MTIxNDExNHww&ixlib=rb-4.1.0&q=85" }}
        style={styles.bg}
        resizeMode="cover"
      >
        <LinearGradient
          colors={["rgba(9,9,11,0.3)", "rgba(9,9,11,0.7)", "#09090B"]}
          locations={[0, 0.5, 1]}
          style={styles.scrim}
        />
        <View style={styles.brandRow}>
          <View style={styles.brandDot}>
            <Ionicons name="sparkles" size={18} color={theme.onBrandPrimary} />
          </View>
          <Text style={styles.brandText}>AURA</Text>
        </View>

        <View style={styles.bottom}>
          <Text style={styles.eyebrow}>FINANCIAL DIGITAL TWIN</Text>
          <Text style={styles.headline}>
            See every{"\n"}possible future.
          </Text>
          <Text style={styles.subtext}>
            Simulate wealth, test life decisions, and chat with your AI copilot — built for India&apos;s modern investor.
          </Text>

          <Pressable
            testID="welcome-get-started-button"
            style={styles.primaryBtn}
            onPress={() => router.push("/(auth)/register")}
          >
            <Text style={styles.primaryBtnText}>Get Started</Text>
            <Ionicons name="arrow-forward" size={20} color={theme.onBrandPrimary} />
          </Pressable>

          <Pressable
            testID="welcome-signin-button"
            style={styles.ghostBtn}
            onPress={() => router.push("/(auth)/login")}
          >
            <Text style={styles.ghostBtnText}>I already have an account</Text>
          </Pressable>
        </View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.surface },
  bg: { flex: 1 },
  scrim: { ...StyleSheet.absoluteFillObject },
  brandRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: 60, marginLeft: spacing.xl },
  brandDot: { width: 32, height: 32, borderRadius: radius.pill, backgroundColor: theme.brandPrimary, alignItems: "center", justifyContent: "center" },
  brandText: { color: theme.onSurface, fontSize: 18, fontWeight: "700", letterSpacing: 4 },
  bottom: { marginTop: "auto", paddingHorizontal: spacing.xl, paddingBottom: spacing["3xl"] },
  eyebrow: { color: theme.brandPrimary, letterSpacing: 3, fontSize: 11, fontWeight: "700", marginBottom: spacing.md },
  headline: { color: theme.onSurface, fontSize: 44, fontWeight: "600", lineHeight: 50, marginBottom: spacing.lg },
  subtext: { color: theme.onSurfaceSecondary, fontSize: 15, lineHeight: 22, marginBottom: spacing["2xl"] },
  primaryBtn: {
    backgroundColor: theme.brandPrimary,
    paddingVertical: 18,
    borderRadius: radius.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  primaryBtnText: { color: theme.onBrandPrimary, fontSize: 16, fontWeight: "700" },
  ghostBtn: { paddingVertical: spacing.md, alignItems: "center" },
  ghostBtnText: { color: theme.onSurfaceSecondary, fontSize: 14 },
});
