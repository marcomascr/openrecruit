import assert from "node:assert/strict";
import { test } from "node:test";
import { formatName } from "../lib/name.ts";

test("names get proper capitals", () => {
  for (const [typed, wanted] of [
    ["alex rivera", "Alex Rivera"], ["ALEX RIVERA", "Alex Rivera"], ["Alex rivera", "Alex Rivera"], ["alex RIVERA", "Alex Rivera"],
    ["  ana   lópez ", "Ana López"], ["ÁNGEL MUÑOZ", "Ángel Muñoz"], ["EDDIE DE LA CRUZ", "Eddie De La Cruz"], ["mary-ann o'brien", "Mary-Ann O'Brien"], ["PAT MCDONALD III", "Pat McDonald III"],
    ["Ana de la Cruz", "Ana de la Cruz"], ["DeShawn McKay", "DeShawn McKay"], ["JR Smith", "JR Smith"], ["J.R.R. Smith", "J.R.R. Smith"], ["", ""],
  ]) assert.equal(formatName(typed), wanted);
});
