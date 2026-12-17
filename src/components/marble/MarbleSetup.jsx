import {
  MARBLE_MAX_NAME_LENGTH,
  MARBLE_ROUND_OPTIONS,
  MARBLE_TOKENS,
} from "../../utils/marbleBoard.js";

const PLAYER_COUNTS = [2, 3, 4];

export function MarbleSetup({
  prepared,
  players,
  playerCount,
  rounds,
  onPlayerCountChange,
  onNameChange,
  onAssignToken,
  onRoundsChange,
  onStart,
  onChangeUnits,
  onExit,
  ready,
}) {
  const sentenceCount = prepared.sentences.length;
  const unitLabel = prepared.units.join(", ");

  return (
    <section className="marble-setup" aria-labelledby="marble-setup-title">
      <div className="marble-setup-summary">
        <div>
          <p className="mode-label">Step 2 · 참가자 설정</p>
          <h2 id="marble-setup-title">누가 함께할까요?</h2>
          <p className="marble-lead">
            인원과 말을 고르면 출발 순서가 무작위로 정해져요.
          </p>
        </div>
        <div className="marble-summary-chips" aria-label="준비한 학습 자료">
          <span>{prepared.grade}학년</span>
          <span>{unitLabel}단원</span>
          <span>단어 {prepared.items.length}개</span>
          {sentenceCount > 0 ? <span>문장 {sentenceCount}개</span> : null}
        </div>
      </div>

      <div className="marble-setup-controls">
        <div className="marble-control-block">
          <span id="marble-player-count-label" className="marble-control-label">
            참여 인원
          </span>
          <div
            className="marble-segmented"
            role="group"
            aria-labelledby="marble-player-count-label"
          >
            {PLAYER_COUNTS.map((count) => (
              <button
                key={count}
                type="button"
                className={playerCount === count ? "is-selected" : ""}
                aria-pressed={playerCount === count}
                onClick={() => onPlayerCountChange(count)}
              >
                {count}명
              </button>
            ))}
          </div>
        </div>

        <div className="marble-control-block">
          <span id="marble-rounds-label" className="marble-control-label">
            게임 라운드
          </span>
          <div
            className="marble-segmented"
            role="group"
            aria-labelledby="marble-rounds-label"
          >
            {MARBLE_ROUND_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                className={rounds === option ? "is-selected" : ""}
                aria-pressed={rounds === option}
                onClick={() => onRoundsChange(option)}
              >
                {option}라운드
              </button>
            ))}
          </div>
          <p className="marble-control-hint">
            모든 학생이 한 번씩 차례를 마치면 1라운드가 끝나요.
          </p>
        </div>
      </div>

      <div className="marble-player-setup-grid">
        {players.map((player, playerIndex) => {
          const takenByOther = new Set(
            players
              .filter((_, index) => index !== playerIndex)
              .map((entry) => entry.tokenId)
              .filter(Boolean),
          );

          return (
            <fieldset
              key={player.id}
              className={`marble-player-setup-card${player.tokenId ? " has-token" : ""}`}
            >
              <legend>학생 {playerIndex + 1}</legend>
              <label className="field marble-name-field">
                <span>이름 (선택)</span>
                <input
                  type="text"
                  value={player.name}
                  maxLength={MARBLE_MAX_NAME_LENGTH}
                  placeholder={`학생 ${playerIndex + 1}`}
                  onChange={(event) =>
                    onNameChange(playerIndex, event.target.value)
                  }
                  aria-label={`학생 ${playerIndex + 1} 이름`}
                />
              </label>

              <div
                className="marble-token-picker"
                role="group"
                aria-label={`학생 ${playerIndex + 1} 말 고르기`}
              >
                {MARBLE_TOKENS.map((token) => {
                  const selected = player.tokenId === token.id;
                  const disabled = takenByOther.has(token.id);
                  const statusLabel = selected
                    ? "선택됨"
                    : disabled
                      ? "사용 중"
                      : "고르기";

                  return (
                    <button
                      key={token.id}
                      type="button"
                      className={`marble-token-option${selected ? " is-selected" : ""}${disabled ? " is-taken" : ""}`}
                      style={{ "--token-color": token.color }}
                      aria-pressed={selected}
                      aria-label={`${token.label} 말, ${statusLabel}`}
                      disabled={disabled}
                      onClick={() => onAssignToken(playerIndex, token.id)}
                    >
                      <span className="marble-token-icon" aria-hidden="true">
                        {token.icon}
                      </span>
                      <span className="marble-token-label">{token.label}</span>
                      <span className="marble-token-status">{statusLabel}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>

      <div className="marble-setup-footer">
        <p
          className={`marble-ready-message${ready ? " is-ready" : ""}`}
          role="status"
        >
          {ready
            ? "준비 완료! 게임을 시작하면 출발 순서를 뽑아요."
            : "모든 학생이 서로 다른 말을 골라야 시작할 수 있어요."}
        </p>
        <div className="marble-action-row">
          <button
            type="button"
            className={`primary-button${ready ? " btn-pulse" : ""}`}
            onClick={onStart}
            disabled={!ready}
          >
            게임 시작
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={onChangeUnits}
          >
            단원 다시 고르기
          </button>
          <button type="button" className="ghost-button" onClick={onExit}>
            나가기
          </button>
        </div>
      </div>
    </section>
  );
}
