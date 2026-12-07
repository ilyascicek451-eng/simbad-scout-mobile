// Device-side reading (pure helpers, unit-tested in tests/device-reader.test.ts; no React, no native imports).
//
// The signed-in web app (inside the main WebView) asks the native shell to open ONE public marketplace search
// page with the user's own connection, for the user's own search. A hidden second WebView loads it without any
// of the user's cookies, a script keeps only the product cards and the page's structured data, and the result
// goes back to the web page, which posts it to the API itself. Nothing here signs in anywhere, nothing is kept
// on the phone, and a request from any page that is not Scout's own origin is refused.
//
// Bridge (fixed, shared with the web side):
//   web → native   {type:"scout.device.read", id, url, cards, domain, ready?}
//     ready: a pattern the page's visible text shows once its results are drawn (pages that fill in late, e.g. ad
//     libraries); the reader waits for it (at most MAX_READY_POLLS) instead of reading the empty frame
//   native → web   {type:"scout.device.page", id, ok:true, url, html} | {type:"scout.device.page", id, ok:false, reason}
//   hidden page → native   {type:"scout.device.extracted", html, url, title}

export const READ_TYPE = "scout.device.read";
export const PAGE_TYPE = "scout.device.page";
export const EXTRACTED_TYPE = "scout.device.extracted";

export const MAX_QUEUED = 3;
export const MAX_ACTIVE = 2;              // pages open at once, always of different sites (3 Dec: one at a time took 7–8 s each)
export const HOST_INTERVAL_MS = 3000;
export const PAGE_TIMEOUT_MS = 20_000;
export const MAX_HTML_CHARS = 1_500_000;
export const MAX_CARDS = 60;
export const SETTLE_MS = 1200;
export const POLL_MS = 500;
// Some sites answer first with a short error-status page whose own script then loads the real page (proved for
// Meta's Ad Library, 3 Dec: 403 with 481 bytes, then 200). An error status is therefore final only if nothing
// better arrives within HTTP_GRACE_MS; a page smaller than INTERIM_MAX_CHARS seen after it is that first page.
export const HTTP_GRACE_MS = 9000;
export const INTERIM_MAX_CHARS = 3000;
export const MAX_READY_POLLS = 30;       // with ``ready``: 1.2 s + 30 × 0.5 s + 0.5 s ≈ 17 s, still inside PAGE_TIMEOUT_MS
export const MAX_POLLS = 16;             // 1.2 s + 16 × 0.5 s + 0.5 s ≈ 10 s, well inside PAGE_TIMEOUT_MS

export type ReadRequest = { id: string; url: string; cards: string; domain: string; ready: string };
export type FailReason = "timeout" | "blocked" | "refused" | "failed";
export type PageReply =
  | { type: typeof PAGE_TYPE; id: string; ok: true; url: string; html: string }
  | { type: typeof PAGE_TYPE; id: string; ok: false; reason: FailReason };
export type Extracted = { html: string; url: string; title: string };

/** Runs before our own pages load: the web app sees that this shell can read pages on the device. */
export const CAPABILITY_SCRIPT = "window.__SCOUT_DEVICE_READER__ = 3; true;"   // 2: understands ``ready`` · 3: reads two sites at once;

