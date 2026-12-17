# 2026-12-17 첫 화면 음성 문제 해결 팝업 추가 (v1.25.0)

## 배경

- 학생이 학습 중 STT(말하기 인식)나 TTS(듣기 소리)가 동작하지 않을 때, 첫 화면으로 돌아와 무엇을 준비해야 하는지 한곳에서 안내받을 수 있어야 했습니다.
- 기존에는 말하기·듣기 화면의 오류 문구가 상황별로 흩어져 있었고, 영어 음성 인식 팩이나 실험용 오프라인 인식 모델을 미리 내려받을 수 있는 진입점이 없었습니다.

## 변경 내용

- **첫 화면 `음성 문제 해결` 버튼과 팝업 추가**
  - `src/App.jsx`: Hero 영역의 `업데이트 내역` 옆에 `음성 문제 해결` 버튼을 추가하고 `SpeechHelpModal`을 연결했습니다. 팝업의 `학습 다시 시작하기`를 누르면 창을 닫고 학생 활동 시작 카드로 스크롤·초점을 이동합니다.
  - `src/components/ModeSelector.jsx`: 학생 활동 시작 카드에 `tabIndex={-1}`을 추가해 필요할 때 초점을 받을 수 있게 했습니다.
  - `src/components/SpeechHelpModal.jsx`: 현재 기기의 TTS·STT·영어 음성 인식 팩 상태를 보여 주고 아래 기능을 제공합니다.
    - **영어 음성 인식 팩 다운로드**: Chrome·Edge의 `SpeechRecognition.available()`/`install()`로 기기 내 영어 음성 인식 팩을 확인·다운로드합니다.
    - **실험용 오프라인 인식 모델 내려받기**: 기기 내 인식 팩을 쓸 수 없는 브라우저용으로 기존 실험적 연습(점수 미반영)에 쓰는 작은 인식 모델을 미리 받습니다.
    - **영어 발음 소리 테스트**: 온라인 원어민 MP3를 먼저 재생하고, 실패하면 기기 TTS로 재생해 소리와 영어 음성 상태를 바로 확인합니다.
    - **운영체제별 영어 음성 설치 안내**: Windows, Mac, Chromebook, Android, iPhone·iPad, Linux에 맞는 영어 음성 내려받기 순서를 보여 줍니다.
    - **Chrome·Edge 내려받기 링크**와 자주 겪는 문제(마이크 권한, 광고 차단 확장, 시크릿 창 등) 점검 목록을 제공합니다.
  - `src/components/speech-help/`: 상태 카드, STT 안내 카드, TTS 안내 카드, Chrome·Edge 안내 카드, 상태별 문구를 파일로 나눠 팝업 코드를 읽기 쉽게 정리했습니다.
  - `src/utils/speechHelp.js`: 운영체제 감지, 브라우저 안내 문구, 운영체제별 영어 음성 설치 안내, 오프라인 모델 진행률 문구, 다운로드 링크를 분리했습니다.
  - `src/utils/onDeviceSpeech.js`: `downloadOnDeviceSpeechPack()`을 추가해 다운로드 결과(이미 준비됨·설치 완료·사용 불가·지원 안 함·실패)를 구체적으로 돌려주고, 기존 `prepareOnDeviceSpeech()`가 이를 재사용하도록 정리했습니다.
  - `src/styles/speechHelp.css`: 팝업 전용 스타일을 추가하고 `src/main.jsx`에서 불러옵니다. 좁은 화면에서는 버튼과 안내 카드가 세로로 쌓입니다.
  - 팝업을 여는 순간에는 `SpeechRecognition.available()`을 자동 호출하지 않고, 다운로드 버튼을 눌렀을 때만 확인·다운로드합니다. 일부 환경에서 자동 확인이 멈추는 문제를 피하기 위해서입니다.
- **오류 안내에서 첫 화면 팝업으로 연결**
  - `src/components/speaking/speakingMessages.js`: Safari 제한, 기기 내 음성 인식 불가, 네트워크 오류 안내에 첫 화면 `음성 문제 해결` 버튼 안내를 추가했습니다.
  - `src/components/SpeechVoiceWarning.jsx`: 영어 음성이 없거나 원어민 음원 재생에 실패했을 때 첫 화면 `음성 문제 해결` 버튼을 확인하도록 안내했습니다.
- **버전과 테스트**
  - `package.json`, `package-lock.json`, `src/constants/app.js`: `v1.25.0` 업데이트 내역을 추가했습니다.
  - `src/utils/speechHelp.test.js`: 운영체제 감지, 설치 안내, 브라우저 안내, 다운로드 링크, 진행률 문구 테스트를 추가했습니다.
  - `src/components/speech-help/speechHelpCopy.test.js`: 음성 인식 팩 상태별 안내 문구·버튼 라벨·색상 톤 테스트를 추가했습니다.
  - `src/utils/onDeviceSpeech.test.js`: 음성 인식 팩 다운로드 결과별 테스트를 추가했습니다.
  - `scripts/playwright_smoke.js`: 첫 화면 `음성 문제 해결` 버튼, 팝업 열기·접근성 검사, `학습 다시 시작하기` 후 학생 카드 초점 이동, Esc 닫기를 확인합니다.

## 검증

- `npm test`: 310개 통과
- `npm run lint`: 경고 0개
- `npm run test:rules`: 91개 통과
- `npm run test:activities`: 모든 활동 컴포넌트 스모크 통과
- `npm run build`: 통과
- `npm run test:smoke`: 통과
- `npm audit --omit=dev`: 취약점 0개

## 배포

- 커밋 `f23d3c6`를 `main`에 푸시하고 Firebase Hosting(`talking-vocab-quiz`)에 배포했습니다.
- 라이브 주소: <https://talking-vocab-quiz.web.app/>
- 라이브 확인:
  - 홈 버전 `v1.25.0`, Hero의 `음성 문제 해결` 버튼 표시
  - `음성 문제 해결` 팝업에서 상태 카드(듣기·TTS, 말하기·STT, 영어 음성 인식 팩)와 STT·TTS 안내 카드 표시, `닫기`로 닫힘
  - `영어 음성 인식 팩 다운로드` 클릭 후 상태가 `준비됨`으로 바뀌고 준비 완료 안내 표시
  - `학습 다시 시작하기` 클릭 시 팝업이 닫히고 학생 활동 시작 카드 안으로 초점 이동
