import { topicParticle } from "./koreanParticle.js";

export const SPACE_MAX_SHIELDS = 3;
export const SPACE_CONTINUE_SHIELDS = 2;
export const SPACE_CHOICE_COUNT = 3;
export const SPACE_MIN_VOCABULARY = 3;
export const SPACE_CORRECT_BASE_POINTS = 100;
export const SPACE_COMBO_STEP_POINTS = 20;
export const SPACE_MAX_COMBO_BONUS = 100;
export const SPACE_STAR_POINTS = 20;
export const SPACE_COURSE_OPTIONS = [8, 12, 16];
export const SPACE_DEFAULT_COURSE = 12;
export const SPACE_QUESTION_TYPES = ["ko-to-en", "en-to-ko"];

export function normalizeSpaceText(value) {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("en-US");
}

function shuffleList(items, rng = Math.random) {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const value = Math.max(0, Math.min(0.999999, Number(rng()) || 0));
    const swapIndex = Math.floor(value * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }

  return copy;
}

export function collectSpaceTargets(items) {
  const seen = new Set();
  const targets = [];

  (Array.isArray(items) ? items : []).forEach((rawItem, index) => {
    const word = String(rawItem?.word ?? "").trim().replace(/\s+/g, " ");
    const meaning = String(rawItem?.meaning ?? "").trim().replace(/\s+/g, " ");
    const normalizedWord = normalizeSpaceText(word);
    const normalizedMeaning = normalizeSpaceText(meaning);

    if (!normalizedWord || !normalizedMeaning) {
      return;
    }

    const key = `${normalizedWord}|${normalizedMeaning}`;

    if (seen.has(key)) {
      return;
    }

    seen.add(key);
    targets.push({
      id: String(rawItem?.id ?? `space-word-${index + 1}`),
      key,
      word,
      meaning,
      normalizedWord,
      normalizedMeaning,
      unit: String(rawItem?.unit ?? "").trim(),
      exampleSentence: String(rawItem?.exampleSentence ?? "").trim(),
    });
  });

  return targets;
}

export function validateSpaceVocabulary(items) {
  const targets = collectSpaceTargets(items);
  const uniqueWordCount = new Set(targets.map((target) => target.normalizedWord))
    .size;
  const uniqueMeaningCount = new Set(
    targets.map((target) => target.normalizedMeaning),
  ).size;
  const ok =
    targets.length >= SPACE_MIN_VOCABULARY &&
    uniqueWordCount >= SPACE_MIN_VOCABULARY &&
    uniqueMeaningCount >= SPACE_MIN_VOCABULARY;

  return {
    ok,
    itemCount: targets.length,
    uniqueWordCount,
    uniqueMeaningCount,
    message: ok
      ? `${targets.length}개 단어로 우주 항로를 만들 수 있어요.`
      : `세 갈래 항로를 만들려면 서로 다른 영어 단어 3개와 한국어 뜻 3개가 필요해요. (지금: 단어 ${uniqueWordCount}개, 뜻 ${uniqueMeaningCount}개)`,
  };
}

export function countSpaceTargets(items) {
  return collectSpaceTargets(items).length;
}

export function getSpaceCourseOptions(availableCount) {
  const max = Math.max(0, Math.trunc(Number(availableCount) || 0));

  if (max < SPACE_MIN_VOCABULARY) {
    return [];
  }

  return Array.from(
    new Set(SPACE_COURSE_OPTIONS.map((count) => Math.min(count, max))),
  ).sort((left, right) => left - right);
}

function orderTargetsByUnit(targets, rng) {
  const groups = new Map();

  targets.forEach((target) => {
    const unitKey = target.unit || "__none__";

    if (!groups.has(unitKey)) {
      groups.set(unitKey, []);
    }

    groups.get(unitKey).push(target);
  });

  const unitKeys = shuffleList([...groups.keys()], rng);
  const queues = unitKeys.map((unitKey) =>
    shuffleList(groups.get(unitKey), rng),
  );
  const ordered = [];
  let added = true;

  while (added) {
    added = false;

    for (const queue of queues) {
      if (queue.length > 0) {
        ordered.push(queue.shift());
        added = true;
      }
    }
  }

  return ordered;
}

