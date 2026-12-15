import { useEffect, useRef, useState } from "react";
import {
  fetchPublishedSentenceSetForCurriculum,
  isFirebaseConfigured,
  listPublishedSentenceUnitsForCurriculum,
} from "../../lib/firebase.js";
import {
  createRequestGate,
  runLatestRequest,
  toggleStudentMatchingUnits,
} from "../../utils/studentSetLoader.js";

export function useStudentSentenceLibrary({
  selection,
  formatErrorMessage,
}) {
  const gateRef = useRef(null);
  const cacheRef = useRef(new Map());

  if (!gateRef.current) {
    gateRef.current = createRequestGate();
  }

  const [sentenceUnits, setSentenceUnits] = useState([]);
  const [selectedUnits, setSelectedUnits] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState("");

  const grade = String(selection?.grade ?? "").trim();
  const currentUnit = String(selection?.unit ?? "").trim();
  const scopeKey = `${grade}::${currentUnit}`;

  useEffect(() => {
    gateRef.current.begin();
    cacheRef.current = new Map();
    setSentenceUnits([]);
    setSelectedUnits([]);
    setItems([]);
    setLoading(false);
    setPreparing(false);
    setError("");
  }, [scopeKey]);

  async function loadForVocabularySet({
    grade: targetGrade,
    unit: targetUnit,
  }) {
    const cleanGrade = String(targetGrade ?? "").trim();
    const cleanUnit = String(targetUnit ?? "").trim();

    if (!isFirebaseConfigured || !cleanGrade || !cleanUnit) {
      return false;
    }

    setLoading(true);
    setPreparing(false);
    setError("");

    const result = await runLatestRequest(
      gateRef.current,
      () =>
        Promise.all([
          fetchPublishedSentenceSetForCurriculum({
            grade: cleanGrade,
            unit: cleanUnit,
          }),
          listPublishedSentenceUnitsForCurriculum(cleanGrade),
        ]),
      {
        onSuccess: ([currentSet, units]) => {
          const nextCache = new Map();
          const safeUnits = Array.isArray(units) ? units : [];

          if (Array.isArray(currentSet?.items) && currentSet.items.length > 0) {
            nextCache.set(cleanUnit, currentSet.items);
          }

          cacheRef.current = nextCache;
          setSentenceUnits(safeUnits);
          setSelectedUnits(
            safeUnits.some((entry) => entry.unit === cleanUnit)
              ? [cleanUnit]
              : [],
          );
          setItems([]);
        },
        onError: (nextError) => {
          cacheRef.current = new Map();
          setSentenceUnits([]);
          setSelectedUnits([]);
          setItems([]);
          setError(
            formatErrorMessage(
              nextError,
              "문장 순서 맞추기 문제를 불러오지 못했습니다.",
            ),
          );
        },
        onFinally: () => {
          setLoading(false);
        },
      },
    );

    return result.ok && result.current;
  }

  function toggleSentenceUnit(unit) {
    if (loading || preparing) {
      return;
    }

    setSelectedUnits((current) => toggleStudentMatchingUnits(current, unit));
    setItems([]);
    setError("");
  }

  async function loadSelectedSets() {
    if (loading || preparing) {
      return false;
    }

    if (!isFirebaseConfigured) {
      setError("Firebase 설정이 필요합니다.");
      return false;
    }

    if (!grade || selectedUnits.length === 0) {
      setError("같은 학년의 문장 단원을 한 개 이상 체크하세요.");
      return false;
    }

    const requestGrade = grade;
    const requestUnits = [...selectedUnits];
    const missingUnits = requestUnits.filter(
      (unit) => !cacheRef.current.has(unit),
    );
    let combinedItems = [];

    setPreparing(true);
    setError("");

    const result = await runLatestRequest(
      gateRef.current,
      async () => {
        const fetched = await Promise.all(
          missingUnits.map(async (unit) => ({
            unit,
            set: await fetchPublishedSentenceSetForCurriculum({
              grade: requestGrade,
              unit,
            }),
          })),
        );

        return { units: requestUnits, fetched };
      },
      {
        onSuccess: ({ units, fetched }) => {
          fetched.forEach(({ unit, set }) => {
            cacheRef.current.set(
              unit,
              Array.isArray(set?.items) ? set.items : [],
            );
          });

          combinedItems = units.flatMap((unit) =>
            (cacheRef.current.get(unit) ?? []).map((item) => ({
              ...item,
              unit,
            })),
          );

          if (combinedItems.length > 0) {
            setItems(combinedItems);
          } else {
            setItems([]);
            setError("선택한 단원에 공개된 문장이 없습니다.");
          }
        },
        onError: (nextError) => {
          setItems([]);
          setError(
            formatErrorMessage(
              nextError,
              "문장 순서 맞추기 문제를 불러오지 못했습니다.",
            ),
          );
        },
        onFinally: () => {
          setPreparing(false);
        },
      },
    );

    return result.ok && result.current && combinedItems.length > 0;
  }

  return {
    sentenceUnits,
    selectedUnits,
    items,
    loading,
    preparing,
    error,
    loadForVocabularySet,
    toggleUnit: toggleSentenceUnit,
    loadSelectedSets,
  };
}
