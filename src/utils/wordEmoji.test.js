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

test("uses the Korean meaning to disambiguate words with several senses", () => {
  assert.equal(getWordEmoji("bat", "야구 방망이"), "🏏");
  assert.equal(getWordEmoji("bat", "박쥐"), "🦇");
  assert.equal(getWordEmoji("bat"), "🦇");

  assert.equal(getWordEmoji("fly", "날다"), "🕊️");
  assert.equal(getWordEmoji("fly", "파리"), "🪰");

  assert.equal(getWordEmoji("orange", "주황"), "🟠");
  assert.equal(getWordEmoji("orange", "오렌지"), "🍊");

  assert.equal(getWordEmoji("cold", "감기"), "🤧");
  assert.equal(getWordEmoji("cold", "추운"), "🥶");

  assert.equal(getWordEmoji("hot", "매운"), "🌶️");
  assert.equal(getWordEmoji("hot", "더운"), "🔥");

  assert.equal(getWordEmoji("cook", "요리사"), "🧑‍🍳");
  assert.equal(getWordEmoji("cook", "요리하다"), "🍳");

  assert.equal(getWordEmoji("letter", "글자, 문자"), "🔤");
  assert.equal(getWordEmoji("letter", "편지"), "✉️");

  assert.equal(getWordEmoji("last", "지난"), "⏪");
  assert.equal(getWordEmoji("last", "마지막"), "🏁");

  assert.equal(getWordEmoji("take", "사다"), "🛒");
  assert.equal(getWordEmoji("take", "가져가다, 받다"), "✋");

  assert.equal(getWordEmoji("took", "(사진 등을) 찍었다 (take 찍다, 얻다)"), "📷");
  assert.equal(getWordEmoji("watch"), "⌚");
});

test("applies meaning rules to plural and verb forms too", () => {
  assert.equal(getWordEmoji("bats", "야구 방망이"), "🏏");
  assert.equal(getWordEmoji("watching", "TV를 보고 있다"), "👀");
  assert.equal(getWordEmoji("cooking", "요리사"), "🧑‍🍳");
  assert.equal(getWordEmoji("May", "5월"), "📅");
  assert.equal(getWordEmoji("may", "~할지도 모른다"), "🤔");
});

test("uses phrase-level pictures instead of a misleading single word", () => {
  assert.equal(getWordEmoji("watch TV", "TV를 보다"), "📺");
  assert.equal(getWordEmoji("not bad", "나쁘지 않은"), "👌");
  assert.equal(getWordEmoji("take a bath", "목욕하다"), "🛁");
  assert.equal(getWordEmoji("take a picture", "사진을 찍다"), "📷");
  assert.equal(getWordEmoji("draw a picture", "그림을 그리다"), "🎨");
  assert.equal(getWordEmoji("clean the park", "공원을 청소하다"), "🧹");
  assert.equal(getWordEmoji("fly a drone", "드론을 날리다"), "🚁");
  assert.equal(getWordEmoji("baseball park", "야구장"), "🏟️");
  assert.equal(getWordEmoji("look like", "~처럼 보이다"), "👀");
  assert.equal(getWordEmoji("go straight", "직진하다"), "⬆️");
  assert.equal(getWordEmoji("soccer player", "축구 선수"), "⚽");
  assert.equal(getWordEmoji("see a soccer game", "축구 경기를 보다"), "⚽");
  assert.equal(getWordEmoji("use less plastic", "플라스틱을 덜 사용하다"), "♻️");
  assert.equal(getWordEmoji("space station", "우주 정거장"), "🛰️");
  assert.equal(getWordEmoji("sleeping bag", "침낭"), "🛌");
  assert.equal(getWordEmoji("runny nose", "콧물"), "🤧");
  assert.equal(getWordEmoji("bus stop", "버스 정류장"), "🚏");
});

test("covers curriculum words that did not have a picture before", () => {
  const words = [
    "album", "am", "April", "ate", "August", "Australia", "beefsteak", "block",
    "bought", "Brazil", "broke", "built", "can", "Canada", "clothes",
    "congratulation", "cost", "curly", "December", "drew", "drone", "during",
    "everyone", "February", "festival", "fever", "fifty", "floor", "forty",
    "France", "from", "glove", "hairdryer", "hairpin", "headache", "in",
    "January", "job", "July", "June", "Kenya", "Korea", "live", "made",
    "March", "May", "medicine", "met", "mine", "miss", "November", "o'clock",
    "October", "on", "once", "pianist", "place", "plan", "pocket", "pot",
    "rode", "rope", "sale", "save", "saw", "September", "shoe", "show",
    "sixth", "size", "slide", "sport", "straight", "subject", "swam", "than",
    "thank", "that", "thirty", "this", "thousand", "took", "toothache",
    "traditional", "twenty", "twice", "under", "Vietnam", "want", "went",
    "what", "where", "why", "will", "wrote",
  ];

  for (const word of words) {
    assert.ok(getWordEmoji(word), `${word} should resolve to an emoji`);
  }

  assert.equal(getWordEmoji("Korea"), "🇰🇷");
  assert.equal(getWordEmoji("Australia"), "🇦🇺");
  assert.equal(getWordEmoji("glove"), "🧤");
  assert.equal(getWordEmoji("shoe"), "👟");
  assert.equal(getWordEmoji("pianist"), "🎹");
  assert.equal(getWordEmoji("ate"), "🍽️");
  assert.equal(getWordEmoji("bought"), "🛒");
  assert.equal(getWordEmoji("wrote"), "✍️");
  assert.equal(getWordEmoji("sixth"), "6️⃣");
  assert.equal(getWordEmoji("o'clock"), "🕐");
  assert.equal(getWordEmoji("curly"), "🦱");
});
