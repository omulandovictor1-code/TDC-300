import { useMemo, useState, type FormEvent } from 'react';
import {
  Download,
  Search,
  ChevronDown,
  ChevronUp,
  Inbox,
  BookOpen,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  MessageSquareText,
  UserCheck,
  UserPlus,
  Star,
  Send,
  ExternalLink,
  Copy,
  Check,
  RotateCcw,
  Mail,
  MessageCircle,
  Trash2,
  Users,
  FileSpreadsheet,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ShieldCheck,
} from 'lucide-react';
import { TEACHER_EMAIL, TOPIC_PAPERS } from '../data/topicPapers';
import { PAST_PAPER_METADATA } from '../data/pastPapers';
import {
  buildAutoVerificationCode,
  buildEnrichedStudentDirectory,
  buildGmailWebComposeUrl,
  buildReleasedResultsCsv,
  buildReleasedResultsExcelXml,
  buildResultReleaseMailto,
  buildSubmissionsCsv,
  buildWhatsAppInviteUrl,
  buildWhatsAppNotificationUrl,
  computeMassReleaseProgressStats,
  FEEDBACK_CATEGORY_LABELS,
  filterReleasedSubmissions,
  parseRosterInviteLines,
  selectMassReleaseTargets,
  sortStudentDirectoryRows,
  sortSubmissions,
  type GradedQuestionResult,
  type MassReleaseBarStats,
  type MassReleaseBatchResult,
  type MassReleaseFailureItem,
  type MassReleaseProgress,
  type MassReleaseTarget,
  type RedoRequestEntry,
  type RosterInviteEntry,
  type RosterInviteRole,
  type SortDirection,
  type StoredFeedback,
  type StoredSubmission,
  type StudentDirectoryEntry,
  type StudentDirectorySortKey,
  type SubmissionSortKey,
  type VerificationRequestEntry,
} from '../utils/assessment';
import { LectureNotesPanel } from './LectureNotesPanel';
import { ReleaseEmailConfirmModal } from './ReleaseEmailConfirmModal';
import { MassReleaseConfirmModal } from './MassReleaseConfirmModal';
import {
  VerificationEmailConfirmModal,
  type VerificationDispatchTarget,
} from './VerificationEmailConfirmModal';

interface TeacherPortalViewProps {
  teacherEmail?: string;
  isSuperAdmin?: boolean;
  gmailConnected?: boolean;
  smtpConfigured?: boolean;
  onConnectGmail?: () => Promise<void>;
  submissions: StoredSubmission[];
  feedbackEntries?: StoredFeedback[];
  verifiedStudents?: StudentDirectoryEntry[];
  redoRequests?: RedoRequestEntry[];
  rosterInvites?: RosterInviteEntry[];
  verificationRequests?: VerificationRequestEntry[];
  onReleaseSubmission?: (params: {
    submission: StoredSubmission;
    questionResults: GradedQuestionResult[];
    earnedMarks: number;
    percentage: number;
    teacherComment: string;
    sendEmail: boolean;
  }) => Promise<{ emailSent: boolean; channel?: 'gmail' | 'smtp' | '' }>;
  onMassReleaseSubmissions?: (params: {
    targets: MassReleaseTarget[];
    sendEmail: boolean;
    onProgress?: (progress: MassReleaseProgress) => void;
  }) => Promise<MassReleaseBatchResult>;
  onSendVerificationEmails?: (params: {
    targets: VerificationDispatchTarget[];
    includeTeacherCopy: boolean;
  }) => Promise<{
    total: number;
    succeededCount: number;
    sentToRequestersCount: number;
    sentCopiesToTeacherCount: number;
    failed: Array<{ email: string; reason: string }>;
  }>;
  onResolveRedoRequest?: (
    request: RedoRequestEntry,
    decision: 'approved' | 'rejected',
    teacherNote: string
  ) => Promise<{ emailSent: boolean }>;
  onInviteMembers?: (
    entries: Array<{ role: RosterInviteRole; fullName: string; email: string; phone: string }>
  ) => Promise<Array<{ email: string; emailSent: boolean }>>;
  onDeleteInvite?: (inviteId: string) => Promise<void>;
  onReplyFeedback?: (feedbackId: string, replyText: string) => Promise<void>;
  onLinkSignInPassword?: (newPassword: string) => Promise<void>;
}

