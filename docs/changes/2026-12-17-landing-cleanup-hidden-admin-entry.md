# 2026-12-17 첫 화면 정리 및 숨김 관리자 진입 (v1.26.0)

## 배경

- 첫 화면 Hero의 핵심 기능 배지에 있던 `교실 공유 저장` 문구를 삭제해 달라는 요청이 있었습니다.
- 첫 화면 아래쪽 `Teacher Mode`의 `교과 학습 자료 관리` 카드를 없애고, Hero의 `TTS 듣기 퀴즈`·`STT 말하기 연습` 배지를 더블 클릭해 관리자 페이지로 들어가는 숨김 동선으로 바꾸기로 했습니다.

## 변경 내용

- **Hero 핵심 기능 배지 정리 및 숨김 관리자 진입**
  - `src/App.jsx`: Hero 핵심 기능에서 `교실 공유 저장` 배지를 삭제했습니다.
  - `src/App.jsx`: `TTS 듣기 퀴즈`, `STT 말하기 연습` 배지에 `onDoubleClick`을 연결해 더블 클릭하면 관리자 화면(`APP_VIEWS.TEACHER`)으로 이동합니다. 한 번 클릭하거나 일반적으로 화면을 보는 학생에게는 드러나지 않습니다.
  - `src/styles/global.css`: 숨김 배지 더블 클릭 시 글자가 선택되지 않도록 `user-select: none`을 추가하고, 더 이상 쓰지 않는 `.mode-card-teacher`·`.mode-card-support` 스타일을 삭제했습니다.
- **홈 화면 교사 모드 카드 삭제**
  - `src/components/ModeSelector.jsx`: `교과 학습 자료 관리` 카드와 `Google 로그인 후 시작`/`학습 자료 관리 열기` 버튼을 삭제하고, 더 이상 필요 없는 `auth`·`onOpenTeacher` props를 정리했습니다.
  - `src/App.jsx`: `ModeSelector`에 전달하던 `auth`·`onOpenTeacher` props를 제거했습니다.
  - `tests/game-smoke.jsx`: `ModeSelector` 스모크에서 제거된 props를 정리했습니다.
- **테스트와 버전**
  - `scripts/playwright_smoke.js`: `교실 공유 저장` 문구와 교사 모드 카드가 없는지 확인하고, 배지 한 번 클릭으로는 이동하지 않으며 `TTS 듣기 퀴즈`와 `STT 말하기 연습`을 각각 더블 클릭하면 관리자 화면으로 이동하는지 확인하도록 바꿨습니다.
  - `scripts/game_component_smoke.mjs`: 홈 컴포넌트에 교사 모드 카드와 `Google 로그인 후 시작` 버튼이 없는지 확인을 추가했습니다.
  - `package.json`, `package-lock.json`, `src/constants/app.js`: `v1.26.0` 업데이트 내역을 추가했습니다. 학생이 보는 업데이트 내역에는 숨김 관리자 진입 동선을 적지 않았습니다.

## 검증

- `npm test`: 310개 통과
- `npm run lint`: 경고 0개
- `npm run test:rules`: 91개 통과
- `npm run test:activities`: 모든 활동 컴포넌트 스모크 통과
- `npm run build`: 통과
- `npm run test:smoke`: 통과
- `npm audit --omit=dev`: 취약점 0개

## 배포

- 커밋 `32d8711`을 `main`에 푸시하고 Firebase Hosting(`talking-vocab-quiz`)에 배포했습니다.
- 라이브 주소: <https://talking-vocab-quiz.web.app/>
- 라이브 확인:
  - 홈 버전 `v1.26.0`, `교실 공유 저장` 문구와 `교과 학습 자료 관리` 카드가 표시되지 않음
  - `TTS 듣기 퀴즈` 배지를 한 번 클릭하면 홈 화면이 그대로 유지됨
  - `TTS 듣기 퀴즈`, `STT 말하기 연습` 배지를 각각 더블 클릭하면 관리자 화면으로 이동함
