import React, { useRef, useState } from "react";
import { Modal, Pressable, SafeAreaView, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { C } from "./ui";
import { sameOrigin } from "./device-reader";

// Any shop (owner, 6 Dec): the page's own product data (schema.org JSON-LD, else Open Graph), up to 40 products from a
// list page; the known-site rules stay as a fallback. Only public product facts, never cookies or anything personal.
const GENERIC = `(() => {
  const out = [], seen = new Set(), s = v => v == null ? '' : String(v);
  const add = p => {
    if (!p || typeof p !== 'object' || out.length >= 40) return;
    const offer = Array.isArray(p.offers) ? p.offers[0] || {} : p.offers || {};
    const price = offer.price ?? offer.lowPrice ?? (offer.priceSpecification || {}).price;
    const img = Array.isArray(p.image) ? p.image[0] : (p.image && p.image.url) || p.image;
    const name = s(p.name).replace(/\\s+/g, ' ').trim().slice(0, 240);
    let url = s(p.url || offer.url || (location.origin + location.pathname));
    try { url = new URL(url, location.href); url = url.origin + url.pathname; } catch (e) { return; }
    if (!name || price == null || seen.has(url + name)) return;
    seen.add(url + name);
    const r = p.aggregateRating || {};
    out.push({ title: name, price: s(price).slice(0, 40), currency: s(offer.priceCurrency).slice(0, 3),
      image: s(typeof img === 'string' ? img : '').split(/[?#]/)[0].slice(0, 600), url: url.slice(0, 600),
      rating: s(r.ratingValue).slice(0, 30), reviews: s(r.reviewCount || r.ratingCount).slice(0, 40), category: s(p.category).slice(0, 80) });
  };
  const walk = n => {
    if (!n || out.length >= 40) return;
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (typeof n !== 'object') return;
    const t = [].concat(n['@type'] || []);
    if (t.includes('Product')) add(n);
    if (t.includes('ProductGroup') && Array.isArray(n.hasVariant)) add({ ...n, offers: (n.hasVariant[0] || {}).offers });
    walk(n.item); walk(n.itemListElement); walk(n['@graph']);
  };
  document.querySelectorAll('script[type="application/ld+json"]').forEach(x => { try { walk(JSON.parse(x.textContent)); } catch (e) {} });
  if (!out.length) {
    const m = k => (document.querySelector('meta[property="' + k + '"],meta[name="' + k + '"]') || {}).content || '';
    const t = m('og:title'), p = m('product:price:amount') || m('og:price:amount');
    if (t && p) out.push({ title: t.slice(0, 240), price: p.slice(0, 40), currency: (m('product:price:currency') || m('og:price:currency')).slice(0, 3),
      image: m('og:image').split(/[?#]/)[0].slice(0, 600), url: location.origin + location.pathname, rating: '', reviews: '', category: '' });
  }
  if (!out.length) {
    // Shops with no structured data (e.g. Modanisa): the visible page itself — microdata, else the h1 and the first
    // visible price text (₺/TL/€/£/$), preferring elements whose class says price.
    const q = x => document.querySelector(x), text = n => (n ? n.textContent || '' : '').replace(/\\s+/g, ' ').trim();
    const seen = n => n && n.getClientRects().length;
    const money = /(₺|TL|TRY|€|£|\\$)\\s?\\d[\\d.,]*|\\d[\\d.,]*\\s?(₺|TL|TRY|€|£)/;
    const ip = q('[itemprop="price"]');
    let price = ip ? (ip.getAttribute('content') || text(ip)) : '';
    if (price && !money.test(price)) { const c = q('[itemprop="priceCurrency"]'); price += ' ' + (c ? c.getAttribute('content') || text(c) : ''); }
    if (!price) {
      const pool = [...document.querySelectorAll('[class*="price" i],[id*="price" i]'), ...document.querySelectorAll('span,div,p,strong,b')];
      const hit = pool.find(n => seen(n) && n.children.length <= 2 && money.test(text(n)) && text(n).length < 40);
      price = hit ? text(hit).match(money)[0] : '';
    }
    const titleNode = [q('[itemprop="name"]'), q('h1')].find(seen);
    const title = text(titleNode).slice(0, 240);
    const img = q('[itemprop="image"]') || [...document.images].find(i => seen(i) && i.naturalWidth >= 300);
    const src = img ? img.getAttribute('content') || img.currentSrc || img.src || '' : '';
    if (title && price) out.push({ title, price: price.slice(0, 40), currency: '', image: src.split(/[?#]/)[0].slice(0, 600),
      url: location.origin + location.pathname, rating: '', reviews: '', category: '' });
  }
  return out;
})()`;
export type BrowserRequest = { url: string; labels: { review: string; close: string; error: string } };
type Rule = { hosts: string[]; path: string; [key: string]: string | string[] };

function productOrigin(raw: string): string | null {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.port && !url.username && !url.password && url.hostname.includes(".")
      ? url.origin : null;
  } catch { return null; }
}

