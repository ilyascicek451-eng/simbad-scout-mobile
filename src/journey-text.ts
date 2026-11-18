// Web ile aynı metinler (apps/web/lib/journey-text.ts); iki uygulama aynı şeyi söyler.
// Uygulama yolculuğunun metinleri: Bugün (ana sayfa), Listem ve ürün sayfasındaki "sıradaki adım" eylemleri.
// Sade dil: kullanıcı ne olduğunu, ne yapacağını ve sonra nereye gideceğini her ekranda görür.
import type { Locale as FullLocale, TextLocale as Locale } from "./i18n";
import { JOURNEY_EXTRA } from "./locales/journey.ts";

export type HOME_T = {
  hello: (n: string) => string; title: string; lead: string; findCta: string; findHint: string; findNote: (country: string) => string;
  changeCountry: string; todayTitle: string; todayHelp: (n: number) => string; todayEmpty: string; seeAll: string;
  perSale: string; startNow: string; listCta: string; listTitle: string; openList: string; listEmpty: string; howTitle: string;
  how: [string, string, string][]; askCta: string;
};

const HOME_BASE: Record<Locale, HOME_T> = {
  tr: {
    hello: n => (n ? `Merhaba ${n} 👋` : "Merhaba 👋"),
    title: "Satıp para kazanacağınız ürünü birlikte bulalım",
    lead: "Ürün bilmenize gerek yok. Biz tedarikçide ve pazarda bakarız; her ürün için ne kazanacağınızı ve neden önerdiğimizi açıkça söyleriz.",
    findCta: "Satacak ürün bul", findHint: "4 dokunuş · yazmanız gerekmez",
    findNote: c => `Satış ülkesi: ${c}. Yazdığınız, yapıştırdığınız ya da çektiğiniz ürün bu ülkede satış için hesaplanır.`,
    changeCountry: "Başka ülke seç",
    todayTitle: "Bugünün öne çıkanları",
    todayHelp: n => `Tedarikçi kataloğundaki ${n} ürün içinden kâr bırakanlar. Dokunun, nedenini görün.`,
    todayEmpty: "Bugünün listesi hazırlanıyor. Bu arada [[kendiniz ürün bulabilirsiniz|/discover]].",
    seeAll: "Tümünü gör", perSale: "Bir satışta kalan", startNow: "Hemen ürün bulmaya başla", listCta: "Ürün bulup listeye ekle",
    listTitle: "Listem", openList: "Listeyi aç",
    listEmpty: "Beğendiğiniz ürünleri ⭐ ile listenize ekleyin; burada takip edersiniz ve sıradaki adımı hatırlatırız.",
    howTitle: "Nasıl çalışır?",
    how: [
      ["🔍", "Bul", "Bir alan seçin ya da aklınızdaki ürünü yazın, linkini yapıştırın veya fotoğrafını çekin."],
      ["💡", "Anla", "Her ürün için satış fiyatı, kargo dahil maliyet, reklam ve vergi sonrası size kalanı görürsünüz."],
      ["⭐", "Kaydet", "Beğendiklerinizi listenize ekleyin; numune, satış gibi adımları oradan takip edin."],
      ["🏪", "Sat", "Mağazanızı bağlayın; ürünü mağazaya eklemeye hazırlarız. Siz onaylamadan hiçbir şey değişmez."],
    ],
    askCta: "Takıldığınız yerde sorun",
  },
  en: {
    hello: n => (n ? `Hello ${n} 👋` : "Hello 👋"),
    title: "Let's find a product you can sell at a profit",
    lead: "No product idea needed. We check the supplier and the market and tell you plainly what you would earn and why.",
    findCta: "Find a product to sell", findHint: "4 taps · no typing",
    findNote: c => `Selling country: ${c}. Products you type, paste or photograph are calculated for selling there.`,
    changeCountry: "Choose another country",
    todayTitle: "Today's highlights",
    todayHelp: n => `The profitable ones among ${n} products in the supplier's catalogue. Tap to see why.`,
    todayEmpty: "Today's list is being prepared. Meanwhile you can [[find products yourself|/discover]].",
    seeAll: "See all", perSale: "You keep per sale", startNow: "Start finding products", listCta: "Find a product and add it",
    listTitle: "My list", openList: "Open list",
    listEmpty: "Add products you like with ⭐; follow them here and we remind you of the next step.",
    howTitle: "How it works",
    how: [
      ["🔍", "Find", "Pick an area, or type, paste a link to, or photograph a product you have in mind."],
      ["💡", "Understand", "See the selling price, cost including shipping, and what you keep after ads and tax."],
      ["⭐", "Save", "Add the ones you like to your list and track samples and sales from there."],
      ["🏪", "Sell", "Connect your store; we prepare the product for it. Nothing changes without your approval."],
    ],
    askCta: "Ask whenever you're stuck",
  },
};

