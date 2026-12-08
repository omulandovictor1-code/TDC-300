import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Send, LogOut, Printer } from 'lucide-react';
import {
  applyActionCode,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getRedirectResult,
  GoogleAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updatePassword,
  updateProfile,
  verifyPasswordResetCode,
  type User,
} from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  authorizeGmailSend,
  clearGmailAccessToken,
  db,
  getGmailAccessToken,
  googleProvider,
  handleFirestoreError,
  OperationType,
  setGmailAccessToken,
} from './firebase';
import {
  MAX_VIOLATIONS,
  TEACHER_EMAIL,
  TOPIC_DURATION_SECONDS,
  TOPIC_PAPERS,
} from './data/topicPapers';
import {
  buildAutoVerificationCode,
  buildDefaultStudentName,
  buildPrintableAssessmentSummary,
  buildRawMimeEmail,
  buildResultReleaseEmailContent,
  buildVerificationEmailContent,
  canUserCopyAndPaste,
  countAnsweredQuestions,
  filterCoreTopicIds,
  gradeTopicSubmission,
  hasInactivityExpired,
  INACTIVITY_TIMEOUT_MS,
  isAttemptLockedForStudent,
  isTeacherAdminEmail,
  isTopicUnlocked,
  mapEmailVerificationError,
  mapGoogleSignInError,
  mapPasswordResetAuthError,
  mapPasswordResetConfirmError,
  parseAuthActionParams,
  PASSWORD_LOGIN_DISABLED_MESSAGE,
  resolveVerificationRecipients,
  restoreAnswersFromStorage,
  sanitizeAnswersForStorage,
  toStoredPastPaperSummary,
  validatePasswordStrength,
  validateResetEmail,
  type FeedbackCategory,
  type GradedPastPaperResult,
  type GradedQuestionResult,
  type GradedTopicResult,
  type MassReleaseBatchResult,
  type MassReleaseFailureItem,
  type MassReleaseProgress,
  type MassReleaseTarget,
  type RedoRequestEntry,
  type RedoRequestStatus,
  type RosterInviteEntry,
  type RosterInviteRole,
  type RosterInviteStatus,
  type StoredFeedback,
  type StoredSubmission,
  type StudentDirectoryEntry,
  type StudentInfo,
  type TopicAnswers,
  type VerificationRequestEntry,
} from './utils/assessment';
import type { VerificationDispatchTarget } from './components/VerificationEmailConfirmModal';
import { Header, type PortalTab, type SelectedPortalMode } from './components/Header';
import { LoginView } from './components/LoginView';
import { TopicSelector } from './components/TopicSelector';
import { QuestionCard } from './components/QuestionCard';
import { ResultsSummary } from './components/ResultsSummary';
import { PastPapersView } from './components/PastPapersView';
import { StudentPortalView } from './components/StudentPortalView';
import { TeacherPortalView } from './components/TeacherPortalView';
import { FeedbackPortalView } from './components/FeedbackPortalView';
import { LectureNotesPanel } from './components/LectureNotesPanel';
import { PrintableAssessmentSummary } from './components/PrintableAssessmentSummary';
import {
  NoticeModal,
  PasswordResetActionModal,
  SecurityViolationModal,
} from './components/SecurityModal';
import { OfflineIndicator } from './components/OfflineIndicator';

interface LocalDraft {
  answers: Record<string, number | string>;
  timerSeconds: number;
  updatedAtMs: number;
}

function mapDocToSubmission(id: string, data: Record<string, unknown>): StoredSubmission {
  const ts = data.submittedAt;
  const submittedAtMs =
    ts instanceof Timestamp
      ? ts.toMillis()
      : typeof data.submittedAtMs === 'number'
        ? data.submittedAtMs
        : Date.now();

  return {
    id,
    uid: String(data.uid ?? ''),
    studentName: String(data.studentName ?? ''),
    studentPhone: String(data.studentPhone ?? ''),
    studentEmail: String(data.studentEmail ?? ''),
    topicId: String(data.topicId ?? ''),
    topicCode: String(data.topicCode ?? ''),
    topicTitle: String(data.topicTitle ?? ''),
    earnedMarks: Number(data.earnedMarks ?? 0),
    totalMarks: Number(data.totalMarks ?? 0),
    percentage: Number(data.percentage ?? 0),
    violationCount: Number(data.violationCount ?? 0),
    emailDispatched: Boolean(data.emailDispatched),
    resultsReleased: Boolean(data.resultsReleased),
    resultEmailSent: Boolean(data.resultEmailSent),
    resultEmailSentAtMs: Number(data.resultEmailSentAtMs ?? 0),
    resultEmailChannel:
      data.resultEmailChannel === 'gmail' || data.resultEmailChannel === 'smtp'
        ? data.resultEmailChannel
        : '',
    teacherComment: String(data.teacherComment ?? ''),
    analyzedAtMs: Number(data.analyzedAtMs ?? 0),
    questionResults: Array.isArray(data.questionResults)
      ? (data.questionResults as StoredSubmission['questionResults'])
      : [],
    submittedAtMs,
  };
}

function mapDocToFeedback(id: string, data: Record<string, unknown>): StoredFeedback {
  const ts = data.createdAt;
  const upd = data.updatedAt;
  const createdAtMs = ts instanceof Timestamp ? ts.toMillis() : Date.now();
  const updatedAtMs = upd instanceof Timestamp ? upd.toMillis() : createdAtMs;
  return {
    id,
    uid: String(data.uid ?? ''),
    studentName: String(data.studentName ?? 'Student'),
    studentEmail: String(data.studentEmail ?? ''),
    category: (typeof data.category === 'string' ? data.category : 'general') as FeedbackCategory,
    rating: Number(data.rating ?? 5),
    message: String(data.message ?? ''),
    teacherReply: String(data.teacherReply ?? ''),
    repliedAtMs: Number(data.repliedAtMs ?? 0),
    createdAtMs,
    updatedAtMs,
  };
}

function mapDocToStudentDirectory(
  uid: string,
  data: Record<string, unknown>
): StudentDirectoryEntry {
  const upd = data.updatedAt;
  const updatedAtMs = upd instanceof Timestamp ? upd.toMillis() : Date.now();
  return {
    uid,
    name: String(data.name ?? 'Student'),
    phone: String(data.phone ?? 'Not Provided'),
    email: String(data.email ?? ''),
    completedTopicIds: Array.isArray(data.completedTopicIds)
      ? data.completedTopicIds.filter((id): id is string => typeof id === 'string')
      : [],
    approvedRedoTopicIds: Array.isArray(data.approvedRedoTopicIds)
      ? data.approvedRedoTopicIds.filter((id): id is string => typeof id === 'string')
      : [],
    autoVerified: Boolean(data.autoVerified ?? true),
    verificationCode: String(data.verificationCode ?? buildAutoVerificationCode(uid)),
    verifiedThrough: String(data.verifiedThrough ?? TEACHER_EMAIL),
    updatedAtMs,
  };
}

function mapDocToRedoRequest(id: string, data: Record<string, unknown>): RedoRequestEntry {
  const created = data.createdAt;
  const upd = data.updatedAt;
  const createdAtMs = created instanceof Timestamp ? created.toMillis() : Date.now();
  const updatedAtMs = upd instanceof Timestamp ? upd.toMillis() : createdAtMs;
  return {
    id,
    uid: String(data.uid ?? ''),
    studentName: String(data.studentName ?? 'Student'),
    studentEmail: String(data.studentEmail ?? ''),
    topicId: String(data.topicId ?? ''),
    topicCode: String(data.topicCode ?? ''),
    reason: String(data.reason ?? ''),
    status: (typeof data.status === 'string' ? data.status : 'pending') as RedoRequestStatus,
    teacherNote: String(data.teacherNote ?? ''),
    resolvedAtMs: Number(data.resolvedAtMs ?? 0),
    createdAtMs,
    updatedAtMs,
  };
}

function mapDocToRosterInvite(id: string, data: Record<string, unknown>): RosterInviteEntry {
  const created = data.createdAt;
  const upd = data.updatedAt;
  const createdAtMs = created instanceof Timestamp ? created.toMillis() : Date.now();
  const updatedAtMs = upd instanceof Timestamp ? upd.toMillis() : createdAtMs;
  return {
    id,
    role: (data.role === 'teacher' ? 'teacher' : 'student') as RosterInviteRole,
    fullName: String(data.fullName ?? 'Invited Member'),
    email: String(data.email ?? ''),
    phone: String(data.phone ?? 'Not Provided'),
    invitedByEmail: String(data.invitedByEmail ?? TEACHER_EMAIL),
    status: (data.status === 'joined' ? 'joined' : 'invited') as RosterInviteStatus,
    createdAtMs,
    updatedAtMs,
  };
}

function mapDocToVerificationRequest(
  id: string,
  data: Record<string, unknown>
): VerificationRequestEntry {
  const created = data.createdAt;
  const fallbackMs = created instanceof Timestamp ? created.toMillis() : Date.now();
  const requestedAtMs = Number(data.requestedAtMs ?? fallbackMs);
  const sentAtMs = Number(data.sentAtMs ?? 0);
  const rawChannel = data.sentChannel;
  const sentChannel: '' | 'gmail' | 'smtp' =
    rawChannel === 'gmail' || rawChannel === 'smtp' ? rawChannel : '';
  return {
    id,
    uid: String(data.uid ?? ''),
    requesterName: String(data.requesterName ?? 'TDC 300 User'),
    requesterEmail: String(data.requesterEmail ?? ''),
    requesterPhone: String(data.requesterPhone ?? 'Not Provided'),
    requesterRole: data.requesterRole === 'teacher' ? 'teacher' : 'student',
    verificationCode: String(data.verificationCode ?? ''),
    status: data.status === 'sent' ? 'sent' : 'pending',
    requestedAtMs: Number.isFinite(requestedAtMs) ? requestedAtMs : fallbackMs,
    sentAtMs: Number.isFinite(sentAtMs) ? sentAtMs : 0,
    sentChannel,
    sentToRequester: Boolean(data.sentToRequester),
    sentCopyToTeacher: Boolean(data.sentCopyToTeacher),
  };
}

function getInitialPortalMode(): SelectedPortalMode {
  try {
    const params = new URLSearchParams(window.location.search);
    const portal = params.get('portal')?.toLowerCase();
    if (portal === 'teacher') return 'teacher';
    if (portal === 'student') return 'student';
  } catch {
    // Ignore URL errors
  }
  return 'student';
}

