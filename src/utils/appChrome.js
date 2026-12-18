const HOME_LAYOUT = {
  heroVariant: "full",
  showSupportNotice: true,
  eyebrow: "Elementary English Classroom App",
  title: "AI 원어민 단어 퀴즈 쇼",
  subtitle:
    "오늘의 단어를 불러오면 듣기·말하기·게임 활동을 바로 시작할 수 있습니다.",
  focusLabel: "학생 활동 선택",
};

const COMPACT_LAYOUTS = {
  teacher: {
    eyebrow: "Curriculum Admin",
    title: "학습 자료 관리",
    subtitle: "초등학교 3~6학년 영어 YBM(최) 교과 학습 자료를 관리하세요.",
    focusLabel: "학습 자료 관리 화면",
  },
  listening: {
    eyebrow: "Listening Quiz",
    title: "듣기 퀴즈",
    subtitle: "소리를 듣고 알맞은 뜻을 골라보세요.",
    focusLabel: "듣기 퀴즈 화면",
  },
  speaking: {
    eyebrow: "Speaking Practice",
    title: "말하기 연습",
    subtitle: "영어 단어를 듣고 또렷하게 말해보세요.",
    focusLabel: "말하기 연습 화면",
  },
  "sentence-order": {
    eyebrow: "Sentence Order",
    title: "문장 순서 맞추기",
    subtitle: "문장을 듣고 단어와 문장 부호를 알맞은 순서로 놓아 보세요.",
    focusLabel: "문장 순서 맞추기 화면",
  },
  dictation: {
    eyebrow: "Dictation Quiz",
    title: "받아쓰기",
    subtitle: "소리를 듣고 영어 단어를 직접 써보세요.",
    focusLabel: "받아쓰기 화면",
  },
  matching: {
    eyebrow: "Word Matching",
    title: "단어 짝 맞추기",
    subtitle: "영단어와 뜻을 빠르게 연결해보세요.",
    focusLabel: "단어 짝 맞추기 화면",
  },
  fishing: {
    eyebrow: "Word Fishing",
    title: "단어 낚시",
    subtitle: "소리를 듣고 알맞은 뜻 카드를 낚아보세요.",
    focusLabel: "단어 낚시 화면",
  },
  spelling: {
    eyebrow: "Spelling Completion",
    title: "철자 완성 게임",
    subtitle: "가려진 철자를 보고 영어 단어를 완성해보세요.",
    focusLabel: "철자 완성 게임 화면",
  },
  typing: {
    eyebrow: "Word Typing",
    title: "영어 단어 타자",
    subtitle: "뜻을 보고 영어 단어를 정확하게 입력해보세요.",
    focusLabel: "영어 단어 타자 화면",
  },
  "bingo-host": {
    eyebrow: "Class Bingo Host",
    title: "학급 빙고 진행",
    subtitle: "단어를 부르고 학생들의 빙고 현황을 확인하세요.",
    focusLabel: "학급 빙고 진행 화면",
  },
  "bingo-join": {
    eyebrow: "Class Bingo",
    title: "빙고 참여",
    subtitle: "참여 코드를 입력하고 학급 빙고에 들어가세요.",
    focusLabel: "빙고 참여 화면",
  },
  "bingo-board": {
    eyebrow: "Class Bingo",
    title: "빙고 보드",
    subtitle: "불린 단어를 확인하며 빙고판을 완성하세요.",
    focusLabel: "빙고 보드 화면",
  },
  marble: {
    eyebrow: "Word Marble",
    title: "영단어 마블",
    subtitle: "주사위를 굴려 단어 땅을 사고, 영어 문제로 복습해요.",
    focusLabel: "영단어 마블 화면",
  },
  "space-voyage": {
    eyebrow: "Word Space Voyage",
    title: "영단어 우주 여행",
    subtitle: "우주선을 위아래로 움직여 뜻에 맞는 단어 포드를 찾아 떠나요.",
    focusLabel: "영단어 우주 여행 화면",
  },
};

export function getAppChromeLayout(view) {
  const compactLayout = COMPACT_LAYOUTS[view];
  if (!compactLayout) {
    return { ...HOME_LAYOUT };
  }

  return {
    ...compactLayout,
    heroVariant: "compact",
    showSupportNotice: false,
  };
}