const HOSTNAME = /^(?=.{4,120}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
const ID = /^[A-Za-z0-9_.:-]{1,120}$/;

/** A message from the main WebView → a read request, or null when it is anything else / malformed. */
export function parseReadRequest(raw: unknown): ReadRequest | null {
  if (typeof raw !== "string" || raw.length > 4000) return null;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const m = data as Record<string, unknown>;
  if (m.type !== READ_TYPE) return null;
  if (typeof m.id !== "string" || !ID.test(m.id)) return null;
  if (typeof m.url !== "string" || m.url.length > 2000) return null;
  if (typeof m.domain !== "string") return null;
  const cards = typeof m.cards === "string" ? m.cards.slice(0, 600) : "";
  const ready = typeof m.ready === "string" && m.ready.length <= 200 ? m.ready : "";
  return { id: m.id, url: m.url, cards, domain: m.domain.toLowerCase(), ready };
}

export function sameOrigin(url: string | null | undefined, appUrl: string): boolean {
  try { return new URL(String(url)).origin === new URL(appUrl).origin && new URL(appUrl).protocol === "https:"; }
  catch { return false; }
}

export function hostOnDomain(host: string, domain: string): boolean {
  host = host.toLowerCase();
  return HOSTNAME.test(domain) && (host === domain || host.endsWith("." + domain));
}

/** Is this address a public https page of the task's own site (no credentials, no odd port)? */
export function pageOnDomain(url: string, domain: string): boolean {
  let u: URL;
  try { u = new URL(url); } catch { return false; }
  return u.protocol === "https:" && !u.username && !u.password && (u.port === "" || u.port === "443")
    && hostOnDomain(u.hostname, domain);
}

/** May this request be served? Only when Scout's own page asked, for a public https page of the named site. */
export function acceptable(request: ReadRequest, pageUrl: string | null | undefined, appUrl: string): boolean {
  return sameOrigin(pageUrl, appUrl) && HOSTNAME.test(request.domain) && pageOnDomain(request.url, request.domain);
}

/** What the hidden WebView may navigate to while reading one task (redirects stay on the site; no app links). */
export function navigationAllowed(url: string, domain: string): boolean {
  return url === "about:blank" || pageOnDomain(url, domain);
}

/** At most MAX_ACTIVE pages at a time and never two of one site, at most MAX_QUEUED waiting, HOST_INTERVAL_MS
 *  between two pages of the same site. */
export class ReadQueue {
  private waiting: ReadRequest[] = [];
  private active = new Map<string, ReadRequest>();
  private lastByHost = new Map<string, number>();
  private clock: () => number;

  constructor(clock: () => number = Date.now) { this.clock = clock; }

  /** false = refused (queue full or the same id is already known). */
  offer(request: ReadRequest): boolean {
    if (this.waiting.length >= MAX_QUEUED) return false;
    if (this.active.has(request.id) || this.waiting.some(r => r.id === request.id)) return false;
    this.waiting.push(request);
    return true;
  }

  /** The oldest running page, or null. */
  get current(): ReadRequest | null { return this.active.values().next().value ?? null; }
  isActive(id: string): boolean { return this.active.has(id); }
  get running(): ReadRequest[] { return [...this.active.values()]; }
  get size(): number { return this.waiting.length; }

  /** The next request that may start now; or how long to wait; or null when nothing is waiting, the reader is
   *  full, or every waiting page is of a site that is being read right now. */
  next(): { request: ReadRequest } | { waitMs: number } | null {
    if (this.active.size >= MAX_ACTIVE || this.waiting.length === 0) return null;
    const busy = new Set([...this.active.values()].map(r => r.domain));
    const now = this.clock();
    let shortest = Infinity;
    for (let i = 0; i < this.waiting.length; i++) {
      if (busy.has(this.waiting[i].domain)) continue;
      const last = this.lastByHost.get(this.waiting[i].domain);
      const wait = last === undefined ? 0 : Math.max(0, last + HOST_INTERVAL_MS - now);
      if (wait === 0) {
        const [request] = this.waiting.splice(i, 1);
        this.active.set(request.id, request);
        this.lastByHost.set(request.domain, now);
        return { request };
      }
      shortest = Math.min(shortest, wait);
    }
    return shortest === Infinity ? null : { waitMs: shortest };
  }

  /** The running page is done (whatever the outcome); pacing counts from now. */
  finish(id: string): void {
    const done = this.active.get(id);
    if (!done) return;
    this.lastByHost.set(done.domain, this.clock());
    this.active.delete(id);
  }

  /** Drop everything (signed out / shell closed); returns the ids that never got an answer. */
  clear(): string[] {
    const ids = [...this.active.keys(), ...this.waiting.map(r => r.id)];
    this.waiting = [];
    this.active.clear();
    return ids;
  }
}

const ROBOT_WALL = /captcha|robot check|are you a human|access denied|just a moment|attention required|unusual traffic|güvenlik doğrulaması|verify you are|pardon our interruption/i;

/** Did the site show a robot / security wall instead of products? (title always; body only on a nearly empty page) */
export function looksBlocked(title: string, html: string): boolean {
  return ROBOT_WALL.test(title) || (html.length < 6000 && ROBOT_WALL.test(html));
}

/** A JS string/JSON literal that is safe inside injected script text (cannot close a script tag or a template). */
export function safeLiteral(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/`/g, "\\u0060")
    .replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

/** The script the hidden WebView runs after the page loaded: keep only public product facts, then report back. */
export function extractionScript(cards: string, ready = ""): string {
  return `(function () {
  if (window.__scoutExtracting) { return; }
  window.__scoutExtracting = true;
  var CARDS = ${safeLiteral(cards)};
  var READY = null;
  try { if (${safeLiteral(ready)}) { READY = new RegExp(${safeLiteral(ready)}, "i"); } } catch (e) { READY = null; }
  var MAX = ${MAX_HTML_CHARS}, MAX_CARDS = ${MAX_CARDS};
  function send(html) {
    try {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: ${safeLiteral(EXTRACTED_TYPE)},
        html: String(html || "").slice(0, MAX), url: String(location.href), title: String(document.title || "").slice(0, 300) }));
    } catch (e) {}
  }
  function attr(value) { return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
  function build() {
    var parts = ["<html><head><title>" + attr(document.title || "") + "</title>"];
    var metas = document.querySelectorAll('meta[property^="og:"], meta[property^="product:"], meta[name="price"], meta[itemprop]');
    for (var i = 0; i < metas.length && i < 80; i++) {
      var m = metas[i], key = m.getAttribute("property") ? "property" : m.getAttribute("name") ? "name" : "itemprop";
      parts.push('<meta ' + key + '="' + attr(m.getAttribute(key) || "") + '" content="' + attr(m.getAttribute("content") || "") + '">');
    }
    parts.push("</head><body>");
    var scripts = document.querySelectorAll("script");
    for (var j = 0; j < scripts.length; j++) {
      var s = scripts[j], type = (s.getAttribute("type") || "").toLowerCase(), text = s.textContent || "";
      if (!text || text.length > 900000) { continue; }
      var safe = text.replace(/<\\/script/gi, "<\\\\/script");
      if (type === "application/ld+json") { parts.push('<script type="application/ld+json">' + safe + "</" + "script>"); }
      else if (s.id === "__NEXT_DATA__") { parts.push('<script id="__NEXT_DATA__" type="application/json">' + safe + "</" + "script>"); }
      else if (/^\\s*(window\\.)?__[A-Z_]+(STATE|DATA|PROPS)__\\s*=/.test(text) || /^\\s*window\\[["']__[A-Za-z_-]+(STATE|DATA|PROPS)(__)?["']\\]\\s*=/.test(text)) { parts.push("<script>" + safe + "</" + "script>"); }
    }
    var found = [];
    try { found = CARDS ? document.querySelectorAll(CARDS) : []; } catch (e) { found = []; }
    if (found.length) {
      for (var k = 0; k < found.length && k < MAX_CARDS; k++) {
        var card = found[k].cloneNode(true);
        strip(card);
        parts.push(card.outerHTML);
      }
    } else if (document.body) {
      var body = document.body.cloneNode(true);
      strip(body);
      parts.push(body.innerHTML);
    }
    parts.push("</body></html>");
    return parts.join("\\n");
  }
  function strip(root) {
    var base = "header, nav, footer, aside, form, input, select, textarea, button, iframe, noscript, style, svg, script, link, [type=\\"password\\"]";
    var drop;
    try {
      drop = root.querySelectorAll(base + ', [class*="account" i], [class*="login" i], [class*="signin" i], [class*="user-menu" i], [id*="account" i], [id*="login" i], [id*="signin" i]');
    } catch (e) {
      drop = root.querySelectorAll(base + ', [class*="account"], [class*="login"], [class*="signin"], [id*="account"], [id*="login"], [id*="signin"]');
    }
    for (var i = drop.length - 1; i >= 0; i--) { if (drop[i].parentNode) { drop[i].parentNode.removeChild(drop[i]); } }
    var all = root.querySelectorAll("[value]");
    for (var j = 0; j < all.length; j++) { all[j].removeAttribute("value"); }
  }
  function run() {
    try { window.scrollTo(0, Math.min(document.body ? document.body.scrollHeight : 0, 2400)); } catch (e) {}
    setTimeout(function () { try { send(build()); } catch (e) { send(""); } }, 500);
  }
  // Pages drawn by scripts fill in after "load": wait until the number of links and pictures stops changing
  // (checked every ${POLL_MS} ms, at most ${MAX_POLLS} times), then read. A plain page costs one extra second.
  var polls = 0, last = -1;
  function settle() {
    var n = 0;
    try { n = document.body.getElementsByTagName("a").length + document.body.getElementsByTagName("img").length; } catch (e) {}
    polls++;
    if (READY) {
      // a page that draws its results late: wait until its own text shows them and the page has stopped growing;
      // a small scroll now and then makes it load what it only loads when looked at
      var seen = false;
      try { seen = READY.test(document.body.innerText || ""); } catch (e) {}
      if ((seen && n === last) || polls >= ${MAX_READY_POLLS}) { run(); return; }
      try { window.scrollTo(0, polls % 2 ? 900 : 0); } catch (e) {}
      last = n;
      setTimeout(settle, ${POLL_MS});
      return;
    }
    if ((n > 20 && n === last) || polls >= ${MAX_POLLS}) { run(); return; }
    last = n;
    setTimeout(settle, ${POLL_MS});
  }
  setTimeout(settle, ${SETTLE_MS});
})(); true;`;
}

/** After an error status: is this extracted page only the short first page (so the reader keeps waiting)? */
export function interimPage(sawHttpError: boolean, page: Extracted): boolean {
  return sawHttpError && page.html.length < INTERIM_MAX_CHARS;
}

/** A message from the hidden WebView → the extracted page, or null. */
export function parseExtracted(raw: unknown): Extracted | null {
  if (typeof raw !== "string") return null;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!data || typeof data !== "object") return null;
  const m = data as Record<string, unknown>;
  if (m.type !== EXTRACTED_TYPE || typeof m.html !== "string" || typeof m.url !== "string") return null;
  return { html: m.html.slice(0, MAX_HTML_CHARS), url: m.url, title: typeof m.title === "string" ? m.title : "" };
}

export function failure(id: string, reason: FailReason): PageReply {
  return { type: PAGE_TYPE, id, ok: false, reason };
}

/** The reply for a finished page: the reduced page, or why there is none (robot wall, left the site, empty). */
export function replyFor(request: ReadRequest, page: Extracted): PageReply {
  if (!pageOnDomain(page.url, request.domain)) return failure(request.id, "refused");
  if (looksBlocked(page.title, page.html)) return failure(request.id, "blocked");
  if (page.html.length < 200) return failure(request.id, "failed");
  return { type: PAGE_TYPE, id: request.id, ok: true, url: page.url, html: page.html.slice(0, MAX_HTML_CHARS) };
}

/** Script for the MAIN WebView: hand the reply to the web page as a "message" event (data is a JSON string). */
export function replyScript(reply: PageReply): string {
  return `try { window.dispatchEvent(new MessageEvent("message", { data: ${safeLiteral(JSON.stringify(reply))} })); } catch (e) {} true;`;
}
