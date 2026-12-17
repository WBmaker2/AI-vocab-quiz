import { useState } from "react";
import { createRoot } from "react-dom/client";
import { AppErrorBoundary } from "../src/components/AppErrorBoundary.jsx";
import { ListeningQuiz } from "../src/components/ListeningQuiz.jsx";
import { ModeSelector } from "../src/components/ModeSelector.jsx";
import { SentenceOrderQuiz } from "../src/components/SentenceOrderQuiz.jsx";
import { SpeakingQuiz } from "../src/components/SpeakingQuiz.jsx";
import { StudentBingoJoin } from "../src/components/StudentBingoJoin.jsx";
import { TeacherWorkspace } from "../src/components/TeacherWorkspace.jsx";
import { TeacherSentenceTab } from "../src/components/teacher/TeacherSentenceTab.jsx";
import { parseSentenceLines } from "../src/utils/sentenceOrder.js";
import { WordDictationGame } from "../src/components/WordDictationGame.jsx";
import { WordFishingGame } from "../src/components/WordFishingGame.jsx";
import { WordMatchingGame } from "../src/components/WordMatchingGame.jsx";
import { WordSpellingGame } from "../src/components/WordSpellingGame.jsx";
import { WordTypingGame } from "../src/components/WordTypingGame.jsx";
import { WordImage } from "../src/components/WordImage.jsx";
import { GRADE_OPTIONS, PUBLISHER_OPTIONS } from "../src/constants/vocabulary.js";

const fishingItems = [
  { id: "item-1", word: "apple", meaning: "사과" },
  { id: "item-2", word: "banana", meaning: "바나나" },
  { id: "item-3", word: "book", meaning: "책" },
  { id: "item-4", word: "cat", meaning: "고양이" },
  { id: "item-5", word: "dog", meaning: "강아지" },
  { id: "item-6", word: "egg", meaning: "달걀" },
];

const duplicateMeaningItems = [
  { id: "item-hello", word: "hello", meaning: "안녕" },
  { id: "item-hi", word: "hi", meaning: "안녕" },
  { id: "item-am", word: "am", meaning: "~이다" },
  { id: "item-is", word: "is", meaning: "~이다" },
  { id: "item-apple", word: "apple", meaning: "사과" },
  { id: "item-banana", word: "banana", meaning: "바나나" },
];

const speech = {
  supported: true,
  speaking: false,
  cancel() {},
  speak() {
    return true;
  },
  speakAsync: async () => "ended",
  ensureVoicesReady: async () => [],
  warmup() {
    return true;
  },
  voices: [],
  voicesReady: true,
  hasEnglishVoice: true,
  speakError: "",
  voiceLabel: "",
  rate: 0.9,
  ratePreset: "standard",
  hasStoredRatePreset: true,
  setRatePreset() {},
};

const celebration = {
  playSuccess() {},
  playCompletion() {},
};

const leaderboardContext = {
  schoolId: "school-1",
  schoolName: "테스트초",
  grade: "3",
};

const progressionContext = {
  ...leaderboardContext,
  unit: "1",
  teacherUserId: "teacher-1",
  teacherName: "김선생",
};

const sentenceQuizItems = [
  {
    id: "sentence-1",
    order: 1,
    unit: "3",
    text: "I like apples.",
    tokens: ["I", "like", "apples", "."],
    createdAt: "2026-12-15T00:00:00.000Z",
  },
];

function createFakeSentenceManager() {
  const emptyPlan = {
    ok: true,
    plans: [],
    errors: [],
    summary: {
      unitCount: 0,
      addedCount: 0,
      removedCount: 0,
      skippedDuplicateCount: 0,
      publishedChangeCount: 0,
      unchangedUnitCount: 2,
    },
  };

  return {
    activeGrade: "3",
    mode: "single",
    setMode() {},
    catalog: [],
    catalogLoaded: true,
    loading: false,
    saving: false,
    status: "",
    error: "",
    knownUnits: ["1", "2"],
    activate: async () => {},
    refreshCatalog: async () => [],
    changeGrade() {},
    addCustomUnit: () => ({ ok: true, unit: "3", error: "" }),
    hasUnsavedChanges: false,
    discardEdits() {},
    single: {
      unit: "1",
      existingSet: null,
      items: [],
      published: false,
      hasUnsavedChanges: false,
      selectUnit() {},
      addSentences: () => ({
        ok: true,
        addedCount: 0,
        skippedDuplicateCount: 0,
        errors: [],
      }),
      updateSentence: () => ({ ok: true, error: "" }),
      removeSentence() {},
      moveSentence() {},
      setPublished() {},
      discardChanges() {},
      save: async () => false,
      deleteSet: async () => false,
    },
    bulk: {
      scope: "grade",
      setScope() {},
      selectedUnits: [],
      targetUnits: ["1", "2"],
      drafts: {},
      bulkMode: "append",
      setBulkMode() {},
      hasUnsavedChanges: false,
      getDraft: () => ({ inputText: "", published: false }),
      updateDraft() {},
      fillFromExisting() {},
      toggleUnit() {},
      removeDraft() {},
      discardChanges() {},
      buildPlan: () => emptyPlan,
      save: async () => false,
    },
  };
}

