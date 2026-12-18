import { useEffect, useRef } from "react";

function getAudioContextConstructor() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.AudioContext || window.webkitAudioContext || null;
}

function scheduleTone(context, destination, {
  startTime,
  duration,
  frequency,
  endFrequency,
  type = "sine",
  gain = 0.06,
}) {
  const oscillator = context.createOscillator();
  const gainNode = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startTime);

  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFrequency),
      startTime + duration,
    );
  }

  gainNode.gain.setValueAtTime(0.0001, startTime);
  gainNode.gain.exponentialRampToValueAtTime(gain, startTime + 0.015);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(gainNode);
  gainNode.connect(destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.03);
}

const MOVE_PATTERN = [
  { offset: 0, duration: 0.06, frequency: 380, endFrequency: 520, type: "sine", gain: 0.035 },
];

const STAR_PATTERN = [
  { offset: 0, duration: 0.08, frequency: 880, type: "triangle", gain: 0.045 },
  { offset: 0.055, duration: 0.11, frequency: 1174.7, type: "triangle", gain: 0.045 },
];

const START_PATTERN = [
  { offset: 0, duration: 0.1, frequency: 392, type: "triangle", gain: 0.045 },
  { offset: 0.09, duration: 0.1, frequency: 523.3, type: "triangle", gain: 0.05 },
  { offset: 0.18, duration: 0.12, frequency: 659.3, type: "triangle", gain: 0.05 },
  { offset: 0.28, duration: 0.18, frequency: 880, type: "triangle", gain: 0.05 },
];

const CORRECT_PATTERN = [
  { offset: 0, duration: 0.11, frequency: 523.3, type: "triangle", gain: 0.055 },
  { offset: 0.08, duration: 0.11, frequency: 659.3, type: "triangle", gain: 0.06 },
  { offset: 0.16, duration: 0.13, frequency: 784, type: "triangle", gain: 0.06 },
  { offset: 0.25, duration: 0.2, frequency: 1046.5, type: "triangle", gain: 0.06 },
];

const WRONG_PATTERN = [
  { offset: 0, duration: 0.14, frequency: 220, endFrequency: 146.8, type: "triangle", gain: 0.055 },
  { offset: 0.1, duration: 0.2, frequency: 164.8, endFrequency: 110, type: "sine", gain: 0.05 },
];

const FAIL_PATTERN = [
  { offset: 0, duration: 0.18, frequency: 392, type: "triangle", gain: 0.055 },
  { offset: 0.15, duration: 0.18, frequency: 329.6, type: "triangle", gain: 0.055 },
  { offset: 0.3, duration: 0.2, frequency: 261.6, type: "triangle", gain: 0.055 },
  { offset: 0.46, duration: 0.34, frequency: 196, type: "sine", gain: 0.055 },
];

const UI_PATTERN = [
  { offset: 0, duration: 0.06, frequency: 560, type: "sine", gain: 0.03 },
];

export function useSpaceAudio() {
  const contextRef = useRef(null);

  useEffect(() => {
    return () => {
      const context = contextRef.current;
      contextRef.current = null;
      context?.close?.().catch?.(() => {});
    };
  }, []);

  async function ensureContext() {
    const AudioContextConstructor = getAudioContextConstructor();

    if (!AudioContextConstructor) {
      return null;
    }

    try {
      if (!contextRef.current) {
        contextRef.current = new AudioContextConstructor();
      }

      const context = contextRef.current;

      if (context.state === "suspended") {
        await context.resume();
      }

      return context;
    } catch {
      return null;
    }
  }

  async function playPattern(pattern) {
    const context = await ensureContext();

    if (!context) {
      return false;
    }

    try {
      const master = context.createGain();

      master.gain.value = 0.85;
      master.connect(context.destination);

      const startTime = context.currentTime + 0.012;

      for (const note of pattern) {
        scheduleTone(context, master, {
          ...note,
          startTime: startTime + note.offset,
        });
      }

      window.setTimeout(() => {
        try {
          master.disconnect();
        } catch {
          // Already disconnected.
        }
      }, 1600);
      return true;
    } catch {
      return false;
    }
  }

  function unlock() {
    void ensureContext();
  }

  return {
    unlock,
    playUi: () => playPattern(UI_PATTERN),
    playMove: () => playPattern(MOVE_PATTERN),
    playStar: () => playPattern(STAR_PATTERN),
    playStart: () => playPattern(START_PATTERN),
    playCorrect: () => playPattern(CORRECT_PATTERN),
    playWrong: () => playPattern(WRONG_PATTERN),
    playFail: () => playPattern(FAIL_PATTERN),
  };
}
