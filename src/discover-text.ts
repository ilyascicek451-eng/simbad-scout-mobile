// Ürün Bul metinleri: sunucu dilden bağımsız kod + sayı gönderir; burada kullanıcının dilinde yazılır ve tutarlar
// kullanıcının para birimine çevrilir (ECB kuru sunucudan gelir). Yeni dil = aynı anahtarlarla yeni sözlük.
import { base, intlTag, type Locale as FullLocale, type TextLocale as Locale } from "./i18n.ts";
import { DISCOVER_EXTRA } from "./locales/discover.ts";
// Web ile aynı metinler (apps/web/lib/discover-text.ts); iki uygulama aynı şeyi söyler.

export type Reason = { code: string; [k: string]: unknown };
export type MoneyLine = { key: string; value: number; [k: string]: unknown };

const COUNTRY: Record<Locale, Record<string, string>> = {
  tr: { GB: "İngiltere", DE: "Almanya", US: "ABD" },
  en: { GB: "the UK", DE: "Germany", US: "the US" },
};

export function makeMoney(locale: FullLocale, display: string, rate: number, market: string) {
  const tag = intlTag(locale);
  const fmt = (v: number, cur: string) => new Intl.NumberFormat(tag, { style: "currency", currency: cur, maximumFractionDigits: cur === "TRY" ? 0 : 2 }).format(v);
  /** Kullanıcının parasıyla; satılan ülkenin parası farklıysa küçük harfle yanında. */
  const both = (v: number | null) => v === null ? "—" : display === market ? fmt(v, market) : `${fmt(v * rate, display)} (${fmt(v, market)})`;
  const main = (v: number | null) => v === null ? "—" : fmt(v * rate, display);
  return { both, main, raw: (v: number) => fmt(v, market) };
}

// %2,5 gibi küsuratlı oranlar yuvarlanmadan yazılır
const pctNum = (x: unknown) => Math.round(Number(x) * 1000) / 10;
const pct = (x: unknown) => `%${String(pctNum(x)).replace(".", ",")}`;
const pctEn = (x: unknown) => `${pctNum(x)}%`;

