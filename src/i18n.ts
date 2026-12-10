// Turkish and English are complete; Spanish, German, French, Portuguese and Italian translate the English dictionary
// key by key (src/locales) and fall back to English for anything not translated yet.
import { de } from "./locales/de.ts";
import { es } from "./locales/es.ts";
import { fr } from "./locales/fr.ts";
import { it } from "./locales/it.ts";
import { pt } from "./locales/pt.ts";

export const LOCALES = ["tr", "en", "es", "de", "fr", "pt", "it"] as const;
export type Locale = (typeof LOCALES)[number];
export type TextLocale = "tr" | "en";
export const LANGUAGE_NAMES: Record<Locale, string> = {
  tr: "Türkçe", en: "English", es: "Español", de: "Deutsch", fr: "Français", pt: "Português", it: "Italiano",
};
const INTL_TAGS: Record<Locale, string> = { tr: "tr-TR", en: "en-GB", es: "es-ES", de: "de-DE", fr: "fr-FR", pt: "pt-BR", it: "it-IT" };
export const base = (locale: Locale): TextLocale => (locale === "tr" ? "tr" : "en");
export const intlTag = (locale: Locale): string => INTL_TAGS[locale];
export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}
/** The phone's language ("es-MX", "pt_BR"…) → a supported locale; anything else → English. */
export function localeFromLanguage(tag: string): Locale {
  const code = tag.toLowerCase().split(/[-_]/)[0];
  return isLocale(code) ? code : "en";
}
/** Language of the phone, read from the JavaScript engine's own locale data (no extra permission or library). */
export function deviceLocale(): Locale {
  try { return localeFromLanguage(Intl.DateTimeFormat().resolvedOptions().locale ?? ""); } catch { return "en"; }
}

