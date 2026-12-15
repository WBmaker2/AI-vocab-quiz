import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { SoundGateCard } from "./SoundGateCard.jsx";
import { SentenceOrderPlayCard } from "./sentence-order/SentenceOrderPlayCard.jsx";
import { SentenceOrderResultCard } from "./sentence-order/SentenceOrderResultCard.jsx";
import {
  calculateSentenceSessionSummary,
  createSentenceQuestions,
  createTokenObjects,
  insertTokenInAnswer,
  isBoardComplete,
  isBoardCorrect,
  returnTokenToBank,
  swapAnswerToken,
  toggleBankToken,
} from "../utils/sentenceOrder.js";

const TTS_UNSUPPORTED_MESSAGE =
  "이 브라우저에서는 문장 듣기를 사용할 수 없어요. 단어 순서만으로 풀어 보세요.";

function createBoardForQuestion(question) {
  return {
    tokens: createTokenObjects(question.tokens),
    bankOrder: question.initialBankOrder,
    answerIds: [],
  };
}

function createEmptySessionState() {
  return {
    questionIndex: 0,
    attemptCount: 0,
    firstTryCount: 0,
    totalRetryCount: 0,
    feedback: "idle",
    board: { tokens: [], bankOrder: [], answerIds: [] },
    speechMessage: "",
  };
}

