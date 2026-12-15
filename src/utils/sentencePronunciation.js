import { normalizeSpeechNumberText } from "./normalize.js";

function expandEnglishContractions(text) {
  return text
    .replace(/\bwon't\b/g, "will not")
    .replace(/\bcan't\b/g, "can not")
    .replace(/\bcannot\b/g, "can not")
    .replace(/\blet's\b/g, "let us")
    .replace(/\b(\w+)n't\b/g, "$1 not")
    .replace(/\bi'm\b/g, "i am")
    .replace(/\b(\w+)'re\b/g, "$1 are")
    .replace(/\b(\w+)'ve\b/g, "$1 have")
    .replace(/\b(\w+)'ll\b/g, "$1 will")
    .replace(/\b(\w+)'d\b/g, "$1 would")
    .replace(/\b(\w+)'s\b/g, "$1 is");
}

export function normalizePronunciationText(text) {
  const lowered = String(text ?? "")
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc]/g, "'");

  return normalizeSpeechNumberText(expandEnglishContractions(lowered));
}

export function tokenizePronunciationText(text) {
  const normalized = normalizePronunciationText(text);
  return normalized ? normalized.split(" ").filter(Boolean) : [];
}

function alignPronunciationWords(expectedWords, recognizedWords) {
  const rowCount = expectedWords.length;
  const columnCount = recognizedWords.length;
  const costs = Array.from({ length: rowCount + 1 }, () =>
    Array(columnCount + 1).fill(0),
  );
  const operations = Array.from({ length: rowCount + 1 }, () =>
    Array(columnCount + 1).fill(""),
  );

  for (let row = 1; row <= rowCount; row += 1) {
    costs[row][0] = row;
    operations[row][0] = "delete";
  }

  for (let column = 1; column <= columnCount; column += 1) {
    costs[0][column] = column;
    operations[0][column] = "insert";
  }

  for (let row = 1; row <= rowCount; row += 1) {
    for (let column = 1; column <= columnCount; column += 1) {
      const isMatch = expectedWords[row - 1] === recognizedWords[column - 1];
      let bestCost = costs[row - 1][column - 1] + (isMatch ? 0 : 1);
      let bestOperation = isMatch ? "match" : "substitute";

      const deleteCost = costs[row - 1][column] + 1;
      if (deleteCost < bestCost) {
        bestCost = deleteCost;
        bestOperation = "delete";
      }

      const insertCost = costs[row][column - 1] + 1;
      if (insertCost < bestCost) {
        bestCost = insertCost;
        bestOperation = "insert";
      }

      costs[row][column] = bestCost;
      operations[row][column] = bestOperation;
    }
  }

  const wordResults = expectedWords.map((word) => ({
    word,
    status: "missing",
    heard: "",
  }));
  const extraWords = [];
  let row = rowCount;
  let column = columnCount;

  while (row > 0 || column > 0) {
    const operation =
      row === 0
        ? "insert"
        : column === 0
          ? "delete"
          : operations[row][column];

    if (operation === "match") {
      wordResults[row - 1] = {
        word: expectedWords[row - 1],
        status: "correct",
        heard: recognizedWords[column - 1],
      };
      row -= 1;
      column -= 1;
      continue;
    }

    if (operation === "substitute") {
      wordResults[row - 1] = {
        word: expectedWords[row - 1],
        status: "misheard",
        heard: recognizedWords[column - 1],
      };
      row -= 1;
      column -= 1;
      continue;
    }

    if (operation === "delete") {
      wordResults[row - 1] = {
        word: expectedWords[row - 1],
        status: "missing",
        heard: "",
      };
      row -= 1;
      continue;
    }

    extraWords.unshift(recognizedWords[column - 1]);
    column -= 1;
  }

  return {
    wordResults,
    extraWords,
    distance: costs[rowCount][columnCount],
  };
}

function scoreDistance(distance, expectedWordCount) {
  if (expectedWordCount <= 0) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(100, Math.round((1 - distance / expectedWordCount) * 100)),
  );
}

export function evaluateSentencePronunciation({
  expectedText,
  candidates = [],
  transcript = "",
}) {
  const expectedWords = tokenizePronunciationText(expectedText);
  const rawCandidates = Array.from(
    new Set(
      [...(Array.isArray(candidates) ? candidates : []), transcript]
        .map((value) => String(value ?? "").trim())
        .filter(Boolean),
    ),
  );

  if (expectedWords.length === 0) {
    return {
      score: 0,
      expectedWords: [],
      recognizedWords: [],
      wordResults: [],
      extraWords: [],
      distance: 0,
      recognizedText: rawCandidates[0] ?? "",
    };
  }

  if (rawCandidates.length === 0) {
    return {
      score: 0,
      expectedWords,
      recognizedWords: [],
      wordResults: expectedWords.map((word) => ({
        word,
        status: "missing",
        heard: "",
      })),
      extraWords: [],
      distance: expectedWords.length,
      recognizedText: "",
    };
  }

  let bestResult = null;

  rawCandidates.forEach((candidateText) => {
    const recognizedWords = tokenizePronunciationText(candidateText);
    const alignment = alignPronunciationWords(expectedWords, recognizedWords);
    const score = scoreDistance(alignment.distance, expectedWords.length);

    if (
      !bestResult ||
      score > bestResult.score ||
      (score === bestResult.score && alignment.distance < bestResult.distance)
    ) {
      bestResult = {
        score,
        expectedWords,
        recognizedWords,
        wordResults: alignment.wordResults,
        extraWords: alignment.extraWords,
        distance: alignment.distance,
        recognizedText: candidateText,
      };
    }
  });

  return bestResult;
}

export function getPronunciationGrade(score) {
  const safeScore = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));

  if (safeScore >= 90) {
    return {
      tone: "excellent",
      label: "훌륭해요!",
      message: "문장을 아주 정확하게 말했어요.",
    };
  }

  if (safeScore >= 75) {
    return {
      tone: "good",
      label: "잘했어요!",
      message: "문장을 잘 읽었어요. 조금만 더 또렷하게 말해 보세요.",
    };
  }

  if (safeScore >= 50) {
    return {
      tone: "practice",
      label: "조금 더 연습해 볼까요?",
      message: "문장을 다시 듣고 천천히 따라 말해 보세요.",
    };
  }

  return {
    tone: "retry",
    label: "천천히 다시 말해 보세요.",
    message: "문장을 다시 듣고 또박또박 말해 보세요.",
  };
}