const tr = {
  googleContinue: "Google ile devam et", googleFailed: "Google girişi tamamlanamadı. Tekrar deneyin.",
  googleLinkRequired: "Bu e-postayla bir hesabınız var. Önce parolanızla giriş yapın; Ayarlar’dan Google hesabınızı bağlayın.",
  googleLinked: "Google hesabı bağlı", googleLink: "Google hesabını bağla", googleLinkHint: "Güvenli web ayarları açılır. Aynı hesabınıza giriş yapıp Google’ı bağladıktan sonra uygulamaya geri dönün.",
  googleDeleteConfirm: "Hesabımı ve verilerimi silmeyi onaylıyorum", googleFreshLogin: "Silmeden önce Google ile yeniden doğrula",
  appName: "SIMBAD Scout", tagline: "Satacak ürünü bul, mağazanı yönet",
  home: "Ana Sayfa", discover: "Ürün Bul", opportunities: "Fırsatlar", market: "Pazar Analizi", competitors: "Rakipler",
  suppliers: "Tedarikçiler", reports: "Raporlar", store: "Mağazam", settings: "Ayarlar",
  login: "Giriş yap", register: "Hesap oluştur", logout: "Çıkış yap", email: "E-posta", password: "Parola",
  organization: "İşletme adı", back: "Geri", loading: "Yükleniyor…", retry: "Tekrar dene", ws_offline: "İnternet bağlantısı yok gibi. Bağlantını kontrol edip tekrar dene.", ws_busy: "Scout şu an meşgul. Bir dakika sonra tekrar dene.",
  loginFailed: "E-posta veya parola hatalı.", tooMany: "Çok fazla deneme. Daha sonra tekrar deneyin.",
  registered: "Kayıt alındı. Şimdi giriş yapabilirsiniz.", apiMissing: "API adresi ayarlanmadı (EXPO_PUBLIC_API_URL).",
  apiDown: "Scout'a şu an ulaşılamıyor. Birkaç dakika sonra tekrar deneyin.", insecureApi: "Güvenli olmayan (http) API adresi yalnızca geliştirme sürümünde kullanılabilir.",
  todayNew: "Bugünün değerlendirmeleri", top3: "En güçlü üç aday", lastResearch: "Son araştırma", never: "Henüz yok",
  alerts: "Önemli uyarılar", sources: "Veri kaynakları", none: "Henüz yok",
  noSources: "Hiçbir canlı veri kaynağı bağlı değil. Araştırmalar 'engellendi' olarak biter.",
  userOnly: "Puanlar yalnızca kullanıcı girdisi, doğrulanmamış kanıtlara dayanıyor.",
  noScores: "Henüz puanlanmış ürün yok.",
  demand: "Talep", competition: "Rekabet", supply: "Tedarik", profit: "Kâr", status: "Durum", score: "Puan",
  confidence: "Kanıt güvenilirliği", viewAnalysis: "Analizi Gör", findSuppliers: "Tedarikçileri Bul", watch: "Takibe Al",
  computing: "Hesaplanamadı (maliyet eksik)", notScored: "Puanlanmadı", unknown: "Bilinmiyor",
  newJob: "Yeni araştırma", query: "Arama ifadesi", country: "Ülke (ör. Türkiye veya TR)", start: "Başlat",
  queued: "Görev kuyruğa alındı.", queueNotConfigured: "Görev kaydedildi; kuyruk yapılandırılmadığı için henüz çalışmayacak.",
  reportsIntro: "Günlük ve haftalık raporlar her gün kendiliğinden oluşur; PDF/CSV olarak [[web uygulamasındaki Raporlar sayfasından|web:/reports]] indirilir. Aşağıda önerilerin gerçek sonuçlarla karşılaştırması var.",
  evaluated: "Değerlendirilen", insufficientSample: "Örneklem yetersiz; doğruluk iddiası yok.",
  storeIntro: "Shopify bağlantısı henüz yok. Mağazanızda hiçbir değişiklik yapılmaz.",
  account: "Hesap", language: "Dil", fontHint: "Yazı boyutu, Android ayarlarındaki yazı boyutunu izler.",
  reasons: "Gerekçeler", scoreNow: "Şimdi puanla", disclaimer: "Puanlar yön göstericidir; satış veya kazanç garantisi değildir.",
  devBuild: "Beta sürümü — görüşleriniz bizim için değerli.",
  langPick: "Dil seçin", fb_open: "Görüş gönder", fb_intro: "Ne iyi, ne eksik? Kısaca yazın; doğrudan ekibe ulaşır.", fb_category: "Konu", fb_bug: "Hata", fb_idea: "Öneri", fb_other: "Diğer", fb_message: "Mesajınız", fb_messageHint: "En az 10 karakter yazın.", fb_email: "E-posta (isteğe bağlı)", fb_emailHint: "Yanıt almak isterseniz yazın.",
  fb_shotAdd: "Ekran görüntüsü ekle (isteğe bağlı)", fb_shotAdded: "Ekran görüntüsü eklendi", fb_shotRemove: "Ekran görüntüsünü kaldır", fb_noPhotos: "Fotoğraflara erişim izni verilmedi. Telefon ayarlarından izin verip tekrar deneyin.", fb_shotBig: "Bu görsel çok büyük. Başka bir ekran görüntüsü seçin.", fb_send: "Gönder", fb_sending: "Gönderiliyor…", fb_thanks: "Teşekkürler, aldık.", fb_close: "Kapat", fb_errShort: "Mesajınız çok kısa. Lütfen birkaç kelime daha yazın.", fb_errLong: "Mesajınız çok uzun. Lütfen biraz kısaltın.", fb_errEmail: "E-posta adresi doğru görünmüyor. Düzeltin ya da boş bırakın.", fb_errShot: "Ekran görüntüsü gönderilemedi. Başka bir görsel seçin ya da görselsiz gönderin.", fb_errMany: "Kısa sürede çok fazla görüş gönderdiniz. Bir saat sonra tekrar deneyin.", fb_errOther: "Gönderilemedi. Lütfen biraz sonra tekrar deneyin.",
  deleteAccount: "Hesabımı kalıcı olarak sil", deleteWarning: "Hesabınız ve tek üyesi olduğunuz işletmelerin tüm verileri kalıcı olarak silinir. Geri alınamaz.",
  transferFirst: "Paylaşılan bir işletmenin tek sahibisiniz. Önce sahipliği devredin.", exportHint: "Verilerinizi [[web uygulamasındaki Ayarlar ekranından|web:/settings/privacy]] indirebilirsiniz.",
  assistant: "Asistan", asIntro: "Asistan yalnızca kayıtlı verilerinizden yanıt verir, sizin yetkilerinizle işlem yapar ve bitmemiş işi bitti diye göstermez.",
  asPlaceholder: "Ne araştırmak istersiniz?", asSend: "Gönder", asEmpty: "Henüz mesaj yok.", asYou: "Siz", asBot: "Asistan",
  asExamples: "Örnekler", asRefresh: "Yenile",
  server: "Sunucu adresi", serverHint: "Canlı test ortamının verdiği https:// adresini yapıştırın.",
  serverSave: "Sunucuya bağlan", serverBad: "Bu adreste SİMBAD SCOUT sunucusu bulunamadı.", serverChange: "Sunucuyu değiştir",
  notifications: "Bildirimler", ntUnread: "okunmamış", ntMarkAll: "Tümünü okundu say",
  ntPushOff: "Anlık bildirim (push) henüz ayarlanmadı; bildirimler burada saklanıyor.",
  nt_strong_opportunity: "Yeni güçlü fırsat: {product} ({country}) — {score}/100", nt_demand_rise: "Talep artışı: {product} ({country})",
  nt_competition_rise: "Rekabet arttı: {product} ({country}) {from} → {to}",
  nt_favorite_price: "{product} için fiyat değişti.",
  nt_favorite_stock: "{product} için stok değişti.",
  nt_favorite_both: "{product} için fiyat ve stok değişti.",
  nt_supplier_price_change: "Tedarikçi fiyatı değişti: {product} · {supplier} {old} → {new} {currency}",
  nt_stock_issue: "Stok sorunu: {product} · {supplier} ({stock})", nt_daily_report: "Günlük rapor hazır",
  sec_title: "Güvenlik", sec_intro: "Açık oturumlar, parola değiştirme ve son hesap etkinliği.", sec_open: "Güvenliği aç",
  sec_sessions: "Açık oturumlar", sec_thisDevice: "Bu cihaz", sec_since: "Giriş",
  sec_signOutDevice: "Bu cihazdan çıkış yap", sec_signOutOthers: "Diğer tüm cihazlardan çıkış yap",
  sec_signedOut: "Seçilen oturumlar kapatıldı.", sec_activity: "Son hesap etkinliği",
  sec_failedHint: "Tanımadığınız başarısız girişler görüyorsanız parolanızı değiştirin ve diğer cihazlardan çıkış yapın.",
  sec_unknownDevice: "Bilinmeyen cihaz", sec_script: "Sunucu / betik", sec_app: "SİMBAD Android uygulaması",
  sec_changePassword: "Parolayı değiştir", sec_currentPassword: "Mevcut parola", sec_newPassword: "Yeni parola",
  sec_pwChanged: "Parolanız değiştirildi. Diğer tüm cihazlardan çıkış yapıldı.", sec_pwWrong: "Mevcut parola hatalı.",
  sec_pwOthersOut: "Değiştirince diğer tüm cihazlardan çıkış yapılır.",
  passwordRules: "Parola en az 12 karakter olmalı; e-posta adınızı, yaygın parolaları (ör. Parola123456), klavye dizilerini (qwerty, 123456…) ve tekrarları içermemeli.",
  sec_ev_login: "Giriş yapıldı", sec_ev_failed: "Başarısız giriş denemesi", sec_ev_blocked: "Kilitliyken giriş denendi",
  sec_ev_locked: "Hesap geçici olarak kilitlendi", sec_ev_logout: "Çıkış yapıldı", sec_ev_logoutAll: "Tüm cihazlardan çıkış yapıldı",
  sec_ev_revoked: "Bir oturum kapatıldı", sec_ev_revokedOthers: "Diğer cihazlardan çıkış yapıldı",
  sec_ev_pwChanged: "Parola değiştirildi", sec_ev_pwFailed: "Parola değiştirme denemesi başarısız",
  gs_title: "Başlangıç rehberi", gs_progress: "{done}/{total} adım tamam", gs_done: "tamamlandı",
  gs_source: "Bir veri kaynağı bağlansın", gs_source_hint: "Gerçek pazar verisi için sunucuya en az bir kaynak anahtarı (ör. YouTube) eklenmeli. Bu adımı hesap sahibi yapar.",
  gs_product: "İlk ürün fikrinizi ekleyin", gs_product_hint: "[[Asistana|/assistant]] ya da [[Fırsatlar|/opportunities]] sayfasına ürün adını yazın.",
  gs_research: "İlk araştırmayı başlatın", gs_research_hint: "[[Pazar analizi|/market]] ekranında konu ve ülke yazıp başlatın.",
  gs_report: "İlk raporunuzu oluşturun", gs_report_hint: "Günlük rapor her gün kendiliğinden de oluşur.",
  er_400: "İstek geçersiz. Bilgileri kontrol edip tekrar deneyin.", er_401: "Oturumunuzun süresi doldu. Lütfen yeniden giriş yapın.",
  er_403: "Bu işlem için yetkiniz yok ya da girdiğiniz parola hatalı.", er_404: "Kayıt bulunamadı; silinmiş olabilir.",
  er_409: "Bu işlem şu anki durumla çakışıyor (ör. zaten yapılmış). Yenileyip tekrar deneyin.",
  er_413: "Gönderilen veri çok büyük.", er_422: "Bazı alanlar geçersiz. Zorunlu alanları ve biçimleri kontrol edin.",
  er_429: "Çok fazla istek ya da günlük sınır doldu. Biraz bekleyip tekrar deneyin.",
  er_5xx: "Sunucuda geçici bir sorun oluştu. Birkaç dakika sonra tekrar deneyin.",
  jx_completed: "Araştırma tamamlandı: {n} gözlem toplandı. Sonuçlar puanlanınca [[Fırsatlar|/opportunities]]'da görünür.",
  jx_noSources: "Hiçbir veri kaynağı bağlı olmadığı için araştırma yapılamadı — uydurma sonuç üretilmez. Hesap sahibinin sunucuya en az bir kaynak anahtarı (ör. YouTube) eklemesi gerekiyor; sonra “Yeniden dene” yeterli.",
  jx_budget: "Bağlı kaynaklar ücretli ve aylık veri bütçeniz 0 olduğu için hiçbir şey alınmadı.",
  jx_rateLimited: "Kaynağın günlük ücretsiz kotası doldu. Yarın tekrar deneyin (ücretli pakete otomatik geçilmez).",
  jx_region: "Bağlı kaynaklar bu ülkeyi desteklemiyor ya da ülke seçilmedi. Bir hedef ülke yazıp tekrar deneyin.",
  jx_failed: "Araştırma bir hata nedeniyle tamamlanamadı (kod: {code}). Tekrar deneyin.",
  jx_running: "Araştırma sırada veya çalışıyor. Birazdan yenileyin.",
  jx_quota: "Bugünkü araştırma hakkınız doldu. Yarın yeniden deneyin.", jx_retry: "Yeniden dene",
  rp_explain: "Öneriler, sonraki 30/60/90 günde kaydedilen gerçek satış sonuçlarıyla karşılaştırılır. “İyi gitti” = en az 10 sipariş ve kâr. Yalnızca öneriden sonra başlayan sonuçlar sayılır.",
  rp_after: "{n} gün sonra", rp_precision: "isabet oranı",
  rp_tp: "Önerildi ve iyi gitti", rp_fp: "Önerildi ama iyi gitmedi", rp_fn: "Önerilmedi ama iyi gitti", rp_tn: "Önerilmedi, iyi de gitmedi",
  rp_none: "Henüz değerlendirilecek öneri yok. Puanlanmış bir ürünün sayfasında [[satış sonucunu girdikçe|web:/opportunities]] burası dolar.",
  otpLabel: "Doğrulama kodu", otpHint: "Yalnızca iki adımlı doğrulama açıksa: uygulamadaki 6 haneli kod ya da bir kurtarma kodu. Parolanızı unuttuysanız [[“Parolamı unuttum”|web:/forgot-password]] sayfasını kullanın.",
  forgot: "Parolamı unuttum", forgotTitle: "Şifrenizi sıfırlayın", forgotIntro: "Hesabınızın e-postasını yazın; şifrenizi yenilemeniz için bir bağlantı gönderelim. Bağlantı e-postanızda, tarayıcıda açılır.",
  sendLink: "Sıfırlama bağlantısı gönder", resetSent: "Bu e-postayla bir hesap varsa sıfırlama bağlantısı gönderdik. Gelen kutunuza (ve gereksiz klasörüne) bakın.",
  privacyPolicy: "Gizlilik politikası", termsOfService: "Kullanım şartları", accountDeletionInfo: "Hesap silme",
  backToLogin: "Girişe dön", showPw: "Parolayı göster", hidePw: "Parolayı gizle", noAccountShort: "Hesabınız yok mu?", haveAccountShort: "Hesabınız var mı?", orEmail: "ya da e-postayla",
  mfaRequired: "Bu hesapta iki adımlı doğrulama açık. Kimlik doğrulama uygulamanızdaki 6 haneli kodu da yazın.",
  mfaInvalid: "Doğrulama kodu geçersiz ya da daha önce kullanılmış. Telefonunuzdaki saatin doğru olduğundan emin olun.",
  notVerified: "Giriş için önce e-posta adresinizi doğrulamanız gerekiyor. Gelen kutunuzdaki bağlantıyı açın.",
  billing: "Abonelik", bl_intro: "Paketler, limitler ve abonelik (test modu).", bl_open: "Aboneliği aç",
  bl_testMode: "TEST MODU — gerçek ödeme alınmaz, kart bilgisi istenmez.",
  bl_playNote: "Gerçek ödeme açıldığında Android'de ödeme Google Play üzerinden alınacak. Şu an hiçbir ödeme alınmıyor.",
  bl_current: "Mevcut paket", bl_until: "Dönem sonu", bl_cancelAt: "Dönem sonunda iptal edilecek",
  bl_cancel: "Aboneliği dönem sonunda iptal et", bl_resume: "İptali geri al", bl_confirmPassword: "Onay için parolanız",
  bl_wrongPassword: "Parola doğrulanamadı.", bl_ownerOnly: "Aboneliği yalnızca işletme sahibi değiştirebilir.",
  bl_plan_free: "Ücretsiz", bl_plan_starter: "Başlangıç", bl_plan_professional: "Profesyonel", bl_plan_business: "İşletme",
  bl_limits: "Günde {jobs} araştırma · {schedules} zamanlanmış araştırma · günde {ai} asistan isteği · {stores} mağaza bağlantısı",
  bl_freeNote: "Ücretsiz paket; ödeme yok.", bl_price: "{amount} USD / ay (test)", bl_noPrice: "Fiyat henüz belirlenmedi",
  bl_buy: "Test olarak satın al", bl_bought: "Test aboneliği etkin: {plan}. Gerçek ödeme alınmadı.", bl_isCurrent: "Mevcut paketiniz",
  nt_weekly_report: "Haftalık rapor hazır", nt_system_alert: "Sistem uyarısı: araştırma görevi sorunlu ({kind}) — {query}",
};