export type STATUS_T = { label: Record<string, string>; next: Record<string, string>; icon: Record<string, string>;
  act: Record<string, string> };

const STATUS_BASE: Record<Locale, STATUS_T> = {
  tr: {
    label: { watching: "Takipte", sample: "Numune istendi", selling: "Satışta", dropped: "Vazgeçildi" },
    next: { watching: "Sıradaki adım: tedarikçiden numune isteyin", sample: "Sıradaki adım: numune gelince kaliteyi kontrol edin, sonra satışa koyun",
      selling: "Sıradaki adım: satışları ve reklam maliyetini takip edin", dropped: "Bu ürünü takip etmiyorsunuz" },
    icon: { watching: "👀", sample: "📦", selling: "🛒", dropped: "✖️" },
    act: { watching: "📨 Numune nasıl istenir?", sample: "🏪 Satışa hazırla", selling: "🏪 Mağazama hazırla" },
  },
  en: {
    label: { watching: "Watching", sample: "Sample requested", selling: "Selling", dropped: "Dropped" },
    next: { watching: "Next: ask the supplier for a sample", sample: "Next: check quality when the sample arrives, then list it",
      selling: "Next: track sales and ad cost", dropped: "You are not following this product" },
    icon: { watching: "👀", sample: "📦", selling: "🛒", dropped: "✖️" },
    act: { watching: "📨 How to order a sample", sample: "🏪 Get it ready to sell", selling: "🏪 Prepare for my store" },
  },
};

export type ACT_T = {
  title: string; save: string; saved: string; saving: string; supplier: string; supplierHint: string; rivals: string;
  rivalsHint: string; deep: string; deepHint: string; similar: string; similarHint: string; sample: string;
  sampleHint: string; store: string; storeHint: string; ask: string; askHint: string; savedNote: string;
  sampleAsk: (n: string) => string; productAsk: (n: string, country: string, price: string, cost: string, keep: string) => string;
};

const ACT_BASE: Record<Locale, ACT_T> = {
  tr: {
    title: "Sıradaki adım ne?", save: "⭐ Listeme ekle", saved: "✓ Listenizde", saving: "Ekleniyor…",
    supplier: "📦 Tedarikçideki ürünü aç", supplierHint: "CJ'deki ürün sayfası: varyantlar, fotoğraflar, kargo seçenekleri.",
    rivals: "🏁 Rakip ilanlara bak", rivalsHint: "Aynı ürünü kimler, kaça satıyor (eBay; Türkiye'de Akakçe).",
    deep: "🔬 Ayrıntılı araştır", deepHint: "Birçok kaynakta talep, rakip ve tedarikçiyi karşılaştırır (birkaç dakika).",
    similar: "🔁 Benzerlerini bul", similarHint: "Aynı türden başka ürünler; daha kârlısı olabilir.",
    sample: "📨 Numune nasıl istenir?", sampleHint: "Adım adım: tedarikçiden tek adet sipariş, kalite kontrol listesi.",
    store: "🏪 Mağazama hazırla", storeHint: "Mağazanızı bağladıysanız ürünü taslak olarak hazırlarız; siz onaylarsınız.",
    ask: "💬 Bu ürünü sor", askHint: "\"Bu ürünü nasıl satarım?\" gibi sorular; cevap bu ürünün rakamlarıyla.",
    savedNote: "Listenizde. Durumunu (numune, satış) [[Listem|/list]]'den değiştirebilirsiniz.",
    sampleAsk: n => `"${n}" için tedarikçiden numune nasıl isterim? Adım adım anlat ve kalite kontrol listesi ver.`,
    productAsk: (n, c, price, cost, keep) => `"${n}" ürününü satmayı düşünüyorum. Satış ülkesi: ${c}. Satış fiyatı ${price}, maliyet ${cost}, bir satışta kalan ${keep}. Nasıl satarım, nelere dikkat etmeliyim?`,
  },
  en: {
    title: "What's next?", save: "⭐ Add to my list", saved: "✓ In your list", saving: "Adding…",
    supplier: "📦 Open the supplier's product", supplierHint: "CJ product page: variants, photos, shipping options.",
    rivals: "🏁 See competing listings", rivalsHint: "Who sells the same product, and for how much (eBay; Akakçe in Turkey).",
    deep: "🔬 Research in depth", deepHint: "Compares demand, competitors and suppliers across sources (a few minutes).",
    similar: "🔁 Find similar products", similarHint: "Other products of the same kind; one may be more profitable.",
    sample: "📨 How to order a sample", sampleHint: "Step by step: a single-unit order and a quality checklist.",
    store: "🏪 Prepare for my store", storeHint: "If your store is connected we prepare a draft; you approve it.",
    ask: "💬 Ask about this product", askHint: "Questions like \"how do I sell this?\", answered with this product's numbers.",
    savedNote: "In your list. Change its status (sample, selling) in [[My list|/list]].",
    sampleAsk: n => `How do I order a sample of "${n}" from the supplier? Step by step, with a quality checklist.`,
    productAsk: (n, c, price, cost, keep) => `I'm thinking of selling "${n}" in ${c}. Selling price ${price}, cost ${cost}, kept per sale ${keep}. How should I sell it and what should I watch out for?`,
  },
};

