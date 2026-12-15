import { useEffect, useRef, useState } from "react";
import {
  SENTENCE_PUNCTUATION_LABELS,
  describeSentenceTokenButton,
  getAnswerTokens,
  getBankTokenIds,
  getTokenById,
} from "../../utils/sentenceOrder.js";
import { useSentenceBoardDrag } from "./useSentenceBoardDrag.js";

function getSpokenToken(token) {
  if (!token) {
    return "카드";
  }

  return SENTENCE_PUNCTUATION_LABELS[token.text] ?? token.text;
}

export function SentenceTokenBoard({
  board,
  disabled = false,
  onToggleToken,
  onMoveToken,
  onPlaceToken,
}) {
  const [announcement, setAnnouncement] = useState("");
  const boardRef = useRef(null);
  const pendingFocusTokenRef = useRef("");
  const drag = useSentenceBoardDrag({
    disabled,
    onDropToken: (tokenId, zone, index) => {
      const token = getTokenById(board, tokenId);
      onPlaceToken(tokenId, zone, index);
      setAnnouncement(
        zone === "bank"
          ? `${getSpokenToken(token)} 카드를 단어 카드로 되돌렸습니다.`
          : `${getSpokenToken(token)} 카드를 답안 ${Number(index) + 1}번째 자리에 놓았습니다.`,
      );
    },
  });

  const bankIds = getBankTokenIds(board);
  const answerTokens = getAnswerTokens(board);
  const draggingTokenId = drag.dragState?.moved ? drag.dragState.tokenId : "";
  const dropTarget = drag.dragState?.dropTarget ?? null;

  useEffect(() => {
    const tokenId = pendingFocusTokenRef.current;

    if (!tokenId) {
      return;
    }

    pendingFocusTokenRef.current = "";
    const target = Array.from(
      boardRef.current?.querySelectorAll("[data-sentence-token-id]") ?? [],
    ).find((element) => element.getAttribute("data-sentence-token-id") === tokenId);
    target?.focus?.();
  }, [board.answerIds]);

  function handleTokenClick(token) {
    const inAnswer = board.answerIds.includes(token.id);
    pendingFocusTokenRef.current = token.id;
    onToggleToken(token.id);
    setAnnouncement(
      inAnswer
        ? `${getSpokenToken(token)} 카드를 단어 카드로 되돌렸습니다.`
        : `${getSpokenToken(token)} 카드를 답안 맨 뒤에 놓았습니다.`,
    );
  }

  function handleTokenKeyDown(event, token, zone, index) {
    if (zone !== "answer" || disabled) {
      return;
    }

    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }

    event.preventDefault();
    const direction = event.key === "ArrowLeft" ? "left" : "right";
    const nextIndex = index + (direction === "left" ? -1 : 1);

    if (nextIndex < 0 || nextIndex >= answerTokens.length) {
      return;
    }

    pendingFocusTokenRef.current = token.id;
    onMoveToken(token.id, direction);
    setAnnouncement(
      `${getSpokenToken(token)} 카드를 ${nextIndex + 1}번째 자리로 옮겼습니다.`,
    );
  }

  function renderTokenButton(token, zone, index) {
    const label = SENTENCE_PUNCTUATION_LABELS[token.text];
    const isDraggingSource = draggingTokenId === token.id;

    return (
      <button
        key={token.id}
        type="button"
        className={[
          "sentence-token-card",
          token.kind === "punctuation" ? "sentence-token-punctuation" : "",
          isDraggingSource ? "sentence-token-dragging-source" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        data-sentence-token-id={token.id}
        aria-label={label ? describeSentenceTokenButton(token.text) : undefined}
        disabled={disabled}
        onPointerDown={(event) => drag.handlePointerDown(event, token, zone, index)}
        onPointerMove={drag.handlePointerMove}
        onPointerUp={drag.handlePointerUp}
        onPointerCancel={drag.handlePointerCancel}
        onLostPointerCapture={drag.handleLostPointerCapture}
        onKeyDown={(event) => handleTokenKeyDown(event, token, zone, index)}
        onClick={() => drag.handleClick(token.id, () => handleTokenClick(token))}
      >
        <span className="sentence-token-text">{token.text}</span>
      </button>
    );
  }

  return (
    <div
      ref={boardRef}
      className={`sentence-token-board${disabled ? " sentence-token-board-locked" : ""}`}
      aria-describedby="sentence-board-instructions"
    >
      <p id="sentence-board-instructions" className="sentence-board-instructions">
        카드를 끌어서 답안에 놓아 보세요. 카드를 누르거나 Enter로 넣고 뺄 수 있고,
        답안에서는 ←/→ 키로 순서를 바꿀 수 있어요.
      </p>

      <div className="sentence-board-section">
        <p className="sentence-board-label">답안 영역</p>
        <div
          className={[
            "sentence-answer-zone",
            answerTokens.length === 0 ? "sentence-drop-zone-empty" : "",
            dropTarget?.zone === "answer" ? "sentence-drop-zone-active" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          data-sentence-drop-zone="answer"
        >
          {answerTokens.length > 0 ? (
            answerTokens.map((token, index) => renderTokenButton(token, "answer", index))
          ) : (
            <p className="sentence-zone-placeholder">
              여기에 단어를 끌어다 놓으세요.
            </p>
          )}
        </div>
      </div>

      <div className="sentence-board-section">
        <p className="sentence-board-label">단어 카드</p>
        <div
          className={[
            "sentence-bank-zone",
            dropTarget?.zone === "bank" ? "sentence-drop-zone-active" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          data-sentence-drop-zone="bank"
        >
          {bankIds.length > 0 ? (
            bankIds.map((tokenId, index) => {
              const token = getTokenById(board, tokenId);
              return token ? renderTokenButton(token, "bank", index) : null;
            })
          ) : (
            <p className="sentence-zone-placeholder">
              모든 카드를 답안에 놓았어요. 확인을 눌러 보세요.
            </p>
          )}
        </div>
      </div>

      {drag.dragState?.moved ? (
        <div
          className={`sentence-token-ghost${
            drag.dragState.tokenKind === "punctuation"
              ? " sentence-token-punctuation"
              : ""
          }`}
          style={{
            left: `${drag.dragState.x - drag.dragState.offsetX}px`,
            top: `${drag.dragState.y - drag.dragState.offsetY}px`,
            width: `${drag.dragState.width}px`,
            height: `${drag.dragState.height}px`,
          }}
          aria-hidden="true"
        >
          {drag.dragState.tokenText}
        </div>
      ) : null}

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
