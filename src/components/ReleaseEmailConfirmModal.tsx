import { AlertCircle, CheckCircle2, ExternalLink, Mail, Send, X } from 'lucide-react';
import {
  buildGmailWebComposeUrl,
  buildResultReleaseEmailContent,
  type GradedQuestionResult,
  type StoredSubmission,
} from '../utils/assessment';

interface ReleaseEmailConfirmModalProps {
  open: boolean;
  submission: StoredSubmission | null;
  questionResults: GradedQuestionResult[];
  earnedMarks: number;
  percentage: number;
  teacherComment: string;
  teacherEmail: string;
  gmailConnected: boolean;
  smtpConfigured: boolean;
  sending: boolean;
  errorMessage: string | null;
  portalOrigin: string;
  onConfirmReleaseAndEmail: () => void;
  onReleasePortalOnly: () => void;
  onCancel: () => void;
}

export function ReleaseEmailConfirmModal({
  open,
  submission,
  questionResults,
  earnedMarks,
  percentage,
  teacherComment,
  teacherEmail,
  gmailConnected,
  smtpConfigured,
  sending,
  errorMessage,
  portalOrigin,
  onConfirmReleaseAndEmail,
  onReleasePortalOnly,
  onCancel,
}: ReleaseEmailConfirmModalProps) {
  if (!open || !submission) return null;

  const preview = buildResultReleaseEmailContent({
    studentName: submission.studentName,
    studentEmail: submission.studentEmail,
    topicCode: submission.topicCode,
    topicTitle: submission.topicTitle,
    earnedMarks,
    totalMarks: submission.totalMarks,
    percentage,
    teacherComment,
    questionResults,
    portalOrigin,
    teacherEmail,
  });

  const gmailComposeUrl = buildGmailWebComposeUrl(
    {
      ...submission,
      earnedMarks,
      percentage,
      teacherComment,
      questionResults,
      resultsReleased: true,
    },
    portalOrigin
  );

  const needsGmailConnect = !smtpConfigured && !gmailConnected;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="release-email-confirm-title"
      data-testid="release-email-confirm-modal"
      className="fixed inset-0 z-50 bg-[#14362b]/80 flex items-center justify-center p-4 no-print print:hidden"
    >
      <div className="max-w-lg w-full bg-white text-[#1c2421] rounded-lg p-6 border border-[#dde2df] border-t-4 border-t-[#c87d28] space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[#14362b]">
            <Mail className="w-5 h-5 text-[#c87d28] shrink-0" aria-hidden="true" />
            <h2 id="release-email-confirm-title" className="font-display text-lg font-bold">
              Confirm Result Release &amp; Student Email
            </h2>
          </div>
          <button
            type="button"
            disabled={sending}
            onClick={onCancel}
            aria-label="Cancel release dialog"
            className="p-1 text-[#4b5853] hover:text-[#14362b] rounded cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#4b5853] leading-relaxed">
          Review the details below before releasing these analyzed results to the Student Portal and sending an official score email to the student.
        </p>

        <div className="p-3.5 rounded-md bg-[#fcfcfa] border border-[#dde2df] space-y-2 text-xs">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-[#4b5853]">Recipient Student:</span>
            <strong className="text-[#14362b] break-all">
              {submission.studentName} ({preview.to})
            </strong>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-[#4b5853]">Assessment:</span>
            <strong className="text-[#14362b]">
              {submission.topicCode}: {submission.topicTitle}
            </strong>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-[#4b5853]">Official Score:</span>
            <strong className="font-mono text-[#14362b]">
              {earnedMarks} / {submission.totalMarks} ({percentage}%)
            </strong>
          </div>
          <div>
            <span className="text-[#4b5853] block mb-0.5">Email Subject:</span>
            <p className="font-medium text-[#14362b] break-words">{preview.subject}</p>
          </div>
          <div>
            <span className="text-[#4b5853] block mb-0.5">
              Teacher Analysis Note ({questionResults.length} question items included):
            </span>
            <p className="text-[#1c2421] bg-white border border-[#dde2df] rounded p-2 whitespace-pre-wrap break-words">
              {teacherComment.trim() || 'No additional written note (score & breakdown included).'}
            </p>
          </div>
        </div>

        <div
          className={`p-3 rounded-md text-xs flex items-start gap-2 border ${
            smtpConfigured || gmailConnected
              ? 'bg-[#eef5f1] border-[#137333]/30 text-[#137333]'
              : 'bg-[#fcf6eb] border-[#c87d28]/40 text-[#14362b]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#137333]" aria-hidden="true" />
          <span>
            {smtpConfigured
              ? `Automatic server mail relay is active. Confirming will email ${preview.to} immediately.`
              : gmailConnected
                ? `Gmail sender is connected (${teacherEmail}). Confirming will send the results email directly from your Gmail to ${preview.to}.`
                : `Clicking the send button below will ask Google once to connect Gmail (${teacherEmail}) and immediately deliver the results email to ${preview.to}.`}
          </span>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="p-3 rounded-md bg-[#fce8e6] border border-[#c5221f]/35 text-xs text-[#c5221f] space-y-2"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 pl-6">
              <a
                href={gmailComposeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#14362b] underline"
              >
                <span>Open Pre-Filled Draft in Gmail</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#dde2df]">
          <button
            type="button"
            disabled={sending}
            data-testid="cancel-release-email-btn"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#4b5853] hover:text-[#14362b] border border-[#dde2df] rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={sending}
            data-testid="release-portal-only-btn"
            onClick={onReleasePortalOnly}
            className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#14362b] bg-[#f8f7f3] hover:bg-[#eef5f1] border border-[#dde2df] rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            Release to Portal Only
          </button>

          <button
            type="button"
            disabled={sending}
            data-testid="confirm-release-email-btn"
            onClick={onConfirmReleaseAndEmail}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#c87d28] hover:bg-[#a8651b] rounded-md transition-colors cursor-pointer disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {sending
                ? 'Releasing & Emailing...'
                : needsGmailConnect
                  ? 'Connect Gmail, Release & Send Email'
                  : 'Confirm, Release & Send Email'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
