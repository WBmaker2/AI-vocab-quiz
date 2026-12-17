# 영단어 마블 구현 계획

> **For agentic workers:** Execute task by task with TDD (write a failing test, implement the minimum, run the test, then refactor). Steps use checkbox syntax for tracking.

**Goal:** 한 화면에서 2~4명의 학생이 주사위를 굴리고, 선택한 단원의 영어 문제를 풀어 땅을 사고 사용료를 내며 8라운드 뒤 총자산 1위를 가리는 `영단어 마블` 게임을 기존 학습 앱에 추가한다.

**Architecture:** 규칙(게임판, 이동, 구매, 사용료, 정산, 문제 덱)은 화면과 분리된 순수 함수로 만들고 Node 단위 테스트로 검증한다. `WordMarbleGame` 컴포넌트가 단원 선택, 참가자 설정, 게임 연출(주사위 회전·말 이동), 문제 오버레이, 결과 화면을 담당한다. 단어·문장은 기존 Firebase 공개 학습 자료를 읽기만 하며 서버나 Firestore 규칙은 변경하지 않는다.

**Tech Stack:** React 19, Vite 7, CSS, 기존 `useSpeechSynthesis`/`celebration` 오디오, Node `node:test`, Playwright 컴포넌트 스모크.

**Spec:** 사용자 확정 사항 (2026-12-17)
- 8라운드 뒤 총자산 1위 우승
- 다른 학생 땅에서 문제를 맞히면 사용료 50%
- 24칸 게임판 + 특수 칸 포함
- 읽기 문제는 음성 인식 판정을 사용하지 않는다. 학생이 읽은 뒤 `정답 확인`을 누르면 TTS가 읽어 주고, 함께 플레이하는 친구가 `정답`/`오답`을 누른다.

## Global Constraints

- 플레이어에게 보이는 문구는 한국어를 기본으로 하며, 영어 학습 내용(단어·뜻·문장)만 영어로 표시한다.
- 시작 금액은 $10,000, 라운드는 6·8·10 중 선택(기본 8), 인원은 2~4명이다.
- 게임 중 나가기 전에는 진행 내용이 사라진다는 확인을 받는다.
- 키보드와 터치 모두로 조작할 수 있어야 하고, `prefers-reduced-motion`에서 회전·이동 애니메이션을 줄인다.
- 다음 단계 버튼에는 `btn-pulse` 클래스를 적용하고 모션 줄이기 설정에서는 끈다.
- 새 기능의 버전·업데이트 내역을 `src/constants/app.js`, `package.json`, `package-lock.json`, `docs/changes/`에 기록한다.

## Review Focus

- 같은 칸에 여러 말이 있을 때(특히 START) 토큰이 겹치지 않고 모두 보이는가.
- 주사위 애니메이션·이동 중에 버튼을 두 번 눌러도 턴이 두 번 진행되지 않는가.
- 현금이 사용료보다 적을 때 땅 자동 판매 후에도 현금이 음수가 되지 않고 소유 표시가 정리되는가.
- 마이크 권한이나 음성 인식 없이도 읽기 문제가 끝까지 진행되는가. (`정답 확인` → TTS → 친구 `정답`/`오답`)
- 선택 단원에 단어가 4개 미만이거나 단원 목록 로딩이 실패해도 시작이 막히고 이유가 보이는가.

---

### Task 1: 게임판 상수와 순수 게임 엔진

**Files:**
- Create: `src/utils/marbleBoard.js`
- Create: `src/utils/marbleEngine.js`
- Create: `src/utils/marbleEngine.test.js`

**Interfaces:**
- `MARBLE_SPACES`: 24개 칸. 각 칸은 `{ index, type, name, icon, row, column, price?, rent?, tier? }`이며 `type`은 `start | property | bonus | rest | airport`.
- `MARBLE_TOKENS`: 4개 말 `{ id, label, icon, color }`.
- `createMarbleGame({ players, totalRounds, questionDeck, rng })` → 게임 상태.
- `rollMarbleDice(state, rng)` → 주사위 1~6, 이동, 시작 보너스, 공항 이동, 도착 처리까지 끝낸 새 상태.
- `submitMarbleChoiceAnswer(state, optionIndex)`, `submitMarbleReadingAnswer(state, correct)`
- `purchaseMarbleProperty(state)`, `skipMarblePurchase(state)`
- `advanceMarbleTurn(state)` → 다음 학생/다음 라운드/게임 종료.
- `getMarbleCurrentPlayer(state)`, `getMarbleNetWorth(state, playerId)`, `getMarbleResults(state)`

