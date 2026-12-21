import {
  MARBLE_BONUS_REWARD,
  MARBLE_SELL_RATE,
  MARBLE_STARTING_CASH,
  MARBLE_START_REWARD,
  formatMarbleMoney,
  getMarbleToken,
} from "../../utils/marbleBoard.js";
import {
  getMarbleCurrentPlayer,
  getMarbleNetWorth,
} from "../../utils/marbleEngine.js";

function formatCashEffect(amount) {
  return amount > 0 ? `+${formatMarbleMoney(amount)}` : formatMarbleMoney(amount);
}

export function MarblePlayerPanel({ gameState, cashEffects = [] }) {
  const currentPlayer = getMarbleCurrentPlayer(gameState);
  const orderedPlayers = gameState.turnOrder
    .map((playerId) =>
      gameState.players.find((player) => player.id === playerId),
    )
    .filter(Boolean);

  return (
    <aside className="marble-side-panel" aria-label="플레이어 현황">
      <div className="marble-side-heading">
        <div>
          <p className="mode-label">Players</p>
          <h3>플레이어 현황</h3>
        </div>
        <span className="marble-side-round">
          {gameState.round}/{gameState.totalRounds} 라운드
        </span>
      </div>

      <div className="marble-round-progress" aria-hidden="true">
        <span
          style={{
            width: `${Math.min(100, (gameState.round / gameState.totalRounds) * 100)}%`,
          }}
        />
      </div>

      <ol className="marble-player-list">
        {orderedPlayers.map((player, index) => {
          const token = getMarbleToken(player.tokenId);
          const worth = getMarbleNetWorth(gameState, player.id);
          const isCurrent = player.id === currentPlayer.id;
          const playerEffects = cashEffects.filter(
            (effect) => effect.playerId === player.id,
          );

          return (
            <li key={player.id}>
              <article
                className={`marble-player-card${isCurrent ? " is-current" : ""}`}
                style={{ "--token-color": token.color }}
                aria-current={isCurrent ? "true" : undefined}
              >
                {playerEffects.length > 0 ? (
                  <div className="marble-cash-effects" aria-hidden="true">
                    {playerEffects.map((effect) => (
                      <span
                        key={effect.id}
                        className={`marble-cash-effect ${effect.amount > 0 ? "is-gain" : "is-spend"}`}
                      >
                        {formatCashEffect(effect.amount)}
                      </span>
                    ))}
                  </div>
                ) : null}
                <div className="marble-player-main">
                  <span className="marble-player-token" aria-hidden="true">
                    {token.icon}
                  </span>
                  <div className="marble-player-name">
                    <strong>{player.name}</strong>
                    <span>{index + 1}번째 순서</span>
                  </div>
                  {isCurrent ? (
                    <span className="marble-turn-badge">차례</span>
                  ) : null}
                </div>

                <div className="marble-player-cash-row">
                  <span className="marble-player-cash">
                    {formatMarbleMoney(player.cash)}
                  </span>
                  <span className="marble-player-worth">
                    총자산 {formatMarbleMoney(worth.total)}
                  </span>
                </div>

                <div className="marble-player-meta">
                  <span>땅 {player.propertyIds.length}개</span>
                  <span>
                    정답 {player.correct} · 오답 {player.wrong}
                  </span>
                </div>
              </article>
            </li>
          );
        })}
      </ol>

      <details className="marble-rules">
        <summary>게임 방법 보기</summary>
        <ul>
          <li>시작 돈은 {formatMarbleMoney(MARBLE_STARTING_CASH)}이에요.</li>
          <li>
            주사위를 굴려 도착한 땅에서 문제를 풀어요. 출발점을 지나면 +
            {formatMarbleMoney(MARBLE_START_REWARD)}!
          </li>
          <li>
            주인 없는 땅은 정답일 때 살 수 있고, 내 땅은 문제 없이 쉬어 가요.
          </li>
          <li>
            다른 학생의 땅에서는 정답이면 사용료 50%, 오답이면 전액을 내요.
          </li>
          <li>
            복습 찬스 정답은 +{formatMarbleMoney(MARBLE_BONUS_REWARD)}, 현금이
            부족하면 땅을 구매가의 {Math.round(MARBLE_SELL_RATE * 100)}%에
            팔아요.
          </li>
          <li>
            {gameState.totalRounds}라운드가 끝나면 총자산이 가장 많은 학생이
            우승해요.
          </li>
        </ul>
      </details>
    </aside>
  );
}
