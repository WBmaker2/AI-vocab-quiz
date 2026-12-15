import { useEffect, useEffectEvent } from "react";
import { SentenceBulkEditor } from "./SentenceBulkEditor.jsx";
import { SentenceSingleEditor } from "./SentenceSingleEditor.jsx";

export function TeacherSentenceTab({ sentence, gradeOptions, speech }) {
  const activateSentenceTab = useEffectEvent(() => {
    void sentence.activate();
  });

  useEffect(() => {
    if (!sentence.catalogLoaded) {
      activateSentenceTab();
    }
  }, [sentence.catalogLoaded]);

  function handleGradeChange(event) {
    const nextGrade = event.target.value;

    if (nextGrade === sentence.activeGrade) {
      return;
    }

    if (sentence.hasUnsavedChanges) {
      const shouldDiscard = window.confirm(
        "저장하지 않은 문장 변경사항이 있습니다. 학년을 바꾸면 초안이 사라집니다. 이동할까요?",
      );

      if (!shouldDiscard) {
        event.target.value = sentence.activeGrade;
        return;
      }

      sentence.discardEdits();
    }

    sentence.changeGrade(nextGrade);
  }

  function handleModeChange(nextMode) {
    if (nextMode === sentence.mode) {
      return;
    }

    if (sentence.hasUnsavedChanges) {
      const shouldDiscard = window.confirm(
        "저장하지 않은 문장 변경사항이 있습니다. 저장하지 않고 이동할까요?",
      );

      if (!shouldDiscard) {
        return;
      }

      sentence.discardEdits();
    }

    sentence.setMode(nextMode);
  }

  return (
    <div className="launch-card sentence-manager-card" aria-busy={sentence.loading || sentence.saving}>
      <div className="section-heading compact">
        <div>
          <p className="mode-label">Sentence Bank</p>
          <h3>문장 순서 맞추기 문제 등록</h3>
          <p className="inline-hint">
            단원별 핵심 문장을 등록하고 학생 공개 여부를 정합니다. 마지막
            마침표·물음표·느낌표는 학생 화면에서 단어와 함께 버튼으로 나옵니다.
          </p>
        </div>
        {sentence.hasUnsavedChanges ? (
          <span className="sentence-dirty-chip">저장하지 않은 변경 있음</span>
        ) : null}
      </div>

      <div className="sentence-manager-top">
        <label className="field">
          <span>학년</span>
          <select
            value={sentence.activeGrade}
            onChange={handleGradeChange}
            disabled={sentence.saving}
          >
            {gradeOptions.map((grade) => (
              <option key={grade.value} value={grade.value}>
                {grade.label}
              </option>
            ))}
          </select>
        </label>

        <div
          className="sentence-mode-switch"
          role="group"
          aria-label="문장 등록 방식"
        >
          <button
            type="button"
            className={
              sentence.mode === "single"
                ? "sentence-mode-button sentence-mode-button-active"
                : "sentence-mode-button"
            }
            aria-pressed={sentence.mode === "single"}
            onClick={() => handleModeChange("single")}
            disabled={sentence.saving}
          >
            단원별 등록
          </button>
          <button
            type="button"
            className={
              sentence.mode === "bulk"
                ? "sentence-mode-button sentence-mode-button-active"
                : "sentence-mode-button"
            }
            aria-pressed={sentence.mode === "bulk"}
            onClick={() => handleModeChange("bulk")}
            disabled={sentence.saving}
          >
            일괄 등록
          </button>
        </div>
      </div>

      {sentence.error ? (
        <p className="inline-hint warning-hint" role="alert">
          {sentence.error}
        </p>
      ) : null}
      {sentence.status ? (
        <p className="inline-hint success-hint" role="status">
          {sentence.status}
        </p>
      ) : null}

      {sentence.loading && !sentence.catalogLoaded ? (
        <p className="inline-hint">등록된 문장 세트를 불러오는 중입니다...</p>
      ) : sentence.mode === "single" ? (
        <SentenceSingleEditor sentence={sentence} speech={speech} />
      ) : (
        <SentenceBulkEditor sentence={sentence} />
      )}
    </div>
  );
}
