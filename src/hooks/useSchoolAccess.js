import { useEffect, useState } from "react";
import {
  clearAccountConfirmation,
  confirmAccount,
  isAccountConfirmed,
} from "../utils/accountConfirmation.js";
import {
  getSignInErrorMessage,
  isSchoolAccount,
  NOT_SCHOOL_ACCOUNT_MESSAGE,
} from "../utils/schoolAccount.js";

export function useSchoolAccess(authClient) {
  const [loading, setLoading] = useState(authClient.configured);
  const [user, setUser] = useState(null);
  const [confirmedUid, setConfirmedUid] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authClient.configured) {
      return undefined;
    }

    return authClient.subscribe((nextUser) => {
      setLoading(false);

      if (nextUser && !isSchoolAccount(nextUser)) {
        setUser(null);
        setError(NOT_SCHOOL_ACCOUNT_MESSAGE);
        void authClient.signOut().catch(() => {});
        return;
      }

      setUser(nextUser);
      if (nextUser) {
        setError("");
        if (isAccountConfirmed(nextUser.uid)) {
          setConfirmedUid(nextUser.uid);
        }
        return;
      }

      clearAccountConfirmation();
      setConfirmedUid("");
    });
  }, [authClient]);

  function confirm(uid) {
    confirmAccount(uid);
    setConfirmedUid(uid);
    setError("");
  }

  async function signIn() {
    setSigningIn(true);
    setError("");

    try {
      // 방금 Google 창에서 고른 계정은 다시 확인하지 않는다.
      const signedInUser = await authClient.signIn();
      if (isSchoolAccount(signedInUser)) {
        confirm(signedInUser.uid);
      }
    } catch (signInError) {
      setError(getSignInErrorMessage(signInError));
    } finally {
      setSigningIn(false);
    }
  }

  async function signOut() {
    try {
      await authClient.signOut();
    } catch {
      setError("로그아웃하지 못했습니다. 다시 시도해 주세요.");
    }
  }

  return {
    loading,
    user,
    confirmed: Boolean(user) && user.uid === confirmedUid,
    signingIn,
    error,
    continueAsUser: () => confirm(user.uid),
    signIn,
    signOut,
  };
}
