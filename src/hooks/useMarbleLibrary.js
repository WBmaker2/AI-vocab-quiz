import { useEffect, useRef, useState } from "react";
import {
  fetchPublishedCurriculumVocabularySet,
  fetchPublishedSentenceSetForCurriculum,
  listPublishedCurriculumUnits,
  listPublishedSentenceUnitsForCurriculum,
} from "../lib/firebase.js";
import {
  combineMarbleUnitSets,
  normalizeMarbleGrade,
  toggleMarbleUnit,
} from "../utils/marbleLibrary.js";

export const DEFAULT_MARBLE_DATA_SOURCE = {
  listUnits: listPublishedCurriculumUnits,
  fetchVocabularySet: fetchPublishedCurriculumVocabularySet,
  listSentenceUnits: listPublishedSentenceUnitsForCurriculum,
  fetchSentenceSet: fetchPublishedSentenceSetForCurriculum,
};

function cleanUnitList(unitList) {
  if (!Array.isArray(unitList)) {
    return [];
  }

  return Array.from(
    new Set(
      unitList
        .map((unit) => String(unit ?? "").trim())
        .filter(Boolean),
    ),
  );
}

function cleanSentenceUnitList(entries) {
  if (!Array.isArray(entries)) {
    return [];
  }

  return entries.filter((entry) => entry && String(entry.unit ?? "").trim());
}

function isSameSelection(left, right) {
  return (
    Array.isArray(left) &&
    Array.isArray(right) &&
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}

export function useMarbleLibrary({
  enabled = true,
  initialGrade = "3",
  initialUnit = "",
  dataSource = DEFAULT_MARBLE_DATA_SOURCE,
} = {}) {
  const dataSourceRef = useRef(dataSource);
  dataSourceRef.current = dataSource;

  const [grade, setGradeState] = useState(() => normalizeMarbleGrade(initialGrade));
  const [units, setUnits] = useState([]);
  const [sentenceUnits, setSentenceUnits] = useState([]);
  const [selectedUnits, setSelectedUnits] = useState([]);
  const [unitsLoading, setUnitsLoading] = useState(Boolean(enabled));
  const [unitsError, setUnitsError] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [prepareError, setPrepareError] = useState("");
  const [prepared, setPrepared] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const unitsRequestRef = useRef(0);
  const prepareRequestRef = useRef(0);
  const seededInitialUnitRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const requestId = unitsRequestRef.current + 1;
    unitsRequestRef.current = requestId;

    setSelectedUnits([]);
    setPrepared(null);
    setPrepareError("");
    setUnitsError("");
    setPreparing(false);

    if (!enabled) {
      setUnits([]);
      setSentenceUnits([]);
      setUnitsLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setUnits([]);
    setSentenceUnits([]);
    setUnitsLoading(true);

    async function loadUnits() {
      try {
        const source = dataSourceRef.current;
        const [nextUnits, nextSentenceUnits] = await Promise.all([
          source.listUnits(grade),
          typeof source.listSentenceUnits === "function"
            ? source.listSentenceUnits(grade)
            : Promise.resolve([]),
        ]);

        if (cancelled || requestId !== unitsRequestRef.current) {
          return;
        }

        const safeUnits = cleanUnitList(nextUnits);
        setUnits(safeUnits);
        setSentenceUnits(cleanSentenceUnitList(nextSentenceUnits));

        if (!seededInitialUnitRef.current) {
          seededInitialUnitRef.current = true;
          const seedUnit = String(initialUnit ?? "").trim();

          if (seedUnit && safeUnits.includes(seedUnit)) {
            setSelectedUnits([seedUnit]);
          }
        }
      } catch {
        if (cancelled || requestId !== unitsRequestRef.current) {
          return;
        }

        setUnits([]);
        setSentenceUnits([]);
        setUnitsError(
          "공개 단원 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
        );
      } finally {
        if (!cancelled && requestId === unitsRequestRef.current) {
          setUnitsLoading(false);
        }
      }
    }

    void loadUnits();

    return () => {
      cancelled = true;
    };
  }, [enabled, grade, initialUnit, reloadToken]);

  useEffect(() => {
    return () => {
      unitsRequestRef.current += 1;
      prepareRequestRef.current += 1;
    };
  }, []);

  function changeGrade(nextGrade) {
    const normalized = normalizeMarbleGrade(nextGrade);

    if (normalized === grade) {
      return;
    }

    prepareRequestRef.current += 1;
    setPreparing(false);
    setGradeState(normalized);
  }

  function toggleUnit(unit) {
    if (unitsLoading || preparing) {
      return;
    }

    setPrepareError("");
    setPrepared(null);
    setSelectedUnits((current) => toggleMarbleUnit(units, current, unit));
  }

  async function prepareGame() {
    if (unitsLoading || preparing) {
      return false;
    }

    if (!enabled) {
      setPrepareError("Firebase 설정이 필요해 학습 자료를 불러올 수 없습니다.");
      return false;
    }

    if (selectedUnits.length === 0) {
      setPrepareError("게임에 사용할 단원을 한 개 이상 체크하세요.");
      return false;
    }

    const requestUnits = [...selectedUnits];

    if (
      prepared &&
      prepared.grade === grade &&
      isSameSelection(prepared.units, requestUnits)
    ) {
      return true;
    }

    const requestId = prepareRequestRef.current + 1;
    prepareRequestRef.current = requestId;
    setPreparing(true);
    setPrepareError("");

    try {
      const source = dataSourceRef.current;
      const sentenceUnitSet = new Set(
        sentenceUnits.map((entry) => String(entry.unit)),
      );
      const [vocabularySets, rawSentenceSets] = await Promise.all([
        Promise.all(
          requestUnits.map((unit) =>
            source.fetchVocabularySet({ grade, unit }),
          ),
        ),
        Promise.all(
          requestUnits.map((unit) => {
            if (!sentenceUnitSet.has(unit)) {
              return Promise.resolve(null);
            }

            return Promise.resolve()
              .then(() => source.fetchSentenceSet({ grade, unit }))
              .catch(() => null);
          }),
        ),
      ]);

      if (requestId !== prepareRequestRef.current) {
        return false;
      }

      const sentenceSets = rawSentenceSets.map((set) => {
        if (Array.isArray(set)) {
          return set;
        }

        return Array.isArray(set?.items) ? set.items : [];
      });
      const combined = combineMarbleUnitSets({
        units: requestUnits,
        vocabularySets,
        sentenceSets,
      });

      if (!combined.validation.ok) {
        setPrepared(null);
        setPrepareError(combined.validation.message);
        return false;
      }

      setPrepared({
        grade,
        units: requestUnits,
        ...combined,
      });
      return true;
    } catch {
      if (requestId === prepareRequestRef.current) {
        setPrepared(null);
        setPrepareError(
          "선택한 단원의 단어를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
        );
      }
      return false;
    } finally {
      if (requestId === prepareRequestRef.current) {
        setPreparing(false);
      }
    }
  }

  return {
    grade,
    setGrade: changeGrade,
    units,
    sentenceUnits,
    selectedUnits,
    unitsLoading,
    unitsError,
    toggleUnit,
    preparing,
    prepareError,
    prepared,
    prepareGame,
    reloadUnits: () => setReloadToken((current) => current + 1),
  };
}
