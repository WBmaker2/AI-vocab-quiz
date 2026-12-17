export const DEFAULT_ON_DEVICE_QUALITY = "command";
const PREFERENCE_PREFIX = "tvq-on-device-speech:";

export function isOnDeviceSpeechSupported(Recognition) {
  return Boolean(
    Recognition
    && typeof Recognition.available === "function"
    && typeof Recognition.install === "function",
  );
}

export function resolveOnDeviceQuality(quality) {
  return quality === "dictation" ? "dictation" : DEFAULT_ON_DEVICE_QUALITY;
}

export function buildOnDeviceSpeechOptions(lang, quality) {
  return {
    langs: [lang],
    processLocally: true,
    quality: resolveOnDeviceQuality(quality),
  };
}

export async function downloadOnDeviceSpeechPack(
  Recognition,
  lang,
  quality = DEFAULT_ON_DEVICE_QUALITY,
) {
  if (!isOnDeviceSpeechSupported(Recognition)) {
    return { status: "unsupported" };
  }

  const options = buildOnDeviceSpeechOptions(lang, quality);

  try {
    const availability = await Recognition.available(options);

    if (availability === "available") {
      return { status: "available" };
    }

    if (availability !== "downloadable" && availability !== "downloading") {
      return { status: "unavailable" };
    }

    const installed = await Recognition.install(options);
    return { status: installed === true ? "installed" : "unavailable" };
  } catch {
    return { status: "failed" };
  }
}

export async function prepareOnDeviceSpeech(Recognition, lang, quality) {
  const result = await downloadOnDeviceSpeechPack(Recognition, lang, quality);
  return result.status === "available" || result.status === "installed";
}

export function isOnDeviceUnavailableError(rawError) {
  return (
    rawError === "service-not-allowed"
    || rawError === "network"
    || rawError === "language-not-supported"
  );
}

export function canOfferOnDeviceRetry(error) {
  return (
    error === "speech-recognition-network-error"
    || error === "speech-recognition-service-unavailable"
  );
}

export function shouldOfferOfflineFallback(error) {
  return (
    canOfferOnDeviceRetry(error)
    || error === "speech-recognition-local-unavailable"
  );
}

function resolveStorage(storage) {
  if (storage) {
    return storage;
  }

  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function onDevicePreferenceKey(lang, quality) {
  return `${PREFERENCE_PREFIX}${lang}:${resolveOnDeviceQuality(quality)}`;
}

export function hasOnDevicePreference(lang, quality, storage) {
  try {
    return resolveStorage(storage)?.getItem(onDevicePreferenceKey(lang, quality)) === "1";
  } catch {
    return false;
  }
}

export function rememberOnDevicePreference(lang, quality, storage) {
  try {
    resolveStorage(storage)?.setItem(onDevicePreferenceKey(lang, quality), "1");
  } catch {
    // 저장소를 쓸 수 없으면 이번 세션에서만 기기 내 인식을 유지한다.
  }
}

export function forgetOnDevicePreference(lang, quality, storage) {
  try {
    resolveStorage(storage)?.removeItem(onDevicePreferenceKey(lang, quality));
  } catch {
    // 저장소를 쓸 수 없으면 무시한다.
  }
}
