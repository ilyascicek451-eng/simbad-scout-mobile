import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, Linking, Pressable, Text, View } from "react-native";
import { WebView, type WebViewNavigation } from "react-native-webview";
import { api } from "./api";
import { AUTH_WEB_URL } from "./google";
import type { Dict, Locale } from "./i18n";
import { webLinkAction, webSessionEnded } from "./web-links";
import { DeviceReader, type DeviceReaderHandle } from "./DeviceReader";
import { CAPABILITY_SCRIPT, acceptable, failure, parseReadRequest, replyScript, type PageReply } from "./device-reader";
import { C } from "./ui";
import { ProductBrowser, parseProductBrowser, type BrowserRequest } from "./ProductBrowser";
import { isProfileCameraPage, PROFILE_CAMERA_CAPABILITY, takeProfilePhoto } from "./profile-camera";
import { createVideoShare, VIDEO_SHARE_CAPABILITY } from "./video-share";
import * as Notifications from "expo-notifications";
import { registerPushDevice } from "./push";
import * as SecureStore from "expo-secure-store";
import { BACK_SCRIPT, NAV_SCRIPT, backAction, isNewNotificationTap, notificationPath, parseNav, pushPath, restorable, trackable } from "./web-nav";

const LAST_PATH = "simbad.last_path";
const LAST_AT = "simbad.last_path_at";
const LAST_NOTIFICATION = "simbad.last_notification";

/** The signed-in app is the website itself (owner, 28 Nov: "web and app must be the same version"). The native part
 *  only signs in (email or Google via the system browser) and hands the session to the WebView once.
 *  Links to other sites open in the phone's browser; signing out returns to the native sign-in screen. */
