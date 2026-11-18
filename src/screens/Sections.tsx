import React from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { seg } from "../api";
import { AUTH_WEB_URL } from "../google";
import { DICTIONARIES, type Locale } from "../i18n";
import type { Org } from "../types";
import { Alert, Button, C, H1, Loading, P } from "../ui";
import { useApi } from "../useApi";

/** Tedarik ve Pazarlama (web'deki bölümlerin aynısı): üstte bağlantı durumuna göre tek "Sonraki adım",
 *  altta araçlar. Mobilde karşılığı olmayan araçlar web sayfasını açar. Yazan: Codex (#93), tamamlayan: Claude. */

type Nav = (screen: string, params?: Record<string, string>) => void;
type Copy = Record<"supply" | "supplyLead" | "marketing" | "marketingLead" | "tools" | "suppliers" | "suppliersHint" | "orders" | "ordersHint" | "stock" | "stockHint" | "ads" | "adsHint" | "studio" | "studioHint" | "social" | "socialHint" | "list" | "ask" | "next" | "cjOff" | "cjOn" | "metaOff" | "metaOn", string>;
export const SECTION_COPY: Record<Locale, Copy> = {
  tr: { supply: "Tedarik", supplyLead: "Ürünü kimden, kaça alacağınız ve siparişlerin tedarikçiye gitmesi.", marketing: "Pazarlama", marketingLead: "Reklamlar, sosyal medya ve ürünlerinizin müşterilere ulaşması.", tools: "Araçlar", suppliers: "Tedarikçileri karşılaştır", suppliersHint: "Aynı ürün için fiyat ve kargo süresi", orders: "Siparişleri tedarikçiye gönder", ordersHint: "Mağaza siparişleri CJ'ye gider (web'de açılır)", stock: "Stok ve fiyat bekçisi", stockHint: "Fiyat ve stok değişiklikleri (web'de açılır)", ads: "Reklam sonuçları", adsHint: "Harcama, tıklama, satış ve getiri", studio: "Reklam stüdyosu", studioHint: "Reklam metni, video komutu ve kural kontrolü", social: "Sosyal medya", socialHint: "Paylaşım takvimi ve hesaplar", list: "Listem", ask: "Sor", next: "Sonraki adım", cjOff: "CJ hesabınızı bağlayın", cjOn: "Siparişleri CJ'ye gönderin", metaOff: "Reklam hesabınızı bağlayın", metaOn: "Reklam sonuçlarına bakın" },
  en: { supply: "Supply", supplyLead: "Who you buy from, at what cost, and sending orders to the supplier.", marketing: "Marketing", marketingLead: "Ads, social media and helping your products reach customers.", tools: "Tools", suppliers: "Compare suppliers", suppliersHint: "Price and delivery time for the same product", orders: "Send orders to supplier", ordersHint: "Store orders go to CJ (opens on the web)", stock: "Stock and cost watch", stockHint: "Price and stock changes (opens on the web)", ads: "Ad results", adsHint: "Spend, clicks, sales and return", studio: "Ad studio", studioHint: "Ad copy, video prompts and rules check", social: "Social media", socialHint: "Posting calendar and accounts", list: "My list", ask: "Ask", next: "Next step", cjOff: "Connect your CJ account", cjOn: "Send orders to CJ", metaOff: "Connect your ad account", metaOn: "Check your ad results" },
  es: { supply: "Suministro", supplyLead: "A quién compras, a qué precio y cómo enviar pedidos al proveedor.", marketing: "Marketing", marketingLead: "Anuncios, redes sociales y cómo tus productos llegan a clientes.", tools: "Herramientas", suppliers: "Comparar proveedores", suppliersHint: "Precio y entrega del mismo producto", orders: "Enviar pedidos al proveedor", ordersHint: "Los pedidos van a CJ (se abre en la web)", stock: "Control de stock y coste", stockHint: "Cambios de precio y stock (se abre en la web)", ads: "Resultados de anuncios", adsHint: "Gasto, clics, ventas y retorno", studio: "Estudio de anuncios", studioHint: "Textos, vídeos y revisión de normas", social: "Redes sociales", socialHint: "Calendario y cuentas", list: "Mi lista", ask: "Preguntar", next: "Siguiente paso", cjOff: "Conecta tu cuenta de CJ", cjOn: "Envía los pedidos a CJ", metaOff: "Conecta tu cuenta publicitaria", metaOn: "Mira los resultados de tus anuncios" },
  de: { supply: "Beschaffung", supplyLead: "Von wem und zu welchem Preis du kaufst und wie Bestellungen zum Lieferanten gelangen.", marketing: "Marketing", marketingLead: "Anzeigen, soziale Medien und wie deine Produkte Kunden erreichen.", tools: "Werkzeuge", suppliers: "Lieferanten vergleichen", suppliersHint: "Preis und Lieferzeit für dasselbe Produkt", orders: "Bestellungen an Lieferanten", ordersHint: "Shop-Bestellungen gehen an CJ (öffnet im Web)", stock: "Bestand und Kosten", stockHint: "Preis- und Bestandsänderungen (öffnet im Web)", ads: "Anzeigenergebnisse", adsHint: "Ausgaben, Klicks, Verkäufe und Ertrag", studio: "Anzeigenstudio", studioHint: "Anzeigentext, Videovorgaben und Regelprüfung", social: "Soziale Medien", socialHint: "Kalender und Konten", list: "Meine Liste", ask: "Fragen", next: "Nächster Schritt", cjOff: "Verbinde dein CJ-Konto", cjOn: "Sende Bestellungen an CJ", metaOff: "Verbinde dein Werbekonto", metaOn: "Sieh dir deine Anzeigenergebnisse an" },
  fr: { supply: "Approvisionnement", supplyLead: "Auprès de qui acheter, à quel prix et comment transmettre les commandes.", marketing: "Marketing", marketingLead: "Publicités, réseaux sociaux et diffusion de vos produits.", tools: "Outils", suppliers: "Comparer les fournisseurs", suppliersHint: "Prix et livraison pour le même produit", orders: "Envoyer les commandes", ordersHint: "Les commandes vont à CJ (s’ouvre sur le web)", stock: "Suivi du stock et du coût", stockHint: "Changements de prix et de stock (s’ouvre sur le web)", ads: "Résultats publicitaires", adsHint: "Dépenses, clics, ventes et retour", studio: "Studio publicitaire", studioHint: "Textes, vidéos et contrôle des règles", social: "Réseaux sociaux", socialHint: "Calendrier et comptes", list: "Ma liste", ask: "Demander", next: "Étape suivante", cjOff: "Connecte ton compte CJ", cjOn: "Envoie les commandes à CJ", metaOff: "Connecte ton compte publicitaire", metaOn: "Consulte tes résultats publicitaires" },
  pt: { supply: "Fornecimento", supplyLead: "De quem comprar, por quanto e como enviar pedidos ao fornecedor.", marketing: "Marketing", marketingLead: "Anúncios, redes sociais e como os produtos chegam aos clientes.", tools: "Ferramentas", suppliers: "Comparar fornecedores", suppliersHint: "Preço e entrega do mesmo produto", orders: "Enviar pedidos ao fornecedor", ordersHint: "Os pedidos vão para a CJ (abre na web)", stock: "Estoque e custos", stockHint: "Mudanças de preço e estoque (abre na web)", ads: "Resultados de anúncios", adsHint: "Gastos, cliques, vendas e retorno", studio: "Estúdio de anúncios", studioHint: "Texto, vídeo e verificação de regras", social: "Redes sociais", socialHint: "Calendário e contas", list: "Minha lista", ask: "Perguntar", next: "Próximo passo", cjOff: "Conecte sua conta CJ", cjOn: "Envie os pedidos para a CJ", metaOff: "Conecte sua conta de anúncios", metaOn: "Veja os resultados dos anúncios" },
  it: { supply: "Fornitura", supplyLead: "Da chi acquistare, a quale prezzo e come inviare gli ordini al fornitore.", marketing: "Marketing", marketingLead: "Annunci, social media e come i prodotti raggiungono i clienti.", tools: "Strumenti", suppliers: "Confronta fornitori", suppliersHint: "Prezzo e consegna dello stesso prodotto", orders: "Invia ordini al fornitore", ordersHint: "Gli ordini vanno a CJ (si apre sul web)", stock: "Scorte e costi", stockHint: "Cambi di prezzo e scorte (si apre sul web)", ads: "Risultati annunci", adsHint: "Spesa, clic, vendite e ritorno", studio: "Studio annunci", studioHint: "Testi, video e controllo regole", social: "Social media", socialHint: "Calendario e account", list: "La mia lista", ask: "Chiedi", next: "Prossimo passo", cjOff: "Collega il tuo account CJ", cjOn: "Invia gli ordini a CJ", metaOff: "Collega il tuo account pubblicitario", metaOn: "Guarda i risultati degli annunci" },
};
// Bölüm renkleri web ile aynı: Tedarik turuncu, Pazarlama mor
export const SECTION_COLOR = { supply: "#F08A24", marketing: "#8B5CF6" } as const;
const web = (path: string) => () => void Linking.openURL(`${AUTH_WEB_URL}${path}`);

