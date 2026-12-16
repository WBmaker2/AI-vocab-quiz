# 2026-12-15 문장 순서 맞추기 퀴즈 추가 및 YBM(최) 교과 전용 전환 (v1.22.0)

## 변경 요약

- 학습 자료를 `초등학교 3~6학년 영어 YBM(최) 교과서` 전용으로 전환했습니다.
  - 첫 화면에서 학교 검색·선생님 선택 과정을 없애고 학년과 단원만 선택합니다.
  - 첫 화면 학생 카드에 `이 학습자료는 초등학교 3~6학년 영어 YBM(최) 교과서의 학습 자료입니다.` 안내문을 표시합니다.
  - 공개된 YBM(최) 교과 단어·문장 세트를 학년·단원 기준으로 바로 조회합니다.
  - 다른 학교 단어카드 복사, 출판사 선택, 학교 이름 기반 등록·수정 UI를 삭제하고 관리자 이름만 관리합니다.
  - 관리자·학생 리더보드와 개인 기록은 `ybm-choi-curriculum` 범위를 사용합니다.
- 관리자 화면에 `문장 순서` 탭을 추가했습니다.
  - 단원별 핵심 문장 입력·수정·삭제·순서 변경·TTS 미리듣기·학생 공개
  - 같은 학년의 여러 단원 선택 또는 학년 전체 단원을 한 화면에서 일괄 등록
  - 기존 문장에 추가하기(기본)와 입력한 내용으로 교체하기, 교체 전 삭제 수 확인
  - 문장 세트 전체 삭제, 30문장·20단원 저장 한도, 마지막 종료 문장 부호 필수 검증
- 학생 홈의 `기본 학습` 영역에 `문장 순서 맞추기` 버튼을 추가했습니다.
  - 학년·단원을 고르고 `단어 세트 불러오기`를 누르면 해당 단원의 공개 문장 세트와 같은 학년의 공개 문장 단원 목록을 함께 불러옵니다.
  - `문장 순서 맞추기` 버튼을 누르면 단어 짝 맞추기처럼 같은 학년의 문장 단원을 체크박스로 선택할 수 있고, 단어 세트를 불러온 단원의 문장이 기본으로 체크됩니다.
  - 다른 단원도 함께 체크하면 선택한 단원들의 공개 문장을 모아 문제를 출제합니다. 공개 문장이 있는 단원이 학년에 하나도 없으면 버튼이 비활성화됩니다.
- 문장 순서 맞추기 활동을 추가했습니다.
  - 소리 준비 후 문장을 TTS로 자동 1회 재생하고 다시 듣기·읽기 속도 조절을 지원합니다.
  - 단어 버튼과 마지막 종료 문장 부호(`.`, `?`, `!`) 버튼을 섞어 제시합니다.
  - Pointer Events 기반 드래그로 답안 배치·재정렬·되돌리기를 지원하고, 클릭·탭·Enter/Space·←/→ 키 조작을 함께 제공합니다.
  - 확인 전 모든 카드를 답안에 놓아야 하며, 오답 시 재시도 횟수를 기록하고 정답 시 문장을 다시 들려줍니다.
  - 결과 화면에서 전체 문장 수, 한 번에 맞힌 문장 수, 첫 시도 정답률, 다시 시도 횟수를 보여 줍니다.
- 문장 순서 맞추기 정답 직후 `발음 도전하기` 활동을 추가했습니다.
  - 말하기 연습과 같은 브라우저 STT(`useSpeechRecognition`, en-US, 최대 후보 3개, 중간 인식 표시)를 문장 단위로 재사용합니다.
  - 축약형·숫자 표현·문장 부호를 정리한 뒤 목표 문장과 인식 후보를 단어 단위 편집 거리로 비교해 100점 만점 정확도를 계산합니다.
  - 점수 구간별 격려 문구와 단어별 인식 결과(정확·다르게 인식·누락), 추가로 인식된 단어, 인식된 문장을 보여 줍니다.
  - 다시 발음하기, 건너뛰고 다음 문장으로 이동, 마이크 권한·네트워크·미지원 브라우저 안내를 지원합니다.
  - v1은 발음 점수를 개인 성장 기록·리더보드에 저장하지 않고 활동 세션 안에서만 보여 줍니다.
- Firestore에 `sentenceSets` 컬렉션과 보안 규칙을 추가했습니다.
  - 문장 세트는 단어 세트와 분리되어 공개 상태와 저장 흐름이 서로 영향을 주지 않습니다.
  - 승인된 소유 교사만 자기 학교 범위에서 쓰기·삭제할 수 있고, 학생은 공개된 문장 세트만 읽을 수 있습니다.
  - 교사 계정 삭제 시 문장 세트도 함께 정리하고, 교사 이름 메타데이터 동기화에 문장 세트를 포함합니다.

## 주요 파일

