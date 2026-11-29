import { test } from "node:test";
import assert from "node:assert/strict";
import { webLinkAction, webSessionEnded } from "../src/web-links.ts";

const WEB = "https://scout.example.com";

test("own https pages load, sign-in pages end the app session", () => {
  assert.equal(webLinkAction(`${WEB}/store?s=shopify`, WEB), "load");
  assert.equal(webLinkAction(`${WEB}/login`, WEB), "signed_out");
  assert.equal(webLinkAction(`${WEB}/register?x=1`, WEB), "signed_out");
  assert.equal(webLinkAction("about:blank", WEB), "load");
});

test("other sites open outside, unsafe schemes and downgrades are blocked", () => {
  assert.equal(webLinkAction("https://www.pinterest.com/pin/1", WEB), "external");
  assert.equal(webLinkAction("mailto:help@example.com", WEB), "external");
  assert.equal(webLinkAction("tel:+441234", WEB), "external");
  assert.equal(webLinkAction("http://scout.example.com/store", WEB), "block");
  assert.equal(webLinkAction("data:text/html,<b>x</b>", WEB), "block");
  assert.equal(webLinkAction("javascript:alert(1)", WEB), "block");
  assert.equal(webLinkAction("intent://x#Intent;end", WEB), "block");
  assert.equal(webLinkAction("not a url", WEB), "block");
});

test("a web sign-out that lands on the sign-in page ends the app session, other pages do not", () => {
  assert.equal(webSessionEnded(`${WEB}/login?signed_out=1`, WEB), true);
  assert.equal(webSessionEnded(`${WEB}/login?deleted=1`, WEB), true);
  assert.equal(webSessionEnded(`${WEB}/settings#privacy`, WEB), false);
  assert.equal(webSessionEnded("https://other.example.com/login", WEB), false);
  assert.equal(webSessionEnded(undefined, WEB), false);
});

test("WebShell checks every navigation state change, so soft redirects to /login also sign the app out", async () => {
  const { readFileSync } = await import("node:fs");
  const shell = readFileSync(new URL("../src/WebShell.tsx", import.meta.url), "utf8");
  assert.match(shell, /onNavigationStateChange=\{onNavState\}/);
  assert.match(shell, /webSessionEnded\(s\.url, AUTH_WEB_URL\)\) signOut\(\)/);
});
