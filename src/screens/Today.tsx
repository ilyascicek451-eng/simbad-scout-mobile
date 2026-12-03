import { capitalise } from "../capitalise";
import { Linked } from "../components/Linked";
import React, { useEffect, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { seg } from "../api";
import { countryName, makeMoney, TEXT } from "../discover-text";
import type { Locale } from "../i18n";
import { HOME, STATUS } from "../journey-text";
import { loadPrefs, type FindPrefs } from "../prefs";
import type { Org } from "../types";
import { C, Card, H1, Loading, P } from "../ui";
import { useApi } from "../useApi";
import { deviceCurrency } from "./Discover";
import { PageSearch } from "../components/PageSearch";

/** "Bugün" (web ile aynı): tek ana eylem, gerçek havuzlardan bugünün öne çıkanları, listedeki ürünler ve
 *  sıradaki adımları, ilk kez girene "nasıl çalışır". Her kart bir yere götürür. */

type Hi = { id: string; name: string; query: string; verdict: string; profit: number | null; image: string | null;
  main?: string; sub?: string | null };
type Highlights = { items: Hi[]; scanned: number; market_currency: string; display_currency: string;
  rate_market_to_display: number; preparing?: boolean };
type Saved = { id: string; name: string; status: string; snapshot: { image?: string | null } };
type Nav = (screen: string, params?: Record<string, string>) => void;

export function TodayScreen({ locale, org, nav, name }: { locale: Locale; org: Org; nav: Nav; name: string }) {
  const H = HOME[locale], T = TEXT[locale], S = STATUS[locale];
  const [prefs, setPrefs] = useState<FindPrefs | null>(null);
  useEffect(() => { void loadPrefs().then(setPrefs); }, []);
  const country = prefs?.country ?? "GB";
  const budget = prefs?.budget ?? "any";
  const display = deviceCurrency(locale);
  const base = `/v1/orgs/${seg(org.id)}`;
  const hi = useApi<Highlights>(prefs ? `${base}/discover/highlights?` + new URLSearchParams({ country, lang: locale, display, limit: "6" }) : null);
  const saved = useApi<Saved[]>(`${base}/saved`);
  const list = saved.result?.ok ? saved.result.data : [];
  const active = list.filter(x => x.status !== "dropped");
  const data = hi.result?.ok ? hi.result.data : null;
  const M = data ? makeMoney(locale, data.display_currency, data.rate_market_to_display, data.market_currency) : null;
  const find = (extra: Record<string, string> = {}) => nav("discover", { country, budget, ...extra });

  return (
    <View style={{ gap: 14 }}>
      <PageSearch locale={locale} nav={nav} />
      <View style={{ borderRadius: 24, borderWidth: 2, borderColor: C.gold, backgroundColor: C.panel, padding: 18, gap: 8 }}>
        <Text style={{ color: C.gold, fontWeight: "700" }}>{H.hello(name)}</Text>
        <H1>{H.title}</H1>
        <P muted>{H.lead}</P>
        <Pressable accessibilityRole="button" accessibilityLabel={H.findCta} onPress={() => nav("discover")}
          style={({ pressed }) => ({ minHeight: 64, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
            borderRadius: 16, backgroundColor: C.gold, paddingHorizontal: 18, opacity: pressed ? 0.85 : 1 })}>
          <View><Text style={{ color: C.onGold, fontSize: 18, fontWeight: "800" }}>🔍 {H.findCta}</Text>
            <Text style={{ color: C.onGold, fontSize: 13 }}>{H.findHint}</Text></View>
          <Text style={{ color: C.onGold, fontSize: 24, fontWeight: "700" }}>›</Text>
        </Pressable>
        <Text style={{ color: C.muted, fontSize: 13 }}>{H.findNote(countryName(locale, country))}</Text>
        <Pressable accessibilityRole="button" onPress={() => nav("discover", { was: country })} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text style={{ color: C.gold, fontWeight: "700", textDecorationLine: "underline" }}>{H.changeCountry}</Text></Pressable>
      </View>

      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: 8 }}>
          <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 22, fontWeight: "800", flexShrink: 1 }}>✨ {H.todayTitle}</Text>
          {data?.items.length ? <Pressable accessibilityRole="button" onPress={() => find({ category: "any", go: "1" })} style={{ minHeight: 44, justifyContent: "center" }}>
            <Text style={{ color: C.gold, fontWeight: "700" }}>{H.seeAll} ›</Text></Pressable> : null}
        </View>
        {!hi.result ? <Loading text="…" /> : <P small muted>{data?.items.length ? H.todayHelp(data.scanned) : <Linked text={H.todayEmpty} nav={nav} />}</P>}
        {data?.items.map(i => (
          <Pressable key={i.id} accessibilityRole="button" accessibilityLabel={`${capitalise(locale === "tr" ? i.name : i.query, locale)}, ${T.verdict[i.verdict]}`}
            onPress={() => find({ category: i.main ?? "any", ...(i.sub ? { sub: i.sub } : {}), go: "1", item: i.id })}
            style={({ pressed }) => ({ flexDirection: "row", gap: 12, padding: 12, borderRadius: 16, borderWidth: 2,
              borderColor: pressed ? C.gold : C.line, backgroundColor: pressed ? C.pick : C.panel })}>
            {i.image ? <Image source={{ uri: i.image }} style={{ width: 76, height: 76, borderRadius: 12, backgroundColor: "#fff" }} />
              : <View style={{ width: 76, height: 76, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: C.line }} />}
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: C.ink, fontSize: 16, fontWeight: "700" }}>{capitalise(locale === "tr" ? i.name : i.query, locale)}</Text>
              <Text style={{ color: C.muted }}>{H.perSale}: <Text style={{ color: C.gold, fontWeight: "800" }}>{M ? M.main(i.profit) : "—"}</Text></Text>
              <Text style={{ color: C.muted, fontSize: 13, fontWeight: "700" }}>{T.verdict[i.verdict]}</Text>
            </View>
          </Pressable>))}
        {hi.result && !data?.items.length ? <Pressable accessibilityRole="button" onPress={() => nav("discover")}
          style={{ minHeight: 56, alignItems: "center", justifyContent: "center", borderRadius: 16, borderWidth: 2, borderStyle: "dashed", borderColor: C.gold }}>
          <Text style={{ color: C.gold, fontWeight: "700" }}>{H.startNow} ›</Text></Pressable> : null}
      </View>

      <Card title={`⭐ ${H.listTitle}${active.length ? ` (${active.length})` : ""}`}>
        {active.length ? active.slice(0, 3).map(x => (
          <Pressable key={x.id} accessibilityRole="button" onPress={() => nav("list")}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, borderBottomWidth: 1, borderColor: C.line }}>
            {x.snapshot.image ? <Image source={{ uri: x.snapshot.image }} style={{ width: 44, height: 44, borderRadius: 8, backgroundColor: "#fff" }} /> : null}
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.ink, fontWeight: "700" }}>{x.name}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>{S.icon[x.status]} {S.next[x.status]}</Text>
            </View>
            <Text style={{ color: C.gold }}>›</Text>
          </Pressable>)) : <><P muted>{H.listEmpty}</P>
          <Pressable accessibilityRole="button" onPress={() => nav("discover")} style={{ minHeight: 44, justifyContent: "center" }}>
            <Text style={{ color: C.gold, fontWeight: "700" }}>🔍 {H.listCta} ›</Text></Pressable></>}
        {list.length ? <Pressable accessibilityRole="button" onPress={() => nav("list")} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text style={{ color: C.gold, fontWeight: "700" }}>{H.openList} ›</Text></Pressable> : null}
      </Card>

      {list.length === 0 ? <Card title={`🧭 ${H.howTitle}`}>
        {H.how.map(([icon, title, text], n) => <Pressable key={title} accessibilityRole="button" onPress={() => nav(["discover", "discover", "list", "store"][n] ?? "discover")}
          style={({ pressed }) => ({ flexDirection: "row", gap: 10, padding: 6, borderRadius: 12, backgroundColor: pressed ? C.pick : "transparent" })}>
          <Text style={{ fontSize: 22 }}>{icon}</Text>
          <View style={{ flex: 1 }}><Text style={{ color: C.ink, fontWeight: "700" }}>{n + 1}. {title} <Text style={{ color: C.gold }}>›</Text></Text><P small muted>{text}</P></View>
        </Pressable>)}
      </Card> : null}
      <Pressable accessibilityRole="button" onPress={() => nav("assistant")} style={{ minHeight: 48, justifyContent: "center", alignItems: "center",
        borderRadius: 14, borderWidth: 2, borderColor: C.line }}>
        <Text style={{ color: C.gold, fontWeight: "700" }}>💬 {H.askCta}</Text></Pressable>
    </View>
  );
}
