import { useState } from "react";
import {
  DEFAULT_SPACE_VOYAGE_DATA_SOURCE,
  useSpaceVoyageLibrary,
} from "../hooks/useSpaceVoyageLibrary.js";
import {
  buildSpaceQuestionDeck,
  countSpaceTargets,
  getSpaceVoyageSummary,
} from "../utils/spaceVoyage.js";
import "../styles/spaceVoyage.css";
import { SpaceLaunch } from "./space/SpaceLaunch.jsx";
import { SpacePlay } from "./space/SpacePlay.jsx";
import { SpaceResult } from "./space/SpaceResult.jsx";
import { SpaceSetup } from "./space/SpaceSetup.jsx";

export function WordSpaceVoyageGame({
  initialGrade = "3",
  initialUnit = "",
  remoteConfigured = true,
  speech,
  celebration,
  onBack,
  dataSource = DEFAULT_SPACE_VOYAGE_DATA_SOURCE,
  rng = Math.random,
  spaceTestHooks = null,
  spaceTimeScale = 1,
}) {
  const library = useSpaceVoyageLibrary({
    enabled: remoteConfigured,
    initialGrade,
    initialUnit,
    dataSource,
  });
  const [stage, setStage] = useState("launch");
  const [courseLength, setCourseLength] = useState(12);
  const [run, setRun] = useState(null);
  const [summary, setSummary] = useState(null);
  const [startError, setStartError] = useState("");
  const prepared = library.prepared;
  const effectiveStage =
    (stage === "setup" && !prepared) ||
    ((stage === "play" || stage === "result") && !prepared)
      ? "launch"
      : stage;

  async function handlePrepare() {
    setStartError("");
    const preparedOk = await library.prepareVoyage();

    if (preparedOk) {
      setStage("setup");
    }
  }

  function handleStartVoyage() {
    if (!prepared) {
      return;
    }

    setStartError("");

    try {
      const availableCount = countSpaceTargets(prepared.items);
      const requestedCount = Math.min(courseLength, availableCount);
      const deck = buildSpaceQuestionDeck({
        items: prepared.items,
        count: requestedCount,
        rng,
      });

      setSummary(null);
      setRun({
        deck,
        courseLength: deck.length,
        roundKey: `${Date.now()}-${deck.length}-${Math.random()}`,
      });
      setStage("play");
    } catch (error) {
      setStartError(
        error instanceof Error
          ? error.message
          : "항로 문제를 만들지 못했어요. 단원을 다시 골라 주세요.",
      );
    }
  }

  function handleComplete(finalSession) {
    setSummary(getSpaceVoyageSummary(finalSession));
    setStage("result");
  }

  function handleChangeUnits() {
    setStartError("");
    setSummary(null);
    setRun(null);
    setStage("launch");
  }

  return (
    <>
      {effectiveStage === "launch" ? (
        <SpaceLaunch
          library={library}
          remoteConfigured={remoteConfigured}
          onPrepare={handlePrepare}
          onBack={onBack}
        />
      ) : null}

      {effectiveStage === "setup" && prepared ? (
        <SpaceSetup
          prepared={prepared}
          courseLength={courseLength}
          startError={startError}
          onCourseLengthChange={setCourseLength}
          onStart={handleStartVoyage}
          onChangeUnits={handleChangeUnits}
          onExit={onBack}
        />
      ) : null}

      {effectiveStage === "play" && run ? (
        <SpacePlay
          key={run.roundKey}
          deck={run.deck}
          courseLength={run.courseLength}
          speech={speech}
          celebration={celebration}
          onComplete={handleComplete}
          onExit={onBack}
          rng={rng}
          timeScale={spaceTimeScale}
          testHooks={spaceTestHooks}
        />
      ) : null}

      {effectiveStage === "result" && summary && prepared ? (
        <SpaceResult
          summary={summary}
          prepared={prepared}
          speech={speech}
          onPlayAgain={handleStartVoyage}
          onChangeUnits={handleChangeUnits}
          onHome={onBack}
        />
      ) : null}
    </>
  );
}
