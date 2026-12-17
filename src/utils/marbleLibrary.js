import { validateMarbleVocabulary } from "./marbleQuestions.js";

const MARBLE_GRADES = ["3", "4", "5", "6"];

export function normalizeMarbleGrade(value) {
  const clean = String(value ?? "").trim();
  return MARBLE_GRADES.includes(clean) ? clean : "3";
}

export function toggleMarbleUnit(availableUnits, selectedUnits, unit) {
  const order = Array.isArray(availableUnits) ? availableUnits : [];

  if (!order.includes(unit)) {
    return Array.isArray(selectedUnits) ? [...selectedUnits] : [];
  }

  const current = new Set(Array.isArray(selectedUnits) ? selectedUnits : []);

  if (current.has(unit)) {
    current.delete(unit);
  } else {
    current.add(unit);
  }

  return order.filter((entry) => current.has(entry));
}

function getSentenceItems(sentenceSet) {
  if (Array.isArray(sentenceSet)) {
    return sentenceSet;
  }

  return Array.isArray(sentenceSet?.items) ? sentenceSet.items : [];
}

export function combineMarbleUnitSets({
  units = [],
  vocabularySets = [],
  sentenceSets = [],
} = {}) {
  const safeUnits = Array.isArray(units) ? units : [];
  const items = [];
  const sentences = [];

  safeUnits.forEach((unit, unitIndex) => {
    const rawVocabulary = Array.isArray(vocabularySets[unitIndex])
      ? vocabularySets[unitIndex]
      : [];

    rawVocabulary.forEach((rawItem, itemIndex) => {
      const word = String(rawItem?.word ?? "").trim();
      const meaning = String(rawItem?.meaning ?? "").trim();

      if (!word || !meaning) {
        return;
      }

      items.push({
        ...rawItem,
        id: String(rawItem?.id ?? `${unit}-${itemIndex + 1}`),
        word,
        meaning,
        exampleSentence: String(rawItem?.exampleSentence ?? "").trim(),
        unit,
      });
    });

    getSentenceItems(sentenceSets[unitIndex]).forEach((rawSentence, index) => {
      const text = String(rawSentence?.text ?? "").trim();

      if (!text) {
        return;
      }

      sentences.push({
        ...rawSentence,
        id: String(rawSentence?.id ?? `${unit}-sentence-${index + 1}`),
        text,
        unit,
      });
    });
  });

  const validation = validateMarbleVocabulary(items);
  const unitSummaries = safeUnits.map((unit) => ({
    unit,
    wordCount: items.filter((item) => item.unit === unit).length,
    sentenceCount: sentences.filter((sentence) => sentence.unit === unit).length,
  }));

  return {
    items,
    sentences,
    validation,
    unitSummaries,
  };
}
