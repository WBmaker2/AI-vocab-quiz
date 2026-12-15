import { useState } from "react";
import { SpeechRateToggle } from "../SpeechRateToggle.jsx";
import {
  SENTENCE_PUNCTUATION_LABELS,
  describeSentenceTokenButton,
} from "../../utils/sentenceOrder.js";
import { formatSentenceUnitLabel } from "../../utils/sentenceSetManager.js";

export function SentenceSingleEditor({ sentence, speech }) {
  const single = sentence.single;
  const [addText, setAddText] = useState("");
  const [addErrors, setAddErrors] = useState([]);
  const [addMessage, setAddMessage] = useState("");
  const [editingId, setEditingId] = useState("");
  const [editingText, setEditingText] = useState("");
  const [editError, setEditError] = useState("");
  const [newUnitInput, setNewUnitInput] = useState("");
  const [newUnitError, setNewUnitError] = useState("");

  const ttsSupported = Boolean(speech?.supported);
  const unitOptions = sentence.knownUnits.includes(single.unit)
    ? sentence.knownUnits
    : single.unit
      ? [single.unit, ...sentence.knownUnits]
      : sentence.knownUnits;

  function confirmMoveAway() {
    if (!sentence.hasUnsavedChanges) {
      return true;
    }

    const shouldDiscard = window.confirm(
      "저장하지 않은 문장 변경사항이 있습니다. 저장하지 않고 이동할까요?",
    );

    if (shouldDiscard) {
      sentence.discardEdits();
    }

    return shouldDiscard;
  }

  function handleUnitChange(nextUnit) {
    if (!nextUnit || nextUnit === single.unit) {
      return;
    }

    if (!confirmMoveAway()) {
      return;
    }

    setAddText("");
    setAddErrors([]);
    setAddMessage("");
    setEditingId("");
    setEditError("");
    single.selectUnit(nextUnit);
  }

  function handleAddCustomUnit(event) {
    event.preventDefault();

    if (!confirmMoveAway()) {
      return;
    }

    const result = sentence.addCustomUnit(newUnitInput);

    if (!result.ok) {
      setNewUnitError(result.error);
      return;
    }

    setNewUnitError("");
    setNewUnitInput("");
    setAddText("");
    setAddErrors([]);
    setAddMessage("");
  }

  function handleAddSentences(event) {
    event.preventDefault();
    const result = single.addSentences(addText);

    if (!result.ok) {
      setAddErrors(result.errors);
      setAddMessage("");
      return;
    }

    setAddErrors([]);
    const parts = [];
    if (result.addedCount > 0) {
      parts.push(`문장 ${result.addedCount}개를 목록에 추가했습니다.`);
    }
    if (result.skippedDuplicateCount > 0) {
      parts.push(`중복 문장 ${result.skippedDuplicateCount}개는 건너뛰었습니다.`);
    }
    setAddMessage(parts.length > 0 ? parts.join(" ") : "추가할 문장이 없습니다.");
    if (result.addedCount > 0 || result.skippedDuplicateCount > 0) {
      setAddText("");
    }
  }

  function startEdit(item) {
    setEditingId(item.id);
    setEditingText(item.text);
    setEditError("");
  }

  function cancelEdit() {
    setEditingId("");
    setEditingText("");
    setEditError("");
  }

  function saveEdit(itemId) {
    const result = single.updateSentence(itemId, editingText);

    if (!result.ok) {
      setEditError(result.error);
      return;
    }

    cancelEdit();
  }

  function previewSentence(text) {
    if (!ttsSupported || !text) {
      return;
    }

    speech.speak(text, { lang: "en-US" });
  }

  function handleDeleteAll() {
    const shouldDelete = window.confirm(
      `${formatSentenceUnitLabel(single.unit)}에 저장된 문장 ${single.existingSet?.items?.length ?? 0}개를 모두 삭제할까요?\n삭제한 문장은 되돌릴 수 없습니다.`,
    );

    if (shouldDelete) {
      void single.deleteSet();
    }
  }

  return (
    <div className="sentence-editor">
      <div className="form-grid compact-grid sentence-editor-selectors">
        <label className="field">
          <span>단원</span>
          <select
            value={single.unit}
            onChange={(event) => handleUnitChange(event.target.value)}
            disabled={sentence.saving || sentence.loading}
          >
            <option value="">단원 선택</option>
            {unitOptions.map((unit) => (
              <option key={unit} value={unit}>
                {unit}단원
              </option>
            ))}
          </select>
        </label>
      </div>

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

      {single.unit ? (
        <>
          <div className="sentence-editor-toolbar">
            <label className="toggle-field">
              <input
                type="checkbox"
                checked={single.published}
                onChange={(event) => single.setPublished(event.target.checked)}
                disabled={sentence.saving}
              />
              <span>학생에게 공개</span>
            </label>
            <div className="sentence-editor-counts">
              <span>{formatSentenceUnitLabel(single.unit)}</span>
              <span>저장된 문장 {single.existingSet?.items?.length ?? 0}개</span>
              <span>작성 중 {single.items.length}개</span>
              {single.hasUnsavedChanges ? (
                <span className="sentence-dirty-chip">저장 필요</span>
              ) : null}
            </div>
          </div>

          <SpeechRateToggle speech={speech} studentGrade="" />

          <form
            className="sentence-add-form"
            onSubmit={handleAddSentences}
            aria-label="새 문장 추가"
          >
            <label className="field field-wide">
              <span>새 문장 입력 (한 줄에 한 문장씩)</span>
              <textarea
                value={addText}
                onChange={(event) => {
                  setAddText(event.target.value);
                  setAddErrors([]);
                }}
                rows={4}
                placeholder={"I get up at seven.\nI brush my teeth."}
                disabled={sentence.saving}
              />
            </label>
            <div className="toolbar-row">
              <button
                type="submit"
                className="secondary-button"
                disabled={sentence.saving || !addText.trim()}
              >
                문장 추가
              </button>
              <span className="inline-hint">
                마침표(.), 물음표(?), 느낌표(!)로 문장을 끝내 주세요.
              </span>
            </div>
          </form>

          {addErrors.length > 0 ? (
            <ul className="sentence-error-list" role="alert">
              {addErrors.map((entry) => (
                <li key={`${entry.lineNumber}-${entry.error}`}>
                  {entry.lineNumber > 0 ? `${entry.lineNumber}번째 줄: ` : ""}
                  {entry.error}
                </li>
              ))}
            </ul>
          ) : null}
          {addMessage ? <p className="inline-hint">{addMessage}</p> : null}

          <div className="sentence-list" aria-label="등록된 문장 목록">
            {single.items.length === 0 ? (
              <p className="inline-hint">
                아직 등록된 문장이 없습니다. 위 입력창에 핵심 문장을 한 줄에
                하나씩 입력해 추가하세요.
              </p>
            ) : (
              single.items.map((item, index) => {
                const isEditing = editingId === item.id;

                return (
                  <article key={item.id} className="sentence-list-item">
                    <span className="sentence-item-number">{index + 1}</span>
                    <div className="sentence-item-main">
                      {isEditing ? (
                        <>
                          <input
                            value={editingText}
                            onChange={(event) => {
                              setEditingText(event.target.value);
                              setEditError("");
                            }}
                            aria-label={`${index + 1}번 문장 수정`}
                            disabled={sentence.saving}
                          />
                          {editError ? (
                            <p className="inline-hint warning-hint" role="alert">
                              {editError}
                            </p>
                          ) : null}
                        </>
                      ) : (
                        <>
                          <p className="sentence-item-text">{item.text}</p>
                          <div
                            className="sentence-token-preview"
                            aria-label="문장 부호를 포함한 단어 버튼 미리보기"
                          >
                            {item.tokens.map((token, tokenIndex) => {
                              const punctuationLabel =
                                SENTENCE_PUNCTUATION_LABELS[token];
                              return (
                                <span
                                  key={`${item.id}-${tokenIndex}-${token}`}
                                  className={
                                    punctuationLabel
                                      ? "sentence-token-preview-chip sentence-token-preview-punctuation"
                                      : "sentence-token-preview-chip"
                                  }
                                  aria-label={
                                    punctuationLabel
                                      ? describeSentenceTokenButton(token)
                                      : undefined
                                  }
                                >
                                  {token}
                                </span>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                    <div className="sentence-item-actions">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            className="primary-button ghost-button-compact"
                            onClick={() => saveEdit(item.id)}
                            disabled={sentence.saving}
                          >
                            적용
                          </button>
                          <button
                            type="button"
                            className="ghost-button ghost-button-compact"
                            onClick={cancelEdit}
                          >
                            취소
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="ghost-button ghost-button-compact"
                            onClick={() => previewSentence(item.text)}
                            disabled={!ttsSupported}
                            aria-label={`${index + 1}번 문장 듣기`}
                          >
                            듣기
                          </button>
                          <button
                            type="button"
                            className="ghost-button ghost-button-compact"
                            onClick={() => single.moveSentence(item.id, "up")}
                            disabled={sentence.saving || index === 0}
                            aria-label={`${index + 1}번 문장 위로 이동`}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="ghost-button ghost-button-compact"
                            onClick={() => single.moveSentence(item.id, "down")}
                            disabled={
                              sentence.saving || index === single.items.length - 1
                            }
                            aria-label={`${index + 1}번 문장 아래로 이동`}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="ghost-button ghost-button-compact"
                            onClick={() => startEdit(item)}
                            disabled={sentence.saving}
                          >
                            수정
                          </button>
                          <button
                            type="button"
                            className="ghost-button ghost-button-compact danger-button"
                            onClick={() => single.removeSentence(item.id)}
                            disabled={sentence.saving}
                          >
                            삭제
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {!ttsSupported ? (
            <p className="inline-hint">
              이 브라우저에서는 문장 듣기 미리보기를 사용할 수 없습니다.
            </p>
          ) : null}

          <div className="toolbar-row sentence-editor-actions">
            <button
              type="button"
              className="primary-button"
              onClick={() => void single.save()}
              disabled={sentence.saving || !single.hasUnsavedChanges}
            >
              {sentence.saving ? "저장 중..." : "저장"}
            </button>
            <button
              type="button"
              className="ghost-button"
              onClick={() => single.discardChanges()}
              disabled={sentence.saving || !single.hasUnsavedChanges}
            >
              변경 취소
            </button>
            {single.existingSet ? (
              <button
                type="button"
                className="ghost-button danger-button"
                onClick={handleDeleteAll}
                disabled={sentence.saving}
              >
                이 단원 문장 전체 삭제
              </button>
            ) : null}
          </div>
        </>
      ) : (
        <p className="inline-hint">
          단원을 선택하거나 새 단원을 추가하면 문장을 입력할 수 있습니다.
        </p>
      )}
    </div>
  );
}
