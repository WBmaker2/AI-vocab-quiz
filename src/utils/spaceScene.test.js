import test from "node:test";
import assert from "node:assert/strict";
import {
  createSpaceScene,
  getSpaceSceneLaneY,
  resizeSpaceScene,
  startSpaceWave,
  stepSpaceScene,
} from "./spaceScene.js";

const REVERSE_QUESTION = {
  id: "q-look",
  type: "en-to-ko",
  prompt: "look",
  promptLabel: "이 영어 단어의 뜻을 찾아라!",
  options: [
    {
      id: "opt-look",
      text: "보다",
      lang: "ko",
      correct: true,
      word: "look",
      meaning: "보다",
    },
    {
      id: "opt-here",
      text: "여기",
      lang: "ko",
      correct: false,
      word: "here",
      meaning: "여기",
    },
    {
      id: "opt-apple",
      text: "사과",
      lang: "ko",
      correct: false,
      word: "apple",
      meaning: "사과",
    },
  ],
};

test("별은 단어 포드보다 먼저 우주선에 닿아 정답을 맞히기 전에 모을 수 있다", () => {
  for (const { width, height, speed } of [
    { width: 376, height: 396, speed: 120 },
    { width: 1000, height: 500, speed: 200 },
  ]) {
    const scene = createSpaceScene({ reducedMotion: true });

    resizeSpaceScene(scene, width, height, 1);
    startSpaceWave(scene, REVERSE_QUESTION, {
      ctx: null,
      speed,
      rng: () => 0.999,
    });

    const pods = scene.objects.filter((object) => object.kind === "pod");
    const stars = scene.objects.filter((object) => object.kind === "star");

    assert.equal(pods.length, 3, `${width}px: three word pods`);
    assert.equal(stars.length, 1, `${width}px: one star in this deterministic wave`);
    const correctPod = pods.find((pod) => pod.correct);
    assert.equal(correctPod.lane, 0);
    assert.equal(stars[0].lane, 0);

    // Both objects share the ship's lane, so whichever arrives first hits.
    scene.ship.targetLane = 0;
    scene.ship.y = getSpaceSceneLaneY(scene, 0);
    const events = [];

    for (let frame = 0; frame < 3000 && !scene.waveResolved; frame += 1) {
      stepSpaceScene(scene, 0.016, {
        active: true,
        onStarContact: () => {
          events.push("star");
          return { points: 20 };
        },
        onPodContact: () => {
          events.push("pod");
          return { outcome: "correct", points: 100, firstTry: true };
        },
        onWaveMissed: () => {
          events.push("miss");
        },
      });
    }

    assert.deepEqual(events.slice(0, 2), ["star", "pod"], `${width}px: ${events.join(" → ")}`);
  }
});

test("단어 포드 세 개는 서로 다른 항로에 나타나고 별은 1~2개다", () => {
  const scene = createSpaceScene({ reducedMotion: true });
  resizeSpaceScene(scene, 960, 480, 1);
  const rngValues = [0.1, 0.9, 0.2, 0.8, 0.3, 0.7, 0.4, 0.6, 0.5];
  let index = 0;
  const rng = () => rngValues[index++ % rngValues.length];

  startSpaceWave(scene, REVERSE_QUESTION, { ctx: null, speed: 180, rng });

  const pods = scene.objects.filter((object) => object.kind === "pod");
  const stars = scene.objects.filter((object) => object.kind === "star");

  assert.deepEqual(
    pods.map((pod) => pod.lane).sort(),
    [0, 1, 2],
  );
  assert.ok(stars.length >= 1 && stars.length <= 2);
  assert.ok(stars.every((star) => star.x < Math.min(...pods.map((pod) => pod.x))));
});