const TEXT_BASE = {
  tr: {
    kpiPrice: "Satış fiyatı", kpiCost: "Maliyet", kpiKeep: "Size kalan", costShare: (x: string) => `Maliyet / satış fiyatı: ${x}`,
    target: (p: string) => `Önerilen satış fiyatı: ${p}`, targetHelp: "Bu fiyatta satışın %25'i size kalır. Pazar bu fiyatı kaldırıyor mu, rakip fiyatlarına bakarak karar verin.",
    confidence: { high: "Veri güveni yüksek", medium: "Veri güveni orta", low: "Veri güveni düşük", none: "Veri yok" } as Record<string, string>,
    confidenceHelp: (n: number) => `${n}/3 kaynaktan veri var: pazar fiyatı, tedarik maliyeti, ilgi.`,
    split: "Müşterinin ödediği para nereye gidiyor?", noPhoto: "Fotoğraf yok",
    legend: { vat: "KDV", supply: "Ürün + kargo", ads: "Reklam", payment: "Kesinti", returns: "İade", keep: "Size kalan", loss: "Zarar" } as Record<string, string>,
    step: (n: number, total = 4) => `Adım ${n} / ${total}`,
    formTitle: "Ne tür ürün arıyorsunuz?", formHelp: "Kutulara dokunup seçin. Değiştirmezseniz en yaygın seçimle aranır.", formCountry: "Satacağınız ülke", formBudget: "Bütçe", formCategory: "Ürün alanı", formSub: "Alt alan", formPopular: "En çok seçilenler", formAll: "Bütün ülkeler", formGo: "Ürünleri bul", formGoing: "Ürünlere bakılıyor…", formOr: "ya da aklınızdaki ürünü bulun", formSearch: "Ara…",
    q1: "Nereye satacaksınız?", q1help: "Ürünü kimin alacağını seçin. Fiyat, kargo ve vergi buna göre hesaplanır.",
    q2: "Bir ürüne en fazla ne ödeyebilirsiniz?", q2help: "Tedarikçiye ödeyeceğiniz ürün + kargo tutarı. Bilmiyorsanız “Bilmiyorum” deyin.",
    q3: "Hangi tür ürünler ilginizi çekiyor?", q3help: "Emin değilseniz “Fark etmez” deyin, biz bakarız.",
    countries: [["GB", "İngiltere", "Şirketiniz orada kayıtlı. Başlamak için en kolayı."], ["DE", "Almanya", "Avrupa'nın en büyük pazarı."], ["US", "ABD", "Çok büyük pazar, rakip de çok."]],
    budgets: [["low", "Ucuz ürünler", "Az para bağlarsınız; kâr da küçük olur."], ["mid", "Orta fiyatlı", "Başlangıç için en dengeli seçenek."], ["high", "Pahalı ürünler", "Bir satışta çok kazanılır ama satmak zor."], ["any", "Bilmiyorum", "Hepsine bakalım, size uygununu söyleyelim."]],
    categories: [["home", "Ev ve dekorasyon", "Lamba, saksı, mutfak, banyo…"], ["gift", "Hediyelik ve ilginç ürünler", "Görünce “bu ne?” dedirten ürünler."], ["islamic", "Müslüman yaşam ürünleri", "Seccade, tesbih, Ramazan, tesettür…"], ["tech", "Teknoloji aksesuarları", "Telefon tutucu, şarj, kulaklık…"], ["pets", "Evcil hayvan ürünleri", "Oyuncak, mama kabı, tasma…"], ["beauty", "Güzellik ve bakım", "Makyaj fırçası, saç, tırnak…"], ["kids", "Bebek ve çocuk", "Eğitici oyuncak, okul…"], ["sport", "Spor ve doğa", "Yoga, kamp, bisiklet…"], ["car", "Araba aksesuarları", "Araç içi düzen, süpürge, ışık…"], ["any", "Fark etmez", "Her alandan en iyi görünenler."]],
    categoryLabel: { home: "Ev ve dekorasyon", gift: "Hediyelik ve ilginç ürünler", islamic: "Müslüman yaşam ürünleri", tech: "Teknoloji aksesuarları", pets: "Evcil hayvan ürünleri", beauty: "Güzellik ve bakım", kids: "Bebek ve çocuk", sport: "Spor ve doğa", car: "Araba aksesuarları", any: "Her alandan" } as Record<string, string>,
    q4: "Hangi ürünlere bakalım?", q4help: "Bir alt alan seçin ya da hepsine bakmak için “Hepsi”ye dokunun.",
    allSubs: ["Hepsi", "Bu alandaki bütün ürünler arasından en iyileri."] as [string, string],
    subs: {
      lighting: ["Aydınlatma", "Lamba, gece lambası"], plants: ["Saksı ve bitki", "Saksı, yapay çiçek"], wall: ["Duvar dekoru", "Tablo, çerçeve"], storage: ["Düzen ve saklama", "Kutu, çekmece düzenleyici"], kitchen: ["Mutfak", "Mutfak aletleri, baharatlık"], bath: ["Banyo", "Banyo düzenleyici, duş başlığı"],
      desk: ["Masa oyuncakları", "Stres oyuncağı, masa süsü"], projector: ["Işık ve projektör", "Yıldız projektörü"], boxes: ["Kutu ve müzik kutusu", "Takı kutusu, müzik kutusu"], small: ["Küçük hediyeler", "Anahtarlık, kupa"],
      prayer: ["Seccade", "Seccade, namaz halısı"], tasbih: ["Tesbih ve zikirmatik", "Tesbih, zikirmatik"], ramadan: ["Ramazan ve bayram", "Süs, hilal, bayram ürünleri"], quran: ["Kur'an ve hat", "Rahle, hat sanatı, dekor"], modest: ["Tesettür", "Başörtüsü, giyim"],
      phone: ["Telefon tutucu", "Stand, tutucu"], charging: ["Şarj", "Kablosuz şarj, powerbank"], audio: ["Ses", "Hoparlör, kulaklık"], watch: ["Akıllı saat", "Akıllı saat, bileklik"], computer: ["Bilgisayar", "USB çoğaltıcı, klavye, mouse pad"],
      pet_toys: ["Oyuncak", "Köpek ve kedi oyuncağı"], feeding: ["Mama ve su", "Mama kabı, otomatik besleyici"], walking: ["Gezdirme", "Tasma, göğüs tasması"], pet_care: ["Bakım ve yatak", "Tarak, yatak"],
      makeup: ["Makyaj", "Fırça, makyaj düzenleyici"], hair: ["Saç", "Toka, saç maşası"], nails: ["Tırnak", "Tırnak süsü"], skin: ["Cilt bakımı", "Yüz masaj aleti"],
      toys: ["Oyuncak", "Eğitici oyuncak"], baby: ["Bebek", "Beslenme, banyo"], school: ["Okul", "Çanta, kalemlik"],
      fitness: ["Spor", "Yoga matı, direnç bandı"], camping: ["Kamp", "Kamp feneri, kamp ürünleri"], cycling: ["Bisiklet", "Bisiklet lambası, aksesuar"],
      car_inside: ["Araç içi", "Düzenleyici, koltuk minderi"], car_gadgets: ["Araç gereçleri", "Araç süpürgesi, telefon tutucu"], car_light: ["Araç ışığı", "LED ışık"],
    } as Record<string, [string, string]>,
    findTitle: "✍️ Aklınızdaki ürünü bulun: yazın, linkini yapıştırın ya da fotoğrafını çekin",
    tabText: "✍️ Yaz", tabLink: "🔗 Link", tabPhoto: "📷 Fotoğraf",
    linkHelp: "Amazon, eBay, Trendyol, AliExpress, Temu, Etsy veya bir mağazadaki ürünün linkini yapıştırın. AliExpress/Temu uygulamasında Paylaş → Kopyala ile gelen metnin tamamını yapıştırırsanız ürün adı da gelir.",
    linkPlaceholder: "https://… ürün linki ya da paylaşılan metin", linkGo: "Linkteki ürünü araştır",
    photoHelp: "Ürünün fotoğrafını çekin ya da galeriden seçin; ne olduğunu biz bulalım. Fotoğraf saklanmaz.",
    photoPick: "Fotoğraf çek / seç", photoGo: "Fotoğraftaki ürünü araştır", photoReading: "Fotoğraf okunuyor…",
    photoTooBig: "Fotoğraf gönderim için hâlâ çok büyük. Başka bir fotoğraf seçin.",
    photoError: { bad_image: "Fotoğraf okunamadı. JPEG, PNG ya da WEBP bir fotoğraf seçin.", no_ai: "Fotoğraf okuyan yapay zekâ şu an bağlı değil; ürünün adını yazın ya da linkini yapıştırın.",
      ai_failed: "Fotoğraf şu an okunamadı. Biraz sonra tekrar deneyin ya da ürünün adını yazın.", not_a_product: "Fotoğrafta satılabilecek bir ürün göremedik. Ürünü yakından, tek başına çekin.",
      "429": "Bu saat için fotoğraf hakkınız doldu (saatte 20). Bir süre sonra tekrar deneyin." } as Record<string, string>,
    photoFound: "Fotoğraftaki ürünü bulduk ve araştırdık.",
    linkFound: (site: string) => `Linkteki ürün (${site})`, linkPrice: (p: string) => `Linkteki satış fiyatı: ${p}`,
    linkFromUrl: "Sayfa otomatik okumaya kapalı; ürün adı linkin kendisinden alındı.", linkFromShare: "Ürün adı yapıştırdığınız paylaşım metninden alındı.", linkFromReader: "Sayfa ikinci okuyucuyla okundu.",
    linkRefused: "Bu link açılamaz", linkRefusedHelp: "Link geçerli bir web sayfası değil ya da güvenlik nedeniyle açılmıyor (yalnız herkese açık sitelerin http/https linkleri). Ürün sayfasının linkini kopyalayıp tekrar deneyin.",
    briefTitle: "Karar Özeti", pitchTitle: "Kime ve nasıl anlatmalı?", pitchLabels: { audience: "Kim alır", angle: "Ana mesaj", show: "Fotoğraf ve videoda gösterin", avoid: "Kaçının" }, pitchNote: "Yapay zekâ önerisi; rakam içermez, ürünün türüne göre genel bir yol göstericidir.",
    linkUnread: "Bu linkteki ürünü okuyamadık", linkUnreadHelp: "Bu site ürün sayfasının okunmasına izin vermiyor ve linkte ürün adı yok. Uygulamada Paylaş → Kopyala ile gelen metnin tamamını yapıştırın (içinde ürün adı olur) ya da ürünün adını aşağıya yazın; tedarikçilerde aynısını ve ucuzlarını biz buluruz.",
    searchTitle: "Aklınızda bir ürün var mı? Yazın", searchHelp: "Ürünün adını Türkçe yazın; tedarikçide ve pazarda biz arayalım, aynı kâr hesabını yapalım.",
    searchPlaceholder: "Örn. kedi tırmalama tahtası", searchGo: "Bu ürünü araştır", searching: "Araştırılıyor… (en fazla bir dakika)",
    orPick: "ya da aşağıdan bir alan seçin", confirmStep: "Son adım",
    confirmTitle: "Seçimleriniz tamam. Araştırmayı başlatalım mı?", confirmHelp: "Yukarıdaki seçimlerle tedarikçi kataloğundaki ürünlere bakacağız. Değiştirmek isterseniz “Değiştir”e dokunun.",
    start: "Araştırmayı başlat", startHint: "Dokunduğunuzda başlar; bir dakikadan kısa sürer.", started: "Başlatıldı, ürünlere bakılıyor…",
    typedTitle: (t: string) => `“${t}” için sonuç`,
    typedQuery: (q: string, tr: boolean) => tr ? `Tedarikçide ve pazarda “${q}” diye arandı (yazdığınız Türkçeden çevrildi).` : `Tedarikçide ve pazarda “${q}” diye arandı.`,
    similarTitle: "Benzer ürünler (maliyeti hazır)",
    saveError: "Listeye eklenemedi. Biraz sonra tekrar deneyin.",
    supplyTitle: "Tedarikçide aynısı ve benzerleri", supplyHelp: (n: number) => `CJ'de bu ürüne uyan ${n} ürün bulundu; en ucuzu önde. Fiyat ürün fiyatıdır, kargo hariç. Birine dokunun, CJ'de açılsın.`,
    supplyNone: "CJ'de bu ürüne uyan ürün çıkmadı. Aşağıda 1688 fabrika tekliflerine bakın ya da adı kısaltıp yeniden arayın.", supplyFrom: (p: string) => `en ucuzu ${p}`,
    supplyCta: "1688 fabrika tekliflerine de bak",
    compareTitle: "Türkiye'de hangi sitede kaça satılıyor?", compareHelp: "Aynı ürünü Hepsiburada, n11, Amazon, Akakçe ve Çiçeksepeti'de (alanına göre Teknosa, Koçtaş, Decathlon) arar; en ucuzu en üstte. Akakçe zaten yüzlerce mağazanın en ucuzunu topladığı için o satır birçok mağazayı kapsar.",
    compareCta: "Sitelerde fiyatları karşılaştır", compareCheapest: (s: string, p: string) => `En ucuz: ${s} · ${p}`,
    compareNone: "Bu ürün sitelerde bulunamadı. Daha kısa ya da farklı bir adla arayın.", compareMin: "En düşük", compareMedian: "Ortanca",
    compareMatched: (n: number) => `${n} benzer ilan`, compareListings: (n: number) => `sitede ${n.toLocaleString("tr-TR")} sonuç`,
    compareStatus: { unreadable: "Site şu an okunamadı", no_match: "Aynı ürün çıkmadı" } as Record<string, string>,
    compareUnchecked: "İlanlar yapay zekâ ile denetlenemedi; bazıları başka ürün olabilir.", compareOpen: "Sitede aç",
    compareNote: "Fiyatlar sitelerin arama sonuçlarından okundu (kargo ve sepet kampanyaları değişebilir); 1 gün saklanır.",
    compareOff: { daily_limit: "Bugünkü ücretsiz okuma payı doldu; yarın yeniden açılır. Ücretli işlem yapılmaz.", free_allowance_used: "Bugünkü ücretsiz okuma payı doldu; yarın yeniden açılır. Ücretli işlem yapılmaz.", not_configured: "Site karşılaştırması henüz açılmadı (TinyFish anahtarı bekleniyor).", "429": "Bugünkü karşılaştırma hakkınız doldu (günde 20).", unavailable: "Siteler şu an okunamadı. Biraz sonra tekrar deneyin.", rate_limited: "Çok sık istek gitti; bir dakika sonra tekrar deneyin." } as Record<string, string>,
    factoryTitle: "Fabrikadan (1688) kaça gelir?", factoryHelp: "Çin'in toptan pazarı 1688'de aynı tür ürünlerin fabrika fiyatı. Toplu alımda ya da bir ajanla (ör. SourcinBox) bu fiyata yaklaşabilirsiniz.",
    factoryCta: "1688 fabrika fiyatına bak", factoryNone: "1688'de bu ürüne uyan teklif çıkmadı.", factoryUnchecked: "Teklifler yapay zekâ ile denetlenemedi; bazıları başka ürün olabilir.",
    factoryFrom: (cny: string, local: string) => `En düşük fabrika fiyatı ${cny}${local ? ` (≈ ${local})` : ""} / adet.`,
    factorySold: (n: string) => `${n} satıldı`, factoryRepeat: (r: string) => `tekrar alım ${r}`, factoryChecked: "fabrika denetimli",
    factoryNote: "Fabrika çıkış fiyatıdır: yurt dışı kargo, ajan hizmet ücreti ve gümrük dahil değildir. Kesin maliyet için ajandan teklif isteyin.",
    factoryOff: { free_credit_nearly_used: "Bu ayın ücretsiz 1688 arama hakkı bitmek üzere; ücretli işlem yapılmaz. Ay başında yeniden açılır.",
      daily_limit: "Bugünkü 1688 arama sınırı doldu. Yarın tekrar deneyin.", not_configured: "1688 bağlantısı henüz açılmadı.",
      "429": "Bugünkü 1688 arama hakkınız doldu (günde 30).", unavailable: "1688 şu an cevap vermedi. Biraz sonra tekrar deneyin." } as Record<string, string>,
    adIn: "Bir satışın reklam maliyeti (isteğe bağlı)", adHelp: "Reklamda bir satış size ortalama kaça mal oluyorsa yazın; boş bırakırsanız ürüne göre tahmin kullanılır.", priceTitle: "Bu fiyata satarsam ne kalır?", priceHelp: "Satmayı düşündüğünüz fiyatı yazın (KDV dahil); kargo, vergi, reklam ve iade dahil hesap yeniden yapılır.",
    priceNoMarket: "Bu ülkede pazar fiyatı okunamadı. Satış fiyatını siz yazın, kârı biz hesaplayalım.", priceGo: "Hesapla", priceIn: (c: string) => `Fiyat (${c})`,
    countryMore: "Başka bir ülke", countryMoreHelp: "Listede bütün ülkeler var; seçip devam edin.", countryPick: "Ülke seçin…", countryGo: "Bu ülkeyle devam et",
    ebayYes: "Pazar fiyatı eBay'den okunur.", ebayNo: "Pazar fiyatı yok; satış fiyatını siz girersiniz.", localYes: "Pazar fiyatı Hepsiburada ve n11'den okunur; okunamazsa siz girersiniz.", usdNote: "Hesap ABD doları ile yapılır.",
    chosen: "Seçimleriniz", edit: "Değiştir", picked: "Seçildi, bakılıyor…", current: "Şu an seçili",
    pickPrompt: "Henüz seçim yapmadınız. Devam etmek için yukarıdaki kartlardan birine dokunun.",
    budgetLabel: { low: "Ucuz", mid: "Orta fiyat", high: "Pahalı", any: "Bütçe: bilmiyorum" } as Record<string, string>,
    subTabs: "Alt alan:", preparing: "Bu alan hazırlanıyor", preparingHelp: "Tedarikçi kataloğu taranıyor. Bu birkaç dakika sürer; sonra bu sayfayı yenileyin. Bu arada başka bir alana bakabilirsiniz.",
    refresh: "↻ Yenile", empty: "Bu alt alanda henüz maliyeti okunmuş ürün yok", emptyHelp: "Başka bir alt alana ya da “Hepsi”ne bakın.",
    looked: (cat: string, n: number) => `${cat}: ${n} ürüne baktık`,
    resultsHelp: "En iyi görüneni en üstte. Bir ürüne dokunun, kararın nedenini adım adım anlatalım.",
    poolHelp: (scanned: number, shown: number) => `Tedarikçi kataloğundaki ${scanned} ürünün içinden en iyi görünen ${shown} ürün aşağıda. Her birinin fotoğrafı, tedarikçisi ve kargo dahil maliyeti okundu.`,
    stores: (n: number) => `${n} mağaza bu ürünü tedarikçiden alıp satıyor`,
    change: "↺ Seçimleri değiştir", back: "‹ Bütün ürünler", perSale: "Bir satışta size kalan", rivals: "Rakip ilan sayısı", why: "Neden? Ayrıntıyı gör ›",
    verdict: { worth_testing: "Denemeye değer", thin: "Kâr dar", loss: "Zarar riski", no_price: "Pazar fiyatı bilinmiyor", no_supplier: "Tedarikçi bulunamadı", pending: "Hâlâ bakılıyor", supply_unknown: "Tedarikçi cevap vermedi" } as Record<string, string>,
    summary: (v: string, profit: string, breakEven: string) => ({
      worth_testing: `Bir satışta yaklaşık ${profit} kalıyor. Numune alıp denemeye değer.`,
      thin: `Bir satışta sadece ${profit} kalıyor. Reklam biraz pahalanırsa zarara döner.`,
      loss: `Bu fiyatla satarsanız bir satışta ${profit} kalır; reklam ve kargo kârı yiyor. Zarar etmemek için en az ${breakEven}'e satmanız gerekir.`,
      no_price: "Bu ürünün pazardaki fiyatı bulunamadı; kâr hesaplanamıyor.",
      no_supplier: "Tedarikçide bu ürün çıkmadı. Başka bir tedarikçi bulunmadan satılamaz.",
      pending: "Kaynaklar geç cevap verdi. Bir dakika sonra sayfayı yenileyin; sonuç hazır olur.",
      supply_unknown: "Tedarikçi (CJ) şu an cevap vermedi; bu, ürünün olmadığı anlamına gelmez. Biraz sonra tekrar bakın.",
    } as Record<string, string>)[v],
    h1: "1. Bir satışta ne kazanırsınız?", h2: "2. Neden bu karar?", h3: "3. Dikkat edilecekler", next: "Sıradaki adım",
    nextText: "Tedarikçinin teklifine bakın, beğenirseniz numune isteyin. Siz onaylamadan hiçbir şey satın alınmaz veya mağazaya eklenmez.",
    showSupplier: "Tedarikçiyi göster ›", youKeep: "Size kalan", breakEven: "Zarar etmemek için en düşük satış fiyatı:",
    supplierProduct: "Tedarikçideki ürün:", original: "Özgün adı:",
    money: (l: MoneyLine, c: string): [string, string] => ({
      customer_pays: ["Müşteri öder", l.sample ? `Pazardaki ortalama fiyat: ${l.source ?? "eBay"} sitesinde bu ürünün ${l.sample} ilanının ortanca fiyatı (sitede toplam ${l.listings ?? "?"} ürün).` : `Pazardaki ortalama fiyat (${l.source ?? "eBay"}, ${l.listings ?? "?"} ilanın ortanca fiyatı).`],
      vat: ["KDV", `${c} KDV'si ${pct(l.rate)}; fiyatın içinde.`],
      supply: ["Ürün + kargo (tedarikçi)", `CJ'den ${c}'ye en ucuz kargo${l.days ? `, ${l.days} gün` : ""}.`],
      ads: l.basis === "user" ? ["Reklam (sizin rakamınız)", "Bir satış için sizin girdiğiniz reklam maliyeti."]
        : l.basis === "model" ? ["Reklam (ürüne göre tahmin)", `Satış fiyatına oranı: ${pct(l.share)}. ${["Ucuz ürün", "Orta-ucuz ürün", "Orta fiyatlı ürün", "Pahalı ürün", "Çok pahalı ürün"][Number(l.band)] ?? "Bu fiyattaki ürün"}: bir satışın reklamı fiyatın ${["büyük", "önemli", "orta", "küçük", "küçük"][Number(l.band)] ?? "bir"} bir kısmını tutar${l.competition ? `; rekabet ${({ low: "az, reklam ucuzlar", medium: "orta", high: "çok, reklam pahalanır" } as Record<string, string>)[String(l.competition)]}` : ""}${l.floor ? "; bu ülkede bir satışı reklamla getirmek en az bu kadar tutar" : ""}.${l.reach_per_100usd ? ` Bu ülkede 100 $ reklamla yaklaşık ${Number(l.reach_per_100usd).toLocaleString("tr-TR")} kişiye gösterim yapılır${Number(l.cpm_index) < 0.9 ? ` (Avrupa ortalamasından ${(1 / Number(l.cpm_index)).toFixed(1).replace(".", ",")} kat ucuz)` : Number(l.cpm_index) > 1.1 ? ` (Avrupa ortalamasından ${Number(l.cpm_index).toFixed(1).replace(".", ",")} kat pahalı)` : ""}.` : ""} Kendi rakamınızı aşağıya yazabilirsiniz.`]
        : ["Reklam (tahmini)", `Bir satış için ortalama reklam harcaması: fiyatın ${pct(l.share)}'u varsayıldı.`],
      payment: ["Ödeme kesintisi", `Kartla ödeme komisyonu (≈${pct(l.share)} + sabit ücret).`],
      returns: ["İade payı", `İade ve kargoda hasar için ${pct(l.share)} ayrıldı.`],
    } as Record<string, [string, string]>)[l.key] ?? [l.key, ""],
    reason: (r: Reason, m: (v: number) => string, c: string) => ({
      no_supplier: `CJ'de ${c}'ye gönderilebilen uygun ürün çıkmadı.`,
      supply_unknown: "Tedarikçi şu an cevap vermedi; maliyet bilinmiyor, kâr hesaplanamadı.",
      market_price: r.basis === "user_price" ? `Sizin girdiğiniz satış fiyatı: ${m(Number(r.price))}. Hesap bu fiyatla yapıldı.` : r.basis === "matched_listings" ? `Pazarda ortalama ${m(Number(r.price))} satılıyor: ${r.source && r.source !== "ebay" ? `${r.source} sitesinde` : "eBay'de"} bu ürünün kendisi olan ${r.sample} yeni ilanın ortanca fiyatı${r.source && r.source !== "ebay" ? "" : ", kargo dahil"} (toplam ${r.listings ?? "?"} ilan).` : `Pazarda ortalama ${m(Number(r.price))} satılıyor (eBay, ${r.listings ?? "?"} ilan; aksesuar ilanları da karışmış olabilir).`,
      supply_cost: `Tedarikçiden ürün + kargo ≈ ${m(Number(r.cost))}.`,
      cost_share: `Tedarikçiden ürün + kargo ≈ ${m(Number(r.cost))}. Maliyet / satış fiyatı: ${pct(r.share)}. Sağlıklı bir üründe bu oran %30'un altında olur.`,
      competition: `${r.source && r.source !== "eBay" ? `${r.source} sitesinde` : "eBay'de"} ${r.listings} aktif ilan var: rakip ${({ low: "az, pazar henüz kalabalık değil", medium: "orta", high: "çok, öne çıkmak zor" } as Record<string, string>)[String(r.level)]}.`,
      interest: `YouTube'da son 30 günde ${r.recent} ilgili video var (önceki 30 gün ${r.previous}): ${({ up: "ilgi artıyor", down: "ilgi azalıyor", flat: "ilgi sabit" } as Record<string, string>)[String(r.trend)]}.`,
    } as Record<string, string>)[r.code] ?? r.code,
    risk: (r: Reason, m: (v: number) => string) => ({
      over_budget: `Tedarik maliyeti (${m(Number(r.cost))}) seçtiğiniz bütçenin dışında.`,
      slow_shipping: `Kargo süresi uzun (${r.days} gün); müşteri şikâyeti ve iade riski artar.`,
      sample_first: "Kaliteyi görmek için satıştan önce numune alın.",
      demand_unverified: "Talep kanıtı zayıf: son 30 günde ilgili video yok. Küçük bir denemeyle talebi ölçmeden stok/reklam harcamayın.",
    } as Record<string, string>)[r.code] ?? r.code,
    note: (fx: string) => `Bu sonuçlar tahmindir: pazar fiyatı, tedarik maliyeti ve reklam varsayımıyla hesaplanır. Kur: ${fx}.`,
    noSources: "Veri kaynağı bağlı değil", noSourcesHelp: "Ürünlere bakabilmemiz için en az bir kaynağın (eBay, CJ, YouTube) bağlı olması gerekiyor. Bunu hesap sahibi [[Ayarlar|/settings]]'dan yapar.",
    down: "Şu an ürünlere bakamadık", downHelp: "Sunucuya ulaşılamadı. Birkaç dakika sonra tekrar deneyin.",
  },
  en: {
    kpiPrice: "Selling price", kpiCost: "Cost", kpiKeep: "You keep", costShare: (x: string) => `Cost / selling price: ${x}`,
    target: (p: string) => `Suggested price: ${p}`, targetHelp: "At this price you keep 25% of each sale. Check competitor prices to see if the market accepts it.",
    confidence: { high: "High data confidence", medium: "Medium data confidence", low: "Low data confidence", none: "No data" } as Record<string, string>,
    confidenceHelp: (n: number) => `Data from ${n} of 3 sources: market price, supply cost, interest.`,
    split: "Where the customer's money goes", noPhoto: "No photo",
    legend: { vat: "VAT", supply: "Item + shipping", ads: "Ads", payment: "Fees", returns: "Returns", keep: "You keep", loss: "Loss" } as Record<string, string>,
    step: (n: number, total = 4) => `Step ${n} of ${total}`,
    formTitle: "What kind of product are you looking for?", formHelp: "Tap the boxes to choose. If you change nothing, the most common choice is used.", formCountry: "Country you sell to", formBudget: "Budget", formCategory: "Product area", formSub: "Sub-area", formPopular: "Most chosen", formAll: "All countries", formGo: "Find products", formGoing: "Checking products…", formOr: "or find the product you have in mind", formSearch: "Search…",
    q1: "Where will you sell?", q1help: "Choose who will buy. Price, shipping and tax are calculated for that country.",
    q2: "How much can you pay per item?", q2help: "What you pay the supplier for item + shipping. Not sure? Choose “I don't know”.",
    q3: "Which kind of products interest you?", q3help: "Not sure? Choose “Anything”, we'll look for you.",
    countries: [["GB", "United Kingdom", "Your company is registered there. Easiest to start."], ["DE", "Germany", "Europe's largest market."], ["US", "United States", "Huge market, lots of competition."]],
    budgets: [["low", "Cheap products", "Little money tied up; small profit too."], ["mid", "Mid-priced", "The most balanced start."], ["high", "Expensive products", "More per sale, harder to sell."], ["any", "I don't know", "We'll look at all and tell you what fits."]],
    categories: [["home", "Home and decor", "Lamps, planters, kitchen, bathroom…"], ["gift", "Gifts and unusual products", "Things that make people stop and look."], ["islamic", "Muslim lifestyle", "Prayer mats, tasbih, Ramadan, modest wear…"], ["tech", "Tech accessories", "Phone holders, charging, earbuds…"], ["pets", "Pet supplies", "Toys, bowls, leashes…"], ["beauty", "Beauty and care", "Brushes, hair, nails…"], ["kids", "Baby and kids", "Educational toys, school…"], ["sport", "Sport and outdoors", "Yoga, camping, cycling…"], ["car", "Car accessories", "Organisers, vacuums, lights…"], ["any", "Anything", "The best-looking from every area."]],
    categoryLabel: { home: "Home and decor", gift: "Gifts and unusual products", islamic: "Muslim lifestyle", tech: "Tech accessories", pets: "Pet supplies", beauty: "Beauty and care", kids: "Baby and kids", sport: "Sport and outdoors", car: "Car accessories", any: "Every area" } as Record<string, string>,
    q4: "Which products should we check?", q4help: "Pick a sub-area, or tap “All” to check everything.",
    allSubs: ["All", "The best of every product in this area."] as [string, string],
    subs: {
      lighting: ["Lighting", "Lamps, night lights"], plants: ["Planters and plants", "Pots, artificial plants"], wall: ["Wall decor", "Art, frames"], storage: ["Storage", "Boxes, drawer organisers"], kitchen: ["Kitchen", "Gadgets, spice racks"], bath: ["Bathroom", "Organisers, shower heads"],
      desk: ["Desk toys", "Fidget toys, desk decor"], projector: ["Lights and projectors", "Star projectors"], boxes: ["Boxes", "Jewellery and music boxes"], small: ["Small gifts", "Keychains, mugs"],
      prayer: ["Prayer mats", "Prayer mats and rugs"], tasbih: ["Tasbih", "Prayer beads, counters"], ramadan: ["Ramadan and Eid", "Decorations, crescent moons"], quran: ["Quran and calligraphy", "Stands, calligraphy, decor"], modest: ["Modest wear", "Hijabs, clothing"],
      phone: ["Phone holders", "Stands, holders"], charging: ["Charging", "Wireless chargers, power banks"], audio: ["Audio", "Speakers, earbuds"], watch: ["Smart watches", "Watches, bands"], computer: ["Computer", "USB hubs, keyboards, mouse pads"],
      pet_toys: ["Toys", "Dog and cat toys"], feeding: ["Feeding", "Bowls, feeders"], walking: ["Walking", "Leashes, harnesses"], pet_care: ["Care and beds", "Grooming, beds"],
      makeup: ["Makeup", "Brushes, organisers"], hair: ["Hair", "Clips, curlers"], nails: ["Nails", "Nail art"], skin: ["Skin care", "Facial massagers"],
      toys: ["Toys", "Educational toys"], baby: ["Baby", "Feeding, bath"], school: ["School", "Backpacks, pencil cases"],
      fitness: ["Fitness", "Yoga mats, resistance bands"], camping: ["Camping", "Lanterns, camping gear"], cycling: ["Cycling", "Bike lights, accessories"],
      car_inside: ["Interior", "Organisers, seat cushions"], car_gadgets: ["Car gadgets", "Vacuums, phone holders"], car_light: ["Car lights", "LED lights"],
    } as Record<string, [string, string]>,
    findTitle: "✍️ Find the product you have in mind: type it, paste its link or take a photo",
    tabText: "✍️ Type", tabLink: "🔗 Link", tabPhoto: "📷 Photo",
    linkHelp: "Paste the product link from Amazon, eBay, Trendyol, AliExpress, Temu, Etsy or any shop. In the AliExpress/Temu app, Share → Copy and paste the whole text: it includes the product name.",
    linkPlaceholder: "https://… product link or shared text", linkGo: "Research the linked product",
    photoHelp: "Take a photo of the product or pick one; we work out what it is. The photo is not stored.",
    photoPick: "Take / choose photo", photoGo: "Research the product in the photo", photoReading: "Reading the photo…",
    photoTooBig: "The photo is still too large to send. Choose another.",
    photoError: { bad_image: "The photo could not be read. Choose a JPEG, PNG or WEBP photo.", no_ai: "The photo-reading AI isn't connected right now; type the product name or paste its link.",
      ai_failed: "The photo couldn't be read right now. Try again shortly or type the product name.", not_a_product: "We couldn't see a product that could be sold. Photograph it close up, on its own.",
      "429": "Photo limit reached for this hour (20 per hour). Try again later." } as Record<string, string>,
    photoFound: "We identified the product in the photo and researched it.",
    linkFound: (site: string) => `Linked product (${site})`, linkPrice: (p: string) => `Price on the link: ${p}`,
    linkFromUrl: "The page blocks automatic reading; the product name was taken from the link itself.", linkFromShare: "The product name was taken from the shared text you pasted.", linkFromReader: "The page was read with a second reader.",
    linkRefused: "This link can't be opened", linkRefusedHelp: "It isn't a valid web page or can't be opened for safety (only http/https links to public sites). Copy the product page link and try again.",
    briefTitle: "Decision summary", pitchTitle: "Who to sell to, and how?", pitchLabels: { audience: "Who buys it", angle: "Main message", show: "Show in photos and video", avoid: "Avoid" }, pitchNote: "AI suggestion; no figures, general guidance for this kind of product.",
    linkUnread: "We couldn't read the product on this link", linkUnreadHelp: "This site does not allow its product page to be read and the link has no product name. In the app, Share → Copy and paste the whole text (it includes the name), or type the product name below; we will find the same item and cheaper ones at suppliers.",
    searchTitle: "Have a product in mind? Type it", searchHelp: "Type the product name; we search the supplier and the market and do the same profit check.",
    searchPlaceholder: "e.g. cat scratching board", searchGo: "Research this product", searching: "Researching… (up to a minute)",
    orPick: "or pick an area below", confirmStep: "Last step",
    confirmTitle: "Your choices are set. Start the research?", confirmHelp: "We'll check products in the supplier's catalogue with the choices above. Tap “Change” to change any of them.",
    start: "Start research", startHint: "Starts when you tap; takes under a minute.", started: "Started, checking products…",
    typedTitle: (t: string) => `Results for “${t}”`,
    typedQuery: (q: string, tr: boolean) => tr ? `Searched the supplier and market for “${q}” (translated from what you typed).` : `Searched the supplier and market for “${q}”.`,
    similarTitle: "Similar products (cost ready)",
    saveError: "Couldn't add to the list. Try again shortly.",
    supplyTitle: "The same and similar products at suppliers", supplyHelp: (n: number) => `${n} matching products found on CJ; cheapest first. Price is the item price, shipping excluded. Tap one to open it on CJ.`,
    supplyNone: "No matching product on CJ. See the 1688 factory offers below, or search again with a shorter name.", supplyFrom: (p: string) => `from ${p}`,
    supplyCta: "Also check 1688 factory offers",
    compareTitle: "Which Turkish site sells it, and for how much?", compareHelp: "Searches the same product on Hepsiburada, n11, Amazon, Akakçe and Çiçeksepeti (plus Teknosa, Koçtaş, Decathlon by area); cheapest first. Akakçe already gathers the cheapest of hundreds of shops.",
    compareCta: "Compare prices across sites", compareCheapest: (s: string, p: string) => `Cheapest: ${s} · ${p}`,
    compareNone: "This product wasn't found on the sites. Try a shorter or different name.", compareMin: "Lowest", compareMedian: "Median",
    compareMatched: (n: number) => `${n} similar listings`, compareListings: (n: number) => `${n.toLocaleString("en-GB")} results on the site`,
    compareStatus: { unreadable: "Site couldn't be read right now", no_match: "No matching product" } as Record<string, string>,
    compareUnchecked: "Listings couldn't be checked by AI; some may be other products.", compareOpen: "Open on site",
    compareNote: "Prices read from the sites' search results (shipping and basket offers may differ); kept for a day.",
    compareOff: { daily_limit: "Today's free reading allowance is used up; it reopens tomorrow. Nothing paid is done.", free_allowance_used: "Today's free reading allowance is used up; it reopens tomorrow. Nothing paid is done.", not_configured: "Site comparison isn't switched on yet (TinyFish key pending).", "429": "Today's comparisons are used up (20 a day).", unavailable: "The sites couldn't be read right now. Try again shortly.", rate_limited: "Too many requests; try again in a minute." } as Record<string, string>,
    factoryTitle: "What does it cost from the factory (1688)?", factoryHelp: "Factory prices for this kind of product on 1688, China's wholesale market. Buying in bulk or through an agent (e.g. SourcinBox) gets you close to these.",
    factoryCta: "Check the 1688 factory price", factoryNone: "No matching 1688 offer was found.", factoryUnchecked: "The offers could not be checked by AI; some may be other products.",
    factoryFrom: (cny: string, local: string) => `Lowest factory price ${cny}${local ? ` (≈ ${local})` : ""} per unit.`,
    factorySold: (n: string) => `${n} sold`, factoryRepeat: (r: string) => `repeat buyers ${r}`, factoryChecked: "factory inspected",
    factoryNote: "Ex-factory price: international shipping, agent fee and customs are not included. Ask an agent for an exact quote.",
    factoryOff: { free_credit_nearly_used: "This month's free 1688 searches are nearly used up; nothing paid is done. They reopen next month.",
      daily_limit: "Today's 1688 search limit is reached. Try again tomorrow.", not_configured: "The 1688 connection isn't open yet.",
      "429": "Your 1688 searches for today are used up (30 a day).", unavailable: "1688 didn't answer right now. Try again shortly." } as Record<string, string>,
    adIn: "Ad cost per sale (optional)", adHelp: "What a sale costs you in ads on average; leave empty to use the estimate for this product.", priceTitle: "What if I sell at this price?", priceHelp: "Type the price you'd sell at (VAT included); shipping, tax, ads and returns are recalculated.",
    priceNoMarket: "No market price could be read in this country. Type your selling price and we calculate the profit.", priceGo: "Calculate", priceIn: (c: string) => `Price (${c})`,
    countryMore: "Another country", countryMoreHelp: "Every country is in the list; pick one and continue.", countryPick: "Choose a country…", countryGo: "Continue with this country",
    ebayYes: "Market price is read from eBay.", ebayNo: "No market price; you enter your selling price.", localYes: "Market price is read from Hepsiburada and n11; if not, you enter it.", usdNote: "Calculated in US dollars.",
    chosen: "Your choices", edit: "Change", picked: "Selected, checking…", current: "Currently selected",
    pickPrompt: "You haven't chosen yet. Tap one of the cards above to continue.",
    budgetLabel: { low: "Cheap", mid: "Mid-priced", high: "Expensive", any: "Budget: not sure" } as Record<string, string>,
    subTabs: "Sub-area:", preparing: "This area is being prepared", preparingHelp: "We're scanning the supplier's catalogue. It takes a few minutes; then refresh this page. Meanwhile you can look at another area.",
    refresh: "↻ Refresh", empty: "No products with a checked cost in this sub-area yet", emptyHelp: "Try another sub-area or “All”.",
    looked: (cat: string, n: number) => `${cat}: we checked ${n} products`,
    resultsHelp: "Best first. Tap a product and we explain the verdict step by step.",
    poolHelp: (scanned: number, shown: number) => `The ${shown} best-looking of ${scanned} products in the supplier's catalogue. Each has a photo, a supplier and a cost including shipping.`,
    stores: (n: number) => `${n} stores sell this product from the supplier`,
    change: "↺ Change choices", back: "‹ All products", perSale: "You keep per sale", rivals: "Competing listings", why: "Why? See details ›",
    verdict: { worth_testing: "Worth testing", thin: "Thin profit", loss: "Loss risk", no_price: "Market price unknown", no_supplier: "No supplier found", pending: "Still checking", supply_unknown: "Supplier didn't answer" } as Record<string, string>,
    summary: (v: string, profit: string, breakEven: string) => ({
      worth_testing: `About ${profit} left per sale. Worth ordering a sample.`,
      thin: `Only ${profit} left per sale. Slightly dearer ads turn it into a loss.`,
      loss: `At this price you keep ${profit} per sale; ads and shipping eat the profit. You must sell for at least ${breakEven} to break even.`,
      no_price: "No market price found for this product, so profit can't be calculated.",
      no_supplier: "The supplier has no match for this product. It can't be sold without another supplier.",
      pending: "Sources answered slowly. Refresh in a minute; the result will be ready.",
      supply_unknown: "The supplier (CJ) didn't answer right now; that doesn't mean the product isn't available. Check again shortly.",
    } as Record<string, string>)[v],
    h1: "1. What do you earn per sale?", h2: "2. Why this verdict?", h3: "3. Watch out for", next: "Next step",
    nextText: "Check the supplier's offer and order a sample if you like it. Nothing is bought or added to your store without your approval.",
    showSupplier: "Show supplier ›", youKeep: "You keep", breakEven: "Lowest price to break even:",
    supplierProduct: "Supplier's product:", original: "Original title:",
    money: (l: MoneyLine, c: string): [string, string] => ({
      customer_pays: ["Customer pays", l.sample ? `Typical market price: median of ${l.sample} listings of this product on ${l.source ?? "eBay"} (${l.listings ?? "?"} products on the site).` : `Typical market price (${l.source ?? "eBay"} median of ${l.listings ?? "?"} listings).`],
      vat: ["VAT", `${c} VAT ${pctEn(l.rate)}, included in the price.`],
      supply: ["Item + shipping (supplier)", `Cheapest CJ shipping to ${c}${l.days ? `, ${l.days} days` : ""}.`],
      ads: l.basis === "user" ? ["Advertising (your figure)", "The ad cost per sale you entered."]
        : l.basis === "model" ? ["Advertising (estimate for this product)", `${pctEn(l.share)} of the price. ${["Cheap product", "Lower-priced product", "Mid-priced product", "Expensive product", "Very expensive product"][Number(l.band)] ?? "At this price"}: ads take ${["a large", "a sizeable", "a moderate", "a small", "a small"][Number(l.band)] ?? "some"} share of the price${l.competition ? `; competition is ${({ low: "low, so ads are cheaper", medium: "medium", high: "high, so ads cost more" } as Record<string, string>)[String(l.competition)]}` : ""}${l.floor ? `; in ${c} a sale from ads costs at least this much` : ""}.${l.reach_per_100usd ? ` In ${c}, $100 of ads reaches about ${Number(l.reach_per_100usd).toLocaleString("en-GB")} people${Number(l.cpm_index) < 0.9 ? ` (${(1 / Number(l.cpm_index)).toFixed(1)}× cheaper than the European average)` : Number(l.cpm_index) > 1.1 ? ` (${Number(l.cpm_index).toFixed(1)}× dearer than the European average)` : ""}.` : ""} You can enter your own figure below.`]
        : ["Advertising (estimate)", `Ad spend per sale assumed at ${pctEn(l.share)} of the price.`],
      payment: ["Payment fees", `Card processing (≈${pctEn(l.share)} + fixed fee).`],
      returns: ["Returns allowance", `${pctEn(l.share)} set aside for returns and damage.`],
    } as Record<string, [string, string]>)[l.key] ?? [l.key, ""],
    reason: (r: Reason, m: (v: number) => string, c: string) => ({
      no_supplier: `CJ has no suitable product that ships to ${c}.`,
      supply_unknown: "The supplier didn't answer right now; cost unknown, so profit can't be calculated.",
      market_price: r.basis === "user_price" ? `Your selling price: ${m(Number(r.price))}. Calculated with this price.` : r.basis === "matched_listings" ? `It typically sells for ${m(Number(r.price))}: median of ${r.sample} new ${r.source && r.source !== "ebay" ? r.source : "eBay"} listings of this exact product${r.source && r.source !== "ebay" ? "" : ", shipping included"} (${r.listings ?? "?"} listings in total).` : `It typically sells for ${m(Number(r.price))} (eBay, ${r.listings ?? "?"} listings; accessory listings may be mixed in).`,
      supply_cost: `Item + shipping from the supplier ≈ ${m(Number(r.cost))}.`,
      cost_share: `Item + shipping ≈ ${m(Number(r.cost))}, which is ${pctEn(r.share)} of the selling price. A healthy product stays under 30%.`,
      competition: `${r.source && r.source !== "eBay" ? r.source : "eBay"} has ${r.listings} active listings: ${({ low: "little competition so far", medium: "moderate competition", high: "crowded, hard to stand out" } as Record<string, string>)[String(r.level)]}.`,
      interest: `YouTube: ${r.recent} relevant videos in the last 30 days (previous 30: ${r.previous}) — interest ${({ up: "rising", down: "falling", flat: "steady" } as Record<string, string>)[String(r.trend)]}.`,
    } as Record<string, string>)[r.code] ?? r.code,
    risk: (r: Reason, m: (v: number) => string) => ({
      over_budget: `Supply cost (${m(Number(r.cost))}) is outside your budget.`,
      slow_shipping: `Long delivery (${r.days} days) raises complaints and returns.`,
      sample_first: "Order a sample to check quality before selling.",
      demand_unverified: "Demand is unverified: no related videos in the last 30 days. Test small before spending on stock or ads.",
    } as Record<string, string>)[r.code] ?? r.code,
    note: (fx: string) => `These are estimates from market price, supply cost and an ad-spend assumption. Rate: ${fx}.`,
    noSources: "No data source connected", noSourcesHelp: "At least one source (eBay, CJ, YouTube) must be connected. The account owner does this in [[Settings|/settings]].",
    down: "We couldn't check products right now", downHelp: "The server could not be reached. Try again in a few minutes.",
  },
};

