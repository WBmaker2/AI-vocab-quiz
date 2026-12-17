import { objectParticle } from "./koreanParticle.js";
import {
  MARBLE_BOARD_SIZE,
  MARBLE_BONUS_REWARD,
  MARBLE_MAX_NAME_LENGTH,
  MARBLE_SELL_RATE,
  MARBLE_SPACES,
  MARBLE_STARTING_CASH,
  MARBLE_START_REWARD,
  getMarbleRent,
  getMarbleSpace,
} from "./marbleBoard.js";

function clampName(name, fallback) {
  const clean = String(name ?? "").trim().replace(/\s+/g, " ");
  return (clean || fallback).slice(0, MARBLE_MAX_NAME_LENGTH);
}

export function shuffleWithRng(items, rng = Math.random) {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.min(
      index,
      Math.floor(Math.max(0, Math.min(0.999999, rng())) * (index + 1)),
    );
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }

  return copy;
}

export function rollMarbleDie(rng = Math.random) {
  const value = Math.max(0, Math.min(0.999999, Number(rng()) || 0));
  return Math.floor(value * 6) + 1;
}

export function getMarblePlayer(state, playerId) {
  return state.players.find((player) => player.id === playerId) ?? null;
}

export function getMarbleCurrentPlayer(state) {
  const currentId = state.turnOrder[state.currentTurnIndex];
  return getMarblePlayer(state, currentId);
}

export function getMarbleNetWorth(state, playerId) {
  const player = getMarblePlayer(state, playerId);

  if (!player) {
    return { cash: 0, propertyValue: 0, total: 0 };
  }

  const propertyValue = player.propertyIds.reduce(
    (sum, spaceIndex) => sum + (getMarbleSpace(spaceIndex)?.price ?? 0),
    0,
  );

  return {
    cash: player.cash,
    propertyValue,
    total: player.cash + propertyValue,
  };
}

export function createMarbleGame({
  players = [],
  totalRounds = 8,
  questionDeck = [],
  rng = Math.random,
} = {}) {
  if (!Array.isArray(players) || players.length < 2 || players.length > 4) {
    throw new Error("marble-players-required");
  }

  if (!Array.isArray(questionDeck) || questionDeck.length === 0) {
    throw new Error("marble-questions-required");
  }

  const normalizedPlayers = players.map((player, index) => ({
    id: String(player.id ?? `p${index + 1}`),
    name: clampName(player.name, `학생 ${index + 1}`),
    tokenId: player.tokenId,
    cash: MARBLE_STARTING_CASH,
    position: 0,
    propertyIds: [],
    correct: 0,
    wrong: 0,
    seat: index,
  }));

  const turnOrder = shuffleWithRng(
    normalizedPlayers.map((player) => player.id),
    rng,
  );

  return {
    phase: "awaiting-roll",
    round: 1,
    totalRounds: Math.max(1, Math.trunc(Number(totalRounds) || 8)),
    turnOrder,
    currentTurnIndex: 0,
    players: normalizedPlayers,
    owners: {},
    questionDeck: [...questionDeck],
    questionIndex: 0,
    lastQuestionId: "",
    attempts: [],
    pending: null,
    lastRoll: null,
    lastMove: null,
    resolution: null,
  };
}

function drawQuestion(state, rng) {
  const deck = state.questionDeck;

  if (!Array.isArray(deck) || deck.length === 0) {
    throw new Error("marble-questions-required");
  }

  if (state.questionIndex < deck.length) {
    const question = deck[state.questionIndex];
    return {
      deck,
      questionIndex: state.questionIndex + 1,
      lastQuestionId: question.id,
      question,
    };
  }

  let shuffled = shuffleWithRng(deck, rng);

  if (shuffled.length > 1 && shuffled[0].id === state.lastQuestionId) {
    shuffled = [shuffled[1], shuffled[0], ...shuffled.slice(2)];
  }

  return {
    deck: shuffled,
    questionIndex: 1,
    lastQuestionId: shuffled[0].id,
    question: shuffled[0],
  };
}

function updatePlayer(state, playerId, updater) {
  return {
    ...state,
    players: state.players.map((player) =>
      player.id === playerId ? updater(player) : player,
    ),
  };
}