export function SentenceOrderQuiz({
  items = [],
  selectedUnits = [],
  speech,
  celebration,
  studentGrade,
  onBack,
}) {
  const [questions, setQuestions] = useState(() => createSentenceQuestions(items));
  const [phase, setPhase] = useState("ready");
  const [sessionId, setSessionId] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [attemptCount, setAttemptCount] = useState(0);
  const [firstTryCount, setFirstTryCount] = useState(0);
  const [totalRetryCount, setTotalRetryCount] = useState(0);
  const [feedback, setFeedback] = useState("idle");
  const [board, setBoard] = useState(() => ({
    tokens: [],
    bankOrder: [],
    answerIds: [],
  }));
  const [speechMessage, setSpeechMessage] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [pronunciationOpen, setPronunciationOpen] = useState(false);

  const speechRef = useRef(speech);
  speechRef.current = speech;
  const announcedKeyRef = useRef("");

  useEffect(() => {
    const nextQuestions = createSentenceQuestions(items);
    const emptyState = createEmptySessionState();
    setQuestions(nextQuestions);
    setPhase("ready");
    setSessionId(0);
    setQuestionIndex(emptyState.questionIndex);
    setAttemptCount(emptyState.attemptCount);
    setFirstTryCount(emptyState.firstTryCount);
    setTotalRetryCount(emptyState.totalRetryCount);
    setFeedback(emptyState.feedback);
    setBoard(emptyState.board);
    setSpeechMessage(emptyState.speechMessage);
    setPronunciationOpen(false);
    announcedKeyRef.current = "";
  }, [items]);

  useEffect(
    () => () => {
      speechRef.current?.cancel?.();
    },
    [],
  );

  const speakSentence = useCallback(async (text) => {
    const currentSpeech = speechRef.current;
    const cleanText = String(text ?? "").trim();

    if (!cleanText) {
      return;
    }

    if (!currentSpeech?.supported) {
      setSpeechMessage(TTS_UNSUPPORTED_MESSAGE);
      return;
    }

    setSpeechMessage("");

    try {
      if (typeof currentSpeech.speakAsync === "function") {
        await currentSpeech.speakAsync(cleanText, { lang: "en-US" });
        return;
      }

      const didSpeak = currentSpeech.speak?.(cleanText, { lang: "en-US" });
      if (didSpeak === false) {
        throw new Error("tts-speak-failed");
      }
    } catch {
      setSpeechMessage("문장을 읽지 못했어요. 다시 듣기를 눌러 주세요.");
    }
  }, []);

  const question = questions[questionIndex] ?? null;
  const totalQuestions = questions.length;
  const unitLabels = selectedUnits.map((unit) => `${unit}단원`);

  const announceQuestion = useEffectEvent((text) => {
    void speakSentence(text);
  });

  useEffect(() => {
    if (phase !== "playing" || !question) {
      return;
    }

    const announcementKey = `${sessionId}:${questionIndex}:${question.id}`;
    if (announcedKeyRef.current === announcementKey) {
      return;
    }

    announcedKeyRef.current = announcementKey;
    announceQuestion(question.text);
  }, [phase, question, questionIndex, sessionId]);

  function startPlaying(nextQuestions, nextSessionId) {
    const firstQuestion = nextQuestions[0];

    if (!firstQuestion) {
      return;
    }

    const ttsSupported = Boolean(speechRef.current?.supported);
    setQuestions(nextQuestions);
    setSessionId(nextSessionId);
    setQuestionIndex(0);
    setAttemptCount(0);
    setFirstTryCount(0);
    setTotalRetryCount(0);
    setFeedback("idle");
    setBoard(createBoardForQuestion(firstQuestion));
    setSpeechMessage(ttsSupported ? "" : TTS_UNSUPPORTED_MESSAGE);
    setPronunciationOpen(false);
    announcedKeyRef.current = "";
    setPhase("playing");
  }

  async function handleSoundGateStart() {
    if (preparing) {
      return;
    }

    const currentSpeech = speechRef.current;
    setPreparing(true);

    if (currentSpeech?.supported) {
      try {
        await currentSpeech.ensureVoicesReady?.(2500);
      } catch {
        // 음성 목록 준비가 늦어져도 시작은 막지 않는다.
      }

      try {
        currentSpeech.warmup?.();
      } catch {
        // 워밍업 실패는 재생 시 다시 시도한다.
      }
    }

    setPreparing(false);

    const freshQuestions = createSentenceQuestions(items);
    if (freshQuestions.length === 0) {
      return;
    }

    startPlaying(freshQuestions, sessionId + 1);
  }

  function handleRetry() {
    const freshQuestions = createSentenceQuestions(items);
    if (freshQuestions.length === 0) {
      return;
    }

    startPlaying(freshQuestions, sessionId + 1);
  }

  function handleToggleToken(tokenId) {
    if (phase !== "playing" || feedback === "correct") {
      return;
    }

    setBoard((current) => toggleBankToken(current, tokenId));
    setFeedback("idle");
  }

  function handlePlaceToken(tokenId, zone, index) {
    if (feedback === "correct") {
      return;
    }

    setBoard((current) =>
      zone === "bank"
        ? returnTokenToBank(current, tokenId)
        : insertTokenInAnswer(current, tokenId, index ?? undefined),
    );
    setFeedback("idle");
  }

  function handleMoveToken(tokenId, direction) {
    if (feedback === "correct") {
      return;
    }

    setBoard((current) => swapAnswerToken(current, tokenId, direction));
    setFeedback("idle");
  }

  function handleCheck() {
    if (
      phase !== "playing" ||
      !question ||
      feedback === "correct" ||
      !isBoardComplete(board)
    ) {
      return;
    }

    if (isBoardCorrect(board)) {
      setFeedback("correct");
      if (attemptCount === 0) {
        setFirstTryCount((current) => current + 1);
      }
      void celebration?.playSuccess?.();
      void speakSentence(question.text);
      return;
    }

    setAttemptCount((current) => current + 1);
    setTotalRetryCount((current) => current + 1);
    setFeedback("incorrect");
  }

  function handleNext() {
    if (feedback !== "correct" || !question) {
      return;
    }

    setPronunciationOpen(false);

    if (questionIndex >= totalQuestions - 1) {
      setPhase("complete");
      speechRef.current?.cancel?.();
      void celebration?.playCompletion?.();
      return;
    }

    const nextIndex = questionIndex + 1;
    const nextQuestion = questions[nextIndex];

    setQuestionIndex(nextIndex);
    setAttemptCount(0);
    setFeedback("idle");
    setSpeechMessage(
      speechRef.current?.supported ? "" : TTS_UNSUPPORTED_MESSAGE,
    );
    setBoard(createBoardForQuestion(nextQuestion));
  }

  function handleReplay() {
    if (!question || !speechRef.current?.supported) {
      return;
    }

    void speakSentence(question.text);
  }

  function handleBack() {
    speechRef.current?.cancel?.();
    onBack?.();
  }

  if (questions.length === 0) {
    return (
      <section className="workspace-panel">
        <div className="section-heading">
          <div>
            <p className="mode-label">Sentence Order</p>
            <h2>문장 순서 맞추기</h2>
          </div>
          <button type="button" className="ghost-button" onClick={handleBack}>
            홈으로
          </button>
        </div>
        <article className="empty-card">
          <h3>준비된 문장이 없습니다</h3>
          <p>공개된 문장이 있는 단원을 선택해 다시 시작해 주세요.</p>
          <div className="toolbar-row">
            <button type="button" className="ghost-button" onClick={handleBack}>
              홈으로
            </button>
          </div>
        </article>
      </section>
    );
  }

  if (phase === "ready") {
    const ttsSupported = Boolean(speech?.supported);

    return (
      <SoundGateCard
        title="문장 듣기 준비"
        description="시작 버튼을 누르면 문장을 읽어 주는 음성을 준비합니다. 각 문장은 시작하자마자 한 번 자동으로 들려주고, 언제든 다시 들을 수 있어요."
        itemCount={questions.length}
        preparing={preparing}
        startLabel={ttsSupported ? "소리 켜고 시작하기" : "단어 순서만으로 시작하기"}
        notice={
          ttsSupported
            ? ""
            : "이 브라우저에서는 문장 듣기를 사용할 수 없어요. 단어 순서만으로 활동을 시작할 수 있습니다."
        }
        ruleItems={[
          { label: "이번 문장 수", value: "{{itemCount}}개" },
          { label: "문장 듣기", value: ttsSupported ? "기기 TTS" : "사용 불가" },
          {
            label: "첫 문장",
            value: ttsSupported ? "자동 1회 재생" : "단어 순서만",
          },
          { label: "다시 듣기", value: ttsSupported ? "언제든 가능" : "숨김" },
        ]}
        onStart={handleSoundGateStart}
        onBack={handleBack}
      />
    );
  }

  if (phase === "complete") {
    const summary = calculateSentenceSessionSummary({
      totalQuestions,
      firstTryCount,
      totalRetryCount,
    });

    return (
      <section className="workspace-panel">
        <div className="section-heading">
          <div>
            <p className="mode-label">Sentence Order</p>
            <h2>문장 순서 맞추기</h2>
          </div>
          <button type="button" className="ghost-button" onClick={handleBack}>
            홈으로
          </button>
        </div>
        <SentenceOrderResultCard
          summary={summary}
          unitLabels={unitLabels}
          onRetry={handleRetry}
          onBack={handleBack}
        />
      </section>
    );
  }

  return (
    <section className="workspace-panel sentence-order-panel">
      <div className="section-heading">
        <div>
          <p className="mode-label">Sentence Order</p>
          <h2>문장 순서 맞추기</h2>
        </div>
        <button type="button" className="ghost-button" onClick={handleBack}>
          홈으로
        </button>
      </div>

      {question ? (
        <SentenceOrderPlayCard
          question={question}
          questionIndex={questionIndex}
          totalQuestions={totalQuestions}
          firstTryCount={firstTryCount}
          board={board}
          feedback={feedback}
          speech={speech}
          studentGrade={studentGrade}
          speechMessage={speechMessage}
          pronunciationOpen={pronunciationOpen}
          onReplay={handleReplay}
          onToggleToken={handleToggleToken}
          onMoveToken={handleMoveToken}
          onPlaceToken={handlePlaceToken}
          onCheck={handleCheck}
          onNext={handleNext}
          onOpenPronunciation={() => setPronunciationOpen(true)}
        />
      ) : null}
    </section>
  );
}
