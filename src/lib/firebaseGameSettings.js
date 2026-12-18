import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { ensureFirebase } from "./firebaseCore.js";
import {
  DEFAULT_GAME_VISIBILITY,
  GAME_VISIBILITY_GRADES,
  normalizeGameVisibility,
} from "../utils/gameVisibility.js";

export const GAME_SETTINGS_COLLECTION = "gameSettings";

function normalizeSettingsGrade(grade) {
  const cleanGrade = String(grade ?? "").trim();
  return GAME_VISIBILITY_GRADES.includes(cleanGrade) ? cleanGrade : "";
}

export async function fetchGradeGameVisibility(grade) {
  const cleanGrade = normalizeSettingsGrade(grade);

  if (!cleanGrade) {
    return { ...DEFAULT_GAME_VISIBILITY };
  }

  const { db: firestore } = ensureFirebase();
  const snapshot = await getDoc(
    doc(firestore, GAME_SETTINGS_COLLECTION, cleanGrade),
  );

  if (!snapshot.exists()) {
    return { ...DEFAULT_GAME_VISIBILITY };
  }

  return normalizeGameVisibility(snapshot.data());
}

export async function fetchAllGameVisibilitySettings() {
  const entries = await Promise.all(
    GAME_VISIBILITY_GRADES.map(async (grade) => [
      grade,
      await fetchGradeGameVisibility(grade),
    ]),
  );

  return Object.fromEntries(entries);
}

export async function saveGradeGameVisibility({
  grade,
  spaceVoyage,
  marble,
  userId,
}) {
  const cleanGrade = normalizeSettingsGrade(grade);
  const cleanUserId = String(userId ?? "").trim();

  if (!cleanGrade) {
    throw new Error("학년 정보가 올바르지 않습니다.");
  }

  if (!cleanUserId) {
    throw new Error("관리자 로그인 정보가 필요합니다.");
  }

  const { db: firestore } = ensureFirebase();
  const nextVisibility = normalizeGameVisibility({
    spaceVoyage: Boolean(spaceVoyage),
    marble: Boolean(marble),
  });

  await setDoc(doc(firestore, GAME_SETTINGS_COLLECTION, cleanGrade), {
    grade: cleanGrade,
    spaceVoyage: nextVisibility.spaceVoyage,
    marble: nextVisibility.marble,
    updatedBy: cleanUserId,
    updatedAt: serverTimestamp(),
  });

  return nextVisibility;
}
