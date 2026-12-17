import { WORD_EMOJI, WORD_EMOJI_MEANING_RULES } from "./wordEmojiData.js";

function normalizeEmojiKey(word) {
  return String(word ?? "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

function normalizeMeaning(meaning) {
  return String(meaning ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function lookupEmoji(key) {
  return WORD_EMOJI[key] ?? "";
}

function ruleMatchesMeaning(rule, meaning) {
  const excludes = Array.isArray(rule.exclude) ? rule.exclude : [];
  if (excludes.some((keyword) => meaning.includes(String(keyword).toLowerCase()))) {
    return false;
  }

  if (rule.pattern instanceof RegExp) {
    return rule.pattern.test(meaning);
  }

  const keywords = Array.isArray(rule.contains) ? rule.contains : [rule.contains];
  return keywords.some(
    (keyword) => keyword && meaning.includes(String(keyword).toLowerCase()),
  );
}

function lookupMeaningEmoji(key, meaning) {
  const rules = WORD_EMOJI_MEANING_RULES[key];

  if (!rules || !meaning) {
    return "";
  }

  const normalizedMeaning = normalizeMeaning(meaning);

  if (!normalizedMeaning) {
    return "";
  }

  for (const rule of rules) {
    if (ruleMatchesMeaning(rule, normalizedMeaning)) {
      return rule.emoji;
    }
  }

  return "";
}

function addStemVariants(variants, stem) {
  if (!stem) {
    return;
  }

  // e로 끝나는 원형(dance, make, cute)을 먼저 확인해야
  // "cutest"가 cut(가위)으로 잘못 풀리는 일을 막을 수 있다.
  variants.push(`${stem}e`);
  variants.push(stem);

  if (/([bcdfghjklmnpqrstvwxz])\1$/.test(stem)) {
    variants.push(stem.slice(0, -1));
  }
}

function buildWordVariants(key) {
  const variants = [];

  if (key.endsWith("ily")) {
    variants.push(`${key.slice(0, -3)}y`);
  }

  if (key.endsWith("ly")) {
    variants.push(key.slice(0, -2));
  }

  if (key.endsWith("iest")) {
    variants.push(`${key.slice(0, -4)}y`);
  }

  if (key.endsWith("ier")) {
    variants.push(`${key.slice(0, -3)}y`);
  }

  if (key.endsWith("ying")) {
    variants.push(`${key.slice(0, -4)}ie`);
  }

  if (key.endsWith("ing")) {
    addStemVariants(variants, key.slice(0, -3));
  }

  if (key.endsWith("ied")) {
    variants.push(`${key.slice(0, -3)}y`);
  }

  if (key.endsWith("ed")) {
    addStemVariants(variants, key.slice(0, -2));
  }

  if (key.endsWith("est") || key.endsWith("er")) {
    addStemVariants(variants, key.slice(0, key.endsWith("est") ? -3 : -2));
  }

  if (key.endsWith("ies")) {
    variants.push(`${key.slice(0, -3)}y`);
  }

  if (key.endsWith("ves")) {
    variants.push(`${key.slice(0, -3)}f`);
    variants.push(`${key.slice(0, -3)}fe`);
  }

  if (key.endsWith("es")) {
    variants.push(key.slice(0, -2));
  }

  if (key.endsWith("s")) {
    variants.push(key.slice(0, -1));
  }

  return [...new Set(variants)];
}

function lookupEmojiWithVariants(key, meaning) {
  const meaningEmoji = lookupMeaningEmoji(key, meaning);

  if (meaningEmoji) {
    return meaningEmoji;
  }

  const exact = lookupEmoji(key);

  if (exact) {
    return exact;
  }

  for (const variant of buildWordVariants(key)) {
    const variantMeaningEmoji = lookupMeaningEmoji(variant, meaning);

    if (variantMeaningEmoji) {
      return variantMeaningEmoji;
    }

    const emoji = lookupEmoji(variant);

    if (emoji) {
      return emoji;
    }
  }

  return "";
}

function getPhraseFallbackEmoji(word, meaning) {
  const tokens = String(word ?? "")
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((token) => token.length >= 2);

  if (tokens.length < 2) {
    return "";
  }

  // 영어 어구는 마지막 명사가 핵심인 경우가 많다.
  for (const token of [...tokens].reverse()) {
    const emoji = lookupEmojiWithVariants(token, meaning);

    if (emoji) {
      return emoji;
    }
  }

  return "";
}

export function getWordEmoji(word, meaning = "") {
  const key = normalizeEmojiKey(word);

  if (!key) {
    return "";
  }

  const emoji = lookupEmojiWithVariants(key, meaning);

  if (emoji) {
    return emoji;
  }

  return getPhraseFallbackEmoji(word, meaning);
}
