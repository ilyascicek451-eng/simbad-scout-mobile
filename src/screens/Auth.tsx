import React, { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { api, saveToken } from "../api";
import type { Dict } from "../i18n";
import { Alert, Button, C, Card, H1, P, s } from "../ui";
import { googleSignIn } from "../google";
import { friendlyError } from "../errors";

/** Giriş, kayıt ve şifre sıfırlama. Doğrulama kodu alanı yalnız hesapta iki adımlı doğrulama açıksa (sunucu söyleyince)
 *  çıkar; e-posta ve şifre o sırada silinmez. "Şifremi unuttum" uygulamanın içinde bağlantı ister. */
export function AuthScreen({ t, onSignedIn }: { t: Dict; onSignedIn: () => void }) {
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

  const input = (label: string, value: string, onChange: (v: string) => void, opts: { secure?: boolean; email?: boolean; code?: boolean; autoComplete?: "email" | "password" | "new-password" | "off" } = {}) => (
    <View style={{ gap: 4 }}>
      <Text style={s.p}>{label}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} secureTextEntry={opts.secure && !showPw}
          keyboardType={opts.email ? "email-address" : opts.code ? "number-pad" : "default"} autoCapitalize="none" autoCorrect={false}
          autoComplete={opts.autoComplete} style={[s.input, { flex: 1 }]} placeholderTextColor={C.muted} onSubmitEditing={() => void submit()} />
        {opts.secure ? <Pressable accessibilityRole="button" onPress={() => setShowPw(v => !v)} style={{ minHeight: 48, justifyContent: "center", paddingHorizontal: 8 }}>
          <Text style={{ color: C.gold, fontWeight: "700" }}>{showPw ? t.hidePw : t.showPw}</Text></Pressable> : null}
      </View>
    </View>);
  const link = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: "center" }}>
      <Text style={{ color: C.gold, fontWeight: "700", textDecorationLine: "underline" }}>{label}</Text></Pressable>);

  return (
    <View style={{ gap: 16 }}>
      <H1>{t.appName}</H1>
      <P muted>{t.tagline}</P>
      {message ? (message.ok ? <Text accessibilityLiveRegion="polite" style={{ color: C.oktext, backgroundColor: C.okbg, borderColor: C.okline, borderWidth: 2,
        borderRadius: 12, padding: 12, fontWeight: "700" }}>✓ {message.text}</Text> : <Alert text={message.text} />) : null}
      {mode === "forgot" ? <Card title={t.forgotTitle}>
        <P small muted>{t.forgotIntro}</P>
        {input(t.email, email, setEmail, { email: true, autoComplete: "email" })}
        <Button title={t.sendLink} onPress={() => void submit()} disabled={busy || !email.includes("@")} />
        {link(t.backToLogin, () => go("login"))}
      </Card> : <Card title={mode === "login" ? t.login : t.register}>
        {googleAvailable ? <><Button title={t.googleContinue} onPress={google} disabled={busy} />
          <Text style={{ color: C.muted, textAlign: "center" }}>— {t.orEmail} —</Text></> : null}
        {input(t.email, email, setEmail, { email: true, autoComplete: "email" })}
        {input(t.password, password, setPassword, { secure: true, autoComplete: mode === "login" ? "password" : "new-password" })}
        {mode === "login" ? <View style={{ alignItems: "flex-end" }}>{link(t.forgot, () => go("forgot"))}</View> : <P small muted>{t.passwordRules}</P>}
        {mode === "login" && needCode ? <>
          {input(t.otpLabel, otp, setOtp, { code: true, autoComplete: "off" })}
          <P small muted>{t.otpHint.replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, "$1")}</P></> : null}
        {mode === "register" ? input(t.organization, org, setOrg) : null}
        <Button title={mode === "login" ? t.login : t.register} onPress={() => void submit()}
          disabled={busy || !email.includes("@") || password.length < 1 || (mode === "login" && needCode && otp.trim().length < 6)} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          <Text style={{ color: C.muted }}>{mode === "login" ? t.noAccountShort : t.haveAccountShort}</Text>
          {link(mode === "login" ? t.register : t.login, () => go(mode === "login" ? "register" : "login"))}
        </View>
      </Card>}
    </View>
  );
}