**Tests (RED → GREEN):**
- 2~4명 생성 시 전원이 한 번씩 무작위 순서에 들어가고 $10,000과 0번 칸에서 시작한다.
- 주사위는 rng 값에 따라 1~6만 나오고, START를 지나면 $500을 한 번 받는다.
- 공항에 도착하면 0번 칸으로 이동하고 $500을 받는다.
- 주인 없는 땅: 정답이면 구매 선택 단계, 틀리면 구매 불가 피드백. 구매 시 현금 차감·소유 등록.
- 다른 학생 땅: 정답이면 사용료 50%, 오답이면 전액을 소유자에게 지급.
- 현금이 부족하면 비싼 땅을 제외하고 낮은 가격부터 60%에 자동 판매하며 현금이 음수가 되지 않는다.
- 복습 찬스 정답 +$300, 도서관·START·내 땅은 문제 없이 피드백.
- 마지막 라운드 뒤 총자산 → 정답 수 → 땅 수 순으로 순위를 정하고 공동 우승을 처리한다.
- 문제 덱을 끝까지 쓰면 다시 섞고, 같은 문제가 바로 이어서 나오지 않는다.

### Task 2: 문제 덱 생성기

**Files:**
- Create: `src/utils/marbleQuestions.js`
- Create: `src/utils/marbleQuestions.test.js`

**Interfaces:**
- `validateMarbleVocabulary(items)` → `{ ok, uniqueWordCount, uniqueMeaningCount, message }` (서로 다른 영어 단어 4개, 한국어 뜻 4개 필요)
- `buildMarbleQuestionDeck({ items, sentences, rng })` → 문제 배열
  - `type: "en-to-ko" | "ko-to-en" | "reading"`
  - 4지선다: `prompt`, `options`(4개, 문자열), `correctIndex`, `word`, `meaning`, `exampleSentence`, `unit`
  - 읽기: `promptLabel`, `prompt`(단어 또는 문장), `targetText`, `mode: "word" | "sentence"`, `word?`, `meaning?`, `unit`

**Tests:**
- 선택한 여러 단원의 단어가 모두 후보에 들어가고 단원별로 고르게 섞인다.
- 4지선다 보기는 중복 없이 4개이며 정답이 정확히 하나 포함된다. 같은 단원 단어를 우선 오답으로 쓴다.
- 한국어 뜻이 같은 단어는 보기에서 중복되지 않는다.
- 읽기 문제는 단어와 공개 문장을 섞고, 문장이 없으면 단어 예문 또는 단어 읽기로 채운다.
- 세 유형이 고르게 섞이며 같은 문제 ID가 바로 이어지지 않는다.
- 단어나 뜻이 4개 미만이면 `validateMarbleVocabulary`가 실패 사유를 돌려준다.

### Task 3: 앱 진입점과 단원 로딩

**Files:**
- Create: `src/hooks/useMarbleLibrary.js`
- Create: `src/hooks/useMarbleLibrary.test.js`
- Modify: `src/App.jsx`, `src/components/ModeSelector.jsx`, `src/utils/appChrome.js`, `src/utils/appChrome.test.js`

**Content:**
- 학생 모드 게임 활동에 `영단어 마블` 버튼 추가 → `MARBLE` 뷰 이동.
- 컴팩트 헤더 `marble` 추가.
- 게임 화면에서 학년 선택, 공개 단원 체크박스(1개 이상), `게임 준비하기`로 선택 단원의 단어·문장을 병렬 로딩.
- 4지선다를 만들 수 없으면 시작하지 않고 이유를 표시. 로딩 실패 시 재시도 가능.
- `dataSource` 주입으로 테스트/스모크에서 Firebase 없이 검증 가능.

### Task 4: 단원 선택·참가자 설정 화면

**Files:**
- Create: `src/components/marble/MarbleLaunch.jsx`
- Create: `src/components/marble/MarbleSetup.jsx`
- Create: `src/components/WordMarbleGame.jsx`

**Content:**
- Launch: 학년, 단원 체크박스, 선택 단원 요약, 준비 상태, 오류 안내, `게임 준비하기`.
- Setup: 인원 2~4명, 라운드 6·8·10(기본 8), 학생별 이름(선택)과 겹치지 않는 말 선택, 랜덤 순서 안내, `게임 시작`.
- 모든 학생이 말을 골라야 시작 가능. 시작 시 랜덤 순서로 게임 상태 생성.

### Task 5: 게임판·주사위·턴 진행 UI

**Files:**
- Create: `src/components/marble/MarbleBoard.jsx`
- Create: `src/components/marble/MarbleDie.jsx`
- Create: `src/components/marble/MarbleQuestionDialog.jsx`
- Create: `src/components/marble/MarbleResult.jsx`
- Create: `src/styles/marble.css`