export function parseProductBrowser(raw: string, from: string, app: string): BrowserRequest | null {
  if (raw.length > 2000 || !sameOrigin(from, app) || new URL(from).pathname !== "/find/contribute") return null;
  try {
    const { type, url, labels } = JSON.parse(raw);
    if (type !== "scout.browser.open" || typeof url !== "string" || url.length > 600 || !productOrigin(url)) return null;
    const keys = ["review", "close", "error"] as const;
    if (!labels || keys.some(key => typeof labels[key] !== "string" || labels[key].length > 120)) return null;
    return { url, labels: { review: labels.review, close: labels.close, error: labels.error } };
  } catch { return null; }
}

export function ProductBrowser({ request, app, close, deliver }: {
  request: BrowserRequest; app: string; close: () => void; deliver: (result: string) => void;
}) {
  const ref = useRef<WebView>(null);
  const current = useRef(request.url);
  const [error, setError] = useState(false);
  const blocked = useRef(false);
  const requested = useRef(false);
  const capture = async () => {
    setError(false);
    if (blocked.current) { setError(true); return; }
    try {
      const url = new URL(current.current);
      let rule: Rule | undefined;
      try {
        const response = await fetch(app + "/scout-product-rules.json", { redirect: "error" });
        const rules: Rule[] = response.ok ? await response.json() : [];
        rule = rules.find(value => value.hosts.includes(url.hostname) && new RegExp(value.path, "i").test(url.pathname));
      } catch { rule = undefined; }
      if (blocked.current || current.current !== url.href) throw new Error();
      requested.current = true;
      ref.current?.injectJavaScript(`(() => {
        if (location.origin !== ${JSON.stringify(url.origin)} || location.pathname !== ${JSON.stringify(url.pathname)}) return;
        let products = ${GENERIC};
        const rule = ${JSON.stringify(rule ?? null)};
        if (!products.length && rule) {
          const node = field => rule[field].map(s => document.querySelector(s)).find(Boolean);
          const read = (field, limit) => (node(field)?.textContent ?? '').replace(/\\s+/g, ' ').trim().slice(0, limit);
          const title = read("title", 240), image = node("image");
          if (title && node("title")?.getClientRects().length) products = [{ title, price: read("price", 40), currency: '',
            rating: (node("rating")?.getAttribute("title") || read("rating", 30)).slice(0, 30), reviews: read("reviews", 40),
            category: read("category", 80), url: location.origin + location.pathname,
            image: (image?.currentSrc || image?.src || '').split(/[?#]/, 1)[0].slice(0, 600) }];
        }
        window.ReactNativeWebView.postMessage(JSON.stringify(products.length ? { url: location.origin + location.pathname, products } : null));
      })(); true;`);
    } catch { setError(true); }
  };
  const button = { minHeight: 44, justifyContent: "center" as const, paddingHorizontal: 12 };
  return <Modal visible onRequestClose={close} animationType="slide">
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        <Pressable accessibilityRole="button" onPress={close} style={button}><Text style={{ color: C.ink }}>{request.labels.close}</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => void capture()} style={button}><Text style={{ color: C.ink }}>{request.labels.review}</Text></Pressable>
      </View>
      {error && <Text accessibilityRole="alert" style={{ color: C.ink }}>{request.labels.error}</Text>}
      <WebView ref={ref} source={{ uri: request.url }} cacheEnabled={false} sharedCookiesEnabled={false}
        thirdPartyCookiesEnabled={false} setSupportMultipleWindows={false} allowFileAccess={false}
        allowFileAccessFromFileURLs={false} allowUniversalAccessFromFileURLs={false}
        javaScriptCanOpenWindowsAutomatically={false} geolocationEnabled={false}
        originWhitelist={["*"]}
        onShouldStartLoadWithRequest={event => productOrigin(event.url) === productOrigin(request.url)}
        onNavigationStateChange={event => { current.current = event.url; requested.current = false; }}
        onLoadStart={() => { blocked.current = false; requested.current = false; }}
        onHttpError={event => { if (event.nativeEvent.statusCode >= 400) blocked.current = true; }}
        onError={() => { blocked.current = true; setError(true); }}
        onMessage={event => {
          if (!requested.current || blocked.current) return;
          requested.current = false;
          const raw = event.nativeEvent.data;
          if (!productOrigin(event.nativeEvent.url) || raw === "null" || raw.length > 40000) { setError(true); return; }
          deliver(raw);
        }} />
    </SafeAreaView>
  </Modal>;
}
