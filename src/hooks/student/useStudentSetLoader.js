import { useEffect, useEffectEvent, useRef, useState } from "react";
import { CURRICULUM } from "../../constants/curriculum.js";
import {
  DEFAULT_STUDENT_SELECTION,
  GRADE_OPTIONS,
  formatSetLabel,
} from "../../constants/vocabulary.js";
import {
  fetchPublishedCurriculumVocabularySet,
  isFirebaseConfigured,
  listPublishedCurriculumUnits,
} from "../../lib/firebase.js";
import {
  buildStudentMatchingItems,
  createExclusiveRequestGuard,
  createRequestGate,
  runExclusiveRequest,
  runLatestRequest,
  toggleStudentMatchingUnits,
} from "../../utils/studentSetLoader.js";
import {
  readStudentRecentSelection,
  resolveStudentRecentSelection,
  upsertStudentRecentSelection,
} from "../../utils/studentRecentSelection.js";

const STUDENT_RECENT_SELECTION_STORAGE_KEY = "studentRecentSelection.ybmChoi.v1";
const STUDENT_RECENT_SCOPE = {
  schoolId: CURRICULUM.scopeId,
  teacherUserId: CURRICULUM.id,
};
const STUDENT_GRADE_VALUES = GRADE_OPTIONS.map((option) => option.value);

function getStudentUnitsStatusMessage(grade, nextUnits) {
  return nextUnits.length > 0
    ? `${grade}학년에서 공개된 ${nextUnits.length}개 단원을 찾았습니다.`
    : "선택한 학년에서 공개된 단원이 아직 없습니다.";
}

function readRecentSelectionFromStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return readStudentRecentSelection(
      window.localStorage.getItem(STUDENT_RECENT_SELECTION_STORAGE_KEY),
      STUDENT_RECENT_SCOPE,
    );
  } catch {
    return null;
  }
}

function writeRecentSelectionToStorage({ grade, unit }) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const nextValue = upsertStudentRecentSelection(
      window.localStorage.getItem(STUDENT_RECENT_SELECTION_STORAGE_KEY),
      {
        ...STUDENT_RECENT_SCOPE,
        grade,
        unit,
      },
    );
    window.localStorage.setItem(STUDENT_RECENT_SELECTION_STORAGE_KEY, nextValue);
  } catch {
    // localStorage 접근 실패는 학생 선택 흐름을 막지 않습니다.
  }
}

