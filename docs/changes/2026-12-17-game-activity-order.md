# 2026-12-17 게임 활동 버튼 순서 정리 및 학급 빙고 이름 변경 (v1.31.0)

## 배경

- 첫 화면 게임 활동 버튼 순서를 `단어 짝 맞추기` → `단어 낚시` → `철자 완성 게임` → `영어 단어 타자 게임` → `영단어 마블` → `학급 빙고` 순으로 정리해 달라는 요청이 있었습니다.
- `학급 빙고 게임` 버튼 이름을 `학급 빙고`로 줄여 달라는 요청이 있었습니다.

## 변경 내용

- **게임 활동 버튼 순서 변경**
  - `src/components/ModeSelector.jsx`: `영단어 마블` 버튼을 게임 활동의 맨 앞에서 `영어 단어 타자 게임`과 `학급 빙고` 사이로 옮겼습니다.
  - 최종 순서는 `단어 짝 맞추기` → `단어 낚시` → `철자 완성 게임` → `영어 단어 타자 게임` → `영단어 마블` → `학급 빙고`입니다.
  - `영단어 마블`과 `단어 짝 맞추기`의 단어 세트 불러오기 후 활성화 조건과 불러온 학년·단원 기본 선택은 그대로 유지했습니다.
- **버튼 이름 변경**
  - `src/components/ModeSelector.jsx`: `학급 빙고 게임` 버튼 텍스트를 `학급 빙고`로 바꿨습니다.
- **테스트**
  - `scripts/playwright_smoke.js`: 첫 화면 게임 활동 버튼의 전체 순서와 이름이 정확한지 확인하도록 보강했습니다.
  - `scripts/game_component_smoke.mjs`: `landing-gate` 시나리오에서 게임 활동 버튼 순서와 `학급 빙고` 이름을 확인하도록 추가했습니다.
- **버전과 문서**
  - `package.json`, `package-lock.json`, `src/constants/app.js`: 버전을 `v1.31.0`으로 올리고 업데이트 내역을 추가했습니다.
  - `docs/OPERATIONS.md`, `docs/project-handoff.md`: 현재 버전과 게임 활동 버튼 순서를 반영했습니다.

## 검증

- `npm test`: 353개 통과
- `npm run lint`: 경고 0개
- `npm run test:rules`: 91개 통과
- `npm run build`: 성공
- `npm audit --omit=dev`: 취약점 0개
- `node --check scripts/game_component_smoke.mjs`, `node --check scripts/playwright_smoke.js`: 통과
- 실제 브라우저(ego lite) 확인
  - 첫 화면 게임 활동 버튼이 `단어 짝 맞추기`, `단어 낚시`, `철자 완성 게임`, `영어 단어 타자 게임`, `영단어 마블`, `학급 빙고` 순서로 표시되고 `학급 빙고 게임` 버튼이 더 이상 없는 것을 확인했습니다.
  - `landing-gate` 하네스에서도 같은 순서와 이름을 확인했고, 단어 세트 적용 전 `영단어 마블`·`단어 짝 맞추기`가 비활성화되고 적용 후 활성화되는 기존 동작이 유지되는 것을 확인했습니다.
- 참고: `npm run test:activities`, `npm run test:games`, `npm run test:smoke`는 이 환경에 Playwright용 브라우저 실행 파일이 설치되어 있지 않아 실행하지 못했습니다. 보강한 스모크 스크립트는 문법 검사를 마쳤고 같은 흐름을 ego lite 브라우저로 직접 확인했습니다.

## 배포

- 커밋 `84b3ccb`를 `main`에 푸시하고 Firebase Hosting(`talking-vocab-quiz`)에 배포했습니다.
- 라이브 주소: <https://talking-vocab-quiz.web.app/>
- 라이브 확인:
  - 홈 버전 `v1.31.0` 확인
  - 게임 활동 버튼이 `단어 짝 맞추기`, `단어 낚시`, `철자 완성 게임`, `영어 단어 타자 게임`, `영단어 마블`, `학급 빙고` 순서로 표시되는 것을 확인
  - `학급 빙고 게임`이라는 이름의 버튼이 더 이상 없는 것을 확인
