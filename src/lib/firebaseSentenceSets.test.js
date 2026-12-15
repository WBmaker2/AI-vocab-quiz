import test from "node:test";
import assert from "node:assert/strict";
import {
  createSentenceSetId,
  prepareSentenceSetWrites,
} from "./firebaseSentenceSets.js";
import { normalizeStoredSentenceItems } from "../utils/sentenceOrder.js";

const profile = {
  teacherName: "김선생",
  schoolId: "school-1",
  schoolName: "테스트초",
};

function createPlan(overrides = {}) {
  return {
    grade: "5",
    unit: "3",
    published: true,
    sourceType: "bulk",
    items: [
      {
        id: "sentence-1",
        order: 1,
        text: "I like apples.",
        tokens: ["I", "like", "apples", "."],
        createdAt: "2026-12-15T00:00:00.000Z",
      },
    ],
    ...overrides,
  };
}

test("createSentenceSetId matches the deterministic vocabulary set id pattern", () => {
  assert.equal(createSentenceSetId("teacher-1", "5", "3"), "teacher-1__5__3");
  assert.equal(
    createSentenceSetId("teacher-1", "5", "Review 1"),
    "teacher-1__5__Review%201",
  );
});

test("prepareSentenceSetWrites creates rules-compatible payloads", () => {
  const updatedAt = { seconds: 10 };
  const writes = prepareSentenceSetWrites({
    userId: "teacher-1",
    teacherProfile: profile,
    plans: [createPlan(), createPlan({ unit: "4", published: false, sourceType: "manual" })],
    updatedAt,
  });

  assert.equal(writes.length, 2);
  assert.equal(writes[0].id, "teacher-1__5__3");
  assert.deepEqual(writes[0].data, {
    ownerUid: "teacher-1",
    schoolId: "school-1",
    schoolName: "테스트초",
    teacherName: "김선생",
    grade: "5",
    unit: "3",
    published: true,
    sourceType: "bulk",
    items: [
      {
        id: "sentence-1",
        order: 1,
        text: "I like apples.",
        tokens: ["I", "like", "apples", "."],
        createdAt: "2026-12-15T00:00:00.000Z",
      },
    ],
    updatedAt,
  });
  assert.equal(writes[1].data.sourceType, "manual");
});

test("prepareSentenceSetWrites rejects incomplete profile, empty plans, duplicates, and oversized items", () => {
  assert.throws(
    () =>
      prepareSentenceSetWrites({
        userId: "teacher-1",
        teacherProfile: { ...profile, schoolId: "" },
        plans: [createPlan()],
      }),
    /선생님 정보/,
  );
  assert.throws(
    () =>
      prepareSentenceSetWrites({
        userId: "teacher-1",
        teacherProfile: profile,
        plans: [],
      }),
    /저장할 문장 세트/,
  );
  assert.throws(
    () =>
      prepareSentenceSetWrites({
        userId: "teacher-1",
        teacherProfile: profile,
        plans: [createPlan(), createPlan()],
      }),
    /중복/,
  );
  assert.throws(
    () =>
      prepareSentenceSetWrites({
        userId: "teacher-1",
        teacherProfile: profile,
        plans: [
          createPlan({
            items: Array.from({ length: 31 }, () => createPlan().items[0]),
          }),
        ],
      }),
    /30개/,
  );
});

test("normalizeStoredSentenceItems keeps valid stored tokens and restores missing tokens", () => {
  const items = normalizeStoredSentenceItems([
    {
      id: "a",
      text: "I like apples.",
      tokens: ["I", "like", "apples", "."],
      createdAt: "created",
    },
    {
      id: "b",
      text: "Do you like apples?",
      tokens: [],
      createdAt: "created",
    },
    {
      id: "c",
      text: "No punctuation",
      tokens: [],
    },
  ]);

  assert.equal(items.length, 2);
  assert.deepEqual(items[1].tokens, ["Do", "you", "like", "apples", "?"]);
  assert.deepEqual(items.map((item) => item.order), [1, 2]);
});