export function useStudentSetLoader({ formatErrorMessage }) {
  const gatesRef = useRef(null);
  const sharedSetLoadGuardRef = useRef(null);

  if (!gatesRef.current) {
    gatesRef.current = {
      units: createRequestGate(),
      vocabularySet: createRequestGate(),
      matchingSet: createRequestGate(),
    };
  }
  if (!sharedSetLoadGuardRef.current) {
    sharedSetLoadGuardRef.current = createExclusiveRequestGuard();
  }

  const {
    units: unitsGate,
    vocabularySet: vocabularySetGate,
    matchingSet: matchingSetGate,
  } = gatesRef.current;
  const sharedSetLoadGuard = sharedSetLoadGuardRef.current;

  const [selection, setSelection] = useState(DEFAULT_STUDENT_SELECTION);
  const [units, setUnits] = useState([]);
  const [unitsLoading, setUnitsLoading] = useState(isFirebaseConfigured);
  const [items, setItems] = useState([]);
  const [matchingUnits, setMatchingUnits] = useState([]);
  const [matchingItems, setMatchingItems] = useState([]);
  const [nameDraft, setNameDraft] = useState("");
  const [vocabularyLoading, setVocabularyLoading] = useState(false);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const loading = vocabularyLoading || matchingLoading;

  function invalidateSetLanes() {
    vocabularySetGate.begin();
    matchingSetGate.begin();
    sharedSetLoadGuard.invalidate();
  }

  function resetMatchingState() {
    setMatchingUnits([]);
    setMatchingItems([]);
  }

  function isSetLoadBusy() {
    return sharedSetLoadGuard.isBusy();
  }

  async function refreshUnits(
    nextGrade = selection.grade,
    { suppressStatus = false, parentIsCurrent = () => true } = {},
  ) {
    const cleanGrade = String(nextGrade ?? "").trim();

    if (!isFirebaseConfigured || !cleanGrade) {
      unitsGate.begin();
      if (parentIsCurrent()) {
        setUnits([]);
        setUnitsLoading(false);
      }
      return [];
    }

    if (parentIsCurrent()) {
      setUnitsLoading(true);
      setError("");
      if (!suppressStatus) {
        setStatus("");
      }
    }

    let committedUnits = [];
    const result = await runLatestRequest(
      unitsGate,
      () => listPublishedCurriculumUnits(cleanGrade),
      {
        onSuccess: (nextUnits, { isCurrent }) => {
          if (!parentIsCurrent() || !isCurrent()) {
            return;
          }

          committedUnits = nextUnits;
          setUnits(nextUnits);
          if (!suppressStatus) {
            setStatus(getStudentUnitsStatusMessage(cleanGrade, nextUnits));
          }
        },
        onError: (nextError, { isCurrent }) => {
          if (parentIsCurrent() && isCurrent()) {
            setError(
              formatErrorMessage(
                nextError,
                "공개 단원 목록을 불러오지 못했습니다.",
              ),
            );
          }
        },
        onFinally: ({ isCurrent }) => {
          if (parentIsCurrent() && isCurrent()) {
            setUnitsLoading(false);
          }
        },
      },
    );

    if (result.ok && result.current && parentIsCurrent()) {
      return committedUnits;
    }
    return [];
  }

  const refreshUnitsEvent = useEffectEvent((grade, options) =>
    refreshUnits(grade, options),
  );

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setUnitsLoading(false);
      return undefined;
    }

    let cancelled = false;
    const recentSelection = readRecentSelectionFromStorage();
    const seededSelection = resolveStudentRecentSelection({
      defaultSelection: DEFAULT_STUDENT_SELECTION,
      recentSelection,
      availableGrades: STUDENT_GRADE_VALUES,
      availableUnits: [],
    });

    setSelection(seededSelection);

    async function loadInitialUnits() {
      const nextUnits = await refreshUnitsEvent(seededSelection.grade, {
        suppressStatus: true,
        parentIsCurrent: () => !cancelled,
      });

      if (cancelled) {
        return;
      }

      const resolvedSelection = resolveStudentRecentSelection({
        defaultSelection: DEFAULT_STUDENT_SELECTION,
        recentSelection,
        availableGrades: STUDENT_GRADE_VALUES,
        availableUnits: nextUnits,
      });

      setSelection(resolvedSelection);
      setStatus(
        recentSelection &&
          resolvedSelection.grade === recentSelection.grade &&
          resolvedSelection.unit === recentSelection.unit &&
          resolvedSelection.unit
          ? `최근 학습한 ${formatSetLabel(resolvedSelection)}을 선택했습니다. 단어 세트 불러오기를 눌러 시작하세요.`
          : getStudentUnitsStatusMessage(
              resolvedSelection.grade,
              nextUnits,
            ),
      );
    }

    void loadInitialUnits();

    return () => {
      cancelled = true;
      unitsGate.begin();
      vocabularySetGate.begin();
      matchingSetGate.begin();
    };
  }, [formatErrorMessage, matchingSetGate, unitsGate, vocabularySetGate]);

  async function updateSelection(field, value) {
    setError("");
    setStatus("");

    if (field === "grade") {
      invalidateSetLanes();
      unitsGate.begin();
      setItems([]);
      resetMatchingState();
      setUnits([]);
      setUnitsLoading(true);
      setVocabularyLoading(false);
      setMatchingLoading(false);
      setSelection((current) => ({
        ...current,
        grade: value,
        unit: "",
      }));
      await refreshUnits(value);
      return;
    }

    if (field === "unit") {
      invalidateSetLanes();
      setItems([]);
      resetMatchingState();
      setVocabularyLoading(false);
      setMatchingLoading(false);
      setSelection((current) => ({
        ...current,
        [field]: value,
      }));
    }
  }

  async function loadSet() {
    if (isSetLoadBusy()) {
      return null;
    }

    if (!isFirebaseConfigured) {
      setError("Firebase 설정이 필요합니다.");
      return null;
    }

    if (!selection.grade || !selection.unit) {
      setError("학년과 단원을 모두 선택하세요.");
      return null;
    }

    const requestSelection = { ...selection };

    return runExclusiveRequest(
      sharedSetLoadGuard,
      "vocabulary",
      vocabularySetGate,
      () =>
        fetchPublishedCurriculumVocabularySet({
          grade: requestSelection.grade,
          unit: requestSelection.unit,
        }),
      {
        onStart: () => {
          setVocabularyLoading(true);
          setStatus("");
          setError("");
        },
        onSuccess: (nextItems) => {
          setItems(nextItems);
          setMatchingUnits(
            nextItems.length > 0 ? [requestSelection.unit] : [],
          );
          setMatchingItems([]);
          setStatus(
            nextItems.length > 0
              ? `${formatSetLabel(requestSelection)} 세트를 불러왔습니다.`
              : "선택한 조건에 공개된 단어가 없습니다.",
          );
          if (nextItems.length > 0) {
            writeRecentSelectionToStorage({
              grade: requestSelection.grade,
              unit: requestSelection.unit,
            });
          }
        },
        onError: (nextError) => {
          setError(
            formatErrorMessage(
              nextError,
              "학생용 단어 세트를 불러오지 못했습니다.",
            ),
          );
        },
        onFinally: () => {
          setVocabularyLoading(false);
        },
      },
    );
  }

  function toggleMatchingUnit(unit) {
    if (isSetLoadBusy()) {
      return;
    }

    invalidateSetLanes();
    setMatchingUnits((current) => toggleStudentMatchingUnits(current, unit));
    setMatchingItems([]);
    setVocabularyLoading(false);
    setMatchingLoading(false);
    setStatus("");
    setError("");
  }

  async function loadMatchingSet() {
    if (isSetLoadBusy()) {
      return false;
    }

    if (!isFirebaseConfigured) {
      setError("Firebase 설정이 필요합니다.");
      return false;
    }

    if (!selection.grade || matchingUnits.length === 0) {
      setError("학년을 고르고 게임용 단원을 한 개 이상 체크하세요.");
      return false;
    }

    const requestSelection = { ...selection };
    const requestUnits = [...matchingUnits];
    let combinedItems = [];

    const result = await runExclusiveRequest(
      sharedSetLoadGuard,
      "matching",
      matchingSetGate,
      () =>
        Promise.all(
          requestUnits.map((unit) =>
            fetchPublishedCurriculumVocabularySet({
              grade: requestSelection.grade,
              unit,
            }),
          ),
        ),
      {
        onStart: () => {
          setMatchingLoading(true);
          setStatus("");
          setError("");
        },
        onSuccess: (unitItems) => {
          combinedItems = buildStudentMatchingItems(unitItems);
          setMatchingItems(combinedItems);
          setStatus(
            combinedItems.length > 0
              ? `${requestSelection.grade}학년 ${requestUnits.length}개 단원에서 ${combinedItems.length}개 단어를 준비했습니다.`
              : "선택한 단원들에 공개된 단어가 없습니다.",
          );
        },
        onError: (nextError) => {
          setError(
            formatErrorMessage(
              nextError,
              "짝 맞추기용 단어 세트를 불러오지 못했습니다.",
            ),
          );
        },
        onFinally: () => {
          setMatchingLoading(false);
        },
      },
    );

    return result.ok && result.current && combinedItems.length > 0;
  }

  const leaderboardContext = {
    schoolId: CURRICULUM.scopeId,
    schoolName: CURRICULUM.scopeName,
    grade: selection.grade,
  };
  const progressionContext = {
    ...leaderboardContext,
    unit: selection.unit,
    teacherUserId: CURRICULUM.id,
    teacherName: CURRICULUM.teacherLabel,
  };

  return {
    selection,
    units,
    unitsLoading,
    items,
    matchingUnits,
    matchingItems,
    nameDraft,
    vocabularyLoading,
    matchingLoading,
    loading,
    status,
    error,
    leaderboardContext,
    progressionContext,
    updateSelection,
    updateNameDraft: setNameDraft,
    loadSet,
    toggleMatchingUnit,
    seedMatchingUnits: (unit) => {
      if (!unit || isSetLoadBusy()) {
        return;
      }

      setMatchingUnits([unit]);
      setMatchingItems([]);
    },
    loadMatchingSet,
  };
}
