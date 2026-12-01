import { test } from "node:test";
import assert from "node:assert/strict";
import { backAction, parseNav, pushPath, restorable } from "../src/web-nav.ts";

test("the page's path reports are accepted only in the expected shape", () => {
  assert.equal(parseNav(JSON.stringify({ type: "simbad-nav", path: "/discover?q=a" })), "/discover?q=a");
  assert.equal(parseNav(JSON.stringify({ type: "simbad-nav", path: "//evil.com" })), null);
  assert.equal(parseNav(JSON.stringify({ type: "other", path: "/x" })), null);
  assert.equal(parseNav("not json"), null);
  assert.equal(parseNav(42), null);
});

test("the stack follows the pages and goes one step back", () => {
  let s: string[] = [];
  for (const p of ["/", "/discover", "/discover/find", "/store"]) s = pushPath(s, p);
  assert.deepEqual(s, ["/", "/discover", "/discover/find", "/store"]);
  assert.equal(backAction(s), "history");
  s = pushPath(s, "/discover/find");            // history.back() reported the previous page
  assert.deepEqual(s, ["/", "/discover", "/discover/find"]);
  s = pushPath(s, "/discover/find");            // repeats change nothing
  assert.equal(s.length, 3);
});

test("sign-in pages never enter the stack, and the key only closes the app on Today", () => {
  assert.deepEqual(pushPath([], "/auth/mobile/session"), []);
  assert.deepEqual(pushPath(["/"], "/login"), ["/"]);
  assert.equal(backAction(["/"]), "exit");
  assert.equal(backAction([]), "exit");
  assert.equal(backAction(["/discover"]), "home");   // stack lost after a restart: go to Today, not out
});

test("a saved page is reopened only when recent and ordinary", () => {
  const now = 1_000_000_000;
  assert.equal(restorable("/store", now - 60_000, now), "/store");
  assert.equal(restorable("/store", now - 31 * 60_000, now), null);
  assert.equal(restorable("/", now - 1000, now), null);
  assert.equal(restorable("/login", now - 1000, now), null);
  assert.equal(restorable("//evil.com", now - 1000, now), null);
  assert.equal(restorable(null, now - 1000, now), null);
});

import { BACK_SCRIPT, isNewNotificationTap } from "../src/web-nav.ts";

test("a notification tap opens the notification page once, repeats of the same tap do not", () => {
  assert.equal(isNewNotificationTap("n1", null), true);
  assert.equal(isNewNotificationTap("n1", "n1"), false);     // same tap handed over again when the app is reopened
  assert.equal(isNewNotificationTap("n2", "n1"), true);
  assert.equal(isNewNotificationTap(undefined, "n1"), false);
});

test("the back script falls back to Today when the page does not change", () => {
  assert.ok(BACK_SCRIPT.includes("history.back()") && BACK_SCRIPT.includes('location.assign("/")'));
});
