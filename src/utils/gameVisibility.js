export const GAME_VISIBILITY_GRADES = ["3", "4", "5", "6"];
export const GAME_VISIBILITY_GAME_IDS = ["spaceVoyage", "marble"];

export const DEFAULT_GAME_VISIBILITY = Object.freeze({
  spaceVoyage: true,
  marble: true,
});

export const GAME_VISIBILITY_META = Object.freeze({
  spaceVoyage: {
    label: "영단어 우주 여행",
    buttonLabel: "우주 여행",
    description: "우주선을 위아래로 움직여 뜻에 맞는 단어 포드를 찾아요.",
  },
  marble: {
    label: "영단어 마블",
    buttonLabel: "영단어 마블",
    description: "주사위를 굴려 단어 땅을 사고 영어 문제를 풀어요.",
  },
});

export function normalizeGameVisibility(value) {
  return {
    spaceVoyage: typeof value?.spaceVoyage === "boolean" ? value.spaceVoyage : true,
    marble: typeof value?.marble === "boolean" ? value.marble : true,
  };
}

export function createDefaultGameVisibilityMap() {
  return Object.fromEntries(
    GAME_VISIBILITY_GRADES.map((grade) => [
      grade,
      { ...DEFAULT_GAME_VISIBILITY },
    ]),
  );
}

export function cloneGameVisibilityMap(source) {
  const normalized = normalizeGameVisibilityMap(source);

  return Object.fromEntries(
    GAME_VISIBILITY_GRADES.map((grade) => [grade, { ...normalized[grade] }]),
  );
}

export function normalizeGameVisibilityMap(source) {
  return Object.fromEntries(
    GAME_VISIBILITY_GRADES.map((grade) => [
      grade,
      normalizeGameVisibility(source?.[grade]),
    ]),
  );
}

export function isGameVisibilityDirty(saved, draft, grade) {
  const savedEntry = normalizeGameVisibility(saved?.[grade]);
  const draftEntry = normalizeGameVisibility(draft?.[grade]);

  return (
    savedEntry.spaceVoyage !== draftEntry.spaceVoyage ||
    savedEntry.marble !== draftEntry.marble
  );
}

export function getDirtyGameVisibilityGrades(saved, draft) {
  return GAME_VISIBILITY_GRADES.filter((grade) =>
    isGameVisibilityDirty(saved, draft, grade),
  );
}

export function countVisibleGames(visibility) {
  const normalized = normalizeGameVisibility(visibility);
  return GAME_VISIBILITY_GAME_IDS.filter((gameId) => normalized[gameId]).length;
}
