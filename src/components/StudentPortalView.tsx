import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  FileCheck2,
  BookOpen,
  ShieldCheck,
  MessageSquarePlus,
  Pencil,
  KeyRound,
  AlertCircle,
  Clock,
  RotateCcw,
  Mail,
} from 'lucide-react';
import { TEACHER_EMAIL, TOPIC_PAPERS } from '../data/topicPapers';
import {
  FIREBASE_AUTH_PROVIDERS_URL,
  buildAutoVerificationCode,
  buildCourseCoverageAnalytics,
  canStudentViewSubmissionResults,
  type RedoRequestEntry,
  type StoredSubmission,
} from '../utils/assessment';
import { CoverageTrackingGraph } from './CoverageTrackingGraph';
import { LectureNotesPanel } from './LectureNotesPanel';

interface StudentPortalViewProps {
  studentUid?: string;
  studentName: string;
  studentPhone?: string;
  studentEmail: string;
  verificationCode?: string;
  autoVerified?: boolean;
  verifiedThrough?: string;
  isTeacher?: boolean;
  submissions: StoredSubmission[];
  completedTopicIds: string[];
  approvedRedoTopicIds?: string[];
  redoRequests?: RedoRequestEntry[];
  onGoToAssessment: (topicId?: string) => void;
  onOpenPastPapers?: () => void;
  onOpenFeedback?: () => void;
  onRequestRedo?: (topicId: string, topicCode: string, reason: string) => Promise<void>;
  onUpdateContact?: (name: string, phone: string) => Promise<void>;
  onSendPasswordResetEmail?: (email: string) => Promise<{ ok: boolean; message: string }>;
  onRequestVerificationEmail?: (options?: {
    requesterName?: string;
    requesterPhone?: string;
    requesterRole?: 'student' | 'teacher';
    includeTeacherCopy?: boolean;
    triggerFirebaseEmail?: boolean;
  }) => Promise<{ ok: boolean; message: string }>;
  emailPasswordEnabled?: boolean;
}

