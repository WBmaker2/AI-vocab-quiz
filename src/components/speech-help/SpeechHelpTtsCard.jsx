export function SpeechHelpTtsCard({
  ttsSupported,
  hasEnglishVoice,
  ttsTest,
  ttsGuide,
  onTestTts,
}) {
  const ttsReady = ttsSupported && hasEnglishVoice;

  return (
    <article className="speech-help-card">
      <div className="speech-help-card-head">
        <div>
          <p className="mode-label">TTS · 듣기</p>
          <h3>소리가 안 나거나 한국어로 들릴 때</h3>
        </div>
        <span className={`support-pill ${ttsReady ? "on" : "off"}`}>
          TTS {ttsReady ? "사용 가능" : "확인 필요"}
        </span>
      </div>

      <p className="speech-help-copy">
        이 앱은 온라인 원어민 MP3를 먼저 들려주고, 연결되지 않으면 기기의 영어
        음성(TTS)으로 읽어 줍니다. 기기에 영어 음성이 없으면 한국어 음성으로
        들릴 수 있어요.
      </p>

      <div className="speech-help-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={onTestTts}
          disabled={ttsTest.status === "playing"}
          aria-busy={ttsTest.status === "playing"}
        >
          {ttsTest.status === "playing"
            ? "소리 확인 중..."
            : "영어 발음 소리 테스트"}
        </button>
      </div>

      {ttsTest.message ? (
        <p
          className={`speech-help-feedback is-${ttsTest.tone}`}
          role="status"
          aria-live="polite"
        >
          {ttsTest.message}
        </p>
      ) : null}

      <div className="speech-help-guide">
        <h4>{ttsGuide.label}에서 영어 음성 내려받기</h4>
        <ol className="speech-help-steps">
          {ttsGuide.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>

      <ul className="speech-help-checklist">
        <li>
          기기 볼륨이 음소거가 아닌지, 브라우저 탭이 음소거되지 않았는지
          확인하세요.
        </li>
        <li>
          인터넷이 연결되어 있으면 원어민 온라인 음원으로 먼저 들려줍니다.
          연결이 안 되면 위 설치 방법으로 영어 음성을 준비해 주세요.
        </li>
      </ul>
    </article>
  );
}
