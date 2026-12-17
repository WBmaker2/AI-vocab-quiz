import {
  MARBLE_MAX_NAME_LENGTH,
  MARBLE_MAX_PLAYERS,
  MARBLE_MIN_PLAYERS,
  MARBLE_TOKENS,
} from "./marbleBoard.js";

function clampPlayerCount(count) {
  const numeric = Math.trunc(Number(count) || MARBLE_MIN_PLAYERS);
  return Math.max(MARBLE_MIN_PLAYERS, Math.min(MARBLE_MAX_PLAYERS, numeric));
}

function sanitizeName(name) {
  return String(name ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, MARBLE_MAX_NAME_LENGTH);
}

function sanitizeNameInput(name) {
  return String(name ?? "")
    .replace(/^\s+/, "")
    .replace(/\s+/g, " ")
    .slice(0, MARBLE_MAX_NAME_LENGTH);
}

function isValidToken(tokenId) {
  return MARBLE_TOKENS.some((token) => token.id === tokenId);
}

export function resizeMarblePlayers(players, count) {
  const nextCount = clampPlayerCount(count);
  const current = Array.isArray(players) ? players : [];
  const next = [];

  for (let index = 0; index < nextCount; index += 1) {
    next.push(
      current[index] ?? {
        id: `p${index + 1}`,
        name: "",
        tokenId: "",
      },
    );
  }

  return next;
}

export function createDefaultMarblePlayers(count) {
  return resizeMarblePlayers([], count);
}

export function updateMarblePlayerName(players, playerIndex, name) {
  return players.map((player, index) =>
    index === playerIndex ? { ...player, name: sanitizeNameInput(name) } : player,
  );
}

export function assignMarbleToken(players, playerIndex, tokenId) {
  if (!isValidToken(tokenId)) {
    return players;
  }

  const takenByOther = players.some(
    (player, index) => index !== playerIndex && player.tokenId === tokenId,
  );

  if (takenByOther) {
    return players;
  }

  return players.map((player, index) =>
    index === playerIndex ? { ...player, tokenId } : player,
  );
}

export function isMarbleSetupReady(players) {
  if (
    !Array.isArray(players) ||
    players.length < MARBLE_MIN_PLAYERS ||
    players.length > MARBLE_MAX_PLAYERS
  ) {
    return false;
  }

  const usedTokens = new Set();

  for (const player of players) {
    if (!isValidToken(player.tokenId) || usedTokens.has(player.tokenId)) {
      return false;
    }

    usedTokens.add(player.tokenId);
  }

  return usedTokens.size === players.length;
}

export function buildMarblePlayersForGame(players) {
  return (Array.isArray(players) ? players : []).map((player, index) => ({
    id: String(player.id ?? `p${index + 1}`),
    name: sanitizeName(player.name) || `학생 ${index + 1}`,
    tokenId: player.tokenId,
  }));
}
