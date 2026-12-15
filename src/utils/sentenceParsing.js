export const SENTENCE_MAX_LENGTH = 160;
export const SENTENCE_MAX_TOKENS = 12;
export const SENTENCE_MAX_ITEMS_PER_UNIT = 30;
export const SENTENCE_BULK_MAX_UNITS = 20;

export const SENTENCE_TERMINAL_PUNCTUATION = Object.freeze([".", "?", "!"]);
export const SENTENCE_PUNCTUATION_LABELS = Object.freeze({
  ".": "마침표",
  "?": "물음표",
  "!": "느낌표",
  ",": "쉼표",
});

const WORD_TOKEN_PATTERN = /^[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*$/u;
const PUNCTUATION_CHARACTERS = new Set([",", ".", "?", "!"]);
const TERMINAL_SET = new Set(SENTENCE_TERMINAL_PUNCTUATION);

export function normalizeSentenceText(value) {
  return String(value ?? "")
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function isSentencePunctuationToken(token) {
  return PUNCTUATION_CHARACTERS.has(String(token ?? ""));
}

function tokenizeNormalizedSentence(normalized) {
  const tokens = [];
  const chunks = normalized.split(" ").filter(Boolean);

  for (const chunk of chunks) {
    let remaining = chunk;
    const trailingPunctuation = [];

    while (remaining.length > 0) {
      const lastCharacter = remaining.at(-1);

      if (!PUNCTUATION_CHARACTERS.has(lastCharacter)) {
        break;
      }

      trailingPunctuation.unshift(lastCharacter);
      remaining = remaining.slice(0, -1);
    }

    if (remaining) {
      if (!WORD_TOKEN_PATTERN.test(remaining)) {
        return null;
      }

      tokens.push(remaining);
    }

    tokens.push(...trailingPunctuation);
  }

  return tokens;
}

function buildCanonicalSentence(tokens) {
  let output = "";

  tokens.forEach((token) => {
    if (isSentencePunctuationToken(token)) {
      output += token;
      return;
    }

    output += output ? ` ${token}` : token;
  });

  return output;
}

export function validateSentenceTokens(tokens) {
  if (!Array.isArray(tokens) || tokens.length === 0) {
    return { ok: false, error: "문장을 입력해 주세요." };
  }

  if (tokens.length < 2) {
    return { ok: false, error: "단어와 문장 부호를 합쳐 2개 이상의 토큰이 필요해요." };
  }

  if (tokens.length > SENTENCE_MAX_TOKENS) {
    return {
      ok: false,
      error: `문장은 문장 부호를 포함해 ${SENTENCE_MAX_TOKENS}개 이하의 토큰으로 입력해 주세요.`,
    };
  }

  const lastToken = tokens.at(-1);
  if (!TERMINAL_SET.has(lastToken)) {
    return {
      ok: false,
      error: "문장 끝에 마침표(.), 물음표(?), 느낌표(!) 중 하나를 붙여 주세요.",
    };
  }

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    const isPunctuation = isSentencePunctuationToken(token);

    if (isPunctuation) {
      if (index === 0) {
        return { ok: false, error: "문장은 단어로 시작해야 해요." };
      }

      if (index === tokens.length - 1) {
        if (!TERMINAL_SET.has(token)) {
          return { ok: false, error: "문장 끝에는 마침표, 물음표, 느낌표만 올 수 있어요." };
        }
        continue;
      }

      if (token !== ",") {
        return {
          ok: false,
          error: "마침표, 물음표, 느낌표는 문장 맨 끝에 한 번만 쓸 수 있어요.",
        };
      }

      if (isSentencePunctuationToken(tokens[index - 1])) {
        return { ok: false, error: "쉼표 앞에는 단어가 와야 해요." };
      }
      continue;
    }

    if (!WORD_TOKEN_PATTERN.test(token)) {
      return { ok: false, error: "문장에 사용할 수 없는 기호가 들어 있어요." };
    }
  }

  return { ok: true, error: "" };
}

export function parseSentence(input) {
  const normalized = normalizeSentenceText(input);

  if (!normalized) {
    return { ok: false, error: "문장을 입력해 주세요.", text: "", tokens: [] };
  }

  if (normalized.length > SENTENCE_MAX_LENGTH) {
    return {
      ok: false,
      error: `문장은 ${SENTENCE_MAX_LENGTH}자 이하로 입력해 주세요.`,
      text: normalized,
      tokens: [],
    };
  }

  const tokens = tokenizeNormalizedSentence(normalized);

  if (!tokens || tokens.length === 0) {
    return {
      ok: false,
      error: "영어 단어와 쉼표, 마침표, 물음표, 느낌표만 사용할 수 있어요.",
      text: normalized,
      tokens: [],
    };
  }

  const validation = validateSentenceTokens(tokens);

  if (!validation.ok) {
    return {
      ok: false,
      error: validation.error,
      text: normalized,
      tokens,
    };
  }

  const text = buildCanonicalSentence(tokens);
  return { ok: true, error: "", text, tokens };
}

export function parseSentenceLines(input) {
  const lines = String(input ?? "").split(/\r?\n/);
  const valid = [];
  const errors = [];

  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    const trimmed = line.trim();

    if (!trimmed) {
      return;
    }

    const parsed = parseSentence(trimmed);

    if (parsed.ok) {
      valid.push({
        lineNumber,
        raw: line,
        text: parsed.text,
        tokens: parsed.tokens,
      });
      return;
    }

    errors.push({
      lineNumber,
      raw: line,
      error: parsed.error,
    });
  });

  return { valid, errors };
}

export function getSentenceDuplicateKey(tokens) {
  return (Array.isArray(tokens) ? tokens : [])
    .map((token) => String(token ?? "").trim().toLowerCase())
    .join("\u0001");
}

export function getSentenceTextKey(text) {
  const parsed = parseSentence(text);

  if (parsed.ok) {
    return getSentenceDuplicateKey(parsed.tokens);
  }

  return normalizeSentenceText(text).toLowerCase();
}

export function getStoredSentenceTokens(item) {
  if (Array.isArray(item?.tokens) && item.tokens.length > 0) {
    const tokens = item.tokens.map((token) => String(token ?? "").trim());

    if (validateSentenceTokens(tokens).ok) {
      return tokens;
    }
  }

  const parsed = parseSentence(item?.text);

  return parsed.ok ? parsed.tokens : [];
}

export function normalizeStoredSentenceItem(item, index = 0) {
  const tokens = getStoredSentenceTokens(item);

  if (tokens.length === 0) {
    return null;
  }

  return {
    id: String(item?.id ?? `sentence-${index + 1}`),
    order: index + 1,
    text: String(item?.text ?? "").trim() || parseSentence(tokens.join(" ")).text,
    tokens,
    createdAt: String(item?.createdAt ?? ""),
  };
}

export function normalizeStoredSentenceItems(items) {
  return (Array.isArray(items) ? items : [])
    .map((item, index) => normalizeStoredSentenceItem(item, index))
    .filter(Boolean)
    .map((item, index) => ({ ...item, order: index + 1 }));
}

export function describeSentenceTokenButton(tokenText) {
  const label = SENTENCE_PUNCTUATION_LABELS[tokenText];
  return label ? `${label} (${tokenText})` : String(tokenText ?? "");
}
