import { useEffect, useRef, useState } from "react";
import {
  fetchPublishedCurriculumVocabularySet,
  listPublishedCurriculumUnits,
} from "../lib/firebase.js";
import {
  combineSpaceUnitSets,
  normalizeSpaceGrade,
  toggleSpaceUnit,
} from "../utils/spaceVoyageLibrary.js";

export const DEFAULT_SPACE_VOYAGE_DATA_SOURCE = {
  listUnits: listPublishedCurriculumUnits,
  fetchVocabularySet: fetchPublishedCurriculumVocabularySet,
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

export function useSpaceVoyageLibrary({
  enabled = true,
  initialGrade = "3",
  initialUnit = "",
  dataSource = DEFAULT_SPACE_VOYAGE_DATA_SOURCE,
} = {}) {
  const dataSourceRef = useRef(dataSource);
  dataSourceRef.current = dataSource;

  const [grade, setGradeState] = useState(() => normalizeSpaceGrade(initialGrade));
  const [units, setUnits] = useState([]);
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
      setUnitsLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setUnits([]);
    setUnitsLoading(true);

    async function loadUnits() {
      try {
        const nextUnits = await dataSourceRef.current.listUnits(grade);

        if (cancelled || requestId !== unitsRequestRef.current) {
          return;
        }

        const safeUnits = cleanUnitList(nextUnits);
        setUnits(safeUnits);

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
    const normalized = normalizeSpaceGrade(nextGrade);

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
    setSelectedUnits((current) => toggleSpaceUnit(units, current, unit));
  }

  async function prepareVoyage() {
    if (unitsLoading || preparing) {
      return false;
    }

    if (!enabled) {
      setPrepareError("Firebase 설정이 필요해 학습 자료를 불러올 수 없습니다.");
      return false;
    }

    if (selectedUnits.length === 0) {
      setPrepareError("우주 여행에 사용할 단원을 한 개 이상 체크하세요.");
      return false;
    }

    const requestUnits = [...selectedUnits];
    const requestId = prepareRequestRef.current + 1;
    prepareRequestRef.current = requestId;
    setPreparing(true);
    setPrepareError("");

    try {
      const source = dataSourceRef.current;
      const vocabularySets = await Promise.all(
        requestUnits.map((unit) =>
          source.fetchVocabularySet({ grade, unit }),
        ),
      );

      if (requestId !== prepareRequestRef.current) {
        return false;
      }

      const combined = combineSpaceUnitSets({
        units: requestUnits,
        vocabularySets,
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
    selectedUnits,
    unitsLoading,
    unitsError,
    toggleUnit,
    preparing,
    prepareError,
    prepared,
    prepareVoyage,
    reloadUnits: () => setReloadToken((current) => current + 1),
  };
}