export type LIST_T = {
  title: string; lead: string; removed: string; moved: (s: string) => string; down: string; findCta: string; atSave: string; perSale: string;
  savedOn: (d: string) => string; supplier: string; rivals: string; move: string; addNote: string; editNote: string;
  notePlaceholder: string; saveNote: string; remove: string; empty: Record<string, string>; emptyHelp: Record<string, string>;
};

const LIST_BASE: Record<Locale, LIST_T> = {
  tr: {
    title: "Listem", lead: "Beğendiğiniz ürünler burada. Her birinin bir sonraki adımı yazıyor; ilerledikçe durumunu değiştirin.",
    removed: "Ürün listeden çıkarıldı.", moved: s => `Ürün "${s}" bölümüne taşındı.`, down: "Liste şu an açılamadı. Biraz sonra tekrar deneyin.",
    findCta: "Ürün bul", atSave: "Kaydettiğinizde", perSale: "/ satış", savedOn: d => `Kayıt: ${d}`,
    supplier: "Tedarikçi", rivals: "Rakipler", move: "Durumu değiştir:", addNote: "Not ekle", editNote: "Notu değiştir",
    notePlaceholder: "Örn. numune 3 günde geldi, kalite iyi", saveNote: "Notu kaydet", remove: "Listeden çıkar",
    empty: { watching: "Takip ettiğiniz ürün yok", sample: "Numunesini istediğiniz ürün yok", selling: "Satıştaki ürününüz yok", dropped: "Vazgeçtiğiniz ürün yok" },
    emptyHelp: { watching: "[[Ürün Bul|/discover]]'da beğendiğiniz ürünün sayfasında ⭐ Listeme ekle'ye dokunun.",
      sample: "Takipteki bir üründe \"📦 Numune istendi\"ye dokunarak buraya taşıyın.",
      selling: "Numunesi iyi çıkan ürünü \"🛒 Satışta\"ya taşıyın.", dropped: "Vazgeçtiğiniz ürünler burada saklanır; istediğiniz an geri alabilirsiniz." },
  },
  en: {
    title: "My list", lead: "Products you liked. Each shows its next step; change its status as you go.",
    removed: "Removed from the list.", moved: s => `Moved to "${s}".`, down: "The list couldn't be opened. Try again shortly.",
    findCta: "Find products", atSave: "When saved", perSale: "/ sale", savedOn: d => `Saved ${d}`,
    supplier: "Supplier", rivals: "Competitors", move: "Change status:", addNote: "Add note", editNote: "Edit note",
    notePlaceholder: "e.g. sample arrived in 3 days, good quality", saveNote: "Save note", remove: "Remove from list",
    empty: { watching: "You're not watching any product", sample: "No sample requested yet", selling: "Nothing on sale yet", dropped: "Nothing dropped" },
    emptyHelp: { watching: "On a product page in [[Find|/discover]], tap ⭐ Add to my list.", sample: "Move a watched product here with \"📦 Sample requested\".",
      selling: "Move a product with a good sample to \"🛒 Selling\".", dropped: "Dropped products are kept here; bring them back any time." },
  },
};

export type STORE_T = {
  lead: string; prepTitle: (n: string) => string; prep: [string, string][]; writeAsk: (n: string, country: string) => string; writeCta: string;
  sellingTitle: string; sellingEmpty: string; openList: string; prepare: string; notReady: string; notReadyHelp: string;
};

