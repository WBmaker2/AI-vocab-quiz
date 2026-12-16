import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceMatchingBoard,
  createListeningQuestions,
  isMatchingCardPairMatch,
  isMatchingCompleteAfterMatch,
} from "./quiz.js";

test("createListeningQuestions uses the full pool for distractors when review items are few", () => {
  const reviewItems = [{ id: "1", word: "apple", meaning: "사과" }];
  const allItems = [
    { id: "1", word: "apple", meaning: "사과" },
    { id: "2", word: "banana", meaning: "바나나" },
    { id: "3", word: "cat", meaning: "고양이" },
    { id: "4", word: "dog", meaning: "강아지" },
  ];

  const [question] = createListeningQuestions(reviewItems, allItems);

  assert.equal(question.choices.length, 4);
  assert.ok(question.choices.includes("사과"));
});

test("isMatchingCardPairMatch accepts different cards with the same meaning", () => {
  assert.equal(
    isMatchingCardPairMatch(
      { pairId: "hello-id", meaning: "안녕", label: "안녕" },
      { pairId: "hi-id", meaning: "안녕", label: "hi" },
    ),
    true,
  );
  assert.equal(
    isMatchingCardPairMatch(
      { pairId: "am-id", meaning: "~이다", label: "~이다" },
      { pairId: "is-id", meaning: " ~이다 ", label: "is" },
    ),
    true,
  );
  assert.equal(
    isMatchingCardPairMatch(
      { pairId: "hello-id", meaning: "안녕", label: "안녕" },
      { pairId: "bye-id", meaning: "잘 가", label: "goodbye" },
    ),
    false,
  );
  assert.equal(
    isMatchingCardPairMatch(
      { pairId: "same-id", label: "메아리" },
      { pairId: "same-id", meaning: "", label: "echo" },
    ),
    true,
  );
});

test("isMatchingCompleteAfterMatch only completes on the final pair", () => {
  assert.equal(
    isMatchingCompleteAfterMatch({ solvedPairs: 3, totalPairs: 5 }),
    false,
  );
  assert.equal(
    isMatchingCompleteAfterMatch({ solvedPairs: 4, totalPairs: 5 }),
    true,
  );
});

test("advanceMatchingBoard preserves totalPairs for later completion checks", () => {
  const nextState = advanceMatchingBoard({
    totalPairs: 5,
    leftCards: [{ slotId: "left-1" }],
    rightCards: [{ slotId: "right-1" }],
    remainingPairs: [{ id: "2", word: "banana", meaning: "바나나" }],
    leftIndex: 0,
    rightIndex: 0,
  });

  assert.equal(nextState.totalPairs, 5);
  assert.equal(
    isMatchingCompleteAfterMatch({
      solvedPairs: 4,
      totalPairs: nextState.totalPairs,
    }),
    true,
  );
});