export type DiscoverText = typeof TEXT_BASE.en;
/** Ürün Bul texts for every language; Spanish, German, French, Portuguese and Italian override English key by key. */
export const TEXT: Record<FullLocale, DiscoverText> = {
  ...TEXT_BASE,
  ...Object.fromEntries((["es", "de", "fr", "pt", "it"] as const).map(l => [l, { ...TEXT_BASE.en, ...DISCOVER_EXTRA[l] }])),
} as Record<FullLocale, DiscoverText>;

export const pctText = (locale: FullLocale, x: number) => locale === "tr" ? `%${Math.round(x * 100)}` : `${Math.round(x * 100)}%`;

// Satılabilecek bütün ülkeler (sunucudaki research/countries.py ile aynı liste)
export const COUNTRY_CODES = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "GB", "CH", "NO", "IS", "TR", "RS", "BA", "AL", "MK", "ME", "MD", "UA", "GE", "AZ", "AM", "US", "CA", "MX", "BR", "AR", "CL", "CO", "PE", "AE", "SA", "QA", "KW", "BH", "OM", "JO", "IL", "EG", "MA", "TN", "DZ", "ZA", "NG", "KE", "AU", "NZ", "JP", "KR", "SG", "MY", "TH", "ID", "PH", "VN", "IN", "PK", "BD", "CN", "HK", "TW", "KZ", "UZ"] as const;
export const POPULAR_COUNTRIES = ["GB", "DE", "US", "TR", "FR", "NL", "AE", "SA", "CA", "AU", "IT", "ES"] as const;
// eBay'in pazar fiyatı verdiği ülkeler; diğerlerinde kullanıcı kendi satış fiyatını girer
// eBay'i olmayan ama yerel siteden pazar fiyatı okunan ülkeler (sunucuda research/local_market.SITES)
export const LOCAL_MARKET_COUNTRIES = new Set(["TR"]);
export const EBAY_COUNTRIES = new Set(["US", "GB", "DE", "FR", "IT", "ES", "AT", "CH", "NL", "BE", "PL", "IE", "CA", "AU"]);

