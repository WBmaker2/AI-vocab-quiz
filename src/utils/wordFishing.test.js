import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateFishingScore,
  createFishingRound,
  FISHING_MAX_ROUNDS,
  FISHING_ROUND_DURATION_MS,
  FISHING_ROUND_DURATION_SECONDS,
  getFishingRoundFeedback,
  isFishingCandidateCorrect,
} from "./wordFishing.js";

test("fishing round constants stay aligned", () => {
  assert.equal(FISHING_MAX_ROUNDS, 10);
  assert.equal(FISHING_ROUND_DURATION_SECONDS, FISHING_ROUND_DURATION_MS / 1000);
});

test("createFishingRound builds a bounded round with the answer included", () => {
  const items = Array.from({ length: 8 }, (_, index) => ({
    id: `item-${index}`,
    word: `word-${index}`,
    meaning: `뜻-${index}`,
  }));
  const round = createFishingRound(items, [], 6);

  assert.equal(round.candidates.length, 6);
  assert.ok(round.candidates.some((candidate) => candidate.id === round.answer.id));
});

test("createFishingRound does not show two cards with the same meaning", () => {
  const items = [
    { id: "hello", word: "hello", meaning: "안녕" },
    { id: "hi", word: "hi", meaning: "안녕" },
    { id: "am", word: "am", meaning: "~이다" },
    { id: "is", word: "is", meaning: "~이다" },
    { id: "apple", word: "apple", meaning: "사과" },
    { id: "banana", word: "banana", meaning: "바나나" },
    { id: "cat", word: "cat", meaning: "고양이" },
    { id: "dog", word: "dog", meaning: "강아지" },
    { id: "egg", word: "egg", meaning: "달걀" },
  ];

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const round = createFishingRound(items, [], 6);
    const meanings = round.candidates.map((candidate) =>
      candidate.meaning.trim().toLowerCase(),
    );

    assert.equal(round.candidates.length, 6);
    assert.equal(new Set(meanings).size, meanings.length);
    assert.ok(round.candidates.some((candidate) => candidate.id === round.answer.id));
  }
});

test("isFishingCandidateCorrect accepts another word card with the same meaning", () => {
  assert.equal(
    isFishingCandidateCorrect(
      { id: "hello", word: "hello", meaning: "안녕" },
      { id: "hi", word: "hi", meaning: " 안녕 " },
    ),
    true,
  );
  assert.equal(
    isFishingCandidateCorrect(
      { id: "am", word: "am", meaning: "~이다" },
      { id: "is", word: "is", meaning: "~이다" },
    ),
    true,
  );
  assert.equal(
    isFishingCandidateCorrect(
      { id: "apple", word: "apple", meaning: "사과" },
      { id: "hi", word: "hi", meaning: "안녕" },
    ),
    false,
  );
});

test("fishing feedback uses the right Korean particles", () => {
  assert.equal(
    getFishingRoundFeedback("correct", { word: "hi", meaning: "안녕" }),
    '정답! "hi"의 뜻인 "안녕"을 정확히 낚았어요.',
  );
  assert.equal(
    getFishingRoundFeedback("correct", { word: "you", meaning: "너 / 당신" }),
    '정답! "you"의 뜻인 "너 / 당신"을 정확히 낚았어요.',
  );
  assert.equal(
    getFishingRoundFeedback("wrong", { word: "name", meaning: "이름" }),
    '아쉬워요! 정답은 "이름"이었어요.',
  );
  assert.equal(
    getFishingRoundFeedback("timeout", { word: "great", meaning: "멋진" }),
    '놓쳤어요! 정답은 "멋진"이었어요.',
  );
  assert.equal(
    getFishingRoundFeedback("wrong", { word: "everyone", meaning: "모두" }),
    '아쉬워요! 정답은 "모두"였어요.',
  );
  assert.equal(
    getFishingRoundFeedback("wrong", { word: "am", meaning: "~이다" }),
    '아쉬워요! 정답은 "~이다"였어요.',
  );
});

test("faster correct fishing answers earn more points within the same round", () => {
  const veryFast = calculateFishingScore({ isCorrect: true, reactionMs: 1500 });
  const fast = calculateFishingScore({ isCorrect: true, reactionMs: 2500 });
  const medium = calculateFishingScore({ isCorrect: true, reactionMs: 3500 });
  const slow = calculateFishingScore({ isCorrect: true, reactionMs: 9000 });

  assert.ok(veryFast > fast);
  assert.ok(fast > medium);
  assert.ok(medium > slow);
});

test("fishing speed score stays bounded and preserves wrong-answer scoring", () => {
  assert.equal(calculateFishingScore({ isCorrect: true, reactionMs: 0 }), 140);
  assert.equal(calculateFishingScore({ isCorrect: true, reactionMs: 2100 }), 139);
  assert.equal(calculateFishingScore({ isCorrect: true, reactionMs: 10000 }), 100);
  assert.equal(calculateFishingScore({ isCorrect: true, reactionMs: 20000 }), 100);
  assert.equal(calculateFishingScore({ isCorrect: false, reactionMs: 0 }), -30);
});
