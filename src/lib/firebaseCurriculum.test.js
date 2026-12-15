import test from "node:test";
import assert from "node:assert/strict";
import { CURRICULUM } from "../constants/curriculum.js";
import { pickPublishedCurriculumSet } from "./firebaseVocabulary.js";
import { pickPublishedSentenceSet } from "./firebaseSentenceSets.js";

test("CURRICULUM defines the single YBM(최) textbook notice and publisher", () => {
  assert.equal(CURRICULUM.publisher, "와이비엠 최희경");
  assert.equal(CURRICULUM.publisherLabel, "YBM(최)");
  assert.equal(
    CURRICULUM.notice,
    "이 학습자료는 초등학교 3~6학년 영어 YBM(최) 교과서의 학습 자료입니다.",
  );
  assert.equal(CURRICULUM.scopeId, "ybm-choi-curriculum");
});

test("pickPublishedCurriculumSet ignores unpublished sets and prefers the latest updated set", () => {
  const picked = pickPublishedCurriculumSet([
    {
      id: "old",
      data: { published: true, updatedAt: 100, items: [{ word: "apple" }] },
    },
    {
      id: "unpublished-newer",
      data: { published: false, updatedAt: 500, items: [{ word: "banana" }] },
    },
    {
      id: "latest",
      data: {
        published: true,
        updatedAt: 300,
        items: [{ word: "apple" }, { word: "banana" }],
      },
    },
  ]);

  assert.equal(picked.id, "latest");
  assert.equal(pickPublishedCurriculumSet([]), null);
});

test("pickPublishedCurriculumSet breaks timestamp ties by item count and id", () => {
  const byItems = pickPublishedCurriculumSet([
    { id: "a", data: { published: true, updatedAt: 100, items: [{ word: "a" }] } },
    {
      id: "b",
      data: {
        published: true,
        updatedAt: 100,
        items: [{ word: "a" }, { word: "b" }],
      },
    },
  ]);
  assert.equal(byItems.id, "b");

  const byId = pickPublishedCurriculumSet([
    { id: "b", data: { published: true, updatedAt: 100, items: [] } },
    { id: "a", data: { published: true, updatedAt: 100, items: [] } },
  ]);
  assert.equal(byId.id, "a");
});

test("pickPublishedSentenceSet uses the same latest-published selection rules", () => {
  const picked = pickPublishedSentenceSet([
    { id: "old", data: { published: true, updatedAt: 10, items: [] } },
    { id: "draft", data: { published: false, updatedAt: 90, items: [] } },
    {
      id: "current",
      data: {
        published: true,
        updatedAt: { toMillis: () => 50 },
        items: [{ text: "I like apples." }],
      },
    },
  ]);

  assert.equal(picked.id, "current");
});
