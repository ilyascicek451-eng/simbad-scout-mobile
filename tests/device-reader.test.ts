import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CAPABILITY_SCRIPT, HOST_INTERVAL_MS, HTTP_GRACE_MS, PAGE_TIMEOUT_MS, interimPage, MAX_ACTIVE, MAX_HTML_CHARS, MAX_QUEUED, ReadQueue, acceptable, extractionScript, failure,
  looksBlocked, navigationAllowed, parseExtracted, parseReadRequest, replyFor, replyScript, safeLiteral,
} from "../src/device-reader.ts";

const APP = "https://scout.example.com";
const msg = (over: Record<string, unknown> = {}) => JSON.stringify({ type: "scout.device.read", id: "t1",
  url: "https://www.trendyol.com/sr?q=yoga+mat", cards: ".p-card-wrppr", domain: "trendyol.com", ...over });
const req = (over: Record<string, unknown> = {}) => parseReadRequest(msg(over))!;

test("only a well-formed read request is parsed", () => {
  assert.deepEqual(parseReadRequest(msg()), { id: "t1", url: "https://www.trendyol.com/sr?q=yoga+mat", cards: ".p-card-wrppr", domain: "trendyol.com", ready: "" });
  assert.equal(parseReadRequest("not json"), null);
  assert.equal(parseReadRequest(msg({ type: "something.else" })), null);
  assert.equal(parseReadRequest(msg({ id: "a b<script>" })), null);
  assert.equal(parseReadRequest(msg({ url: 5 })), null);
  assert.equal(parseReadRequest(msg({ domain: undefined })), null);
  assert.equal(parseReadRequest(JSON.stringify([1])), null);
  assert.equal(parseReadRequest({ type: "scout.device.read" }), null);
  assert.equal(parseReadRequest(msg({ cards: 7 }))!.cards, "");
  assert.equal(parseReadRequest(msg({ domain: "Trendyol.COM" }))!.domain, "trendyol.com");
});

test("a request is served only for Scout's own page and a public https page of the named site", () => {
  assert.equal(acceptable(req(), `${APP}/find/abc`, APP), true);
  assert.equal(acceptable(req({ url: "https://trendyol.com/sr?q=x" }), `${APP}/find`, APP), true);
  assert.equal(acceptable(req(), "https://evil.example/find/abc", APP), false);              // another page asked
  assert.equal(acceptable(req(), "http://scout.example.com/find", APP), false);
  assert.equal(acceptable(req(), "", APP), false);
  assert.equal(acceptable(req({ url: "http://www.trendyol.com/sr?q=x" }), `${APP}/find`, APP), false);
  assert.equal(acceptable(req({ url: "https://www.hepsiburada.com/ara?q=x" }), `${APP}/find`, APP), false);
  assert.equal(acceptable(req({ url: "https://trendyol.com.evil.com/sr" }), `${APP}/find`, APP), false);
  assert.equal(acceptable(req({ url: "https://eviltrendyol.com/sr" }), `${APP}/find`, APP), false);
  assert.equal(acceptable(req({ url: "https://user:pw@www.trendyol.com/sr" }), `${APP}/find`, APP), false);
  assert.equal(acceptable(req({ url: "https://www.trendyol.com:8443/sr" }), `${APP}/find`, APP), false);
  assert.equal(acceptable(req({ url: "file:///etc/passwd", domain: "etc" }), `${APP}/find`, APP), false);
  assert.equal(acceptable(req({ url: "https://10.0.0.1/x", domain: "10.0.0.1" }), `${APP}/find`, APP), false);
  assert.equal(acceptable(req({ url: "https://localhost/x", domain: "localhost" }), `${APP}/find`, APP), false);
  assert.equal(acceptable(req({ url: "https://com/x", domain: "com" }), `${APP}/find`, APP), false);
});

test("the hidden page may only stay on the task's site", () => {
  assert.equal(navigationAllowed("https://www.trendyol.com/sr?q=x&pi=2", "trendyol.com"), true);
  assert.equal(navigationAllowed("about:blank", "trendyol.com"), true);
  assert.equal(navigationAllowed("https://accounts.google.com/", "trendyol.com"), false);
  assert.equal(navigationAllowed("intent://x#Intent;end", "trendyol.com"), false);
  assert.equal(navigationAllowed("market://details?id=x", "trendyol.com"), false);
  assert.equal(navigationAllowed("http://www.trendyol.com/", "trendyol.com"), false);
  assert.equal(navigationAllowed("javascript:alert(1)", "trendyol.com"), false);
});