export type Dict = typeof tr;

const en: Dict = {
  googleContinue: "Continue with Google", googleFailed: "Google sign-in could not be completed. Please try again.",
  googleLinkRequired: "An account already uses this email. Sign in with your password, then link Google in Settings.",
  googleLinked: "Google account linked", googleLink: "Link Google account", googleLinkHint: "Secure web settings will open. Sign in to the same account and link Google, then return to the app.",
  googleDeleteConfirm: "I confirm deletion of my account and data", googleFreshLogin: "Verify with Google before deleting",
  appName: "SIMBAD Scout", tagline: "Find products to sell, run your store",
  home: "Home", discover: "Find products", opportunities: "Opportunities", market: "Market analysis", competitors: "Competitors",
  suppliers: "Suppliers", reports: "Reports", store: "My store", settings: "Settings",
  login: "Sign in", register: "Create account", logout: "Sign out", email: "Email", password: "Password",
  organization: "Business name", back: "Back", loading: "Loading…", retry: "Retry", ws_offline: "You seem to be offline. Check your connection and try again.", ws_busy: "Scout is busy right now. Try again in a minute.",
  loginFailed: "Incorrect email or password.", tooMany: "Too many attempts. Try again later.",
  registered: "Registration received. You can sign in now.", apiMissing: "API address not set (EXPO_PUBLIC_API_URL).",
  apiDown: "Scout can't be reached right now. Please try again in a few minutes.", insecureApi: "An insecure (http) API address is only allowed in development builds.",
  todayNew: "Evaluated today", top3: "Top three candidates", lastResearch: "Last research", never: "None yet",
  alerts: "Important alerts", sources: "Data sources", none: "None yet",
  noSources: "No live data source is connected. Research ends as 'blocked'.",
  userOnly: "Scores rely only on user-entered, unverified evidence.",
  noScores: "No scored products yet.",
  demand: "Demand", competition: "Competition", supply: "Supply", profit: "Profit", status: "Status", score: "Score",
  confidence: "Evidence confidence", viewAnalysis: "View analysis", findSuppliers: "Find suppliers", watch: "Watch",
  computing: "Not computable (costs missing)", notScored: "Not scored", unknown: "Unknown",
  newJob: "New research", query: "Search phrase", country: "Country (e.g. Germany or DE)", start: "Start",
  queued: "Job queued.", queueNotConfigured: "Job saved; the queue is not configured, so it will not run yet.",
  reportsIntro: "Daily and weekly reports are created automatically; download them as PDF/CSV from [[Reports in the web app|web:/reports]]. Below, suggestions are compared with real outcomes.",
  evaluated: "Evaluated", insufficientSample: "Sample too small; no accuracy claim.",
  storeIntro: "Shopify is not connected yet. Nothing in your store is changed.",
  account: "Account", language: "Language", fontHint: "Text size follows the Android font size setting.",
  reasons: "Reasons", scoreNow: "Score now", disclaimer: "Scores are indicative; not a sales or profit guarantee.",
  devBuild: "Beta — your feedback helps us improve.",
  langPick: "Choose a language", fb_open: "Send feedback", fb_intro: "What works, what is missing? Write a few words; it goes straight to the team.", fb_category: "Topic", fb_bug: "Problem", fb_idea: "Idea", fb_other: "Other", fb_message: "Your message", fb_messageHint: "Write at least 10 characters.", fb_email: "Email (optional)", fb_emailHint: "Add it if you would like a reply.",
  fb_shotAdd: "Add a screenshot (optional)", fb_shotAdded: "Screenshot added", fb_shotRemove: "Remove screenshot", fb_noPhotos: "Access to photos was not allowed. Allow it in your phone settings and try again.", fb_shotBig: "This image is too large. Choose another screenshot.", fb_send: "Send", fb_sending: "Sending…", fb_thanks: "Thank you, we got it.", fb_close: "Close", fb_errShort: "Your message is too short. Please write a few more words.", fb_errLong: "Your message is too long. Please shorten it a little.", fb_errEmail: "The email address does not look right. Fix it or leave it empty.", fb_errShot: "The screenshot could not be sent. Choose another image or send without one.", fb_errMany: "You have sent a lot of feedback in a short time. Try again in an hour.", fb_errOther: "Could not send. Please try again in a moment.",
  deleteAccount: "Permanently delete my account", deleteWarning: "Your account and all data of organizations where you are the only member are permanently deleted. This cannot be undone.",
  transferFirst: "You are the only owner of a shared organization. Transfer ownership first.", exportHint: "You can download your data from [[Settings in the web app|web:/settings/privacy]].",
  assistant: "Assistant", asIntro: "The assistant answers only from your stored data, acts with your permissions and never shows unfinished work as done.",
  asPlaceholder: "What would you like to research?", asSend: "Send", asEmpty: "No messages yet.", asYou: "You", asBot: "Assistant",
  asExamples: "Examples", asRefresh: "Refresh",
  server: "Server address", serverHint: "Paste the https:// address printed by the live test environment.",
  serverSave: "Connect to server", serverBad: "No SİMBAD SCOUT server found at this address.", serverChange: "Change server",
  notifications: "Notifications", ntUnread: "unread", ntMarkAll: "Mark all as read",
  ntPushOff: "Push notifications are not set up yet; notifications are kept here.",
  nt_strong_opportunity: "New strong opportunity: {product} ({country}) — {score}/100", nt_demand_rise: "Demand rising: {product} ({country})",
  nt_competition_rise: "Competition up: {product} ({country}) {from} → {to}",
  nt_favorite_price: "The price of {product} changed.",
  nt_favorite_stock: "Stock for {product} changed.",
  nt_favorite_both: "The price and stock for {product} changed.",
  nt_supplier_price_change: "Supplier price changed: {product} · {supplier} {old} → {new} {currency}",
  nt_stock_issue: "Stock issue: {product} · {supplier} ({stock})", nt_daily_report: "Daily report ready",
  sec_title: "Security", sec_intro: "Active sessions, password change and recent account activity.", sec_open: "Open security",
  sec_sessions: "Active sessions", sec_thisDevice: "This device", sec_since: "Signed in",
  sec_signOutDevice: "Sign out this device", sec_signOutOthers: "Sign out all other devices",
  sec_signedOut: "The selected sessions were signed out.", sec_activity: "Recent account activity",
  sec_failedHint: "If you see failed sign-ins you don't recognise, change your password and sign out other devices.",
  sec_unknownDevice: "Unknown device", sec_script: "Server / script", sec_app: "SİMBAD Android app",
  sec_changePassword: "Change password", sec_currentPassword: "Current password", sec_newPassword: "New password",
  sec_pwChanged: "Your password was changed. All other devices were signed out.", sec_pwWrong: "The current password is incorrect.",
  sec_pwOthersOut: "Changing it signs out all other devices.",
  passwordRules: "Use at least 12 characters, without your email name, common passwords (e.g. Password123), keyboard runs (qwerty, 123456…) or repeats.",
  sec_ev_login: "Signed in", sec_ev_failed: "Failed sign-in attempt", sec_ev_blocked: "Sign-in tried while locked",
  sec_ev_locked: "Account temporarily locked", sec_ev_logout: "Signed out", sec_ev_logoutAll: "Signed out everywhere",
  sec_ev_revoked: "A session was signed out", sec_ev_revokedOthers: "Signed out other devices",
  sec_ev_pwChanged: "Password changed", sec_ev_pwFailed: "Failed password change",
  gs_title: "Getting started", gs_progress: "{done}/{total} steps done", gs_done: "done",
  gs_source: "Connect a data source", gs_source_hint: "Real market data needs at least one source key (e.g. YouTube) on the server. The account owner does this step.",
  gs_product: "Add your first product idea", gs_product_hint: "Tell the [[assistant|/assistant]], or use [[Opportunities|/opportunities]].",
  gs_research: "Start your first research", gs_research_hint: "On [[Market analysis|/market]], type a topic and country and start.",
  gs_report: "Create your first report", gs_report_hint: "The daily report is also created automatically every day.",
  er_400: "The request was not valid. Check the details and try again.", er_401: "Your session has expired. Please sign in again.",
  er_403: "You don't have permission for this, or the password you entered is wrong.", er_404: "Not found; it may have been deleted.",
  er_409: "This conflicts with the current state (e.g. it was already done). Refresh and try again.",
  er_413: "The data sent is too large.", er_422: "Some fields are not valid. Check the required fields and formats.",
  er_429: "Too many requests or a daily limit was reached. Wait a little and try again.",
  er_5xx: "The server had a temporary problem. Try again in a few minutes.",
  jx_completed: "Research finished: {n} observations collected. Results appear under [[Opportunities|/opportunities]] once scored.",
  jx_noSources: "No data source is connected, so nothing could be researched — no made-up results are produced. The account owner must add at least one source key (e.g. YouTube) on the server; then just retry.",
  jx_budget: "The connected sources are paid and your monthly data budget is 0, so nothing was fetched.",
  jx_rateLimited: "The source's free daily quota is used up. Try again tomorrow (no automatic paid upgrade).",
  jx_region: "The connected sources do not cover this country, or no country was chosen. Enter a target country and retry.",
  jx_failed: "The research could not finish because of an error (code: {code}). Please retry.",
  jx_running: "The research is queued or running. Refresh in a moment.",
  jx_quota: "Today's research allowance is used up. Try again tomorrow.", jx_retry: "Retry",
  rp_explain: "Suggestions are compared with the real sales results recorded over the next 30/60/90 days. “Did well” = at least 10 orders and a profit. Only results that start after the suggestion count.",
  rp_after: "After {n} days", rp_precision: "hit rate",
  rp_tp: "Suggested and did well", rp_fp: "Suggested but did not do well", rp_fn: "Not suggested but did well", rp_tn: "Not suggested, did not do well",
  rp_none: "Nothing to evaluate yet. This fills in as you [[record sales results|web:/opportunities]] on scored products.",
  otpLabel: "Verification code", otpHint: "Only if two-step verification is on: the 6-digit code from the app, or a recovery code. Forgot your password? Use [[“Forgot password”|web:/forgot-password]].",
  forgot: "Forgot password", forgotTitle: "Reset your password", forgotIntro: "Type your account's email; we send a link to set a new password. The link opens in your browser.",
  sendLink: "Send reset link", resetSent: "If an account uses this email, we sent a reset link. Check your inbox (and spam).",
  privacyPolicy: "Privacy policy", termsOfService: "Terms of service", accountDeletionInfo: "Account deletion",
  backToLogin: "Back to sign in", showPw: "Show password", hidePw: "Hide password", noAccountShort: "No account yet?", haveAccountShort: "Already have an account?", orEmail: "or with email",
  mfaRequired: "Two-step verification is on for this account. Also enter the 6-digit code from your authenticator app.",
  mfaInvalid: "The code is invalid or already used. Make sure the time on your phone is correct.",
  notVerified: "Verify your e-mail address before signing in. Open the link in your inbox.",
  billing: "Subscription", bl_intro: "Plans, limits and subscription (test mode).", bl_open: "Open subscription",
  bl_testMode: "TEST MODE — no real payment is taken and no card is requested.",
  bl_playNote: "When real payments are enabled, Android payments will go through Google Play. No payment is taken now.",
  bl_current: "Current plan", bl_until: "Period ends", bl_cancelAt: "Will cancel at period end",
  bl_cancel: "Cancel at period end", bl_resume: "Undo cancellation", bl_confirmPassword: "Your password to confirm",
  bl_wrongPassword: "Password could not be confirmed.", bl_ownerOnly: "Only the organization owner can change the subscription.",
  bl_plan_free: "Free", bl_plan_starter: "Starter", bl_plan_professional: "Professional", bl_plan_business: "Business",
  bl_limits: "{jobs} research jobs a day · {schedules} schedules · {ai} assistant requests a day · {stores} store connections",
  bl_freeNote: "Free plan; no payment.", bl_price: "{amount} USD / month (test)", bl_noPrice: "No price set yet",
  bl_buy: "Buy in test mode", bl_bought: "Test subscription active: {plan}. No real payment was taken.", bl_isCurrent: "Your current plan",
  nt_weekly_report: "Weekly report ready", nt_system_alert: "System alert: research job problem ({kind}) — {query}",
};