function Tool({ icon, title, hint, onPress }: { icon: string; title: string; hint: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={hint} onPress={onPress}
    style={({ pressed }) => ({ minHeight: 72, flexDirection: "row", alignItems: "center", gap: 12, padding: 14,
      borderRadius: 16, borderWidth: 1, borderColor: pressed ? C.gold : C.line, backgroundColor: pressed ? C.pick : C.panel })}>
    <Text style={{ fontSize: 25 }}>{icon}</Text><View style={{ flex: 1, gap: 3 }}><Text style={{ color: C.ink, fontSize: 17, fontWeight: "700" }}>{title}</Text>
      <Text style={{ color: C.muted, fontSize: 13 }}>{hint}</Text></View><Text style={{ color: C.gold, fontSize: 22 }}>›</Text>
  </Pressable>;
}

function NextStep({ locale, color, title, label, onPress, state, retry }: { locale: Locale; color: string; title: string; label: string;
  onPress: () => void; state: "loading" | "error" | "ready"; retry: () => void }) {
  const t = DICTIONARIES[locale];
  if (state === "loading") return <Loading text="…" />;
  if (state === "error") return <View style={{ gap: 8 }}><Alert text={t.apiDown} /><Button variant="secondary" title={t.retry} onPress={retry} /></View>;
  return <View style={{ gap: 6, borderRadius: 16, borderWidth: 2, borderColor: color, padding: 14 }}>
    <Text accessibilityRole="header" style={{ color, fontSize: 15, fontWeight: "800" }}>{title}</Text>
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 56, borderRadius: 14,
      backgroundColor: color, opacity: pressed ? 0.8 : 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 })}>
      <Text style={{ color: "#fff", fontSize: 18, fontWeight: "800" }}>{label} ›</Text></Pressable>
  </View>;
}

