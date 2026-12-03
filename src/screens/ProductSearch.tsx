import { capitalise } from "../capitalise";
import React, {useEffect, useState} from "react";
import {Linking, View} from "react-native";
import {api, seg} from "../api";
import type {Org, Job} from "../types";
import type {Dict, Locale} from "../i18n";
import {Alert, Button, Card, H1, Loading, P} from "../ui";
import {friendlyError} from "../errors";
import type {Nav} from "./Main";

type Price = {source:string;title:string;price:string|null;price_low?:string;price_high?:string;currency:string;shipping:string|null;delivered:string|null;url:string|null};
type Board = {price_board?:{sources:{id:string;name:string;status:string}[];rows:Price[]};search?:{supplier_query:string|null;method:string}};
type Catalog = {results:{store:string;status:string;rows:{title:string;price:string|null;currency:string|null;url:string}[]}[];reason:string|null};
function safeUrl(value:string|null) {try {const url = new URL(value ?? ""); return url.protocol === "https:" && !url.username && !url.password ? url.href : null;} catch {return null;}}

export function ProductSearchScreen({t,locale,org,params}: {t:Dict;locale:Locale;org:Org;params:Record<string,string>;nav:Nav}) {
  const tr = locale === "tr", base = `/v1/orgs/${seg(org.id)}`;
  const [board,setBoard] = useState<Board|null>(null), [catalog,setCatalog] = useState<Catalog|null>(null);
  const [job,setJob] = useState<Job|null>(null), [pricingError,setPricingError] = useState<string|null>(null);
  const [catalogError,setCatalogError] = useState<string|null>(null), [catalogDone,setCatalogDone] = useState(false);
  const [tick,setTick] = useState(0), [linkError,setLinkError] = useState(false);
  useEffect(() => {
    let active = true;
    setBoard(null);setCatalog(null);setCatalogDone(false);setPricingError(null);setCatalogError(null);setJob(null);
    const query = encodeURIComponent(params.query), country = params.country;
    void api<Board>(`${base}/supplier-compare?query=${query}&country=${country}&from=CN`).then(r => {
      if (!active) return; if (r.ok) setBoard(r.data); else setPricingError(friendlyError(t,r.status));
    });
    if (params.job) void api<Job>(`${base}/research-jobs/${seg(params.job)}`).then(r => {if (active && r.ok) setJob(r.data);});
    void (async () => {
      const options = await api<{suggested_stores?:string[]}>(`${base}/catalogs/shopify/stores?query=${query}`);
      if (!active) return;
      if (!options.ok) {setCatalogError(friendlyError(t, options.status));setCatalogDone(true);return;}
      const stores = options.data.suggested_stores ?? [];
      if (stores.length) {
        const r = await api<Catalog>(`${base}/catalogs/shopify/compare`,{method:"POST",body:{query:params.query,country,stores}});
        if (!active) return;
        if (r.ok) setCatalog(r.data);else setCatalogError(friendlyError(t,r.status));
      }
      setCatalogDone(true);
    })();
    return () => {active = false;};
  }, [base,params.query,params.country,params.job,tick,t]);
  async function open(value:string|null) {const url = safeUrl(value);if (!url) {setLinkError(true);return;}try {await Linking.openURL(url);}catch {setLinkError(true);}}
  const states:Record<string,string> = tr ? {ok:"Veri alındı",empty:"Uygun sonuç bulunamadı",partial:"Kısmi sonuç",not_connected:"Erişim yapılandırılmamış",unavailable:"Kaynak yanıt vermedi",rate_limited:"Kaynak kotası doldu",unsupported:"Bu ülke desteklenmiyor",not_requested:"Sorgulanmadı"} : {};
  return <View style={{gap:12}}>
    <H1>{capitalise(params.query, locale)} · {params.country}</H1>
    <P muted>{tr ? "Tedarik maliyeti ve rakip ilanı farklıdır. Benzer ürün adaylarını, kargoyu ve vergiyi doğrula." : "Supplier costs and retail listings differ. Verify product identity, shipping and taxes."}</P>
    {params.researchError ? <Alert text={tr ? "İçerik araştırması başlatılamadı; fiyat kaynakları ayrı araştırılıyor." : "Content research could not start; pricing is checked separately."}/> : null}
    {params.queue && params.queue !== "queued" ? <Alert text={tr ? "Araştırma kaydedildi ancak kuyruğa gönderilemedi; fiyat sonuçları ayrı araştırılıyor." : "Research saved but not queued; pricing is checked separately."}/> : null}
    <Card title={tr ? "CJ, eBay ve pazar fiyatları" : "CJ, eBay and market prices"}>
      {pricingError ? <Alert text={pricingError}/> : !board ? <Loading text={t.loading}/> : <>
        {board.search?.supplier_query === null ? <Alert text={tr ? "Ürün adı belirsiz veya çeviri gerekli; daha açık bir ürün adı yaz." : "Clarify the product name or its translation."}/> : null}
        {board.price_board?.sources.filter(s => ["cj","ebay","etsy"].includes(s.id)).map(s => <P key={s.id}>{s.name}: {states[s.status] ?? s.status}</P>)}
        {(board.price_board?.rows ?? []).map((row,i) => <View key={i} style={{gap:4}}>
          <P>{capitalise(row.title, locale)}</P><P small>{row.source} · {row.price ?? (row.price_low && row.price_high ? row.price_low + "–" + row.price_high : t.unknown)} {row.currency}</P>
          <P small>{tr ? "Kargo: " : "Shipping: "}{row.shipping ?? t.unknown} · {tr ? "Ürün + kargo: " : "Item + shipping: "}{row.delivered ?? t.unknown}</P>
          {safeUrl(row.url) ? <Button variant="secondary" title={tr ? "Kaynakta ürünü görüntüle" : "View product at source"} onPress={() => {void open(row.url);}}/> : null}
        </View>)}
      </>}
    </Card>
    <Card title={tr ? "YouTube ve ilgi araştırması" : "YouTube and interest research"}>
      {job ? <><P>{job.status}</P>{(job.result?.sources ?? []).map(s => <P key={s.source} small>{s.source}: {states[s.outcome] ?? s.outcome}</P>)}</> : <P muted>{tr ? "Araştırma durumu henüz alınamadı." : "Research status not yet available."}</P>}
      <P small muted>{tr ? "Şarkı ve klipler ürün kanıtı sayılmaz. Video örneği satış veya talep artışı kanıtı değildir." : "Music is not product evidence. Video samples do not prove sales or demand growth."}</P>
    </Card>
    <Card title={tr ? "Shopify mağaza araştırması" : "Shopify store research"}>
      {!catalogDone ? <Loading text={t.loading}/> : catalogError ? <Alert text={catalogError}/> : !catalog ? <P>{tr ? "Bu ürün grubu için incelenmiş mağaza kapsamı yok; Shopify'da ürün yok anlamına gelmez." : "No reviewed store coverage for this category; this does not prove absence from Shopify."}</P> : catalog.results.map(result => <View key={result.store}>
        <P small>{result.status === "ok" ? (tr ? "Eşleşen örnek ilanlar" : "Related sampled listings") : (tr ? "Bu mağaza örneğinde uygun sonuç alınamadı." : "No matching results from this store sample.")}</P>
        {result.rows.map((row,i) => <View key={i}><P>{capitalise(row.title, locale)} · {row.price ?? t.unknown} {row.currency ?? ""}</P>
          {safeUrl(row.url) ? <Button variant="secondary" title={tr ? "Mağazada görüntüle" : "View in store"} onPress={() => {void open(row.url);}}/> : null}</View>)}
      </View>)}
      <P small muted>{tr ? "En fazla üç incelenmiş mağazadan 50'şer katalog ürünü; tüm mağazaları kapsamaz." : "Up to 50 catalog products per store from three reviewed stores; not every Shopify store."}</P>
    </Card>
    {linkError ? <Alert text={tr ? "Kaynak bağlantısı açılamadı." : "Could not open source link."}/> : null}
    <Button variant="secondary" title={tr ? "Sonuçları yenile" : "Refresh results"} onPress={() => setTick(n => n + 1)}/>
  </View>;
}