/** Ülke adları (telefondaki JavaScript motoru ülke adlarını kendisi çeviremiyor; liste burada, sunucudaki ülkelerle aynı). */
const NAMES: Record<Locale, Record<string, string>> = {
  tr: { AT: "Avusturya", BE: "Belçika", BG: "Bulgaristan", HR: "Hırvatistan", CY: "Kıbrıs", CZ: "Çekya", DK: "Danimarka", EE: "Estonya", FI: "Finlandiya", FR: "Fransa", DE: "Almanya", GR: "Yunanistan", HU: "Macaristan", IE: "İrlanda", IT: "İtalya", LV: "Letonya", LT: "Litvanya", LU: "Lüksemburg", MT: "Malta", NL: "Hollanda", PL: "Polonya", PT: "Portekiz", RO: "Romanya", SK: "Slovakya", SI: "Slovenya", ES: "İspanya", SE: "İsveç", GB: "İngiltere", CH: "İsviçre", NO: "Norveç", IS: "İzlanda", TR: "Türkiye", RS: "Sırbistan", BA: "Bosna-Hersek", AL: "Arnavutluk", MK: "Kuzey Makedonya", ME: "Karadağ", MD: "Moldova", UA: "Ukrayna", GE: "Gürcistan", AZ: "Azerbaycan", AM: "Ermenistan", US: "ABD", CA: "Kanada", MX: "Meksika", BR: "Brezilya", AR: "Arjantin", CL: "Şili", CO: "Kolombiya", PE: "Peru", AE: "Birleşik Arap Emirlikleri", SA: "Suudi Arabistan", QA: "Katar", KW: "Kuveyt", BH: "Bahreyn", OM: "Umman", JO: "Ürdün", IL: "İsrail", EG: "Mısır", MA: "Fas", TN: "Tunus", DZ: "Cezayir", ZA: "Güney Afrika", NG: "Nijerya", KE: "Kenya", AU: "Avustralya", NZ: "Yeni Zelanda", JP: "Japonya", KR: "Güney Kore", SG: "Singapur", MY: "Malezya", TH: "Tayland", ID: "Endonezya", PH: "Filipinler", VN: "Vietnam", IN: "Hindistan", PK: "Pakistan", BD: "Bangladeş", CN: "Çin", HK: "Hong Kong", TW: "Tayvan", KZ: "Kazakistan", UZ: "Özbekistan" },
  en: { AT: "Austria", BE: "Belgium", BG: "Bulgaria", HR: "Croatia", CY: "Cyprus", CZ: "Czechia", DK: "Denmark", EE: "Estonia", FI: "Finland", FR: "France", DE: "Germany", GR: "Greece", HU: "Hungary", IE: "Ireland", IT: "Italy", LV: "Latvia", LT: "Lithuania", LU: "Luxembourg", MT: "Malta", NL: "Netherlands", PL: "Poland", PT: "Portugal", RO: "Romania", SK: "Slovakia", SI: "Slovenia", ES: "Spain", SE: "Sweden", GB: "United Kingdom", CH: "Switzerland", NO: "Norway", IS: "Iceland", TR: "Türkiye", RS: "Serbia", BA: "Bosnia and Herzegovina", AL: "Albania", MK: "North Macedonia", ME: "Montenegro", MD: "Moldova", UA: "Ukraine", GE: "Georgia", AZ: "Azerbaijan", AM: "Armenia", US: "United States", CA: "Canada", MX: "Mexico", BR: "Brazil", AR: "Argentina", CL: "Chile", CO: "Colombia", PE: "Peru", AE: "United Arab Emirates", SA: "Saudi Arabia", QA: "Qatar", KW: "Kuwait", BH: "Bahrain", OM: "Oman", JO: "Jordan", IL: "Israel", EG: "Egypt", MA: "Morocco", TN: "Tunisia", DZ: "Algeria", ZA: "South Africa", NG: "Nigeria", KE: "Kenya", AU: "Australia", NZ: "New Zealand", JP: "Japan", KR: "South Korea", SG: "Singapore", MY: "Malaysia", TH: "Thailand", ID: "Indonesia", PH: "Philippines", VN: "Vietnam", IN: "India", PK: "Pakistan", BD: "Bangladesh", CN: "China", HK: "Hong Kong", TW: "Taiwan", KZ: "Kazakhstan", UZ: "Uzbekistan" },
};
/** Ülke adı kullanıcının dilinde (ör. "Birleşik Arap Emirlikleri"); kısa adların bilinen biçimi önce. */
export const countryName = (locale: FullLocale, code: string) => {
  const b = base(locale);
  if (locale === b && COUNTRY[b][code]) return COUNTRY[b][code];
  if (locale === b && NAMES[b][code]) return NAMES[b][code];
  try { return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? NAMES[b][code] ?? code; } catch { return NAMES[b][code] ?? code; }
};

/** Listelerde gösterilecek ülke adı (cümle içindeki kısa biçim değil: "United Kingdom", "İngiltere"). */
export const countryListName = (locale: FullLocale, code: string) => (locale === base(locale) ? NAMES[base(locale)][code] : undefined) ?? countryName(locale, code);
