import { useEffect, useState } from "react";
import {
  getSignInErrorMessage,
  isSchoolAccount,
  NOT_SCHOOL_ACCOUNT_MESSAGE,
} from "../utils/schoolAccount.js";

export function useSchoolAccess(authClient) {
  const [loading, setLoading] = useState(authClient.configured);
  const [user, setUser] = useState(null);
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
      }
    });
  }, [authClient]);

  async function signIn() {
    setSigningIn(true);
    setError("");

    try {
      await authClient.signIn();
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

  return { loading, user, signingIn, error, signIn, signOut };
}
