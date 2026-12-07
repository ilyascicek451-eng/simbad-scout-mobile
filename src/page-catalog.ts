import type { Locale } from "./i18n";

export type PageHit = { href: string; screen?: string; icon: string; name: string; desc: string };
type Page = { href: string; screen?: string; icon: string; names: Record<Locale, string>; desc: Record<Locale, string>; aliases: string[] };

const langs = (tr: string, en: string, es: string, de: string, fr: string, pt: string, it: string): Record<Locale, string> =>
  ({ tr, en, es, de, fr, pt, it });
const descriptions = (tr: string, en: string): Record<Locale, string> =>
  ({ tr, en, es: en, de: en, fr: en, pt: en, it: en });

/** The mobile copy of the web page catalogue. Native destinations carry a screen; the rest open in an authenticated web view. */
type PageTuple = [string, string | undefined, string, Record<Locale, string>, string, string, string[]];
const PAGES: Page[] = ([
  ["/", "home", "🏠", langs("Bugün", "Today", "Hoy", "Heute", "Aujourd’hui", "Hoje", "Oggi"), "Öne çıkan ürünler ve sıradaki adım.", "Highlights and your next step.", ["ana sayfa", "home"]],
  ["/discover", "discover", "🔍", langs("Ürün bul", "Find products", "Buscar productos", "Produkte finden", "Trouver des produits", "Encontrar produtos", "Trova prodotti"), "Satılacak ürün ve kâr hesabı.", "Products to sell and profit.", ["urun", "product", "search", "ara", "arastir", "trend", "trendler", "firsat", "opportunities"]],
  ["/supply", "supply", "🏭", langs("Tedarik", "Supply", "Suministro", "Beschaffung", "Approvisionnement", "Fornecimento", "Fornitura"), "Sipariş ve stok takibi.", "Orders and stock tracking.", ["tedarikci", "supplier", "stok", "order", "cj"]],
  ["/store", "store", "🏪", langs("Mağazam", "My store", "Mi tienda", "Mein Shop", "Ma boutique", "Minha loja", "Il mio negozio"), "Ürünler ve onay bekleyen işlemler.", "Products and actions awaiting approval.", ["magaza", "shopify", "sales"]],
  ["/store/wizard", "storeWizard", "🪄", langs("Mağaza Sihirbazı", "Store Wizard", "Asistente de tienda", "Shop-Assistent", "Assistant de boutique", "Assistente da loja", "Assistente del negozio"), "Tara, düzeltmeleri hazırla ve onayla.", "Scan, prepare fixes and approve.", ["sihirbaz", "wizard", "duzelt", "fix"]],
  ["/store/ebay", "ebay", "📦", langs("eBay aktarımı", "eBay export", "Exportar a eBay", "eBay-Export", "Export eBay", "Exportação eBay", "Esportazione eBay"), "Ürünleri toplu tara ve yayımla.", "Scan and publish products in bulk.", ["ebay", "aktar", "export"]],
  ["/marketing", "marketing", "📣", langs("Pazarlama", "Marketing", "Marketing", "Marketing", "Marketing", "Marketing", "Marketing"), "Tanıtım için sıradaki iş.", "Your next promotion task.", ["sosyal", "social"]],
  ["/ads", "ads", "📢", langs("Reklamlarım", "My ads", "Mis anuncios", "Meine Anzeigen", "Mes publicités", "Meus anúncios", "I miei annunci"), "Sonuç ve sıradaki adım.", "Results and the next step.", ["reklam", "campaign", "meta"]],
  ["/list", "list", "⭐", langs("Listem", "My list", "Mi lista", "Meine Liste", "Ma liste", "Minha lista", "La mia lista"), "Kaydettiğiniz ürünler.", "Your saved products.", ["kaydet", "saved", "sample", "gecmis", "history"]],
  ["/assistant", "assistant", "💬", langs("Sor", "Ask", "Preguntar", "Fragen", "Demander", "Perguntar", "Chiedi"), "Takıldığınız her şeyi sorun.", "Ask anything.", ["asistan", "help", "yardim"]],
  ["/connections", "connections", "🔗", langs("Bağlantılar", "Connections", "Conexiones", "Verbindungen", "Connexions", "Conexões", "Connessioni"), "Google, Meta ve CJ hesapları.", "Google, Meta and CJ accounts.", ["baglanti", "connect", "google", "hesap"]],
  ["/competitors", undefined, "🏁", langs("Rakipler", "Competitors", "Competidores", "Konkurrenten", "Concurrents", "Concorrentes", "Concorrenti"), "Rakip ürünler.", "Competing products.", ["rakip"]],
  ["/discover/interest", undefined, "📈", langs("Trendler", "Trends", "Tendencias", "Trends", "Tendances", "Tendências", "Tendenze"), "Yükselen ilgi.", "Rising interest.", ["trend"]],
  ["/taxes", undefined, "🧾", langs("KDV", "VAT", "IVA", "MwSt", "TVA", "IVA", "IVA"), "KDV hesaplama.", "VAT calculator.", ["vergi", "tax"]],
  ["/list?view=reports", "reports", "📄", langs("Raporlar", "Reports", "Informes", "Berichte", "Rapports", "Relatórios", "Rapporti"), "Kaydedilmiş raporlar.", "Saved reports.", ["rapor"]],
  ["/discover/recommendations", "opportunities", "🎯", langs("Fırsatlar", "Opportunities", "Oportunidades", "Chancen", "Opportunités", "Oportunidades", "Opportunità"), "En iyi ürünler.", "The best products.", ["firsat"]],
  ["/list?view=research", undefined, "🗂️", langs("Araştırmalarım", "My research", "Mis investigaciones", "Meine Recherchen", "Mes recherches", "Minhas pesquisas", "Le mie ricerche"), "Araştırma geçmişi.", "Research history.", ["arastirma", "research"]],
] as PageTuple[]).map(([href, screen, icon, names, tr, en, aliases]) => ({ href, screen, icon, names, desc: descriptions(tr, en), aliases }));

export function normalize(text: string): string {
  return text.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
}
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let prev = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j++) { const cur = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + +(a[i - 1] !== b[j - 1])); prev = cur; } }
  return row[b.length];
}
function score(query: string, terms: string[]): number {
  const q = normalize(query); if (!q) return 0;
  const words = terms.flatMap(x => normalize(x).split(" ")).filter(x => x.length > 1);
  return q.split(" ").reduce((sum, token) => sum + Math.max(0, ...words.map(word => token === word ? 3
    : token.length >= 3 && (word.startsWith(token) || token.startsWith(word)) ? 2
    : token.length >= 5 && word.length >= 5 && distance(token, word) <= (token.length >= 8 ? 2 : 1) ? 1.5 : 0)), 0);
}
export function searchPages(query: string, locale: Locale, limit = 5): PageHit[] {
  return PAGES.map(page => ({ page, rank: score(query, [...Object.values(page.names), ...page.aliases]) })).filter(x => x.rank >= 1.5)
    .sort((a, b) => b.rank - a.rank).slice(0, limit).map(({ page }) => ({ href: page.href, screen: page.screen,
      icon: page.icon, name: page.names[locale], desc: page.desc[locale] }));
}
export const allPages = (locale: Locale): PageHit[] => PAGES.map(p => ({ href: p.href, screen: p.screen, icon: p.icon, name: p.names[locale], desc: p.desc[locale] }));
