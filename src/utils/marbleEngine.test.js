import test from "node:test";
import assert from "node:assert/strict";
import {
  MARBLE_BONUS_REWARD,
  MARBLE_DEFAULT_ROUNDS,
  MARBLE_ROUND_OPTIONS,
  MARBLE_SPACES,
  MARBLE_STARTING_CASH,
  MARBLE_START_REWARD,
  MARBLE_TOKENS,
} from "./marbleBoard.js";
import {
  advanceMarbleTurn,
  createMarbleGame,
  getMarbleCurrentPlayer,
  getMarbleNetWorth,
  getMarbleResults,
  purchaseMarbleProperty,
  rollMarbleDice,
  skipMarblePurchase,
  submitMarbleChoiceAnswer,
  submitMarbleReadingAnswer,
} from "./marbleEngine.js";

const QUESTION_DECK = [
  {
    id: "q-apple-en",
    type: "en-to-ko",
    prompt: "apple",
    promptLabel: "영어 단어의 뜻을 고르세요",
    options: ["사과", "바나나", "책", "고양이"],
    correctIndex: 0,
    word: "apple",
    meaning: "사과",
    exampleSentence: "I like apples.",
    unit: "1",
  },
  {
    id: "q-apple-ko",
    type: "ko-to-en",
    prompt: "사과",
    promptLabel: "뜻에 맞는 영어 단어를 고르세요",
    options: ["cat", "apple", "book", "banana"],
    correctIndex: 1,
    word: "apple",
    meaning: "사과",
    exampleSentence: "I like apples.",
    unit: "1",
  },
  {
    id: "q-apple-read",
    type: "reading",
    mode: "word",
    promptLabel: "소리 내어 읽어 보세요",
    prompt: "apple",
    targetText: "apple",
    word: "apple",
    meaning: "사과",
    unit: "1",
  },
];

function rngForRoll(roll) {
  return () => (roll - 1) / 6 + 0.01;
}

const rngNoSwaps = () => 0.999;

function makePlayers(count = 2) {
  return Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    name: `학생 ${index + 1}`,
    tokenId: MARBLE_TOKENS[index].id,
  }));
}

function makeGame({ count = 2, totalRounds = 8, deck = QUESTION_DECK } = {}) {
  return createMarbleGame({
    players: makePlayers(count),
    totalRounds,
    questionDeck: deck,
    rng: rngNoSwaps,
  });
}

function setCurrentPlayer(state, patch) {
  const current = getMarbleCurrentPlayer(state);
  return {
    ...state,
    players: state.players.map((player) =>
      player.id === current.id ? { ...player, ...patch } : player,
    ),
  };
}

function setPlayer(state, playerId, patch) {
  return {
    ...state,
    players: state.players.map((player) =>
      player.id === playerId ? { ...player, ...patch } : player,
    ),
  };
}

test("보드판은 24칸이고 구매 가능한 땅은 18칸이며 라운드는 8·12·16·20 중 고른다", () => {
  assert.equal(MARBLE_DEFAULT_ROUNDS, 20);
  assert.deepEqual(MARBLE_ROUND_OPTIONS, [8, 12, 16, 20]);
  assert.equal(MARBLE_SPACES.length, 24);
  assert.equal(
    MARBLE_SPACES.filter((space) => space.type === "property").length,
    18,
  );
  assert.equal(MARBLE_SPACES[0].type, "start");
  assert.equal(MARBLE_SPACES.filter((space) => space.type === "bonus").length, 3);
  assert.deepEqual(
    MARBLE_SPACES.filter((space) => space.type === "property")
      .map((space) => space.price)
      .sort((left, right) => left - right),
    [
      600, 600, 600, 600, 600, 600,
      800, 800, 800, 800,
      1000, 1000, 1000, 1000,
      1200, 1200, 1200, 1200,
    ],
  );
});

