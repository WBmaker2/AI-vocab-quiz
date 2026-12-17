# 2026-12-17 영단어 마블 자동 TTS·차례 안내·게임판 가독성·라운드 선택 개선 (v1.29.0)

## 배경

- 정답 화면의 `발음 듣기` 버튼을 따로 누르지 않아도 영어 표현을 자동으로 듣고, 영어 단어를 제시하는 문제와 한국어 뜻을 제시하는 문제에서도 영어 발음을 자연스럽게 들을 수 있어야 했습니다.
- 게임판에서 학생의 말과 소유 학생 이름이 작아 알아보기 어려웠고, 차례가 바뀔 때 누구 차례인지 영어 TTS로 알려 주는 기능이 필요했습니다.
- 라운드를 8라운드 중심으로 더 길게 진행할 수 있도록 8·12·16·20라운드 선택지가 필요했습니다.

## 변경 내용

- **영어 단어를 제시하는 문제 자동 읽기**
  - `src/utils/marbleSpeech.js`: 문제 유형별로 자동으로 읽을 영어 표현을 고르는 함수(`getMarbleQuestionAutoSpeech`, `getMarbleChoiceAutoSpeech`, `getMarbleEnglishExpression`, `getMarbleTurnAnnouncementText`)를 추가했습니다.
  - `src/components/marble/MarbleQuestionDialog.jsx`: `영어 단어 → 한국어 뜻` 문제가 열리면 영어 단어를 TTS로 자동으로 읽습니다. 읽기 문제는 기존처럼 학생이 먼저 읽고 `정답 확인`을 누를 때만 TTS가 재생됩니다.
- **한국어 뜻 문제에서 영어 버튼을 누르면 자동 읽기**
  - `한국어 뜻 → 영어 단어` 문제에서 학생이 영어 보기 버튼을 누르면 그 영어 단어를 바로 TTS로 읽습니다.
  - 오답을 골랐다면 고른 단어를 읽어 준 뒤 결과 화면에서 정답 영어 단어를 이어서 자동으로 읽습니다. 정답을 골랐다면 같은 단어를 두 번 읽지 않습니다.
- **결과 화면 자동 읽기**
  - 정답·오답 결과 화면(문제 피드백이 표시되는 화면)이 열리면 `발음 듣기` 버튼을 누르지 않아도 영어 표현을 자동으로 읽습니다.
  - 기존 `발음 듣기`·`다시 듣기` 버튼은 다시 들을 때 사용합니다. 턴을 넘기거나 다시 시작하면 재생 중이던 TTS를 취소합니다.
- **차례가 바뀔 때 영어 TTS 안내**
  - `src/components/WordMarbleGame.jsx`: 게임을 시작할 때와 다음 학생 차례로 넘어갈 때마다 `Student one's turn.`·`Student two's turn.`처럼 학생 번호 순서(one·two·three·four)에 맞춰 영어 TTS로 차례를 알려 줍니다.
  - 이전 문제 창이 닫히며 TTS를 정리한 뒤 차례 안내가 재생되도록 별도 효과에서 안내 문구를 재생합니다.
- **게임판 말·학생 이름 크게 보이기**
  - `src/components/marble/MarbleBoard.jsx`, `src/styles/marble.css`: 게임판 위의 말 캐릭터를 더 크게 표시하고, 소유한 땅의 학생 이름을 소유 색상이 들어간 둥근 이름표로 표시해 눈에 잘 띄게 했습니다. 같은 칸에 말이 3개 이상 모이면 말 크기를 자동으로 줄여 겹침을 줄입니다.
  - 가운데 현재 차례의 말과 학생 이름도 조금 더 크게 했습니다.
- **라운드 선택지**
  - `src/utils/marbleBoard.js`: 라운드 선택지를 `8·12·16·20라운드`로 바꿨습니다. 기본값은 8라운드입니다.
  - `src/styles/marble.css`: 4개 라운드 버튼이 한 줄에 들어가도록 버튼 간격을 조정했습니다.