export const PARTIAL: Record<Exclude<Locale, TextLocale>, Partial<Dict>> = { es, de, fr, pt, it };
export const DICTIONARIES: Record<Locale, Dict> = {
  tr, en,
  ...Object.fromEntries(Object.entries(PARTIAL).map(([l, d]) => [l, { ...en, ...d }])) as Record<Exclude<Locale, TextLocale>, Dict>,
};

const LABELS: Record<TextLocale, Record<string, string>> = {
  tr: { discovered: "Keşfedildi", researching: "Araştırılıyor", needs_verification: "Doğrulama gerekli",
        strong_candidate: "Güçlü fırsat adayı", commercially_viable: "Ticari açıdan uygun", rejected: "Elendi",
        rising: "Yükseliyor", mixed: "Çelişkili", flat_or_falling: "Durgun / düşüyor", insufficient_evidence: "Kanıt yetersiz",
        low: "Düşük", medium: "Orta", high: "Yüksek", unknown: "Bilinmiyor", eligible: "Uygun", ineligible: "Uygun değil",
        pending: "Bekliyor", running: "Çalışıyor", completed: "Tamamlandı", failed: "Başarısız",
        blocked: "Engellendi (kaynak yok)", not_connected: "Bağlı değil", credentials_present_unverified: "Anahtar var, doğrulanmadı" },
  en: { discovered: "Discovered", researching: "Researching", needs_verification: "Needs verification",
        strong_candidate: "Strong candidate", commercially_viable: "Commercially viable", rejected: "Rejected",
        rising: "Rising", mixed: "Mixed", flat_or_falling: "Flat / falling", insufficient_evidence: "Insufficient evidence",
        low: "Low", medium: "Medium", high: "High", unknown: "Unknown", eligible: "Eligible", ineligible: "Ineligible",
        pending: "Pending", running: "Running", completed: "Completed", failed: "Failed",
        blocked: "Blocked (no source)", not_connected: "Not connected", credentials_present_unverified: "Key present, unverified" },
};

export function label(locale: Locale, value: string | null | undefined): string {
  const own = LABELS[base(locale)];
  if (value === null || value === undefined) return own.unknown;
  return own[value] ?? value;
}

/** Fill "{name}" placeholders; unknown placeholders stay visible. */
export function fill(template: string, params: Record<string, unknown>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => String(params[key] ?? whole));
}