test("createMarbleGame은 참가자를 섞어 순서를 정하고 초기 자산을 지급한다", () => {
  const game = makeGame({ count: 3 });
  const other = createMarbleGame({
    players: makePlayers(3),
    totalRounds: 8,
    questionDeck: QUESTION_DECK,
    rng: () => 0,
  });

  assert.equal(game.phase, "awaiting-roll");
  assert.equal(game.round, 1);
  assert.deepEqual([...game.turnOrder].sort(), ["p1", "p2", "p3"]);
  assert.notDeepEqual(game.turnOrder, other.turnOrder);
  assert.equal(game.players.length, 3);
  for (const player of game.players) {
    assert.equal(player.cash, MARBLE_STARTING_CASH);
    assert.equal(player.position, 0);
    assert.deepEqual(player.propertyIds, []);
  }
});

test("주사위는 1부터 6까지 나오고 주인 없는 땅에서 문제를 낸다", () => {
  const game = makeGame();
  const next = rollMarbleDice(game, rngForRoll(4));
  const current = getMarbleCurrentPlayer(game);

  assert.equal(next.lastRoll, 4);
  assert.equal(next.phase, "question");
  assert.equal(getMarbleCurrentPlayer(next).position, 4);
  assert.equal(next.pending.kind, "property");
  assert.equal(next.pending.spaceIndex, 4);
  assert.equal(next.pending.question.id, "q-apple-en");
  assert.deepEqual(next.lastMove.path, [1, 2, 3, 4]);
  assert.equal(next.players.find((player) => player.id === current.id).cash, 10000);
});

test("START를 지나면 $500을 한 번 받고 도착해도 받는다", () => {
  const game = setCurrentPlayer(makeGame(), { position: 22 });
  const passed = rollMarbleDice(game, rngForRoll(4));
  const currentId = getMarbleCurrentPlayer(game).id;

  assert.equal(passed.lastMove.passedStart, true);
  assert.equal(passed.lastMove.startReward, MARBLE_START_REWARD);
  assert.equal(passed.players.find((player) => player.id === currentId).cash, 10500);
  assert.equal(getMarbleCurrentPlayer(passed).position, 2);

  const gameAtStart = setCurrentPlayer(makeGame(), { position: 20 });
  const landed = rollMarbleDice(gameAtStart, rngForRoll(4));
  assert.equal(landed.lastMove.passedStart, true);
  assert.equal(landed.phase, "feedback");
  assert.equal(landed.resolution.outcome, "start");
  assert.equal(landed.players.find((player) => player.id === currentId).cash, 10500);
  assert.equal(getMarbleCurrentPlayer(landed).position, 0);
});

test("공항에 도착하면 출발점으로 이동하고 $500을 받는다", () => {
  const game = setCurrentPlayer(makeGame(), { position: 14 });
  const next = rollMarbleDice(game, rngForRoll(4));
  const current = getMarbleCurrentPlayer(next);

  assert.equal(next.lastMove.to, 18);
  assert.equal(next.lastMove.airportJump, true);
  assert.equal(next.lastMove.finalPosition, 0);
  assert.equal(current.position, 0);
  assert.equal(current.cash, 10500);
  assert.equal(next.phase, "feedback");
  assert.equal(next.resolution.outcome, "airport");
});

test("도서관과 내 땅은 문제 없이 쉬어 간다", () => {
  const game = setCurrentPlayer(makeGame(), { position: 7 });
  const rested = rollMarbleDice(game, rngForRoll(5));
  assert.equal(rested.phase, "feedback");
  assert.equal(rested.resolution.outcome, "rest");
  assert.equal(rested.questionIndex, 0);
  assert.equal(rested.attempts.length, 0);

  const currentId = getMarbleCurrentPlayer(game).id;
  const owned = setPlayer(
    {
      ...setCurrentPlayer(makeGame(), { position: 0 }),
      owners: { 1: currentId },
    },
    currentId,
    { propertyIds: [1] },
  );
  const arrival = rollMarbleDice(owned, rngForRoll(1));
  assert.equal(arrival.phase, "feedback");
  assert.equal(arrival.resolution.outcome, "own-property");
  assert.equal(arrival.questionIndex, 0);
  assert.equal(arrival.attempts.length, 0);
});

