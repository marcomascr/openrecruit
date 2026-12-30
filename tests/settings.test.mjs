import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";

// These import without file endings, which only the site's build understands, so this runs their text on its own.
const plain = (file) => stripTypeScriptTypes(readFileSync(new URL(`../lib/${file}`, import.meta.url), "utf8")).replace(/^import .*$/gm, "");
const site = plain("site.ts").replaceAll("orientationOpen", "false");
const cleanEmail = 'const cleanEmail = (v) => { const t = String(v ?? "").trim().toLowerCase(); return /^[^@\\s]+@[^@\\s]+\\.[a-z]+$/.test(t) ? t : null; };\n';
const { parseDetails, cleanSiteUrl, loadSite, canEmail } = await import(`data:text/javascript,${encodeURIComponent(cleanEmail + site + plain("settings.ts"))}`);
const form = (values) => ({ get: (name) => values[name] ?? null });

test("one email address is enough to set up a site", () => {
  const { data } = parseDetails(form({ name: "  Bright\nHire ", url: "https://a.workers.dev", recruiterEmail: "Pat@Example.com" }));
  assert.equal(data.name, "Bright Hire");
  assert.deepEqual([data.recruiterEmail, data.candidateEmail, data.contractorEmail, data.fromEmail], ["pat@example.com", "pat@example.com", "pat@example.com", ""]);
  assert.ok(data.slogan);
});

test("says what is missing or wrong", () => {
  const { errors } = parseDetails(form({ url: "nope", candidateEmail: "x" }));
  assert.deepEqual(Object.keys(errors).sort(), ["candidateEmail", "name", "recruiterEmail", "url"]);
});

test("cleans site addresses and refuses the rest", () => {
  for (const given of ["example.com", "https://Example.com/", " https://example.com "]) assert.equal(cleanSiteUrl(given), "https://example.com");
  assert.equal(cleanSiteUrl("http://localhost:3000"), "http://localhost:3000");
  for (const bad of ["", "http://example.com", "javascript:alert(1)", "https://example.com/page", "https://a@example.com", "example"]) assert.equal(cleanSiteUrl(bad), null, bad);
});

test("a site is ready once it has a name, and unknown settings are ignored", async () => {
  const db = (results) => ({ DB: { prepare: () => ({ all: async () => ({ results }) }) } });
  assert.equal((await loadSite(db([]))).ready, false);
  const saved = await loadSite(db([{ key: "name", value: "Bright" }, { key: "other", value: "x" }]));
  assert.deepEqual([saved.ready, saved.name, "other" in saved], [true, "Bright", false]);
});

test("email stays off until Resend has accepted a message from the address in use", () => {
  const key = { RESEND_API_KEY: "k" }, from = "a@example.com";
  assert.equal(canEmail(key, { fromEmail: "", emailOnFor: "" }), false);
  assert.equal(canEmail(key, { fromEmail: from, emailOnFor: "" }), false);
  assert.equal(canEmail({}, { fromEmail: from, emailOnFor: from }), false);
  assert.equal(canEmail(key, { fromEmail: "b@example.com", emailOnFor: from }), false);
  assert.equal(canEmail(key, { fromEmail: from, emailOnFor: from }), true);
});
