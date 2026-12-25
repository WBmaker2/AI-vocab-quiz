# 운영 기준 문서

- 최종 갱신: 2026-12-25
- 현재 버전: `v1.35.0`
- 라이브 주소: <https://talking-vocab-quiz.web.app/>
- Firebase 프로젝트: `talking-vocab-quiz`

이 문서는 현재 운영·배포·검증 기준의 **단일 출처**입니다. README, handoff, PRD, deployment policy가 서로 다르게 설명할 경우 이 문서를 우선합니다.

## 1. 배포 대상

| 구분 | 상태 | 주소 |
|---|---|---|
| Firebase Hosting | **기본 운영 대상** | https://talking-vocab-quiz.web.app |
| Vercel production | 이전/예비 경로 | https://talking-vacab-quiz.vercel.app |
| Firestore | 운영 데이터 | Firebase 프로젝트 `talking-vocab-quiz` |

- 앱 코드는 Firebase Hosting 사이트 `talking-vocab-quiz`에 배포합니다.
- 기본 배포 명령은 `npx firebase deploy --only hosting --project talking-vocab-quiz --non-interactive`입니다. predeploy로 `npm run build:firebase`가 실행되어 `authDomain`이 `talking-vocab-quiz.web.app`으로 빌드됩니다.
- Vercel은 이전/예비 경로로만 유지하고, 별도 요청이 없으면 새 배포 대상으로 사용하지 않습니다.
- Firestore 규칙은 Hosting 배포와 별개로 `firebase deploy --only firestore:rules`로 배포합니다.

## 2. 릴리스 순서

1. 코드 수정
2. 사용자-visible 변경이면 `src/constants/app.js`의 `APP_UPDATES`에 항목 추가
3. `docs/changes/YYYY-MM-DD-*.md`에 변경 기록
4. 아래 검증 명령 실행
5. `git status`, `git diff` 확인 후 의도한 파일만 커밋
6. 원격 브랜치에 push
7. Firebase Hosting 배포 (`npx firebase deploy --only hosting --project talking-vocab-quiz --non-interactive`)
8. Firestore 규칙이 바뀌었다면 Firebase 규칙 배포 (`npx firebase deploy --only firestore:rules --project talking-vocab-quiz --non-interactive`)
9. https://talking-vocab-quiz.web.app/ 라이브 버전·핵심 활동 확인

## 3. 필수 검증

```bash
npm test
npm run lint
npm run test:rules
npm run test:activities
npm run build
npm run test:smoke
npm audit --omit=dev
```

- `npm test`: `src/**/*.test.js`를 자동 수집해 실행
- `npm run lint`: 경고 0개 기준 (`--max-warnings=0`)
- `npm run test:rules`: Firestore Emulator 기반 보안 규칙 테스트
- `npm run test:activities`: 듣기·말하기·문장 순서 맞추기·발음 도전·짝 맞추기·낚시·철자·타자·받아쓰기·빙고·영단어 마블·영단어 우주 여행·관리자 게임 버튼 설정·관리자 탭·관리자 문장 등록·오류 경계 스모크
- `npm run test:smoke`: 빌드 결과 홈/교사 진입·업데이트 모달·반응형 스모크 + axe WCAG 2 A/AA 접근성 검사
- `npm run test:games`: 기존 낚시·타자 중심 스모크 (현재 `test:activities`와 같은 스크립트)

## 4. CI

| job | 내용 |
|---|---|
| `unit-build-smoke` | audit, unit test, build, browser smoke |
| `static-checks` | ESLint `no-undef` 포함 정적 검사, 경고 0개 기준 |
| `game-smoke` | 학생 활동·교사 탭·오류 경계 컴포넌트 스모크 |
| `firestore-rules` | Firestore Emulator 규칙 테스트 |

- `@grpc/grpc-js`, `protobufjs` audit 항목은 `package.json` override로 고정한다.
- audit에서 실패하면 unit/build/smoke가 skip되므로 audit 단계가 먼저 통과해야 한다.

