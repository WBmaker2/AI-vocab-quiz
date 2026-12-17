import {
  MARBLE_SPACES,
  formatMarbleMoney,
  getMarbleToken,
} from "../../utils/marbleBoard.js";
import {
  getMarbleCurrentPlayer,
  getMarbleTotalTurns,
  getMarbleTurnNumber,
} from "../../utils/marbleEngine.js";
import { MarbleDie } from "./MarbleDie.jsx";

function getSpaceSubLabel(space) {
  if (space.type === "property") {
    return formatMarbleMoney(space.price);
  }

  if (space.type === "start") {
    return "+$500";
  }

  if (space.type === "bonus") {
    return "+$300";
  }

  if (space.type === "rest") {
    return "쉼터";
  }

  if (space.type === "airport") {
    return "출발점으로";
  }

  return "";
}

function buildSpaceAriaLabel(space, ownerPlayer, tokensHere) {
  const parts = [space.name];

  if (space.type === "property") {
    parts.push(
      ownerPlayer
        ? `${ownerPlayer.name}의 땅, 사용료 ${formatMarbleMoney(space.rent)}`
        : `주인 없음, 가격 ${formatMarbleMoney(space.price)}`,
    );
  } else if (space.description) {
    parts.push(space.description);
  }

  if (tokensHere.length > 0) {
    parts.push(`있는 말: ${tokensHere.map((player) => player.name).join(", ")}`);
  }

  return parts.join(" · ");
}

function getCenterHint({ gameState, isRolling, isTurnAnimating }) {
  if (isRolling) {
    return "주사위가 굴러가고 있어요!";
  }

  if (isTurnAnimating) {
    return "말이 이동하고 있어요!";
  }

  if (gameState.phase === "awaiting-roll") {
    return "주사위를 눌러 출발하세요!";
  }

  if (gameState.phase === "question") {
    return "도착한 곳의 문제를 풀어 보세요!";
  }

  if (gameState.phase === "purchase") {
    return "땅을 살지 골라 보세요!";
  }

  return "결과를 확인하고 다음 차례로 가요!";
}

export function MarbleBoard({
  gameState,
  displayPositions,
  diceFace,
  isRolling,
  isTurnAnimating,
  onRoll,
  dieButtonRef,
}) {
  const currentPlayer = getMarbleCurrentPlayer(gameState);
  const currentToken = getMarbleToken(currentPlayer.tokenId);
  const currentPosition =
    displayPositions[currentPlayer.id] ?? currentPlayer.position;
  const canRoll =
    gameState.phase === "awaiting-roll" && !isTurnAnimating && !isRolling;
  const turnNumber = getMarbleTurnNumber(gameState);
  const totalTurns = getMarbleTotalTurns(gameState);
  const centerHint = getCenterHint({ gameState, isRolling, isTurnAnimating });

  return (
    <div className="marble-board-frame">
      <div className="marble-board" role="group" aria-label="영단어 마블 게임판">
        {MARBLE_SPACES.map((space) => {
          const tokensHere = gameState.players.filter(
            (player) =>
              (displayPositions[player.id] ?? player.position) === space.index,
          );
          const ownerId =
            space.type === "property" ? gameState.owners[space.index] : null;
          const ownerPlayer = ownerId
            ? gameState.players.find((player) => player.id === ownerId)
            : null;
          const ownerToken = ownerPlayer
            ? getMarbleToken(ownerPlayer.tokenId)
            : null;
          const hasCurrentToken = tokensHere.some(
            (player) => player.id === currentPlayer.id,
          );
          const corner = [0, 6, 12, 18].includes(space.index);
          const classNames = [
            "marble-space",
            `marble-space-${space.type}`,
            corner ? "is-corner" : "",
            ownerId ? "is-owned" : "",
            tokensHere.length > 0 ? "has-tokens" : "",
            tokensHere.length > 2 ? "has-many-tokens" : "",
            hasCurrentToken ? "has-current-token" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <div
              key={space.index}
              className={classNames}
              data-tier={space.tier ?? undefined}
              data-space-index={space.index}
              style={{
                gridRow: space.row,
                gridColumn: space.column,
                "--owner-color": ownerToken?.color ?? "transparent",
              }}
              aria-label={buildSpaceAriaLabel(space, ownerPlayer, tokensHere)}
            >
              {ownerPlayer && ownerToken ? (
                <span className="marble-space-owner" aria-hidden="true">
                  {ownerToken.icon}
                </span>
              ) : null}
              <span className="marble-space-icon" aria-hidden="true">
                {space.icon}
              </span>
              <span className="marble-space-name" aria-hidden="true">
                {space.name}
              </span>
              <span
                className={
                  space.type === "property" && ownerPlayer
                    ? "marble-space-sub marble-space-owner-name"
                    : "marble-space-sub"
                }
                aria-hidden="true"
              >
                {space.type === "property" && ownerPlayer
                  ? ownerPlayer.name
                  : getSpaceSubLabel(space)}
              </span>

              {tokensHere.length > 0 ? (
                <div className="marble-space-tokens" aria-hidden="true">
                  {tokensHere.map((player) => {
                    const token = getMarbleToken(player.tokenId);
                    const isCurrent = player.id === currentPlayer.id;

                    return (
                      <span
                        key={`${player.id}-${space.index}`}
                        className={`marble-token${isCurrent ? " is-current" : ""}`}
                        style={{ "--token-color": token.color }}
                        title={player.name}
                      >
                        {token.icon}
                      </span>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}

        <div className="marble-board-center">
          <div className="marble-center-pills">
            <span className="marble-round-pill">
              라운드 {gameState.round} / {gameState.totalRounds}
            </span>
            <span className="marble-turn-pill">
              {turnNumber} / {totalTurns}번째 차례
            </span>
          </div>

          <p className="marble-center-turn">
            <span
              className="marble-center-token"
              style={{ "--token-color": currentToken.color }}
              aria-hidden="true"
            >
              {currentToken.icon}
            </span>
            <span>
              <strong>{currentPlayer.name}</strong> 차례
            </span>
          </p>

          <MarbleDie
            value={diceFace}
            rolling={isRolling}
            disabled={!canRoll}
            onClick={onRoll}
            buttonRef={dieButtonRef}
          />

          <p className="marble-center-hint" aria-live="polite">
            {centerHint}
          </p>
          <p className="marble-center-position" aria-hidden="true">
            지금 {currentPosition + 1}번째 칸에 있어요
          </p>
        </div>
      </div>
    </div>
  );
}
