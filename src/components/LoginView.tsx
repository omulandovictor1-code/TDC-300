import { useEffect, useState, type FormEvent, type RefObject } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  LogIn,
  KeyRound,
  Mail,
  CheckCircle2,
  UserPlus,
  RefreshCw,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import { TEACHER_EMAIL } from '../data/topicPapers';
import {
  FIREBASE_AUTH_PROVIDERS_URL,
  validateStudentInfo,
  type StudentInfo,
  type StudentValidationErrors,
} from '../utils/assessment';

interface LoginViewProps {
  portalMode?: 'student' | 'teacher';
  teacherAccessDenied?: boolean;
  googleUser: {
    uid: string;
    email: string;
    displayName: string;
    emailVerified?: boolean;
  } | null;
  authLoading: boolean;
  authError: string | null;
  savingProfile: boolean;
  onGoogleSignIn: () => void;
  onEmailSignIn?: (email: string, password: string) => Promise<void>;
  onEmailSignUp?: (name: string, email: string, password: string) => Promise<void>;
  onSendPasswordResetEmail?: (email: string) => Promise<{ ok: boolean; message: string }>;
  onResendVerificationEmail?: () => Promise<{ ok: boolean; message: string } | void>;
  onCheckEmailVerification?: () => Promise<void>;
  onSaveProfile: (student: StudentInfo) => Promise<void>;
  onSwitchPortal?: (portal: 'chooser' | 'student' | 'teacher') => void;
  onSignOut: () => void;
  nameInputRef: RefObject<HTMLInputElement | null>;
  emailPasswordEnabled?: boolean;
  onRefreshEmailProviderStatus?: () => Promise<boolean>;
}