function Hub({ icon, title, lead, color, children }: { icon: string; title: string; lead: string; color: string; children: React.ReactNode }) {
  return <View style={{ gap: 14 }}><View style={{ gap: 6, borderLeftWidth: 4, borderLeftColor: color, paddingLeft: 10 }}>
    <H1>{icon} {title}</H1><P muted>{lead}</P></View>{children}</View>;
}

function stateOf(r: { ok: boolean } | null) { return !r ? "loading" as const : r.ok ? "ready" as const : "error" as const; }

export function SupplyScreen({ locale, org, nav }: { locale: Locale; org: Org; nav: Nav }) {
  const x = SECTION_COPY[locale], color = SECTION_COLOR.supply;
  const cj = useApi<{ connected: boolean }>(`/v1/orgs/${seg(org.id)}/suppliers/cj`);
  const on = !!(cj.result?.ok && cj.result.data.connected);
  return <Hub icon="🏭" title={x.supply} lead={x.supplyLead} color={color}>
    <NextStep locale={locale} color={color} title={x.next} label={on ? x.cjOn : x.cjOff} state={stateOf(cj.result)} retry={cj.reload}
      onPress={on ? web("/store/orders") : () => nav("store")} />
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 18, fontWeight: "800" }}>{x.tools}</Text>
      <Tool icon="⚖️" title={x.suppliers} hint={x.suppliersHint} onPress={() => nav("suppliers")} />
      <Tool icon="📦" title={x.orders} hint={x.ordersHint} onPress={web("/store/orders")} />
      <Tool icon="🔎" title={x.stock} hint={x.stockHint} onPress={web("/store?watch=1#watch")} />
    </View>
  </Hub>;
}

export function MarketingScreen({ locale, org, nav: _nav }: { locale: Locale; org: Org; nav: Nav }) {
  const x = SECTION_COPY[locale], color = SECTION_COLOR.marketing;
  const meta = useApi<{ connected: boolean }>(`/v1/orgs/${seg(org.id)}/ads/meta`);
  const on = !!(meta.result?.ok && meta.result.data.connected);
  return <Hub icon="📣" title={x.marketing} lead={x.marketingLead} color={color}>
    <NextStep locale={locale} color={color} title={x.next} label={on ? x.metaOn : x.metaOff} state={stateOf(meta.result)} retry={meta.reload}
      onPress={web("/ads")} />
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 18, fontWeight: "800" }}>{x.tools}</Text>
      <Tool icon="📊" title={x.ads} hint={x.adsHint} onPress={web("/ads")} />
      <Tool icon="🎬" title={x.studio} hint={x.studioHint} onPress={web("/ads?tab=write#studio")} />
      <Tool icon="🗓️" title={x.social} hint={x.socialHint} onPress={web("/marketing")} />
    </View>
  </Hub>;
}
