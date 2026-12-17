import test from "node:test";
import assert from "node:assert/strict";
import { playMarbleSpeech } from "./marbleSpeech.js";

test("TTS는 영어 문장을 읽고 speakAsync가 있으면 그것을 사용한다", async () => {
  const calls = [];

  const spoken = await playMarbleSpeech(
    {
      warmup() {},
      async speakAsync(text, options) {
        calls.push({ text, options });
        return "ended";
      },
    },
    "I like apples.",
    { rate: 0.8 },
  );

  assert.equal(spoken, true);
  assert.deepEqual(calls, [
    { text: "I like apples.", options: { lang: "en-US", rate: 0.8 } },
  ]);
});

test("speakAsync가 없으면 speak를 사용하고 빈 문장은 읽지 않는다", async () => {
  const calls = [];
  const speech = {
    speak(text, options) {
      calls.push({ text, options });
      return true;
    },
  };

  assert.equal(await playMarbleSpeech(speech, "apple"), true);
  assert.equal(await playMarbleSpeech(speech, "   "), false);
  assert.equal(await playMarbleSpeech(null, "apple"), false);
  assert.deepEqual(calls, [
    { text: "apple", options: { lang: "en-US", rate: 0.86 } },
  ]);
});

test(
  "TTS가 끝나지 않으면 제한 시간 뒤 false를 돌려주고 재생을 취소한다",
  { timeout: 500 },
  async () => {
    let cancelled = false;
    const hanging = {
      speakAsync: () => new Promise(() => {}),
      cancel() {
        cancelled = true;
      },
    };

    const result = await playMarbleSpeech(hanging, "I like apples.", {
      timeoutMs: 30,
    });

    assert.equal(result, false);
    assert.equal(cancelled, true);
  },
);

test("TTS 재생에 실패하면 false를 돌려주고 예외를 밖으로 던지지 않는다", async () => {
  const rejected = {
    async speakAsync() {
      throw new Error("tts-blocked");
    },
  };
  const broken = {
    speak() {
      throw new Error("tts-broken");
    },
  };

  assert.equal(await playMarbleSpeech(rejected, "apple"), false);
  assert.equal(await playMarbleSpeech(broken, "apple"), false);
});
