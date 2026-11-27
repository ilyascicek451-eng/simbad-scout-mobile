import React, { useState } from "react";
import { View } from "react-native";
import { api, seg } from "../api";
import { label, type Dict, type Locale } from "../i18n";
import type { Org } from "../types";
import { Alert, Badge, Button, Card, Field, H1, Loading, P, s, toneFor } from "../ui";
import { useApi } from "../useApi";
import { splitBlocks } from "../rich-text";
import { Text } from "react-native";
import { allPages, normalize } from "../page-catalog";
import { PageCards } from "../components/PageSearch";

/** Cevaptaki **kalın**, numaralı ve madde işaretli satırlar okunur biçimde (web ile aynı kural). */
function Rich({ text }: { text: string }) {
  const inline = (l: string) => l.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((p, i) =>
    p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <Text key={i} style={{ fontWeight: "800" }}>{p.slice(2, -2)}</Text> : p.replace(/\*\*/g, ""));
  return <View style={{ gap: 8 }}>{splitBlocks(text).map((b, n) => b.kind === "p"
    ? <P key={n}>{b.items.map((l, i) => <Text key={i}>{i ? "\n" : ""}{inline(l)}</Text>)}</P>
    : <View key={n} style={{ gap: 6 }}>{b.items.map((l, i) => <View key={i} style={{ flexDirection: "row", gap: 8 }}>
        <P>{b.kind === "ol" ? `${i + 1}.` : "•"}</P><View style={{ flex: 1 }}><P>{inline(l)}</P></View></View>)}</View>)}</View>;
}
import { friendlyError } from "../errors";

type Msg = { id: string; role: "user" | "assistant"; content: string; action_status: string | null;
  data: { job?: { id: string; status: string } } | null };

const EXAMPLES: Record<"tr" | "en", string[]> & Partial<Record<Locale, string[]>> = {
  tr: ["Hiç ürün bilmiyorum, nereden başlamalıyım?", "Tedarikçiden numune nasıl isterim? Adım adım anlat.",
    "İyi bir ürün sayfası nasıl yazılır? Kontrol listesi ver.", "Reklam bütçemi nasıl belirlemeliyim?", "Listemdeki ürünlerin durumu ne?"],
  en: ["I don't know any products. Where should I start?", "How do I order a sample from a supplier? Step by step.",
    "How do I write a good product page? Give a checklist.", "How should I set my ad budget?", "What's the status of the products in my list?"],
};

/** Spec §18 assistant. Same API as the web; voice input can later post transcripts with input_mode "voice". */
/** ``params.ask``: başka bir ekrandan (ürün sayfası, Mağazam) hazır gelen soru; kutuya yazılır, kullanıcı gönderir. */
export function AssistantScreen({ t, locale, org, nav, params = {} }: { t: Dict; locale: Locale; org: Org; nav: (screen: string, params?: Record<string, string>) => void; params?: Record<string, string> }) {
  const path = `/v1/orgs/${seg(org.id)}/assistant/messages`;
  const { result, reload } = useApi<Msg[]>(`${path}?limit=40`, { keep: true });
  const [message, setMessage] = useState((params.ask ?? "").slice(0, 1000));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function send(text: string) {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setError(null);
    const r = await api(path, { method: "POST", body: { message: body.slice(0, 1000), locale, input_mode: "text" } });
    setBusy(false);
    if (!r.ok) { setError(friendlyError(t, r.status)); return; }
    setMessage("");
    reload();
  }
  return (
    <View style={{ gap: 12 }}>
      <H1>{t.assistant}</H1>
      <P muted>{t.asIntro}</P>
      {params.ask && message ? <Card title={locale === "tr" ? "Sorunuz hazır" : "Your question is ready"}>
        <P>{message}</P>
        <Button title={busy ? t.loading : t.asSend} onPress={() => send(message)} />
      </Card> : null}
      <Card title={t.asExamples}>
        {(EXAMPLES[locale] ?? EXAMPLES.en).map(example => <Button key={example} variant="secondary" title={example} onPress={() => send(example)} />)}
      </Card>
      {error ? <Alert text={error} /> : null}
      {!result ? <Loading text={t.loading} /> : !result.ok ? <Alert text={t.apiDown} /> : result.data.length === 0
        ? <P muted>{t.asEmpty}</P> : result.data.map(m => (
          <Card key={m.id} title={m.role === "user" ? t.asYou : t.asBot}>
            {m.role === "assistant" ? <><Rich text={m.content} /><PageCards nav={nav} pages={allPages(locale).filter(p => {
              const body = normalize(m.content); const name = normalize(p.name); return name.length > 2 && body.includes(name);
            })} /></> : <P>{m.content}</P>}
            {m.role === "assistant" && m.data?.job
              ? <View style={s.row}><Badge tone={toneFor(m.data.job.status)} text={label(locale, m.data.job.status)} /></View> : null}
          </Card>))}
      <Field label={t.asPlaceholder} value={message} onChange={setMessage} />
      <View style={s.row}>
        <Button title={busy ? t.loading : t.asSend} onPress={() => send(message)} />
        <Button variant="secondary" title={t.asRefresh} onPress={reload} />
      </View>
    </View>
  );
}
