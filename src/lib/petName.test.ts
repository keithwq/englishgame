import { test } from "node:test";
import assert from "node:assert/strict";
import {
  defaultEnglishPetName,
  isValidEnglishPetName,
  normalizeEnglishPetName,
} from "./petName";

test("English pet name validation and normalization", () => {
  assert.equal(isValidEnglishPetName("Lumi"), true);
  assert.equal(isValidEnglishPetName("star fox"), true);
  assert.equal(isValidEnglishPetName("Pip-Boy"), true);
  assert.equal(isValidEnglishPetName("O'Neil"), true);

  assert.equal(normalizeEnglishPetName("  lumi  "), "Lumi");
  assert.equal(normalizeEnglishPetName("star   fox"), "Star Fox");
  assert.equal(normalizeEnglishPetName("McFluff"), "McFluff");

  assert.equal(isValidEnglishPetName("小语"), false);
  assert.equal(isValidEnglishPetName("L"), false);
  assert.equal(isValidEnglishPetName(""), false);
  assert.equal(isValidEnglishPetName("Lumi123"), false);
  assert.equal(isValidEnglishPetName("Lumi-"), false);
  assert.equal(isValidEnglishPetName("TooLongEnglishPetName"), false);

  assert.equal(defaultEnglishPetName("fox"), "Lumi");
  assert.equal(defaultEnglishPetName("dragon"), "Spark");
  assert.equal(defaultEnglishPetName("cat"), "Milo");
});
