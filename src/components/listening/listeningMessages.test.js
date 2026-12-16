import test from "node:test";
import assert from "node:assert/strict";
import { getFeedbackMessage } from "./listeningMessages.js";

test("listening incorrect feedback uses the right topic particle", () => {
  const question = { word: "everyone", meaning: "모두" };

  assert.equal(
    getFeedbackMessage(question, "이름", "incorrect"),
    '"이름"은 오답입니다. 정답은 "모두"입니다.',
  );
  assert.equal(
    getFeedbackMessage(question, "안녕", "incorrect"),
    '"안녕"은 오답입니다. 정답은 "모두"입니다.',
  );
  assert.equal(
    getFeedbackMessage(question, "잘 가", "incorrect"),
    '"잘 가"는 오답입니다. 정답은 "모두"입니다.',
  );
});

test("listening correct feedback keeps the existing wording", () => {
  assert.equal(
    getFeedbackMessage({ word: "hi", meaning: "안녕" }, "안녕", "correct"),
    '정답입니다. "hi"의 뜻은 "안녕"입니다.',
  );
});
