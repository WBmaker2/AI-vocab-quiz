import { GRADE_OPTIONS } from "../../constants/vocabulary.js";

export function MarbleLaunch({
  library,
  remoteConfigured,
  onPrepare,
  onBack,
}) {
  const {
    grade,
    setGrade,
    units,
    sentenceUnits,
    selectedUnits,
    unitsLoading,
    unitsError,
    toggleUnit,
    preparing,
    prepareError,
    prepared,
    reloadUnits,
  } = library;
  const sentenceCountByUnit = new Map(
    (sentenceUnits ?? []).map((entry) => [
      String(entry.unit),
      Number(entry.count) || 0,
    ]),
  );
  const locked = unitsLoading || preparing;
  const canPrepare =
    remoteConfigured && !locked && selectedUnits.length > 0;
  const selectedLabel =
    selectedUnits.length > 0
      ? `${selectedUnits.join(", ")}단원`
      : "아직 고르지 않았어요";

  return (
    <section className="marble-launch" aria-labelledby="marble-launch-title">
      <div className="marble-launch-card">
        <div className="marble-launch-heading">
          <div className="marble-launch-mark" aria-hidden="true">
            🎲
          </div>
          <div>
            <p className="mode-label">Step 1 · 문제 고르기</p>
            <h2 id="marble-launch-title">어떤 단원으로 게임을 할까요?</h2>
            <p className="marble-lead">
              같은 학년의 공개 단원을 한 개 이상 체크하면 그 단원의 단어와
              문장으로 문제를 만들어요.
            </p>
          </div>
        </div>

        {!remoteConfigured ? (
          <p className="inline-hint warning-hint" role="alert">
            Firebase 환경 변수가 없어서 공개 학습 자료를 불러올 수 없습니다.
          </p>
        ) : null}

        <div className="marble-launch-form">
          <label className="field marble-grade-field">
            <span>학년</span>
            <select
              value={grade}
              onChange={(event) => setGrade(event.target.value)}
              disabled={!remoteConfigured || locked}
            >
              {GRADE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <div className="marble-unit-section">
            <div className="marble-unit-heading">
              <strong>게임에 사용할 단원</strong>
              {!unitsLoading && !unitsError && units.length > 0 ? (
                <span>{selectedUnits.length}개 선택</span>
              ) : null}
            </div>

            {unitsLoading ? (
              <p className="marble-loading-text" role="status">
                공개 단원을 확인하고 있어요...
              </p>
            ) : null}

            {!unitsLoading && unitsError ? (
              <div className="marble-inline-error" role="alert">
                <p>{unitsError}</p>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={reloadUnits}
                >
                  다시 불러오기
                </button>
              </div>
            ) : null}

            {!unitsLoading && !unitsError && units.length === 0 ? (
              <p className="inline-hint warning-hint">
                이 학년에는 아직 공개된 단원이 없어요. 다른 학년을 골라 보세요.
              </p>
            ) : null}

            {!unitsLoading && !unitsError && units.length > 0 ? (
              <div
                className="marble-unit-grid"
                role="group"
                aria-label="영단어 마블 단원 선택"
              >
                {units.map((unit) => {
                  const checked = selectedUnits.includes(unit);
                  const sentenceCount = sentenceCountByUnit.get(unit) ?? 0;

                  return (
                    <label
                      key={unit}
                      className={`marble-unit-option${checked ? " is-selected" : ""}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleUnit(unit)}
                        disabled={!remoteConfigured || preparing}
                      />
                      <span className="marble-unit-number">{unit}단원</span>
                      <span className="marble-unit-meta">
                        {sentenceCount > 0
                          ? `문장 ${sentenceCount}개`
                          : "단어·예문"}
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : null}

            <p className="marble-selection-line" aria-live="polite">
              선택한 단원: <strong>{selectedLabel}</strong>
            </p>
            <p className="marble-fine-print">
              서로 다른 영어 단어와 한국어 뜻이 각각 4개 이상 있어야 4지선다
              문제를 만들 수 있어요.
            </p>
          </div>
        </div>

        {prepareError ? (
          <p className="marble-error-banner" role="alert">
            {prepareError}
          </p>
        ) : null}

        {prepared && selectedUnits.length === prepared.units.length &&
        selectedUnits.every((unit) => prepared.units.includes(unit)) ? (
          <p className="marble-prepared-note" role="status">
            ✅ {prepared.grade}학년 {prepared.units.join(", ")}단원 · 단어{" "}
            {prepared.items.length}개 · 문장 {prepared.sentences.length}개 준비됨
          </p>
        ) : null}

        <div className="marble-action-row">
          <button
            type="button"
            className={`primary-button${canPrepare ? " btn-pulse" : ""}`}
            onClick={onPrepare}
            disabled={!canPrepare}
            aria-busy={preparing}
          >
            {preparing
              ? "단어와 문장 불러오는 중..."
              : selectedUnits.length > 0
                ? `${selectedUnits.length}개 단원으로 게임 준비하기`
                : "단원을 먼저 골라 주세요"}
          </button>
          <button
            type="button"
            className="ghost-button"
            onClick={onBack}
            disabled={preparing}
          >
            홈으로
          </button>
        </div>
      </div>

      <aside className="marble-launch-guide" aria-label="게임 안내">
        <p className="mode-label">How to Play</p>
        <h3>이렇게 진행돼요</h3>
        <ol className="marble-guide-list">
          <li>
            <span aria-hidden="true">👥</span>
            <div>
              <strong>2~4명이 한 화면에서</strong>
              <p>말을 하나씩 고르고, 출발 순서는 무작위로 정해요.</p>
            </div>
          </li>
          <li>
            <span aria-hidden="true">🎲</span>
            <div>
              <strong>주사위를 굴리고 문제 풀기</strong>
              <p>
                도착한 땅에서 뜻 고르기, 단어 고르기, 소리 내어 읽기 문제가
                나와요.
              </p>
            </div>
          </li>
          <li>
            <span aria-hidden="true">🏠</span>
            <div>
              <strong>땅을 사고 사용료 받기</strong>
              <p>
                주인 없는 땅은 정답일 때 살 수 있고, 다른 학생의 땅에서는
                문제를 맞히면 사용료가 반값이 돼요.
              </p>
            </div>
          </li>
          <li>
            <span aria-hidden="true">🏆</span>
            <div>
              <strong>마지막 라운드 뒤 총자산 1위</strong>
              <p>현금과 가진 땅의 구매가를 합쳐 우승자를 정해요.</p>
            </div>
          </li>
        </ol>
      </aside>
    </section>
  );
}