export function TeacherPortalView({
  teacherEmail = TEACHER_EMAIL,
  isSuperAdmin = true,
  gmailConnected = false,
  smtpConfigured = false,
  onConnectGmail,
  submissions,
  feedbackEntries = [],
  verifiedStudents = [],
  redoRequests = [],
  rosterInvites = [],
  verificationRequests = [],
  onReleaseSubmission,
  onMassReleaseSubmissions,
  onSendVerificationEmails,
  onResolveRedoRequest,
  onInviteMembers,
  onDeleteInvite,
  onReplyFeedback,
  onLinkSignInPassword,
}: TeacherPortalViewProps) {
  const [teacherTab, setTeacherTab] = useState<
    'inbox' | 'redo' | 'students' | 'feedback' | 'notes'
  >('inbox');
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('all');
  const [releaseFilter, setReleaseFilter] = useState<'all' | 'pending' | 'released'>('all');
  const [submissionSortKey, setSubmissionSortKey] = useState<SubmissionSortKey>('submittedAtMs');
  const [submissionSortDir, setSubmissionSortDir] = useState<SortDirection>('desc');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [studentSortKey, setStudentSortKey] =
    useState<StudentDirectorySortKey>('latestSubmissionMs');
  const [studentSortDir, setStudentSortDir] = useState<SortDirection>('desc');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Per-submission teacher analysis drafts
  const [editedScores, setEditedScores] = useState<Record<string, Record<number, number>>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [releaseStatusMap, setReleaseStatusMap] = useState<Record<string, string>>({});
  const [pendingReleaseConfirm, setPendingReleaseConfirm] = useState<{
    submission: StoredSubmission;
    questionResults: GradedQuestionResult[];
    earnedMarks: number;
    percentage: number;
    teacherComment: string;
  } | null>(null);
  const [confirmSending, setConfirmSending] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [gmailConnectNotice, setGmailConnectNotice] = useState<string | null>(null);

  // Mass release state (targeting only students who submitted/completed tests)
  const [selectedSubmissionIds, setSelectedSubmissionIds] = useState<string[]>([]);
  const [massModalOpen, setMassModalOpen] = useState(false);
  const [sharedMassNote, setSharedMassNote] = useState('');
  const [massSending, setMassSending] = useState(false);
  const [massProgress, setMassProgress] = useState<MassReleaseProgress | null>(null);
  const [massError, setMassError] = useState<string | null>(null);
  const [massNotice, setMassNotice] = useState<{
    type: 'ok' | 'err';
    text: string;
    stats: MassReleaseBarStats;
    sendEmail: boolean;
    failures: MassReleaseFailureItem[];
  } | null>(null);
  const [massToastDismissed, setMassToastDismissed] = useState(false);
  const [lastMassReleasedRecords, setLastMassReleasedRecords] = useState<StoredSubmission[]>([]);

  // Redo moderation drafts
  const [redoNoteDrafts, setRedoNoteDrafts] = useState<Record<string, string>>({});
  const [resolvingRedoId, setResolvingRedoId] = useState<string | null>(null);

  // Auto-add Student / Co-Teacher form state
  const [inviteMode, setInviteMode] = useState<'single' | 'bulk'>('single');
  const [inviteRole, setInviteRole] = useState<RosterInviteRole>('student');
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [inviting, setInviting] = useState(false);
  const [inviteNotice, setInviteNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [copiedInviteId, setCopiedInviteId] = useState<string | null>(null);

  // Optional Email Sign-In password linking state
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replySavingId, setReplySavingId] = useState<string | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);

  // Verification email dispatch state
  const [pendingVerificationTargets, setPendingVerificationTargets] = useState<
    VerificationDispatchTarget[]
  >([]);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const [verificationIncludeTeacherCopy, setVerificationIncludeTeacherCopy] = useState(true);
  const [verificationSending, setVerificationSending] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [verificationNotice, setVerificationNotice] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [quickVerifyName, setQuickVerifyName] = useState('');
  const [quickVerifyEmail, setQuickVerifyEmail] = useState('');
  const [quickVerifyRole, setQuickVerifyRole] = useState<'student' | 'teacher'>('student');

  const portalOrigin =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
      ? window.location.origin
      : 'https://ais-pre-ysoepoofkm6qj6xjrb26o4-526668850489.europe-west1.run.app';

  const openVerificationModal = (targets: VerificationDispatchTarget[]) => {
    setVerificationError(null);
    setPendingVerificationTargets(targets);
    setVerificationIncludeTeacherCopy(true);
    setVerificationModalOpen(true);
  };

  const pendingVerificationRequests = useMemo(
    () => verificationRequests.filter((v) => v.status === 'pending'),
    [verificationRequests]
  );

  const pendingSubmissionsCount = useMemo(
    () => submissions.filter((s) => !s.resultsReleased).length,
    [submissions]
  );

  const pendingRedoCount = useMemo(
    () => redoRequests.filter((r) => r.status === 'pending').length,
    [redoRequests]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((s) => {
      if (topicFilter !== 'all' && s.topicId !== topicFilter) return false;
      if (releaseFilter === 'pending' && s.resultsReleased) return false;
      if (releaseFilter === 'released' && !s.resultsReleased) return false;
      if (!q) return true;
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.studentEmail.toLowerCase().includes(q) ||
        s.studentPhone.toLowerCase().includes(q)
      );
    });
  }, [releaseFilter, searchQuery, submissions, topicFilter]);

  const sortedFiltered = useMemo(
    () => sortSubmissions(filtered, submissionSortKey, submissionSortDir),
    [filtered, submissionSortDir, submissionSortKey]
  );

  const enrichedStudents = useMemo(
    () => buildEnrichedStudentDirectory(verifiedStudents, submissions),
    [submissions, verifiedStudents]
  );

  const sortedStudents = useMemo(() => {
    const q = studentSearchQuery.trim().toLowerCase();
    const matching = q
      ? enrichedStudents.filter(
          (st) =>
            st.name.toLowerCase().includes(q) ||
            st.email.toLowerCase().includes(q) ||
            st.phone.toLowerCase().includes(q)
        )
      : enrichedStudents;
    return sortStudentDirectoryRows(matching, studentSortKey, studentSortDir);
  }, [enrichedStudents, studentSearchQuery, studentSortDir, studentSortKey]);

  const toggleStudentSort = (key: StudentDirectorySortKey) => {
    if (studentSortKey === key) {
      setStudentSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setStudentSortKey(key);
      setStudentSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const toggleSubmissionSort = (key: SubmissionSortKey) => {
    if (submissionSortKey === key) {
      setSubmissionSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSubmissionSortKey(key);
      setSubmissionSortDir(key === 'studentName' || key === 'topicCode' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (active: boolean, dir: SortDirection) => {
    if (!active) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-[#4b5853]/70 shrink-0" aria-hidden="true" />;
    }
    return dir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[#c87d28] shrink-0" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#c87d28] shrink-0" aria-hidden="true" />
    );
  };

  const pendingFiltered = useMemo(
    () => sortedFiltered.filter((s) => !s.resultsReleased),
    [sortedFiltered]
  );

  const releasedFiltered = useMemo(
    () => filterReleasedSubmissions(sortedFiltered),
    [sortedFiltered]
  );

  const activeSelectedIds = useMemo(() => {
    const visibleSet = new Set(filtered.map((s) => s.id));
    return selectedSubmissionIds.filter((id) => visibleSet.has(id));
  }, [filtered, selectedSubmissionIds]);

  const massReleasePlan = useMemo(
    () =>
      selectMassReleaseTargets({
        submissions: sortedFiltered,
        selectedIds: activeSelectedIds,
        editedScores,
        commentDrafts,
        sharedTeacherNote: sharedMassNote,
      }),
    [activeSelectedIds, commentDrafts, editedScores, sortedFiltered, sharedMassNote]
  );

  const avgScore = useMemo(() => {
    if (submissions.length === 0) return 0;
    return Math.round(
      submissions.reduce((sum, s) => sum + s.percentage, 0) / submissions.length
    );
  }, [submissions]);

  const phoneLookupByUid = useMemo(() => {
    const map = new Map<string, string>();
    for (const st of verifiedStudents) {
      if (st.phone) map.set(st.uid, st.phone);
    }
    for (const sub of submissions) {
      if (sub.studentPhone && !map.has(sub.uid)) map.set(sub.uid, sub.studentPhone);
    }
    return map;
  }, [submissions, verifiedStudents]);

  const triggerFileDownload = (content: string, mimeType: string, filename: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const csv = buildSubmissionsCsv(sortedFiltered);
    triggerFileDownload(csv, 'text/csv;charset=utf-8;', 'tdc300-student-results.csv');
  };

  const handleExportReleasedCsv = (records: readonly StoredSubmission[], filename: string) => {
    const csv = buildReleasedResultsCsv(records);
    triggerFileDownload(csv, 'text/csv;charset=utf-8;', filename);
  };

  const handleExportReleasedExcel = (
    records: readonly StoredSubmission[],
    filename: string,
    sheetTitle: string
  ) => {
    const xml = buildReleasedResultsExcelXml(records, sheetTitle);
    triggerFileDownload(xml, 'application/vnd.ms-excel;charset=utf-8;', filename);
  };

  return (
    <section
      data-testid="teacher-portal-view"
      aria-labelledby="teacher-portal-heading"
      className="space-y-6"
    >
      <div className="bg-white border border-[#dde2df] rounded-lg p-4 sm:p-8 space-y-6 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#dde2df] pb-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#c87d28] mb-1 break-all">
              {isSuperAdmin ? 'Permanent Admin · Teacher Omulando' : 'Authorized Co-Teacher'} ·{' '}
              {teacherEmail}
            </p>
            <h2
              id="teacher-portal-heading"
              className="font-display text-2xl font-bold text-[#14362b]"
            >
              Teacher &amp; Admin Control Hub
            </h2>
            <p className="text-sm text-[#4b5853]">
              Inspect student scripts, forward analyzed results with email alerts, moderate redo requests, and invite students or teachers automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {smtpConfigured ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#eef5f1] border border-[#137333]/30 text-[#137333] text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Auto Email Relay Ready</span>
              </span>
            ) : gmailConnected ? (
              <span
                data-testid="gmail-connected-badge"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#eef5f1] border border-[#137333]/30 text-[#137333] text-xs font-semibold"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Gmail Sender Ready</span>
              </span>
            ) : (
              onConnectGmail && (
                <button
                  type="button"
                  disabled={connectingGmail}
                  data-testid="connect-gmail-sender-btn"
                  onClick={async () => {
                    setGmailConnectNotice(null);
                    setConnectingGmail(true);
                    try {
                      await onConnectGmail();
                      setGmailConnectNotice(
                        `Gmail connected (${teacherEmail}). Released exam results will be emailed directly to students.`
                      );
                    } catch (err) {
                      setGmailConnectNotice(
                        err instanceof Error
                          ? err.message
                          : 'Could not connect Gmail right now. Please try again.'
                      );
                    } finally {
                      setConnectingGmail(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-3 py-2 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-60"
                >
                  <svg
                    viewBox="0 0 48 48"
                    className="w-4 h-4 shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>{connectingGmail ? 'Connecting Gmail...' : 'Connect Gmail Sender'}</span>
                </button>
              )
            )}

            {isSuperAdmin && onLinkSignInPassword && (
              <button
                type="button"
                onClick={() => {
                  setShowPasswordForm((prev) => !prev);
                  setPasswordStatus(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                <KeyRound className="w-4 h-4 shrink-0 text-[#c87d28]" aria-hidden="true" />
                <span>Email Sign-In Password</span>
              </button>
            )}

            <button
              type="button"
              disabled={releasedFiltered.length === 0}
              data-testid="export-released-excel-btn"
              onClick={() =>
                handleExportReleasedExcel(
                  releasedFiltered,
                  'tdc300-released-results.xls',
                  'Released Results'
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Export Released Excel ({releasedFiltered.length})</span>
            </button>

            <button
              type="button"
              disabled={releasedFiltered.length === 0}
              data-testid="export-released-csv-btn"
              onClick={() =>
                handleExportReleasedCsv(releasedFiltered, 'tdc300-released-results.csv')
              }
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-[#14362b] hover:bg-[#1f4e3e] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Export Released CSV ({releasedFiltered.length})</span>
            </button>

            <button
              type="button"
              disabled={filtered.length === 0}
              data-testid="export-all-csv-btn"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white hover:bg-[#f8f7f3] disabled:opacity-50 text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>All CSV ({filtered.length})</span>
            </button>
          </div>
        </div>

        {gmailConnectNotice && (
          <p
            role="status"
            className="text-xs font-medium text-[#14362b] bg-[#eef5f1] border border-[#137333]/25 rounded-md px-3.5 py-2.5"
          >
            {gmailConnectNotice}
          </p>
        )}

        {isSuperAdmin && showPasswordForm && onLinkSignInPassword && (
          <form
            onSubmit={async (e: FormEvent<HTMLFormElement>) => {
              e.preventDefault();
              setPasswordStatus(null);
              if (newPassword.length < 6) {
                setPasswordStatus({ type: 'err', text: 'Password must be at least 6 characters.' });
                return;
              }
              if (newPassword !== confirmNewPassword) {
                setPasswordStatus({ type: 'err', text: 'Passwords do not match.' });
                return;
              }
              setUpdatingPassword(true);
              try {
                await onLinkSignInPassword(newPassword);
                setNewPassword('');
                setConfirmNewPassword('');
                setPasswordStatus({
                  type: 'ok',
                  text: `Email & Password sign-in saved for ${TEACHER_EMAIL}. You can sign in directly with Google or email anytime.`,
                });
              } catch (err) {
                setPasswordStatus({
                  type: 'err',
                  text:
                    err instanceof Error
                      ? err.message
                      : 'Unable to link email sign-in password right now.',
                });
              } finally {
                setUpdatingPassword(false);
              }
            }}
            method="post"
            className="p-4 rounded-md bg-[#fcfcfa] border border-[#dde2df] space-y-3"
          >
            <input
              type="email"
              name="username"
              autoComplete="username"
              value={TEACHER_EMAIL}
              readOnly
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
            />
            <p className="text-xs font-semibold text-[#14362b]">
              Optional: Set Email &amp; Password Sign-In Credential ({TEACHER_EMAIL})
            </p>
            {passwordStatus && (
              <p
                role="status"
                className={`text-xs font-medium flex items-center gap-1.5 ${
                  passwordStatus.type === 'ok' ? 'text-[#137333]' : 'text-[#c5221f]'
                }`}
              >
                {passwordStatus.type === 'ok' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{passwordStatus.text}</span>
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label htmlFor="new-admin-pass" className="block text-xs font-semibold text-[#4b5853] mb-1">
                  New Password
                </label>
                <input
                  id="new-admin-pass"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                />
              </div>
              <div>
                <label htmlFor="confirm-admin-pass" className="block text-xs font-semibold text-[#4b5853] mb-1">
                  Confirm Password
                </label>
                <input
                  id="confirm-admin-pass"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                />
              </div>
              <button
                type="submit"
                disabled={updatingPassword}
                className="px-4 py-2 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
              >
                {updatingPassword ? 'Saving...' : 'Save Sign-In Password'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#dde2df] border border-[#dde2df] rounded-md">
          <div className="p-4">
            <p className="text-xs text-[#4b5853]">Total Submissions</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#14362b] mt-1">
              {submissions.length}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#4b5853]">Awaiting Analysis</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#c87d28] mt-1">
              {pendingSubmissionsCount}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#4b5853]">Pending Redo Requests</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#14362b] mt-1">
              {pendingRedoCount}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#4b5853]">Class Average</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#137333] mt-1">
              {submissions.length > 0 ? `${avgScore}%` : '—'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#dde2df]">
          <button
            type="button"
            data-testid="teacher-portal-tab-inbox"
            onClick={() => setTeacherTab('inbox')}
            aria-pressed={teacherTab === 'inbox'}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
              teacherTab === 'inbox'
                ? 'bg-[#14362b] text-white border-[#14362b]'
                : 'bg-white text-[#14362b] border-[#dde2df] hover:bg-[#f8f7f3]'
            }`}
          >
            <Inbox className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Student Work ({submissions.length}
              {pendingSubmissionsCount > 0 ? ` · ${pendingSubmissionsCount} pending` : ''})
            </span>
          </button>

          <button
            type="button"
            data-testid="teacher-portal-tab-redo"
            onClick={() => setTeacherTab('redo')}
            aria-pressed={teacherTab === 'redo'}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
              teacherTab === 'redo'
                ? 'bg-[#14362b] text-white border-[#14362b]'
                : 'bg-white text-[#14362b] border-[#dde2df] hover:bg-[#f8f7f3]'
            }`}
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Redo Requests ({pendingRedoCount} pending)
            </span>
          </button>

          <button
            type="button"
            data-testid="teacher-portal-tab-students"
            onClick={() => setTeacherTab('students')}
            aria-pressed={teacherTab === 'students'}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
              teacherTab === 'students'
                ? 'bg-[#14362b] text-white border-[#14362b]'
                : 'bg-white text-[#14362b] border-[#dde2df] hover:bg-[#f8f7f3]'
            }`}
          >
            <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Add Students &amp; Teachers ({verifiedStudents.length} active
              {pendingVerificationRequests.length > 0
                ? ` · ${pendingVerificationRequests.length} verify`
                : ''}
              )
            </span>
          </button>

          <button
            type="button"
            data-testid="teacher-portal-tab-feedback"
            onClick={() => setTeacherTab('feedback')}
            aria-pressed={teacherTab === 'feedback'}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
              teacherTab === 'feedback'
                ? 'bg-[#14362b] text-white border-[#14362b]'
                : 'bg-white text-[#14362b] border-[#dde2df] hover:bg-[#f8f7f3]'
            }`}
          >
            <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Feedback ({feedbackEntries.length})</span>
          </button>

          <button
            type="button"
            data-testid="teacher-portal-tab-notes"
            onClick={() => setTeacherTab('notes')}
            aria-pressed={teacherTab === 'notes'}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
              teacherTab === 'notes'
                ? 'bg-[#14362b] text-white border-[#14362b]'
                : 'bg-white text-[#14362b] border-[#dde2df] hover:bg-[#f8f7f3]'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Notes (Topics 1–9)</span>
          </button>
        </div>

        {teacherTab === 'inbox' && (
          <div className="space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-4 h-4 text-[#4b5853] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <label htmlFor="teacher-search" className="sr-only">
                  Search student submissions
                </label>
                <input
                  id="teacher-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by student name, phone, or email..."
                  className="w-full pl-9 pr-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md text-[#1c2421] focus:outline-none focus:border-[#c87d28]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by release status"
                  value={releaseFilter}
                  onChange={(e) =>
                    setReleaseFilter(e.target.value as 'all' | 'pending' | 'released')
                  }
                  className="px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md text-[#1c2421]"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending Analysis Only</option>
                  <option value="released">Released Only</option>
                </select>

                <select
                  id="teacher-topic-filter"
                  aria-label="Filter by topic"
                  value={topicFilter}
                  onChange={(e) => setTopicFilter(e.target.value)}
                  className="px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md text-[#1c2421]"
                >
                  <option value="all">All Topics &amp; Past Papers</option>
                  {TOPIC_PAPERS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code}: {t.title}
                    </option>
                  ))}
                  {Object.values(PAST_PAPER_METADATA).map((p) => (
                    <option key={p.topicId} value={p.topicId}>
                      {p.code}: {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {onMassReleaseSubmissions && filtered.length > 0 && (
              <div
                data-testid="mass-release-toolbar"
                className="p-3.5 rounded-md bg-[#eef5f1] border border-[#14362b]/20 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#14362b]">
                    {activeSelectedIds.length > 0
                      ? `${activeSelectedIds.length} test submission(s) selected`
                      : `${pendingFiltered.length} pending test-taker(s) in current view`}
                  </span>

                  {pendingFiltered.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedSubmissionIds(pendingFiltered.map((s) => s.id))}
                      className="px-2.5 py-1 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] rounded font-semibold cursor-pointer"
                    >
                      Select Pending ({pendingFiltered.length})
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedSubmissionIds(filtered.map((s) => s.id))}
                    className="px-2.5 py-1 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] rounded font-semibold cursor-pointer"
                  >
                    Select All Shown ({filtered.length})
                  </button>

                  {activeSelectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedSubmissionIds([])}
                      className="px-2.5 py-1 bg-white hover:bg-[#fce8e6] text-[#4b5853] hover:text-[#c5221f] border border-[#dde2df] rounded font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  data-testid="mass-release-btn"
                  disabled={massSending || massReleasePlan.targets.length === 0}
                  onClick={() => {
                    setMassError(null);
                    setMassNotice(null);
                    setMassProgress(null);
                    setMassToastDismissed(false);
                    setMassModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {massReleasePlan.targets.length > 0
                      ? `Mass Release Results (${massReleasePlan.targets.length})`
                      : 'No Pending Test-Takers to Release'}
                  </span>
                </button>
              </div>
            )}

            {massNotice && (
              <div
                role="status"
                data-testid="mass-release-status"
                className={`p-3.5 rounded-md text-xs font-medium space-y-2.5 border ${
                  massNotice.type === 'ok'
                    ? 'bg-[#eef5f1] border-[#137333]/30 text-[#137333]'
                    : 'bg-[#fcf6eb] border-[#c87d28]/45 text-[#14362b]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2 min-w-0">
                    {massNotice.type === 'ok' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#137333]" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#c87d28]" aria-hidden="true" />
                    )}
                    <div className="space-y-1 min-w-0">
                      <span>{massNotice.text}</span>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#137333]/25 text-[#137333] font-semibold">
                          Succeeded: {massNotice.stats.succeededCount}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border font-semibold ${
                            massNotice.stats.failedCount > 0
                              ? 'border-[#c5221f]/35 text-[#c5221f]'
                              : 'border-[#dde2df] text-[#4b5853]'
                          }`}
                        >
                          Failed: {massNotice.stats.failedCount}
                        </span>
                      </div>
                    </div>
                  </div>

                  {lastMassReleasedRecords.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-testid="export-last-mass-csv-btn"
                        onClick={() =>
                          handleExportReleasedCsv(
                            lastMassReleasedRecords,
                            'tdc300-mass-released-batch.csv'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] rounded font-semibold cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Download Batch CSV ({lastMassReleasedRecords.length})</span>
                      </button>
                      <button
                        type="button"
                        data-testid="export-last-mass-excel-btn"
                        onClick={() =>
                          handleExportReleasedExcel(
                            lastMassReleasedRecords,
                            'tdc300-mass-released-batch.xls',
                            'Mass Released Batch'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white rounded font-semibold cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Download Batch Excel ({lastMassReleasedRecords.length})</span>
                      </button>
                    </div>
                  )}
                </div>

                {massNotice.stats.total > 0 && (
                  <div
                    role="progressbar"
                    aria-label="Mass release outcome breakdown"
                    aria-valuemin={0}
                    aria-valuemax={massNotice.stats.total}
                    aria-valuenow={massNotice.stats.done}
                    className="w-full h-2 bg-white border border-[#dde2df] rounded overflow-hidden flex"
                  >
                    {massNotice.stats.succeededPercent > 0 && (
                      <div
                        className="h-full bg-[#137333] transition-all duration-300"
                        style={{ width: `${massNotice.stats.succeededPercent}%` }}
                      />
                    )}
                    {massNotice.stats.failedPercent > 0 && (
                      <div
                        className="h-full bg-[#c5221f] transition-all duration-300"
                        style={{ width: `${massNotice.stats.failedPercent}%` }}
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {teacherTab === 'notes' ? (
        <LectureNotesPanel audienceLabel="Teacher Portal" />
      ) : teacherTab === 'redo' ? (
        redoRequests.length === 0 ? (
          <div className="bg-white border border-[#dde2df] rounded-lg p-8 text-center space-y-2">
            <RotateCcw className="w-8 h-8 text-[#4b5853] mx-auto" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-[#14362b]">
              No Redo Requests Yet
            </h3>
            <p className="text-sm text-[#4b5853]">
              Because students are locked to 1 attempt per paper, any request to redo an assessment will appear here for your approval.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-[#dde2df] rounded-lg divide-y divide-[#dde2df]">
            {redoRequests.map((req) => {
              const noteDraft = redoNoteDrafts[req.id] ?? req.teacherNote ?? '';
              const studentPhone = phoneLookupByUid.get(req.uid) || '';
              const waHref = buildWhatsAppNotificationUrl(
                studentPhone,
                `Hello ${req.studentName}, Teacher Omulando has ${req.status.toUpperCase()} your redo request for ${req.topicCode} on TDC 300 Portal.`
              );

              return (
                <div key={req.id} className="p-4 sm:p-6 space-y-3 min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-semibold text-base text-[#14362b] break-words">
                        {req.studentName}{' '}
                        <span className="text-xs font-normal text-[#4b5853] break-all">
                          · {req.studentEmail}
                        </span>
                      </p>
                      <p className="text-xs text-[#4b5853]">
                        Requested Redo for{' '}
                        <strong className="text-[#c87d28]">{req.topicCode}</strong> ·{' '}
                        <span className="font-mono">
                          {new Date(req.createdAtMs).toLocaleString()}
                        </span>
                      </p>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded text-xs font-semibold ${
                        req.status === 'pending'
                          ? 'bg-[#fcf6eb] text-[#c87d28] border border-[#c87d28]/35'
                          : req.status === 'approved'
                            ? 'bg-[#e6f4ea] text-[#137333] border border-[#137333]/30'
                            : 'bg-[#fce8e6] text-[#c5221f] border border-[#c5221f]/30'
                      }`}
                    >
                      {req.status === 'pending'
                        ? 'Pending Teacher Approval'
                        : req.status === 'approved'
                          ? 'Approved (1 Attempt Unlocked)'
                          : 'Declined'}
                    </span>
                  </div>

                  <p className="text-sm text-[#1c2421] bg-[#fcfcfa] border border-[#dde2df] rounded p-3 whitespace-pre-wrap break-words">
                    <strong>Student Reason: </strong>
                    {req.reason}
                  </p>

                  {req.status === 'pending' && onResolveRedoRequest ? (
                    <div className="space-y-2.5 pt-1">
                      <label htmlFor={`redo-note-${req.id}`} className="sr-only">
                        Optional teacher note for {req.studentName}
                      </label>
                      <input
                        id={`redo-note-${req.id}`}
                        type="text"
                        maxLength={500}
                        value={noteDraft}
                        onChange={(e) =>
                          setRedoNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="Optional message to student (e.g., Approved due to connection issue)..."
                        className="w-full px-3 py-2 text-base sm:text-xs bg-white border border-[#dde2df] rounded-md"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={resolvingRedoId === req.id}
                          onClick={async () => {
                            setResolvingRedoId(req.id);
                            try {
                              await onResolveRedoRequest(req, 'approved', noteDraft.trim());
                            } finally {
                              setResolvingRedoId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#137333] hover:bg-[#0f5c28] disabled:opacity-50 text-white text-xs font-semibold rounded-md cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Approve Redo (Unlock 1 Attempt)</span>
                        </button>

                        <button
                          type="button"
                          disabled={resolvingRedoId === req.id}
                          onClick={async () => {
                            setResolvingRedoId(req.id);
                            try {
                              await onResolveRedoRequest(req, 'rejected', noteDraft.trim());
                            } finally {
                              setResolvingRedoId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#fce8e6] text-[#c5221f] border border-[#c5221f]/35 disabled:opacity-50 text-xs font-semibold rounded-md cursor-pointer"
                        >
                          <span>Decline Request</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4b5853]">
                      <span>
                        {req.teacherNote ? `Teacher Note: ${req.teacherNote}` : 'Resolved'}
                      </span>
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#eef5f1] text-[#137333] border border-[#137333]/30 rounded font-semibold hover:bg-[#e1efe7]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Notify Student via WhatsApp</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : teacherTab === 'students' ? (
        <div className="space-y-6">
          {/* Verification Emails & Pending Requests (Dual Requester + Teacher Delivery) */}
          {onSendVerificationEmails && (
            <div
              data-testid="verification-dispatch-panel"
              className="bg-white border border-[#dde2df] border-t-4 border-t-[#137333] rounded-lg p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#14362b] flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#137333] shrink-0" aria-hidden="true" />
                    <span>Verification Emails &amp; Pending Requests</span>
                  </h3>
                  <p className="text-xs text-[#4b5853] mt-0.5">
                    Send verification emails directly to the requesting student or co-teacher AND deliver a copy to your inbox ({teacherEmail}).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="send-verification-self-btn"
                    onClick={() =>
                      openVerificationModal([
                        {
                          uid: `teacher_${teacherEmail.replace(/[^a-zA-Z0-9]/g, '_')}`,
                          requesterName: isSuperAdmin ? 'Teacher Omulando' : 'Co-Teacher',
                          requesterEmail: teacherEmail,
                          requesterPhone: 'Teacher Account',
                          requesterRole: 'teacher',
                          verificationCode: buildAutoVerificationCode(teacherEmail),
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs font-semibold rounded-md cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#137333]" aria-hidden="true" />
                    <span>Send Verification to Me ({teacherEmail})</span>
                  </button>

                  {pendingVerificationRequests.length > 0 && (
                    <button
                      type="button"
                      data-testid="send-all-pending-verifications-btn"
                      onClick={() =>
                        openVerificationModal(
                          pendingVerificationRequests.map((vr) => ({
                            requestId: vr.id,
                            uid: vr.uid,
                            requesterName: vr.requesterName,
                            requesterEmail: vr.requesterEmail,
                            requesterPhone: vr.requesterPhone,
                            requesterRole: vr.requesterRole,
                            verificationCode: vr.verificationCode,
                          }))
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#137333] hover:bg-[#0f5c28] text-white text-xs font-semibold rounded-md cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Send All Pending ({pendingVerificationRequests.length})</span>
                    </button>
                  )}
                </div>
              </div>

              {verificationNotice && (
                <div
                  role={verificationNotice.type === 'ok' ? 'status' : 'alert'}
                  data-testid="verification-dispatch-notice"
                  className={`p-3 rounded text-xs font-medium flex items-start gap-2 border ${
                    verificationNotice.type === 'ok'
                      ? 'bg-[#eef5f1] border-[#137333]/30 text-[#137333]'
                      : 'bg-[#fce8e6] border-[#c5221f]/30 text-[#c5221f]'
                  }`}
                >
                  {verificationNotice.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{verificationNotice.text}</span>
                </div>
              )}

              <form
                onSubmit={(e: FormEvent<HTMLFormElement>) => {
                  e.preventDefault();
                  setVerificationNotice(null);
                  const cleanEmail = quickVerifyEmail.trim().toLowerCase();
                  const cleanName = quickVerifyName.trim() || 'TDC 300 User';
                  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
                    setVerificationNotice({
                      type: 'err',
                      text: 'Enter a valid requester email address to send verification.',
                    });
                    return;
                  }
                  openVerificationModal([
                    {
                      uid: cleanEmail.replace(/[^a-zA-Z0-9]/g, '_'),
                      requesterName: cleanName,
                      requesterEmail: cleanEmail,
                      requesterPhone: 'Not Provided',
                      requesterRole: quickVerifyRole,
                      verificationCode: buildAutoVerificationCode(cleanEmail),
                    },
                  ]);
                }}
                className="p-3.5 rounded-md bg-[#fcfcfa] border border-[#dde2df] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label
                    htmlFor="quick-verify-role"
                    className="block text-xs font-semibold text-[#14362b] mb-1"
                  >
                    Requester Role
                  </label>
                  <select
                    id="quick-verify-role"
                    value={quickVerifyRole}
                    onChange={(e) => setQuickVerifyRole(e.target.value as 'student' | 'teacher')}
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Teacher / Admin</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="quick-verify-name"
                    className="block text-xs font-semibold text-[#14362b] mb-1"
                  >
                    Requester Name
                  </label>
                  <input
                    id="quick-verify-name"
                    type="text"
                    value={quickVerifyName}
                    onChange={(e) => setQuickVerifyName(e.target.value)}
                    placeholder="e.g., Jane Wanjiku"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                  />
                </div>
                <div>
                  <label
                    htmlFor="quick-verify-email"
                    className="block text-xs font-semibold text-[#14362b] mb-1"
                  >
                    Requester Email
                  </label>
                  <input
                    id="quick-verify-email"
                    type="email"
                    required
                    value={quickVerifyEmail}
                    onChange={(e) => setQuickVerifyEmail(e.target.value)}
                    placeholder="requester@example.com"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  data-testid="send-custom-verification-btn"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Prepare &amp; Send Verification</span>
                </button>
              </form>

              {verificationRequests.length === 0 ? (
                <p className="text-xs text-[#4b5853]">
                  When you or any student clicks resend/request verification during sign-in or in the portal, requests appear here ready for 1-click dual delivery to both their inbox and {teacherEmail}.
                </p>
              ) : (
                <div className="border border-[#dde2df] rounded-md divide-y divide-[#dde2df] max-h-80 overflow-y-auto">
                  {verificationRequests.map((vr) => (
                    <div
                      key={vr.id}
                      data-testid="verification-request-row"
                      className="p-3.5 flex flex-wrap items-center justify-between gap-3 bg-white hover:bg-[#fcfcfa]"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-xs sm:text-sm text-[#14362b]">
                            {vr.requesterName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              vr.status === 'sent'
                                ? 'bg-[#e6f4ea] text-[#137333]'
                                : 'bg-[#fcf6eb] text-[#c87d28] border border-[#c87d28]/35'
                            }`}
                          >
                            {vr.status === 'sent'
                              ? `Sent (${vr.sentCopyToTeacher ? 'Requester + Teacher Copy' : 'Requester'})`
                              : 'Pending Dispatch'}
                          </span>
                          <span className="font-mono text-[11px] text-[#4b5853]">
                            {vr.verificationCode}
                          </span>
                        </div>
                        <p className="text-xs text-[#4b5853] break-all">
                          {vr.requesterEmail} · {vr.requesterRole === 'teacher' ? 'Teacher' : 'Student'} ·{' '}
                          <span className="font-mono">
                            {new Date(vr.requestedAtMs || vr.sentAtMs).toLocaleString()}
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          openVerificationModal([
                            {
                              requestId: vr.id,
                              uid: vr.uid,
                              requesterName: vr.requesterName,
                              requesterEmail: vr.requesterEmail,
                              requesterPhone: vr.requesterPhone,
                              requesterRole: vr.requesterRole,
                              verificationCode: vr.verificationCode,
                            },
                          ])
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#137333] hover:bg-[#0f5c28] text-white text-xs font-semibold rounded cursor-pointer shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {vr.status === 'sent'
                            ? 'Resend Verification'
                            : 'Send Verification (Requester + Me)'}
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Auto-Add Students & Teachers by Email + WhatsApp Number */}
          {onInviteMembers && (
            <div className="bg-white border border-[#dde2df] border-t-4 border-t-[#c87d28] rounded-lg p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#14362b]">
                    Automatically Add Students &amp; Teachers (Email &amp; WhatsApp)
                  </h3>
                  <p className="text-xs text-[#4b5853]">
                    Pre-register students or co-teachers automatically. When they sign in with their email, their account or Co-Teacher access activates immediately—and you can send them a direct Email or WhatsApp link below.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInviteMode('single')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                      inviteMode === 'single'
                        ? 'bg-[#14362b] text-white border-[#14362b]'
                        : 'bg-white text-[#14362b] border-[#dde2df]'
                    }`}
                  >
                    Single Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setInviteMode('bulk')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                      inviteMode === 'bulk'
                        ? 'bg-[#14362b] text-white border-[#14362b]'
                        : 'bg-white text-[#14362b] border-[#dde2df]'
                    }`}
                  >
                    Bulk Add List
                  </button>
                </div>
              </div>

              {inviteNotice && (
                <div
                  role={inviteNotice.type === 'ok' ? 'status' : 'alert'}
                  className={`p-3 rounded text-xs font-medium flex items-start gap-2 border ${
                    inviteNotice.type === 'ok'
                      ? 'bg-[#eef5f1] border-[#137333]/30 text-[#137333]'
                      : 'bg-[#fce8e6] border-[#c5221f]/30 text-[#c5221f]'
                  }`}
                >
                  {inviteNotice.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{inviteNotice.text}</span>
                </div>
              )}

              {inviteMode === 'single' ? (
                <form
                  onSubmit={async (e: FormEvent<HTMLFormElement>) => {
                    e.preventDefault();
                    setInviteNotice(null);
                    const cleanName = inviteName.trim();
                    const cleanEmail = inviteEmail.trim().toLowerCase();
                    const cleanPhone = invitePhone.trim();
                    if (
                      cleanName.length < 2 ||
                      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
                      cleanPhone.replace(/\D/g, '').length < 7
                    ) {
                      setInviteNotice({
                        type: 'err',
                        text: 'Please provide Full Name, valid Email, and WhatsApp phone number.',
                      });
                      return;
                    }
                    setInviting(true);
                    try {
                      const results = await onInviteMembers([
                        {
                          role: isSuperAdmin ? inviteRole : 'student',
                          fullName: cleanName,
                          email: cleanEmail,
                          phone: cleanPhone,
                        },
                      ]);
                      const emailDelivered = results[0]?.emailSent;
                      setInviteName('');
                      setInviteEmail('');
                      setInvitePhone('');
                      setInviteNotice({
                        type: 'ok',
                        text: emailDelivered
                          ? `${cleanName} (${cleanEmail}) added and emailed automatically! Click "Send on WhatsApp" below to message their WhatsApp number too.`
                          : `${cleanName} (${cleanEmail}) added automatically! Use "Send on WhatsApp" or "Copy Link" below to invite them directly.`,
                      });
                    } catch (err) {
                      setInviteNotice({
                        type: 'err',
                        text: err instanceof Error ? err.message : 'Unable to add member.',
                      });
                    } finally {
                      setInviting(false);
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
                >
                  <div>
                    <label htmlFor="invite-role" className="block text-xs font-semibold text-[#14362b] mb-1">
                      Role
                    </label>
                    <select
                      id="invite-role"
                      value={isSuperAdmin ? inviteRole : 'student'}
                      disabled={!isSuperAdmin}
                      onChange={(e) => setInviteRole(e.target.value as RosterInviteRole)}
                      className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                    >
                      <option value="student">Student</option>
                      {isSuperAdmin && <option value="teacher">Teacher (Co-Teacher)</option>}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="invite-name" className="block text-xs font-semibold text-[#14362b] mb-1">
                      Full Name
                    </label>
                    <input
                      id="invite-name"
                      type="text"
                      required
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                      placeholder="Jane Wanjiku"
                      className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                    />
                  </div>

                  <div>
                    <label htmlFor="invite-email" className="block text-xs font-semibold text-[#14362b] mb-1">
                      Email Address
                    </label>
                    <input
                      id="invite-email"
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                    />
                  </div>

                  <div>
                    <label htmlFor="invite-phone" className="block text-xs font-semibold text-[#14362b] mb-1">
                      WhatsApp Phone
                    </label>
                    <input
                      id="invite-phone"
                      type="tel"
                      required
                      value={invitePhone}
                      onChange={(e) => setInvitePhone(e.target.value)}
                      placeholder="0712 345 678"
                      className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={inviting}
                    data-testid="add-roster-member-btn"
                    className="px-4 py-2 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                  >
                    {inviting ? 'Adding...' : 'Add & Generate Invite'}
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={async (e: FormEvent<HTMLFormElement>) => {
                    e.preventDefault();
                    setInviteNotice(null);
                    const parsed = parseRosterInviteLines(
                      bulkText,
                      isSuperAdmin ? inviteRole : 'student'
                    );
                    if (parsed.errors.length > 0 && parsed.entries.length === 0) {
                      setInviteNotice({ type: 'err', text: parsed.errors[0] });
                      return;
                    }
                    if (parsed.entries.length === 0) {
                      setInviteNotice({
                        type: 'err',
                        text: 'Paste at least one line: Full Name, Email, WhatsApp Phone',
                      });
                      return;
                    }
                    setInviting(true);
                    try {
                      await onInviteMembers(parsed.entries);
                      setBulkText('');
                      setInviteNotice({
                        type: 'ok',
                        text: `Added ${parsed.entries.length} ${
                          inviteRole === 'teacher' ? 'teacher' : 'student'
                        }(s) automatically!${
                          parsed.errors.length > 0 ? ` (${parsed.errors.length} lines skipped)` : ''
                        }`,
                      });
                    } finally {
                      setInviting(false);
                    }
                  }}
                  className="space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <label htmlFor="bulk-role" className="text-xs font-semibold text-[#14362b]">
                      Bulk Role:
                    </label>
                    <select
                      id="bulk-role"
                      value={isSuperAdmin ? inviteRole : 'student'}
                      disabled={!isSuperAdmin}
                      onChange={(e) => setInviteRole(e.target.value as RosterInviteRole)}
                      className="px-3 py-1.5 text-xs bg-white border border-[#dde2df] rounded-md"
                    >
                      <option value="student">Students</option>
                      {isSuperAdmin && <option value="teacher">Teachers (Co-Teachers)</option>}
                    </select>
                  </div>
                  <textarea
                    rows={4}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={`One person per line:\nJane Wanjiku, jane@example.com, 0712345678\nJohn Kamau, john@example.com, +254722111222`}
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs font-mono bg-white border border-[#dde2df] rounded-md"
                  />
                  <button
                    type="submit"
                    disabled={inviting}
                    className="px-4 py-2 bg-[#14362b] hover:bg-[#1f4e3e] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                  >
                    {inviting ? 'Processing List...' : 'Auto-Add All Listed Members'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Added Roster Invites (Email + WhatsApp) */}
          <div className="bg-white border border-[#dde2df] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#dde2df] flex items-center justify-between gap-2">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#14362b]">
                Added Roster Invitations ({rosterInvites.length})
              </h3>
              <span className="text-xs text-[#4b5853]">Auto-activates when they sign in</span>
            </div>

            {rosterInvites.length === 0 ? (
              <p className="p-6 text-sm text-[#4b5853]">
                No students or teachers invited manually yet. Use the form above to add any email and WhatsApp number.
              </p>
            ) : (
              <div className="divide-y divide-[#dde2df]">
                {rosterInvites.map((inv) => {
                  const waHref = buildWhatsAppInviteUrl({
                    phone: inv.phone,
                    fullName: inv.fullName,
                    email: inv.email,
                    role: inv.role,
                    portalOrigin,
                  });
                  const portalLink = `${portalOrigin}/?portal=${inv.role}`;

                  return (
                    <div
                      key={inv.id}
                      className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm sm:text-base text-[#14362b]">
                            {inv.fullName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              inv.role === 'teacher'
                                ? 'bg-[#14362b] text-white'
                                : 'bg-[#fcf6eb] text-[#c87d28] border border-[#c87d28]/35'
                            }`}
                          >
                            {inv.role === 'teacher' ? 'Co-Teacher' : 'Student'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              inv.status === 'joined'
                                ? 'bg-[#e6f4ea] text-[#137333]'
                                : 'bg-[#f3f4f2] text-[#4b5853]'
                            }`}
                          >
                            {inv.status === 'joined' ? 'Joined' : 'Invited'}
                          </span>
                        </div>
                        <p className="text-xs text-[#4b5853] break-all">
                          {inv.email} · WhatsApp: <strong className="font-mono">{inv.phone}</strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {onSendVerificationEmails && (
                          <button
                            type="button"
                            onClick={() =>
                              openVerificationModal([
                                {
                                  uid: `inv_${inv.id}`,
                                  requesterName: inv.fullName,
                                  requesterEmail: inv.email,
                                  requesterPhone: inv.phone,
                                  requesterRole: inv.role,
                                  verificationCode: `INV-${inv.id.slice(-6).toUpperCase()}`,
                                },
                              ])
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#eef5f1] text-[#14362b] border border-[#137333]/35 text-xs font-semibold rounded cursor-pointer"
                          >
                            <Mail className="w-3.5 h-3.5 text-[#137333]" aria-hidden="true" />
                            <span>Email Verification</span>
                          </button>
                        )}
                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#137333] hover:bg-[#0f5c28] text-white text-xs font-semibold rounded"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Send on WhatsApp</span>
                          </a>
                        )}
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard
                                ?.writeText(portalLink)
                                .then(() => {
                                  setCopiedInviteId(inv.id);
                                  window.setTimeout(() => setCopiedInviteId(null), 2000);
                                })
                                .catch(() => undefined);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#dde2df] text-[#14362b] text-xs font-semibold rounded hover:bg-[#f8f7f3] cursor-pointer"
                          >
                            {copiedInviteId === inv.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#137333]" aria-hidden="true" />
                                <span>Copied Link</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Copy Link</span>
                              </>
                            )}
                          </button>
                        )}
                        {onDeleteInvite && (isSuperAdmin || inv.role === 'student') && (
                          <button
                            type="button"
                            onClick={() => void onDeleteInvite(inv.id)}
                            aria-label={`Remove invite for ${inv.fullName}`}
                            className="p-1.5 text-[#4b5853] hover:text-[#c5221f] border border-[#dde2df] rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Registered Active Student Accounts */}
          <div
            data-testid="student-directory-section"
            className="bg-white border border-[#dde2df] rounded-lg overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#dde2df] flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#14362b] flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#137333]" aria-hidden="true" />
                <span>Signed-In Student Directory ({sortedStudents.length})</span>
              </h3>

              {verifiedStudents.length > 0 && (
                <div className="relative w-full sm:w-64">
                  <Search
                    className="w-3.5 h-3.5 text-[#4b5853] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <label htmlFor="student-directory-search" className="sr-only">
                    Filter student directory
                  </label>
                  <input
                    id="student-directory-search"
                    type="search"
                    value={studentSearchQuery}
                    onChange={(e) => setStudentSearchQuery(e.target.value)}
                    placeholder="Filter students..."
                    className="w-full pl-8 pr-3 py-1.5 text-base sm:text-xs bg-white border border-[#dde2df] rounded-md text-[#1c2421] focus:outline-none focus:border-[#c87d28]"
                  />
                </div>
              )}
            </div>

            {verifiedStudents.length === 0 ? (
              <p className="p-6 text-sm text-[#4b5853]">
                Students who sign in with Google or Email are auto-verified and listed here immediately.
              </p>
            ) : sortedStudents.length === 0 ? (
              <p className="p-6 text-sm text-[#4b5853]">
                No students match "{studentSearchQuery}".
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table
                  data-testid="student-directory-table"
                  className="w-full text-left border-collapse"
                >
                  <thead>
                    <tr className="bg-[#f8f7f3] border-b border-[#dde2df] text-xs font-semibold text-[#14362b]">
                      <th
                        scope="col"
                        aria-sort={
                          studentSortKey === 'name'
                            ? studentSortDir === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : 'none'
                        }
                        className="px-4 sm:px-5 py-3"
                      >
                        <button
                          type="button"
                          data-testid="sort-students-name"
                          onClick={() => toggleStudentSort('name')}
                          className="inline-flex items-center gap-1.5 hover:text-[#c87d28] transition-colors cursor-pointer"
                        >
                          <span>Student Name</span>
                          {renderSortIcon(studentSortKey === 'name', studentSortDir)}
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={
                          studentSortKey === 'latestSubmissionMs'
                            ? studentSortDir === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : 'none'
                        }
                        className="px-4 py-3 whitespace-nowrap"
                      >
                        <button
                          type="button"
                          data-testid="sort-students-latest"
                          onClick={() => toggleStudentSort('latestSubmissionMs')}
                          className="inline-flex items-center gap-1.5 hover:text-[#c87d28] transition-colors cursor-pointer"
                        >
                          <span>Latest Submission</span>
                          {renderSortIcon(
                            studentSortKey === 'latestSubmissionMs',
                            studentSortDir
                          )}
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={
                          studentSortKey === 'completedTopics'
                            ? studentSortDir === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : 'none'
                        }
                        className="px-4 py-3 whitespace-nowrap"
                      >
                        <button
                          type="button"
                          data-testid="sort-students-completed"
                          onClick={() => toggleStudentSort('completedTopics')}
                          className="inline-flex items-center gap-1.5 hover:text-[#c87d28] transition-colors cursor-pointer"
                        >
                          <span>Completed Topics</span>
                          {renderSortIcon(
                            studentSortKey === 'completedTopics',
                            studentSortDir
                          )}
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={
                          studentSortKey === 'updatedAtMs'
                            ? studentSortDir === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : 'none'
                        }
                        className="px-4 sm:px-5 py-3 whitespace-nowrap"
                      >
                        <button
                          type="button"
                          data-testid="sort-students-updated"
                          onClick={() => toggleStudentSort('updatedAtMs')}
                          className="inline-flex items-center gap-1.5 hover:text-[#c87d28] transition-colors cursor-pointer"
                        >
                          <span>Verification &amp; Redos</span>
                          {renderSortIcon(studentSortKey === 'updatedAtMs', studentSortDir)}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#dde2df]">
                    {sortedStudents.map((st) => {
                      const progressPct = Math.min(
                        100,
                        Math.round((st.completedCount / TOPIC_PAPERS.length) * 100)
                      );
                      return (
                        <tr
                          key={st.uid}
                          data-testid="student-directory-row"
                          className="hover:bg-[#fcfcfa] transition-colors align-top"
                        >
                          <td className="px-4 sm:px-5 py-3.5 min-w-[210px]">
                            <p className="font-semibold text-sm text-[#14362b] break-words">
                              {st.name}
                            </p>
                            <p className="text-xs text-[#4b5853] break-all">
                              {st.email} · {st.phone}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                            {st.latestSubmissionMs ? (
                              <div className="space-y-0.5">
                                <p className="font-mono tabular-nums font-semibold text-[#14362b]">
                                  {new Date(st.latestSubmissionMs).toLocaleDateString()}{' '}
                                  <span className="font-normal text-[#4b5853]">
                                    {new Date(st.latestSubmissionMs).toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </p>
                                <p className="text-[11px] text-[#4b5853]">
                                  {st.submissionCount} paper{st.submissionCount === 1 ? '' : 's'} submitted
                                </p>
                              </div>
                            ) : (
                              <span className="text-[#4b5853]">No submissions yet</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                            <div className="space-y-1 min-w-[110px]">
                              <p className="font-mono tabular-nums font-bold text-[#14362b]">
                                {st.completedCount}/{TOPIC_PAPERS.length} topics
                              </p>
                              <div className="w-24 h-1.5 bg-[#eef5f1] rounded overflow-hidden">
                                <div
                                  className="h-full bg-[#137333]"
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-5 py-3.5 text-xs space-y-1.5">
                            <p className="text-[#4b5853]">
                              Pass:{' '}
                              <strong className="font-mono text-[#137333]">
                                {st.verificationCode || 'AUTO-VERIFIED'}
                              </strong>
                            </p>
                            <p className="text-[11px] text-[#4b5853]">
                              {st.approvedRedoTopicIds.length > 0
                                ? `${st.approvedRedoTopicIds.length} redo unlocked`
                                : '1-attempt active'}
                            </p>
                            {onSendVerificationEmails && st.email && (
                              <button
                                type="button"
                                onClick={() =>
                                  openVerificationModal([
                                    {
                                      uid: st.uid,
                                      requesterName: st.name,
                                      requesterEmail: st.email,
                                      requesterPhone: st.phone,
                                      requesterRole: 'student',
                                      verificationCode:
                                        st.verificationCode || buildAutoVerificationCode(st.uid),
                                    },
                                  ])
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-[#eef5f1] text-[#14362b] border border-[#dde2df] text-[11px] font-semibold rounded cursor-pointer"
                              >
                                <Mail className="w-3 h-3 text-[#137333]" aria-hidden="true" />
                                <span>Email Verification</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : teacherTab === 'feedback' ? (
        feedbackEntries.length === 0 ? (
          <div className="bg-white border border-[#dde2df] rounded-lg p-8 text-center space-y-2">
            <MessageSquareText className="w-8 h-8 text-[#4b5853] mx-auto" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-[#14362b]">
              No Student Feedback Yet
            </h3>
            <p className="text-sm text-[#4b5853]">
              Feedback shared by students in their Feedback tab will appear automatically here.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-[#dde2df] rounded-lg divide-y divide-[#dde2df]">
            {feedbackEntries.map((fb) => {
              const draft = replyDrafts[fb.id] ?? fb.teacherReply ?? '';
              return (
                <div key={fb.id} className="p-4 sm:p-6 space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-semibold text-sm text-[#14362b] break-words">
                        {fb.studentName}{' '}
                        <span className="text-xs font-normal text-[#4b5853] break-all">
                          · {fb.studentEmail}
                        </span>
                      </p>
                      <p className="text-xs text-[#c87d28] font-semibold">
                        {FEEDBACK_CATEGORY_LABELS[fb.category] ?? fb.category}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-0.5 text-[#c87d28]">
                        {Array.from({ length: fb.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="w-3.5 h-3.5 fill-[#c87d28] text-[#c87d28]"
                            aria-hidden="true"
                          />
                        ))}
                      </span>
                      <span className="font-mono text-[#4b5853]">
                        {new Date(fb.createdAtMs).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-[#1c2421] leading-relaxed whitespace-pre-wrap break-words bg-[#fcfcfa] p-3 rounded border border-[#dde2df]">
                    {fb.message}
                  </p>

                  {onReplyFeedback && (
                    <form
                      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
                        e.preventDefault();
                        const clean = draft.trim();
                        if (!clean) return;
                        setReplySavingId(fb.id);
                        try {
                          await onReplyFeedback(fb.id, clean);
                        } finally {
                          setReplySavingId(null);
                        }
                      }}
                      className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center"
                    >
                      <label htmlFor={`reply-${fb.id}`} className="sr-only">
                        Reply to {fb.studentName}
                      </label>
                      <input
                        id={`reply-${fb.id}`}
                        type="text"
                        maxLength={1000}
                        value={draft}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [fb.id]: e.target.value }))
                        }
                        placeholder="Write a reply back to this student..."
                        className="flex-1 px-3 py-2 text-base sm:text-xs bg-white border border-[#dde2df] rounded-md"
                      />
                      <button
                        type="submit"
                        disabled={replySavingId === fb.id || !draft.trim()}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#14362b] hover:bg-[#1f4e3e] disabled:opacity-50 text-white text-xs font-semibold rounded-md cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {replySavingId === fb.id
                            ? 'Saving...'
                            : fb.teacherReply
                              ? 'Update Reply'
                              : 'Send Reply'}
                        </span>
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : sortedFiltered.length === 0 ? (
        <div className="bg-white border border-[#dde2df] rounded-lg p-8 text-center space-y-2">
          <Inbox className="w-8 h-8 text-[#4b5853] mx-auto" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold text-[#14362b]">
            No Matching Student Submissions
          </h3>
          <p className="text-sm text-[#4b5853]">
            Student topic and past-paper scripts arrive here automatically for your analysis before results are released.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#dde2df] rounded-lg divide-y divide-[#dde2df] overflow-hidden">
          <div
            data-testid="submissions-sort-bar"
            className="px-4 sm:px-6 py-2.5 bg-[#f8f7f3] flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#14362b]"
          >
            <div className="flex flex-wrap items-center gap-3 sm:gap-5">
              <button
                type="button"
                data-testid="sort-submissions-name"
                onClick={() => toggleSubmissionSort('studentName')}
                className="inline-flex items-center gap-1 hover:text-[#c87d28] transition-colors cursor-pointer"
              >
                <span>Student Name</span>
                {renderSortIcon(submissionSortKey === 'studentName', submissionSortDir)}
              </button>
              <button
                type="button"
                data-testid="sort-submissions-topic"
                onClick={() => toggleSubmissionSort('topicCode')}
                className="inline-flex items-center gap-1 hover:text-[#c87d28] transition-colors cursor-pointer"
              >
                <span>Topic</span>
                {renderSortIcon(submissionSortKey === 'topicCode', submissionSortDir)}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:gap-5">
              <button
                type="button"
                data-testid="sort-submissions-score"
                onClick={() => toggleSubmissionSort('percentage')}
                className="inline-flex items-center gap-1 hover:text-[#c87d28] transition-colors cursor-pointer"
              >
                <span>Score (%)</span>
                {renderSortIcon(submissionSortKey === 'percentage', submissionSortDir)}
              </button>
              <button
                type="button"
                data-testid="sort-submissions-date"
                onClick={() => toggleSubmissionSort('submittedAtMs')}
                className="inline-flex items-center gap-1 hover:text-[#c87d28] transition-colors cursor-pointer"
              >
                <span>Submitted Date</span>
                {renderSortIcon(submissionSortKey === 'submittedAtMs', submissionSortDir)}
              </button>
            </div>
          </div>

          {sortedFiltered.map((sub) => {
            const isExpanded = expandedId === sub.id;
            const topicMeta = TOPIC_PAPERS.find((t) => t.id === sub.topicId);
            const subEdits = editedScores[sub.id] ?? {};
            const updatedQuestionResults = sub.questionResults.map((qr) => {
              const override = subEdits[qr.questionIndex];
              const earnedMarks =
                typeof override === 'number' && Number.isFinite(override)
                  ? Math.max(0, Math.min(qr.maxMarks, Math.round(override)))
                  : qr.earnedMarks;
              return {
                ...qr,
                earnedMarks,
                passed: earnedMarks >= Math.ceil(qr.maxMarks * 0.5),
              };
            });
            const computedEarned = updatedQuestionResults.reduce(
              (sum, qr) => sum + qr.earnedMarks,
              0
            );
            const computedPct =
              sub.totalMarks > 0
                ? Math.min(100, Math.round((computedEarned / sub.totalMarks) * 100))
                : sub.percentage;
            const commentText = commentDrafts[sub.id] ?? sub.teacherComment ?? '';
            const releaseNotice = releaseStatusMap[sub.id];
            const waReleaseUrl = buildWhatsAppNotificationUrl(
              sub.studentPhone,
              `Hello ${sub.studentName}, Teacher Omulando has analyzed and forwarded your ${sub.topicCode} results (${computedEarned}/${sub.totalMarks}, ${computedPct}%) to your TDC 300 Student Portal: ${portalOrigin}/?portal=student`
            );

            return (
              <div key={sub.id} className="p-4 sm:p-6 space-y-3 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    {onMassReleaseSubmissions && (
                      <input
                        type="checkbox"
                        checked={activeSelectedIds.includes(sub.id)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setSelectedSubmissionIds((prev) =>
                            checked
                              ? Array.from(new Set([...prev, sub.id]))
                              : prev.filter((id) => id !== sub.id)
                          );
                        }}
                        aria-label={`Select submission for ${sub.studentName} (${sub.topicCode})`}
                        className="mt-1 h-4 w-4 accent-[#14362b] rounded border-[#dde2df] cursor-pointer shrink-0"
                      />
                    )}
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-base text-[#14362b] break-words">
                          {sub.studentName}{' '}
                          <span className="text-xs font-normal text-[#4b5853] break-all">
                            · {sub.studentPhone} · {sub.studentEmail}
                          </span>
                        </p>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          sub.resultsReleased
                            ? 'bg-[#e6f4ea] text-[#137333]'
                            : 'bg-[#fcf6eb] text-[#c87d28] border border-[#c87d28]/35'
                        }`}
                      >
                        {sub.resultsReleased ? 'Released to Student' : 'Pending Teacher Analysis'}
                      </span>
                      {sub.resultsReleased && (
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            sub.resultEmailSent
                              ? 'bg-[#eef5f1] text-[#137333] border border-[#137333]/25'
                              : 'bg-[#fcfcfa] text-[#4b5853] border border-[#dde2df]'
                          }`}
                        >
                          {sub.resultEmailSent
                            ? `Emailed${
                                sub.resultEmailChannel === 'gmail'
                                  ? ' via Gmail'
                                  : sub.resultEmailChannel === 'smtp'
                                    ? ' via Mail Relay'
                                    : ''
                              }`
                            : 'Email Pending'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#4b5853]">
                      <strong className="text-[#c87d28]">{sub.topicCode}</strong>: {sub.topicTitle}{' '}
                      ·{' '}
                      <span className="font-mono tabular-nums">
                        {new Date(sub.submittedAtMs).toLocaleString()}
                      </span>
                    </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-mono tabular-nums text-lg font-bold text-[#14362b]">
                        {computedEarned}/{sub.totalMarks} ({computedPct}%)
                      </p>
                      <p className="text-xs font-mono tabular-nums text-[#4b5853]">
                        Violations: {sub.violationCount}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : sub.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#14362b] border border-[#dde2df] rounded-md hover:bg-[#f8f7f3] cursor-pointer"
                    >
                      <span>{isExpanded ? 'Hide Work' : 'Inspect & Release'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="pt-4 border-t border-[#dde2df] space-y-4">
                    <div className="space-y-3">
                      {updatedQuestionResults.map((qr) => {
                        const promptText =
                          qr.questionText ||
                          topicMeta?.questions[qr.questionIndex]?.question ||
                          `Question ${qr.questionIndex + 1}`;

                        return (
                          <div
                            key={qr.questionIndex}
                            className="p-3.5 bg-[#fcfcfa] border border-[#dde2df] rounded-md space-y-2 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-[#14362b]">
                                Q{qr.questionIndex + 1}: {promptText}
                              </span>

                              <div className="flex items-center gap-2 shrink-0">
                                <label
                                  htmlFor={`grade-${sub.id}-${qr.questionIndex}`}
                                  className="text-[11px] text-[#4b5853] font-semibold"
                                >
                                  Marks:
                                </label>
                                <input
                                  id={`grade-${sub.id}-${qr.questionIndex}`}
                                  type="number"
                                  min={0}
                                  max={qr.maxMarks}
                                  value={qr.earnedMarks}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setEditedScores((prev) => ({
                                      ...prev,
                                      [sub.id]: {
                                        ...(prev[sub.id] ?? {}),
                                        [qr.questionIndex]: Number.isFinite(val) ? val : 0,
                                      },
                                    }));
                                  }}
                                  className="w-16 px-2 py-1 text-xs font-mono bg-white border border-[#dde2df] rounded text-center"
                                />
                                <span className="font-mono text-[#4b5853]">/ {qr.maxMarks}</span>
                              </div>
                            </div>

                            <div className="p-2.5 bg-white border border-[#dde2df] rounded text-[#1c2421] whitespace-pre-wrap break-words">
                              <strong className="text-[#14362b]">Student’s Exact Answer: </strong>
                              {qr.studentAnswer || 'Recorded prior to detailed script capture.'}
                            </div>

                            <p className="text-[#4b5853]">
                              <strong className="text-[#14362b]">Marking Scheme: </strong>
                              {qr.modelAnswer}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {onReleaseSubmission && (
                      <div className="p-4 rounded-md bg-[#eef5f1] border border-[#14362b]/20 space-y-3">
                        <div>
                          <label
                            htmlFor={`teacher-comment-${sub.id}`}
                            className="block text-xs font-semibold text-[#14362b] mb-1"
                          >
                            Teacher Analysis Note (Sent to Student Portal &amp; Email)
                          </label>
                          <textarea
                            id={`teacher-comment-${sub.id}`}
                            rows={2}
                            maxLength={1000}
                            value={commentText}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({ ...prev, [sub.id]: e.target.value }))
                            }
                            placeholder="Write personalized feedback, areas to improve, or commendation..."
                            className="w-full px-3 py-2 text-base sm:text-xs bg-white border border-[#dde2df] rounded-md"
                          />
                        </div>

                        {releaseNotice && (
                          <p role="status" className="text-xs font-semibold text-[#137333]">
                            {releaseNotice}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={confirmSending}
                            data-testid={`release-results-btn-${sub.id}`}
                            onClick={() => {
                              setConfirmError(null);
                              setPendingReleaseConfirm({
                                submission: sub,
                                questionResults: updatedQuestionResults,
                                earnedMarks: computedEarned,
                                percentage: computedPct,
                                teacherComment: commentText.trim(),
                              });
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {sub.resultsReleased && !sub.resultEmailSent
                                ? 'Send Result Email & Update'
                                : sub.resultsReleased
                                  ? 'Update & Re-Email Results'
                                  : 'Analyze, Release & Email Student'}
                            </span>
                          </button>

                          <a
                            href={buildGmailWebComposeUrl(
                              {
                                ...sub,
                                earnedMarks: computedEarned,
                                percentage: computedPct,
                                teacherComment: commentText.trim(),
                                questionResults: updatedQuestionResults,
                                resultsReleased: true,
                              },
                              portalOrigin
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs font-semibold rounded-md"
                          >
                            <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Gmail Web</span>
                          </a>

                          <a
                            href={buildResultReleaseMailto(
                              {
                                ...sub,
                                earnedMarks: computedEarned,
                                percentage: computedPct,
                                teacherComment: commentText.trim(),
                                resultsReleased: true,
                              },
                              portalOrigin
                            )}
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs font-semibold rounded-md"
                          >
                            <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Mail App</span>
                          </a>

                          {waReleaseUrl && (
                            <a
                              href={waReleaseUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#eef5f1] text-[#137333] border border-[#137333]/30 text-xs font-semibold rounded-md"
                            >
                              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>WhatsApp Alert</span>
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {isSuperAdmin && (
        <div className="bg-white border border-[#dde2df] rounded-lg p-5 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#14362b]">
                Firebase Console Email/Password &amp; Domain Setup
              </h3>
              <p className="text-xs text-[#4b5853]">
                Enable Email/Password sign-in and password-reset emails in your Firebase project (
                <span className="font-mono">elated-axiom-0drm3</span>).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://console.firebase.google.com/project/elated-axiom-0drm3/authentication/providers"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-xs font-semibold rounded-md transition-colors"
              >
                <span>Open Auth Providers</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://console.firebase.google.com/project/elated-axiom-0drm3/authentication/settings"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs font-semibold rounded-md transition-colors"
              >
                <span>Authorized Domains</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="p-3 rounded bg-[#fcfcfa] border border-[#dde2df] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4b5853]">
            <span className="break-all">
              Shared Portal Domain:{' '}
              <strong className="font-mono text-[#14362b]">
                ais-pre-ysoepoofkm6qj6xjrb26o4-526668850489.europe-west1.run.app
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard
                  ?.writeText('ais-pre-ysoepoofkm6qj6xjrb26o4-526668850489.europe-west1.run.app')
                  .then(() => {
                    setCopiedDomain(true);
                    window.setTimeout(() => setCopiedDomain(false), 2000);
                  })
                  .catch(() => undefined);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#dde2df] rounded text-[#14362b] font-semibold hover:bg-[#f8f7f3] cursor-pointer"
            >
              {copiedDomain ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#137333]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Domain</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
      <ReleaseEmailConfirmModal
        open={pendingReleaseConfirm !== null}
        submission={pendingReleaseConfirm?.submission ?? null}
        questionResults={pendingReleaseConfirm?.questionResults ?? []}
        earnedMarks={pendingReleaseConfirm?.earnedMarks ?? 0}
        percentage={pendingReleaseConfirm?.percentage ?? 0}
        teacherComment={pendingReleaseConfirm?.teacherComment ?? ''}
        teacherEmail={teacherEmail}
        gmailConnected={gmailConnected}
        smtpConfigured={smtpConfigured}
        sending={confirmSending}
        errorMessage={confirmError}
        portalOrigin={portalOrigin}
        onCancel={() => {
          if (confirmSending) return;
          setPendingReleaseConfirm(null);
          setConfirmError(null);
        }}
        onReleasePortalOnly={async () => {
          if (!pendingReleaseConfirm || !onReleaseSubmission) return;
          setConfirmError(null);
          setConfirmSending(true);
          try {
            const target = pendingReleaseConfirm;
            await onReleaseSubmission({
              ...target,
              sendEmail: false,
            });
            setReleaseStatusMap((prev) => ({
              ...prev,
              [target.submission.id]: `Analyzed results released in ${target.submission.studentName}'s Student Portal. You can click "Send Result Email & Update" or "Gmail Web" anytime to email ${target.submission.studentEmail}.`,
            }));
            setPendingReleaseConfirm(null);
          } catch (err) {
            setConfirmError(
              err instanceof Error
                ? err.message
                : 'Unable to release results right now. Please try again.'
            );
          } finally {
            setConfirmSending(false);
          }
        }}
        onConfirmReleaseAndEmail={async () => {
          if (!pendingReleaseConfirm || !onReleaseSubmission) return;
          setConfirmError(null);
          setConfirmSending(true);
          try {
            const target = pendingReleaseConfirm;
            const res = await onReleaseSubmission({
              ...target,
              sendEmail: true,
            });
            setReleaseStatusMap((prev) => ({
              ...prev,
              [target.submission.id]: res.emailSent
                ? `Analyzed results released to ${target.submission.studentName}'s portal and emailed directly to ${target.submission.studentEmail}${res.channel === 'gmail' ? ' via Gmail' : ''}.`
                : `Analyzed results released in ${target.submission.studentName}'s Student Portal.`,
            }));
            setPendingReleaseConfirm(null);
          } catch (err) {
            setConfirmError(
              err instanceof Error
                ? err.message
                : 'Could not send result email via Gmail. Please try again or use Open Pre-Filled Draft in Gmail below.'
            );
          } finally {
            setConfirmSending(false);
          }
        }}
      />

      <MassReleaseConfirmModal
        open={massModalOpen}
        plan={massReleasePlan}
        sharedTeacherNote={sharedMassNote}
        onChangeSharedTeacherNote={setSharedMassNote}
        teacherEmail={teacherEmail}
        gmailConnected={gmailConnected}
        smtpConfigured={smtpConfigured}
        sending={massSending}
        progress={massProgress}
        errorMessage={massError}
        onCancel={() => {
          if (massSending) return;
          setMassModalOpen(false);
          setMassError(null);
        }}
        onConfirmMassReleasePortalOnly={async () => {
          if (!onMassReleaseSubmissions || massReleasePlan.targets.length === 0) return;
          setMassError(null);
          setMassToastDismissed(false);
          setMassSending(true);
          const batchSnapshot = massReleasePlan.targets;
          setMassProgress({
            done: 0,
            total: batchSnapshot.length,
            releasedCount: 0,
            emailedCount: 0,
            succeededCount: 0,
            failedCount: 0,
            sendEmail: false,
            currentStudentName: batchSnapshot[0]?.submission.studentName,
            failures: [],
          });
          try {
            const res = await onMassReleaseSubmissions({
              targets: batchSnapshot,
              sendEmail: false,
              onProgress: (prog) => setMassProgress(prog),
            });
            const nowMs = Date.now();
            setLastMassReleasedRecords(
              batchSnapshot.map((t) => ({
                ...t.submission,
                earnedMarks: t.earnedMarks,
                percentage: t.percentage,
                teacherComment: t.teacherComment,
                questionResults: t.questionResults,
                resultsReleased: true,
                analyzedAtMs: nowMs,
              }))
            );
            const finalStats = computeMassReleaseProgressStats({
              done: res.total,
              total: res.total,
              succeededCount: res.succeededCount,
              failedCount: res.failedCount,
            });
            setMassNotice({
              type: res.failedCount > 0 ? 'err' : 'ok',
              text: `Mass released ${res.releasedCount} student result(s) to their Student Portals.`,
              stats: finalStats,
              sendEmail: false,
              failures: res.failedEmails,
            });
            setSelectedSubmissionIds([]);
            setMassModalOpen(false);
          } catch (err) {
            setMassError(
              err instanceof Error
                ? err.message
                : 'Unable to complete mass release right now. Please try again.'
            );
          } finally {
            setMassSending(false);
          }
        }}
        onConfirmMassReleaseAndEmail={async () => {
          if (!onMassReleaseSubmissions || massReleasePlan.targets.length === 0) return;
          setMassError(null);
          setMassToastDismissed(false);
          setMassSending(true);
          const batchSnapshot = massReleasePlan.targets;
          setMassProgress({
            done: 0,
            total: batchSnapshot.length,
            releasedCount: 0,
            emailedCount: 0,
            succeededCount: 0,
            failedCount: 0,
            sendEmail: true,
            currentStudentName: batchSnapshot[0]?.submission.studentName,
            failures: [],
          });
          try {
            const res = await onMassReleaseSubmissions({
              targets: batchSnapshot,
              sendEmail: true,
              onProgress: (prog) => setMassProgress(prog),
            });
            const nowMs = Date.now();
            const failedKeys = new Set(
              res.failedEmails.map(
                (f) => `${f.studentEmail.toLowerCase()}::${f.topicCode}`
              )
            );
            setLastMassReleasedRecords(
              batchSnapshot.map((t) => {
                const emailDidFail = failedKeys.has(
                  `${t.submission.studentEmail.toLowerCase()}::${t.submission.topicCode}`
                );
                return {
                  ...t.submission,
                  earnedMarks: t.earnedMarks,
                  percentage: t.percentage,
                  teacherComment: t.teacherComment,
                  questionResults: t.questionResults,
                  resultsReleased: true,
                  analyzedAtMs: nowMs,
                  resultEmailSent: !emailDidFail,
                  resultEmailSentAtMs: !emailDidFail ? nowMs : t.submission.resultEmailSentAtMs,
                  resultEmailChannel: !emailDidFail
                    ? smtpConfigured
                      ? 'smtp'
                      : 'gmail'
                    : t.submission.resultEmailChannel,
                };
              })
            );
            const finalStats = computeMassReleaseProgressStats({
              done: res.total,
              total: res.total,
              succeededCount: res.succeededCount,
              failedCount: res.failedCount,
            });
            if (res.failedCount > 0 || res.failedEmails.length > 0) {
              setMassNotice({
                type: 'err',
                text: `Released ${res.releasedCount} result(s) to Student Portals and emailed ${res.emailedCount}. ${res.failedEmails.length} email(s) failed (${res.failedEmails
                  .slice(0, 3)
                  .map((f) => `${f.studentName}: ${f.reason}`)
                  .join('; ')}).`,
                stats: finalStats,
                sendEmail: true,
                failures: res.failedEmails,
              });
            } else {
              setMassNotice({
                type: 'ok',
                text: `Mass released ${res.releasedCount} student result(s) to Student Portals and emailed all ${res.emailedCount} students directly.`,
                stats: finalStats,
                sendEmail: true,
                failures: [],
              });
            }
            setSelectedSubmissionIds([]);
            setMassModalOpen(false);
          } catch (err) {
            setMassError(
              err instanceof Error
                ? err.message
                : 'Unable to send mass result emails right now. Please try again.'
            );
          } finally {
            setMassSending(false);
          }
        }}
      />

      <VerificationEmailConfirmModal
        open={verificationModalOpen}
        targets={pendingVerificationTargets}
        teacherEmail={teacherEmail}
        includeTeacherCopy={verificationIncludeTeacherCopy}
        onToggleIncludeTeacherCopy={setVerificationIncludeTeacherCopy}
        gmailConnected={gmailConnected}
        smtpConfigured={smtpConfigured}
        sending={verificationSending}
        errorMessage={verificationError}
        portalOrigin={portalOrigin}
        onCancel={() => {
          if (verificationSending) return;
          setVerificationModalOpen(false);
          setVerificationError(null);
        }}
        onConfirmSend={async () => {
          if (!onSendVerificationEmails || pendingVerificationTargets.length === 0) return;
          setVerificationError(null);
          setVerificationSending(true);
          try {
            const res = await onSendVerificationEmails({
              targets: pendingVerificationTargets,
              includeTeacherCopy: verificationIncludeTeacherCopy,
            });
            if (res.failed.length > 0 && res.succeededCount === 0) {
              setVerificationError(
                res.failed[0]?.reason || 'Could not send verification email right now.'
              );
              return;
            }
            const copyPart =
              res.sentCopiesToTeacherCount > 0
                ? ` and delivered ${res.sentCopiesToTeacherCount} verification copy/copies to ${teacherEmail}`
                : '';
            const failPart =
              res.failed.length > 0
                ? ` (${res.failed.length} failed: ${res.failed[0].reason})`
                : '';
            setVerificationNotice({
              type: res.failed.length > 0 ? 'err' : 'ok',
              text: `Sent verification email to ${res.sentToRequestersCount} requester(s)${copyPart}.${failPart}`,
            });
            setQuickVerifyName('');
            setQuickVerifyEmail('');
            setVerificationModalOpen(false);
          } catch (err) {
            setVerificationError(
              err instanceof Error
                ? err.message
                : 'Unable to send verification email right now. Please try again.'
            );
          } finally {
            setVerificationSending(false);
          }
        }}
      />

      {!massToastDismissed &&
        ((massSending && massProgress) || (!massSending && massNotice)) &&
        (() => {
          const activeStats =
            massSending && massProgress
              ? computeMassReleaseProgressStats(massProgress)
              : massNotice!.stats;
          const activeFailures =
            massSending && massProgress
              ? massProgress.failures
              : massNotice?.failures ?? [];
          const hasFailures = activeStats.failedCount > 0;

          return (
            <aside
              role="status"
              aria-live="polite"
              data-testid="mass-release-toast"
              className={`${
                massModalOpen
                  ? 'hidden xl:block fixed top-4 right-4 z-[60]'
                  : 'fixed bottom-4 right-4 z-[60]'
              } w-72 sm:w-80 bg-white text-[#1c2421] rounded-lg border shadow-lg p-3.5 space-y-2.5 no-print print:hidden ${
                hasFailures
                  ? 'border-[#c5221f]/40 border-l-4 border-l-[#c5221f]'
                  : 'border-[#dde2df] border-l-4 border-l-[#137333]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {hasFailures ? (
                    <AlertCircle className="w-4 h-4 text-[#c5221f] shrink-0" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[#137333] shrink-0" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#14362b] truncate">
                      {massSending
                        ? `Releasing Results (${activeStats.done}/${activeStats.total})`
                        : hasFailures
                          ? 'Mass Release Finished with Failures'
                          : 'Mass Release Complete'}
                    </p>
                    <p className="text-[11px] text-[#4b5853] truncate">
                      {massSending && massProgress?.currentStudentName
                        ? `Current: ${massProgress.currentStudentName}`
                        : massNotice?.sendEmail
                          ? 'Portal unlock & email delivery'
                          : 'Student Portal release'}
                    </p>
                  </div>
                </div>

                {!massSending && (
                  <button
                    type="button"
                    data-testid="dismiss-mass-toast-btn"
                    onClick={() => setMassToastDismissed(true)}
                    aria-label="Dismiss mass release notification"
                    className="p-0.5 text-[#4b5853] hover:text-[#14362b] rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div
                role="progressbar"
                aria-label="Mass release batch progress"
                aria-valuemin={0}
                aria-valuemax={activeStats.total}
                aria-valuenow={activeStats.done}
                className="w-full h-2.5 bg-[#f8f7f3] border border-[#dde2df] rounded overflow-hidden flex"
              >
                {activeStats.succeededPercent > 0 && (
                  <div
                    className="h-full bg-[#137333] transition-all duration-300"
                    style={{ width: `${activeStats.succeededPercent}%` }}
                  />
                )}
                {activeStats.failedPercent > 0 && (
                  <div
                    className="h-full bg-[#c5221f] transition-all duration-300"
                    style={{ width: `${activeStats.failedPercent}%` }}
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="px-2.5 py-1.5 rounded bg-[#eef5f1] border border-[#137333]/25 flex items-center justify-between">
                  <span className="font-semibold text-[#137333]">Succeeded</span>
                  <span
                    data-testid="mass-toast-succeeded"
                    className="font-mono tabular-nums font-bold text-[#137333]"
                  >
                    {activeStats.succeededCount}
                  </span>
                </div>
                <div
                  className={`px-2.5 py-1.5 rounded border flex items-center justify-between ${
                    hasFailures
                      ? 'bg-[#fce8e6] border-[#c5221f]/30 text-[#c5221f]'
                      : 'bg-[#fcfcfa] border-[#dde2df] text-[#4b5853]'
                  }`}
                >
                  <span className="font-semibold">Failed</span>
                  <span
                    data-testid="mass-toast-failed"
                    className="font-mono tabular-nums font-bold"
                  >
                    {activeStats.failedCount}
                  </span>
                </div>
              </div>

              {activeFailures.length > 0 && (
                <ul className="space-y-0.5 text-[11px] text-[#c5221f] border-t border-[#dde2df] pt-1.5">
                  {activeFailures.slice(0, 2).map((f, idx) => (
                    <li key={`${f.studentEmail}-${f.topicCode}-${idx}`} className="truncate">
                      • {f.studentName}: {f.reason}
                    </li>
                  ))}
                  {activeFailures.length > 2 && (
                    <li className="font-semibold">
                      +{activeFailures.length - 2} more failed
                    </li>
                  )}
                </ul>
              )}
            </aside>
          );
        })()}
    </section>
  );
}
