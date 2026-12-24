import { useEffect, useId, useRef, useState } from "react";
import { verifyAdminPassword } from "../utils/adminAccess.js";

export function AdminPasswordModal({ open, onClose, onVerified }) {
  const titleId = useId();
  const descriptionId = useId();
  const errorId = useId();
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const previouslyFocusedElementRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const onVerifiedRef = useRef(onVerified);
  const verificationRequestRef = useRef(0);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
    onVerifiedRef.current = onVerified;
  });

  useEffect(() => {
    verificationRequestRef.current += 1;
    setPassword("");
    setError("");
    setSubmitting(false);

    if (!open) {
      const previouslyFocusedElement = previouslyFocusedElementRef.current;
      previouslyFocusedElementRef.current = null;

      if (previouslyFocusedElement instanceof HTMLElement) {
        previouslyFocusedElement.focus();
      }

      return undefined;
    }

    previouslyFocusedElementRef.current = document.activeElement;
    inputRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onCloseRef.current?.();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const dialog = dialogRef.current;
      if (!(dialog instanceof HTMLElement)) {
        return;
      }

      const focusableElements = getFocusableElements(dialog);
      if (focusableElements.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const firstFocusableElement = focusableElements[0];
      const lastFocusableElement = focusableElements[focusableElements.length - 1];
      const currentFocus = document.activeElement;

      if (event.shiftKey) {
        if (currentFocus === firstFocusableElement || currentFocus === dialog) {
          event.preventDefault();
          lastFocusableElement.focus();
        }
        return;
      }

      if (currentFocus === lastFocusableElement) {
        event.preventDefault();
        firstFocusableElement.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (open && error && !submitting) {
      inputRef.current?.focus();
    }
  }, [error, open, submitting]);

  if (!open) {
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const candidate = password.trim();
    if (!candidate) {
      setError("비밀번호를 입력해 주세요.");
      inputRef.current?.focus();
      return;
    }

    const requestId = (verificationRequestRef.current += 1);
    setSubmitting(true);
    setError("");

    try {
      const verified = await verifyAdminPassword(candidate);

      if (verificationRequestRef.current !== requestId) {
        return;
      }

      if (!verified) {
        setSubmitting(false);
        setPassword("");
        setError("비밀번호가 올바르지 않습니다. 다시 확인해 주세요.");
        inputRef.current?.focus();
        return;
      }

      setPassword("");
      onVerifiedRef.current?.();
    } catch (verificationError) {
      if (verificationRequestRef.current !== requestId) {
        return;
      }

      setError(
        verificationError instanceof Error
          ? verificationError.message
          : "비밀번호를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      if (verificationRequestRef.current === requestId) {
        setSubmitting(false);
      }
    }
  }

  return (
    <div
      className="update-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCloseRef.current?.();
        }
      }}
    >
      <section
        className="update-modal admin-access-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={error ? `${descriptionId} ${errorId}` : descriptionId}
        ref={dialogRef}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="update-modal-header">
          <div>
            <p className="mode-label">Admin Access</p>
            <h2 id={titleId}>관리자 모드 비밀번호</h2>
          </div>
          <button type="button" className="ghost-button" onClick={onClose}>
            닫기
          </button>
        </div>

        <form
          className="update-modal-body admin-access-form"
          onSubmit={handleSubmit}
          noValidate
        >
          <p id={descriptionId} className="admin-access-intro">
            관리자 모드에 들어가려면 비밀번호를 입력하세요.
          </p>

          <label className="field admin-access-field">
            <span>비밀번호</span>
            <input
              ref={inputRef}
              type="password"
              name="admin-access-code"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (error) {
                  setError("");
                }
              }}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              maxLength={128}
              aria-invalid={error ? "true" : undefined}
              aria-describedby={error ? errorId : undefined}
              disabled={submitting}
              placeholder="비밀번호 입력"
            />
          </label>

          {error ? (
            <p id={errorId} className="inline-hint warning-hint admin-access-error" role="alert">
              {error}
            </p>
          ) : null}

          <div className="admin-access-actions">
            <button
              type="submit"
              className="primary-button btn-pulse admin-access-submit"
              disabled={submitting}
            >
              {submitting ? "확인 중..." : "관리자 모드 들어가기"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      [
        "button:not([disabled])",
        "[href]",
        "input:not([disabled])",
        "select:not([disabled])",
        "textarea:not([disabled])",
        '[tabindex]:not([tabindex="-1"])',
      ].join(", "),
    ),
  ).filter((element) => element instanceof HTMLElement);
}