test("one page of a site at a time, a short queue, and three seconds between pages of one site", () => {
  let now = 1000;
  const q = new ReadQueue(() => now);
  assert.equal(q.next(), null);
  assert.equal(q.offer(req({ id: "a" })), true);
  const first = q.next();
  assert.ok(first && "request" in first && first.request.id === "a");
  assert.equal(q.offer(req({ id: "a" })), false);                          // already running
  for (const id of ["b", "c", "d"]) assert.equal(q.offer(req({ id })), true);
  assert.equal(q.size, MAX_QUEUED);
  assert.equal(q.offer(req({ id: "e" })), false);                          // full
  assert.equal(q.offer(req({ id: "c" })), false);                          // duplicate
  assert.equal(q.next(), null);                                            // "a" still running
  q.finish("wrong-id");
  assert.equal(q.current?.id, "a");
  now += 500;
  q.finish("a");
  assert.deepEqual(q.next(), { waitMs: HOST_INTERVAL_MS });                // same site: wait
  assert.equal(q.offer(req({ id: "h", url: "https://www.hepsiburada.com/ara?q=x", domain: "hepsiburada.com" })), false);
  now += HOST_INTERVAL_MS - 1;
  assert.deepEqual(q.next(), { waitMs: 1 });
  now += 1;
  const second = q.next();
  assert.ok(second && "request" in second && second.request.id === "b");
  q.finish("b");
  assert.equal(q.offer(req({ id: "h", url: "https://www.hepsiburada.com/ara?q=x", domain: "hepsiburada.com" })), true);
  const other = q.next();                                                  // another site need not wait
  assert.ok(other && "request" in other && other.request.id === "h");
  assert.deepEqual(q.clear().sort(), ["c", "d", "h"]);
  assert.equal(q.current, null);
});

test("the injected script cannot be broken out of by the selector", () => {
  const nasty = `a"]'); alert(1); // \`\${x}\` </script><script>alert(2)</script>  `;
  const script = extractionScript(nasty);
  assert.ok(!script.includes("</script><script>alert(2)"));
  assert.ok(!script.includes("`${x}`"));
  assert.ok(!script.includes(" "));
  assert.ok(script.includes(safeLiteral(nasty)));
  assert.equal(JSON.parse(safeLiteral(nasty)), nasty);                     // still the same selector text
  assert.doesNotThrow(() => new Function("window", "document", "location", "setTimeout", script));
  assert.ok(script.trim().endsWith("true;"));
  for (const needle of ["application/ld+json", "__NEXT_DATA__", "scout.device.extracted", "removeAttribute(\"value\")", "password"])
    assert.ok(script.includes(needle), needle);
  assert.ok(CAPABILITY_SCRIPT.startsWith("window.__SCOUT_DEVICE_READER__ = 3; true;"));
  assert.doesNotThrow(() => new Function("window", "document", "location", "setTimeout", extractionScript("", nasty)));
  assert.ok(!extractionScript("", nasty).includes("</script><script>alert(2)"));
});

