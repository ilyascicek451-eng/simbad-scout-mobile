// npm test (node --test --experimental-strip-types tests/*.test.ts)
import { test } from "node:test";
import assert from "node:assert/strict";
import { DICTIONARIES, label } from "../src/i18n.ts";
import { resolveApiUrl } from "../src/config.ts";
import { PHOTO_BASE64_LIMIT, preparePhoto } from "../src/photo.ts";
import { rivalsUrl, searchQueryFor } from "../src/links.ts";
import { searchPages } from "../src/page-catalog.ts";
import { draftSuggestion, ebayReasonText, EBAY_REASON_KEYS, statusSuggestion } from "../src/store-actions.ts";

const SEARCH_PROOF = [
  ["kedi tırmalama tahtası", "cat scratcher", "Katzenkratzbrett"], ["kadın spor tayt", "women's sports leggings", "Damen Sportleggings"],
  ["bluetooth kulaklık", "bluetooth headphones", "Bluetooth Kopfhörer"], ["araba telefon tutucu", "car phone holder", "Auto Handyhalterung"],
  ["bebek bezi çantası", "diaper bag", "Wickeltasche"], ["köpek su şişesi", "dog water bottle", "Hundetrinkflasche"],
  ["güneş enerjili lamba", "solar lamp", "Solarlampe"], ["mutfak düzenleyici", "kitchen organizer", "Küchenorganizer"],
  ["kablosuz şarj cihazı", "wireless charger", "Kabelloses Ladegerät"], ["çocuk boyama seti", "kids colouring set", "Malset für Kinder"],
  ["saç şekillendirme fırçası", "hair styling brush", "Haarstylingbürste"], ["kamp sandalyesi", "camping chair", "Campingstuhl"],
  ["bisiklet telefon çantası", "bicycle phone bag", "Fahrrad Handytasche"], ["makyaj düzenleyici", "makeup organizer", "Make-up-Organizer"],
  ["akıllı saat kayışı", "smartwatch strap", "Smartwatch Armband"],
] as const;

test("mobile external searches match the web market-language rule for 15 products", () => {
  for (const [tr, en, de] of SEARCH_PROOF) for (const [country, expected] of [["TR", tr], ["GB", en], ["DE", de]] as const) {
    const query = searchQueryFor(country, tr, expected);
    assert.equal(query, expected);
    const url = new URL(rivalsUrl(country, query));
    assert.equal(url.searchParams.get(country === "TR" ? "q" : "_nkw"), expected);
  }
});

test("photos are resized, encoded as JPEG and retried once at lower quality", async () => {
  const calls: unknown[][] = [];
  const photo = await preparePhoto({ uri: "file://photo.png", width: 3000, height: 2000 }, async (...args) => {
    calls.push(args);
    return { base64: calls.length === 1 ? "x".repeat(PHOTO_BASE64_LIMIT + 1) : "ready" };
  });
  assert.equal(photo, "ready");
  assert.deepEqual(calls.map(call => [call[1], call[2]]), [
    [[{ resize: { width: 1280 } }], { compress: 0.8, format: "jpeg", base64: true }],
    [[{ resize: { width: 1280 } }], { compress: 0.5, format: "jpeg", base64: true }],
  ]);
});

test("photos over the request limit after both attempts are rejected", async () => {
  let attempts = 0;
  const photo = await preparePhoto({ uri: "file://photo.webp", width: 900, height: 1200 }, async (_uri, actions) => {
    attempts += 1;
    assert.deepEqual(actions, []);
    return { base64: "x".repeat(PHOTO_BASE64_LIMIT + 1) };
  });
  assert.equal(photo, null);
  assert.equal(attempts, 2);
});

test("both languages define the same, non-empty keys", () => {
  const keys = Object.keys(DICTIONARIES.tr).sort();
  assert.deepEqual(Object.keys(DICTIONARIES.en).sort(), keys);
  for (const d of Object.values(DICTIONARIES)) for (const v of Object.values(d)) assert.ok(v.trim());
});

test("spec statuses are labelled", () => {
  for (const s of ["discovered", "researching", "needs_verification", "strong_candidate", "commercially_viable", "rejected"])
    for (const l of ["tr", "en"] as const) assert.notEqual(label(l, s), s);
});

test("API URL must be https outside development", () => {
  assert.deepEqual(resolveApiUrl(undefined, false), { url: null, problem: "missing" });
  assert.deepEqual(resolveApiUrl(" https://api.example.com/ ", false), { url: "https://api.example.com", problem: null });
  assert.deepEqual(resolveApiUrl("http://10.0.2.2:8000", false), { url: null, problem: "insecure" });
  assert.deepEqual(resolveApiUrl("http://10.0.2.2:8000", true), { url: "http://10.0.2.2:8000", problem: null });
  assert.deepEqual(resolveApiUrl("ftp://x", true), { url: null, problem: "insecure" });
});

test("server address entered on the sign-in screen follows the same https rule", () => {
  assert.equal(resolveApiUrl("https://abc-def.example.org/", false).url, "https://abc-def.example.org");
  assert.equal(resolveApiUrl("http://abc-def.example.org", false).problem, "insecure");
  assert.equal(resolveApiUrl("   ", false).problem, "missing");
});

test("errors and research results are explained in plain words", async () => {
  const { friendlyError, explainJob } = await import("../src/errors.ts");
  const t = DICTIONARIES.tr;
  assert.equal(friendlyError(t, 0), t.apiDown);
  assert.ok(friendlyError(t, 429).startsWith(t.er_429));
  assert.equal(friendlyError(t, 503), t.er_5xx);  // audit 28 Nov: never a status code on screen
  assert.ok(!/HTTP|API/.test(friendlyError(t, 0)));
  assert.equal(explainJob(t, { status: "blocked", error_code: "no_connected_sources", result: null }), t.jx_noSources);
  assert.equal(explainJob(t, { status: "failed", result: { sources: [{ outcome: "rate_limited" }] } }), t.jx_rateLimited);
  assert.ok(explainJob(t, { status: "completed", result: { observations: 7 } })!.includes("7"));
});

