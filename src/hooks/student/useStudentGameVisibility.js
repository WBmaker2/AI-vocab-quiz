import { useEffect, useRef, useState } from "react";
import {
  fetchGradeGameVisibility,
  isFirebaseConfigured,
} from "../../lib/firebase.js";
import { DEFAULT_GAME_VISIBILITY } from "../../utils/gameVisibility.js";

export function useStudentGameVisibility({ grade }) {
  const [gameVisibility, setGameVisibility] = useState({
    ...DEFAULT_GAME_VISIBILITY,
  });
  const [gameVisibilityLoading, setGameVisibilityLoading] = useState(
    isFirebaseConfigured,
  );
  const requestRef = useRef(0);

  useEffect(() => {
    const cleanGrade = String(grade ?? "").trim();
    const requestId = requestRef.current + 1;

    requestRef.current = requestId;

    if (!isFirebaseConfigured || !cleanGrade) {
      setGameVisibility({ ...DEFAULT_GAME_VISIBILITY });
      setGameVisibilityLoading(false);
      return undefined;
    }

    let cancelled = false;

    setGameVisibilityLoading(true);

    fetchGradeGameVisibility(cleanGrade)
      .then((nextVisibility) => {
        if (cancelled || requestId !== requestRef.current) {
          return;
        }

        setGameVisibility(nextVisibility);
        setGameVisibilityLoading(false);
      })
      .catch(() => {
        if (cancelled || requestId !== requestRef.current) {
          return;
        }

        // 설정을 읽지 못해도 학생이 게임 진입 버튼 자체를 잃지 않게 기본값을 쓴다.
        setGameVisibility({ ...DEFAULT_GAME_VISIBILITY });
        setGameVisibilityLoading(false);
      });

    return () => {
      cancelled = true;

      if (requestRef.current === requestId) {
        requestRef.current += 1;
      }
    };
  }, [grade]);

  return { gameVisibility, gameVisibilityLoading };
}