test("주인 없는 땅은 정답일 때만 구매할 수 있고 건너뛸 수도 있다", () => {
  const base = makeGame();
  const landed = rollMarbleDice(base, rngForRoll(1));
  const currentId = getMarbleCurrentPlayer(base).id;
  const wrong = submitMarbleChoiceAnswer(landed, 1);

  assert.equal(wrong.phase, "feedback");
  assert.equal(wrong.resolution.outcome, "wrong");
  assert.equal(wrong.resolution.correct, false);
  assert.equal(wrong.owners[1], undefined);
  assert.equal(wrong.players.find((player) => player.id === currentId).cash, 10000);
  assert.equal(wrong.players.find((player) => player.id === currentId).wrong, 1);
  assert.equal(wrong.attempts[0].selectedText, "바나나");

  const correct = submitMarbleChoiceAnswer(landed, 0);
  assert.equal(correct.phase, "purchase");
  assert.equal(correct.pending.spaceIndex, 1);
  assert.equal(correct.players.find((player) => player.id === currentId).cash, 10000);
  assert.equal(correct.players.find((player) => player.id === currentId).correct, 1);

  const bought = purchaseMarbleProperty(correct);
  assert.equal(bought.phase, "feedback");
  assert.equal(bought.resolution.outcome, "bought");
  assert.equal(bought.owners[1], currentId);
  assert.equal(bought.players.find((player) => player.id === currentId).cash, 9400);
  assert.deepEqual(
    bought.players.find((player) => player.id === currentId).propertyIds,
    [1],
  );

  const skipped = skipMarblePurchase(correct);
  assert.equal(skipped.phase, "feedback");
  assert.equal(skipped.resolution.outcome, "skipped");
  assert.equal(skipped.owners[1], undefined);
  assert.equal(skipped.players.find((player) => player.id === currentId).cash, 10000);
});

test("현금이 부족하면 정답이어도 땅을 살 수 없다", () => {
  const game = setCurrentPlayer(makeGame(), { cash: 100 });
  const landed = rollMarbleDice(game, rngForRoll(1));
  const resolved = submitMarbleChoiceAnswer(landed, 0);

  assert.equal(resolved.phase, "feedback");
  assert.equal(resolved.resolution.outcome, "correct-no-funds");
  assert.equal(resolved.owners[1], undefined);
});

test("다른 학생 땅은 정답이면 사용료 50%, 오답이면 전액을 낸다", () => {
  const currentId = "p1";
  const baseGame = setCurrentPlayer(makeGame(), { position: 0 });
  const base = {
    ...baseGame,
    owners: { 1: "p2" },
    players: baseGame.players.map((player) =>
      player.id === "p2" ? { ...player, propertyIds: [1] } : player,
    ),
  };

  const correctLanding = rollMarbleDice(base, rngForRoll(1));
  assert.equal(correctLanding.pending.kind, "rent");
  const discounted = submitMarbleChoiceAnswer(correctLanding, 0);

  assert.equal(discounted.phase, "feedback");
  assert.equal(discounted.resolution.outcome, "rent-discount");
  assert.equal(discounted.resolution.rentDue, 60);
  assert.equal(discounted.players.find((player) => player.id === currentId).cash, 9940);
  assert.equal(discounted.players.find((player) => player.id === "p2").cash, 10060);
  assert.equal(discounted.players.find((player) => player.id === currentId).correct, 1);
  assert.equal(discounted.players.find((player) => player.id === "p2").correct, 0);
  assert.equal(discounted.owners[1], "p2");

  const wrongLanding = rollMarbleDice(base, rngForRoll(1));
  const full = submitMarbleChoiceAnswer(wrongLanding, 2);
  assert.equal(full.resolution.outcome, "rent-full");
  assert.equal(full.resolution.rentDue, 120);
  assert.equal(full.players.find((player) => player.id === currentId).cash, 9880);
  assert.equal(full.players.find((player) => player.id === "p2").cash, 10120);
  assert.equal(full.players.find((player) => player.id === currentId).correct, 0);
  assert.equal(full.players.find((player) => player.id === currentId).wrong, 1);
  assert.equal(full.players.find((player) => player.id === "p2").wrong, 0);
});

