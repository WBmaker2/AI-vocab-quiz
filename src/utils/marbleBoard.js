export const MARBLE_BOARD_SIZE = 24;
export const MARBLE_STARTING_CASH = 10000;
export const MARBLE_START_REWARD = 500;
export const MARBLE_BONUS_REWARD = 300;
export const MARBLE_SELL_RATE = 0.6;
export const MARBLE_MIN_PLAYERS = 2;
export const MARBLE_MAX_PLAYERS = 4;
export const MARBLE_MAX_NAME_LENGTH = 12;
export const MARBLE_DEFAULT_ROUNDS = 20;
export const MARBLE_ROUND_OPTIONS = [8, 12, 16, 20];

export const MARBLE_TOKENS = [
  { id: "fox", label: "여우", icon: "🦊", color: "#d9480f" },
  { id: "panda", label: "판다", icon: "🐼", color: "#1c64d8" },
  { id: "rabbit", label: "토끼", icon: "🐰", color: "#c2255c" },
  { id: "bear", label: "곰", icon: "🐻", color: "#2b8a3e" },
];

function propertySpace({
  index,
  name,
  icon,
  price,
  row,
  column,
}) {
  return {
    index,
    type: "property",
    name,
    icon,
    row,
    column,
    price,
    rent: Math.round(price * 0.2),
    tier: String(price),
  };
}

export const MARBLE_SPACES = [
  {
    index: 0,
    type: "start",
    name: "출발",
    icon: "🚩",
    row: 7,
    column: 7,
    description: `지나가거나 도착하면 +$${MARBLE_START_REWARD.toLocaleString("en-US")}`,
  },
  propertySpace({ index: 1, name: "Apple Hill", icon: "🍎", price: 600, row: 7, column: 6 }),
  propertySpace({ index: 2, name: "Sunny Beach", icon: "🏖️", price: 600, row: 7, column: 5 }),
  {
    index: 3,
    type: "bonus",
    name: "복습 찬스",
    icon: "🎁",
    row: 7,
    column: 4,
    description: `보너스 문제 · 정답 +$${MARBLE_BONUS_REWARD}`,
  },
  propertySpace({ index: 4, name: "Clover Field", icon: "🍀", price: 600, row: 7, column: 3 }),
  propertySpace({ index: 5, name: "Balloon Park", icon: "🎈", price: 600, row: 7, column: 2 }),
  {
    index: 6,
    type: "bonus",
    name: "복습 찬스",
    icon: "🎯",
    row: 7,
    column: 1,
    description: `보너스 문제 · 정답 +$${MARBLE_BONUS_REWARD}`,
  },
  propertySpace({ index: 7, name: "Lemon Town", icon: "🍋", price: 600, row: 6, column: 1 }),
  propertySpace({ index: 8, name: "Star Lane", icon: "⭐", price: 600, row: 5, column: 1 }),
  propertySpace({ index: 9, name: "Book Forest", icon: "📚", price: 800, row: 4, column: 1 }),
  propertySpace({ index: 10, name: "Music Hall", icon: "🎵", price: 800, row: 3, column: 1 }),
  propertySpace({ index: 11, name: "Rainbow Bridge", icon: "🌈", price: 800, row: 2, column: 1 }),
  {
    index: 12,
    type: "rest",
    name: "도서관",
    icon: "📖",
    row: 1,
    column: 1,
    description: "문제 없이 쉬어 가요",
  },
  propertySpace({ index: 13, name: "Cloud Castle", icon: "☁️", price: 800, row: 1, column: 2 }),
  propertySpace({ index: 14, name: "Tiger Jungle", icon: "🐯", price: 1000, row: 1, column: 3 }),
  {
    index: 15,
    type: "bonus",
    name: "복습 찬스",
    icon: "🎁",
    row: 1,
    column: 4,
    description: `보너스 문제 · 정답 +$${MARBLE_BONUS_REWARD}`,
  },
  propertySpace({ index: 16, name: "Rocket Base", icon: "🚀", price: 1000, row: 1, column: 5 }),
  propertySpace({ index: 17, name: "Ocean Pier", icon: "🌊", price: 1000, row: 1, column: 6 }),
  {
    index: 18,
    type: "airport",
    name: "공항",
    icon: "✈️",
    row: 1,
    column: 7,
    description: `출발점으로 이동 +$${MARBLE_START_REWARD}`,
  },
  propertySpace({ index: 19, name: "Dino Park", icon: "🦕", price: 1000, row: 2, column: 7 }),
  propertySpace({ index: 20, name: "Gold Tower", icon: "🏆", price: 1200, row: 3, column: 7 }),
  propertySpace({ index: 21, name: "Magic Garden", icon: "✨", price: 1200, row: 4, column: 7 }),
  propertySpace({ index: 22, name: "Moon Station", icon: "🌙", price: 1200, row: 5, column: 7 }),
  propertySpace({ index: 23, name: "Crown Square", icon: "👑", price: 1200, row: 6, column: 7 }),
];

export function getMarbleSpace(index) {
  return MARBLE_SPACES[((index % MARBLE_BOARD_SIZE) + MARBLE_BOARD_SIZE) % MARBLE_BOARD_SIZE];
}

export function getMarbleToken(tokenId) {
  return MARBLE_TOKENS.find((token) => token.id === tokenId) ?? MARBLE_TOKENS[0];
}

export function getMarblePropertySellValue(price) {
  return Math.round(price * MARBLE_SELL_RATE);
}

export function getMarbleRent(space, correctAnswer) {
  if (!space || space.type !== "property") {
    return 0;
  }

  return correctAnswer ? Math.round(space.rent / 2) : space.rent;
}

export function formatMarbleMoney(amount) {
  const safeAmount = Number.isFinite(amount) ? Math.trunc(amount) : 0;
  const absolute = Math.abs(safeAmount).toLocaleString("en-US");
  return safeAmount < 0 ? `-$${absolute}` : `$${absolute}`;
}