## 5. 오류·관측성

### 사용자 안내

- Firebase 권한·네트워크·저장 오류는 `src/utils/appError.js`에서 한국어로 변환한다.
- 활동 렌더링 오류는 `AppErrorBoundary`가 활동 단위로 잡고 “다시 시도”·“홈으로”를 제공한다.
- 원문 오류를 UI에 그대로 노출하지 않는다.

### 수집

- `VITE_ERROR_REPORT_URL`: 브라우저 오류·Web Vitals를 받을 수집 엔드포인트
- `VITE_SENTRY_DSN`: 설정 시 `@sentry/react`를 동적 로드해 Sentry/GlitchTip으로 전송
- 수집 항목: `error`, `unhandledrejection`, Error Boundary, LCP/CLS/INP/TTFB
- 수집에는 버전, URL, view, userAgent만 포함하고 학생 이름·단어 기록은 보내지 않는다.

## 6. 데이터·보안 기준

- 학생 개인 기록은 기기 전용 capability 토큰으로 보호한다.
- `studentProfiles`는 문서가 없을 때만 get을 허용하고 기존 문서는 전체 검증한다.
- 모든 Firestore 읽기·쓰기는 이메일이 확인된 학교 Google 계정(`@dc.es.kr`)만 허용한다. 규칙의 `isSchoolMember()`가 기준이고, 화면의 `SchoolAccessGate`는 안내 역할이다. 도메인을 바꿀 때는 `firestore.rules`와 `src/utils/schoolAccount.js`를 함께 고친다.
- 승인된 관리자도 학교 계정이어야 한다. 학교 밖 계정으로 만든 관리자 문서는 더 이상 쓸 수 없다.
- 로그인한 학교 구성원끼리는 리더보드의 이름이 보인다(2026-12-25 사용자 결정). 학교 계정끼리의 리더보드·오답 리포트 쓰기는 작성자별로 구분하지 않는다.
- 일부 쓰기 규칙은 요청당 1,000개 식 한도에 가깝다. 규칙에 조건을 더할 때는 4x4 빙고 완성, 철자 리더보드 교사 수정, 학생 기록 업데이트 테스트를 꼭 확인한다.
- 교사 승인은 현재 Firebase Console/Admin SDK 수동 승인이다.
- Firestore 규칙 변경 시 `npm run test:rules` 필수.

### 배포 보안 헤더

- `vercel.json`과 `firebase.json`의 `hosting.headers`가 같은 보안 헤더를 설정한다.
  - `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`
  - `Permissions-Policy`: 마이크는 same-origin만 허용
  - `Cross-Origin-Opener-Policy: same-origin-allow-popups`: Google 로그인 팝업 유지
  - `Strict-Transport-Security`
- `tests/security-headers.test.js`가 두 설정 파일의 필수 헤더를 검사한다.

### App Check

- `VITE_FIREBASE_APP_CHECK_SITE_KEY`가 있을 때만 reCAPTCHA v3 provider를 지연 초기화한다.
- `VITE_FIREBASE_APP_CHECK_DEBUG_TOKEN`은 로컬 디버깅 전용이며 운영 빌드에 넣지 않는다.
- 코드는 연결 지점만 제공한다. Firebase Console에서 App Check provider 등록과 enforcement를 별도로 켜야 실제 차단이 시작된다.

## 7. 문서 지도

| 문서 | 역할 |
|---|---|
| `docs/OPERATIONS.md` | 현재 운영·배포·검증 기준 (최우선) |
| `README.md` | 개발 시작과 공통 명령 |
| `docs/firebase-architecture.md` | Firestore 데이터 구조 |
| `docs/deployment-policy.md` | 배포 정책 |
| `docs/project-handoff.md` | 새 세션용 프로젝트 요약 |
| `docs/improvement-ideas.md` | 향후 개선 아이디어 전체 목록 |
| `docs/changes/` | 날짜별 변경 기록 |
| `src/constants/app.js` | 사용자에게 보이는 업데이트 내역 |

