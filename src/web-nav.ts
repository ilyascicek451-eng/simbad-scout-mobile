/** Back button and "where was I" for the signed-in web view (owner, 29-30 Nov: back must go one page back, not out of
 *  the app; reopening must not always start at the home page).
 *  The WebView cannot tell that a page change of the web app happened (client-side routing), so the web page reports
 *  every path change itself and the app keeps its own stack of visited paths. */
export const NAV_TYPE = "simbad-nav";
export const HOME_PATH = "/";
const MAX_STACK = 40;

/** Injected before the page loads: reports the path on every client-side route change. */
export const NAV_SCRIPT = `(function(){
  if (window.__simbadNav) return; window.__simbadNav = true;
  function post(){ try { window.ReactNativeWebView.postMessage(JSON.stringify({type:"${NAV_TYPE}",path:location.pathname+location.search})); } catch(e) {} }
  var ps = history.pushState, rs = history.replaceState;
  history.pushState = function(){ var r = ps.apply(this, arguments); setTimeout(post, 0); return r; };
  history.replaceState = function(){ var r = rs.apply(this, arguments); setTimeout(post, 0); return r; };
  window.addEventListener("popstate", post); window.addEventListener("pageshow", post);
  document.addEventListener("DOMContentLoaded", post);
  post();
})(); true;`;

export function parseNav(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 600) return null;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const m = data as Record<string, unknown>;
  if (m.type !== NAV_TYPE || typeof m.path !== "string") return null;
  return m.path.startsWith("/") && !m.path.startsWith("//") && m.path.length <= 500 ? m.path : null;
}

/** Sign-in and hand-off pages are never part of the stack. */
export function trackable(path: string): boolean {
  return !(path.startsWith("/auth/") || path === "/login" || path.startsWith("/login?") || path.startsWith("/register"));
}

/** A reported path either goes back one step (it equals the previous entry) or is a new page on top. */
export function pushPath(stack: readonly string[], path: string): string[] {
  if (!trackable(path)) return [...stack];
  const top = stack[stack.length - 1];
  if (top === path) return [...stack];
  if (stack.length > 1 && stack[stack.length - 2] === path) return stack.slice(0, -1);
  return [...stack, path].slice(-MAX_STACK);
}

/** What the Android back key does: one page back, from another page to Today, and only on Today the app closes. */
export function backAction(stack: readonly string[]): "history" | "home" | "exit" {
  if (stack.length > 1) return "history";
  const top = stack[stack.length - 1];
  return top && top !== HOME_PATH && trackable(top) ? "home" : "exit";
}

/** A saved path is reopened only when it is recent and an ordinary page of the app. */
export const RESTORE_MAX_AGE_MS = 30 * 60 * 1000;
export function restorable(saved: string | null, savedAt: number, now: number): string | null {
  if (!saved || now - savedAt > RESTORE_MAX_AGE_MS || now < savedAt) return null;
  if (!saved.startsWith("/") || saved.startsWith("//") || saved === HOME_PATH || !trackable(saved)) return null;
  return saved.length <= 500 ? saved : null;
}

/** One page back in the web app; when the page did not change shortly after (the app's own history and the
 *  browser's disagree), go to Today instead of doing nothing. */
export const BACK_SCRIPT = `(function(){var h=location.href;history.back();setTimeout(function(){if(location.href===h){location.assign("/");}},450);})(); true;`;

/** The phone can hand the app the same notification tap again when the app is reopened from the recent apps list.
 *  A notification opens the notification page once; its identifier is remembered. */
export function isNewNotificationTap(id: string | null | undefined, handled: string | null): boolean {
  return !!id && id !== handled;
}

/** Open announcement links from device notifications and keep other notifications in the inbox. */
export function notificationPath(path: unknown): string {
  return typeof path === "string" && /^\/notifications\/announcements\/[a-f0-9-]{36}\?via=push$/.test(path)
    ? path : "/notifications";
}
