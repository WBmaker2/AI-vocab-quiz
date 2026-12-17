export function SpeechHelpSttCard({
  sttSupported,
  browserAdvice,
  showBrowserAdvice,
  packBusy,
  packDone,
  packUnsupported,
  packMessage,
  packTone,
  packButtonLabel,
  offlineModel,
  onDownloadPack,
  onPrepareOfflineModel,
}) {
  const offlineModelBusy = offlineModel.status === "loading";

  return (
    <article className="speech-help-card">
      <div className="speech-help-card-head">
        <div>
          <p className="mode-label">STT · 말하기</p>
          <h3>마이크 인식이 안 될 때</h3>
        </div>
        <span className={`support-pill ${sttSupported ? "on" : "off"}`}>
          STT {sttSupported ? "사용 가능" : "지원 제한"}
        </span>
      </div>

      <p className="speech-help-copy">
        Chrome·Edge에서는 <strong>영어 음성 인식 팩</strong>을 한 번만 내려받아
        두면, 음성 인식 서버에 연결하지 못하거나 인터넷이 불안정해도 기기
        안에서 말하기 연습을 이어갈 수 있습니다.
      </p>

      {showBrowserAdvice ? (
        <p className="inline-hint warning-hint speech-help-browser-note">
          {browserAdvice}
        </p>
      ) : null}

      <div className="speech-help-actions">
        <button
          type="button"
          className="primary-button"
          onClick={onDownloadPack}
          disabled={packBusy || packDone || packUnsupported}
          aria-busy={packBusy}
        >
          {packButtonLabel}
        </button>
      </div>

      {packMessage ? (
        <p
          className={`speech-help-feedback is-${packTone}`}
          role="status"
          aria-live="polite"
        >
          {packMessage}
        </p>
      ) : null}

      <ul className="speech-help-checklist">
        <li>
          주소창의 자물쇠(사이트 정보) 아이콘에서 <strong>마이크</strong>를{" "}
          <strong>허용</strong>으로 바꿔 주세요.
        </li>
        <li>
          Chrome·Edge를 최신 버전으로 업데이트하고, 광고 차단 확장은 잠시 꺼
          주세요.
        </li>
        <li>
          다른 앱이 마이크를 사용 중이라면 종료한 뒤 다시 시도하세요.
        </li>
      </ul>

      <details className="speech-help-details">
        <summary>
          기기 내 인식 팩을 쓸 수 없나요? (실험용 오프라인 모델)
        </summary>
        <p className="speech-help-copy">
          기기 내 음성 인식을 지원하지 않는 브라우저에서도 작은 인식 모델을 한
          번 내려받으면, 녹음한 단어를 기기 안에서 확인하는 실험적 연습(점수
          미반영)을 쓸 수 있습니다.
        </p>
        <div className="speech-help-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={onPrepareOfflineModel}
            disabled={offlineModelBusy}
            aria-busy={offlineModelBusy}
          >
            {offlineModelBusy
              ? "실험용 인식 모델 준비 중..."
              : offlineModel.status === "ready"
                ? "실험용 인식 모델 다시 확인"
                : "실험용 인식 모델 내려받기"}
          </button>
        </div>
        {offlineModel.message ? (
          <p
            className={`speech-help-feedback is-${offlineModel.tone}`}
            role="status"
            aria-live="polite"
          >
            {offlineModel.message}
          </p>
        ) : null}
      </details>
    </article>
  );
}
