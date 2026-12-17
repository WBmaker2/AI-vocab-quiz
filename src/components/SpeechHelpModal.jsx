import { useEffect, useId, useRef, useState } from "react";
import { detectBrowserName } from "../utils/speechBrowser.js";
import {
  DEFAULT_ON_DEVICE_QUALITY,
  downloadOnDeviceSpeechPack,
  isOnDeviceSpeechSupported,
} from "../utils/onDeviceSpeech.js";
import { loadOfflineTranscriber } from "../utils/offlineSpeech.js";
import { playPronunciationAudio } from "../utils/pronunciationAudio.js";
import { hasEnglishVoice } from "../utils/speechVoice.js";
import {
  detectOperatingSystem,
  formatOfflineModelProgress,
  getBrowserDisplayName,
  getOnDevicePackLabel,
  getSpeechBrowserAdvice,
  getTtsInstallGuide,
} from "../utils/speechHelp.js";
import { SpeechHelpFallbackCard } from "./speech-help/SpeechHelpFallbackCard.jsx";
import { SpeechHelpStatusGrid } from "./speech-help/SpeechHelpStatusGrid.jsx";
import { SpeechHelpSttCard } from "./speech-help/SpeechHelpSttCard.jsx";
import { SpeechHelpTtsCard } from "./speech-help/SpeechHelpTtsCard.jsx";
import {
  getPackButtonLabel,
  getPackMessage,
  getPackStatusClass,
  getPackSummary,
  getPackTone,
} from "./speech-help/speechHelpCopy.js";

