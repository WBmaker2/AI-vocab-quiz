import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateSentenceSessionSummary,
  createSentenceBoard,
  createSentenceQuestions,
  createShuffledTokenOrder,
  getBankTokenIds,
  getSentenceDuplicateKey,
  isBoardComplete,
  isBoardCorrect,
  parseSentence,
  parseSentenceLines,
  placeTokenInAnswer,
  returnTokenToBank,
  swapAnswerToken,
  toggleBankToken,
} from "./sentenceOrder.js";

function seededRandom(values) {
  let index = 0;
  return () => {
    const value = values[index % values.length];
    index += 1;
    return value;
  };
}

test("parseSentence separates terminal punctuation and contractions", () => {
  assert.deepEqual(parseSentence("I like apples."), {
    ok: true,
    error: "",
    text: "I like apples.",
    tokens: ["I", "like", "apples", "."],
  });
  assert.deepEqual(parseSentence("  Do you like apples? ").tokens, [
    "Do",
    "you",
    "like",
    "apples",
    "?",
  ]);
  assert.deepEqual(parseSentence("Wow, it’s great!").tokens, [
    "Wow",
    ",",
    "it's",
    "great",
    "!",
  ]);
  assert.deepEqual(parseSentence("It's ice-cream.").tokens, [
    "It's",
    "ice-cream",
    ".",
  ]);
});

test("parseSentence rejects missing or unsupported punctuation", () => {
  assert.equal(parseSentence("I like apples").ok, false);
  assert.match(parseSentence("I like apples").error, /마침표/);
  assert.equal(parseSentence("Really?!").ok, false);
  assert.equal(parseSentence("Wait...").ok, false);
  assert.equal(parseSentence('She said "hello."').ok, false);
  assert.equal(parseSentence("Hello, , world.").ok, false);
  assert.equal(parseSentence("hello.").text, "hello.");
});

test("parseSentence enforces length and token limits", () => {
  const tooManyTokens = Array.from({ length: 12 }, (_, index) => `word${index + 1}`).join(" ") + ".";
  assert.equal(parseSentence(tooManyTokens).ok, false);
  assert.match(parseSentence(tooManyTokens).error, /12개/);
  assert.equal(parseSentence(`${"a".repeat(160)}.`).ok, false);
});

test("parseSentenceLines reports valid lines and line-numbered errors", () => {
  const result = parseSentenceLines("I like apples.\n\nI like apples\nGood, it's fun!");

  assert.equal(result.valid.length, 2);
  assert.equal(result.valid[1].lineNumber, 4);
  assert.deepEqual(result.valid[1].tokens, ["Good", ",", "it's", "fun", "!"]);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].lineNumber, 3);
});

test("duplicate keys ignore case and whitespace differences", () => {
  assert.equal(
    getSentenceDuplicateKey(parseSentence("I  like Apples.").tokens),
    getSentenceDuplicateKey(parseSentence("i like apples.").tokens),
  );
});

test("token shuffling never starts in canonical order and is deterministic with injected random", () => {
  const tokens = ["I", "get", "up", "."];
  const ordered = createShuffledTokenOrder(tokens, seededRandom([0.999]));
  assert.notDeepEqual(
    ordered.map((id) => tokens[Number(id.slice(1))]),
    tokens,
  );

  const first = createShuffledTokenOrder(tokens, seededRandom([0.1, 0.2, 0.3]));
  const second = createShuffledTokenOrder(tokens, seededRandom([0.1, 0.2, 0.3]));
  assert.deepEqual(first, second);
});

test("board placement supports bank-to-answer, reorder, return, and toggle", () => {
  const tokens = ["I", "like", "apples", "."];
  let board = createSentenceBoard(tokens, () => 0.2);
  const [firstId, secondId] = getBankTokenIds(board);

  board = placeTokenInAnswer(board, firstId);
  board = placeTokenInAnswer(board, secondId);
  assert.deepEqual(board.answerIds, [firstId, secondId]);

  board = placeTokenInAnswer(board, secondId, 0);
  assert.deepEqual(board.answerIds, [secondId, firstId]);

  board = swapAnswerToken(board, firstId, "left");
  assert.deepEqual(board.answerIds, [firstId, secondId]);

  board = returnTokenToBank(board, secondId);
  assert.deepEqual(board.answerIds, [firstId]);
  assert.ok(getBankTokenIds(board).includes(secondId));

  board = toggleBankToken(board, secondId);
  assert.deepEqual(board.answerIds, [firstId, secondId]);
  board = toggleBankToken(board, secondId);
  assert.deepEqual(board.answerIds, [firstId]);
});

test("correctness compares token text so duplicate words are interchangeable", () => {
  const tokens = ["I", "like", "dogs", "and", "I", "like", "cats", "."];
  let board = createSentenceBoard(tokens, () => 0.3);
  const tokenI = board.tokens.filter((token) => token.text === "I");
  const tokenLike = board.tokens.filter((token) => token.text === "like");

  // Swap the two identical "I" cards and the two identical "like" cards.
  const answerOrder = [
    tokenI[1].id,
    tokenLike[1].id,
    "t2",
    "t3",
    tokenI[0].id,
    tokenLike[0].id,
    "t6",
    "t7",
  ];

  board = { ...board, answerIds: answerOrder };
  assert.equal(isBoardComplete(board), true);
  assert.equal(isBoardCorrect(board), true);
});

test("incomplete and wrong boards are not correct", () => {
  const tokens = ["I", "like", "apples", "."];
  let board = createSentenceBoard(tokens, () => 0.4);

  board = { ...board, answerIds: ["t0", "t1", "t2"] };
  assert.equal(isBoardComplete(board), false);
  assert.equal(isBoardCorrect(board), false);

  board = { ...board, answerIds: ["t2", "t1", "t0", "t3"] };
  assert.equal(isBoardComplete(board), true);
  assert.equal(isBoardCorrect(board), false);
});

test("createSentenceQuestions shuffles questions and keeps the final punctuation token", () => {
  const questions = createSentenceQuestions(
    [
      { id: "a", unit: "3", text: "I like apples.", tokens: ["I", "like", "apples", "."] },
      { id: "b", unit: "4", text: "Do you like apples?", tokens: ["Do", "you", "like", "apples", "?"] },
    ],
    { random: seededRandom([0.1, 0.8, 0.3, 0.6, 0.2]) },
  );

  assert.equal(questions.length, 2);
  assert.equal(questions[0].initialBankOrder.length, questions[0].tokens.length);
  assert.equal(questions.every((question) => [".", "?"].includes(question.tokens.at(-1))), true);
});

test("session summary rounds first-try rate and clamps invalid values", () => {
  assert.deepEqual(
    calculateSentenceSessionSummary({
      totalQuestions: 3,
      firstTryCount: 2,
      totalRetryCount: 4,
    }),
    {
      totalQuestions: 3,
      firstTryCount: 2,
      totalRetryCount: 4,
      firstTryRate: 67,
    },
  );
  assert.deepEqual(
    calculateSentenceSessionSummary({
      totalQuestions: 0,
      firstTryCount: 5,
      totalRetryCount: -2,
    }),
    {
      totalQuestions: 0,
      firstTryCount: 0,
      totalRetryCount: 0,
      firstTryRate: 0,
    },
  );
});
