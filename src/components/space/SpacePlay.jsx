import { useEffect, useRef, useState } from "react";
import { useSpaceAudio } from "../../hooks/useSpaceAudio.js";
import { playMarbleSpeech } from "../../utils/marbleSpeech.js";
import {
  createSpaceScene,
  drawSpaceScene,
  resetSpaceSceneEffects,
  resizeSpaceScene,
  startSpaceWave,
  stepSpaceScene,
} from "../../utils/spaceScene.js";
import {
  advanceSpaceQuestion,
  answerSpaceQuestion,
  collectSpaceStar,
  createSpaceVoyage,
  describeSpaceWrongSelection,
  getSpaceCurrentQuestion,
  getSpacePromptReminder,
  getSpaceSpeed,
  registerSpaceMiss,
  resumeSpaceAfterFail,
} from "../../utils/spaceVoyage.js";
import {
  ArrowIcon,
  PauseIcon,
  PlayIcon,
  ShieldIcon,
  SpeakerIcon,
  StarIcon,
} from "./SpaceIcons.jsx";

const LANE_COUNT = 3;
const INFO_FEEDBACK_MS = 2000;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function getReducedMotionPreference() {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }

  return Boolean(
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
}

function getSectorIndex(questionIndex, totalQuestions) {
  const ratio = (questionIndex + 0.5) / Math.max(1, totalQuestions);
  return clamp(Math.floor(ratio * 5), 0, 4);
}

function getStageCanvasHeight(width) {
  if (width < 560) {
    return 396;
  }

  return Math.round(clamp(width * 0.48, 430, 500));
}

function getPointerLane(canvas, clientY) {
  const rect = canvas.getBoundingClientRect();
  const relativeY = clamp(clientY - rect.top, 0, rect.height);
  const laneYs = [0.2, 0.5, 0.8].map((ratio) => rect.height * ratio);
  let nearestLane = 1;
  let nearestDistance = Number.POSITIVE_INFINITY;

  laneYs.forEach((laneY, lane) => {
    const distance = Math.abs(laneY - relativeY);

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestLane = lane;
    }
  });

  return nearestLane;
}

