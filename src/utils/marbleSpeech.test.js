import test from "node:test";
import assert from "node:assert/strict";
import {
  getMarbleChoiceAutoSpeech,
  getMarbleEnglishExpression,
  getMarbleQuestionAutoSpeech,
  getMarbleTurnAnnouncementText,
  playMarbleSpeech,
} from "./marbleSpeech.js";

test("영어 단어를 제시하는 문제는 문제가 열릴 때 영어 단어를 자동으로 읽는다", () => {
  const question = {
    type: "en-to-ko",
    prompt: "worried",
    word: "worried",
    meaning: "걱정하는",
    options: ["슬픈", "왜", "걱정하는", "중학교"],
  };

  assert.equal(getMarbleQuestionAutoSpeech(question), "worried");
  assert.equal(getMarbleEnglishExpression(question), "worried");
  assert.equal(getMarbleChoiceAutoSpeech(question, 2), "");
});

test("한국어 뜻 문제는 고른 영어 버튼의 단어를 자동으로 읽는다", () => {
  const question = {
    type: "ko-to-en",
    prompt: "왜",
    word: "why",
    meaning: "왜",
    options: ["miss", "why", "feel", "tired"],
  };

  assert.equal(getMarbleQuestionAutoSpeech(question), "");
  assert.equal(getMarbleChoiceAutoSpeech(question, 1), "why");
  assert.equal(getMarbleChoiceAutoSpeech(question, 0), "miss");
  assert.equal(getMarbleChoiceAutoSpeech(question, 99), "");
  assert.equal(getMarbleEnglishExpression(question), "why");
});

test("읽기 문제는 문제가 열릴 때 자동으로 읽지 않고 결과 화면에서만 영어 표현을 읽는다", () => {
  const sentenceQuestion = {
    type: "reading",
    mode: "sentence",
    prompt: "I like apples.",
    targetText: "I like apples.",
    word: "",
    meaning: "",
  };
  const wordQuestion = {
    type: "reading",
    mode: "word",
    prompt: "banana",
    targetText: "banana",
    word: "banana",
    meaning: "바나나",
  };

  assert.equal(getMarbleQuestionAutoSpeech(sentenceQuestion), "");
  assert.equal(getMarbleChoiceAutoSpeech(sentenceQuestion, 0), "");
  assert.equal(getMarbleEnglishExpression(sentenceQuestion), "I like apples.");
  assert.equal(getMarbleEnglishExpression(wordQuestion), "banana");
});

test("차례가 바뀌면 학생 번호를 영어로 읽어 준다", () => {
  assert.equal(getMarbleTurnAnnouncementText(0), "Student one's turn.");
  assert.equal(getMarbleTurnAnnouncementText(1), "Student two's turn.");
  assert.equal(getMarbleTurnAnnouncementText(2), "Student three's turn.");
  assert.equal(getMarbleTurnAnnouncementText(3), "Student four's turn.");
  assert.equal(getMarbleTurnAnnouncementText(4), "Student 5's turn.");
});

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
