import { useId } from 'react';
import { AlertCircle, CheckCircle2, Mail, Send, Users, X } from 'lucide-react';
import {
  computeMassReleaseProgressStats,
  type MassReleasePlan,
  type MassReleaseProgress,
} from '../utils/assessment';

interface MassReleaseConfirmModalProps {
  open: boolean;
  plan: MassReleasePlan;
  sharedTeacherNote: string;
  onChangeSharedTeacherNote: (note: string) => void;
  teacherEmail: string;
  gmailConnected: boolean;
  smtpConfigured: boolean;
  sending: boolean;
  progress: MassReleaseProgress | null;
  errorMessage: string | null;
  onConfirmMassReleaseAndEmail: () => void;
  onConfirmMassReleasePortalOnly: () => void;
  onCancel: () => void;
}

export function MassReleaseConfirmModal({
  open,
  plan,
  sharedTeacherNote,
  onChangeSharedTeacherNote,
  teacherEmail,
  gmailConnected,
  smtpConfigured,
  sending,
  progress,
  errorMessage,
  onConfirmMassReleaseAndEmail,
  onConfirmMassReleasePortalOnly,
  onCancel,
}: MassReleaseConfirmModalProps) {
  const noteId = useId();
  if (!open || plan.targets.length === 0) return null;

  const needsGmailConnect = !smtpConfigured && !gmailConnected;
  const totalCount = plan.targets.length;
  const progressStats = progress ? computeMassReleaseProgressStats(progress) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mass-release-modal-title"
      data-testid="mass-release-confirm-modal"
      className="fixed inset-0 z-50 bg-[#14362b]/80 flex items-center justify-center p-4 no-print print:hidden"
    >
      <div className="max-w-2xl w-full bg-white text-[#1c2421] rounded-lg p-6 border border-[#dde2df] border-t-4 border-t-[#c87d28] space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[#14362b]">
            <Users className="w-5 h-5 text-[#c87d28] shrink-0" aria-hidden="true" />
            <div>
              <h2 id="mass-release-modal-title" className="font-display text-lg font-bold">
                Mass Release Results ({totalCount} Completed Test{totalCount === 1 ? '' : 's'})
              </h2>
              <p className="text-xs text-[#4b5853]">
                Targeting {plan.uniqueStudentCount} student{plan.uniqueStudentCount === 1 ? '' : 's'} who submitted assessments
                {plan.pendingCount > 0 ? ` · ${plan.pendingCount} pending release` : ''}
                {plan.alreadyReleasedCount > 0
                  ? ` · ${plan.alreadyReleasedCount} update/re-email`
                  : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={sending}
            onClick={onCancel}
            aria-label="Cancel mass release dialog"
            className="p-1 text-[#4b5853] hover:text-[#14362b] rounded cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-md border border-[#dde2df] bg-[#fcfcfa] overflow-hidden">
          <div className="px-3.5 py-2 border-b border-[#dde2df] flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#14362b] bg-[#f8f7f3]">
            <span>Students Who Have Done the Test</span>
            <span className="font-mono text-[#4b5853]">
              {plan.topicCounts.map((tc) => `${tc.topicCode} (${tc.count})`).join(' · ')}
            </span>
          </div>
          <ul className="max-h-52 overflow-y-auto divide-y divide-[#dde2df] text-xs">
            {plan.targets.map((t) => (
              <li
                key={t.submission.id}
                className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#14362b] break-words">
                    {t.submission.studentName}{' '}
                    <span className="font-normal text-[#4b5853] break-all">
                      ({t.submission.studentEmail || 'No email'})
                    </span>
                  </p>
                  <p className="text-[11px] text-[#4b5853]">
                    {t.submission.topicCode}: {t.submission.topicTitle}
                    {t.submission.resultsReleased ? ' · Re-release update' : ' · New release'}
                  </p>
                </div>
                <span className="font-mono tabular-nums font-bold text-[#14362b] shrink-0">
                  {t.earnedMarks}/{t.submission.totalMarks} ({t.percentage}%)
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <label
            htmlFor={noteId}
            className="block text-xs font-semibold text-[#14362b] mb-1"
          >
            Shared Teacher Analysis Note (Applied to students without an individual note)
          </label>
          <textarea
            id={noteId}
            rows={2}
            maxLength={1000}
            disabled={sending}
            value={sharedTeacherNote}
            onChange={(e) => onChangeSharedTeacherNote(e.target.value)}
            placeholder="Optional general feedback included in each student's portal & result email..."
            className="w-full px-3 py-2 text-base sm:text-xs bg-white border border-[#dde2df] rounded-md disabled:opacity-60"
          />
        </div>

        <div
          className={`p-3 rounded-md text-xs flex items-start gap-2 border ${
            smtpConfigured || gmailConnected
              ? 'bg-[#eef5f1] border-[#137333]/30 text-[#137333]'
              : 'bg-[#fcf6eb] border-[#c87d28]/40 text-[#14362b]'
          }`}
        >
          {smtpConfigured || gmailConnected ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#137333]" aria-hidden="true" />
          ) : (
            <Mail className="w-4 h-4 shrink-0 mt-0.5 text-[#c87d28]" aria-hidden="true" />
          )}
          <span>
            {smtpConfigured
              ? `Server mail relay is active. Confirming releases all ${totalCount} results to Student Portals and emails each student automatically.`
              : gmailConnected
                ? `Gmail sender (${teacherEmail}) is connected. Confirming releases all ${totalCount} results and sends individualized score emails via Gmail.`
                : `Clicking the send button will authorize Gmail (${teacherEmail}) once, then release and email all ${totalCount} completed student results.`}
          </span>
        </div>

        {sending && progress && progressStats && (
          <div
            role="status"
            aria-live="polite"
            data-testid="mass-release-progress"
            className="p-3.5 rounded-md bg-[#eef5f1] border border-[#14362b]/25 space-y-2.5 text-xs text-[#14362b]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
              <span className="truncate">
                {progress.currentStudentName
                  ? `Processing ${progress.currentStudentName}...`
                  : progress.sendEmail
                    ? 'Releasing & delivering student results...'
                    : 'Releasing results to Student Portals...'}
              </span>
              <span className="font-mono tabular-nums shrink-0">
                {progressStats.done} / {progressStats.total} ({progressStats.completedPercent}%)
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Mass release progress"
              aria-valuemin={0}
              aria-valuemax={progressStats.total}
              aria-valuenow={progressStats.done}
              className="w-full h-3 bg-white border border-[#dde2df] rounded overflow-hidden flex"
            >
              {progressStats.succeededPercent > 0 && (
                <div
                  data-testid="mass-progress-bar-succeeded"
                  className="h-full bg-[#137333] transition-all duration-300"
                  style={{ width: `${progressStats.succeededPercent}%` }}
                />
              )}
              {progressStats.failedPercent > 0 && (
                <div
                  data-testid="mass-progress-bar-failed"
                  className="h-full bg-[#c5221f] transition-all duration-300"
                  style={{ width: `${progressStats.failedPercent}%` }}
                />
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-0.5">
              <div className="px-2.5 py-1.5 rounded bg-white border border-[#137333]/25 flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1 text-[#137333] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Succeeded</span>
                </span>
                <span
                  data-testid="mass-progress-succeeded"
                  className="font-mono tabular-nums font-bold text-[#137333]"
                >
                  {progressStats.succeededCount}
                </span>
              </div>

              <div
                className={`px-2.5 py-1.5 rounded bg-white border flex items-center justify-between gap-1.5 ${
                  progressStats.failedCount > 0
                    ? 'border-[#c5221f]/40 text-[#c5221f]'
                    : 'border-[#dde2df] text-[#4b5853]'
                }`}
              >
                <span className="inline-flex items-center gap-1 font-semibold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Failed</span>
                </span>
                <span
                  data-testid="mass-progress-failed"
                  className="font-mono tabular-nums font-bold"
                >
                  {progressStats.failedCount}
                </span>
              </div>

              <div className="px-2.5 py-1.5 rounded bg-white border border-[#dde2df] flex items-center justify-between gap-1.5 text-[#4b5853]">
                <span className="font-semibold">Remaining</span>
                <span className="font-mono tabular-nums font-bold text-[#14362b]">
                  {progressStats.remainingCount}
                </span>
              </div>
            </div>

            {progress.failures.length > 0 && (
              <ul className="space-y-1 pt-1 border-t border-[#14362b]/15 text-[11px] text-[#c5221f]">
                {progress.failures.slice(-3).map((fail, idx) => (
                  <li key={`${fail.studentEmail}-${fail.topicCode}-${idx}`} className="truncate">
                    • {fail.studentName} ({fail.topicCode}): {fail.reason}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="p-3 rounded-md bg-[#fce8e6] border border-[#c5221f]/35 text-xs text-[#c5221f] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#dde2df]">
          <button
            type="button"
            disabled={sending}
            data-testid="cancel-mass-release-btn"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#4b5853] hover:text-[#14362b] border border-[#dde2df] rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={sending}
            data-testid="mass-release-portal-only-btn"
            onClick={onConfirmMassReleasePortalOnly}
            className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#14362b] bg-[#f8f7f3] hover:bg-[#eef5f1] border border-[#dde2df] rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            Release All to Portals Only ({totalCount})
          </button>

          <button
            type="button"
            disabled={sending}
            data-testid="confirm-mass-release-email-btn"
            onClick={onConfirmMassReleaseAndEmail}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#c87d28] hover:bg-[#a8651b] rounded-md transition-colors cursor-pointer disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {sending
                ? `Processing (${progress?.done ?? 0}/${totalCount})...`
                : needsGmailConnect
                  ? `Connect Gmail & Mass Release (${totalCount})`
                  : `Confirm Mass Release & Email All (${totalCount})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
