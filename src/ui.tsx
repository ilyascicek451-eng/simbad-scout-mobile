import React, { type ReactNode } from "react";
import { ActivityIndicator, Appearance, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Renkler telefona göre (web ile aynı): koyu temada "Gece mavisi", açık temada "Açık ve ferah". Uygulama açılırken seçilir.
const DARK = { bg: "#0A1633", deep: "#1B3A78", gold: "#FFD23F", ink: "#FFFFFF", muted: "#CFDCF7", line: "#3A62B8",
  panel: "#132A5C", warn: "#FFD9A8", pick: "#1F4FB3", okbg: "#0D3B2E", okline: "#22A06B", oktext: "#8FE3B8", bad: "#FF9FB4",
  onGold: "#0A1633" };
const LIGHT = { bg: "#EEF3FB", deep: "#DCE8FF", gold: "#1A5FE0", ink: "#0D1A33", muted: "#3F4E6B", line: "#B9C8E4",
  panel: "#FFFFFF", warn: "#8A4B00", pick: "#DCE8FF", okbg: "#E3F6EC", okline: "#3FAE76", oktext: "#17663F", bad: "#C0264B",
  onGold: "#FFFFFF" };
export const IS_LIGHT = Appearance.getColorScheme() === "light";
export const C = IS_LIGHT ? LIGHT : DARK;

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={s.card}>
      {title ? <Text accessibilityRole="header" style={s.cardTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function P({ children, muted, small }: { children: ReactNode; muted?: boolean; small?: boolean }) {
  return <Text style={[s.p, muted && { color: C.muted }, small && { fontSize: 13 }]}>{children}</Text>;
}

export function H1({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" style={s.h1}>{children}</Text>;
}

/** Status as text + symbol, never colour alone (WCAG 1.4.1). */
export function Badge({ tone, text }: { tone: "good" | "warn" | "bad" | "neutral"; text: string }) {
  const symbol = { good: "●", warn: "◐", bad: "○", neutral: "–" }[tone];
  const color = tone === "good" ? C.gold : tone === "warn" ? C.warn : C.muted;
  return (
    <View accessible accessibilityLabel={text} style={[s.badge, { borderColor: color }]}>
      <Text importantForAccessibility="no" style={{ color }}>{symbol} </Text><Text style={{ color }}>{text}</Text>
    </View>
  );
}

export function toneFor(value: string | null | undefined): "good" | "warn" | "bad" | "neutral" {
  if (!value) return "neutral";
  if (["rising", "low", "eligible", "strong_candidate", "commercially_viable", "completed"].includes(value)) return "good";
  if (["medium", "mixed", "needs_verification", "researching", "pending", "running", "blocked"].includes(value)) return "warn";
  if (["high", "flat_or_falling", "ineligible", "rejected", "failed"].includes(value)) return "bad";
  return "neutral";
}

export function Button({ title, onPress, variant = "primary", disabled, hint }: {
  title: string; onPress: () => void; variant?: "primary" | "secondary"; disabled?: boolean; hint?: string;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, variant === "primary" ? s.primary : s.secondary, (pressed || disabled) && { opacity: 0.7 }]}>
      <Text style={variant === "primary" ? s.primaryText : s.secondaryText}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, value, onChange, secure, keyboard, autoComplete }: {
  label: string; value: string; onChange: (v: string) => void; secure?: boolean; keyboard?: KeyboardTypeOptions;
  autoComplete?: "email" | "password" | "new-password" | "off";
}) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.p}>{label}</Text>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} secureTextEntry={secure}
        keyboardType={keyboard} autoCapitalize="none" autoComplete={autoComplete} style={s.input}
        placeholderTextColor={C.muted} />
    </View>
  );
}

export function Alert({ text }: { text: string }) {
  return <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.alert}>{text}</Text>;
}

