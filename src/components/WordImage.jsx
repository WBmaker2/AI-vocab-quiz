import { useState } from "react";
import { getWordEmoji } from "../utils/wordEmoji.js";

export function WordImage({ item, variant = "card", decorative = false }) {
  const imageUrl = String(item?.imageUrl ?? "").trim();
  const word = String(item?.word ?? "").trim();
  const meaning = String(item?.meaning ?? "").trim();
  const [failed, setFailed] = useState(false);
  const emoji = getWordEmoji(word, meaning);
  const className = variant === "thumb" ? "word-image word-image-thumb" : "word-image";

  if (imageUrl && !failed) {
    return (
      <img
        className={className}
        src={imageUrl}
        alt={decorative ? "" : word ? `${word} 그림` : "단어 그림"}
        aria-hidden={decorative ? "true" : undefined}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  if (emoji) {
    if (decorative) {
      return (
        <span className={`${className} word-image-emoji`} aria-hidden="true">
          {emoji}
        </span>
      );
    }

    return (
      <span className={`${className} word-image-emoji`} role="img" aria-label={word ? `${word} 그림` : "단어 그림"}>
        {emoji}
      </span>
    );
  }

  return null;
}