test("현금이 부족하면 낮은 가격의 땅부터 60%에 팔고 현금은 음수가 되지 않는다", () => {
  const baseGame = setCurrentPlayer(makeGame(), { position: 0, cash: 50 });
  const base = {
    ...baseGame,
    owners: { 1: "p2", 2: "p1", 20: "p1" },
    players: baseGame.players.map((player) => {
      if (player.id === "p1") {
        return { ...player, propertyIds: [2, 20] };
      }
      return { ...player, propertyIds: [1] };
    }),
  };

  const landing = rollMarbleDice(base, rngForRoll(1));
  const resolved = submitMarbleChoiceAnswer(landing, 2);
  const payer = resolved.players.find((player) => player.id === "p1");
  const owner = resolved.players.find((player) => player.id === "p2");

  assert.equal(resolved.resolution.outcome, "rent-full");
  assert.equal(resolved.resolution.sold.length, 1);
  assert.equal(resolved.resolution.sold[0].spaceIndex, 2);
  assert.equal(resolved.resolution.sold[0].saleValue, 360);
  assert.equal(resolved.resolution.paid, 120);
  assert.equal(resolved.resolution.bankCovered, 0);
  assert.equal(payer.cash, 290);
  assert.deepEqual(payer.propertyIds, [20]);
  assert.equal(resolved.owners[2], undefined);
  assert.equal(resolved.owners[20], "p1");
  assert.equal(owner.cash, 10120);

  const brokeGame = setCurrentPlayer(makeGame(), { position: 0, cash: 10 });
  const brokeBase = {
    ...brokeGame,
    owners: { 1: "p2" },
    players: brokeGame.players.map((player) =>
      player.id === "p2" ? { ...player, propertyIds: [1] } : player,
    ),
  };
  const broke = submitMarbleChoiceAnswer(
    rollMarbleDice(brokeBase, rngForRoll(1)),
    2,
  );
  assert.equal(broke.players.find((player) => player.id === "p1").cash, 0);
  assert.equal(broke.resolution.paid, 10);
  assert.equal(broke.resolution.bankCovered, 110);
  assert.equal(broke.players.find((player) => player.id === "p2").cash, 10010);
  assert.equal(broke.players.find((player) => player.id === "p1").wrong, 1);
  assert.match(
    broke.resolution.message,
    /\$120 중 \$10을 냈고, 부족한 \$110은 은행이 대신 냈어요/,
  );
});

test("복습 찬스는 정답이면 $300을 주고 오답이면 주지 않는다", () => {
  const base = setCurrentPlayer(makeGame(), { position: 2 });
  const landing = rollMarbleDice(base, rngForRoll(1));
  assert.equal(landing.pending.kind, "bonus");
  assert.equal(landing.pending.spaceIndex, 3);

  const correct = submitMarbleChoiceAnswer(landing, 0);
  assert.equal(correct.resolution.outcome, "bonus-correct");
  assert.equal(correct.resolution.reward, MARBLE_BONUS_REWARD);
  assert.equal(getMarbleCurrentPlayer(correct).cash, 10300);

  const wrong = submitMarbleChoiceAnswer(landing, 3);
  assert.equal(wrong.resolution.outcome, "bonus-wrong");
  assert.equal(wrong.resolution.reward, 0);
  assert.equal(getMarbleCurrentPlayer(wrong).cash, 10000);
});

