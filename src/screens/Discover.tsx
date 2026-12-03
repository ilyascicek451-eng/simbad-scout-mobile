import { capitalise } from "../capitalise";
import { Linked } from "../components/Linked";
import React, { useEffect, useState } from "react";
import { Image, Linking, Pressable, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { api, seg } from "../api";
import { COUNTRY_CODES, LOCAL_MARKET_COUNTRIES, POPULAR_COUNTRIES, countryListName, countryName, makeMoney, pctText, TEXT, type MoneyLine, type Reason } from "../discover-text";
import { ACT } from "../journey-text";
import { rivalsUrl, searchQueryFor, supplierUrl } from "../links";
import { Select } from "../components/Select";
import { loadPrefs, savePrefs } from "../prefs";
import type { Locale } from "../i18n";
import type { Org } from "../types";
import { Alert, Button, C, Card, H1, Loading, P } from "../ui";
import { useApi } from "../useApi";
import { preparePhoto } from "../photo";

/** Ürün Bul (web ile aynı akış): 3 dokunuş → ürün kartları → açıklamalı ayrıntı. Yazı yazmak gerekmez. */

type Item = {
  id: string; name: string; query: string; verdict: string; currency: string;
  profit: number | null; break_even_price: number | null; target_price: number | null;
  image: string | null; market_price: number | null; supply_cost: number | null;
  confidence: { sources: number; level: string }; money: MoneyLine[]; reasons: Reason[]; risks: Reason[];
  supply_title?: string; supply_title_original?: string; supply_title_translated?: boolean;
  signals: { market_listings: number | null }; listed_by_stores?: number; similar?: boolean; sub?: string | null; main?: string | null;
  brief?: Brief;
};
type Brief = { tone: "good" | "warn" | "bad" | "info"; answer: string; sections: { key: string; title: string; lines: string[] }[] };
type Pitch = { available: boolean; audience?: string; angle?: string; show?: string; avoid?: string };
type Factory = { available: boolean; reason?: string; count?: number; min_cny?: number | null; rate_cny_to_display?: number | null; checked?: boolean;
  offers: { title: string; url: string; image: string | null; price_cny: number; sold: string | null; repurchase: string | null;
    city: string | null; factory_checked: boolean }[] };
type Nav = (screen: string, params?: Record<string, string>) => void;
type Compare = { available: boolean; reason?: string; cheapest?: string | null; checked?: boolean;
  sites: { site: string; url: string; status: string; matched?: number; min?: number; median?: number; cheapest_title?: string; listings?: number | null }[] };
type Result = { items: Item[]; sources: string[]; fx_source: string; market_currency: string;
  display_currency: string; rate_market_to_display: number; pool?: { scanned: number } | null; preparing?: boolean;
  typed?: { text: string; query: string; translated: boolean } | null;
  found?: { kind: string; title: string | null; image: string | null; price: number | null; currency: string | null;
    site: string; read: string | null } | null;
  supply?: { options: { pid: string; name: string; image: string | null; price: number; listed: number; url: string }[]; found: number;
    cheapest: number | null } | null };

const TONE: Record<string, { bg: string; fg: string }> = {
  // one neutral look for every label: the label states a number, it is not a verdict (owner, 1 Dec)
  worth_testing: { bg: C.line, fg: C.ink }, thin: { bg: C.line, fg: C.ink },
  loss: { bg: C.line, fg: C.ink }, no_price: { bg: C.line, fg: C.ink }, no_supplier: { bg: C.line, fg: C.ink },
  pending: { bg: C.line, fg: C.ink }, supply_unknown: { bg: C.line, fg: C.ink },
};

/** Cihaz bölgesine göre para birimi (web'deki kuralın aynısı); Türkçe kullanan için TL. */
export function deviceCurrency(locale: Locale): "TRY" | "GBP" | "EUR" | "USD" {
  if (locale === "tr") return "TRY";
  let tag = "";
  try { tag = Intl.DateTimeFormat().resolvedOptions().locale ?? ""; } catch { /* Intl yoksa varsayılan */ }
  const region = (tag.split("-")[1] ?? "").toUpperCase();
  if (region === "TR") return "TRY";
  if (region === "GB") return "GBP";
  if (["DE", "FR", "NL", "IT", "ES", "AT", "BE", "IE", "PT", "FI"].includes(region)) return "EUR";
  return "USD";
}

// Ana alan → alt alanlar (sunucudaki catalog_pool.TREE ile aynı anahtarlar)
const SUBS: Record<string, string[]> = {
  home: ["lighting", "plants", "wall", "storage", "kitchen", "bath"], gift: ["desk", "projector", "boxes", "small"],
  islamic: ["prayer", "tasbih", "ramadan", "quran", "modest"], tech: ["phone", "charging", "audio", "watch", "computer"],
  pets: ["pet_toys", "feeding", "walking", "pet_care"], beauty: ["makeup", "hair", "nails", "skin"],
  kids: ["toys", "baby", "school"], sport: ["fitness", "camping", "cycling"], car: ["car_inside", "car_gadgets", "car_light"],
};
const SELECTED = C.pick;

/** Seçim kartı: dokunulan kart hemen altın rengine döner ve "✓ Seçildi" yazar; önceki seçim "✓ Şu an seçili". */

/** Yapılan seçimler: ✓ ile üstte; dokununca yalnız o seçim değişir. */
function Chosen({ title, edit, chips }: { title: string; edit: string; chips: [string, () => void][] }) {
  if (!chips.length) return null;
  return (
    <View style={{ borderRadius: 16, borderWidth: 1, borderColor: C.okline, backgroundColor: C.okbg, padding: 12, gap: 8 }}>
      <Text style={{ color: C.oktext, fontWeight: "700", fontSize: 14 }}>{title}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {chips.map(([label, onPress]) => (
          <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${label}, ${edit}`} onPress={onPress}
            style={({ pressed }) => ({ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 12, paddingRight: 4,
              borderRadius: 999, borderWidth: 2, borderColor: pressed ? C.gold : C.okline, backgroundColor: pressed ? SELECTED : C.bg })}>
            <Text style={{ color: C.oktext, fontWeight: "700" }}>✓</Text>
            <Text style={{ color: C.ink, fontSize: 14, fontWeight: "600" }}>{label}</Text>
            <View style={{ minHeight: 32, justifyContent: "center", borderRadius: 999, backgroundColor: C.gold, paddingHorizontal: 12 }}>
              <Text style={{ color: C.onGold, fontSize: 14, fontWeight: "700" }}>✎ {edit}</Text></View>
          </Pressable>))}
      </View>
    </View>
  );
}

function Figure({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, borderRadius: 12, padding: 8 }}>
      <Text style={{ color: C.muted, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: warn ? C.bad : C.ink, fontSize: 16, fontWeight: "700" }}>{value}</Text>
    </View>
  );
}

function Chip({ verdict, text }: { verdict: string; text: string }) {
  const tone = TONE[verdict] ?? TONE.no_price;
  return <View style={{ alignSelf: "flex-start", backgroundColor: tone.bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
    <Text style={{ color: tone.fg, fontSize: 13, fontWeight: "700" }}>{text}</Text></View>;
}

/** ``params``: Bugün, Listem ya da benzer ürün eyleminden gelen başlangıç seçimleri (ülke, bütçe, alan, ürün…). */
export function DiscoverScreen({ locale, org, nav, params = {}, setBack }: { locale: Locale; org: Org; nav?: Nav; params?: Record<string, string>;
  setBack?: (fn: (() => boolean) | null) => void }) {
  const T = TEXT[locale];
  const A = ACT[locale];
  const known = (v: string | undefined) => v && (COUNTRY_CODES as readonly string[]).includes(v) ? v : null;
  const [country, setCountry] = useState<string | null>(known(params.country));
  const [budget, setBudget] = useState<string | null>(params.budget ?? null);
  const [category, setCategory] = useState<string | null>(params.category ?? null);
  const [sub, setSub] = useState<string | null>(params.sub ?? null);
  const [item, setItem] = useState<string | null>(params.item ?? null);
  const [typed, setTyped] = useState<string | null>(params.q ?? null);    // kullanıcının yazıp araştırdığı ürün
  const [draft, setDraft] = useState("");
  const [label, setLabel] = useState<string | null>(params.label ?? null);   // fotoğraftan bulunan ürünün Türkçe adı
  const [link, setLink] = useState<string | null>(null);     // araştırılan ürün linki
  const [linkDraft, setLinkDraft] = useState("");
  const [mode, setMode] = useState<"text" | "link" | "photo">("text");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoProblem, setPhotoProblem] = useState<string | null>(null);
  const [go, setGo] = useState(params.go === "1");                        // "Araştırmayı başlat"a basıldı mı
  // Seçim kutularının taslağı: "Ürünleri bul"a basınca seçimler bunlardan alınır
  const [fCountry, setFCountry] = useState<string>(known(params.country) ?? known(params.was) ?? "GB");
  const [fBudget, setFBudget] = useState<string>(params.budget ?? "any");
  const [fCategory, setFCategory] = useState<string>(params.category ?? "any");
  const [fSub, setFSub] = useState<string>(params.sub ?? "all");
  const [priceDraft, setPriceDraft] = useState("");
  const [price, setPrice] = useState<string | null>(null);      // "Bu fiyata satarsam?" (seçili ürün için)
  const [adDraft, setAdDraft] = useState("");
  const [ad, setAd] = useState<string | null>(null);            // kendi reklam maliyeti (bir satış)
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveProblem, setSaveProblem] = useState(false);
  const [shops, setShops] = useState<{ item: string; data: Compare | null; status: number } | "loading" | null>(null);
  const [factory, setFactory] = useState<{ item: string; data: Factory | null; status: number } | "loading" | null>(null);
  useEffect(() => { if (!go) { if (country) setFCountry(country); if (budget) setFBudget(budget); if (category) setFCategory(category);
    if (sub) setFSub(sub); } }, [go, country, budget, category, sub]);
  const commit = () => { setCountry(fCountry); setBudget(fBudget); };
  // Sizi hatırlar: Ürün Bul boş açılınca son araştırmanın ülkesi ve bütçesi seçili gelir (üstte değiştirilebilir)
  useEffect(() => {
    if (Object.keys(params).length) return;
    void loadPrefs().then(p => { if (p.country) setCountry(c => c ?? p.country); if (p.budget) setBudget(b => b ?? p.budget); });
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (go && country && budget) void savePrefs({ country, budget }); }, [go, country, budget]);
  useEffect(() => { setPrice(null); setPriceDraft(""); setAd(null); setAdDraft(""); setSaveProblem(false); setFactory(null); setShops(null); }, [item]);
  // "‹ Geri" ve telefonun geri tuşu: ürün sayfası → sonuçlar → son seçim → bir önceki seçim → önceki ekran
  useEffect(() => {
    setBack?.(() => {
      if (item) { setItem(null); return true; }
      if (typed || link) { setTyped(null); setLabel(null); setLink(null); setGo(false); return true; }
      if (go) { setGo(false); return true; }
      return false;
    });
  });
  useEffect(() => () => setBack?.(null), [setBack]);
  const savedList = useApi<{ item_key: string; country: string }[]>(item ? `/v1/orgs/${seg(org.id)}/saved` : null);
  const display = deviceCurrency(locale);
  const own = typed || link;    // kullanıcının kendi ürünü (yazı, fotoğraf ya da link)
  const ready = go && country && budget && (own || (category && (category === "any" || sub)));
  const { result, reload } = useApi<Result>(ready ? `/v1/orgs/${seg(org.id)}/discover?` + new URLSearchParams({
    country: country!, budget: budget!, category: own ? "any" : category!, lang: locale, display,
    ...(typed ? { q: typed, ...(label ? { label } : {}) } : link ? { link } : {}),
    ...(!own && sub && sub !== "all" ? { sub } : {}), ...(price && item ? { price, item } : {}), ...(ad && item ? { ad, item } : {}) }).toString() : null);
  // Karar Özeti'nin "Kime ve nasıl anlatmalı?" kısmı: ücretsiz modelden, ürün açılınca bir kez
  const [pitch, setPitch] = useState<{ item: string; data: Pitch } | null>(null);
  useEffect(() => {
    if (!item || !result?.ok || !country) return;
    const c = result.data.items.find(i => i.id === item);
    if (!c?.brief || !["worth_testing", "thin", "no_price"].includes(c.verdict)) return;
    let live = true;
    void api<Pitch>(`/v1/orgs/${seg(org.id)}/discover/pitch?` + new URLSearchParams({ q: c.query.slice(0, 120), country, lang: locale }))
      .then(r => { if (live && r.ok && r.data.available) setPitch({ item, data: r.data }); });
    return () => { live = false; };
  }, [item, result, country, locale, org.id]);
  const clearOwn = () => { setTyped(null); setLabel(null); setLink(null); };
  const restart = () => { setCountry(null); setBudget(null); setCategory(null); setSub(null); setItem(null);
    clearOwn(); setGo(false); };
  const searchNow = () => { const t = draft.trim(); if (t.length < 2) return; setItem(null); clearOwn(); commit(); setTyped(t); setGo(true); };
  const linkNow = () => { const u = linkDraft.trim(); if (!/https?:\/\//i.test(u)) return; setItem(null); clearOwn(); commit(); setLink(u); setGo(true); };
  // Fotoğraf: kamera ya da galeri; 1280 px JPEG'e küçültülür, sunucuda saklanmaz
  const photoNow = async (camera: boolean) => {
    setPhotoProblem(null);
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { setPhotoProblem(T.photoError.ai_failed); return; }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1, allowsEditing: false };
    const shot = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    const asset = shot.canceled ? null : shot.assets[0];
    if (!asset) return;
    setPhotoBusy(true);
    const image = await preparePhoto(asset, async (uri, actions, options) => {
      const result = await manipulateAsync(uri, actions, { ...options, format: SaveFormat.JPEG });
      return { base64: result.base64 };
    });
    if (!image) { setPhotoBusy(false); setPhotoProblem(T.photoTooBig); return; }
    const res = await api<{ query: string | null; name: string | null; reason?: string }>(`/v1/orgs/${seg(org.id)}/discover/photo`,
      { method: "POST", body: { image_b64: image, mime: "image/jpeg" } });
    setPhotoBusy(false);
    if (res.ok && res.data.query) { setItem(null); clearOwn(); commit(); setTyped(res.data.query); setLabel(res.data.name); setGo(true); }
    else setPhotoProblem(T.photoError[res.ok ? res.data.reason ?? "ai_failed" : String(res.status)] ?? T.photoError.ai_failed);
  };
  const inputStyle = { minHeight: 48, borderRadius: 12, borderWidth: 2, borderColor: C.line, backgroundColor: C.bg, color: C.ink,
    paddingHorizontal: 12, fontSize: 16 } as const;
  const searchBox = (
    <View style={{ gap: 10, borderRadius: 16, borderWidth: 2, borderColor: C.gold, backgroundColor: C.panel, padding: 14 }}>
      <Text style={{ color: C.ink, fontSize: 17, fontWeight: "700" }}>{T.findTitle}</Text>
      <View accessibilityRole="tablist" style={{ flexDirection: "row", gap: 8 }}>
        {([["text", T.tabText], ["link", T.tabLink], ["photo", T.tabPhoto]] as const).map(([k, l]) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: mode === k }} onPress={() => setMode(k)}
            style={{ flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 12, borderWidth: 2,
              borderColor: mode === k ? C.gold : C.line, backgroundColor: mode === k ? C.gold : C.bg }}>
            <Text style={{ color: mode === k ? C.onGold : C.ink, fontWeight: "700", fontSize: 14 }}>{l}</Text></Pressable>))}
      </View>
      {mode === "text" ? <>
        <P small muted>{T.searchHelp}</P>
        <TextInput accessibilityLabel={T.tabText} value={draft} onChangeText={setDraft} placeholder={T.searchPlaceholder}
          placeholderTextColor={C.muted} returnKeyType="search" onSubmitEditing={searchNow} maxLength={80} style={inputStyle} />
        <Button title={`🔍 ${T.searchGo}`} onPress={searchNow} disabled={draft.trim().length < 2} />
      </> : mode === "link" ? <>
        <P small muted>{T.linkHelp}</P>
        <TextInput accessibilityLabel={T.tabLink} value={linkDraft} onChangeText={setLinkDraft} placeholder={T.linkPlaceholder}
          placeholderTextColor={C.muted} keyboardType="url" autoCapitalize="none" autoCorrect={false} returnKeyType="search"
          onSubmitEditing={linkNow} maxLength={600} style={inputStyle} />
        <Button title={`🔗 ${T.linkGo}`} onPress={linkNow} disabled={!/https?:\/\//i.test(linkDraft.trim())} />
      </> : <>
        <P small muted>{T.photoHelp}</P>
        {photoBusy ? <Loading text={T.photoReading} /> : <>
          <Button title={`📷 ${locale === "tr" ? "Fotoğraf çek" : "Take photo"}`} onPress={() => void photoNow(true)} />
          <Button variant="secondary" title={`🖼️ ${locale === "tr" ? "Galeriden seç" : "Choose from gallery"}`} onPress={() => void photoNow(false)} />
        </>}
        {photoProblem ? <Alert text={`📷 ${photoProblem}`} /> : null}
      </>}
    </View>);
  const subLabel = (v: string) => v === "all" ? T.allSubs[0] : T.subs[v]?.[0] ?? v;
  const chips: [string, () => void][] = [];
  if (country) chips.push([countryName(locale, country), () => { setGo(false); setItem(null); }]);
  if (budget) chips.push([T.budgetLabel[budget] ?? budget, () => { setGo(false); setItem(null); }]);
  if (category && !own) chips.push([T.categoryLabel[category] ?? category, () => { setGo(false); setItem(null); }]);
  if (sub && !own) chips.push([subLabel(sub), () => { setGo(false); setItem(null); }]);
  if (typed) chips.push([`${label ? "📷" : "🔎"} “${label ?? typed}”`, () => { clearOwn(); setGo(false); setItem(null); }]);
  else if (link) chips.push([`🔗 ${(link.match(/https?:\/\/[^\s]+/i)?.[0] ?? link).replace(/^https?:\/\/(www\.)?/, "").split("/")[0]}`, () => { clearOwn(); setGo(false); setItem(null); }]);
  const chosen = <Chosen title={T.chosen} edit={T.edit} chips={chips} />;
  // Seçimler tek ekranda: ülke, bütçe, alan ve alt alan birer kutu (dokununca liste açılır); altında kendi ürününüz
  if (!go || !country || !budget || (!own && !category)) {
    const every = [...COUNTRY_CODES].map(c => ({ value: c, label: countryListName(locale, c), group: T.formAll }))
      .sort((a, b) => a.label.localeCompare(b.label, locale));
    const countryOpts = [...POPULAR_COUNTRIES.map(c => ({ value: c, label: countryListName(locale, c), group: T.formPopular })), ...every];
    const subOpts = fCategory !== "any" ? [{ value: "all", label: T.allSubs[0] }, ...(SUBS[fCategory] ?? []).map(v => ({ value: v, label: T.subs[v][0] }))] : [];
    const close = locale === "tr" ? "Kapat" : "Close";
    return (
      <View style={{ gap: 12 }}>
        <H1>{T.formTitle}</H1>
        <View style={{ gap: 12, borderRadius: 16, borderWidth: 2, borderColor: C.gold, backgroundColor: C.panel, padding: 14 }}>
          <P small muted>{T.formHelp}</P>
          <Select label={T.formCountry} value={fCountry} options={countryOpts} onChange={setFCountry} searchPlaceholder={T.formSearch} closeText={close} />
          <Select label={T.formBudget} value={fBudget} options={T.budgets.map(([v, l]) => ({ value: v, label: l }))} onChange={setFBudget} closeText={close} />
          <Select label={T.formCategory} value={fCategory} options={T.categories.map(([v, l]) => ({ value: v, label: l }))}
            onChange={v => { setFCategory(v); setFSub("all"); }} closeText={close} />
          {subOpts.length ? <Select label={T.formSub} value={fSub} options={subOpts} onChange={setFSub} closeText={close} /> : null}
          <Button title={`🔍 ${T.formGo}`} onPress={() => { setItem(null); clearOwn(); commit(); setCategory(fCategory);
            setSub(fCategory === "any" ? null : fSub); setGo(true); }} />
        </View>
        <Text style={{ color: C.muted, textAlign: "center", fontWeight: "600" }}>— {T.formOr} —</Text>
        {searchBox}
      </View>);
  }
  if (!result) return <View style={{ gap: 12 }}>{chosen}<Loading text={locale === "tr" ? "Seçiminiz alındı ✓ Ürünlere bakılıyor… (en fazla bir dakika)" : "Got it ✓ Checking products… (up to a minute)"} /></View>;
  if (!result.ok && result.status === 422 && link) return <View style={{ gap: 12 }}>{chosen}<H1>{T.linkRefused}</H1>
    <P muted>{T.linkRefusedHelp}</P>{searchBox}</View>;
  if (!result.ok) return <View style={{ gap: 12 }}>{chosen}<H1>{T.down}</H1><P muted>{T.downHelp}</P>
    <Button title={locale === "tr" ? "Tekrar dene" : "Try again"} onPress={reload} /><Button variant="secondary" title={T.change} onPress={restart} /></View>;
  const data = result.data;
  if (data.sources.length === 0) return <View style={{ gap: 12 }}><H1>{T.noSources}</H1><P muted><Linked text={T.noSourcesHelp} nav={nav} /></P>
    <Button variant="secondary" title={T.change} onPress={restart} /></View>;
  const subTabs = !own && category && category !== "any" ? (
    <View style={{ gap: 6 }}><P small muted>{T.subTabs}</P>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{["all", ...(SUBS[category] ?? [])].map(v => {
        const on = (sub ?? "all") === v;
        return <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { setItem(null); setSub(v); }}
          style={({ pressed }) => ({ minHeight: 40, justifyContent: "center", paddingHorizontal: 14, borderRadius: 999, borderWidth: 2,
            borderColor: on || pressed ? C.gold : C.line, backgroundColor: on || pressed ? SELECTED : C.panel })}>
          <Text style={{ color: on ? C.gold : C.ink, fontWeight: "600" }}>{on ? "✓ " : ""}{subLabel(v)}</Text></Pressable>; })}</View>
    </View>) : null;
  if (data.preparing) return <View style={{ gap: 12 }}>{chosen}{subTabs}
    <Card title={`⏳ ${T.preparing}`}><P muted>{T.preparingHelp}</P></Card>
    <Button title={T.refresh} onPress={reload} /></View>;

  const M = makeMoney(locale, data.display_currency, data.rate_market_to_display, data.market_currency);
  const cname = countryName(locale, country);
  const fx = data.display_currency === data.market_currency ? data.fx_source
    : `1 ${data.market_currency} = ${data.rate_market_to_display.toFixed(2)} ${data.display_currency} (${data.fx_source})`;
  const nameOf = (i: Item) => capitalise(locale === "tr" ? i.name : i.query, locale);
  const summary = (i: Item) => T.summary(i.verdict, M.main(i.profit), M.main(i.break_even_price));
  const cur = item ? data.items.find(i => i.id === item) : undefined;
  const source = label ? "photo" : link ? "link" : typed ? "typed" : "area";
  const isSaved = Boolean(cur && (savedIds.includes(cur.id)
    || (savedList.result?.ok && savedList.result.data.some(x => x.item_key === cur.id && x.country === country))));
  const save = async () => {
    if (!cur || saving) return;
    setSaving(true); setSaveProblem(false);
    const r = await api(`/v1/orgs/${seg(org.id)}/saved`, { method: "POST", body: { country, source,
      item: { ...cur, main: cur.main ?? category ?? null, sub: cur.sub ?? (sub && sub !== "all" ? sub : null) } } });
    setSaving(false);
    if (r.ok) setSavedIds(ids => [...ids, cur.id]); else setSaveProblem(true);
  };
  // Sonuç sayfasında (yazılan / link / fotoğraf ürünü) 1688: ürün sayfasındakiyle aynı kutu, "results" anahtarıyla
  const lookFactoryFor = async (query: string, want: string) => {
    setFactory("loading");
    const r = await api<Factory>(`/v1/orgs/${seg(org.id)}/discover/factory?` + new URLSearchParams({ q: query.slice(0, 80), display: data.display_currency,
      lang: locale, want: want.slice(0, 200) }));
    setFactory({ item: "results", data: r.ok ? r.data : null, status: r.status });
  };
  const lookFactory = async () => {
    if (!cur) return;
    setFactory("loading");
    const r = await api<Factory>(`/v1/orgs/${seg(org.id)}/discover/factory?` + new URLSearchParams({ q: cur.query, display: data.display_currency, lang: locale,
      want: [cur.supply_title_original ?? cur.supply_title, nameOf(cur)].filter(Boolean).join(" / ").slice(0, 200) }));
    setFactory({ item: cur.id, data: r.ok ? r.data : null, status: r.status });
  };
  const lookShops = async () => {
    if (!cur || !country) return;
    setShops("loading");
    const main = cur.main ?? category;
    const r = await api<Compare>(`/v1/orgs/${seg(org.id)}/discover/compare?` + new URLSearchParams({ q: cur.name.slice(0, 80), country,
      display: data.display_currency, ...(main && main !== "any" ? { main } : {}),
      want: [cur.supply_title_original ?? cur.supply_title, cur.name].filter(Boolean).join(" / ").slice(0, 200) }));
    setShops({ item: cur.id, data: r.ok ? r.data : null, status: r.status });
  };
  const sh = shops && shops !== "loading" && cur && shops.item === cur.id ? shops : null;
  const nf = (cur: string) => new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-GB", { style: "currency", currency: cur,
    maximumFractionDigits: cur === "TRY" ? 0 : 2 });
  const cny = (v: number) => nf("CNY").format(v);
  const f = factory && factory !== "loading" && cur && factory.item === cur.id ? factory : null;
  const cnyLocal = (v: number) => f?.data?.rate_cny_to_display ? nf(data.display_currency).format(v * f.data.rate_cny_to_display) : "";
  const saveButton = cur ? (isSaved
    ? <Pressable accessibilityRole="button" onPress={() => nav?.("list")} style={{ minHeight: 56, alignItems: "center", justifyContent: "center",
        borderRadius: 16, borderWidth: 2, borderColor: C.okline, backgroundColor: C.okbg }}>
        <Text style={{ color: C.oktext, fontSize: 17, fontWeight: "800" }}>{A.saved} ›</Text></Pressable>
    : <Pressable accessibilityRole="button" accessibilityLabel={A.save} disabled={saving} onPress={() => void save()}
        style={({ pressed }) => ({ minHeight: 56, alignItems: "center", justifyContent: "center", borderRadius: 16, backgroundColor: C.gold,
          opacity: pressed || saving ? 0.8 : 1 })}>
        <Text style={{ color: C.onGold, fontSize: 18, fontWeight: "800" }}>{saving ? A.saving : A.save}</Text></Pressable>) : null;

  if (cur) return (
    <View style={{ gap: 12 }}>
      <Button variant="secondary" title={T.back} onPress={() => setItem(null)} />
      <H1>{nameOf(cur)}</H1>
      <Chip verdict={cur.verdict} text={T.verdict[cur.verdict]} />
      {cur.brief ? <View style={{ gap: 10, borderRadius: 16, borderWidth: 2, padding: 14,
          borderColor: { good: C.okline, warn: C.gold, bad: C.bad, info: C.line }[cur.brief.tone],
          backgroundColor: cur.brief.tone === "good" ? C.okbg : C.panel }}>
        <Text accessibilityRole="header" style={{ color: C.muted, fontSize: 13, fontWeight: "800" }}>🧭 {T.briefTitle.toLocaleUpperCase(locale)}</Text>
        <Text style={{ color: C.ink, fontSize: 18, fontWeight: "800" }}>{cur.brief.answer}</Text>
        {cur.brief.sections.map(x => <View key={x.key} style={{ gap: 4 }}>
          <Text style={{ color: C.ink, fontSize: 16, fontWeight: "800" }}>{x.title}</Text>
          {x.lines.map((l, n) => <Text key={n} style={{ color: C.ink, fontSize: 14 }}>• {l}</Text>)}
        </View>)}
        {pitch && pitch.item === cur.id ? <View style={{ gap: 4 }}>
          <Text style={{ color: C.ink, fontSize: 16, fontWeight: "800" }}>{T.pitchTitle}</Text>
          {(["audience", "angle", "show", "avoid"] as const).map(k => <Text key={k} style={{ color: C.ink, fontSize: 14 }}>
            <Text style={{ fontWeight: "800" }}>{T.pitchLabels[k]}: </Text>{pitch.data[k]}</Text>)}
          <Text style={{ color: C.muted, fontSize: 12 }}>{T.pitchNote}</Text>
        </View> : null}
      </View> : <P>{summary(cur)}</P>}
      <View style={{ gap: 8, borderRadius: 16, borderWidth: 2, borderColor: cur.verdict === "no_price" ? C.gold : C.line, backgroundColor: C.panel, padding: 14 }}>
        <Text style={{ color: C.ink, fontSize: 17, fontWeight: "700" }}>🧮 {T.priceTitle}</Text>
        <P small muted>{cur.verdict === "no_price" ? T.priceNoMarket : T.priceHelp}</P>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <TextInput accessibilityLabel={T.priceIn(data.market_currency)} value={priceDraft} onChangeText={setPriceDraft} keyboardType="decimal-pad"
            placeholder={cur.market_price ? String(Math.round(cur.market_price * 100) / 100) : T.priceIn(data.market_currency)}
            placeholderTextColor={C.muted} style={[inputStyle, { flex: 1 }]} maxLength={12} />
          <Text style={{ color: C.muted, fontWeight: "700" }}>{data.market_currency}</Text>
        </View>
        <Text style={{ color: C.ink, fontWeight: "700" }}>📣 {T.adIn}</Text>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <TextInput accessibilityLabel={T.adIn} value={adDraft} onChangeText={setAdDraft} keyboardType="decimal-pad" maxLength={12}
            placeholder={(() => { const a = cur.money.find(m => m.key === "ads"); return a ? String(Math.round(-a.value * 100) / 100) : ""; })()}
            placeholderTextColor={C.muted} style={[inputStyle, { flex: 1 }]} />
          <Text style={{ color: C.muted, fontWeight: "700" }}>{data.market_currency}</Text>
        </View>
        <P small muted>{T.adHelp}</P>
        <Button title={T.priceGo} disabled={!(Number(priceDraft.replace(",", ".")) > 0) && !(Number(adDraft.replace(",", ".")) >= 0 && adDraft.trim() !== "")}
          onPress={() => {
            const pv = Number(priceDraft.replace(",", ".")), av = Number(adDraft.replace(",", "."));
            if (pv > 0) setPrice(String(pv));
            setAd(adDraft.trim() !== "" && av >= 0 ? String(av) : null);
          }} />
      </View>
      {saveButton}
      {isSaved && savedIds.includes(cur.id) ? <Text style={{ color: C.oktext }}><Linked text={A.savedNote} nav={nav} /></Text> : null}
      {saveProblem ? <Alert text={T.saveError} /> : null}
      {cur.image ? <Image source={{ uri: cur.image }} accessibilityIgnoresInvertColors resizeMode="contain"
        style={{ width: "100%", height: 240, borderRadius: 16, backgroundColor: "#fff" }} /> : null}
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Figure label={T.kpiPrice} value={M.main(cur.market_price)} />
        <Figure label={T.kpiCost} value={M.main(cur.supply_cost)} />
        <Figure label={T.kpiKeep} value={M.main(cur.profit)} warn={(cur.profit ?? 0) < 0} />
      </View>
      <P small muted>{T.confidence[cur.confidence.level]} · {T.confidenceHelp(cur.confidence.sources)}</P>
      {cur.target_price !== null ? <Card title={T.target(M.both(cur.target_price))}><P small muted>{T.targetHelp}</P></Card> : null}
      {cur.supply_title ? <P small muted>{T.supplierProduct} {cur.supply_title}{cur.supply_title_translated ? `\n${T.original} ${cur.supply_title_original}` : ""}</P> : null}
      {cur.money.length > 0 ? <Card title={T.h1}>
        {cur.money.map(m => { const [l, e] = T.money(m, cname); return (
          <View key={m.key} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}><P>{l}</P><P>{M.both(m.value)}</P></View>
            <P small muted>{e}</P></View>); })}
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
          <Text style={{ color: C.gold, fontSize: 17, fontWeight: "700" }}>{T.youKeep}</Text>
          <Text style={{ color: C.gold, fontSize: 17, fontWeight: "700" }}>{M.both(cur.profit)}</Text></View>
        {cur.break_even_price !== null ? <P small muted>{T.breakEven} {M.both(cur.break_even_price)}</P> : null}
      </Card> : null}
      <Card title={T.h2}>{cur.reasons.map((r, n) => <P key={n}>• {T.reason(r, M.main, cname)}</P>)}</Card>
      {cur.risks.length ? <Card title={T.h3}>{cur.risks.map((r, n) => <P key={n} muted>• {T.risk(r, M.main)}</P>)}</Card> : null}
      {country && LOCAL_MARKET_COUNTRIES.has(country) ? <View style={{ gap: 10, borderRadius: 16, borderWidth: 2, borderColor: C.line, backgroundColor: C.panel, padding: 14 }}>
        <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 18, fontWeight: "800" }}>🛒 {T.compareTitle}</Text>
        <P small muted>{T.compareHelp}</P>
        {shops === "loading" ? <Loading text="…" />
          : !sh ? <Button variant="secondary" title={`🔎 ${T.compareCta}`} onPress={() => void lookShops()} />
          : !sh.data || !sh.data.available ? <Alert text={T.compareOff[sh.data ? sh.data.reason ?? "unavailable" : String(sh.status)] ?? T.compareOff.unavailable} />
          : !sh.data.sites.some(x => x.status === "ok") ? <P muted>{T.compareNone}</P> : <>
            {sh.data.cheapest ? <Text style={{ color: C.oktext, backgroundColor: C.okbg, borderColor: C.okline, borderWidth: 2, borderRadius: 12, padding: 10, fontWeight: "800" }}>
              ✓ {T.compareCheapest(sh.data.cheapest, M.main(sh.data.sites.find(x => x.site === sh.data!.cheapest)?.min ?? null))}</Text> : null}
            {sh.data.sites.map(x => (
              <Pressable key={x.site} accessibilityRole="link" onPress={() => void Linking.openURL(x.url)}
                style={{ flexDirection: "row", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: C.line }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: C.ink, fontWeight: "800" }}>{x.site === sh.data!.cheapest ? "🏆 " : ""}{x.site}</Text>
                  {x.status === "ok" ? <>
                    <Text style={{ color: C.ink }}>{T.compareMin}: <Text style={{ color: C.gold, fontWeight: "800" }}>{M.main(x.min ?? null)}</Text> · {T.compareMedian}: {M.main(x.median ?? null)}</Text>
                    <Text style={{ color: C.muted, fontSize: 12 }}>{[x.matched ? T.compareMatched(x.matched) : null, x.listings ? T.compareListings(x.listings) : null].filter(Boolean).join(" · ")}</Text>
                    {x.cheapest_title ? <Text numberOfLines={1} style={{ color: C.muted, fontSize: 12 }}>{x.cheapest_title}</Text> : null}
                  </> : <Text style={{ color: C.muted }}>{T.compareStatus[x.status] ?? x.status}</Text>}
                </View>
                <Text style={{ color: C.gold, alignSelf: "center" }}>↗</Text>
              </Pressable>))}
            {sh.data.checked === false ? <Text style={{ color: C.warn, fontSize: 12 }}>{T.compareUnchecked}</Text> : null}
            <P small muted>{T.compareNote}</P>
          </>}
      </View> : null}
      <View style={{ gap: 10, borderRadius: 16, borderWidth: 2, borderColor: C.line, backgroundColor: C.panel, padding: 14 }}>
        <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 18, fontWeight: "800" }}>🏭 {T.factoryTitle}</Text>
        <P small muted>{T.factoryHelp}</P>
        {factory === "loading" ? <Loading text="…" />
          : !f ? <Button variant="secondary" title={`🔎 ${T.factoryCta}`} onPress={() => void lookFactory()} />
          : !f.data || !f.data.available ? <Alert text={T.factoryOff[f.data ? f.data.reason ?? "unavailable" : String(f.status)] ?? T.factoryOff.unavailable} />
          : !f.data.count ? <P muted>{T.factoryNone}</P> : <>
            <P>{T.factoryFrom(cny(f.data.min_cny!), cnyLocal(f.data.min_cny!))}</P>
            {f.data.offers.slice(0, 4).map(o => (
              <Pressable key={o.url} accessibilityRole="link" onPress={() => void Linking.openURL(o.url)}
                style={{ flexDirection: "row", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: C.line }}>
                {o.image ? <Image source={{ uri: o.image }} style={{ width: 60, height: 60, borderRadius: 8, backgroundColor: "#fff" }} /> : null}
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.gold, fontWeight: "800" }}>{cny(o.price_cny)} <Text style={{ color: C.muted, fontWeight: "400" }}>≈ {cnyLocal(o.price_cny)}</Text></Text>
                  <Text numberOfLines={2} style={{ color: C.ink, fontSize: 14 }}>{capitalise(o.title, locale)}</Text>
                  <Text style={{ color: C.muted, fontSize: 12 }}>{[o.sold && T.factorySold(o.sold), o.repurchase && T.factoryRepeat(o.repurchase), o.city,
                    o.factory_checked && T.factoryChecked].filter(Boolean).join(" · ")}</Text>
                </View>
                <Text style={{ color: C.gold, alignSelf: "center" }}>↗</Text>
              </Pressable>))}
            {f.data.checked === false ? <Text style={{ color: C.warn, fontSize: 12 }}>{T.factoryUnchecked}</Text> : null}
            <P small muted>{T.factoryNote}</P>
          </>}
      </View>
      <View style={{ gap: 10, borderRadius: 16, borderWidth: 2, borderColor: C.okline, backgroundColor: C.okbg, padding: 14 }}>
        <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 18, fontWeight: "800" }}>🧭 {A.title}</Text>
        <P small muted>{T.nextText}</P>
        {saveButton}
        {([
          [A.supplier, A.supplierHint, () => void Linking.openURL(supplierUrl(cur.id, cur.query)), true],
          [A.rivals, A.rivalsHint, () => void Linking.openURL(rivalsUrl(country, searchQueryFor(country, cur.name, cur.query))), true],
          [A.similar, A.similarHint, () => { const n = nameOf(cur); clearOwn(); setItem(null); setTyped(cur.query); setLabel(n); }, false],
          [A.deep, A.deepHint, () => nav?.("search", { query: cur.query.slice(0, 80), country }), false],
          [A.sample, A.sampleHint, () => nav?.("assistant", { ask: A.sampleAsk(nameOf(cur)) }), false],
          [A.store, A.storeHint, () => nav?.("store", { product: nameOf(cur), country }), false],
          [A.ask, A.askHint, () => nav?.("assistant", { ask: A.productAsk(nameOf(cur), cname, M.main(cur.market_price), M.main(cur.supply_cost), M.main(cur.profit)) }), false],
        ] as [string, string, () => void, boolean][]).filter(([, , , ext], n) => ext || nav || n === 2).map(([l, h, act, ext]) => (
          <Pressable key={l} accessibilityRole={ext ? "link" : "button"} onPress={act}
            style={({ pressed }) => ({ gap: 2, padding: 12, borderRadius: 14, borderWidth: 2, borderColor: pressed ? C.gold : C.line,
              backgroundColor: pressed ? SELECTED : C.panel })}>
            <Text style={{ color: C.ink, fontWeight: "700" }}>{l} <Text style={{ color: C.gold }}>{ext ? "↗" : "›"}</Text></Text>
            <Text style={{ color: C.muted, fontSize: 13 }}>{h}</Text>
          </Pressable>))}
      </View>
      <P small muted>{T.note(fx)}</P>
    </View>);

  return (
    <View style={{ gap: 12 }}>
      {chosen}
      {data.found ? <View style={{ flexDirection: "row", gap: 10, borderRadius: 16, borderWidth: 2, borderColor: C.line, backgroundColor: C.panel, padding: 10 }}>
        {data.found.image ? <Image source={{ uri: data.found.image }} style={{ width: 72, height: 72, borderRadius: 12, backgroundColor: "#fff" }} /> : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: C.ink, fontWeight: "700" }}>🔗 {T.linkFound(data.found.site)}</Text>
          <Text style={{ color: C.ink }}>{data.found.title ?? T.linkUnread}</Text>
          {data.found.price !== null && data.found.currency ? <Text style={{ color: C.muted }}>{T.linkPrice(new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-GB", { style: "currency", currency: data.found.currency }).format(data.found.price))}</Text> : null}
          {data.found.read === "url" || data.found.read === "shared" || data.found.read === "reader" ? <Text style={{ color: C.muted, fontSize: 12 }}>
            {data.found.read === "url" ? T.linkFromUrl : data.found.read === "shared" ? T.linkFromShare : T.linkFromReader}</Text> : null}
        </View></View> : null}
      {label ? <Text style={{ color: C.oktext, fontWeight: "700" }}>📷 {T.photoFound}</Text> : null}
      {data.found && !data.found.title ? <><H1>{T.linkUnread}</H1><P muted>{T.linkUnreadHelp}</P>{searchBox}</>
        : data.typed ? <><H1>{T.typedTitle(data.typed.text)}</H1><P muted>{T.typedQuery(data.typed.query, data.typed.translated)}</P></>
        : <H1>{T.looked(sub && sub !== "all" ? subLabel(sub) : T.categoryLabel[category ?? "any"] ?? category, data.pool?.scanned ?? data.items.length)}</H1>}
      {data.typed ? <View style={{ gap: 10, borderRadius: 16, borderWidth: 2, borderColor: C.gold, backgroundColor: C.panel, padding: 14 }}>
        <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 18, fontWeight: "800" }}>🏭 {T.supplyTitle}</Text>
        {data.supply && data.supply.options.length ? <>
          <P small muted>{T.supplyHelp(data.supply.found)}</P>
          {data.supply.options.map((o, n) => (
            <Pressable key={o.pid} accessibilityRole="link" onPress={() => void Linking.openURL(o.url)}
              style={{ flexDirection: "row", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: C.line }}>
              {o.image ? <Image source={{ uri: o.image }} style={{ width: 60, height: 60, borderRadius: 8, backgroundColor: "#fff" }} /> : null}
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.gold, fontWeight: "800" }}>{n === 0 ? "🏆 " : ""}{M.main(o.price)}</Text>
                <Text numberOfLines={2} style={{ color: C.ink, fontSize: 14 }}>{capitalise(o.name, locale)}</Text>
              </View>
              <Text style={{ color: C.gold, alignSelf: "center" }}>↗</Text>
            </Pressable>))}
        </> : <P muted>{T.supplyNone}</P>}
        <Text style={{ color: C.ink, fontSize: 16, fontWeight: "800" }}>{T.factoryTitle}</Text>
        {factory === "loading" ? <Loading text="…" />
          : !(factory && factory.item === "results") ? <Button variant="secondary" title={`🔎 ${T.supplyCta}`}
              onPress={() => void lookFactoryFor(data.typed!.query, data.found?.title ?? data.typed!.text)} />
          : !factory.data || !factory.data.available ? <Alert text={T.factoryOff[factory.data ? factory.data.reason ?? "unavailable" : String(factory.status)] ?? T.factoryOff.unavailable} />
          : !factory.data.count ? <P muted>{T.factoryNone}</P> : <>
            {factory.data.offers.slice(0, 4).map(o => (
              <Pressable key={o.url} accessibilityRole="link" onPress={() => void Linking.openURL(o.url)}
                style={{ flexDirection: "row", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: C.line }}>
                {o.image ? <Image source={{ uri: o.image }} style={{ width: 60, height: 60, borderRadius: 8, backgroundColor: "#fff" }} /> : null}
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.gold, fontWeight: "800" }}>¥{o.price_cny}{factory.data!.rate_cny_to_display ? ` ≈ ${new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-GB", { style: "currency", currency: data.display_currency, maximumFractionDigits: data.display_currency === "TRY" ? 0 : 2 }).format(o.price_cny * factory.data!.rate_cny_to_display)}` : ""}</Text>
                  <Text numberOfLines={2} style={{ color: C.ink, fontSize: 14 }}>{capitalise(o.title, locale)}</Text>
                </View>
                <Text style={{ color: C.gold, alignSelf: "center" }}>↗</Text>
              </Pressable>))}
            <P small muted>{T.factoryNote}</P></>}
      </View> : null}
      {data.found && !data.found.title ? null : <>
      {data.pool ? <P muted>{T.poolHelp(data.pool.scanned, data.items.length)}</P> : null}
      <P muted>{T.resultsHelp}</P>
      {subTabs}
      {data.items.length === 0 ? <Card title={T.empty}><P muted>{T.emptyHelp}</P></Card> : null}
      {data.items.map((i, n) => (<React.Fragment key={i.id}>
        {i.similar && !data.items[n - 1]?.similar ? <H1>{T.similarTitle}</H1> : null}
        <Pressable accessibilityRole="button" accessibilityLabel={`${nameOf(i)}, ${T.verdict[i.verdict]}`}
          onPress={() => setItem(i.id)}
          style={({ pressed }) => ({ gap: 10, padding: 14, borderRadius: 16, borderWidth: 2, borderColor: pressed ? C.gold : C.line,
            backgroundColor: pressed ? SELECTED : C.panel })}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            {i.image ? <Image source={{ uri: i.image }} style={{ width: 72, height: 72, borderRadius: 12, backgroundColor: "#fff" }} />
              : <View style={{ width: 72, height: 72, borderRadius: 12, borderWidth: 1, borderColor: C.line, borderStyle: "dashed",
                  alignItems: "center", justifyContent: "center" }}><Text style={{ color: C.muted, fontSize: 11 }}>{T.noPhoto}</Text></View>}
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: C.ink, fontSize: 17, fontWeight: "700" }}>{nameOf(i)}</Text>
              <Chip verdict={i.verdict} text={T.verdict[i.verdict]} />
              <Text style={{ color: C.muted, fontSize: 12 }}>{T.confidence[i.confidence.level]}</Text>
            </View>
          </View>
          <Text style={{ color: C.muted, fontSize: 14 }}>{summary(i)}</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Figure label={T.kpiPrice} value={M.main(i.market_price)} />
            <Figure label={T.kpiCost} value={M.main(i.supply_cost)} />
            <Figure label={T.kpiKeep} value={M.main(i.profit)} warn={(i.profit ?? 0) < 0} />
          </View>
          {i.market_price && i.supply_cost ? <Text style={{ color: C.muted, fontSize: 12 }}>{T.costShare(pctText(locale, i.supply_cost / i.market_price))}</Text> : null}
          {i.listed_by_stores ? <Text style={{ color: C.muted, fontSize: 12 }}>{T.stores(i.listed_by_stores)}</Text> : null}
          <Text style={{ color: C.gold, fontWeight: "600" }}>{T.why}</Text>
        </Pressable></React.Fragment>))}
      {searchBox}</>}
      <Button variant="secondary" title={T.change} onPress={restart} />
      <P small muted>{T.note(fx)}</P>
    </View>);
}