export default function App() {
  const [selectedPortal, setSelectedPortal] = useState<SelectedPortalMode>(getInitialPortalMode);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState<boolean>(false);
  const [emailPasswordEnabled, setEmailPasswordEnabled] = useState<boolean>(true);

  const [student, setStudent] = useState<StudentInfo | null>(null);
  const [isInvitedTeacher, setIsInvitedTeacher] = useState<boolean>(false);
  const [teacherAccessDenied, setTeacherAccessDenied] = useState<boolean>(false);

  const [completedTopicIds, setCompletedTopicIds] = useState<string[]>([]);
  const [approvedRedoTopicIds, setApprovedRedoTopicIds] = useState<string[]>([]);
  const [studentSubmissions, setStudentSubmissions] = useState<StoredSubmission[]>([]);
  const [teacherSubmissions, setTeacherSubmissions] = useState<StoredSubmission[]>([]);
  const [studentFeedback, setStudentFeedback] = useState<StoredFeedback[]>([]);
  const [teacherFeedback, setTeacherFeedback] = useState<StoredFeedback[]>([]);
  const [verifiedStudents, setVerifiedStudents] = useState<StudentDirectoryEntry[]>([]);
  const [studentRedoRequests, setStudentRedoRequests] = useState<RedoRequestEntry[]>([]);
  const [teacherRedoRequests, setTeacherRedoRequests] = useState<RedoRequestEntry[]>([]);
  const [rosterInvites, setRosterInvites] = useState<RosterInviteEntry[]>([]);
  const [teacherVerificationRequests, setTeacherVerificationRequests] = useState<
    VerificationRequestEntry[]
  >([]);
  const [submittingFeedback, setSubmittingFeedback] = useState<boolean>(false);
  const [gmailConnected, setGmailConnected] = useState<boolean>(() =>
    Boolean(getGmailAccessToken())
  );
  const [smtpConfigured, setSmtpConfigured] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<PortalTab>('assessment');
  const [activeTopicId, setActiveTopicId] = useState<string>(TOPIC_PAPERS[0].id);
  const [answers, setAnswers] = useState<TopicAnswers>({});
  const [timerSeconds, setTimerSeconds] = useState<number>(TOPIC_DURATION_SECONDS);
  const [pastTimerState, setPastTimerState] = useState<{
    active: boolean;
    timerSeconds: number;
    submitted: boolean;
  }>({ active: false, timerSeconds: TOPIC_DURATION_SECONDS, submitted: false });
  const [gradedResult, setGradedResult] = useState<GradedTopicResult | null>(null);
  const [lastSubmittedId, setLastSubmittedId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saving' | 'saved' | 'queued'>('saved');
  const [emailStatus, setEmailStatus] = useState<'sending' | 'sent' | 'portal-only'>(
    'portal-only'
  );

  const [violationCount, setViolationCount] = useState<number>(0);
  const [violationModalOpen, setViolationModalOpen] = useState<boolean>(false);
  const [violationMessage, setViolationMessage] = useState<string>('');

  const [noticeModal, setNoticeModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    pendingTopicId?: string;
  }>({ open: false, title: '', message: '' });

  const [resetActionState, setResetActionState] = useState<{
    open: boolean;
    oobCode: string;
    checking: boolean;
    accountEmail: string | null;
    codeError: string | null;
    newPassword: string;
    confirmPassword: string;
    submitting: boolean;
    completedMessage: string | null;
    resendEmail: string;
    resendFeedback: { ok: boolean; message: string } | null;
    resending: boolean;
  }>({
    open: false,
    oobCode: '',
    checking: false,
    accountEmail: null,
    codeError: null,
    newPassword: '',
    confirmPassword: '',
    submitting: false,
    completedMessage: null,
    resendEmail: '',
    resendFeedback: null,
    resending: false,
  });

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const lastViolationAtRef = useRef<number>(0);
  const draftSyncTimeoutRef = useRef<number | null>(null);
  const localDraftTimeoutRef = useRef<number | null>(null);
  const timerSecondsRef = useRef<number>(timerSeconds);
  const answersRef = useRef<TopicAnswers>(answers);
  const lastActivityAtRef = useRef<number>(Date.now());
  const lastInteractiveSignInAtRef = useRef<number>(0);
  const isPrintingRef = useRef<boolean>(false);

  const selectedPortalRef = useRef<SelectedPortalMode>(selectedPortal);

  useEffect(() => {
    selectedPortalRef.current = selectedPortal;
  }, [selectedPortal]);

  useEffect(() => {
    timerSecondsRef.current = timerSeconds;
  }, [timerSeconds]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const currentUid = authUser?.uid ?? null;
  const isSuperAdmin = Boolean(
    authUser?.emailVerified && isTeacherAdminEmail(authUser.email)
  );
  const allowCopyAndPaste = canUserCopyAndPaste({
    email: authUser?.email,
    emailVerified: authUser?.emailVerified,
  });
  const isTeacher = isSuperAdmin || (Boolean(authUser?.emailVerified) && isInvitedTeacher);
  const canAccessTeacherData = isTeacher;

  const activeTopic = useMemo(
    () => TOPIC_PAPERS.find((t) => t.id === activeTopicId) ?? TOPIC_PAPERS[0],
    [activeTopicId]
  );

  const submittedTopicIds = useMemo(
    () => Array.from(new Set(studentSubmissions.map((s) => s.topicId))),
    [studentSubmissions]
  );

  const releasedTopicScores = useMemo(() => {
    const map: Record<string, { earned: number; total: number }> = {};
    for (const sub of studentSubmissions) {
      if (!sub.resultsReleased && !isTeacher) continue;
      if (!map[sub.topicId] || sub.earnedMarks > map[sub.topicId].earned) {
        map[sub.topicId] = { earned: sub.earnedMarks, total: sub.totalMarks };
      }
    }
    return map;
  }, [isTeacher, studentSubmissions]);

  const effectiveCompletedTopicIds = useMemo(
    () =>
      filterCoreTopicIds([
        ...completedTopicIds,
        ...studentSubmissions.map((sub) => sub.topicId),
      ]),
    [completedTopicIds, studentSubmissions]
  );

  const currentSubmissionReleased = useMemo(() => {
    if (isTeacher) return true;
    if (!lastSubmittedId) return false;
    const found = studentSubmissions.find((s) => s.id === lastSubmittedId);
    return Boolean(found?.resultsReleased);
  }, [isTeacher, lastSubmittedId, studentSubmissions]);

  const isSubmitted = gradedResult !== null;
  const isExamActive =
    student !== null &&
    !isSubmitted &&
    activeTab === 'assessment' &&
    selectedPortal !== 'teacher';
  const answeredCount = useMemo(
    () => countAnsweredQuestions(activeTopic, answers),
    [activeTopic, answers]
  );

  const lockedStoredSubmission = useMemo(() => {
    if (isSubmitted) {
      return lastSubmittedId
        ? studentSubmissions.find((s) => s.id === lastSubmittedId) ?? null
        : null;
    }
    if (
      isAttemptLockedForStudent(
        activeTopic.id,
        studentSubmissions,
        approvedRedoTopicIds,
        isTeacher
      )
    ) {
      return studentSubmissions.find((s) => s.topicId === activeTopic.id) ?? null;
    }
    return null;
  }, [
    activeTopic.id,
    approvedRedoTopicIds,
    isSubmitted,
    isTeacher,
    lastSubmittedId,
    studentSubmissions,
  ]);

  const printableSummary = useMemo(() => {
    if (!student) return null;
    return buildPrintableAssessmentSummary({
      topic: activeTopic,
      student,
      answers,
      timerSeconds,
      violationCount,
      isTeacher,
      gradedResult,
      storedSubmission: lockedStoredSubmission,
      resultsReleased: currentSubmissionReleased,
    });
  }, [
    activeTopic,
    answers,
    currentSubmissionReleased,
    gradedResult,
    isTeacher,
    lockedStoredSubmission,
    student,
    timerSeconds,
    violationCount,
  ]);

  const handlePrintAssessment = useCallback(() => {
    isPrintingRef.current = true;
    window.setTimeout(() => {
      try {
        window.print();
      } finally {
        window.setTimeout(() => {
          isPrintingRef.current = false;
        }, 600);
      }
    }, 20);
  }, []);

  const handleSelectPortal = useCallback(
    (portal: SelectedPortalMode) => {
      const normalized: SelectedPortalMode = portal === 'teacher' ? 'teacher' : 'student';
      setSelectedPortal(normalized);
      selectedPortalRef.current = normalized;
      setAuthError(null);
      setTeacherAccessDenied(
        Boolean(authUser?.emailVerified) && normalized === 'teacher' && !isTeacher
      );
      try {
        const nextUrl =
          normalized === 'teacher'
            ? `${window.location.pathname}?portal=teacher`
            : window.location.pathname;
        window.history.replaceState({}, document.title, nextUrl);
      } catch {
        // Ignore history error
      }
      if (normalized === 'teacher' && isTeacher) {
        setActiveTab('teacher-portal');
      } else if (normalized === 'student' && student) {
        setActiveTab('assessment');
      }
    },
    [authUser?.emailVerified, isTeacher, student]
  );

  // Restore local draft safely for a given topic
  const loadDraftForTopic = useCallback(
    async (uid: string, topicId: string) => {
      const localKey = `tdc300_draft_${uid}_${topicId}`;
      let localDraft: LocalDraft | null = null;
      try {
        const raw = localStorage.getItem(localKey);
        if (raw) localDraft = JSON.parse(raw) as LocalDraft;
      } catch {
        localDraft = null;
      }

      if (auth.currentUser?.uid === uid && auth.currentUser.emailVerified) {
        try {
          const draftSnap = await getDoc(doc(db, 'students', uid, 'drafts', topicId));
          if (draftSnap.exists()) {
            const remoteData = draftSnap.data();
            const remoteUpdatedMs =
              remoteData.updatedAt instanceof Timestamp
                ? remoteData.updatedAt.toMillis()
                : 0;
            if (!localDraft || remoteUpdatedMs > localDraft.updatedAtMs) {
              setAnswers(
                restoreAnswersFromStorage(
                  remoteData.answers as Record<string, unknown> | undefined
                )
              );
              const remoteTimer = Number(remoteData.timerSeconds);
              setTimerSeconds(
                Number.isFinite(remoteTimer) && remoteTimer > 0
                  ? Math.min(TOPIC_DURATION_SECONDS, remoteTimer)
                  : TOPIC_DURATION_SECONDS
              );
              return;
            }
          }
        } catch {
          // Local draft fallback remains available if cloud draft fetch fails
        }
      }

      if (localDraft) {
        setAnswers(restoreAnswersFromStorage(localDraft.answers));
        setTimerSeconds(
          localDraft.timerSeconds > 0
            ? Math.min(TOPIC_DURATION_SECONDS, localDraft.timerSeconds)
            : TOPIC_DURATION_SECONDS
        );
      } else {
        setAnswers({});
        setTimerSeconds(TOPIC_DURATION_SECONDS);
      }
    },
    []
  );

  // Persist Firebase auth state and enforce separated portal roles + invite verification
  useEffect(() => {
    let authSettled = false;
    const authReadyTimeout = window.setTimeout(() => {
      if (!authSettled) {
        setAuthReady(true);
      }
    }, 2500);

    void getRedirectResult(auth).catch((error) => {
      console.warn('Redirect sign-in notice:', error);
    });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      authSettled = true;
      window.clearTimeout(authReadyTimeout);
      setAuthUser(user);
      setAuthError(null);
      setTeacherAccessDenied(false);

      if (!user) {
        clearGmailAccessToken();
        setGmailConnected(false);
        setStudent(null);
        setIsInvitedTeacher(false);
        setCompletedTopicIds([]);
        setApprovedRedoTopicIds([]);
        setStudentSubmissions([]);
        setTeacherSubmissions([]);
        setStudentFeedback([]);
        setTeacherFeedback([]);
        setVerifiedStudents([]);
        setStudentRedoRequests([]);
        setTeacherRedoRequests([]);
        setRosterInvites([]);
        setTeacherVerificationRequests([]);
        setAuthReady(true);
        return;
      }

      if (!user.emailVerified) {
        clearGmailAccessToken();
        setGmailConnected(false);
        setStudent(null);
        setIsInvitedTeacher(false);
        setCompletedTopicIds([]);
        setApprovedRedoTopicIds([]);
        setStudentSubmissions([]);
        setTeacherSubmissions([]);
        setStudentFeedback([]);
        setTeacherFeedback([]);
        setVerifiedStudents([]);
        setStudentRedoRequests([]);
        setTeacherRedoRequests([]);
        setRosterInvites([]);
        setTeacherVerificationRequests([]);
        setAuthReady(true);
        return;
      }

      try {
        await user.getIdToken();
      } catch {
        // Proceed with cached auth session if offline
      }

      const superAdminSignedIn = isTeacherAdminEmail(user.email);
      const lowerEmail = (user.email ?? '').trim().toLowerCase();

      let coTeacherActive = false;
      let invitedFullName = '';
      let invitedPhone = '';

      if (!superAdminSignedIn && lowerEmail) {
        try {
          const existingTeacherSnap = await getDoc(doc(db, 'teacherDirectory', user.uid));
          if (existingTeacherSnap.exists()) {
            coTeacherActive = true;
          }
        } catch {
          // Ignore lookup error
        }

        try {
          const inviteSnap = await getDocs(
            query(collection(db, 'rosterInvites'), where('email', '==', lowerEmail), limit(5))
          );
          for (const d of inviteSnap.docs) {
            const inv = d.data();
            if (!invitedFullName && typeof inv.fullName === 'string') {
              invitedFullName = inv.fullName;
            }
            if (!invitedPhone && typeof inv.phone === 'string') {
              invitedPhone = inv.phone;
            }
            if (inv.role === 'teacher') {
              if (!coTeacherActive) {
                const safePhone =
                  typeof inv.phone === 'string' && inv.phone.trim().length >= 7
                    ? inv.phone.trim().slice(0, 30)
                    : 'Not Provided';
                const safeName =
                  typeof inv.fullName === 'string' && inv.fullName.trim().length >= 2
                    ? inv.fullName.trim().slice(0, 120)
                    : buildDefaultStudentName(user.displayName, user.email);
                await setDoc(doc(db, 'teacherDirectory', user.uid), {
                  uid: user.uid,
                  inviteId: d.id,
                  name: safeName,
                  email: lowerEmail,
                  phone: safePhone,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
                coTeacherActive = true;
              }
            }
            if (inv.status === 'invited') {
              void updateDoc(doc(db, 'rosterInvites', d.id), {
                status: 'joined',
                updatedAt: serverTimestamp(),
              }).catch(() => undefined);
            }
          }
        } catch (err) {
          console.warn('Invite recognition notice:', err);
        }
      }

      const teacherSignedIn = superAdminSignedIn || coTeacherActive;
      setIsInvitedTeacher(coTeacherActive);

      const currentPortal = selectedPortalRef.current;
      if (!teacherSignedIn && currentPortal === 'teacher') {
        setTeacherAccessDenied(true);
      } else if (teacherSignedIn && currentPortal === 'chooser') {
        setSelectedPortal('teacher');
      } else if (!teacherSignedIn && currentPortal === 'chooser') {
        setSelectedPortal('student');
      }

      const profileRef = doc(db, 'students', user.uid);
      const getErrorCode = (err: unknown) =>
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';

      try {
        let profileSnap;
        try {
          profileSnap = await getDoc(profileRef);
        } catch (readErr) {
          if (getErrorCode(readErr) === 'permission-denied') {
            await user.getIdToken(true).catch(() => undefined);
            profileSnap = await getDoc(profileRef);
          } else {
            throw readErr;
          }
        }

        if (profileSnap.exists()) {
          const data = profileSnap.data();
          const rawLoadedPhone = typeof data.phone === 'string' ? data.phone.trim() : '';
          const safeLoadedPhone =
            rawLoadedPhone.length >= 7
              ? rawLoadedPhone.slice(0, 30)
              : superAdminSignedIn
                ? '0700 000 000'
                : invitedPhone.trim().length >= 7
                  ? invitedPhone.trim().slice(0, 30)
                  : 'Not Provided';
          const loadedStudent: StudentInfo = {
            name: String(
              data.name ??
                (teacherSignedIn
                  ? superAdminSignedIn
                    ? 'Teacher Omulando (Admin)'
                    : invitedFullName || buildDefaultStudentName(user.displayName, user.email)
                  : invitedFullName || buildDefaultStudentName(user.displayName, user.email))
            ),
            phone: safeLoadedPhone,
            email: String(data.email ?? user.email ?? ''),
            autoVerified: Boolean(data.autoVerified ?? true),
            verificationCode:
              typeof data.verificationCode === 'string'
                ? data.verificationCode
                : buildAutoVerificationCode(user.uid),
            verifiedThrough:
              typeof data.verifiedThrough === 'string'
                ? data.verifiedThrough
                : TEACHER_EMAIL,
          };
          const completed = Array.isArray(data.completedTopicIds)
            ? data.completedTopicIds.filter((id): id is string => typeof id === 'string')
            : [];
          const approvedRedos = Array.isArray(data.approvedRedoTopicIds)
            ? data.approvedRedoTopicIds.filter((id): id is string => typeof id === 'string')
            : [];
          setStudent(loadedStudent);
          setCompletedTopicIds(
            teacherSignedIn ? TOPIC_PAPERS.map((t) => t.id) : completed
          );
          setApprovedRedoTopicIds(approvedRedos);

          if (teacherSignedIn) {
            setActiveTab('teacher-portal');
          } else {
            const firstIncomplete =
              TOPIC_PAPERS.find((t) => !completed.includes(t.id))?.id ?? TOPIC_PAPERS[0].id;
            setActiveTopicId(firstIncomplete);
            await loadDraftForTopic(user.uid, firstIncomplete);
          }
        } else if (teacherSignedIn) {
          const rawTeacherName =
            user.displayName?.trim() ||
            (superAdminSignedIn
              ? 'Teacher Omulando (Admin)'
              : invitedFullName || buildDefaultStudentName(user.displayName, user.email));
          const safeTeacherName =
            rawTeacherName.length >= 2 ? rawTeacherName.slice(0, 120) : 'Teacher Omulando';
          const rawTeacherPhone = superAdminSignedIn ? '0700 000 000' : invitedPhone.trim();
          const safeTeacherPhone =
            rawTeacherPhone.length >= 7 ? rawTeacherPhone.slice(0, 30) : 'Not Provided';
          const adminProfile: StudentInfo = {
            name: safeTeacherName,
            phone: safeTeacherPhone,
            email: user.email ?? TEACHER_EMAIL,
            autoVerified: true,
            verificationCode: buildAutoVerificationCode(user.uid),
            verifiedThrough: TEACHER_EMAIL,
          };
          setStudent(adminProfile);
          setCompletedTopicIds(TOPIC_PAPERS.map((t) => t.id));
          setApprovedRedoTopicIds([]);
          setActiveTab('teacher-portal');

          void setDoc(profileRef, {
            uid: user.uid,
            name: adminProfile.name,
            phone: adminProfile.phone,
            email: adminProfile.email,
            completedTopicIds: TOPIC_PAPERS.map((t) => t.id),
            autoVerified: true,
            verificationCode: adminProfile.verificationCode,
            verifiedThrough: TEACHER_EMAIL,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        } else {
          // Automatic student account provisioning & invite phone/name hydration
          const rawName = (invitedFullName || buildDefaultStudentName(user.displayName, user.email)).trim();
          const autoName = rawName.length >= 2 ? rawName.slice(0, 120) : 'Student Candidate';
          const rawPhone = invitedPhone.trim();
          const autoPhone = rawPhone.length >= 7 ? rawPhone.slice(0, 30) : 'Not Provided';
          const autoEmail = (user.email ?? '').trim().slice(0, 160);
          let verificationCode = buildAutoVerificationCode(user.uid);
          let verifiedThrough = TEACHER_EMAIL;

          try {
            const idToken = await user.getIdToken();
            const verifyResp = await fetch('/api/student/auto-verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                studentName: autoName,
                studentPhone: autoPhone,
              }),
            });
            if (verifyResp.ok) {
              const body = (await verifyResp.json()) as {
                verificationCode?: string;
                verifiedThrough?: string;
              };
              if (body.verificationCode) verificationCode = body.verificationCode;
              if (body.verifiedThrough) verifiedThrough = body.verifiedThrough;
            }
          } catch {
            // Works seamlessly offline
          }

          const profilePayload = {
            uid: user.uid,
            name: autoName,
            phone: autoPhone,
            email: autoEmail,
            completedTopicIds: [],
            autoVerified: true,
            verificationCode,
            verifiedThrough,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          try {
            await setDoc(profileRef, profilePayload);
          } catch (writeErr) {
            if (getErrorCode(writeErr) === 'permission-denied') {
              await user.getIdToken(true).catch(() => undefined);
              await setDoc(profileRef, profilePayload);
            } else {
              throw writeErr;
            }
          }

          const autoStudent: StudentInfo = {
            name: autoName,
            phone: autoPhone,
            email: autoEmail,
            autoVerified: true,
            verificationCode,
            verifiedThrough,
          };

          setStudent(autoStudent);
          setCompletedTopicIds([]);
          setApprovedRedoTopicIds([]);
          setActiveTopicId(TOPIC_PAPERS[0].id);
          await loadDraftForTopic(user.uid, TOPIC_PAPERS[0].id);
          setNoticeModal({
            open: true,
            title: 'Account Automatically Verified',
            message: `Your student account (${autoStudent.email}) has been automatically verified through Teacher Omulando (${verifiedThrough}) with Pass ${verificationCode}. No waiting is required—you may begin Topic 1 immediately.`,
            confirmLabel: 'Start Topic 1',
          });
        }
      } catch (error) {
        if (teacherSignedIn) {
          setStudent({
            name: user.displayName?.trim() || 'Teacher Omulando (Admin)',
            phone: '0700 000 000',
            email: user.email ?? TEACHER_EMAIL,
          });
          setCompletedTopicIds(TOPIC_PAPERS.map((t) => t.id));
          setActiveTab('teacher-portal');
        } else {
          console.warn('Profile load recovery:', error);
          setAuthError('Unable to load your saved profile. Please try signing in again.');
        }
      } finally {
        setAuthReady(true);
      }
    });

    return () => {
      window.clearTimeout(authReadyTimeout);
      unsubscribe();
    };
  }, [loadDraftForTopic]);

  // Real-time streams for student profile redo approvals, submissions, feedback, and teacher workspace
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || (!student && !isTeacher)) return;

    const unsubProfile = onSnapshot(
      doc(db, 'students', authUser.uid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const approved = Array.isArray(data.approvedRedoTopicIds)
          ? data.approvedRedoTopicIds.filter((id): id is string => typeof id === 'string')
          : [];
        setApprovedRedoTopicIds(approved);
      },
      () => undefined
    );

    const studentQuery = query(
      collection(db, 'submissions'),
      where('uid', '==', authUser.uid)
    );
    const unsubStudent = onSnapshot(
      studentQuery,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => mapDocToSubmission(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.submittedAtMs - a.submittedAtMs);
        setStudentSubmissions(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'submissions');
      }
    );

    const feedbackQuery = query(
      collection(db, 'feedback'),
      where('uid', '==', authUser.uid)
    );
    const unsubStudentFeedback = onSnapshot(
      feedbackQuery,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => mapDocToFeedback(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setStudentFeedback(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'feedback');
      }
    );

    const redoStudentQuery = query(
      collection(db, 'redoRequests'),
      where('uid', '==', authUser.uid)
    );
    const unsubStudentRedo = onSnapshot(
      redoStudentQuery,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => mapDocToRedoRequest(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setStudentRedoRequests(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'redoRequests');
      }
    );

    let unsubTeacher: (() => void) | null = null;
    let unsubTeacherFeedback: (() => void) | null = null;
    let unsubTeacherStudents: (() => void) | null = null;
    let unsubTeacherRedo: (() => void) | null = null;
    let unsubTeacherInvites: (() => void) | null = null;
    let unsubTeacherVerifications: (() => void) | null = null;

    if (canAccessTeacherData) {
      unsubTeacher = onSnapshot(
        collection(db, 'submissions'),
        (snapshot) => {
          const list = snapshot.docs
            .map((d) => mapDocToSubmission(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.submittedAtMs - a.submittedAtMs);
          setTeacherSubmissions(list);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, 'submissions');
        }
      );

      unsubTeacherFeedback = onSnapshot(
        collection(db, 'feedback'),
        (snapshot) => {
          const list = snapshot.docs
            .map((d) => mapDocToFeedback(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.createdAtMs - a.createdAtMs);
          setTeacherFeedback(list);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, 'feedback');
        }
      );

      unsubTeacherStudents = onSnapshot(
        collection(db, 'students'),
        (snapshot) => {
          const list = snapshot.docs
            .map((d) => mapDocToStudentDirectory(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
          setVerifiedStudents(list);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, 'students');
        }
      );

      unsubTeacherRedo = onSnapshot(
        collection(db, 'redoRequests'),
        (snapshot) => {
          const list = snapshot.docs
            .map((d) => mapDocToRedoRequest(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.createdAtMs - a.createdAtMs);
          setTeacherRedoRequests(list);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, 'redoRequests');
        }
      );

      unsubTeacherInvites = onSnapshot(
        collection(db, 'rosterInvites'),
        (snapshot) => {
          const list = snapshot.docs
            .map((d) => mapDocToRosterInvite(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.createdAtMs - a.createdAtMs);
          setRosterInvites(list);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, 'rosterInvites');
        }
      );

      unsubTeacherVerifications = onSnapshot(
        collection(db, 'verificationRequests'),
        (snapshot) => {
          const list = snapshot.docs
            .map((d) => mapDocToVerificationRequest(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.requestedAtMs - a.requestedAtMs);
          setTeacherVerificationRequests(list);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, 'verificationRequests');
        }
      );
    }

    return () => {
      unsubProfile();
      unsubStudent();
      unsubStudentFeedback();
      unsubStudentRedo();
      unsubTeacher?.();
      unsubTeacherFeedback?.();
      unsubTeacherStudents?.();
      unsubTeacherRedo?.();
      unsubTeacherInvites?.();
      unsubTeacherVerifications?.();
    };
  }, [authUser, canAccessTeacherData, isTeacher, student]);

  // Flush any offline queued submissions automatically when online
  useEffect(() => {
    if (!authUser || !student) return;

    const flushQueued = async () => {
      const queueKey = `tdc300_pending_${authUser.uid}`;
      let pending: StoredSubmission[] = [];
      try {
        const raw = localStorage.getItem(queueKey);
        if (raw) pending = JSON.parse(raw) as StoredSubmission[];
      } catch {
        pending = [];
      }
      if (pending.length === 0) return;

      const remaining: StoredSubmission[] = [];
      for (const item of pending) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'submissions', item.id), {
            uid: item.uid,
            studentName: item.studentName,
            studentPhone: item.studentPhone,
            studentEmail: item.studentEmail,
            topicId: item.topicId,
            topicCode: item.topicCode,
            topicTitle: item.topicTitle,
            earnedMarks: item.earnedMarks,
            totalMarks: item.totalMarks,
            percentage: item.percentage,
            violationCount: item.violationCount,
            emailDispatched: item.emailDispatched,
            resultsReleased: false,
            teacherComment: '',
            analyzedAtMs: 0,
            questionResults: item.questionResults,
            submittedAt: serverTimestamp(),
          });
          if (!item.topicId.startsWith('past_')) {
            batch.update(doc(db, 'students', authUser.uid), {
              completedTopicIds: arrayUnion(item.topicId),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch {
          remaining.push(item);
        }
      }
      localStorage.setItem(queueKey, JSON.stringify(remaining));
    };

    void flushQueued();
    const handleOnline = () => void flushQueued();
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [authUser, student]);

  // Flush current active draft safely to localStorage without blocking UI
  const saveLocalDraftNow = useCallback(
    (uid: string, topicId: string, currentAnswers: TopicAnswers, currentTimer: number) => {
      try {
        const sanitized = sanitizeAnswersForStorage(currentAnswers);
        const payload: LocalDraft = {
          answers: sanitized,
          timerSeconds: Math.max(0, Math.min(TOPIC_DURATION_SECONDS, Math.floor(currentTimer))),
          updatedAtMs: Date.now(),
        };
        localStorage.setItem(`tdc300_draft_${uid}_${topicId}`, JSON.stringify(payload));
      } catch {
        // Ignore storage quota warnings
      }
    },
    []
  );

  // Debounced auto-save when answers change (never runs every timer second)
  useEffect(() => {
    if (!isExamActive || !currentUid) return;

    const sanitized = sanitizeAnswersForStorage(answers);
    if (localDraftTimeoutRef.current) {
      window.clearTimeout(localDraftTimeoutRef.current);
    }
    localDraftTimeoutRef.current = window.setTimeout(() => {
      saveLocalDraftNow(currentUid, activeTopic.id, answers, timerSecondsRef.current);
    }, 450);

    if (authUser) {
      if (draftSyncTimeoutRef.current) {
        window.clearTimeout(draftSyncTimeoutRef.current);
      }
      draftSyncTimeoutRef.current = window.setTimeout(() => {
        void setDoc(doc(db, 'students', authUser.uid, 'drafts', activeTopic.id), {
          uid: authUser.uid,
          topicId: activeTopic.id,
          answers: sanitized,
          timerSeconds: Math.max(
            0,
            Math.min(TOPIC_DURATION_SECONDS, Math.floor(timerSecondsRef.current))
          ),
          updatedAt: serverTimestamp(),
        }).catch(() => {
          // Draft remains safely cached in localStorage on transient network drops
        });
      }, 1500);
    }

    return () => {
      if (localDraftTimeoutRef.current) {
        window.clearTimeout(localDraftTimeoutRef.current);
      }
      if (draftSyncTimeoutRef.current) {
        window.clearTimeout(draftSyncTimeoutRef.current);
      }
    };
  }, [activeTopic.id, answers, authUser, currentUid, isExamActive, saveLocalDraftNow]);

  // Lightweight periodic timer persistence (every 15s + pagehide) so low-spec gadgets stay smooth
  useEffect(() => {
    if (!isExamActive || !currentUid) return;

    const persistNow = () => {
      saveLocalDraftNow(currentUid, activeTopic.id, answersRef.current, timerSecondsRef.current);
    };

    const intervalId = window.setInterval(persistNow, 15000);
    window.addEventListener('pagehide', persistNow);
    return () => {
      persistNow();
      window.clearInterval(intervalId);
      window.removeEventListener('pagehide', persistNow);
    };
  }, [activeTopic.id, currentUid, isExamActive, saveLocalDraftNow]);

  const submitCurrentTopic = useCallback(async () => {
    if (!student || !currentUid) return;

    if (
      isAttemptLockedForStudent(
        activeTopic.id,
        studentSubmissions,
        approvedRedoTopicIds,
        isTeacher
      )
    ) {
      setNoticeModal({
        open: true,
        title: 'Single Attempt Already Submitted',
        message: `You have already submitted ${activeTopic.code}. Students can only attempt each topic once unless Teacher Omulando approves a redo request inside My Results.`,
        confirmLabel: 'OK',
      });
      return;
    }

    const result = gradeTopicSubmission(activeTopic, answers);
    setGradedResult(result);

    const nextCompleted = Array.from(new Set([...completedTopicIds, activeTopic.id]));
    setCompletedTopicIds(nextCompleted);

    const consumingRedo = approvedRedoTopicIds.includes(activeTopic.id);
    if (consumingRedo) {
      setApprovedRedoTopicIds((prev) => prev.filter((id) => id !== activeTopic.id));
    }

    const submissionId = `${currentUid}_${activeTopic.id}_${Date.now()}`;
    setLastSubmittedId(submissionId);
    const verifiedStudentEmail = authUser?.email ?? student.email;
    const newSubmission: StoredSubmission = {
      id: submissionId,
      uid: currentUid,
      studentName: student.name,
      studentPhone: student.phone,
      studentEmail: verifiedStudentEmail,
      topicId: activeTopic.id,
      topicCode: activeTopic.code,
      topicTitle: activeTopic.title,
      earnedMarks: result.earnedMarks,
      totalMarks: result.totalMarks,
      percentage: result.percentage,
      violationCount,
      emailDispatched: false,
      resultsReleased: false,
      teacherComment: '',
      analyzedAtMs: 0,
      questionResults: result.questionResults,
      submittedAtMs: Date.now(),
    };

    try {
      localStorage.removeItem(`tdc300_draft_${currentUid}_${activeTopic.id}`);
    } catch {
      // Ignore storage error
    }

    if (authUser) {
      setSaveStatus('saving');
      setEmailStatus('sending');

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'submissions', submissionId), {
          uid: authUser.uid,
          studentName: newSubmission.studentName,
          studentPhone: newSubmission.studentPhone,
          studentEmail: authUser.email ?? newSubmission.studentEmail,
          topicId: newSubmission.topicId,
          topicCode: newSubmission.topicCode,
          topicTitle: newSubmission.topicTitle,
          earnedMarks: Math.round(newSubmission.earnedMarks),
          totalMarks: Math.round(newSubmission.totalMarks),
          percentage: Math.round(newSubmission.percentage),
          violationCount: newSubmission.violationCount,
          emailDispatched: false,
          resultsReleased: false,
          teacherComment: '',
          analyzedAtMs: 0,
          questionResults: newSubmission.questionResults,
          submittedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'students', authUser.uid), {
          completedTopicIds: arrayUnion(activeTopic.id),
          ...(consumingRedo ? { approvedRedoTopicIds: arrayRemove(activeTopic.id) } : {}),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        void deleteDoc(doc(db, 'students', authUser.uid, 'drafts', activeTopic.id)).catch(
          () => undefined
        );
        setSaveStatus('saved');
      } catch (err) {
        console.error('Submission cloud save queued offline:', err);
        try {
          const queueKey = `tdc300_pending_${authUser.uid}`;
          const existing = JSON.parse(
            localStorage.getItem(queueKey) || '[]'
          ) as StoredSubmission[];
          existing.push(newSubmission);
          localStorage.setItem(queueKey, JSON.stringify(existing));
        } catch {
          // Ignore storage error
        }
        setSaveStatus('queued');
      }

      try {
        const idToken = await authUser.getIdToken();
        const resp = await fetch('/api/notify-teacher', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            studentName: student.name,
            studentPhone: student.phone,
            topicCode: activeTopic.code,
            topicTitle: activeTopic.title,
            earnedMarks: result.earnedMarks,
            totalMarks: result.totalMarks,
            percentage: result.percentage,
            violationCount,
            reportLines: result.reportLines,
          }),
        });
        const data = (await resp.json()) as { sent?: boolean };
        if (resp.ok && data.sent) {
          setEmailStatus('sent');
          void updateDoc(doc(db, 'submissions', submissionId), {
            emailDispatched: true,
          }).catch(() => undefined);
        } else {
          setEmailStatus('portal-only');
        }
      } catch {
        setEmailStatus('portal-only');
      }
    }

    setTimeout(() => {
      document.getElementById('results-summary')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  }, [
    activeTopic,
    answers,
    approvedRedoTopicIds,
    authUser,
    completedTopicIds,
    currentUid,
    isTeacher,
    student,
    studentSubmissions,
    violationCount,
  ]);

  const handleSavePastPaperResult = useCallback(
    async (
      graded: GradedPastPaperResult,
      regNumber: string
    ): Promise<'saved' | 'queued'> => {
      if (!authUser || !student) return 'queued';
      const summary = toStoredPastPaperSummary(graded);
      const submissionId = `${authUser.uid}_${summary.topicId}_${Date.now()}`;
      const consumingRedo = approvedRedoTopicIds.includes(summary.topicId);
      if (consumingRedo) {
        setApprovedRedoTopicIds((prev) => prev.filter((id) => id !== summary.topicId));
      }

      const newSubmission: StoredSubmission = {
        id: submissionId,
        uid: authUser.uid,
        studentName: regNumber
          ? `${student.name} (${regNumber})`
          : student.name,
        studentPhone: student.phone,
        studentEmail: authUser.email ?? student.email,
        topicId: summary.topicId,
        topicCode: summary.topicCode,
        topicTitle: summary.topicTitle,
        earnedMarks: summary.earnedMarks,
        totalMarks: summary.totalMarks,
        percentage: summary.percentage,
        violationCount: 0,
        emailDispatched: false,
        resultsReleased: false,
        teacherComment: '',
        analyzedAtMs: 0,
        questionResults: summary.questionResults,
        submittedAtMs: Date.now(),
      };

      let resultStatus: 'saved' | 'queued' = 'saved';
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'submissions', submissionId), {
          uid: newSubmission.uid,
          studentName: newSubmission.studentName,
          studentPhone: newSubmission.studentPhone,
          studentEmail: newSubmission.studentEmail,
          topicId: newSubmission.topicId,
          topicCode: newSubmission.topicCode,
          topicTitle: newSubmission.topicTitle,
          earnedMarks: Math.round(newSubmission.earnedMarks),
          totalMarks: Math.round(newSubmission.totalMarks),
          percentage: Math.round(newSubmission.percentage),
          violationCount: 0,
          emailDispatched: false,
          resultsReleased: false,
          teacherComment: '',
          analyzedAtMs: 0,
          questionResults: newSubmission.questionResults,
          submittedAt: serverTimestamp(),
        });
        if (consumingRedo) {
          batch.update(doc(db, 'students', authUser.uid), {
            approvedRedoTopicIds: arrayRemove(summary.topicId),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch (err) {
        console.error('Past paper submission queued offline:', err);
        try {
          const queueKey = `tdc300_pending_${authUser.uid}`;
          const existing = JSON.parse(
            localStorage.getItem(queueKey) || '[]'
          ) as StoredSubmission[];
          existing.push(newSubmission);
          localStorage.setItem(queueKey, JSON.stringify(existing));
        } catch {
          // Ignore storage error
        }
        resultStatus = 'queued';
      }

      try {
        const idToken = await authUser.getIdToken();
        const resp = await fetch('/api/notify-teacher', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            studentName: newSubmission.studentName,
            studentPhone: newSubmission.studentPhone,
            topicCode: newSubmission.topicCode,
            topicTitle: newSubmission.topicTitle,
            earnedMarks: newSubmission.earnedMarks,
            totalMarks: newSubmission.totalMarks,
            percentage: newSubmission.percentage,
            violationCount: 0,
            reportLines: graded.reportLines,
          }),
        });
        const data = (await resp.json()) as { sent?: boolean };
        if (resp.ok && data.sent && resultStatus === 'saved') {
          void updateDoc(doc(db, 'submissions', submissionId), {
            emailDispatched: true,
          }).catch(() => undefined);
        }
      } catch {
        // Notification failure does not block local or Firestore result
      }

      return resultStatus;
    },
    [approvedRedoTopicIds, authUser, student]
  );

  const applyTopicSwitch = useCallback(
    async (topicId: string) => {
      setActiveTopicId(topicId);
      setGradedResult(null);
      setLastSubmittedId(null);
      setSaveStatus('saved');
      setEmailStatus('portal-only');
      setNoticeModal({ open: false, title: '', message: '' });
      if (currentUid) {
        await loadDraftForTopic(currentUid, topicId);
      } else {
        setAnswers({});
        setTimerSeconds(TOPIC_DURATION_SECONDS);
      }
    },
    [currentUid, loadDraftForTopic]
  );

  const handleSelectTopic = useCallback(
    (topicId: string) => {
      if (!isTopicUnlocked(topicId, effectiveCompletedTopicIds, isTeacher)) {
        return;
      }

      if (
        isAttemptLockedForStudent(
          topicId,
          studentSubmissions,
          approvedRedoTopicIds,
          isTeacher
        )
      ) {
        const meta = TOPIC_PAPERS.find((t) => t.id === topicId);
        setNoticeModal({
          open: true,
          title: `${meta?.code ?? 'Topic'} Already Submitted`,
          message: `Students can attempt each topic paper once only. Your answers for ${meta?.code ?? 'this topic'} have been sent to Teacher Omulando. You can view your released results or request a redo approval in My Results.`,
          confirmLabel: 'Open My Results & Redo',
          cancelLabel: 'Close',
          pendingTopicId: '__open_student_portal__',
        });
        return;
      }

      if (topicId === activeTopicId && !isSubmitted) return;

      if (!isSubmitted && answeredCount > 0) {
        setNoticeModal({
          open: true,
          title: 'Switch Topic Paper?',
          message:
            'You have answered questions in this paper. Your draft is saved, and switching topics will open the selected topic paper.',
          confirmLabel: 'Switch Topic',
          cancelLabel: 'Stay on Current Topic',
          pendingTopicId: topicId,
        });
        return;
      }

      void applyTopicSwitch(topicId);
    },
    [
      activeTopicId,
      answeredCount,
      applyTopicSwitch,
      approvedRedoTopicIds,
      effectiveCompletedTopicIds,
      isSubmitted,
      isTeacher,
      studentSubmissions,
    ]
  );

  const triggerSecurityViolation = useCallback(
    (message: string) => {
      if (!isExamActive || violationModalOpen) return;

      const now = Date.now();
      if (now - lastViolationAtRef.current < 500) return;
      lastViolationAtRef.current = now;

      setViolationCount((prev) => {
        const next = prev + 1;
        if (next >= MAX_VIOLATIONS) {
          setViolationModalOpen(false);
          void submitCurrentTopic();
          setNoticeModal({
            open: true,
            title: 'Assessment Auto-Submitted',
            message: `Maximum focus violations (${MAX_VIOLATIONS}/${MAX_VIOLATIONS}) reached. Your current topic assessment has been automatically submitted and saved.`,
            confirmLabel: 'View Results',
          });
        } else {
          setViolationMessage(message);
          setViolationModalOpen(true);
        }
        return next;
      });
    },
    [isExamActive, submitCurrentTopic, violationModalOpen]
  );

  // Exclusive copy/paste policy: only verified Teacher/Admin (omulandovictor1@gmail.com)
  // may copy and paste across both the Student Portal and Admin Portal.
  useEffect(() => {
    if (allowCopyAndPaste) return;

    const isUnauthLoginPaste = (target: EventTarget | null): boolean =>
      !authUser &&
      target instanceof HTMLInputElement &&
      Boolean(target.closest('#login'));

    const handleBlockedClipboardEvent = (e: Event) => {
      if (e.type === 'paste' && isUnauthLoginPaste(e.target)) {
        return;
      }
      e.preventDefault();
    };

    const blockedEvents = ['copy', 'cut', 'paste', 'contextmenu', 'dragstart'] as const;
    blockedEvents.forEach((evt) =>
      document.addEventListener(evt, handleBlockedClipboardEvent)
    );

    const handleKeyDown = (e: KeyboardEvent) => {
      const lowerKey = e.key.toLowerCase();
      if (lowerKey === 'v' && (e.ctrlKey || e.metaKey) && isUnauthLoginPaste(e.target)) {
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        ['c', 'v', 'x', 'u', 's', 'p', 'a'].includes(lowerKey)
      ) {
        e.preventDefault();
      }
      if (e.key === 'F12') {
        e.preventDefault();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      blockedEvents.forEach((evt) =>
        document.removeEventListener(evt, handleBlockedClipboardEvent)
      );
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [allowCopyAndPaste, authUser]);

  // Hidden single-tab & focus proctoring
  useEffect(() => {
    let channel: BroadcastChannel | null = null;

    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('tdc300_single_window_lock');
      channel.postMessage('PING_EXISTING_WINDOW');
      channel.onmessage = (event) => {
        if (event.data === 'PING_EXISTING_WINDOW' && isExamActive) {
          channel?.postMessage('BLOCK_DUPLICATE_WINDOW');
        } else if (event.data === 'BLOCK_DUPLICATE_WINDOW' && isExamActive) {
          triggerSecurityViolation(
            'Multiple tabs of this assessment are open. Please close duplicate tabs to continue.'
          );
        }
      };
    }

    const handleBeforePrint = () => {
      isPrintingRef.current = true;
    };

    const handleAfterPrint = () => {
      isPrintingRef.current = false;
    };

    const handleVisibilityChange = () => {
      if (document.hidden && isExamActive && !isPrintingRef.current) {
        triggerSecurityViolation(
          'Tab or window switch detected. Please remain on the assessment window until submission.'
        );
      }
    };

    let blurTimeoutId: number | null = null;
    const handleBlur = () => {
      if (!isExamActive || isPrintingRef.current) return;
      if (blurTimeoutId) window.clearTimeout(blurTimeoutId);
      blurTimeoutId = window.setTimeout(() => {
        if (isExamActive && !isPrintingRef.current && !document.hasFocus() && !document.hidden) {
          triggerSecurityViolation(
            'Window focus lost. Please keep your focus inside the assessment window.'
          );
        }
      }, 180);
    };

    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      if (blurTimeoutId) window.clearTimeout(blurTimeoutId);
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      channel?.close();
    };
  }, [isExamActive, triggerSecurityViolation]);

  // 90-minute countdown timer per active topic
  useEffect(() => {
    if (!isExamActive) return;

    const intervalId = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          void submitCurrentTopic();
          setNoticeModal({
            open: true,
            title: 'Time Limit Elapsed',
            message:
              'Your 1 Hour 30 Minutes topic countdown has reached 00:00:00. Your answers have been automatically submitted.',
            confirmLabel: 'View Results',
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isExamActive, submitCurrentTopic]);

  const handleGoogleSignIn = async () => {
    if (authLoading) return;
    setAuthError(null);
    setAuthLoading(true);
    lastInteractiveSignInAtRef.current = Date.now();
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const cred = GoogleAuthProvider.credentialFromResult(result);
      if (cred?.accessToken) {
        setGmailAccessToken(cred.accessToken);
        setGmailConnected(true);
      }
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectError) {
          console.warn('Google Redirect Sign-In notice:', redirectError);
        }
      }

      const mapped = mapGoogleSignInError(code);
      if (!mapped.isBenignCancellation) {
        console.warn('Google Sign-In notice:', code || error);
      }
      if (mapped.userMessage) {
        setAuthError(mapped.userMessage);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    void fetch('/api/health', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { smtpConfigured?: boolean } | null) => {
        if (data && typeof data.smtpConfigured === 'boolean') {
          setSmtpConfigured(data.smtpConfigured);
        }
      })
      .catch(() => undefined);
  }, []);

  const handleConnectGmail = useCallback(async () => {
    try {
      await authorizeGmailSend();
      setGmailConnected(true);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      const mapped = mapGoogleSignInError(code);
      if (mapped.userMessage) {
        throw new Error(mapped.userMessage);
      }
      throw error instanceof Error
        ? error
        : new Error('Unable to connect Gmail right now.');
    }
  }, []);

  // Detect ?mode=resetPassword&oobCode=... or ?mode=verifyEmail&oobCode=... redirects back into the portal
  useEffect(() => {
    const { mode, oobCode } = parseAuthActionParams(window.location.search);
    if (mode === 'verifyEmail' && oobCode) {
      void applyActionCode(auth, oobCode)
        .then(async () => {
          try {
            window.history.replaceState({}, document.title, window.location.pathname);
          } catch {
            // Ignore history error
          }
          if (auth.currentUser) {
            await auth.currentUser.reload().catch(() => undefined);
            await auth.currentUser.getIdToken(true).catch(() => undefined);
            setAuthUser({ ...auth.currentUser } as User);
          }
          setNoticeModal({
            open: true,
            title: 'Email Verification Complete',
            message:
              'Your email address has been verified successfully. Sign in or continue directly into your TDC 300 Portal.',
            confirmLabel: 'Continue',
          });
        })
        .catch(() => {
          setAuthError(
            'This verification link has expired or already been used. Sign in and request a fresh verification email anytime.'
          );
        });
      return;
    }
    if (mode !== 'resetPassword' || !oobCode) return;

    setResetActionState((prev) => ({
      ...prev,
      open: true,
      oobCode,
      checking: true,
      codeError: null,
      completedMessage: null,
    }));

    void verifyPasswordResetCode(auth, oobCode)
      .then((email) => {
        setResetActionState((prev) => ({
          ...prev,
          checking: false,
          accountEmail: email,
          resendEmail: email,
          codeError: null,
        }));
      })
      .catch((error) => {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : '';
        setResetActionState((prev) => ({
          ...prev,
          checking: false,
          codeError: mapPasswordResetConfirmError(code),
        }));
      });
  }, []);

  const refreshEmailProviderStatus = useCallback(async (): Promise<boolean> => {
    try {
      const resp = await fetch('/api/auth/email-provider-status', { cache: 'no-store' });
      if (!resp.ok) return true;
      const data = (await resp.json()) as { emailPasswordEnabled?: boolean };
      const enabled = data.emailPasswordEnabled !== false;
      setEmailPasswordEnabled(enabled);
      return enabled;
    } catch {
      return true;
    }
  }, []);

  useEffect(() => {
    void refreshEmailProviderStatus();
  }, [refreshEmailProviderStatus]);

  const handleSendPasswordResetEmail = useCallback(
    async (rawEmail: string): Promise<{ ok: boolean; message: string }> => {
      const emailErr = validateResetEmail(rawEmail);
      if (emailErr) {
        return { ok: false, message: emailErr };
      }

      const providerEnabled = await refreshEmailProviderStatus();
      if (!providerEnabled) {
        return { ok: false, message: PASSWORD_LOGIN_DISABLED_MESSAGE };
      }

      const cleanEmail = rawEmail.trim();
      const continueUrl =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
          ? 'https://ais-pre-ysoepoofkm6qj6xjrb26o4-526668850489.europe-west1.run.app'
          : window.location.origin;

      const buildResetSentMessage = (targetEmail: string) =>
        `Request submitted for ${targetEmail}. Check your Gmail Inbox, Spam, or All Mail for a message from noreply@elated-axiom-0drm3.firebaseapp.com. Important: Firebase does NOT send a reset email if this account uses Google Sign-In without an Email/Password set—click "Sign in with Google Now" below to open the portal immediately.`;

      try {
        await sendPasswordResetEmail(auth, cleanEmail, {
          url: continueUrl,
        });
        return {
          ok: true,
          message: buildResetSentMessage(cleanEmail),
        };
      } catch (error) {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : '';
        if (code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri') {
          try {
            await sendPasswordResetEmail(auth, cleanEmail);
            return {
              ok: true,
              message: buildResetSentMessage(cleanEmail),
            };
          } catch (fallbackError) {
            const fallbackCode =
              typeof fallbackError === 'object' && fallbackError !== null && 'code' in fallbackError
                ? String((fallbackError as { code?: unknown }).code)
                : '';
            const mappedFallback = mapPasswordResetAuthError(fallbackCode, cleanEmail);
            return { ok: mappedFallback.isSuccessNotice, message: mappedFallback.message };
          }
        }
        const mapped = mapPasswordResetAuthError(code, cleanEmail);
        return { ok: mapped.isSuccessNotice, message: mapped.message };
      }
    },
    [refreshEmailProviderStatus]
  );

  const handleEmailPasswordSignIn = useCallback(
    async (rawEmail: string, password: string) => {
      setAuthError(null);
      const emailErr = validateResetEmail(rawEmail);
      if (emailErr) {
        setAuthError(emailErr);
        return;
      }
      if (!password) {
        setAuthError('Please enter your password.');
        return;
      }
      setAuthLoading(true);
      lastInteractiveSignInAtRef.current = Date.now();
      try {
        await signInWithEmailAndPassword(auth, rawEmail.trim(), password);
      } catch (error) {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : '';
        if (code === 'auth/operation-not-allowed') {
          setAuthError(
            'Email/Password login is not enabled yet in Firebase Console. Please use Google Sign-In or enable Email/Password under Authentication → Sign-in method.'
          );
        } else if (
          code === 'auth/invalid-credential' ||
          code === 'auth/wrong-password' ||
          code === 'auth/user-not-found'
        ) {
          setAuthError(
            'Incorrect email or password. Use "Reset Password by Email" below if you need a new password.'
          );
        } else if (code === 'auth/too-many-requests') {
          setAuthError('Too many sign-in attempts. Please wait a moment or reset your password by email.');
        } else {
          setAuthError('Could not sign in with email and password. Please verify your details.');
        }
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  const handleEmailPasswordSignUp = useCallback(
    async (rawName: string, rawEmail: string, password: string) => {
      setAuthError(null);
      const cleanName = rawName.trim();
      if (cleanName.length < 2 || cleanName.length > 120) {
        setAuthError('Please enter your full name (2 to 120 characters).');
        return;
      }
      const emailErr = validateResetEmail(rawEmail);
      if (emailErr) {
        setAuthError(emailErr);
        return;
      }
      const pwErr = validatePasswordStrength(password);
      if (pwErr) {
        setAuthError(pwErr);
        return;
      }
      if (isTeacherAdminEmail(rawEmail)) {
        setAuthError('Please use Google Sign-In for the Admin account.');
        return;
      }

      const sendFirebaseVerificationWithFallback = async (
        targetUser: User
      ): Promise<{ ok: boolean; errorMessage?: string }> => {
        const continueUrl =
          window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
            ? 'https://ais-pre-ysoepoofkm6qj6xjrb26o4-526668850489.europe-west1.run.app'
            : window.location.origin;

        try {
          await sendEmailVerification(targetUser, { url: continueUrl });
          return { ok: true };
        } catch (err) {
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code)
              : '';
          if (code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri') {
            try {
              await sendEmailVerification(targetUser);
              return { ok: true };
            } catch (fallbackErr) {
              const fbCode =
                typeof fallbackErr === 'object' && fallbackErr !== null && 'code' in fallbackErr
                  ? String((fallbackErr as { code?: unknown }).code)
                  : '';
              return {
                ok: false,
                errorMessage: mapEmailVerificationError(fbCode, targetUser.email ?? ''),
              };
            }
          }
          return {
            ok: false,
            errorMessage: mapEmailVerificationError(code, targetUser.email ?? ''),
          };
        }
      };

      const logAndRelayVerificationRequest = async (params: {
        targetUser: User;
        requesterName: string;
        requesterPhone: string;
        requesterRole: 'student' | 'teacher';
        includeTeacherCopy?: boolean;
      }): Promise<{
        verificationCode: string;
        smtpDeliveredToRequester: boolean;
        smtpDeliveredCopyToTeacher: boolean;
      }> => {
        const {
          targetUser,
          requesterName,
          requesterPhone,
          requesterRole,
          includeTeacherCopy = true,
        } = params;
        const cleanEmail = (targetUser.email ?? '').trim().toLowerCase().slice(0, 160);
        const cleanName =
          requesterName.trim().slice(0, 120) ||
          buildDefaultStudentName(targetUser.displayName, cleanEmail);
        const cleanPhone = requesterPhone.trim().slice(0, 30) || 'Not Provided';
        const verificationCode = buildAutoVerificationCode(targetUser.uid);
        const nowMs = Math.floor(Date.now());

        let smtpDeliveredToRequester = false;
        let smtpDeliveredCopyToTeacher = false;
        try {
          const idToken = await targetUser.getIdToken();
          const resp = await fetch('/api/request-verification', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              targetUid: targetUser.uid,
              targetEmail: cleanEmail,
              requesterName: cleanName,
              requesterPhone: cleanPhone,
              requesterRole,
              verificationCode,
              includeTeacherCopy,
            }),
          });
          if (resp.ok) {
            const body = (await resp.json()) as {
              sentToRequester?: boolean;
              sentCopyToTeacher?: boolean;
            };
            smtpDeliveredToRequester = Boolean(body.sentToRequester);
            smtpDeliveredCopyToTeacher = Boolean(body.sentCopyToTeacher);
          }
        } catch {
          // Recorded in Firestore regardless of SMTP availability
        }

        const alreadyDelivered = smtpDeliveredToRequester && (!includeTeacherCopy || smtpDeliveredCopyToTeacher);
        const reqId = `vr_${nowMs}_${targetUser.uid.slice(0, 8)}`;
        try {
          await setDoc(doc(db, 'verificationRequests', reqId), {
            uid: targetUser.uid,
            requesterName: cleanName.length >= 2 ? cleanName : 'TDC 300 User',
            requesterEmail: cleanEmail,
            requesterPhone: cleanPhone,
            requesterRole,
            verificationCode,
            status: alreadyDelivered ? 'sent' : 'pending',
            requestedAtMs: nowMs,
            sentAtMs: alreadyDelivered ? nowMs : 0,
            sentChannel: alreadyDelivered ? 'smtp' : '',
            sentToRequester: smtpDeliveredToRequester,
            sentCopyToTeacher: smtpDeliveredCopyToTeacher,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Verification request log notice:', err);
        }

        return {
          verificationCode,
          smtpDeliveredToRequester,
          smtpDeliveredCopyToTeacher,
        };
      };

      setAuthLoading(true);
      lastInteractiveSignInAtRef.current = Date.now();
      try {
        const cred = await createUserWithEmailAndPassword(auth, rawEmail.trim(), password);
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => undefined);
        const [firebaseSend] = await Promise.all([
          sendFirebaseVerificationWithFallback(cred.user),
          logAndRelayVerificationRequest({
            targetUser: cred.user,
            requesterName: cleanName,
            requesterPhone: 'Not Provided',
            requesterRole: 'student',
            includeTeacherCopy: true,
          }),
        ]);
        if (!firebaseSend.ok && firebaseSend.errorMessage) {
          setAuthError(firebaseSend.errorMessage);
        }
      } catch (error) {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : '';
        if (code === 'auth/operation-not-allowed') {
          setAuthError(
            'Email/Password account creation is not enabled yet in Firebase Console. Please sign in with Google or enable Email/Password under Authentication → Sign-in method.'
          );
        } else if (code === 'auth/email-already-in-use') {
          setAuthError(
            'An account with this email already exists. Please sign in or use "Reset Password by Email".'
          );
        } else {
          setAuthError('Could not create your student account. Please check your details and try again.');
        }
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  const handleRequestVerificationEmail = useCallback(
    async (options?: {
      requesterName?: string;
      requesterPhone?: string;
      requesterRole?: 'student' | 'teacher';
      includeTeacherCopy?: boolean;
      triggerFirebaseEmail?: boolean;
    }): Promise<{ ok: boolean; message: string }> => {
      const targetUser = auth.currentUser;
      if (!targetUser || !targetUser.email) {
        return {
          ok: false,
          message: 'Please sign in first before requesting a verification email.',
        };
      }

      const requesterEmail = targetUser.email.trim().toLowerCase();
      const requesterRole: 'student' | 'teacher' =
        options?.requesterRole ?? (isTeacher ? 'teacher' : 'student');
      const requesterName =
        (options?.requesterName ?? student?.name ?? targetUser.displayName ?? '').trim() ||
        buildDefaultStudentName(targetUser.displayName, requesterEmail);
      const requesterPhone = (options?.requesterPhone ?? student?.phone ?? 'Not Provided').trim() || 'Not Provided';
      const verificationCode =
        student?.verificationCode || buildAutoVerificationCode(targetUser.uid);
      const includeTeacherCopy = options?.includeTeacherCopy !== false;
      const triggerFirebaseEmail =
        options?.triggerFirebaseEmail !== undefined
          ? options.triggerFirebaseEmail
          : !targetUser.emailVerified;

      let firebaseResult: { ok: boolean; errorMessage?: string } = { ok: true };
      if (triggerFirebaseEmail && !targetUser.emailVerified) {
        const continueUrl =
          window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
            ? 'https://ais-pre-ysoepoofkm6qj6xjrb26o4-526668850489.europe-west1.run.app'
            : window.location.origin;
        try {
          await sendEmailVerification(targetUser, { url: continueUrl });
        } catch (err) {
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code)
              : '';
          if (code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri') {
            try {
              await sendEmailVerification(targetUser);
            } catch (fallbackErr) {
              const fbCode =
                typeof fallbackErr === 'object' && fallbackErr !== null && 'code' in fallbackErr
                  ? String((fallbackErr as { code?: unknown }).code)
                  : '';
              firebaseResult = {
                ok: false,
                errorMessage: mapEmailVerificationError(fbCode, requesterEmail),
              };
            }
          } else {
            firebaseResult = {
              ok: false,
              errorMessage: mapEmailVerificationError(code, requesterEmail),
            };
          }
        }
      }

      let smtpToRequester = false;
      let smtpToTeacher = false;
      try {
        const idToken = await targetUser.getIdToken();
        const resp = await fetch('/api/request-verification', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            targetUid: targetUser.uid,
            targetEmail: requesterEmail,
            requesterName,
            requesterPhone,
            requesterRole,
            verificationCode,
            includeTeacherCopy,
          }),
        });
        if (resp.ok) {
          const body = (await resp.json()) as {
            sentToRequester?: boolean;
            sentCopyToTeacher?: boolean;
          };
          smtpToRequester = Boolean(body.sentToRequester);
          smtpToTeacher = Boolean(body.sentCopyToTeacher);
        }
      } catch {
        // Proceed to log in Firestore for Teacher Gmail dispatch
      }

      // If caller is Teacher/Admin AND Gmail is already connected (or they requested for themselves without SMTP), send directly via Gmail API
      let gmailToRequester = false;
      let gmailToTeacher = false;
      let gmailChannelUsed = false;
      const existingGmailToken = getGmailAccessToken();
      if (isTeacher && !smtpToRequester && existingGmailToken) {
        const plan = resolveVerificationRecipients({
          requesterEmail,
          teacherEmail: TEACHER_EMAIL,
          includeTeacherCopy,
        });
        try {
          const primaryContent = buildVerificationEmailContent({
            recipientEmail: plan.requesterEmail,
            requesterName,
            requesterEmail: plan.requesterEmail,
            requesterPhone,
            requesterRole,
            verificationCode,
            portalOrigin: window.location.origin,
            teacherEmail: plan.teacherEmail,
            isTeacherCopy: false,
          });
          const primaryRaw = buildRawMimeEmail({
            to: primaryContent.to,
            from: targetUser.email ?? undefined,
            replyTo: primaryContent.replyTo,
            subject: primaryContent.subject,
            textBody: primaryContent.textBody,
            htmlBody: primaryContent.htmlBody,
          });
          const resp1 = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${existingGmailToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ raw: primaryRaw }),
          });
          if (resp1.ok) {
            gmailToRequester = true;
            gmailChannelUsed = true;
            if (plan.requesterIsTeacher) {
              gmailToTeacher = true;
            } else if (plan.includeTeacherCopy) {
              const copyContent = buildVerificationEmailContent({
                recipientEmail: plan.teacherEmail,
                requesterName,
                requesterEmail: plan.requesterEmail,
                requesterPhone,
                requesterRole,
                verificationCode,
                portalOrigin: window.location.origin,
                teacherEmail: plan.teacherEmail,
                isTeacherCopy: true,
              });
              const copyRaw = buildRawMimeEmail({
                to: copyContent.to,
                from: targetUser.email ?? undefined,
                replyTo: plan.requesterEmail,
                subject: copyContent.subject,
                textBody: copyContent.textBody,
                htmlBody: copyContent.htmlBody,
              });
              const resp2 = await fetch(
                'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
                {
                  method: 'POST',
                  headers: {
                    Authorization: `Bearer ${existingGmailToken}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({ raw: copyRaw }),
                }
              );
              if (resp2.ok) gmailToTeacher = true;
            }
          }
        } catch {
          // Non-fatal; falls back cleanly to logged request
        }
      }

      const deliveredToRequester = smtpToRequester || gmailToRequester;
      const deliveredCopyToTeacher = smtpToTeacher || gmailToTeacher;
      const deliveredAll = deliveredToRequester && (!includeTeacherCopy || deliveredCopyToTeacher);
      const sentChannel: '' | 'gmail' | 'smtp' = gmailChannelUsed
        ? 'gmail'
        : smtpToRequester
          ? 'smtp'
          : '';
      const nowMs = Math.floor(Date.now());
      const reqId = `vr_${nowMs}_${targetUser.uid.slice(0, 8)}`;

      try {
        await setDoc(doc(db, 'verificationRequests', reqId), {
          uid: targetUser.uid,
          requesterName: requesterName.length >= 2 ? requesterName.slice(0, 120) : 'TDC 300 User',
          requesterEmail,
          requesterPhone: requesterPhone.slice(0, 30),
          requesterRole,
          verificationCode,
          status: deliveredAll || isTeacher ? (deliveredToRequester ? 'sent' : 'pending') : 'pending',
          requestedAtMs: nowMs,
          sentAtMs: deliveredToRequester ? nowMs : 0,
          sentChannel,
          sentToRequester: deliveredToRequester,
          sentCopyToTeacher: deliveredCopyToTeacher,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Verification request save notice:', err);
      }

      if (deliveredAll) {
        return {
          ok: true,
          message:
            requesterEmail === TEACHER_EMAIL.toLowerCase()
              ? `Verification email (Pass ${verificationCode}) sent directly to ${requesterEmail}.`
              : `Verification email (Pass ${verificationCode}) sent to ${requesterEmail}${
                  includeTeacherCopy ? ` and copied to ${TEACHER_EMAIL}` : ''
                }.`,
        };
      }

      if (triggerFirebaseEmail && !targetUser.emailVerified) {
        if (firebaseResult.ok) {
          return {
            ok: true,
            message: `Firebase verification link sent to ${requesterEmail} (check Inbox & Spam for noreply@elated-axiom-0drm3.firebaseapp.com), and your verification request (Pass ${verificationCode}) has been forwarded to Teacher Omulando (${TEACHER_EMAIL}).`,
          };
        }
        return {
          ok: false,
          message: `${firebaseResult.errorMessage} Your request (Pass ${verificationCode}) is also saved in Teacher Omulando's Verification Queue (${TEACHER_EMAIL}).`,
        };
      }

      return {
        ok: true,
        message: `Verification request (Pass ${verificationCode}) has been logged for ${requesterEmail} and queued for Teacher Omulando (${TEACHER_EMAIL}) to email both you and the Teacher inbox.`,
      };
    },
    [isTeacher, student]
  );

  const handleResendVerificationEmail = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (!auth.currentUser) {
      return { ok: false, message: 'No active sign-in session found.' };
    }
    setAuthError(null);
    setAuthLoading(true);
    try {
      const result = await handleRequestVerificationEmail({
        requesterRole: isTeacher ? 'teacher' : 'student',
        includeTeacherCopy: true,
        triggerFirebaseEmail: !auth.currentUser.emailVerified,
      });
      if (!result.ok) {
        setAuthError(result.message);
      }
      return result;
    } finally {
      setAuthLoading(false);
    }
  }, [handleRequestVerificationEmail, isTeacher]);

  const handleCheckEmailVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    setAuthLoading(true);
    try {
      await auth.currentUser.reload();
      if (!auth.currentUser.emailVerified) {
        setAuthError('Your email is not marked verified yet. Please click the verification link in your inbox first.');
      } else {
        await auth.currentUser.getIdToken(true);
        const refreshed = auth.currentUser;
        setAuthUser({ ...refreshed } as User);
        const profileRef = doc(db, 'students', refreshed.uid);
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          const rawAutoName = buildDefaultStudentName(refreshed.displayName, refreshed.email).trim();
          const autoName = rawAutoName.length >= 2 ? rawAutoName.slice(0, 120) : 'Student Candidate';
          const autoPhone = 'Not Provided';
          const verificationCode = buildAutoVerificationCode(refreshed.uid);
          await setDoc(profileRef, {
            uid: refreshed.uid,
            name: autoName,
            phone: autoPhone,
            email: (refreshed.email ?? '').trim().slice(0, 160),
            completedTopicIds: [],
            autoVerified: true,
            verificationCode,
            verifiedThrough: TEACHER_EMAIL,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setStudent({
            name: autoName,
            phone: autoPhone,
            email: refreshed.email ?? '',
            autoVerified: true,
            verificationCode,
            verifiedThrough: TEACHER_EMAIL,
          });
          setCompletedTopicIds([]);
        }
      }
    } catch {
      setAuthError('Could not refresh verification status. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleSaveProfile = async (candidate: StudentInfo) => {
    if (!authUser) return;
    setSavingProfile(true);
    setAuthError(null);
    try {
      const profileRef = doc(db, 'students', authUser.uid);
      const existingSnap = await getDoc(profileRef);
      let nextCompleted: string[] = [];

      const verificationCode = buildAutoVerificationCode(authUser.uid);

      if (existingSnap.exists()) {
        const existingData = existingSnap.data();
        nextCompleted = Array.isArray(existingData.completedTopicIds)
          ? existingData.completedTopicIds.filter((id): id is string => typeof id === 'string')
          : [];
        await updateDoc(profileRef, {
          name: candidate.name,
          phone: candidate.phone,
          completedTopicIds: nextCompleted,
          autoVerified: true,
          verificationCode,
          verifiedThrough: TEACHER_EMAIL,
          updatedAt: serverTimestamp(),
        });
      } else {
        try {
          const idToken = await authUser.getIdToken();
          await fetch('/api/student/auto-verify', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              studentName: candidate.name,
              studentPhone: candidate.phone,
            }),
          });
        } catch {
          // Offline resilience
        }

        await setDoc(profileRef, {
          uid: authUser.uid,
          name: candidate.name,
          phone: candidate.phone,
          email: authUser.email ?? candidate.email,
          completedTopicIds: [],
          autoVerified: true,
          verificationCode,
          verifiedThrough: TEACHER_EMAIL,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      setStudent({
        name: candidate.name,
        phone: candidate.phone,
        email: authUser.email ?? candidate.email,
        autoVerified: true,
        verificationCode,
        verifiedThrough: TEACHER_EMAIL,
      });
      setCompletedTopicIds(nextCompleted);
      const firstPending =
        TOPIC_PAPERS.find((t) => !nextCompleted.includes(t.id))?.id ?? TOPIC_PAPERS[0].id;
      setActiveTopicId(firstPending);
      await loadDraftForTopic(authUser.uid, firstPending);
      setGradedResult(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `students/${authUser.uid}`);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdateStudentContact = useCallback(
    async (newName: string, newPhone: string) => {
      if (!authUser || !student) return;
      const profileRef = doc(db, 'students', authUser.uid);
      const verificationCode = student.verificationCode || buildAutoVerificationCode(authUser.uid);
      await updateDoc(profileRef, {
        name: newName,
        phone: newPhone,
        autoVerified: true,
        verificationCode,
        verifiedThrough: TEACHER_EMAIL,
        updatedAt: serverTimestamp(),
      });
      setStudent((prev) =>
        prev
          ? {
              ...prev,
              name: newName,
              phone: newPhone,
              autoVerified: true,
              verificationCode,
              verifiedThrough: TEACHER_EMAIL,
            }
          : prev
      );
    },
    [authUser, student]
  );

  const handleSubmitFeedback = useCallback(
    async (category: FeedbackCategory, rating: number, message: string) => {
      if (!authUser || !student) {
        throw new Error('Please sign in first to submit feedback.');
      }
      setSubmittingFeedback(true);
      try {
        const feedbackId = `fb_${Date.now()}_${authUser.uid.slice(0, 6)}`;
        await setDoc(doc(db, 'feedback', feedbackId), {
          uid: authUser.uid,
          studentName: student.name,
          studentEmail: authUser.email ?? student.email,
          category,
          rating,
          message,
          teacherReply: '',
          repliedAtMs: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        try {
          const idToken = await authUser.getIdToken();
          await fetch('/api/notify-feedback', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              studentName: student.name,
              category,
              rating,
              message,
            }),
          });
        } catch {
          // Saved in Firestore even if email relay is unavailable
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'feedback');
      } finally {
        setSubmittingFeedback(false);
      }
    },
    [authUser, student]
  );

  const handleReplyFeedback = useCallback(
    async (feedbackId: string, replyText: string) => {
      if (!authUser || !isTeacher) return;
      try {
        await updateDoc(doc(db, 'feedback', feedbackId), {
          teacherReply: replyText,
          repliedAtMs: Date.now(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `feedback/${feedbackId}`);
      }
    },
    [authUser, isTeacher]
  );

  const handleRequestRedo = useCallback(
    async (topicId: string, topicCode: string, reason: string) => {
      if (!authUser || !student) {
        throw new Error('Please sign in first to request a redo.');
      }
      const reqId = `redo_${Date.now()}_${authUser.uid.slice(0, 6)}`;
      try {
        await setDoc(doc(db, 'redoRequests', reqId), {
          uid: authUser.uid,
          studentName: student.name.slice(0, 120),
          studentEmail: authUser.email ?? student.email,
          topicId,
          topicCode: topicCode.slice(0, 60),
          reason: reason.trim().slice(0, 500),
          status: 'pending',
          teacherNote: '',
          resolvedAtMs: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `redoRequests/${reqId}`);
      }
    },
    [authUser, student]
  );

  const handleReleaseSubmission = useCallback(
    async (params: {
      submission: StoredSubmission;
      questionResults: GradedQuestionResult[];
      earnedMarks: number;
      percentage: number;
      teacherComment: string;
      sendEmail: boolean;
    }): Promise<{ emailSent: boolean; channel?: 'gmail' | 'smtp' | '' }> => {
      if (!authUser || !isTeacher) {
        throw new Error('Only Teacher/Admin can analyze and forward results.');
      }
      const { submission, questionResults, earnedMarks, percentage, teacherComment, sendEmail } =
        params;
      const cleanComment = teacherComment.trim().slice(0, 1000);
      const nowMs = Math.floor(Date.now());
      const safeEarned = Math.max(0, Math.min(submission.totalMarks, Math.round(earnedMarks)));
      const safePct = Math.max(0, Math.min(100, Math.round(percentage)));

      let emailSent = false;
      let channel: 'gmail' | 'smtp' | '' = '';
      let gmailToken: string | null = getGmailAccessToken();

      // Authorize Gmail synchronously inside user click gesture if SMTP is unavailable and no token is cached in memory
      if (sendEmail && !smtpConfigured && !gmailToken) {
        try {
          gmailToken = await authorizeGmailSend();
          setGmailConnected(true);
        } catch (err) {
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code)
              : '';
          const mapped = mapGoogleSignInError(code);
          throw new Error(
            mapped.userMessage ||
              (err instanceof Error
                ? err.message
                : 'Gmail authorization was cancelled before sending.')
          );
        }
      }

      if (sendEmail && smtpConfigured) {
        try {
          const idToken = await authUser.getIdToken();
          const resp = await fetch('/api/release-results', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              studentName: submission.studentName,
              studentEmail: submission.studentEmail,
              topicCode: submission.topicCode,
              topicTitle: submission.topicTitle,
              earnedMarks: safeEarned,
              totalMarks: submission.totalMarks,
              percentage: safePct,
              teacherComment: cleanComment,
              questionResults,
              portalUrl: `${window.location.origin}/?portal=student`,
            }),
          });
          const data = (await resp.json()) as { sent?: boolean };
          if (resp.ok && data.sent) {
            emailSent = true;
            channel = 'smtp';
          }
        } catch {
          emailSent = false;
        }
      }

      if (sendEmail && !emailSent) {
        if (!gmailToken) {
          throw new Error(
            'Gmail sender is not connected in this session. Click "Connect Gmail, Release & Send Email" to authorize.'
          );
        }

        const emailContent = buildResultReleaseEmailContent({
          studentName: submission.studentName,
          studentEmail: submission.studentEmail,
          topicCode: submission.topicCode,
          topicTitle: submission.topicTitle,
          earnedMarks: safeEarned,
          totalMarks: submission.totalMarks,
          percentage: safePct,
          teacherComment: cleanComment,
          questionResults,
          portalOrigin: window.location.origin,
          teacherEmail: authUser.email ?? TEACHER_EMAIL,
        });

        const raw = buildRawMimeEmail({
          to: emailContent.to,
          from: authUser.email ?? undefined,
          replyTo: emailContent.replyTo,
          subject: emailContent.subject,
          textBody: emailContent.textBody,
          htmlBody: emailContent.htmlBody,
        });

        const gmailResp = await fetch(
          'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${gmailToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ raw }),
          }
        );

        if (gmailResp.status === 401) {
          clearGmailAccessToken();
          setGmailConnected(false);
          throw new Error(
            'Your Gmail session expired. Click "Connect Gmail, Release & Send Email" to authorize and send again.'
          );
        }

        if (!gmailResp.ok) {
          let gmailErrorMsg = `Gmail returned status ${gmailResp.status}.`;
          try {
            const errJson = (await gmailResp.json()) as {
              error?: { message?: string };
            };
            if (errJson?.error?.message) {
              gmailErrorMsg = `Gmail delivery failed: ${errJson.error.message}`;
            }
          } catch {
            // Keep generic Gmail status message
          }
          throw new Error(gmailErrorMsg);
        }

        emailSent = true;
        channel = 'gmail';
      }

      try {
        await updateDoc(doc(db, 'submissions', submission.id), {
          resultsReleased: true,
          emailDispatched: Boolean(submission.emailDispatched),
          teacherComment: cleanComment,
          analyzedAtMs: nowMs,
          earnedMarks: safeEarned,
          percentage: safePct,
          questionResults,
          ...(emailSent
            ? {
                resultEmailSent: true,
                resultEmailSentAtMs: nowMs,
                resultEmailChannel: channel,
              }
            : submission.resultEmailSent
              ? {
                  resultEmailSent: true,
                }
              : {
                  resultEmailSent: false,
                  resultEmailSentAtMs: 0,
                  resultEmailChannel: '',
                }),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `submissions/${submission.id}`);
      }

      return { emailSent, channel };
    },
    [authUser, isTeacher, smtpConfigured]
  );

  const handleMassReleaseSubmissions = useCallback(
    async (params: {
      targets: MassReleaseTarget[];
      sendEmail: boolean;
      onProgress?: (progress: MassReleaseProgress) => void;
    }): Promise<MassReleaseBatchResult> => {
      if (!authUser || !isTeacher) {
        throw new Error('Only Teacher/Admin can perform a mass release of results.');
      }

      const { targets, sendEmail, onProgress } = params;
      if (targets.length === 0) {
        return {
          total: 0,
          releasedCount: 0,
          emailedCount: 0,
          succeededCount: 0,
          failedCount: 0,
          failedEmails: [],
          sessionExpired: false,
        };
      }

      let gmailToken: string | null = getGmailAccessToken();

      // Authorize Gmail synchronously inside user click gesture once for the entire batch
      if (sendEmail && !smtpConfigured && !gmailToken) {
        try {
          gmailToken = await authorizeGmailSend();
          setGmailConnected(true);
        } catch (err) {
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code)
              : '';
          const mapped = mapGoogleSignInError(code);
          throw new Error(
            mapped.userMessage ||
              (err instanceof Error
                ? err.message
                : 'Gmail authorization was cancelled before sending.')
          );
        }
      }

      let idToken = '';
      if (sendEmail && smtpConfigured) {
        try {
          idToken = await authUser.getIdToken();
        } catch {
          idToken = '';
        }
      }

      let releasedCount = 0;
      let emailedCount = 0;
      let succeededCount = 0;
      let sessionExpired = false;
      const failedEmails: MassReleaseFailureItem[] = [];

      onProgress?.({
        done: 0,
        total: targets.length,
        releasedCount: 0,
        emailedCount: 0,
        succeededCount: 0,
        failedCount: 0,
        sendEmail,
        currentStudentName: targets[0]?.submission.studentName,
        failures: [],
      });

      for (let i = 0; i < targets.length; i++) {
        const target = targets[i];
        const { submission, questionResults, earnedMarks, percentage, teacherComment } = target;
        const cleanComment = teacherComment.trim().slice(0, 1000);
        const nowMs = Math.floor(Date.now());
        const safeEarned = Math.max(0, Math.min(submission.totalMarks, Math.round(earnedMarks)));
        const safePct = Math.max(0, Math.min(100, Math.round(percentage)));

        let emailSent = false;
        let channel: 'gmail' | 'smtp' | '' = '';
        const cleanEmail = submission.studentEmail.trim();

        if (sendEmail) {
          if (!cleanEmail || !cleanEmail.includes('@')) {
            failedEmails.push({
              studentName: submission.studentName,
              studentEmail: submission.studentEmail,
              topicCode: submission.topicCode,
              reason: 'Missing or invalid student email address.',
              stage: 'email',
            });
          } else {
            if (smtpConfigured && idToken) {
              try {
                const resp = await fetch('/api/release-results', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                  },
                  body: JSON.stringify({
                    studentName: submission.studentName,
                    studentEmail: cleanEmail,
                    topicCode: submission.topicCode,
                    topicTitle: submission.topicTitle,
                    earnedMarks: safeEarned,
                    totalMarks: submission.totalMarks,
                    percentage: safePct,
                    teacherComment: cleanComment,
                    questionResults,
                    portalUrl: `${window.location.origin}/?portal=student`,
                  }),
                });
                const data = (await resp.json()) as { sent?: boolean };
                if (resp.ok && data.sent) {
                  emailSent = true;
                  channel = 'smtp';
                }
              } catch {
                emailSent = false;
              }
            }

            if (!emailSent) {
              if (sessionExpired || !gmailToken) {
                failedEmails.push({
                  studentName: submission.studentName,
                  studentEmail: cleanEmail,
                  topicCode: submission.topicCode,
                  reason: sessionExpired
                    ? 'Gmail session expired before completing batch.'
                    : 'Gmail sender not authorized.',
                  stage: 'email',
                });
              } else {
                try {
                  const emailContent = buildResultReleaseEmailContent({
                    studentName: submission.studentName,
                    studentEmail: cleanEmail,
                    topicCode: submission.topicCode,
                    topicTitle: submission.topicTitle,
                    earnedMarks: safeEarned,
                    totalMarks: submission.totalMarks,
                    percentage: safePct,
                    teacherComment: cleanComment,
                    questionResults,
                    portalOrigin: window.location.origin,
                    teacherEmail: authUser.email ?? TEACHER_EMAIL,
                  });

                  const raw = buildRawMimeEmail({
                    to: emailContent.to,
                    from: authUser.email ?? undefined,
                    replyTo: emailContent.replyTo,
                    subject: emailContent.subject,
                    textBody: emailContent.textBody,
                    htmlBody: emailContent.htmlBody,
                  });

                  const gmailResp = await fetch(
                    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
                    {
                      method: 'POST',
                      headers: {
                        Authorization: `Bearer ${gmailToken}`,
                        'Content-Type': 'application/json',
                      },
                      body: JSON.stringify({ raw }),
                    }
                  );

                  if (gmailResp.status === 401) {
                    clearGmailAccessToken();
                    setGmailConnected(false);
                    sessionExpired = true;
                    failedEmails.push({
                      studentName: submission.studentName,
                      studentEmail: cleanEmail,
                      topicCode: submission.topicCode,
                      reason: 'Gmail session expired (401).',
                      stage: 'email',
                    });
                  } else if (!gmailResp.ok) {
                    let gmailErr = `Gmail error ${gmailResp.status}`;
                    try {
                      const errJson = (await gmailResp.json()) as { error?: { message?: string } };
                      if (errJson?.error?.message) gmailErr = errJson.error.message;
                    } catch {
                      // Keep generic error
                    }
                    failedEmails.push({
                      studentName: submission.studentName,
                      studentEmail: cleanEmail,
                      topicCode: submission.topicCode,
                      reason: gmailErr,
                      stage: 'email',
                    });
                  } else {
                    emailSent = true;
                    channel = 'gmail';
                    emailedCount += 1;
                  }
                } catch (err) {
                  failedEmails.push({
                    studentName: submission.studentName,
                    studentEmail: cleanEmail,
                    topicCode: submission.topicCode,
                    reason: err instanceof Error ? err.message : 'Unable to send email.',
                    stage: 'email',
                  });
                }
              }
            } else {
              emailedCount += 1;
            }
          }
        }

        try {
          await updateDoc(doc(db, 'submissions', submission.id), {
            resultsReleased: true,
            emailDispatched: Boolean(submission.emailDispatched),
            teacherComment: cleanComment,
            analyzedAtMs: nowMs,
            earnedMarks: safeEarned,
            percentage: safePct,
            questionResults,
            ...(emailSent
              ? {
                  resultEmailSent: true,
                  resultEmailSentAtMs: nowMs,
                  resultEmailChannel: channel,
                }
              : submission.resultEmailSent
                ? {
                    resultEmailSent: true,
                  }
                : {
                    resultEmailSent: false,
                    resultEmailSentAtMs: 0,
                    resultEmailChannel: '',
                  }),
          });
          releasedCount += 1;
          if (!sendEmail || emailSent) {
            succeededCount += 1;
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `submissions/${submission.id}`);
        }

        onProgress?.({
          done: i + 1,
          total: targets.length,
          releasedCount,
          emailedCount,
          succeededCount,
          failedCount: failedEmails.length,
          sendEmail,
          currentStudentName: targets[i + 1]?.submission.studentName,
          failures: [...failedEmails],
        });
      }

      return {
        total: targets.length,
        releasedCount,
        emailedCount,
        succeededCount,
        failedCount: failedEmails.length,
        failedEmails,
        sessionExpired,
      };
    },
    [authUser, isTeacher, smtpConfigured]
  );

  const handleResolveRedoRequest = useCallback(
    async (
      request: RedoRequestEntry,
      decision: 'approved' | 'rejected',
      teacherNote: string
    ): Promise<{ emailSent: boolean }> => {
      if (!authUser || !isTeacher) {
        throw new Error('Only Teacher/Admin can approve or decline redo requests.');
      }
      const cleanNote = teacherNote.trim().slice(0, 500);
      const nowMs = Math.floor(Date.now());
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'redoRequests', request.id), {
          status: decision,
          teacherNote: cleanNote,
          resolvedAtMs: nowMs,
          updatedAt: serverTimestamp(),
        });
        if (decision === 'approved') {
          batch.update(doc(db, 'students', request.uid), {
            approvedRedoTopicIds: arrayUnion(request.topicId),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `redoRequests/${request.id}`);
      }

      let emailSent = false;
      try {
        const idToken = await authUser.getIdToken();
        const resp = await fetch('/api/redo-decision', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            studentName: request.studentName,
            studentEmail: request.studentEmail,
            topicCode: request.topicCode,
            decision,
            teacherNote: cleanNote,
            portalUrl: `${window.location.origin}/?portal=student`,
          }),
        });
        const data = (await resp.json()) as { sent?: boolean };
        emailSent = Boolean(resp.ok && data.sent);
      } catch {
        emailSent = false;
      }
      return { emailSent };
    },
    [authUser, isTeacher]
  );

  const handleInviteMembers = useCallback(
    async (
      entries: Array<{ role: RosterInviteRole; fullName: string; email: string; phone: string }>
    ): Promise<Array<{ email: string; emailSent: boolean }>> => {
      if (!authUser || !isTeacher) {
        throw new Error('Only Teacher/Admin can add students or teachers.');
      }
      const inviterEmail = (authUser.email ?? TEACHER_EMAIL).trim().toLowerCase();
      const results: Array<{ email: string; emailSent: boolean }> = [];
      let idToken = '';
      try {
        idToken = await authUser.getIdToken();
      } catch {
        idToken = '';
      }

      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const effectiveRole: RosterInviteRole = isSuperAdmin ? entry.role : 'student';
        const cleanEmail = entry.email.trim().toLowerCase().slice(0, 160);
        const cleanName = entry.fullName.trim().slice(0, 120) || buildDefaultStudentName(null, cleanEmail);
        const rawPhone = entry.phone.trim();
        const cleanPhone = rawPhone.length >= 7 ? rawPhone.slice(0, 30) : 'Not Provided';
        const inviteId = `inv_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}`;

        try {
          await setDoc(doc(db, 'rosterInvites', inviteId), {
            role: effectiveRole,
            fullName: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            invitedByEmail: inviterEmail,
            status: 'invited',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `rosterInvites/${inviteId}`);
        }

        let emailSent = false;
        if (idToken) {
          try {
            const resp = await fetch('/api/invite-member', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                role: effectiveRole,
                fullName: cleanName,
                email: cleanEmail,
                phone: cleanPhone,
                portalUrl: `${window.location.origin}/?portal=${effectiveRole}`,
              }),
            });
            const data = (await resp.json()) as { sent?: boolean };
            emailSent = Boolean(resp.ok && data.sent);
          } catch {
            emailSent = false;
          }
        }

        // If SMTP isn't configured and Teacher already connected Gmail in-session, also send invite/verification directly via Gmail
        const sessionGmailToken = getGmailAccessToken();
        if (!emailSent && sessionGmailToken) {
          try {
            const inviteVerificationContent = buildVerificationEmailContent({
              recipientEmail: cleanEmail,
              requesterName: cleanName,
              requesterEmail: cleanEmail,
              requesterPhone: cleanPhone,
              requesterRole: effectiveRole,
              verificationCode: `INV-${inviteId.slice(-6).toUpperCase()}`,
              portalOrigin: window.location.origin,
              teacherEmail: authUser.email ?? TEACHER_EMAIL,
              isTeacherCopy: false,
            });
            const rawInviteMime = buildRawMimeEmail({
              to: inviteVerificationContent.to,
              from: authUser.email ?? undefined,
              replyTo: inviteVerificationContent.replyTo,
              subject: `TDC 300 Portal Verification & Invite (${
                effectiveRole === 'teacher' ? 'Co-Teacher' : 'Student'
              }) - ${cleanName}`,
              textBody: inviteVerificationContent.textBody,
              htmlBody: inviteVerificationContent.htmlBody,
            });
            const gResp = await fetch(
              'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
              {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${sessionGmailToken}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ raw: rawInviteMime }),
              }
            );
            if (gResp.ok) {
              emailSent = true;
            }
          } catch {
            // Optional automatic Gmail invite dispatch
          }
        }
        results.push({ email: cleanEmail, emailSent });
      }
      return results;
    },
    [authUser, isSuperAdmin, isTeacher]
  );

  const handleSendVerificationEmails = useCallback(
    async (params: {
      targets: VerificationDispatchTarget[];
      includeTeacherCopy: boolean;
    }): Promise<{
      total: number;
      succeededCount: number;
      sentToRequestersCount: number;
      sentCopiesToTeacherCount: number;
      failed: Array<{ email: string; reason: string }>;
    }> => {
      if (!authUser || !isTeacher) {
        throw new Error('Only Teacher/Admin can dispatch verification emails.');
      }

      const { targets, includeTeacherCopy } = params;
      if (targets.length === 0) {
        return {
          total: 0,
          succeededCount: 0,
          sentToRequestersCount: 0,
          sentCopiesToTeacherCount: 0,
          failed: [],
        };
      }

      let gmailToken: string | null = getGmailAccessToken();
      if (!smtpConfigured && !gmailToken) {
        try {
          gmailToken = await authorizeGmailSend();
          setGmailConnected(true);
        } catch (err) {
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code)
              : '';
          const mapped = mapGoogleSignInError(code);
          throw new Error(
            mapped.userMessage ||
              (err instanceof Error
                ? err.message
                : 'Gmail authorization was cancelled before sending verification emails.')
          );
        }
      }

      let idToken = '';
      if (smtpConfigured) {
        try {
          idToken = await authUser.getIdToken();
        } catch {
          idToken = '';
        }
      }

      const teacherAddress = (authUser.email ?? TEACHER_EMAIL).trim().toLowerCase();
      let succeededCount = 0;
      let sentToRequestersCount = 0;
      let sentCopiesToTeacherCount = 0;
      const failed: Array<{ email: string; reason: string }> = [];

      for (const target of targets) {
        const plan = resolveVerificationRecipients({
          requesterEmail: target.requesterEmail,
          teacherEmail: teacherAddress,
          includeTeacherCopy,
        });
        if (!plan.requesterEmail) {
          failed.push({
            email: target.requesterEmail || 'unknown',
            reason: 'Invalid requester email address.',
          });
          continue;
        }

        const safeCode =
          target.verificationCode.trim() || buildAutoVerificationCode(target.uid || target.requesterEmail);
        let sentRequester = false;
        let sentTeacherCopy = false;
        let usedChannel: 'gmail' | 'smtp' | '' = '';

        if (smtpConfigured && idToken) {
          try {
            const resp = await fetch('/api/request-verification', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                targetUid: target.uid,
                targetEmail: plan.requesterEmail,
                requesterName: target.requesterName,
                requesterPhone: target.requesterPhone,
                requesterRole: target.requesterRole,
                verificationCode: safeCode,
                includeTeacherCopy: plan.includeTeacherCopy,
              }),
            });
            const body = (await resp.json()) as {
              sentToRequester?: boolean;
              sentCopyToTeacher?: boolean;
            };
            if (resp.ok && body.sentToRequester) {
              sentRequester = true;
              sentTeacherCopy = Boolean(body.sentCopyToTeacher);
              usedChannel = 'smtp';
            }
          } catch {
            sentRequester = false;
          }
        }

        if (!sentRequester) {
          if (!gmailToken) {
            failed.push({
              email: plan.requesterEmail,
              reason: 'Gmail sender session is not connected.',
            });
            continue;
          }

          try {
            const primaryEmail = buildVerificationEmailContent({
              recipientEmail: plan.requesterEmail,
              requesterName: target.requesterName,
              requesterEmail: plan.requesterEmail,
              requesterPhone: target.requesterPhone,
              requesterRole: target.requesterRole,
              verificationCode: safeCode,
              portalOrigin: window.location.origin,
              teacherEmail: plan.teacherEmail,
              isTeacherCopy: false,
            });
            const rawPrimary = buildRawMimeEmail({
              to: primaryEmail.to,
              from: teacherAddress,
              replyTo: primaryEmail.replyTo,
              subject: primaryEmail.subject,
              textBody: primaryEmail.textBody,
              htmlBody: primaryEmail.htmlBody,
            });
            const resp1 = await fetch(
              'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
              {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${gmailToken}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ raw: rawPrimary }),
              }
            );

            if (resp1.status === 401) {
              clearGmailAccessToken();
              setGmailConnected(false);
              throw new Error('Gmail session expired. Please authorize Gmail and try again.');
            }
            if (!resp1.ok) {
              let msg = `Gmail status ${resp1.status}`;
              try {
                const errJson = (await resp1.json()) as { error?: { message?: string } };
                if (errJson?.error?.message) msg = errJson.error.message;
              } catch {
                // Keep generic status
              }
              throw new Error(msg);
            }

            sentRequester = true;
            usedChannel = 'gmail';

            if (plan.requesterIsTeacher) {
              sentTeacherCopy = true;
            } else if (plan.includeTeacherCopy && plan.teacherEmail) {
              const copyEmail = buildVerificationEmailContent({
                recipientEmail: plan.teacherEmail,
                requesterName: target.requesterName,
                requesterEmail: plan.requesterEmail,
                requesterPhone: target.requesterPhone,
                requesterRole: target.requesterRole,
                verificationCode: safeCode,
                portalOrigin: window.location.origin,
                teacherEmail: plan.teacherEmail,
                isTeacherCopy: true,
              });
              const rawCopy = buildRawMimeEmail({
                to: copyEmail.to,
                from: teacherAddress,
                replyTo: plan.requesterEmail,
                subject: copyEmail.subject,
                textBody: copyEmail.textBody,
                htmlBody: copyEmail.htmlBody,
              });
              const resp2 = await fetch(
                'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
                {
                  method: 'POST',
                  headers: {
                    Authorization: `Bearer ${gmailToken}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({ raw: rawCopy }),
                }
              );
              if (resp2.ok) {
                sentTeacherCopy = true;
              }
            }
          } catch (err) {
            failed.push({
              email: plan.requesterEmail,
              reason: err instanceof Error ? err.message : 'Gmail send failed.',
            });
            continue;
          }
        }

        if (sentRequester) {
          succeededCount += 1;
          sentToRequestersCount += 1;
          if (sentTeacherCopy) sentCopiesToTeacherCount += 1;
        }

        const nowMs = Math.floor(Date.now());
        try {
          if (target.requestId) {
            await updateDoc(doc(db, 'verificationRequests', target.requestId), {
              status: 'sent',
              sentAtMs: nowMs,
              sentChannel: usedChannel,
              sentToRequester: sentRequester,
              sentCopyToTeacher: sentTeacherCopy,
              updatedAt: serverTimestamp(),
            });
          } else {
            const safeUid = (target.uid || target.requesterEmail.replace(/[^a-zA-Z0-9]/g, '_')).slice(
              0,
              64
            );
            const logId = `vr_${nowMs}_${Math.random().toString(36).slice(2, 6)}`;
            await setDoc(doc(db, 'verificationRequests', logId), {
              uid: safeUid,
              requesterName:
                target.requesterName.trim().slice(0, 120) || 'TDC 300 User',
              requesterEmail: plan.requesterEmail,
              requesterPhone: (target.requesterPhone || 'Not Provided').slice(0, 30),
              requesterRole: target.requesterRole,
              verificationCode: safeCode,
              status: 'sent',
              requestedAtMs: nowMs,
              sentAtMs: nowMs,
              sentChannel: usedChannel,
              sentToRequester: sentRequester,
              sentCopyToTeacher: sentTeacherCopy,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.warn('Verification record update notice:', err);
        }
      }

      return {
        total: targets.length,
        succeededCount,
        sentToRequestersCount,
        sentCopiesToTeacherCount,
        failed,
      };
    },
    [authUser, isTeacher, smtpConfigured]
  );

  const handleDeleteInvite = useCallback(
    async (inviteId: string) => {
      if (!authUser || !isTeacher) return;
      try {
        await deleteDoc(doc(db, 'rosterInvites', inviteId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `rosterInvites/${inviteId}`);
      }
    },
    [authUser, isTeacher]
  );

  const handleLinkOrUpdateSignInPassword = useCallback(
    async (newPassword: string) => {
      if (!authUser || !authUser.email) {
        throw new Error('Please sign in first before setting an email sign-in password.');
      }
      const hasPasswordProvider = authUser.providerData.some(
        (p) => p.providerId === 'password'
      );
      try {
        if (hasPasswordProvider) {
          await updatePassword(authUser, newPassword);
        } else {
          const cred = EmailAuthProvider.credential(authUser.email, newPassword);
          await linkWithCredential(authUser, cred);
        }
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (code === 'auth/requires-recent-login') {
          const reauthCred = await reauthenticateWithPopup(authUser, googleProvider);
          if (hasPasswordProvider) {
            await updatePassword(reauthCred.user, newPassword);
          } else {
            const cred = EmailAuthProvider.credential(
              reauthCred.user.email ?? authUser.email,
              newPassword
            );
            await linkWithCredential(reauthCred.user, cred);
          }
          return;
        }
        if (code === 'auth/provider-already-linked') {
          await updatePassword(authUser, newPassword);
          return;
        }
        throw err;
      }
    },
    [authUser]
  );

  const handleSignOut = useCallback(async () => {
    clearGmailAccessToken();
    setGmailConnected(false);
    if (currentUid) {
      try {
        localStorage.removeItem(`tdc300_last_activity_${currentUid}`);
      } catch {
        // Ignore storage error
      }
    }
    setIsInvitedTeacher(false);
    setTeacherAccessDenied(false);
    setTeacherSubmissions([]);
    await signOut(auth);
    setStudent(null);
    setActiveTab('assessment');
  }, [currentUid]);

  // Automatic logout after 10 minutes (600,000 ms) of inactivity on any gadget
  useEffect(() => {
    const isSignedInSession = authUser !== null || student !== null;
    if (!isSignedInSession) return;

    const activityStorageKey = currentUid ? `tdc300_last_activity_${currentUid}` : null;
    const initialNow = Date.now();
    const justSignedIn = initialNow - lastInteractiveSignInAtRef.current < 30_000;

    if (activityStorageKey && !justSignedIn) {
      try {
        const previousStored = Number(localStorage.getItem(activityStorageKey));
        if (
          Number.isFinite(previousStored) &&
          previousStored > 0 &&
          hasInactivityExpired(previousStored, initialNow, INACTIVITY_TIMEOUT_MS)
        ) {
          if (isExamActive) {
            saveLocalDraftNow(currentUid!, activeTopic.id, answersRef.current, timerSecondsRef.current);
          }
          void handleSignOut();
          setNoticeModal({
            open: true,
            title: 'Signed Out Due to Inactivity',
            message:
              'You were automatically signed out after 10 minutes of inactivity to protect your account and progress. Any draft answers have been saved—sign back in anytime to continue.',
            confirmLabel: 'OK',
          });
          return;
        }
      } catch {
        // Ignore storage warning
      }
    }

    lastActivityAtRef.current = initialNow;
    if (activityStorageKey) {
      try {
        localStorage.setItem(activityStorageKey, String(initialNow));
      } catch {
        // Ignore storage warning
      }
    }

    let lastThrottleWrite = 0;
    const markActive = () => {
      const now = Date.now();
      lastActivityAtRef.current = now;
      if (activityStorageKey && now - lastThrottleWrite >= 5000) {
        lastThrottleWrite = now;
        try {
          localStorage.setItem(activityStorageKey, String(now));
        } catch {
          // Ignore storage warning
        }
      }
    };

    let loggedOutForIdle = false;
    const checkInactivity = () => {
      if (loggedOutForIdle) return;
      const now = Date.now();
      let lastSeen = lastActivityAtRef.current;
      if (activityStorageKey) {
        try {
          const stored = Number(localStorage.getItem(activityStorageKey));
          if (Number.isFinite(stored) && stored > lastSeen) {
            lastSeen = stored;
          }
        } catch {
          // Ignore storage error
        }
      }

      if (hasInactivityExpired(lastSeen, now, INACTIVITY_TIMEOUT_MS)) {
        loggedOutForIdle = true;
        if (currentUid && isExamActive) {
          saveLocalDraftNow(currentUid, activeTopic.id, answersRef.current, timerSecondsRef.current);
        }
        void handleSignOut();
        setNoticeModal({
          open: true,
          title: 'Signed Out Due to Inactivity',
          message:
            'You were automatically signed out after 10 minutes of inactivity to protect your account and progress. Any draft answers have been saved—sign back in anytime to continue.',
          confirmLabel: 'OK',
        });
      }
    };

    const events = ['pointerdown', 'keydown', 'touchstart', 'scroll', 'mousemove', 'focus'] as const;
    events.forEach((evt) => window.addEventListener(evt, markActive, { passive: true }));

    const handleWake = () => {
      if (!document.hidden) {
        checkInactivity();
      }
    };
    document.addEventListener('visibilitychange', handleWake);
    const intervalId = window.setInterval(checkInactivity, 15000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, markActive));
      document.removeEventListener('visibilitychange', handleWake);
      window.clearInterval(intervalId);
    };
  }, [
    activeTopic.id,
    authUser,
    currentUid,
    handleSignOut,
    isExamActive,
    saveLocalDraftNow,
    student,
  ]);

  const handleSelectMcq = useCallback((questionIndex: number, optIdx: number) => {
    setAnswers((prev) => ({ ...prev, [questionIndex]: optIdx }));
  }, []);

  const handleChangeWritten = useCallback((questionIndex: number, text: string) => {
    setAnswers((prev) => ({ ...prev, [questionIndex]: text }));
  }, []);

  const handleStartClick = () => {
    const loginEl = document.getElementById('login');
    loginEl?.scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => nameInputRef.current?.focus(), 250);
  };

  const handleQuizSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isSubmitted) {
      void submitCurrentTopic();
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#f8f7f3] text-[#1c2421] ${
        allowCopyAndPaste ? '' : 'portal-copy-locked'
      }`}
    >
      <SecurityViolationModal
        open={violationModalOpen}
        message={violationMessage}
        violationCount={violationCount}
        onDismiss={() => setViolationModalOpen(false)}
      />

      <NoticeModal
        open={noticeModal.open}
        title={noticeModal.title}
        message={noticeModal.message}
        confirmLabel={noticeModal.confirmLabel}
        cancelLabel={noticeModal.cancelLabel}
        onConfirm={() => {
          if (noticeModal.pendingTopicId === '__open_student_portal__') {
            setNoticeModal({ open: false, title: '', message: '' });
            setActiveTab('student-portal');
          } else if (noticeModal.pendingTopicId) {
            void applyTopicSwitch(noticeModal.pendingTopicId);
          } else {
            setNoticeModal({ open: false, title: '', message: '' });
          }
        }}
        onCancel={
          noticeModal.cancelLabel
            ? () => setNoticeModal({ open: false, title: '', message: '' })
            : undefined
        }
      />

      <PasswordResetActionModal
        open={resetActionState.open}
        checking={resetActionState.checking}
        accountEmail={resetActionState.accountEmail}
        codeError={resetActionState.codeError}
        newPassword={resetActionState.newPassword}
        confirmPassword={resetActionState.confirmPassword}
        submitting={resetActionState.submitting}
        completedMessage={resetActionState.completedMessage}
        resendEmail={resetActionState.resendEmail}
        resendFeedback={resetActionState.resendFeedback}
        resending={resetActionState.resending}
        onChangeNewPassword={(val) =>
          setResetActionState((prev) => ({ ...prev, newPassword: val }))
        }
        onChangeConfirmPassword={(val) =>
          setResetActionState((prev) => ({ ...prev, confirmPassword: val }))
        }
        onChangeResendEmail={(val) =>
          setResetActionState((prev) => ({ ...prev, resendEmail: val }))
        }
        onConfirmReset={() => {
          const pwErr = validatePasswordStrength(resetActionState.newPassword);
          if (pwErr) {
            setResetActionState((prev) => ({ ...prev, codeError: pwErr }));
            return;
          }
          if (resetActionState.newPassword !== resetActionState.confirmPassword) {
            setResetActionState((prev) => ({
              ...prev,
              codeError: 'Passwords do not match. Please enter the same password twice.',
            }));
            return;
          }
          setResetActionState((prev) => ({ ...prev, submitting: true, codeError: null }));
          void confirmPasswordReset(auth, resetActionState.oobCode, resetActionState.newPassword)
            .then(() => {
              try {
                window.history.replaceState({}, document.title, window.location.pathname);
              } catch {
                // Ignore history error
              }
              setResetActionState((prev) => ({
                ...prev,
                submitting: false,
                completedMessage:
                  'Your new password has been saved successfully. You can now sign in with your email and new password.',
              }));
            })
            .catch((error) => {
              const code =
                typeof error === 'object' && error !== null && 'code' in error
                  ? String((error as { code?: unknown }).code)
                  : '';
              setResetActionState((prev) => ({
                ...prev,
                submitting: false,
                codeError: mapPasswordResetConfirmError(code),
              }));
            });
        }}
        onRequestNewLink={() => {
          setResetActionState((prev) => ({
            ...prev,
            resending: true,
            resendFeedback: null,
          }));
          void handleSendPasswordResetEmail(resetActionState.resendEmail).then((res) => {
            setResetActionState((prev) => ({
              ...prev,
              resending: false,
              resendFeedback: res,
            }));
          });
        }}
        onClose={() => {
          try {
            if (window.location.search.includes('oobCode')) {
              window.history.replaceState({}, document.title, window.location.pathname);
            }
          } catch {
            // Ignore history error
          }
          setResetActionState((prev) => ({ ...prev, open: false }));
        }}
      />

      <Header
        selectedPortal={selectedPortal}
        isAuthenticated={student !== null && !teacherAccessDenied}
        isTeacher={isTeacher}
        activeTab={activeTab}
        timerSeconds={timerSeconds}
        isSubmitted={isSubmitted}
        pastTimerState={pastTimerState}
        onSelectPortal={handleSelectPortal}
        onSelectTab={setActiveTab}
        onStartClick={handleStartClick}
        onSignOut={() => void handleSignOut()}
      />

      {!authReady ? (
        <main className="flex-1 flex flex-col items-center justify-center gap-3 py-20 px-4 text-center">
          <p className="text-sm font-medium text-[#4b5853]">
            Loading TDC 300 Portal...
          </p>
          <button
            type="button"
            onClick={() => setAuthReady(true)}
            className="px-4 py-2 text-xs font-semibold text-[#14362b] bg-white border border-[#dde2df] rounded-md hover:bg-[#f8f7f3] cursor-pointer"
          >
            Open Sign-In Options
          </button>
        </main>
      ) : student === null || teacherAccessDenied ? (
        <LoginView
          portalMode={selectedPortal === 'teacher' ? 'teacher' : 'student'}
          teacherAccessDenied={teacherAccessDenied}
          googleUser={
            authUser
              ? {
                  uid: authUser.uid,
                  email: authUser.email ?? '',
                  displayName: authUser.displayName ?? '',
                  emailVerified: authUser.emailVerified,
                }
              : null
          }
          authLoading={authLoading}
          authError={authError}
          savingProfile={savingProfile}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onEmailSignIn={handleEmailPasswordSignIn}
          onEmailSignUp={handleEmailPasswordSignUp}
          onSendPasswordResetEmail={handleSendPasswordResetEmail}
          onResendVerificationEmail={handleResendVerificationEmail}
          onCheckEmailVerification={handleCheckEmailVerification}
          onSaveProfile={handleSaveProfile}
          onSwitchPortal={handleSelectPortal}
          onSignOut={() => void handleSignOut()}
          nameInputRef={nameInputRef}
          emailPasswordEnabled={emailPasswordEnabled}
          onRefreshEmailProviderStatus={refreshEmailProviderStatus}
        />
      ) : isTeacher && selectedPortal === 'teacher' ? (
        <main className="flex-1 py-8 sm:py-10">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-6">
            <section
              data-testid="teacher-identity-bar"
              className="bg-white border border-[#dde2df] rounded-lg px-4 py-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3 sm:gap-4 min-w-0 print:hidden"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#4b5853] min-w-0">
                <span className="break-words">
                  {isSuperAdmin ? 'Permanent Admin:' : 'Co-Teacher:'}{' '}
                  <strong className="text-[#14362b]">{student.name}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="break-all">
                  Email: <strong className="text-[#14362b]">{student.email}</strong>
                </span>
              </div>

              <div className="flex flex-wrap lg:hidden items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('teacher-portal')}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                    activeTab !== 'lecture-notes'
                      ? 'bg-[#14362b] text-white border-[#14362b]'
                      : 'bg-white text-[#14362b] border-[#dde2df]'
                  }`}
                >
                  Workspace
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('lecture-notes')}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                    activeTab === 'lecture-notes'
                      ? 'bg-[#14362b] text-white border-[#14362b]'
                      : 'bg-white text-[#14362b] border-[#dde2df]'
                  }`}
                >
                  Notes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleSelectPortal('student');
                    setActiveTab('assessment');
                  }}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded border bg-white text-[#14362b] border-[#dde2df] cursor-pointer"
                >
                  Preview Student
                </button>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  aria-label="Sign Out"
                  className="p-1.5 text-[#4b5853] hover:text-[#c5221f] border border-[#dde2df] rounded cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </section>

            {activeTab === 'lecture-notes' ? (
              <LectureNotesPanel
                audienceLabel="Teacher Portal"
                studentUid={authUser?.uid}
                isTeacher={true}
                completedTopicIds={effectiveCompletedTopicIds}
                submittedTopicIds={submittedTopicIds}
                approvedRedoTopicIds={approvedRedoTopicIds}
                submissions={studentSubmissions}
                onAttemptTopicQuestions={(topicId) => {
                  handleSelectPortal('student');
                  setActiveTab('assessment');
                  void applyTopicSwitch(topicId);
                }}
              />
            ) : (
              <TeacherPortalView
                teacherEmail={authUser?.email ?? TEACHER_EMAIL}
                isSuperAdmin={isSuperAdmin}
                gmailConnected={gmailConnected}
                smtpConfigured={smtpConfigured}
                onConnectGmail={handleConnectGmail}
                submissions={teacherSubmissions}
                feedbackEntries={teacherFeedback}
                verifiedStudents={verifiedStudents}
                redoRequests={teacherRedoRequests}
                rosterInvites={rosterInvites}
                verificationRequests={teacherVerificationRequests}
                onReleaseSubmission={handleReleaseSubmission}
                onMassReleaseSubmissions={handleMassReleaseSubmissions}
                onSendVerificationEmails={handleSendVerificationEmails}
                onResolveRedoRequest={handleResolveRedoRequest}
                onInviteMembers={handleInviteMembers}
                onDeleteInvite={handleDeleteInvite}
                onReplyFeedback={handleReplyFeedback}
                onLinkSignInPassword={
                  isSuperAdmin ? handleLinkOrUpdateSignInPassword : undefined
                }
              />
            )}
          </div>
        </main>
      ) : (
        <main className="flex-1 py-8 sm:py-10">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6">
            <section
              id="candidate-bar"
              data-testid="candidate-bar"
              className="bg-white border border-[#dde2df] rounded-lg px-4 py-3.5 sm:px-5 mb-6 flex flex-wrap items-center justify-between gap-3 sm:gap-4 min-w-0 print:hidden"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#4b5853] min-w-0">
                <span className="break-words">
                  {isTeacher ? 'Teacher Preview:' : 'Candidate:'}{' '}
                  <strong className="text-[#14362b]">{student.name}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Phone:{' '}
                  <strong className="text-[#14362b] font-mono tabular-nums">
                    {student.phone}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="break-all">
                  Email: <strong className="text-[#14362b]">{student.email}</strong>
                </span>
              </div>

              <div className="flex flex-wrap lg:hidden items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('assessment')}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                    activeTab === 'assessment'
                      ? 'bg-[#14362b] text-white border-[#14362b]'
                      : 'bg-white text-[#14362b] border-[#dde2df]'
                  }`}
                >
                  Topics
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('past-papers')}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                    activeTab === 'past-papers'
                      ? 'bg-[#14362b] text-white border-[#14362b]'
                      : 'bg-white text-[#14362b] border-[#dde2df]'
                  }`}
                >
                  Past Papers
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('lecture-notes')}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                    activeTab === 'lecture-notes'
                      ? 'bg-[#14362b] text-white border-[#14362b]'
                      : 'bg-white text-[#14362b] border-[#dde2df]'
                  }`}
                >
                  Notes
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('student-portal')}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                    activeTab === 'student-portal'
                      ? 'bg-[#14362b] text-white border-[#14362b]'
                      : 'bg-white text-[#14362b] border-[#dde2df]'
                  }`}
                >
                  My Results
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('feedback')}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                    activeTab === 'feedback'
                      ? 'bg-[#14362b] text-white border-[#14362b]'
                      : 'bg-white text-[#14362b] border-[#dde2df]'
                  }`}
                >
                  Feedback
                </button>
                {isTeacher && (
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectPortal('teacher');
                      setActiveTab('teacher-portal');
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded border bg-white text-[#14362b] border-[#dde2df] cursor-pointer"
                  >
                    Teacher Portal
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  aria-label="Sign Out"
                  className="p-1.5 text-[#4b5853] hover:text-[#c5221f] border border-[#dde2df] rounded cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </section>

            {activeTab === 'past-papers' ? (
              <PastPapersView
                studentUid={authUser?.uid ?? student.email}
                student={student}
                isTeacher={isTeacher}
                submittedTopicIds={submittedTopicIds}
                approvedRedoTopicIds={approvedRedoTopicIds}
                redoRequests={studentRedoRequests}
                onSyncHeaderTimer={setPastTimerState}
                onSavePastPaperResult={handleSavePastPaperResult}
                onRequestRedo={handleRequestRedo}
                onOpenStudentPortal={() => setActiveTab('student-portal')}
              />
            ) : activeTab === 'lecture-notes' ? (
              <LectureNotesPanel
                audienceLabel="Student Portal"
                studentUid={authUser?.uid ?? student.email}
                isTeacher={isTeacher}
                completedTopicIds={effectiveCompletedTopicIds}
                submittedTopicIds={submittedTopicIds}
                approvedRedoTopicIds={approvedRedoTopicIds}
                submissions={studentSubmissions}
                onAttemptTopicQuestions={(topicId) => {
                  setActiveTab('assessment');
                  if (
                    isTopicUnlocked(topicId, effectiveCompletedTopicIds, isTeacher) &&
                    !isAttemptLockedForStudent(
                      topicId,
                      studentSubmissions,
                      approvedRedoTopicIds,
                      isTeacher
                    )
                  ) {
                    void applyTopicSwitch(topicId);
                  } else {
                    handleSelectTopic(topicId);
                  }
                }}
                onOpenStudentPortal={() => setActiveTab('student-portal')}
              />
            ) : activeTab === 'feedback' ? (
              <FeedbackPortalView
                studentName={student.name}
                studentEmail={student.email}
                feedbackList={studentFeedback}
                submitting={submittingFeedback}
                onSubmitFeedback={handleSubmitFeedback}
              />
            ) : activeTab === 'student-portal' ? (
              <StudentPortalView
                studentUid={authUser?.uid}
                studentName={student.name}
                studentPhone={student.phone}
                studentEmail={student.email}
                verificationCode={student.verificationCode}
                autoVerified={student.autoVerified}
                verifiedThrough={student.verifiedThrough}
                isTeacher={isTeacher}
                submissions={studentSubmissions}
                completedTopicIds={effectiveCompletedTopicIds}
                approvedRedoTopicIds={approvedRedoTopicIds}
                redoRequests={studentRedoRequests}
                onGoToAssessment={(topicId) => {
                  setActiveTab('assessment');
                  if (!topicId) return;
                  if (
                    isTopicUnlocked(topicId, effectiveCompletedTopicIds, isTeacher) &&
                    !isAttemptLockedForStudent(
                      topicId,
                      studentSubmissions,
                      approvedRedoTopicIds,
                      isTeacher
                    )
                  ) {
                    void applyTopicSwitch(topicId);
                  } else {
                    handleSelectTopic(topicId);
                  }
                }}
                onOpenPastPapers={() => setActiveTab('past-papers')}
                onOpenFeedback={() => setActiveTab('feedback')}
                onRequestRedo={handleRequestRedo}
                onUpdateContact={handleUpdateStudentContact}
                onSendPasswordResetEmail={handleSendPasswordResetEmail}
                onRequestVerificationEmail={handleRequestVerificationEmail}
                emailPasswordEnabled={emailPasswordEnabled}
              />
            ) : (
              <>
                <TopicSelector
                  topics={TOPIC_PAPERS}
                  activeTopicId={activeTopic.id}
                  completedTopicIds={effectiveCompletedTopicIds}
                  submittedTopicIds={submittedTopicIds}
                  approvedRedoTopicIds={approvedRedoTopicIds}
                  releasedTopicScores={releasedTopicScores}
                  isTeacher={isTeacher}
                  onSelectTopic={handleSelectTopic}
                />

                {!isSubmitted &&
                isAttemptLockedForStudent(
                  activeTopic.id,
                  studentSubmissions,
                  approvedRedoTopicIds,
                  isTeacher
                ) ? (
                  <section
                    data-testid="topic-attempt-locked-banner"
                    className="bg-white border border-[#dde2df] border-t-4 border-t-[#c87d28] rounded-lg p-6 sm:p-8 space-y-4 no-print print:hidden"
                  >
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#14362b]">
                      {activeTopic.code}: Single Attempt Submitted &amp; Locked
                    </h2>
                    <p className="text-sm text-[#4b5853] leading-relaxed">
                      You have already submitted <strong>{activeTopic.code}</strong> ({activeTopic.title}). Students can attempt each topic once only. Your answers are with Teacher Omulando for analysis and forwarding. To attempt it again, submit a redo request for Teacher approval.
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveTab('student-portal')}
                        className="px-5 py-2.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-sm font-semibold rounded-md cursor-pointer"
                      >
                        Open My Results &amp; Request Redo
                      </button>
                      <button
                        type="button"
                        data-testid="exam-print-btn"
                        onClick={handlePrintAssessment}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-sm font-semibold rounded-md cursor-pointer"
                      >
                        <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Print Assessment Summary</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('lecture-notes')}
                        className="px-4 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-sm font-semibold rounded-md cursor-pointer"
                      >
                        Review Lecture Notes
                      </button>
                    </div>
                  </section>
                ) : (
                  <section
                    id="questions-workspace"
                    className="bg-white border border-[#dde2df] rounded-lg p-4 sm:p-8 min-w-0 no-print print:hidden"
                  >
                    <div className="border-b border-[#dde2df] pb-5 mb-6 flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-[#c87d28]">
                          {activeTopic.code} ·{' '}
                          <span className="font-mono tabular-nums">
                            {answeredCount} of {activeTopic.questions.length} answered
                          </span>
                        </p>
                        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#14362b]">
                          {activeTopic.title}
                        </h2>
                        <p className="text-sm text-[#4b5853]">{activeTopic.subtitle}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          data-testid="exam-print-btn"
                          onClick={handlePrintAssessment}
                          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c87d28]"
                        >
                          <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Print Summary</span>
                        </button>

                        {!isSubmitted && (
                          <button
                            type="button"
                            onClick={() => void submitCurrentTopic()}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c87d28]"
                          >
                            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Submit Topic &amp; Send for Analysis</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <form onSubmit={handleQuizSubmit} className="space-y-5">
                      {activeTopic.questions.map((q, idx) => (
                        <QuestionCard
                          key={`${activeTopic.id}-${idx}`}
                          question={q}
                          index={idx}
                          value={answers[idx]}
                          isSubmitted={isSubmitted}
                          hideResults={!isTeacher && !currentSubmissionReleased}
                          gradedResult={gradedResult?.questionResults[idx]}
                          onSelectMcq={handleSelectMcq}
                          onChangeWritten={handleChangeWritten}
                        />
                      ))}

                      {!isSubmitted && (
                        <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#dde2df]">
                          <p className="text-xs text-[#4b5853]">
                            One attempt permitted per topic. Submitting sends your work to Teacher Omulando and unlocks the next topic.
                          </p>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-[#c87d28] hover:bg-[#a8651b] text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14362b]"
                          >
                            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Submit Topic &amp; Send for Analysis</span>
                          </button>
                        </div>
                      )}
                    </form>
                  </section>
                )}

                {printableSummary && <PrintableAssessmentSummary summary={printableSummary} />}

                {isSubmitted && gradedResult && (
                  <ResultsSummary
                    student={student}
                    topic={activeTopic}
                    result={gradedResult}
                    completedTopicIds={effectiveCompletedTopicIds}
                    submissions={studentSubmissions}
                    violationCount={violationCount}
                    saveStatus={saveStatus}
                    emailStatus={emailStatus}
                    isTeacher={isTeacher}
                    resultsReleased={currentSubmissionReleased}
                    onProceedNextTopic={(nextId) => void applyTopicSwitch(nextId)}
                    onOpenStudentPortal={() => setActiveTab('student-portal')}
                    onOpenFeedback={() => setActiveTab('feedback')}
                    onRetake={() => void applyTopicSwitch(activeTopic.id)}
                    onPrint={handlePrintAssessment}
                  />
                )}
              </>
            )}
          </div>
        </main>
      )}

      <footer className="mt-auto border-t border-[#dde2df] bg-white py-5 print:hidden">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-[#4b5853]">
          <span>
            Copyright &copy; 2026 Teacher Omulando · TDC 300 Educational Technology &amp; Media. All Rights Reserved.
          </span>
          <span>Unauthorized copying or redistribution is prohibited.</span>
        </div>
      </footer>

      <OfflineIndicator />
    </div>
  );
}