export function WebShell({ onSignedOut, t, locale }: { onSignedOut: () => void; t: Dict; locale: Locale }) {
  const ref = useRef<WebView>(null);
  const [browser, setBrowser] = useState<BrowserRequest | null>(null);
  // "offline" (no network) and "busy" (server error) get different plain sentences (audit 28 Nov).
  const [failed, setFailed] = useState<false | "offline" | "busy">(false);
  // One-time, 2-minute code from the API (issue #147): the session token never travels in a URL or a form.
  const [code, setCode] = useState<string | null>(null);
  const getCode = useCallback(async () => {
    const r = await api<{ code: string }>("/v1/auth/mobile-handoff", { method: "POST" });
    if (r.ok) setCode(r.data.code);
    else if (r.status === 401) onSignedOut();
    else setFailed(r.status === 0 ? "offline" : "busy");
  }, [onSignedOut]);
  useEffect(() => { void getCode(); }, [getCode]);
  // Device-side reading: the web app (our own origin only) asks for one public marketplace page at a time; a
  // hidden, cookie-less WebView reads it with the user's own connection and the reduced page goes back to the web app.
  const reader = useRef<DeviceReaderHandle>(null);
  const pageUrl = useRef<string>("");
  const sendReply = useCallback((reply: PageReply) => { ref.current?.injectJavaScript(replyScript(reply)); }, []);
  // Pages visited in the web app (reported by the page itself): drives the Android back key and "reopen where I was".
  const stack = useRef<string[]>([]);
  const [videoShare] = useState(() => createVideoShare((id, ok) => {
    const detail = JSON.stringify({ id, ok });
    ref.current?.injectJavaScript(`window.dispatchEvent(new CustomEvent("scout-video-share", { detail: ${detail} })); true;`);
  }));
  useEffect(() => () => videoShare.reset(), [videoShare]);
  const cameraBusy = useRef(false);
  const onWebMessage = useCallback((event: { nativeEvent: { data: string; url?: string } }) => {
    const camera = /^scout[.]profileCamera:([0-9a-f-]{36})$/.exec(event.nativeEvent.data);
    if (camera) {
      const from = event.nativeEvent.url || pageUrl.current;
      if (cameraBusy.current || !isProfileCameraPage(from, AUTH_WEB_URL)) return;
      cameraBusy.current = true;
      void takeProfilePhoto().then(result => {
        const detail = JSON.stringify({ id: camera[1], ...result });
        ref.current?.injectJavaScript(`if (location.origin === ${JSON.stringify(new URL(AUTH_WEB_URL).origin)}
          && location.pathname === "/profile/account") {
          window.dispatchEvent(new CustomEvent("scout-profile-camera", { detail: ${detail} }));
        } true;`);
      }).finally(() => { cameraBusy.current = false; });
      return;
    }
    if (event.nativeEvent.data.startsWith('{"type":"scout.videoShare",')) {
      void videoShare.receive(event.nativeEvent.data, event.nativeEvent.url || pageUrl.current, AUTH_WEB_URL);
      return;
    }
    const path = parseNav(event.nativeEvent.data);
    if (path) {
      stack.current = pushPath(stack.current, path);
      if (trackable(path)) {
        void SecureStore.setItemAsync(LAST_PATH, path).catch(() => undefined);
        void SecureStore.setItemAsync(LAST_AT, String(Date.now())).catch(() => undefined);
      }
      return;
    }
    const product = parseProductBrowser(event.nativeEvent.data, event.nativeEvent.url || pageUrl.current, AUTH_WEB_URL);
    if (product) { setBrowser(product); return; }
    const request = parseReadRequest(event.nativeEvent.data);
    if (!request) return;
    const from = event.nativeEvent.url || pageUrl.current;
    if (!acceptable(request, from, AUTH_WEB_URL) || !reader.current?.read(request)) sendReply(failure(request.id, "refused"));
  }, [sendReply, videoShare]);
  // Signing out on the web (Settings → Sign out) signs the app out too (audit M2); only once per sign-out.
  const ended = useRef(false);
  const signOut = useCallback(() => {
    if (!ended.current) {
      ended.current = true;
      void SecureStore.deleteItemAsync(LAST_PATH).catch(() => undefined);
      void SecureStore.deleteItemAsync(LAST_AT).catch(() => undefined);
      onSignedOut();
    }
  }, [onSignedOut]);
  const onNavState = useCallback((s: WebViewNavigation) => {
    pageUrl.current = s.url;
    if (webSessionEnded(s.url, AUTH_WEB_URL)) signOut();
  }, [signOut]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!ready) return;
    void registerPushDevice(t.notifications);
    // A notification tap opens the notification page ONCE. After that the phone may still report the same tap
    // (reopening from the recent apps list); without this check the app always opened on the notification page.
    const open = async (response: Notifications.NotificationResponse | null) => {
      const id = response?.notification?.request?.identifier;
      let handled: string | null = null;
      try { handled = await SecureStore.getItemAsync(LAST_NOTIFICATION); } catch { /* none */ }
      if (!isNewNotificationTap(id, handled)) return false;
      void SecureStore.setItemAsync(LAST_NOTIFICATION, id as string).catch(() => undefined);
      const path = notificationPath(response?.notification.request.content.data?.path);
      ref.current?.injectJavaScript(`window.location.assign(${JSON.stringify(path)}); true;`);
      return true;
    };
    const sub = Notifications.addNotificationResponseReceivedListener(response => {
      Notifications.clearLastNotificationResponse();
      void open(response);
    });
    void (async () => {
      const last = Notifications.getLastNotificationResponse();
      if (last) {
        Notifications.clearLastNotificationResponse();
        if (await open(last)) return;
      }
      // Reopened after the phone closed the app: go back to the page that was open (recent only).
      try {
        const path = await SecureStore.getItemAsync(LAST_PATH);
        const at = Number(await SecureStore.getItemAsync(LAST_AT));
        const target = restorable(path, Number.isFinite(at) ? at : 0, Date.now());
        if (target) ref.current?.injectJavaScript(`window.location.assign(${JSON.stringify(target)}); true;`);
      } catch { /* nothing saved */ }
    })();
    return () => sub.remove();
  }, [ready, t.notifications]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      const action = backAction(stack.current);
      if (action === "history") { ref.current?.injectJavaScript(BACK_SCRIPT); return true; }
      if (action === "home") { ref.current?.injectJavaScript('window.location.assign("/"); true;'); return true; }
      return false;
    });
    return () => sub.remove();
  }, []);

  const onRequest = useCallback((req: { url: string }) => {
    const action = webLinkAction(req.url, AUTH_WEB_URL);
    if (action === "signed_out") { signOut(); return false; }
    if (action === "external") { Linking.openURL(req.url).catch(() => undefined); return false; }
    return action === "load";
  }, [signOut]);

  if (failed) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 24, backgroundColor: C.bg }}>
    <Text style={{ color: C.ink, fontSize: 18, textAlign: "center" }}>{failed === "offline" ? t.ws_offline : t.ws_busy}</Text>
    <Pressable accessibilityRole="button" onPress={() => { setFailed(false); setCode(null); void getCode(); }}
      style={{ minHeight: 52, paddingHorizontal: 24, borderRadius: 14, backgroundColor: C.gold, justifyContent: "center" }}>
      <Text style={{ color: C.onGold, fontWeight: "800" }}>↻ {t.retry}</Text>
    </Pressable>
  </View>;

  if (!code) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}><ActivityIndicator color={C.gold} size="large" /></View>;

  return <View style={{ flex: 1, backgroundColor: C.bg }}>
    <DeviceReader ref={reader} onReply={sendReply} />
    {browser && <ProductBrowser request={browser} app={AUTH_WEB_URL} close={() => setBrowser(null)} deliver={raw => {
      setBrowser(null);
      ref.current?.injectJavaScript(`window.location.hash = ${JSON.stringify(encodeURIComponent(raw))}; true;`);
    }} />}
    <WebView ref={ref} style={{ flex: 1, backgroundColor: C.bg }}
    injectedJavaScriptBeforeContentLoaded={CAPABILITY_SCRIPT + NAV_SCRIPT + VIDEO_SHARE_CAPABILITY + PROFILE_CAMERA_CAPABILITY} onMessage={onWebMessage}
    source={{ uri: `${AUTH_WEB_URL}/auth/mobile/session?code=${encodeURIComponent(code)}&lang=${locale}`, headers: { "X-Simbad-App-Handoff": "1" } }}
    onShouldStartLoadWithRequest={onRequest}
    onNavigationStateChange={onNavState}
    onLoadEnd={e => {
      const url = new URL(e.nativeEvent.url);
      if (url.origin === new URL(AUTH_WEB_URL).origin && !url.pathname.startsWith("/auth/") && url.pathname !== "/login") setReady(true);
    }}
    onError={() => setFailed("offline")}
    onHttpError={e => { if (e.nativeEvent.statusCode >= 500 && e.nativeEvent.url.startsWith(AUTH_WEB_URL)) setFailed("busy"); }}
    startInLoadingState renderLoading={() => <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}><ActivityIndicator color={C.gold} size="large" /></View>}
    sharedCookiesEnabled domStorageEnabled allowsBackForwardNavigationGestures
    setSupportMultipleWindows={false} />
  </View>;
}
