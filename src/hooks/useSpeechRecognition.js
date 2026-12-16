import { useEffect, useRef, useState } from "react";
import { getSpeechRecognitionEndFallbackError } from "../utils/speakingAttempts.js";
import { extractSpeechCandidates } from "../utils/speakingAcceptance.js";
import {
  attachSpeechGrammar,
  buildSpeechGrammar,
  clearSpeechGrammar,
} from "../utils/speechGrammar.js";
import { detectBrowserName } from "../utils/speechBrowser.js";
import {
  DEFAULT_ON_DEVICE_QUALITY,
  forgetOnDevicePreference,
  hasOnDevicePreference,
  isOnDeviceSpeechSupported,
  isOnDeviceUnavailableError,
  prepareOnDeviceSpeech,
  rememberOnDevicePreference,
} from "../utils/onDeviceSpeech.js";

function getRecognitionConstructor() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function getCurrentBrowserName() {
  if (typeof navigator === "undefined") {
    return "unknown";
  }

  return detectBrowserName(navigator.userAgent);
}

async function probeMicrophoneState() {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return { status: "unknown" };
  }

  let stream = null;

  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    if (navigator.mediaDevices.enumerateDevices) {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const hasAudioInput = devices.some((device) => device.kind === "audioinput");

      if (!hasAudioInput) {
        return {
          status: "missing",
          error: "microphone-device-missing",
        };
      }
    }

    return { status: "granted" };
  } catch (error) {
    if (error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError") {
      return {
        status: "denied",
        error: "microphone-permission-denied",
      };
    }

    if (
      error?.name === "NotFoundError"
      || error?.name === "DevicesNotFoundError"
      || error?.name === "OverconstrainedError"
    ) {
      return {
        status: "missing",
        error: "microphone-device-missing",
      };
    }

    if (error?.name === "NotReadableError" || error?.name === "TrackStartError") {
      return {
        status: "busy",
        error: "microphone-device-busy",
      };
    }

    return {
      status: "error",
      error: "microphone-access-failed",
    };
  } finally {
    stream?.getTracks().forEach((track) => track.stop());
  }
}

export function isSpeechRecognitionSupported() {
  return Boolean(getRecognitionConstructor());
}

