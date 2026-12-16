# 2026-12-16 말하기 음성 인식 network 오류 대응 (v1.23.0)

## 배경

- 집에서 말하기 연습을 테스트하던 중 `speech-recognition-network-error`와 "음성 인식 서버에 연결하지 못했습니다" 안내가 표시되었습니다.
- 기존 안내는 학교망 차단·핫스팟 확인을 중심으로 설명하고, Chrome 계열의 다른 브라우저(웨일·브레이브·오페라 등)도 모두 Chrome으로 인식해 같은 문구를 보여 주었습니다.
- Chrome의 기본 Web Speech API는 구글 음성 서버(`speech-api`)에 연결해야 동작하므로, 서버 연결이 막히면 앱 안에서 이어서 연습할 대안이 필요했습니다.

## 확인 결과

- Vercel 배포는 오늘 빌드된 `v1.22.0`으로 최신 코드였고, Firebase Hosting도 `v1.22.0`이 배포되어 있었습니다.
- 개발 Mac의 네트워크에서 Chrome for Testing 149로 구글 음성 서버 연결을 확인한 결과 `speech-api/full-duplex/v1` 요청과 인식 결과가 정상적으로 오갔습니다. 즉 집 네트워크 전체가 구글 음성 서버를 차단하는 상황은 아니었습니다.
- Chrome 139 이상은 `SpeechRecognition.available()`·`install()`과 `processLocally`로 기기 내 음성 인식을 지원하지만 앱은 이를 사용하지 않고 있었습니다.
- 온라인 인식이 `network`로 실패해도 미지원 브라우저 전용으로 만들어 둔 기기 내 Whisper 연습 화면은 나타나지 않았습니다.

## 변경 내용

- `useSpeechRecognition`에 기기 내 음성 인식 모드 추가
  - `SpeechRecognition.available`/`install` 지원 여부를 감지하고, 사용자가 버튼을 누를 때 언어 팩을 준비한 뒤 `processLocally = true`로 다시 시작합니다.
  - 성공한 언어·품질 조합은 `localStorage`에 기억해 다음부터는 처음부터 기기 내 인식으로 시작합니다.
  - 기기 내 인식이 실패(`service-not-allowed`, `language-not-supported`, `network`)하면 설정 오류로 안내하고 온라인 인식으로 되돌립니다. 기기 내 인식 중에는 JSGF 문법을 비웁니다.
  - 인식 시작 전에 대기 중인 준비 작업을 취소할 수 있도록 작업 토큰을 추가했습니다.
- 말하기 연습·발음 도전 화면에서 `network`/`service-unavailable` 오류가 나면 "기기에서 음성 인식으로 계속하기" 버튼을 표시합니다.
- `network`/`service-unavailable`/`local-unavailable` 오류일 때 기존 `OfflineSpeechFallback`(기기 내 Whisper, 실험적·점수 미반영)을 같은 화면에 표시하고 문구를 오류 상황에 맞게 바꿨습니다.
- 브라우저 감지 확장: 웨일·브레이브·오페라·비발디·삼성 인터넷을 Chrome과 구분해 안내합니다.
- 오류 안내 문구를 학교망 중심에서 벗어나 집·학교 공통 점검(광고 차단 확장, 시크릿 창, VPN·보안 프로그램·DNS, 최신 업데이트, 다른 브라우저)과 기기 내 인식 대안으로 정리했습니다.
- 설정 오류 목록에 `speech-recognition-local-unavailable`, `speech-recognition-language-not-supported`를 추가해 실패 횟수로 세지 않습니다.

## 검증

- `npm test` (284개 통과)
- `npm run lint` (경고 0)
- `npm run test:activities` (말하기 네트워크 오류 → 기기 내 인식 재시도 스모크 포함)
- `npm run test:rules`
- `npm run build`
- `npm run test:smoke`
- `npm audit --omit=dev`
