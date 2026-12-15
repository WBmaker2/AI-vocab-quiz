import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { getUnitsForGrade } from "../../constants/vocabulary.js";
import {
  isFirebaseConfigured,
  listTeacherSentenceCatalog,
} from "../../lib/firebase.js";
import {
  getKnownSentenceUnits,
  sortSentenceUnits,
  validateSentenceUnit,
} from "../../utils/sentenceSetManager.js";
import { useTeacherSentenceBulkEditor } from "./useTeacherSentenceBulkEditor.js";
import { useTeacherSentenceSingleEditor } from "./useTeacherSentenceSingleEditor.js";

export function useTeacherSentenceManager({
  userId,
  teacherProfile,
  vocabularyCatalog = [],
  defaultGrade = "3",
  formatErrorMessage,
}) {
  const [activeGrade, setActiveGrade] = useState(String(defaultGrade || "3"));
  const [mode, setMode] = useState("single");
  const [catalog, setCatalog] = useState([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [customUnitsByGrade, setCustomUnitsByGrade] = useState({});

  const userRef = useRef(userId);
  const catalogLoadedRef = useRef(false);
  const catalogRequestGenerationRef = useRef(0);
  const saveQueueRef = useRef(Promise.resolve());

  useEffect(() => {
    if (userRef.current === userId) {
      return;
    }

    userRef.current = userId;
    catalogRequestGenerationRef.current += 1;
    catalogLoadedRef.current = false;
    setCatalog([]);
    setCatalogLoaded(false);
    setActiveGrade(String(defaultGrade || "3"));
    setMode("single");
    setLoading(false);
    setSaving(false);
    setStatus("");
    setError("");
    setCustomUnitsByGrade({});
  }, [defaultGrade, userId]);

  const extraUnits = useMemo(
    () => customUnitsByGrade[activeGrade] ?? [],
    [activeGrade, customUnitsByGrade],
  );
  const vocabularyUnits = useMemo(
    () => getUnitsForGrade(vocabularyCatalog ?? [], activeGrade),
    [activeGrade, vocabularyCatalog],
  );
  const knownUnits = useMemo(
    () =>
      getKnownSentenceUnits({
        vocabularyUnits,
        sentenceSets: catalog,
        grade: activeGrade,
        extraUnits,
      }),
    [activeGrade, catalog, extraUnits, vocabularyUnits],
  );

  function runSerialized(task) {
    const next = saveQueueRef.current.catch(() => {}).then(task);
    saveQueueRef.current = next.catch(() => {});
    return next;
  }

  async function refreshCatalog({ silent = false } = {}) {
    if (!isFirebaseConfigured || !userId) {
      return null;
    }

    const generation = catalogRequestGenerationRef.current + 1;
    catalogRequestGenerationRef.current = generation;

    if (!silent) {
      setLoading(true);
    }

    try {
      const list = await listTeacherSentenceCatalog(userId);

      if (generation !== catalogRequestGenerationRef.current) {
        return null;
      }

      catalogLoadedRef.current = true;
      setCatalogLoaded(true);
      setCatalog(list);
      return list;
    } catch (nextError) {
      if (generation === catalogRequestGenerationRef.current) {
        setError(
          formatErrorMessage(
            nextError,
            "문장 순서 퀴즈 목록을 불러오지 못했습니다.",
          ),
        );
      }
      return null;
    } finally {
      if (!silent && generation === catalogRequestGenerationRef.current) {
        setLoading(false);
      }
    }
  }

  function getUnitsForGradeFromCatalog(grade, catalogList = catalog) {
    return getKnownSentenceUnits({
      vocabularyUnits: getUnitsForGrade(vocabularyCatalog ?? [], grade),
      sentenceSets: catalogList,
      grade,
      extraUnits: customUnitsByGrade[grade] ?? [],
    });
  }

  const single = useTeacherSentenceSingleEditor({
    userId,
    teacherProfile,
    activeGrade,
    catalog,
    setStatus,
    setError,
    formatErrorMessage,
    saving,
    setSaving,
    runSerialized,
    refreshCatalog,
  });

  const bulk = useTeacherSentenceBulkEditor({
    userId,
    teacherProfile,
    activeGrade,
    catalog,
    knownUnits,
    setStatus,
    setError,
    formatErrorMessage,
    saving,
    setSaving,
    runSerialized,
    refreshCatalog,
    onAfterSave: (refreshedCatalog, grade) => {
      if (refreshedCatalog) {
        single.syncFromCatalog(refreshedCatalog, grade);
      }
    },
  });

  const autoSelectFirstUnit = useEffectEvent(() => {
    const firstUnit = knownUnits[0];

    if (firstUnit) {
      single.selectUnit(firstUnit);
    }
  });

  useEffect(() => {
    if (catalogLoaded && !single.unit && knownUnits.length > 0) {
      autoSelectFirstUnit();
    }
  }, [catalogLoaded, knownUnits.length, single.unit]);

  async function activate() {
    if (!isFirebaseConfigured || !userId || !teacherProfile) {
      return;
    }

    if (catalogLoadedRef.current) {
      if (!single.unit) {
        single.initializeForGrade(
          activeGrade,
          catalog,
          getUnitsForGradeFromCatalog(activeGrade, catalog),
        );
      }
      return;
    }

    const list = await refreshCatalog();
    if (list) {
      single.initializeForGrade(
        activeGrade,
        list,
        getUnitsForGradeFromCatalog(activeGrade, list),
      );
    }
  }

  function changeGrade(nextGrade) {
    const cleanGrade = String(nextGrade ?? "").trim();
    if (!cleanGrade || cleanGrade === activeGrade) {
      return;
    }

    const nextUnits = getUnitsForGradeFromCatalog(cleanGrade, catalog);
    setActiveGrade(cleanGrade);
    setStatus("");
    setError("");
    bulk.resetForGrade();
    single.initializeForGrade(cleanGrade, catalog, nextUnits);
  }

  function addCustomUnit(rawUnit) {
    const validation = validateSentenceUnit(rawUnit);

    if (!validation.ok) {
      return validation;
    }

    const unit = validation.unit;
    setCustomUnitsByGrade((current) => ({
      ...current,
      [activeGrade]: sortSentenceUnits([
        ...(current[activeGrade] ?? []),
        unit,
      ]),
    }));

    if (mode === "single") {
      single.selectUnit(unit);
    } else if (bulk.scope === "selected") {
      bulk.ensureSelectedUnit(unit);
    }

    return { ok: true, unit, error: "" };
  }

  function discardEdits() {
    single.discardChanges();
    bulk.discardChanges();
    setError("");
    setStatus("");
  }

  const hasUnsavedChanges =
    single.hasUnsavedChanges || bulk.hasUnsavedChanges;

  useEffect(() => {
    if (typeof window === "undefined" || !hasUnsavedChanges) {
      return undefined;
    }

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  return {
    activeGrade,
    mode,
    setMode,
    catalog,
    catalogLoaded,
    loading,
    saving,
    status,
    error,
    customUnitsByGrade,
    knownUnits,
    activate,
    refreshCatalog,
    changeGrade,
    addCustomUnit,
    single,
    bulk,
    hasUnsavedChanges,
    discardEdits,
  };
}