function getRecognitionConstructor() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function SpeechHelpModal({
  open,
  speech,
  support,
  onClose,
  onStartLearning,
}) {
  const titleId = useId();
  const introId = useId();
  const dialogRef = useRef(null);
  const previouslyFocusedElementRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const speechRef = useRef(speech);
  const [packStatus, setPackStatus] = useState("idle");
  const [packMessage, setPackMessage] = useState("");
  const [ttsTest, setTtsTest] = useState({
    status: "idle",
    tone: "info",
    message: "",
  });
  const [offlineModel, setOfflineModel] = useState({
    status: "idle",
    tone: "info",
    message: "",
  });

  useEffect(() => {
    onCloseRef.current = onClose;
    speechRef.current = speech;
  });

  useEffect(() => {
    if (!open) {
      const previouslyFocusedElement = previouslyFocusedElementRef.current;
      previouslyFocusedElementRef.current = null;

      if (previouslyFocusedElement instanceof HTMLElement) {
        previouslyFocusedElement.focus();
      }

      return undefined;
    }

    previouslyFocusedElementRef.current = document.activeElement;

    const dialog = dialogRef.current;
    if (dialog instanceof HTMLElement) {
      const focusableElements = getFocusableElements(dialog);
      const firstFocusableElement = focusableElements[0] ?? dialog;
      firstFocusableElement.focus();
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        speechRef.current?.cancel?.();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const dialogElement = dialogRef.current;
      if (!(dialogElement instanceof HTMLElement)) {
        return;
      }

      const focusableElements = getFocusableElements(dialogElement);
      if (focusableElements.length === 0) {
        event.preventDefault();
        dialogElement.focus();
        return;
      }

      const firstFocusableElement = focusableElements[0];
      const lastFocusableElement = focusableElements[focusableElements.length - 1];
      const currentFocus = document.activeElement;

      if (event.shiftKey) {
        if (currentFocus === firstFocusableElement || currentFocus === dialogElement) {
          event.preventDefault();
          lastFocusableElement.focus();
        }
        return;
      }

      if (currentFocus === lastFocusableElement) {
        event.preventDefault();
        firstFocusableElement.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const packSupported = isOnDeviceSpeechSupported(getRecognitionConstructor());

    setPackStatus(packSupported ? "idle" : "unsupported");
    setPackMessage(getPackMessage(packSupported ? "idle" : "unsupported"));
    setTtsTest({ status: "idle", tone: "info", message: "" });
    setOfflineModel({ status: "idle", tone: "info", message: "" });

    const currentSpeech = speechRef.current;
    if (currentSpeech?.ensureVoicesReady) {
      Promise.resolve(currentSpeech.ensureVoicesReady(1500)).catch(() => {});
    }

    return () => {
      speechRef.current?.cancel?.();
    };
  }, [open]);

  if (!open) {
    return null;
  }

  const userAgent = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const platform = typeof navigator !== "undefined" ? navigator.platform : "";
  const touchPoints = typeof navigator !== "undefined" ? navigator.maxTouchPoints : 0;
  const browserName = detectBrowserName(userAgent, {
    isBrave: typeof navigator !== "undefined" && Boolean(navigator.brave),
  });
  const os = detectOperatingSystem(userAgent, platform, touchPoints);
  const ttsGuide = getTtsInstallGuide(os);
  const browserAdvice = getSpeechBrowserAdvice(browserName);
  const browserLabel = getBrowserDisplayName(browserName);
  const ttsSupported = Boolean(support?.tts ?? speech?.supported);
  const sttSupported = Boolean(support?.stt);
  const voicesReady = Boolean(speech?.voicesReady);
  const hasEnglishVoiceValue = Boolean(speech?.hasEnglishVoice);

  let ttsStateLabel = "지원 안 됨";
  let ttsTone = "is-warn";
  let ttsSummary = "이 브라우저는 기기 음성 읽기를 지원하지 않습니다.";

  if (ttsSupported) {
    if (!voicesReady) {
      ttsStateLabel = "확인 중";
      ttsTone = "";
      ttsSummary = "기기 음성을 확인하고 있습니다.";
    } else if (hasEnglishVoiceValue) {
      ttsStateLabel = "사용 가능";
      ttsTone = "is-ok";
      ttsSummary = speech?.voiceLabel
        ? `영어 음성: ${speech.voiceLabel}`
        : "영어 음성이 준비되어 있습니다.";
    } else {
      ttsStateLabel = "영어 음성 없음";
      ttsTone = "is-warn";
      ttsSummary = "기기에 영어 음성이 없어 한국어 음성으로 들릴 수 있습니다.";
    }
  }

  const sttTone = sttSupported ? "is-ok" : "is-warn";
  const sttSummary = sttSupported
    ? `${browserLabel}에서 열림`
    : "Chrome·Edge 최신 버전에서 사용할 수 있습니다.";
  const packBusy = packStatus === "checking" || packStatus === "downloading";
  const packDone = packStatus === "available" || packStatus === "installed";
  const packButtonLabel = getPackButtonLabel(packStatus);

  function handleClose() {
    speechRef.current?.cancel?.();
    onCloseRef.current?.();
  }

  function handleStartLearning() {
    speechRef.current?.cancel?.();

    if (onStartLearning) {
      onStartLearning();
      return;
    }

    onCloseRef.current?.();
  }

  async function handleDownloadPack() {
    const currentSpeech = speechRef.current;
    currentSpeech?.cancel?.();
    setPackStatus("checking");
    setPackMessage(getPackMessage("checking"));

    // "확인 중" 안내를 먼저 보여 준 뒤 브라우저에 음성 인식 팩을 요청한다.
    await new Promise((resolve) => window.setTimeout(resolve, 0));

    const result = await downloadOnDeviceSpeechPack(
      getRecognitionConstructor(),
      "en-US",
      DEFAULT_ON_DEVICE_QUALITY,
    );
    const nextStatus = result.status === "available" ? "available" : result.status;

    setPackStatus(nextStatus);
    setPackMessage(getPackMessage(nextStatus));
  }

  async function handleTestTts() {
    const currentSpeech = speechRef.current;
    setTtsTest({
      status: "playing",
      tone: "info",
      message: "소리를 확인하고 있습니다...",
    });
    currentSpeech?.cancel?.();

    try {
      const played = await playPronunciationAudio("hello", {
        volume: 1,
        timeoutMs: 3000,
        totalTimeoutMs: 5000,
      });

      if (played) {
        setTtsTest({
          status: "done",
          tone: "success",
          message: "원어민 온라인 음원이 정상적으로 재생되었습니다.",
        });
        return;
      }
    } catch {
      // 온라인 음원 실패 시 아래 기기 TTS로 확인한다.
    }

    if (!currentSpeech?.supported) {
      setTtsTest({
        status: "done",
        tone: "error",
        message:
          "이 브라우저에서는 기기 음성 읽기(TTS)를 지원하지 않습니다. Chrome 또는 Edge에서 열어 주세요.",
      });
      return;
    }

    try {
      const voices = await currentSpeech.ensureVoicesReady?.(1500);
      const englishVoiceAvailable =
        hasEnglishVoice(voices ?? []) || Boolean(currentSpeech.hasEnglishVoice);

      await currentSpeech.speakAsync("Hello", { lang: "en-US", rate: 0.85 });

      setTtsTest({
        status: "done",
        tone: englishVoiceAvailable ? "success" : "warning",
        message: englishVoiceAvailable
          ? "기기 영어 음성으로 재생했습니다. 소리가 들리면 TTS가 정상입니다."
          : "기기 음성으로 재생했지만 영어 음성이 없어 한국어 음성으로 들릴 수 있습니다. 아래 방법으로 영어 음성을 설치해 주세요.",
      });
    } catch {
      setTtsTest({
        status: "done",
        tone: "error",
        message:
          "소리를 재생하지 못했습니다. 기기 볼륨과 탭 음소거를 확인한 뒤 다시 시도해 주세요.",
      });
    }
  }

  async function handlePrepareOfflineModel() {
    setOfflineModel({
      status: "loading",
      tone: "info",
      message:
        "실험용 인식 모델을 준비하고 있습니다. 처음 한 번은 내려받기가 필요합니다.",
    });

    try {
      await loadOfflineTranscriber((progress) => {
        const message = formatOfflineModelProgress(progress);

        if (!message) {
          return;
        }

        setOfflineModel({
          status: progress?.status === "ready" ? "ready" : "loading",
          tone: "info",
          message,
        });
      });
      setOfflineModel({
        status: "ready",
        tone: "success",
        message:
          "실험용 인식 모델 준비가 끝났습니다. 말하기 화면에서 기기 내 확인(실험적)을 바로 사용할 수 있습니다.",
      });
    } catch {
      setOfflineModel({
        status: "error",
        tone: "error",
        message:
          "모델을 내려받지 못했습니다. 인터넷 연결이나 학교 네트워크 차단 여부를 확인한 뒤 다시 시도해 주세요.",
      });
    }
  }

  return (
    <div
      className="update-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <section
        className="update-modal speech-help-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={introId}
        ref={dialogRef}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="update-modal-header">
          <div>
            <p className="mode-label">Speech Help</p>
            <h2 id={titleId}>음성 문제 해결 (STT·TTS)</h2>
          </div>
          <button type="button" className="ghost-button" onClick={handleClose}>
            닫기
          </button>
        </div>

        <div className="update-modal-body speech-help-body">
          <p id={introId} className="speech-help-intro">
            학습 중 소리가 안 나오거나 마이크 인식이 안 되면, 이 화면에서 필요한
            파일을 준비한 뒤 다시 학습을 시작하세요.
          </p>

          <SpeechHelpStatusGrid
            ttsStateLabel={ttsStateLabel}
            ttsTone={ttsTone}
            ttsSummary={ttsSummary}
            sttSupported={sttSupported}
            sttTone={sttTone}
            sttSummary={sttSummary}
            packLabel={getOnDevicePackLabel(packStatus)}
            packToneClass={getPackStatusClass(packStatus)}
            packSummary={getPackSummary(packStatus)}
          />

          <SpeechHelpSttCard
            sttSupported={sttSupported}
            browserAdvice={browserAdvice}
            showBrowserAdvice={browserName !== "chrome" && browserName !== "edge"}
            packBusy={packBusy}
            packDone={packDone}
            packUnsupported={packStatus === "unsupported"}
            packMessage={packMessage}
            packTone={getPackTone(packStatus)}
            packButtonLabel={packButtonLabel}
            offlineModel={offlineModel}
            onDownloadPack={handleDownloadPack}
            onPrepareOfflineModel={handlePrepareOfflineModel}
          />

          <SpeechHelpTtsCard
            ttsSupported={ttsSupported}
            hasEnglishVoice={hasEnglishVoiceValue}
            ttsTest={ttsTest}
            ttsGuide={ttsGuide}
            onTestTts={handleTestTts}
          />

          <SpeechHelpFallbackCard browserLabel={browserLabel} />

          <div className="speech-help-footer">
            <p>필요한 파일을 준비했다면 창을 닫고 다시 학습을 시작하세요.</p>
            <div className="speech-help-actions">
              <button
                type="button"
                className="primary-button gi-pulse"
                onClick={handleStartLearning}
              >
                학습 다시 시작하기
              </button>
              <button type="button" className="ghost-button" onClick={handleClose}>
                닫기
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      [
        "button:not([disabled])",
        "[href]",
        "summary",
        "input:not([disabled])",
        "select:not([disabled])",
        "textarea:not([disabled])",
        '[tabindex]:not([tabindex="-1"])',
      ].join(", "),
    ),
  ).filter((element) => element instanceof HTMLElement);
}
