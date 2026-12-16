# 2026-12-16 Firebase Hosting 기본 배포 전환 및 v1.22.0 배포

## 확인 내용

- 기존 `https://talking-vocab-quiz.web.app/`는 2026-11-09에 배포된 구버전(`v1.20.0`)이 남아 있었습니다.
- `https://talking-vacab-quiz.vercel.app/`에는 `v1.22.0`이 배포되어 있었습니다.
- Firebase 프로젝트 `talking-vocab-quiz`에 Hosting 사이트 `talking-vocab-quiz`가 연결되어 있고 CLI 배포 권한이 있어 Firebase Hosting으로 배포할 수 있음을 확인했습니다.

## 변경 내용

- 프로젝트 기본 배포 대상을 **Firebase Hosting**으로 전환하고 프로젝트 메모리(`docs/agent-memory.md`)에 기록했습니다.
  - 기본 라이브 주소: <https://talking-vocab-quiz.web.app/>
  - 배포 명령: `npx firebase deploy --only hosting --project talking-vocab-quiz --non-interactive`
  - predeploy에서 `npm run build:firebase`가 실행되어 `authDomain`이 `talking-vocab-quiz.web.app`으로 빌드됩니다.
- `docs/OPERATIONS.md`, `docs/deployment-policy.md`, `README.md`, `docs/project-handoff.md`의 배포 기준을 Firebase Hosting 우선으로 갱신했습니다.
- Vercel은 이전/예비 경로로만 유지합니다.

## 배포 및 검증

- `npx firebase deploy --only hosting --project talking-vocab-quiz --non-interactive`로 `v1.22.0`을 Firebase Hosting에 배포했습니다.
- 배포 후 `https://talking-vocab-quiz.web.app/`에서 다음을 확인했습니다.
  - 버전 `v1.22.0`
  - `이 학습자료는 초등학교 3~6학년 영어 YBM(최) 교과서의 학습 자료입니다.` 안내문
  - 학교 검색 폼 없음
  - 3~6학년 학년 선택과 3학년 1~10단원 목록 로드
  - 빌드 결과에 `authDomain: talking-vocab-quiz.web.app`, `발음 도전하기`, `sentenceSets` 포함
- 앱 동작 변경은 없어 버전과 `APP_UPDATES`는 변경하지 않았습니다.
