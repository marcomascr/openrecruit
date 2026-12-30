// Checks the orientation's text. Run with `npm test` after any edit in content/orientation.
import assert from "node:assert/strict";
import test from "node:test";
import { job as jobEn } from "../content/orientation/en/job.ts";
import { scenes as scenesEn } from "../content/orientation/en/pictures.ts";
import { tools as toolsEn } from "../content/orientation/en/tools.ts";
import { job as jobEs } from "../content/orientation/es/job.ts";
import { scenes as scenesEs } from "../content/orientation/es/pictures.ts";
import { tools as toolsEs } from "../content/orientation/es/tools.ts";
import { sources } from "../content/orientation/sources.ts";
import { readySections, toolNames } from "../content/orientation/types.ts";
import { ui } from "../content/orientation/ui.ts";

const sections = { job: [jobEn, jobEs] };

/** Every piece of text inside a value, with functions called on sample input. */
function strings(value) {
  if (typeof value === "string") return [value];
  if (typeof value === "function") return strings(value(1, 6));
  return value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];
}

/** What must be the same in both languages. */
const shape = (s) => ({ id: s.id, minutes: s.minutes, screens: s.screens.map((x) => [x.id, x.kind, x.picture, x.tools, x.body?.length, x.points?.length, x.terms?.length, !!x.remember, x.choices?.map((c) => !!c.best)]) });

test("every ready section is tested here", () => assert.deepEqual(Object.keys(sections), [...readySections]));

for (const [id, [en, es]] of Object.entries(sections)) {
  test(`${id}: both languages have the same screens`, () => assert.deepEqual(shape(en), shape(es)));

  test(`${id}: screens are complete`, () => {
    for (const { screens } of [en, es]) {
      assert.equal(new Set(screens.map((s) => s.id)).size, screens.length, "screen ids repeat");
      assert.equal(screens.at(-1).kind, "recap");
      for (const s of screens) {
        if (s.choices) assert.equal(s.choices.filter((c) => c.best).length, 1, `${s.id} needs one best answer`);
        if (s.picture) assert.ok(scenesEn[s.picture] && scenesEs[s.picture], `${s.id} has no picture description`);
        for (const line of strings(s)) assert.ok(line.trim(), `${s.id} has empty text`);
      }
      assert.ok(screens.filter((s) => s.kind === "practice").length >= 3);
      assert.ok(screens.some((s) => s.kind === "situation"));
    }
  });

  test(`${id}: sources point to real screens`, () => {
    assert.ok(sources[id]?.length);
    for (const s of sources[id]) {
      assert.match(s.url, /^https:\/\//);
      for (const screen of s.screens) assert.ok(en.screens.some((x) => x.id === screen), `no screen called ${screen}`);
    }
  });
}

test("every tool is described in both languages, without giving its name away", () => {
  for (const name of toolNames)
    for (const tool of [toolsEn[name], toolsEs[name]]) {
      assert.ok(tool.use && tool.mistake && tool.looks);
      assert.ok(!tool.looks.toLowerCase().includes(tool.name.split(" (")[0].toLowerCase()), `${name}: the description names the tool`);
    }
});

test("no words that make it sound like a school", () => {
  const en = /\b(courses?|students?|enroll\w*|tuition|grades?|exams?|certificates?|diplomas?)\b/i;
  const es = /(^|[^\p{L}])(cursos?|estudiantes?|alumn[oa]s?|inscri\p{L}*|matr[ií]cula\p{L}*|calificaci[oó]n(es)?|ex[aá]men(es)?|certificados?|diplomas?)(?!\p{L})/iu;
  for (const line of strings([jobEn, scenesEn, toolsEn, ui.en])) assert.doesNotMatch(line, en);
  for (const line of strings([jobEs, scenesEs, toolsEs, ui.es])) assert.doesNotMatch(line, es);
});
