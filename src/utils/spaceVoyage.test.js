import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceSpaceQuestion,
  answerSpaceQuestion,
  buildSpaceQuestionDeck,
  collectSpaceStar,
  createSpaceVoyage,
  getSpaceCourseOptions,
  getSpaceCurrentQuestion,
  getSpaceReviewStatusLabel,
  getSpaceSpeed,
  getSpaceVoyageSummary,
  normalizeSpaceText,
  registerSpaceMiss,
  resumeSpaceAfterFail,
  validateSpaceVocabulary,
  SPACE_CORRECT_BASE_POINTS,
  SPACE_MAX_SHIELDS,
  SPACE_STAR_POINTS,
} from "./spaceVoyage.js";
import {
  combineSpaceUnitSets,
  normalizeSpaceGrade,
  toggleSpaceUnit,
} from "./spaceVoyageLibrary.js";

const VOCAB_ITEMS = [
  { id: "u1-apple", word: "apple", meaning: "사과", unit: "1" },
  { id: "u1-banana", word: "banana", meaning: "바나나", unit: "1" },
  { id: "u1-book", word: "book", meaning: "책", unit: "1" },
  { id: "u1-cat", word: "cat", meaning: "고양이", unit: "1" },
  { id: "u2-dog", word: "dog", meaning: "강아지", unit: "2" },
  { id: "u2-egg", word: "egg", meaning: "달걀", unit: "2" },
  { id: "u2-fish", word: "fish", meaning: "물고기", unit: "2" },
  { id: "u2-girl", word: "girl", meaning: "소녀", unit: "2" },
];

const rngNoSwaps = () => 0.999;

function correctOption(question) {
  return question.options.find((option) => option.correct);
}

function answerCorrect(session) {
  const question = getSpaceCurrentQuestion(session);
  const { session: next, event } = answerSpaceQuestion(
    session,
    correctOption(question).id,
  );
  return { session: next, event };
}

test("세 갈래 항로를 만들려면 서로 다른 영어 단어 3개와 한국어 뜻 3개가 필요하다", () => {
  assert.equal(validateSpaceVocabulary(VOCAB_ITEMS).ok, true);
  assert.deepEqual(getSpaceCourseOptions(2), []);
  assert.deepEqual(getSpaceCourseOptions(5), [5]);
  assert.deepEqual(getSpaceCourseOptions(9), [8, 9]);
  assert.deepEqual(getSpaceCourseOptions(12), [8, 12]);
  assert.deepEqual(getSpaceCourseOptions(20), [8, 12, 16]);

  const fewMeaningItems = [
    { id: "a", word: "hello", meaning: "안녕", unit: "1" },
    { id: "b", word: "hi", meaning: "안녕", unit: "1" },
    { id: "c", word: "apple", meaning: "사과", unit: "1" },
  ];
  const fewMeanings = validateSpaceVocabulary(fewMeaningItems);
  assert.equal(fewMeanings.ok, false);
  assert.equal(fewMeanings.uniqueWordCount, 3);
  assert.equal(fewMeanings.uniqueMeaningCount, 2);

  const sameWord = [
    { id: "a", word: "apple", meaning: "사과", unit: "1" },
    { id: "b", word: "Apple", meaning: "회사", unit: "1" },
    { id: "c", word: "book", meaning: "책", unit: "1" },
  ];
  const fewWords = validateSpaceVocabulary(sameWord);
  assert.equal(fewWords.ok, false);
  assert.match(fewWords.message, /3개/);
});

