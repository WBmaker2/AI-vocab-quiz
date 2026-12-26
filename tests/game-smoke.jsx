import { useState } from "react";
import { createRoot } from "react-dom/client";
import { AppErrorBoundary } from "../src/components/AppErrorBoundary.jsx";
import { ListeningQuiz } from "../src/components/ListeningQuiz.jsx";
import { ModeSelector } from "../src/components/ModeSelector.jsx";
import { SchoolAccessGate } from "../src/components/SchoolAccessGate.jsx";
import { SentenceOrderQuiz } from "../src/components/SentenceOrderQuiz.jsx";
import { SpeakingQuiz } from "../src/components/SpeakingQuiz.jsx";
import { StudentBingoJoin } from "../src/components/StudentBingoJoin.jsx";
import { TeacherWorkspace } from "../src/components/TeacherWorkspace.jsx";
import { TeacherSentenceTab } from "../src/components/teacher/TeacherSentenceTab.jsx";
import { parseSentenceLines } from "../src/utils/sentenceOrder.js";
import { WordDictationGame } from "../src/components/WordDictationGame.jsx";
import { WordFishingGame } from "../src/components/WordFishingGame.jsx";
import { WordMatchingGame } from "../src/components/WordMatchingGame.jsx";
import { WordMarbleGame } from "../src/components/WordMarbleGame.jsx";
import { WordSpaceVoyageGame } from "../src/components/WordSpaceVoyageGame.jsx";
import { MarbleQuestionDialog } from "../src/components/marble/MarbleQuestionDialog.jsx";
import { MarbleResult } from "../src/components/marble/MarbleResult.jsx";
import { TeacherGameSettingsTab } from "../src/components/teacher/TeacherGameSettingsTab.jsx";
import { WordSpellingGame } from "../src/components/WordSpellingGame.jsx";
import { WordTypingGame } from "../src/components/WordTypingGame.jsx";
import { WordImage } from "../src/components/WordImage.jsx";
import { GRADE_OPTIONS, PUBLISHER_OPTIONS } from "../src/constants/vocabulary.js";
import {
  createDefaultGameVisibilityMap,
  getDirtyGameVisibilityGrades,
} from "../src/utils/gameVisibility.js";
import { getMarbleResults } from "../src/utils/marbleEngine.js";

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

// 실제 Google 로그인 없이 계정 종류별 흐름을 확인하는 가짜 인증 클라이언트.
function createFakeAuthClient() {
  const accounts = [
    { uid: "outsider", email: "outsider@gmail.com", emailVerified: true },
    { uid: "student", email: "student@dc.es.kr", emailVerified: true },
  ];
  let listener = () => {};

  return {
    configured: true,
    subscribe(callback) {
      listener = callback;
      const timer = window.setTimeout(() => callback(null), 0);
      return () => window.clearTimeout(timer);
    },
    async signIn() {
      const account = accounts.shift();
      listener(account);
      return account;
    },
    async signOut() {
      window.__schoolSignOutCount = (window.__schoolSignOutCount ?? 0) + 1;
      listener(null);
    },
  };
}

const fakeAuthClient = createFakeAuthClient();

// 앞사람의 로그인이 기기에 남아 있는 상황을 만드는 가짜 인증 클라이언트.
function createReturningAuthClient() {
  const previous = { uid: "previous", email: "previous@dc.es.kr", emailVerified: true };
  const next = { uid: "next", email: "next@dc.es.kr", emailVerified: true };
  let cancelNextSignIn = true;
  let listener = () => {};

  return {
    configured: true,
    subscribe(callback) {
      listener = callback;
      const timer = window.setTimeout(() => callback(previous), 0);
      return () => window.clearTimeout(timer);
    },
    async signIn() {
      if (cancelNextSignIn) {
        cancelNextSignIn = false;
        throw Object.assign(new Error("closed"), { code: "auth/popup-closed-by-user" });
      }

      listener(next);
      return next;
    },
    async signOut() {
      listener(null);
    },
  };
}

const returningAuthClient = createReturningAuthClient();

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

