// Web ile aynı (apps/web/lib/links.ts). Bağlantılar telefonun tarayıcısında açılır.
// Ürünle ilgili dış sayfalar (yeni sekmede açılır; uygulama bunlara bir şey göndermez, yalnız arama/ürün adresi).
// eBay'in kendi sitesi olan ülkeler (sunucudaki adapters/ebay.py ile aynı); diğerlerinde eBay.com (uluslararası)
const EBAY: Record<string, string> = { US: "https://www.ebay.com", GB: "https://www.ebay.co.uk", DE: "https://www.ebay.de",
  FR: "https://www.ebay.fr", IT: "https://www.ebay.it", ES: "https://www.ebay.es", AT: "https://www.ebay.at", CH: "https://www.ebay.ch",
  NL: "https://www.ebay.nl", BE: "https://www.benl.ebay.be", PL: "https://www.ebay.pl", IE: "https://www.ebay.ie",
  CA: "https://www.ebay.ca", AU: "https://www.ebay.com.au" };

/** CJ ürün sayfası: havuzdan gelen ürünlerde CJ ürün kimliği var; yoksa CJ içinde arama. */
export function supplierUrl(id: string, query: string): string {
  const pid = /^[0-9A-Za-z-]{10,64}$/.test(id) && /\d/.test(id) && !/^[a-z-]+$/.test(id) ? id : null;
  return pid ? `https://cjdropshipping.com/product/-p-${encodeURIComponent(pid)}.html`
    : `https://www.google.com/search?q=${encodeURIComponent("site:cjdropshipping.com " + query)}`;
}

export function rivalsUrl(country: string, query: string): string {
  // Türkiye'de eBay yok: Akakçe aynı ürünü satan yüzlerce mağazayı fiyatıyla birlikte gösterir
  if (country === "TR") return `https://www.akakce.com/arama/?q=${encodeURIComponent(query)}`;
  return `${EBAY[country] ?? EBAY.US}/sch/i.html?_nkw=${encodeURIComponent(query)}&LH_ItemCondition=1000`;
}

const TURKISH_ONLY = /[ğışĞİŞ]/;

/** Keep browser searches in one language, using the Turkish display name only for the Turkish market. */
export function searchQueryFor(country: string, localName: string | null | undefined, marketQuery: string): string {
  const local = (localName ?? "").trim();
  const market = marketQuery.trim();
  if (country === "TR" && local) return local;
  return TURKISH_ONLY.test(market) && local && !TURKISH_ONLY.test(local) ? local : market || local;
}