const commonProps = {
  items: fishingItems,
  speech,
  celebration,
  leaderboardContext,
  progressionContext,
  remoteConfigured: false,
  studentNameDraft: "",
  onStudentNameDraftChange: () => {},
  onBack: () => {},
};

class FakeSpeechRecognition {
  constructor() {
    this.lang = "";
    this.interimResults = false;
    this.maxAlternatives = 1;
    this.continuous = false;
  }

  start() {
    this.onstart?.();
  }

  stop() {
    this.onend?.();
  }

  abort() {
    this.onend?.();
  }
}

if (typeof window !== "undefined" && !window.SpeechRecognition) {
  window.SpeechRecognition = FakeSpeechRecognition;
}

class ResultSpeechRecognition extends FakeSpeechRecognition {
  start() {
    // 실제 브라우저처럼 start 이벤트와 결과 이벤트를 비동기로 보낸다.
    window.setTimeout(() => {
      this.onstart?.();
      window.setTimeout(() => {
        const alternative = { transcript: "I like apples.", confidence: 0.96 };
        const result = [alternative];
        result.isFinal = true;
        this.onresult?.({ results: [result] });
        this.onend?.();
      }, 40);
    }, 10);
  }

  stop() {
    this.onend?.();
  }
}

class NoSpeechRecognition extends FakeSpeechRecognition {
  start() {
    window.setTimeout(() => {
      this.onstart?.();
      window.setTimeout(() => {
        this.onend?.();
      }, 30);
    }, 10);
  }

  stop() {
    this.onend?.();
  }
}

class PermissionDeniedSpeechRecognition extends FakeSpeechRecognition {
  start() {
    this.onstart?.();
    window.setTimeout(() => {
      this.onerror?.({ error: "not-allowed" });
      this.onend?.();
    }, 20);
  }
}

class NetworkErrorSpeechRecognition extends FakeSpeechRecognition {
  static async available() {
    return "downloadable";
  }

  static async install() {
    return true;
  }

  start() {
    this.onstart?.();

    if (!this.processLocally) {
      window.setTimeout(() => {
        this.onerror?.({ error: "network" });
        this.onend?.();
      }, 20);
      return;
    }

    window.setTimeout(() => {
      const alternative = { transcript: "apple", confidence: 0.95 };
      const result = [alternative];
      result.isFinal = true;
      this.onresult?.({ results: [result] });
      this.onend?.();
    }, 40);
  }
}

const teacherProps = {
  gradeOptions: GRADE_OPTIONS,
  publisherOptions: PUBLISHER_OPTIONS,
  remoteConfigured: true,
  auth: {
    loading: false,
    signedIn: true,
    error: "",
    signOut() {},
    signInWithGoogle() {},
  },
  profile: {
    userId: "teacher-1",
    schoolId: "",
    schoolName: "테스트초",
    teacherName: "김선생",
    isActive: true,
    gradePublishers: {},
  },
  profileLoading: false,
  profileError: "",
  requiresOnboarding: false,
  onboarding: {
    schoolName: "",
    teacherName: "",
    suggestions: [],
    searching: false,
    saving: false,
    status: "",
    error: "",
    resetToProfile() {},
    save: async () => true,
    deleteTeacher: async () => true,
    deleteSchool: async () => true,
    updateField() {},
    chooseSchool() {},
  },
  selection: { grade: "3", unit: "1" },
  publisher: "",
  units: ["1", "2"],
  published: false,
  catalogEntry: null,
  status: "",
  autoSaveStatus: "",
  error: "",
  loading: false,
  saving: false,
  importing: false,
  copyLoading: false,
  copying: false,
  dirty: false,
  items: [],
  speech,
  copySources: [],
  selectedCopySourceId: "",
  copyStatus: "",
  copyError: "",
  leaderboard: {
    activityType: "matching",
    tab: "week",
    boards: {},
    loading: false,
    error: "",
    status: "",
    editingName: "",
    draftName: "",
    saving: false,
    leaderboardGrade: "3",
    refresh() {},
    startEdit() {},
    cancelEdit() {},
    setDraftName() {},
    renameStudent: async () => true,
    deleteStudent: async () => true,
    setActivityType() {},
    setTab() {},
    setLeaderboardGrade() {},
  },
  bingo: {
    availableUnits: ["1"],
    selectedUnits: [],
    selectedUnitLabels: [],
    items: [],
    boardSize: 0,
    canStart: false,
    toggleUnit() {},
  },
  canStartBingo: false,
  sentence: createFakeSentenceManager(),
  onSelectionChange() {},
  onPublisherChange() {},
  onPublishedChange() {},
  onLoadSet() {},
  onSaveSet() {},
  onDeleteSet() {},
  onResetGradeSets() {},
  onImportWorkbook() {},
  onSearchCopySources() {},
  onSelectCopySource() {},
  onCopySource() {},
  onAddItem() {},
  onUpdateItem() {},
  onRemoveItem() {},
  onClearItems() {},
  onOpenBingoHost() {},
  onBack() {},
};