export function StudentPortalView({
  studentUid = '',
  studentName,
  studentPhone = '',
  studentEmail,
  verificationCode,
  autoVerified = true,
  verifiedThrough = TEACHER_EMAIL,
  isTeacher = false,
  submissions,
  completedTopicIds,
  approvedRedoTopicIds = [],
  redoRequests = [],
  onGoToAssessment,
  onOpenPastPapers,
  onOpenFeedback,
  onRequestRedo,
  onUpdateContact,
  onSendPasswordResetEmail,
  onRequestVerificationEmail,
  emailPasswordEnabled = true,
}: StudentPortalViewProps) {
  const [subView, setSubView] = useState<'results' | 'notes'>('results');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState(studentName);
  const [editPhone, setEditPhone] = useState(studentPhone);
  const [savingContact, setSavingContact] = useState(false);
  const [contactNotice, setContactNotice] = useState<string | null>(null);
  const [showResetBox, setShowResetBox] = useState(false);
  const [resetTargetEmail, setResetTargetEmail] = useState(studentEmail);
  const [resetSending, setResetSending] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sendingVerificationEmail, setSendingVerificationEmail] = useState(false);
  const [verificationFeedback, setVerificationFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [redoOpenSubId, setRedoOpenSubId] = useState<string | null>(null);
  const [redoReasonDrafts, setRedoReasonDrafts] = useState<Record<string, string>>({});
  const [redoSubmittingId, setRedoSubmittingId] = useState<string | null>(null);
  const [redoFeedbackMsg, setRedoFeedbackMsg] = useState<string | null>(null);

  const effectivePassCode =
    verificationCode || (studentUid ? buildAutoVerificationCode(studentUid) : 'OML-VERIFIED');

  const releasedSubmissions = submissions.filter(
    (s) => isTeacher || canStudentViewSubmissionResults(s)
  );
  const avgPercent =
    releasedSubmissions.length > 0
      ? Math.round(
          releasedSubmissions.reduce((sum, s) => sum + s.percentage, 0) /
            releasedSubmissions.length
        )
      : 0;

  const nextPendingTopic =
    TOPIC_PAPERS.find((t) => !completedTopicIds.includes(t.id)) ?? TOPIC_PAPERS[0];

  const coverageAnalytics = buildCourseCoverageAnalytics(
    TOPIC_PAPERS,
    completedTopicIds,
    submissions,
    undefined,
    null,
    { hideUnreleasedScores: !isTeacher }
  );

  return (
    <section
      data-testid="student-portal-view"
      aria-labelledby="student-portal-heading"
      className="space-y-6"
    >
      <div className="bg-white border border-[#dde2df] rounded-lg p-4 sm:p-8 space-y-6 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#dde2df] pb-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#c87d28] mb-1">
              Student Results Portal · Teacher-Analyzed Records
            </p>
            <h2
              id="student-portal-heading"
              className="font-display text-2xl font-bold text-[#14362b] break-words"
            >
              {studentName}
            </h2>
            <p className="text-sm text-[#4b5853] break-all">{studentEmail}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenPastPapers && (
              <button
                type="button"
                onClick={onOpenPastPapers}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4 shrink-0 text-[#14362b]" aria-hidden="true" />
                <span>Past Papers</span>
              </button>
            )}

            {onOpenFeedback && (
              <button
                type="button"
                onClick={onOpenFeedback}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4 shrink-0 text-[#c87d28]" aria-hidden="true" />
                <span>Share Feedback</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onGoToAssessment(nextPendingTopic.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#c87d28] hover:bg-[#a8651b] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <span>
                {completedTopicIds.length < TOPIC_PAPERS.length
                  ? `Continue to ${nextPendingTopic.code}`
                  : 'Return to Assessment Papers'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {autoVerified && (
          <div className="p-3.5 rounded-md bg-[#eef5f1] border border-[#137333]/25 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2 text-xs text-[#14362b]">
              <ShieldCheck className="w-4 h-4 text-[#137333] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <span>
                <strong>Account Auto-Verified</strong> through Teacher Omulando ({verifiedThrough}) · Pass{' '}
                <strong className="font-mono">{effectivePassCode}</strong> · Active immediately without manual waiting.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {onUpdateContact && (
                <button
                  type="button"
                  onClick={() => {
                    setEditName(studentName);
                    setEditPhone(studentPhone);
                    setContactNotice(null);
                    setEditingProfile((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#14362b] underline hover:text-[#c87d28] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{editingProfile ? 'Close Edit' : 'Edit Name / Phone'}</span>
                </button>
              )}

              {onSendPasswordResetEmail && (
                <button
                  type="button"
                  data-testid="student-portal-reset-pw-btn"
                  onClick={() => {
                    setResetTargetEmail(studentEmail);
                    setResetFeedback(null);
                    setShowResetBox((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#c87d28] underline hover:text-[#14362b] cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{showResetBox ? 'Close Password Reset' : 'Reset Password by Email'}</span>
                </button>
              )}

              {onRequestVerificationEmail && (
                <button
                  type="button"
                  disabled={sendingVerificationEmail}
                  data-testid="student-portal-request-verification-btn"
                  onClick={async () => {
                    setSendingVerificationEmail(true);
                    setVerificationFeedback(null);
                    try {
                      const res = await onRequestVerificationEmail({
                        requesterName: studentName,
                        requesterPhone: studentPhone,
                        requesterRole: isTeacher ? 'teacher' : 'student',
                        includeTeacherCopy: true,
                        triggerFirebaseEmail: true,
                      });
                      setVerificationFeedback(res);
                    } finally {
                      setSendingVerificationEmail(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#137333] underline hover:text-[#14362b] disabled:opacity-60 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {sendingVerificationEmail
                      ? 'Sending Verification...'
                      : 'Send Verification Email (Me & Teacher)'}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {verificationFeedback && (
          <div
            role={verificationFeedback.ok ? 'status' : 'alert'}
            data-testid="student-verification-feedback"
            className={`p-3.5 rounded-md text-xs font-medium flex items-start gap-2 border ${
              verificationFeedback.ok
                ? 'bg-[#eef5f1] border-[#137333]/30 text-[#137333]'
                : 'bg-[#fce8e6] border-[#c5221f]/30 text-[#c5221f]'
            }`}
          >
            {verificationFeedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{verificationFeedback.message}</span>
          </div>
        )}

        {showResetBox && onSendPasswordResetEmail && (
          <form
            data-testid="student-portal-reset-form"
            onSubmit={async (e: FormEvent<HTMLFormElement>) => {
              e.preventDefault();
              setResetSending(true);
              setResetFeedback(null);
              try {
                const res = await onSendPasswordResetEmail(resetTargetEmail);
                setResetFeedback(res);
              } finally {
                setResetSending(false);
              }
            }}
            className="p-4 rounded-md bg-[#fcfcfa] border border-[#c87d28]/35 space-y-3"
          >
            <p className="text-xs font-semibold text-[#14362b]">
              Send Password Reset Email Anytime
            </p>
            <p className="text-xs text-[#4b5853]">
              Request a password reset email anytime. Open only the <strong>newest email</strong> once within 1 hour (requesting another link cancels earlier emails).
            </p>
            {!emailPasswordEnabled && (
              <p className="p-3 rounded bg-[#fcf6eb] border border-[#c87d28]/45 text-xs text-[#1c2421]">
                Email/Password sign-in is currently OFF in Firebase Console, which causes new reset links to say &ldquo;expired or already used&rdquo;. Enable it under{' '}
                <a
                  href={FIREBASE_AUTH_PROVIDERS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#14362b] underline"
                >
                  Firebase Authentication → Providers
                </a>
                .
              </p>
            )}
            {resetFeedback && (
              <div
                role={resetFeedback.ok ? 'status' : 'alert'}
                className={`p-3 rounded text-xs font-medium flex items-start gap-2 border ${
                  resetFeedback.ok
                    ? 'bg-[#eef5f1] border-[#137333]/30 text-[#137333]'
                    : 'bg-[#fce8e6] border-[#c5221f]/30 text-[#c5221f]'
                }`}
              >
                {resetFeedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{resetFeedback.message}</span>
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="portal-reset-email"
                  className="block text-xs font-semibold text-[#14362b] mb-1"
                >
                  Email Address for Reset Link
                </label>
                <input
                  id="portal-reset-email"
                  type="email"
                  required
                  value={resetTargetEmail}
                  onChange={(e) => setResetTargetEmail(e.target.value)}
                  className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                />
              </div>
              <button
                type="submit"
                disabled={resetSending}
                className="px-4 py-2 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer whitespace-nowrap"
              >
                {resetSending ? 'Sending...' : 'Send Reset Email'}
              </button>
            </div>
          </form>
        )}

        {editingProfile && onUpdateContact && (
          <form
            onSubmit={async (e: FormEvent<HTMLFormElement>) => {
              e.preventDefault();
              const cleanName = editName.trim();
              const cleanPhone = editPhone.trim();
              if (cleanName.length < 2 || cleanPhone.replace(/\D/g, '').length < 7) {
                setContactNotice('Please enter your full name and a valid phone number (7+ digits).');
                return;
              }
              setSavingContact(true);
              setContactNotice(null);
              try {
                await onUpdateContact(cleanName, cleanPhone);
                setEditingProfile(false);
              } catch (err) {
                setContactNotice(
                  err instanceof Error ? err.message : 'Unable to update contact details.'
                );
              } finally {
                setSavingContact(false);
              }
            }}
            className="p-4 rounded-md bg-[#fcfcfa] border border-[#dde2df] space-y-3"
          >
            {contactNotice && (
              <p role="alert" className="text-xs font-medium text-[#c5221f]">
                {contactNotice}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label htmlFor="profile-edit-name" className="block text-xs font-semibold text-[#14362b] mb-1">
                  Full Name
                </label>
                <input
                  id="profile-edit-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                />
              </div>
              <div>
                <label htmlFor="profile-edit-phone" className="block text-xs font-semibold text-[#14362b] mb-1">
                  WhatsApp / Phone Number
                </label>
                <input
                  id="profile-edit-phone"
                  type="tel"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="e.g., 0712 345 678"
                  className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                />
              </div>
              <button
                type="submit"
                disabled={savingContact}
                className="px-4 py-2 bg-[#14362b] hover:bg-[#1f4e3e] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
              >
                {savingContact ? 'Saving...' : 'Save Contact Details'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#dde2df] border border-[#dde2df] rounded-md">
          <div className="p-4">
            <p className="text-xs text-[#4b5853]">Topics Submitted</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#14362b] mt-1">
              {completedTopicIds.length} / {TOPIC_PAPERS.length}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#4b5853]">Released Results</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#14362b] mt-1">
              {releasedSubmissions.length} / {submissions.length}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#4b5853]">Released Average Score</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#c87d28] mt-1">
              {releasedSubmissions.length > 0 ? `${avgPercent}%` : 'Pending'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#dde2df]">
          <button
            type="button"
            data-testid="student-portal-tab-results"
            onClick={() => setSubView('results')}
            aria-pressed={subView === 'results'}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
              subView === 'results'
                ? 'bg-[#14362b] text-white border-[#14362b]'
                : 'bg-white text-[#14362b] border-[#dde2df] hover:bg-[#f8f7f3]'
            }`}
          >
            <FileCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Submissions &amp; Released Results ({submissions.length})</span>
          </button>

          <button
            type="button"
            data-testid="student-portal-tab-notes"
            onClick={() => setSubView('notes')}
            aria-pressed={subView === 'notes'}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
              subView === 'notes'
                ? 'bg-[#14362b] text-white border-[#14362b]'
                : 'bg-white text-[#14362b] border-[#dde2df] hover:bg-[#f8f7f3]'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Lecture Notes (Topics 1–9)</span>
          </button>
        </div>
      </div>

      {subView === 'notes' ? (
        <LectureNotesPanel
          audienceLabel={isTeacher ? 'Teacher Portal' : 'Student Portal'}
          studentUid={studentUid}
          isTeacher={isTeacher}
          completedTopicIds={completedTopicIds}
          submittedTopicIds={submissions.map((s) => s.topicId)}
          approvedRedoTopicIds={approvedRedoTopicIds}
          submissions={submissions}
          onAttemptTopicQuestions={(topicId) => onGoToAssessment(topicId)}
          onOpenStudentPortal={() => setSubView('results')}
        />
      ) : (
        <div className="space-y-6">
          <CoverageTrackingGraph analytics={coverageAnalytics} />

          {redoFeedbackMsg && (
            <div
              role="status"
              className="p-3.5 rounded-md bg-[#eef5f1] border border-[#137333]/30 text-xs font-semibold text-[#137333] flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{redoFeedbackMsg}</span>
            </div>
          )}

          {submissions.length === 0 ? (
            <div className="bg-white border border-[#dde2df] rounded-lg p-8 text-center space-y-3">
              <FileCheck2 className="w-8 h-8 text-[#4b5853] mx-auto" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-[#14362b]">
                No Submitted Topics Yet
              </h3>
              <p className="text-sm text-[#4b5853] max-w-md mx-auto">
                Complete and submit Topic 1 to send your script to Teacher Omulando and unlock Topic 2.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {submissions.map((sub) => {
                const isReleased = isTeacher || canStudentViewSubmissionResults(sub);
                const isExpanded = expandedId === sub.id;
                const topicMeta = TOPIC_PAPERS.find((t) => t.id === sub.topicId);
                const isPastPaper = sub.topicId.startsWith('past_');
                const redoApproved = approvedRedoTopicIds.includes(sub.topicId);
                const pendingRedo = redoRequests.find(
                  (r) => r.topicId === sub.topicId && r.status === 'pending'
                );
                const declinedRedo = redoRequests.find(
                  (r) => r.topicId === sub.topicId && r.status === 'rejected'
                );

                return (
                  <article
                    key={sub.id}
                    className="bg-white border border-[#dde2df] rounded-lg overflow-hidden"
                  >
                    <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div
                          className={`flex items-center gap-2 text-xs font-semibold ${
                            isReleased ? 'text-[#137333]' : 'text-[#c87d28]'
                          }`}
                        >
                          {isReleased ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          ) : (
                            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {sub.topicCode} ·{' '}
                            {isReleased
                              ? 'Analyzed & Forwarded by Teacher'
                              : 'Submitted · Awaiting Teacher Analysis'}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#14362b]">
                          {sub.topicTitle}
                        </h3>
                        <p className="text-xs text-[#4b5853] font-mono tabular-nums">
                          Submitted {new Date(sub.submittedAtMs).toLocaleString()}
                          {isReleased && sub.analyzedAtMs > 0
                            ? ` · Released ${new Date(sub.analyzedAtMs).toLocaleString()}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {isReleased ? (
                          <>
                            <div className="text-right">
                              <p className="font-mono tabular-nums text-xl font-bold text-[#14362b]">
                                {sub.earnedMarks} / {sub.totalMarks}
                              </p>
                              <p className="font-mono tabular-nums text-xs font-semibold text-[#c87d28]">
                                {sub.percentage}%
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : sub.id)}
                              aria-expanded={isExpanded}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#14362b] border border-[#dde2df] rounded-md hover:bg-[#f8f7f3] cursor-pointer"
                            >
                              <span>{isExpanded ? 'Hide Breakdown' : 'View Feedback & Answers'}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="w-4 h-4" aria-hidden="true" />
                              )}
                            </button>
                          </>
                        ) : (
                          <span className="px-3 py-1.5 rounded bg-[#fcf6eb] border border-[#c87d28]/35 text-xs font-semibold text-[#c87d28]">
                            Marks Withheld Pending Review
                          </span>
                        )}
                      </div>
                    </div>

                    {isReleased && sub.teacherComment && (
                      <div className="mx-5 sm:mx-6 mb-4 p-3.5 rounded-md bg-[#eef5f1] border border-[#137333]/25 text-xs sm:text-sm text-[#14362b]">
                        <strong>Teacher Analysis Note: </strong>
                        {sub.teacherComment}
                      </div>
                    )}

                    {/* Single Attempt & Redo Request Controls */}
                    {!isTeacher && (
                      <div className="px-5 sm:px-6 pb-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#dde2df]/70 pt-3 bg-[#fcfcfa]">
                        <div className="text-xs text-[#4b5853]">
                          {redoApproved ? (
                            <span className="font-semibold text-[#137333]">
                              Redo Approved: You have 1 unlocked attempt for {sub.topicCode}.
                            </span>
                          ) : pendingRedo ? (
                            <span className="font-semibold text-[#c87d28]">
                              Redo request submitted ({new Date(pendingRedo.createdAtMs).toLocaleDateString()}) — Awaiting Teacher decision.
                            </span>
                          ) : declinedRedo ? (
                            <span className="text-[#c5221f]">
                              Previous redo request declined
                              {declinedRedo.teacherNote ? `: ${declinedRedo.teacherNote}` : '.'}
                            </span>
                          ) : (
                            <span>Single attempt completed and locked.</span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {redoApproved ? (
                            <button
                              type="button"
                              onClick={() =>
                                isPastPaper
                                  ? onOpenPastPapers?.()
                                  : onGoToAssessment(sub.topicId)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#c87d28] hover:bg-[#a8651b] text-white text-xs font-semibold rounded-md cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Start Approved Redo</span>
                            </button>
                          ) : (
                            !pendingRedo &&
                            onRequestRedo && (
                              <button
                                type="button"
                                onClick={() =>
                                  setRedoOpenSubId((prev) => (prev === sub.id ? null : sub.id))
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs font-semibold rounded-md cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5 text-[#c87d28]" aria-hidden="true" />
                                <span>Request Redo Approval</span>
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    {redoOpenSubId === sub.id && onRequestRedo && (
                      <form
                        onSubmit={async (e: FormEvent<HTMLFormElement>) => {
                          e.preventDefault();
                          const reason = (redoReasonDrafts[sub.id] ?? '').trim();
                          if (reason.length < 5) return;
                          setRedoSubmittingId(sub.id);
                          try {
                            await onRequestRedo(sub.topicId, sub.topicCode, reason);
                            setRedoOpenSubId(null);
                            setRedoReasonDrafts((prev) => ({ ...prev, [sub.id]: '' }));
                            setRedoFeedbackMsg(
                              `Redo request for ${sub.topicCode} sent to Teacher Omulando.`
                            );
                          } finally {
                            setRedoSubmittingId(null);
                          }
                        }}
                        className="px-5 sm:px-6 pb-5 pt-2 bg-[#fcfcfa] border-t border-[#dde2df]/60 space-y-2.5"
                      >
                        <label
                          htmlFor={`redo-reason-${sub.id}`}
                          className="block text-xs font-semibold text-[#14362b]"
                        >
                          Explain to Teacher Omulando why you need a redo attempt for {sub.topicCode}:
                        </label>
                        <textarea
                          id={`redo-reason-${sub.id}`}
                          rows={2}
                          minLength={5}
                          maxLength={500}
                          required
                          value={redoReasonDrafts[sub.id] ?? ''}
                          onChange={(e) =>
                            setRedoReasonDrafts((prev) => ({
                              ...prev,
                              [sub.id]: e.target.value,
                            }))
                          }
                          placeholder="e.g., Network cut off before finishing my written questions..."
                          className="w-full px-3 py-2 text-base sm:text-xs bg-white border border-[#dde2df] rounded-md"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            disabled={
                              redoSubmittingId === sub.id ||
                              (redoReasonDrafts[sub.id] ?? '').trim().length < 5
                            }
                            className="px-3.5 py-1.5 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-50 text-white text-xs font-semibold rounded-md cursor-pointer"
                          >
                            {redoSubmittingId === sub.id ? 'Sending...' : 'Send Redo Request'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRedoOpenSubId(null)}
                            className="px-3 py-1.5 bg-white text-[#4b5853] border border-[#dde2df] text-xs font-semibold rounded-md cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}

                    {isReleased && isExpanded && (
                      <div className="border-t border-[#dde2df] bg-[#fcfcfa] p-5 sm:p-6 space-y-3">
                        {sub.questionResults.map((qr) => (
                          <div
                            key={qr.questionIndex}
                            className="py-3 border-b last:border-b-0 border-[#dde2df] space-y-1.5 text-sm"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                              <span className="text-[#14362b]">
                                Question {qr.questionIndex + 1}
                                {qr.questionText
                                  ? `: ${qr.questionText}`
                                  : topicMeta?.questions[qr.questionIndex]
                                    ? `: ${topicMeta.questions[qr.questionIndex].question}`
                                    : ''}
                              </span>
                              <span
                                className={`font-mono tabular-nums shrink-0 ${
                                  qr.passed ? 'text-[#137333]' : 'text-[#c5221f]'
                                }`}
                              >
                                {qr.earnedMarks}/{qr.maxMarks} · {qr.passed ? 'PASS' : 'FAIL'}
                              </span>
                            </div>
                            {qr.studentAnswer && (
                              <p className="text-xs text-[#1c2421] bg-white border border-[#dde2df] rounded p-2 whitespace-pre-wrap break-words">
                                <strong className="text-[#4b5853]">Your Submitted Answer: </strong>
                                {qr.studentAnswer}
                              </p>
                            )}
                            <p className="text-xs text-[#4b5853] leading-relaxed">
                              <strong className="text-[#1c2421]">Model Answer: </strong>
                              {qr.modelAnswer}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
