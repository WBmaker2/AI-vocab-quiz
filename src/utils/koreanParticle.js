const TRAILING_PUNCTUATION = /[\s"'“”‘’()[\]{}<>.,!?…]/;

function getLastCharacter(value) {
  const trimmed = String(value ?? "").trim();
  let end = trimmed.length;

  while (end > 0 && TRAILING_PUNCTUATION.test(trimmed[end - 1])) {
    end -= 1;
  }

  return end > 0 ? trimmed[end - 1] : "";
}

export function hasFinalConsonant(value) {
  const lastCharacter = getLastCharacter(value);

  if (!lastCharacter) {
    return false;
  }

  const charCode = lastCharacter.charCodeAt(0);

  if (charCode < 0xac00 || charCode > 0xd7a3) {
    return false;
  }

  return (charCode - 0xac00) % 28 !== 0;
}

export function topicParticle(value) {
  return hasFinalConsonant(value) ? "은" : "는";
}

export function objectParticle(value) {
  return hasFinalConsonant(value) ? "을" : "를";
}

export function pastCopula(value) {
  return hasFinalConsonant(value) ? "이었어요" : "였어요";
}
