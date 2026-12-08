import { AlertCircle, CheckCircle2, ExternalLink, Mail, Send, ShieldCheck, X } from 'lucide-react';
import {
  buildVerificationEmailContent,
  buildVerificationGmailWebUrl,
  buildVerificationMailtoUrl,
  resolveVerificationRecipients,
} from '../utils/assessment';

export interface VerificationDispatchTarget {
  requestId?: string;
  uid: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string;
  requesterRole: 'student' | 'teacher';
  verificationCode: string;
}

interface VerificationEmailConfirmModalProps {
  open: boolean;
  targets: VerificationDispatchTarget[];
  teacherEmail: string;
  includeTeacherCopy: boolean;
  onToggleIncludeTeacherCopy: (val: boolean) => void;
  gmailConnected: boolean;
  smtpConfigured: boolean;
  sending: boolean;
  errorMessage: string | null;
  portalOrigin: string;
  onConfirmSend: () => void;
  onCancel: () => void;
}

export function VerificationEmailConfirmModal({
  open,
  targets,
  teacherEmail,
  includeTeacherCopy,
  onToggleIncludeTeacherCopy,
  gmailConnected,
  smtpConfigured,
  sending,
  errorMessage,
  portalOrigin,
  onConfirmSend,
  onCancel,
}: VerificationEmailConfirmModalProps) {
  if (!open || targets.length === 0) return null;

  const isBatch = targets.length > 1;
  const first = targets[0];
  const firstPlan = resolveVerificationRecipients({
    requesterEmail: first.requesterEmail,
    teacherEmail,
    includeTeacherCopy,
  });
  const firstPreview = buildVerificationEmailContent({
    recipientEmail: firstPlan.requesterEmail || firstPlan.teacherEmail,
    requesterName: first.requesterName,
    requesterEmail: first.requesterEmail,
    requesterPhone: first.requesterPhone,
    requesterRole: first.requesterRole,
    verificationCode: first.verificationCode,
    portalOrigin,
    teacherEmail,
    isTeacherCopy: false,
  });

  const gmailComposeUrl = buildVerificationGmailWebUrl({
    requesterName: first.requesterName,
    requesterEmail: first.requesterEmail,
    requesterPhone: first.requesterPhone,
    requesterRole: first.requesterRole,
    verificationCode: first.verificationCode,
    portalOrigin,
    teacherEmail,
    includeTeacherCopy,
  });

  const mailtoUrl = buildVerificationMailtoUrl({
    requesterName: first.requesterName,
    requesterEmail: first.requesterEmail,
    requesterPhone: first.requesterPhone,
    requesterRole: first.requesterRole,
    verificationCode: first.verificationCode,
    portalOrigin,
    teacherEmail,
    includeTeacherCopy,
  });

  const needsGmailConnect = !smtpConfigured && !gmailConnected;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="verification-email-confirm-title"
      data-testid="verification-email-confirm-modal"
      className="fixed inset-0 z-50 bg-[#14362b]/80 flex items-center justify-center p-4 no-print print:hidden"
    >
      <div className="max-w-lg w-full bg-white text-[#1c2421] rounded-lg p-6 border border-[#dde2df] border-t-4 border-t-[#137333] space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[#14362b]">
            <ShieldCheck className="w-5 h-5 text-[#137333] shrink-0" aria-hidden="true" />
            <h2 id="verification-email-confirm-title" className="font-display text-lg font-bold">
              {isBatch
                ? `Confirm Sending ${targets.length} Verification Emails`
                : 'Confirm Verification Email Dispatch'}
            </h2>
          </div>
          <button
            type="button"
            disabled={sending}
            onClick={onCancel}
            aria-label="Cancel verification email dialog"
            className="p-1 text-[#4b5853] hover:text-[#14362b] rounded cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#4b5853] leading-relaxed">
          {isBatch
            ? 'Review the pending verification recipients below before emailing verification confirmations and pass codes.'
            : 'Review the recipient and verification pass details before sending the verification email.'}
        </p>

        {!isBatch ? (
          <div className="p-3.5 rounded-md bg-[#fcfcfa] border border-[#dde2df] space-y-2 text-xs">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-[#4b5853]">Requester:</span>
              <strong className="text-[#14362b] break-all">
                {first.requesterName} ({first.requesterEmail})
              </strong>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-[#4b5853]">Role:</span>
              <strong className="text-[#14362b]">
                {first.requesterRole === 'teacher' ? 'Teacher / Admin' : 'Student'}
              </strong>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-[#4b5853]">Verification Pass:</span>
              <strong className="font-mono text-[#137333]">{first.verificationCode}</strong>
            </div>
            <div className="pt-1 border-t border-[#dde2df] text-[#4b5853]">
              <span className="block text-[11px] uppercase tracking-wider font-semibold text-[#14362b]">
                Subject Preview
              </span>
              <p className="mt-0.5 text-[#1c2421] break-words">{firstPreview.subject}</p>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-md bg-[#fcfcfa] border border-[#dde2df] space-y-1.5 text-xs max-h-44 overflow-y-auto">
            {targets.map((t, idx) => (
              <div
                key={`${t.uid}-${t.requesterEmail}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 py-1 border-b last:border-b-0 border-[#dde2df]/60"
              >
                <span className="font-semibold text-[#14362b] truncate">
                  {t.requesterName} ({t.requesterEmail})
                </span>
                <span className="font-mono text-[#137333] shrink-0">{t.verificationCode}</span>
              </div>
            ))}
          </div>
        )}

        <label className="flex items-start gap-2.5 p-3 rounded-md bg-[#eef5f1] border border-[#137333]/25 text-xs text-[#14362b] cursor-pointer">
          <input
            type="checkbox"
            checked={includeTeacherCopy}
            disabled={sending}
            onChange={(e) => onToggleIncludeTeacherCopy(e.target.checked)}
            className="mt-0.5 rounded border-[#dde2df] text-[#137333] focus:ring-[#137333]"
          />
          <span>
            <strong>Also email a verification copy to me ({teacherEmail})</strong>
            <span className="block text-[11px] text-[#4b5853] mt-0.5">
              Delivers the verification email to the requester AND sends a copy directly to your inbox ({teacherEmail}).
            </span>
          </span>
        </label>

        <div
          className={`p-3 rounded-md border text-xs flex items-start gap-2 ${
            smtpConfigured || gmailConnected
              ? 'bg-[#eef5f1] border-[#137333]/30 text-[#137333]'
              : 'bg-[#fcf6eb] border-[#c87d28]/40 text-[#14362b]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {smtpConfigured
              ? 'Server email relay is ready to deliver verification emails directly.'
              : gmailConnected
                ? `Gmail is connected (${teacherEmail}). Clicking below will send directly via your Gmail account.`
                : `You will be asked once to allow Gmail sending from ${teacherEmail} so verifications arrive cleanly in both inboxes.`}
          </span>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="p-3 rounded-md bg-[#fce8e6] border border-[#c5221f]/30 text-xs font-medium text-[#c5221f] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={sending}
            data-testid="confirm-send-verification-btn"
            onClick={onConfirmSend}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#137333] hover:bg-[#0f5c28] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {sending
                ? 'Sending Verification Email(s)...'
                : needsGmailConnect
                  ? 'Connect Gmail & Send Verification Email'
                  : isBatch
                    ? `Send All ${targets.length} Verifications`
                    : 'Confirm & Send Verification Email'}
            </span>
          </button>

          {!isBatch && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href={gmailComposeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs font-semibold rounded-md transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#c87d28]" aria-hidden="true" />
                <span>Open Pre-Filled Draft in Gmail</span>
              </a>
              <a
                href={mailtoUrl}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs font-semibold rounded-md transition-colors"
              >
                <Mail className="w-3.5 h-3.5 shrink-0 text-[#14362b]" aria-hidden="true" />
                <span>Open Default Mail App</span>
              </a>
            </div>
          )}

          <button
            type="button"
            disabled={sending}
            onClick={onCancel}
            className="w-full px-4 py-2 bg-white hover:bg-[#f8f7f3] text-[#4b5853] border border-[#dde2df] text-xs font-semibold rounded-md cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
