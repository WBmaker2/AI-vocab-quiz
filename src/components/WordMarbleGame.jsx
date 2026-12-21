import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_MARBLE_DATA_SOURCE,
  useMarbleLibrary,
} from "../hooks/useMarbleLibrary.js";
import { MARBLE_DEFAULT_ROUNDS } from "../utils/marbleBoard.js";
import {
  advanceMarbleTurn,
  createMarbleGame,
  getMarbleCurrentPlayer,
  getMarbleResults,
  purchaseMarbleProperty,
  rollMarbleDice,
  skipMarblePurchase,
  submitMarbleChoiceAnswer,
  submitMarbleReadingAnswer,
} from "../utils/marbleEngine.js";
import { buildMarbleQuestionDeck } from "../utils/marbleQuestions.js";
import {
  getMarbleTurnAnnouncementText,
  playMarbleSpeech,
} from "../utils/marbleSpeech.js";
import {
  assignMarbleToken,
  buildMarblePlayersForGame,
  createDefaultMarblePlayers,
  isMarbleSetupReady,
  resizeMarblePlayers,
  updateMarblePlayerName,
} from "../utils/marbleSetup.js";
import "../styles/marble.css";
import { MarbleBoard } from "./marble/MarbleBoard.jsx";
import { MarbleLaunch } from "./marble/MarbleLaunch.jsx";
import { MarblePlayerPanel } from "./marble/MarblePlayerPanel.jsx";
import { MarbleQuestionDialog } from "./marble/MarbleQuestionDialog.jsx";
import { MarbleResult } from "./marble/MarbleResult.jsx";
import { MarbleSetup } from "./marble/MarbleSetup.jsx";

const ACTIVE_OVERLAY_PHASES = new Set(["question", "purchase", "feedback"]);
const ROLLING_FACES = [2, 4, 6, 1, 3, 5, 2, 4, 6, 1, 3, 5];
const CASH_EFFECT_DURATION_MS = 1700;

