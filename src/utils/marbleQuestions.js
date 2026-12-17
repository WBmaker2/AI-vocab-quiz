import { shuffleWithRng } from "./marbleEngine.js";

const MIN_DISTINCT_VALUES = 4;
const CHOICE_TYPE_ORDER = ["en-to-ko", "ko-to-en", "reading"];

export function normalizeMarbleText(value) {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("en-US");
}

function normalizeUnit(unit) {
  return String(unit ?? "").trim();
}

function collectTargets(items) {
  const seen = new Set();
  const targets = [];

  for (const rawItem of Array.isArray(items) ? items : []) {
    const word = String(rawItem?.word ?? "").trim().replace(/\s+/g, " ");
    const meaning = String(rawItem?.meaning ?? "").trim().replace(/\s+/g, " ");
    const normalizedWord = normalizeMarbleText(word);
    const normalizedMeaning = normalizeMarbleText(meaning);

    if (!normalizedWord || !normalizedMeaning) {
      continue;
    }

    const key = `${normalizedWord}|${normalizedMeaning}`;

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    targets.push({
      id: String(rawItem?.id ?? key),
      key,
      word,
      meaning,
      normalizedWord,
      normalizedMeaning,
      exampleSentence: String(rawItem?.exampleSentence ?? "").trim(),
      unit: normalizeUnit(rawItem?.unit),
    });
  }

  return targets;
}

export function validateMarbleVocabulary(items) {
  const targets = collectTargets(items);
  const uniqueWordCount = new Set(targets.map((target) => target.normalizedWord)).size;
  const uniqueMeaningCount = new Set(
    targets.map((target) => target.normalizedMeaning),
  ).size;
  const ok =
    uniqueWordCount >= MIN_DISTINCT_VALUES &&
    uniqueMeaningCount >= MIN_DISTINCT_VALUES;

  return {
    ok,
    uniqueWordCount,
    uniqueMeaningCount,
    targetCount: targets.length,
    message: ok
      ? `${uniqueWordCount}개 단어로 문제를 만들 수 있어요.`
      : `4지선다 문제를 만들려면 서로 다른 영어 단어 4개와 한국어 뜻 4개가 필요해요. (지금: 단어 ${uniqueWordCount}개, 뜻 ${uniqueMeaningCount}개)`,
  };
}

