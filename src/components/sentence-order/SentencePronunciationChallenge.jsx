import { useEffect, useRef, useState } from "react";
import { useSpeechRecognition } from "../../hooks/useSpeechRecognition.js";
import {
  evaluateSentencePronunciation,
  getPronunciationGrade,
} from "../../utils/sentencePronunciation.js";
import { getGuidance } from "../speaking/speakingMessages.js";
import { canOfferOnDeviceRetry } from "../../utils/onDeviceSpeech.js";

const WORD_STATUS_LABELS = {
  correct: "정확히 인식됨",
  misheard: "다르게 인식됨",
  missing: "인식되지 않음",
};

function getChallengeErrorMessage(errorCode, browserName) {
  const guidance = getGuidance(errorCode, browserName);

  if (guidance) {
    return guidance;
  }

  if (errorCode === "no-speech") {
    return {
      title: "음성이 인식되지 않았어요",
      body: "조용한 곳에서 문장을 또박또박 말하고 다시 시도해 주세요.",
    };
  }

  return {
    title: "발음을 평가하지 못했어요",
    body: "마이크 상태를 확인하고 다시 시도해 주세요.",
  };
}

export function SentencePronunciationChallenge({
  question,
  speech,
  onReplay,
  onNext,
  isLastQuestion,
}) {
  const recognition = useSpeechRecognition({
    lang: "en-US",
    maxAlternatives: 3,
    interimResults: true,
    onDeviceQuality: "dictation",
  });
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState(null);
  const [challengeError, setChallengeError] = useState("");
  const attemptStartedRef = useRef(false);

  useEffect(() => {
    if (status === "listening" && recognition.listening) {
      attemptStartedRef.current = true;
    }
  }, [recognition.listening, status]);

  useEffect(() => {
    if (status === "listening" && recognition.error) {
      attemptStartedRef.current = false;
      setChallengeError(recognition.error);
      setStatus("error");
    }
  }, [recognition.error, status]);

  useEffect(() => {
    if (status !== "listening" || recognition.listening) {
      return;
    }

    // start 이벤트가 오기 전에는 아직 인식이 시작되지 않은 상태이므로
    // 무음(no-speech)으로 판단하지 않고 기다린다.
    if (recognition.error || !attemptStartedRef.current) {
      return;
    }

    attemptStartedRef.current = false;

    if (recognition.candidates.length === 0) {
      setChallengeError("no-speech");
      setStatus("error");
      return;
    }

    const nextResult = evaluateSentencePronunciation({
      expectedText: question.text,
      candidates: recognition.candidates,
      transcript: recognition.transcript,
    });

    setResult(nextResult);
    setStatus("scored");
  }, [
    question.text,
    recognition.candidates,
    recognition.error,
    recognition.listening,
    recognition.transcript,
    status,
  ]);

  function startAttempt() {
    if (!recognition.supported) {
      return;
    }

    speech?.cancel?.();
    recognition.reset();
    attemptStartedRef.current = false;
    setResult(null);
    setChallengeError("");
    setStatus("listening");

    const started = recognition.start();
    if (!started) {
      setChallengeError("speech-recognition-start-failed");
      setStatus("error");
    }
  }

  function startLocalAttempt() {
    if (!recognition.localSupported || recognition.localPreparing) {
      return;
    }

    speech?.cancel?.();
    recognition.reset();
    attemptStartedRef.current = false;
    setResult(null);
    setChallengeError("");
    setStatus("listening");
    void recognition.startLocal();
  }

  function cancelAttempt() {
    recognition.stop();
    recognition.reset();
    attemptStartedRef.current = false;
    setResult(null);
    setChallengeError("");
    setStatus("idle");
  }

  function handleNext() {
    recognition.stop();
    recognition.reset();
    attemptStartedRef.current = false;
    onNext?.();
  }

  function handleReplay() {
    if (recognition.listening) {
      return;
    }

    onReplay?.();
  }

  const ttsSupported = Boolean(speech?.supported);
  const grade = result ? getPronunciationGrade(result.score) : null;
  const errorMessage =
    status === "error"
      ? getChallengeErrorMessage(challengeError, recognition.browserName)
      : null;
  const nextLabel = isLastQuestion ? "결과 보기" : "다음 문장";
  const skipLabel = isLastQuestion
    ? "발음 도전 건너뛰고 결과 보기"
    : "발음 도전 건너뛰고 다음 문장";
  const isSkipAction =
    recognition.supported && (status === "idle" || status === "listening");
  const isNextPrimary =
    !recognition.supported || status === "scored" || status === "error";

  return (
    <section
      className="sentence-pronunciation-card"
      aria-labelledby="sentence-pronunciation-title"
    >
      <div className="sentence-pronunciation-head">
        <div>
          <p className="mode-label">Pronunciation Challenge</p>
          <h3 id="sentence-pronunciation-title">발음 도전하기</h3>
        </div>
        <button
          type="button"
          className="secondary-button"
          onClick={handleReplay}
          disabled={!ttsSupported || recognition.listening}
        >
          {ttsSupported ? "문장 다시 듣기" : "문장 듣기 사용 불가"}
        </button>
      </div>

      <p className="question-copy">
        완성한 문장을 소리 내어 읽고 정확도를 확인해 보세요. 마이크 버튼을 누른
        뒤 문장을 끝까지 말하면 인식 결과로 점수를 계산합니다.
      </p>

      <p className="sentence-pronunciation-sentence">{question.text}</p>

      {!recognition.supported ? (
        <p className="inline-hint warning-hint" role="note">
          이 브라우저에서는 발음 인식을 사용할 수 없어요. Chrome 또는 Edge에서
          열면 발음 도전을 할 수 있습니다. 지금은 다음 문장으로 넘어갈 수 있어요.
        </p>
      ) : null}

      {recognition.supported && status === "listening" ? (
        <div
          className="sentence-pronunciation-listening"
          role="status"
          aria-live="polite"
        >
          <strong>
            {recognition.localPreparing
              ? "기기 내 음성 인식을 준비하고 있어요..."
              : "듣고 있어요..."}
          </strong>
          <p>
            {recognition.localPreparing
              ? "처음 한 번만 영어 음성 인식 팩을 내려받습니다."
              : recognition.interimTranscript ||
                "문장을 또박또박 끝까지 말해 보세요."}
          </p>
        </div>
      ) : null}

      {status === "error" && errorMessage ? (
        <div className="sentence-pronunciation-error" role="alert">
          <strong>{errorMessage.title}</strong>
          <p>{errorMessage.body}</p>
          {recognition.localSupported
            && !recognition.usingOnDevice
            && canOfferOnDeviceRetry(challengeError) ? (
              <div className="toolbar-row">
                <button
                  type="button"
                  className="primary-button gi-pulse"
                  onClick={startLocalAttempt}
                >
                  기기에서 음성 인식으로 계속하기
                </button>
              </div>
            ) : null}
        </div>
      ) : null}

      {status === "scored" && result && grade ? (
        <div className="sentence-pronunciation-result" aria-live="polite">
          <div className={`sentence-pronunciation-score is-${grade.tone}`}>
            <span>정확도</span>
            <strong>{result.score}점</strong>
            <p>{grade.label}</p>
            <small>{grade.message}</small>
          </div>

          <div className="sentence-pronunciation-details">
            <p className="sentence-pronunciation-recognized">
              <span>인식된 문장</span>
              <strong>“{result.recognizedText}”</strong>
            </p>

            <ul
              className="sentence-pronunciation-words"
              aria-label="단어별 발음 인식 결과"
            >
              {result.wordResults.map((entry, index) => (
                <li
                  key={`${entry.word}-${index}`}
                  className={`sentence-pronunciation-word is-${entry.status}`}
                  aria-label={`${entry.word}: ${
                    entry.status === "misheard"
                      ? `${WORD_STATUS_LABELS[entry.status]} (${entry.heard})`
                      : WORD_STATUS_LABELS[entry.status]
                  }`}
                >
                  <span aria-hidden="true">
                    {entry.status === "correct"
                      ? "✓"
                      : entry.status === "misheard"
                        ? "↺"
                        : "–"}
                  </span>
                  <span>{entry.word}</span>
                  {entry.status === "misheard" ? (
                    <small>({entry.heard})</small>
                  ) : null}
                </li>
              ))}
            </ul>

            {result.extraWords.length > 0 ? (
              <p className="inline-hint">
                추가로 인식된 단어: {result.extraWords.join(", ")}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="toolbar-row sentence-pronunciation-actions">
        {recognition.supported && status === "idle" ? (
          <button
            type="button"
            className="primary-button gi-pulse"
            onClick={startAttempt}
          >
            마이크로 말하기
          </button>
        ) : null}

        {recognition.supported && status === "listening" ? (
          <button
            type="button"
            className="ghost-button"
            onClick={cancelAttempt}
          >
            말하기 취소
          </button>
        ) : null}

        {recognition.supported && status === "scored" ? (
          <button
            type="button"
            className="secondary-button"
            onClick={startAttempt}
          >
            다시 발음하기
          </button>
        ) : null}

        {recognition.supported && status === "error" ? (
          <button
            type="button"
            className="secondary-button"
            onClick={startAttempt}
          >
            다시 시도하기
          </button>
        ) : null}

        <button
          type="button"
          className={
            isNextPrimary ? "primary-button gi-pulse" : "ghost-button"
          }
          onClick={handleNext}
        >
          {isSkipAction ? skipLabel : nextLabel}
        </button>
      </div>
    </section>
  );
}
