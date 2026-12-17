import test from "node:test";
import assert from "node:assert/strict";
import {
  buildMarbleQuestionDeck,
  validateMarbleVocabulary,
} from "./marbleQuestions.js";

const VOCAB_ITEMS = [
  { id: "u1-apple", word: "apple", meaning: "사과", exampleSentence: "I eat an apple.", unit: "1" },
  { id: "u1-banana", word: "banana", meaning: "바나나", exampleSentence: "The banana is yellow.", unit: "1" },
  { id: "u1-book", word: "book", meaning: "책", exampleSentence: "This is my book.", unit: "1" },
  { id: "u1-cat", word: "cat", meaning: "고양이", exampleSentence: "The cat is sleeping.", unit: "1" },
  { id: "u1-dog", word: "dog", meaning: "강아지", exampleSentence: "My dog is happy.", unit: "1" },
  { id: "u2-egg", word: "egg", meaning: "달걀", exampleSentence: "I want an egg.", unit: "2" },
  { id: "u2-fish", word: "fish", meaning: "물고기", exampleSentence: "The fish can swim.", unit: "2" },
  { id: "u2-girl", word: "girl", meaning: "소녀", exampleSentence: "The girl is singing.", unit: "2" },
];

const SENTENCES = [
  { id: "s1", text: "I like apples.", unit: "1" },
  { id: "s2", text: "The cat is sleeping.", unit: "1" },
  { id: "s3", text: "I want an egg.", unit: "2" },
];

const rngNoSwaps = () => 0.999;
const rngSwaps = () => 0;

function normalizeKey(value) {
  return String(value ?? "").trim().toLowerCase();
}

test("4지선다를 만들려면 서로 다른 단어 4개와 뜻 4개가 필요하다", () => {
  assert.equal(validateMarbleVocabulary(VOCAB_ITEMS).ok, true);

  const tooFewWords = VOCAB_ITEMS.slice(0, 3);
  const fewWords = validateMarbleVocabulary(tooFewWords);
  assert.equal(fewWords.ok, false);
  assert.match(fewWords.message, /4개/);

  const duplicateMeanings = [
    { id: "a", word: "hello", meaning: "안녕", unit: "1" },
    { id: "b", word: "hi", meaning: "안녕", unit: "1" },
    { id: "c", word: "apple", meaning: "사과", unit: "1" },
    { id: "d", word: "book", meaning: "책", unit: "1" },
  ];
  const fewMeanings = validateMarbleVocabulary(duplicateMeanings);
  assert.equal(fewMeanings.ok, false);
  assert.equal(fewMeanings.uniqueWordCount, 4);
  assert.equal(fewMeanings.uniqueMeaningCount, 3);
});

test("문제 덱은 세 유형을 고르게 섞고 선택한 모든 단원을 포함한다", () => {
  const deck = buildMarbleQuestionDeck({
    items: VOCAB_ITEMS,
    sentences: SENTENCES,
    rng: rngNoSwaps,
  });

  assert.equal(deck.length, VOCAB_ITEMS.length * 3);
  assert.equal(deck.filter((question) => question.type === "en-to-ko").length, 8);
  assert.equal(deck.filter((question) => question.type === "ko-to-en").length, 8);
  assert.equal(deck.filter((question) => question.type === "reading").length, 8);
  assert.ok(deck.some((question) => question.unit === "1"));
  assert.ok(deck.some((question) => question.unit === "2"));
  assert.equal(new Set(deck.map((question) => question.id)).size, deck.length);

  for (const type of ["en-to-ko", "ko-to-en"]) {
    const typed = deck.filter((question) => question.type === type);
    assert.equal(typed.filter((question) => question.unit === "1").length, 5);
    assert.equal(typed.filter((question) => question.unit === "2").length, 3);
  }
});

test("4지선다 보기는 중복 없이 4개이고 정답이 정확히 하나 들어 있다", () => {
  const deck = buildMarbleQuestionDeck({
    items: VOCAB_ITEMS,
    sentences: SENTENCES,
    rng: rngNoSwaps,
  });
  const choiceQuestions = deck.filter((question) => question.type !== "reading");
  assert.equal(choiceQuestions.length, 16);

  for (const question of choiceQuestions) {
    assert.equal(question.options.length, 4);
    assert.equal(
      new Set(question.options.map((option) => normalizeKey(option))).size,
      4,
    );
    const expectedIndex =
      question.type === "en-to-ko"
        ? question.options.findIndex(
            (option) => normalizeKey(option) === normalizeKey(question.meaning),
          )
        : question.options.findIndex(
            (option) => normalizeKey(option) === normalizeKey(question.word),
          );
    assert.equal(question.correctIndex, expectedIndex);
    assert.ok(question.prompt);
    assert.ok(question.promptLabel);
  }
});

