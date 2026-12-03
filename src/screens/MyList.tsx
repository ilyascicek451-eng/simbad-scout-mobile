import { capitalise } from "../capitalise";
import { Linked } from "../components/Linked";
import React, { useState } from "react";
import { Image, Linking, Pressable, Text, TextInput, View } from "react-native";
import { api, seg } from "../api";
import { makeMoney, TEXT } from "../discover-text";
import type { Locale } from "../i18n";
import { ACT, LIST, STATUS } from "../journey-text";
import { rivalsUrl, searchQueryFor, supplierUrl } from "../links";
import type { Org } from "../types";
import { Alert, Button, C, H1, Loading, P } from "../ui";
import { useApi } from "../useApi";
import { deviceCurrency } from "./Discover";

/** Listem (web ile aynı): beğenilen ürünler durumlarına göre (takipte → numune → satışta). Her ürünün sıradaki adımı
 *  yazar; tek dokunuşla durum değişir, not eklenir; tedarikçi ve rakip sayfaları açılır. */

type Snap = { verdict?: string; profit?: number | null; image?: string | null; currency?: string; main?: string | null; sub?: string | null };
type Saved = { id: string; item_key: string; name: string; query: string; country: string; status: string; note: string | null;
  snapshot: Snap; created_at: string };
type Rates = { display_currency: string; to_display: Record<string, number> };
type Nav = (screen: string, params?: Record<string, string>) => void;
const TABS = ["watching", "sample", "selling", "dropped"] as const;