export function rollMarbleDice(state, rng = Math.random) {
  if (!state || state.phase !== "awaiting-roll") {
    return state;
  }

  const current = getMarbleCurrentPlayer(state);
  const roll = rollMarbleDie(rng);
  const rawPosition = current.position + roll;
  const destination = rawPosition % MARBLE_BOARD_SIZE;
  const passedStart = rawPosition >= MARBLE_BOARD_SIZE;
  const path = Array.from(
    { length: roll },
    (_, step) => (current.position + step + 1) % MARBLE_BOARD_SIZE,
  );
  const space = getMarbleSpace(destination);
  const move = {
    playerId: current.id,
    from: current.position,
    to: destination,
    finalPosition: destination,
    path,
    passedStart,
    startReward: passedStart ? MARBLE_START_REWARD : 0,
    airportJump: false,
    airportReward: 0,
  };
  let nextCash = current.cash + move.startReward;
  let nextPosition = destination;

  if (space.type === "airport") {
    nextCash += MARBLE_START_REWARD;
    nextPosition = 0;
    move.airportJump = true;
    move.airportReward = MARBLE_START_REWARD;
    move.finalPosition = 0;
  }

  let next = {
    ...updatePlayer(state, current.id, (player) => ({
      ...player,
      cash: nextCash,
      position: nextPosition,
    })),
    phase: "feedback",
    pending: null,
    resolution: null,
    lastRoll: roll,
    lastMove: move,
  };

  if (space.type === "start") {
    return {
      ...next,
      resolution: {
        outcome: "start",
        tone: "good",
        spaceIndex: space.index,
        spaceName: space.name,
        title: "출발점 도착!",
        message: `+$${MARBLE_START_REWARD.toLocaleString("en-US")}을 받았어요.`,
      },
    };
  }

  if (space.type === "rest") {
    return {
      ...next,
      resolution: {
        outcome: "rest",
        tone: "neutral",
        spaceIndex: space.index,
        spaceName: space.name,
        title: "도서관에서 한숨 돌려요",
        message: "이번 칸은 문제 없이 쉬어 가요.",
      },
    };
  }

  if (space.type === "airport") {
    return {
      ...next,
      resolution: {
        outcome: "airport",
        tone: "good",
        spaceIndex: space.index,
        spaceName: space.name,
        title: "공항에서 출발점으로!",
        message: `출발점으로 날아가 +$${MARBLE_START_REWARD.toLocaleString("en-US")}을 받았어요.`,
      },
    };
  }

  if (space.type === "property") {
    const ownerId = next.owners[destination] ?? null;

    if (ownerId === current.id) {
      return {
        ...next,
        resolution: {
          outcome: "own-property",
          tone: "neutral",
          correct: null,
          spaceIndex: space.index,
          spaceName: space.name,
          title: "내 땅에 도착!",
          message: "문제 없이 푹 쉬어 가요.",
        },
      };
    }

    const drawn = drawQuestion(state, rng);

    return {
      ...next,
      phase: "question",
      questionDeck: drawn.deck,
      questionIndex: drawn.questionIndex,
      lastQuestionId: drawn.lastQuestionId,
      pending: {
        kind: ownerId ? "rent" : "property",
        spaceIndex: space.index,
        ownerId,
        question: drawn.question,
        answerCorrect: null,
        readingRetries: 0,
      },
    };
  }

  const drawn = drawQuestion(state, rng);

  return {
    ...next,
    phase: "question",
    questionDeck: drawn.deck,
    questionIndex: drawn.questionIndex,
    lastQuestionId: drawn.lastQuestionId,
    pending: {
      kind: "bonus",
      spaceIndex: space.index,
      ownerId: null,
      question: drawn.question,
      answerCorrect: null,
      readingRetries: 0,
    },
  };
}

