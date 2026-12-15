import { ProgressBar } from "../ProgressBar.jsx";
import { SpeechRateToggle } from "../SpeechRateToggle.jsx";
import { isBoardComplete } from "../../utils/sentenceOrder.js";
import { SentencePronunciationChallenge } from "./SentencePronunciationChallenge.jsx";
import { SentenceTokenBoard } from "./SentenceTokenBoard.jsx";

function getFeedbackMessage({ isComplete, feedback, question }) {
  if (feedback === "correct") {
    return {
      tone: "correct",
      title: "정답이에요!",
      copy: question?.text ? `완성한 문장: ${question.text}` : "문장을 다시 한 번 들어 보세요.",
    };
  }

  if (feedback === "incorrect") {
    return {
      tone: "incorrect",
      title: "아직 순서가 맞지 않아요.",
      copy: "단어 카드를 다시 옮겨 순서를 맞춰 보세요.",
    };
  }

  if (isComplete) {
    return {
      tone: "ready",
      title: "모든 카드를 놓았어요.",
      copy: "확인을 눌러 문장 순서가 맞는지 확인해 보세요.",
    };
  }

  return {
    tone: "idle",
    title: "문장을 듣고 순서대로 놓아 보세요.",
    copy: "마지막 문장 부호 카드도 꼭 답안에 넣어야 해요.",
  };
}

export function SentenceOrderPlayCard({
  question,
  questionIndex,
  totalQuestions,
  firstTryCount,
  board,
  feedback,
  speech,
  studentGrade,
  speechMessage,
  pronunciationOpen = false,
  onReplay,
  onToggleToken,
  onMoveToken,
  onPlaceToken,
  onCheck,
  onNext,
  onOpenPronunciation,
}) {
  const isComplete = isBoardComplete(board);
  const isCorrect = feedback === "correct";
  const isLastQuestion = questionIndex === totalQuestions - 1;
  const isSpeaking = Boolean(speech?.speaking);
  const ttsSupported = Boolean(speech?.supported);
  const message = getFeedbackMessage({ isComplete, feedback, question });

  return (
    <div className="sentence-order-play">
      <div className="sentence-play-top">
        <div className="sentence-play-progress">
          <p className="mode-label">Sentence {questionIndex + 1}</p>
          <h3>
            {questionIndex + 1} / {totalQuestions} 문장
          </h3>
          {question?.sourceUnitLabel ? (
            <span className="sentence-source-chip">{question.sourceUnitLabel}</span>
          ) : null}
        </div>
        <div className="sentence-play-stats">
          <span>한 번에 맞힌 문장</span>
          <strong>{firstTryCount}개</strong>
        </div>
      </div>

      <ProgressBar value={questionIndex + (isCorrect ? 1 : 0)} max={totalQuestions} />

      <div className="sentence-listen-row">
        <button
          type="button"
          className="secondary-button gi-pulse"
          onClick={onReplay}
          disabled={!ttsSupported || isSpeaking}
        >
          {!ttsSupported ? "문장 듣기 사용 불가" : isSpeaking ? "읽는 중..." : "다시 듣기"}
        </button>
        {ttsSupported ? (
          <SpeechRateToggle speech={speech} studentGrade={studentGrade} />
        ) : null}
      </div>

      {speechMessage ? (
        <p className="inline-hint warning-hint" role="alert">
          {speechMessage}
        </p>
      ) : null}

      <p className="question-copy sentence-play-copy">
        문장을 듣고 단어와 마지막 문장 부호를 알맞은 순서로 놓아 보세요.
      </p>

      <SentenceTokenBoard
        board={board}
        disabled={isCorrect}
        onToggleToken={onToggleToken}
        onMoveToken={onMoveToken}
        onPlaceToken={onPlaceToken}
      />

      <div
        className={`feedback-card sentence-feedback sentence-feedback-${message.tone}`}
        aria-live="polite"
      >
        <p>
          <strong>{message.title}</strong>
        </p>
        <p>{message.copy}</p>
      </div>

      {isCorrect && pronunciationOpen ? (
        <SentencePronunciationChallenge
          question={question}
          speech={speech}
          onReplay={onReplay}
          onNext={onNext}
          isLastQuestion={isLastQuestion}
        />
      ) : null}

      {!(isCorrect && pronunciationOpen) ? (
        <div className="toolbar-row sentence-play-actions">
          {isCorrect ? (
            <>
              <button
                type="button"
                className="primary-button gi-pulse"
                onClick={onOpenPronunciation}
              >
                발음 도전하기
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={onNext}
              >
                {isLastQuestion ? "결과 보기" : "다음 문장"}
              </button>
            </>
          ) : (
            <button
              type="button"
              className={`primary-button${isComplete ? " gi-pulse" : ""}`}
              onClick={onCheck}
              disabled={!isComplete}
            >
              확인
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
