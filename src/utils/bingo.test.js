import test from "node:test";
import assert from "node:assert/strict";
import {
  BINGO_SESSION_CODE_LENGTH,
  createBingoSessionCode,
  normalizeBingoJoinCodeInput,
} from "./bingo.js";

test("createBingoSessionCode always returns six digits", () => {
  assert.equal(BINGO_SESSION_CODE_LENGTH, 6);

  for (let attempt = 0; attempt < 100; attempt += 1) {
    const code = createBingoSessionCode();
    assert.match(code, /^\d{6}$/);
  }
});

test("createBingoSessionCode maps random values to digits", () => {
  assert.equal(createBingoSessionCode(() => 0), "000000");
  assert.equal(createBingoSessionCode(() => 0.999999), "999999");

  const values = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
  let index = 0;
  assert.equal(createBingoSessionCode(() => values[index++]), "123456");
});

test("normalizeBingoJoinCodeInput keeps only six digits", () => {
  assert.equal(normalizeBingoJoinCodeInput("12ab34-56"), "123456");
  assert.equal(normalizeBingoJoinCodeInput("482913"), "482913");
  assert.equal(normalizeBingoJoinCodeInput("4829137"), "482913");
  assert.equal(normalizeBingoJoinCodeInput("BINGO!"), "");
  assert.equal(normalizeBingoJoinCodeInput(" 48 29 13 "), "482913");
});