function settleRent(players, owners, payerId, ownerId, rent) {
  const nextPlayers = players.map((player) => ({
    ...player,
    propertyIds: [...player.propertyIds],
  }));
  const payer = nextPlayers.find((player) => player.id === payerId);
  const owner = nextPlayers.find((player) => player.id === ownerId);
  const nextOwners = { ...owners };
  const sold = [];

  if (payer.cash < rent) {
    const sellCandidates = [...payer.propertyIds].sort((left, right) => {
      const leftSpace = getMarbleSpace(left);
      const rightSpace = getMarbleSpace(right);
      return (leftSpace?.price ?? 0) - (rightSpace?.price ?? 0) || left - right;
    });

    for (const spaceIndex of sellCandidates) {
      if (payer.cash >= rent) {
        break;
      }

      const space = getMarbleSpace(spaceIndex);
      const saleValue = Math.round((space?.price ?? 0) * MARBLE_SELL_RATE);
      payer.cash += saleValue;
      payer.propertyIds = payer.propertyIds.filter((value) => value !== spaceIndex);
      delete nextOwners[spaceIndex];
      sold.push({
        spaceIndex,
        name: space?.name ?? "",
        price: space?.price ?? 0,
        saleValue,
      });
    }
  }

  const paid = Math.min(rent, payer.cash);
  payer.cash -= paid;
  if (owner) {
    owner.cash += paid;
  }
  const bankCovered = rent - paid;

  return {
    players: nextPlayers,
    owners: nextOwners,
    sold,
    paid,
    bankCovered,
  };
}

function resolvePendingAnswer(
  state,
  { correct, selectedText = "", judgedBy },
) {
  if (state.phase !== "question" || !state.pending) {
    return state;
  }

  const { pending } = state;
  const { question } = pending;
  const current = getMarbleCurrentPlayer(state);
  const space = getMarbleSpace(pending.spaceIndex);
  const readingRetries = pending.readingRetries ?? 0;
  const attempt = {
    id: state.attempts.length + 1,
    playerId: current.id,
    playerName: current.name,
    round: state.round,
    spaceIndex: pending.spaceIndex,
    spaceName: space.name,
    kind: pending.kind,
    questionId: question.id,
    questionType: question.type,
    promptLabel: question.promptLabel ?? "",
    prompt: question.prompt,
    answerText:
      question.type === "reading"
        ? question.targetText
        : question.options[question.correctIndex],
    word: question.word ?? "",
    meaning: question.meaning ?? "",
    exampleSentence: question.exampleSentence ?? "",
    targetText: question.targetText ?? "",
    readingMode: question.mode ?? "",
    selectedText: selectedText ?? "",
    correct: Boolean(correct),
    judgedBy,
    readingRetries,
    usedRetry: readingRetries > 0,
  };

  let next = {
    ...state,
    players: state.players.map((player) =>
      player.id === current.id
        ? {
            ...player,
            correct: player.correct + (correct ? 1 : 0),
            wrong: player.wrong + (correct ? 0 : 1),
          }
        : player,
    ),
    attempts: [...state.attempts, attempt],
  };

  const feedback = {
    correct: Boolean(correct),
    judgedBy,
    selectedText,
    spaceIndex: pending.spaceIndex,
    spaceName: space.name,
    question,
    readingRetries,
    usedRetry: readingRetries > 0,
  };

  if (pending.kind === "property") {
    if (correct && current.cash >= space.price) {
      return {
        ...next,
        phase: "purchase",
        pending: {
          ...pending,
          answerCorrect: true,
        },
      };
    }

    return {
      ...next,
      phase: "feedback",
      pending: null,
      resolution: {
        ...feedback,
        outcome: correct ? "correct-no-funds" : "wrong",
        tone: correct ? "neutral" : "bad",
        title: correct ? "정답이지만 돈이 부족해요" : "아쉽지만 거의 다 왔어요!",
        message: correct
          ? "현금이 부족해서 이번 땅은 살 수 없어요."
          : "정답을 기억해 두면 다음에 꼭 살 수 있어요.",
      },
    };
  }

  if (pending.kind === "bonus") {
    if (correct) {
      next = updatePlayer(next, current.id, (player) => ({
        ...player,
        cash: player.cash + MARBLE_BONUS_REWARD,
      }));
    }

    return {
      ...next,
      phase: "feedback",
      pending: null,
      resolution: {
        ...feedback,
        outcome: correct ? "bonus-correct" : "bonus-wrong",
        tone: correct ? "good" : "bad",
        reward: correct ? MARBLE_BONUS_REWARD : 0,
        title: correct ? "복습 찬스 성공!" : "복습 찬스는 다음 기회에",
        message: correct
          ? `보너스 +$${MARBLE_BONUS_REWARD}을 받았어요!`
          : "보너스는 없지만 정답을 기억해 두세요.",
      },
    };
  }

  const owner =
    getMarblePlayer(state, pending.ownerId) ??
    state.players.find((player) => player.id === pending.ownerId);
  const baseRent = space.rent;
  const rentDue = getMarbleRent(space, correct);
  const settlement = settleRent(
    next.players,
    state.owners,
    current.id,
    pending.ownerId,
    rentDue,
  );
  const ownerName = owner?.name ?? "친구";
  const formattedRent = rentDue.toLocaleString("en-US");
  const formattedPaid = settlement.paid.toLocaleString("en-US");
  const formattedBankCovered = settlement.bankCovered.toLocaleString("en-US");
  const rentMessage =
    settlement.bankCovered > 0
      ? `사용료 $${formattedRent} 중 $${formattedPaid}을 냈고, 부족한 $${formattedBankCovered}은 은행이 대신 냈어요.${correct ? "" : " 문제를 맞히면 다음에는 반값!"}`
      : correct
        ? `사용료가 50%로 줄어 ${ownerName}에게 $${formattedRent}을 냈어요.`
        : `${ownerName}에게 사용료 $${formattedRent}을 냈어요. 문제를 맞히면 다음에는 반값!`;

  return {
    ...next,
    players: settlement.players,
    owners: settlement.owners,
    phase: "feedback",
    pending: null,
    resolution: {
      ...feedback,
      outcome: correct ? "rent-discount" : "rent-full",
      tone: correct ? "good" : "bad",
      ownerId: pending.ownerId,
      ownerName,
      baseRent,
      rentDue,
      paid: settlement.paid,
      sold: settlement.sold,
      bankCovered: settlement.bankCovered,
      title: correct ? "정답! 사용료가 반값이에요" : "아쉽지만 사용료를 내요",
      message: rentMessage,
    },
  };
}

