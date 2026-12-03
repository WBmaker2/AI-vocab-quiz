import test from "node:test";
import assert from "node:assert/strict";
import { getWordEmoji } from "./wordEmoji.js";

test("returns emoji for known beginner words", () => {
  assert.equal(getWordEmoji("apple"), "🍎");
  assert.equal(getWordEmoji("Pants"), "👖");
  assert.equal(getWordEmoji("T-shirt"), "👕");
  assert.equal(getWordEmoji("ice cream"), "🍦");
  assert.equal(getWordEmoji("police officer"), "👮");
});

test("resolves plural forms to the singular emoji", () => {
  assert.equal(getWordEmoji("t-shirts"), "👕");
  assert.equal(getWordEmoji("apples"), "🍎");
  assert.equal(getWordEmoji("strawberries"), "🍓");
  assert.equal(getWordEmoji("leaves"), "🍂");
  assert.equal(getWordEmoji("glasses"), "👓");
});

test("resolves verb and adjective forms to the base emoji", () => {
  assert.equal(getWordEmoji("running"), "🏃");
  assert.equal(getWordEmoji("dancing"), "💃");
  assert.equal(getWordEmoji("writing"), "✍️");
  assert.equal(getWordEmoji("happier"), "😊");
  assert.equal(getWordEmoji("cutest"), "🥰");
  assert.equal(getWordEmoji("carefully"), "⚠️");
});

test("falls back to a known word inside a longer phrase", () => {
  assert.equal(getWordEmoji("a red apple"), "🍎");
});

test("returns empty string for unknown or blank words", () => {
  assert.equal(getWordEmoji("photosynthesis"), "");
  assert.equal(getWordEmoji(""), "");
  assert.equal(getWordEmoji(null), "");
});
