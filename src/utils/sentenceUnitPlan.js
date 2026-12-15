import {
  SENTENCE_MAX_ITEMS_PER_UNIT,
  getSentenceDuplicateKey,
  normalizeStoredSentenceItems,
  parseSentenceLines,
  validateSentenceTokens,
} from "./sentenceOrder.js";

export const SENTENCE_UNIT_MAX_LENGTH = 30;

export function normalizeSentenceUnit(value) {
  const cleaned = String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\s*단원$/u, "")
    .trim();

  return cleaned;
}

export function validateSentenceUnit(value) {
  const unit = normalizeSentenceUnit(value);

  if (!unit) {
    return { ok: false, unit: "", error: "단원 이름을 입력해 주세요." };
  }

  if (unit.length > SENTENCE_UNIT_MAX_LENGTH) {
    return {
      ok: false,
      unit,
      error: `단원 이름은 ${SENTENCE_UNIT_MAX_LENGTH}자 이하로 입력해 주세요.`,
    };
  }

  const hasControlCharacter = Array.from(unit).some((character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });

  if (hasControlCharacter) {
    return { ok: false, unit, error: "단원 이름에 사용할 수 없는 문자가 있어요." };
  }

  return { ok: true, unit, error: "" };
}

export function formatSentenceUnitLabel(unit) {
  const cleanUnit = String(unit ?? "").trim();
  return cleanUnit ? `${cleanUnit}단원` : "";
}

