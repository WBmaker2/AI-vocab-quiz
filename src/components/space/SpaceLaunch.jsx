import { GRADE_OPTIONS } from "../../constants/vocabulary.js";
import { SpaceCruiserIcon } from "./SpaceIcons.jsx";

export function SpaceLaunch({
  library,
  remoteConfigured,
  onPrepare,
  onBack,
}) {
  const {
    grade,
    setGrade,
    units,
    selectedUnits,
    unitsLoading,
    unitsError,
    toggleUnit,
    preparing,
    prepareError,
    prepared,
    reloadUnits,
  } = library;
  const locked = unitsLoading || preparing;
  const canPrepare =
    remoteConfigured && !locked && !unitsError && selectedUnits.length > 0;
  const selectedLabel =
    selectedUnits.length > 0
      ? `${selectedUnits.join(", ")}단원`
      : "아직 고르지 않았어요";

  return (
    <section className="space-page space-launch" aria-labelledby="space-launch-title">
      <div className="space-surface space-launch-card">
        <div className="space-launch-heading">
          <div className="space-launch-mark" aria-hidden="true">
            <SpaceCruiserIcon />
          </div>
          <div>
            <p className="mode-label">Step 1 · 항로 고르기</p>
            <h2 id="space-launch-title">어떤 단원의 단어를 싣고 떠날까요?</h2>
            <p className="space-lead">
              같은 학년의 공개 단원을 한 개 이상 체크하면 그 단어들로 우주
              항로 문제를 만들어요.
            </p>
          </div>
        </div>

        {!remoteConfigured ? (
          <p className="inline-hint warning-hint" role="alert">
            Firebase 환경 변수가 없어서 공개 학습 자료를 불러올 수 없습니다.
          </p>
        ) : null}

        <div className="space-launch-form">
          <label className="field space-grade-field">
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

          <div className="space-unit-section">
            <div className="space-unit-heading">
              <strong>여행에 사용할 단원</strong>
              {!unitsLoading && !unitsError && units.length > 0 ? (
                <span>{selectedUnits.length}개 선택</span>
              ) : null}
            </div>

            {unitsLoading ? (
              <p className="space-loading-text" role="status">
                공개 단원을 확인하고 있어요...
              </p>
            ) : null}

            {!unitsLoading && unitsError ? (
              <div className="space-inline-error" role="alert">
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
                className="space-unit-grid"
                role="group"
                aria-label="영단어 우주 여행 단원 선택"
              >
                {units.map((unit) => {
                  const checked = selectedUnits.includes(unit);

                  return (
                    <label
                      key={unit}
                      className={`space-unit-option${checked ? " is-selected" : ""}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleUnit(unit)}
                        disabled={!remoteConfigured || preparing}
                      />
                      <span className="space-unit-copy">
                        <span className="space-unit-number">{unit}단원</span>
                        <span className="space-unit-meta">단어 세트</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : null}

            <p className="space-selection-line" aria-live="polite">
              선택한 단원: <strong>{selectedLabel}</strong>
            </p>
            <p className="space-fine-print">
              서로 다른 영어 단어와 한국어 뜻이 각각 3개 이상 있어야 세 갈래
              항로를 만들 수 있어요.
            </p>
          </div>
        </div>

        {prepareError ? (
          <p className="space-error-banner" role="alert">
            {prepareError}
          </p>
        ) : null}

        {prepared &&
        selectedUnits.length === prepared.units.length &&
        selectedUnits.every((unit) => prepared.units.includes(unit)) ? (
          <p className="space-prepared-note" role="status">
            ✅ {prepared.grade}학년 {prepared.units.join(", ")}단원 · 단어{" "}
            {prepared.items.length}개 준비됨
          </p>
        ) : null}

        <div className="space-action-row">
          <button
            type="button"
            className={`primary-button${canPrepare ? " btn-pulse" : ""}`}
            onClick={onPrepare}
            disabled={!canPrepare}
            aria-busy={preparing}
          >
            {preparing
              ? "단어를 싣는 중..."
              : selectedUnits.length > 0
                ? `${selectedUnits.length}개 단원으로 항로 준비하기`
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

      <aside className="space-launch-guide" aria-label="게임 안내">
        <p className="mode-label">Flight Guide</p>
        <h3>이렇게 여행해요</h3>
        <ol className="space-guide-list">
          <li>
            <span className="space-guide-icon" aria-hidden="true">
              🧭
            </span>
            <div>
              <strong>뜻에 맞는 단어 포드를 찾아요</strong>
              <p>
                위에 나온 뜻을 읽고 세 갈래 항로 중 알맞은 영어 단어 포드를
                골라요.
              </p>
            </div>
          </li>
          <li>
            <span className="space-guide-icon" aria-hidden="true">
              🛸
            </span>
            <div>
              <strong>우주선을 위아래로 조종해요</strong>
              <p>
                뜻→영어뿐 아니라 영어→뜻 문제도 나와요. 세 개의 보호막을
                지키며 날아요.
              </p>
            </div>
          </li>
          <li>
            <span className="space-guide-icon" aria-hidden="true">
              ⭐
            </span>
            <div>
              <strong>별을 모으면 보너스 점수</strong>
              <p>
                길을 가로지르는 별을 만나면 점수가 올라가고, 연속으로 맞히면
                콤보 보너스가 붙어요.
              </p>
            </div>
          </li>
          <li>
            <span className="space-guide-icon" aria-hidden="true">
              🪐
            </span>
            <div>
              <strong>모든 단어를 만나면 도착!</strong>
              <p>
                틀린 단어는 왜 틀렸는지 바로 알려 주고, 여행이 끝나면 단어
                카드로 다시 정리해요.
              </p>
            </div>
          </li>
        </ol>
        <div className="space-guide-keys" aria-label="조종 방법">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> 위·아래
          </span>
          <span>
            <kbd>W</kbd>
            <kbd>S</kbd> 위·아래
          </span>
          <span>화면 누르기·끌기</span>
        </div>
      </aside>
    </section>
  );
}
