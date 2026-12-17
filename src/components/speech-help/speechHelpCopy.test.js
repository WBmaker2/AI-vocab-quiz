import test from "node:test";
import assert from "node:assert/strict";
import {
  getPackButtonLabel,
  getPackMessage,
  getPackStatusClass,
  getPackSummary,
  getPackTone,
} from "./speechHelpCopy.js";

test("explains each on-device pack status before and after download", () => {
  assert.match(getPackMessage("idle"), /내려받/);
  assert.match(getPackMessage("available"), /이미 준비/);
  assert.match(getPackMessage("installed"), /다 받았습니다/);
  assert.match(getPackMessage("unavailable"), /Chrome·Edge/);
  assert.match(getPackMessage("unsupported"), /Chrome 또는 Edge/);
  assert.match(getPackMessage("failed"), /다시 시도/);

  assert.equal(getPackSummary("available"), "인터넷이 불안정해도 말하기 인식 가능");
  assert.equal(getPackSummary("installed"), "인터넷이 불안정해도 말하기 인식 가능");
  assert.equal(getPackSummary("downloadable"), "한 번만 내려받으면 됩니다");
});

test("keeps pack button labels and tones aligned with the download flow", () => {
  assert.equal(getPackButtonLabel("idle"), "영어 음성 인식 팩 다운로드");
  assert.equal(getPackButtonLabel("checking"), "음성 인식 팩 확인 중...");
  assert.equal(getPackButtonLabel("available"), "영어 음성 인식 팩 준비 완료");
  assert.equal(getPackButtonLabel("installed"), "영어 음성 인식 팩 준비 완료");
  assert.equal(getPackButtonLabel("unavailable"), "영어 음성 인식 팩 다시 확인");
  assert.equal(
    getPackButtonLabel("unsupported"),
    "이 브라우저에서는 지원하지 않음",
  );

  assert.equal(getPackTone("installed"), "success");
  assert.equal(getPackTone("unsupported"), "warning");
  assert.equal(getPackTone("checking"), "info");
  assert.equal(getPackStatusClass("available"), "is-ok");
  assert.equal(getPackStatusClass("downloadable"), "is-warn");
  assert.equal(getPackStatusClass("idle"), "");
});