test("읽기 문제는 친구 판정으로 정답과 오답이 결정되고 오답은 한 번 더 도전할 수 있다", () => {
  const base = setCurrentPlayer(makeGame(), { position: 0 });
  const landed = {
    ...base,
    questionIndex: 2,
    pending: {
      kind: "property",
      spaceIndex: 1,
      ownerId: null,
      readingRetries: 0,
      question: QUESTION_DECK[2],
    },
    phase: "question",
  };

  const retry = submitMarbleReadingAnswer(landed, false);
  assert.equal(retry.phase, "question");
  assert.equal(retry.pending.question.id, QUESTION_DECK[2].id);
  assert.equal(retry.pending.readingRetries, 1);
  assert.equal(retry.attempts.length, 0);
  assert.equal(getMarbleCurrentPlayer(retry).correct, 0);
  assert.equal(getMarbleCurrentPlayer(retry).wrong, 0);
  assert.equal(retry.owners[1], undefined);

  const rejected = submitMarbleReadingAnswer(retry, false);
  assert.equal(rejected.phase, "feedback");
  assert.equal(rejected.resolution.outcome, "wrong");
  assert.equal(rejected.resolution.judgedBy, "friends");
  assert.equal(rejected.resolution.usedRetry, true);
  assert.equal(rejected.attempts.length, 1);
  assert.equal(rejected.attempts[0].judgedBy, "friends");
  assert.equal(rejected.attempts[0].usedRetry, true);
  assert.equal(rejected.attempts[0].readingRetries, 1);
  assert.equal(getMarbleCurrentPlayer(rejected).wrong, 1);
  assert.equal(getMarbleCurrentPlayer(rejected).correct, 0);
  assert.deepEqual(submitMarbleReadingAnswer(rejected, true), rejected);

  const accepted = submitMarbleReadingAnswer(landed, true);
  assert.equal(accepted.phase, "purchase");
  assert.equal(accepted.pending.answerCorrect, true);
  assert.equal(accepted.pending.readingRetries, 0);
  assert.equal(getMarbleCurrentPlayer(accepted).correct, 1);
  assert.equal(accepted.attempts[0].usedRetry, false);

  const retryAccepted = submitMarbleReadingAnswer(retry, true);
  assert.equal(retryAccepted.phase, "purchase");
  assert.equal(retryAccepted.pending.answerCorrect, true);
  assert.equal(retryAccepted.pending.readingRetries, 1);
  assert.equal(getMarbleCurrentPlayer(retryAccepted).correct, 1);
  assert.equal(getMarbleCurrentPlayer(retryAccepted).wrong, 0);
  assert.equal(retryAccepted.attempts.length, 1);
  assert.equal(retryAccepted.attempts[0].usedRetry, true);
  assert.equal(retryAccepted.attempts[0].readingRetries, 1);

  const bought = purchaseMarbleProperty(retryAccepted);
  assert.equal(bought.resolution.outcome, "bought");
  assert.equal(bought.owners[1], getMarbleCurrentPlayer(base).id);
});

test("다른 학생 땅의 읽기 문제도 다시 도전해 성공하면 사용료가 반값이다", () => {
  const baseGame = setCurrentPlayer(makeGame(), { position: 0 });
  const base = {
    ...baseGame,
    owners: { 1: "p2" },
    players: baseGame.players.map((player) =>
      player.id === "p2" ? { ...player, propertyIds: [1] } : player,
    ),
  };
  const landed = rollMarbleDice(base, rngForRoll(1));
  const readingLanding = {
    ...landed,
    pending: {
      ...landed.pending,
      readingRetries: 0,
      question: QUESTION_DECK[2],
    },
  };

  const retry = submitMarbleReadingAnswer(readingLanding, false);
  assert.equal(retry.phase, "question");
  assert.equal(retry.pending.readingRetries, 1);

  const discounted = submitMarbleReadingAnswer(retry, true);
  assert.equal(discounted.phase, "feedback");
  assert.equal(discounted.resolution.outcome, "rent-discount");
  assert.equal(discounted.resolution.rentDue, 60);
  assert.equal(discounted.resolution.usedRetry, true);
  assert.equal(discounted.players.find((player) => player.id === "p1").cash, 9940);
  assert.equal(discounted.players.find((player) => player.id === "p2").cash, 10060);
  assert.equal(discounted.players.find((player) => player.id === "p1").correct, 1);
  assert.equal(discounted.players.find((player) => player.id === "p1").wrong, 0);
});