const STORE_BASE: Record<Locale, STORE_T> = {
  tr: {
    lead: "Bulduğunuz ürünü satışa hazırlayın. Mağazanızı bağladığınızda ürünü taslak olarak ekleriz; siz onaylamadan yayına çıkmaz.",
    prepTitle: n => `"${n}" satışa hazırlık listesi`,
    prep: [
      ["Numune alın", "Tek adet sipariş verip kaliteyi, paketi ve kargo süresini kendiniz görün."],
      ["Fotoğrafları hazırlayın", "Tedarikçinin fotoğrafları başlangıç için yeter; kendi çektiğiniz fotoğraflar güven verir."],
      ["Başlık ve açıklama", "Ürünün ne işe yaradığını ilk cümlede söyleyin; ölçü, malzeme ve kutu içeriğini yazın."],
      ["Fiyat", "Ürün sayfasındaki \"önerilen satış fiyatı\" size satışın %25'ini bırakır; rakip fiyatlarına bakarak kesinleştirin."],
      ["Kargo ve iade", "Teslim süresini dürüst yazın; iade koşullarını açıkça belirtin."],
    ],
    writeAsk: (n, c) => `"${n}" için bir ürün sayfası yaz; müşteriler bu ülkede: ${c}. İçerik: başlık, kısa açıklama, 5 madde özellik ve SEO anahtar kelimeleri.`,
    writeCta: "Ürün sayfası metnini yapay zekâ yazsın",
    sellingTitle: "Satışa hazırladığınız ürünler", sellingEmpty: "[[Listem|/list]]'de \"Numune\" ya da \"Satışta\" olan ürün burada görünür.",
    openList: "Listem'i aç", prepare: "Hazırla",
    notReady: "Shopify bağlantısı henüz açılmadı.",
    notReadyHelp: "Mağazanızı bağlamak için uygulamanın Shopify'da bir kerelik kayıt olması gerekiyor; bunu biz yapıyoruz. Açıldığında buradan tek dokunuşla bağlayacaksınız. O zamana kadar yukarıdaki hazırlık listesini kullanabilirsiniz.",
  },
  en: {
    lead: "Get the product you found ready to sell. When your store is connected we add it as a draft; nothing goes live without your approval.",
    prepTitle: n => `Getting "${n}" ready to sell`,
    prep: [
      ["Order a sample", "Order one unit and check quality, packaging and delivery time yourself."],
      ["Prepare photos", "Supplier photos are fine to start; your own photos build trust."],
      ["Title and description", "Say what it does in the first sentence; add size, material and what's in the box."],
      ["Price", "The \"recommended price\" on the product page leaves you 25% of each sale; check competitors to settle it."],
      ["Shipping and returns", "State delivery time honestly and make the return terms clear."],
    ],
    writeAsk: (n, c) => `Write a product page for "${n}" for customers in ${c}: title, short description, 5 bullet features and SEO keywords.`,
    writeCta: "Let AI write the product page",
    sellingTitle: "Products you're getting ready to sell", sellingEmpty: "Products marked \"Sample\" or \"Selling\" in [[My list|/list]] appear here.",
    openList: "Open My list", prepare: "Prepare",
    notReady: "The Shopify connection isn't open yet.",
    notReadyHelp: "Connecting your store needs a one-time registration of this app with Shopify, which we handle. Once open, you'll connect here with one tap. Until then, use the checklist above.",
  },
};

// Spanish, German, French, Portuguese and Italian come from src/locales/journey.ts; a missing table falls back to English.
const EXTRA = ["es", "de", "fr", "pt", "it"] as const;
function all<T>(base: Record<Locale, T>, key: keyof JourneyTables): Record<FullLocale, T> {
  return { ...base, ...Object.fromEntries(EXTRA.map(l => [l, (JOURNEY_EXTRA[l]?.[key] as T | undefined) ?? base.en])) } as Record<FullLocale, T>;
}
export type JourneyTables = { HOME: HOME_T; STATUS: STATUS_T; ACT: ACT_T; LIST: LIST_T; STORE: STORE_T };
export const HOME = all(HOME_BASE, "HOME");
export const STATUS = all(STATUS_BASE, "STATUS");
export const ACT = all(ACT_BASE, "ACT");
export const LIST = all(LIST_BASE, "LIST");
export const STORE = all(STORE_BASE, "STORE");