test("문제 덱은 세 개의 서로 다른 선택지를 만들고 2:1로 뜻→영어와 영어→뜻을 섞는다", () => {
  const deck = buildSpaceQuestionDeck({
    items: VOCAB_ITEMS,
    count: 6,
    rng: rngNoSwaps,
  });

  assert.equal(deck.length, 6);
  assert.deepEqual(
    deck.map((question) => question.type),
    ["ko-to-en", "ko-to-en", "en-to-ko", "ko-to-en", "ko-to-en", "en-to-ko"],
  );
  assert.equal(deck[0].promptLang, "ko");
  assert.equal(deck[2].promptLang, "en");
  assert.equal(deck[2].speakOnStart, deck[2].word);
  assert.equal(deck[0].speakOnStart, "");
  assert.equal(new Set(deck.map((question) => question.id)).size, deck.length);

  for (const question of deck) {
    assert.equal(question.options.length, 3);
    assert.equal(
      new Set(question.options.map((option) => normalizeSpaceText(option.text)))
        .size,
      3,
    );
    const correct = question.options.filter((option) => option.correct);
    assert.equal(correct.length, 1);
    assert.equal(question.correctOptionId, correct[0].id);

    if (question.type === "ko-to-en") {
      assert.equal(question.prompt, question.meaning);
      assert.equal(correct[0].text, question.word);
      assert.ok(question.options.every((option) => option.lang === "en"));
      assert.equal(
        question.options.some(
          (option) =>
            !option.correct &&
            normalizeSpaceText(option.meaning) ===
              normalizeSpaceText(question.meaning),
        ),
        false,
      );
    } else {
      assert.equal(question.prompt, question.word);
      assert.equal(correct[0].text, question.meaning);
      assert.ok(question.options.every((option) => option.lang === "ko"));
      assert.equal(
        question.options.some(
          (option) =>
            !option.correct &&
            normalizeSpaceText(option.word) ===
              normalizeSpaceText(question.word),
        ),
        false,
      );
    }
  }
});

test("문제 덱은 선택한 단원을 번갈아 포함하고 오답은 같은 단원 단어를 먼저 쓴다", () => {
  const deck = buildSpaceQuestionDeck({
    items: VOCAB_ITEMS,
    count: 8,
    rng: rngNoSwaps,
  });
  const unitOne = deck.filter((question) => question.unit === "1");
  const unitTwo = deck.filter((question) => question.unit === "2");

  assert.equal(unitOne.length, 4);
  assert.equal(unitTwo.length, 4);
  assert.notEqual(deck[0].unit, deck[1].unit);

  for (const question of unitOne.slice(0, 2)) {
    for (const option of question.options) {
      assert.equal(option.unit, "1", `${question.id}: ${option.text}`);
    }
  }
});

test("같은 뜻을 가진 단어가 있어도 정답이 두 개인 선택지를 만들지 않는다", () => {
  const duplicateMeaningItems = [
    { id: "hello", word: "hello", meaning: "안녕", unit: "1" },
    { id: "hi", word: "hi", meaning: "안녕", unit: "1" },
    { id: "apple", word: "apple", meaning: "사과", unit: "1" },
    { id: "banana", word: "banana", meaning: "바나나", unit: "1" },
    { id: "book", word: "book", meaning: "책", unit: "1" },
  ];
  const deck = buildSpaceQuestionDeck({
    items: duplicateMeaningItems,
    count: 5,
    rng: rngNoSwaps,
  });

  for (const question of deck) {
    assert.equal(question.options.filter((option) => option.correct).length, 1);
    const wouldBeCorrect = question.options.filter((option) =>
      question.type === "ko-to-en"
        ? normalizeSpaceText(option.meaning) ===
          normalizeSpaceText(question.meaning)
        : normalizeSpaceText(option.word) ===
          normalizeSpaceText(question.word),
    );
    assert.equal(wouldBeCorrect.length, 1, question.id);
    const helloOptions = question.options.filter((option) =>
      ["hello", "hi"].includes(normalizeSpaceText(option.word)),
    );
    assert.ok(helloOptions.length <= 1, question.id);
  }
});

test("영어→뜻 문제에서 같은 뜻을 가진 다른 단어를 오답 선택지로 쓰지 않는다", () => {
  const cases = [
    {
      duplicate: { id: "see", word: "see", meaning: "보다", unit: "1" },
      target: { id: "look", word: "look", meaning: "보다", unit: "1" },
    },
    {
      duplicate: { id: "hi", word: "hi", meaning: "안녕", unit: "1" },
      target: { id: "hello", word: "hello", meaning: "안녕", unit: "1" },
    },
  ];

  for (const { duplicate, target } of cases) {
    const items = [
      duplicate,
      { id: "apple", word: "apple", meaning: "사과", unit: "1" },
      target,
      { id: "banana", word: "banana", meaning: "바나나", unit: "1" },
      { id: "book", word: "book", meaning: "책", unit: "1" },
    ];
    const deck = buildSpaceQuestionDeck({
      items,
      count: 5,
      rng: rngNoSwaps,
    });
    const question = deck[2];

    assert.equal(question.type, "en-to-ko");
    assert.equal(question.prompt, target.word);
    const optionTexts = question.options.map((option) =>
      normalizeSpaceText(option.text),
    );
    assert.equal(new Set(optionTexts).size, 3, question.id);
    assert.equal(
      optionTexts.filter(
        (text) => text === normalizeSpaceText(target.meaning),
      ).length,
      1,
      question.id,
    );
    assert.equal(
      question.options.some(
        (option) =>
          !option.correct &&
          normalizeSpaceText(option.word) ===
            normalizeSpaceText(duplicate.word),
      ),
      false,
      question.id,
    );
  }
});