function orderByUnit(items, rng) {
  const groups = new Map();

  for (const item of items) {
    const unitKey = normalizeUnit(item.unit) || "__none__";

    if (!groups.has(unitKey)) {
      groups.set(unitKey, []);
    }

    groups.get(unitKey).push(item);
  }

  const unitKeys = shuffleWithRng([...groups.keys()], rng);
  const queues = unitKeys.map((unitKey) =>
    shuffleWithRng(groups.get(unitKey), rng),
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

function pickDistractors(target, pool, valueField, rng) {
  const seen = new Set([target[valueField]]);
  const candidates = [];

  for (const candidate of pool) {
    if (candidate.key === target.key) {
      continue;
    }

    if (
      valueField === "meaning" &&
      candidate.normalizedWord === target.normalizedWord
    ) {
      continue;
    }

    if (
      valueField === "word" &&
      candidate.normalizedMeaning === target.normalizedMeaning
    ) {
      continue;
    }

    if (seen.has(candidate[valueField])) {
      continue;
    }

    seen.add(candidate[valueField]);
    candidates.push(candidate);
  }

  const sameUnit = shuffleWithRng(
    candidates.filter((candidate) => candidate.unit === target.unit),
    rng,
  );
  const otherUnit = shuffleWithRng(
    candidates.filter((candidate) => candidate.unit !== target.unit),
    rng,
  );

  return [...sameUnit, ...otherUnit].slice(0, 3);
}

function buildChoiceQuestion(target, type, pool, rng) {
  const valueField = type === "en-to-ko" ? "meaning" : "word";
  const distractors = pickDistractors(target, pool, valueField, rng);

  if (distractors.length < 3) {
    return null;
  }

  const correctValue = target[valueField];
  const options = shuffleWithRng(
    [correctValue, ...distractors.map((item) => item[valueField])],
    rng,
  );

  return {
    id: `${type}:${target.key}`,
    type,
    prompt: type === "en-to-ko" ? target.word : target.meaning,
    promptLabel:
      type === "en-to-ko"
        ? "영어 단어의 뜻을 고르세요"
        : "뜻에 맞는 영어 단어를 고르세요",
    options,
    correctIndex: options.indexOf(correctValue),
    answerText: correctValue,
    word: target.word,
    meaning: target.meaning,
    exampleSentence: target.exampleSentence,
    unit: target.unit,
  };
}

function collectSentences(sentences, targets) {
  const items = Array.isArray(sentences) && sentences.length > 0
    ? sentences
    : targets
        .filter((target) => target.exampleSentence)
        .map((target) => ({
          id: `example:${target.key}`,
          text: target.exampleSentence,
          unit: target.unit,
          word: target.word,
          meaning: target.meaning,
        }));
  const seen = new Set();
  const collected = [];

  for (const rawSentence of items) {
    const text =
      typeof rawSentence === "string"
        ? rawSentence.trim()
        : String(rawSentence?.text ?? "").trim().replace(/\s+/g, " ");
    const key = normalizeMarbleText(text);

    if (!key || seen.has(key)) {
      continue;
    }

    seen.add(key);
    collected.push({
      id:
        typeof rawSentence === "string"
          ? `sentence:${key}`
          : String(rawSentence?.id ?? `sentence:${key}`),
      text,
      unit:
        typeof rawSentence === "string" ? "" : normalizeUnit(rawSentence?.unit),
      word: typeof rawSentence === "string" ? "" : String(rawSentence?.word ?? ""),
      meaning:
        typeof rawSentence === "string" ? "" : String(rawSentence?.meaning ?? ""),
    });
  }

  return collected;
}

function buildReadingQueue(targets, sentences, rng) {
  if (targets.length === 0) {
    return [];
  }

  const orderedWords = orderByUnit(targets, rng);
  const sentencePool = orderByUnit(collectSentences(sentences, targets), rng);
  const wordReading = orderedWords.map((target) => ({
    id: `reading-word:${target.key}`,
    type: "reading",
    mode: "word",
    promptLabel: "소리 내어 읽어 보세요",
    prompt: target.word,
    targetText: target.word,
    word: target.word,
    meaning: target.meaning,
    exampleSentence: target.exampleSentence,
    unit: target.unit,
  }));
  const sentenceReading = sentencePool.map((sentence) => ({
    id: `reading-sentence:${normalizeMarbleText(sentence.text)}`,
    type: "reading",
    mode: "sentence",
    promptLabel: "문장을 소리 내어 읽어 보세요",
    prompt: sentence.text,
    targetText: sentence.text,
    word: sentence.word,
    meaning: sentence.meaning,
    exampleSentence: sentence.text,
    unit: sentence.unit,
  }));

  if (sentenceReading.length === 0) {
    return wordReading.slice(0, targets.length);
  }

  const queue = [];
  let wordIndex = 0;
  let sentenceIndex = 0;
  let useWordNext = rng() < 0.5;

  while (queue.length < targets.length) {
    const canUseWord = wordIndex < wordReading.length;
    const canUseSentence = sentenceIndex < sentenceReading.length;

    if (!canUseWord && !canUseSentence) {
      break;
    }

    const shouldPickWord =
      (useWordNext && canUseWord) || !canUseSentence;

    if (shouldPickWord) {
      queue.push(wordReading[wordIndex]);
      wordIndex += 1;
    } else {
      queue.push(sentenceReading[sentenceIndex]);
      sentenceIndex += 1;
    }

    useWordNext = !useWordNext;
  }

  return queue;
}

function questionTargetKey(question) {
  if (question.type === "reading" && question.mode === "sentence") {
    return `sentence:${normalizeMarbleText(question.targetText)}`;
  }

  return `word:${normalizeMarbleText(question.word || question.prompt)}`;
}

function arrangeCycle(candidates, previousKey) {
  const remaining = [...candidates];
  const ordered = [];
  let lastKey = previousKey;

  while (remaining.length > 0) {
    let pickIndex = remaining.findIndex(
      (candidate) => questionTargetKey(candidate.question) !== lastKey,
    );

    if (pickIndex < 0) {
      pickIndex = 0;
    }

    const [picked] = remaining.splice(pickIndex, 1);
    ordered.push(picked);
    lastKey = questionTargetKey(picked.question);
  }

  return ordered;
}

function mergeQuestionQueues(queues) {
  const cursors = Object.fromEntries(
    CHOICE_TYPE_ORDER.map((type) => [type, 0]),
  );
  const deck = [];
  let lastKey = "";
  let cycle = 0;

  while (true) {
    const offset = cycle % CHOICE_TYPE_ORDER.length;
    const rotatedTypes = [
      ...CHOICE_TYPE_ORDER.slice(offset),
      ...CHOICE_TYPE_ORDER.slice(0, offset),
    ];
    const candidates = [];

    for (const type of rotatedTypes) {
      const question = queues[type][cursors[type]];

      if (question) {
        candidates.push({ type, question });
      }
    }

    if (candidates.length === 0) {
      break;
    }

    const ordered = arrangeCycle(candidates, lastKey);

    for (const { type, question } of ordered) {
      deck.push(question);
      lastKey = questionTargetKey(question);
      cursors[type] += 1;
    }

    cycle += 1;
  }

  return deck;
}

export function buildMarbleQuestionDeck({ items, sentences = [], rng = Math.random } = {}) {
  const validation = validateMarbleVocabulary(items);

  if (!validation.ok) {
    throw new Error(validation.message);
  }

  const targets = collectTargets(items);
  const orderedTargets = orderByUnit(targets, rng);
  const offset = Math.max(1, Math.floor(orderedTargets.length / 2));
  const koOrder = [
    ...orderedTargets.slice(offset),
    ...orderedTargets.slice(0, offset),
  ];
  const enToKo = orderedTargets
    .map((target) => buildChoiceQuestion(target, "en-to-ko", targets, rng))
    .filter(Boolean);
  const koToEn = koOrder
    .map((target) => buildChoiceQuestion(target, "ko-to-en", targets, rng))
    .filter(Boolean);
  const reading = buildReadingQueue(targets, sentences, rng);

  return mergeQuestionQueues({
    "en-to-ko": enToKo,
    "ko-to-en": koToEn,
    reading,
  });
}