test("the script keeps cards and structured data and drops forms and account areas", () => {
  // A very small DOM stand-in: enough to run the script's own logic end to end.
  const posted: string[] = [];
  const removed: string[] = [];
  const el = (outer: string, kids: any[] = []) => ({ outerHTML: outer, innerHTML: outer, parentNode: null as any,
    cloneNode() { return el(outer, kids); },
    querySelectorAll(sel: string) {
      if (sel.startsWith("[value]")) return [];
      return kids.map(k => { k.parentNode = { removeChild: (x: any) => removed.push(x.outerHTML) }; return k; });
    }, removeAttribute() {} });
  const card = el('<div class="p-card-wrppr"><a href="/p/1">Yoga Mat</a><span>199 TL</span></div>', [el('<form><input value="secret"></form>')]);
  const scripts = [
    { getAttribute: (n: string) => (n === "type" ? "application/ld+json" : null), id: "", textContent: '{"@type":"Product","name":"Yoga Mat"}' },
    { getAttribute: () => null, id: "", textContent: "window.__SEARCH_STATE__ = {\"a\":1}" },
    { getAttribute: () => null, id: "", textContent: 'window["__single-search-result__PROPS"] = {"b":2}' },
    { getAttribute: () => null, id: "", textContent: "var tracking = 1" },
  ];
  const document = { title: 'Yoga "Mat"', body: el("<body>whole body</body>"),
    querySelectorAll(sel: string) { return sel === "script" ? scripts : sel === ".p-card-wrppr" ? [card] : []; } };
  const window: any = { ReactNativeWebView: { postMessage: (m: string) => posted.push(m) }, scrollTo() {} };
  new Function("window", "document", "location", "setTimeout", extractionScript(".p-card-wrppr"))(
    window, document, { href: "https://www.trendyol.com/sr?q=yoga" }, (fn: () => void) => fn());
  assert.equal(posted.length, 1);
  const page = parseExtracted(posted[0])!;
  assert.equal(page.url, "https://www.trendyol.com/sr?q=yoga");
  assert.ok(page.html.includes('<script type="application/ld+json">{"@type":"Product"'));
  assert.ok(page.html.includes("window.__SEARCH_STATE__"));
  assert.ok(page.html.includes('window["__single-search-result__PROPS"]'));
  assert.ok(!page.html.includes("var tracking"));
  assert.ok(page.html.includes("p-card-wrppr") && !page.html.includes("whole body"));
  assert.ok(page.html.includes("<title>Yoga &quot;Mat&quot;</title>"));
  assert.deepEqual(removed, ['<form><input value="secret"></form>']);
  new Function("window", "document", "location", "setTimeout", extractionScript(".p-card-wrppr"))(
    window, document, { href: "x" }, (fn: () => void) => fn());
  assert.equal(posted.length, 1);                                          // runs once per page
});

test("replies: reduced page, robot wall, left the site, nothing readable", () => {
  const html = "<html><body>" + "<div class='card'>Yoga Mat 199 TL</div>".repeat(20) + "</body></html>";
  const ok = replyFor(req(), { html, url: "https://www.trendyol.com/sr?q=yoga+mat&pi=1", title: "yoga mat" });
  assert.deepEqual(ok, { type: "scout.device.page", id: "t1", ok: true, url: "https://www.trendyol.com/sr?q=yoga+mat&pi=1", html });
  assert.deepEqual(replyFor(req(), { html, url: "https://login.example.com/", title: "x" }), failure("t1", "refused"));
  assert.deepEqual(replyFor(req(), { html, url: "https://www.trendyol.com/x", title: "Güvenlik Doğrulaması" }), failure("t1", "blocked"));
  assert.deepEqual(replyFor(req(), { html: "<html></html>", url: "https://www.trendyol.com/x", title: "" }), failure("t1", "failed"));
  const big = replyFor(req(), { html: "x".repeat(MAX_HTML_CHARS + 50), url: "https://www.trendyol.com/x", title: "" });
  assert.ok(big.ok && big.html.length === MAX_HTML_CHARS);
  assert.deepEqual(failure("z", "timeout"), { type: "scout.device.page", id: "z", ok: false, reason: "timeout" });
  assert.equal(parseExtracted("{}"), null);
  assert.equal(parseExtracted(JSON.stringify({ type: "scout.device.extracted", html: 1, url: "x" })), null);
});

test("robot walls are recognised by title, or by text on a nearly empty page", () => {
  assert.equal(looksBlocked("Robot Check", "<html>" + "x".repeat(9000)), true);
  assert.equal(looksBlocked("Just a moment...", ""), true);
  assert.equal(looksBlocked("", "<p>Please complete the CAPTCHA</p>"), true);
  assert.equal(looksBlocked("Yoga mats", "<p>captcha</p>" + "x".repeat(9000)), false);   // a product page that mentions it
  assert.equal(looksBlocked("Yoga mats", "<p>Yoga Mat</p>"), false);
});

