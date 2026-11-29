// Pure helper (unit-tested in tests/web-links.test.ts): what the WebView does with a navigation.
export type LinkAction = "load" | "external" | "signed_out" | "block";

/** Only https pages on Scout's own web origin load inside the app; the sign-in pages mean the web session ended;
 *  https/mailto/tel links elsewhere open outside the app; anything else (data:, javascript:, intent:, http
 *  downgrade) is blocked (audit 28 Nov). */
export function webLinkAction(raw: string, webUrl: string): LinkAction {
  let url: URL, origin: URL;
  try { url = new URL(raw); origin = new URL(webUrl); } catch { return "block"; }
  if (raw === "about:blank") return "load";
  if (url.origin === origin.origin) {
    return url.pathname === "/login" || url.pathname === "/register" ? "signed_out" : "load";
  }
  if (url.protocol === "https:" || url.protocol === "mailto:" || url.protocol === "tel:") return "external";
  return "block";
}

/** True when a WebView address means the web session ended. Checked on every navigation state change too, because a
 *  sign-out that redirects inside the page (history.pushState, server-action redirect) never asks
 *  onShouldStartLoadWithRequest; Android still reports the new address (doUpdateVisitedHistory → onLoadStart). */
export function webSessionEnded(raw: string | undefined, webUrl: string): boolean {
  return !!raw && webLinkAction(raw, webUrl) === "signed_out";
}
