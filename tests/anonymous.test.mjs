import assert from "node:assert/strict";
import { test } from "node:test";
import { givesAway } from "../lib/anonymous.ts";

const person = { name: "José Luis Peña", email: "jose@example.com", phone: "+1 (555) 010-8881" };

test("finds what would identify a candidate", () => {
  assert.equal(givesAway(person, "Write to JOSE@example.com"), "email address");
  assert.equal(givesAway(person, "Call 555.010.8881 today"), "phone number");
  assert.equal(givesAway(person, "Call +1 555 010 8881"), "phone number");
  assert.equal(givesAway(person, "Meet Jose Pena, an apprentice"), "full name");
  assert.equal(givesAway(person, "Meet José  Luis\nPeña."), "full name");
});

test("lets a clean profile through", () => {
  assert.equal(givesAway(person, "Candidate 81\nBased in: Dallas, TX\nPhone: (555) 010-9999"), null);
  assert.equal(givesAway({ ...person, name: "Grant" }, "We grant interviews"), null);
  assert.equal(givesAway(person, "José can start Monday"), null);
});