- 교과 상수·조회: `src/constants/curriculum.js`, `src/lib/firebaseVocabulary.js`, `src/lib/firebaseSentenceSets.js`
- 문장 규칙·보드 상태: `src/utils/sentenceParsing.js`, `src/utils/sentenceBoard.js`, `src/utils/sentenceUnitPlan.js`, `src/utils/sentenceBatchPlan.js` (`sentenceOrder.js`, `sentenceSetManager.js`에서 재수출)
- 발음 도전 평가: `src/utils/sentencePronunciation.js`, `src/components/sentence-order/SentencePronunciationChallenge.jsx`
- 브라우저 음성 인식: 기존 `src/hooks/useSpeechRecognition.js`, `src/components/speaking/speakingMessages.js` 재사용
- Firestore: `src/lib/firebaseSentenceSets.js`, `firestore.rules`, `src/lib/firebaseSchools.js`
- 훅: `src/hooks/student/useStudentSentenceLibrary.js`, `src/hooks/teacher/useTeacherSentenceManager.js`, `src/hooks/teacher/useTeacherSentenceSingleEditor.js`, `src/hooks/teacher/useTeacherSentenceBulkEditor.js`, `src/hooks/useVocabularyLibrary.js`
- 학생 화면: `src/components/SentenceOrderQuiz.jsx`, `src/components/sentence-order/*`, `src/components/ModeSelector.jsx`, `src/App.jsx`, `src/hooks/student/useStudentSetLoader.js`, `src/hooks/student/useStudentSentenceLibrary.js`, `src/hooks/useVocabularyLibrary.js`
- 관리자 화면: `src/components/teacher/TeacherSentenceTab.jsx`, `src/components/teacher/SentenceSingleEditor.jsx`, `src/components/teacher/SentenceBulkEditor.jsx`, `src/components/teacher/TeacherBulkTab.jsx`, `src/components/teacher/TeacherManageTab.jsx`, `src/components/teacher/TeacherProfileSection.jsx`, `src/components/teacher/TeacherWorkspaceGates.jsx`, `src/components/TeacherWorkspace.jsx`
- 스타일: `src/styles/sentenceOrder.css`, `src/main.jsx`
- 테스트: `src/utils/sentenceOrder.test.js`, `src/utils/sentenceSetManager.test.js`, `src/lib/firebaseSentenceSets.test.js`, `tests/firestore.rules.test.js`, `tests/game-smoke.jsx`, `scripts/game_component_smoke.mjs`

## 검증 결과

- `npm test`: 273개 통과
- `npm run lint`: 경고 0개
- `npm run test:rules`: Firestore 에뮬레이터 규칙 테스트 91개 통과
- `npm run test:activities`: 문장 순서 학생 활동·발음 도전 STT 모의 흐름·문장 단원 선택 패널·관리자 문장 등록 포함 활동 스모크 통과
- `npm run build`: 프로덕션 빌드 통과
- `npm run test:smoke`: 홈 교과 안내문·학년/단원 선택·학교 검색 제거·관리자 진입·업데이트 내역·반응형·axe 접근성 스모크 통과
- `npm audit --omit=dev`: 0 vulnerabilities (`protobufjs`를 `^7.6.6`으로 고정하는 기존 override 방식의 보안 패치 포함)
- 운영 Firestore의 공개 YBM(최) 단어 세트를 학년·단원 기준으로 직접 조회해 3학년 10개 단원과 1단원 11개 단어가 정상 로드되는 것을 확인했습니다.
- 브라우저에서 문장 순서 활동을 390px 폭과 데스크톱 폭으로 확인했으며 가로 넘침이 없고 실제 포인터 드래그로 카드가 답안에 배치되는 것을 확인했습니다.

## 배포 참고

- Firestore 규칙 변경(`sentenceSets` 추가)이 포함되어 있으므로 프론트엔드 배포 전에 `firestore.rules`를 먼저 배포해야 합니다. 규칙 추가는 기존 컬렉션에 영향을 주지 않습니다.
- 기존 운영 단어 세트 44개는 모두 `와이비엠 최희경` 출판사로 공개되어 있어 데이터 이관 없이 학년·단원 직접 조회로 바로 사용할 수 있습니다.
- 학생 리더보드·개인 기록 범위가 `ybm-choi-curriculum`으로 바뀌므로 기존 학교 기준 리더보드 기록은 새 범위에 표시되지 않습니다.
- 2026-12-15에 `firebase deploy --only firestore:rules --project talking-vocab-quiz`로 Firestore 규칙을 운영 환경에 먼저 배포했습니다. 배포 후 비로그인 상태에서 `sentenceSets` 공개 문서 쿼리가 권한 오류 없이 성공하는 것을 확인했습니다.
- 2026-12-15에 `main` 브랜치를 push하고 Vercel production에 `v1.22.0`을 배포했습니다. 배포 후 https://talking-vacab-quiz.vercel.app 에서 버전 `v1.22.0`, YBM(최) 교과서 안내문, 학년(3~6학년)·단원 선택, 학교 검색 제거를 확인했습니다.
- 2026-12-16에 기본 배포 주소를 Firebase Hosting으로 전환하고 https://talking-vocab-quiz.web.app/ 에 `v1.22.0`을 배포했습니다. 자세한 내용은 [`docs/changes/2026-12-16-firebase-hosting-primary.md`](2026-12-16-firebase-hosting-primary.md)를 참고하세요.