## 8. 알려진 제약

- 브라우저 TTS/STT 품질은 기기·브라우저에 따라 다르다.
- Chrome·Edge의 기본 온라인 STT는 구글 음성 서버 연결이 필요하다. 연결 실패(network) 시 브라우저가 지원하면 기기 내 음성 인식(언어 팩 1회 준비)으로 재시도하고, 지원하지 않으면 기기 내 Whisper(실험적, 점수 미반영)를 대안으로 제공한다.
- Safari 음성 인식은 실험적이며 fallback이 필요하다.
- 학생 기록은 브라우저 저장소를 지우면 새 기록으로 시작한다.
- 앱은 `초등학교 3~6학년 영어 YBM(최) 교과서` 전용 학습 자료다. 학생은 첫 화면에서 학교·선생님을 선택하지 않고 학년과 단원만 선택한다.
- 학생 단어 세트 조회는 `vocabularySets`에서 `published == true`, `grade`, `unit`, `publisher == "와이비엠 최희경"` 조건으로 수행한다. 같은 단원에 공개 세트가 여러 개면 가장 최근 수정된 세트를 사용한다.
- 학생 문장 세트 조회는 `sentenceSets`에서 `published == true`, `grade`, `unit` 조건으로 수행하며, 같은 단원에 여러 세트가 있으면 가장 최근 수정된 세트를 사용한다.
- 리더보드·개인 기록·약점 단어·학생 활동 범위는 `ybm-choi-curriculum` 단일 교과 범위를 사용한다. 기존 학교 기준 리더보드 기록은 새 범위에 표시되지 않는다.
- 문장 순서 맞추기 v1은 세션 결과만 보여 주며 개인 성장 기록·리더보드에는 저장하지 않는다.
- `sentenceSets`는 공개된 문서만 학생이 읽을 수 있고, 쓰기·삭제는 승인된 소유 관리자로 제한한다.
- 학생 첫 화면의 `우주 여행`(정식 이름 `영단어 우주 여행`)과 `영단어 마블` 진입 버튼은 `gameSettings/{grade}`의 `spaceVoyage`·`marble` 값으로 학년별 표시 여부를 정한다. 문서가 없으면 두 버튼 모두 표시하며, 설정을 읽지 못하면 기본값(표시)으로 동작한다. 학생 화면 버튼 순서는 `우주 여행` → `영단어 마블`이다.
- `gameSettings`는 누구나 읽을 수 있고, `teachers/{uid}.isActive == true`인 관리자만 학년 문서를 만들거나 저장할 수 있다. `updatedBy`는 로그인한 관리자 uid와 같아야 하며 삭제는 허용하지 않는다.
- `schools` 컬렉션과 기존 학교·출판사 필드는 이전 데이터 호환을 위해 남아 있지만 새 화면에서는 등록·선택하지 않는다.
- 익명 쓰기는 학교 계정 로그인으로 막았다. 작성자별 쓰기 제한은 학급/학생 식별자 도입 이후로 미뤘다.
- 교사 승인·학교명 변경·데이터 정리는 아직 관리자 콘솔이 없다.
- 학급 빙고 참여 코드는 숫자 6자리로 생성한다. 이전에 만들어진 영문·숫자 혼합 코드 세션은 새 참여 화면에서 입력할 수 없으므로 새 세션을 시작해야 한다.
- 같은 뜻을 가진 단어가 한 세트에 여러 개 있으면 짝 맞추기와 단어 낚시는 뜻을 기준으로 정답을 판정하고, 낚시 오답 카드는 뜻 기준으로 중복을 제거한다.
- 말하기 연습에서 마이크 권한·기기·네트워크 같은 설정 오류로 건너뛴 단어는 세션 오답 복습과 약점 단어 리포트에 넣지 않는다.
- 듣기 퀴즈의 단어 그림은 힌트용 장식으로만 표시하고 화면 낭독기에는 영어 단어를 읽어주지 않는다.