function pickSpaceDistractors(target, pool, type, rng) {
  const valid = [];
  const seenTexts = new Set([
    type === "ko-to-en" ? target.normalizedWord : target.normalizedMeaning,
  ]);
  const seenPairs = new Set([
    type === "ko-to-en" ? target.normalizedMeaning : target.normalizedWord,
  ]);

  for (const candidate of pool) {
    if (candidate.key === target.key) {
      continue;
    }

    if (
      type === "ko-to-en" &&
      candidate.normalizedMeaning === target.normalizedMeaning
    ) {
      // 같은 뜻을 가진 다른 영어 단어도 정답이 될 수 있으므로 오답에서 뺀다.
      continue;
    }

    if (
      type === "en-to-ko" &&
      candidate.normalizedWord === target.normalizedWord
    ) {
      // 같은 영어 단어의 다른 뜻도 정답이 될 수 있으므로 오답에서 뺀다.
      continue;
    }

    const textKey =
      type === "ko-to-en"
        ? candidate.normalizedWord
        : candidate.normalizedMeaning;
    const pairKey =
      type === "ko-to-en"
        ? candidate.normalizedMeaning
        : candidate.normalizedWord;

    // 같은 뜻(또는 같은 영어 단어)을 가진 오답을 두 개 넣지 않는다.
    if (seenTexts.has(textKey) || seenPairs.has(pairKey)) {
      continue;
    }

    seenTexts.add(textKey);
    seenPairs.add(pairKey);
    valid.push(candidate);
  }

  const sameUnit = shuffleList(
    valid.filter((candidate) => candidate.unit === target.unit),
    rng,
  );
  const otherUnits = shuffleList(
    valid.filter((candidate) => candidate.unit !== target.unit),
    rng,
  );

  return [...sameUnit, ...otherUnits].slice(0, SPACE_CHOICE_COUNT - 1);
}

function buildSpaceQuestion(target, type, pool, index, rng) {
  const distractors = pickSpaceDistractors(target, pool, type, rng);

  if (distractors.length < SPACE_CHOICE_COUNT - 1) {
    return null;
  }

  const optionTargets = shuffleList([target, ...distractors], rng);
  const options = optionTargets.map((candidate) => ({
    id: `${type}:${target.key}:${candidate.key}`,
    text: type === "ko-to-en" ? candidate.word : candidate.meaning,
    lang: type === "ko-to-en" ? "en" : "ko",
    correct: candidate.key === target.key,
    word: candidate.word,
    meaning: candidate.meaning,
    unit: candidate.unit,
  }));
  const correctOption = options.find((option) => option.correct);

  return {
    id: `${type}:${target.key}`,
    index,
    type,
    directionLabel: type === "ko-to-en" ? "뜻 → 영어" : "영어 → 뜻",
    promptLabel:
      type === "ko-to-en"
        ? "이 뜻에 맞는 영어 단어를 찾아라!"
        : "이 영어 단어의 뜻을 찾아라!",
    prompt: type === "ko-to-en" ? target.meaning : target.word,
    promptLang: type === "ko-to-en" ? "ko" : "en",
    speakOnStart: type === "en-to-ko" ? target.word : "",
    options,
    correctOptionId: correctOption?.id ?? "",
    answerText: type === "ko-to-en" ? target.word : target.meaning,
    word: target.word,
    meaning: target.meaning,
    unit: target.unit,
    exampleSentence: target.exampleSentence,
  };
}

export function buildSpaceQuestionDeck({
  items,
  count = SPACE_DEFAULT_COURSE,
  rng = Math.random,
} = {}) {
  const validation = validateSpaceVocabulary(items);

  if (!validation.ok) {
    throw new Error(validation.message);
  }

  const targets = collectSpaceTargets(items);
  const orderedTargets = orderTargetsByUnit(targets, rng);
  const requested = Math.trunc(Number(count));
  const limit = Number.isFinite(requested) && requested > 0
    ? Math.min(requested, orderedTargets.length)
    : orderedTargets.length;
  const deck = [];

  for (const target of orderedTargets) {
    if (deck.length >= limit) {
      break;
    }

    const preferredType =
      deck.length % 3 === 2 ? "en-to-ko" : "ko-to-en";
    const fallbackType =
      preferredType === "en-to-ko" ? "ko-to-en" : "en-to-ko";
    const question =
      buildSpaceQuestion(target, preferredType, targets, deck.length, rng) ??
      buildSpaceQuestion(target, fallbackType, targets, deck.length, rng);

    if (question) {
      deck.push(question);
    }
  }

  if (deck.length === 0) {
    throw new Error("이 단원의 단어로는 항로 문제를 만들 수 없어요.");
  }

  return deck;
}