export function submitMarbleChoiceAnswer(state, optionIndex) {
  if (
    !state ||
    state.phase !== "question" ||
    !state.pending ||
    state.pending.question.type === "reading"
  ) {
    return state;
  }

  const { question } = state.pending;

  if (
    !Number.isInteger(optionIndex) ||
    optionIndex < 0 ||
    optionIndex >= question.options.length
  ) {
    return state;
  }

  return resolvePendingAnswer(state, {
    correct: optionIndex === question.correctIndex,
    selectedText: question.options[optionIndex],
    judgedBy: "choice",
  });
}

export function submitMarbleReadingAnswer(state, correct) {
  if (
    !state ||
    state.phase !== "question" ||
    !state.pending ||
    state.pending.question.type !== "reading"
  ) {
    return state;
  }

  const readingRetries = state.pending.readingRetries ?? 0;

  if (!correct && readingRetries < 1) {
    return {
      ...state,
      pending: {
        ...state.pending,
        readingRetries: readingRetries + 1,
      },
    };
  }

  return resolvePendingAnswer(state, {
    correct: Boolean(correct),
    selectedText: "",
    judgedBy: "friends",
  });
}

export function purchaseMarbleProperty(state) {
  if (
    !state ||
    state.phase !== "purchase" ||
    !state.pending ||
    state.pending.kind !== "property"
  ) {
    return state;
  }

  const current = getMarbleCurrentPlayer(state);
  const space = getMarbleSpace(state.pending.spaceIndex);
  const readingRetries = state.pending.readingRetries ?? 0;

  if (current.cash < space.price) {
    return state;
  }

  return {
    ...updatePlayer(state, current.id, (player) => ({
      ...player,
      cash: player.cash - space.price,
      propertyIds: [...player.propertyIds, space.index],
    })),
    owners: {
      ...state.owners,
      [space.index]: current.id,
    },
    pending: null,
    phase: "feedback",
    resolution: {
      outcome: "bought",
      tone: "good",
      correct: true,
      spaceIndex: space.index,
      spaceName: space.name,
      price: space.price,
      question: state.pending.question,
      readingRetries,
      usedRetry: readingRetries > 0,
      title: "새 땅을 샀어요!",
      message: `${space.name}${objectParticle(space.name)} $${space.price.toLocaleString("en-US")}에 샀어요.`,
    },
  };
}