export function SpacePlay({
  deck,
  courseLength,
  speech,
  celebration,
  onComplete,
  onExit,
  rng = Math.random,
  timeScale = 1,
  testHooks = null,
}) {
  const [session, setSession] = useState(() =>
    createSpaceVoyage(deck, courseLength ?? deck.length),
  );
  const [paused, setPaused] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [soundOn, setSoundOn] = useState(true);

  const sessionRef = useRef(session);
  const pausedRef = useRef(false);
  const soundOnRef = useRef(true);
  const sceneRef = useRef(null);
  const canvasRef = useRef(null);
  const canvasWrapRef = useRef(null);
  const overlayCardRef = useRef(null);
  const overlayPrimaryRef = useRef(null);
  const ctxRef = useRef(null);
  const rngRef = useRef(rng);
  const timeScaleRef = useRef(timeScale);
  const testHooksRef = useRef(testHooks);
  const propsRef = useRef({ deck, courseLength, speech, celebration, onComplete, onExit });
  const speechRef = useRef(speech);
  const sfx = useSpaceAudio();
  const sfxRef = useRef(sfx);
  const handlersRef = useRef({});
  const pendingRef = useRef(null);
  const simTimeRef = useRef(0);
  const finishedRef = useRef(false);
  const feedbackTimerRef = useRef(null);
  const pointerActiveRef = useRef(false);
  const activePointerIdRef = useRef(null);

  if (!sceneRef.current) {
    sceneRef.current = createSpaceScene({
      reducedMotion: getReducedMotionPreference(),
    });
  }

  rngRef.current = rng;
  timeScaleRef.current = timeScale;
  testHooksRef.current = testHooks;
  propsRef.current = { deck, courseLength, speech, celebration, onComplete, onExit };
  speechRef.current = speech;
  sfxRef.current = sfx;

  const currentQuestion = getSpaceCurrentQuestion(session);
  const isReverse = currentQuestion?.type === "en-to-ko";
  const overlayOpen = paused || session.phase === "failed";
  const canSteer = !paused && session.phase === "playing";
  const canPause = !paused && (session.phase === "playing" || session.phase === "between");
  const isCleared = session.phase === "cleared";
  const progressPercent = session.totalQuestions > 0
    ? Math.round(((session.questionIndex + 1) / session.totalQuestions) * 100)
    : 0;

  const failQuestion = session.phase === "failed" ? currentQuestion : null;
  const lastWrongPick = session.current.wrongPicks[session.current.wrongPicks.length - 1] ?? null;
  const failMessage =
    failQuestion && lastWrongPick
      ? describeSpaceWrongSelection(failQuestion, lastWrongPick)
      : "보호막을 모두 잃었어요.";
  const failReminder = failQuestion ? getSpacePromptReminder(failQuestion) : "";

  function clearFeedbackTimer() {
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  }

  function commitSession(nextSession) {
    sessionRef.current = nextSession;
    setSession(nextSession);
    testHooksRef.current?.onSession?.(nextSession);
  }

  function showFeedback(nextFeedback, { sticky = false, durationMs = INFO_FEEDBACK_MS } = {}) {
    clearFeedbackTimer();
    setFeedback(nextFeedback);

    if (!sticky) {
      feedbackTimerRef.current = window.setTimeout(() => {
        feedbackTimerRef.current = null;
        setFeedback(null);
      }, durationMs);
    }
  }

  function speakText(text, rate = 0.86) {
    if (!soundOnRef.current || !text) {
      return;
    }

    void playMarbleSpeech(speechRef.current, text, { rate });
  }

  function launchWave(nextSession) {
    const scene = sceneRef.current;
    const question = getSpaceCurrentQuestion(nextSession);

    if (!scene || !question) {
      return;
    }

    startSpaceWave(scene, question, {
      ctx: ctxRef.current,
      speed: getSpaceSpeed(scene.width, nextSession.questionIndex),
      rng: rngRef.current,
      paletteIndex: getSectorIndex(
        nextSession.questionIndex,
        nextSession.totalQuestions,
      ),
    });
    testHooksRef.current?.onWave?.({ session: nextSession, question, scene });

    if (question.speakOnStart) {
      speakText(question.speakOnStart, 0.86);
    }
  }

  function focusCanvas() {
    window.requestAnimationFrame(() => {
      canvasRef.current?.focus({ preventScroll: true });
    });
  }

  function openPause() {
    const current = sessionRef.current;

    if (
      pausedRef.current ||
      (current.phase !== "playing" && current.phase !== "between")
    ) {
      return;
    }

    pausedRef.current = true;
    setPaused(true);
    speechRef.current?.cancel?.();
    void sfxRef.current.playUi();
  }

  function resumeVoyage() {
    if (!pausedRef.current) {
      return;
    }

    pausedRef.current = false;
    setPaused(false);
    sfxRef.current.unlock();
    focusCanvas();
  }

  function restartVoyage() {
    const currentProps = propsRef.current;
    const freshSession = createSpaceVoyage(
      currentProps.deck,
      currentProps.courseLength ?? currentProps.deck.length,
    );
    const scene = sceneRef.current;

    finishedRef.current = false;
    pausedRef.current = false;
    setPaused(false);
    pendingRef.current = null;
    clearFeedbackTimer();
    setFeedback(null);
    resetSpaceSceneEffects(scene);
    scene.ship.targetLane = 1;
    scene.paletteIndex = 0;
    launchWave(freshSession);
    commitSession(freshSession);
    sfxRef.current.unlock();

    if (soundOnRef.current) {
      void sfxRef.current.playStart();
    }

    focusCanvas();
  }

  function resumeAfterFail() {
    const current = sessionRef.current;

    if (current.phase !== "failed") {
      return;
    }

    const resumed = resumeSpaceAfterFail(current);
    pendingRef.current = null;
    clearFeedbackTimer();
    setFeedback(null);
    launchWave(resumed);
    commitSession(resumed);
    sfxRef.current.unlock();

    if (soundOnRef.current) {
      void sfxRef.current.playUi();
    }

    focusCanvas();
  }

  function exitVoyage() {
    speechRef.current?.cancel?.();
    propsRef.current.onExit?.();
  }

  function toggleSound() {
    const nextSoundOn = !soundOnRef.current;

    soundOnRef.current = nextSoundOn;
    setSoundOn(nextSoundOn);

    if (!nextSoundOn) {
      speechRef.current?.cancel?.();
    } else {
      sfxRef.current.unlock();
    }
  }

  function moveShipTo(nextLane) {
    const current = sessionRef.current;
    const scene = sceneRef.current;
    const safeLane = clamp(Math.trunc(nextLane), 0, LANE_COUNT - 1);

    if (
      pausedRef.current ||
      current.phase !== "playing" ||
      pendingRef.current ||
      !scene ||
      scene.ship.targetLane === safeLane
    ) {
      return;
    }

    scene.ship.targetLane = safeLane;
    testHooksRef.current?.onLane?.(safeLane);

    if (soundOnRef.current) {
      void sfxRef.current.playMove();
    }
  }

  function moveShip(direction) {
    const scene = sceneRef.current;

    if (!scene) {
      return;
    }

    moveShipTo(scene.ship.targetLane + direction);
  }

  function processPending() {
    const pending = pendingRef.current;

    if (!pending || simTimeRef.current < pending.at) {
      return;
    }

    pendingRef.current = null;

    if (pending.type === "next") {
      const current = sessionRef.current;

      if (current.phase !== "between") {
        return;
      }

      const advanced = advanceSpaceQuestion(current);

      setFeedback(null);
      launchWave(advanced);
      commitSession(advanced);
      return;
    }

    if (pending.type === "replay") {
      const current = sessionRef.current;

      if (current.phase !== "playing") {
        return;
      }

      setFeedback(null);
      launchWave(current);
      return;
    }

    if (pending.type === "finish") {
      const current = sessionRef.current;

      if (current.phase !== "cleared" || finishedRef.current) {
        return;
      }

      finishedRef.current = true;
      propsRef.current.onComplete?.(current);
    }
  }

  function handlePodContact(pod) {
    const current = sessionRef.current;

    if (current.phase !== "playing") {
      return { outcome: "ignored" };
    }

    const { session: next, event } = answerSpaceQuestion(current, pod.optionId);

    if (!event) {
      return { outcome: "ignored" };
    }

    commitSession(next);

    if (event.kind === "correct") {
      if (soundOnRef.current) {
        void sfxRef.current.playCorrect();
      }

      if (event.speakText) {
        speakText(event.speakText, 0.88);
      }

      showFeedback({ tone: "success", text: event.message }, { sticky: true });

      if (event.cleared) {
        pendingRef.current = { type: "finish", at: simTimeRef.current + 0.95 };
        propsRef.current.celebration?.playCompletion?.();
      } else {
        pendingRef.current = { type: "next", at: simTimeRef.current + 0.86 };
      }

      return {
        outcome: "correct",
        points: event.points,
        firstTry: event.firstTry,
      };
    }

    pendingRef.current = null;

    if (soundOnRef.current) {
      if (event.failed) {
        void sfxRef.current.playFail();
      } else {
        void sfxRef.current.playWrong();
      }
    }

    showFeedback(
      { tone: "error", text: event.message },
      { sticky: event.failed, durationMs: 2200 },
    );

    if (event.failed) {
      speechRef.current?.cancel?.();
    }

    return { outcome: "wrong", failed: event.failed };
  }

  function handleStarContact() {
    const current = sessionRef.current;

    if (current.phase !== "playing") {
      return null;
    }

    const { session: next, event } = collectSpaceStar(current);

    if (!event) {
      return null;
    }

    commitSession(next);

    if (soundOnRef.current) {
      void sfxRef.current.playStar();
    }

    return { points: event.points };
  }

  function handleWaveMissed() {
    const current = sessionRef.current;

    if (current.phase !== "playing") {
      return;
    }

    const { session: next, event } = registerSpaceMiss(current);

    if (!event) {
      return;
    }

    commitSession(next);

    if (soundOnRef.current) {
      void sfxRef.current.playUi();
    }

    showFeedback({ tone: "info", text: event.message }, { sticky: true });
    pendingRef.current = { type: "replay", at: simTimeRef.current + 0.72 };
  }

  function handleKeyDown(event) {
    const target = event.target;
    const isTyping =
      target instanceof HTMLElement &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable);

    if (isTyping) {
      return;
    }

    if (pausedRef.current) {
      if (event.key === "Escape") {
        event.preventDefault();
        resumeVoyage();
      }

      return;
    }

    const phase = sessionRef.current.phase;
    const key = event.key;

    if (phase === "playing") {
      if (key === "ArrowUp" || key === "w" || key === "W") {
        event.preventDefault();
        moveShip(-1);
        return;
      }

      if (key === "ArrowDown" || key === "s" || key === "S") {
        event.preventDefault();
        moveShip(1);
        return;
      }
    }

    if (
      (phase === "playing" || phase === "between") &&
      (key === "Escape" || key === "p" || key === "P")
    ) {
      event.preventDefault();
      openPause();
    }
  }

  function handlePointerDown(event) {
    if (
      event.pointerType === "mouse" &&
      event.button !== 0
    ) {
      return;
    }

    if (pausedRef.current || sessionRef.current.phase !== "playing") {
      return;
    }

    if (canvasRef.current) {
      pointerActiveRef.current = true;
      activePointerIdRef.current = event.pointerId;
      canvasRef.current.setPointerCapture?.(event.pointerId);
      canvasRef.current.focus({ preventScroll: true });
      moveShipTo(getPointerLane(canvasRef.current, event.clientY));
    }

    event.preventDefault();
  }

  function handlePointerMove(event) {
    if (!pointerActiveRef.current || event.pointerId !== activePointerIdRef.current) {
      return;
    }

    if (canvasRef.current) {
      moveShipTo(getPointerLane(canvasRef.current, event.clientY));
    }

    event.preventDefault();
  }

  function handlePointerEnd(event) {
    if (event.pointerId !== activePointerIdRef.current) {
      return;
    }

    pointerActiveRef.current = false;
    activePointerIdRef.current = null;

    if (canvasRef.current?.hasPointerCapture?.(event.pointerId)) {
      canvasRef.current.releasePointerCapture(event.pointerId);
    }
  }

  function handleOverlayKeyDown(event) {
    if (event.key !== "Tab") {
      return;
    }

    const card = overlayCardRef.current;

    if (!card) {
      return;
    }

    const focusable = Array.from(
      card.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'),
    ).filter((element) => element instanceof HTMLElement);

    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || !card.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  handlersRef.current = {
    handlePodContact,
    handleStarContact,
    handleWaveMissed,
    handleKeyDown,
    processPending,
    launchWave,
    showFeedback,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = canvasWrapRef.current;

    if (!canvas || !wrap) {
      return undefined;
    }

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      return undefined;
    }

    ctxRef.current = ctx;
    const scene = sceneRef.current;
    let lastFrame = performance.now();
    let animationFrame = 0;
    let lastSize = { width: 0, height: 0, dpr: 0 };

    function resizeCanvas() {
      const width = Math.round(wrap.clientWidth);

      if (width < 1) {
        return false;
      }

      const height = getStageCanvasHeight(width);
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      if (
        width === lastSize.width &&
        height === lastSize.height &&
        dpr === lastSize.dpr
      ) {
        return false;
      }

      lastSize = { width, height, dpr };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      resizeSpaceScene(scene, width, height, dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    }

    resizeCanvas();

    const mediaQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");

    function handleMotionPreferenceChange() {
      scene.reducedMotion = Boolean(mediaQuery?.matches);
    }

    handleMotionPreferenceChange();
    mediaQuery?.addEventListener?.("change", handleMotionPreferenceChange);

    finishedRef.current = false;
    pausedRef.current = false;
    simTimeRef.current = 0;
    pendingRef.current = null;
    handlersRef.current.launchWave(sessionRef.current);
    sfxRef.current.unlock();

    if (soundOnRef.current) {
      void sfxRef.current.playStart();
    }

    handlersRef.current.showFeedback(
      {
        tone: "info",
        text: "출항! 위아래로 움직여 알맞은 단어 포드를 잡아요.",
      },
      { durationMs: 1900 },
    );
    testHooksRef.current?.onScene?.(scene);

    function frame(now) {
      animationFrame = window.requestAnimationFrame(frame);
      const rawDelta = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));

      lastFrame = now;

      if (pausedRef.current) {
        return;
      }

      const clock = testHooksRef.current?.clock;
      const scaleValue = Number(
        clock ? clock.timeScale : timeScaleRef.current,
      );
      const scale = Number.isFinite(scaleValue)
        ? clamp(scaleValue, 0.25, 12)
        : 1;
      const delta = rawDelta * scale;

      simTimeRef.current += delta;
      handlersRef.current.processPending();

      const current = sessionRef.current;
      const active =
        current.phase === "playing" && pendingRef.current === null;

      stepSpaceScene(scene, delta, {
        active,
        onPodContact: handlersRef.current.handlePodContact,
        onStarContact: handlersRef.current.handleStarContact,
        onWaveMissed: handlersRef.current.handleWaveMissed,
      });
      drawSpaceScene(ctx, scene);
    }

    const resizeObserver = new ResizeObserver(() => {
      const changed = resizeCanvas();

      if (changed && pausedRef.current) {
        drawSpaceScene(ctx, scene);
      }
    });

    resizeObserver.observe(wrap);
    animationFrame = window.requestAnimationFrame(frame);

    function handleVisibilityChange() {
      if (document.hidden && !pausedRef.current) {
        const current = sessionRef.current;

        if (current.phase === "playing" || current.phase === "between") {
          pausedRef.current = true;
          setPaused(true);
          speechRef.current?.cancel?.();
        }
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    function onKeyDown(event) {
      handlersRef.current.handleKeyDown(event);
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("keydown", onKeyDown);
      mediaQuery?.removeEventListener?.("change", handleMotionPreferenceChange);
      clearFeedbackTimer();
      speechRef.current?.cancel?.();
    };
  }, []);

  useEffect(() => {
    if (!overlayOpen) {
      return undefined;
    }

    const frameId = window.requestAnimationFrame(() => {
      overlayPrimaryRef.current?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [overlayOpen]);

  const canvasLabel = currentQuestion
    ? `우주선 조종 화면. ${
        currentQuestion.type === "ko-to-en"
          ? `뜻 "${currentQuestion.prompt}"에 맞는 영어 단어`
          : `영어 단어 "${currentQuestion.prompt}"의 뜻`
      }을 찾아 세 갈래 항로 사이로 우주선을 움직이세요. 위아래 화살표, W S 키, 또는 화면을 누르거나 끌어서 조종할 수 있어요.`
    : "우주선 조종 화면";

  return (
    <section className="space-page space-play" aria-labelledby="space-play-title">
      <h2 id="space-play-title" className="sr-only">
        영단어 우주 여행 조종 화면
      </h2>

      <div className="space-stage">
        <div className="space-hud">
          <div className="space-hud-main">
            <div
              className="space-shields"
              role="img"
              aria-label={`남은 보호막 ${session.shields}개, 모두 ${session.maxShields}개`}
            >
              {Array.from({ length: session.maxShields }, (_, index) => (
                <ShieldIcon key={index} active={index < session.shields} />
              ))}
              <strong>{session.shields}</strong>
            </div>

            <div
              className="space-hud-stat"
              role="group"
              aria-label={`점수 ${session.score}점`}
            >
              <span className="space-hud-label">점수</span>
              <strong>{session.score}</strong>
            </div>

            {session.combo >= 2 ? (
              <span
                key={session.combo}
                className="space-combo-pill"
                aria-label={`연속 정답 ${session.combo}개`}
              >
                <StarIcon />
                <span>연속 {session.combo}</span>
              </span>
            ) : null}
          </div>

          <div className="space-hud-side">
            <div
              className="space-hud-progress"
              role="group"
              aria-label={`여정 ${session.questionIndex + 1} / ${session.totalQuestions}`}
            >
              <span>
                {session.questionIndex + 1} / {session.totalQuestions}
              </span>
              <span className="space-hud-progress-bar" aria-hidden="true">
                <span style={{ width: `${progressPercent}%` }} />
              </span>
            </div>

            <button
              type="button"
              className="space-icon-button"
              onClick={toggleSound}
              aria-label={soundOn ? "소리 끄기" : "소리 켜기"}
            >
              <SpeakerIcon muted={!soundOn} />
              <span className="space-button-label">
                {soundOn ? "소리 끄기" : "소리 켜기"}
              </span>
            </button>

            <button
              type="button"
              className="space-icon-button"
              onClick={openPause}
              disabled={!canPause}
              aria-label="일시정지"
            >
              <PauseIcon />
              <span className="space-button-label">일시정지</span>
            </button>
          </div>
        </div>

        <div className="space-target-bar">
          <span
            className={`space-direction-chip${isReverse ? " is-reverse" : ""}`}
          >
            {currentQuestion?.directionLabel ?? "뜻 → 영어"}
          </span>
          <div
            className="space-target-copy"
            aria-live="polite"
            aria-atomic="true"
          >
            <p className="space-target-label">
              {currentQuestion?.promptLabel ?? "알맞은 단어를 찾아라!"}
            </p>
            <strong
              key={currentQuestion?.id ?? "prompt"}
              className="space-target-prompt"
              lang={currentQuestion?.promptLang ?? "ko"}
            >
              {currentQuestion?.prompt ?? ""}
            </strong>
          </div>
        </div>

        <div className="space-canvas-wrap" ref={canvasWrapRef}>
          <canvas
            ref={canvasRef}
            className="space-canvas"
            tabIndex={0}
            aria-label={canvasLabel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
          >
            이 게임은 자바스크립트 캔버스를 사용해요. 위아래 화살표 키나 화면
            누르기로 우주선을 움직여 주세요.
          </canvas>

          {feedback ? (
            <div
              key={`${feedback.tone}-${feedback.text}`}
              className={`space-feedback is-${feedback.tone}`}
              role="status"
            >
              <span aria-hidden="true">
                {feedback.tone === "success"
                  ? "✓"
                  : feedback.tone === "error"
                    ? "✕"
                    : "✦"}
              </span>
              <span>{feedback.text}</span>
            </div>
          ) : null}
        </div>

        {isCleared ? (
          <div className="space-arrival" role="status">
            <div className="space-arrival-card">
              <span className="space-arrival-kicker">Destination Reached</span>
              <strong>목적지 도착!</strong>
              <p>여행 기록을 정리하고 있어요...</p>
            </div>
          </div>
        ) : null}

        {paused ? (
          <div className="space-overlay" role="presentation">
            <div
              className="space-overlay-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="space-pause-title"
              ref={overlayCardRef}
              onKeyDown={handleOverlayKeyDown}
            >
              <button
                type="button"
                className="space-overlay-sound"
                onClick={toggleSound}
                aria-label={soundOn ? "소리 끄기" : "소리 켜기"}
              >
                <SpeakerIcon muted={!soundOn} />
                <span>{soundOn ? "소리 끄기" : "소리 켜기"}</span>
              </button>
              <p className="space-overlay-kicker">Pause</p>
              <h3 id="space-pause-title">잠시 항해를 멈췄어요</h3>
              <p className="space-overlay-lead">
                여정 {session.questionIndex + 1} / {session.totalQuestions} ·
                점수 {session.score}점 · 보호막 {session.shields}개
              </p>
              <div className="space-overlay-actions">
                <button
                  type="button"
                  className="space-primary-button btn-pulse"
                  onClick={resumeVoyage}
                  ref={overlayPrimaryRef}
                >
                  <PlayIcon />
                  계속 항해하기
                </button>
                <button
                  type="button"
                  className="space-secondary-button"
                  onClick={restartVoyage}
                >
                  이번 항로 처음부터
                </button>
                <button
                  type="button"
                  className="space-ghost-button"
                  onClick={exitVoyage}
                >
                  홈으로 나가기
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {session.phase === "failed" ? (
          <div className="space-overlay" role="presentation">
            <div
              className="space-overlay-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="space-fail-title"
              ref={overlayCardRef}
              onKeyDown={handleOverlayKeyDown}
            >
              <button
                type="button"
                className="space-overlay-sound"
                onClick={toggleSound}
                aria-label={soundOn ? "소리 끄기" : "소리 켜기"}
              >
                <SpeakerIcon muted={!soundOn} />
                <span>{soundOn ? "소리 끄기" : "소리 켜기"}</span>
              </button>
              <p className="space-overlay-kicker">Shield Empty</p>
              <h3 id="space-fail-title">보호막을 모두 잃었어요</h3>
              <p className="space-overlay-lead">
                우주선이 안전한 궤도로 돌아왔어요. 이번 문제를 다시 풀어
                볼까요?
              </p>
              <div className="space-overlay-mistake">
                <strong>마지막 선택</strong>
                <p>{failMessage}</p>
                {failReminder ? <p>{failReminder}</p> : null}
              </div>
              <div className="space-overlay-actions">
                <button
                  type="button"
                  className="space-primary-button btn-pulse"
                  onClick={resumeAfterFail}
                  ref={overlayPrimaryRef}
                >
                  이 문제부터 이어서 도전
                </button>
                <button
                  type="button"
                  className="space-secondary-button"
                  onClick={restartVoyage}
                >
                  처음부터 다시
                </button>
                <button
                  type="button"
                  className="space-ghost-button"
                  onClick={exitVoyage}
                >
                  홈으로 나가기
                </button>
              </div>
              <p className="space-overlay-note">
                이어서 도전하면 보호막 2개로 같은 문제부터 시작해요.
              </p>
            </div>
          </div>
        ) : null}
      </div>

      <div className="space-controls">
        <button
          type="button"
          className="space-control-button"
          onClick={() => moveShip(-1)}
          disabled={!canSteer}
          aria-label="우주선 위로 이동"
        >
          <ArrowIcon direction="up" />
          <span>위로</span>
        </button>
        <p className="space-controls-hint">
          <span className="space-hint-desktop">↑ ↓ · W S 키 / </span>
          화면을 누르거나 끌어서도 움직여요
        </p>
        <button
          type="button"
          className="space-control-button"
          onClick={() => moveShip(1)}
          disabled={!canSteer}
          aria-label="우주선 아래로 이동"
        >
          <ArrowIcon direction="down" />
          <span>아래로</span>
        </button>
      </div>
    </section>
  );
}
