import { useEffect, useMemo, useRef, useState } from "react";
import { saveTeacherSentenceSetsBatch } from "../../lib/firebase.js";
import {
  buildSentenceBatchPlan,
  formatSentenceUnitLabel,
  getSentenceCatalogEntry,
  normalizeSentenceUnit,
  sortSentenceUnits,
} from "../../utils/sentenceSetManager.js";
import { createSentenceItemId } from "../../utils/teacherSentenceDrafts.js";

export function useTeacherSentenceBulkEditor({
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
  onAfterSave,
}) {
  const [scope, setScope] = useState("grade");
  const [selectedUnits, setSelectedUnits] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [bulkMode, setBulkMode] = useState("append");
  const previousUserRef = useRef(userId);

  useEffect(() => {
    if (previousUserRef.current === userId) {
      return;
    }

    previousUserRef.current = userId;
    setScope("grade");
    setSelectedUnits([]);
    setDrafts({});
    setBulkMode("append");
  }, [userId]);

  const targetUnits = useMemo(
    () =>
      scope === "grade"
        ? knownUnits
        : sortSentenceUnits(
            selectedUnits.filter((unit) => knownUnits.includes(unit)),
          ),
    [knownUnits, scope, selectedUnits],
  );

  function getExistingSet(unit) {
    return getSentenceCatalogEntry(catalog, activeGrade, unit);
  }

  function getDraft(unit) {
    const existing = getExistingSet(unit);
    const draft = drafts[unit];

    return {
      inputText: draft?.inputText ?? "",
      published: draft ? Boolean(draft.published) : Boolean(existing?.published),
    };
  }

  function updateDraft(unit, patch) {
    const cleanUnit = normalizeSentenceUnit(unit);

    if (!cleanUnit) {
      return;
    }

    setDrafts((current) => {
      const existing = getExistingSet(cleanUnit);
      const base = current[cleanUnit] ?? {
        inputText: "",
        published: Boolean(existing?.published),
      };

      return {
        ...current,
        [cleanUnit]: {
          ...base,
          ...patch,
        },
      };
    });
    setStatus("");
    setError("");
  }

  function fillFromExisting(unit) {
    const cleanUnit = normalizeSentenceUnit(unit);
    const existing = getExistingSet(cleanUnit);

    if (!existing) {
      return;
    }

    updateDraft(cleanUnit, {
      inputText: existing.items.map((item) => item.text).join("\n"),
    });
  }

  function toggleUnit(unit) {
    const cleanUnit = normalizeSentenceUnit(unit);
    if (!cleanUnit) {
      return;
    }

    setSelectedUnits((current) =>
      current.includes(cleanUnit)
        ? current.filter((entry) => entry !== cleanUnit)
        : sortSentenceUnits([...current, cleanUnit]),
    );
    setStatus("");
    setError("");
  }

  function ensureSelectedUnit(unit) {
    const cleanUnit = normalizeSentenceUnit(unit);
    if (!cleanUnit) {
      return;
    }

    setSelectedUnits((current) =>
      current.includes(cleanUnit) ? current : sortSentenceUnits([...current, cleanUnit]),
    );
  }

  function removeDraft(unit) {
    setDrafts((current) => {
      if (!(unit in current)) {
        return current;
      }

      const next = { ...current };
      delete next[unit];
      return next;
    });
  }

  function resetForGrade() {
    setSelectedUnits([]);
    setDrafts({});
  }

  function discardChanges() {
    setDrafts({});
    setError("");
    setStatus("");
  }

  function buildPlan() {
    const targets = targetUnits.map((unit) => {
      const draft = getDraft(unit);
      return {
        unit,
        existingSet: getExistingSet(unit),
        inputText: draft.inputText,
        published: draft.published,
        mode: bulkMode,
      };
    });

    return buildSentenceBatchPlan({
      grade: activeGrade,
      targets,
      createId: createSentenceItemId,
    });
  }

  async function save({ confirmReplace } = {}) {
    if (saving) {
      return false;
    }

    const result = buildPlan();

    if (!result.ok) {
      const first = result.errors[0];
      const unitLabel = first?.unit ? `${formatSentenceUnitLabel(first.unit)} ` : "";
      const lineLabel = first?.lineNumber ? `${first.lineNumber}번째 줄: ` : "";
      setError(`${unitLabel}${lineLabel}${first?.error ?? "문장 세트를 저장할 수 없습니다."}`);
      return false;
    }

    if (result.plans.length === 0) {
      setStatus("저장할 변경사항이 없습니다.");
      return false;
    }

    if (
      bulkMode === "replace" &&
      result.summary.removedCount > 0 &&
      typeof confirmReplace === "function" &&
      !confirmReplace(result.summary)
    ) {
      return false;
    }

    const targetGrade = activeGrade;
    const plans = result.plans;
    const summary = result.summary;

    return runSerialized(async () => {
      setSaving(true);
      setError("");
      setStatus("");

      try {
        await saveTeacherSentenceSetsBatch({
          userId,
          teacherProfile,
          plans,
        });
        setDrafts({});
        setStatus(
          `${targetGrade}학년 ${summary.unitCount}개 단원에 문장 변경을 저장했습니다.${
            summary.skippedDuplicateCount > 0
              ? ` 중복 문장 ${summary.skippedDuplicateCount}개는 건너뛰었습니다.`
              : ""
          }`,
        );
        const refreshedCatalog = await refreshCatalog({ silent: true });
        onAfterSave?.(refreshedCatalog, targetGrade);
        return true;
      } catch (nextError) {
        setError(
          formatErrorMessage(nextError, "문장 세트를 저장하지 못했습니다."),
        );
        return false;
      } finally {
        setSaving(false);
      }
    });
  }

  let hasUnsavedChanges = false;
  for (const unit of targetUnits) {
    const existing = getExistingSet(unit);
    const draft = drafts[unit];

    if (!draft) {
      continue;
    }

    if (String(draft.inputText ?? "").trim() !== "") {
      hasUnsavedChanges = true;
      break;
    }

    if (existing && Boolean(draft.published) !== Boolean(existing.published)) {
      hasUnsavedChanges = true;
      break;
    }
  }

  function reset() {
    setScope("grade");
    setSelectedUnits([]);
    setDrafts({});
    setBulkMode("append");
  }

  return {
    scope,
    setScope,
    selectedUnits,
    targetUnits,
    drafts,
    bulkMode,
    setBulkMode,
    hasUnsavedChanges,
    getDraft,
    updateDraft,
    fillFromExisting,
    toggleUnit,
    ensureSelectedUnit,
    removeDraft,
    resetForGrade,
    discardChanges,
    buildPlan,
    save,
    reset,
  };
}
