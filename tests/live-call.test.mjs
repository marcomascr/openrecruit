import assert from "node:assert/strict";
import test from "node:test";
import { currentCall, nextCall } from "../lib/live-call.ts";
const phoneKey = (v) => v.replace(/\D/g, "").slice(-10);
import { groupTexts } from "../lib/texts.ts";

const t = Date.parse("2026-12-26T12:00:00Z");
const event = (type, id, o = {}) => ({ type: `call.${type}`, id, at: "2026-12-26T11:59:55Z", direction: "incoming", phone: "+15550000001", ...o });

test("follows a call from ringing to the end", () => {
  const ringing = nextCall(null, event("ringing", "a"), t);
  assert.equal(currentCall(ringing, t).state, "ringing");
  const talking = nextCall(ringing, event("answered", "a"), t);
  assert.equal(currentCall(talking, t).state, "talking");
  assert.equal(currentCall(nextCall(talking, event("completed", "a"), t), t), null);
});

test("late and unordered events don't bring a call back", () => {
  const ended = nextCall(nextCall(null, event("ringing", "a"), t), event("completed", "a"), t);
  assert.equal(nextCall(ended, event("answered", "a"), t), ended);
  assert.equal(nextCall(ended, event("ringing", "a"), t), ended);
  const second = nextCall(ended, event("ringing", "b", { at: "2026-12-26T11:59:59Z" }), t);
  assert.equal(nextCall(second, event("completed", "a"), t), second);
  assert.equal(nextCall(null, event("ringing", "c", { at: "2026-12-26T11:50:00Z" }), t), null);
  assert.equal(nextCall(null, event("ringing", "d", { phone: undefined }), t), null);
  assert.equal(nextCall(null, event("answered", "e"), t).state, "talking");
});

test("a call that never ended goes away by itself", () => {
  const ringing = nextCall(null, event("ringing", "a"), t);
  assert.equal(currentCall(ringing, t + 5 * 60_000), null);
  assert.ok(currentCall({ ...ringing, state: "talking" }, t + 3_600_000));
});

test("groups texts by candidate and skips saved ones", () => {
  const people = [{ id: 1, name: "Pat", phone: "(555) 010-0001", email: "p@example.com" }, { id: 2, name: "Lee", phone: "+15550100002", email: "l@example.com" }];
  const text = (id, from, body, at) => ({ id, from, text: body, createdAt: at, media: [] });
  const all = [text("AC3", "+15550100001", "Second", "2026-12-26T12:00:00Z"), text("AC2", "+15550100001", "First", "2026-12-26T11:00:00Z"), text("AC1", "+15550100002", "Hi", "2026-12-26T10:00:00Z"), text("AC0", "+15559990000", "Who?", "2026-12-26T09:00:00Z"), text("ACx", "+15550100002", "  ", "2026-12-26T09:00:00Z")];
  const got = groupTexts(all, people, [], phoneKey);
  assert.deepEqual(got.people.map((p) => [p.id, p.messages.map((m) => m.text)]), [[1, ["First", "Second"]], [2, ["Hi"]]]);
  assert.equal(got.others, 1);
  const saved = groupTexts(all, people, [{ email: "p@example.com", body: "Message\n\nThey wrote:\nFirst\n\nQuo [AC2]" }, { email: "l@example.com", body: "[AC1] typed by hand" }], phoneKey);
  assert.deepEqual(saved.people.map((p) => p.messages.map((m) => m.id)), [["AC3"], ["AC1"]]);
});
