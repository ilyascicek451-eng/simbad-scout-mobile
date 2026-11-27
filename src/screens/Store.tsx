import { Linked } from "../components/Linked";
import React from "react";
import { Image, Pressable, Text, View } from "react-native";
import { Linking } from "react-native";
import { AUTH_WEB_URL } from "../google";
import { seg } from "../api";
import { COUNTRY_CODES, countryName } from "../discover-text";
import { DICTIONARIES, type Locale } from "../i18n";
import { ACT, STORE } from "../journey-text";
import type { Org } from "../types";
import { Alert, Button, C, Card, H1, Loading, P } from "../ui";
import { useApi } from "../useApi";

/** Mağazam (web ile aynı yolculuk): seçilen ürün için satışa hazırlık listesi, ürün sayfası metnini yazdırma,
 *  numune/satış aşamasındaki ürünler ve mağaza bağlantısının durumu. Siz onaylamadan mağazada hiçbir şey değişmez. */

type Saved = { id: string; name: string; status: string; country: string; snapshot: { image?: string | null } };
type Stores = { shopify_configured: boolean; connections: { id: string; shop_domain: string; status: string }[] };
type Nav = (screen: string, params?: Record<string, string>) => void;

export function JourneyStoreScreen({ locale, org, nav, params }: { locale: Locale; org: Org; nav: Nav; params: Record<string, string> }) {
  const S = STORE[locale];
  const t = DICTIONARIES[locale];
  const base = `/v1/orgs/${seg(org.id)}`;
  const saved = useApi<Saved[]>(`${base}/saved`);
  const stores = useApi<Stores>(`${base}/stores`);
  const product = (params.product ?? "").slice(0, 120);
  const country = (COUNTRY_CODES as readonly string[]).includes(params.country ?? "") ? params.country : "GB";
  const selling = saved.result?.ok ? saved.result.data.filter(x => x.status === "selling" || x.status === "sample") : [];
  const conn = stores.result?.ok ? stores.result.data.connections.find(c => c.status === "active") : undefined;
  return (
    <View style={{ gap: 12 }}>
      <H1>🏪 {t.store}</H1>
      <Button title={"🧙 " + ({ tr: "Mağaza Sihirbazı", en: "Store Wizard", de: "Shop-Assistent", es: "Asistente de tienda", fr: "Assistant de boutique", pt: "Assistente da loja", it: "Assistente del negozio" } as Record<Locale, string>)[locale]} onPress={() => nav("storeWizard")} />
      <Button variant="secondary" title="📦 eBay" onPress={() => nav("ebay")} />
      <P muted>{S.lead}</P>
      {product ? <View style={{ gap: 10, borderRadius: 16, borderWidth: 2, borderColor: C.gold, backgroundColor: C.panel, padding: 14 }}>
        <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 18, fontWeight: "800" }}>✅ {S.prepTitle(product)}</Text>
        {S.prep.map(([title, text], n) => <View key={title} style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.gold, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: C.onGold, fontWeight: "800" }}>{n + 1}</Text></View>
          <View style={{ flex: 1 }}><Text style={{ color: C.ink, fontWeight: "700" }}>{title}</Text><P small muted>{text}</P>
            {n === 0 ? <Pressable accessibilityRole="button" onPress={() => nav("assistant", { ask: ACT[locale].sampleAsk(product) })} style={{ minHeight: 40, justifyContent: "center" }}>
              <Text style={{ color: C.gold, fontWeight: "700", textDecorationLine: "underline" }}>📨 {ACT[locale].sample} ›</Text></Pressable> : null}</View>
        </View>)}
        <Button title={`✍️ ${S.writeCta}`} onPress={() => nav("assistant", { ask: S.writeAsk(product, countryName(locale, country)) })} />
      </View> : null}
      <Card title={`🛒 ${S.sellingTitle}`}>
        {!saved.result ? <Loading text="…" /> : !saved.result.ok ? <>
          <Alert text={t.apiDown} />
          <Button variant="secondary" title={t.retry} onPress={saved.reload} />
        </> : selling.length ? selling.map(x => (
          <Pressable key={x.id} accessibilityRole="button" onPress={() => nav("store", { product: x.name, country: x.country })}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, borderBottomWidth: 1, borderColor: C.line }}>
            {x.snapshot.image ? <Image source={{ uri: x.snapshot.image }} style={{ width: 44, height: 44, borderRadius: 8, backgroundColor: "#fff" }} /> : null}
            <Text style={{ color: C.ink, fontWeight: "700", flex: 1 }}>{x.name}</Text>
            <Text style={{ color: C.gold, fontWeight: "700" }}>{S.prepare} ›</Text>
          </Pressable>)) : <>
          <P muted><Linked text={S.sellingEmpty} nav={nav} /></P>
          <Button variant="secondary" title={S.openList} onPress={() => nav("list")} /></>}
      </Card>
      <Card title="Shopify">
        {!stores.result ? <Loading text="…" /> : !stores.result.ok ? <>
          <Alert text={t.apiDown} />
          <Button variant="secondary" title={t.retry} onPress={stores.reload} />
        </> : conn ? <P>✓ {conn.shop_domain}</P>
          : <><P>{S.notReady}</P><P small muted>{S.notReadyHelp}</P></>}
      </Card>
    </View>
  );
}