export function skipMarblePurchase(state) {
  if (
    !state ||
    state.phase !== "purchase" ||
    !state.pending ||
    state.pending.kind !== "property"
  ) {
    return state;
  }

  const space = getMarbleSpace(state.pending.spaceIndex);
  const readingRetries = state.pending.readingRetries ?? 0;

  return {
    ...state,
    pending: null,
    phase: "feedback",
    resolution: {
      outcome: "skipped",
      tone: "neutral",
      correct: true,
      spaceIndex: space.index,
      spaceName: space.name,
      price: space.price,
      question: state.pending.question,
      readingRetries,
      usedRetry: readingRetries > 0,
      title: "이번 땅은 지나갈게요",
      message: "다음 기회에 다른 땅을 노려 보세요.",
    },
  };
}

export function advanceMarbleTurn(state) {
  if (!state || state.phase !== "feedback") {
    return state;
  }

  const nextTurnIndex = state.currentTurnIndex + 1;

  if (nextTurnIndex < state.turnOrder.length) {
    return {
      ...state,
      phase: "awaiting-roll",
      currentTurnIndex: nextTurnIndex,
      pending: null,
      lastRoll: null,
      lastMove: null,
      resolution: null,
    };
  }

  if (state.round >= state.totalRounds) {
    return {
      ...state,
      phase: "finished",
      pending: null,
      lastRoll: null,
      lastMove: null,
      resolution: null,
    };
  }

  return {
    ...state,
    phase: "awaiting-roll",
    round: state.round + 1,
    currentTurnIndex: 0,
    pending: null,
    lastRoll: null,
    lastMove: null,
    resolution: null,
  };
}

function hasSameRankingMetrics(left, right) {
  return (
    left.netWorth === right.netWorth &&
    left.correct === right.correct &&
    left.propertyCount === right.propertyCount
  );
}

export function getMarbleResults(state) {
  const rows = state.players
    .map((player) => {
      const worth = getMarbleNetWorth(state, player.id);
      return {
        playerId: player.id,
        name: player.name,
        tokenId: player.tokenId,
        cash: worth.cash,
        propertyValue: worth.propertyValue,
        netWorth: worth.total,
        propertyCount: player.propertyIds.length,
        propertyIds: [...player.propertyIds],
        correct: player.correct,
        wrong: player.wrong,
        seat: player.seat,
      };
    })
    .sort(
      (left, right) =>
        right.netWorth - left.netWorth ||
        right.correct - left.correct ||
        right.propertyCount - left.propertyCount ||
        left.seat - right.seat,
    );

  let currentRank = 1;
  rows.forEach((row, index) => {
    if (index > 0 && !hasSameRankingMetrics(row, rows[index - 1])) {
      currentRank = index + 1;
    }
    row.rank = currentRank;
  });

  const top = rows[0];
  const winnerIds = rows
    .filter((row) => hasSameRankingMetrics(row, top))
    .map((row) => row.playerId);

  return {
    rankings: rows,
    winnerIds,
    isSharedWin: winnerIds.length > 1,
  };
}

export function getMarbleTurnNumber(state) {
  return (
    (state.round - 1) * state.turnOrder.length + state.currentTurnIndex + 1
  );
}

export function getMarbleTotalTurns(state) {
  return state.totalRounds * state.turnOrder.length;
}

export function getMarbleSpaceOwner(state, spaceIndex) {
  return state.owners[spaceIndex] ?? null;
}

export function getMarbleOwnedPropertyCount(state, playerId) {
  return state.players.find((player) => player.id === playerId)?.propertyIds.length ?? 0;
}

export function getMarbleSpaceList() {
  return MARBLE_SPACES;
}
