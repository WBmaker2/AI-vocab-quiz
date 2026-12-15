import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSentenceBatchPlan,
  getKnownSentenceUnits,
  mergeSentenceEntries,
  normalizeSentenceUnit,
  planSentenceUnitSave,
} from "./sentenceSetManager.js";

function createIdFactory(prefix = "id") {
  let count = 0;
  return () => {
    count += 1;
    return `${prefix}-${count}`;
  };
}

const NOW = "2026-12-15T00:00:00.000Z";

test("normalizeSentenceUnit trims and removes a trailing 단원 suffix", () => {
  assert.equal(normalizeSentenceUnit("  3단원 "), "3");
  assert.equal(normalizeSentenceUnit("Review  Unit"), "Review Unit");
  assert.equal(normalizeSentenceUnit("단원"), "");
});

test("mergeSentenceEntries appends new sentences and skips duplicates", () => {
  const existingItems = [
    {
      id: "old-1",
      order: 1,
      text: "I like apples.",
      tokens: ["I", "like", "apples", "."],
      createdAt: NOW,
    },
  ];
  const entries = [
    { text: "I like apples.", tokens: ["I", "like", "apples", "."] },
    { text: "You like apples.", tokens: ["You", "like", "apples", "."] },
    { text: "you like apples.", tokens: ["you", "like", "apples", "."] },
  ];

  const result = mergeSentenceEntries({
    existingItems,
    entries,
    mode: "append",
    now: () => NOW,
    createId: createIdFactory(),
  });

  assert.equal(result.items.length, 2);
  assert.equal(result.addedCount, 1);
  assert.equal(result.skippedDuplicateCount, 2);
  assert.equal(result.items[0].id, "old-1");
});

test("mergeSentenceEntries replaces all existing items and preserves input order", () => {
  const existingItems = [
    {
      id: "old-1",
      order: 1,
      text: "I like apples.",
      tokens: ["I", "like", "apples", "."],
      createdAt: NOW,
    },
  ];
  const entries = [
    { text: "Good morning.", tokens: ["Good", "morning", "."] },
    { text: "I like apples.", tokens: ["I", "like", "apples", "."] },
  ];

  const result = mergeSentenceEntries({
    existingItems,
    entries,
    mode: "replace",
    now: () => NOW,
    createId: createIdFactory("new"),
  });

  assert.deepEqual(
    result.items.map((item) => item.text),
    ["Good morning.", "I like apples."],
  );
  assert.equal(result.items[0].id, "new-1");
  assert.equal(result.addedCount, 2);
});

test("planSentenceUnitSave blocks invalid lines and reports the line number", () => {
  const result = planSentenceUnitSave({
    grade: "5",
    unit: "3단원",
    existingSet: null,
    inputText: "I get up at seven.\nI brush my teeth",
    published: false,
    mode: "append",
    now: () => NOW,
    createId: createIdFactory(),
  });

  assert.equal(result.ok, false);
  assert.equal(result.errors[0].lineNumber, 2);
  assert.match(result.errors[0].error, /마침표/);
});

test("planSentenceUnitSave saves publish-only changes for an existing set", () => {
  const existingSet = {
    published: false,
    items: [
      {
        id: "old-1",
        order: 1,
        text: "I like apples.",
        tokens: ["I", "like", "apples", "."],
        createdAt: NOW,
      },
    ],
  };

  const result = planSentenceUnitSave({
    grade: "5",
    unit: "3",
    existingSet,
    inputText: "",
    published: true,
    mode: "append",
    now: () => NOW,
    createId: createIdFactory(),
  });

  assert.equal(result.ok, true);
  assert.equal(result.changed, true);
  assert.equal(result.plan.published, true);
  assert.equal(result.plan.items.length, 1);
  assert.deepEqual(result.plan.items, [
    {
      id: "old-1",
      order: 1,
      text: "I like apples.",
      tokens: ["I", "like", "apples", "."],
      createdAt: NOW,
    },
  ]);
});

