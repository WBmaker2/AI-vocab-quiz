import { getStoredSentenceTokens, parseSentence } from "./sentenceParsing.js";
import { createShuffledTokenOrder, shuffleWithRandom } from "./sentenceBoard.js";

export {
  SENTENCE_BULK_MAX_UNITS,
  SENTENCE_MAX_ITEMS_PER_UNIT,
  SENTENCE_MAX_LENGTH,
  SENTENCE_MAX_TOKENS,
  SENTENCE_PUNCTUATION_LABELS,
  SENTENCE_TERMINAL_PUNCTUATION,
  describeSentenceTokenButton,
  getSentenceDuplicateKey,
  getSentenceTextKey,
  getStoredSentenceTokens,
  isSentencePunctuationToken,
  normalizeSentenceText,
  normalizeStoredSentenceItem,
  normalizeStoredSentenceItems,
  parseSentence,
  parseSentenceLines,
  validateSentenceTokens,
} from "./sentenceParsing.js";
export {
  createSentenceBoard,
  createShuffledTokenOrder,
  createTokenId,
  createTokenObjects,
  getAnswerTokens,
  getBankTokenIds,
  getTokenById,
  insertTokenInAnswer,
  isBoardComplete,
  isBoardCorrect,
  placeTokenInAnswer,
  returnTokenToBank,
  shuffleWithRandom,
  swapAnswerToken,
  toggleBankToken,
} from "./sentenceBoard.js";

export function createSentenceQuestions(items, { random = Math.random } = {}) {
  const normalized = [];
  const seen = new Set();

  (Array.isArray(items) ? items : []).forEach((rawItem, index) => {
    const tokens = getStoredSentenceTokens(rawItem);

    if (tokens.length === 0) {
      return;
    }

    const text = String(rawItem?.text ?? "").trim() || parseSentence(tokens.join(" ")).text;
    const unit = String(rawItem?.unit ?? "").trim();
    const id = String(rawItem?.id ?? `sentence-${index + 1}`);
    const dedupeKey = `${unit}\u0002${id}\u0002${text}`;

    if (seen.has(dedupeKey)) {
      return;
    }

    seen.add(dedupeKey);
    normalized.push({
      id,
      text,
      tokens,
      unit,
      sourceUnitLabel: unit ? `${unit}단원` : "",
    });
  });

  return shuffleWithRandom(normalized, random).map((question, index) => ({
    ...question,
    questionNumber: index + 1,
    initialBankOrder: createShuffledTokenOrder(question.tokens, random),
  }));
}

export function calculateSentenceSessionSummary({
  totalQuestions,
  firstTryCount,
  totalRetryCount,
}) {
  const total = Math.max(0, Math.trunc(Number(totalQuestions) || 0));
  const firstTry = Math.min(total, Math.max(0, Math.trunc(Number(firstTryCount) || 0)));
  const retries = Math.max(0, Math.trunc(Number(totalRetryCount) || 0));
  const firstTryRate = total > 0 ? Math.round((firstTry / total) * 100) : 0;

  return {
    totalQuestions: total,
    firstTryCount: firstTry,
    totalRetryCount: retries,
    firstTryRate,
  };
}
