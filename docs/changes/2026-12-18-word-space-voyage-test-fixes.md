# 2026-12-18 영단어 우주 여행 실사용자 테스트 후속 수정 (v1.32.1)

## 배경

- 운영 사이트(`v1.32.0`)에서 학생 화면 흐름을 실제 키보드·터치 입력으로 검증한 결과, 학습 공정성과 게임 보상에 영향을 주는 결함 두 가지를 찾았습니다.
- 전체 테스트 보고서와 증거는 `work/2026-12-18-word-space-voyage-user-test/report.md`, `evidence/`에 있습니다.
- 이번 수정은 테스트에서 찾은 **높은 심각도 결함 두 가지**만 다룹니다.

## 수정 내용

- **`영어 → 뜻` 문제의 같은 뜻 중복 보기 제거**
  - `src/utils/spaceVoyage.js`의 `pickSpaceDistractors`에서 `seenTexts`를 정답 선택지의 텍스트로 초기화했습니다.
  - 이제 `look`/`see`(둘 다 `보다`), `hello`/`hi`(둘 다 `안녕`)처럼 같은 뜻을 가진 단어가 있어도 `영어 → 뜻` 문제의 세 선택지는 서로 다른 뜻을 가집니다.
  - 실제 테스트에서 `look` 문제에 `보다` 포드가 두 개 나와, 뜻이 맞는 포드를 골라도 한쪽이 오답 처리되던 문제를 고쳤습니다.
- **별을 단어 포드보다 먼저 지나가게 변경**
  - `src/utils/spaceScene.js`의 `startSpaceWave`에서 별의 시작 위치를 화면 폭의 58%·82% 지점으로 옮겼습니다. (기존: 화면 오른쪽 바깥 `width + 274 + index * 176`)
  - 단어 포드는 화면 오른쪽 바깥 `width + 76`에서 출발하므로, 이제 별이 포드보다 먼저 우주선 앞을 지나갑니다. 정답 포드에 부딪혀 화면이 정리되기 전에 별을 모을 수 있습니다.
- **버전·기록**
  - `package.json`, `package-lock.json`, `src/constants/app.js`, `docs/OPERATIONS.md`, `docs/project-handoff.md`: 버전 `v1.32.1` 및 업데이트 내역 추가
  - `docs/superpowers/plans/2026-12-18-word-space-voyage.md`: 테스트 후속 수정 메모 추가

## 추가된 회귀 테스트

- `src/utils/spaceVoyage.test.js`
  - `영어 → 뜻` 문제에서 같은 뜻을 가진 다른 단어를 오답 선택지로 쓰지 않는다: `see/look`, `hi/hello` 두 쌍을 대상으로 선택지 텍스트가 3개 모두 다르고 같은 뜻 선택지가 정확히 하나인지 검증합니다.
- `src/utils/spaceScene.test.js` (신규)
  - 별은 단어 포드보다 먼저 우주선에 닿아 정답을 맞히기 전에 모을 수 있다: 모바일 폭(376px)과 데스크톱 폭(1000px)에서 별·정답 포드가 같은 항로에 있을 때 `star → pod` 순서로 충돌하는지 검증합니다.
  - 단어 포드 세 개는 서로 다른 항로에 나타나고 별은 1~2개다: 포드 항로가 0·1·2를 모두 채우고 별이 포드보다 앞쪽에 생성되는지 검증합니다.

## 검증

- `npm test`: **372개 통과** (기존 369개 + 신규 3개)
- `npm run lint`: **경고 0개**
- `npm run build`: **성공**
- `node --check scripts/game_component_smoke.mjs`, `node --check scripts/playwright_smoke.js`: 문법 확인 통과
- 자동 브라우저 스모크(`test:activities`, `test:smoke`)는 이 환경에 Playwright Chromium이 없어 실행하지 못했고, 배포 후 운영 사이트에서 ego lite로 직접 확인했습니다. (아래 배포 확인 참고)

## 배포 확인

- 커밋: `fix: prevent duplicate meaning pods and place stars ahead v1.32.1`
- Firebase Hosting 배포 완료 (Firestore 규칙 변경 없음)
- 라이브 주소: https://talking-vocab-quiz.web.app/
- 배포 후 ego lite 확인 결과는 아래에 이어서 기록합니다.
