import { useEffect, useState } from "react";
import { CURRICULUM } from "../constants/curriculum.js";
import {
  getCurrentUser,
  getTeacherProfile,
  isFirebaseConfigured,
  signInWithGoogle,
  signOutCurrentUser,
  subscribeToAuthChanges,
  syncTeacherVocabularyMetadata,
  upsertTeacherProfile,
} from "../lib/firebase.js";
import { formatAppError } from "../utils/appError.js";
import { useStudentGameVisibility } from "./student/useStudentGameVisibility.js";
import { useStudentSentenceLibrary } from "./student/useStudentSentenceLibrary.js";
import { useStudentSetLoader } from "./student/useStudentSetLoader.js";
import { useTeacherBingoPreparation } from "./teacher/useTeacherBingoPreparation.js";
import { useTeacherGameSettings } from "./teacher/useTeacherGameSettings.js";
import { useTeacherLeaderboards } from "./teacher/useTeacherLeaderboards.js";
import { useTeacherSentenceManager } from "./teacher/useTeacherSentenceManager.js";
import { useTeacherSetManager } from "./teacher/useTeacherSetManager.js";

const EMPTY_ONBOARDING = {
  teacherName: "",
  saving: false,
  status: "",
  error: "",
};

function normalizeErrorMessage(error, fallback) {
  return formatAppError(error, fallback);
}

