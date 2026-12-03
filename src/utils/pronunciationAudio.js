export const DICTIONARY_API_BASE =
  "https://api.dictionaryapi.dev/api/v2/entries/en";

export const PRONUNCIATION_FETCH_TIMEOUT_MS = 6000;
export const PRONUNCIATION_PLAY_TIMEOUT_MS = 9000;
export const PRONUNCIATION_ONLINE_PLAY_TIMEOUT_MS = 4000;
export const PRONUNCIATION_ONLINE_TOTAL_TIMEOUT_MS = 9000;

// 무료로 바로 재생할 수 있는 원어민 음원 소스.
// 1순위: Youdao 미국식 발음 MP3 (사람 녹음 음원이 많고 어구도 지원)
// 2순위: Google Dictionary 고정 음원 (단어별 사람 녹음, 일부 단어만 제공)
// 기존 dictionaryapi.dev의 media 주소는 현재 404/403을 반환해 사용하지 않는다.
const GSTATIC_AUDIO_BASE =
  "https://ssl.gstatic.com/dictionary/static/sounds/20200429";

const SILENT_AUDIO_DATA_URI =
  "data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

const sharedPronunciationCache = new Map();
const warmedAudioElements = [];
const WARMED_AUDIO_LIMIT = 24;
let unlockAudioElement = null;
let sharedAudioContext = null;

export function getSharedPronunciationCache() {
  return sharedPronunciationCache;
}

