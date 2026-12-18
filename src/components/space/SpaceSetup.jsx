import { useMemo } from "react";
import {
  countSpaceTargets,
  getSpaceCourseOptions,
  SPACE_COURSE_OPTIONS,
} from "../../utils/spaceVoyage.js";

function getCourseOptionLabel(count, availableCount) {
  if (count === 8) {
    return "짧은 항로";
  }

  if (count === 12) {
    return "기본 항로";
  }

  if (count === 16) {
    return "긴 항로";
  }

  if (count === availableCount) {
    return "준비된 전체";
  }

  return "맞춤 항로";
}

export function SpaceSetup({
  prepared,
  courseLength,
  startError = "",
  onCourseLengthChange,
  onStart,
  onChangeUnits,
  onExit,
}) {
  const availableCount = useMemo(
    () => countSpaceTargets(prepared.items),
    [prepared.items],
  );
  const courseOptions = useMemo(
    () => getSpaceCourseOptions(availableCount),
    [availableCount],
  );
  const activeLength = courseOptions.includes(courseLength)
    ? courseLength
    : courseOptions.includes(12)
      ? 12
      : courseOptions[courseOptions.length - 1] ?? availableCount;
  const unitLabel = prepared.units.join(", ");
  const isShortSet = availableCount < SPACE_COURSE_OPTIONS[0];

  return (
    <section className="space-page space-setup" aria-labelledby="space-setup-title">
      <div className="space-surface space-setup-card">
        <div className="space-setup-hero">
          <div>
            <p className="mode-label">Step 2 · 출항 준비</p>
            <h2 id="space-setup-title">여정 길이를 고르고 출항해요</h2>
            <p className="space-lead">
              준비한 단어 {availableCount}개로 항로를 만들었어요. 한 번에
              만날 단어 수를 고르면 돼요.
            </p>
          </div>
          <div className="space-summary-chips" aria-label="준비한 학습 자료">
            <span>{prepared.grade}학년</span>
            <span>{unitLabel}단원</span>
            <span>단어 {prepared.items.length}개</span>
          </div>
        </div>

        <div className="space-route-visual" aria-hidden="true">
          <div className="space-route-track" />
          <div className="space-route-stops">
            {["출발", "첫째 구역", "중간 구역", "마지막 구역", "도착"].map(
              (label, index) => (
                <div
                  key={label}
                  className={`space-route-stop${index === 0 ? " is-start" : ""}${index === 4 ? " is-end" : ""}`}
                >
                  <span className="space-route-planet">{index === 4 ? "🪐" : ""}</span>
                  <span>{label}</span>
                </div>
              ),
            )}
          </div>
        </div>

        <div className="space-setup-grid">
          <div className="space-control-block">
            <span id="space-course-label" className="space-control-label">
              여정 길이
            </span>
            <div
              className="space-course-options"
              role="group"
              aria-labelledby="space-course-label"
            >
              {courseOptions.map((count) => {
                const selected = count === activeLength;

                return (
                  <button
                    key={count}
                    type="button"
                    className={`space-course-option${selected ? " is-selected" : ""}`}
                    aria-pressed={selected}
                    onClick={() => onCourseLengthChange(count)}
                  >
                    <span className="space-course-option-kicker">
                      {getCourseOptionLabel(count, availableCount)}
                    </span>
                    <strong>{count}개 단어</strong>
                  </button>
                );
              })}
            </div>
            <p className="space-control-hint">
              {isShortSet
                ? `준비된 단어가 ${availableCount}개라서 모두 한 항로에 담았어요.`
                : "길게 고를수록 더 많은 단어를 만나고 점수를 더 많이 모을 수 있어요."}
            </p>
          </div>

          <div className="space-control-block">
            <span className="space-control-label">조종 방법</span>
            <ul className="space-setup-tips">
              <li>
                <kbd>↑</kbd>
                <kbd>↓</kbd>
                또는 <kbd>W</kbd>
                <kbd>S</kbd> 로 우주선을 위아래로 움직여요.
              </li>
              <li>화면을 누르거나 끌어도 우주선이 따라와요.</li>
              <li>
                오답 포드와 부딪히면 보호막이 하나 줄고,
                <kbd>Esc</kbd> 로 언제든 멈출 수 있어요.
              </li>
            </ul>
          </div>
        </div>

        {startError ? (
          <p className="space-error-banner" role="alert">
            {startError}
          </p>
        ) : null}

        <p className="space-ready-message" role="status">
          출항 준비 완료! 보호막 3개로 {activeLength}개 단어를 만나요.
        </p>

        <div className="space-action-row">
          <button
            type="button"
            className="primary-button btn-pulse"
            onClick={onStart}
            disabled={courseOptions.length === 0}
          >
            우주 여행 출발
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={onChangeUnits}
          >
            단원 다시 고르기
          </button>
          <button type="button" className="ghost-button" onClick={onExit}>
            나가기
          </button>
        </div>
      </div>
    </section>
  );
}