test("턴이 끝나면 다음 학생, 다음 라운드 순서로 넘어가고 마지막에는 끝난다", () => {
  const game = makeGame({ count: 2, totalRounds: 2 });
  const finishCurrentTurn = (state) => {
    const ready = setCurrentPlayer(state, { position: 7 });
    const landed = rollMarbleDice(ready, rngForRoll(5));
    assert.equal(landed.phase, "feedback");
    return advanceMarbleTurn(landed);
  };

  assert.equal(getMarbleCurrentPlayer(game).id, "p1");
  const afterFirst = finishCurrentTurn(game);
  assert.equal(afterFirst.round, 1);
  assert.equal(getMarbleCurrentPlayer(afterFirst).id, "p2");
  assert.equal(afterFirst.phase, "awaiting-roll");
  assert.equal(afterFirst.lastRoll, null);

  const afterSecond = finishCurrentTurn(afterFirst);
  assert.equal(afterSecond.round, 2);
  assert.equal(getMarbleCurrentPlayer(afterSecond).id, "p1");

  const afterThird = finishCurrentTurn(afterSecond);
  assert.equal(afterThird.round, 2);
  assert.equal(getMarbleCurrentPlayer(afterThird).id, "p2");

  const finished = finishCurrentTurn(afterThird);
  assert.equal(finished.phase, "finished");
  assert.equal(finished.round, 2);
});

test("결과는 총자산, 정답 수, 땅 수 순으로 순위를 정하고 공동 우승을 처리한다", () => {
  let game = makeGame({ count: 3, totalRounds: 1 });
  game = {
    ...game,
    owners: { 20: "p1" },
    players: game.players.map((player) => {
      if (player.id === "p1") {
        return { ...player, cash: 9000, propertyIds: [20], correct: 2, wrong: 0 };
      }
      if (player.id === "p2") {
        return { ...player, cash: 10200, propertyIds: [], correct: 0, wrong: 1 };
      }
      return { ...player, cash: 9500, propertyIds: [], correct: 1, wrong: 1 };
    }),
  };

  assert.equal(getMarbleNetWorth(game, "p1").total, 10200);
  const results = getMarbleResults(game);
  assert.deepEqual(results.winnerIds, ["p1"]);
  assert.equal(results.rankings[0].playerId, "p1");
  assert.equal(results.rankings[1].playerId, "p2");
  assert.equal(results.rankings[2].playerId, "p3");
  assert.equal(results.isSharedWin, false);

  game = {
    ...game,
    owners: { 1: "p1", 2: "p2" },
    players: game.players.map((player) => {
      if (player.id === "p1") {
        return { ...player, cash: 9600, propertyIds: [1], correct: 1 };
      }
      if (player.id === "p2") {
        return { ...player, cash: 9600, propertyIds: [2], correct: 1 };
      }
      return player;
    }),
  };
  const shared = getMarbleResults(game);
  assert.equal(shared.isSharedWin, true);
  assert.deepEqual([...shared.winnerIds].sort(), ["p1", "p2"]);
});

test("문제 덱을 다 쓰면 다시 섞고 같은 문제가 바로 이어서 나오지 않는다", () => {
  const deck = QUESTION_DECK.slice(0, 2);
  let game = makeGame({ count: 2, deck });
  const seen = [];

  for (let turn = 0; turn < 3; turn += 1) {
    const currentId = getMarbleCurrentPlayer(game).id;
    const ready = {
      ...game,
      players: game.players.map((player) =>
        player.id === currentId ? { ...player, position: 0 } : player,
      ),
    };
    const landed = rollMarbleDice(ready, rngForRoll(1));
    seen.push(landed.pending.question.id);
    const resolved = submitMarbleChoiceAnswer(landed, 3);
    game = advanceMarbleTurn(resolved);
  }

  assert.equal(seen[0], "q-apple-en");
  assert.equal(seen[1], "q-apple-ko");
  assert.notEqual(seen[2], seen[1]);
  assert.ok(deck.some((question) => question.id === seen[2]));
});

test("허용되지 않은 단계나 잘못된 입력은 상태를 바꾸지 않는다", () => {
  const game = makeGame();
  assert.equal(rollMarbleDice({ ...game, phase: "finished" }, rngForRoll(1)).phase, "finished");
  assert.deepEqual(submitMarbleChoiceAnswer(game, 0), game);
  assert.deepEqual(purchaseMarbleProperty(game), game);
  assert.deepEqual(advanceMarbleTurn(game), game);

  const landed = rollMarbleDice(game, rngForRoll(1));
  assert.deepEqual(submitMarbleChoiceAnswer(landed, 99), landed);
  assert.deepEqual(submitMarbleChoiceAnswer(landed, -1), landed);
  assert.deepEqual(submitMarbleReadingAnswer(landed, true), landed);
});
