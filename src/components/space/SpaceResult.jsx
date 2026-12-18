import { useState } from "react";
import {
  getSpaceReviewStatusLabel,
} from "../../utils/spaceVoyage.js";
import { playMarbleSpeech } from "../../utils/marbleSpeech.js";
import { SpaceCruiserIcon, SpeakerIcon } from "./SpaceIcons.jsx";

export function SpaceResult({
  summary,
  prepared,
  speech,
  onPlayAgain,
  onChangeUnits,
  onHome,
}) {
  const [speakingId, setSpeakingId] = useState("");
  const [speakError, setSpeakError] = useState("");
  const allFirstTry = summary.firstTryCorrect === summary.total;

  async function handleSpeak(item) {
    if (speakingId) {
      return;
    }

    setSpeakingId(item.questionId);
    setSpeakError("");
    const spoken = await playMarbleSpeech(speech, item.word, { rate: 0.84 });

    if (!spoken) {
      setSpeakError(
        "소리를 재생하지 못했어요. 화면의 영어 단어를 눈으로 확인해 주세요.",
      );
    }

    setSpeakingId("");
  }

  return (
    <section className="space-page space-result" aria-labelledby="space-result-title">
      <div className="space-result-hero">
        <div className="space-result-orbit" aria-hidden="true">
          <span className="space-result-orbit-ring" />
          <span className="space-result-planet" />
          <SpaceCruiserIcon className="space-result-cruiser" />
          <span className="space-result-spark space-result-spark-a">✦</span>
          <span className="space-result-spark space-result-spark-b">✦</span>
          <span className="space-result-spark space-result-spark-c">✧</span>
        </div>

        <p className="mode-label">Mission Complete</p>
        <h2 id="space-result-title">
          <span aria-hidden="true">🪐</span> 우주 여행 성공!
        </h2>
        <p className="space-result-subtitle">
          {prepared.grade}학년 {prepared.units.join(", ")}단원 ·{" "}
          {summary.total}개 단어를 모두 만났어요.
        </p>

        <div className="space-result-stats" aria-label="여행 기록">
          <div className="space-result-stat">
            <span>점수</span>
            <strong>{summary.score}</strong>
            <small>점</small>
          </div>
          <div className="space-result-stat">
            <span>한 번에 맞힌 단어</span>
            <strong>
              {summary.firstTryCorrect}
              <small> / {summary.total}</small>
            </strong>
            <small>개</small>
          </div>
          {/* Keep the count unit separate so the large number stays aligned with other stats. */}
          <div className="space-result-stat">
            <span>최고 연속 정답</span>
            <strong>{summary.bestCombo}</strong>
            <small>연속</small>
          </div>
          <div className="space-result-stat">
            <span>모은 별</span>
            <strong>{summary.starsCollected}</strong>
            <small>개</small>
          </div>
        </div>

        <p className="space-result-encouragement">
          {allFirstTry
            ? "모든 단어를 한 번에 맞혔어요. 멋진 항해였어요!"
            : `다시 확인한 단어 ${summary.retryCount}개는 아래에서 뜻과 발음을 다시 볼 수 있어요.`}
        </p>
      </div>

      <div className="space-surface space-result-review">
        <div className="space-result-review-head">
          <div>
            <p className="mode-label">Word Log</p>
            <h3>이번 여행 단어 정리</h3>
          </div>
          <div className="space-result-progress">
            <span>
              한 번에 맞힌 단어 <strong>{summary.firstTryCorrect}</strong> /{" "}
              {summary.total}
            </span>
            <div
              className="space-result-progress-track"
              role="progressbar"
              aria-label="한 번에 맞힌 단어"
              aria-valuemin={0}
              aria-valuemax={summary.total}
              aria-valuenow={summary.firstTryCorrect}
            >
              <span style={{ width: `${summary.accuracy}%` }} />
            </div>
          </div>
        </div>

        <ul className="space-review-list">
          {summary.review.map((item) => {
            const isSpeaking = speakingId === item.questionId;
            const statusLabel = getSpaceReviewStatusLabel(item);

            return (
              <li
                key={item.questionId}
                className={`space-review-item${item.firstTry ? " is-first-try" : " is-retry"}`}
              >
                <div className="space-review-copy">
                  <div className="space-review-word-row">
                    <strong lang="en">{item.word}</strong>
                    <span className="space-review-status">
                      <span aria-hidden="true">{item.firstTry ? "✓ " : "↻ "}</span>
                      {statusLabel}
                    </span>
                  </div>
                  <p className="space-review-meaning" lang="ko">
                    {item.meaning}
                  </p>
                  <span className="space-review-meta">
                    {item.unit ? `${item.unit}단원` : "오늘의 단어"}
                    {item.points > 0 ? ` · +${item.points}점` : ""}
                  </span>
                </div>
                <button
                  type="button"
                  className="space-speak-button"
                  onClick={() => handleSpeak(item)}
                  disabled={Boolean(speakingId)}
                  aria-label={`${item.word} 발음 듣기`}
                >
                  <SpeakerIcon />
                  <span>{isSpeaking ? "읽는 중..." : "발음 듣기"}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {speakError ? (
          <p className="space-speak-error" role="alert">
            {speakError}
          </p>
        ) : null}
      </div>

      <div className="space-action-row space-result-actions">
        <button
          type="button"
          className="primary-button btn-pulse"
          onClick={onPlayAgain}
        >
          같은 단원으로 다시 여행
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={onChangeUnits}
        >
          단원 다시 고르기
        </button>
        <button type="button" className="ghost-button" onClick={onHome}>
          홈으로
        </button>
      </div>
    </section>
  );
}