test("단원 조합은 빈 항목을 빼고 검증 결과를 돌려준다", () => {
  const combined = combineSpaceUnitSets({
    units: ["1", "2"],
    vocabularySets: [
      [...VOCAB_ITEMS.filter((item) => item.unit === "1"), { word: "", meaning: "빈 단어" }],
      VOCAB_ITEMS.filter((item) => item.unit === "2"),
    ],
  });

  assert.equal(combined.items.length, 8);
  assert.equal(combined.validation.ok, true);
  assert.deepEqual(combined.unitSummaries, [
    { unit: "1", wordCount: 4 },
    { unit: "2", wordCount: 4 },
  ]);
  assert.deepEqual(toggleSpaceUnit(["1", "2", "3"], ["1"], "3"), ["1", "3"]);
  assert.deepEqual(toggleSpaceUnit(["1", "2"], ["1"], "1"), []);
  assert.equal(normalizeSpaceGrade("6"), "6");
  assert.equal(normalizeSpaceGrade("9"), "3");
});

test("우주 여행은 3개 보호막과 코스 길이로 시작하고 별은 점수만 올린다", () => {
  const deck = buildSpaceQuestionDeck({
    items: VOCAB_ITEMS,
    count: 8,
    rng: rngNoSwaps,
  });
  const session = createSpaceVoyage(deck, 5);

  assert.equal(session.deck.length, 5);
  assert.equal(session.totalQuestions, 5);
  assert.equal(session.shields, SPACE_MAX_SHIELDS);
  assert.equal(session.questionIndex, 0);
  assert.equal(session.phase, "playing");

  const withStar = collectSpaceStar(session);
  assert.equal(withStar.session.score, SPACE_STAR_POINTS);
  assert.equal(withStar.session.starsCollected, 1);
  assert.equal(withStar.session.combo, 0);
  assert.equal(withStar.event.points, SPACE_STAR_POINTS);
  assert.equal(collectSpaceStar({ ...session, phase: "between" }).event, null);
});

test("정답을 연속으로 맞히면 보너스가 붙고 콤보는 최대 보너스에서 멈춘다", () => {
  const deck = buildSpaceQuestionDeck({
    items: VOCAB_ITEMS,
    count: 8,
    rng: rngNoSwaps,
  });
  let session = createSpaceVoyage(deck, 8);
  const points = [];

  for (let index = 0; index < 7; index += 1) {
    const answered = answerCorrect(session);
    points.push(answered.event.points);
    session = advanceSpaceQuestion(answered.session);
  }

  assert.deepEqual(points, [100, 120, 140, 160, 180, 200, 200]);
  assert.equal(session.score, 1100);
  assert.equal(session.combo, 7);
  assert.equal(session.bestCombo, 7);
  assert.equal(session.correctCount, 7);
  assert.equal(session.firstTryCorrect, 7);
  assert.equal(session.questionIndex, 7);
  assert.equal(session.phase, "playing");
});

test("오답은 보호막을 하나 줄이고 콤보를 끊으며 마지막 보호막이 사라지면 귀환한다", () => {
  const deck = buildSpaceQuestionDeck({
    items: VOCAB_ITEMS,
    count: 5,
    rng: rngNoSwaps,
  });
  let session = createSpaceVoyage(deck, 5);
  session = advanceSpaceQuestion(answerCorrect(session).session);
  const question = getSpaceCurrentQuestion(session);
  const wrongOption = question.options.find((option) => !option.correct);

  const firstWrong = answerSpaceQuestion(session, wrongOption.id);
  assert.equal(firstWrong.session.shields, 2);
  assert.equal(firstWrong.session.phase, "playing");
  assert.equal(firstWrong.session.combo, 0);
  assert.equal(firstWrong.session.wrongCount, 1);
  assert.equal(firstWrong.event.kind, "wrong");
  assert.match(firstWrong.event.message, new RegExp(wrongOption.meaning));

  const secondWrong = answerSpaceQuestion(firstWrong.session, wrongOption.id);
  const lastWrong = answerSpaceQuestion(secondWrong.session, wrongOption.id);
  assert.equal(lastWrong.session.shields, 0);
  assert.equal(lastWrong.session.phase, "failed");
  assert.equal(lastWrong.event.failed, true);

  const resumed = resumeSpaceAfterFail(lastWrong.session);
  assert.equal(resumed.phase, "playing");
  assert.equal(resumed.shields, 2);
  assert.equal(resumed.questionIndex, 1);
  assert.equal(resumed.score, session.score);
  assert.equal(resumed.continues, 1);

  const resolved = answerCorrect(resumed);
  assert.equal(resolved.session.results[1].firstTry, false);
  assert.equal(resolved.session.results[1].wrongPicks.length, 3);
});

