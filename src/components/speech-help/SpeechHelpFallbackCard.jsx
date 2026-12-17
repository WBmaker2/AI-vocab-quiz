import { CHROME_DOWNLOAD_URL, EDGE_DOWNLOAD_URL } from "../../utils/speechHelp.js";

export function SpeechHelpFallbackCard({ browserLabel }) {
  return (
    <article className="speech-help-card">
      <p className="mode-label">Still Not Working</p>
      <h3>그래도 안 되면</h3>
      <ul className="speech-help-checklist">
        <li>
          Chrome 또는 Edge 최신 버전에서 열어 주세요. 현재 브라우저는{" "}
          <strong>{browserLabel}</strong>입니다.
        </li>
        <li>
          브라우저를 새로고침하거나 시크릿 창에서 다시 시도해 보세요.
        </li>
        <li>
          학교나 기관 네트워크에서 음성 서버가 막혀 있다면, 위의 영어 음성 인식
          팩이나 실험용 모델을 미리 내려받아 사용하세요.
        </li>
      </ul>
      <div className="speech-help-actions">
        <a
          className="speech-help-link-button"
          href={CHROME_DOWNLOAD_URL}
          target="_blank"
          rel="noreferrer noopener"
        >
          Chrome 내려받기
        </a>
        <a
          className="speech-help-link-button"
          href={EDGE_DOWNLOAD_URL}
          target="_blank"
          rel="noreferrer noopener"
        >
          Edge 내려받기
        </a>
      </div>
    </article>
  );
}
