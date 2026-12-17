export function SpeechHelpStatusGrid({
  ttsStateLabel,
  ttsTone,
  ttsSummary,
  sttSupported,
  sttTone,
  sttSummary,
  packLabel,
  packToneClass,
  packSummary,
}) {
  return (
    <div className="speech-help-status-grid" aria-label="현재 기기 음성 상태">
      <article className="speech-help-status-card">
        <span>듣기 · TTS</span>
        <strong className={ttsTone}>{ttsStateLabel}</strong>
        <small>{ttsSummary}</small>
      </article>
      <article className="speech-help-status-card">
        <span>말하기 · STT</span>
        <strong className={sttTone}>{sttSupported ? "사용 가능" : "지원 제한"}</strong>
        <small>{sttSummary}</small>
      </article>
      <article className="speech-help-status-card">
        <span>영어 음성 인식 팩</span>
        <strong className={packToneClass}>{packLabel}</strong>
        <small>{packSummary}</small>
      </article>
    </div>
  );
}
