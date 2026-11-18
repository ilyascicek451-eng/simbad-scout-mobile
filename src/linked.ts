// Web ile aynı kural (apps/web/lib/linked.ts): "[[ad|/adres]]" dokunulabilir. Telefonda karşılığı olan adres o ekranı
// açar; "web:/adres" yalnız web'de olan sayfayı (rapor indirme, parola sıfırlama) tarayıcıda açar.
export type Segment = { text: string; href?: string };

const MARK = /\[\[([^|\]]+)\|([^\]]+)\]\]/g;

export function parseLinked(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(MARK)) {
    if (m.index! > last) out.push({ text: text.slice(last, m.index) });
    const href = m[2].trim();
    const ok = (href.startsWith("/") && !href.startsWith("//")) || (href.startsWith("web:/") && !href.startsWith("web://"));
    out.push(ok ? { text: m[1], href } : { text: m[1] });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

export const plainLinked = (text: string) => text.replace(MARK, "$1");

// Web adresi → telefon ekranı (sorgu ve # yok sayılır)
const SCREENS: Record<string, string> = {
  "/": "home", "/discover": "discover", "/list": "list", "/store": "store", "/assistant": "assistant", "/settings": "settings",
  "/opportunities": "opportunities", "/reports": "reports", "/market": "market", "/suppliers": "suppliers",
  "/competitors": "competitors", "/notifications": "notifications",
};

/** {screen} telefonda açılacak ekran, {web} tarayıcıda açılacak yol. */
export function target(href: string): { screen?: string; web?: string } {
  if (href.startsWith("web:")) return { web: href.slice(4) };
  const path = href.split(/[?#]/)[0];
  return SCREENS[path] ? { screen: SCREENS[path] } : { web: href };
}