export function WordMarbleGame({
  initialGrade = "3",
  initialUnit = "",
  remoteConfigured = true,
  speech,
  celebration,
  onBack,
  dataSource = DEFAULT_MARBLE_DATA_SOURCE,
  rng = Math.random,
}) {
  const library = useMarbleLibrary({
    enabled: remoteConfigured,
    initialGrade,
    initialUnit,
    dataSource,
  });
  const [stage, setStage] = useState("launch");
  const [playerCount, setPlayerCount] = useState(2);
  const [players, setPlayers] = useState(() => createDefaultMarblePlayers(2));
  const [rounds, setRounds] = useState(MARBLE_DEFAULT_ROUNDS);
  const [gameState, setGameState] = useState(null);
  const [displayPositions, setDisplayPositions] = useState({});
  const [diceFace, setDiceFace] = useState(null);
  const [isRolling, setIsRolling] = useState(false);
  const [isTurnAnimating, setIsTurnAnimating] = useState(false);
  const [liveMessage, setLiveMessage] = useState("");
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [turnAnnouncement, setTurnAnnouncement] = useState(null);
  const [cashEffects, setCashEffects] = useState([]);
  const dieButtonRef = useRef(null);
  const exitCancelButtonRef = useRef(null);
  const turnAnnouncementIdRef = useRef(0);
  const animationRunRef = useRef(0);
  const timersRef = useRef(new Map());
  const rollLockRef = useRef(false);
  const finishedCelebratedRef = useRef(false);
  const previousCashRef = useRef(new Map());
  const pendingCashEffectsRef = useRef([]);
  const cashEffectTimersRef = useRef(new Map());
  const cashEffectIdRef = useRef(0);
  const speechRef = useRef(speech);
  speechRef.current = speech;

  const prepared = library.prepared;
  const gamePhase = gameState?.phase ?? "";
  const effectiveStage =
    (stage === "setup" && !prepared) || (stage === "play" && !gameState)
      ? "launch"
      : stage;
  const setupReady = isMarbleSetupReady(players);
  const overlayVisible = Boolean(
    effectiveStage === "play" &&
      gameState &&
      !isTurnAnimating &&
      ACTIVE_OVERLAY_PHASES.has(gamePhase),
  );

  function cancelAnimations() {
    animationRunRef.current += 1;
    rollLockRef.current = false;
    timersRef.current.forEach(({ timerId, resolve }) => {
      window.clearTimeout(timerId);
      resolve(false);
    });
    timersRef.current.clear();
  }

  function sleep(ms, runId) {
    return new Promise((resolve) => {
      const timerId = window.setTimeout(() => {
        timersRef.current.delete(timerId);
        resolve(runId === animationRunRef.current);
      }, ms);
      timersRef.current.set(timerId, { timerId, resolve });
    });
  }

  function clearCashEffects() {
    pendingCashEffectsRef.current = [];
    cashEffectTimersRef.current.forEach((timerId) => {
      window.clearTimeout(timerId);
    });
    cashEffectTimersRef.current.clear();
    setCashEffects([]);
  }

  const showCashEffects = useCallback((effects) => {
    if (!effects || effects.length === 0) {
      return;
    }

    setCashEffects((current) => [...current, ...effects].slice(-8));
    const timers = cashEffectTimersRef.current;

    effects.forEach((effect) => {
      const timerId = window.setTimeout(() => {
        timers.delete(effect.id);
        setCashEffects((current) =>
          current.filter((item) => item.id !== effect.id),
        );
      }, CASH_EFFECT_DURATION_MS);
      timers.set(effect.id, timerId);
    });
  }, []);

  function seedCashTracking(nextPlayers) {
    clearCashEffects();
    previousCashRef.current = new Map(
      nextPlayers.map((player) => [player.id, player.cash]),
    );
  }

  function resetCashTracking() {
    clearCashEffects();
    previousCashRef.current = new Map();
  }

  useEffect(() => {
    const timers = timersRef.current;
    const runRef = animationRunRef;
    const rollLock = rollLockRef;
    const cashTimers = cashEffectTimersRef.current;

    return () => {
      runRef.current += 1;
      rollLock.current = false;
      timers.forEach(({ timerId, resolve }) => {
        window.clearTimeout(timerId);
        resolve(false);
      });
      timers.clear();
      cashTimers.forEach((timerId) => {
        window.clearTimeout(timerId);
      });
      cashTimers.clear();
      speechRef.current?.cancel?.();
    };
  }, []);

  useEffect(() => {
    if (!gameState) {
      return undefined;
    }

    const previous = previousCashRef.current;
    const next = new Map();
    const nextEffects = [];

    gameState.players.forEach((player) => {
      next.set(player.id, player.cash);

      if (previous.has(player.id)) {
        const delta = player.cash - previous.get(player.id);

        if (delta !== 0) {
          cashEffectIdRef.current += 1;
          nextEffects.push({
            id: cashEffectIdRef.current,
            playerId: player.id,
            amount: delta,
          });
        }
      }
    });

    previousCashRef.current = next;

    if (nextEffects.length > 0) {
      if (overlayVisible) {
        pendingCashEffectsRef.current = [
          ...pendingCashEffectsRef.current,
          ...nextEffects,
        ];
      } else {
        showCashEffects(nextEffects);
      }
    }

    return undefined;
  }, [gameState, overlayVisible, showCashEffects]);

  useEffect(() => {
    if (overlayVisible || pendingCashEffectsRef.current.length === 0) {
      return undefined;
    }

    const queuedEffects = pendingCashEffectsRef.current;
    pendingCashEffectsRef.current = [];
    showCashEffects(queuedEffects);
    return undefined;
  }, [overlayVisible, showCashEffects]);

  useEffect(() => {
    if (
      effectiveStage !== "play" ||
      gamePhase !== "awaiting-roll" ||
      isTurnAnimating
    ) {
      return undefined;
    }

    const frameId = window.requestAnimationFrame(() => {
      dieButtonRef.current?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [
    effectiveStage,
    gamePhase,
    gameState?.currentTurnIndex,
    gameState?.round,
    isTurnAnimating,
  ]);

  const gameFinished = effectiveStage === "play" && gamePhase === "finished";

  useEffect(() => {
    if (!gameFinished || finishedCelebratedRef.current) {
      return undefined;
    }

    finishedCelebratedRef.current = true;
    void celebration?.playCompletion?.();
    return undefined;
  }, [celebration, gameFinished]);

  useEffect(() => {
    if (!exitConfirmOpen) {
      return undefined;
    }

    const frameId = window.requestAnimationFrame(() => {
      exitCancelButtonRef.current?.focus({ preventScroll: true });
    });

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setExitConfirmOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [exitConfirmOpen]);

  function queueTurnAnnouncement(nextState) {
    if (!nextState) {
      return;
    }

    const current = getMarbleCurrentPlayer(nextState);
    turnAnnouncementIdRef.current += 1;
    setTurnAnnouncement({
      id: turnAnnouncementIdRef.current,
      seat: current.seat,
    });
  }

  useEffect(() => {
    if (!turnAnnouncement) {
      return undefined;
    }

    const text = getMarbleTurnAnnouncementText(turnAnnouncement.seat);
    const timerId = window.setTimeout(() => {
      void playMarbleSpeech(speechRef.current, text, { rate: 0.92 });
    }, 60);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [turnAnnouncement]);

  async function handlePrepare() {
    const preparedOk = await library.prepareGame();

    if (preparedOk) {
      setStage("setup");
      setLiveMessage("단원 준비 완료! 참가자 수와 말을 골라 주세요.");
    }
  }

  function launchNewGame() {
    if (!prepared || !setupReady) {
      return;
    }

    cancelAnimations();
    speechRef.current?.cancel?.();

    let questionDeck;

    try {
      questionDeck = buildMarbleQuestionDeck({
        items: prepared.items,
        sentences: prepared.sentences,
        rng,
      });
    } catch (error) {
      setLiveMessage(
        error instanceof Error
          ? error.message
          : "문제를 만들지 못했어요. 단원을 다시 골라 주세요.",
      );
      return;
    }

    const next = createMarbleGame({
      players: buildMarblePlayersForGame(players),
      totalRounds: rounds,
      questionDeck,
      rng,
    });

    seedCashTracking(next.players);
    setGameState(next);
    setDisplayPositions(
      Object.fromEntries(next.players.map((player) => [player.id, player.position])),
    );
    setDiceFace(null);
    setIsRolling(false);
    setIsTurnAnimating(false);
    finishedCelebratedRef.current = false;
    setStage("play");
    queueTurnAnnouncement(next);

    const orderNames = next.turnOrder
      .map((playerId) => next.players.find((player) => player.id === playerId)?.name)
      .filter(Boolean)
      .join(" → ");
    const firstPlayer = getMarbleCurrentPlayer(next);
    setLiveMessage(
      `출발 순서는 ${orderNames}! ${firstPlayer.name}부터 주사위를 굴려 주세요.`,
    );
    speech?.warmup?.();
  }

  function handlePlayerCountChange(count) {
    setPlayerCount(count);
    setPlayers((current) => resizeMarblePlayers(current, count));
  }

  function handleNameChange(playerIndex, name) {
    setPlayers((current) => updateMarblePlayerName(current, playerIndex, name));
  }

  function handleAssignToken(playerIndex, tokenId) {
    setPlayers((current) => assignMarbleToken(current, playerIndex, tokenId));
  }

  function handleBackToLaunch() {
    cancelAnimations();
    resetCashTracking();
    speech?.cancel?.();
    setGameState(null);
    setDisplayPositions({});
    setDiceFace(null);
    setIsRolling(false);
    setIsTurnAnimating(false);
    setTurnAnnouncement(null);
    setStage("launch");
    setLiveMessage("단원을 다시 골라 주세요.");
  }

  function handleChangeSettings() {
    cancelAnimations();
    resetCashTracking();
    speech?.cancel?.();
    setTurnAnnouncement(null);
    setGameState(null);
    setDisplayPositions({});
    setDiceFace(null);
    setIsRolling(false);
    setIsTurnAnimating(false);
    setStage("setup");
    setLiveMessage("참가자와 말을 다시 골라 주세요.");
  }

  function handleExitRequest() {
    if (effectiveStage === "launch" || gameFinished) {
      onBack();
      return;
    }

    setExitConfirmOpen(true);
  }

  function handleConfirmExit() {
    setExitConfirmOpen(false);
    cancelAnimations();
    resetCashTracking();
    speech?.cancel?.();
    onBack();
  }

  async function handleRoll() {
    if (
      rollLockRef.current ||
      !gameState ||
      gameState.phase !== "awaiting-roll" ||
      isTurnAnimating ||
      isRolling
    ) {
      return;
    }

    const current = getMarbleCurrentPlayer(gameState);
    const next = rollMarbleDice(gameState, rng);

    if (next === gameState) {
      return;
    }

    const move = next.lastMove;
    cancelAnimations();
    rollLockRef.current = true;
    const runId = animationRunRef.current + 1;
    animationRunRef.current = runId;
    const reduceMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
    const rollDuration = reduceMotion ? 180 : 850;
    const stepDelay = reduceMotion ? 40 : 150;
    const gapDelay = reduceMotion ? 30 : 220;
    const airportDelay = reduceMotion ? 80 : 320;

    setIsTurnAnimating(true);
    setIsRolling(true);
    setDiceFace(null);
    setGameState(next);
    setLiveMessage(`${current.name}, 주사위를 굴려요!`);

    const tickCount = Math.max(1, Math.floor(rollDuration / 85) - 1);

    async function runFaceCycle() {
      for (let tick = 0; tick < tickCount; tick += 1) {
        if (runId !== animationRunRef.current) {
          return;
        }

        setDiceFace(ROLLING_FACES[tick % ROLLING_FACES.length]);
        const alive = await sleep(80, runId);

        if (!alive) {
          return;
        }
      }
    }

    void runFaceCycle();

    const rolled = await sleep(rollDuration, runId);

    if (!rolled || runId !== animationRunRef.current) {
      return;
    }

    setIsRolling(false);
    setDiceFace(next.lastRoll);
    setLiveMessage(
      `주사위 결과는 ${next.lastRoll}! ${next.lastRoll}칸 이동해요.`,
    );

    const pause = await sleep(gapDelay, runId);

    if (!pause || runId !== animationRunRef.current) {
      return;
    }

    for (const stepPosition of move.path) {
      setDisplayPositions((currentPositions) => ({
        ...currentPositions,
        [move.playerId]: stepPosition,
      }));
      const moved = await sleep(stepDelay, runId);

      if (!moved || runId !== animationRunRef.current) {
        return;
      }
    }

    if (move.airportJump) {
      setLiveMessage("공항에 도착! 출발점으로 날아가요.");
      const airportPause = await sleep(airportDelay, runId);

      if (!airportPause || runId !== animationRunRef.current) {
        return;
      }

      setDisplayPositions((currentPositions) => ({
        ...currentPositions,
        [move.playerId]: move.finalPosition,
      }));
      const airportLanded = await sleep(stepDelay, runId);

      if (!airportLanded || runId !== animationRunRef.current) {
        return;
      }
    }

    setDisplayPositions((currentPositions) => ({
      ...currentPositions,
      [move.playerId]: move.finalPosition,
    }));
    rollLockRef.current = false;
    setIsTurnAnimating(false);

    if (next.phase === "question") {
      setLiveMessage(
        `${move.passedStart ? "출발점을 지나 $500을 받았어요. " : ""}${current.name}, 도착한 곳의 문제를 풀어 주세요.`,
      );
    } else if (next.resolution) {
      setLiveMessage(`${next.resolution.title}. ${next.resolution.message}`);
    }
  }

  function handleChoiceAnswer(optionIndex) {
    if (!gameState || gameState.phase !== "question") {
      return;
    }

    const next = submitMarbleChoiceAnswer(gameState, optionIndex);

    if (next === gameState) {
      return;
    }

    setGameState(next);

    if (next.phase === "purchase") {
      setLiveMessage("정답! 이 땅을 살 수 있어요.");
    } else if (next.resolution) {
      setLiveMessage(`${next.resolution.title}. ${next.resolution.message}`);
    }
  }

  function handleReadingJudge(correct) {
    if (!gameState || gameState.phase !== "question") {
      return "ignored";
    }

    const next = submitMarbleReadingAnswer(gameState, correct);

    if (next === gameState) {
      return "ignored";
    }

    setGameState(next);

    if (next.phase === "question") {
      setLiveMessage(
        "친구들이 오답이라고 했어요. 같은 문제를 한 번 더 도전할 수 있어요!",
      );
      return "retry";
    }

    if (next.phase === "purchase") {
      setLiveMessage(
        next.pending?.readingRetries > 0
          ? "두 번째 도전에서 정답! 이 땅을 살 수 있어요."
          : "친구들이 정답이라고 했어요! 이 땅을 살 수 있어요.",
      );
    } else if (next.resolution) {
      setLiveMessage(
        `친구들이 ${correct ? "정답" : "오답"}이라고 했어요. ${next.resolution.usedRetry ? "두 번째 도전 결과예요. " : ""}${next.resolution.title}. ${next.resolution.message}`,
      );
    }

    return "resolved";
  }

  function handleBuy() {
    if (!gameState || gameState.phase !== "purchase") {
      return;
    }

    const next = purchaseMarbleProperty(gameState);

    if (next === gameState) {
      return;
    }

    setGameState(next);
    setLiveMessage(`${next.resolution.title}. ${next.resolution.message}`);
  }

  function handleSkip() {
    if (!gameState || gameState.phase !== "purchase") {
      return;
    }

    const next = skipMarblePurchase(gameState);

    if (next === gameState) {
      return;
    }

    setGameState(next);
    setLiveMessage(`${next.resolution.title}. ${next.resolution.message}`);
  }

  function handleNextTurn() {
    if (!gameState || gameState.phase !== "feedback") {
      return;
    }

    const next = advanceMarbleTurn(gameState);

    if (next === gameState) {
      return;
    }

    speechRef.current?.cancel?.();
    setDiceFace(null);
    setIsRolling(false);
    setGameState(next);
    setDisplayPositions(
      Object.fromEntries(next.players.map((player) => [player.id, player.position])),
    );

    if (next.phase === "finished") {
      setTurnAnnouncement(null);
      setLiveMessage("게임이 끝났어요! 결과를 확인해 보세요.");
      return;
    }

    const current = getMarbleCurrentPlayer(next);
    queueTurnAnnouncement(next);
    setLiveMessage(
      `${next.round}라운드! ${current.name} 차례예요. 주사위를 굴려 주세요.`,
    );
  }

  const currentPlayer = gameState ? getMarbleCurrentPlayer(gameState) : null;
  const isFinalTurn = Boolean(
    gameState &&
      gameState.round === gameState.totalRounds &&
      gameState.currentTurnIndex === gameState.turnOrder.length - 1,
  );
  const results = gameFinished ? getMarbleResults(gameState) : null;
  const toolbarNote =
    effectiveStage === "setup" && prepared
      ? `${prepared.grade}학년 · ${prepared.units.join(", ")}단원 · 참가자 설정`
      : prepared && gameState
        ? `${prepared.grade}학년 · ${prepared.units.join(", ")}단원 · ${gameState.totalRounds}라운드`
        : "";

  return (
    <div className="marble-page" data-stage={effectiveStage}>
      {effectiveStage !== "launch" ? (
        <div className="marble-toolbar">
          <span className="marble-toolbar-note">{toolbarNote}</span>
          <button
            type="button"
            className="ghost-button marble-toolbar-exit"
            onClick={handleExitRequest}
          >
            {gameFinished ? "홈으로" : "나가기"}
          </button>
        </div>
      ) : null}

      {effectiveStage === "launch" ? (
        <MarbleLaunch
          library={library}
          remoteConfigured={remoteConfigured}
          onPrepare={handlePrepare}
          onBack={onBack}
        />
      ) : null}

      {effectiveStage === "setup" && prepared ? (
        <MarbleSetup
          prepared={prepared}
          players={players}
          playerCount={playerCount}
          rounds={rounds}
          onPlayerCountChange={handlePlayerCountChange}
          onNameChange={handleNameChange}
          onAssignToken={handleAssignToken}
          onRoundsChange={setRounds}
          onStart={launchNewGame}
          onChangeUnits={handleBackToLaunch}
          onExit={handleExitRequest}
          ready={setupReady}
        />
      ) : null}

      {effectiveStage === "play" && gameState && !gameFinished ? (
        <div className="marble-play-layout">
          <MarbleBoard
            gameState={gameState}
            displayPositions={displayPositions}
            diceFace={diceFace}
            isRolling={isRolling}
            isTurnAnimating={isTurnAnimating}
            onRoll={handleRoll}
            dieButtonRef={dieButtonRef}
          />
          <MarblePlayerPanel
            gameState={gameState}
            cashEffects={cashEffects}
          />
        </div>
      ) : null}

      {gameFinished && results && prepared ? (
        <MarbleResult
          gameState={gameState}
          results={results}
          prepared={prepared}
          speech={speech}
          onPlayAgain={launchNewGame}
          onChangeSettings={handleChangeSettings}
          onChooseUnits={handleBackToLaunch}
        />
      ) : null}

      {overlayVisible ? (
        <MarbleQuestionDialog
          phase={gameState.phase}
          pending={gameState.pending}
          resolution={gameState.resolution}
          currentPlayer={currentPlayer}
          players={gameState.players}
          speech={speech}
          startRewardNote={Boolean(gameState.lastMove?.passedStart)}
          isFinalTurn={isFinalTurn}
          onChoiceAnswer={handleChoiceAnswer}
          onReadingJudge={handleReadingJudge}
          onBuy={handleBuy}
          onSkip={handleSkip}
          onNextTurn={handleNextTurn}
        />
      ) : null}

      {exitConfirmOpen ? (
        <div className="marble-overlay marble-confirm-overlay" role="presentation">
          <div
            className="marble-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="marble-exit-title"
            aria-describedby="marble-exit-description"
          >
            <span className="marble-confirm-icon" aria-hidden="true">
              🚪
            </span>
            <h2 id="marble-exit-title">게임을 나갈까요?</h2>
            <p id="marble-exit-description">
              지금 나가면 지금까지 진행한 내용이 사라져요.
            </p>
            <div className="marble-dialog-actions">
              <button
                ref={exitCancelButtonRef}
                type="button"
                className="primary-button"
                onClick={() => setExitConfirmOpen(false)}
              >
                계속하기
              </button>
              <button
                type="button"
                className="secondary-button marble-wrong-button"
                onClick={handleConfirmExit}
              >
                홈으로 나가기
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {liveMessage}
      </div>
    </div>
  );
}
