import http from "node:http";
import { existsSync, createReadStream } from "node:fs";
import { extname, join, resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";

const rootDir = resolve("dist");
const host = "127.0.0.1";
const REQUIRED_UI_TIMEOUT_MS = 10000;
// Only used by isolated CI/local smoke runs when the host restricts Chromium.
const RESTRICTED_LAUNCH_ARGS = Object.freeze([
  "--no-sandbox",
  "--disable-setuid-sandbox",
  "--disable-dev-shm-usage",
  "--disable-gpu",
  "--single-process",
  "--no-zygote",
  "--disable-crash-reporter",
  "--disable-hang-monitor",
]);

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
};

function startStaticServer() {
  const server = http.createServer((request, response) => {
    const urlPath = request.url === "/" ? "/index.html" : request.url;
    const filePath = join(rootDir, urlPath);

    if (!existsSync(filePath)) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Not found");
      return;
    }

    response.writeHead(200, {
      "Content-Type":
        contentTypes[extname(filePath)] ?? "application/octet-stream",
    });
    createReadStream(filePath).pipe(response);
  });

  return new Promise((resolveServer) => {
    server.listen(0, host, () => {
      const address = server.address();
      resolveServer({
        server,
        port: typeof address === "object" && address ? address.port : 0,
      });
    });
  });
}

async function assertVisible(page, text) {
  await page.getByText(text, { exact: false }).waitFor({
    state: "visible",
    timeout: REQUIRED_UI_TIMEOUT_MS,
  });
}

async function assertHidden(page, text) {
  await page.getByText(text, { exact: false }).waitFor({
    state: "hidden",
    timeout: REQUIRED_UI_TIMEOUT_MS,
  });
}

function isRestrictedLaunchEnabled() {
  return (
    process.env.PLAYWRIGHT_RESTRICTED_ENV === "1" ||
    process.env.CI === "true"
  );
}

function getLaunchOptions(restricted = isRestrictedLaunchEnabled()) {
  return {
    headless: true,
    ...(restricted ? { args: RESTRICTED_LAUNCH_ARGS } : {}),
  };
}

function formatError(error) {
  return error instanceof Error ? error.stack ?? error.message : String(error);
}

function isLaunchRestrictionError(error) {
  return /Permission denied \(1100\)|bootstrap_check_in/i.test(formatError(error));
}

async function launchBrowser() {
  const restricted = isRestrictedLaunchEnabled();

  try {
    return await chromium.launch(getLaunchOptions(restricted));
  } catch (error) {
    if (restricted || !isLaunchRestrictionError(error)) {
      throw error;
    }

    console.warn(
      "playwright smoke: retrying Chromium with restricted-environment options after a host permission error",
    );
    return chromium.launch(getLaunchOptions(true));
  }
}

function collectPageDiagnostics(page) {
  const pageErrors = [];
  const requestFailures = [];
  const responseFailures = [];

  page.on("pageerror", (error) => {
    pageErrors.push(error);
  });
  page.on("requestfailed", (request) => {
    requestFailures.push({
      errorText: request.failure()?.errorText ?? "unknown request failure",
      url: request.url(),
    });
  });
  page.on("response", (response) => {
    if (response.status() >= 400) {
      responseFailures.push({
        status: response.status(),
        url: response.url(),
      });
    }
  });

  return { pageErrors, requestFailures, responseFailures };
}

function assertNoCriticalPageDiagnostics(diagnostics, baseUrl) {
  const localRequestFailures = diagnostics.requestFailures.filter(({ url }) =>
    url.startsWith(baseUrl),
  );
  const localResponseFailures = diagnostics.responseFailures.filter(({ url }) =>
    url.startsWith(baseUrl),
  );
  const messages = diagnostics.pageErrors.map(
    (error) => `pageerror: ${formatError(error)}`,
  );

  messages.push(
    ...localRequestFailures.map(
      ({ errorText, url }) => `requestfailed: ${errorText} (${url})`,
    ),
  );
  messages.push(
    ...localResponseFailures.map(
      ({ status, url }) => `response ${status}: ${url}`,
    ),
  );

  if (messages.length > 0) {
    throw new Error(`Critical browser diagnostics detected:\n${messages.join("\n")}`);
  }
}

