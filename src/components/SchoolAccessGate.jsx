import { Fragment } from "react";
import { useSchoolAccess } from "../hooks/useSchoolAccess.js";
import {
  isFirebaseConfigured,
  signInWithGoogle,
  signOutCurrentUser,
  subscribeToAuthChanges,
} from "../lib/firebase.js";
import { SCHOOL_EMAIL_DOMAIN } from "../utils/schoolAccount.js";

const firebaseAuthClient = {
  configured: isFirebaseConfigured,
  subscribe: subscribeToAuthChanges,
  signIn: signInWithGoogle,
  signOut: signOutCurrentUser,
};

// 학교 계정으로 로그인하기 전에는 앱을 마운트하지 않아 데이터 요청도 보내지 않는다.
export function SchoolAccessGate({ authClient = firebaseAuthClient, children }) {
  const {
    loading,
    user,
    confirmed,
    signingIn,
    error,
    continueAsUser,
    signIn,
    signOut,
  } = useSchoolAccess(authClient);

  // Firebase 설정이 없는 빌드에는 보호할 데이터가 없으며 앱이 설정 안내를 보여 준다.
  if (!authClient.configured) {
    return children;
  }

  if (user && !confirmed && !signingIn) {
    return (
      <main className="school-access">
        <section className="form-card school-access-card">
          <p className="mode-label">학교 전용</p>
          <h1>AI 원어민 단어 퀴즈 쇼</h1>
          <p>이 기기에서 로그인했던 계정입니다. 본인 계정이 맞나요?</p>
          <p className="school-access-account">
            {user.displayName ? <strong>{user.displayName}</strong> : null}
            <span>{user.email}</span>
          </p>
          {error ? (
            <p className="inline-hint warning-hint" role="alert">
              {error}
            </p>
          ) : null}
          <button type="button" className="primary-button" onClick={continueAsUser}>
            이 계정으로 계속하기
          </button>
          <button type="button" className="ghost-button" onClick={signIn}>
            다른 계정으로 로그인
          </button>
        </section>
      </main>
    );
  }

  if (!confirmed) {
    return (
      <main className="school-access">
        <section className="form-card school-access-card">
          <p className="mode-label">학교 전용</p>
          <h1>AI 원어민 단어 퀴즈 쇼</h1>
          {loading ? (
            <p role="status">로그인 상태를 확인하고 있습니다...</p>
          ) : (
            <>
              <p>
                우리 학교 학생과 선생님만 사용할 수 있습니다. 학교 Google
                계정(@{SCHOOL_EMAIL_DOMAIN})으로 로그인해 주세요.
              </p>
              {error ? (
                <p className="inline-hint warning-hint" role="alert">
                  {error}
                </p>
              ) : null}
              <button
                type="button"
                className="primary-button"
                onClick={signIn}
                disabled={signingIn}
              >
                {signingIn ? "로그인 중..." : "학교 Google 계정으로 로그인"}
              </button>
            </>
          )}
        </section>
      </main>
    );
  }

  return (
    <>
      <div className="school-account-bar">
        {error ? <span role="alert">{error}</span> : null}
        <span className="school-account-email">{user.email}</span>
        <button type="button" className="update-info-button" onClick={signOut}>
          로그아웃
        </button>
      </div>
      <Fragment key={user.uid}>{children}</Fragment>
    </>
  );
}
