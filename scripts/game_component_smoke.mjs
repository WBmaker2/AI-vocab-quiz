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
        name: "teacher",
        activity: "teacher",
        action: async (page) => {
          await page.getByRole("heading", { name: "YBM(최) 교과 학습 자료 관리" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });

          const tabs = [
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
