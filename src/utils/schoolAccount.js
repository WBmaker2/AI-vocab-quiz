export const SCHOOL_EMAIL_DOMAIN = "dc.es.kr";

export const NOT_SCHOOL_ACCOUNT_MESSAGE = `학교 계정(@${SCHOOL_EMAIL_DOMAIN})으로만 사용할 수 있습니다. 학교 계정으로 다시 로그인해 주세요.`;

// 화면 안내용 확인이다. 실제 데이터 접근은 firestore.rules의 isSchoolMember()가 막는다.
export function isSchoolAccount(user) {
  const [name, domain, ...rest] = String(user?.email ?? "")
    .toLowerCase()
    .split("@");

  return Boolean(
    user?.emailVerified === true &&
      name &&
      domain === SCHOOL_EMAIL_DOMAIN &&
      rest.length === 0,
  );
}

export function getSignInErrorMessage(error) {
  const code = String(error?.code ?? "");

  if (/popup-closed-by-user|cancelled-popup-request/.test(code)) {
    return "로그인이 완료되지 않았습니다. 다시 시도해 주세요. Google 창에 차단 안내가 나왔다면 선생님께 알려 주세요.";
  }

  if (code.includes("popup-blocked")) {
    return "브라우저가 로그인 창을 막았습니다. 팝업을 허용한 뒤 다시 시도해 주세요.";
  }

  if (code.includes("network-request-failed")) {
    return "인터넷 연결을 확인한 뒤 다시 시도해 주세요.";
  }

  return "로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.";
}
