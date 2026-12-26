const ACCOUNT_CONFIRMATION_STORAGE_KEY = "schoolAccountConfirmation.v1";

export const ACCOUNT_CONFIRMATION_TTL_MS = 60 * 60 * 1000;

function getDefaultStorage() {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

// 함께 쓰는 기기에서 앞사람 계정으로 바로 들어가지 않도록, 이 탭에서 본인 계정을
// 확인했는지 기억한다. 로그인 정보 자체는 Firebase Auth가 기기에 보관한다.
export function isAccountConfirmed(
  uid,
  { storage = getDefaultStorage(), now = Date.now() } = {},
) {
  try {
    const saved = JSON.parse(storage.getItem(ACCOUNT_CONFIRMATION_STORAGE_KEY));
    return Boolean(
      uid &&
        saved?.uid === uid &&
        now - Number(saved.confirmedAt) < ACCOUNT_CONFIRMATION_TTL_MS,
    );
  } catch {
    return false;
  }
}

export function confirmAccount(
  uid,
  { storage = getDefaultStorage(), now = Date.now() } = {},
) {
  try {
    storage.setItem(
      ACCOUNT_CONFIRMATION_STORAGE_KEY,
      JSON.stringify({ uid, confirmedAt: now }),
    );
  } catch {
    // 저장하지 못하면 다음에 열 때 한 번 더 확인한다.
  }
}

export function clearAccountConfirmation({ storage = getDefaultStorage() } = {}) {
  try {
    storage.removeItem(ACCOUNT_CONFIRMATION_STORAGE_KEY);
  } catch {
    // 저장소를 쓸 수 없으면 지울 기록도 없다.
  }
}