function cloneSpaceDeck(deck) {
  return deck.map((question) => ({
    ...question,
    options: question.options.map((option) => ({ ...option })),
  }));
}

export function createSpaceVoyage(deck, courseLength = deck?.length ?? 0) {
  const safeDeck = Array.isArray(deck) ? deck.filter(Boolean) : [];

  if (safeDeck.length === 0) {
    throw new Error("우주 여행 문제가 필요해요.");
  }

  const requested = Math.trunc(Number(courseLength));
  const limit = Number.isFinite(requested) && requested > 0
    ? Math.min(requested, safeDeck.length)
    : safeDeck.length;
  const runDeck = cloneSpaceDeck(safeDeck.slice(0, limit));

  return {
    phase: "playing",
    deck: runDeck,
    questionIndex: 0,
    totalQuestions: runDeck.length,
    shields: SPACE_MAX_SHIELDS,
    maxShields: SPACE_MAX_SHIELDS,
    score: 0,
    combo: 0,
    bestCombo: 0,
    starsCollected: 0,
    correctCount: 0,
    firstTryCorrect: 0,
    wrongCount: 0,
    missCount: 0,
    continues: 0,
    results: [],
    current: {
      wrongPicks: [],
      misses: 0,
    },
  };
}

export function getSpaceCurrentQuestion(session) {
  if (!session || !Array.isArray(session.deck)) {
    return null;
  }

  return session.deck[session.questionIndex] ?? null;
}

export function describeSpaceWrongSelection(question, option) {
  if (!question || !option) {
    return "";
  }

  if (question.type === "ko-to-en") {
    return `앗! "${option.word}"${topicParticle(option.meaning)} "${option.meaning}"라는 뜻이에요.`;
  }

  return `앗! "${option.meaning}"${topicParticle(option.meaning)} "${option.word}"라는 뜻이에요.`;
}

export function getSpacePromptReminder(question) {
  if (!question) {
    return "";
  }

  return question.type === "ko-to-en"
    ? `뜻 "${question.meaning}"에 맞는 영어 단어를 다시 찾아보세요.`
    : `영어 단어 "${question.word}"의 뜻을 다시 찾아보세요.`;
}

export function answerSpaceQuestion(session, optionId) {
  const question = getSpaceCurrentQuestion(session);

  if (!session || session.phase !== "playing" || !question) {
    return { session, event: null };
  }

  const option = question.options.find((entry) => entry.id === optionId);

  if (!option) {
    return { session, event: null };
  }

  if (option.correct) {
    const firstTry =
      session.current.wrongPicks.length === 0 && session.current.misses === 0;
    const comboBonus = Math.min(
      SPACE_MAX_COMBO_BONUS,
      session.combo * SPACE_COMBO_STEP_POINTS,
    );
    const points = SPACE_CORRECT_BASE_POINTS + comboBonus;
    const combo = session.combo + 1;
    const cleared = session.questionIndex + 1 >= session.deck.length;
    const results = [
      ...session.results,
      {
        questionId: question.id,
        index: question.index,
        word: question.word,
        meaning: question.meaning,
        unit: question.unit,
        type: question.type,
        firstTry,
        wrongPicks: session.current.wrongPicks.map((pick) => pick.text),
        misses: session.current.misses,
        points,
      },
    ];
    const nextSession = {
      ...session,
      phase: cleared ? "cleared" : "between",
      score: session.score + points,
      combo,
      bestCombo: Math.max(session.bestCombo, combo),
      correctCount: session.correctCount + 1,
      firstTryCorrect: session.firstTryCorrect + (firstTry ? 1 : 0),
      results,
    };

    return {
      session: nextSession,
      event: {
        kind: "correct",
        points,
        option,
        question,
        combo,
        firstTry,
        cleared,
        message: `정답! ${question.word} = ${question.meaning}`,
        speakText: question.word,
      },
    };
  }

  const wrongPick = {
    optionId: option.id,
    text: option.text,
    word: option.word,
    meaning: option.meaning,
  };
  const shields = Math.max(0, session.shields - 1);
  const failed = shields === 0;
  const nextSession = {
    ...session,
    phase: failed ? "failed" : "playing",
    shields,
    combo: 0,
    wrongCount: session.wrongCount + 1,
    current: {
      ...session.current,
      wrongPicks: [...session.current.wrongPicks, wrongPick],
    },
  };

  return {
    session: nextSession,
    event: {
      kind: "wrong",
      points: 0,
      option,
      question,
      failed,
      shields,
      message: describeSpaceWrongSelection(question, option),
      promptReminder: getSpacePromptReminder(question),
      speakText: "",
    },
  };
}

