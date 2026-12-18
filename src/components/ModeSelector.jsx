import { useEffect, useRef, useState } from "react";
import { CURRICULUM } from "../constants/curriculum.js";
import { SentenceOrderLaunchPanel } from "./sentence-order/SentenceOrderLaunchPanel.jsx";

const SHOW_DICTATION_BUTTON = false;

export function ModeSelector({
  gradeOptions,
  remoteConfigured,
  selection,
  units,
  matchingUnits,
  vocabularyLoading,
  matchingLoading,
  initialMatchingPanelOpen,
  unitsLoading,
  status,
  error,
  hasVocabulary,
  currentItemCount,
  sentenceUnits = [],
  sentenceSelectedUnits = [],
  sentenceLoading = false,
  sentencePreparing = false,
  sentenceError = "",
  onSelectionChange,
  onLoadSet,
  onToggleMatchingUnit,
  onSeedMatchingUnits,
  onLoadMatchingSet,
  onToggleSentenceUnit,
  onLoadSentenceSets,
  onOpenSentenceOrder,
  onOpenListening,
  onOpenSpeaking,
  onOpenDictation,
  onOpenMatching,
  onOpenFishing,
  onOpenSpelling,
  onOpenTyping,
  onOpenBingo,
  onOpenMarble,
  onOpenSpaceVoyage,
  showMarble = true,
  showSpaceVoyage = true,
}) {
  const [matchingPanelOpen, setMatchingPanelOpen] = useState(false);
  const [sentencePanelOpen, setSentencePanelOpen] = useState(false);
  const scopeKey = `${selection?.grade ?? ""}::${selection?.unit ?? ""}`;
  const previousScopeRef = useRef(scopeKey);
  const setLoadBusy =
    vocabularyLoading || matchingLoading || sentenceLoading || sentencePreparing;
  const studentFlowBusy = unitsLoading || setLoadBusy;
  const currentUnitHasSentences = sentenceUnits.some(
    (entry) => entry.unit === selection.unit,
  );
  const readySetLabel = hasVocabulary
    ? `${selection.grade}학년 ${selection.unit}단원 · ${currentItemCount}개 단어 준비 완료`
    : "";

  useEffect(() => {
    if (initialMatchingPanelOpen) {
      setMatchingPanelOpen(true);
    }
  }, [initialMatchingPanelOpen]);

  useEffect(() => {
    if (
      !hasVocabulary ||
      !matchingPanelOpen ||
      matchingUnits.length > 0 ||
      !selection.unit ||
      !units.includes(selection.unit)
    ) {
      return;
    }

    onSeedMatchingUnits(selection.unit);
  }, [
    hasVocabulary,
    matchingPanelOpen,
    matchingUnits.length,
    onSeedMatchingUnits,
    selection.unit,
    units,
  ]);

  useEffect(() => {
    if (previousScopeRef.current !== scopeKey) {
      previousScopeRef.current = scopeKey;
      setSentencePanelOpen(false);
      setMatchingPanelOpen(false);
    }
  }, [scopeKey]);

  async function handleStartMatching() {
    if (!hasVocabulary || matchingUnits.length === 0) {
      return;
    }

    const loaded = await onLoadMatchingSet();

    if (loaded) {
      onOpenMatching();
    }
  }

  async function handleStartSentenceOrder() {
    const loaded = await onLoadSentenceSets?.();

    if (loaded) {
      onOpenSentenceOrder?.();
    }
  }

  return (
    <section className="panel-grid">
      <article
        className="mode-card mode-card-student mode-card-priority"
        aria-busy={studentFlowBusy}
        tabIndex={-1}
      >
        <div className="mode-card-top">
          <p className="mode-label">Student Mode</p>
          <h2>학생 활동 시작</h2>
          <p className="curriculum-notice" role="note">
            {CURRICULUM.notice}
          </p>
          <p className="mode-card-copy">
            학년과 단원을 선택하고 학습 자료를 불러오세요.
          </p>
        </div>

        <div className="form-grid compact-grid">
          <label className="field">
            <span>학년</span>
            <select
              value={selection.grade}
              onChange={(event) =>
                onSelectionChange("grade", event.target.value)
              }
              disabled={!remoteConfigured}
            >
              {gradeOptions.map((grade) => (
                <option key={grade.value} value={grade.value}>
                  {grade.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>단원</span>
            <select
              value={selection.unit}
              onChange={(event) =>
                onSelectionChange("unit", event.target.value)
              }
              disabled={!remoteConfigured || unitsLoading}
            >
              <option value="">
                {unitsLoading ? "단원 확인 중..." : "단원 선택"}
              </option>
              {units.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}단원
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="toolbar-row">
          <button
            type="button"
            className="secondary-button"
            onClick={onLoadSet}
            disabled={
              !remoteConfigured ||
              !selection.grade ||
              !selection.unit ||
              setLoadBusy
            }
            aria-busy={vocabularyLoading || sentenceLoading}
          >
            {vocabularyLoading || sentenceLoading
              ? "단어 세트 불러오는 중..."
              : matchingLoading
                ? "게임 준비 중..."
                : "단어 세트 불러오기"}
          </button>
        </div>

        {sentencePanelOpen ? (
          <SentenceOrderLaunchPanel
            sentenceUnits={sentenceUnits}
            selectedUnits={sentenceSelectedUnits}
            loading={sentencePreparing}
            error={sentenceError}
            onToggleUnit={onToggleSentenceUnit}
            onStart={handleStartSentenceOrder}
            onClose={() => setSentencePanelOpen(false)}
          />
        ) : null}

        {matchingPanelOpen && hasVocabulary ? (
          <article className="matching-launch-card">
            <div className="section-heading compact">
              <div>
                <p className="mode-label">Word Matching Game</p>
                <h3>게임에 사용할 단원 선택</h3>
              </div>
            </div>
            <p className="question-copy">
              같은 학년 안에서 여러 단원을 체크하면, 선택한 모든 단원의 공개
              단어를 모아 짝 맞추기 게임을 시작합니다.
            </p>

            <div
              className="matching-unit-grid"
              role="group"
              aria-label="짝 맞추기 단원 선택"
            >
              {units.map((unit) => {
                const checked = matchingUnits.includes(unit);

                return (
                  <label key={unit} className="matching-unit-option">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleMatchingUnit(unit)}
                      disabled={setLoadBusy}
                    />
                    <span>{unit}단원</span>
                  </label>
                );
              })}
            </div>

            {units.length === 0 ? (
              <p className="inline-hint">
                학년을 고르면 공개된 단원 목록을 확인할 수 있습니다.
              </p>
            ) : null}

            <div className="toolbar-row">
              <button
                type="button"
                className="primary-button"
                onClick={handleStartMatching}
                disabled={matchingUnits.length === 0 || setLoadBusy}
                aria-busy={matchingLoading}
              >
                {matchingLoading
                  ? "게임 준비 중..."
                  : vocabularyLoading || sentenceLoading
                    ? "단어 세트 불러오는 중..."
                    : "선택한 단원으로 게임 시작"}
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={() => setMatchingPanelOpen(false)}
                disabled={matchingLoading}
              >
                닫기
              </button>
            </div>
          </article>
        ) : null}

        {!remoteConfigured ? (
          <p className="inline-hint warning-hint">
            Firebase 환경 변수가 없어서 공개 학습 자료를 불러올 수 없습니다.
          </p>
        ) : null}
        {error ? (
          <p className="inline-hint warning-hint" role="alert">
            {error}
          </p>
        ) : null}
        <div
          className="student-status-region"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {status ? <p className="inline-hint success-hint">{status}</p> : null}
          {hasVocabulary ? (
            <div className="student-set-ready">
              <span className="student-set-ready-kicker">Ready to learn</span>
              <strong>{readySetLabel}</strong>
            </div>
          ) : null}
        </div>

        <div className="activity-groups">
          <section
            className="activity-group activity-group-primary"
            aria-labelledby="core-study-label"
          >
            <p id="core-study-label" className="activity-group-label">
              기본 학습
            </p>
            <div className="stack-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={onOpenListening}
                disabled={!hasVocabulary}
              >
                듣기 퀴즈
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={onOpenSpeaking}
                disabled={!hasVocabulary}
              >
                말하기 연습
              </button>
              <button
                type="button"
                className={`secondary-button${sentencePanelOpen ? " secondary-button-active" : ""}`}
                onClick={() => setSentencePanelOpen((current) => !current)}
                disabled={
                  !hasVocabulary ||
                  sentenceUnits.length === 0 ||
                  setLoadBusy
                }
              >
                문장 순서 맞추기
              </button>
              {SHOW_DICTATION_BUTTON ? (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={onOpenDictation}
                  disabled={!hasVocabulary}
                >
                  받아쓰기
                </button>
              ) : null}
            </div>
          </section>

          <section
            className="activity-group activity-group-games"
            aria-labelledby="game-activity-label"
          >
            <p id="game-activity-label" className="activity-group-label">
              게임 활동
            </p>
            <div className="stack-actions">
              <button
                type="button"
                className="ghost-button"
                onClick={() => setMatchingPanelOpen((current) => !current)}
                disabled={
                  !remoteConfigured ||
                  !hasVocabulary ||
                  unitsLoading ||
                  setLoadBusy
                }
                title={
                  !hasVocabulary
                    ? "단어 세트를 불러온 뒤 사용할 수 있어요"
                    : undefined
                }
              >
                단어 짝 맞추기
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={onOpenFishing}
                disabled={!hasVocabulary}
              >
                단어 낚시
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={onOpenSpelling}
                disabled={!hasVocabulary}
              >
                철자 완성 게임
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={onOpenTyping}
                disabled={!hasVocabulary}
              >
                영어 단어 타자 게임
              </button>
              {showSpaceVoyage ? (
                <button
                  type="button"
                  className="ghost-button"
                  onClick={onOpenSpaceVoyage}
                  disabled={!remoteConfigured || !hasVocabulary || setLoadBusy}
                  title={
                    !hasVocabulary
                      ? "단어 세트를 불러온 뒤 사용할 수 있어요"
                      : undefined
                  }
                >
                  우주 여행
                </button>
              ) : null}
              {showMarble ? (
                <button
                  type="button"
                  className="ghost-button"
                  onClick={onOpenMarble}
                  disabled={!remoteConfigured || !hasVocabulary || setLoadBusy}
                  title={
                    !hasVocabulary
                      ? "단어 세트를 불러온 뒤 사용할 수 있어요"
                      : undefined
                  }
                >
                  영단어 마블
                </button>
              ) : null}
              <button
                type="button"
                className="ghost-button"
                onClick={onOpenBingo}
                disabled={!remoteConfigured}
              >
                학급 빙고
              </button>
            </div>
          </section>
        </div>

        {sentenceError ? (
          <p className="inline-hint warning-hint" role="alert">
            {sentenceError}
          </p>
        ) : null}

        {!hasVocabulary ? (
          <p className="inline-hint">
            학년과 단원을 고른 뒤 공개된 단어 세트를 먼저 불러오세요. 단어 세트를
            불러오면 영단어 마블·영단어 우주 여행 같은 게임 활동이 열리고,
            불러온 학년과 단원이 그 게임들의 기본 단원으로 선택됩니다. 해당
            단원의 문장 세트와 같은 학년의 문장 단원 목록도 함께 준비됩니다.
          </p>
        ) : sentenceUnits.length === 0 &&
          !sentenceError &&
          !sentenceLoading ? (
          <p className="inline-hint">
            이 학년에는 아직 공개된 문장 순서 문제가 없습니다. 관리자에게 문장
            등록을 요청하세요.
          </p>
        ) : sentenceUnits.length > 0 &&
          !currentUnitHasSentences &&
          !sentenceLoading ? (
          <p className="inline-hint">
            이 단원에는 공개된 문장이 없지만, 문장 순서 맞추기에서 같은 학년의
            다른 단원 문장을 체크해 풀 수 있습니다.
          </p>
        ) : null}
      </article>
    </section>
  );
}
