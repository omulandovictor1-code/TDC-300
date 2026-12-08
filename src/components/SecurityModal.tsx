import { AlertTriangle, Info } from 'lucide-react';
import { MAX_VIOLATIONS } from '../data/topicPapers';

interface SecurityViolationModalProps {
  open: boolean;
  message: string;
  violationCount: number;
  onDismiss: () => void;
}

export function SecurityViolationModal({
  open,
  message,
  violationCount,
  onDismiss,
}: SecurityViolationModalProps) {
  if (!open) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="violation-modal-title"
      className="fixed inset-0 z-50 bg-[#14362b]/95 flex items-center justify-center p-4 no-print print:hidden"
    >
      <div className="max-w-lg w-full bg-white text-[#1c2421] rounded-lg p-6 sm:p-8 border border-[#dde2df] border-t-4 border-t-[#c5221f] text-center space-y-4">
        <div className="mx-auto w-11 h-11 rounded-full bg-[#fce8e6] text-[#c5221f] flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
        </div>
        <h2
          id="violation-modal-title"
          className="font-display text-xl font-bold text-[#c5221f]"
        >
          Exam Focus Violation Detected
        </h2>
        <p className="text-sm text-[#4b5853] leading-relaxed">{message}</p>
        <p className="text-sm font-semibold text-[#14362b] font-mono tabular-nums">
          Recorded Violations: {violationCount} / {MAX_VIOLATIONS} (Auto-submits at{' '}
          {MAX_VIOLATIONS})
        </p>
        <button
          type="button"
          onClick={onDismiss}
          className="px-5 py-2.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c87d28]"
        >
          Return to Assessment
        </button>
      </div>
    </div>
  );
}

interface NoticeModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export function NoticeModal({
  open,
  title,
  message,
  confirmLabel = 'Continue',
  cancelLabel,
  onConfirm,
  onCancel,
}: NoticeModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notice-modal-title"
      className="fixed inset-0 z-50 bg-[#14362b]/80 flex items-center justify-center p-4 no-print print:hidden"
    >
      <div className="max-w-md w-full bg-white text-[#1c2421] rounded-lg p-6 border border-[#dde2df] border-t-4 border-t-[#c87d28] space-y-4">
        <div className="flex items-center gap-2.5 text-[#14362b]">
          <Info className="w-5 h-5 text-[#c87d28] shrink-0" aria-hidden="true" />
          <h2 id="notice-modal-title" className="font-display text-lg font-bold">
            {title}
          </h2>
        </div>
        <p className="text-sm text-[#4b5853] leading-relaxed">{message}</p>
        <div className="flex items-center justify-end gap-3 pt-2">
          {cancelLabel && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-sm font-semibold text-[#4b5853] hover:text-[#14362b] border border-[#dde2df] rounded-md transition-colors cursor-pointer"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#14362b] hover:bg-[#1f4e3e] rounded-md transition-colors cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface PasswordResetActionModalProps {
  open: boolean;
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
  onChangeNewPassword: (val: string) => void;
  onChangeConfirmPassword: (val: string) => void;
  onChangeResendEmail: (val: string) => void;
  onConfirmReset: () => void;
  onRequestNewLink: () => void;
  onClose: () => void;
}

export function PasswordResetActionModal({
  open,
  checking,
  accountEmail,
  codeError,
  newPassword,
  confirmPassword,
  submitting,
  completedMessage,
  resendEmail,
  resendFeedback,
  resending,
  onChangeNewPassword,
  onChangeConfirmPassword,
  onChangeResendEmail,
  onConfirmReset,
  onRequestNewLink,
  onClose,
}: PasswordResetActionModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pw-reset-action-title"
      className="fixed inset-0 z-50 bg-[#14362b]/80 flex items-center justify-center p-4 no-print print:hidden"
    >
      <div className="max-w-md w-full bg-white text-[#1c2421] rounded-lg p-6 border border-[#dde2df] border-t-4 border-t-[#c87d28] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h2 id="pw-reset-action-title" className="font-display text-lg font-bold text-[#14362b]">
            {codeError ? 'Password Reset Link Expired or Used' : 'Set a New Password'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-[#4b5853] hover:text-[#14362b] underline cursor-pointer"
          >
            Close
          </button>
        </div>

        {checking ? (
          <p className="text-sm text-[#4b5853]">Checking your password reset link...</p>
        ) : completedMessage ? (
          <div className="space-y-4">
            <p className="text-sm text-[#137333] font-medium bg-[#eef5f1] border border-[#137333]/30 rounded p-3">
              {completedMessage}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#14362b] hover:bg-[#1f4e3e] rounded-md cursor-pointer"
            >
              Continue to Sign-In
            </button>
          </div>
        ) : codeError ? (
          <div className="space-y-4">
            <p className="text-sm text-[#c5221f] bg-[#fce8e6] border border-[#c5221f]/30 rounded p-3">
              {codeError}
            </p>
            {resendFeedback && (
              <p
                role={resendFeedback.ok ? 'status' : 'alert'}
                className={`text-xs font-medium rounded p-3 border ${
                  resendFeedback.ok
                    ? 'bg-[#eef5f1] border-[#137333]/30 text-[#137333]'
                    : 'bg-[#fce8e6] border-[#c5221f]/30 text-[#c5221f]'
                }`}
              >
                {resendFeedback.message}
              </p>
            )}
            <div className="space-y-2">
              <label htmlFor="modal-resend-email" className="block text-xs font-semibold text-[#14362b]">
                Enter your student email to send a fresh reset link
              </label>
              <input
                id="modal-resend-email"
                type="email"
                value={resendEmail}
                onChange={(e) => onChangeResendEmail(e.target.value)}
                placeholder="student@example.com"
                className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
              />
            </div>
            <button
              type="button"
              disabled={resending}
              onClick={onRequestNewLink}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-60 rounded-md cursor-pointer"
            >
              {resending ? 'Sending Fresh Link...' : 'Send Fresh Reset Email'}
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onConfirmReset();
            }}
            className="space-y-3"
          >
            {accountEmail && (
              <p className="text-xs text-[#4b5853]">
                Account: <strong className="text-[#14362b]">{accountEmail}</strong>
              </p>
            )}
            <div>
              <label htmlFor="modal-new-pw" className="block text-xs font-semibold text-[#14362b] mb-1">
                New Password (min. 6 characters)
              </label>
              <input
                id="modal-new-pw"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => onChangeNewPassword(e.target.value)}
                className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="modal-confirm-pw" className="block text-xs font-semibold text-[#14362b] mb-1">
                Confirm New Password
              </label>
              <input
                id="modal-confirm-pw"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => onChangeConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#14362b] hover:bg-[#1f4e3e] disabled:opacity-60 rounded-md cursor-pointer"
            >
              {submitting ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