export function useVocabularyLibrary() {
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [authError, setAuthError] = useState("");
  const [session, setSession] = useState(null);

  const [teacherProfileLoading, setTeacherProfileLoading] = useState(false);
  const [teacherProfile, setTeacherProfile] = useState(null);
  const [teacherProfileError, setTeacherProfileError] = useState("");
  const [onboarding, setOnboarding] = useState(EMPTY_ONBOARDING);

  const userId = session?.user?.uid ?? "";
  const student = useStudentSetLoader({
    formatErrorMessage: normalizeErrorMessage,
  });
  const studentGameVisibility = useStudentGameVisibility({
    grade: student.selection.grade,
  });
  const teacherSet = useTeacherSetManager({
    userId,
    teacherProfile,
    setTeacherProfile,
    formatErrorMessage: normalizeErrorMessage,
  });
  const teacherLeaderboard = useTeacherLeaderboards({
    userId,
    schoolId: CURRICULUM.scopeId,
    grade: teacherSet.selection.grade,
    formatErrorMessage: normalizeErrorMessage,
  });
  const teacherBingo = useTeacherBingoPreparation({
    userId,
    teacherProfile,
    teacherCatalog: teacherSet.teacherCatalog,
    setTeacherCatalog: teacherSet.setTeacherCatalog,
    teacherSelection: teacherSet.teacherSelection,
    teacherPublisherDraft: teacherSet.teacherPublisherDraft,
    teacherAutoSaveSnapshotRef: teacherSet.teacherAutoSaveSnapshotRef,
    clearTeacherAutoSaveTimer: teacherSet.clearTeacherAutoSaveTimer,
    teacherAutoSaveTimerRef: teacherSet.teacherAutoSaveTimerRef,
    setTeacherAutoSaveToken: teacherSet.setTeacherAutoSaveToken,
    setTeacherAutoSaveStatus: teacherSet.setTeacherAutoSaveStatus,
    captureTeacherSetSaveRevision: teacherSet.captureTeacherSetSaveRevision,
    isTeacherSetSaveRevisionCurrent: teacherSet.isTeacherSetSaveRevisionCurrent,
    queueTeacherSetSave: teacherSet.queueTeacherSetSave,
    setTeacherDirty: teacherSet.setTeacherDirty,
  });
  const studentSentence = useStudentSentenceLibrary({
    selection: student.selection,
    formatErrorMessage: normalizeErrorMessage,
  });
  const teacherSentence = useTeacherSentenceManager({
    userId,
    teacherProfile,
    vocabularyCatalog: teacherSet.teacherCatalog,
    defaultGrade: teacherSet.teacherSelection.grade,
    formatErrorMessage: normalizeErrorMessage,
  });
  const teacherGameSettings = useTeacherGameSettings({
    userId,
    enabled: Boolean(userId && teacherProfile?.isActive),
    formatErrorMessage: normalizeErrorMessage,
  });

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthLoading(false);
      return undefined;
    }

    let cancelled = false;

    async function bootstrapSession() {
      try {
        const user = getCurrentUser();
        if (!cancelled) {
          setSession(user ? { user } : null);
          setAuthError("");
        }
      } catch (error) {
        if (!cancelled) {
          setAuthError(
            normalizeErrorMessage(error, "로그인 상태를 확인하지 못했습니다."),
          );
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    }

    bootstrapSession();

    const unsubscribe = subscribeToAuthChanges((user) => {
      setSession(user ? { user } : null);
      setAuthLoading(false);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      return undefined;
    }

    if (!userId) {
      setTeacherProfile(null);
      setTeacherProfileError("");
      setOnboarding(EMPTY_ONBOARDING);
      return undefined;
    }

    let cancelled = false;

    async function loadTeacherProfileState() {
      setTeacherProfileLoading(true);
      setTeacherProfileError("");

      try {
        const profile = await getTeacherProfile(userId);
        if (!cancelled) {
          setTeacherProfile(profile);
          if (profile) {
            setOnboarding((current) => ({
              ...current,
              teacherName: profile.teacherName,
              status: "",
              error: "",
            }));
          }
        }
      } catch (error) {
        if (!cancelled) {
          setTeacherProfileError(
            normalizeErrorMessage(
              error,
              "선생님 프로필을 불러오지 못했습니다.",
            ),
          );
        }
      } finally {
        if (!cancelled) {
          setTeacherProfileLoading(false);
        }
      }
    }

    loadTeacherProfileState();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function beginGoogleSignIn() {
    if (!isFirebaseConfigured) {
      setAuthError("Firebase 설정이 필요합니다.");
      return;
    }

    try {
      setAuthError("");
      await signInWithGoogle();
    } catch (error) {
      setAuthError(
        normalizeErrorMessage(error, "Google 로그인으로 이동하지 못했습니다."),
      );
    }
  }

  async function signOutTeacher() {
    try {
      await signOutCurrentUser();
    } catch (error) {
      setAuthError(
        normalizeErrorMessage(error, "로그아웃하지 못했습니다."),
      );
    }
  }

  function updateOnboardingField(field, value) {
    setOnboarding((current) => ({
      ...current,
      [field]: value,
      status: "",
      error: "",
    }));
  }

  function resetOnboardingToProfile() {
    setOnboarding((current) => ({
      ...current,
      teacherName: teacherProfile?.teacherName ?? "",
      saving: false,
      status: "",
      error: "",
    }));
  }

  async function saveTeacherOnboarding() {
    if (!isFirebaseConfigured) {
      setTeacherProfileError("Firebase 설정이 필요합니다.");
      return false;
    }

    const teacherName = onboarding.teacherName.trim();

    if (!userId || !teacherName) {
      setOnboarding((current) => ({
        ...current,
        error: "관리자 이름을 입력하세요.",
      }));
      return false;
    }

    setOnboarding((current) => ({
      ...current,
      saving: true,
      error: "",
      status: "",
    }));

    try {
      const schoolId = teacherProfile?.schoolId || CURRICULUM.scopeId;
      const schoolName = teacherProfile?.schoolName || CURRICULUM.scopeName;
      const savedProfile = await upsertTeacherProfile({
        userId,
        teacherName,
        schoolId,
        schoolName,
        gradePublishers: teacherProfile?.gradePublishers ?? {},
      });

      if (savedProfile.isActive) {
        await syncTeacherVocabularyMetadata({
          userId,
          teacherName,
          schoolId,
          schoolName,
        });
      }

      const profile = await getTeacherProfile(userId);
      setTeacherProfile(profile);
      setOnboarding((current) => ({
        ...current,
        saving: false,
        status: savedProfile.isActive
          ? "관리자 이름을 저장했습니다."
          : "승인 요청이 저장되었습니다. 관리자 승인을 기다려 주세요.",
        error: "",
      }));
      return true;
    } catch (error) {
      setOnboarding((current) => ({
        ...current,
        saving: false,
        error: normalizeErrorMessage(
          error,
          "관리자 정보를 저장하지 못했습니다.",
        ),
      }));
      return false;
    }
  }

  const requiresTeacherOnboarding =
    Boolean(userId) &&
    !teacherProfileLoading &&
    !teacherProfile &&
    !teacherProfileError;
  const requiresTeacherApproval = Boolean(
    teacherProfile && teacherProfile.isActive !== true,
  );

  async function loadStudentSet() {
    const requestSelection = { ...student.selection };

    const [vocabularyResult] = await Promise.all([
      student.loadSet(),
      studentSentence.loadForVocabularySet({
        grade: requestSelection.grade,
        unit: requestSelection.unit,
      }),
    ]);

    return vocabularyResult;
  }

  return {
    remoteConfigured: isFirebaseConfigured,
    auth: {
      loading: authLoading,
      error: authError,
      session,
      signedIn: Boolean(userId),
      signInWithGoogle: beginGoogleSignIn,
      signOut: signOutTeacher,
    },
    teacher: {
      profileLoading: teacherProfileLoading,
      profileError: teacherProfileError,
      profile: teacherProfile,
      requiresOnboarding: requiresTeacherOnboarding,
      requiresApproval: requiresTeacherApproval,
      onboarding: {
        ...onboarding,
        updateField: updateOnboardingField,
        resetToProfile: resetOnboardingToProfile,
        save: saveTeacherOnboarding,
      },
      selection: teacherSet.selection,
      items: teacherSet.items,
      publisher: teacherSet.publisher,
      published: teacherSet.published,
      dirty: teacherSet.dirty,
      loading: teacherSet.loading,
      saving: teacherSet.saving,
      importing: teacherSet.importing,
      status: teacherSet.status,
      autoSaveStatus: teacherSet.autoSaveStatus,
      error: teacherSet.error,
      copySources: teacherSet.copySources,
      selectedCopySourceId: teacherSet.selectedCopySourceId,
      copyLoading: teacherSet.copyLoading,
      copying: teacherSet.copying,
      copyStatus: teacherSet.copyStatus,
      copyError: teacherSet.copyError,
      leaderboard: teacherLeaderboard,
      bingo: teacherBingo,
      sentence: teacherSentence,
      gameSettings: teacherGameSettings,
      units: teacherBingo.availableUnits,
      catalogEntry: teacherSet.catalogEntry,
      updateSelection: teacherSet.updateSelection,
      setPublished: teacherSet.setPublished,
      loadSet: teacherSet.loadSet,
      saveSet: teacherSet.saveSet,
      deleteSet: teacherSet.deleteSet,
      resetGradeSets: teacherSet.resetGradeSets,
      importWorkbook: teacherSet.importWorkbook,
      searchCopySources: teacherSet.searchCopySources,
      selectCopySource: teacherSet.selectCopySource,
      copySource: teacherSet.copySource,
      addItem: teacherSet.addItem,
      updateItem: teacherSet.updateItem,
      removeItem: teacherSet.removeItem,
      clearItems: teacherSet.clearItems,
    },
    student: {
      ...student,
      ...studentGameVisibility,
      loadSet: loadStudentSet,
      sentence: studentSentence,
    },
  };
}
