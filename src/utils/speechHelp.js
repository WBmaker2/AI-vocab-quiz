import { isOtherChromiumBrowser } from "./speechBrowser.js";

export const CHROME_DOWNLOAD_URL = "https://www.google.com/chrome/";
export const EDGE_DOWNLOAD_URL = "https://www.microsoft.com/edge";

const BROWSER_LABELS = {
  chrome: "Google Chrome",
  edge: "Microsoft Edge",
  safari: "Safari",
  firefox: "Firefox",
  brave: "Brave",
  whale: "네이버 웨일",
  opera: "Opera",
  vivaldi: "Vivaldi",
  samsung: "Samsung Internet",
  unknown: "알 수 없는 브라우저",
};

const TTS_INSTALL_GUIDES = {
  windows: {
    label: "Windows 10·11",
    steps: [
      "시작 메뉴에서 설정을 열고 시간 및 언어 > 언어 및 지역(Windows 10은 언어)으로 이동합니다.",
      "언어 추가에서 English (United States)를 찾아 추가합니다.",
      "영어 항목의 언어 옵션(또는 설치)에서 음성(말하기)을 다운로드합니다.",
      "Chrome이나 Edge를 새로고침한 뒤 이 창에서 영어 발음 소리 테스트를 다시 눌러 확인하세요.",
    ],
  },
  macos: {
    label: "Mac",
    steps: [
      "시스템 설정 > 손쉬운 사용 > 콘텐츠 읽기 > 시스템 음성으로 이동합니다.",
      "음성 관리(관리) 버튼을 누릅니다.",
      "English(영어) 목록에서 Samantha 같은 음성을 골라 다운로드합니다.",
      "Chrome이나 Edge를 새로고침한 뒤 이 창에서 영어 발음 소리 테스트를 다시 눌러 확인하세요.",
    ],
  },
  chromeos: {
    label: "Chromebook",
    steps: [
      "설정 > 접근성 > 화면 읽기 > 텍스트 음성 변환으로 이동합니다.",
      "음성 추가에서 English를 선택해 내려받습니다.",
      "브라우저를 새로고침한 뒤 이 창에서 영어 발음 소리 테스트를 다시 눌러 확인하세요.",
    ],
  },
  android: {
    label: "Android",
    steps: [
      "설정 > 언어 및 입력 > 텍스트 음성 변환으로 이동합니다.",
      "음성 데이터 설치에서 English를 내려받습니다.",
      "브라우저를 새로고침한 뒤 이 창에서 영어 발음 소리 테스트를 다시 눌러 확인하세요.",
    ],
  },
  ios: {
    label: "iPhone·iPad",
    steps: [
      "설정 > 손쉬운 사용 > 콘텐츠 말하기 > 음성으로 이동합니다.",
      "English 음성을 선택해 다운로드합니다.",
      "브라우저를 새로고침한 뒤 이 창에서 영어 발음 소리 테스트를 다시 눌러 확인하세요.",
    ],
  },
  linux: {
    label: "Linux",
    steps: [
      "운영체제 설정에서 영어(English) 음성 합성(TTS) 패키지나 음성 데이터를 설치합니다.",
      "Chrome이나 Edge를 새로고침한 뒤 이 창에서 영어 발음 소리 테스트를 다시 눌러 확인하세요.",
    ],
  },
  unknown: {
    label: "이 기기",
    steps: [
      "기기 설정의 언어·접근성·텍스트 음성 변환 메뉴에서 English(영어) 음성을 내려받습니다.",
      "Chrome이나 Edge를 새로고침한 뒤 이 창에서 영어 발음 소리 테스트를 다시 눌러 확인하세요.",
    ],
  },
};

const PACK_LABELS = {
  idle: "확인 필요",
  checking: "확인 중",
  available: "준비됨",
  installed: "준비됨",
  downloadable: "다운로드 필요",
  downloading: "다운로드 중",
  unavailable: "사용할 수 없음",
  unsupported: "지원하지 않음",
  failed: "다운로드 실패",
};

export function getBrowserDisplayName(browserName) {
  return BROWSER_LABELS[browserName] ?? BROWSER_LABELS.unknown;
}

export function detectOperatingSystem(
  userAgent = "",
  platform = "",
  maxTouchPoints = 0,
) {
  const ua = String(userAgent ?? "");
  const plat = String(platform ?? "");

  if (/iPhone|iPad|iPod/i.test(ua)) {
    return "ios";
  }

  if (/Mac/i.test(`${ua} ${plat}`) && Number(maxTouchPoints) > 1) {
    return "ios";
  }

  if (/Android/i.test(ua)) {
    return "android";
  }

  if (/CrOS/i.test(ua)) {
    return "chromeos";
  }

  if (/Windows/i.test(ua) || /Win/i.test(plat)) {
    return "windows";
  }

  if (/Mac OS X|Macintosh/i.test(ua) || /Mac/i.test(plat)) {
    return "macos";
  }

  if (/Linux/i.test(ua) || /Linux/i.test(plat)) {
    return "linux";
  }

  return "unknown";
}

export function getTtsInstallGuide(os) {
  return TTS_INSTALL_GUIDES[os] ?? TTS_INSTALL_GUIDES.unknown;
}

export function getSpeechBrowserAdvice(browserName) {
  if (browserName === "chrome" || browserName === "edge") {
    return "Chrome·Edge 최신 버전에서 가장 안정적으로 동작합니다.";
  }

  if (isOtherChromiumBrowser(browserName)) {
    return "웨일·브레이브 같은 브라우저는 음성 인식 서버 연결이나 기기 내 음성 인식 팩 다운로드가 제한될 수 있습니다. Chrome 또는 Edge에서 열어 주세요.";
  }

  if (browserName === "safari") {
    return "Safari는 브라우저 음성 인식이 제한될 수 있습니다. Chrome 또는 Edge에서 열면 더 안정적입니다.";
  }

  if (browserName === "firefox") {
    return "Firefox는 음성 인식을 지원하지 않습니다. Chrome 또는 Edge에서 열어 주세요.";
  }

  return "Chrome 또는 Edge 최신 버전에서 열면 더 안정적으로 동작합니다.";
}

export function getOnDevicePackLabel(status) {
  return PACK_LABELS[status] ?? PACK_LABELS.idle;
}

export function formatOfflineModelProgress(event) {
  if (!event || typeof event !== "object") {
    return "";
  }

  if (event.status === "progress" && typeof event.progress === "number") {
    const percent = Math.max(0, Math.min(100, Math.round(event.progress)));
    return `실험용 인식 모델을 내려받는 중입니다... ${percent}%`;
  }

  if (event.status === "ready") {
    return "실험용 인식 모델 준비가 끝났습니다.";
  }

  return "";
}
