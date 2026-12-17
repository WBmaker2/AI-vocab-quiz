# 2026-12-17 문장 순서 맞추기 발음 도전 음성 인식 시작 경쟁 조건 수정 (v1.24.1)

## 배경

- 6학년 7~12단원 문장 순서 맞추기에서 정답을 맞힌 뒤 `발음 도전하기`로 문장을 읽었는데, 곧바로 “음성이 인식되지 않았어요”가 표시되고 점수가 계산되지 않았습니다.
- 원인은 `src/components/sentence-order/SentencePronunciationChallenge.jsx`의 효과 순서였습니다.
  1. `마이크로 말하기`를 누르면 `setStatus("listening")`을 먼저 실행하고 `recognition.start()`를 호출합니다.
  2. 실제 브라우저의 음성 인식 `start` 이벤트는 클릭 처리와 별도 작업으로 **비동기** 도착합니다.
  3. 그 사이 React 효과가 `status === "listening"`이고 `recognition.listening === false`, 결과 후보가 비어 있는 상태를 보고 아직 시작도 하지 않은 시도를 곧바로 무음(`no-speech`) 오류로 처리했습니다.
  4. 이후 실제로 말을 해서 인식 결과가 와도 상태가 이미 `error`라 점수 계산 효과가 실행되지 않았습니다.
- 기존 스모크 테스트의 가짜 음성 인식은 `start()` 안에서 `onstart`를 **동기**로 호출해 이 경쟁 조건을 재현하지 못했습니다.

## 변경 내용

- `src/components/sentence-order/SentencePronunciationChallenge.jsx`
  - `attemptStartedRef`를 추가해 음성 인식 `listening`이 실제로 `true`가 된 뒤에만 시도가 시작된 것으로 기록합니다.
  - 인식 세션이 시작된 뒤 `listening`이 끝났고 오류가 없을 때만 결과를 평가하거나 무음 오류로 처리합니다.
  - 시작·기기 내 재시도·취소·다음 문장·오류 처리 때 `attemptStartedRef`를 초기화합니다.
  - 실제로 시작된 세션이 결과 없이 끝나면 훅의 `no-speech` 오류를 받아 기존 안내 문구를 그대로 보여줍니다.
- `tests/game-smoke.jsx`
  - `ResultSpeechRecognition`이 실제 브라우저처럼 `onstart` → `onresult`/`onend`를 비동기로 보내도록 변경했습니다.
  - `onstart` 뒤 결과 없이 종료되는 `NoSpeechRecognition`과 `sentence-pronounce-empty` 케이스를 추가했습니다.
- `scripts/game_component_smoke.mjs`
  - `sentence-pronounce`는 비동기 `onstart`에서도 100점과 “훌륭해요!”가 표시되는지 확인합니다.
  - `sentence-pronounce-empty`는 실제로 시작된 뒤 무음으로 끝났을 때만 “음성이 인식되지 않았어요”와 `다시 시도하기`가 표시되는지 확인합니다.

## 검증

- `npm test`: 통과
- `npm run lint`: 경고 0개
- `npm run test:rules`: 91개 통과
- `npm run test:activities`: 모든 활동 컴포넌트 스모크 통과 (`sentence-pronounce`, `sentence-pronounce-empty` 포함)
- `npm run build`: 통과
- `npm run test:smoke`: 통과
- `npm audit --omit=dev`: 취약점 0개

## 배포

- 커밋 `199cd19`를 `main`에 푸시하고 Firebase Hosting(`talking-vocab-quiz`)에 배포했습니다.
- 라이브 주소: <https://talking-vocab-quiz.web.app/>
- 라이브 확인: 캐시를 비운 브라우저에서 홈 버전 `v1.24.1`, `업데이트 내역` 버튼, `문장 순서 맞추기` 버튼 표시 확인
