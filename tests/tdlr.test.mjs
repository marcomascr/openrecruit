import assert from "node:assert/strict";
import test from "node:test";
import { checkBody, compareNames, latestCheck, licenseDigits, pickLicense, readCheck, readRow } from "../lib/tdlr.ts";

const row = (type, name, date) => readRow({ license_type: type, owner_name: name, license_expiration_date_mmddccyy: date });
const check = (licenses, name, today = "2026-12-26") => readCheck({ body: checkBody("123456", pickLicense(licenses, name)), created_at: "2026-12-26T00:00:00Z" }, today);

test("finds the number in what was typed", () => {
  for (const [typed, digits] of [["870745 (Texas apprentice)", "870745"], ["TDLR#850316", "850316"], ["AE 012345", "12345"], ["Apprentice waiting on card", null], ["", null], [null, null], ["123456 or 654321", null], ["1234567890123", null]]) assert.equal(licenseDigits(typed), digits, String(typed));
});

test("compares names the way TDLR writes them", () => {
  for (const [ours, theirs, result] of [
    ["Pat Example", "EXAMPLE, PAT LEE", "matches"], ["José Peña Ruiz", "PENA RUIZ, JOSE", "matches"], ["Ana Lopez", "LOPEZ GARCIA, ANA MARIA", "matches"], ["Tessa O'Neil", "ONEIL, TESSA", "matches"],
    ["Pat Example III", "EXAMPLE III, PAT", "matches"], ["Pat Example", "EXAMPLE, SAM", "partly"], ["Pat Example", "OTHER, PAT", "partly"], ["Pat Example", "OTHER, SAM", "different"], ["Pat Example III", "OTHER III, SAM", "different"], ["Pat E Example", "OTHER, SAM E", "different"],
  ]) assert.equal(compareNames(ours, theirs), result, `${ours} / ${theirs}`);
});

test("says what a check means", () => {
  const good = check([row("Apprentice Electrician", "EXAMPLE, PAT", "10/15/2027")], "Pat Example");
  assert.equal(good.good, true);
  assert.equal(good.summary, "Apprentice Electrician. Active until Oct 15, 2027. The name matches.");
  assert.equal(check([row("Apprentice Electrician", "EXAMPLE, PAT", "12/26/2026")], "Pat Example").good, true);
  const later = check([row("Apprentice Electrician", "EXAMPLE, PAT", "10/15/2027")], "Pat Example", "2027-10-16");
  assert.equal(later.good, false);
  assert.match(later.summary, /Expired Oct 15, 2027/);
  assert.match(check([], "Pat Example").summary, /isn’t on TDLR’s list/);
  assert.match(check([row("Master Electrician", "OTHER, SAM", "10/15/2027")], "Pat Example").summary, /belongs to someone else: OTHER, SAM/);
  assert.equal(check([row("Master Electrician", "EXAMPLE, SAM", "10/15/2027")], "Pat Example").good, false);
  assert.equal(check([row("Master Electrician", "EXAMPLE, PAT", undefined)], "Pat Example").good, false);
});

test("picks their license when a number is used twice", () => {
  assert.equal(pickLicense([row("Master Electrician", "OTHER, SAM", "10/15/2028"), row("Apprentice Electrician", "EXAMPLE, PAT", "10/15/2027")], "Pat Example").license.type, "Apprentice Electrician");
});

test("only shows a check of the number they have now", () => {
  const activity = [{ id: 1, created_at: "2026-12-26T00:00:00Z", admin: "TDLR", kind: "edit", body: checkBody("123456", null) }];
  assert.equal(latestCheck(activity, "123456 (Apprentice)")?.number, "123456");
  assert.equal(latestCheck(activity, "1234567"), null);
  assert.equal(latestCheck(activity, null), null);
});
