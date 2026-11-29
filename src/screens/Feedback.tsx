import React, { useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { api } from "../api";
import type { Dict, Locale } from "../i18n";
import { preparePhoto } from "../photo";
import { N, NButton, Notice, SelectField, Sheet, n } from "../ui";

type Category = "bug" | "idea" | "other";

/** Sunucunun kısa kodunu sade bir cümleye çevirir; ekranda kod ya da numara görünmez. */
export function feedbackError(t: Dict, status: number, code: string): string {
  if (status === 0) return t.apiDown;
  if (status === 429 || code === "feedback_rate_limited") return t.fb_errMany;
  if (code === "feedback_body_too_short") return t.fb_errShort;
  if (code === "feedback_body_too_long") return t.fb_errLong;
  if (code === "feedback_email_invalid") return t.fb_errEmail;
  if (status === 413 || code.startsWith("feedback_screenshot")) return t.fb_errShot;
  return t.fb_errOther;
}

/** "Görüş gönder": konu (alt sayfadan seçilir), mesaj, isteğe bağlı ekran görüntüsü ve (giriş yapılmadıysa) e-posta.
 *  Giriş ekranından da, Ayarlar'dan da açılır; aynı adrese gider. */
export function FeedbackModal({ t, locale, visible, onClose, signedIn, orgId }: {
  t: Dict; locale: Locale; visible: boolean; onClose: () => void; signedIn: boolean; orgId?: string;
}) {
  const insets = useSafeAreaInsets();
  const [category, setCategory] = useState<Category>("idea");
  const [picking, setPicking] = useState(false);
  const [text, setText] = useState("");
  const [email, setEmail] = useState("");
  const [shot, setShot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const categories = [{ value: "bug", label: t.fb_bug }, { value: "idea", label: t.fb_idea }, { value: "other", label: t.fb_other }] as const;
  const close = () => { if (sent) { setText(""); setShot(null); setSent(false); } setProblem(null); onClose(); };

  async function addShot() {
    setProblem(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { setProblem(t.fb_noPhotos); return; }
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1, allowsEditing: false });
    const asset = picked.canceled ? null : picked.assets[0];
    if (!asset) return;
    setBusy(true);
    try {
      const image = await preparePhoto(asset, async (uri, actions, options) => {
        const result = await manipulateAsync(uri, actions, { ...options, format: SaveFormat.JPEG });
        return { base64: result.base64 };
      });
      if (image) setShot(image); else setProblem(t.fb_shotBig);
    } catch { setProblem(t.fb_shotBig); }
    setBusy(false);
  }

  async function send() {
    setBusy(true); setProblem(null);
    const r = await api<{ status: string }>("/v1/feedback", { method: "POST", auth: signedIn, body: {
      category, body: text.trim(), source: "mobile", locale,
      ...(signedIn ? (orgId ? { organization_id: orgId } : {}) : email.trim() ? { email: email.trim() } : {}),
      ...(shot ? { screenshot_base64: shot } : {}) } });
    setBusy(false);
    if (r.ok) setSent(true); else setProblem(feedbackError(t, r.status, r.error));
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: N.bg, paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 56, paddingHorizontal: 8, borderBottomWidth: 1,
          borderColor: N.line, backgroundColor: N.panel }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={close}
            style={({ pressed }) => ({ minHeight: 44, minWidth: 44, borderRadius: 12, alignItems: "center", justifyContent: "center",
              backgroundColor: pressed ? N.tint : "transparent" })}>
            <View style={{ width: 11, height: 11, borderLeftWidth: 2.5, borderBottomWidth: 2.5, borderColor: N.accent,
              transform: [{ rotate: "45deg" }], marginLeft: 4 }} />
          </Pressable>
          <Text accessibilityRole="header" numberOfLines={1} style={[n.title, { flex: 1 }]}>{t.fb_open}</Text>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 16 }}>
          {sent ? <>
            <Notice ok text={t.fb_thanks} />
            <NButton title={t.fb_close} onPress={close} />
          </> : <>
            <Text style={{ color: N.muted, fontSize: 15, lineHeight: 21 }}>{t.fb_intro}</Text>
            <View style={n.card}>
              <SelectField label={t.fb_category} value={categories.find(c => c.value === category)!.label} onPress={() => setPicking(true)} />
              <View style={{ gap: 8 }}>
                <Text style={n.label}>{t.fb_message}</Text>
                <TextInput accessibilityLabel={t.fb_message} value={text} onChangeText={setText} multiline maxLength={4000}
                  textAlignVertical="top" placeholderTextColor={N.muted} style={[n.input, { minHeight: 136, paddingVertical: 12 }]} />
                <Text style={n.hint}>{t.fb_messageHint}</Text>
              </View>
              {signedIn ? null : <View style={{ gap: 8 }}>
                <Text style={n.label}>{t.fb_email}</Text>
                <TextInput accessibilityLabel={t.fb_email} value={email} onChangeText={setEmail} keyboardType="email-address"
                  autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={320} placeholderTextColor={N.muted} style={n.input} />
                <Text style={n.hint}>{t.fb_emailHint}</Text>
              </View>}
              {shot ? <View style={{ gap: 8 }}>
                <Notice ok text={t.fb_shotAdded} />
                <NButton variant="secondary" title={t.fb_shotRemove} onPress={() => setShot(null)} disabled={busy} />
              </View> : <NButton variant="secondary" title={t.fb_shotAdd} onPress={() => void addShot()} disabled={busy} />}
            </View>
            {problem ? <Notice text={problem} /> : null}
            <NButton title={busy ? t.fb_sending : t.fb_send} onPress={() => void send()} disabled={text.trim().length < 10} busy={busy} />
          </>}
        </ScrollView>
      </View>
      <Sheet visible={picking} title={t.fb_category} options={categories} selected={category} closeLabel={t.fb_close}
        onSelect={value => { setCategory(value); setPicking(false); }} onClose={() => setPicking(false)} />
    </Modal>
  );
}
