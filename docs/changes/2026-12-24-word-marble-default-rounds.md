# 2026-12-24 영단어 마블 기본 라운드 20라운드로 변경 (v1.34.0)

## 배경

- 영단어 마블의 기본 라운드가 8라운드로 되어 있어, 게임 시작 전에 매번 20라운드를 직접 골라야 했습니다.

## 변경 내용

- `src/utils/marbleBoard.js`: `MARBLE_DEFAULT_ROUNDS`를 `8`에서 `20`으로 바꿨습니다. 참가자 설정 화면에서 `8라운드`·`12라운드`·`16라운드`·`20라운드` 선택지는 그대로 유지되며, 처음 열릴 때 `20라운드`가 선택되어 있습니다.
- `src/utils/marbleEngine.test.js`: 기본 라운드 값이 20인지 확인하는 검증을 추가했습니다.
- `src/constants/app.js`: 업데이트 내역에 v1.34.0 항목을 추가했습니다. 같은 릴리스에 함께 포함되는 앱 내부 진입 확인 단계 변경도 함께 안내합니다.
- `src/components/AdminPasswordModal.jsx`, `src/utils/adminAccess.js`, `src/utils/adminAccess.test.js`, `src/App.jsx`, `src/styles/global.css`, `scripts/playwright_smoke.js`: 첫 화면 숨김 관리자 진입 비밀번호 확인 창과 검증 유틸·스모크 시나리오를 추가했습니다.
- `package.json`, `package-lock.json`, `docs/OPERATIONS.md`, `docs/project-handoff.md`: 버전 `v1.34.0`과 기본 라운드 20라운드 내용을 반영했습니다.

## 검증

- `npm test`: 375개 통과
- `npm run lint`: 경고 0개
- `npm run test:rules`: 93개 통과
- `npm run build`: 성공
- `npm audit --omit=dev`: 취약점 0개
- 참고: `npm run test:activities`, `npm run test:smoke`는 이 환경에 Playwright용 브라우저 실행 파일이 설치되어 있지 않아 실행하지 못했습니다.

## 배포

- 커밋 `db6088e`를 `main`에 푸시하고 Firebase Hosting(`talking-vocab-quiz`)에 배포했습니다.
- 라이브 주소: <https://talking-vocab-quiz.web.app/>
- 라이브 확인(ego lite):
  - 홈에 `v1.34.0` 표시 확인
  - 3학년 3단원으로 영단어 마블 준비 후 참가자 설정에서 `20라운드`가 기본 선택(`aria-pressed="true"`)되고 `8라운드`·`12라운드`·`16라운드`는 선택되지 않은 상태임을 확인