test("정답 단어를 놓치면 같은 문제를 다시 보내고 한 번에 맞힌 문제로 세지 않는다", () => {
  const deck = buildSpaceQuestionDeck({
    items: VOCAB_ITEMS,
    count: 5,
    rng: rngNoSwaps,
  });
  let session = createSpaceVoyage(deck, 5);
  session = answerCorrect(session).session;
  session = advanceSpaceQuestion(session);
  const beforeMiss = session;

  const missed = registerSpaceMiss(session);
  assert.equal(missed.session.phase, "playing");
  assert.equal(missed.session.questionIndex, beforeMiss.questionIndex);
  assert.equal(missed.session.combo, 0);
  assert.equal(missed.session.missCount, 1);
  assert.equal(missed.session.current.misses, 1);
  assert.match(missed.event.message, /놓쳤어요/);

  const resolved = answerCorrect(missed.session);
  assert.equal(resolved.session.phase, "between");
  assert.equal(resolved.session.results[1].firstTry, false);
  assert.equal(resolved.session.results[1].misses, 1);

  const advanced = advanceSpaceQuestion(resolved.session);
  assert.equal(advanced.phase, "playing");
  assert.equal(advanced.questionIndex, beforeMiss.questionIndex + 1);
  assert.deepEqual(advanced.current, { wrongPicks: [], misses: 0 });
});

test("마지막 단어를 맞히면 여행이 끝나고 요약과 복습 목록을 만든다", () => {
  const deck = buildSpaceQuestionDeck({
    items: VOCAB_ITEMS,
    count: 5,
    rng: rngNoSwaps,
  });
  let session = createSpaceVoyage(deck, 5);

  for (let index = 0; index < 5; index += 1) {
    const answered = answerCorrect(session);
    session = answered.session;

    if (index < 4) {
      assert.equal(answered.event.cleared, false);
      session = advanceSpaceQuestion(session);
    } else {
      assert.equal(answered.event.cleared, true);
    }
  }

  assert.equal(session.phase, "cleared");
  assert.equal(advanceSpaceQuestion(session), session);

  const summary = getSpaceVoyageSummary(session);
  assert.equal(summary.total, 5);
  assert.equal(summary.answered, 5);
  assert.equal(summary.firstTryCorrect, 5);
  assert.equal(summary.accuracy, 100);
  assert.equal(summary.score, 100 + 120 + 140 + 160 + 180);
  assert.equal(summary.bestCombo, 5);
  assert.equal(summary.review.length, 5);
  assert.ok(summary.review.every((item) => item.answered && item.firstTry));
  assert.equal(
    getSpaceReviewStatusLabel(summary.review[0]),
    "한 번에 맞힘",
  );
  assert.equal(
    getSpaceReviewStatusLabel({
      answered: true,
      firstTry: false,
      wrongPicks: ["tall"],
      misses: 1,
    }),
    "다시 확인 · 오답 1번 · 놓침 1번",
  );
});

test("화면 폭과 문제가 늘수록 속도가 조금 빨라지지만 상한이 있다", () => {
  assert.ok(getSpaceSpeed(360, 0) >= 96);
  assert.ok(getSpaceSpeed(1200, 0) <= 236);
  assert.ok(getSpaceSpeed(1200, 8) > getSpaceSpeed(1200, 0));
  assert.ok(getSpaceSpeed(1200, 30) <= Math.round(236 * 1.14));
  assert.equal(SPACE_CORRECT_BASE_POINTS, 100);
});