async function waitForSmokeReady(page) {
  await Promise.all([
    page.getByText("AI 원어민 단어 퀴즈 쇼", { exact: false }).waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    }),
    page.getByRole("button", { name: "업데이트 내역" }).waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    }),
    page.getByRole("button", { name: "음성 문제 해결" }).waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    }),
    page.locator(".app-version").waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    }),
  ]);
}

async function assertNoHorizontalOverflow(page, width, height) {
  await page.setViewportSize({ width, height });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );

  if (overflow > 1) {
    throw new Error(`Horizontal overflow at ${width}px: ${overflow}px`);
  }
}

async function assertNoA11yViolations(page, label) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const violations = results.violations.filter(
    (violation) =>
      violation.impact === "critical" || violation.impact === "serious",
  );

  if (violations.length > 0) {
    const details = violations
      .map(
        (violation) =>
          `${violation.id}: ${violation.help} (${violation.nodes.length} node(s))`,
      )
      .join("\n");
    throw new Error(`Accessibility violations on ${label}:\n${details}`);
  }
}

async function run() {
  let browser;
  let context;
  let server;

  try {
    const startedServer = await startStaticServer();
    server = startedServer.server;
    const baseUrl = `http://${host}:${startedServer.port}`;
    browser = await launchBrowser();
    context = await browser.newContext();
    const page = await context.newPage();
    const diagnostics = collectPageDiagnostics(page);

    const response = await page.goto(baseUrl, {
      timeout: REQUIRED_UI_TIMEOUT_MS,
      waitUntil: "domcontentloaded",
    });
    if (!response || response.status() >= 400) {
      throw new Error(
        `Smoke page failed to load: ${response?.status() ?? "no response"}`,
      );
    }
    await waitForSmokeReady(page);
    assertNoCriticalPageDiagnostics(diagnostics, baseUrl);
    await assertNoA11yViolations(page, "home");

    const updateInfoButton = page.getByRole("button", { name: "업데이트 내역" });
    const currentVersion = (await page.locator(".app-version").textContent())?.trim();

    if (!currentVersion) {
      throw new Error("Missing current app version in the header.");
    }

    await assertVisible(page, "AI 원어민 단어 퀴즈 쇼");
    await updateInfoButton.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });

    const activityButtons = await page
      .locator('section[aria-labelledby="game-activity-label"] button')
      .allTextContents();
    const normalizedButtons = activityButtons.map((text) => text.trim());
    const expectedGameButtons = [
      "단어 짝 맞추기",
      "단어 낚시",
      "철자 완성 게임",
      "영어 단어 타자 게임",
      "우주 여행",
      "영단어 마블",
      "학급 빙고",
    ];

    if (
      JSON.stringify(normalizedButtons) !== JSON.stringify(expectedGameButtons)
    ) {
      throw new Error(
        `Game activity button order or labels are incorrect: ${JSON.stringify(normalizedButtons)}`,
      );
    }

    for (const viewport of [
      { width: 360, height: 800 },
      { width: 768, height: 900 },
      { width: 1280, height: 900 },
    ]) {
      await assertNoHorizontalOverflow(page, viewport.width, viewport.height);
    }

    await page.setViewportSize({ width: 1280, height: 900 });
    await assertVisible(
      page,
      "이 학습자료는 초등학교 3~6학년 영어 YBM(최) 교과서의 학습 자료입니다.",
    );
    if ((await page.locator("form.school-search-form").count()) !== 0) {
      throw new Error("Landing page must not show the school search form.");
    }
    const gradeSelect = page.getByLabel("학년");
    const unitSelect = page.getByLabel("단원");
    await gradeSelect.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    await unitSelect.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    const gradeOptions = await gradeSelect.locator("option").allTextContents();
    if (
      gradeOptions.length !== 4 ||
      !gradeOptions.includes("3학년") ||
      !gradeOptions.includes("6학년")
    ) {
      throw new Error("Landing page must show grade options 3 through 6.");
    }
    await assertNoA11yViolations(page, "home-curriculum-select");

    await updateInfoButton.focus();
    if (!(await updateInfoButton.evaluate((button) => document.activeElement === button))) {
      throw new Error("Keyboard focus did not reach the update history button.");
    }

    const updateDialogHeading = page.getByRole("heading", {
      name: "업데이트 기록",
      exact: true,
    });
    await updateInfoButton.click();
    await updateDialogHeading.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    const dialog = page.getByRole("dialog");
    await dialog.getByText(currentVersion, { exact: true }).waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    await dialog.getByText("v1.0.0", { exact: true }).waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });

    await page.keyboard.press("Escape");
    await updateDialogHeading.waitFor({
      state: "hidden",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    await updateInfoButton.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });

    await updateInfoButton.click();
    await updateDialogHeading.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    await page.locator(".update-modal-backdrop").click({ position: { x: 8, y: 8 } });
    await updateDialogHeading.waitFor({
      state: "hidden",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    await updateInfoButton.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });

    await updateInfoButton.click();
    await updateDialogHeading.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    await page.getByRole("button", { name: "닫기" }).click();
    await updateDialogHeading.waitFor({
      state: "hidden",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    await updateInfoButton.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });

    const speechHelpButton = page.getByRole("button", { name: "음성 문제 해결" });
    const speechHelpHeading = page.getByRole("heading", {
      name: "음성 문제 해결 (STT·TTS)",
      exact: true,
    });
    await speechHelpButton.click();
    await speechHelpHeading.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    const speechHelpDialog = page.getByRole("dialog");
    await speechHelpDialog
      .getByRole("heading", { name: "마이크 인식이 안 될 때", exact: true })
      .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
    await speechHelpDialog
      .getByRole("heading", {
        name: "소리가 안 나거나 한국어로 들릴 때",
        exact: true,
      })
      .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
    await assertNoA11yViolations(page, "speech-help-modal");

    await speechHelpDialog
      .getByRole("button", { name: "학습 다시 시작하기" })
      .click();
    await speechHelpHeading.waitFor({
      state: "hidden",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    await page.waitForFunction(
      () => Boolean(document.activeElement?.closest?.(".mode-card-student")),
      { timeout: REQUIRED_UI_TIMEOUT_MS },
    );

    await speechHelpButton.click();
    await speechHelpHeading.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    await page.keyboard.press("Escape");
    await speechHelpHeading.waitFor({
      state: "hidden",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    await speechHelpButton.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });

    if ((await page.getByText("교실 공유 저장", { exact: true }).count()) !== 0) {
      throw new Error("Landing page must not show the '교실 공유 저장' badge.");
    }
    if (
      (await page
        .getByRole("heading", { name: "교과 학습 자료 관리", exact: true })
        .count()) !== 0
    ) {
      throw new Error("Landing page must not show the teacher mode card.");
    }

    const adminEntryPassword = process.env.ADMIN_ENTRY_PASSWORD ?? "";
    const ttsBadge = page.getByText("TTS 듣기 퀴즈", { exact: true });
    const sttBadge = page.getByText("STT 말하기 연습", { exact: true });
    const adminPasswordDialog = page.getByRole("dialog", {
      name: "관리자 모드 비밀번호",
    });
    const teacherView = page.locator(
      '.view-content[aria-label="학습 자료 관리 화면"]',
    );

    await ttsBadge.click();
    await page.waitForTimeout(150);

    if ((await page.locator('.view-content[data-view="home"]').count()) !== 1) {
      throw new Error("Single click on a hero badge must not open the admin page.");
    }
    if ((await adminPasswordDialog.count()) !== 0) {
      throw new Error("Single click on a hero badge must not open the admin password dialog.");
    }

    await ttsBadge.dblclick();
    await adminPasswordDialog.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });
    if ((await page.locator('.view-content[data-view="home"]').count()) !== 1) {
      throw new Error("Double-clicking a hero badge must ask for the admin password before entering.");
    }
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("type") === "password",
    );
    await assertNoA11yViolations(page, "admin-password-dialog");

    const passwordInput = adminPasswordDialog.getByLabel("비밀번호", { exact: true });
    const submitPasswordButton = adminPasswordDialog.getByRole("button", {
      name: "관리자 모드 들어가기",
    });

    await submitPasswordButton.click();
    await adminPasswordDialog.getByRole("alert").waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });

    await passwordInput.fill("wrong-password");
    await submitPasswordButton.click();
    await adminPasswordDialog
      .getByText("비밀번호가 올바르지 않습니다", { exact: false })
      .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
    if ((await page.locator('.view-content[data-view="home"]').count()) !== 1) {
      throw new Error("Wrong admin password must not open the admin page.");
    }
    if ((await passwordInput.inputValue()) !== "") {
      throw new Error("Wrong admin password input must be cleared.");
    }
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("type") === "password",
    );

    await page.keyboard.press("Escape");
    await adminPasswordDialog.waitFor({
      state: "hidden",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });

    await sttBadge.dblclick();
    await adminPasswordDialog.waitFor({
      state: "visible",
      timeout: REQUIRED_UI_TIMEOUT_MS,
    });

    // 비밀번호 원문은 저장소에 두지 않으므로, 성공 경로는 환경 변수가 있을 때만 확인한다.
    if (adminEntryPassword) {
      await adminPasswordDialog
        .getByLabel("비밀번호", { exact: true })
        .fill(adminEntryPassword);
      await adminPasswordDialog
        .getByRole("button", { name: "관리자 모드 들어가기" })
        .click();
      await adminPasswordDialog.waitFor({
        state: "hidden",
        timeout: REQUIRED_UI_TIMEOUT_MS,
      });
      await assertVisible(page, "학습 자료 관리");
      await assertHidden(page, "브라우저 안내");
      await teacherView.waitFor({
        state: "visible",
        timeout: REQUIRED_UI_TIMEOUT_MS,
      });
      await page.waitForFunction(
        () =>
          document.activeElement?.getAttribute("aria-label") ===
          "학습 자료 관리 화면",
      );
      await assertNoHorizontalOverflow(page, 360, 800);
      assertNoCriticalPageDiagnostics(diagnostics, baseUrl);
      await assertNoA11yViolations(page, "teacher-workspace");

      await page.getByRole("button", { name: "홈으로" }).click();
      await page.locator('.view-content[data-view="home"]').waitFor({
        state: "visible",
        timeout: REQUIRED_UI_TIMEOUT_MS,
      });

      await ttsBadge.dblclick();
      await adminPasswordDialog.waitFor({
        state: "visible",
        timeout: REQUIRED_UI_TIMEOUT_MS,
      });
      if ((await teacherView.count()) !== 0) {
        throw new Error("Returning home must require the admin password again.");
      }
    } else {
      console.log(
        "playwright smoke: admin password success path skipped (set ADMIN_ENTRY_PASSWORD to verify).",
      );
    }

    console.log("playwright smoke: ok");
  } finally {
    await context?.close();
    await browser?.close();
    if (server?.listening) {
      await new Promise((resolveClose) => server.close(resolveClose));
    }
  }
}

run().catch((error) => {
  console.error("playwright smoke: failed");
  console.error(error);
  process.exitCode = 1;
});
