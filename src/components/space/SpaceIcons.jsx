export function SpaceCruiserIcon({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="32" cy="53" rx="20" ry="4.2" fill="rgba(7, 19, 52, 0.32)" />
      <path
        d="M20.5 31.5c1.4-9.4 6.9-16.2 13-16.2s11.6 6.8 13 16.2"
        fill="url(#space-cruiser-dome)"
        stroke="#142856"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M24.5 30.6c1.3-5.4 4.7-9.8 9-9.8s7.7 4.4 9 9.8"
        fill="rgba(255, 255, 255, 0.24)"
      />
      <ellipse
        cx="33"
        cy="36.5"
        rx="27"
        ry="10.8"
        fill="url(#space-cruiser-hull)"
        stroke="#142856"
        strokeWidth="2.6"
      />
      <path
        d="M10 38.5c5 6.8 13.2 10.3 23 10.3s18-3.5 23-10.3c-7 3.6-15 5.2-23 5.2s-16-1.6-23-5.2Z"
        fill="#b55a2e"
        opacity="0.55"
      />
      <path
        d="M15 39.6c4.8 2.2 11.2 3.5 18 3.5s13.2-1.3 18-3.5"
        stroke="rgba(255, 249, 220, 0.72)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M25 23.5c.8-3.6 3.3-6.6 6.6-7.2"
        stroke="rgba(255, 255, 255, 0.85)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="17.5" cy="40" r="2.35" fill="#63e3ff" stroke="#142856" strokeWidth="1.4" />
      <circle cx="32" cy="44" r="2.5" fill="#63e3ff" stroke="#142856" strokeWidth="1.4" />
      <circle cx="46.5" cy="40" r="2.35" fill="#63e3ff" stroke="#142856" strokeWidth="1.4" />
      <circle cx="54.5" cy="35.2" r="2.6" fill="#fff6c7" stroke="#142856" strokeWidth="1.4" />
      <path
        d="M13.5 32.2c6.7-3.9 14.1-5.8 21.5-5.8 6.4 0 12.6 1.6 18.2 4.7"
        stroke="rgba(255, 255, 255, 0.55)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M18.3 25.3 13.8 16"
        stroke="#142856"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="12.9" cy="14.8" r="3.1" fill="#8ff6ff" stroke="#142856" strokeWidth="2" />
      <path
        d="m52.8 15.4 1 2.3 2.4.9-2.4.9-1 2.3-1-2.3-2.3-.9 2.3-.9 1-2.3Z"
        fill="#ffd166"
      />
      <defs>
        <radialGradient
          id="space-cruiser-dome"
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(27 23) rotate(55) scale(18 15)"
        >
          <stop stopColor="#f2feff" />
          <stop offset="0.45" stopColor="#7fe5ff" />
          <stop offset="1" stopColor="#2a7cc9" />
        </radialGradient>
        <linearGradient
          id="space-cruiser-hull"
          x1="33"
          y1="26"
          x2="33"
          y2="47"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#fff2b8" />
          <stop offset="0.42" stopColor="#ffd166" />
          <stop offset="0.8" stopColor="#ffa64b" />
          <stop offset="1" stopColor="#d97834" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function ShieldIcon({ active = true }) {
  return (
    <svg
      className={`space-shield${active ? " is-on" : " is-off"}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M12 2.4 4.6 5.3v6c0 4.5 3 8.4 7.4 10.4 4.4-2 7.4-5.9 7.4-10.4v-6L12 2.4Z"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {active ? (
        <path
          d="m8.3 12 2.4 2.4 4.9-5.1"
          fill="none"
          stroke="#082044"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  );
}

export function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="m12 2.6 2.8 5.9 6.4.9-4.7 4.5 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.4l6.4-.9L12 2.6Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function SpeakerIcon({ muted = false }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M4 9.3h3.2L12 5.4v13.2l-4.8-3.9H4a1 1 0 0 1-1-1v-3.4a1 1 0 0 1 1-1Z"
        fill="currentColor"
      />
      {muted ? (
        <path
          d="m15.6 9.2 4.8 5.6m0-5.6-4.8 5.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : (
        <>
          <path
            d="M15.2 9.1a4.2 4.2 0 0 1 0 5.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M17.8 6.7a7.6 7.6 0 0 1 0 10.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

export function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="6.2" y="4.8" width="4.2" height="14.4" rx="1.4" fill="currentColor" />
      <rect x="13.6" y="4.8" width="4.2" height="14.4" rx="1.4" fill="currentColor" />
    </svg>
  );
}

export function ArrowIcon({ direction = "up" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={direction === "down" ? "space-arrow-down" : ""}
    >
      <path
        d="M12 19V5m0 0-6 6m6-6 6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M7.5 4.8v14.4L19.4 12 7.5 4.8Z" fill="currentColor" />
    </svg>
  );
}
