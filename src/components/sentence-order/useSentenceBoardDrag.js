import { useEffect, useRef, useState } from "react";

const DRAG_THRESHOLD_PX = 6;
const SUPPRESS_CLICK_MS = 450;

function computeDropTarget(clientX, clientY, tokenId) {
  if (typeof document === "undefined") {
    return null;
  }

  const element = document.elementFromPoint(clientX, clientY);
  const zoneElement = element?.closest?.("[data-sentence-drop-zone]");

  if (!zoneElement) {
    return null;
  }

  const zone = zoneElement.getAttribute("data-sentence-drop-zone");

  if (zone === "bank") {
    return { zone: "bank", index: null };
  }

  if (zone !== "answer") {
    return null;
  }

  const cards = Array.from(
    zoneElement.querySelectorAll("[data-sentence-token-id]"),
  ).filter((card) => card.getAttribute("data-sentence-token-id") !== tokenId);

  for (let index = 0; index < cards.length; index += 1) {
    const rect = cards[index].getBoundingClientRect();

    if (clientY < rect.top) {
      return { zone: "answer", index };
    }

    if (clientY <= rect.bottom) {
      if (clientX < rect.left + rect.width / 2) {
        return { zone: "answer", index };
      }
      continue;
    }
  }

  return { zone: "answer", index: cards.length };
}

export function useSentenceBoardDrag({ disabled = false, onDropToken }) {
  const dragRef = useRef(null);
  const suppressClickRef = useRef(null);
  const [dragState, setDragState] = useState(null);

  function clearPendingDrag() {
    const pending = dragRef.current;
    dragRef.current = null;
    setDragState(null);

    if (
      pending?.pointerId !== undefined &&
      pending?.target?.hasPointerCapture?.(pending.pointerId)
    ) {
      pending.target.releasePointerCapture(pending.pointerId);
    }
  }

  useEffect(() => {
    if (!dragState?.moved) {
      return undefined;
    }

    const cancelActiveDrag = () => {
      const pending = dragRef.current;
      dragRef.current = null;
      setDragState(null);

      if (
        pending?.pointerId !== undefined &&
        pending?.target?.hasPointerCapture?.(pending.pointerId)
      ) {
        pending.target.releasePointerCapture(pending.pointerId);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        cancelActiveDrag();
      }
    };
    const handleBlur = () => cancelActiveDrag();

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("blur", handleBlur);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("blur", handleBlur);
    };
  }, [dragState?.moved]);

  function handlePointerDown(event, token, zone, index) {
    if (disabled || (event.pointerType === "mouse" && event.button !== 0)) {
      return;
    }

    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();

    dragRef.current = {
      tokenId: token.id,
      tokenText: token.text,
      tokenKind: token.kind,
      pointerId: event.pointerId,
      target,
      zone,
      index,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      moved: false,
      dropTarget: null,
    };

    try {
      target.setPointerCapture?.(event.pointerId);
    } catch {
      // 포인터 캡처를 지원하지 않는 환경에서도 이동 이벤트로 계속 처리한다.
    }
  }

  function handlePointerMove(event) {
    const pending = dragRef.current;

    if (!pending || pending.pointerId !== event.pointerId) {
      return;
    }

    const deltaX = event.clientX - pending.startX;
    const deltaY = event.clientY - pending.startY;
    const distance = Math.hypot(deltaX, deltaY);

    if (!pending.moved && distance < DRAG_THRESHOLD_PX) {
      return;
    }

    pending.moved = true;
    pending.x = event.clientX;
    pending.y = event.clientY;
    pending.dropTarget = computeDropTarget(
      event.clientX,
      event.clientY,
      pending.tokenId,
    );

    if (event.cancelable) {
      event.preventDefault();
    }

    setDragState({
      tokenId: pending.tokenId,
      tokenText: pending.tokenText,
      tokenKind: pending.tokenKind,
      moved: true,
      x: pending.x,
      y: pending.y,
      offsetX: pending.offsetX,
      offsetY: pending.offsetY,
      width: pending.width,
      height: pending.height,
      dropTarget: pending.dropTarget,
    });
  }

  function finishDrag(event, { allowDrop }) {
    const pending = dragRef.current;

    if (!pending || (event?.pointerId !== undefined && pending.pointerId !== event.pointerId)) {
      return;
    }

    if (pending.moved) {
      suppressClickRef.current = {
        tokenId: pending.tokenId,
        time: Date.now(),
      };

      if (allowDrop) {
        const dropTarget =
          event && event.clientX !== undefined
            ? computeDropTarget(event.clientX, event.clientY, pending.tokenId)
            : pending.dropTarget;

        if (dropTarget) {
          onDropToken?.(pending.tokenId, dropTarget.zone, dropTarget.index);
        }
      }
    }

    clearPendingDrag();
  }

  function handlePointerUp(event) {
    finishDrag(event, { allowDrop: true });
  }

  function handlePointerCancel(event) {
    finishDrag(event, { allowDrop: false });
  }

  function handleLostPointerCapture(event) {
    const pending = dragRef.current;

    if (pending && pending.pointerId === event.pointerId) {
      clearPendingDrag();
    }
  }

  function handleClick(tokenId, onClickToken) {
    const suppressed = suppressClickRef.current;

    if (
      suppressed &&
      suppressed.tokenId === tokenId &&
      Date.now() - suppressed.time < SUPPRESS_CLICK_MS
    ) {
      suppressClickRef.current = null;
      return;
    }

    if (disabled) {
      return;
    }

    onClickToken?.(tokenId);
  }

  return {
    dragState,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
    handleLostPointerCapture,
    handleClick,
  };
}