export function LoginView({
  portalMode = 'student',
  teacherAccessDenied = false,
  googleUser,
  authLoading,
  authError,
  savingProfile,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onSendPasswordResetEmail,
  onResendVerificationEmail,
  onCheckEmailVerification,
  onSaveProfile,
  onSwitchPortal,
  onSignOut,
  nameInputRef,
  emailPasswordEnabled = true,
  onRefreshEmailProviderStatus,
}: LoginViewProps) {
  const [name, setName] = useState(googleUser?.displayName ?? '');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<StudentValidationErrors>({});

  const [authPanel, setAuthPanel] = useState<'email-signin' | 'email-signup' | 'reset'>(
    'email-signin'
  );
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [signUpName, setSignUpName] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetSending, setResetSending] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (portalMode === 'teacher' && authPanel === 'email-signup') {
      setAuthPanel('email-signin');
    }
  }, [portalMode, authPanel]);

  useEffect(() => {
    if (googleUser?.displayName && !name) {
      setName(googleUser.displayName);
    }
  }, [googleUser, name]);

  const handleProfileSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!googleUser) return;

    const candidate: StudentInfo = {
      name: name.trim(),
      phone: phone.trim(),
      email: googleUser.email.trim(),
    };
    const nextErrors = validateStudentInfo(candidate);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    await onSaveProfile(candidate);
  };

  const renderAuthCard = () => {
    if (teacherAccessDenied && googleUser) {
      return (
        <div
          data-testid="teacher-access-denied-card"
          className="bg-white rounded-lg p-6 sm:p-8 border border-[#dde2df] border-t-4 border-t-[#c5221f] space-y-5"
        >
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#c5221f]">
              RESTRICTED WORKSPACE · TEACHER &amp; ADMIN PORTAL
            </p>
            <h2 className="font-display text-2xl font-bold text-[#14362b]">
              Not Authorized as Teacher or Admin
            </h2>
            <p className="text-sm text-[#4b5853] leading-relaxed">
              You are signed in as <strong className="text-[#14362b]">{googleUser.email}</strong>. Only Permanent Admin (<strong className="text-[#14362b]">{TEACHER_EMAIL}</strong>) or Co-Teachers added in the Teacher Roster can open the Teacher &amp; Admin Portal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onSwitchPortal && (
              <button
                type="button"
                onClick={() => onSwitchPortal('student')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#c87d28] hover:bg-[#a8651b] text-white text-sm font-semibold rounded-md cursor-pointer"
              >
                <span>Open Student Portal with this Account</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
            >
              Sign Out &amp; Use Teacher Email
            </button>
          </div>
        </div>
      );
    }

    if (!googleUser) {
      return (
        <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#dde2df] border-t-4 border-t-[#14362b] space-y-5">
          {onSwitchPortal && (
            <div
              role="group"
              aria-label="Portal login mode"
              className="grid grid-cols-2 gap-2 p-1 bg-[#f4f5f2] border border-[#dde2df] rounded-lg"
            >
              <button
                type="button"
                data-testid="enter-student-portal-btn"
                onClick={() => onSwitchPortal('student')}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  portalMode === 'student'
                    ? 'bg-[#c87d28] text-white shadow-xs'
                    : 'text-[#14362b] hover:bg-white'
                }`}
              >
                <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Student Sign-In</span>
              </button>
              <button
                type="button"
                data-testid="enter-teacher-portal-btn"
                onClick={() => onSwitchPortal('teacher')}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  portalMode === 'teacher'
                    ? 'bg-[#14362b] text-white shadow-xs'
                    : 'text-[#14362b] hover:bg-white'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Teacher &amp; Admin</span>
              </button>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-[#c87d28] mb-1">
              {portalMode === 'teacher'
                ? 'DEDICATED TEACHER & ADMIN PORTAL'
                : 'DEDICATED STUDENT PORTAL'}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#14362b] mb-1">
              {portalMode === 'teacher'
                ? 'Teacher & Admin Sign-In'
                : 'Student Portal Sign-In'}
            </h1>
            <p className="text-sm text-[#4b5853]">
              {portalMode === 'teacher'
                ? `Sign in as Permanent Admin (${TEACHER_EMAIL}) or as an invited Co-Teacher added via Email/WhatsApp.`
                : 'Sign in with Google or email and password to open your Student Portal.'}
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-md bg-[#fce8e6] border border-[#c5221f]/30 text-xs font-medium text-[#c5221f] space-y-2"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{authError}</span>
              </div>
              {portalMode === 'teacher' && (
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onGoogleSignIn}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-xs font-semibold rounded cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Sign in with Google ({TEACHER_EMAIL}) Instead</span>
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            data-testid="google-signin-btn"
            disabled={authLoading}
            onClick={onGoogleSignIn}
            className="w-full px-5 py-3.5 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-60 text-white font-semibold text-sm rounded-md transition-colors flex items-center justify-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14362b]"
          >
            <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {authLoading
                ? 'Connecting to Sign-In...'
                : portalMode === 'teacher'
                  ? 'Sign in with Google (Teacher / Admin)'
                  : 'Sign in with Google'}
            </span>
          </button>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-[#dde2df]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4b5853]">
              Or Use Email &amp; Password
            </span>
            <div className="h-px flex-1 bg-[#dde2df]" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onEmailSignIn && (
              <button
                type="button"
                data-testid="toggle-email-signin-btn"
                onClick={() => {
                  setResetFeedback(null);
                  setAuthPanel('email-signin');
                }}
                aria-expanded={authPanel === 'email-signin'}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  authPanel === 'email-signin'
                    ? 'bg-[#14362b] text-white border-[#14362b]'
                    : 'bg-white text-[#14362b] border-[#dde2df] hover:bg-[#f8f7f3]'
                }`}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Email &amp; Password Sign-In</span>
              </button>
            )}

            {portalMode === 'student' && onEmailSignUp && (
              <button
                type="button"
                data-testid="toggle-email-signup-btn"
                onClick={() => {
                  setResetFeedback(null);
                  setAuthPanel('email-signup');
                }}
                aria-expanded={authPanel === 'email-signup'}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  authPanel === 'email-signup'
                    ? 'bg-[#14362b] text-white border-[#14362b]'
                    : 'bg-white text-[#14362b] border-[#dde2df] hover:bg-[#f8f7f3]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Create Student Account</span>
              </button>
            )}

            {onSendPasswordResetEmail && (
              <button
                type="button"
                data-testid="open-reset-password-btn"
                onClick={() => {
                  setResetFeedback(null);
                  if (emailInput && !resetEmail) setResetEmail(emailInput);
                  setAuthPanel('reset');
                }}
                aria-expanded={authPanel === 'reset'}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  authPanel === 'reset'
                    ? 'bg-[#14362b] text-white border-[#14362b]'
                    : 'bg-white text-[#c87d28] border-[#c87d28]/40 hover:bg-[#fcf6eb]'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Reset Password by Email</span>
              </button>
            )}
          </div>

          {!emailPasswordEnabled && (
            <div
              role="alert"
              data-testid="email-provider-disabled-banner"
              className="p-3.5 rounded-md bg-[#fcf6eb] border border-[#c87d28]/45 text-xs text-[#1c2421] space-y-2"
            >
              <p className="font-semibold text-[#14362b] flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-[#c87d28] shrink-0" aria-hidden="true" />
                <span>Action Required Once by Admin: Enable Email/Password in Firebase</span>
              </p>
              <p className="text-[#4b5853] leading-relaxed">
                <strong>Email/Password sign-in is currently OFF</strong> on this Firebase project, which causes every new password reset email link to show{' '}
                <em>&ldquo;expired or already used&rdquo;</em>. You can still use <strong>Sign in with Google</strong> right now, or enable Email/Password once under{' '}
                <a
                  href={FIREBASE_AUTH_PROVIDERS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#14362b] underline hover:text-[#c87d28]"
                >
                  Firebase Authentication → Providers
                </a>{' '}
                (select <strong>Email/Password</strong> → toggle <strong>Enable</strong> → <strong>Save</strong>).
              </p>
              {onRefreshEmailProviderStatus && (
                <button
                  type="button"
                  onClick={() => void onRefreshEmailProviderStatus()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] rounded text-xs font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>I Enabled It — Recheck Status</span>
                </button>
              )}
            </div>
          )}

          {authPanel === 'email-signin' && onEmailSignIn && (
            <form
              onSubmit={async (e: FormEvent<HTMLFormElement>) => {
                e.preventDefault();
                await onEmailSignIn(emailInput, passwordInput);
              }}
              className="p-4 rounded-md bg-[#fcfcfa] border border-[#dde2df] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#14362b]">
                  Sign In with Email &amp; Password
                </p>
                {onSendPasswordResetEmail && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(emailInput);
                      setResetFeedback(null);
                      setAuthPanel('reset');
                    }}
                    className="text-xs font-semibold text-[#c87d28] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="signin-email"
                    className="block text-xs font-semibold text-[#14362b] mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    id="signin-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder={
                      portalMode === 'teacher' ? 'teacher@example.com' : 'student@example.com'
                    }
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                  />
                </div>
                <div>
                  <label
                    htmlFor="signin-password"
                    className="block text-xs font-semibold text-[#14362b] mb-1"
                  >
                    Password
                  </label>
                  <input
                    id="signin-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter password"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full sm:w-auto px-4 py-2 bg-[#14362b] hover:bg-[#1f4e3e] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
              >
                {authLoading ? 'Signing In...' : 'Sign In with Email'}
              </button>
            </form>
          )}

          {portalMode === 'student' && authPanel === 'email-signup' && onEmailSignUp && (
            <form
              onSubmit={async (e: FormEvent<HTMLFormElement>) => {
                e.preventDefault();
                await onEmailSignUp(signUpName, emailInput, passwordInput);
              }}
              className="p-4 rounded-md bg-[#fcfcfa] border border-[#dde2df] space-y-3"
            >
              <p className="text-xs font-semibold text-[#14362b]">
                Create Student Account (Email &amp; Password)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label
                    htmlFor="signup-name"
                    className="block text-xs font-semibold text-[#14362b] mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={signUpName}
                    onChange={(e) => setSignUpName(e.target.value)}
                    placeholder="Jane Wanjiku"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                  />
                </div>
                <div>
                  <label
                    htmlFor="signup-email"
                    className="block text-xs font-semibold text-[#14362b] mb-1"
                  >
                    Student Email
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                  />
                </div>
                <div>
                  <label
                    htmlFor="signup-password"
                    className="block text-xs font-semibold text-[#14362b] mb-1"
                  >
                    Password (6+ chars)
                  </label>
                  <input
                    id="signup-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full sm:w-auto px-4 py-2 bg-[#14362b] hover:bg-[#1f4e3e] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
              >
                {authLoading ? 'Creating Account...' : 'Create Account & Send Verification'}
              </button>
              <p className="text-[11px] text-[#4b5853] leading-relaxed">
                A verification email is requested for your address and logged for Teacher Omulando (<strong>{TEACHER_EMAIL}</strong>) so both you and the Teacher receive verification details.
              </p>
            </form>
          )}

          {authPanel === 'reset' && onSendPasswordResetEmail && (
            <form
              data-testid="login-password-reset-form"
              onSubmit={async (e: FormEvent<HTMLFormElement>) => {
                e.preventDefault();
                setResetSending(true);
                setResetFeedback(null);
                try {
                  const result = await onSendPasswordResetEmail(resetEmail);
                  setResetFeedback(result);
                } finally {
                  setResetSending(false);
                }
              }}
              className="p-4 rounded-md bg-[#fcfcfa] border border-[#c87d28]/35 space-y-3"
            >
              <div>
                <p className="text-xs font-semibold text-[#14362b]">
                  Reset Account Password via Email
                </p>
                <p className="text-xs text-[#4b5853] mt-0.5">
                  Enter your registered email address and we will email you a password reset link. Open only the <strong>newest email</strong> once within 1 hour.
                </p>
              </div>

              {resetFeedback && (
                <div
                  role={resetFeedback.ok ? 'status' : 'alert'}
                  className={`p-3 rounded text-xs font-medium space-y-2 border ${
                    resetFeedback.ok
                      ? 'bg-[#eef5f1] border-[#137333]/30 text-[#137333]'
                      : 'bg-[#fce8e6] border-[#c5221f]/30 text-[#c5221f]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {resetFeedback.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <span>{resetFeedback.message}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={onGoogleSignIn}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-xs font-semibold rounded cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Sign in with Google Now (No Reset Email Needed)</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
                <div className="flex-1">
                  <label
                    htmlFor="reset-password-email"
                    className="block text-xs font-semibold text-[#14362b] mb-1"
                  >
                    Registered Email
                  </label>
                  <input
                    id="reset-password-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  disabled={resetSending}
                  data-testid="send-reset-email-btn"
                  className="px-4 py-2 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer whitespace-nowrap"
                >
                  {resetSending ? 'Sending Email...' : 'Send Reset Email'}
                </button>
              </div>
              <p className="text-[11px] text-[#4b5853] leading-relaxed">
                Note: Firebase only emails reset links for accounts that already have an Email &amp; Password set up (check Gmail Spam/All Mail for <strong>noreply@elated-axiom-0drm3.firebaseapp.com</strong>). If you normally use Google Sign-In, click <strong>Sign in with Google</strong> above instead.
              </p>
            </form>
          )}

        </div>
      );
    }

    if (googleUser.emailVerified === false) {
      return (
        <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#dde2df] border-t-4 border-t-[#c87d28] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-[#14362b]">
              Verify Your Email to Continue
            </h2>
            <button
              type="button"
              onClick={onSignOut}
              className="text-xs font-semibold text-[#4b5853] hover:text-[#c5221f] underline cursor-pointer"
            >
              Switch Account
            </button>
          </div>
          <p className="text-sm text-[#4b5853]">
            A verification email was sent to{' '}
            <strong className="text-[#14362b]">{googleUser.email}</strong> (check Inbox and Spam for{' '}
            <strong className="font-mono text-xs text-[#14362b]">
              noreply@elated-axiom-0drm3.firebaseapp.com
            </strong>
            ), and your verification request is also forwarded to Teacher Omulando (
            <strong className="text-[#14362b]">{TEACHER_EMAIL}</strong>). Click the verification link in your email or use Google Sign-In, then click below.
          </p>

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-md bg-[#fce8e6] border border-[#c5221f]/30 text-xs font-medium text-[#c5221f] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          {verifyFeedback && (
            <div
              role="status"
              className="p-3.5 rounded-md bg-[#eef5f1] border border-[#137333]/30 text-xs font-medium text-[#137333] flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{verifyFeedback}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {onCheckEmailVerification && (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void onCheckEmailVerification()}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#14362b] hover:bg-[#1f4e3e] disabled:opacity-60 text-white text-sm font-semibold rounded-md cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>I Have Verified — Open Portal</span>
              </button>
            )}

            {onResendVerificationEmail && (
              <button
                type="button"
                disabled={authLoading}
                data-testid="resend-verification-email-btn"
                onClick={async () => {
                  setVerifyFeedback(null);
                  const res = await onResendVerificationEmail();
                  if (!res || res.ok) {
                    setVerifyFeedback(
                      res?.message ||
                        `Verification email requested for ${googleUser.email} and forwarded to ${TEACHER_EMAIL}.`
                    );
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#f8f7f3] disabled:opacity-60 text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
              >
                <Mail className="w-4 h-4 shrink-0 text-[#c87d28]" aria-hidden="true" />
                <span>Resend Verification (Me &amp; Teacher)</span>
              </button>
            )}

            <button
              type="button"
              disabled={authLoading}
              onClick={onGoogleSignIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Sign in with Google</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#4b5853] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Back to Sign-In</span>
            </button>
          </div>
        </div>
      );
    }

    return (
      <form
        onSubmit={handleProfileSubmit}
        noValidate
        className="bg-white rounded-lg p-6 sm:p-8 border border-[#dde2df] border-t-4 border-t-[#14362b]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <h2 className="font-display text-2xl font-bold text-[#14362b]">
            Complete Candidate Registration
          </h2>
          <button
            type="button"
            onClick={onSignOut}
            className="text-xs font-semibold text-[#4b5853] hover:text-[#c5221f] underline cursor-pointer"
          >
            Switch Google Account
          </button>
        </div>
        <p className="text-sm text-[#4b5853] mb-6">
          Confirm your full name and phone number once to bind your saved Student Portal records to{' '}
          <strong className="text-[#14362b]">{googleUser.email}</strong>.
        </p>

        {authError && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-md bg-[#fce8e6] border border-[#c5221f]/30 text-xs font-medium text-[#c5221f] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label
              htmlFor="studentName"
              className="block text-sm font-semibold text-[#14362b] mb-1.5"
            >
              Full Name
            </label>
            <input
              ref={nameInputRef}
              id="studentName"
              type="text"
              required
              autoComplete="off"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="e.g., Jane Wanjiku Kamau"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'studentName-error' : undefined}
              className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md text-[#1c2421] focus:outline-none focus:border-[#c87d28]"
            />
            {errors.name && (
              <p
                id="studentName-error"
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#c5221f]"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.name}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="studentPhone"
              className="block text-sm font-semibold text-[#14362b] mb-1.5"
            >
              Phone Number
            </label>
            <input
              id="studentPhone"
              type="tel"
              required
              autoComplete="off"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
              }}
              placeholder="e.g., 0712 345 678"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? 'studentPhone-error' : undefined}
              className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md text-[#1c2421] focus:outline-none focus:border-[#c87d28]"
            />
            {errors.phone && (
              <p
                id="studentPhone-error"
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#c5221f]"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.phone}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="studentEmailReadonly"
              className="block text-sm font-semibold text-[#14362b] mb-1.5"
            >
              Verified Student Email
            </label>
            <input
              id="studentEmailReadonly"
              type="email"
              value={googleUser.email}
              readOnly
              className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#f3f4f2] border border-[#dde2df] rounded-md text-[#4b5853]"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full mt-2 px-5 py-3 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-60 text-white font-semibold text-sm rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>
              {savingProfile
                ? 'Saving Candidate Profile...'
                : 'Save Profile & Open Topic 1'}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </form>
    );
  };

  return (
    <main
      id="top"
      className="flex-1 flex items-center justify-center py-8 sm:py-12 px-4 sm:px-6"
    >
      <div id="login" className="w-full max-w-xl mx-auto">
        {renderAuthCard()}
      </div>
    </main>
  );
}
