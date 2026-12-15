import { useState } from "react";
import { parseSentenceLines } from "../../utils/sentenceOrder.js";
import {
  formatSentenceUnitLabel,
  getSentenceCatalogEntry,
} from "../../utils/sentenceSetManager.js";

export function SentenceBulkEditor({ sentence }) {
  const bulk = sentence.bulk;
  const [newUnitInput, setNewUnitInput] = useState("");
  const [newUnitError, setNewUnitError] = useState("");
  const plan = bulk.buildPlan();
  const hasTargets = bulk.targetUnits.length > 0;
  const planErrorMessages =
    hasTargets && !plan.ok
      ? plan.errors.map((entry) => {
          const unitLabel = entry.unit
            ? `${formatSentenceUnitLabel(entry.unit)} `
            : "";
          const lineLabel = entry.lineNumber ? `${entry.lineNumber}번째 줄: ` : "";
          return `${unitLabel}${lineLabel}${entry.error}`;
        })
      : [];

  function handleScopeChange(nextScope) {
    if (nextScope === bulk.scope) {
      return;
    }

    if (
      bulk.hasUnsavedChanges &&
      !window.confirm(
        "저장하지 않은 일괄 입력 내용이 있습니다. 저장하지 않고 범위를 바꿀까요?",
      )
    ) {
      return;
    }

    if (bulk.hasUnsavedChanges) {
      bulk.discardChanges();
    }
    bulk.setScope(nextScope);
  }

  function handleToggleUnit(unit) {
    const isSelected = bulk.selectedUnits.includes(unit);

    if (isSelected) {
      const existing = getSentenceCatalogEntry(
        sentence.catalog,
        sentence.activeGrade,
        unit,
      );
      const draft = bulk.drafts[unit];
      const hasDraftChanges = Boolean(
        draft &&
          (String(draft.inputText ?? "").trim() !== "" ||
            (existing && Boolean(draft.published) !== Boolean(existing.published))),
      );

      if (
        hasDraftChanges &&
        !window.confirm(
          `${formatSentenceUnitLabel(unit)}에 입력한 내용이 사라집니다. 선택을 해제할까요?`,
        )
      ) {
        return;
      }

      if (hasDraftChanges) {
        bulk.removeDraft(unit);
      }
    }

    bulk.toggleUnit(unit);
  }

  function handleAddCustomUnit(event) {
    event.preventDefault();
    const result = sentence.addCustomUnit(newUnitInput);

    if (!result.ok) {
      setNewUnitError(result.error);
      return;
    }

    setNewUnitError("");
    setNewUnitInput("");
  }

  function handleSave() {
    void bulk.save({
      confirmReplace: (summary) =>
        window.confirm(
          `입력한 내용으로 ${summary.unitCount}개 단원의 문장을 교체할까요?\n기존 문장 ${summary.removedCount}개가 삭제되고 새 문장 ${summary.addedCount}개가 저장됩니다. 이 작업은 되돌릴 수 없습니다.`,
        ),
    });
  }

  return (
    <div className="sentence-editor sentence-bulk-editor">
      <div className="sentence-bulk-settings">
        <div className="sentence-scope-row" role="group" aria-label="일괄 등록 범위">
          <span className="sentence-scope-label">등록 범위</span>
          <label className="sentence-radio-option">
            <input
              type="radio"
              name="sentence-bulk-scope"
              checked={bulk.scope === "grade"}
              onChange={() => handleScopeChange("grade")}
              disabled={sentence.saving}
            />
            <span>학년 전체</span>
          </label>
          <label className="sentence-radio-option">
            <input
              type="radio"
              name="sentence-bulk-scope"
              checked={bulk.scope === "selected"}
              onChange={() => handleScopeChange("selected")}
              disabled={sentence.saving}
            />
            <span>여러 단원 선택</span>
          </label>
        </div>

        <div className="sentence-scope-row" role="group" aria-label="일괄 저장 방식">
          <span className="sentence-scope-label">저장 방식</span>
          <label className="sentence-radio-option">
            <input
              type="radio"
              name="sentence-bulk-mode"
              checked={bulk.bulkMode === "append"}
              onChange={() => bulk.setBulkMode("append")}
              disabled={sentence.saving}
            />
            <span>기존 문장에 추가</span>
          </label>
          <label className="sentence-radio-option">
            <input
              type="radio"
              name="sentence-bulk-mode"
              checked={bulk.bulkMode === "replace"}
              onChange={() => bulk.setBulkMode("replace")}
              disabled={sentence.saving}
            />
            <span>입력한 내용으로 교체</span>
          </label>
        </div>

        {bulk.scope === "selected" ? (
          <div className="sentence-bulk-unit-picker">
            <p className="sentence-scope-label">대상 단원 선택</p>
            {sentence.knownUnits.length > 0 ? (
              <div
                className="matching-unit-grid sentence-unit-grid"
                role="group"
                aria-label="일괄 등록 대상 단원"
              >
                {sentence.knownUnits.map((unit) => {
                  const checked = bulk.selectedUnits.includes(unit);
                  return (
                    <label
                      key={unit}
                      className={
                        checked
                          ? "matching-unit-option matching-unit-option-selected"
                          : "matching-unit-option"
                      }
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleUnit(unit)}
                        disabled={sentence.saving}
                      />
                      <span>{unit}단원</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="inline-hint">
                선택할 단원이 없습니다. 아래에서 새 단원을 추가해 보세요.
              </p>
            )}
          </div>
        ) : null}

        <form className="sentence-new-unit-row" onSubmit={handleAddCustomUnit}>
          <label className="field">
            <span>새 단원 추가</span>
            <input
              value={newUnitInput}
              onChange={(event) => {
                setNewUnitInput(event.target.value);
                setNewUnitError("");
              }}
              placeholder="예: 7 또는 Review"
              disabled={sentence.saving}
            />
          </label>
          <button
            type="submit"
            className="ghost-button"
            disabled={sentence.saving || !newUnitInput.trim()}
          >
            새 단원 추가
          </button>
        </form>
        {newUnitError ? (
          <p className="inline-hint warning-hint" role="alert">
            {newUnitError}
          </p>
        ) : null}
      </div>

      <p className="inline-hint">
        각 단원 입력창에 한 줄에 한 문장씩 입력하세요. 기본 저장 방식은 기존
        문장을 유지하고 새 문장을 뒤에 추가하는 것입니다. 교체 모드에서 기존
        문장을 고쳐 쓰려면 단원 카드의 `기존 문장 불러오기`를 눌러 주세요.
      </p>

      {planErrorMessages.length > 0 ? (
        <ul className="sentence-error-list" role="alert">
          {planErrorMessages.map((message, index) => (
            <li key={`${message}-${index}`}>{message}</li>
          ))}
        </ul>
      ) : null}

      {hasTargets ? (
        <div className="sentence-bulk-cards">
          {bulk.targetUnits.map((unit) => {
            const existing = getSentenceCatalogEntry(
              sentence.catalog,
              sentence.activeGrade,
              unit,
            );
            const draft = bulk.getDraft(unit);
            const parsed = parseSentenceLines(draft.inputText);
            const draftId = `sentence-bulk-${sentence.activeGrade}-${unit}`;

            return (
              <article key={unit} className="sentence-bulk-card">
                <div className="sentence-bulk-card-head">
                  <div>
                    <p className="mode-label">{formatSentenceUnitLabel(unit)}</p>
                    <h4>
                      기존 {existing?.items?.length ?? 0}문장 · 입력한 유효 문장{" "}
                      {parsed.valid.length}개
                    </h4>
                  </div>
                  <label className="toggle-field">
                    <input
                      type="checkbox"
                      checked={draft.published}
                      onChange={(event) =>
                        bulk.updateDraft(unit, {
                          published: event.target.checked,
                        })
                      }
                      disabled={sentence.saving}
                    />
                    <span>학생에게 공개</span>
                  </label>
                </div>

                {existing?.items?.length > 0 ? (
                  <details className="sentence-existing-details">
                    <summary>기존 문장 보기 ({existing.items.length}개)</summary>
                    <ol>
                      {existing.items.map((item) => (
                        <li key={item.id}>{item.text}</li>
                      ))}
                    </ol>
                    <button
                      type="button"
                      className="ghost-button ghost-button-compact"
                      onClick={() => bulk.fillFromExisting(unit)}
                      disabled={sentence.saving}
                    >
                      기존 문장 불러오기
                    </button>
                  </details>
                ) : null}

                <label className="field field-wide" htmlFor={draftId}>
                  <span className="sr-only">
                    {formatSentenceUnitLabel(unit)} 문장 입력
                  </span>
                  <textarea
                    id={draftId}
                    value={draft.inputText}
                    onChange={(event) =>
                      bulk.updateDraft(unit, { inputText: event.target.value })
                    }
                    rows={4}
                    placeholder={"I get up at seven.\nI brush my teeth."}
                    disabled={sentence.saving}
                  />
                </label>

                {parsed.errors.length > 0 ? (
                  <ul className="sentence-error-list" role="alert">
                    {parsed.errors.map((entry) => (
                      <li key={`${unit}-${entry.lineNumber}-${entry.error}`}>
                        {entry.lineNumber}번째 줄: {entry.error}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="inline-hint sentence-bulk-count-hint">
                    {bulk.bulkMode === "replace"
                      ? `교체하면 기존 ${existing?.items?.length ?? 0}개 문장이 삭제되고 입력한 ${parsed.valid.length}개 문장이 저장됩니다.`
                      : `기존 ${existing?.items?.length ?? 0}개 문장 뒤에 새 문장 ${parsed.valid.length}개를 추가합니다.`}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <p className="inline-hint warning-hint">
          {bulk.scope === "selected"
            ? "일괄 등록할 단원을 체크하거나 새 단원을 추가해 주세요."
            : "이 학년에 등록된 단원이 없습니다. 새 단원을 추가해 주세요."}
        </p>
      )}

      <div className="sentence-bulk-summary" role="status" aria-live="polite">
        {hasTargets && plan.ok ? (
          plan.plans.length > 0 ? (
            <>
              <strong>저장 예정</strong>
              <span>단원 {plan.summary.unitCount}개</span>
              <span>새 문장 {plan.summary.addedCount}개</span>
              {plan.summary.removedCount > 0 ? (
                <span>삭제 예정 {plan.summary.removedCount}개</span>
              ) : null}
              {plan.summary.skippedDuplicateCount > 0 ? (
                <span>중복 건너뜀 {plan.summary.skippedDuplicateCount}개</span>
              ) : null}
              {plan.summary.publishedChangeCount > 0 ? (
                <span>공개 상태 변경 {plan.summary.publishedChangeCount}개</span>
              ) : null}
            </>
          ) : (
            <span>저장할 변경사항이 없습니다.</span>
          )
        ) : (
          <span>단원별 입력 내용을 확인하면 저장 예정 개수가 표시됩니다.</span>
        )}
      </div>

      <div className="toolbar-row sentence-editor-actions">
        <button
          type="button"
          className="primary-button"
          onClick={handleSave}
          disabled={
            sentence.saving ||
            !hasTargets ||
            !plan.ok ||
            !bulk.hasUnsavedChanges
          }
        >
          {sentence.saving ? "저장 중..." : "한 번에 저장"}
        </button>
        <button
          type="button"
          className="ghost-button"
          onClick={() => bulk.discardChanges()}
          disabled={sentence.saving || !bulk.hasUnsavedChanges}
        >
          변경 취소
        </button>
      </div>
    </div>
  );
}
