const OTHER_CHROMIUM_BROWSERS = new Set([
  "brave",
  "whale",
  "opera",
  "vivaldi",
  "samsung",
]);

export function detectBrowserName(userAgent, options = {}) {
  if (options.isBrave) {
    return "brave";
  }

  const ua = String(userAgent ?? "");

  if (/Whale\//.test(ua)) {
    return "whale";
  }

  if (/OPR\//.test(ua) || /Opera/.test(ua)) {
    return "opera";
  }

  if (/Vivaldi\//.test(ua)) {
    return "vivaldi";
  }

  if (/SamsungBrowser\//.test(ua)) {
    return "samsung";
  }

  if (/Edg\//.test(ua) || /EdgiOS\//.test(ua)) {
    return "edge";
  }

  if (/Chrome\//.test(ua) || /CriOS\//.test(ua)) {
    return "chrome";
  }

  if (/Safari\//.test(ua) && !/Chrome\//.test(ua) && !/CriOS\//.test(ua)) {
    return "safari";
  }

  if (/Firefox\//.test(ua) || /FxiOS\//.test(ua)) {
    return "firefox";
  }

  return "unknown";
}

export function isOtherChromiumBrowser(browserName) {
  return OTHER_CHROMIUM_BROWSERS.has(browserName);
}
