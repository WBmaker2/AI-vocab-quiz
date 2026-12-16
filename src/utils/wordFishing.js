import { objectParticle, pastCopula } from "./koreanParticle.js";

export const FISHING_ROUND_DURATION_MS = 10_000;
export const FISHING_ROUND_DURATION_SECONDS = FISHING_ROUND_DURATION_MS / 1000;
export const FISHING_MAX_ROUNDS = 10;
const FISHING_FAST_THRESHOLD_MS = 2_000;
const FISHING_BASE_SCORE = 100;
const FISHING_MAX_SCORE = 140;
const FISHING_WRONG_SCORE = -30;

export function normalizeFishingMeaningKey(value) {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function isFishingCandidateCorrect(candidate, answer) {
  if (!candidate || !answer) {
    return false;
  }

  const candidateMeaning = normalizeFishingMeaningKey(candidate.meaning);
  const answerMeaning = normalizeFishingMeaningKey(answer.meaning);

  if (candidateMeaning && answerMeaning) {
    return candidateMeaning === answerMeaning;
  }

  return Boolean(candidate.id && answer.id && candidate.id === answer.id);
}

export function getFishingRoundFeedback(outcome, answer) {
  const word = String(answer?.word ?? "").trim();
  const meaning = String(answer?.meaning ?? "").trim();

  if (outcome === "correct") {
    return `정답! "${word}"의 뜻인 "${meaning}"${objectParticle(meaning)} 정확히 낚았어요.`;
  }

  if (outcome === "wrong") {
    return `아쉬워요! 정답은 "${meaning}"${pastCopula(meaning)}.`;
  }

  return `놓쳤어요! 정답은 "${meaning}"${pastCopula(meaning)}.`;
}

function shuffle(list) {
  const next = [...list];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }

  return next;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function normalizeFishingItems(items) {
  const seen = new Set();

  return items
    .map((item, index) => {
      const word = String(item?.word ?? "").trim();
      const meaning = String(item?.meaning ?? "").trim();
      const id = String(item?.id ?? `${word}__${meaning}__${index}`).trim();

      if (!word || !meaning || !id) {
        return null;
      }

      const dedupeKey = `${word.toLowerCase()}__${meaning}`;
      if (seen.has(dedupeKey)) {
        return null;
      }

      seen.add(dedupeKey);

      return {
        id,
        word,
        meaning,
      };
    })
    .filter(Boolean);
}

const WIDE_LANES = [
  { top: 10, left: 6, rangeX: 13, driftY: 14 },
  { top: 12, left: 56, rangeX: -12, driftY: 16 },
  { top: 34, left: 10, rangeX: 15, driftY: 12 },
  { top: 38, left: 58, rangeX: -14, driftY: 18 },
  { top: 61, left: 8, rangeX: 14, driftY: 15 },
  { top: 65, left: 54, rangeX: -13, driftY: 13 },
];

const COMPACT_LANES = [
  { top: 12, left: 7, rangeX: 11, driftY: 12 },
  { top: 16, left: 52, rangeX: -10, driftY: 14 },
  { top: 42, left: 10, rangeX: 12, driftY: 12 },
  { top: 46, left: 50, rangeX: -12, driftY: 14 },
  { top: 68, left: 8, rangeX: 11, driftY: 11 },
  { top: 72, left: 52, rangeX: -10, driftY: 13 },
];

function createCandidateMotion(index, totalCandidates) {
  const lanes = totalCandidates <= 4 ? COMPACT_LANES : WIDE_LANES;
  const lane = lanes[index % lanes.length];
  const duration = 6.8 + (index % 3) * 0.9;
  const delay = (index % 4) * -0.8;
  const scale = 0.98 + (index % 2) * 0.03;

  return {
    top: lane.top,
    left: lane.left,
    rangeX: lane.rangeX,
    duration,
    delay,
    driftY: lane.driftY,
    scale,
  };
}

export function createFishingRound(items, usedWordIds = [], candidateCount = 6) {
  const normalizedItems = normalizeFishingItems(items);

  if (normalizedItems.length < 2) {
    return null;
  }

  const usedIds = new Set(usedWordIds);
  const unseen = normalizedItems.filter((item) => !usedIds.has(item.id));
  const answerPool = unseen.length > 0 ? unseen : normalizedItems;
  const answer = answerPool[Math.floor(Math.random() * answerPool.length)];
  const answerMeaningKey = normalizeFishingMeaningKey(answer.meaning);
  const seenMeaningKeys = new Set([answerMeaningKey]);
  const availableDistractors = [];

  // 같은 뜻을 가진 단어가 한 라운드에 여러 장 나오면 어느 카드를 눌러도
  // 정답이어야 하므로, 오답 카드는 뜻 기준으로 중복을 제거한다.
  for (const item of shuffle(normalizedItems.filter((item) => item.id !== answer.id))) {
    const meaningKey = normalizeFishingMeaningKey(item.meaning);

    if (!meaningKey || seenMeaningKeys.has(meaningKey)) {
      continue;
    }

    seenMeaningKeys.add(meaningKey);
    availableDistractors.push(item);
  }

  const totalCandidates = clamp(candidateCount, 2, normalizedItems.length);
  let distractors = availableDistractors.slice(0, totalCandidates - 1);

  if (distractors.length === 0) {
    const fallback = normalizedItems.find((item) => item.id !== answer.id);
    distractors = fallback ? [fallback] : [];
  }

  const candidatePool = shuffle([answer, ...distractors]);
  const candidates = candidatePool.map((item, index) => ({
    ...item,
    motion: createCandidateMotion(index, candidatePool.length),
  }));

  return {
    id: `${answer.id}__${Date.now()}`,
    answer,
    candidates,
  };
}

export function calculateFishingScore({
  isCorrect,
  reactionMs,
  roundDurationMs = FISHING_ROUND_DURATION_MS,
}) {
  if (!isCorrect) {
    return FISHING_WRONG_SCORE;
  }

  const parsedRoundDurationMs = Number(roundDurationMs);
  const safeRoundDurationMs = Number.isFinite(parsedRoundDurationMs)
    ? Math.max(FISHING_FAST_THRESHOLD_MS, parsedRoundDurationMs)
    : FISHING_ROUND_DURATION_MS;
  const parsedReactionMs = Number(reactionMs);
  const safeReactionMs = clamp(
    Number.isFinite(parsedReactionMs) ? parsedReactionMs : 0,
    0,
    safeRoundDurationMs,
  );

  if (safeReactionMs <= FISHING_FAST_THRESHOLD_MS) {
    return FISHING_MAX_SCORE;
  }

  const scoringWindowMs = safeRoundDurationMs - FISHING_FAST_THRESHOLD_MS;
  const remainingSpeedMs = safeRoundDurationMs - safeReactionMs;
  const speedBonus = Math.floor(
    (remainingSpeedMs / scoringWindowMs) *
      (FISHING_MAX_SCORE - FISHING_BASE_SCORE),
  );

  return FISHING_BASE_SCORE + clamp(
    speedBonus,
    0,
    FISHING_MAX_SCORE - FISHING_BASE_SCORE,
  );
}

export function formatAverageReactionTime(totalReactionMs, correctCount) {
  if (!correctCount || totalReactionMs <= 0) {
    return "기록 없음";
  }

  return `${(totalReactionMs / correctCount / 1000).toFixed(1)}초`;
}