export function Loading({ text }: { text: string }) {
  return <View style={{ padding: 16 }} accessibilityLabel={text}><ActivityIndicator color={C.gold} /></View>;
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.panel, borderColor: C.line, borderWidth: 1, borderRadius: 16, padding: 16, gap: 8 },
  cardTitle: { color: C.ink, fontSize: 18, fontWeight: "700" },
  h1: { color: C.ink, fontSize: 24, fontWeight: "800" },
  p: { color: C.ink, fontSize: 16, lineHeight: 23 },
  badge: { flexDirection: "row", alignSelf: "flex-start", borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  button: { minHeight: 48, minWidth: 48, borderRadius: 10, paddingHorizontal: 16, justifyContent: "center", alignItems: "center" },
  primary: { backgroundColor: C.gold },
  secondary: { borderWidth: 1, borderColor: C.gold },
  primaryText: { color: C.onGold, fontWeight: "700", fontSize: 16 },
  secondaryText: { color: C.gold, fontSize: 16 },
  input: { minHeight: 48, borderWidth: 1, borderColor: C.line, borderRadius: 10, color: C.ink, paddingHorizontal: 12, fontSize: 16 },
  alert: { borderWidth: 1, borderColor: C.warn, color: C.warn, borderRadius: 12, padding: 12, fontSize: 15 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
});

// --- Yeni tasarım sistemi (docs/TASARIM-SISTEMI.md): nötr zemin, tek vurgu rengi, 12 px köşe, 8'lik ızgara.
// Giriş ve "Görüş gönder" ekranları bunları kullanır; diğer ekranlar sırayla taşınacak.
export const N = IS_LIGHT
  ? { bg: "#F6F6F7", panel: "#FFFFFF", ink: "#111827", muted: "#6B7280", line: "#D1D5DB", accent: "#1A5FE0", onAccent: "#FFFFFF",
      accentPressed: "#1549B0", tint: "#E8F0FE", off: "#E5E7EB", offText: "#9CA3AF", bad: "#B42318", badBg: "#FEF3F2",
      ok: "#17663F", okBg: "#E3F6EC", scrim: "rgba(0,0,0,0.45)" }
  : { bg: "#111111", panel: "#1C1C1E", ink: "#FFFFFF", muted: "#A1A1AA", line: "#3A3A3C", accent: "#60A5FA", onAccent: "#0B1220",
      accentPressed: "#93C5FD", tint: "#1E2A3D", off: "#2C2C2E", offText: "#6B6B70", bad: "#FDA29B", badBg: "#2A1614",
      ok: "#8FE3B8", okBg: "#0D3B2E", scrim: "rgba(0,0,0,0.6)" };

/** Dolu (ana), çerçeveli (ikincil) ya da standart beyaz Google düğmesi. Basılı ve kapalı hâli gözle görülür. */
export function NButton({ title, onPress, variant = "primary", disabled, busy }: {
  title: string; onPress: () => void; variant?: "primary" | "secondary" | "google"; disabled?: boolean; busy?: boolean;
}) {
  const off = !!disabled || !!busy;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: off, busy: !!busy }}
      disabled={off} onPress={onPress}
      style={({ pressed }) => [n.button,
        variant === "primary" ? { backgroundColor: off ? N.off : pressed ? N.accentPressed : N.accent }
        : variant === "google" ? { backgroundColor: pressed ? "#F1F3F4" : "#FFFFFF", borderWidth: 1, borderColor: "#DADCE0", opacity: off ? 0.5 : 1 }
        : { backgroundColor: pressed ? N.tint : "transparent", borderWidth: 1.5, borderColor: off ? N.line : N.accent }]}>
      {variant === "google" ? <Image source={require("../assets/google-g.png")} accessible={false} style={{ width: 20, height: 20 }} /> : null}
      {busy ? <ActivityIndicator color={variant === "primary" ? N.offText : N.accent} /> : null}
      <Text style={{ fontSize: 16, fontWeight: "600", flexShrink: 1, textAlign: "center",
        color: variant === "google" ? "#1F1F1F" : off ? N.offText : variant === "primary" ? N.onAccent : N.accent }}>{title}</Text>
    </Pressable>
  );
}