const marbleVocabularyByUnit = {
  "1": [
    { id: "m-u1-apple", word: "apple", meaning: "사과", exampleSentence: "I eat an apple." },
    { id: "m-u1-banana", word: "banana", meaning: "바나나", exampleSentence: "The banana is yellow." },
    { id: "m-u1-book", word: "book", meaning: "책", exampleSentence: "This is my book." },
    { id: "m-u1-cat", word: "cat", meaning: "고양이", exampleSentence: "The cat is sleeping." },
    { id: "m-u1-dog", word: "dog", meaning: "강아지", exampleSentence: "My dog is happy." },
  ],
  "2": [
    { id: "m-u2-egg", word: "egg", meaning: "달걀", exampleSentence: "I want an egg." },
    { id: "m-u2-fish", word: "fish", meaning: "물고기", exampleSentence: "The fish can swim." },
    { id: "m-u2-girl", word: "girl", meaning: "소녀", exampleSentence: "The girl is singing." },
    { id: "m-u2-hat", word: "hat", meaning: "모자", exampleSentence: "This is my hat." },
  ],
};

const marbleSentencesByUnit = {
  "1": [{ id: "m-s-u1-1", text: "I like apples." }],
  "2": [{ id: "m-s-u2-1", text: "The girl is singing." }],
};

const marbleDataSource = {
  listUnits: async () => ["1", "2"],
  listSentenceUnits: async () => [
    { unit: "1", count: 1 },
    { unit: "2", count: 1 },
  ],
  fetchVocabularySet: async ({ unit }) => marbleVocabularyByUnit[unit] ?? [],
  fetchSentenceSet: async ({ unit }) => ({
    unit,
    grade: "3",
    published: true,
    items: marbleSentencesByUnit[unit] ?? [],
  }),
};

let marbleRngState = 20261217;

function marbleRng() {
  marbleRngState = (Math.imul(marbleRngState, 1664525) + 1013904223) >>> 0;
  return marbleRngState / 4294967296;
}

const marbleSpeech = {
  ...speech,
  cancel() {},
  warmup() {
    return true;
  },
  async speakAsync(text) {
    window.__marbleSpoken = [...(window.__marbleSpoken ?? []), text];
    return "ended";
  },
};

const marblePrepared = {
  grade: "3",
  units: ["1", "2"],
  items: [
    ...marbleVocabularyByUnit["1"].map((item) => ({ ...item, unit: "1" })),
    ...marbleVocabularyByUnit["2"].map((item) => ({ ...item, unit: "2" })),
  ],
  sentences: [
    ...marbleSentencesByUnit["1"].map((item) => ({ ...item, unit: "1" })),
    ...marbleSentencesByUnit["2"].map((item) => ({ ...item, unit: "2" })),
  ],
  validation: { ok: true, message: "" },
  unitSummaries: [],
};

