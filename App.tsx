import {BrandHeader} from "./src/components/BrandHeader";
import { ProductSearchScreen } from "./src/screens/ProductSearch";
import { DiscoverScreen } from "./src/screens/Discover";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { BackHandler, Modal, Platform, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import {StatusBar as NativeStatusBar} from "react-native";
import { API, api, clearServerUrl, deleteToken, getToken, loadServerUrl, serverIsBuiltIn } from "./src/api";
import { DICTIONARIES, deviceLocale, isLocale, type Locale } from "./src/i18n";
import { loadLocale, saveLocale } from "./src/prefs";
import type { Me, Org } from "./src/types";
import { Alert, C, IS_LIGHT, Loading, N, P } from "./src/ui";
import { AssistantScreen } from "./src/screens/Assistant";
import { AUTH_BG, AuthScreen } from "./src/screens/Auth";
import { ServerScreen } from "./src/screens/Server";
import { SecurityScreen } from "./src/screens/Security";
import { NotificationsScreen } from "./src/screens/Notifications";
import { BillingScreen } from "./src/screens/Billing";
import { CompetitorsScreen, HomeScreen, MarketScreen, OpportunitiesScreen, ProductScreen, ReportsScreen, SettingsScreen,
  StoreScreen, SuppliersScreen } from "./src/screens/Main";

import {AUTH_WEB_URL, onGoogleReturn, resumeGoogleSignIn} from "./src/google";
import { TodayScreen } from "./src/screens/Today";
import { MyListScreen } from "./src/screens/MyList";
import { JourneyStoreScreen } from "./src/screens/Store";
import { MarketingScreen, SECTION_COPY, SupplyScreen } from "./src/screens/Sections";
import { WebShell } from "./src/WebShell";

type Route = { screen: string; params: Record<string, string> };
// Alttaki 5 sekme (web ile aynı yolculuk) ve "⋯ Daha fazla" altındaki uzman araçları; hepsi geçmişi sıfırlar
const TABS = ["home", "discover", "supply", "store", "marketing"] as const;
const MORE = ["list", "assistant", "connections", "ads", "research", "opportunities", "market", "competitors", "trends", "taxes", "myResearch", "suppliers", "reports", "notifications", "settings"] as const;
const MENU = [...TABS, ...MORE] as const;
const TAB_LABEL = {
  tr: { home: ["🏠", "Bugün"], discover: ["🔍", "Ürün Bul"], supply: ["🏭", "Tedarik"], store: ["🏪", "Mağazam"], marketing: ["📣", "Pazarlama"] },
  en: { home: ["🏠", "Today"], discover: ["🔍", "Find"], supply: ["🏭", "Supply"], store: ["🏪", "My store"], marketing: ["📣", "Marketing"] },
  es: { home: ["🏠", "Hoy"], discover: ["🔍", "Buscar"], supply: ["🏭", "Suministro"], store: ["🏪", "Mi tienda"], marketing: ["📣", "Marketing"] },
  de: { home: ["🏠", "Heute"], discover: ["🔍", "Finden"], supply: ["🏭", "Beschaffung"], store: ["🏪", "Mein Shop"], marketing: ["📣", "Marketing"] },
  fr: { home: ["🏠", "Aujourd’hui"], discover: ["🔍", "Trouver"], supply: ["🏭", "Approvision."], store: ["🏪", "Ma boutique"], marketing: ["📣", "Marketing"] },
  pt: { home: ["🏠", "Hoje"], discover: ["🔍", "Encontrar"], supply: ["🏭", "Fornecimento"], store: ["🏪", "Minha loja"], marketing: ["📣", "Marketing"] },
  it: { home: ["🏠", "Oggi"], discover: ["🔍", "Trova"], supply: ["🏭", "Fornitura"], store: ["🏪", "Il mio negozio"], marketing: ["📣", "Marketing"] },
} as const;

/** Kenar boşlukları (çentik, durum çubuğu, Android gezinme çubuğu) bütün uygulama için bir kez ölçülür. */
export default function App() {
  return <SafeAreaProvider><Root /></SafeAreaProvider>;
}

function Root() {
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollView>(null);
  // Ekranın kendi içindeki geri adımı (ör. Ürün Bul'da ürün → sonuçlar → seçimler); true dönerse geri orada yapıldı
  const inner = useRef<(() => boolean) | null>(null);
  const [locale, setLocaleState] = useState<Locale>(deviceLocale);
  // Seçilen dil telefonda saklanır; seçilmediyse telefonun dili kullanılır
  useEffect(() => { void loadLocale().then(saved => { if (isLocale(saved)) setLocaleState(saved); }); }, []);
  const setLocale = useCallback((l: Locale) => { setLocaleState(l); void saveLocale(l); }, []);
  const t = DICTIONARIES[locale];
  const [me, setMe] = useState<Me | null>(null);
  const [org, setOrg] = useState<Org | null>(null);
  const [checking, setChecking] = useState(true);
  const [webToken, setWebToken] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [history, setHistory] = useState<Route[]>([{ screen: "home", params: {} }]);
  const route = history[history.length - 1];

  const [, setServerVersion] = useState(0);
  const loadMe = useCallback(async () => {
    setChecking(true);
    await loadServerUrl();
    await resumeGoogleSignIn();
    setServerVersion(v => v + 1);
    if (!API.url || !(await getToken())) { setMe(null); setChecking(false); return; }
    const r = await api<Me>("/v1/me");
    if (r.ok) { setMe(r.data); setOrg(o => r.data.organizations.find(x => x.id === o?.id) ?? r.data.organizations[0] ?? null); setWebToken(await getToken()); }
    else { if (r.status === 401) await deleteToken(); setMe(null); }
    setChecking(false);
  }, []);
  useEffect(() => { loadMe(); }, [loadMe]);
  // A Google sign-in finished after the app had stopped waiting (two-step code typed in the Authenticator app)
  useEffect(() => onGoogleReturn(() => { void loadMe(); }), [loadMe]);

  // Sekmeler ve uzman araçları yeni bir yol başlatır ama nereden gelindiği saklanır; geri hep bir önceki yere döner
  const nav = useCallback((screen: string, params: Record<string, string> = {}) => {
    setMenuOpen(false);
    inner.current = null;
    setHistory(h => {
      const top = h[h.length - 1];
      if (top.screen === screen && JSON.stringify(top.params) === JSON.stringify(params)) return h;
      return [...h, { screen, params }].slice(-30);
    });
  }, []);
  // Yeni ekran en üstten başlar (önceki ekranın kaydırması taşınmaz)
  useEffect(() => { scroller.current?.scrollTo({ y: 0, animated: false }); }, [history.length, route.screen]);
  /** Geri: önce ekranın kendi adımı, sonra bir önceki ekran, en sonda Bugün. Uygulamadan çıkılacaksa false. */
  const goBack = useCallback((): boolean => {
    if (inner.current?.()) return true;
    if (history.length > 1) { inner.current = null; setHistory(h => h.slice(0, -1)); return true; }
    if (route.screen !== "home") { inner.current = null; setHistory([{ screen: "home", params: {} }]); return true; }
    return false;
  }, [history.length, route.screen]);
  const setInnerBack = useCallback((fn: (() => boolean) | null) => { inner.current = fn; }, []);

  // Android'in geri tuşu ekrandaki "‹ Geri" ile aynı yolu izler; Bugün'de uygulamadan çıkar
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => goBack());
    return () => sub.remove();
  }, [goBack]);

  async function logout() {
    await api("/v1/auth/logout", { method: "POST" });
    await deleteToken();
    setMe(null);
    setHistory([{ screen: "home", params: {} }]);
  }

  async function changeServer() {
    await api("/v1/auth/logout", { method: "POST" });
    await deleteToken();
    await clearServerUrl();
    setMe(null);
    setHistory([{ screen: "home", params: {} }]);
    loadMe();
  }

  async function accountDeleted() {
    await deleteToken();
    setMe(null);
    setHistory([{ screen: "home", params: {} }]);
  }

  let body: React.ReactNode;
  if (checking) body = <Loading text={t.loading} />;
  else if (!API.url) body = API.problem === "insecure" && serverIsBuiltIn()
    ? <Alert text={t.insecureApi} /> : <ServerScreen t={t} onSaved={loadMe} />;
  else if (!me || !org) body = <AuthScreen t={t} locale={locale} onLocale={setLocale} onSignedIn={loadMe} />;
  else {
    const props = { t, locale, org, nav };
    const key = JSON.stringify(route.params);   // aynı ekran yeni seçimlerle açılınca baştan kurulur
    const screens: Record<string, React.ReactNode> = {
      home: <TodayScreen locale={locale} org={org} nav={nav} name={(me.user.display_name ?? "").split(" ")[0]} />,
      discover: <DiscoverScreen key={key} locale={locale} org={org} nav={nav} params={route.params} setBack={setInnerBack} />,
      list: <MyListScreen locale={locale} org={org} nav={nav} />,
      supply: <SupplyScreen locale={locale} org={org} nav={nav} />,
      store: <JourneyStoreScreen key={key} locale={locale} org={org} nav={nav} params={route.params} />,
      marketing: <MarketingScreen locale={locale} org={org} nav={nav} />,
      assistant: <AssistantScreen key={key} t={t} locale={locale} org={org} nav={nav} params={route.params} />,
      research: <HomeScreen {...props} />, opportunities: <OpportunitiesScreen {...props} />, market: <MarketScreen {...props} />,
      competitors: <CompetitorsScreen {...props} />, suppliers: <SuppliersScreen {...props} params={route.params} />,
      reports: <ReportsScreen {...props} />, shopify: <StoreScreen {...props} />,
      notifications: <NotificationsScreen t={t} locale={locale} org={org} />,
      settings: <SettingsScreen t={t} me={me} org={org} locale={locale} onLocale={setLocale} onOrg={setOrg} onLogout={logout} onDeleted={accountDeleted} nav={nav} />,
      billing: <BillingScreen t={t} org={org} />,
      security: <SecurityScreen t={t} locale={locale} onSignedOut={accountDeleted} />,
      search: <ProductSearchScreen {...props} params={route.params} />,
      product: <ProductScreen {...props} params={route.params} />,
      connections: <WebTool locale={locale} path="/connections" icon="🔗" title="Connections" />,
      ads: <WebTool locale={locale} path="/ads" icon="📢" title="My ads" />,
      storeWizard: <WebTool locale={locale} path="/store/wizard" icon="🪄" title="Store Wizard" />,
      ebay: <WebTool locale={locale} path="/store/ebay" icon="📦" title="eBay" />,
      trends: <WebTool locale={locale} path="/trends" icon="📈" title="Trends" />,
      taxes: <WebTool locale={locale} path="/taxes" icon="🧾" title="VAT" />,
      myResearch: <WebTool locale={locale} path="/my-research" icon="🗂️" title="My research" />,
    };
    body = screens[route.screen] ?? screens.home;
  }

  const signedIn = !!me && !!org && !!API.url;
  // The sign-in screen is always navy, like the website's sign-in page
  const onAuth = !checking && !!API.url && !signedIn;
  // Signed in: the app shows the website itself, so both are always the same version (owner, 28 Nov).
  if (signedIn && webToken && serverIsBuiltIn()) return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}>
      <StatusBar style={IS_LIGHT ? "dark" : "light"} />
      <WebShell t={t} locale={locale} onSignedOut={() => { setWebToken(null); void logout(); }} />
    </View>);
  const tabs = TAB_LABEL[locale];
  const moreName = (k: string) => k === "list" ? SECTION_COPY[locale].list : k === "assistant" ? SECTION_COPY[locale].ask
    : k === "research" ? (locale === "tr" ? "Ürün araştır (ayrıntılı)" : "Product research (detailed)") : t[k as keyof typeof t] ?? k;
  const section = (tabs as Record<string, readonly [string, string]>)[route.screen]?.[1] ?? moreName(route.screen);
  return (
    <View style={{ flex: 1, backgroundColor: signedIn ? C.bg : onAuth ? AUTH_BG : N.bg, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
      <StatusBar style={onAuth ? "light" : IS_LIGHT ? "dark" : "light"} />
      {signedIn ? (
        <View>
          <BrandHeader appName={t.appName} section={String(section)}
            menuLabel={locale === "tr" ? "Daha fazla" : "More"} openLabel={locale === "tr" ? "Uzman araçları ve ayarlar" : "Expert tools and settings"}
            expanded={menuOpen} onOpen={() => setMenuOpen(true)} />
          <Modal visible={menuOpen} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setMenuOpen(false)}>
            <View style={{flex:1,backgroundColor:C.bg,paddingTop:insets.top,paddingBottom:insets.bottom}}>
              <View style={{padding:16,borderBottomWidth:1,borderColor:C.line}}>
                <Pressable accessibilityRole="button" accessibilityLabel={locale === "tr" ? "Menüyü kapat" : "Close menu"} onPress={() => setMenuOpen(false)} style={{minHeight:48,justifyContent:"center"}}>
                  <Text style={{color:C.gold,fontSize:20,fontWeight:"700"}}>✕ {locale === "tr" ? "Menüyü kapat" : "Close menu"}</Text>
                </Pressable>
              </View>
              <ScrollView contentContainerStyle={{padding:16,paddingBottom:48,gap:8}}>
                <Text accessibilityRole="header" style={{color:C.ink,fontSize:20,fontWeight:"800"}}>{locale === "tr" ? "Uzman araçları" : "Expert tools"}</Text>
                <Text style={{color:C.muted,fontSize:14}}>{locale === "tr" ? "Ayrıntılı araştırma ekranları. Günlük işler alttaki sekmelerde." : "Detailed research screens. Everyday work is in the tabs below."}</Text>
                {MORE.map(key => <Pressable key={key} accessibilityRole="button" accessibilityState={{selected:route.screen === key}} onPress={() => nav(key)}
                  style={{minHeight:52,padding:14,borderRadius:12,backgroundColor:route.screen === key ? C.deep : C.panel}}>
                  <Text style={{color:route.screen === key ? C.gold : C.ink,fontSize:18,flexShrink:1}}>{moreName(key)}</Text>
                </Pressable>)}
              </ScrollView>
            </View>
          </Modal>
        </View>
      ) : null}
      {org && signedIn ? <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12,minHeight:52,paddingHorizontal:16,
        borderBottomWidth:1,borderColor:C.line}}>
        {route.screen !== "home" || history.length > 1 ? <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={() => { goBack(); }}
          style={({pressed})=>({minHeight:44,paddingHorizontal:14,borderRadius:12,borderWidth:2,borderColor:C.gold,justifyContent:"center",flexShrink:0,
            backgroundColor:pressed?C.pick:"transparent"})}>
          <Text style={{color:C.gold,fontSize:16,fontWeight:"800"}}>‹ {t.back}</Text>
        </Pressable> : <View />}
        <Text numberOfLines={1} accessibilityLabel={`${t.organization}: ${org.name}`} style={{color:C.muted,fontSize:12,flexShrink:1}}>{locale === "tr" ? "İşletme · " : "Workspace · "}{org.name}</Text>
      </View> : null}
      <ScrollView ref={scroller} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 12 }}>
        {body}
        {API.url && !serverIsBuiltIn() ? (
          <Pressable accessibilityRole="button" onPress={changeServer} style={{ minHeight: 48, justifyContent: "center" }}>
            <Text style={{ color: C.gold }}>{t.serverChange} ({API.url.replace("https://", "")})</Text>
          </Pressable>) : null}
      </ScrollView>
      {signedIn ? <View accessibilityRole="tablist" style={{ flexDirection: "row", borderTopWidth: 1, borderColor: C.line, backgroundColor: C.panel,
        paddingBottom: Math.max(insets.bottom, 4) }}>
        {TABS.map(k => { const on = route.screen === k; const [icon, name] = tabs[k];
          return <Pressable key={k} accessibilityRole="tab" accessibilityLabel={name} accessibilityState={{ selected: on }} onPress={() => nav(k)}
            style={({ pressed }) => ({ flex: 1, minHeight: 60, alignItems: "center", justifyContent: "center", gap: 2,
              backgroundColor: pressed ? C.pick : "transparent", borderTopWidth: 3, borderColor: on ? C.gold : "transparent" })}>
            <Text style={{ fontSize: 20 }}>{icon}</Text>
            <Text numberOfLines={1} style={{ color: on ? C.gold : C.muted, fontSize: 12, fontWeight: on ? "800" : "600" }}>{name}</Text>
          </Pressable>; })}
      </View> : null}
    </View>
  );
}

function WebTool({ locale, path, icon, title }: { locale: Locale; path: string; icon: string; title: string }) {
  return <View style={{ gap: 12 }}><Text accessibilityRole="header" style={{ color: C.ink, fontSize: 28, fontWeight: "800" }}>{icon} {title}</Text>
    <P muted>{locale === "tr" ? "Bu araç güvenli uygulama içi tarayıcıda açılır; dönüşte kaldığınız yer korunur." : "This tool opens in the secure in-app browser; your place is kept when you return."}</P>
    <Pressable accessibilityRole="button" onPress={() => void import("expo-web-browser").then(x => x.openBrowserAsync(`${AUTH_WEB_URL}${path}`))}
      style={{ minHeight: 54, borderRadius: 14, backgroundColor: C.gold, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: C.onGold, fontWeight: "800" }}>{locale === "tr" ? "Aç" : "Open"} ›</Text>
    </Pressable></View>;
}