function BrokenActivity() {
  throw new Error("smoke boundary failure");
}

function ErrorBoundarySmoke() {
  const [returnedHome, setReturnedHome] = useState(false);

  if (returnedHome) {
    return <h2>홈 복귀 성공</h2>;
  }

  return (
    <AppErrorBoundary
      eyebrow="Smoke Error"
      title="테스트 활동 오류"
      onHome={() => setReturnedHome(true)}
    >
      <BrokenActivity />
    </AppErrorBoundary>
  );
}

function SentenceTeacherSmoke() {
  const [mode, setMode] = useState("single");
  const base = createFakeSentenceManager();
  const sentence = {
    ...base,
    mode,
    setMode,
    single: {
      ...base.single,
      addSentences(text) {
        const parsed = parseSentenceLines(text);

        if (parsed.errors.length > 0) {
          return {
            ok: false,
            addedCount: 0,
            skippedDuplicateCount: 0,
            errors: parsed.errors,
          };
        }

        return {
          ok: true,
          addedCount: parsed.valid.length,
          skippedDuplicateCount: 0,
          errors: [],
        };
      },
    },
  };

  return (
    <TeacherSentenceTab
      sentence={sentence}
      gradeOptions={GRADE_OPTIONS}
      speech={speech}
    />
  );
}

function SentenceLaunchSmoke() {
  const [selectedUnits, setSelectedUnits] = useState(["1"]);
  const noop = () => {};

  return (
    <ModeSelector
      gradeOptions={GRADE_OPTIONS}
      remoteConfigured
      auth={{ signedIn: false }}
      schoolQuery=""
      schoolBrowseMode="featured"
      featuredSchools={[{ id: "school-1", name: "테스트초" }]}
      featuredSchoolsLoading={false}
      schoolResults={[]}
      schoolSearchLoading={false}
      selectedSchool={{ id: "school-1", name: "테스트초" }}
      teachers={[{ userId: "teacher-1", teacherName: "김선생" }]}
      teachersLoading={false}
      selectedTeacher={{ userId: "teacher-1", teacherName: "김선생" }}
      selection={{ grade: "3", unit: "1" }}
      units={["1", "2"]}
      matchingUnits={[]}
      vocabularyLoading={false}
      matchingLoading={false}
      initialMatchingPanelOpen={false}
      unitsLoading={false}
      status=""
      error=""
      hasVocabulary
      currentItemCount={6}
      sentenceUnits={[
        { unit: "1", count: 3 },
        { unit: "2", count: 2 },
      ]}
      sentenceSelectedUnits={selectedUnits}
      sentenceLoading={false}
      sentencePreparing={false}
      sentenceError=""
      onSchoolQueryChange={noop}
      onSearchSchools={noop}
      onChooseSchool={noop}
      onChooseTeacher={noop}
      onSelectionChange={noop}
      onLoadSet={noop}
      onToggleMatchingUnit={noop}
      onSeedMatchingUnits={noop}
      onLoadMatchingSet={async () => false}
      onToggleSentenceUnit={(unit) =>
        setSelectedUnits((current) =>
          current.includes(unit)
            ? current.filter((entry) => entry !== unit)
            : [...current, unit].sort(),
        )
      }
      onLoadSentenceSets={async () => false}
      onOpenSentenceOrder={noop}
      onOpenTeacher={noop}
      onOpenListening={noop}
      onOpenSpeaking={noop}
      onOpenDictation={noop}
      onOpenMatching={noop}
      onOpenFishing={noop}
      onOpenSpelling={noop}
      onOpenTyping={noop}
      onOpenBingo={noop}
    />
  );
}

function BingoJoinSmoke() {
  const [joinCode, setJoinCode] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [joined, setJoined] = useState(false);

  return (
    <div>
      {joined ? <p role="status">빙고 참여 요청됨</p> : null}
      <StudentBingoJoin
        sessionCode="482913"
        sessionTitle="빙고 참여"
        teacherName="김선생"
        playerName={playerName}
        joinCode={joinCode}
        statusMessage=""
        errorMessage=""
        joining={false}
        onSessionCodeChange={setJoinCode}
        onPlayerNameChange={setPlayerName}
        onJoin={() => setJoined(true)}
        onBack={() => {}}
      />
    </div>
  );
}

