import { chromium } from "playwright";
import { createServer } from "vite";

const REQUIRED_UI_TIMEOUT_MS = 10000;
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

function getLaunchOptions() {
  const restricted =
    process.env.PLAYWRIGHT_RESTRICTED_ENV === "1" ||
    process.env.CI === "true";

  return {
    headless: true,
    ...(restricted ? { args: RESTRICTED_LAUNCH_ARGS } : {}),
  };
}

function formatError(error) {
  return error instanceof Error ? error.stack ?? error.message : String(error);
}

function isIgnorableConsoleError(text) {
  return /favicon\.ico|Failed to load resource/i.test(text);
}

async function runCase(baseUrl, { name, activity, action, allowDiagnostics = false }) {
  const browser = await chromium.launch(getLaunchOptions());
  const page = await browser.newPage();
  const diagnostics = [];

  page.on("pageerror", (error) => {
    diagnostics.push(`pageerror: ${formatError(error)}`);
  });
  page.on("console", (message) => {
    if (message.type() !== "error") {
      return;
    }

    const text = message.text();
    if (!isIgnorableConsoleError(text)) {
      diagnostics.push(`console: ${text}`);
    }
  });

  try {
    await page.goto(`${baseUrl}/tests/game-smoke.html?activity=${activity}`, {
      timeout: REQUIRED_UI_TIMEOUT_MS,
      waitUntil: "domcontentloaded",
    });
    await action(page);

    if (!allowDiagnostics && diagnostics.length > 0) {
      throw new Error(`Critical browser diagnostics detected:\n${diagnostics.join("\n")}`);
    }

    console.log(`activity component smoke: ${name}: ok`);
  } catch (error) {
    const diagnosticText =
      diagnostics.length > 0 ? `\n${diagnostics.join("\n")}` : "";
    throw new Error(`${formatError(error)}${diagnosticText}`);
  } finally {
    await page.close().catch(() => {});
    await browser.close().catch(() => {});
  }
}