export function MyListScreen({ locale, org, nav }: { locale: Locale; org: Org; nav: Nav }) {
  const L = LIST[locale], S = STATUS[locale], T = TEXT[locale];
  const base = `/v1/orgs/${seg(org.id)}`;
  const [tab, setTab] = useState<string>("watching");
  const [note, setNote] = useState<{ id: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [problem, setProblem] = useState(false);
  const { result, reload } = useApi<Saved[]>(`${base}/saved`, { keep: true });
  const fx = useApi<Rates>(`${base}/discover/rates?` + new URLSearchParams({ display: deviceCurrency(locale) }));
  const all = result?.ok ? result.data : [];
  const shown = all.filter(x => x.status === tab);
  // Her ürünün tutarı kaydedildiği ülkenin parasıyla saklanır; kullanıcının parasına o paranın kuruyla çevrilir
  const money = (x: Saved) => {
    const cur = x.snapshot.currency, r = fx.result?.ok ? fx.result.data : null;
    const rate = r && cur ? r.to_display[cur] : undefined;
    return r && cur && rate ? makeMoney(locale, r.display_currency, rate, cur).main(x.snapshot.profit ?? null) : "—";
  };
  const change = async (x: Saved, body: { status?: string; note?: string }) => {
    setBusy(true); setProblem(false); setDone(null);
    const r = await api(`${base}/saved/${seg(x.id)}`, { method: "PATCH", body });
    setBusy(false);
    if (!r.ok) { setProblem(true); return; }
    if (body.status) { setTab(body.status); setDone(L.moved(S.label[body.status])); } else setNote(null);
    reload();
  };
  const remove = async (x: Saved) => {
    setBusy(true); setProblem(false);
    const r = await api(`${base}/saved/${seg(x.id)}`, { method: "DELETE" });
    setBusy(false);
    if (!r.ok) { setProblem(true); return; }
    setDone(L.removed); reload();
  };
  const open = (x: Saved) => nav("discover", x.snapshot.main || x.snapshot.sub
    ? { country: x.country, budget: "any", category: x.snapshot.main ?? "any", ...(x.snapshot.sub ? { sub: x.snapshot.sub } : {}), go: "1", item: x.item_key }
    : { country: x.country, budget: "any", q: x.query, go: "1" });

  return (
    <View style={{ gap: 12 }}>
      <H1>⭐ {L.title}</H1>
      <P muted>{L.lead}</P>
      {done ? <Text accessibilityLiveRegion="polite" style={{ color: C.oktext, borderWidth: 2, borderColor: C.okline, backgroundColor: C.okbg,
        borderRadius: 12, padding: 12, fontWeight: "700" }}>✓ {done}</Text> : null}
      {problem || (result && !result.ok) ? <Alert text={L.down} /> : null}
      <View accessibilityRole="tablist" style={{ flexDirection: "row", gap: 6 }}>
        {TABS.map(k => { const on = k === tab; const n = all.filter(x => x.status === k).length;
          return <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { setTab(k); setDone(null); }}
            style={{ flex: 1, minHeight: 64, alignItems: "center", justifyContent: "center", borderRadius: 14, borderWidth: 2, paddingHorizontal: 2,
              borderColor: on ? C.gold : C.line, backgroundColor: on ? C.gold : C.panel }}>
            <Text style={{ fontSize: 18 }}>{S.icon[k]}</Text>
            <Text numberOfLines={2} style={{ color: on ? C.onGold : C.ink, fontSize: 11, fontWeight: "700", textAlign: "center" }}>{S.label[k]}</Text>
            <Text style={{ color: on ? C.onGold : C.muted, fontSize: 12 }}>{n}</Text>
          </Pressable>; })}
      </View>
      {!result ? <Loading text="…" /> : shown.length === 0 ? (
        <View style={{ gap: 8, borderRadius: 16, borderWidth: 2, borderStyle: "dashed", borderColor: C.line, padding: 16, alignItems: "center" }}>
          <Text style={{ color: C.ink, fontSize: 17, fontWeight: "700", textAlign: "center" }}>{L.empty[tab]}</Text>
          <P muted><Linked text={L.emptyHelp[tab]} nav={nav} /></P>
          {tab === "watching" ? <Button title={`🔍 ${L.findCta}`} onPress={() => nav("discover")} /> : null}
        </View>
      ) : shown.map(x => (
        <View key={x.id} style={{ gap: 10, borderRadius: 16, borderWidth: 2, borderColor: C.line, backgroundColor: C.panel, padding: 14 }}>
          <Pressable accessibilityRole="button" onPress={() => open(x)} style={{ flexDirection: "row", gap: 12 }}>
            {x.snapshot.image ? <Image source={{ uri: x.snapshot.image }} style={{ width: 72, height: 72, borderRadius: 12, backgroundColor: "#fff" }} /> : null}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: C.ink, fontSize: 17, fontWeight: "700", textDecorationLine: "underline" }}>{capitalise(x.name, locale)}</Text>
              {x.snapshot.verdict ? <Text style={{ color: C.muted, fontSize: 12, fontWeight: "700" }}>{T.verdict[x.snapshot.verdict]}</Text> : null}
              <Text style={{ color: C.ink, fontSize: 14 }}>{L.atSave}: <Text style={{ color: C.gold, fontWeight: "800" }}>{money(x)}</Text> {L.perSale}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>{L.savedOn(new Date(x.created_at).toLocaleDateString(locale === "tr" ? "tr-TR" : "en-GB"))}</Text>
            </View>
          </Pressable>
          <Text style={{ color: C.ink, backgroundColor: C.bg, borderRadius: 12, padding: 10, fontSize: 14 }}>
            <Text style={{ fontWeight: "700" }}>{S.icon[x.status]} {S.label[x.status]}</Text> · {S.next[x.status]}</Text>
          {S.act[x.status] ? <Pressable accessibilityRole="button" onPress={() => x.status === "watching"
              ? nav("assistant", { ask: ACT[locale].sampleAsk(x.name) }) : nav("store", { product: x.name, country: x.country })}
            style={({ pressed }) => ({ alignSelf: "flex-start", minHeight: 44, justifyContent: "center", paddingHorizontal: 14, borderRadius: 12,
              backgroundColor: C.gold, opacity: pressed ? 0.85 : 1 })}>
            <Text style={{ color: C.onGold, fontWeight: "800" }}>{S.act[x.status]} ›</Text></Pressable> : null}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}><Button variant="secondary" title={`📦 ${L.supplier}`} onPress={() => void Linking.openURL(supplierUrl(x.item_key, x.query))} /></View>
            <View style={{ flex: 1 }}><Button variant="secondary" title={`🏁 ${L.rivals}`} onPress={() => void Linking.openURL(rivalsUrl(x.country, searchQueryFor(x.country, x.name, x.query)))} /></View>
          </View>
          <Text style={{ color: C.ink, fontWeight: "700" }}>{L.move}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {TABS.filter(k => k !== x.status).map(k => (
              <Pressable key={k} accessibilityRole="button" disabled={busy} onPress={() => void change(x, { status: k })}
                style={({ pressed }) => ({ flexGrow: 1, flexBasis: "45%", minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 12,
                  borderWidth: 2, borderColor: k === "dropped" ? C.line : C.gold, backgroundColor: pressed ? C.pick : "transparent", opacity: busy ? 0.6 : 1 })}>
                <Text style={{ color: k === "dropped" ? C.muted : C.gold, fontWeight: "700" }}>{S.icon[k]} {S.label[k]}</Text></Pressable>))}
          </View>
          {note?.id === x.id ? <View style={{ gap: 8 }}>
            <TextInput accessibilityLabel={L.addNote} value={note.text} onChangeText={v => setNote({ id: x.id, text: v })} multiline maxLength={2000}
              placeholder={L.notePlaceholder} placeholderTextColor={C.muted}
              style={{ minHeight: 80, borderRadius: 12, borderWidth: 2, borderColor: C.line, backgroundColor: C.bg, color: C.ink, padding: 10, fontSize: 16, textAlignVertical: "top" }} />
            <Button title={L.saveNote} disabled={busy} onPress={() => void change(x, { note: note.text })} />
          </View> : <Pressable accessibilityRole="button" onPress={() => setNote({ id: x.id, text: x.note ?? "" })} style={{ minHeight: 44, justifyContent: "center" }}>
            <Text style={{ color: C.gold, fontWeight: "700" }}>📝 {x.note ? L.editNote : L.addNote}</Text></Pressable>}
          {x.note && note?.id !== x.id ? <P small muted>📝 {x.note}</P> : null}
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void remove(x)} style={{ minHeight: 44, justifyContent: "center" }}>
            <Text style={{ color: C.muted, textDecorationLine: "underline" }}>{L.remove}</Text></Pressable>
        </View>))}
    </View>
  );
}
