import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, Text, TextInput, View } from "react-native";
import { api, saveToken } from "../api";
import { LANGUAGE_NAMES, LOCALES, type Dict, type Locale } from "../i18n";
import { Notice, Sheet } from "../ui";
import { FeedbackModal } from "./Feedback";
import { AUTH_WEB_URL, googleSignIn } from "../google";
import { friendlyError } from "../errors";

// Same look as the website's sign-in page (apps/web/app/globals.css): always navy, whatever the phone theme.
export const AUTH_BG = "#10294A";
const A = { ink: "#FFFFFF", muted: "#A9C1E0", line: "#2C4F7A", field: "#17365C", gold: "#FFC93C", onGold: "#0F2A4A",
  logo: "#FFD60A", logoInk: "#0B2140" };

/** Every button on this screen: filled gold pill, navy text, as wide as its text, no frame, at least 44 high. */
function Pill({ title, onPress, disabled, busy, google, size = 14 }: {
  title: string; onPress: () => void; disabled?: boolean; busy?: boolean; google?: boolean; size?: number;
}) {
  const off = !!disabled || !!busy;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: off, busy: !!busy }}
      disabled={off} onPress={onPress}
      style={({ pressed }) => ({ alignSelf: "center", maxWidth: "100%", minHeight: 44, borderRadius: 999, paddingHorizontal: google ? 18 : 16,
        paddingVertical: 6, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: google ? 12 : 8,
        backgroundColor: A.gold, opacity: off ? 0.5 : pressed ? 0.8 : 1 })}>
      {google ? <Image source={require("../../assets/google-g.png")} accessible={false} style={{ width: 20, height: 20 }} /> : null}
      {busy ? <ActivityIndicator size="small" color={A.onGold} /> : null}
      <Text style={{ color: A.onGold, fontSize: size, fontWeight: google ? "600" : "500", flexShrink: 1, textAlign: "center" }}>{title}</Text>
    </Pressable>
  );
}

/** Giriş, kayıt ve şifre sıfırlama. Doğrulama kodu alanı yalnız hesapta iki adımlı doğrulama açıksa (sunucu söyleyince)
 *  çıkar; e-posta ve şifre o sırada silinmez. "Parolamı unuttum" uygulamanın içinde bağlantı ister. */
