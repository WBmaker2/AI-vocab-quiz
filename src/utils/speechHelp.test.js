import test from "node:test";
import assert from "node:assert/strict";
import {
  CHROME_DOWNLOAD_URL,
  EDGE_DOWNLOAD_URL,
  detectOperatingSystem,
  formatOfflineModelProgress,
  getBrowserDisplayName,
  getOnDevicePackLabel,
  getSpeechBrowserAdvice,
  getTtsInstallGuide,
} from "./speechHelp.js";

test("exposes official Chrome and Edge download links", () => {
  assert.match(CHROME_DOWNLOAD_URL, /^https:\/\/www\.google\.com\/chrome\/$/);
  assert.match(EDGE_DOWNLOAD_URL, /^https:\/\/www\.microsoft\.com\/edge$/);
});

test("detects operating systems from user agent and platform", () => {
  assert.equal(
    detectOperatingSystem(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/149.0.0.0 Safari/537.36",
      "Win32",
    ),
    "windows",
  );
  assert.equal(
    detectOperatingSystem(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/149.0.0.0 Safari/537.36",
      "MacIntel",
    ),
    "macos",
  );
  assert.equal(
    detectOperatingSystem(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1",
      "MacIntel",
      5,
    ),
    "ios",
  );
  assert.equal(
    detectOperatingSystem(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
      "iPhone",
    ),
    "ios",
  );
  assert.equal(
    detectOperatingSystem(
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/149.0.0.0 Mobile Safari/537.36",
      "Linux armv8l",
    ),
    "android",
  );
  assert.equal(
    detectOperatingSystem(
      "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 Chrome/149.0.0.0 Safari/537.36",
      "Linux x86_64",
    ),
    "chromeos",
  );
  assert.equal(
    detectOperatingSystem(
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/149.0.0.0 Safari/537.36",
      "Linux x86_64",
    ),
    "linux",
  );
  assert.equal(detectOperatingSystem("", ""), "unknown");
});

test("returns OS-specific English voice install steps", () => {
  const windows = getTtsInstallGuide("windows");
  assert.match(windows.label, /Windows/);
  assert.ok(windows.steps.some((step) => /English/.test(step)));
  assert.ok(windows.steps.some((step) => /음성/.test(step)));

  const macos = getTtsInstallGuide("macos");
  assert.match(macos.label, /Mac/);
  assert.ok(macos.steps.some((step) => /시스템 설정/.test(step)));
  assert.ok(macos.steps.some((step) => /음성/.test(step)));

  const unknown = getTtsInstallGuide("unknown");
  assert.ok(unknown.steps.length > 0);

  for (const os of ["chromeos", "android", "ios", "linux"]) {
    assert.ok(getTtsInstallGuide(os).steps.length > 0, `${os} guide missing`);
  }
});

test("gives browser-specific speech advice", () => {
  assert.match(getSpeechBrowserAdvice("chrome"), /Chrome·Edge/);
  assert.match(getSpeechBrowserAdvice("edge"), /Chrome·Edge/);
  assert.match(getSpeechBrowserAdvice("brave"), /Chrome 또는 Edge/);
  assert.match(getSpeechBrowserAdvice("safari"), /Chrome 또는 Edge/);
  assert.match(getSpeechBrowserAdvice("firefox"), /지원하지 않/);
  assert.match(getSpeechBrowserAdvice("unknown"), /Chrome 또는 Edge/);
});

test("maps browser names and on-device pack labels for display", () => {
  assert.equal(getBrowserDisplayName("chrome"), "Google Chrome");
  assert.equal(getBrowserDisplayName("whale"), "네이버 웨일");
  assert.equal(getBrowserDisplayName("mystery"), "알 수 없는 브라우저");

  assert.equal(getOnDevicePackLabel("available"), "준비됨");
  assert.equal(getOnDevicePackLabel("installed"), "준비됨");
  assert.equal(getOnDevicePackLabel("downloadable"), "다운로드 필요");
  assert.equal(getOnDevicePackLabel("unsupported"), "지원하지 않음");
  assert.equal(getOnDevicePackLabel("unknown-status"), "확인 필요");
});

test("formats offline model download progress for the help modal", () => {
  assert.equal(
    formatOfflineModelProgress({ status: "progress", progress: 42.6 }),
    "실험용 인식 모델을 내려받는 중입니다... 43%",
  );
  assert.equal(
    formatOfflineModelProgress({ status: "progress", progress: 140 }),
    "실험용 인식 모델을 내려받는 중입니다... 100%",
  );
  assert.equal(
    formatOfflineModelProgress({ status: "ready" }),
    "실험용 인식 모델 준비가 끝났습니다.",
  );
  assert.equal(formatOfflineModelProgress({ status: "initiate" }), "");
  assert.equal(formatOfflineModelProgress(null), "");
});