**Content:**
- 7×7 가장자리 24칸 게임판, 가운데 주사위·현재 차례·라운드.
- 주사위 클릭 → 회전(눈금 순환) → 결과 표시 → 말 한 칸씩 이동(공항은 출발점으로 이동). 연출 중 입력 잠금.
- 4지선다: 보기 버튼 클릭 시 즉시 판정.
- 읽기: 문제 표시 → `정답 확인` 클릭 시 TTS 재생 → `정답`/`오답` 친구 판정 버튼 + `다시 듣기`. 음성 인식 코드 사용 안 함.
- 구매/건너뛰기, 피드백(정답·예문·TTS 다시 듣기·자동 판매 내역), `다음 차례`.
- 결과: 우승자, 순위표(총자산·현금·땅·정답 수), 틀린 문제 복습, 다시 하기/설정 바꾸기/단원 다시 고르기.
- 나가기 확인 대화상자, 축하음 재생, 모션 줄이기 대응.

### Task 6: 테스트·문서·버전

**Files:**
- Modify: `tests/game-smoke.jsx`, `scripts/game_component_smoke.mjs`
- Modify: `src/constants/app.js`, `package.json`, `package-lock.json`
- Create: `docs/changes/2026-12-17-word-marble.md`

**Checks:**
- `npm test`: 엔진·문제 덱·앱 크롬 단위 테스트 전체 통과
- `npm run lint`: 경고 0
- `npm run build`: 성공
- `npm run test:games`: 영단어 마블 포함 컴포넌트 스모크 통과
- 실제 브라우저(ego lite)에서 단원 선택 → 설정 → 주사위 → 4지선다 → 읽기 TTS/친구 판정 → 결과 흐름, 콘솔 오류 없음, 데스크톱·좁은 화면 배치 확인
- 업데이트 내역과 버전 기록

---

## 구현 완료 메모 (2026-12-17)

- Task 1~6 구현을 마쳤습니다. 버전은 `v1.27.0`입니다.
- 읽기 문제는 음성 인식 없이 `정답 확인` → TTS 재생 → 친구 `정답`/`오답` 판정 → `다시 듣기` 흐름으로 동작합니다. TTS가 실패해도 친구 판정은 계속할 수 있습니다.
- `npm test`: 348개 통과 / `npm run lint`: 경고 0개 / `npm run build`: 성공.
- 코드 리뷰에서 찾은 사용료 정산 시 정답·오답 횟수 초기화, 읽기 문제 구매 요약, TTS 정리·시간 초과, 은행 대납 안내 문제를 보완하고 테스트를 추가했습니다.
- 추가 요청(v1.28.0): 읽기 문제 첫 오답은 같은 문제를 한 번 더 도전할 수 있게 했고, 두 번째 판정을 최종 결과로 반영했습니다.
- 추가 요청(v1.29.0): 문제·결과 화면 자동 TTS, 선택한 영어 버튼 자동 읽기, 차례 변경 영어 TTS 안내, 게임판 말·학생 이름 확대, 라운드 선택 8·12·16·20라운드로 확장.
- 추가 요청(v1.30.0): 첫 화면 `영단어 마블`·`단어 짝 맞추기` 버튼을 `단어 세트 불러오기` 완료 후에만 활성화하고, 불러온 학년·단원을 두 게임의 기본 단원으로 연결(체크박스 조절 유지).
- 추가 요청(v1.31.0): 게임 활동 버튼 순서를 `단어 짝 맞추기` → `단어 낚시` → `철자 완성 게임` → `영어 단어 타자 게임` → `영단어 마블` → `학급 빙고`로 정리하고 `학급 빙고 게임` 이름을 `학급 빙고`로 변경. 최종 테스트 353개 통과.
- 실제 브라우저(ego lite)에서 실제 공개 자료(3학년 1·2단원, 단어 32개)를 불러와 1440×900에서 게임판이 한 화면에 들어가고, 390×844에서 가로 넘침이 없는 것을 확인했습니다.
- 테스트용 단원 자료로 6라운드 2명 게임을 12번의 차례로 끝까지 진행해 결과 화면과 `같은 단원으로 다시 하기`까지 확인했습니다. 실제 공개 자료로도 4지선다·구매·사용료·읽기 TTS와 친구 판정을 확인했습니다.
- `npm run test:games`는 이 환경에 Playwright용 브라우저 실행 파일이 없어 실행하지 못했습니다. 스모크 시나리오는 추가하고 문법 검사를 마쳤으며 같은 흐름을 ego lite 브라우저로 확인했습니다.
- 자세한 변경·검증 기록은 `docs/changes/2026-12-17-word-marble.md`에 있습니다.
