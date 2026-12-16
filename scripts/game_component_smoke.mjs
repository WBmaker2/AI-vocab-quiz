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
        name: "sentence-launch",
        activity: "sentence-launch",
        action: async (page) => {
          await page.getByRole("heading", { name: "학생 활동 시작" }).waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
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
          await page.getByPlaceholder("예: BINGO42").waitFor({
            state: "visible",
            timeout: REQUIRED_UI_TIMEOUT_MS,
          });
          await page.getByRole("button", { name: "빙고 참여하기" }).waitFor({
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
