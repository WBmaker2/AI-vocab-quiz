import { useEffect, useEffectEvent, useRef, useState } from "react";
import { objectParticle } from "../../utils/koreanParticle.js";
import {
  formatMarbleMoney,
  getMarbleSpace,
  getMarbleToken,
} from "../../utils/marbleBoard.js";
import {
  getMarbleChoiceAutoSpeech,
  getMarbleEnglishExpression,
  getMarbleQuestionAutoSpeech,
  playMarbleSpeech,
} from "../../utils/marbleSpeech.js";

const OPTION_LETTERS = ["A", "B", "C", "D"];
const DIALOG_TITLE_ID = "marble-dialog-title";

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => element.offsetParent !== null);
}

function getContextLabel({ pending, resolution, space }) {
  if (pending) {
    if (pending.kind === "rent") {
      return space.name;
    }

    if (pending.kind === "bonus") {
      return `${space.name} · 보너스 문제`;
    }

    return `${space.name} · 주인 없는 땅`;
  }

  if (resolution?.ownerId) {
    return space.name;
  }

  if (resolution?.question) {
    return `${space.name} · ${resolution.judgedBy === "friends" ? "읽기 문제" : "영어 문제"}`;
  }

  return space.name;
}

export function MarbleQuestionDialog({
  phase,
  pending,
  resolution,
  currentPlayer,
  players,
  speech,
  startRewardNote = false,
  isFinalTurn = false,
  onChoiceAnswer,
  onReadingJudge,
  onBuy,
  onSkip,
  onNextTurn,
}) {
  const dialogRef = useRef(null);
  const judgePanelRef = useRef(null);
  const speechRef = useRef(speech);
  speechRef.current = speech;
  const activeSpeechRef = useRef(null);
  const speechRunRef = useRef(0);
  const lastChoiceSpokenRef = useRef("");
  const autoSpokenKeysRef = useRef(new Set());
  const [readingStage, setReadingStage] = useState("ready");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakError, setSpeakError] = useState("");
  const question = pending?.question ?? resolution?.question ?? null;
  const questionId = question?.id ?? "";
  const readingRetries = pending?.readingRetries ?? 0;
  const readingRetryUsed = readingRetries > 0;
  const space = getMarbleSpace(pending?.spaceIndex ?? resolution?.spaceIndex ?? 0);
  const ownerPlayer = pending?.ownerId
    ? players.find((player) => player.id === pending.ownerId) ?? null
    : null;
  const feedbackOwnerPlayer = resolution?.ownerId
    ? players.find((player) => player.id === resolution.ownerId) ?? null
    : null;
  const contextLabel = getContextLabel({
    pending,
    resolution,
    space,
  });

  useEffect(() => {
    setReadingStage("ready");
    setSpeakError("");
  }, [phase, questionId]);

  const triggerAutoSpeech = useEffectEvent(() => {
    if (phase === "feedback" && resolution?.question) {
      const key = `feedback:${questionId}:${resolution.outcome ?? ""}:${resolution.spaceIndex ?? ""}`;

      if (autoSpokenKeysRef.current.has(key)) {
        return;
      }

      autoSpokenKeysRef.current.add(key);
      void autoSpeakFeedback(resolution.question);
      return;
    }

    if (phase === "question" && question?.type === "en-to-ko") {
      const key = `question:${questionId}`;

      if (autoSpokenKeysRef.current.has(key)) {
        return;
      }

      const text = getMarbleQuestionAutoSpeech(question);

      if (!text) {
        return;
      }

      autoSpokenKeysRef.current.add(key);
      void speakText(text, 0.86);
    }
  });

  useEffect(() => {
    triggerAutoSpeech();
  }, [
    phase,
    questionId,
    pending?.question?.type,
    resolution?.outcome,
    resolution?.spaceIndex,
  ]);

  useEffect(() => {
    const speechHolder = speechRef;

    return () => {
      speechHolder.current?.cancel?.();
    };
  }, []);

  useEffect(() => {
    const node = dialogRef.current;

    if (!node) {
      return undefined;
    }

    node.focus({ preventScroll: true });

    function handleKeyDown(event) {
      if (event.key !== "Tab") {
        return;
      }

      const focusable = getFocusableElements(node);

      if (focusable.length === 0) {
        event.preventDefault();
        node.focus({ preventScroll: true });
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === node)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    node.addEventListener("keydown", handleKeyDown);
    return () => {
      node.removeEventListener("keydown", handleKeyDown);
    };
  }, [phase, questionId]);

  useEffect(() => {
    if (phase === "question" && readingStage === "judging") {
      judgePanelRef.current?.focus?.({ preventScroll: true });
    }
  }, [phase, readingStage]);

  useEffect(() => {
    if (phase === "question" && readingStage === "ready" && readingRetryUsed) {
      dialogRef.current?.focus({ preventScroll: true });
    }
  }, [phase, readingStage, readingRetryUsed]);

  async function speakText(text, rate) {
    const runId = speechRunRef.current + 1;
    speechRunRef.current = runId;
    setIsSpeaking(true);
    setSpeakError("");
    const run = playMarbleSpeech(speech, text, { rate });
    activeSpeechRef.current = run;
    const spoken = await run;

    if (speechRunRef.current !== runId) {
      return spoken;
    }

    if (activeSpeechRef.current === run) {
      activeSpeechRef.current = null;
    }

    if (!spoken) {
      setSpeakError(
        "소리를 재생하지 못했어요. 화면의 영어를 눈으로 확인해 주세요.",
      );
    }

    setIsSpeaking(false);
    return spoken;
  }

  async function autoSpeakFeedback(feedbackQuestion) {
    const text = getMarbleEnglishExpression(feedbackQuestion);

    if (!text) {
      return;
    }

    const chosenWord = lastChoiceSpokenRef.current;

    if (chosenWord) {
      lastChoiceSpokenRef.current = "";

      if (
        chosenWord.toLocaleLowerCase("en-US") ===
        text.toLocaleLowerCase("en-US")
      ) {
        return;
      }

      const activeRun = activeSpeechRef.current;

      if (activeRun) {
        await activeRun.catch(() => false);
      }
    }

    await speakText(text, 0.86);
  }

  function handleChoiceClick(optionIndex) {
    const autoSpeech = getMarbleChoiceAutoSpeech(question, optionIndex);

    if (autoSpeech) {
      lastChoiceSpokenRef.current = autoSpeech;
      void speakText(autoSpeech, 0.86);
    }

    onChoiceAnswer(optionIndex);
  }

  async function handleConfirmReading() {
    setReadingStage("judging");
    await speakText(question?.targetText ?? question?.prompt ?? "", 0.84);
  }

  async function handleReplayReading() {
    await speakText(question?.targetText ?? question?.prompt ?? "", 0.84);
  }

  function handleReadingJudgeClick(correct) {
    const outcome = onReadingJudge(correct);

    if (outcome === "retry") {
      setReadingStage("ready");
      setIsSpeaking(false);
      setSpeakError("");
    }
  }

  async function handleFeedbackSpeech() {
    if (!question) {
      return;
    }

    const text = getMarbleEnglishExpression(question);

    if (!text) {
      return;
    }

    await speakText(text, 0.86);
  }

  function renderOwnerBanner(owner, compact = false) {
    if (!owner) {
      return null;
    }

    const ownerToken = getMarbleToken(owner.tokenId);

    return (
      <div
        className={`marble-owner-banner${compact ? " is-compact" : ""}`}
        style={{ "--owner-color": ownerToken.color }}
      >
        <span className="marble-owner-token" aria-hidden="true">
          {ownerToken.icon}
        </span>
        <div className="marble-owner-copy">
          <span className="marble-owner-label">
            {compact ? space.name : `${space.name}에 도착!`}
          </span>
          <strong className="marble-owner-name">{owner.name}의 땅</strong>
        </div>
        {!compact ? (
          <span className="marble-owner-hint">문제를 맞히면 사용료 반값!</span>
        ) : null}
      </div>
    );
  }

  function renderQuestionPhase() {
    if (!pending || !question) {
      return null;
    }

    if (question.type === "reading") {
      const isSentence = question.mode === "sentence";

      return (
        <div
          className="marble-dialog-body"
          data-question-type="reading"
          data-reading-retries={readingRetries}
        >
          <p className="marble-dialog-kicker">
            읽기 문제 · {contextLabel}
          </p>
          <h2 id={DIALOG_TITLE_ID}>{question.promptLabel}</h2>
          {startRewardNote ? (
            <p className="marble-bonus-note">
              🚩 출발점을 지나 +$500을 받았어요.
            </p>
          ) : null}
          {pending.kind === "rent" ? renderOwnerBanner(ownerPlayer) : null}

          <div
            className={`marble-prompt-card${isSentence ? " is-sentence" : " is-word"}`}
          >
            <p className="marble-prompt-text" lang="en">
              {question.prompt}
            </p>
          </div>

          {readingStage === "ready" ? (
            <>
              {readingRetryUsed ? (
                <div className="marble-retry-banner" role="status">
                  <strong>한 번 더 도전!</strong>
                  <p>
                    친구들이 아쉽다고 판정했어요. 같은 문제를 다시 읽고{" "}
                    <strong>정답 확인</strong>을 눌러 보세요. 이번이 마지막
                    기회예요.
                  </p>
                </div>
              ) : (
                <p className="marble-dialog-help">
                  먼저 소리 내어 읽어 보세요. 다 읽은 뒤{" "}
                  <strong>정답 확인</strong>을 누르면 TTS가 영어를 읽어 주고,
                  함께하는 친구들이 정답을 판정해요.
                </p>
              )}
              <div className="marble-dialog-actions">
                <button
                  type="button"
                  className="primary-button btn-pulse"
                  onClick={handleConfirmReading}
                >
                  정답 확인
                </button>
              </div>
            </>
          ) : (
            <div
              ref={judgePanelRef}
              className="marble-judge-panel"
              tabIndex={-1}
              aria-label="친구들 읽기 판정"
            >
              {readingRetryUsed ? (
                <p className="marble-retry-chip">
                  마지막 도전 · 이번 판정이 최종 결과예요
                </p>
              ) : null}
              <p className="marble-speaking-status" role="status" aria-live="polite">
                {isSpeaking
                  ? "🔊 TTS가 영어를 읽어 주고 있어요..."
                  : "읽어 주기 완료! 친구들이 판정해 주세요."}
              </p>
              {speakError ? (
                <p className="marble-speak-error" role="alert">
                  {speakError}
                </p>
              ) : null}

              <div className="marble-judge-actions">
                <button
                  type="button"
                  className="primary-button"
                  disabled={isSpeaking}
                  onClick={() => handleReadingJudgeClick(true)}
                >
                  정답
                </button>
                <button
                  type="button"
                  className="secondary-button marble-wrong-button"
                  disabled={isSpeaking}
                  onClick={() => handleReadingJudgeClick(false)}
                >
                  오답
                </button>
              </div>
              <button
                type="button"
                className="ghost-button marble-replay-button"
                disabled={isSpeaking}
                onClick={handleReplayReading}
              >
                {isSpeaking ? "읽는 중..." : "🔊 다시 듣기"}
              </button>
              <p className="marble-judge-hint">
                친구들이 잘 읽었다고 생각하면 <strong>정답</strong>, 틀렸다고
                생각하면 <strong>오답</strong>을 눌러 주세요.
              </p>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="marble-dialog-body" data-question-type={question.type}>
        <p className="marble-dialog-kicker">4지선다 · {contextLabel}</p>
        <h2 id={DIALOG_TITLE_ID}>{question.promptLabel}</h2>
        {startRewardNote ? (
          <p className="marble-bonus-note">
            🚩 출발점을 지나 +$500을 받았어요.
          </p>
        ) : null}
        {pending.kind === "rent" ? renderOwnerBanner(ownerPlayer) : null}

        <div className="marble-prompt-card is-word">
          <p
            className="marble-prompt-text"
            lang={question.type === "en-to-ko" ? "en" : "ko"}
          >
            {question.prompt}
          </p>
        </div>

        <div className="marble-choice-grid" role="group" aria-label="보기">
          {question.options.map((option, optionIndex) => (
            <button
              key={`${optionIndex}-${option}`}
              type="button"
              className="marble-choice-button"
              data-option-index={optionIndex}
              onClick={() => handleChoiceClick(optionIndex)}
            >
              <span className="marble-choice-letter" aria-hidden="true">
                {OPTION_LETTERS[optionIndex] ?? optionIndex + 1}
              </span>
              <span
                className="marble-choice-text"
                lang={question.type === "en-to-ko" ? "ko" : "en"}
              >
                {option}
              </span>
            </button>
          ))}
        </div>
        <p className="marble-dialog-help">
          보기 하나를 누르면 바로 정답을 확인해요.
        </p>
      </div>
    );
  }

  function renderPurchasePhase() {
    if (!pending || !question || pending.kind !== "property") {
      return null;
    }

    const remainingCash = Math.max(0, (currentPlayer?.cash ?? 0) - space.price);

    return (
      <div className="marble-dialog-body" data-question-type={question.type}>
        <p className="marble-dialog-kicker">땅 구매 · {space.name}</p>
        <h2 id={DIALOG_TITLE_ID}>정답! 이 땅을 살까요?</h2>
        {question.type === "reading" && readingRetryUsed ? (
          <p className="marble-retry-success" role="status">
            🎉 두 번째 도전에서 성공했어요!
          </p>
        ) : null}

        <div className="marble-purchase-card">
          <span className="marble-purchase-icon" aria-hidden="true">
            {space.icon}
          </span>
          <div className="marble-purchase-copy">
            <strong>{space.name}</strong>
            <span>
              구매가 <b>{formatMarbleMoney(space.price)}</b> · 사용료{" "}
              {formatMarbleMoney(space.rent)}
            </span>
            <span>
              지금 현금 {formatMarbleMoney(currentPlayer?.cash ?? 0)} → 구매 후{" "}
              {formatMarbleMoney(remainingCash)}
            </span>
          </div>
        </div>

        <div className="marble-answer-recap">
          {question.type === "reading" ? (
            <>
              <p className="marble-recap-reading" lang="en">
                {question.targetText || question.prompt}
              </p>
              {question.word && question.meaning ? (
                <p>뜻: {question.meaning}</p>
              ) : null}
              {question.mode === "word" && question.exampleSentence ? (
                <p className="marble-example" lang="en">
                  “{question.exampleSentence}”
                </p>
              ) : null}
            </>
          ) : (
            <>
              {question.type === "en-to-ko" ? (
                <p>
                  <strong lang="en">{question.word}</strong> = {question.meaning}
                </p>
              ) : (
                <p>
                  {question.meaning} ={" "}
                  <strong lang="en">{question.word}</strong>
                </p>
              )}
              {question.exampleSentence ? (
                <p className="marble-example" lang="en">
                  “{question.exampleSentence}”
                </p>
              ) : null}
            </>
          )}
        </div>

        <div className="marble-dialog-actions">
          <button
            type="button"
            className="primary-button btn-pulse"
            onClick={onBuy}
          >
            이 땅 구매하기 · {formatMarbleMoney(space.price)}
          </button>
          <button type="button" className="secondary-button" onClick={onSkip}>
            건너뛰기
          </button>
        </div>
      </div>
    );
  }

  function renderFeedbackPhase() {
    if (!resolution) {
      return null;
    }

    const tone = resolution.tone ?? "neutral";
    const toneIcon = tone === "good" ? "🎉" : tone === "bad" ? "💡" : "📍";
    const sold = Array.isArray(resolution.sold) ? resolution.sold : [];
    const bankCovered = Number(resolution.bankCovered) || 0;
    const isReading = question?.type === "reading";
    const isFriendsJudge = resolution.judgedBy === "friends" || isReading;

    return (
      <div className="marble-dialog-body" data-question-type={question?.type ?? "neutral"}>
        <p className="marble-dialog-kicker">
          {resolution.correct === true
            ? "정답"
            : resolution.correct === false
              ? "오답"
              : "도착"}{" "}
          · {space.name}
        </p>
        <h2 id={DIALOG_TITLE_ID}>
          <span className="marble-tone-icon" aria-hidden="true">
            {toneIcon}
          </span>{" "}
          {resolution.title}
        </h2>
        <p className={`marble-resolution-message tone-${tone}`}>
          {resolution.message}
        </p>
        {startRewardNote &&
        resolution.outcome !== "start" &&
        resolution.outcome !== "airport" ? (
          <p className="marble-bonus-note">
            🚩 출발점을 지나 +$500을 받았어요.
          </p>
        ) : null}
        {feedbackOwnerPlayer ? renderOwnerBanner(feedbackOwnerPlayer, true) : null}

        {question ? (
          <div className={`marble-review-card tone-${tone}`}>
            {isFriendsJudge ? (
              <p className="marble-review-label">
                친구들 판정:{" "}
                <strong>{resolution.correct ? "정답" : "오답"}</strong>
              </p>
            ) : resolution.correct ? (
              <p className="marble-review-label">정답을 맞혔어요!</p>
            ) : (
              <p className="marble-review-label">
                내가 고른 답: <strong>{resolution.selectedText}</strong>
              </p>
            )}
            {isReading && resolution.usedRetry ? (
              <p
                className={`marble-retry-note${resolution.correct ? " is-success" : ""}`}
              >
                {resolution.correct
                  ? "두 번째 도전에서 성공했어요!"
                  : "두 번째 도전까지 아쉬웠어요. 정답을 다시 확인해 보세요."}
              </p>
            ) : null}

            {isReading ? (
              <>
                <p className="marble-review-answer" lang="en">
                  {question.targetText || question.prompt}
                </p>
                {question.word && question.meaning && question.mode === "word" ? (
                  <p className="marble-review-meaning">
                    <strong lang="en">{question.word}</strong> = {question.meaning}
                  </p>
                ) : null}
              </>
            ) : (
              <>
                <p className="marble-review-answer">
                  {question.type === "en-to-ko" ? (
                    <>
                      <strong lang="en">{question.word}</strong> ={" "}
                      {question.meaning}
                    </>
                  ) : (
                    <>
                      {question.meaning} ={" "}
                      <strong lang="en">{question.word}</strong>
                    </>
                  )}
                </p>
                {question.exampleSentence ? (
                  <p className="marble-example" lang="en">
                    “{question.exampleSentence}”
                  </p>
                ) : null}
              </>
            )}

            <div className="marble-review-actions">
              <button
                type="button"
                className="secondary-button marble-speak-button"
                disabled={isSpeaking}
                onClick={handleFeedbackSpeech}
              >
                {isSpeaking
                  ? "읽는 중..."
                  : isReading
                    ? "🔊 다시 듣기"
                    : "🔊 발음 듣기"}
              </button>
            </div>
            {speakError ? (
              <p className="marble-speak-error" role="alert">
                {speakError}
              </p>
            ) : null}
          </div>
        ) : null}

        {sold.length > 0 || bankCovered > 0 ? (
          <div className="marble-settlement" role="note">
            <strong>현금이 부족해 땅을 팔았어요</strong>
            <ul>
              {sold.map((entry) => (
                <li key={entry.spaceIndex}>
                  {entry.name}
                  {objectParticle(entry.name)} {formatMarbleMoney(entry.saleValue)}에
                  팔았어요. (구매가 {formatMarbleMoney(entry.price)}의 60%)
                </li>
              ))}
            </ul>
            {bankCovered > 0 ? (
              <p>
                그래도 부족한 {formatMarbleMoney(bankCovered)}은 은행이 대신
                냈어요.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="marble-dialog-actions">
          <button
            type="button"
            className="primary-button btn-pulse"
            onClick={onNextTurn}
          >
            {isFinalTurn ? "결과 보기" : "다음 차례"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="marble-overlay" role="presentation">
      <section
        ref={dialogRef}
        className={`marble-dialog marble-dialog-${phase}`}
        data-phase={phase}
        role="dialog"
        aria-modal="true"
        aria-labelledby={DIALOG_TITLE_ID}
        tabIndex={-1}
      >
        {phase === "question" ? renderQuestionPhase() : null}
        {phase === "purchase" ? renderPurchasePhase() : null}
        {phase === "feedback" ? renderFeedbackPhase() : null}
      </section>
    </div>
  );
}
