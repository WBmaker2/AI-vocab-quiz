import { useEffect, useMemo, useRef, useState } from "react";
import { CURRICULUM } from "../constants/curriculum.js";
import { TeacherBingoTab } from "./teacher/TeacherBingoTab.jsx";
import { TeacherProfileSection } from "./teacher/TeacherProfileSection.jsx";
import {
  ApprovalPendingGate,
  LoadingGate,
  OnboardingGate,
  ProfileErrorGate,
  RemoteConfigGate,
  SignInGate,
} from "./teacher/TeacherWorkspaceGates.jsx";
import { TeacherBulkTab } from "./teacher/TeacherBulkTab.jsx";
import { TeacherGameSettingsTab } from "./teacher/TeacherGameSettingsTab.jsx";
import { TeacherLeaderboardTab } from "./teacher/TeacherLeaderboardTab.jsx";
import { TeacherManageTab } from "./teacher/TeacherManageTab.jsx";
import { TeacherSentenceTab } from "./teacher/TeacherSentenceTab.jsx";
import {
  buildTeacherWorkspaceSummaryChips,
  getTeacherProfilePanelMode,
} from "./teacher/teacherWorkspaceView.js";

const EMPTY_FORM = {
  word: "",
  meaning: "",
  imageHint: "",
  imageUrl: "",
  exampleSentence: "",
};

const CREATE_UNIT_VALUE = "__create_new_unit__";
const DEFAULT_TEACHER_TAB = "manage";
const TEACHER_WORKSPACE_TABS = [
  {
    id: "manage",
    label: "기본 관리",
    description:
      "단원 선택, 새 단어 추가, 등록된 단어 조회까지 기본 단어 세트 관리 작업을 한곳에 모았습니다.",
  },
  {
    id: "games",
    label: "게임 설정",
    description:
      "학년별로 학생 첫 화면에 영단어 우주 여행과 영단어 마블 진입 버튼을 보여줄지 정합니다.",
  },
  {
    id: "bulk",
    label: "일괄 등록",
    description:
      "YBM(최) 교과 학습 자료를 엑셀 파일로 단원 일괄 등록하고 학년 단위로 초기화할 수 있습니다.",
  },
  {
    id: "sentence",
    label: "문장 순서",
    description:
      "문장 순서 맞추기 퀴즈에 쓸 단원별 핵심 문장을 등록하고 학생 공개 여부를 관리합니다.",
  },
  {
    id: "bingo",
    label: "학급 빙고",
    description:
      "학생 공개 상태를 확인하고, 여러 단원을 묶어 학급 빙고 수업을 바로 준비할 수 있습니다.",
  },
  {
    id: "leaderboard",
    label: "리더보드",
    description:
      "활동별 리더보드 기록을 불러와 이름 수정과 기록 삭제를 전용 화면에서 관리합니다.",
  },
];

