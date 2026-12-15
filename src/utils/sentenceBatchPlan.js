import { SENTENCE_BULK_MAX_UNITS } from "./sentenceOrder.js";
import {
  normalizeSentenceUnit,
  planSentenceUnitSave,
  validateSentenceUnit,
} from "./sentenceUnitPlan.js";

export function sortSentenceUnits(units) {
  return Array.from(
    new Set(
      (Array.isArray(units) ? units : [])
        .map((unit) => String(unit ?? "").trim())
        .filter(Boolean),
    ),
  ).sort((left, right) =>
    left.localeCompare(right, undefined, {
      numeric: true,
      sensitivity: "base",
    }),
  );
}

export function getKnownSentenceUnits({
  vocabularyUnits = [],
  sentenceSets = [],
  grade = "",
  extraUnits = [],
}) {
  const cleanGrade = String(grade ?? "").trim();
  const units = [
    ...(Array.isArray(vocabularyUnits) ? vocabularyUnits : []),
    ...(Array.isArray(sentenceSets) ? sentenceSets : [])
      .filter((entry) => String(entry?.grade ?? "").trim() === cleanGrade)
      .map((entry) => entry.unit),
    ...(Array.isArray(extraUnits) ? extraUnits : []),
  ];

  return sortSentenceUnits(units);
}

export function getSentenceCatalogEntry(sentenceCatalog, grade, unit) {
  const cleanGrade = String(grade ?? "").trim();
  const cleanUnit = normalizeSentenceUnit(unit);

  return (
    (Array.isArray(sentenceCatalog) ? sentenceCatalog : []).find(
      (entry) =>
        String(entry?.grade ?? "").trim() === cleanGrade &&
        normalizeSentenceUnit(entry?.unit) === cleanUnit,
    ) ?? null
  );
}

export function buildSentenceBatchPlan({
  grade,
  targets = [],
  now = () => new Date().toISOString(),
  createId,
}) {
  const cleanGrade = String(grade ?? "").trim();
  const normalizedTargets = [];
  const seenUnits = new Set();

  for (const target of Array.isArray(targets) ? targets : []) {
    const unitValidation = validateSentenceUnit(target?.unit);

    if (!unitValidation.ok) {
      return {
        ok: false,
        plans: [],
        errors: [{ unit: String(target?.unit ?? ""), lineNumber: 0, error: unitValidation.error }],
        summary: null,
      };
    }

    if (seenUnits.has(unitValidation.unit)) {
      continue;
    }

    seenUnits.add(unitValidation.unit);
    normalizedTargets.push({ ...target, unit: unitValidation.unit });
  }

  if (normalizedTargets.length === 0) {
    return {
      ok: false,
      plans: [],
      errors: [{ unit: "", lineNumber: 0, error: "저장할 단원을 한 개 이상 선택해 주세요." }],
      summary: null,
    };
  }

  if (normalizedTargets.length > SENTENCE_BULK_MAX_UNITS) {
    return {
      ok: false,
      plans: [],
      errors: [
        {
          unit: "",
          lineNumber: 0,
          error: `한 번에 ${SENTENCE_BULK_MAX_UNITS}개 단원까지 저장할 수 있어요.`,
        },
      ],
      summary: null,
    };
  }

  const plans = [];
  const errors = [];
  const summary = {
    unitCount: 0,
    addedCount: 0,
    removedCount: 0,
    skippedDuplicateCount: 0,
    publishedChangeCount: 0,
    unchangedUnitCount: 0,
  };

  normalizedTargets.forEach((target) => {
    const result = planSentenceUnitSave({
      grade: cleanGrade,
      unit: target.unit,
      existingSet: target.existingSet,
      inputText: target.inputText,
      published: target.published,
      mode: target.mode,
      sourceType: "bulk",
      now,
      createId,
    });

    if (!result.ok) {
      errors.push(...result.errors);
      return;
    }

    if (!result.changed || !result.plan) {
      summary.unchangedUnitCount += 1;
      return;
    }

    plans.push(result.plan);
    summary.unitCount += 1;
    summary.addedCount += result.summary.addedCount;
    summary.removedCount += result.summary.removedCount;
    summary.skippedDuplicateCount += result.summary.skippedDuplicateCount;

    if (
      target.existingSet &&
      Boolean(target.existingSet.published) !== Boolean(target.published)
    ) {
      summary.publishedChangeCount += 1;
    }
  });

  if (errors.length > 0) {
    return { ok: false, plans: [], errors, summary: null };
  }

  return { ok: true, plans, errors: [], summary };
}
