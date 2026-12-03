import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDictionaryLookupUrl,
  buildPronunciationAudioUrls,
  extractPronunciationAudioUrls,
  fetchPronunciationUrl,
  normalizePronunciationWord,
  pickPronunciationAudioUrl,
  playPronunciationAudio,
  playPronunciationUrl,
  preloadPronunciationUrls,
} from "./pronunciationAudio.js";

test("normalizes pronunciation words", () => {
  assert.equal(normalizePronunciationWord("  Apple "), "apple");
  assert.equal(normalizePronunciationWord("T-Shirts"), "t-shirts");
  assert.equal(normalizePronunciationWord(null), "");
});

test("builds dictionary lookup url", () => {
  assert.equal(
    buildDictionaryLookupUrl("hello"),
    "https://api.dictionaryapi.dev/api/v2/entries/en/hello",
  );
  assert.equal(
    buildDictionaryLookupUrl("ice cream"),
    "https://api.dictionaryapi.dev/api/v2/entries/en/ice%20cream",
  );
});

test("builds primary and backup online audio urls", () => {
  const urls = buildPronunciationAudioUrls("ice cream");

  assert.equal(urls.length, 3);
  assert.match(urls[0], /^https:\/\/dict\.youdao\.com\/dictvoice\?/);
  assert.match(urls[0], /audio=ice%20cream/);
  assert.match(urls[1], /^https:\/\/ssl\.gstatic\.com\/dictionary\/static\/sounds\//);
  assert.match(urls[1], /icecream--_us_1\.mp3$/);
  assert.match(urls[2], /icecream--_gb_1\.mp3$/);
  assert.deepEqual(buildPronunciationAudioUrls("   "), []);
});

test("extracts and prefers US audio", () => {
  const entries = [
    {
      phonetics: [
        { audio: "https://example.com/en_apple--_gb_1.mp3" },
        { audio: "https://example.com/en_apple--_us_1.mp3" },
      ],
    },
  ];

  assert.deepEqual(extractPronunciationAudioUrls(entries), [
    "https://example.com/en_apple--_gb_1.mp3",
    "https://example.com/en_apple--_us_1.mp3",
  ]);
  assert.equal(
    pickPronunciationAudioUrl(entries),
    "https://example.com/en_apple--_us_1.mp3",
  );
  assert.equal(pickPronunciationAudioUrl([]), "");
  assert.equal(pickPronunciationAudioUrl(null), "");
});

test("fetches pronunciation url and caches it", async () => {
  const cache = new Map();
  let calls = 0;
  const fetchFn = async () => {
    calls += 1;
    return {
      ok: true,
      json: async () => [
        { phonetics: [{ audio: "https://example.com/apple-us.mp3" }] },
      ],
    };
  };

  const first = await fetchPronunciationUrl("Apple", { fetchFn, cache });
  const second = await fetchPronunciationUrl("apple", { fetchFn, cache });

  assert.equal(first, "https://example.com/apple-us.mp3");
  assert.equal(second, "https://example.com/apple-us.mp3");
  assert.equal(calls, 1);
});

test("does not permanently cache transient fetch failures", async () => {
  const cache = new Map();
  let calls = 0;
  const failing = async () => {
    calls += 1;
    throw new Error("blocked");
  };

  assert.equal(await fetchPronunciationUrl("apple", { fetchFn: failing, cache }), "");
  assert.equal(await fetchPronunciationUrl("apple", { fetchFn: failing, cache }), "");
  assert.equal(calls, 2);
  assert.equal(cache.has("apple"), false);
});

test("looks up a multi-word phrase as a whole", async () => {
  const cache = new Map();
  const seen = [];
  const fetchFn = async (url) => {
    seen.push(url);
    return {
      ok: true,
      json: async () => [{ phonetics: [{ audio: "https://example.com/phrase.mp3" }] }],
    };
  };

  await fetchPronunciationUrl("ice cream", { fetchFn, cache });
  await fetchPronunciationUrl("ice", { fetchFn, cache });

  assert.equal(seen[0], "https://api.dictionaryapi.dev/api/v2/entries/en/ice%20cream");
  assert.equal(seen[1], "https://api.dictionaryapi.dev/api/v2/entries/en/ice");
});

test("preload builds direct urls and warms the audio element", async () => {
  const cache = new Map();
  const warmed = [];

  class FakeAudio {
    constructor(src) {
      this.src = src;
      warmed.push(src);
    }

    load() {
      this.loaded = true;
    }
  }

  const result = await preloadPronunciationUrls(
    ["apple", "Apple", "banana", "cat"],
    { cache, limit: 2, AudioClass: FakeAudio },
  );

  assert.equal(result.size, 2);
  assert.equal(result.get("apple"), buildPronunciationAudioUrls("apple")[0]);
  assert.equal(cache.get("apple"), buildPronunciationAudioUrls("apple")[0]);
  assert.equal(warmed.length, 2);
});

test("playPronunciationAudio falls back to the second source", async () => {
  const tried = [];
  const result = await playPronunciationAudio("apple", {
    playUrl: async (url) => {
      tried.push(url);

      if (tried.length === 1) {
        throw new Error("blocked");
      }
    },
  });

  assert.equal(result?.source, "mp3");
  assert.equal(result?.url, buildPronunciationAudioUrls("apple")[1]);
  assert.equal(tried.length, 2);
});

test("playPronunciationAudio returns null when every source fails", async () => {
  const result = await playPronunciationAudio("apple", {
    playUrl: async () => {
      throw new Error("blocked");
    },
  });

  assert.equal(result, null);
  assert.equal(await playPronunciationAudio("   "), null);
});

test("playPronunciationUrl resolves on ended and rejects on empty", async () => {
  await assert.rejects(() => playPronunciationUrl(""));

  class FakeAudio {
    constructor(src) {
      this.src = src;
      this.crossOrigin = "";
      FakeAudio.last = this;
    }

    play() {
      setTimeout(() => this.onended?.(), 0);
      return Promise.resolve();
    }
  }

  await playPronunciationUrl("https://example.com/a.mp3", {
    AudioClass: FakeAudio,
  });
  assert.equal(FakeAudio.last.src, "https://example.com/a.mp3");
  assert.equal(FakeAudio.last.crossOrigin, "");

  class FailingAudio {
    play() {
      return Promise.reject(new Error("not-allowed"));
    }
  }

  await assert.rejects(() =>
    playPronunciationUrl("https://example.com/a.mp3", {
      AudioClass: FailingAudio,
    }),
  );
});
