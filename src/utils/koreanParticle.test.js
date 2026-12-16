import test from "node:test";
import assert from "node:assert/strict";
import {
  hasFinalConsonant,
  objectParticle,
  pastCopula,
  topicParticle,
} from "./koreanParticle.js";

test("hasFinalConsonant detects Korean batchim", () => {
  assert.equal(hasFinalConsonant("안녕"), true);
  assert.equal(hasFinalConsonant("이름"), true);
  assert.equal(hasFinalConsonant("멋진"), true);
  assert.equal(hasFinalConsonant("너 / 당신"), true);
  assert.equal(hasFinalConsonant("모두"), false);
  assert.equal(hasFinalConsonant("잘 가"), false);
  assert.equal(hasFinalConsonant("감사하다"), false);
  assert.equal(hasFinalConsonant("~이다"), false);
});

test("particles follow the final consonant of the last word", () => {
  assert.equal(`"안녕"${topicParticle("안녕")}`, '"안녕"은');
  assert.equal(`"이름"${topicParticle("이름")}`, '"이름"은');
  assert.equal(`"멋진"${topicParticle("멋진")}`, '"멋진"은');
  assert.equal(`"잘 가"${topicParticle("잘 가")}`, '"잘 가"는');
  assert.equal(`"모두"${topicParticle("모두")}`, '"모두"는');
  assert.equal(`"너 / 당신"${topicParticle("너 / 당신")}`, '"너 / 당신"은');
});

test("object particles and past copula follow the final consonant", () => {
  assert.equal(`"안녕"${objectParticle("안녕")}`, '"안녕"을');
  assert.equal(`"이름"${objectParticle("이름")}`, '"이름"을');
  assert.equal(`"너 / 당신"${objectParticle("너 / 당신")}`, '"너 / 당신"을');
  assert.equal(`"모두"${objectParticle("모두")}`, '"모두"를');
  assert.equal(`"~이다"${objectParticle("~이다")}`, '"~이다"를');

  assert.equal(`"이름"${pastCopula("이름")}`, '"이름"이었어요');
  assert.equal(`"멋진"${pastCopula("멋진")}`, '"멋진"이었어요');
  assert.equal(`"안녕"${pastCopula("안녕")}`, '"안녕"이었어요');
  assert.equal(`"모두"${pastCopula("모두")}`, '"모두"였어요');
  assert.equal(`"잘 가"${pastCopula("잘 가")}`, '"잘 가"였어요');
});
