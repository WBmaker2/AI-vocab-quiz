# Agent Memory

이 문서는 이 저장소에서 반복적으로 지켜야 하는 사용자 운영 선호를 간단히 남겨두는 메모입니다.
새 스레드에서 작업을 시작할 때 `docs/project-handoff.md`와 함께 확인합니다.

## 사용자 운영 선호

### 2026-12-16

- **기본 배포 주소는 `https://talking-vocab-quiz.web.app/` (Firebase Hosting)이다.**
  - 프로젝트: `talking-vocab-quiz`, Hosting 사이트: `talking-vocab-quiz`
  - 앞으로 별도 요청이 없으면 커밋·푸시 후 프론트엔드는 항상 Firebase Hosting에 배포한다.
  - 배포 명령: `npx firebase deploy --only hosting --project talking-vocab-quiz --non-interactive`
  - `build:firebase` predeploy가 실행되어 `authDomain`이 `talking-vocab-quiz.web.app`으로 빌드된다.
  - Firestore 규칙 변경이 있으면 같은 릴리스에서 규칙도 별도 배포한다: `npx firebase deploy --only firestore:rules --project talking-vocab-quiz --non-interactive`
  - Vercel(`https://talking-vacab-quiz.vercel.app`)은 이전/예비 경로로만 두고 기본 배포 대상으로 사용하지 않는다.
  - 배포 후에는 `https://talking-vocab-quiz.web.app/`에서 라이브 버전과 핵심 화면을 확인하고 보고에 전체 URL을 포함한다.

### 2026-04-12

- 주요 개선 사항이 있으면 **배포 전에 문서에 먼저 기록**합니다.
- 배포 전 문서 기록은 기본적으로 아래를 함께 점검합니다.
  - `docs/project-handoff.md`
  - 사용자-visible 변경이면 `src/constants/app.js`의 `APP_UPDATES`
  - 필요하면 관련 plan/spec 문서
- 즉, 앞으로는 **구현 -> 검증 -> 문서 반영 -> 버전업/배포** 순서를 기본 운영 흐름으로 봅니다.
