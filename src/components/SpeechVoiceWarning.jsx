export function SpeechVoiceWarning({ speech, pronunciation }) {
  if (!speech) {
    return null;
  }

  // 온라인 원어민 MP3로 재생 중이면 기기 음성 경고가 필요 없다.
  if (pronunciation?.lastSource === "mp3") {
    return null;
  }

  if (pronunciation?.lastError) {
    return (
      <article className="notice-card" role="note">
        <strong>원어민 발음을 불러오지 못했어요</strong>
        <p>
          네트워크 상태를 확인한 뒤 다시 듣기 버튼을 눌러주세요. 계속 안 되면 홈
          화면의 `음성 문제 해결` 버튼에서 Chrome·Edge 내려받기와 영어 음성
          설치 방법을 확인하세요.
        </p>
      </article>
    );
  }

  if (!speech.supported) {
    return (
      <article className="notice-card" role="note">
        <strong>기기 음성 읽기를 지원하지 않아요</strong>
        <p>
          원어민 온라인 음원으로 먼저 들려줍니다. 소리가 안 들리면 다시 듣기
          버튼을 누르거나, 홈 화면의 `음성 문제 해결` 버튼에서 Chrome·Edge
          내려받기 안내를 확인하세요.
        </p>
      </article>
    );
  }

  if (!speech.voicesReady) {
    return (
      <article className="notice-card" role="status">
        <p>영어 음성을 준비하는 중입니다. 잠시 후 자동으로 읽어줍니다.</p>
      </article>
    );
  }

  if (speech.hasEnglishVoice && !speech.speakError) {
    return null;
  }

  if (!speech.hasEnglishVoice && pronunciation) {
    if (pronunciation.lastSource === "tts") {
      return (
        <article className="notice-card" role="note">
          <strong>기기 음성으로 대신 읽었어요</strong>
          <p>
            온라인 원어민 음원을 불러오지 못해 기기에 있는 음성으로 읽었습니다.
            다시 듣기를 누르면 온라인 음원을 한 번 더 시도합니다.
          </p>
        </article>
      );
    }

    return (
      <article className="notice-card" role="note">
        <strong>원어민 음원으로 들려주는 중이에요</strong>
        <p>
          기기에 영어 음성이 없어도 원어민 온라인 음원으로 먼저 들려줍니다.
          잘 안 들리면 다시 듣기 버튼을 눌러주세요.
        </p>
      </article>
    );
  }

  return (
    <article className="notice-card" role="note">
      <strong>영어 음성이 없어서 한국어 음성으로 들릴 수 있어요</strong>
      <p>
        잘 안 들리면 홈 화면의 `음성 문제 해결` 버튼에서 기기별 영어 음성 설치
        방법을 확인하세요. 설치 후 아래 다시 듣기 버튼을 눌러주세요.
      </p>
    </article>
  );
}
