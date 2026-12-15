import { useEffect, useRef, useState } from "react";
import {
  deleteTeacherSentenceSet,
  saveTeacherSentenceSetsBatch,
} from "../../lib/firebase.js";
import {
  SENTENCE_MAX_ITEMS_PER_UNIT,
  getSentenceDuplicateKey,
  parseSentence,
  parseSentenceLines,
} from "../../utils/sentenceOrder.js";
import {
  formatSentenceUnitLabel,
  getSentenceCatalogEntry,
  mergeSentenceEntries,
  planSentenceItemsSave,
} from "../../utils/sentenceSetManager.js";
import {
  createSavedSentenceSignature,
  createSentenceItemId,
  reindexSentenceItems,
} from "../../utils/teacherSentenceDrafts.js";

function createExistingSetFromCatalogEntry(entry) {
  return entry
    ? {
        exists: true,
        published: entry.published,
        items: entry.items,
        sourceType: entry.sourceType,
      }
    : null;
}

export function useTeacherSentenceSingleEditor({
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
}) {
  const [unit, setUnit] = useState("");
  const [existingSet, setExistingSet] = useState(null);
  const [items, setItems] = useState([]);
  const [published, setPublished] = useState(false);
  const previousUserRef = useRef(userId);

  useEffect(() => {
    if (previousUserRef.current === userId) {
      return;
    }

    previousUserRef.current = userId;
    setUnit("");
    setExistingSet(null);
    setItems([]);
    setPublished(false);
  }, [userId]);

  function applyEntryFromCatalog(targetUnit, catalogList = catalog, grade = activeGrade) {
    const entry = getSentenceCatalogEntry(catalogList, grade, targetUnit);
    setExistingSet(createExistingSetFromCatalogEntry(entry));
    setItems(entry ? entry.items : []);
    setPublished(entry ? Boolean(entry.published) : false);
  }

  function initializeForGrade(grade, catalogList, units) {
    const nextUnit = units[0] ?? "";
    const entry = nextUnit
      ? getSentenceCatalogEntry(catalogList, grade, nextUnit)
      : null;

    setUnit(nextUnit);
    setExistingSet(createExistingSetFromCatalogEntry(entry));
    setItems(entry ? entry.items : []);
    setPublished(entry ? Boolean(entry.published) : false);
  }

  function selectUnit(cleanUnit, catalogList = catalog, grade = activeGrade) {
    setUnit(cleanUnit);
    setStatus("");
    setError("");
    applyEntryFromCatalog(cleanUnit, catalogList, grade);
  }

  function syncFromCatalog(catalogList, grade) {
    if (!unit) {
      return;
    }

    applyEntryFromCatalog(unit, catalogList, grade);
  }

  function addSentences(text) {
    const parsed = parseSentenceLines(text);
    setError("");

    if (parsed.errors.length > 0) {
      return {
        ok: false,
        addedCount: 0,
        skippedDuplicateCount: 0,
        errors: parsed.errors,
      };
    }

    const merged = mergeSentenceEntries({
      existingItems: items,
      entries: parsed.valid,
      mode: "append",
      createId: createSentenceItemId,
    });

    if (merged.items.length > SENTENCE_MAX_ITEMS_PER_UNIT) {
      return {
        ok: false,
        addedCount: 0,
        skippedDuplicateCount: 0,
        errors: [
          {
            lineNumber: 0,
            error: `한 단원에는 문장을 ${SENTENCE_MAX_ITEMS_PER_UNIT}개까지 저장할 수 있어요.`,
          },
        ],
      };
    }

    if (merged.addedCount > 0) {
      setItems(merged.items);
      setStatus("");
    }

    return {
      ok: true,
      addedCount: merged.addedCount,
      skippedDuplicateCount: merged.skippedDuplicateCount,
      errors: [],
    };
  }

  function updateSentence(id, text) {
    const parsed = parseSentence(text);

    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }

    const duplicateKey = getSentenceDuplicateKey(parsed.tokens);
    const hasDuplicate = items.some(
      (item) =>
        item.id !== id && getSentenceDuplicateKey(item.tokens) === duplicateKey,
    );

    if (hasDuplicate) {
      return { ok: false, error: "같은 단원에 이미 있는 문장과 겹칩니다." };
    }

    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, text: parsed.text, tokens: parsed.tokens }
          : item,
      ),
    );
    setStatus("");
    return { ok: true, error: "" };
  }

  function removeSentence(id) {
    setItems((current) =>
      reindexSentenceItems(current.filter((item) => item.id !== id)),
    );
    setStatus("");
  }

  function moveSentence(id, direction) {
    setItems((current) => {
      const index = current.findIndex((item) => item.id === id);
      const nextIndex = index + (direction === "up" ? -1 : 1);

      if (index === -1 || nextIndex < 0 || nextIndex >= current.length) {
        return current;
      }

      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return reindexSentenceItems(next);
    });
    setStatus("");
  }

  function setPublishedValue(nextPublished) {
    setPublished(Boolean(nextPublished));
    setStatus("");
  }

  function discardChanges() {
    if (existingSet) {
      setItems(existingSet.items);
      setPublished(Boolean(existingSet.published));
    } else {
      setItems([]);
      setPublished(false);
    }
    setError("");
    setStatus("");
  }

  async function save() {
    if (saving) {
      return false;
    }

    if (!unit) {
      setError("저장할 단원을 선택해 주세요.");
      return false;
    }

    const result = planSentenceItemsSave({
      grade: activeGrade,
      unit,
      existingSet,
      items,
      published,
      sourceType: "manual",
    });

    if (!result.ok) {
      setError(result.errors[0]?.error ?? "문장 세트를 저장할 수 없습니다.");
      return false;
    }

    if (!result.changed || !result.plan) {
      setStatus("저장할 변경사항이 없습니다.");
      return false;
    }

    const plan = result.plan;
    const targetUnit = unit;

    return runSerialized(async () => {
      setSaving(true);
      setError("");
      setStatus("");

      try {
        await saveTeacherSentenceSetsBatch({
          userId,
          teacherProfile,
          plans: [plan],
        });
        setExistingSet({
          exists: true,
          published: plan.published,
          items: plan.items,
          sourceType: plan.sourceType,
        });
        setItems(plan.items);
        setPublished(Boolean(plan.published));
        setStatus(
          `${formatSentenceUnitLabel(targetUnit)} 문장 ${plan.items.length}개를 저장했습니다.`,
        );
        await refreshCatalog({ silent: true });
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

  async function deleteSet() {
    if (saving || !unit || !existingSet) {
      return false;
    }

    const targetGrade = activeGrade;
    const targetUnit = unit;

    return runSerialized(async () => {
      setSaving(true);
      setError("");
      setStatus("");

      try {
        await deleteTeacherSentenceSet(userId, targetGrade, targetUnit);
        setExistingSet(null);
        setItems([]);
        setPublished(false);
        setStatus(`${formatSentenceUnitLabel(targetUnit)} 문장을 모두 삭제했습니다.`);
        await refreshCatalog({ silent: true });
        return true;
      } catch (nextError) {
        setError(
          formatErrorMessage(nextError, "문장 세트를 삭제하지 못했습니다."),
        );
        return false;
      } finally {
        setSaving(false);
      }
    });
  }

  const hasUnsavedChanges =
    createSavedSentenceSignature(items, published) !==
    createSavedSentenceSignature(
      existingSet?.items ?? [],
      existingSet?.published ?? false,
    );

  function reset() {
    setUnit("");
    setExistingSet(null);
    setItems([]);
    setPublished(false);
  }

  return {
    unit,
    existingSet,
    items,
    published,
    hasUnsavedChanges,
    initializeForGrade,
    selectUnit,
    syncFromCatalog,
    addSentences,
    updateSentence,
    removeSentence,
    moveSentence,
    setPublished: setPublishedValue,
    discardChanges,
    save,
    deleteSet,
    reset,
  };
}
