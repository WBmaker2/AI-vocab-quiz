export async function playMarbleSpeech(speech, text, options = {}) {
  const cleanText = String(text ?? "").trim();

  if (!cleanText || !speech) {
    return false;
  }

  const speakOptions = {
    lang: "en-US",
    rate: options.rate ?? 0.86,
  };

  try {
    speech.warmup?.();
  } catch {
    // 워밍업 실패는 TTS 시도에 영향을 주지 않는다.
  }

  const timeoutMs =
    Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : 8000;

  try {
    if (typeof speech.speakAsync === "function") {
      let timeoutId;

      try {
        const spoken = Promise.resolve()
          .then(() => speech.speakAsync(cleanText, speakOptions))
          .then(
            () => true,
            () => false,
          );
        const timedOut = new Promise((resolve) => {
          timeoutId = setTimeout(() => {
            try {
              speech.cancel?.();
            } catch {
              // 취소 실패는 무시하고 판정 화면이 막히지 않게 한다.
            }
            resolve(false);
          }, timeoutMs);
        });

        return await Promise.race([spoken, timedOut]);
      } finally {
        clearTimeout(timeoutId);
      }
    }

    if (typeof speech.speak === "function") {
      return Boolean(speech.speak(cleanText, speakOptions));
    }
  } catch {
    return false;
  }

  return false;
}
