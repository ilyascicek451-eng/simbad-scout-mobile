import React, { useEffect, useState } from "react";
import { Image, Pressable, Text, TextInput, View } from "react-native";
import { api, saveToken } from "../api";
import { LANGUAGE_NAMES, LOCALES, type Dict, type Locale } from "../i18n";
import { N, NButton, Notice, SelectField, Sheet, n } from "../ui";
import { FeedbackModal } from "./Feedback";
import { googleSignIn } from "../google";
import { friendlyError } from "../errors";

/** Giriş, kayıt ve şifre sıfırlama. Doğrulama kodu alanı yalnız hesapta iki adımlı doğrulama açıksa (sunucu söyleyince)
 *  çıkar; e-posta ve şifre o sırada silinmez. "Şifremi unuttum" uygulamanın içinde bağlantı ister. */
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
      <Text style={n.label}>{label}</Text>
      <View style={[n.field, { flexDirection: "row", alignItems: "center", paddingRight: opts.secure ? 2 : 12 }]}>
        <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} secureTextEntry={opts.secure && !showPw}
          keyboardType={opts.email ? "email-address" : opts.code ? "number-pad" : "default"} autoCapitalize="none" autoCorrect={false}
          autoComplete={opts.autoComplete} textContentType={opts.code ? "oneTimeCode" : undefined} style={{ flex: 1, minHeight: 46, color: N.ink, fontSize: 16 }} placeholderTextColor={N.muted}
          onSubmitEditing={() => { if (canSubmit) void submit(); }} />
        {opts.secure ? <Pressable accessibilityRole="button" accessibilityLabel={showPw ? t.hidePw : t.showPw} onPress={() => setShowPw(v => !v)}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center",
            backgroundColor: pressed ? N.tint : "transparent" })}>
          <Image source={showPw ? require("../../assets/eye-off.png") : require("../../assets/eye.png")} accessible={false}
            style={{ width: 24, height: 24, tintColor: N.muted }} /></Pressable> : null}
      </View>
    </View>);
  const canSubmit = !busy && email.includes("@") && (mode === "forgot" || (password.length > 0 && !(mode === "login" && needCode && otp.trim().length < 6)));

  return (
    <View style={{ gap: 24 }}>
      <View style={{ alignItems: "center", gap: 8, paddingTop: 8 }}>
        <Image source={require("../../assets/icon.png")} accessible={false} style={{ width: 72, height: 72, borderRadius: 16 }} />
        <Text accessibilityRole="header" style={{ color: N.ink, fontSize: 24, fontWeight: "700" }}>{t.appName}</Text>
        <Text style={{ color: N.muted, fontSize: 15, textAlign: "center" }}>{t.tagline}</Text>
      </View>
      {mode === "forgot" ? <View style={n.card}>
        <Text accessibilityRole="header" style={n.title}>{t.forgotTitle}</Text>
        <Text style={n.hint}>{t.forgotIntro}</Text>
        {input(t.email, email, setEmail, { email: true, autoComplete: "email" })}
        <NButton title={t.sendLink} onPress={() => void submit()} disabled={!canSubmit} busy={busy} />
        {message ? <Notice text={message.text} ok={message.ok} /> : null}
        <NButton variant="secondary" title={t.backToLogin} onPress={() => go("login")} />
      </View> : <View style={n.card}>
        <Text accessibilityRole="header" style={n.title}>{mode === "login" ? t.login : t.register}</Text>
        {googleAvailable ? <>
          <NButton variant="google" title={t.googleContinue} onPress={() => void google()} disabled={busy} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: N.line }} />
            <Text style={n.hint}>{t.orEmail}</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: N.line }} />
          </View></> : null}
        {input(t.email, email, setEmail, { email: true, autoComplete: "email" })}
        {input(t.password, password, setPassword, { secure: true, autoComplete: mode === "login" ? "password" : "new-password" })}
        {mode === "register" ? <Text style={n.hint}>{t.passwordRules}</Text> : null}
        {mode === "login" && needCode ? <>
          {input(t.otpLabel, otp, setOtp, { code: true, autoComplete: "sms-otp" })}
          <Text style={n.hint}>{t.otpHint.replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, "$1")}</Text></> : null}
        {mode === "register" ? input(t.organization, org, setOrg) : null}
        <NButton title={mode === "login" ? t.login : t.register} onPress={() => void submit()} disabled={!canSubmit} busy={busy} />
        {message ? <Notice text={message.text} ok={message.ok} /> : null}
        {mode === "login" ? <NButton variant="secondary" title={t.forgot} onPress={() => go("forgot")} /> : null}
        <View style={{ gap: 8, borderTopWidth: 1, borderColor: N.line, paddingTop: 16 }}>
          <Text style={[n.hint, { textAlign: "center" }]}>{mode === "login" ? t.noAccountShort : t.haveAccountShort}</Text>
          <NButton variant="secondary" title={mode === "login" ? t.register : t.login} onPress={() => go(mode === "login" ? "register" : "login")} />
        </View>
      </View>}
      <SelectField label={t.language} value={LANGUAGE_NAMES[locale]} onPress={() => setLangOpen(true)} />
      <NButton variant="secondary" title={t.fb_open} onPress={() => setFeedbackOpen(true)} />
      <Sheet visible={langOpen} title={t.langPick} options={LOCALES.map(l => ({ value: l, label: LANGUAGE_NAMES[l] }))} selected={locale}
        closeLabel={t.fb_close} onSelect={l => { onLocale(l); setLangOpen(false); }} onClose={() => setLangOpen(false)} />
      <FeedbackModal t={t} locale={locale} visible={feedbackOpen} onClose={() => setFeedbackOpen(false)} signedIn={false} />
    </View>
  );
}
