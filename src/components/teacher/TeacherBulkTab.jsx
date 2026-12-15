import { CURRICULUM } from "../../constants/curriculum.js";
import { getTeacherBulkImportFileLabel } from "./teacherBulkView.js";

export function TeacherBulkTab({
  importing,
  saving,
  importFile,
  importInputRef,
  selection,
  onImportFileChange,
  onResetGradeSets,
  onImportWorkbook,
}) {
  const importFileLabel = getTeacherBulkImportFileLabel(importFile);

  return (
    <article className="form-card">
      <div className="section-heading compact">
        <div>
          <p className="mode-label">Excel Upload</p>
          <h3>엑셀로 단원 일괄 등록</h3>
        </div>
        <div className="toolbar-row">
          <button
            type="button"
            className="ghost-button danger-button"
            onClick={onResetGradeSets}
            disabled={importing || saving}
          >
            현재 학년 초기화
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={onImportWorkbook}
            disabled={!importFile || importing || saving}
          >
            {importing ? "파일 검증 및 저장 중..." : "엑셀 가져오기"}
          </button>
        </div>
      </div>
      <p className="inline-hint">
        `{CURRICULUM.textbookLabel}` 전용 학습 자료로 등록됩니다. 최신 `.xlsx`
        파일만 업로드할 수 있으며, `Lesson / English / Korean` 열을 가진 파일을
        업로드하면 현재 선택 학년의 모든 Lesson 단원이 한꺼번에 저장됩니다.
        기존 단원이 있으면 새 단어만 안전하게 추가하고 중복 단어는 건너뜁니다.
        위의 `학생 공개` 체크 상태도 모든 반영 단원에 함께 적용됩니다.
      </p>
      <div className="form-grid compact-grid">
        <div className="field field-wide">
          <span>적용 교과</span>
          <div className="copy-grade-pill">{CURRICULUM.textbookLabel}</div>
        </div>
        <label className="field field-wide">
          <span>업로드 파일</span>
          <input
            ref={importInputRef}
            type="file"
            accept=".xlsx"
            disabled={importing || saving}
            onChange={(event) =>
              onImportFileChange(event.target.files?.[0] ?? null)
            }
          />
        </label>
      </div>
      {importFileLabel ? <p className="inline-hint">{importFileLabel}</p> : null}
      {selection?.grade ? (
        <p className="inline-hint">
          현재 반영 대상: {selection.grade}학년 ·{" "}
          {CURRICULUM.publisherLabel} 교과 전용
        </p>
      ) : null}
    </article>
  );
}
