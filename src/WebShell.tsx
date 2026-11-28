import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, Linking, Pressable, Text, View } from "react-native";
import { WebView, type WebViewNavigation } from "react-native-webview";
import { api } from "./api";
import { AUTH_WEB_URL } from "./google";
import { C } from "./ui";

/** The signed-in app is the website itself (owner, 28 Nov: "web and app must be the same version"). The native part
 *  only signs in (email or Google via the system browser) and hands the session to the WebView once.
 *  Links to other sites open in the phone's browser; signing out returns to the native sign-in screen. */
export function WebShell({ onSignedOut }: { onSignedOut: () => void }) {
  const ref = useRef<WebView>(null);
  const [failed, setFailed] = useState(false);
  // One-time, 2-minute code from the API (issue #147): the session token never travels in a URL or a form.
  const [code, setCode] = useState<string | null>(null);
  const getCode = useCallback(async () => {
    const r = await api<{ code: string }>("/v1/auth/mobile-handoff", { method: "POST" });
    if (r.ok) setCode(r.data.code);
    else if (r.status === 401) onSignedOut();
    else setFailed(true);
  }, [onSignedOut]);
  useEffect(() => { void getCode(); }, [getCode]);
  const [canBack, setCanBack] = useState(false);
  const host = new URL(AUTH_WEB_URL).host;

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (canBack) { ref.current?.goBack(); return true; }
      return false;
    });
    return () => sub.remove();
  }, [canBack]);

  const onRequest = useCallback((req: { url: string }) => {
    let url: URL;
    try { url = new URL(req.url); } catch { return false; }
    if (url.protocol === "about:" || url.protocol === "data:") return true;
    if (url.host !== host) { void Linking.openURL(req.url); return false; }
    if (url.pathname === "/login" || url.pathname === "/register") { onSignedOut(); return false; }
    return true;
  }, [host, onSignedOut]);

  if (failed) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 24, backgroundColor: C.bg }}>
    <Text style={{ color: C.ink, fontSize: 18, textAlign: "center" }}>İnternet bağlantısı yok gibi. / No connection.</Text>
    <Pressable accessibilityRole="button" onPress={() => { setFailed(false); setCode(null); void getCode(); }}
      style={{ minHeight: 52, paddingHorizontal: 24, borderRadius: 14, backgroundColor: C.gold, justifyContent: "center" }}>
      <Text style={{ color: C.onGold, fontWeight: "800" }}>↻ Tekrar dene / Retry</Text>
    </Pressable>
  </View>;

  if (!code) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}><ActivityIndicator color={C.gold} size="large" /></View>;

  return <WebView ref={ref} style={{ flex: 1, backgroundColor: C.bg }}
    source={{ uri: `${AUTH_WEB_URL}/auth/mobile/session?code=${encodeURIComponent(code)}`, headers: { "X-Simbad-App-Handoff": "1" } }}
    onShouldStartLoadWithRequest={onRequest}
    onNavigationStateChange={(s: WebViewNavigation) => setCanBack(s.canGoBack)}
    onError={() => setFailed(true)}
    startInLoadingState renderLoading={() => <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}><ActivityIndicator color={C.gold} size="large" /></View>}
    sharedCookiesEnabled domStorageEnabled allowsBackForwardNavigationGestures
    setSupportMultipleWindows={false} />;
}
