import assert from "node:assert/strict";
import { test } from "node:test";
import { byBestMatch, matchPerson } from "../lib/matching.ts";

const need = { zip: "75201", state: "TX", within: 25, license: "none", years: 0, keywords: [] };
const person = { zip: "75212", state: "TX", miles: 5, licensed: false, licenseNumber: null, yearsExperience: 0, availability: null, keywords: [] };
const group = (n, p) => matchPerson({ ...need, ...n }, { ...person, ...p }).group;

test("distance", () => {
  assert.equal(group({}, {}), "fits");
  assert.equal(group({}, { miles: 40 }), "close");
  assert.equal(group({}, { miles: 300 }), null);
  assert.equal(group({}, { miles: 300, keywords: ["Willing to relocate"] }), "ask");
  assert.equal(group({}, { miles: null, zip: null }), "ask");
  assert.equal(group({}, { miles: null, zip: null, state: "LA" }), null);
});

test("license", () => {
  const apprentice = { licensed: true, licenseNumber: "12345 (Texas apprentice)" };
  assert.equal(group({ license: "any" }, apprentice), "fits");
  assert.equal(group({ license: "full" }, apprentice), "close");
  assert.equal(group({ license: "full" }, { licensed: true }), "ask");
  assert.equal(group({ license: "full" }, { licensed: true, licenseNumber: "Journeyman 1" }), "fits");
  assert.equal(group({ license: "any" }, { licensed: null }), "ask");
  assert.equal(group({ license: "any" }, {}), "close");
});

test("experience and availability", () => {
  assert.equal(group({ years: 2 }, { yearsExperience: 2 }), "fits");
  assert.equal(group({ years: 2 }, { yearsExperience: null }), "ask");
  assert.equal(group({ years: 2, license: "any" }, {}), null);
  assert.equal(group({}, { availability: "unavailable" }), "close");
});

test("skills only change the order", () => {
  const people = [["A", 3, []], ["B", 20, ["OSHA 10"]], ["C", 1, []]].map(([name, miles, keywords]) => ({ name, ...person, miles, ...matchPerson({ ...need, keywords: ["osha 10"] }, { ...person, miles, keywords }) }));
  assert.deepEqual(people.sort(byBestMatch).map((p) => p.name), ["B", "C", "A"]);
});
