// Checks how details are found in resumes. Everyone here is invented.
import assert from "node:assert/strict";
import test from "node:test";
import { nameFromFile, parseResume } from "../scripts/resume-parser.mjs";

test("address above the headings, and a school's address below", () => {
  const text = "Dana Rivers\n12 Oak Road\nDallas, TX 75201\n(555)-432-5785\nDana00@Example.com\n\n\nSkills\nLifting\n\nEducation\n● 220 N. Main Street Wingate, NC 28174";
  assert.deepEqual(parseResume(text, "ResumeDanaRivers.pdf"), { name: "Dana Rivers", email: "dana00@example.com", phone: "(555)-432-5785", city: "Dallas", state: "TX", zip: "75201" });
});

test("no address: leaves the place empty instead of using a school's", () => {
  const text = "SAM O'NEIL\nsam@example.com\n555-243-0576\n\nPROFESSIONAL SUMMARY\nHard worker\nEDUCATION & TRAINING\nForklift – Keller, TX | June 2022\nCollege, Fort Worth, TX 76102";
  assert.deepEqual(parseResume(text, "ResumeSamONeil (1).pdf"), { name: "Sam O'Neil", email: "sam@example.com", phone: "555-243-0576", city: null, state: null, zip: null });
});

test("everything on one line", () => {
  const found = parseResume("José Peña\nHouston, Texas | +1 555.222.3333 | jose.p@mail.example.com\nExperience", "ResumeJosePena.pdf");
  assert.deepEqual(found, { name: "José Peña", email: "jose.p@mail.example.com", phone: "+1 555.222.3333", city: "Houston", state: "TX", zip: null });
});

test("street and city on one line keeps the ZIP code, not a wrong city", () => {
  const found = parseResume("Lee Park\n9 Elm St Austin, TX 78701-1234\n", "resume.pdf");
  assert.deepEqual([found.name, found.city, found.state, found.zip], ["Lee Park", null, "TX", "78701"]);
});

test("words that look like state codes don't count", () => assert.equal(parseResume("Lee Park\nWORK IN OR NEAR TOWN\n", "Resume.pdf").state, null));
test("dates and long numbers aren't phone numbers", () => assert.equal(parseResume("Lee Park\n2019 2020 2021\nID 123456789012\n", "Resume.pdf").phone, null));
test("a scan gives only the file's name", () => assert.deepEqual(parseResume("", "ResumeAnaLopez.pdf"), { name: "Ana Lopez", email: null, phone: null, city: null, state: null, zip: null }));
test("file names", () => {
  assert.equal(nameFromFile("Resume_john_smith.pdf"), "John Smith");
  assert.equal(nameFromFile("Resume.pdf"), "");
});
