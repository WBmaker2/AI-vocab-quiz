import { CURRICULUM } from "../../constants/curriculum.js";

export function TeacherProfileSection({
  expanded,
  profile,
  onboarding,
  onCancelProfileEditor,
  onSaveProfileEditor,
  onOpenProfileEditor,
}) {
  if (!expanded) {
    return (
      <article className="teacher-profile-strip">
        <div className="teacher-profile-strip-copy">
          <p className="mode-label">Curriculum Admin</p>
          <p className="teacher-profile-strip-meta">
            {CURRICULUM.teacherLabel} · {profile?.teacherName ?? "관리자"}
          </p>
        </div>
        <button
          className="ghost-button ghost-button-compact"
          type="button"
          onClick={onOpenProfileEditor}
        >
          정보 수정
        </button>
      </article>
    );
  }

  return (
    <article className="form-card">
      <div className="section-heading compact">
        <div>
          <p className="mode-label">Curriculum Admin</p>
          <h3>관리자 정보</h3>
        </div>
        <button
          className="ghost-button"
          type="button"
          onClick={onCancelProfileEditor}
        >
          수정 닫기
        </button>
      </div>

      <p className="inline-hint">
        {CURRICULUM.textbookLabel} 전용 학습 자료를 관리하는 관리자 이름입니다.
      </p>

      <div className="form-grid compact-grid">
        <label className="field field-wide">
          <span>관리자 이름</span>
          <input
            value={onboarding?.teacherName ?? ""}
            onChange={(event) =>
              onboarding?.updateField?.("teacherName", event.target.value)
            }
            placeholder="예: 김영어"
          />
        </label>
      </div>

      {onboarding?.error ? (
        <p className="inline-hint warning-hint" role="alert">
          {onboarding.error}
        </p>
      ) : null}
      {onboarding?.status ? (
        <p className="inline-hint success-hint">{onboarding.status}</p>
      ) : null}

      <div className="toolbar-row">
        <button
          className="primary-button"
          type="button"
          onClick={onSaveProfileEditor}
          disabled={onboarding?.saving}
        >
          {onboarding?.saving ? "저장 중..." : "정보 저장"}
        </button>
        <button
          className="ghost-button"
          type="button"
          onClick={onCancelProfileEditor}
          disabled={onboarding?.saving}
        >
          취소
        </button>
      </div>
    </article>
  );
}