test("오답 보기는 같은 단원 단어를 먼저 쓰고 같은 단원에 부족하면 다른 단원에서 채운다", () => {
  const deck = buildMarbleQuestionDeck({
    items: VOCAB_ITEMS,
    sentences: SENTENCES,
    rng: rngSwaps,
  });
  const unitOneMeanings = new Set(
    VOCAB_ITEMS.filter((item) => item.unit === "1").map((item) => item.meaning),
  );
  const unitOneWords = new Set(
    VOCAB_ITEMS.filter((item) => item.unit === "1").map((item) => item.word),
  );

  for (const question of deck.filter(
    (item) => item.type === "en-to-ko" && item.unit === "1",
  )) {
    for (const option of question.options) {
      assert.ok(unitOneMeanings.has(option), `${question.word}: ${option}`);
    }
  }

  for (const question of deck.filter(
    (item) => item.type === "ko-to-en" && item.unit === "1",
  )) {
    for (const option of question.options) {
      assert.ok(unitOneWords.has(option), `${question.meaning}: ${option}`);
    }
  }

  const unitTwoChoice = deck.find(
    (item) => item.type === "en-to-ko" && item.unit === "2",
  );
  const sameUnitOptions = unitTwoChoice.options.filter(
    (option) =>
      VOCAB_ITEMS.some((item) => item.unit === "2" && item.meaning === option),
  );
  assert.equal(sameUnitOptions.length, 3);
});

test("읽기 문제는 단어와 공개 문장을 섞고 문장이 없으면 예문이나 단어로 채운다", () => {
  const deck = buildMarbleQuestionDeck({
    items: VOCAB_ITEMS,
    sentences: SENTENCES,
    rng: rngNoSwaps,
  });
  const reading = deck.filter((question) => question.type === "reading");
  assert.equal(reading.length, 8);
  assert.ok(reading.some((question) => question.mode === "word"));
  assert.ok(reading.some((question) => question.mode === "sentence"));
  for (const question of reading) {
    assert.equal(question.prompt, question.targetText);
    assert.equal(question.options, undefined);
    assert.equal(question.promptLabel, question.mode === "sentence" ? "문장을 소리 내어 읽어 보세요" : "소리 내어 읽어 보세요");
  }
  const sentenceTexts = new Set(SENTENCES.map((sentence) => sentence.text));
  for (const question of reading.filter((item) => item.mode === "sentence")) {
    assert.ok(sentenceTexts.has(question.prompt));
  }

  const noSentenceSets = buildMarbleQuestionDeck({
    items: VOCAB_ITEMS,
    sentences: [],
    rng: rngNoSwaps,
  }).filter((question) => question.type === "reading");
  assert.ok(noSentenceSets.some((question) => question.mode === "sentence"));
  assert.ok(
    noSentenceSets
      .filter((question) => question.mode === "sentence")
      .every((question) =>
        VOCAB_ITEMS.some((item) => item.exampleSentence === question.prompt),
      ),
  );

  const itemsWithoutExampleSentences = VOCAB_ITEMS.map((item) => ({
    id: item.id,
    word: item.word,
    meaning: item.meaning,
    unit: item.unit,
  }));
  const withoutAnySentences = buildMarbleQuestionDeck({
    items: itemsWithoutExampleSentences,
    sentences: [],
    rng: rngNoSwaps,
  }).filter((question) => question.type === "reading");
  assert.equal(withoutAnySentences.length, 8);
  assert.ok(withoutAnySentences.every((question) => question.mode === "word"));
});

test("같은 단어나 문장이 바로 이어서 나오지 않는다", () => {
  for (const rng of [rngNoSwaps, rngSwaps]) {
    const deck = buildMarbleQuestionDeck({
      items: VOCAB_ITEMS,
      sentences: SENTENCES,
      rng,
    });
    const targetKeys = deck.map((question) =>
      question.type === "reading" && question.mode === "sentence"
        ? `sentence:${normalizeKey(question.targetText)}`
        : `word:${normalizeKey(question.word)}`,
    );

    for (let index = 1; index < targetKeys.length; index += 1) {
      assert.notEqual(
        targetKeys[index],
        targetKeys[index - 1],
        `연속 중복: ${deck[index - 1].id} → ${deck[index].id}`,
      );
    }
  }
});

test("단어가 4개 미만이면 문제 덱을 만들지 않는다", () => {
  assert.throws(
    () =>
      buildMarbleQuestionDeck({
        items: VOCAB_ITEMS.slice(0, 2),
        sentences: [],
        rng: rngNoSwaps,
      }),
    /4개/,
  );
});
