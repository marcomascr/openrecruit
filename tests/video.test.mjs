import assert from "node:assert/strict";
import test from "node:test";
import { deviceOf, iceServers, inAppBrowser, isToken, join, newToken, readMessage } from "../lib/video.ts";

const hello = (o = {}) => ({ type: "hello", role: "guest", id: "a", page: "p1", device: "phone", ...o });
const seated = (o = {}, lost = false) => ({ seat: { role: "guest", id: "a", page: "p0", device: "phone", admitted: false, ...o }, lost });

test("links are long, random and checked", () => {
  assert.ok(isToken(newToken()));
  assert.notEqual(newToken(), newToken());
  for (const bad of ["", "abc", "g".repeat(32), "A".repeat(32), "a".repeat(33), null, 5]) assert.equal(isToken(bad), false);
});

test("reads only messages it knows", () => {
  assert.equal(readMessage("{"), null);
  assert.equal(readMessage("null"), null);
  assert.equal(readMessage(JSON.stringify({ type: "admin" })), null);
  assert.equal(readMessage(JSON.stringify(hello({ role: "boss" }))), null);
  assert.equal(readMessage(JSON.stringify(hello({ id: "" }))), null);
  assert.equal(readMessage(JSON.stringify({ type: "signal", signal: "x".repeat(70_000) })), null);
  assert.equal(readMessage(new ArrayBuffer(4)), null);
  assert.equal(readMessage(JSON.stringify(hello({ device: "fridge", extra: 1 }))).device, "computer");
});

test("a candidate waits until let in, and stays in after that", () => {
  assert.equal(join(hello(), [], []).seat.admitted, false);
  assert.equal(join(hello(), [], ["a"]).seat.admitted, true);
  assert.equal(join(hello({ id: "b" }), [], ["a"]).seat.admitted, false);
});

test("a third person can't take the candidate's place", () => {
  assert.equal(join(hello({ id: "b" }), [seated()], ["a"]).busy, true);
  const back = join(hello(), [seated()], ["a"]);
  assert.equal(back.busy, false);
  assert.equal(back.replaces.length, 1);
  assert.equal(join(hello({ id: "b" }), [seated({}, true)], ["a"]).busy, false, "unless that connection is lost");
});

test("a newer interviewer window replaces the old one", () => {
  const old = seated({ role: "host", id: "host" });
  const r = join(hello({ role: "host", id: "host" }), [old, seated()], []);
  assert.deepEqual(r.replaces, [old.seat]);
  assert.equal(r.seat.admitted, true);
});

test("asks Cloudflare for video servers only with a key, and goes on without them", async () => {
  const stun = await iceServers({}, () => assert.fail("no key"));
  assert.match(stun[0].urls[0], /^stun:/);
  const env = { TURN_KEY_ID: "id", TURN_KEY_API_TOKEN: "secret" };
  const list = [{ urls: ["turn:x"], username: "u", credential: "c" }];
  const got = await iceServers(env, async (url, o) => {
    assert.match(url, /\/keys\/id\/credentials\/generate-ice-servers$/);
    assert.equal(o.headers.Authorization, "Bearer secret");
    return Response.json({ iceServers: list }, { status: 201 });
  });
  assert.deepEqual(got, list);
  const error = console.error;
  console.error = () => {};
  assert.deepEqual(await iceServers(env, async () => new Response("no", { status: 401 })), stun);
  assert.deepEqual(await iceServers(env, async () => { throw new Error("down"); }), stun);
  console.error = error;
});

test("knows browsers inside other apps", () => {
  assert.ok(inAppBrowser("Mozilla/5.0 (iPhone) AppleWebKit Mobile/15E148 [FBAN/FBIOS;FBAV/450]"));
  assert.ok(inAppBrowser("Mozilla/5.0 (iPhone) Instagram 300.0"));
  assert.equal(inAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Version/26.0 Mobile/15E148 Safari/604.1"), false);
  assert.equal(inAppBrowser("Mozilla/5.0 (Linux; Android 16) Chrome/143.0 Mobile Safari/537.36"), false);
});

test("tells a phone from a computer", () => {
  assert.equal(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)", 5, true), "phone");
  assert.equal(deviceOf("Mozilla/5.0 (Linux; Android 16; Pixel 10)", 5, true), "phone");
  assert.equal(deviceOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5, true), "phone", "an iPad");
  assert.equal(deviceOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0, false), "computer");
  assert.equal(deviceOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64)", 10, false), "computer", "a laptop with a touch screen");
});
