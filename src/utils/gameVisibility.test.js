import test from "node:test";
import assert from "node:assert/strict";
import {
  cloneGameVisibilityMap,
  countVisibleGames,
  createDefaultGameVisibilityMap,
  getDirtyGameVisibilityGrades,
  GAME_VISIBILITY_GRADES,
  isGameVisibilityDirty,
  normalizeGameVisibility,
  normalizeGameVisibilityMap,
} from "./gameVisibility.js";

test("게임 버튼 설정은 저장값이 없으면 두 게임 모두 보여 주는 기본값을 쓴다", () => {
  assert.deepEqual(normalizeGameVisibility(undefined), {
    spaceVoyage: true,
    marble: true,
  });
  assert.deepEqual(normalizeGameVisibility({ spaceVoyage: false }), {
    spaceVoyage: false,
    marble: true,
  });
  assert.deepEqual(
    normalizeGameVisibility({ spaceVoyage: "false", marble: 0 }),
    {
      spaceVoyage: true,
      marble: true,
    },
  );
  assert.deepEqual(createDefaultGameVisibilityMap(), {
    "3": { spaceVoyage: true, marble: true },
    "4": { spaceVoyage: true, marble: true },
    "5": { spaceVoyage: true, marble: true },
    "6": { spaceVoyage: true, marble: true },
  });
});

test("학년별 설정은 3~6학년만 만들고 빠진 학년은 기본값으로 채운다", () => {
  const normalized = normalizeGameVisibilityMap({
    "3": { spaceVoyage: false, marble: true },
    "5": { spaceVoyage: true, marble: false },
    "9": { spaceVoyage: false, marble: false },
  });

  assert.deepEqual(Object.keys(normalized), GAME_VISIBILITY_GRADES);
  assert.deepEqual(normalized["3"], { spaceVoyage: false, marble: true });
  assert.deepEqual(normalized["5"], { spaceVoyage: true, marble: false });
  assert.deepEqual(normalized["6"], { spaceVoyage: true, marble: true });
});

test("저장된 설정과 바뀐 설정을 학년별로 비교한다", () => {
  const saved = createDefaultGameVisibilityMap();
  const draft = cloneGameVisibilityMap(saved);

  assert.deepEqual(getDirtyGameVisibilityGrades(saved, draft), []);
  assert.equal(isGameVisibilityDirty(saved, draft, "3"), false);

  draft["4"].spaceVoyage = false;
  draft["6"].marble = false;
  draft["6"].spaceVoyage = false;

  assert.deepEqual(getDirtyGameVisibilityGrades(saved, draft), ["4", "6"]);
  assert.equal(isGameVisibilityDirty(saved, draft, "3"), false);
  assert.equal(isGameVisibilityDirty(saved, draft, "4"), true);
  assert.equal(isGameVisibilityDirty(saved, draft, "6"), true);
});

test("보이는 게임 버튼 수를 센다", () => {
  assert.equal(countVisibleGames({ spaceVoyage: true, marble: true }), 2);
  assert.equal(countVisibleGames({ spaceVoyage: false, marble: true }), 1);
  assert.equal(countVisibleGames({ spaceVoyage: true, marble: false }), 1);
  assert.equal(countVisibleGames({ spaceVoyage: false, marble: false }), 0);
});
