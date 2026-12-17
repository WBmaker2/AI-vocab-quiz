export function getPackMessage(status) {
  switch (status) {
    case "idle":
      return "아래 버튼을 누르면 기기 내 음성 인식 팩이 준비되어 있는지 확인하고, 필요하면 내려받습니다.";
    case "checking":
      return "기기 내 음성 인식 팩 상태를 확인하고 있습니다...";
    case "available":
      return "영어 음성 인식 팩이 이미 준비되어 있습니다. 인터넷 연결이 불안정할 때도 말하기 연습을 이어갈 수 있습니다.";
    case "downloadable":
      return "영어 음성 인식 팩을 아직 내려받지 않았습니다. 아래 버튼을 눌러 한 번만 내려받아 주세요.";
    case "downloading":
      return "영어 음성 인식 팩을 내려받고 있습니다. 조금만 기다려 주세요...";
    case "installed":
      return "영어 음성 인식 팩을 다 받았습니다. 이제 인터넷 연결이 불안정해도 기기 안에서 말하기 인식을 이어갈 수 있습니다.";
    case "unavailable":
      return "이 브라우저 또는 기기에서는 기기 내 음성 인식을 사용할 수 없습니다. Chrome·Edge를 최신 버전으로 업데이트하거나 아래 실험용 모델을 사용해 보세요.";
    case "unsupported":
      return "이 브라우저는 영어 음성 인식 팩 다운로드를 지원하지 않습니다. Chrome 또는 Edge 최신 버전에서 열어 주세요.";
    case "failed":
      return "영어 음성 인식 팩을 내려받지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.";
    default:
      return "";
  }
}

export function getPackSummary(status) {
  switch (status) {
    case "checking":
      return "상태를 확인하고 있습니다";
    case "available":
    case "installed":
      return "인터넷이 불안정해도 말하기 인식 가능";
    case "downloadable":
      return "한 번만 내려받으면 됩니다";
    case "downloading":
      return "내려받는 중입니다";
    case "unavailable":
      return "Chrome·Edge 최신 버전 확인";
    case "unsupported":
      return "Chrome·Edge 최신 버전 필요";
    case "failed":
      return "다시 시도해 주세요";
    default:
      return "버튼을 눌러 확인하고 내려받기";
  }
}

export function getPackTone(status) {
  if (status === "available" || status === "installed") {
    return "success";
  }

  if (status === "unavailable" || status === "unsupported" || status === "failed") {
    return "warning";
  }

  return "info";
}

export function getPackStatusClass(status) {
  if (status === "available" || status === "installed") {
    return "is-ok";
  }

  if (
    status === "unavailable"
    || status === "unsupported"
    || status === "failed"
    || status === "downloadable"
  ) {
    return "is-warn";
  }

  return "";
}

export function getPackButtonLabel(status) {
  if (status === "checking") {
    return "음성 인식 팩 확인 중...";
  }

  if (status === "downloading") {
    return "영어 음성 인식 팩 내려받는 중...";
  }

  if (status === "available" || status === "installed") {
    return "영어 음성 인식 팩 준비 완료";
  }

  if (status === "unsupported") {
    return "이 브라우저에서는 지원하지 않음";
  }

  if (status === "unavailable" || status === "failed") {
    return "영어 음성 인식 팩 다시 확인";
  }

  return "영어 음성 인식 팩 다운로드";
}