export function useSpeechRecognition(config = {}) {
  const {
    continuous = false,
    interimResults = false,
    lang = "en-US",
    maxAlternatives = 1,
    onDeviceQuality = DEFAULT_ON_DEVICE_QUALITY,
    onResult,
    vocabulary,
  } = config ?? {};
  const recognitionRef = useRef(null);
  const browserNameRef = useRef(getCurrentBrowserName());
  const microphoneStateRef = useRef("unknown");
  const stopRequestedRef = useRef(false);
  const resultReceivedRef = useRef(false);
  const errorReceivedRef = useRef(false);
  const useLocalRef = useRef(false);
  const localSupportedRef = useRef(false);
  const localPreparingRef = useRef(false);
  const grammarTextRef = useRef("");
  const langRef = useRef(lang);
  const onDeviceQualityRef = useRef(onDeviceQuality);
  const operationTokenRef = useRef(0);
  const [supported, setSupported] = useState(isSpeechRecognitionSupported());
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState("");
  const [browserName, setBrowserName] = useState(browserNameRef.current);
  const [microphoneState, setMicrophoneState] = useState("unknown");
  const [localSupported, setLocalSupported] = useState(false);
  const [localPreparing, setLocalPreparing] = useState(false);
  const [usingOnDevice, setUsingOnDevice] = useState(false);

  async function resolveRecognitionError(rawError) {
    const fallBackFromOnDeviceMode = () => {
      useLocalRef.current = false;
      setUsingOnDevice(false);
      forgetOnDevicePreference(langRef.current, onDeviceQualityRef.current);
      setError("speech-recognition-local-unavailable");
    };

    if (rawError === "not-allowed" || rawError === "service-not-allowed") {
      const probe = await probeMicrophoneState();
      microphoneStateRef.current = probe.status;
      setMicrophoneState(probe.status);

      if (probe.error) {
        setError(probe.error);
        return;
      }

      if (useLocalRef.current) {
        fallBackFromOnDeviceMode();
        return;
      }

      if (browserNameRef.current === "safari") {
        setError("speech-recognition-safari-limited");
        return;
      }

      setError("speech-recognition-service-unavailable");
      return;
    }

    if (rawError === "language-not-supported") {
      if (useLocalRef.current) {
        fallBackFromOnDeviceMode();
        return;
      }

      setError("speech-recognition-language-not-supported");
      return;
    }

    if (rawError === "audio-capture" || rawError === "not-found") {
      microphoneStateRef.current = "missing";
      setMicrophoneState("missing");
      setError("microphone-device-missing");
      return;
    }

    if (rawError === "network") {
      if (useLocalRef.current) {
        fallBackFromOnDeviceMode();
        return;
      }

      setError(
        browserNameRef.current === "safari"
          ? "speech-recognition-safari-limited"
          : "speech-recognition-network-error",
      );
      return;
    }

    if (useLocalRef.current && isOnDeviceUnavailableError(rawError)) {
      fallBackFromOnDeviceMode();
      return;
    }

    setError(rawError ?? "speech-recognition-error");
  }

  useEffect(() => {
    let cancelled = false;
    const Recognition = getRecognitionConstructor();
    const nextBrowserName = getCurrentBrowserName();

    langRef.current = lang;
    onDeviceQualityRef.current = onDeviceQuality;
    setSupported(Boolean(Recognition));
    browserNameRef.current = nextBrowserName;
    setBrowserName(nextBrowserName);

    const brave = typeof navigator !== "undefined" ? navigator.brave : null;

    if (nextBrowserName === "chrome" && typeof brave?.isBrave === "function") {
      Promise.resolve(brave.isBrave())
        .then((isBrave) => {
          if (!cancelled && isBrave) {
            browserNameRef.current = "brave";
            setBrowserName("brave");
          }
        })
        .catch(() => {});
    }

    if (!Recognition) {
      localSupportedRef.current = false;
      useLocalRef.current = false;
      setLocalSupported(false);
      setUsingOnDevice(false);
      recognitionRef.current = null;
      return () => {
        cancelled = true;
      };
    }

    const supportsLocal = isOnDeviceSpeechSupported(Recognition);
    const preferLocal = supportsLocal && hasOnDevicePreference(lang, onDeviceQuality);
    localSupportedRef.current = supportsLocal;
    useLocalRef.current = preferLocal;
    setLocalSupported(supportsLocal);
    setUsingOnDevice(preferLocal);

    const recognition = new Recognition();
    recognition.lang = lang;
    recognition.interimResults = interimResults;
    recognition.maxAlternatives = maxAlternatives;
    recognition.continuous = continuous;

    const grammarText = Array.isArray(vocabulary) && vocabulary.length > 0
      ? buildSpeechGrammar(vocabulary)
      : "";
    grammarTextRef.current = grammarText;

    if (preferLocal) {
      try {
        recognition.processLocally = true;
      } catch {
        // 기기 내 인식 속성을 지원하지 않는 브라우저는 온라인 인식으로 동작한다.
      }
    } else if (grammarText) {
      attachSpeechGrammar(recognition, grammarText);
    }

    recognition.onstart = () => {
      stopRequestedRef.current = false;
      resultReceivedRef.current = false;
      errorReceivedRef.current = false;
      setListening(true);
      setError("");
    };

    recognition.onend = () => {
      setListening(false);
      const fallbackError = getSpeechRecognitionEndFallbackError({
        stopRequested: stopRequestedRef.current,
        resultReceived: resultReceivedRef.current,
        errorReceived: errorReceivedRef.current,
      });

      if (fallbackError) {
        errorReceivedRef.current = true;
        setError(fallbackError);
      }
    };

    recognition.onerror = (event) => {
      errorReceivedRef.current = true;
      setListening(false);
      void resolveRecognitionError(event.error);
    };

    recognition.onnomatch = () => {
      errorReceivedRef.current = true;
      setListening(false);
      setError("no-match");
    };

    recognition.onresult = (event) => {
      const interimParts = [];

      for (const result of Array.from(event?.results ?? [])) {
        if (result?.isFinal === false) {
          const part = String(result?.[0]?.transcript ?? "").trim();

          if (part) {
            interimParts.push(part);
          }
        }
      }

      setInterimTranscript(interimParts.join(" "));
      const nextCandidates = extractSpeechCandidates(event);
      const value = nextCandidates[0] ?? "";

      resultReceivedRef.current = Boolean(value);
      setTranscript(value);
      setCandidates(nextCandidates);

      if (value) {
        setInterimTranscript("");
      }

      onResult?.(value, event);
    };

    recognitionRef.current = recognition;

    return () => {
      cancelled = true;
      operationTokenRef.current += 1;
      recognition.onstart = null;
      recognition.onend = null;
      recognition.onerror = null;
      recognition.onnomatch = null;
      recognition.onresult = null;
      stopRequestedRef.current = true;
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [
    continuous,
    interimResults,
    lang,
    maxAlternatives,
    onDeviceQuality,
    onResult,
    vocabulary,
  ]);

  function applyRecognitionMode(recognition, useLocal) {
    if (localSupportedRef.current) {
      try {
        recognition.processLocally = useLocal;
      } catch {
        // 기기 내 인식 속성을 지원하지 않으면 온라인 인식으로 동작한다.
      }
    }

    if (useLocal) {
      clearSpeechGrammar(recognition);
      return;
    }

    if (grammarTextRef.current) {
      attachSpeechGrammar(recognition, grammarTextRef.current);
    }
  }

  function start() {
    operationTokenRef.current += 1;

    if (!recognitionRef.current) {
      setError("speech-recognition-unsupported");
      return false;
    }

    try {
      microphoneStateRef.current = "unknown";
      stopRequestedRef.current = false;
      resultReceivedRef.current = false;
      errorReceivedRef.current = false;
      setMicrophoneState("unknown");
      setTranscript("");
      setCandidates([]);
      setInterimTranscript("");
      setError("");
      const useLocal = Boolean(useLocalRef.current && localSupportedRef.current);
      applyRecognitionMode(recognitionRef.current, useLocal);
      recognitionRef.current.start();
      return true;
    } catch {
      setError("speech-recognition-start-failed");
      return false;
    }
  }

  async function startLocal() {
    if (!recognitionRef.current) {
      setError("speech-recognition-unsupported");
      return false;
    }

    if (localPreparingRef.current) {
      return false;
    }

    const Recognition = getRecognitionConstructor();

    if (!isOnDeviceSpeechSupported(Recognition)) {
      setError("speech-recognition-local-unavailable");
      return false;
    }

    localPreparingRef.current = true;
    setLocalPreparing(true);
    const operationToken = operationTokenRef.current + 1;
    operationTokenRef.current = operationToken;

    let ready = false;

    try {
      ready = await prepareOnDeviceSpeech(Recognition, lang, onDeviceQuality);
    } finally {
      localPreparingRef.current = false;
      setLocalPreparing(false);
    }

    if (operationToken !== operationTokenRef.current) {
      return false;
    }

    if (!ready) {
      setError("speech-recognition-local-unavailable");
      return false;
    }

    localSupportedRef.current = true;
    useLocalRef.current = true;
    setLocalSupported(true);
    setUsingOnDevice(true);
    rememberOnDevicePreference(lang, onDeviceQuality);
    return start();
  }

  function stop() {
    operationTokenRef.current += 1;

    try {
      stopRequestedRef.current = true;
      recognitionRef.current?.stop();
    } catch {
      setError("speech-recognition-stop-failed");
    }
  }

  function reset() {
    operationTokenRef.current += 1;
    microphoneStateRef.current = "unknown";
    setMicrophoneState("unknown");
    setTranscript("");
    setCandidates([]);
    setInterimTranscript("");
    setError("");
  }

  return {
    browserName,
    microphoneState,
    supported,
    listening,
    transcript,
    candidates,
    interimTranscript,
    error,
    localSupported,
    localPreparing,
    usingOnDevice,
    start,
    startLocal,
    stop,
    reset,
  };
}