function renderActivity(activity) {
  switch (activity) {
    case "error-boundary":
      return <ErrorBoundarySmoke />;
    case "sentence-launch":
      return <SentenceLaunchSmoke />;
    case "sentence-pronounce":
      window.SpeechRecognition = ResultSpeechRecognition;
      window.webkitSpeechRecognition = ResultSpeechRecognition;
      return (
        <SentenceOrderQuiz
          items={sentenceQuizItems}
          selectedUnits={["3"]}
          speech={speech}
          celebration={celebration}
          studentGrade="3"
          onBack={() => {}}
        />
      );
    case "sentence-pronounce-empty":
      window.SpeechRecognition = NoSpeechRecognition;
      window.webkitSpeechRecognition = NoSpeechRecognition;
      return (
        <SentenceOrderQuiz
          items={sentenceQuizItems}
          selectedUnits={["3"]}
          speech={speech}
          celebration={celebration}
          studentGrade="3"
          onBack={() => {}}
        />
      );
    case "sentence-order":
      return (
        <SentenceOrderQuiz
          items={sentenceQuizItems}
          selectedUnits={["3"]}
          speech={speech}
          celebration={celebration}
          studentGrade="3"
          onBack={() => {}}
        />
      );
    case "teacher-sentence":
      return <SentenceTeacherSmoke />;
    case "word-image-meaning":
      return (
        <div>
          <div id="bat-baseball">
            <WordImage item={{ word: "bat", meaning: "야구 방망이" }} />
          </div>
          <div id="bat-animal">
            <WordImage item={{ word: "bat", meaning: "박쥐" }} />
          </div>
          <div id="fly-verb">
            <WordImage item={{ word: "fly", meaning: "날다" }} />
          </div>
          <div id="orange-color">
            <WordImage item={{ word: "orange", meaning: "주황" }} />
          </div>
          <div id="fig-empty">
            <WordImage item={{ word: "fig", meaning: "무화과" }} />
          </div>
        </div>
      );
    case "listening":
      return <ListeningQuiz {...commonProps} studentGrade="3" />;
    case "speaking":
      return <SpeakingQuiz {...commonProps} studentGrade="3" />;
    case "speaking-network":
      window.SpeechRecognition = NetworkErrorSpeechRecognition;
      window.webkitSpeechRecognition = NetworkErrorSpeechRecognition;
      return (
        <SpeakingQuiz
          {...commonProps}
          items={[{ id: "item-1", word: "apple", meaning: "사과" }]}
          studentGrade="3"
        />
      );
    case "speaking-blocked":
      window.SpeechRecognition = PermissionDeniedSpeechRecognition;
      window.webkitSpeechRecognition = PermissionDeniedSpeechRecognition;
      Object.defineProperty(window.navigator, "mediaDevices", {
        configurable: true,
        value: {
          getUserMedia: async () => {
            const error = new Error("Permission denied");
            error.name = "NotAllowedError";
            throw error;
          },
          enumerateDevices: async () => [],
        },
      });
      return (
        <SpeakingQuiz
          {...commonProps}
          items={[{ id: "item-1", word: "apple", meaning: "사과" }]}
          studentGrade="3"
        />
      );
    case "matching":
      return (
        <WordMatchingGame
          {...commonProps}
          selectedUnits={["1"]}
          onChooseUnits={() => {}}
        />
      );
    case "matching-duplicates":
      return (
        <WordMatchingGame
          {...commonProps}
          items={duplicateMeaningItems.slice(0, 5)}
          selectedUnits={["1"]}
          onChooseUnits={() => {}}
        />
      );
    case "spelling":
      return <WordSpellingGame {...commonProps} />;
    case "dictation":
      return <WordDictationGame {...commonProps} studentGrade="3" />;
    case "typing":
    case "typing-review":
      return (
        <WordTypingGame
          {...commonProps}
          items={[{ id: "item-1", word: "apple", meaning: "사과" }]}
        />
      );
    case "bingo":
      return <BingoJoinSmoke />;
    case "teacher":
      return <TeacherWorkspace {...teacherProps} />;
    case "fishing-duplicates":
      return (
        <WordFishingGame
          {...commonProps}
          items={duplicateMeaningItems.slice(0, 6)}
        />
      );
    case "fishing":
    default:
      return <WordFishingGame {...commonProps} />;
  }
}

const activity =
  new URLSearchParams(window.location.search).get("activity") ??
  new URLSearchParams(window.location.search).get("game") ??
  "fishing";

createRoot(document.getElementById("root")).render(renderActivity(activity));
