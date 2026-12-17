import { useState } from "react";
import {
  formatMarbleMoney,
  getMarbleToken,
} from "../../utils/marbleBoard.js";
import { playMarbleSpeech } from "../../utils/marbleSpeech.js";

function getAttemptTypeLabel(attempt) {
  if (attempt.questionType === "reading") {
    return attempt.readingMode === "sentence" ? "문장 읽기" : "단어 읽기";
  }

  return attempt.questionType === "en-to-ko" ? "영어 → 뜻" : "뜻 → 영어";
}

function getAttemptSpeechText(attempt) {
  if (attempt.questionType === "reading") {
    return attempt.targetText || attempt.prompt;
  }

  return attempt.word || attempt.prompt;
}

function getRankMedal(rank) {
  if (rank === 1) {
    return "🥇";
  }

  if (rank === 2) {
    return "🥈";
  }

  if (rank === 3) {
    return "🥉";
  }

  return `${rank}위`;
}

export function MarbleResult({
  gameState,
  results,
  prepared,
  speech,
  onPlayAgain,
  onChangeSettings,
  onChooseUnits,
}) {
  const [speakingId, setSpeakingId] = useState("");
  const [speakError, setSpeakError] = useState("");
  const winnerSet = new Set(results.winnerIds);
  const winners = results.rankings.filter((row) => winnerSet.has(row.playerId));
  const winnerNames = winners.map((winner) => winner.name).join(", ");
  const winnerTokens = winners.map((winner) => getMarbleToken(winner.tokenId));
  const missedByQuestion = new Map();

  for (const attempt of gameState.attempts) {
    if (!attempt.correct && !missedByQuestion.has(attempt.questionId)) {
      missedByQuestion.set(attempt.questionId, attempt);
    }
  }

  const missedQuestions = Array.from(missedByQuestion.values()).slice(0, 8);
  const totalAttempts = gameState.attempts.length;
  const totalCorrect = gameState.attempts.filter(
    (attempt) => attempt.correct,
  ).length;

  async function handleSpeakMissed(attempt, index) {
    const speakId = `missed-${index}`;
    setSpeakingId(speakId);
    setSpeakError("");
    const spoken = await playMarbleSpeech(
      speech,
      getAttemptSpeechText(attempt),
      { rate: 0.86 },
    );

    if (!spoken) {
      setSpeakError("소리를 재생하지 못했어요.");
    }

    setSpeakingId("");
  }

  return (
    <section className="marble-result" aria-labelledby="marble-result-title">
      <div className="marble-result-hero">
        <p className="mode-label">Game Over</p>
        <div className="marble-winner-tokens" aria-hidden="true">
          {winnerTokens.map((token, index) => (
            <span
              key={`${token.id}-${index}`}
              className="marble-winner-token"
              style={{ "--token-color": token.color }}
            >
              {token.icon}
            </span>
          ))}
        </div>
        <h2 id="marble-result-title">
          🏆 영단어 마블 {results.isSharedWin ? "공동 우승!" : "우승!"}
        </h2>
        <p className="marble-winner-names">
          <strong>{winnerNames}</strong>
          {results.isSharedWin
            ? " 학생이 함께 우승했어요!"
            : " 학생이 총자산 1위를 차지했어요!"}
        </p>
        <div className="marble-summary-chips">
          <span>{prepared.grade}학년</span>
          <span>{prepared.units.join(", ")}단원</span>
          <span>{gameState.totalRounds}라운드</span>
          <span>
            문제 {totalAttempts}개 · 정답 {totalCorrect}개
          </span>
        </div>
      </div>

      <div className="marble-result-grid">
        <section className="marble-result-panel" aria-labelledby="marble-ranking-title">
          <h3 id="marble-ranking-title">최종 순위</h3>
          <ol className="marble-ranking-list">
            {results.rankings.map((row) => {
              const token = getMarbleToken(row.tokenId);
              const isWinner = winnerSet.has(row.playerId);

              return (
                <li
                  key={row.playerId}
                  className={`marble-ranking-row${isWinner ? " is-winner" : ""}`}
                  style={{ "--token-color": token.color }}
                >
                  <span className="marble-rank-medal" aria-label={`${row.rank}위`}>
                    {getRankMedal(row.rank)}
                  </span>
                  <span className="marble-rank-token" aria-hidden="true">
                    {token.icon}
                  </span>
                  <div className="marble-rank-player">
                    <strong>{row.name}</strong>
                    <span>
                      정답 {row.correct} · 오답 {row.wrong}
                    </span>
                  </div>
                  <div className="marble-rank-assets">
                    <strong>{formatMarbleMoney(row.netWorth)}</strong>
                    <span>
                      현금 {formatMarbleMoney(row.cash)} · 땅 {row.propertyCount}
                      개 ({formatMarbleMoney(row.propertyValue)})
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="marble-ranking-note">
            총자산 = 현금 + 가진 땅의 구매가 · 동점이면 정답 수, 땅 수 순으로
            순위를 정해요.
          </p>
        </section>

        <section className="marble-result-panel" aria-labelledby="marble-review-title">
          <h3 id="marble-review-title">📚 이번 게임 복습</h3>
          {missedQuestions.length > 0 ? (
            <>
              <p className="marble-review-intro">
                틀린 문제를 다시 보고 소리로 들어 보세요.
              </p>
              <ul className="marble-missed-list">
                {missedQuestions.map((attempt, index) => {
                  const speakId = `missed-${index}`;
                  const isSpeaking = speakingId === speakId;

                  return (
                    <li key={`${attempt.questionId}-${attempt.id}`}>
                      <div className="marble-missed-copy">
                        <span className="marble-missed-meta">
                          {getAttemptTypeLabel(attempt)} · {attempt.playerName}
                          {attempt.usedRetry ? " · 재도전 후 오답" : ""}
                        </span>
                        {attempt.questionType === "reading" ? (
                          <>
                            <strong lang="en">
                              {attempt.targetText || attempt.prompt}
                            </strong>
                            {attempt.word &&
                            attempt.meaning &&
                            attempt.readingMode === "word" ? (
                              <span>뜻: {attempt.meaning}</span>
                            ) : null}
                          </>
                        ) : (
                          <>
                            <strong lang="en">
                              {attempt.word || attempt.answerText}
                            </strong>
                            <span>
                              {attempt.meaning
                                ? `뜻: ${attempt.meaning}`
                                : `정답: ${attempt.answerText}`}
                            </span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        className="secondary-button marble-speak-button"
                        disabled={Boolean(speakingId)}
                        onClick={() => handleSpeakMissed(attempt, index)}
                      >
                        {isSpeaking ? "읽는 중..." : "🔊 다시 듣기"}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {speakError ? (
                <p className="marble-speak-error" role="alert">
                  {speakError}
                </p>
              ) : null}
            </>
          ) : (
            <p className="marble-perfect-note">
              🎉 이번 게임에서는 틀린 문제가 없었어요. 모두 멋지게 해냈어요!
              {totalAttempts === 0
                ? " 다음 게임에서는 문제에 도전해 보세요."
                : ""}
            </p>
          )}
        </section>
      </div>

      <div className="marble-action-row marble-result-actions">
        <button
          type="button"
          className="primary-button btn-pulse"
          onClick={onPlayAgain}
        >
          같은 단원으로 다시 하기
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={onChangeSettings}
        >
          설정 바꾸기
        </button>
        <button
          type="button"
          className="ghost-button"
          onClick={onChooseUnits}
        >
          단원 다시 고르기
        </button>
      </div>
    </section>
  );
}
