const TURN_NUMBER_WORDS = ["one", "two", "three", "four"];

export function getMarbleTurnAnnouncementText(seatIndex) {
  const numericSeat = Math.max(0, Math.trunc(Number(seatIndex) || 0));
  const word = TURN_NUMBER_WORDS[numericSeat] ?? String(numericSeat + 1);
  return `Student ${word}'s turn.`;
}

export function getMarbleEnglishExpression(question) {
  if (!question) {
    return "";
  }

  if (question.type === "reading") {
    return String(question.targetText || question.prompt || "").trim();
  }

  return String(question.word || question.prompt || "").trim();
}

export function getMarbleQuestionAutoSpeech(question) {
  if (!question || question.type !== "en-to-ko") {
    return "";
  }

  return String(question.prompt || question.word || "").trim();
}

export function getMarbleChoiceAutoSpeech(question, optionIndex) {
  if (!question || question.type !== "ko-to-en") {
    return "";
  }

  const option = question.options?.[optionIndex];
  return String(option ?? "").trim();
}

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