export function normalizePronunciationWord(word) {
  return String(word ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function buildDictionaryLookupUrl(word) {
  const normalized = normalizePronunciationWord(word);
  return `${DICTIONARY_API_BASE}/${encodeURIComponent(normalized)}`;
}

export function buildPronunciationAudioUrls(word) {
  const normalized = normalizePronunciationWord(word);

  if (!normalized) {
    return [];
  }

  const urls = [
    `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(normalized)}&type=2`,
  ];
  const gstaticWord = normalized.replace(/[^a-z0-9]/g, "");

  if (gstaticWord) {
    urls.push(`${GSTATIC_AUDIO_BASE}/${gstaticWord}--_us_1.mp3`);
    urls.push(`${GSTATIC_AUDIO_BASE}/${gstaticWord}--_gb_1.mp3`);
  }

  return urls;
}

export function extractPronunciationAudioUrls(entries) {
  if (!Array.isArray(entries)) {
    return [];
  }

  const urls = [];

  for (const entry of entries) {
    const phonetics = Array.isArray(entry?.phonetics) ? entry.phonetics : [];

    for (const phonetic of phonetics) {
      const audio = String(phonetic?.audio ?? "").trim();

      if (audio && !urls.includes(audio)) {
        urls.push(audio);
      }
    }
  }

  return urls;
}

export function pickPronunciationAudioUrl(entries) {
  const urls = extractPronunciationAudioUrls(entries);

  if (urls.length === 0) {
    return "";
  }

  const usMatch = urls.find((url) => /([._-]us[._-]|us\.mp3|en-us)/i.test(url));

  return usMatch ?? urls[0];
}

function resolveFetchFunction(fetchFn) {
  if (typeof fetchFn === "function") {
    return fetchFn;
  }

  if (typeof globalThis.fetch === "function") {
    return globalThis.fetch.bind(globalThis);
  }

  return null;
}

export async function fetchPronunciationUrl(word, options = {}) {
  const normalized = normalizePronunciationWord(word);

  if (!normalized) {
    return "";
  }

  // "ice cream" 같은 어구는 첫 단어가 아니라 전체 어구로 조회한다.
  const lookupWord = normalized;
  const cache = options.cache ?? sharedPronunciationCache;

  if (cache?.has?.(lookupWord)) {
    return String(cache.get(lookupWord) ?? "");
  }

  const fetchFn = resolveFetchFunction(options.fetchFn);

  if (!fetchFn) {
    return "";
  }

  const timeoutMs = options.timeoutMs ?? PRONUNCIATION_FETCH_TIMEOUT_MS;
  const controller =
    typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(() => controller.abort(), timeoutMs)
    : null;

  try {
    const response = await fetchFn(
      `${DICTIONARY_API_BASE}/${encodeURIComponent(lookupWord)}`,
      controller ? { signal: controller.signal } : undefined,
    );

    if (!response || response.ok === false) {
      // 일시적인 404·429·네트워크 실패를 빈 값으로 영구 캐시하면
      // 이후 모든 재생이 조용히 실패하므로 캐시하지 않는다.
      return "";
    }

    let entries = [];

    try {
      entries = await response.json();
    } catch {
      return "";
    }

    const url = pickPronunciationAudioUrl(entries);

    if (url) {
      cache?.set?.(lookupWord, url);
    }

    return url;
  } catch {
    // 네트워크 차단·타임아웃·CORS 실패는 조용히 TTS 폴백으로 넘긴다.
    return "";
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}

function warmPronunciationAudioUrl(url, AudioClass) {
  if (!AudioClass) {
    return;
  }

  try {
    const audio = new AudioClass(url);
    audio.preload = "auto";
    audio.volume = 0;
    audio.load?.();
    warmedAudioElements.push(audio);

    if (warmedAudioElements.length > WARMED_AUDIO_LIMIT) {
      warmedAudioElements.shift();
    }
  } catch {
    // 예열 실패는 실제 재생에 치명적이지 않다.
  }
}

export async function preloadPronunciationUrls(words, options = {}) {
  const cache = options.cache ?? sharedPronunciationCache;
  const limit = options.limit ?? 12;
  const onProgress = options.onProgress;
  const AudioClass =
    options.AudioClass ??
    (typeof globalThis.Audio !== "undefined" ? globalThis.Audio : null);
  const queue = [
    ...new Set(
      (Array.isArray(words) ? words : [])
        .map(normalizePronunciationWord)
        .filter(Boolean),
    ),
  ].slice(0, limit);
  const result = new Map();

  queue.forEach((current, index) => {
    const url = buildPronunciationAudioUrls(current)[0] ?? "";

    if (url) {
      result.set(current, url);
      cache?.set?.(current, url);
      warmPronunciationAudioUrl(url, AudioClass);
    }

    try {
      onProgress?.({ done: index + 1, total: queue.length, word: current });
    } catch {
      // 진행 콜백 실패 무시
    }
  });

  return result;
}

export function playPronunciationUrl(url, options = {}) {
  const source = String(url ?? "").trim();

  if (!source) {
    return Promise.reject(new Error("empty-audio-url"));
  }

  const AudioClass =
    options.AudioClass ??
    (typeof globalThis.Audio !== "undefined" ? globalThis.Audio : null);

  if (!AudioClass) {
    return Promise.reject(new Error("audio-unsupported"));
  }

  const timeoutMs = options.timeoutMs ?? PRONUNCIATION_PLAY_TIMEOUT_MS;
  const volume = Math.max(0, Math.min(1, options.volume ?? 1));

  return new Promise((resolve, reject) => {
    let settled = false;
    let audio = null;

    const cleanup = (timer) => {
      if (timer) {
        clearTimeout(timer);
      }
    };

    let timeoutId = null;

    const armTimeout = (delayMs, message) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      timeoutId = setTimeout(() => {
        settleReject(new Error(message));
      }, delayMs);
    };

    const settleResolve = () => {
      if (settled) {
        return;
      }

      settled = true;
      cleanup(timeoutId);
      resolve();
    };

    const settleReject = (error) => {
      if (settled) {
        return;
      }

      settled = true;
      cleanup(timeoutId);

      try {
        audio?.pause?.();
      } catch {
        // 정리는 실패해도 무시
      }

      reject(error instanceof Error ? error : new Error("audio-play-failed"));
    };

    try {
      audio = new AudioClass(source);
    } catch (error) {
      settleReject(error);
      return;
    }

    try {
      audio.preload = "auto";
      audio.volume = volume;
      // crossOrigin을 설정하면 CORS 헤더가 없는 음원 서버에서
      // 재생 자체가 막힐 수 있으므로 설정하지 않는다.
    } catch {
      // 속성 설정 실패는 재생에 치명적이지 않다.
    }

    armTimeout(timeoutMs, "audio-play-timeout");

    audio.onended = settleResolve;
    audio.onerror = () => settleReject(new Error("audio-play-error"));
    audio.onplaying = () => {
      // 로딩이 끝나 실제 재생이 시작되면, 긴 어구가 중간에 잘리지 않도록
      // 남은 재생 시간에 맞춰 안전 타이머를 다시 잡는다.
      const durationMs = Number.isFinite(audio?.duration)
        ? audio.duration * 1000
        : 0;
      armTimeout(Math.max(3000, durationMs + 3000), "audio-play-timeout");
    };

    let playResult = null;

    try {
      playResult = audio.play();
    } catch (error) {
      settleReject(error);
      return;
    }

    if (playResult && typeof playResult.catch === "function") {
      playResult.catch((error) => {
        settleReject(error);
      });
    } else if (!playResult) {
      // play()가 Promise를 반환하지 않는 구형 브라우저에서는 ended 이벤트로 판정한다.
      setTimeout(() => {
        if (!settled && audio && (audio.ended || audio.paused === false)) {
          settleResolve();
        }
      }, 500);
    }
  });
}

export async function playPronunciationAudio(word, options = {}) {
  const urls = buildPronunciationAudioUrls(word);
  const playUrl =
    typeof options.playUrl === "function" ? options.playUrl : playPronunciationUrl;
  const timeoutMs = options.timeoutMs ?? PRONUNCIATION_ONLINE_PLAY_TIMEOUT_MS;
  const totalTimeoutMs =
    options.totalTimeoutMs ?? PRONUNCIATION_ONLINE_TOTAL_TIMEOUT_MS;
  const deadline = Date.now() + totalTimeoutMs;

  for (const url of urls) {
    const remainingMs = deadline - Date.now();

    if (remainingMs <= 0) {
      break;
    }

    try {
      await playUrl(url, {
        volume: options.volume,
        timeoutMs: Math.min(timeoutMs, remainingMs),
        AudioClass: options.AudioClass,
      });
      return { source: "mp3", url };
    } catch {
      // 첫 음원이 막히면 다음 무료 음원을 시도한다.
    }
  }

  return null;
}

function primeHtmlAudio() {
  const AudioClass =
    typeof globalThis.Audio !== "undefined" ? globalThis.Audio : null;

  if (!AudioClass) {
    return false;
  }

  try {
    unlockAudioElement = new AudioClass(SILENT_AUDIO_DATA_URI);
    unlockAudioElement.volume = 0.001;
    const playResult = unlockAudioElement.play?.();

    if (playResult?.catch) {
      playResult.catch(() => {});
    }

    return true;
  } catch {
    return false;
  }
}

function primeSpeechSynthesis() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }

  try {
    const synthesis = window.speechSynthesis;
    const Utterance = window.SpeechSynthesisUtterance;

    synthesis.resume?.();

    if (typeof Utterance === "function") {
      const utterance = new Utterance(" ");
      utterance.lang = "en-US";
      utterance.volume = 0;
      synthesis.speak(utterance);
    }

    return true;
  } catch {
    return false;
  }
}

