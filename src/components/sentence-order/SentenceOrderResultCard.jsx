export function SentenceOrderResultCard({
  summary,
  unitLabels = [],
  onRetry,
  onBack,
}) {
  const unitCopy = unitLabels.length > 0 ? unitLabels.join(", ") : "";

  return (
    <article className="result-card sentence-order-result-card">
      <p className="mode-label">Sentence Order Complete</p>
      <h3>문장 순서 맞추기 완료</h3>
      <p className="result-score">
        {summary.firstTryCount} / {summary.totalQuestions}
      </p>
      <p className="result-copy">
        {summary.totalQuestions}개 문장 중 {summary.firstTryCount}개를 한 번에
        맞혔어요. 첫 시도 정답률은 {summary.firstTryRate}%입니다.
      </p>

      <div className="word-typing-rule-grid sentence-result-stats">
        <article className="word-typing-rule-card">
          <span>전체 문장</span>
          <strong>{summary.totalQuestions}개</strong>
        </article>
        <article className="word-typing-rule-card">
          <span>한 번에 맞힌 문장</span>
          <strong>{summary.firstTryCount}개</strong>
        </article>
        <article className="word-typing-rule-card">
          <span>첫 시도 정답률</span>
          <strong>{summary.firstTryRate}%</strong>
        </article>
        <article className="word-typing-rule-card">
          <span>다시 시도</span>
          <strong>{summary.totalRetryCount}회</strong>
        </article>
      </div>

      {unitCopy ? (
        <p className="inline-hint">연습한 단원: {unitCopy}</p>
      ) : null}

      <div className="toolbar-row">
        <button type="button" className="primary-button gi-pulse" onClick={onRetry}>
          다시 도전
        </button>
        <button type="button" className="ghost-button" onClick={onBack}>
          홈으로
        </button>
      </div>
    </article>
  );
}
