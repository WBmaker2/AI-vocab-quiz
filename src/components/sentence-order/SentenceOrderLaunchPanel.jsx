export function SentenceOrderLaunchPanel({
  sentenceUnits,
  selectedUnits,
  loading,
  error,
  onToggleUnit,
  onStart,
  onClose,
}) {
  const selectedEntries = sentenceUnits.filter((entry) =>
    selectedUnits.includes(entry.unit),
  );
  const totalSentenceCount = selectedEntries.reduce(
    (sum, entry) => sum + entry.count,
    0,
  );

  return (
    <article className="matching-launch-card sentence-launch-card">
      <div className="section-heading compact">
        <div>
          <p className="mode-label">Sentence Order</p>
          <h3>문장 순서 맞추기에 사용할 단원 선택</h3>
        </div>
      </div>
      <p className="question-copy">
        단어 세트를 불러온 단원의 문장이 기본으로 선택되어 있습니다. 같은
        학년의 다른 단원도 체크하면 여러 단원의 문장을 함께 풀 수 있습니다.
      </p>

      {sentenceUnits.length > 0 ? (
        <div
          className="matching-unit-grid sentence-unit-grid"
          role="group"
          aria-label="문장 순서 맞추기 단원 선택"
        >
          {sentenceUnits.map((entry) => {
            const checked = selectedUnits.includes(entry.unit);

            return (
              <label
                key={entry.unit}
                className={
                  checked
                    ? "matching-unit-option matching-unit-option-selected"
                    : "matching-unit-option"
                }
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleUnit(entry.unit)}
                  disabled={loading}
                />
                <span>
                  {entry.unit}단원 · {entry.count}문장
                </span>
              </label>
            );
          })}
        </div>
      ) : (
        <p className="inline-hint warning-hint">
          이 학년에는 아직 공개된 문장이 없습니다. 선생님께 문장 등록을 요청하세요.
        </p>
      )}

      {error ? (
        <p className="inline-hint warning-hint" role="alert">
          {error}
        </p>
      ) : null}

      <div className="toolbar-row">
        <button
          type="button"
          className={`primary-button${selectedUnits.length > 0 && !loading ? " gi-pulse" : ""}`}
          onClick={onStart}
          disabled={
            loading || selectedUnits.length === 0 || totalSentenceCount === 0
          }
        >
          {loading
            ? "문장 준비 중..."
            : selectedEntries.length > 0
              ? `${selectedEntries.length}개 단원 · ${totalSentenceCount}문장으로 시작`
              : "선택한 단원으로 시작"}
        </button>
        <button
          type="button"
          className="ghost-button"
          onClick={onClose}
          disabled={loading}
        >
          닫기
        </button>
      </div>
    </article>
  );
}
