import test from "node:test";
import assert from "node:assert/strict";
import {
  combineMarbleUnitSets,
  normalizeMarbleGrade,
  toggleMarbleUnit,
} from "./marbleLibrary.js";

const units = ["1", "2"];

test("학년 값은 3~6만 허용하고 잘못된 값은 3학년으로 바꾼다", () => {
  assert.equal(normalizeMarbleGrade("5"), "5");
  assert.equal(normalizeMarbleGrade(6), "6");
  assert.equal(normalizeMarbleGrade(""), "3");
  assert.equal(normalizeMarbleGrade("9"), "3");
  assert.equal(normalizeMarbleGrade(undefined), "3");
});

test("단원 선택은 단원 순서를 유지하며 켜고 끈다", () => {
  assert.deepEqual(toggleMarbleUnit(["1", "2", "3"], [], "2"), ["2"]);
  assert.deepEqual(toggleMarbleUnit(["1", "2", "3"], ["2"], "1"), ["1", "2"]);
  assert.deepEqual(toggleMarbleUnit(["1", "2", "3"], ["1", "2"], "1"), ["2"]);
  assert.deepEqual(toggleMarbleUnit(["1", "2"], ["2"], "없는단원"), ["2"]);
});

test("여러 단원의 단어와 문장을 합치고 단원 정보를 붙인다", () => {
  const vocab = [
    [
      { id: "a", word: "apple", meaning: "사과", exampleSentence: "I like apples." },
      { id: "b", word: "book", meaning: "책" },
    ],
    [
      { id: "c", word: "cat", meaning: "고양이" },
      { id: "d", word: "dog", meaning: "강아지" },
    ],
  ];
  const sentences = [
    { unit: "1", items: [{ id: "s1", text: "I like apples." }] },
    null,
  ];

  const combined = combineMarbleUnitSets({
    units,
    vocabularySets: vocab,
    sentenceSets: sentences,
  });

  assert.equal(combined.items.length, 4);
  assert.deepEqual(combined.items.map((item) => item.unit), ["1", "1", "2", "2"]);
  assert.equal(combined.sentences.length, 1);
  assert.equal(combined.sentences[0].unit, "1");
  assert.equal(combined.sentences[0].text, "I like apples.");
  assert.deepEqual(combined.unitSummaries, [
    { unit: "1", wordCount: 2, sentenceCount: 1 },
    { unit: "2", wordCount: 2, sentenceCount: 0 },
  ]);

  const invalid = combineMarbleUnitSets({
    units,
    vocabularySets: [vocab[0], vocab[1]].map((set) => set.slice(0, 1)),
    sentenceSets: [],
  });
  assert.equal(combined.validation.ok, true);
  assert.equal(invalid.validation.ok, false);
  assert.match(invalid.validation.message, /4개/);
});

test("빈 단어나 뜻이 있는 항목은 문제 후보에서 제외한다", () => {
  const combined = combineMarbleUnitSets({
    units: ["1"],
    vocabularySets: [
      [
        { id: "a", word: "apple", meaning: "사과" },
        { id: "b", word: " ", meaning: "빈 단어" },
        { id: "c", word: "book", meaning: "" },
        { id: "d", word: "cat", meaning: "고양이" },
      ],
    ],
    sentenceSets: [],
  });

  assert.deepEqual(combined.items.map((item) => item.id), ["a", "d"]);
  assert.equal(combined.unitSummaries[0].wordCount, 2);
});