export function registerSpaceMiss(session) {
  const question = getSpaceCurrentQuestion(session);

  if (!session || session.phase !== "playing" || !question) {
    return { session, event: null };
  }

  const nextSession = {
    ...session,
    combo: 0,
    missCount: session.missCount + 1,
    current: {
      ...session.current,
      misses: session.current.misses + 1,
    },
  };

  return {
    session: nextSession,
    event: {
      kind: "miss",
      points: 0,
      question,
      message: "놓쳤어요! 같은 단어가 다시 날아와요.",
    },
  };
}

export function collectSpaceStar(session) {
  if (!session || session.phase !== "playing") {
    return { session, event: null };
  }

  return {
    session: {
      ...session,
      score: session.score + SPACE_STAR_POINTS,
      starsCollected: session.starsCollected + 1,
    },
    event: {
      kind: "star",
      points: SPACE_STAR_POINTS,
    },
  };
}

export function advanceSpaceQuestion(session) {
  if (!session || session.phase !== "between") {
    return session;
  }

  const nextIndex = session.questionIndex + 1;

  if (nextIndex >= session.deck.length) {
    return { ...session, phase: "cleared" };
  }

  return {
    ...session,
    phase: "playing",
    questionIndex: nextIndex,
    current: {
      wrongPicks: [],
      misses: 0,
    },
  };
}

export function resumeSpaceAfterFail(session) {
  if (!session || session.phase !== "failed") {
    return session;
  }

  return {
    ...session,
    phase: "playing",
    shields: Math.min(SPACE_MAX_SHIELDS, SPACE_CONTINUE_SHIELDS),
    combo: 0,
    continues: session.continues + 1,
  };
}

export function getSpaceReviewStatusLabel(item) {
  if (!item?.answered) {
    return "아직 풀지 않음";
  }

  if (item.firstTry) {
    return "한 번에 맞힘";
  }

  const notes = [];

  if (item.wrongPicks.length > 0) {
    notes.push(`오답 ${item.wrongPicks.length}번`);
  }

  if (item.misses > 0) {
    notes.push(`놓침 ${item.misses}번`);
  }

  return notes.length > 0
    ? `다시 확인 · ${notes.join(" · ")}`
    : "다시 확인";
}

export function getSpaceVoyageSummary(session) {
  const resultsById = new Map(
    (session?.results ?? []).map((result) => [result.questionId, result]),
  );
  const review = (session?.deck ?? []).map((question) => {
    const result = resultsById.get(question.id) ?? null;

    return {
      questionId: question.id,
      word: question.word,
      meaning: question.meaning,
      unit: question.unit,
      type: question.type,
      answered: Boolean(result),
      firstTry: result?.firstTry ?? false,
      wrongPicks: result?.wrongPicks ?? [],
      misses: result?.misses ?? 0,
      points: result?.points ?? 0,
    };
  });
  const total = session?.deck?.length ?? 0;
  const answered = session?.results?.length ?? 0;
  const firstTryCorrect = session?.firstTryCorrect ?? 0;

  return {
    total,
    answered,
    firstTryCorrect,
    retryCount: Math.max(0, answered - firstTryCorrect),
    accuracy: total > 0 ? Math.round((firstTryCorrect / total) * 100) : 0,
    score: session?.score ?? 0,
    bestCombo: session?.bestCombo ?? 0,
    starsCollected: session?.starsCollected ?? 0,
    wrongCount: session?.wrongCount ?? 0,
    missCount: session?.missCount ?? 0,
    continues: session?.continues ?? 0,
    review,
  };
}

export function getSpaceSpeed(width, questionIndex = 0) {
  const safeWidth = Number.isFinite(Number(width)) ? Number(width) : 800;
  const safeIndex = Math.max(0, Math.trunc(Number(questionIndex) || 0));
  const base = Math.min(236, Math.max(96, safeWidth / 4.2));
  const ramp = 1 + Math.min(0.14, safeIndex * 0.012);

  return Math.round(base * ramp);
}