async function run() {
  const server = await createServer({
    server: {
      host: "127.0.0.1",
      port: 0,
    },
    logLevel: "silent",
  });
  try {
    await server.listen();
    const address = server.httpServer.address();
    const port = typeof address === "object" && address ? address.port : 0;

    if (!port) {
      throw new Error("Could not determine the Vite dev server port.");
    }

    const baseUrl = `http://127.0.0.1:${port}`;
    const failures = [];

    const cases = [
      {
        name: "marble",
        activity: "marble",
        action: async (page) => {
          await page.emulateMedia({ reducedMotion: "reduce" });
          await page
            .getByRole("heading", { name: "어떤 단원으로 게임을 할까요?" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          const unitOne = page.getByRole("checkbox", { name: /1단원/ });
          await unitOne.waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          if (!(await unitOne.isChecked())) {
            throw new Error("Expected the initial unit to be preselected.");
          }

          await page.getByRole("checkbox", { name: /2단원/ }).check();
          await page
            .getByRole("button", { name: "2개 단원으로 게임 준비하기" })
            .click();
          await page
            .getByRole("heading", { name: "누가 함께할까요?" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });

          for (const roundLabel of ["8라운드", "12라운드", "16라운드", "20라운드"]) {
            await page
              .getByRole("button", { name: roundLabel, exact: true })
              .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          }

          await page.getByLabel("학생 1 이름").fill("민지");
          await page.getByLabel("학생 2 이름").fill("지우");
          const playerCards = page.locator(".marble-player-setup-card");
          await playerCards
            .nth(0)
            .getByRole("button", { name: "여우 말, 고르기" })
            .click();
          await playerCards
            .nth(1)
            .getByRole("button", { name: "판다 말, 고르기" })
            .click();

          const startButton = page.getByRole("button", { name: "게임 시작" });

          if (await startButton.isDisabled()) {
            throw new Error("Game start should be enabled after every player picks a token.");
          }

          await startButton.click();
          await page
            .getByRole("group", { name: "영단어 마블 게임판" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });

          const spaceCount = await page.locator(".marble-space").count();

          if (spaceCount !== 24) {
            throw new Error(`Expected 24 board spaces, found ${spaceCount}.`);
          }

          const waitForEnabledDie = () =>
            page.waitForFunction(
              () => {
                const button = document.querySelector(".marble-die-button");
                return Boolean(button && !button.disabled);
              },
              null,
              { timeout: REQUIRED_UI_TIMEOUT_MS },
            );
          const waitForDialogPhase = (expectedPhases) =>
            page.waitForFunction(
              (phases) => {
                const dialog = document.querySelector(".marble-dialog");
                return Boolean(
                  dialog &&
                    dialog.getAttribute("data-phase") &&
                    phases.includes(dialog.getAttribute("data-phase")),
                );
              },
              expectedPhases,
              { timeout: REQUIRED_UI_TIMEOUT_MS },
            );

          await waitForEnabledDie();
          const turnAnnouncementPattern = "^Student (one|two|three|four)'s turn\\.$";
          const countTurnAnnouncements = () =>
            page.evaluate(
              (pattern) =>
                (window.__marbleSpoken ?? []).filter((text) =>
                  new RegExp(pattern).test(text),
                ).length,
              turnAnnouncementPattern,
            );

          await page.waitForFunction(
            (pattern) =>
              (window.__marbleSpoken ?? []).some((text) =>
                new RegExp(pattern).test(text),
              ),
            turnAnnouncementPattern,
            { timeout: REQUIRED_UI_TIMEOUT_MS },
          );

          await page.getByRole("button", { name: "나가기", exact: true }).click();
          await page
            .getByRole("heading", { name: "게임을 나갈까요?" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await page.getByRole("button", { name: "계속하기" }).click();
          await page
            .getByRole("heading", { name: "게임을 나갈까요?" })
            .waitFor({ state: "hidden", timeout: REQUIRED_UI_TIMEOUT_MS });

          let sawChoice = false;
          let sawReading = false;
          let sawPurchase = false;
          let sawEnglishPromptAutoSpeech = false;
          let sawChoiceAutoSpeech = false;
          let sawFeedbackAutoSpeech = false;
          let turnAnnouncements = await countTurnAnnouncements();

          for (
            let turn = 0;
            turn < 14 &&
            (!sawReading ||
              !sawPurchase ||
              !sawEnglishPromptAutoSpeech ||
              !sawChoiceAutoSpeech ||
              !sawFeedbackAutoSpeech);
            turn += 1
          ) {
            await waitForEnabledDie();
            await page.locator(".marble-die-button").click();
            await page
              .locator(".marble-dialog")
              .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
            await waitForDialogPhase(["question", "feedback", "purchase"]);

            const dialog = page.locator(".marble-dialog");
            const phase = await dialog.getAttribute("data-phase");

            if (phase === "question") {
              const questionType = await dialog
                .locator("[data-question-type]")
                .first()
                .getAttribute("data-question-type");

              if (questionType === "reading") {
                if ((await page.getByRole("button", { name: /마이크/ }).count()) > 0) {
                  throw new Error("Reading questions must not use microphone or speech recognition controls.");
                }

                const promptText = (
                  await dialog.locator(".marble-prompt-text").innerText()
                ).trim();

                if (!sawReading) {
                  const spokenBeforeConfirm = await page.evaluate(
                    () => (window.__marbleSpoken ?? []).length,
                  );

                  await page.getByRole("button", { name: "정답 확인" }).click();
                  await page
                    .getByRole("button", { name: "정답", exact: true })
                    .waitFor({
                      state: "visible",
                      timeout: REQUIRED_UI_TIMEOUT_MS,
                    });
                  await page.waitForFunction(
                    () => {
                      const buttons = [
                        ...document.querySelectorAll(".marble-judge-actions button"),
                      ];
                      return (
                        buttons.length === 2 &&
                        buttons.every((button) => !button.disabled)
                      );
                    },
                    null,
                    { timeout: REQUIRED_UI_TIMEOUT_MS },
                  );
                  const spokenTexts = await page.evaluate(
                    () => window.__marbleSpoken ?? [],
                  );

                  if (
                    !spokenTexts.includes(promptText) ||
                    spokenTexts.length <= spokenBeforeConfirm
                  ) {
                    throw new Error(
                      `Expected TTS to read "${promptText}" after confirmation, got ${JSON.stringify(spokenTexts)}.`,
                    );
                  }

                  if (
                    (await page.getByRole("button", { name: /다시 듣기/ }).count()) !== 1
                  ) {
                    throw new Error("Expected a replay button on the reading judge panel.");
                  }

                  sawReading = true;
                }

                await page.getByRole("button", { name: "정답", exact: true }).click();
              } else {
                sawChoice = true;
                const optionCount = await dialog.locator(".marble-choice-button").count();

                if (optionCount !== 4) {
                  throw new Error(`Expected 4 choice options, found ${optionCount}.`);
                }

                if (questionType === "en-to-ko" && !sawEnglishPromptAutoSpeech) {
                  const promptText = (
                    await dialog.locator(".marble-prompt-text").innerText()
                  ).trim();
                  await page.waitForFunction(
                    (text) => (window.__marbleSpoken ?? []).includes(text),
                    promptText,
                    { timeout: REQUIRED_UI_TIMEOUT_MS },
                  );
                  sawEnglishPromptAutoSpeech = true;
                }

                if (questionType === "ko-to-en" && !sawChoiceAutoSpeech) {
                  const chosenText = (
                    await dialog.locator(".marble-choice-text").first().innerText()
                  ).trim();
                  const spokenBeforeChoice = await page.evaluate(
                    () => (window.__marbleSpoken ?? []).length,
                  );
                  await dialog.locator(".marble-choice-button").first().click();
                  await page.waitForFunction(
                    ({ text, before }) =>
                      (window.__marbleSpoken ?? []).slice(before).includes(text),
                    { text: chosenText, before: spokenBeforeChoice },
                    { timeout: REQUIRED_UI_TIMEOUT_MS },
                  );
                  sawChoiceAutoSpeech = true;
                } else {
                  await dialog.locator(".marble-choice-button").first().click();
                }
              }

              await waitForDialogPhase(["feedback", "purchase"]);
            }

            const currentPhase = await dialog.getAttribute("data-phase");

            if (currentPhase === "purchase") {
              if (!sawPurchase) {
                await page
                  .getByRole("button", { name: /이 땅 구매하기/ })
                  .click();
                sawPurchase = true;
              } else {
                await page.getByRole("button", { name: "건너뛰기" }).click();
              }

              await waitForDialogPhase(["feedback"]);
            }

            if (!sawFeedbackAutoSpeech) {
              const expectedSpeech = await page.evaluate(() => {
                const card = document.querySelector(".marble-review-card");
                if (!card) {
                  return "";
                }
                const strong = card.querySelector(".marble-review-answer strong");
                return (
                  strong
                    ? strong.textContent
                    : card.querySelector(".marble-review-answer")?.textContent ?? ""
                ).trim();
              });

              if (!expectedSpeech) {
                throw new Error("Expected a review card in the feedback dialog.");
              }

              await page.waitForFunction(
                (text) => (window.__marbleSpoken ?? []).includes(text),
                expectedSpeech,
                { timeout: REQUIRED_UI_TIMEOUT_MS },
              );
              sawFeedbackAutoSpeech = true;
            }

            await page
              .getByRole("button", { name: /다음 차례|결과 보기/ })
              .click();
            await page
              .locator(".marble-dialog")
              .waitFor({ state: "hidden", timeout: REQUIRED_UI_TIMEOUT_MS });
            await page.waitForFunction(
              ({ pattern, before }) =>
                (window.__marbleSpoken ?? []).filter((text) =>
                  new RegExp(pattern).test(text),
                ).length > before,
              { pattern: turnAnnouncementPattern, before: turnAnnouncements },
              { timeout: REQUIRED_UI_TIMEOUT_MS },
            );
            turnAnnouncements = await countTurnAnnouncements();
          }

          if (!sawChoice) {
            throw new Error("Expected at least one 4-choice question during the marble smoke run.");
          }

          if (!sawReading) {
            throw new Error("Expected a reading question during the marble smoke run.");
          }

          if (!sawPurchase) {
            throw new Error("Expected at least one property purchase during the marble smoke run.");
          }

          if (!sawEnglishPromptAutoSpeech) {
            throw new Error("Expected the English prompt to be read automatically.");
          }

          if (!sawChoiceAutoSpeech) {
            throw new Error("Expected the chosen English answer button to be read automatically.");
          }

          if (!sawFeedbackAutoSpeech) {
            throw new Error("Expected the feedback English expression to be read automatically.");
          }

          await waitForEnabledDie();
        },
      },
      {
        name: "marble-result",
        activity: "marble-result",
        action: async (page) => {
          await page
            .getByRole("heading", { name: /영단어 마블 우승!/ })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await page
            .getByText("민지 학생이 총자산 1위를 차지했어요!", { exact: false })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await page
            .getByRole("heading", { name: "최종 순위" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await page
            .getByText("$11,500", { exact: true })
            .first()
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await page
            .getByRole("heading", { name: /이번 게임 복습/ })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });

          const replayButtons = page.getByRole("button", { name: /다시 듣기/ });

          if ((await replayButtons.count()) !== 2) {
            throw new Error(
              `Expected 2 missed-question replay buttons, found ${await replayButtons.count()}.`,
            );
          }

          await replayButtons.first().click();
          await page.waitForFunction(
            () => (window.__marbleSpoken ?? []).length === 1,
            null,
            { timeout: REQUIRED_UI_TIMEOUT_MS },
          );
          const spoken = await page.evaluate(() => window.__marbleSpoken);

          if (spoken[0] !== "apple") {
            throw new Error(`Expected missed word replay to speak "apple", got "${spoken[0]}".`);
          }

          await page
            .getByRole("button", { name: "같은 단원으로 다시 하기" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
        },
      },
      {
        name: "space-voyage",
        activity: "space-voyage",
        action: async (page) => {
          await page.emulateMedia({ reducedMotion: "reduce" });
          await page
            .getByRole("heading", { name: "어떤 단원의 단어를 싣고 떠날까요?" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          const unitOne = page.getByRole("checkbox", { name: /1단원/ });
          await unitOne.waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          if (!(await unitOne.isChecked())) {
            throw new Error("Expected the initial unit to be preselected.");
          }

          await page.getByRole("checkbox", { name: /2단원/ }).check();
          await page
            .getByRole("button", { name: "2개 단원으로 항로 준비하기" })
            .click();
          await page
            .getByRole("heading", { name: "여정 길이를 고르고 출항해요" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          const shortCourse = page.getByRole("button", { name: /8개 단어/ });
          await shortCourse.click();

          if ((await shortCourse.getAttribute("aria-pressed")) !== "true") {
            throw new Error("Expected the 8-word course to be selected.");
          }

          await page.getByRole("button", { name: "우주 여행 출발" }).click();
          await page.locator(".space-target-prompt").waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.waitForFunction(
            () => Boolean(window.__spaceScene && window.__spaceScene.waveSerial > 0),
            null,
            { timeout: REQUIRED_UI_TIMEOUT_MS },
          );
          await page.evaluate(() => {
            window.__spaceClock.timeScale = 0.25;
          });

          await page
            .getByRole("button", { name: "우주선 위로 이동" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await page
            .getByRole("button", { name: "우주선 아래로 이동" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });

          const startLane = await page.evaluate(
            () => window.__spaceScene.ship.targetLane,
          );
          const expectedLane = startLane > 0 ? startLane - 1 : startLane + 1;
          await page.keyboard.press(startLane > 0 ? "ArrowUp" : "ArrowDown");
          await page.waitForFunction(
            (lane) => window.__spaceScene.ship.targetLane === lane,
            expectedLane,
            { timeout: REQUIRED_UI_TIMEOUT_MS },
          );

          await page.keyboard.press("Escape");
          await page
            .getByRole("heading", { name: "잠시 항해를 멈췄어요" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await page.getByRole("button", { name: "계속 항해하기" }).click();
          await page
            .getByRole("heading", { name: "잠시 항해를 멈췄어요" })
            .waitFor({ state: "hidden", timeout: REQUIRED_UI_TIMEOUT_MS });

          await page.getByRole("button", { name: "소리 끄기" }).click();
          await page
            .getByRole("button", { name: "소리 켜기" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await page.getByRole("button", { name: "소리 켜기" }).click();
          await page
            .getByRole("button", { name: "소리 끄기" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });

          await page.evaluate(() => {
            window.__spaceClock.timeScale = 6;
          });

          const deadline = Date.now() + 60000;
          let finished = false;

          while (Date.now() < deadline) {
            const state = await page.evaluate(() => {
              if (document.querySelector(".space-result-hero")) {
                return { done: true };
              }

              const scene = window.__spaceScene;

              if (!scene) {
                return { done: false };
              }

              const correctPod = scene.objects.find(
                (object) => object.kind === "pod" && object.correct && !object.resolved,
              );

              return {
                done: false,
                lane: scene.ship.targetLane,
                targetLane: correctPod ? correctPod.lane : null,
              };
            });

            if (state.done) {
              finished = true;
              break;
            }

            if (
              state.targetLane !== null &&
              state.targetLane !== undefined &&
              state.targetLane !== state.lane
            ) {
              await page.keyboard.press(
                state.targetLane < state.lane ? "ArrowUp" : "ArrowDown",
              );
            }

            await page.waitForTimeout(55);
          }

          if (!finished) {
            throw new Error("Timed out steering through the space voyage.");
          }

          await page
            .getByRole("heading", { name: /우주 여행 성공/ })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          const reviewCount = await page.locator(".space-review-item").count();

          if (reviewCount !== 8) {
            throw new Error(`Expected 8 review words, found ${reviewCount}.`);
          }

          const firstTryCount = await page
            .locator(".space-review-item.is-first-try")
            .count();

          if (firstTryCount !== 8) {
            throw new Error(
              `Expected all 8 words to be solved on the first try, found ${firstTryCount}.`,
            );
          }

          await page.getByRole("button", { name: "같은 단원으로 다시 여행" }).click();
          await page.locator(".space-target-prompt").waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          if ((await page.locator(".space-result-hero").count()) !== 0) {
            throw new Error("Replaying the voyage should return to the cockpit.");
          }
        },
      },
      {
        name: "space-visibility",
        activity: "space-visibility",
        action: async (page) => {
          await page
            .getByRole("heading", { name: "학생 활동 시작" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          const labels = (
            await page
              .locator('section[aria-labelledby="game-activity-label"] button')
              .allTextContents()
          ).map((text) => text.trim());

          if (
            JSON.stringify(labels) !==
            JSON.stringify([
              "단어 짝 맞추기",
              "단어 낚시",
              "철자 완성 게임",
              "영어 단어 타자 게임",
              "영단어 마블",
              "학급 빙고",
            ])
          ) {
            throw new Error(
              `Hidden game buttons should be omitted from the student home: ${JSON.stringify(labels)}`,
            );
          }

          if ((await page.getByRole("button", { name: "우주 여행" }).count()) !== 0) {
            throw new Error("Word Space Voyage button must be hidden when the setting is off.");
          }
        },
      },
      {
        name: "game-settings",
        activity: "game-settings",
        action: async (page) => {
          await page
            .getByRole("heading", { name: "학생 게임 버튼 설정" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          const cards = page.locator(".teacher-game-card");

          if ((await cards.count()) !== 4) {
            throw new Error("Expected game visibility cards for all 4 grades.");
          }

          const spaceToggle = page.getByRole("checkbox", {
            name: "3학년 영단어 우주 여행 버튼 보여주기",
          });
          const marbleToggle = page.getByRole("checkbox", {
            name: "3학년 영단어 마블 버튼 보여주기",
          });

          if (!(await spaceToggle.isChecked()) || !(await marbleToggle.isChecked())) {
            throw new Error("Both game buttons should be visible by default.");
          }

          await spaceToggle.click();

          if (await spaceToggle.isChecked()) {
            throw new Error("The game visibility toggle should turn off.");
          }

          const gradeThreeCard = cards.filter({ hasText: "3학년 학생 화면" });
          await gradeThreeCard
            .getByText("저장 필요", { exact: true })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          const saveButton = gradeThreeCard.getByRole("button", {
            name: "3학년 설정 저장",
          });

          if (await saveButton.isDisabled()) {
            throw new Error("Save button should be enabled for a changed grade.");
          }

          await saveButton.click();
          await page
            .getByText("3학년 게임 버튼 설정을 저장했습니다.")
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await gradeThreeCard
            .getByText("저장됨", { exact: true })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          const previewText = (
            await gradeThreeCard.locator(".teacher-game-preview-pills").innerText()
          ).trim();

          if (
            previewText.includes("우주 여행") ||
            !previewText.includes("영단어 마블")
          ) {
            throw new Error(`Unexpected game preview after saving: ${previewText}`);
          }

          const savedButton = gradeThreeCard.getByRole("button", { name: "저장 완료" });

          if (!(await savedButton.isDisabled())) {
            throw new Error("Save button should disable after saving.");
          }

          if (
            !(await page
              .getByRole("checkbox", { name: "4학년 영단어 우주 여행 버튼 보여주기" })
              .isChecked())
          ) {
            throw new Error("Saving one grade must not change another grade.");
          }
        },
      },
      {
        name: "marble-reading-fallback",
        activity: "marble-reading",
        action: async (page) => {
          await page
            .getByRole("heading", { name: "문장을 소리 내어 읽어 보세요" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await page.getByText("I like apples.", { exact: true }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          if ((await page.getByRole("button", { name: /마이크/ }).count()) > 0) {
            throw new Error("Reading question fallback must not ask for a microphone.");
          }

          await page.getByRole("button", { name: "정답 확인" }).click();
          await page
            .getByText("소리를 재생하지 못했어요", { exact: false })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await page.waitForFunction(
            () => {
              const buttons = [
                ...document.querySelectorAll(".marble-judge-actions button"),
              ];
              return (
                buttons.length === 2 &&
                buttons.every((button) => !button.disabled)
              );
            },
            null,
            { timeout: REQUIRED_UI_TIMEOUT_MS },
          );
          const spoken = await page.evaluate(() => window.__marbleSpoken ?? []);

          if (!spoken.includes("I like apples.")) {
            throw new Error(
              `Expected a TTS attempt for the reading text, got ${JSON.stringify(spoken)}.`,
            );
          }

          await page.getByRole("button", { name: "오답", exact: true }).click();
          await page.waitForFunction(
            () => window.__marbleJudged === false,
            null,
            { timeout: REQUIRED_UI_TIMEOUT_MS },
          );
        },
      },
      {
        name: "marble-rent",
        activity: "marble-rent",
        action: async (page) => {
          await page
            .getByRole("heading", { name: "영어 단어의 뜻을 고르세요" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          const ownerBanner = page.locator(".marble-owner-banner");

          await ownerBanner.waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          if (
            !(await ownerBanner.innerText()).includes("지우의 땅") ||
            !(await ownerBanner.innerText()).includes("Cloud Castle")
          ) {
            throw new Error("Expected the rent question to show the land owner clearly.");
          }

          const ownerNameSize = await page
            .locator(".marble-owner-name")
            .evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));

          if (!(ownerNameSize >= 24)) {
            throw new Error(
              `Expected the owner name to be prominently sized, got ${ownerNameSize}px.`,
            );
          }
        },
      },
      {
        name: "marble-reading-retry",
        activity: "marble-reading-retry",
        action: async (page) => {
          const dialog = page.locator(".marble-dialog");
          const waitForEnabledJudges = () =>
            page.waitForFunction(
              () => {
                const buttons = [
                  ...document.querySelectorAll(".marble-judge-actions button"),
                ];
                return (
                  buttons.length === 2 &&
                  buttons.every((button) => !button.disabled)
                );
              },
              null,
              { timeout: REQUIRED_UI_TIMEOUT_MS },
            );

          await page
            .getByRole("heading", { name: "문장을 소리 내어 읽어 보세요" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await page.getByText("I like apples.", { exact: true }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          await page.getByRole("button", { name: "정답 확인" }).click();
          await waitForEnabledJudges();
          await page.getByRole("button", { name: "오답", exact: true }).click();

          await dialog.locator(".marble-retry-banner").waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page
            .getByText("한 번 더 도전!", { exact: true })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          await page.getByText("I like apples.", { exact: true }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          const retryState = await page.evaluate(() => ({
            judged: window.__marbleJudged,
            retries: document
              .querySelector(".marble-dialog-body[data-question-type=\"reading\"]")
              ?.getAttribute("data-reading-retries"),
            spoken: (window.__marbleSpoken ?? []).length,
          }));

          if (
            retryState.judged !== null ||
            retryState.retries !== "1" ||
            retryState.spoken !== 1
          ) {
            throw new Error(
              `Expected a pending retry after the first 오답, got ${JSON.stringify(retryState)}.`,
            );
          }

          await page.getByRole("button", { name: "정답 확인" }).click();
          await waitForEnabledJudges();
          await dialog
            .locator(".marble-retry-chip")
            .filter({ hasText: "마지막 도전" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          const spokenAfterRetry = await page.evaluate(
            () => (window.__marbleSpoken ?? []).length,
          );

          if (spokenAfterRetry !== 2) {
            throw new Error(
              `Expected TTS to play again on the retry, got ${spokenAfterRetry} calls.`,
            );
          }

          await page.getByRole("button", { name: "정답", exact: true }).click();
          await page.waitForFunction(
            () => window.__marbleJudged === true,
            null,
            { timeout: REQUIRED_UI_TIMEOUT_MS },
          );
        },
      },
      {
        name: "marble-reading-purchase",
        activity: "marble-reading-purchase",
        action: async (page) => {
          await page
            .getByRole("heading", { name: "정답! 이 땅을 살까요?" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          const recap = await page.locator(".marble-answer-recap").innerText();

          if (!recap.includes("I like apples.") || recap.includes("=")) {
            throw new Error(
              `Expected the reading sentence recap before buying, got "${recap.replace(/\s+/g, " ")}".`,
            );
          }

          await page
            .getByRole("button", { name: /이 땅 구매하기/ })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
        },
      },
      {
        name: "fishing",
        activity: "fishing",
        action: async (page) => {
          await page.getByText("단어 낚시", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "게임 시작" }).click();
          await page.getByText("지금 읽은 영어 단어", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          const candidateCount = await page.locator(".word-fishing-card").count();

          if (candidateCount < 2) {
            throw new Error(`Expected fishing candidates, found ${candidateCount}.`);
          }
        },
      },
      {
        name: "fishing-duplicates",
        activity: "fishing-duplicates",
        action: async (page) => {
          await page.getByText("단어 낚시", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "게임 시작" }).click();
          await page.getByText("지금 읽은 영어 단어", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          const labels = (await page.locator(".word-fishing-card").allTextContents())
            .map((label) => label.trim());

          if (labels.length !== 4) {
            throw new Error(
              `Expected 4 unique meaning cards, found ${labels.length}: ${labels.join(", ")}`,
            );
          }

          if (new Set(labels).size !== labels.length) {
            throw new Error(`Duplicate meaning cards found: ${labels.join(", ")}`);
          }
        },
      },
      {
        name: "typing",
        activity: "typing",
        action: async (page) => {
          await page.getByText("영어 단어 타자 게임", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "게임 시작" }).click();
          const input = page.getByPlaceholder("영어 단어를 입력하세요");
          await input.waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await input.fill("apple");
          await page.getByRole("button", { name: "입력 완료" }).click();
          await page.getByText("정답입니다!", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "typing-review",
        activity: "typing-review",
        action: async (page) => {
          await page.getByText("영어 단어 타자 게임", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "게임 시작" }).click();
          const input = page.getByPlaceholder("영어 단어를 입력하세요");
          await input.waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          for (let attempt = 1; attempt <= 3; attempt += 1) {
            await input.fill(`wrong${attempt}`);
            await page.getByRole("button", { name: "입력 완료" }).click();
            await page.getByText(
              attempt < 3
                ? `다시 한 번 써 보세요. ${3 - attempt}번 더 입력할 수 있어요.`
                : "아쉽지만 이번 문제의 정답은",
              { exact: false },
            ).waitFor({
              state: "visible",
              timeout: REQUIRED_UI_TIMEOUT_MS,
            });
          }

          await page.getByRole("heading", { name: "영어 단어 타자 게임 완료" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "오답 복습 시작" }).click();
          await page.getByRole("heading", { name: "방금 틀린 단어 다시 쓰기" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await input.fill("apple");
          await page.getByRole("button", { name: "입력 완료" }).click();
          await page.getByRole("heading", { name: "영어 단어 타자 오답 복습 완료" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByText("1 / 1", { exact: true }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByText("틀린 단어 1개 중 1개를 바로 다시 썼어요.", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "word-image-meaning",
        activity: "word-image-meaning",
        action: async (page) => {
          const expected = [
            ["bat-baseball", "🏏"],
            ["bat-animal", "🦇"],
            ["fly-verb", "🕊️"],
            ["orange-color", "🟠"],
          ];

          for (const [id, emoji] of expected) {
            const image = page.locator(`#${id} .word-image-emoji`);
            await image.waitFor({
              state: "visible",
              timeout: REQUIRED_UI_TIMEOUT_MS,
            });
            const text = (await image.textContent()).trim();
            if (text !== emoji) {
              throw new Error(`Expected ${id} emoji ${emoji}, got "${text}".`);
            }
          }

          if ((await page.locator("#fig-empty .word-image").count()) !== 0) {
            throw new Error("Expected fig to stay without an emoji.");
          }
        },
      },
      {
        name: "listening",
        activity: "listening",
        action: async (page) => {
          await page.getByRole("button", { name: "소리 켜고 시작하기" }).click();
          await page.getByRole("heading", { name: "듣고 뜻 고르기" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          const choiceCount = await page.locator(".choice-button").count();

          if (choiceCount < 2) {
            throw new Error(`Expected listening choices, found ${choiceCount}.`);
          }

          const wordImage = page.locator(".question-card .word-image").first();
          await wordImage.waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          if ((await wordImage.getAttribute("aria-label")) !== null) {
            throw new Error("Listening word image should not expose the English word via aria-label.");
          }

          if ((await wordImage.getAttribute("aria-hidden")) !== "true") {
            throw new Error("Listening word image should be hidden from screen readers.");
          }

          await page.locator(".choice-button").first().click();
          await page.locator(".feedback-card > p").filter({ hasText: /정답|오답/ }).first().waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "speaking",
        activity: "speaking",
        action: async (page) => {
          await page.getByRole("button", { name: "소리 켜고 시작하기" }).click();
          await page.getByRole("heading", {
            name: "화면의 단어를 보고 영어로 말해보세요",
          }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "마이크로 말하기" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "speaking-network",
        activity: "speaking-network",
        action: async (page) => {
          await page.getByRole("button", { name: "소리 켜고 시작하기" }).click();
          await page.getByRole("button", { name: "마이크로 말하기" }).click();
          await page.getByText("음성 인식 서버에 연결하지 못했습니다", { exact: true }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByText("기기에서 직접 확인하기", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "기기에서 음성 인식으로 계속하기" }).click();
          await page.getByText("맞게 인식되었습니다", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "speaking-blocked",
        activity: "speaking-blocked",
        action: async (page) => {
          await page.getByRole("button", { name: "소리 켜고 시작하기" }).click();
          await page.getByRole("button", { name: "마이크로 말하기" }).click();
          await page.getByText("마이크 권한이 필요합니다", { exact: true }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          const nextButton = page.getByRole("button", { name: "결과 보기" });

          if (await nextButton.isDisabled()) {
            throw new Error("결과 보기 should be enabled after a microphone configuration error.");
          }

          await nextButton.click();
          await page.getByRole("heading", { name: "말하기 연습 완료" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          if ((await page.getByRole("button", { name: "오답 복습 시작" }).count()) !== 0) {
            throw new Error("Microphone configuration errors should not be recorded as review misses.");
          }

          if ((await page.getByText("헷갈렸던 말하기 단어", { exact: false }).count()) !== 0) {
            throw new Error("Microphone configuration errors should not show the review card.");
          }
        },
      },
      {
        name: "matching",
        activity: "matching",
        action: async (page) => {
          await page.getByRole("heading", { name: "단어 짝 맞추기" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          const cardCount = await page.locator(".matching-card").count();

          if (cardCount < 2) {
            throw new Error(`Expected matching cards, found ${cardCount}.`);
          }
        },
      },
      {
        name: "matching-duplicates",
        activity: "matching-duplicates",
        action: async (page) => {
          await page.getByRole("heading", { name: "단어 짝 맞추기" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          const meaningCards = page.locator(".matching-card-meaning");
          const wordCards = page.locator(".matching-card-word");

          if ((await meaningCards.count()) !== 5) {
            throw new Error(`Expected 5 meaning cards, found ${await meaningCards.count()}.`);
          }

          await meaningCards.filter({ hasText: /^안녕$/ }).first().click();
          await wordCards.filter({ hasText: /^hello$/ }).click();
          await page.locator(".matching-card-matched").filter({ hasText: /^안녕$/ }).waitFor({
            state: "visible",
            timeout: 1000,
          });
        },
      },
      {
        name: "spelling",
        activity: "spelling",
        action: async (page) => {
          await page.getByRole("heading", { name: "철자 완성 게임" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "게임 시작" }).click();
          await page.getByPlaceholder("영어 철자를 입력하세요").waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "sentence-order",
        activity: "sentence-order",
        action: async (page) => {
          await page.getByRole("heading", { name: "문장 듣기 준비" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "소리 켜고 시작하기" }).click();
          await page.locator(".sentence-bank-zone").waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          const bank = page.locator(".sentence-bank-zone");
          const answer = page.locator(".sentence-answer-zone");
          const confirmButton = page.getByRole("button", { name: "확인" });

          if (!(await confirmButton.isDisabled())) {
            throw new Error("확인 button should be disabled before all cards are placed.");
          }

          for (const name of ["like", "I", "apples", "마침표 (.)"]) {
            await bank.getByRole("button", { name, exact: true }).click();
          }
          await confirmButton.click();
          await page.getByText("아직 순서가 맞지 않아요.", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          for (const name of ["like", "I", "apples", "마침표 (.)"]) {
            await answer.getByRole("button", { name, exact: true }).click();
          }
          for (const name of ["I", "like", "apples", "마침표 (.)"]) {
            await bank.getByRole("button", { name, exact: true }).click();
          }
          await confirmButton.click();
          await page.getByText("정답이에요!", { exact: false }).first().waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "결과 보기" }).click();
          await page.getByRole("heading", { name: "문장 순서 맞추기 완료" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.locator(".sentence-order-result-card").waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "sentence-pronounce",
        activity: "sentence-pronounce",
        action: async (page) => {
          await page.getByRole("heading", { name: "문장 듣기 준비" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "소리 켜고 시작하기" }).click();
          await page.locator(".sentence-bank-zone").waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          const bank = page.locator(".sentence-bank-zone");
          for (const name of ["I", "like", "apples", "마침표 (.)"]) {
            await bank.getByRole("button", { name, exact: true }).click();
          }
          await page.getByRole("button", { name: "확인" }).click();
          await page.getByText("정답이에요!", { exact: false }).first().waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          await page.getByRole("button", { name: "발음 도전하기" }).click();
          await page.getByRole("heading", { name: "발음 도전하기" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "마이크로 말하기" }).click();
          await page.getByText("100점", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByText("훌륭해요!", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "결과 보기" }).click();
          await page.getByRole("heading", { name: "문장 순서 맞추기 완료" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "sentence-pronounce-empty",
        activity: "sentence-pronounce-empty",
        action: async (page) => {
          await page.getByRole("button", { name: "소리 켜고 시작하기" }).click();
          await page.locator(".sentence-bank-zone").waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          const bank = page.locator(".sentence-bank-zone");
          for (const name of ["I", "like", "apples", "마침표 (.)"]) {
            await bank.getByRole("button", { name, exact: true }).click();
          }
          await page.getByRole("button", { name: "확인" }).click();
          await page.getByText("정답이에요!", { exact: false }).first().waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          await page.getByRole("button", { name: "발음 도전하기" }).click();
          await page.getByRole("button", { name: "마이크로 말하기" }).click();

          // start 이벤트가 비동기로 와도 곧바로 무음 오류로 처리하지 않아야 한다.
          await page.getByText("음성이 인식되지 않았어요", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "다시 시도하기" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "landing-gate",
        activity: "landing-gate",
        action: async (page) => {
          await page
            .getByRole("heading", { name: "학생 활동 시작" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });
          const gameButtonLabels = (
            await page
              .locator('section[aria-labelledby="game-activity-label"] button')
              .allTextContents()
          ).map((text) => text.trim());

          if (
            JSON.stringify(gameButtonLabels) !==
            JSON.stringify([
              "단어 짝 맞추기",
              "단어 낚시",
              "철자 완성 게임",
              "영어 단어 타자 게임",
              "우주 여행",
              "영단어 마블",
              "학급 빙고",
            ])
          ) {
            throw new Error(
              `Game activity buttons are out of order or mislabeled: ${JSON.stringify(gameButtonLabels)}`,
            );
          }

          const marbleButton = page.getByRole("button", { name: "영단어 마블" });
          const spaceButton = page.getByRole("button", { name: "우주 여행" });
          const matchingButton = page.getByRole("button", {
            name: "단어 짝 맞추기",
          });

          if (
            !(await marbleButton.isDisabled()) ||
            !(await spaceButton.isDisabled()) ||
            !(await matchingButton.isDisabled())
          ) {
            throw new Error(
              "Word Marble, Word Space Voyage, and Word Matching must stay disabled until a vocabulary set is loaded.",
            );
          }

          await page.getByRole("button", { name: "테스트 단어 세트 적용" }).click();

          if (
            (await marbleButton.isDisabled()) ||
            (await spaceButton.isDisabled()) ||
            (await matchingButton.isDisabled())
          ) {
            throw new Error(
              "Word Marble, Word Space Voyage, and Word Matching must be enabled after a vocabulary set is loaded.",
            );
          }

          await matchingButton.click();
          await page
            .getByRole("heading", { name: "게임에 사용할 단원 선택" })
            .waitFor({ state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS });

          const readCheckedUnits = () =>
            page.evaluate(() =>
              Array.from(document.querySelectorAll(".matching-unit-grid label"))
                .filter((label) => label.querySelector("input")?.checked)
                .map((label) => label.textContent.trim()),
            );

          const initialChecked = await readCheckedUnits();

          if (JSON.stringify(initialChecked) !== JSON.stringify(["2단원"])) {
            throw new Error(
              `Expected the loaded unit 2 to be preselected, got ${JSON.stringify(initialChecked)}.`,
            );
          }

          await page
            .locator(".matching-unit-grid label")
            .filter({ hasText: "3단원" })
            .locator("input")
            .check();
          const updatedChecked = await readCheckedUnits();

          if (JSON.stringify(updatedChecked) !== JSON.stringify(["2단원", "3단원"])) {
            throw new Error(
              `Expected unit checkboxes to remain editable, got ${JSON.stringify(updatedChecked)}.`,
            );
          }

          await marbleButton.click();
          await page.waitForFunction(() => window.__marbleOpened === true, null, {
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          if (!(await spaceButton.isEnabled())) {
            throw new Error("Word Space Voyage must be clickable after vocabulary loads.");
          }

          await spaceButton.click();
          await page.waitForFunction(
            () => window.__spaceVoyageOpened === true,
            null,
            {
              timeout: REQUIRED_UI_TIMEOUT_MS,
            },
          );
        },
      },
      {
        name: "sentence-launch",
        activity: "sentence-launch",
        action: async (page) => {
          await page.getByRole("heading", { name: "학생 활동 시작" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          if (
            (await page
              .getByRole("heading", { name: "교과 학습 자료 관리", exact: true })
              .count()) !== 0
          ) {
            throw new Error("Home must not show the teacher mode card.");
          }
          if (
            (await page
              .getByRole("button", { name: "Google 로그인 후 시작" })
              .count()) !== 0
          ) {
            throw new Error("Home must not show the teacher login entry button.");
          }
          await page.getByRole("button", { name: "문장 순서 맞추기" }).click();
          await page.getByRole("heading", { name: "문장 순서 맞추기에 사용할 단원 선택" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "1개 단원 · 3문장으로 시작" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page
            .locator(".sentence-unit-grid label")
            .filter({ hasText: "2단원 · 2문장" })
            .locator("input")
            .check();
          await page.getByRole("button", { name: "2개 단원 · 5문장으로 시작" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "teacher-sentence",
        activity: "teacher-sentence",
        action: async (page) => {
          await page.getByRole("heading", { name: "문장 순서 맞추기 문제 등록" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          const textarea = page.getByLabel("새 문장 입력 (한 줄에 한 문장씩)");
          await textarea.fill("I like apples");
          await page.getByRole("button", { name: "문장 추가" }).click();
          await page.locator(".sentence-error-list").waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          await textarea.fill("I like apples.");
          await page.getByRole("button", { name: "문장 추가" }).click();
          await page.getByText("문장 1개를 목록에 추가했습니다.", { exact: false }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          await page.getByRole("button", { name: "일괄 등록" }).click();
          await page.getByText("등록 범위", { exact: true }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "한 번에 저장" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "dictation",
        activity: "dictation",
        action: async (page) => {
          await page.getByRole("button", { name: "소리 켜고 시작하기" }).click();
          await page.getByRole("heading", { name: "듣고 쓰기" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByPlaceholder("들은 영어 단어를 입력하세요").waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "error-boundary",
        activity: "error-boundary",
        allowDiagnostics: true,
        action: async (page) => {
          await page.getByRole("heading", { name: "테스트 활동 오류" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "홈으로" }).click();
          await page.getByRole("heading", { name: "홈 복귀 성공" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "bingo",
        activity: "bingo",
        action: async (page) => {
          const codeInput = page.getByPlaceholder("예: 482913");
          const nameInput = page.getByPlaceholder("학생 이름");
          const joinButton = page.getByRole("button", { name: "빙고 참여하기" });

          await codeInput.waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await joinButton.waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          if (!(await joinButton.isDisabled())) {
            throw new Error("Join button should be disabled until code and name are filled.");
          }

          await codeInput.pressSequentially("12ab34-56");
          const codeValue = await codeInput.inputValue();

          if (codeValue !== "123456") {
            throw new Error(`Expected digits-only code 123456, got "${codeValue}".`);
          }

          if (!(await joinButton.isDisabled())) {
            throw new Error("Join button should stay disabled until the student name is filled.");
          }

          await nameInput.fill("민수");

          if (await joinButton.isDisabled()) {
            throw new Error("Join button should be enabled after a 6-digit code and name are filled.");
          }

          await joinButton.click();
          await page.getByText("빙고 참여 요청됨", { exact: true }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
        },
      },
      {
        name: "school-access",
        activity: "school-access",
        action: async (page) => {
          const visible = { state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS };
          const signInButton = page.getByRole("button", {
            name: "학교 Google 계정으로 로그인",
          });
          const appContent = page.getByText("학습 화면", { exact: true });

          await signInButton.waitFor(visible);
          if ((await appContent.count()) !== 0) {
            throw new Error("Signed-out visitors must not see the app.");
          }

          await signInButton.click();
          await page.getByRole("alert").getByText("@dc.es.kr").waitFor(visible);
          if ((await appContent.count()) !== 0) {
            throw new Error("Accounts outside the school must not see the app.");
          }
          if ((await page.evaluate(() => window.__schoolSignOutCount)) !== 1) {
            throw new Error("Accounts outside the school must be signed out.");
          }

          await signInButton.click();
          await appContent.waitFor(visible);
          await page.getByText("student@dc.es.kr").waitFor(visible);

          await page.getByRole("button", { name: "로그아웃" }).click();
          await signInButton.waitFor(visible);
          if ((await appContent.count()) !== 0) {
            throw new Error("Signing out must hide the app.");
          }
        },
      },
      {
        name: "school-return",
        activity: "school-return",
        action: async (page) => {
          const visible = { state: "visible", timeout: REQUIRED_UI_TIMEOUT_MS };
          const continueButton = page.getByRole("button", {
            name: "이 계정으로 계속하기",
          });
          const switchButton = page.getByRole("button", {
            name: "다른 계정으로 로그인",
          });
          const appContent = page.getByText("학습 화면", { exact: true });

          await continueButton.waitFor(visible);
          await page.getByText("previous@dc.es.kr").waitFor(visible);
          if ((await appContent.count()) !== 0) {
            throw new Error("A remembered account must be confirmed before the app opens.");
          }

          await continueButton.click();
          await appContent.waitFor(visible);

          await page.reload();
          await appContent.waitFor(visible);
          if ((await continueButton.count()) !== 0) {
            throw new Error("Reloading the same tab must not ask again.");
          }

          await page.evaluate(() => window.sessionStorage.clear());
          await page.reload();
          await switchButton.waitFor(visible);
          await switchButton.click();
          await page.getByRole("alert").getByText("완료되지 않았습니다").waitFor(visible);
          if ((await appContent.count()) !== 0) {
            throw new Error("Cancelling an account switch must not open the app.");
          }

          await switchButton.click();
          await appContent.waitFor(visible);
          await page.getByText("next@dc.es.kr").waitFor(visible);

          await page.getByRole("button", { name: "로그아웃" }).click();
          await page
            .getByRole("button", { name: "학교 Google 계정으로 로그인" })
            .waitFor(visible);
          if ((await continueButton.count()) !== 0) {
            throw new Error("Signing out must forget the remembered account.");
          }
        },
      },
      {
        name: "teacher",
        activity: "teacher",
        action: async (page) => {
          await page.getByRole("heading", { name: "YBM(최) 교과 학습 자료 관리" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          const tabs = [
            ["게임 설정", "학생 게임 버튼 설정"],
            ["일괄 등록", "엑셀로 단원 일괄 등록"],
            ["문장 순서", "문장 순서 맞추기 문제 등록"],
            ["학급 빙고", "학생 공개와 학급 빙고"],
            ["리더보드", "리더보드 관리"],
            ["기본 관리", "학년과 단원 선택"],
          ];

          for (const [tabName, heading] of tabs) {
            await page.getByRole("tab", { name: tabName }).click();
            await page.getByRole("heading", { name: heading }).waitFor({
              state: "visible",
              timeout: REQUIRED_UI_TIMEOUT_MS,
            });
          }
        },
      },
    ];

    for (const testCase of cases) {
      try {
        await runCase(baseUrl, testCase);
      } catch (error) {
        failures.push(`${testCase.name}: ${formatError(error)}`);
      }
    }

    if (failures.length > 0) {
      throw new Error(`Game component smoke failed:\n${failures.join("\n\n")}`);
    }

    console.log("activity component smoke: ok");
  } finally {
    await server.close();
  }
}

run().catch((error) => {
  console.error("activity component smoke: failed");
  console.error(error);
  process.exitCode = 1;
});
