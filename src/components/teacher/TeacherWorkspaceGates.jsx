function GateShell({ eyebrow, title, actions, children }) {
  return (
    <section className="workspace-panel">
      <div className="section-heading">
        <div>
          <p className="mode-label">{eyebrow}</p>
          <h2>{title}</h2>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function HomeButton({ onBack }) {
  return (
    <button className="ghost-button" onClick={onBack}>
      홈으로
    </button>
  );
}

function SignOutButton({ onSignOut }) {
  return (
    <button className="ghost-button" onClick={onSignOut}>
      로그아웃
    </button>
  );
}

export function RemoteConfigGate({ onBack }) {
  return (
    <GateShell eyebrow="Teacher Mode" title="선생님 모드 설정 필요" actions={<HomeButton onBack={onBack} />}>
      <article className="empty-card">
        <h3>Firebase 환경 변수가 필요합니다</h3>
        <p>
          Google 로그인과 학습 자료 저장을 사용하려면 Firebase 웹 앱 설정값을
          먼저 입력하세요.
        </p>
      </article>
    </GateShell>
  );
}

export function LoadingGate({ onBack }) {
  return (
    <GateShell eyebrow="Teacher Mode" title="관리자 정보를 확인하는 중입니다" actions={<HomeButton onBack={onBack} />}>
      <article className="empty-card">
        <h3>잠시만 기다리세요</h3>
        <p>로그인 상태와 관리자 정보를 확인하고 있습니다.</p>
      </article>
    </GateShell>
  );
}

export function SignInGate({ onBack, auth }) {
  return (
    <GateShell eyebrow="Teacher Mode" title="Google 로그인 후 시작" actions={<HomeButton onBack={onBack} />}>
      <article className="form-card">
        <p className="inline-hint">
          학습 자료 관리 화면은 Google 로그인 후 사용할 수 있습니다. 승인된
          관리자는 초등학교 3~6학년 영어 YBM(최) 교과의 단어·문장 학습 자료를
          관리할 수 있습니다.
        </p>
        {auth.error ? (
          <p className="inline-hint warning-hint">{auth.error}</p>
        ) : null}
        <div className="toolbar-row">
          <button className="primary-button" onClick={auth.signInWithGoogle}>
            Google로 로그인
          </button>
        </div>
      </article>
    </GateShell>
  );
}

export function ProfileErrorGate({ auth, profileError }) {
  return (
    <GateShell
      eyebrow="Teacher Mode"
      title="관리자 정보를 불러오지 못했습니다"
      actions={<SignOutButton onSignOut={auth.signOut} />}
    >
      <article className="empty-card">
        <h3>프로필 오류</h3>
        <p>{profileError}</p>
      </article>
    </GateShell>
  );
}

export function OnboardingGate({ onBack, auth, onboarding }) {
  return (
    <section className="workspace-panel">
      <div className="section-heading">
        <div>
          <p className="mode-label">Curriculum Admin</p>
          <h2>관리자 정보 등록</h2>
        </div>
        <div className="toolbar-row">
          <HomeButton onBack={onBack} />
          <SignOutButton onSignOut={auth.signOut} />
        </div>
      </div>

      <article className="form-card">
        <p className="inline-hint">
          초등학교 3~6학년 영어 YBM(최) 교과 전용 학습 자료를 관리할 관리자
          이름을 입력하세요. 승인 후 단어·문장 학습 자료를 등록할 수 있습니다.
        </p>

        <div className="form-grid compact-grid">
          <label className="field field-wide">
            <span>관리자 이름</span>
            <input
              value={onboarding.teacherName}
              onChange={(event) =>
                onboarding.updateField("teacherName", event.target.value)
              }
              placeholder="예: 김영어"
            />
          </label>
        </div>

        {onboarding.error ? (
          <p className="inline-hint warning-hint" role="alert">
            {onboarding.error}
          </p>
        ) : null}
        {onboarding.status ? (
          <p className="inline-hint success-hint">{onboarding.status}</p>
        ) : null}

        <div className="toolbar-row">
          <button
            className="primary-button"
            onClick={onboarding.save}
            disabled={onboarding.saving}
          >
            {onboarding.saving ? "저장 중..." : "관리자 정보 저장"}
          </button>
        </div>
      </article>
    </section>
  );
}

export function ApprovalPendingGate({ onBack, auth, profile }) {
  return (
    <section className="workspace-panel approval-wait-panel">
      <div className="section-heading">
        <div>
          <p className="mode-label">Teacher Approval</p>
          <h2>선생님 승인 대기</h2>
        </div>
        <div className="toolbar-row">
          <HomeButton onBack={onBack} />
          <SignOutButton onSignOut={auth.signOut} />
        </div>
      </div>

      <article className="approval-wait-card">
        <p className="mode-label">Approval Requested</p>
        <h3>관리자 확인 후 학습 자료를 관리할 수 있습니다</h3>
        <p>
          {profile.teacherName} 관리자 정보로 승인 요청이 접수되었습니다. 승인
          되면 이 화면에서 초등학교 3~6학년 영어 YBM(최) 교과 학습 자료를 바로
          관리할 수 있습니다.
        </p>
      </article>
    </section>
  );
}
