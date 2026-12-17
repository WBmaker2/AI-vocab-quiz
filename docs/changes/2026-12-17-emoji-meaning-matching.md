# 2026-12-17 한국어 뜻을 반영한 단어 그림 매칭 및 이모지 보완 (v1.24.0)

## 배경

- 단어 그림은 영어 철자만 보고 `getWordEmoji(word)`로 정해져 한국어 뜻이 다른 단어에 엉뚱한 그림이 붙었습니다.
  - 예: `bat`(야구 방망이) → 🦇(박쥐), `fly`(날다) → 🪰(파리), `watch TV` → ⌚(손목시계), `baseball park` → 🏞️(공원)
- 운영 Firestore의 공개 단어 세트 44개(3~6학년, 561개 문항, 단어+뜻 518쌍)를 읽어 전수 점검했습니다.
  - 기존에는 518쌍 중 419쌍에만 그림이 있었고, 96개 영어 단어(99쌍)에 그림이 없었습니다.
  - 뜻과 그림이 맞지 않던 30쌍을 찾아 고쳤습니다.
- 그림은 별도 이미지 파일 없이 용량이 작은 유니코드 이모지만 사용합니다.

## 변경 내용

- `src/utils/wordEmoji.js`
  - `getWordEmoji(word, meaning)`가 한국어 뜻을 받아 먼저 뜻 기반 규칙을 확인하고, 없으면 기존 영어 단어 기반 이모지를 찾도록 확장했습니다.
  - 규칙은 `contains`(뜻에 포함), `exclude`(제외), `pattern`(정규식)을 지원합니다.
  - 복수형·진행형처럼 원형으로 되돌아가는 단어에서도 뜻 기반 규칙이 적용됩니다. (`bats` 야구 방망이 → 🏏)
- `src/components/WordImage.jsx`
  - 단어 그림을 그릴 때 `item.word`와 함께 `item.meaning`도 전달합니다.
- `src/utils/wordEmojiData.js`
  - **뜻에 따라 그림이 달라지는 규칙 추가** (`WORD_EMOJI_MEANING_RULES`)
    - `bat`(야구·방망이·배트 → 🏏), `fly`(날다 → 🕊️), `watch`(보다·시청 → 👀), `orange`(주황 → 🟠), `cold`(감기 → 🤧), `hot`(매운 → 🌶️), `cook`(요리사 → 🧑‍🍳), `letter`(글자·문자 → 🔤), `last`(지난 → ⏪), `take`(사다 → 🛒), `took`(사진을 찍었다 → 📷), `old`(나이가 ~인 → 🎂)
    - 그 밖에 `light`, `close`, `park`, `ring`, `bow`, `wave`, `tie`, `suit`, `fan`, `toast`, `mouse`, `ruler`, `cricket`, `pepper`, `hard`, `kind`, `right`, `left`, `second`, `spring`, `fall`, `march`, `may`, `present`, `grade`의 뜻별 규칙을 추가했습니다.
  - **단어 하나만으로 그림이 잘못 붙던 어구 보완**
    - `watch TV` → 📺, `not bad` → 👌, `clean the park` → 🧹, `go straight` → ⬆️, `fly a drone` → 🚁, `sit here` → 🪑, `take a bath` → 🛁, `take a picture` → 📷, `draw a picture` → 🎨, `baseball park` → 🏟️, `look like` → 👀, `soccer player` → ⚽, `see a soccer game` → ⚽, `use less plastic` → ♻️, `space station` → 🛰️, `sleeping bag` → 🛌
    - `bus stop`을 🚌에서 🚏로, `water bottle`을 🚰에서 🧴로 바꿨습니다.
  - **그림이 없던 교과서 단어 95개 보완**
    - 나라 이름(🇰🇷🇦🇺🇧🇷🇨🇦🇫🇷🇰🇪🇻🇳), 12개월(📅), 불규칙 과거형(`ate`·`bought`·`built`·`drew`·`made`·`met`·`rode`·`saw`·`swam`·`took`·`went`·`wrote` 등), 서수·수 표현, 생활 단어(`glove`, `shoe`, `pianist`, `subject`, `festival`, `fever`, `headache`, `toothache`, `medicine`, `curly`, `straight`, `traditional` 등)을 추가했습니다.
    - `Fig`(무화과)는 알맞은 이모지가 없어 엉뚱한 그림을 붙이지 않고 비워 두었습니다. (공개 단어 561개 중 그림이 있는 문항 560개)
- `src/utils/wordEmoji.test.js`
  - 뜻에 따른 구분, 어구 보완, 새로 보완한 교과서 단어, 복수형·진행형 뜻 규칙 회귀 테스트를 추가했습니다.
- `tests/game-smoke.jsx`, `scripts/game_component_smoke.mjs`
  - `WordImage`가 뜻을 반영해 `bat`(야구 방망이)=🏏, `bat`(박쥐)=🦇, `fly`(날다)=🕊️, `orange`(주황)=🟠를 표시하고 `fig`는 그림을 표시하지 않는지 확인하는 `word-image-meaning` 스모크 케이스를 추가했습니다.

## 검증

- `npm test`: 301개 통과
- `npm run lint`: 경고 0개
- `npm run test:rules`: 91개 통과
- `npm run test:activities`: 모든 활동 컴포넌트 스모크 통과 (`word-image-meaning` 포함)
- `npm run build`: 통과
- `npm run test:smoke`: 통과
- `npm audit --omit=dev`: 취약점 0개

## 배포

- 커밋 `6f0c9ba`를 `main`에 푸시하고 Firebase Hosting(`talking-vocab-quiz`)에 배포했습니다.
- 라이브 주소: <https://talking-vocab-quiz.web.app/>
- 라이브 확인: 홈 버전 `v1.24.0`, `업데이트 내역` 버튼, YBM(최) 교과서 안내문 표시 확인