const marbleFinishedState = {
  phase: "finished",
  round: 6,
  totalRounds: 6,
  turnOrder: ["p1", "p2"],
  currentTurnIndex: 1,
  players: [
    {
      id: "p1",
      name: "민지",
      tokenId: "fox",
      cash: 9700,
      position: 20,
      propertyIds: [1, 20],
      correct: 4,
      wrong: 1,
      seat: 0,
    },
    {
      id: "p2",
      name: "지우",
      tokenId: "panda",
      cash: 10180,
      position: 5,
      propertyIds: [],
      correct: 2,
      wrong: 2,
      seat: 1,
    },
  ],
  owners: { 1: "p1", 20: "p1" },
  questionDeck: [],
  questionIndex: 0,
  lastQuestionId: "",
  pending: null,
  lastRoll: null,
  lastMove: null,
  resolution: null,
  attempts: [
    {
      id: 1,
      playerId: "p1",
      playerName: "민지",
      questionId: "q-apple-en",
      questionType: "en-to-ko",
      prompt: "apple",
      answerText: "사과",
      word: "apple",
      meaning: "사과",
      selectedText: "바나나",
      readingMode: "",
      targetText: "",
      correct: false,
    },
    {
      id: 2,
      playerId: "p2",
      playerName: "지우",
      questionId: "q-apple-read",
      questionType: "reading",
      prompt: "I like apples.",
      answerText: "I like apples.",
      targetText: "I like apples.",
      word: "",
      meaning: "",
      readingMode: "sentence",
      selectedText: "",
      correct: false,
    },
    {
      id: 3,
      playerId: "p1",
      playerName: "민지",
      questionId: "q-book-ko",
      questionType: "ko-to-en",
      prompt: "책",
      answerText: "book",
      word: "book",
      meaning: "책",
      selectedText: "book",
      readingMode: "",
      targetText: "",
      correct: true,
    },
  ],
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
  gameSettings: {
    saved: createDefaultGameVisibilityMap(),
    draft: createDefaultGameVisibilityMap(),
    dirtyGrades: [],
    loading: false,
    loaded: true,
    savingGrade: "",
    error: "",
    status: "",
    toggleGame() {},
    saveGrade: async () => true,
    reload() {},
  },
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

function LandingGameGateSmoke() {
  const [hasVocabulary, setHasVocabulary] = useState(false);
  const [matchingUnits, setMatchingUnits] = useState([]);
  const noop = () => {};

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setHasVocabulary(true);
          setMatchingUnits(["2"]);
        }}
      >
        테스트 단어 세트 적용
      </button>
      <ModeSelector
        gradeOptions={GRADE_OPTIONS}
        remoteConfigured
        selection={{ grade: "3", unit: "2" }}
        units={["1", "2", "3"]}
        matchingUnits={matchingUnits}
        vocabularyLoading={false}
        matchingLoading={false}
        initialMatchingPanelOpen={false}
        unitsLoading={false}
        status=""
        error=""
        hasVocabulary={hasVocabulary}
        currentItemCount={hasVocabulary ? 5 : 0}
        sentenceUnits={[]}
        sentenceSelectedUnits={[]}
        sentenceLoading={false}
        sentencePreparing={false}
        sentenceError=""
        onSelectionChange={noop}
        onLoadSet={noop}
        onToggleMatchingUnit={(unit) =>
          setMatchingUnits((current) =>
            current.includes(unit)
              ? current.filter((entry) => entry !== unit)
              : [...current, unit].sort(),
          )
        }
        onSeedMatchingUnits={(unit) => setMatchingUnits([unit])}
        onLoadMatchingSet={async () => false}
        onToggleSentenceUnit={noop}
        onLoadSentenceSets={async () => false}
        onOpenSentenceOrder={noop}
        onOpenListening={noop}
        onOpenSpeaking={noop}
        onOpenDictation={noop}
        onOpenMatching={noop}
        onOpenFishing={noop}
        onOpenSpelling={noop}
        onOpenTyping={noop}
        onOpenBingo={noop}
        onOpenMarble={() => {
          window.__marbleOpened = true;
        }}
        onOpenSpaceVoyage={() => {
          window.__spaceVoyageOpened = true;
        }}
      />
    </div>
  );
}

function SpaceGameVisibilitySmoke() {
  const noop = () => {};

  return (
    <ModeSelector
      gradeOptions={GRADE_OPTIONS}
      remoteConfigured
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
      sentenceUnits={[]}
      sentenceSelectedUnits={[]}
      sentenceLoading={false}
      sentencePreparing={false}
      sentenceError=""
      showSpaceVoyage={false}
      showMarble
      onSelectionChange={noop}
      onLoadSet={noop}
      onToggleMatchingUnit={noop}
      onSeedMatchingUnits={noop}
      onLoadMatchingSet={async () => false}
      onToggleSentenceUnit={noop}
      onLoadSentenceSets={async () => false}
      onOpenSentenceOrder={noop}
      onOpenListening={noop}
      onOpenSpeaking={noop}
      onOpenDictation={noop}
      onOpenMatching={noop}
      onOpenFishing={noop}
      onOpenSpelling={noop}
      onOpenTyping={noop}
      onOpenBingo={noop}
      onOpenMarble={noop}
      onOpenSpaceVoyage={noop}
    />
  );
}

function SpaceVoyageSmoke() {
  if (!window.__spaceClock) {
    window.__spaceClock = { timeScale: 1 };
  }

  const testHooks = {
    clock: window.__spaceClock,
    onScene: (scene) => {
      window.__spaceScene = scene;
    },
    onSession: (session) => {
      window.__spaceSession = session;
    },
  };

  return (
    <WordSpaceVoyageGame
      initialGrade="3"
      initialUnit="1"
      remoteConfigured
      speech={marbleSpeech}
      celebration={celebration}
      onBack={() => {
        window.__spaceBacked = true;
      }}
      dataSource={marbleDataSource}
      rng={marbleRng}
      spaceTestHooks={testHooks}
    />
  );
}