test("planSentenceUnitSave replace mode never deletes with empty input", () => {
  const existingSet = {
    published: true,
    items: [
      {
        id: "old-1",
        order: 1,
        text: "I like apples.",
        tokens: ["I", "like", "apples", "."],
        createdAt: NOW,
      },
    ],
  };

  const result = planSentenceUnitSave({
    grade: "5",
    unit: "3",
    existingSet,
    inputText: "   ",
    published: true,
    mode: "replace",
    now: () => NOW,
    createId: createIdFactory(),
  });

  assert.equal(result.ok, true);
  assert.equal(result.changed, false);
  assert.equal(result.plan, null);
  assert.equal(result.summary.nextCount, 1);
});

test("planSentenceUnitSave rejects more than 30 sentences in a unit", () => {
  const existingItems = Array.from({ length: 30 }, (_, index) => ({
    id: `old-${index + 1}`,
    order: index + 1,
    text: `Sentence number ${index + 1}.`,
    tokens: ["Sentence", "number", String(index + 1), "."],
    createdAt: NOW,
  }));

  const result = planSentenceUnitSave({
    grade: "5",
    unit: "3",
    existingSet: { published: true, items: existingItems },
    inputText: "One more sentence.",
    published: true,
    mode: "append",
    now: () => NOW,
    createId: createIdFactory(),
  });

  assert.equal(result.ok, false);
  assert.match(result.errors[0].error, /30개/);
});

test("buildSentenceBatchPlan returns changed plans only and aggregates summary", () => {
  const existingSet = {
    published: false,
    items: [
      {
        id: "old-1",
        order: 1,
        text: "I like apples.",
        tokens: ["I", "like", "apples", "."],
        createdAt: NOW,
      },
    ],
  };

  const result = buildSentenceBatchPlan({
    grade: "5",
    targets: [
      {
        unit: "1",
        existingSet,
        inputText: "I like apples.\nYou like apples.",
        published: true,
        mode: "append",
      },
      {
        unit: "2",
        existingSet: existingSet,
        inputText: "",
        published: false,
        mode: "replace",
      },
      {
        unit: "4",
        existingSet: null,
        inputText: "Good morning.\nGood night.",
        published: false,
        mode: "append",
      },
    ],
    now: () => NOW,
    createId: createIdFactory(),
  });

  assert.equal(result.ok, true);
  assert.deepEqual(
    result.plans.map((plan) => plan.unit),
    ["1", "4"],
  );
  assert.equal(result.summary.unitCount, 2);
  assert.equal(result.summary.addedCount, 3);
  assert.equal(result.summary.publishedChangeCount, 1);
  assert.equal(result.summary.unchangedUnitCount, 1);
  assert.equal(result.plans.every((plan) => plan.sourceType === "bulk"), true);
});

test("buildSentenceBatchPlan rejects the whole batch when one unit has an invalid line", () => {
  const result = buildSentenceBatchPlan({
    grade: "5",
    targets: [
      { unit: "1", existingSet: null, inputText: "Good morning.", published: false, mode: "append" },
      { unit: "2", existingSet: null, inputText: "No punctuation", published: false, mode: "append" },
    ],
    now: () => NOW,
    createId: createIdFactory(),
  });

  assert.equal(result.ok, false);
  assert.equal(result.plans.length, 0);
  assert.equal(result.errors[0].unit, "2");
});

test("getKnownSentenceUnits builds a sorted union for the selected grade", () => {
  assert.deepEqual(
    getKnownSentenceUnits({
      grade: "5",
      vocabularyUnits: ["3", "1"],
      sentenceSets: [
        { grade: "5", unit: "2" },
        { grade: "4", unit: "9" },
      ],
      extraUnits: ["3", "Review"],
    }),
    ["1", "2", "3", "Review"],
  );
});
