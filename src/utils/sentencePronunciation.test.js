import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateSentencePronunciation,
  getPronunciationGrade,
  normalizePronunciationText,
  tokenizePronunciationText,
} from "./sentencePronunciation.js";

test("normalizePronunciationText strips punctuation and expands contractions and numbers", () => {
  assert.equal(normalizePronunciationText("I'm ten years old."), "i am 10 years old");
  assert.equal(normalizePronunciationText("It’s great!"), "it is great");
  assert.equal(normalizePronunciationText("I don't like it."), "i do not like it");
  assert.equal(normalizePronunciationText("I can't swim."), "i can not swim");
  assert.equal(normalizePronunciationText("Let's go!"), "let us go");
  assert.equal(normalizePronunciationText("It is twenty-one."), "it is 21");
  assert.deepEqual(tokenizePronunciationText("Do you like apples?"), [
    "do",
    "you",
    "like",
    "apples",
  ]);
});

test("evaluateSentencePronunciation gives 100 for an exact sentence match", () => {
  const result = evaluateSentencePronunciation({
    expectedText: "I like apples.",
    candidates: ["I like apples."],
  });

  assert.equal(result.score, 100);
  assert.equal(result.distance, 0);
  assert.deepEqual(
    result.wordResults.map((entry) => entry.status),
    ["correct", "correct", "correct"],
  );
  assert.deepEqual(result.extraWords, []);
});

test("evaluateSentencePronunciation accepts equivalent contractions and numbers", () => {
  const result = evaluateSentencePronunciation({
    expectedText: "I'm ten years old.",
    candidates: ["I am 10 years old"],
  });

  assert.equal(result.score, 100);
  assert.equal(result.recognizedText, "I am 10 years old");
});

test("evaluateSentencePronunciation deducts for missing, substituted, and extra words", () => {
  const missing = evaluateSentencePronunciation({
    expectedText: "I like apples.",
    candidates: ["I apples"],
  });
  assert.equal(missing.score, 67);
  assert.deepEqual(
    missing.wordResults.map((entry) => entry.status),
    ["correct", "missing", "correct"],
  );

  const substituted = evaluateSentencePronunciation({
    expectedText: "I like apples.",
    candidates: ["I like banana."],
  });
  assert.equal(substituted.score, 67);
  assert.deepEqual(substituted.wordResults[2], {
    word: "apples",
    status: "misheard",
    heard: "banana",
  });

  const extra = evaluateSentencePronunciation({
    expectedText: "I like apples.",
    candidates: ["I really like red apples."],
  });
  assert.equal(extra.score, 33);
  assert.deepEqual(extra.extraWords, ["really", "red"]);
});

test("evaluateSentencePronunciation picks the best candidate and handles empty results", () => {
  const best = evaluateSentencePronunciation({
    expectedText: "Do you like apples?",
    candidates: ["Do you like apple", "Do you like apples?", "you like apples"],
  });
  assert.equal(best.score, 100);
  assert.equal(best.recognizedText, "Do you like apples?");

  const empty = evaluateSentencePronunciation({
    expectedText: "I like apples.",
    candidates: [],
    transcript: "",
  });
  assert.equal(empty.score, 0);
  assert.deepEqual(
    empty.wordResults.map((entry) => entry.status),
    ["missing", "missing", "missing"],
  );
});

test("getPronunciationGrade maps scores to Korean feedback bands", () => {
  assert.equal(getPronunciationGrade(95).label, "훌륭해요!");
  assert.equal(getPronunciationGrade(80).label, "잘했어요!");
  assert.equal(getPronunciationGrade(60).label, "조금 더 연습해 볼까요?");
  assert.equal(getPronunciationGrade(20).label, "천천히 다시 말해 보세요.");
  assert.equal(getPronunciationGrade(120).label, "훌륭해요!");
});
