import test from "node:test";
import assert from "node:assert/strict";
import { abortable } from "../src/api/abortable.ts";
import { ConnectivityWake } from "../src/api/connectivityWake.ts";
import { RetrySchedule } from "../src/api/retrySchedule.ts";
import { resolveApiUrl, isProductionApi } from "../src/api/apiEnvironment.ts";

test("retry persists while backgrounded or busy and fires once when foregrounded and idle", () => {
  const retry = new RetrySchedule();
  retry.failed(0, 1000);
  assert.equal(retry.takeDue(true, false, 3999), false);
  assert.equal(retry.takeDue(false, false, 5000), false);
  assert.equal(retry.takeDue(true, true, 5000), false);
  assert.equal(retry.takeDue(true, false, 5000), true);
  assert.equal(retry.takeDue(true, false, 5001), false);
  retry.failed(503, 5000);
  assert.equal(retry.takeDue(true, false, 10999), false);
  assert.equal(retry.takeDue(true, false, 11000), true);
  retry.reset();
  retry.failed(0, 12000);
  assert.equal(retry.takeDue(true, false, 15000), true);
});
test("rate limit waits a minute and manual cancellation removes the deadline", () => {
  const retry = new RetrySchedule();
  retry.failed(429, 0);
  assert.equal(retry.takeDue(true, false, 59999), false);
  assert.equal(retry.takeDue(true, false, 60000), true);
  retry.failed(0, 60000);
  retry.cancel();
  assert.equal(retry.takeDue(true, false, 100000), false);
});
test("local builds have no production fallback and reject public, malformed and deceptive URLs", () => {
  for (const url of [undefined,"https://onboarding-backend-9uf0.onrender.com/api","http://192.168.1.5.evil.test/api","http://192.168.1.5@evil.test/api","http://192.168.1.5:5055/not-api","http://localhost:5055/api?x=1"]) {
    assert.throws(() => resolveApiUrl(true, undefined, url), /Local API/);
    assert.throws(() => resolveApiUrl(false, "local", url), /Local API/);
  }
  assert.equal(resolveApiUrl(true, undefined, "http://192.168.1.5:5055/api"),"http://192.168.1.5:5055/api");
  assert.equal(resolveApiUrl(false, "local", "http://10.0.2.2:5055/api/"),"http://10.0.2.2:5055/api");
  assert.throws(() => resolveApiUrl(true,"production"), /local API mode/);
});
test("production must be explicitly selected in nondevelopment builds", () => {
  assert.throws(() => resolveApiUrl(false, undefined), /not configured/);
  assert.throws(() => resolveApiUrl(false, "production", "http://localhost:5055/api"), /Unexpected/);
  assert.equal(resolveApiUrl(false, "production"),"https://onboarding-backend-9uf0.onrender.com/api");
  assert.equal(isProductionApi(true,"production"),false);
  assert.equal(isProductionApi(false,"local"),false);
  assert.equal(isProductionApi(false,"production"),true);
});

test("native request that ignores abort cannot stall recovery; a late response is harmless", async () => {
  const controller = new AbortController();
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  const bounded = abortable(pending, controller.signal);
  controller.abort();
  await assert.rejects(bounded, /timed out/);
  finish("late response");
  assert.equal(await abortable(Promise.resolve("next response"), new AbortController().signal), "next response");
});

test("native reconnection and transport switches wake recovery exactly once", () => {
  const state = new ConnectivityWake();
  assert.equal(state.observe({ isConnected: false, type: "NONE" }), false);
  assert.equal(state.observe({}), false);
  assert.equal(state.observe({ isConnected: true, type: "WIFI", isInternetReachable: false }), true);
  assert.equal(state.observe({ isConnected: true, type: "WIFI" }), false);
  assert.equal(state.observe({ isConnected: true, type: "CELLULAR" }), true);
  const initial = new ConnectivityWake();
  initial.transportFailed();
  assert.equal(initial.observe({ isConnected: true, type: "WIFI" }), true);
  assert.equal(initial.observe({ isConnected: true, type: "WIFI" }), false);
});
test("network wake cannot bypass a scheduled server rate limit", () => {
  const retry = new RetrySchedule();
  retry.failed(429, 0);
  assert.equal(retry.canWakeOnConnection, false);
  assert.equal(retry.takeDue(true, false, 59999), false);
  assert.equal(retry.takeDue(true, false, 60000), true);
  assert.equal(retry.canWakeOnConnection, true);
});
