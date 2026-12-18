import { CURRICULUM } from "../../constants/curriculum.js";
import {
  countVisibleGames,
  GAME_VISIBILITY_GAME_IDS,
  GAME_VISIBILITY_GRADES,
  GAME_VISIBILITY_META,
} from "../../utils/gameVisibility.js";
import "../../styles/gameSettings.css";

function getGradeLabel(gradeOptions, grade) {
  const matched = (gradeOptions ?? []).find(
    (option) => String(option.value) === String(grade),
  );

  return matched?.label ?? `${grade}학년`;
}

export function TeacherGameSettingsTab({ gameSettings, gradeOptions = [] }) {
  const {
    draft,
    dirtyGrades = [],
    loading,
    loaded,
    savingGrade,
    error,
    status,
    toggleGame,
    saveGrade,
    reload,
  } = gameSettings ?? {};
  const saving = Boolean(savingGrade);
  const savedGradeCount = GAME_VISIBILITY_GRADES.length;

  return (
    <section
      className="teacher-game-settings"
      aria-labelledby="teacher-game-settings-title"
    >
      <article className="form-card teacher-game-intro">
        <div className="section-heading compact">
          <div>
            <p className="mode-label">Game Visibility</p>
            <h3 id="teacher-game-settings-title">학생 게임 버튼 설정</h3>
          </div>
          <span className="teacher-game-scope">{CURRICULUM.scopeName}</span>
        </div>
        <p className="inline-hint teacher-game-intro-copy">
          학년별로 학생 첫 화면의 게임 활동에{" "}
          <strong>영단어 우주 여행</strong>과 <strong>영단어 마블</strong>{" "}
          진입 버튼을 보여줄지 정합니다. 첫 화면에서는 영단어 우주 여행 버튼이{" "}
          <strong>우주 여행</strong>으로 짧게 표시됩니다. 끈 게임은 그 학년
          학생 화면에서 버튼이 보이지 않고, 켠 게임은 단어 세트를 불러온 뒤
          눌러서 들어갈 수 있어요.
        </p>
        <p className="inline-hint">
          설정은 학년마다 따로 저장되며, 저장한 내용은 학생 첫 화면에 바로
          반영됩니다. ({savedGradeCount}개 학년 · 기본값은 두 게임 모두 표시)
        </p>

        {status ? (
          <p className="inline-hint success-hint teacher-game-status" role="status">
            {status}
          </p>
        ) : null}

        {error ? (
          <div className="teacher-game-error" role="alert">
            <p>{error}</p>
            {!loaded && !loading ? (
              <button
                type="button"
                className="secondary-button"
                onClick={reload}
              >
                다시 불러오기
              </button>
            ) : null}
          </div>
        ) : null}
      </article>

      {loading ? (
        <article className="form-card teacher-game-state" role="status">
          <strong>게임 버튼 설정을 불러오는 중입니다...</strong>
          <p className="inline-hint">
            학년별로 저장된 학생 화면 설정을 확인하고 있어요.
          </p>
        </article>
      ) : null}

      {!loading && !loaded && error ? (
        <article className="form-card teacher-game-state">
          <strong>설정을 불러오지 못했습니다.</strong>
          <p className="inline-hint">
            위의 <strong>다시 불러오기</strong>를 눌러 다시 확인해 주세요.
          </p>
        </article>
      ) : null}

      {!loading && loaded ? (
        <div className="teacher-game-grid">
          {GAME_VISIBILITY_GRADES.map((grade) => {
            const gradeLabel = getGradeLabel(gradeOptions, grade);
            const gradeDraft = draft?.[grade] ?? {};
            const dirty = dirtyGrades.includes(grade);
            const gradeSaving = savingGrade === grade;
            const disabled = saving || loading;
            const visibleGameIds = GAME_VISIBILITY_GAME_IDS.filter(
              (gameId) => gradeDraft[gameId],
            );
            const visibleCount = countVisibleGames(gradeDraft);
            const titleId = `teacher-game-grade-${grade}`;

            return (
              <article
                key={grade}
                className={`teacher-game-card${dirty ? " is-dirty" : ""}`}
                aria-labelledby={titleId}
              >
                <header className="teacher-game-card-head">
                  <div>
                    <p className="mode-label">Grade {grade}</p>
                    <h4 id={titleId}>{gradeLabel} 학생 화면</h4>
                  </div>
                  <span
                    className={`teacher-game-state-chip${dirty ? " is-dirty" : " is-saved"}`}
                  >
                    {gradeSaving
                      ? "저장 중"
                      : dirty
                        ? "저장 필요"
                        : "저장됨"}
                  </span>
                </header>

                <div className="teacher-game-toggles">
                  {GAME_VISIBILITY_GAME_IDS.map((gameId) => {
                    const meta = GAME_VISIBILITY_META[gameId];
                    const checked = Boolean(gradeDraft[gameId]);

                    return (
                      <label key={gameId} className="teacher-game-toggle">
                        <span className="teacher-game-toggle-copy">
                          <strong>{meta.label}</strong>
                          <small>{meta.description}</small>
                        </span>
                        <span className="teacher-game-switch">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleGame(grade, gameId)}
                            disabled={disabled}
                            aria-label={`${gradeLabel} ${meta.label} 버튼 보여주기`}
                          />
                          <span
                            className="teacher-game-switch-track"
                            aria-hidden="true"
                          >
                            <span className="teacher-game-switch-thumb" />
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>

                <div className="teacher-game-preview">
                  <div className="teacher-game-preview-head">
                    <span>학생 화면에 보이는 게임 버튼</span>
                    <strong>{visibleCount}/2</strong>
                  </div>
                  <div className="teacher-game-preview-pills">
                    {visibleGameIds.length > 0 ? (
                      visibleGameIds.map((gameId) => (
                        <span
                          key={gameId}
                          className="teacher-game-preview-pill"
                        >
                          {GAME_VISIBILITY_META[gameId].buttonLabel}
                        </span>
                      ))
                    ) : (
                      <span className="teacher-game-preview-empty">
                        두 게임 버튼 모두 숨김
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className={`primary-button teacher-game-save-button${dirty ? " btn-pulse" : ""}`}
                  onClick={() => saveGrade(grade)}
                  disabled={!dirty || disabled}
                >
                  {gradeSaving
                    ? "저장 중..."
                    : dirty
                      ? `${gradeLabel} 설정 저장`
                      : "저장 완료"}
                </button>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
