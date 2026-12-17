const PIP_CELLS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function MarbleDieFace({ value }) {
  if (!value) {
    return (
      <span className="marble-die-emoji" aria-hidden="true">
        🎲
      </span>
    );
  }

  const pips = new Set(PIP_CELLS[value] ?? PIP_CELLS[1]);

  return (
    <span className="marble-die-pips" aria-hidden="true">
      {Array.from({ length: 9 }, (_, cell) => (
        <span
          key={cell}
          className={`marble-die-cell${pips.has(cell) ? " has-pip" : ""}`}
        />
      ))}
    </span>
  );
}

export function MarbleDie({
  value,
  rolling = false,
  disabled = false,
  onClick,
  buttonRef,
}) {
  const label = rolling
    ? "주사위가 굴러가는 중"
    : value
      ? `주사위 결과 ${value}`
      : "주사위 굴리기";

  return (
    <button
      ref={buttonRef}
      type="button"
      className={`marble-die-button${rolling ? " is-rolling" : ""}${value && !rolling ? " has-result" : ""}${!disabled && !rolling ? " btn-pulse" : ""}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
    >
      <span className="marble-die-face">
        <MarbleDieFace value={value} />
      </span>
      <span className="marble-die-label" aria-hidden="true">
        {rolling
          ? "주사위가 굴러가요..."
          : value
            ? `결과 ${value}`
            : "주사위를 눌러요"}
      </span>
    </button>
  );
}