export async function unlockBrowserAudio() {
  let unlocked = false;

  // 사용자 클릭(제스처) 안에서 HTMLAudio와 TTS를 즉시 한 번 깨운다.
  // await 뒤로 미루면 iOS/Safari에서 자동재생 잠금이 풀리지 않을 수 있다.
  if (primeHtmlAudio()) {
    unlocked = true;
  }

  if (primeSpeechSynthesis()) {
    unlocked = true;
  }

  try {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.resume?.();
      unlocked = true;
    }
  } catch {
    // resume 실패 무시
  }

  try {
    const AudioContextConstructor =
      typeof window !== "undefined"
        ? window.AudioContext || window.webkitAudioContext
        : null;

    if (AudioContextConstructor) {
      if (!sharedAudioContext) {
        sharedAudioContext = new AudioContextConstructor();
      }

      const context = sharedAudioContext;

      if (typeof context.resume === "function") {
        await context.resume().catch(() => {});
      }

      // 잠금 해제용 극히 짧은 무음 버퍼 (소리 없음)
      try {
        const buffer = context.createBuffer(1, 1, 22050);
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.start(0);
      } catch {
        // 무음 버퍼 실패는 무시
      }

      unlocked = true;

      // 예열용 컨텍스트는 바로 닫지 않고 resume 상태만 유지한다.
      // (닫으면 다음 재생이 다시 막힐 수 있어 close하지 않음)
    }
  } catch {
    // AudioContext 실패 무시
  }

  return unlocked;
}