export function AuthScreen({ t, locale, onLocale, onSignedIn }: { t: Dict; locale: Locale; onLocale: (l: Locale) => void; onSignedIn: () => void }) {
  const [langOpen, setLangOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [org, setOrg] = useState("");
  const [otp, setOtp] = useState("");
  const [needCode, setNeedCode] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [googleAvailable, setGoogleAvailable] = useState(false);
  useEffect(() => { api<{ available: boolean }>("/v1/auth/google/config", { auth: false }).then(r => setGoogleAvailable(r.ok && r.data.available)); }, []);
  const go = (m: typeof mode) => { setMode(m); setMessage(null); setNeedCode(false); setOtp(""); };

  async function google() {
    setBusy(true); setMessage(null);
    try { await googleSignIn(); setPassword(""); setOtp(""); onSignedIn(); }
    catch (e) { const code = e instanceof Error ? e.message : ""; if (code !== "google_cancelled") setMessage({ text: code === "google_link_required" ? t.googleLinkRequired : t.googleFailed }); }
    finally { setBusy(false); }
  }

  async function submit() {
    setBusy(true); setMessage(null);
    if (mode === "forgot") {
      const r = await api("/v1/auth/password-reset", { method: "POST", auth: false, body: { email: email.trim() } });
      setBusy(false);
      setMessage(r.ok ? { text: t.resetSent, ok: true } : { text: r.status === 429 ? t.tooMany : r.status === 0 ? t.apiDown : friendlyError(t, r.status) });
      return;
    }
    if (mode === "register") {
      const r = await api("/v1/auth/register", { method: "POST", auth: false, body: { email: email.trim(), password, organization_name: org.trim() } });
      setBusy(false);
      if (r.ok) { go("login"); setMessage({ text: t.registered, ok: true }); }
      else setMessage({ text: r.status === 429 ? t.tooMany : r.status === 0 ? t.apiDown : r.status === 422 ? t.passwordRules : friendlyError(t, r.status) });
      return;
    }
    const r = await api<{ access_token: string }>("/v1/auth/login", { method: "POST", auth: false,
      body: { email: email.trim(), password, otp: needCode ? otp.trim() || undefined : undefined } });
    setBusy(false);
    if (!r.ok) {
      if (r.error === "mfa_required" || r.error === "mfa_invalid") setNeedCode(true);
      setMessage({ text: r.status === 429 ? t.tooMany : r.status === 0 ? t.apiDown : r.error === "mfa_required" ? t.mfaRequired
        : r.error === "mfa_invalid" ? t.mfaInvalid : r.error === "email_not_verified" ? t.notVerified : t.loginFailed });
      return;
    }
    await saveToken(r.data.access_token);
    setPassword(""); setOtp(""); setNeedCode(false);
    onSignedIn();
  }

  const input = (label: string, value: string, onChange: (v: string) => void, opts: { secure?: boolean; email?: boolean; code?: boolean; autoComplete?: "email" | "password" | "new-password" | "sms-otp" | "off" } = {}) => (
    <View style={{ gap: 8 }}>
      <Text style={{ color: A.ink, fontSize: 14, fontWeight: "500" }}>{label}</Text>
      <View style={{ height: 44, borderRadius: 10, borderWidth: 1, borderColor: A.line, backgroundColor: A.field, flexDirection: "row",
        alignItems: "center", paddingLeft: 12, paddingRight: opts.secure ? 0 : 12 }}>
        <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} secureTextEntry={opts.secure && !showPw}
          keyboardType={opts.email ? "email-address" : opts.code ? "number-pad" : "default"} autoCapitalize="none" autoCorrect={false}
          autoComplete={opts.autoComplete} textContentType={opts.code ? "oneTimeCode" : undefined}
          style={{ flex: 1, height: 42, paddingVertical: 0, color: A.ink, fontSize: 15 }} placeholderTextColor={A.muted} selectionColor={A.gold}
          onSubmitEditing={() => { if (canSubmit) void submit(); }} />
        {opts.secure ? <Pressable accessibilityRole="button" accessibilityLabel={showPw ? t.hidePw : t.showPw} onPress={() => setShowPw(v => !v)}
          style={({ pressed }) => ({ width: 44, height: 42, borderRadius: 9, alignItems: "center", justifyContent: "center",
            backgroundColor: pressed ? A.line : "transparent" })}>
          <Image source={showPw ? require("../../assets/eye-off.png") : require("../../assets/eye.png")} accessible={false}
            style={{ width: 20, height: 20, tintColor: A.muted }} /></Pressable> : null}
      </View>
    </View>);
  const canSubmit = !busy && email.includes("@") && (mode === "forgot" || (password.length > 0 && !(mode === "login" && needCode && otp.trim().length < 6)));
  const hint = { color: A.muted, fontSize: 13, lineHeight: 18 } as const;
  const openWeb = (path: string) => { void import("expo-web-browser").then(x => x.openBrowserAsync(`${AUTH_WEB_URL}${path}`)); };
  const legal: [string, string][] = [[t.privacyPolicy, "/privacy"], [t.termsOfService, "/terms"], [t.accountDeletionInfo, "/account-deletion"]];

  return (
    <View style={{ paddingHorizontal: 6, paddingTop: 16 }}>
      <View style={{ alignItems: "center", gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View accessible={false} style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: A.logo, alignItems: "center", justifyContent: "center" }}>
            <View style={{ width: 30, height: 30, borderRadius: 7, borderWidth: 2, borderColor: A.logoInk, backgroundColor: A.logo,
              alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: A.logoInk, fontSize: 19, lineHeight: 22, fontWeight: "800", includeFontPadding: false }}>S</Text>
            </View>
          </View>
          <Text accessibilityRole="header" style={{ color: A.ink, fontSize: 16, fontWeight: "500" }}>{t.appName}</Text>
        </View>
        <Text style={{ color: A.muted, fontSize: 13, textAlign: "center" }}>{t.tagline}</Text>
      </View>
      {mode === "forgot" ? <View style={{ paddingHorizontal: 23, marginTop: 50, gap: 14 }}>
        <Text accessibilityRole="header" style={{ color: A.ink, fontSize: 16, fontWeight: "600", textAlign: "center" }}>{t.forgotTitle}</Text>
        <Text style={[hint, { textAlign: "center" }]}>{t.forgotIntro}</Text>
        {input(t.email, email, setEmail, { email: true, autoComplete: "email" })}
        <Pill title={t.sendLink} size={15} onPress={() => void submit()} disabled={!canSubmit} busy={busy} />
        {message ? <Notice text={message.text} ok={message.ok} /> : null}
        <View style={{ height: 1, backgroundColor: A.line }} />
        <Pill title={t.backToLogin} onPress={() => go("login")} />
      </View> : <View style={{ paddingHorizontal: 23, marginTop: 50, gap: 14 }}>
        {googleAvailable ? <Pill google title={t.googleContinue} size={15} onPress={() => void google()} disabled={busy} /> : null}
        {input(t.email, email, setEmail, { email: true, autoComplete: "email" })}
        {input(t.password, password, setPassword, { secure: true, autoComplete: mode === "login" ? "password" : "new-password" })}
        {mode === "register" ? <Text style={hint}>{t.passwordRules}</Text> : null}
        {mode === "login" && needCode ? <>
          {input(t.otpLabel, otp, setOtp, { code: true, autoComplete: "sms-otp" })}
          <Text style={hint}>{t.otpHint.replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, "$1")}</Text></> : null}
        {mode === "register" ? input(t.organization, org, setOrg) : null}
        <Pill title={mode === "login" ? t.login : t.register} size={15} onPress={() => void submit()} disabled={!canSubmit} busy={busy} />
        {message ? <Notice text={message.text} ok={message.ok} /> : null}
        <View style={{ height: 1, backgroundColor: A.line }} />
        {mode === "login" ? <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
          <Pill title={t.forgot} onPress={() => go("forgot")} />
          <Pill title={t.register} onPress={() => go("register")} />
        </View> : <View style={{ gap: 8 }}>
          <Text style={[hint, { textAlign: "center" }]}>{t.haveAccountShort}</Text>
          <Pill title={t.login} onPress={() => go("login")} />
        </View>}
      </View>}
      <View style={{ gap: 6, marginTop: 44 }}>
        <Text style={{ color: A.ink, fontSize: 14, fontWeight: "600" }}>{t.language}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`${t.language}: ${LANGUAGE_NAMES[locale]}`} onPress={() => setLangOpen(true)}
          style={({ pressed }) => ({ height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
            paddingHorizontal: 12, opacity: pressed ? 0.7 : 1 })}>
          <Text numberOfLines={1} style={{ color: A.gold, fontSize: 16, flexShrink: 1 }}>{LANGUAGE_NAMES[locale]}</Text>
          <View accessible={false} style={{ width: 9, height: 9, borderRightWidth: 2.5, borderBottomWidth: 2.5, borderColor: A.gold,
            transform: [{ rotate: "45deg" }], marginBottom: 4, marginRight: 4 }} />
        </Pressable>
      </View>
      <View style={{ marginTop: 26 }}><Pill title={t.fb_open} onPress={() => setFeedbackOpen(true)} /></View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center" }}>
        {legal.map(([name, path], i) => <React.Fragment key={path}>
          {i ? <Text accessible={false} style={{ color: A.muted, fontSize: 13, fontWeight: "600" }}> · </Text> : null}
          <Pressable accessibilityRole="link" accessibilityLabel={name} onPress={() => openWeb(path)}
            style={({ pressed }) => ({ minHeight: 44, justifyContent: "center", opacity: pressed ? 0.7 : 1 })}>
            <Text style={{ color: A.gold, fontSize: 13, fontWeight: "600" }}>{name}</Text>
          </Pressable>
        </React.Fragment>)}
      </View>
      <Sheet visible={langOpen} title={t.langPick} options={LOCALES.map(l => ({ value: l, label: LANGUAGE_NAMES[l] }))} selected={locale}
        closeLabel={t.fb_close} onSelect={l => { onLocale(l); setLangOpen(false); }} onClose={() => setLangOpen(false)} />
      <FeedbackModal t={t} locale={locale} visible={feedbackOpen} onClose={() => setFeedbackOpen(false)} signedIn={false} />
    </View>
  );
}
