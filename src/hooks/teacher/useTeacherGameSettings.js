import { useEffect, useRef, useState } from "react";
import {
  fetchAllGameVisibilitySettings,
  saveGradeGameVisibility,
} from "../../lib/firebase.js";
import { formatAppError } from "../../utils/appError.js";
import {
  cloneGameVisibilityMap,
  createDefaultGameVisibilityMap,
  GAME_VISIBILITY_GAME_IDS,
  GAME_VISIBILITY_GRADES,
  getDirtyGameVisibilityGrades,
} from "../../utils/gameVisibility.js";

export function useTeacherGameSettings({
  userId = "",
  enabled = true,
  formatErrorMessage = formatAppError,
}) {
  const [saved, setSaved] = useState(createDefaultGameVisibilityMap);
  const [draft, setDraft] = useState(createDefaultGameVisibilityMap);
  const [loading, setLoading] = useState(Boolean(enabled && userId));
  const [loaded, setLoaded] = useState(false);
  const [savingGrade, setSavingGrade] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const saveLockRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    if (!enabled || !userId) {
      setSaved(createDefaultGameVisibilityMap());
      setDraft(createDefaultGameVisibilityMap());
      setLoading(false);
      setLoaded(false);
      setSavingGrade("");
      setError("");
      setStatus("");
      saveLockRef.current = false;
      return undefined;
    }

    setLoading(true);
    setError("");
    setStatus("");

    fetchAllGameVisibilitySettings()
      .then((nextSettings) => {
        if (cancelled) {
          return;
        }

        const normalized = cloneGameVisibilityMap(nextSettings);
        setSaved(normalized);
        setDraft(cloneGameVisibilityMap(normalized));
        setLoaded(true);
      })
      .catch((nextError) => {
        if (cancelled) {
          return;
        }

        setLoaded(false);
        setError(
          formatErrorMessage(
            nextError,
            "게임 버튼 설정을 불러오지 못했습니다.",
          ),
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, formatErrorMessage, reloadToken, userId]);

  function toggleGame(grade, gameId) {
    if (
      loading ||
      savingGrade ||
      !GAME_VISIBILITY_GRADES.includes(grade) ||
      !GAME_VISIBILITY_GAME_IDS.includes(gameId)
    ) {
      return;
    }

    setDraft((current) => ({
      ...current,
      [grade]: {
        ...current[grade],
        [gameId]: !current[grade]?.[gameId],
      },
    }));
    setStatus("");
    setError("");
  }

  async function saveGrade(grade) {
    if (
      loading ||
      saveLockRef.current ||
      !GAME_VISIBILITY_GRADES.includes(grade) ||
      !userId
    ) {
      return false;
    }

    const dirtyGrades = getDirtyGameVisibilityGrades(saved, draft);

    if (!dirtyGrades.includes(grade)) {
      return true;
    }

    const draftVisibility = draft[grade] ?? { spaceVoyage: true, marble: true };

    saveLockRef.current = true;
    setSavingGrade(grade);
    setError("");
    setStatus("");

    try {
      const nextVisibility = await saveGradeGameVisibility({
        grade,
        spaceVoyage: draftVisibility.spaceVoyage,
        marble: draftVisibility.marble,
        userId,
      });

      setSaved((current) => ({
        ...current,
        [grade]: { ...nextVisibility },
      }));
      setDraft((current) => ({
        ...current,
        [grade]: { ...nextVisibility },
      }));
      setStatus(`${grade}학년 게임 버튼 설정을 저장했습니다.`);
      return true;
    } catch (nextError) {
      setError(
        formatErrorMessage(
          nextError,
          `${grade}학년 게임 버튼 설정을 저장하지 못했습니다.`,
        ),
      );
      return false;
    } finally {
      saveLockRef.current = false;
      setSavingGrade("");
    }
  }

  return {
    saved,
    draft,
    dirtyGrades: getDirtyGameVisibilityGrades(saved, draft),
    loading,
    loaded,
    savingGrade,
    error,
    status,
    toggleGame,
    saveGrade,
    reload: () => setReloadToken((current) => current + 1),
  };
}
