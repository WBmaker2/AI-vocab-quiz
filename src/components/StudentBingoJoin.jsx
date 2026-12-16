import {
  BINGO_SESSION_CODE_LENGTH,
  normalizeBingoJoinCodeInput,
} from "../utils/bingo.js";

export function StudentBingoJoin({
  sessionCode = "",
  sessionTitle = "빙고 참여",
  teacherName = "",
  playerName = "",
  joinCode = "",
  statusMessage = "",
  errorMessage = "",
  joining = false,
  onSessionCodeChange,
  onPlayerNameChange,
  onJoin,
  onBack,
}) {
  const cleanJoinCode = String(joinCode ?? "").trim();
  const canJoin =
    cleanJoinCode.length === BINGO_SESSION_CODE_LENGTH &&
    String(playerName ?? "").trim().length > 0;

  function handleSubmit(event) {
    event.preventDefault();

    if (!canJoin || joining) {
      return;
    }

    onJoin?.();
  }

  return (
    <section className="workspace-panel bingo-join-shell">
      <div className="section-heading">
        <div>
          <p className="mode-label">Student Bingo</p>
          <h2>{sessionTitle}</h2>
          <p className="bingo-host-copy">
            영어 단어 보드에서 선생님이 부른 단어만 체크할 수 있습니다.
          </p>
        </div>
        {onBack ? (
          <button className="ghost-button" type="button" onClick={onBack}>
            홈으로
          </button>
        ) : null}
      </div>

      <div className="bingo-session-strip">
        <span className="bingo-session-pill">
          세션 코드 <strong>{sessionCode || "-"}</strong>
        </span>
        {teacherName ? (
          <span className="bingo-session-pill">
            선생님 <strong>{teacherName}</strong>
          </span>
        ) : null}
      </div>

      <div className="bingo-join-grid">
        <article className="bingo-card">
          <p className="mode-label">Join Session</p>
          <h3>참여 정보 입력</h3>
          <form className="bingo-join-form" onSubmit={handleSubmit}>
            <label className="field">
              <span>세션 코드</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={BINGO_SESSION_CODE_LENGTH}
                autoComplete="off"
                spellCheck={false}
                placeholder="예: 482913"
                value={joinCode}
                onChange={(event) =>
                  onSessionCodeChange?.(
                    normalizeBingoJoinCodeInput(event.target.value),
                  )
                }
              />
            </label>
            <label className="field">
              <span>이름</span>
              <input
                type="text"
                autoComplete="name"
                placeholder="학생 이름"
                value={playerName}
                onChange={(event) => onPlayerNameChange?.(event.target.value)}
              />
            </label>
            <div className="toolbar-row">
              <button
                className="primary-button"
                type="submit"
                disabled={joining || !canJoin}
              >
                {joining ? "참여 중..." : "빙고 참여하기"}
              </button>
            </div>
            {!canJoin && !joining ? (
              <p className="inline-hint">
                숫자 6자리 세션 코드와 이름을 모두 입력하면 참여할 수 있습니다.
              </p>
            ) : null}
          </form>
          {statusMessage ? <p className="bingo-host-status">{statusMessage}</p> : null}
          {errorMessage ? <p className="bingo-host-status bingo-host-status-error">{errorMessage}</p> : null}
        </article>

        <article className="bingo-card bingo-join-instructions">
          <p className="mode-label">How it works</p>
          <h3>학생 참여 방법</h3>
          <ol>
            <li>선생님이 알려준 숫자 6자리 세션 코드와 이름을 입력합니다.</li>
            <li>참여 후 1분 안에 영단어 카드를 내 빙고판에 직접 배치합니다.</li>
            <li>시간 안에 못 채운 칸은 컴퓨터가 자동으로 채워 줍니다.</li>
            <li>선생님이 부른 단어는 자동 체크되지 않고, 보드의 해당 칸을 직접 눌러야 합니다.</li>
            <li>3빙고 이후에도 선생님이 종료할 때까지 계속 이어서 진행됩니다.</li>
          </ol>
        </article>
      </div>
    </section>
  );
}