function Chevron() {
  return <View accessible={false} style={{ width: 9, height: 9, borderRightWidth: 2, borderBottomWidth: 2, borderColor: N.muted,
    transform: [{ rotate: "45deg" }], marginBottom: 4 }} />;
}

/** Açılır seçim alanı: dokununca alt sayfa (Sheet) açılır. Hap düğme duvarı yerine kullanılır. */
export function SelectField({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={n.label}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} onPress={onPress}
        style={({ pressed }) => [n.field, { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8,
          backgroundColor: pressed ? N.tint : N.panel }]}>
        <Text numberOfLines={1} style={{ color: N.ink, fontSize: 16, flexShrink: 1 }}>{value}</Text>
        <Chevron />
      </Pressable>
    </View>
  );
}

/** Alt sayfa: kısa bir seçenek listesi; seçince kapanır. Dışına dokunmak ya da geri tuşu da kapatır. */
export function Sheet<T extends string>({ visible, title, options, selected, onSelect, onClose, closeLabel }: {
  visible: boolean; title: string; options: readonly { value: T; label: string }[]; selected: T | null;
  onSelect: (value: T) => void; onClose: () => void; closeLabel: string;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: N.scrim }]} />
        <View style={{ backgroundColor: N.panel, borderTopLeftRadius: 12, borderTopRightRadius: 12, maxHeight: "80%",
          paddingBottom: Math.max(insets.bottom, 16) }}>
          <View style={{ alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: N.line, marginTop: 8 }} />
          <Text accessibilityRole="header" style={{ color: N.ink, fontSize: 20, fontWeight: "700", padding: 16 }}>{title}</Text>
          <ScrollView>
            {options.map(o => { const on = o.value === selected; return (
              <Pressable key={o.value} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => onSelect(o.value)}
                style={({ pressed }) => ({ minHeight: 52, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 12,
                  borderTopWidth: 1, borderColor: N.line, backgroundColor: pressed || on ? N.tint : "transparent" })}>
                <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? N.accent : N.muted,
                  alignItems: "center", justifyContent: "center" }}>
                  {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: N.accent }} /> : null}
                </View>
                <Text style={{ color: N.ink, fontSize: 16, fontWeight: on ? "700" : "400", flexShrink: 1 }}>{o.label}</Text>
              </Pressable>); })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** Başarı (yeşil) ya da sorun (kırmızı) bildirimi: sade cümle, kod yok. */
export function Notice({ text, ok }: { text: string; ok?: boolean }) {
  return <Text accessibilityRole={ok ? undefined : "alert"} accessibilityLiveRegion="polite"
    style={{ color: ok ? N.ok : N.bad, backgroundColor: ok ? N.okBg : N.badBg, borderRadius: 12, padding: 12, fontSize: 15, lineHeight: 21 }}>{text}</Text>;
}

export const n = StyleSheet.create({
  button: { minHeight: 48, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8, flexDirection: "row", gap: 8,
    justifyContent: "center", alignItems: "center" },
  card: { backgroundColor: N.panel, borderColor: N.line, borderWidth: 1, borderRadius: 12, padding: 16, gap: 16 },
  title: { color: N.ink, fontSize: 20, fontWeight: "700" },
  label: { color: N.ink, fontSize: 15, fontWeight: "600" },
  hint: { color: N.muted, fontSize: 13, lineHeight: 18 },
  field: { minHeight: 48, borderWidth: 1, borderColor: N.line, borderRadius: 12, backgroundColor: N.panel, paddingHorizontal: 12 },
  input: { minHeight: 48, borderWidth: 1, borderColor: N.line, borderRadius: 12, backgroundColor: N.panel, color: N.ink,
    paddingHorizontal: 12, fontSize: 16 },
});
