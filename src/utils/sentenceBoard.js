import { isSentencePunctuationToken } from "./sentenceParsing.js";

export function shuffleWithRandom(list, random = Math.random) {
  const next = [...(Array.isArray(list) ? list : [])];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const randomValue = Math.min(Math.max(Number(random()) || 0, 0), 0.999999999);
    const swapIndex = Math.floor(randomValue * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }

  return next;
}

export function createShuffledTokenOrder(tokens, random = Math.random) {
  const safeTokens = Array.isArray(tokens) ? tokens : [];
  const tokenIds = safeTokens.map((_, index) => createTokenId(index));

  if (tokenIds.length < 2) {
    return tokenIds;
  }

  const canonicalSignature = safeTokens.join("\u0001");
  let shuffled = shuffleWithRandom(tokenIds, random);

  const hasDifferentSequence = (ids) =>
    ids
      .map((id) => safeTokens[Number(id.slice(1))])
      .join("\u0001") !== canonicalSignature;

  if (hasDifferentSequence(shuffled)) {
    return shuffled;
  }

  shuffled = [...shuffled.slice(1), shuffled[0]];

  for (let offset = 1; offset < shuffled.length && !hasDifferentSequence(shuffled); offset += 1) {
    shuffled = [...shuffled.slice(1), shuffled[0]];
  }

  return shuffled;
}

export function createTokenId(index) {
  return `t${index}`;
}

export function createTokenObjects(tokens) {
  return (Array.isArray(tokens) ? tokens : []).map((token, index) => ({
    id: createTokenId(index),
    text: String(token),
    kind: isSentencePunctuationToken(token) ? "punctuation" : "word",
  }));
}

export function createSentenceBoard(tokens, random = Math.random) {
  const safeTokens = Array.isArray(tokens) ? tokens : [];
  const tokenObjects = createTokenObjects(safeTokens);

  return {
    tokens: tokenObjects,
    bankOrder: createShuffledTokenOrder(safeTokens, random),
    answerIds: [],
  };
}

export function getTokenById(board, tokenId) {
  return board?.tokens?.find((token) => token.id === tokenId) ?? null;
}

export function getBankTokenIds(board) {
  const answered = new Set(board?.answerIds ?? []);
  return (board?.bankOrder ?? []).filter((tokenId) => !answered.has(tokenId));
}

function clampIndex(index, maxIndex) {
  const numeric = Number.isFinite(Number(index)) ? Math.trunc(Number(index)) : maxIndex;
  return Math.min(Math.max(numeric, 0), Math.max(0, maxIndex));
}

export function placeTokenInAnswer(board, tokenId, targetIndex) {
  const token = getTokenById(board, tokenId);

  if (!token) {
    return board;
  }

  const currentAnswer = board.answerIds ?? [];
  const oldIndex = currentAnswer.indexOf(tokenId);
  const withoutToken = currentAnswer.filter((id) => id !== tokenId);
  let insertionIndex;

  if (targetIndex === undefined || targetIndex === null) {
    insertionIndex = withoutToken.length;
  } else {
    const finalIndex = clampIndex(targetIndex, currentAnswer.length);
    insertionIndex =
      oldIndex !== -1 && finalIndex > oldIndex ? finalIndex - 1 : finalIndex;
    insertionIndex = clampIndex(insertionIndex, withoutToken.length);
  }

  const nextAnswer = [...withoutToken];
  nextAnswer.splice(insertionIndex, 0, tokenId);

  return { ...board, answerIds: nextAnswer };
}

export function insertTokenInAnswer(board, tokenId, insertionIndex) {
  if (!getTokenById(board, tokenId)) {
    return board;
  }

  const withoutToken = (board.answerIds ?? []).filter((id) => id !== tokenId);
  const nextAnswer = [...withoutToken];
  nextAnswer.splice(clampIndex(insertionIndex, withoutToken.length), 0, tokenId);

  return { ...board, answerIds: nextAnswer };
}

export function returnTokenToBank(board, tokenId) {
  const currentAnswer = board.answerIds ?? [];

  if (!currentAnswer.includes(tokenId)) {
    return board;
  }

  return {
    ...board,
    answerIds: currentAnswer.filter((id) => id !== tokenId),
  };
}

export function toggleBankToken(board, tokenId) {
  if (!getTokenById(board, tokenId)) {
    return board;
  }

  if ((board.answerIds ?? []).includes(tokenId)) {
    return returnTokenToBank(board, tokenId);
  }

  return placeTokenInAnswer(board, tokenId);
}

export function swapAnswerToken(board, tokenId, direction) {
  const answer = [...(board?.answerIds ?? [])];
  const currentIndex = answer.indexOf(tokenId);

  if (currentIndex === -1) {
    return board;
  }

  const nextIndex = currentIndex + (direction === "left" ? -1 : 1);

  if (nextIndex < 0 || nextIndex >= answer.length) {
    return board;
  }

  [answer[currentIndex], answer[nextIndex]] = [answer[nextIndex], answer[currentIndex]];

  return { ...board, answerIds: answer };
}

export function getAnswerTokens(board) {
  return (board?.answerIds ?? [])
    .map((tokenId) => getTokenById(board, tokenId))
    .filter(Boolean);
}

export function isBoardComplete(board) {
  const totalTokens = board?.tokens?.length ?? 0;
  return totalTokens > 0 && (board?.answerIds?.length ?? 0) === totalTokens;
}

export function isBoardCorrect(board) {
  if (!isBoardComplete(board)) {
    return false;
  }

  const canonical = board.tokens.map((token) => token.text);
  const current = getAnswerTokens(board).map((token) => token.text);

  return canonical.length === current.length && canonical.every((token, index) => token === current[index]);
}