test("a loss is never shown as a good margin", async () => {
  const { marginTone } = await import("../src/errors.ts");
  assert.equal(marginTone("-12.5"), "high");
  assert.equal(marginTone("8"), "mixed");
  assert.equal(marginTone("25"), "rising");
  assert.equal(marginTone(null), null);
});

test("remembered Find choices accept only known countries and budgets", async () => {
  const { parsePrefs } = await import("../src/prefs-parse.ts");
  const codes = ["GB", "DE", "TR"];
  assert.deepEqual(parsePrefs('{"country":"DE","budget":"mid"}', codes), { country: "DE", budget: "mid" });
  assert.deepEqual(parsePrefs('{"country":"XX","budget":"huge"}', codes), { country: null, budget: null });
  assert.deepEqual(parsePrefs("not json", codes), { country: null, budget: null });
  assert.deepEqual(parsePrefs(null, codes), { country: null, budget: null });
});

test("screen names in texts become taps to the same screen or the web page", async () => {
  const { parseLinked, target } = await import("../src/linked.ts");
  assert.deepEqual(parseLinked("[[Listem|/list]]'de"), [{ text: "Listem", href: "/list" }, { text: "'de" }]);
  assert.deepEqual(target("/list"), { screen: "list" });
  assert.deepEqual(target("/settings?open=support#support"), { screen: "settings" });
  assert.deepEqual(target("web:/reports"), { web: "/reports" });
  assert.deepEqual(parseLinked("[[x|https://evil.example]]"), [{ text: "x" }]);
});

test("mobile billing completes only explicit test-provider checkouts", async () => {
  const source = await import("node:fs/promises").then(fs => fs.readFile(new URL("../src/screens/Billing.tsx", import.meta.url), "utf8"));
  assert.match(source, /test_mode\) return/);
  assert.match(source, /provider: "test"/);
  assert.match(source, /isOwner && testMode && p\.plan/);
});

test("API hook ignores stale requests and post-unmount updates", async () => {
  const source = await import("node:fs/promises").then(fs => fs.readFile(new URL("../src/useApi.ts", import.meta.url), "utf8"));
  assert.match(source, /id === request\.current/);
  assert.match(source, /mounted\.current/);
  assert.match(source, /request\.current \+= 1/);
});

test("store cards distinguish API errors from empty data and offer retry", async () => {
  const source = await import("node:fs/promises").then(fs => fs.readFile(new URL("../src/screens/Store.tsx", import.meta.url), "utf8"));
  assert.match(source, /!saved\.result\.ok/);
  assert.match(source, /onPress=\{saved\.reload\}/);
  assert.match(source, /!stores\.result\.ok/);
  assert.match(source, /onPress=\{stores\.reload\}/);
});

test("store title is explicitly translated in all seven languages", () => {
  const expected = { tr: "Mağazam", en: "My store", es: "Mi tienda", de: "Mein Shop", fr: "Ma boutique", pt: "Minha loja", it: "Il mio negozio" };
  for (const [locale, title] of Object.entries(expected)) assert.equal(DICTIONARIES[locale as keyof typeof DICTIONARIES].store, title);
});


test("Android navigation matches the web journey sections in every language", async () => {
  const fs = await import("node:fs/promises");
  const source = await fs.readFile(new URL("../App.tsx", import.meta.url), "utf8");
  assert.match(source, /const TABS = \["home", "discover", "supply", "store", "marketing"\]/);
  assert.match(source, /const MORE = \["list", "assistant"/);
  const sections = await fs.readFile(new URL("../src/screens/Sections.tsx", import.meta.url), "utf8");
  for (const locale of ["tr", "en", "es", "de", "fr", "pt", "it"]) {
    assert.match(sections, new RegExp(`\\n  ${locale}: \\{ supply:`));
  }
  assert.match(sections, /suppliers\/cj/);
  assert.match(sections, /ads\/meta/);
});

test("page catalogue is typo tolerant and keeps native destinations", () => {
  assert.equal(searchPages("Bağlamtılar", "tr")[0]?.screen, "connections");
  assert.equal(searchPages("magzam", "tr")[0]?.screen, "store");
  assert.equal(searchPages("competidores", "es")[0]?.href, "/competitors");
});

test("store suggestions use the approved API bodies", () => {
  assert.deepEqual(statusSuggestion("gid://product/1", true), { kind: "set_status", store_product_id: "gid://product/1", status: "ACTIVE" });
  assert.deepEqual(statusSuggestion("2", false), { kind: "set_status", store_product_id: "2", status: "DRAFT" });
  assert.deepEqual(draftSuggestion("  Lamp  ", "12.50", "GBP", "  Warm light "),
    { kind: "create_draft", title: "Lamp", description: "Warm light", price: "12.50", currency: "GBP" });
});

test("every eBay exclusion reason has readable Turkish and English text", () => {
  for (const reason of EBAY_REASON_KEYS) {
    assert.ok(ebayReasonText(reason, "tr").length > 12);
    assert.ok(ebayReasonText(reason, "en").length > 12);
  }
});

test("all seven mobile dictionaries expose exactly the same keys", () => {
  const expected = Object.keys(DICTIONARIES.tr).sort();
  for (const locale of ["tr", "en", "es", "de", "fr", "pt", "it"] as const)
    assert.deepEqual(Object.keys(DICTIONARIES[locale]).sort(), expected);
});