function GameSettingsSmoke() {
  const [saved, setSaved] = useState(createDefaultGameVisibilityMap);
  const [draft, setDraft] = useState(createDefaultGameVisibilityMap);
  const [status, setStatus] = useState("");
  const [savingGrade, setSavingGrade] = useState("");
  const dirtyGrades = getDirtyGameVisibilityGrades(saved, draft);

  function toggleGame(grade, gameId) {
    setDraft((current) => ({
      ...current,
      [grade]: {
        ...current[grade],
        [gameId]: !current[grade][gameId],
      },
    }));
    setStatus("");
  }

  async function saveGrade(grade) {
    setSavingGrade(grade);
    await new Promise((resolve) => {
      window.setTimeout(resolve, 30);
    });
    const nextVisibility = { ...draft[grade] };

    setSaved((current) => ({
      ...current,
      [grade]: nextVisibility,
    }));
    setDraft((current) => ({
      ...current,
      [grade]: { ...nextVisibility },
    }));
    setStatus(`${grade}학년 게임 버튼 설정을 저장했습니다.`);
    setSavingGrade("");
    return true;
  }

  return (
    <TeacherGameSettingsTab
      gradeOptions={GRADE_OPTIONS}
      gameSettings={{
        saved,
        draft,
        dirtyGrades,
        loading: false,
        loaded: true,
        savingGrade,
        error: "",
        status,
        toggleGame,
        saveGrade,
        reload() {},
      }}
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

function MarbleReadingRetrySmoke() {
  const [pending, setPending] = useState({
    kind: "property",
    spaceIndex: 1,
    ownerId: null,
    readingRetries: 0,
    question: {
      id: "m-read-retry",
      type: "reading",
      mode: "sentence",
      promptLabel: "문장을 소리 내어 읽어 보세요",
      prompt: "I like apples.",
      targetText: "I like apples.",
      word: "",
      meaning: "",
      unit: "1",
    },
  });

  function handleReadingJudge(correct) {
    if (!correct && pending.readingRetries < 1) {
      window.__marbleRetryReturned = "retry";
      setPending((current) => ({
        ...current,
        readingRetries: current.readingRetries + 1,
      }));
      return "retry";
    }

    window.__marbleJudged = correct;
    return "resolved";
  }

  return (
    <MarbleQuestionDialog
      phase="question"
      pending={pending}
      resolution={null}
      currentPlayer={{ id: "p1", name: "민지", tokenId: "fox", cash: 10000 }}
      players={[
        { id: "p1", name: "민지", tokenId: "fox", cash: 10000 },
        { id: "p2", name: "지우", tokenId: "panda", cash: 10000 },
      ]}
      speech={marbleSpeech}
      startRewardNote={false}
      isFinalTurn={false}
      onChoiceAnswer={() => {}}
      onReadingJudge={handleReadingJudge}
      onBuy={() => {}}
      onSkip={() => {}}
      onNextTurn={() => {}}
    />
  );
}

function renderActivity(activity) {
  switch (activity) {
    case "error-boundary":
      return <ErrorBoundarySmoke />;
    case "landing-gate":
      window.__marbleOpened = false;
      return <LandingGameGateSmoke />;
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
    case "marble":
      window.__marbleSpoken = [];
      marbleRngState = 20261217;
      return (
        <WordMarbleGame
          initialGrade="3"
          initialUnit="1"
          remoteConfigured
          speech={marbleSpeech}
          celebration={celebration}
          onBack={() => {}}
          dataSource={marbleDataSource}
          rng={marbleRng}
        />
      );
    case "space-voyage":
      window.__spaceScene = null;
      window.__spaceSession = null;
      window.__spaceBacked = false;
      return <SpaceVoyageSmoke />;
    case "space-visibility":
      return <SpaceGameVisibilitySmoke />;
    case "game-settings":
      return <GameSettingsSmoke />;
    case "marble-reading":
      window.__marbleSpoken = [];
      window.__marbleJudged = null;
      return (
        <MarbleQuestionDialog
          phase="question"
          pending={{
            kind: "property",
            spaceIndex: 1,
            ownerId: null,
            question: {
              id: "m-read-sentence",
              type: "reading",
              mode: "sentence",
              promptLabel: "문장을 소리 내어 읽어 보세요",
              prompt: "I like apples.",
              targetText: "I like apples.",
              word: "",
              meaning: "",
              unit: "1",
            },
          }}
          resolution={null}
          currentPlayer={{ id: "p1", name: "민지", tokenId: "fox", cash: 10000 }}
          players={[
            { id: "p1", name: "민지", tokenId: "fox", cash: 10000 },
            { id: "p2", name: "지우", tokenId: "panda", cash: 10000 },
          ]}
          speech={{
            ...marbleSpeech,
            async speakAsync(text) {
              window.__marbleSpoken = [...(window.__marbleSpoken ?? []), text];
              throw new Error("tts-unavailable");
            },
          }}
          startRewardNote={false}
          isFinalTurn={false}
          onChoiceAnswer={() => {}}
          onReadingJudge={(correct) => {
            window.__marbleJudged = correct;
          }}
          onBuy={() => {}}
          onSkip={() => {}}
          onNextTurn={() => {}}
        />
      );
    case "marble-reading-retry":
      window.__marbleSpoken = [];
      window.__marbleJudged = null;
      window.__marbleRetryReturned = null;
      return <MarbleReadingRetrySmoke />;
    case "marble-rent":
      window.__marbleSpoken = [];
      return (
        <MarbleQuestionDialog
          phase="question"
          pending={{
            kind: "rent",
            spaceIndex: 13,
            ownerId: "p2",
            readingRetries: 0,
            question: {
              id: "m-rent-worried",
              type: "en-to-ko",
              prompt: "worried",
              promptLabel: "영어 단어의 뜻을 고르세요",
              options: ["슬픈", "왜", "걱정하는", "중학교"],
              correctIndex: 2,
              word: "worried",
              meaning: "걱정하는",
              exampleSentence: "She is worried.",
              unit: "1",
            },
          }}
          resolution={null}
          currentPlayer={{ id: "p1", name: "학생 1", tokenId: "fox", cash: 10000 }}
          players={[
            { id: "p1", name: "학생 1", tokenId: "fox", cash: 10000 },
            { id: "p2", name: "지우", tokenId: "panda", cash: 10000 },
          ]}
          speech={marbleSpeech}
          startRewardNote={false}
          isFinalTurn={false}
          onChoiceAnswer={() => {}}
          onReadingJudge={() => {}}
          onBuy={() => {}}
          onSkip={() => {}}
          onNextTurn={() => {}}
        />
      );
    case "marble-reading-purchase":
      window.__marbleSpoken = [];
      return (
        <MarbleQuestionDialog
          phase="purchase"
          pending={{
            kind: "property",
            spaceIndex: 1,
            ownerId: null,
            answerCorrect: true,
            question: {
              id: "m-read-sentence",
              type: "reading",
              mode: "sentence",
              promptLabel: "문장을 소리 내어 읽어 보세요",
              prompt: "I like apples.",
              targetText: "I like apples.",
              word: "",
              meaning: "",
              unit: "1",
            },
          }}
          resolution={null}
          currentPlayer={{ id: "p1", name: "민지", tokenId: "fox", cash: 10000 }}
          players={[
            { id: "p1", name: "민지", tokenId: "fox", cash: 10000 },
            { id: "p2", name: "지우", tokenId: "panda", cash: 10000 },
          ]}
          speech={marbleSpeech}
          startRewardNote={false}
          isFinalTurn={false}
          onChoiceAnswer={() => {}}
          onReadingJudge={() => {}}
          onBuy={() => {}}
          onSkip={() => {}}
          onNextTurn={() => {}}
        />
      );
    case "marble-result":
      window.__marbleSpoken = [];
      return (
        <MarbleResult
          gameState={marbleFinishedState}
          results={getMarbleResults(marbleFinishedState)}
          prepared={marblePrepared}
          speech={marbleSpeech}
          onPlayAgain={() => {}}
          onChangeSettings={() => {}}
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
    case "school-access":
      return (
        <SchoolAccessGate authClient={fakeAuthClient}>
          <p>학습 화면</p>
        </SchoolAccessGate>
      );
    case "school-return":
      return (
        <SchoolAccessGate authClient={returningAuthClient}>
          <p>학습 화면</p>
        </SchoolAccessGate>
      );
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