export function TeacherWorkspace({
  gradeOptions,
  remoteConfigured,
  auth,
  profile,
  profileLoading,
  profileError,
  requiresOnboarding,
  onboarding,
  selection,
  units,
  published,
  catalogEntry,
  status,
  autoSaveStatus,
  error,
  loading,
  saving,
  importing,
  dirty,
  items,
  speech,
  leaderboard,
  sentence,
  gameSettings,
  onSelectionChange,
  onPublishedChange,
  onLoadSet,
  onSaveSet,
  onDeleteSet,
  onResetGradeSets,
  onImportWorkbook,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  onClearItems,
  onOpenBingoHost,
  canStartBingo = false,
  bingo,
  onBack,
}) {
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState("");
  const [importFile, setImportFile] = useState(null);
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(DEFAULT_TEACHER_TAB);
  const [unitChoice, setUnitChoice] = useState(
    units.includes(selection.unit) ? selection.unit : CREATE_UNIT_VALUE,
  );
  const [newUnitDraft, setNewUnitDraft] = useState(
    units.includes(selection.unit) ? "" : selection.unit,
  );
  const importInputRef = useRef(null);

  const stats = useMemo(
    () => ({
      total: items.length,
      withExamples: items.filter((item) => item.exampleSentence).length,
    }),
    [items],
  );

  useEffect(() => {
    if (selection.unit && units.includes(selection.unit)) {
      setUnitChoice(selection.unit);
      setNewUnitDraft("");
      return;
    }

    if (selection.unit) {
      setUnitChoice(CREATE_UNIT_VALUE);
      setNewUnitDraft(selection.unit);
      return;
    }

    if (unitChoice === CREATE_UNIT_VALUE) {
      setNewUnitDraft("");
      return;
    }

    if (units.length === 0) {
      setUnitChoice("");
      setNewUnitDraft("");
    }
  }, [selection.unit, units, unitChoice]);

  function resetForm() {
    setFormValues(EMPTY_FORM);
    setEditingId("");
  }

  function clearImportSelection() {
    setImportFile(null);
    if (importInputRef.current) {
      importInputRef.current.value = "";
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const normalizedItem = {
      word: formValues.word.trim(),
      meaning: formValues.meaning.trim(),
      imageHint: formValues.imageHint.trim(),
      exampleSentence: formValues.exampleSentence.trim(),
    };

    if (!normalizedItem.word || !normalizedItem.meaning) {
      return;
    }

    if (editingId) {
      onUpdateItem(editingId, normalizedItem);
    } else {
      onAddItem(normalizedItem);
    }

    resetForm();
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setFormValues((current) => ({ ...current, [name]: value }));
  }

  function handleUnitChoiceChange(nextChoice) {
    setUnitChoice(nextChoice);

    if (nextChoice === CREATE_UNIT_VALUE) {
      setNewUnitDraft("");
      onSelectionChange("unit", "");
      return;
    }

    setNewUnitDraft("");
    onSelectionChange("unit", nextChoice);
  }

  function handleUnitDraftChange(value) {
    setNewUnitDraft(value);
    onSelectionChange("unit", value);
  }

  function handleEdit(item) {
    setEditingId(item.id);
    setFormValues({
      word: item.word,
      meaning: item.meaning,
      imageHint: item.imageHint,
      exampleSentence: item.exampleSentence,
    });
  }

  function previewWord(word) {
    if (!speech.supported || !word) {
      return;
    }

    speech.speak(word, {
      lang: "en-US",
      rate: 0.9,
    });
  }

  async function handleImportWorkbook() {
    const didStart = await onImportWorkbook(importFile, selection.grade);
    if (didStart) {
      clearImportSelection();
    }
  }

  function handleResetGradeSets() {
    const shouldReset = window.confirm(
      `${selection.grade}학년의 기존 저장 단어카드를 모두 초기화하시겠습니까?\n이 작업은 현재 학년에 저장된 모든 단원을 삭제하며 되돌릴 수 없습니다.`,
    );

    if (!shouldReset) {
      return;
    }

    onResetGradeSets();
    clearImportSelection();
  }

  function handleTabChange(nextTabId) {
    if (nextTabId === activeTab) {
      return;
    }

    if (
      activeTab === "sentence" &&
      nextTabId !== "sentence" &&
      sentence?.hasUnsavedChanges
    ) {
      const shouldDiscard = window.confirm(
        "저장하지 않은 문장 변경사항이 있습니다. 저장하지 않고 이동할까요?",
      );

      if (!shouldDiscard) {
        return;
      }

      sentence.discardEdits();
    }

    setActiveTab(nextTabId);
  }

  function handleOpenProfileEditor() {
    onboarding?.resetToProfile?.();
    setProfileEditorOpen(true);
  }

  function handleCancelProfileEditor() {
    onboarding?.resetToProfile?.();
    setProfileEditorOpen(false);
  }

  async function handleSaveProfileEditor() {
    const saved = await onboarding?.save?.();
    if (saved) {
      setProfileEditorOpen(false);
    }
  }

  const activeTeacherTab =
    TEACHER_WORKSPACE_TABS.find((tab) => tab.id === activeTab) ??
    TEACHER_WORKSPACE_TABS[0];
  const profilePanelMode = getTeacherProfilePanelMode(profileEditorOpen, profile);
  const summaryChips = buildTeacherWorkspaceSummaryChips({
    total: stats.total,
    withExamples: stats.withExamples,
    published: Boolean(published),
  });

  if (!remoteConfigured) {
    return <RemoteConfigGate onBack={onBack} />;
  }

  if (auth.loading || profileLoading) {
    return <LoadingGate onBack={onBack} />;
  }

  if (!auth.signedIn) {
    return <SignInGate onBack={onBack} auth={auth} />;
  }

  if (profileError) {
    return <ProfileErrorGate auth={auth} profileError={profileError} />;
  }

  if (requiresOnboarding) {
    return <OnboardingGate onBack={onBack} auth={auth} onboarding={onboarding} />;
  }

  if (profilePanelMode === "approval-pending") {
    return <ApprovalPendingGate onBack={onBack} auth={auth} profile={profile} />;
  }

  return (
    <section className="workspace-panel workspace-panel-compact">
      <div className="section-heading">
        <div>
          <p className="mode-label">Curriculum Admin</p>
          <h2>YBM(최) 교과 학습 자료 관리</h2>
          <p className="inline-hint">
            {CURRICULUM.scopeName} · 관리자 {profile?.teacherName ?? ""}
          </p>
        </div>
        <div className="toolbar-row">
          <button className="ghost-button" onClick={onBack}>
            홈으로
          </button>
          <button className="ghost-button" onClick={auth.signOut}>
            로그아웃
          </button>
        </div>
      </div>

      {profile ? <TeacherProfileSection expanded={profilePanelMode === "expanded"} profile={profile} onboarding={onboarding} onCancelProfileEditor={handleCancelProfileEditor} onSaveProfileEditor={handleSaveProfileEditor} onOpenProfileEditor={handleOpenProfileEditor} /> : null}

      <div className="teacher-workspace-tabs-wrap">
        <div className="teacher-summary-chips" aria-label="현재 단어 세트 요약">
          {summaryChips.map((chip) => (
            <span key={chip.id} className="teacher-summary-chip">
              {chip.label}
            </span>
          ))}
        </div>
        <div
          className="teacher-workspace-tabs"
          role="tablist"
          aria-label="관리자 기능 탭"
        >
          {TEACHER_WORKSPACE_TABS.map((tab) => (
            <button
              key={tab.id}
              id={`teacher-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`teacher-panel-${tab.id}`}
              className={
                activeTab === tab.id
                  ? "teacher-workspace-tab teacher-workspace-tab-active"
                  : "teacher-workspace-tab"
              }
              onClick={() => handleTabChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div
        id={`teacher-panel-${activeTeacherTab.id}`}
        role="tabpanel"
        aria-labelledby={`teacher-tab-${activeTeacherTab.id}`}
        className="teacher-workspace-tab-panel"
      >
        {activeTab === "leaderboard" ? (
          <TeacherLeaderboardTab
            profile={profile}
            gradeOptions={gradeOptions}
            leaderboard={leaderboard}
          />
        ) : null}

        {activeTab === "games" ? (
          <TeacherGameSettingsTab
            gameSettings={gameSettings}
            gradeOptions={gradeOptions}
          />
        ) : null}

        {activeTab === "bulk" ? (
          <TeacherBulkTab
            importing={importing}
            saving={saving}
            importFile={importFile}
            importInputRef={importInputRef}
            selection={selection}
            onImportFileChange={setImportFile}
            onResetGradeSets={handleResetGradeSets}
            onImportWorkbook={handleImportWorkbook}
          />
        ) : null}

        {activeTab === "manage" ? (
          <TeacherManageTab
            gradeOptions={gradeOptions}
            selection={selection}
            units={units}
            createUnitValue={CREATE_UNIT_VALUE}
            unitChoice={unitChoice}
            newUnitDraft={newUnitDraft}
            published={published}
            catalogEntry={catalogEntry}
            error={error}
            status={status}
            autoSaveStatus={autoSaveStatus}
            dirty={dirty}
            saving={saving}
            loading={loading}
            items={items}
            speech={speech}
            formValues={formValues}
            editingId={editingId}
            onSelectionChange={onSelectionChange}
            onUnitChoiceChange={handleUnitChoiceChange}
            onUnitDraftChange={handleUnitDraftChange}
            onPublishedChange={onPublishedChange}
            onLoadSet={onLoadSet}
            onSaveSet={onSaveSet}
            onDeleteSet={onDeleteSet}
            onFormChange={handleChange}
            onFormSubmit={handleSubmit}
            onResetForm={resetForm}
            onPreviewWord={previewWord}
            onEditItem={handleEdit}
            onDeleteItem={onRemoveItem}
            onClearItems={onClearItems}
          />
        ) : null}

        {activeTab === "sentence" && sentence ? (
          <TeacherSentenceTab
            sentence={sentence}
            gradeOptions={gradeOptions}
            speech={speech}
          />
        ) : null}

        {activeTab === "bingo" ? (
          <TeacherBingoTab
            bingo={bingo}
            units={units}
            canStartBingo={canStartBingo}
            onOpenBingoHost={onOpenBingoHost}
            onBack={onBack}
          />
        ) : null}
      </div>
    </section>
  );
}