- **테스트와 버전**
  - `src/utils/marbleSpeech.test.js`: 문제 유형별 자동 읽기 대상, 차례 안내 문구, TTS 제한 시간 테스트를 추가했습니다.
  - `src/utils/marbleEngine.test.js`: 라운드 선택지와 읽기 재도전 테스트를 갱신했습니다.
  - `scripts/game_component_smoke.mjs`: 라운드 버튼 4종, 시작·턴 변경 차례 안내, 영어 단어 문제 자동 읽기, 한국어 뜻 문제의 선택 단어 자동 읽기, 결과 화면 자동 읽기를 확인하도록 스모크 시나리오를 보강했습니다.
  - `package.json`, `package-lock.json`, `src/constants/app.js`: 버전을 `v1.29.0`으로 올리고 업데이트 내역을 추가했습니다.
  - `docs/OPERATIONS.md`, `docs/project-handoff.md`: 현재 버전과 영단어 마블 동작 설명을 갱신했습니다.

## 검증

- `npm test`: 353개 통과
- `npm run lint`: 경고 0개
- `npm run test:rules`: 91개 통과
- `npm run build`: 성공
- `npm audit --omit=dev`: 취약점 0개
- `node --check scripts/game_component_smoke.mjs`: 통과
- 실제 브라우저(ego lite) 확인
  - 참가자 설정 화면에 `8라운드`·`12라운드`·`16라운드`·`20라운드` 버튼이 표시되는 것을 확인했습니다.
  - 게임 시작 시 `Student one's turn.`, 다음 차례로 넘어가면 `Student two's turn.`, 그다음 `Student one's turn.`이 TTS 재생 목록에 기록되는 것을 확인했습니다.
  - `영어 단어 → 뜻` 문제가 열리자 `cat`이 자동으로 읽히고, 결과 화면에서도 `cat`이 자동으로 읽히는 것을 확인했습니다.
  - `뜻 → 영어` 문제에서 오답 영어 버튼 `dog`을 누르자 `dog`이 먼저 읽히고 결과 화면에서 정답 `apple`이 이어서 자동으로 읽히는 것을 확인했습니다.
  - 읽기 문제는 `정답 확인`을 누를 때 TTS가 재생되고, 결과 화면에서도 같은 영어 문장이 자동으로 다시 읽히는 것을 확인했습니다.
  - 소유한 땅의 학생 이름이 소유 색 이름표로, 말 캐릭터가 더 큰 크기로 표시되는 것을 확인했습니다(1440×900 기준 이름 글자 약 12.7px, 말 약 28.9px).
- 참고: `npm run test:activities`, `npm run test:games`, `npm run test:smoke`는 이 환경에 Playwright용 브라우저 실행 파일이 설치되어 있지 않아 실행하지 못했습니다. 보강한 스모크 스크립트는 문법 검사를 마쳤고 같은 흐름을 ego lite 브라우저로 직접 확인했습니다.

## 배포

- 커밋 `6277ffd`를 `main`에 푸시하고 Firebase Hosting(`talking-vocab-quiz`)에 배포했습니다.
- 라이브 주소: <https://talking-vocab-quiz.web.app/>
- 라이브 확인:
  - 홈 버전 `v1.29.0`, 참가자 설정 화면의 `8라운드`·`12라운드`·`16라운드`·`20라운드` 버튼 표시 확인
  - `16라운드`를 선택해 게임을 시작하자 게임판에 `라운드 1 / 16`이 표시되고 `Student one's turn.` 차례 안내가 TTS로 재생되는 것을 확인
  - `영어 단어 → 뜻` 문제 `salty`가 열리자 자동으로 `salty`를 읽고, 복습 찬스 성공 결과 화면에서도 `salty`를 자동으로 다시 읽는 것을 확인
  - `뜻 → 영어` 문제 `식당`에서 오답 영어 버튼 `chicken curry`를 누르자 `chicken curry`를 바로 읽고, 결과 화면에서 정답 `restaurant`를 이어서 자동으로 읽는 것을 확인
  - 다음 차례로 넘어갈 때 `Student two's turn.`, 그다음 `Student one's turn.`이 재생되는 것을 확인
  - 게임판 말 크기 약 27.8px(1440×900), 가운데 현재 차례 글자 약 20px로 커진 것을 확인
