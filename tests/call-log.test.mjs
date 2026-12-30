import assert from "node:assert/strict";
import test from "node:test";
import { outcomeOf, summarizeCalls } from "../lib/call-log.ts";

const call = (id, o = {}) => ({ id, direction: "outgoing", status: "completed", createdAt: `2026-12-26T1${id}:00:00Z`, answeredAt: "2026-12-26T10:00:00Z", duration: 40, ...o });
const said = (...words) => words.map((w) => ({ speaker: w.startsWith("r:") ? "recruiter" : "applicant", text: w.replace("r:", "") }));

test("tells people from machines", () => {
  assert.equal(outcomeOf(call(1), said("Hello?", "r:Hi, is this Pat?", "Yes")), "talked");
  for (const greeting of ["Your call has been forwarded to voice mail.", "Please leave your message for (817) 555-0100.", "Number (972) 555-0100 can't take your call now.", "Deje su mensaje después del tono"]) {
    assert.equal(outcomeOf(call(1), said(greeting, "r:Hey, this is Sam.")), "voicemail", greeting);
  }
  assert.equal(outcomeOf(call(1), said("Hello?", "r:Hi", "Yes", "I work there", "Okay", "Sorry I was not available earlier")), "talked");
  assert.equal(outcomeOf(call(1), said("r:Hello?", "r:Is this Kobe?")), "unsure");
  assert.equal(outcomeOf(call(1), null), "unsure");
  assert.equal(outcomeOf(call(1, { answeredAt: null, status: "no-answer" }), null), "noAnswer");
  assert.equal(outcomeOf(call(1, { answeredAt: null, status: "missed", direction: "incoming" }), null), "missed");
});

test("knows who needs a call back", () => {
  const words = { 1: said("At the tone, please record your message."), 2: said("Hello?", "r:Hi") };
  const lines = (id) => words[id] ?? null;
  const none = { answeredAt: null, status: "no-answer" };
  const theirs = { answeredAt: null, status: "missed", direction: "incoming" };
  assert.deepEqual(summarizeCalls([call(1), call(2)], lines), { outcome: "talked", at: "2026-12-26T12:00:00Z", duration: 40, tries: 0, callBack: false });
  assert.equal(summarizeCalls([call(2), call(3, none), call(4, none)], lines).tries, 2);
  assert.equal(summarizeCalls([call(2), call(3, none)], lines).callBack, true);
  const back = summarizeCalls([call(1), call(3, theirs), call(4, none)], lines);
  assert.deepEqual([back.outcome, back.tries, back.callBack], ["missed", 2, true]);
  assert.equal(summarizeCalls([call(1, theirs), call(2)], lines).callBack, false);
  assert.equal(summarizeCalls([call(5, { status: "ringing" })], lines), null);
  assert.equal(summarizeCalls([], lines), null);
});