function createSentenceItemId(createId) {
  if (typeof createId === "function") {
    return String(createId());
  }

  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `sentence-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function areSentenceItemsEqual(leftItems, rightItems) {
  if (leftItems.length !== rightItems.length) {
    return false;
  }

  return leftItems.every((item, index) => {
    const other = rightItems[index];
    return (
      item.text === other.text &&
      item.tokens.length === other.tokens.length &&
      item.tokens.every((token, tokenIndex) => token === other.tokens[tokenIndex])
    );
  });
}

export function mergeSentenceEntries({
  existingItems = [],
  entries = [],
  mode = "append",
  now = () => new Date().toISOString(),
  createId,
}) {
  const safeExisting = normalizeStoredSentenceItems(existingItems);
  const replacing = mode === "replace";
  const baseItems = replacing ? [] : safeExisting;
  const seenKeys = new Set(baseItems.map((item) => getSentenceDuplicateKey(item.tokens)));
  const mergedItems = baseItems.map((item, index) => ({ ...item, order: index + 1 }));
  let addedCount = 0;
  let skippedDuplicateCount = 0;
  let skippedInvalidCount = 0;

  (Array.isArray(entries) ? entries : []).forEach((entry) => {
    const tokens = Array.isArray(entry?.tokens)
      ? entry.tokens.map((token) => String(token ?? "").trim())
      : [];
    const validation = validateSentenceTokens(tokens);

    if (!validation.ok) {
      skippedInvalidCount += 1;
      return;
    }

    const duplicateKey = getSentenceDuplicateKey(tokens);

    if (seenKeys.has(duplicateKey)) {
      skippedDuplicateCount += 1;
      return;
    }

    seenKeys.add(duplicateKey);
    mergedItems.push({
      id: createSentenceItemId(createId),
      order: mergedItems.length + 1,
      text: String(entry?.text ?? "").trim(),
      tokens,
      createdAt: now(),
    });
    addedCount += 1;
  });

  return {
    items: mergedItems.map((item, index) => ({ ...item, order: index + 1 })),
    addedCount,
    skippedDuplicateCount,
    skippedInvalidCount,
  };
}

export function planSentenceUnitSave({
  grade,
  unit,
  existingSet = null,
  inputText = "",
  published = false,
  mode = "append",
  sourceType = "manual",
  now = () => new Date().toISOString(),
  createId,
}) {
  const cleanGrade = String(grade ?? "").trim();
  const unitValidation = validateSentenceUnit(unit);

  if (!cleanGrade) {
    return {
      ok: false,
      changed: false,
      plan: null,
      errors: [{ unit: String(unit ?? ""), lineNumber: 0, error: "학년을 선택해 주세요." }],
    };
  }

  if (!unitValidation.ok) {
    return {
      ok: false,
      changed: false,
      plan: null,
      errors: [{ unit: String(unit ?? ""), lineNumber: 0, error: unitValidation.error }],
    };
  }

  const cleanUnit = unitValidation.unit;
  const existingItems = normalizeStoredSentenceItems(existingSet?.items);
  const existingPublished = Boolean(existingSet?.published);
  const parsed = parseSentenceLines(inputText);
  const nextPublished = Boolean(published);

  if (parsed.errors.length > 0) {
    return {
      ok: false,
      changed: false,
      plan: null,
      errors: parsed.errors.map((entry) => ({
        unit: cleanUnit,
        lineNumber: entry.lineNumber,
        error: entry.error,
      })),
    };
  }

  const replacing = mode === "replace";
  const shouldMergeEntries = !replacing || parsed.valid.length > 0;
  const mergeResult = shouldMergeEntries
    ? mergeSentenceEntries({
        existingItems,
        entries: parsed.valid,
        mode: replacing ? "replace" : "append",
        now,
        createId,
      })
    : {
        items: existingItems,
        addedCount: 0,
        skippedDuplicateCount: 0,
        skippedInvalidCount: 0,
      };
  const nextItems = mergeResult.items;

  if (nextItems.length > SENTENCE_MAX_ITEMS_PER_UNIT) {
    return {
      ok: false,
      changed: false,
      plan: null,
      errors: [
        {
          unit: cleanUnit,
          lineNumber: 0,
          error: `한 단원에는 문장을 ${SENTENCE_MAX_ITEMS_PER_UNIT}개까지 저장할 수 있어요.`,
        },
      ],
    };
  }

  if (nextItems.length === 0) {
    return {
      ok: true,
      changed: false,
      plan: null,
      summary: {
        unit: cleanUnit,
        existingCount: existingItems.length,
        nextCount: 0,
        addedCount: 0,
        removedCount: 0,
        skippedDuplicateCount: mergeResult.skippedDuplicateCount,
      },
      errors: [],
    };
  }

  const itemsChanged =
    !existingSet ||
    nextItems.length !== existingItems.length ||
    !areSentenceItemsEqual(existingItems, nextItems);
  const publishedChanged = existingSet ? nextPublished !== existingPublished : false;
  const changed = !existingSet || itemsChanged || publishedChanged;

  return {
    ok: true,
    changed,
    plan: changed
      ? {
          grade: cleanGrade,
          unit: cleanUnit,
          published: nextPublished,
          items: nextItems,
          sourceType,
          mode: replacing ? "replace" : "append",
          existingSet: Boolean(existingSet),
        }
      : null,
    summary: {
      unit: cleanUnit,
      existingCount: existingItems.length,
      nextCount: nextItems.length,
      addedCount: mergeResult.addedCount,
      removedCount:
        replacing && parsed.valid.length > 0 ? existingItems.length : 0,
      skippedDuplicateCount: mergeResult.skippedDuplicateCount,
    },
    errors: [],
  };
}

export function planSentenceItemsSave({
  grade,
  unit,
  existingSet = null,
  items = [],
  published = false,
  sourceType = "manual",
}) {
  const cleanGrade = String(grade ?? "").trim();
  const unitValidation = validateSentenceUnit(unit);

  if (!cleanGrade) {
    return {
      ok: false,
      changed: false,
      plan: null,
      errors: [{ unit: String(unit ?? ""), lineNumber: 0, error: "학년을 선택해 주세요." }],
    };
  }

  if (!unitValidation.ok) {
    return {
      ok: false,
      changed: false,
      plan: null,
      errors: [{ unit: String(unit ?? ""), lineNumber: 0, error: unitValidation.error }],
    };
  }

  const cleanUnit = unitValidation.unit;
  const existingItems = normalizeStoredSentenceItems(existingSet?.items);
  const existingPublished = Boolean(existingSet?.published);
  const normalizedItems = [];
  const seenKeys = new Set();

  for (let index = 0; index < (Array.isArray(items) ? items.length : 0); index += 1) {
    const rawItem = items[index];
    const tokens = Array.isArray(rawItem?.tokens)
      ? rawItem.tokens.map((token) => String(token ?? "").trim())
      : [];
    const validation = validateSentenceTokens(tokens);

    if (!validation.ok) {
      return {
        ok: false,
        changed: false,
        plan: null,
        errors: [{ unit: cleanUnit, lineNumber: index + 1, error: validation.error }],
      };
    }

    const duplicateKey = getSentenceDuplicateKey(tokens);
    if (seenKeys.has(duplicateKey)) {
      return {
        ok: false,
        changed: false,
        plan: null,
        errors: [
          {
            unit: cleanUnit,
            lineNumber: index + 1,
            error: "같은 단원에 이미 있는 문장과 겹칩니다.",
          },
        ],
      };
    }
    seenKeys.add(duplicateKey);

    normalizedItems.push({
      id: String(rawItem?.id ?? `sentence-${index + 1}`),
      order: normalizedItems.length + 1,
      text: String(rawItem?.text ?? "").trim(),
      tokens,
      createdAt: String(rawItem?.createdAt ?? ""),
    });
  }

  if (normalizedItems.length === 0) {
    return {
      ok: false,
      changed: false,
      plan: null,
      errors: [
        {
          unit: cleanUnit,
          lineNumber: 0,
          error: "저장할 문장이 없습니다. 문장을 추가하거나 전체 삭제를 사용해 주세요.",
        },
      ],
    };
  }

  if (normalizedItems.length > SENTENCE_MAX_ITEMS_PER_UNIT) {
    return {
      ok: false,
      changed: false,
      plan: null,
      errors: [
        {
          unit: cleanUnit,
          lineNumber: 0,
          error: `한 단원에는 문장을 ${SENTENCE_MAX_ITEMS_PER_UNIT}개까지 저장할 수 있어요.`,
        },
      ],
    };
  }

  const itemsChanged =
    !existingSet ||
    normalizedItems.length !== existingItems.length ||
    !areSentenceItemsEqual(existingItems, normalizedItems);
  const publishedChanged = existingSet
    ? Boolean(published) !== existingPublished
    : false;
  const changed = !existingSet || itemsChanged || publishedChanged;

  return {
    ok: true,
    changed,
    plan: changed
      ? {
          grade: cleanGrade,
          unit: cleanUnit,
          published: Boolean(published),
          items: normalizedItems,
          sourceType: sourceType === "bulk" ? "bulk" : "manual",
          mode: "replace",
          existingSet: Boolean(existingSet),
        }
      : null,
    errors: [],
  };
}
