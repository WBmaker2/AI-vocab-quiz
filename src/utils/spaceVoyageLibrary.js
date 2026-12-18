import { validateSpaceVocabulary } from "./spaceVoyage.js";

export const SPACE_GRADES = ["3", "4", "5", "6"];

export function normalizeSpaceGrade(value) {
  const clean = String(value ?? "").trim();
  return SPACE_GRADES.includes(clean) ? clean : "3";
}

export function toggleSpaceUnit(availableUnits, selectedUnits, unit) {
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

export function combineSpaceUnitSets({ units = [], vocabularySets = [] } = {}) {
  const safeUnits = Array.isArray(units) ? units : [];
  const items = [];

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
  });

  const validation = validateSpaceVocabulary(items);
  const unitSummaries = safeUnits.map((unit) => ({
    unit,
    wordCount: items.filter((item) => item.unit === unit).length,
  }));

  return {
    items,
    validation,
    unitSummaries,
  };
}