test("the reply reaches the web page as a message event and cannot inject script", () => {
  const reply = replyFor(req(), { html: "<p>`${1}`</p></script><script>alert(1)</script>" + "y".repeat(300),
    url: "https://www.trendyol.com/x", title: "" });
  const script = replyScript(reply);
  assert.ok(!script.includes("</script>") && !script.includes("`"));
  const seen: any[] = [];
  class MessageEvent { type: string; data: string; constructor(type: string, init: { data: string }) { this.type = type; this.data = init.data; } }
  new Function("window", "MessageEvent", script)({ dispatchEvent: (e: any) => seen.push(e) }, MessageEvent);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].type, "message");
  assert.deepEqual(JSON.parse(seen[0].data), reply);
});

test("a page that draws its results late is read only once they are on it (ready pattern)", () => {
  // The frame (menus, footer links) is complete and still for seconds before the ads arrive: Meta Ad Library.
  const read = (ready: string) => {
    const posted: string[] = [];
    let polls = 0;
    const body: any = { get innerText() { return polls >= 6 ? "~1.200 sonuç Kütüphane Kimliği: 1234567890123456" : "Reklam Kütüphanesi"; },
      get innerHTML() { return `<div>${body.innerText}</div>`; }, scrollHeight: 3000,
      getElementsByTagName() { polls += 0.5; return { length: 30 }; },         // two calls (links, pictures) per check
      cloneNode() { return { innerHTML: body.innerHTML, querySelectorAll: () => [] }; } };
    const document = { title: "Ad Library", body, querySelectorAll: () => [] };
    const window: any = { ReactNativeWebView: { postMessage: (m: string) => posted.push(m) }, scrollTo() {} };
    const timers: (() => void)[] = [];
    new Function("window", "document", "location", "setTimeout", extractionScript("", ready))(
      window, document, { href: "https://www.facebook.com/ads/library/?q=tayt" }, (fn: () => void) => { timers.push(fn); });
    for (let i = 0; i < 200 && timers.length; i++) timers.shift()!();
    return parseExtracted(posted[0])!.html;
  };
  assert.ok(!read("").includes("1234567890123456"));                        // the old way: the empty frame
  assert.ok(read(":\\s*\\d{13,18}\\b").includes("1234567890123456"));
  assert.ok(read("never on the page").includes("1234567890123456"));         // gives up after the limit, still sends the page
  assert.equal(req({ ready: ":\\s*\\d{13,18}" }).ready, ":\\s*\\d{13,18}");
  assert.equal(req({ ready: "x".repeat(201) }).ready, "");
});

test("an error status is not final: the short first page is ignored, the real page that follows is taken", () => {
  const first = { html: "<html><body><script>location.reload()</script></body></html>", url: "https://www.facebook.com/ads/library/", title: "" };
  const real = { html: "<html><body>" + "<div>Kütüphane Kimliği: 1234567890123456</div>".repeat(200) + "</body></html>", url: first.url, title: "Reklam Kütüphanesi" };
  assert.equal(interimPage(true, first), true);
  assert.equal(interimPage(true, real), false);
  assert.equal(interimPage(false, first), false);            // no error status seen: a small page is judged as before
  assert.ok(HTTP_GRACE_MS < PAGE_TIMEOUT_MS && HTTP_GRACE_MS >= 5000);
});


test("two pages at once when they are of different sites, never three", () => {
  let now = 5000;
  const q = new ReadQueue(() => now);
  const other = (id: string, domain: string) => req({ id, url: `https://www.${domain}/ara?q=x`, domain });
  for (const request of [req({ id: "t1" }), other("h1", "hepsiburada.com"), other("n1", "n11.com")]) assert.equal(q.offer(request), true);
  const a = q.next(), b = q.next();
  assert.ok(a && "request" in a && a.request.id === "t1");
  assert.ok(b && "request" in b && b.request.id === "h1");                  // another site starts beside it
  assert.equal(q.next(), null);                                            // the reader is full
  assert.equal(MAX_ACTIVE, 2);
  assert.deepEqual(q.running.map(r => r.id), ["t1", "h1"]);
  assert.equal(q.isActive("h1"), true);
  q.finish("t1");
  const c = q.next();
  assert.ok(c && "request" in c && c.request.id === "n1");
  assert.equal(q.offer(req({ id: "t2" })), true);
  q.finish("n1");
  assert.deepEqual(q.next(), { waitMs: HOST_INTERVAL_MS });                // same site as t1: still paced
  assert.deepEqual(q.clear().sort(), ["h1", "t2"]);
});
