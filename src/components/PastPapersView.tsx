import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  Lock,
  Printer,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import {
  PAST_PAPER_DURATION_SECONDS,
  PAST_PAPER_METADATA,
  type PastPaperQuestion,
  type PastPaperSelection,
} from '../data/pastPapers';
import {
  formatCountdown,
  gradePastPaperSubmission,
  selectPastPaperQuestions,
  type GradedPastPaperResult,
  type RedoRequestEntry,
  type StudentInfo,
} from '../utils/assessment';

interface PastPapersViewProps {
  studentUid: string;
  student: StudentInfo;
  isTeacher?: boolean;
  submittedTopicIds?: string[];
  approvedRedoTopicIds?: string[];
  redoRequests?: RedoRequestEntry[];
  onSyncHeaderTimer: (state: { active: boolean; timerSeconds: number; submitted: boolean }) => void;
  onSavePastPaperResult: (
    graded: GradedPastPaperResult,
    regNumber: string
  ) => Promise<'saved' | 'queued'>;
  onRequestRedo?: (topicId: string, topicCode: string, reason: string) => Promise<void>;
  onOpenStudentPortal: () => void;
}

interface PastPaperDraft {
  selection: PastPaperSelection;
  regNumber: string;
  questions: PastPaperQuestion[];
  answers: Record<string, string>;
  timerSeconds: number;
  updatedAtMs: number;
}

export function PastPapersView({
  studentUid,
  student,
  isTeacher = false,
  submittedTopicIds = [],
  approvedRedoTopicIds = [],
  redoRequests = [],
  onSyncHeaderTimer,
  onSavePastPaperResult,
  onRequestRedo,
  onOpenStudentPortal,
}: PastPapersViewProps) {
  const [stage, setStage] = useState<'setup' | 'active' | 'result'>('setup');
  const [selectedPaper, setSelectedPaper] = useState<PastPaperSelection>('ALL');
  const [regNumber, setRegNumber] = useState<string>(() => {
    try {
      return localStorage.getItem(`tdc300_reg_${studentUid}`) || '';
    } catch {
      return '';
    }
  });
  const [setupError, setSetupError] = useState<string | null>(null);
  const [redoReason, setRedoReason] = useState('');
  const [redoSending, setRedoSending] = useState(false);
  const [redoSuccessMsg, setRedoSuccessMsg] = useState<string | null>(null);

  const [activeQuestions, setActiveQuestions] = useState<PastPaperQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timerSeconds, setTimerSeconds] = useState<number>(PAST_PAPER_DURATION_SECONDS);
  const [gradedResult, setGradedResult] = useState<GradedPastPaperResult | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saving' | 'saved' | 'queued'>('saved');

  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState<boolean>(false);
  const [timeElapsedOpen, setTimeElapsedOpen] = useState<boolean>(false);

  const draftKey = `tdc300_past_draft_${studentUid}`;
  const answersRef = useRef(answers);
  const timerRef = useRef(timerSeconds);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    timerRef.current = timerSeconds;
  }, [timerSeconds]);

  // Restore unfinished draft if returning to Past Papers tab
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PastPaperDraft;
      if (Array.isArray(parsed.questions) && parsed.questions.length > 0 && parsed.timerSeconds > 0) {
        setSelectedPaper(parsed.selection);
        if (parsed.regNumber) setRegNumber(parsed.regNumber);
        setActiveQuestions(parsed.questions);
        setAnswers(parsed.answers || {});
        setTimerSeconds(Math.min(PAST_PAPER_DURATION_SECONDS, parsed.timerSeconds));
        setStage('active');
      }
    } catch {
      // Ignore malformed local draft
    }
  }, [draftKey]);

  // Sync Header timer cleanly
  useEffect(() => {
    onSyncHeaderTimer({
      active: stage === 'active',
      timerSeconds,
      submitted: stage === 'result',
    });
  }, [onSyncHeaderTimer, stage, timerSeconds]);

  useEffect(() => {
    return () => {
      onSyncHeaderTimer({ active: false, timerSeconds: PAST_PAPER_DURATION_SECONDS, submitted: false });
    };
  }, [onSyncHeaderTimer]);

  const selectedMeta = PAST_PAPER_METADATA[selectedPaper];
  const hasSubmittedSelected = submittedTopicIds.includes(selectedMeta.topicId);
  const hasRedoApproved = approvedRedoTopicIds.includes(selectedMeta.topicId);
  const pendingRedoRequest = redoRequests.find(
    (r) => r.topicId === selectedMeta.topicId && r.status === 'pending'
  );
  const isAttemptLocked = !isTeacher && hasSubmittedSelected && !hasRedoApproved;

  const submitExam = useCallback(
    async (triggeredByTimeout = false) => {
      setConfirmSubmitOpen(false);
      const graded = gradePastPaperSubmission(selectedPaper, activeQuestions, answersRef.current);
      setGradedResult(graded);
      setStage('result');

      const cleanReg = regNumber.trim().toUpperCase();
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // Ignore storage error
      }

      if (triggeredByTimeout) {
        setTimeElapsedOpen(true);
      }

      setSaveStatus('saving');
      const status = await onSavePastPaperResult(graded, cleanReg);
      setSaveStatus(status);

      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeQuestions, draftKey, onSavePastPaperResult, regNumber, selectedPaper]
  );

  // Countdown timer during active exam
  useEffect(() => {
    if (stage !== 'active') return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          void submitExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, submitExam]);

  // Debounced local draft save
  useEffect(() => {
    if (stage !== 'active' || activeQuestions.length === 0) return;
    const timeoutId = window.setTimeout(() => {
      try {
        const draft: PastPaperDraft = {
          selection: selectedPaper,
          regNumber: regNumber.trim().toUpperCase(),
          questions: activeQuestions,
          answers,
          timerSeconds: timerRef.current,
          updatedAtMs: Date.now(),
        };
        localStorage.setItem(draftKey, JSON.stringify(draft));
      } catch {
        // Ignore storage quota warning
      }
    }, 450);
    return () => window.clearTimeout(timeoutId);
  }, [activeQuestions, answers, draftKey, regNumber, selectedPaper, stage]);

  const answeredCount = useMemo(
    () =>
      activeQuestions.filter((q) => (answers[q.id] ?? '').trim().length > 0).length,
    [activeQuestions, answers]
  );

  const handleStartExam = () => {
    setSetupError(null);
    const cleanReg = regNumber.trim().toUpperCase();
    if (cleanReg) {
      try {
        localStorage.setItem(`tdc300_reg_${studentUid}`, cleanReg);
      } catch {
        // Ignore storage error
      }
    }

    if (isAttemptLocked) {
      setSetupError(
        `Single-attempt lock active: you have already submitted ${selectedMeta.code}. Request a redo from Teacher Omulando below to attempt it again.`
      );
      return;
    }

    const chosenQuestions = selectPastPaperQuestions(selectedPaper, true);
    setActiveQuestions(chosenQuestions);
    setAnswers({});
    setTimerSeconds(PAST_PAPER_DURATION_SECONDS);
    setGradedResult(null);
    setStage('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetPaper = () => {
    setStage('setup');
    setGradedResult(null);
    setActiveQuestions([]);
    setAnswers({});
    setTimerSeconds(PAST_PAPER_DURATION_SECONDS);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      data-testid="past-papers-view"
      aria-labelledby="past-papers-heading"
      className="space-y-6"
    >
      {confirmSubmitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-past-submit-title"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 print:hidden"
        >
          <div className="bg-white border border-[#dde2df] rounded-lg max-w-md w-full p-6 space-y-4">
            <h3
              id="confirm-past-submit-title"
              className="font-display text-lg font-bold text-[#14362b]"
            >
              Submit Past Paper to Teacher?
            </h3>
            <p className="text-sm text-[#4b5853]">
              You have answered{' '}
              <strong className="font-mono tabular-nums text-[#14362b]">
                {answeredCount} of {activeQuestions.length}
              </strong>{' '}
              questions. Your work will be sent to Teacher Omulando for analysis and result release. Only one attempt is permitted unless approved for a redo.
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#14362b] bg-white border border-[#dde2df] rounded-md hover:bg-[#f8f7f3] cursor-pointer"
              >
                Continue Writing
              </button>
              <button
                type="button"
                onClick={() => void submitExam(false)}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#c87d28] hover:bg-[#a8651b] rounded-md cursor-pointer"
              >
                Confirm &amp; Submit Script
              </button>
            </div>
          </div>
        </div>
      )}

      {timeElapsedOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="past-time-up-title"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 print:hidden"
        >
          <div className="bg-white border border-[#dde2df] rounded-lg max-w-md w-full p-6 space-y-4">
            <h3
              id="past-time-up-title"
              className="font-display text-lg font-bold text-[#14362b]"
            >
              Time Limit Elapsed
            </h3>
            <p className="text-sm text-[#4b5853]">
              Your 1 Hour 30 Minutes timer reached 00:00:00. Your past-paper responses have been submitted automatically to Teacher Omulando.
            </p>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setTimeElapsedOpen(false)}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#14362b] hover:bg-[#1f4e3e] rounded-md cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {stage === 'setup' && (
        <div className="bg-white border border-[#dde2df] rounded-lg p-4 sm:p-8 space-y-6 min-w-0">
          <div className="border-b border-[#dde2df] pb-5 space-y-2">
            <p className="text-xs font-semibold text-[#c87d28]">
              Past-Paper Question Bank · 2022/2023 – 2024/2025 (28 Written Rubric Questions)
            </p>
            <h2
              id="past-papers-heading"
              className="font-display text-2xl font-bold text-[#14362b]"
            >
              Past-Paper Timed Examination
            </h2>
            <p className="text-sm text-[#4b5853]">
              Duration is <strong>1 Hour 30 Minutes</strong>. One attempt is allowed per paper; your answers are saved for Teacher Omulando to analyze and forward back to your Student Portal and email.
            </p>
          </div>

          {setupError && (
            <div
              role="alert"
              className="p-3.5 rounded-md bg-[#fce8e6] border border-[#c5221f]/30 text-xs sm:text-sm font-medium text-[#c5221f] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{setupError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="past-paper-reg"
                className="block text-xs font-semibold text-[#14362b] mb-1.5"
              >
                Registration Number (Optional for Script)
              </label>
              <input
                id="past-paper-reg"
                type="text"
                maxLength={40}
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value)}
                placeholder="e.g., ED/1234/2023"
                className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md text-[#1c2421] focus:outline-none focus:border-[#c87d28]"
              />
            </div>

            <div>
              <label
                htmlFor="past-paper-select"
                className="block text-xs font-semibold text-[#14362b] mb-1.5"
              >
                Select Past Examination Paper
              </label>
              <select
                id="past-paper-select"
                value={selectedPaper}
                onChange={(e) => {
                  setSelectedPaper(e.target.value as PastPaperSelection);
                  setSetupError(null);
                  setRedoSuccessMsg(null);
                }}
                className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md text-[#1c2421] focus:outline-none focus:border-[#c87d28]"
              >
                {(Object.keys(PAST_PAPER_METADATA) as PastPaperSelection[]).map((key) => {
                  const meta = PAST_PAPER_METADATA[key];
                  const submitted = submittedTopicIds.includes(meta.topicId);
                  const redoOk = approvedRedoTopicIds.includes(meta.topicId);
                  const suffix =
                    !isTeacher && submitted
                      ? redoOk
                        ? ' [Redo Approved]'
                        : ' [Attempted · Locked]'
                      : '';
                  return (
                    <option key={key} value={key}>
                      {meta.optionLabel}
                      {suffix}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {hasRedoApproved && !isTeacher && (
            <div className="p-3.5 rounded-md bg-[#eef5f1] border border-[#137333]/30 text-xs font-medium text-[#137333] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Teacher Omulando approved your redo request for {selectedMeta.code}. You have 1 unlocked attempt ready.
              </span>
            </div>
          )}

          {isAttemptLocked ? (
            <div className="p-4 sm:p-5 rounded-md bg-[#fcf6eb] border border-[#c87d28]/40 space-y-3">
              <div className="flex items-start gap-2 text-xs sm:text-sm font-semibold text-[#14362b]">
                <Lock className="w-4 h-4 text-[#c87d28] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Single-Attempt Lock Active for {selectedMeta.code}
                </span>
              </div>
              <p className="text-xs text-[#4b5853] leading-relaxed">
                You have already submitted this paper. Students may only attempt once unless Teacher Omulando approves a redo request.
              </p>

              {redoSuccessMsg && (
                <p role="status" className="text-xs font-semibold text-[#137333]">
                  {redoSuccessMsg}
                </p>
              )}

              {pendingRedoRequest ? (
                <p className="text-xs font-semibold text-[#c87d28]">
                  Redo request already submitted and awaiting Teacher Omulando’s review.
                </p>
              ) : (
                onRequestRedo && (
                  <form
                    onSubmit={async (e: FormEvent<HTMLFormElement>) => {
                      e.preventDefault();
                      const clean = redoReason.trim();
                      if (clean.length < 5) {
                        setSetupError('Please explain why you need to redo this paper (at least 5 characters).');
                        return;
                      }
                      setRedoSending(true);
                      setSetupError(null);
                      try {
                        await onRequestRedo(selectedMeta.topicId, selectedMeta.code, clean);
                        setRedoReason('');
                        setRedoSuccessMsg('Redo request sent to Teacher Omulando for approval.');
                      } finally {
                        setRedoSending(false);
                      }
                    }}
                    className="space-y-2.5 pt-1"
                  >
                    <label
                      htmlFor="past-redo-reason"
                      className="block text-xs font-semibold text-[#14362b]"
                    >
                      Reason for Requesting Redo Approval
                    </label>
                    <textarea
                      id="past-redo-reason"
                      rows={2}
                      maxLength={500}
                      required
                      value={redoReason}
                      onChange={(e) => setRedoReason(e.target.value)}
                      placeholder="e.g., Network disconnected halfway or need to revise and re-attempt..."
                      className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md"
                    />
                    <button
                      type="submit"
                      disabled={redoSending}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{redoSending ? 'Submitting Request...' : 'Request Redo Approval'}</span>
                    </button>
                  </form>
                )
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#dde2df]">
              <p className="text-xs text-[#4b5853]">
                {isTeacher
                  ? 'Teacher Preview Mode enabled (unrestricted testing).'
                  : 'Single-attempt policy enforced · Auto-saved locally during session.'}
              </p>

              <button
                type="button"
                data-testid="start-past-paper-btn"
                onClick={handleStartExam}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Start Timed Examination</span>
              </button>
            </div>
          )}
        </div>
      )}

      {stage === 'active' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#dde2df] rounded-lg p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-semibold text-[#c87d28]">
                {PAST_PAPER_METADATA[selectedPaper].code} ·{' '}
                <span className="font-mono tabular-nums">
                  {answeredCount} of {activeQuestions.length} answered
                </span>
              </p>
              <h2 className="font-display text-xl font-bold text-[#14362b]">
                {PAST_PAPER_METADATA[selectedPaper].title}
              </h2>
              <p className="text-xs text-[#4b5853] break-words">
                Candidate: {student.name}
                {regNumber.trim() ? ` (${regNumber.trim().toUpperCase()})` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#dde2df] bg-[#f8f7f3] text-xs font-mono tabular-nums font-semibold text-[#14362b]">
                <Clock className="w-3.5 h-3.5 text-[#c87d28]" aria-hidden="true" />
                <span>{formatCountdown(timerSeconds)}</span>
              </div>

              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#c87d28] hover:bg-[#a8651b] text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Submit Examination</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {activeQuestions.map((q, idx) => (
              <article
                key={q.id}
                className="bg-white border border-[#dde2df] rounded-lg p-4 sm:p-6 space-y-3 min-w-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4b5853]">
                  <span className="font-semibold text-[#14362b]">
                    {q.paper} · {q.section}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[#c87d28]">
                    {q.marks} Marks
                  </span>
                </div>

                <label
                  htmlFor={`past_ans_${q.id}`}
                  className="block font-display text-base sm:text-lg font-bold text-[#14362b]"
                >
                  Question {idx + 1}: {q.question}
                </label>

                <p className="text-xs text-[#4b5853]">
                  Write each point clearly on a separate line or numbered list.
                </p>

                <textarea
                  id={`past_ans_${q.id}`}
                  rows={q.marks >= 10 ? 7 : 4}
                  value={answers[q.id] ?? ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder="Type your response here..."
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md text-[#1c2421] focus:outline-none focus:border-[#c87d28]"
                />
              </article>
            ))}
          </div>

          <div className="bg-white border border-[#dde2df] rounded-lg p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#4b5853]">
              Answers are drafted automatically on this device. Review all responses before submitting to Teacher Omulando.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleResetPaper}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#4b5853] bg-white border border-[#dde2df] rounded-md hover:bg-[#f8f7f3] cursor-pointer"
              >
                Cancel &amp; Switch Paper
              </button>
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#c87d28] hover:bg-[#a8651b] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Submit Examination</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {stage === 'result' && gradedResult && (
        <div data-testid="past-paper-result" className="space-y-6">
          {!isTeacher ? (
            <div className="bg-white border border-[#dde2df] border-t-4 border-t-[#c87d28] rounded-lg p-6 sm:p-8 space-y-5">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#c87d28]">
                  <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>SUBMITTED TO TEACHER FOR ANALYSIS</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#14362b]">
                  {PAST_PAPER_METADATA[gradedResult.selection].code} Script Received
                </h2>
                <p className="text-sm text-[#4b5853]">
                  Candidate: <strong className="text-[#14362b]">{student.name}</strong>
                  {regNumber.trim() ? ` · Reg No: ${regNumber.trim().toUpperCase()}` : ''}
                </p>
              </div>

              <div className="p-4 rounded-md bg-[#eef5f1] border border-[#14362b]/20 text-sm text-[#1c2421] space-y-2">
                <p className="font-semibold text-[#14362b]">
                  {saveStatus === 'saving'
                    ? 'Sending your past-paper script to Teacher Omulando’s Inbox...'
                    : saveStatus === 'queued'
                      ? 'Saved offline locally and queued for automatic cloud sync.'
                      : 'Saved in Teacher Omulando’s Inbox for analysis and feedback.'}
                </p>
                <p className="text-xs sm:text-sm text-[#4b5853] leading-relaxed">
                  Your marks, grade classification, and rubric feedback are withheld until{' '}
                  <strong className="text-[#14362b]">Teacher Omulando</strong> reviews your written answers and forwards your analyzed results to <strong>My Results</strong> and your email ({student.email}).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenStudentPortal}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Open My Results &amp; Status</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetPaper}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                >
                  <span>Back to Past Papers</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="bg-[#14362b] text-white rounded-lg p-5 sm:p-8 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs text-[#d7e3de] break-words">
                    Teacher Preview · {student.name}
                    {regNumber.trim() ? ` · Reg No: ${regNumber.trim().toUpperCase()}` : ''} ·{' '}
                    {PAST_PAPER_METADATA[gradedResult.selection].code}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Examination Marking Report
                  </h2>
                  <p className="text-sm font-semibold text-[#f4c483]">
                    Grade Classification: {gradedResult.gradeClassification}
                  </p>
                  <p className="text-xs text-[#d7e3de] print:hidden">
                    {saveStatus === 'saving'
                      ? 'Saving marking summary...'
                      : saveStatus === 'saved'
                        ? 'Saved in Inbox.'
                        : 'Saved locally offline.'}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p
                    data-testid="past-paper-total-score"
                    className="font-mono tabular-nums text-3xl font-bold text-[#ffd399]"
                  >
                    {gradedResult.totalAwarded} / {gradedResult.totalPossible}
                  </p>
                  <p className="font-mono tabular-nums text-base font-semibold text-white">
                    {gradedResult.percentage}%
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {gradedResult.questionResults.map((qr, idx) => (
                  <article
                    key={qr.id}
                    className="bg-white border border-[#dde2df] rounded-lg p-4 sm:p-6 space-y-3 min-w-0 break-inside-avoid"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#4b5853]">
                        {qr.paper} · {qr.section}
                      </span>
                      <span
                        className={`font-mono tabular-nums font-semibold inline-flex items-center gap-1.5 ${
                          qr.isPass ? 'text-[#137333]' : 'text-[#c5221f]'
                        }`}
                      >
                        {qr.isPass ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          Awarded: {qr.awarded} / {qr.marks} Marks ({qr.isPass ? 'Pass' : 'Review'})
                        </span>
                      </span>
                    </div>

                    <h3 className="font-display text-base sm:text-lg font-bold text-[#14362b]">
                      Question {idx + 1}: {qr.question}
                    </h3>

                    <div className="text-sm text-[#1c2421] bg-[#fcfcfa] border border-[#dde2df] rounded p-3">
                      <p className="text-xs font-semibold text-[#4b5853] mb-1">Response:</p>
                      {qr.rawAnswer ? (
                        <p className="whitespace-pre-wrap break-words">{qr.rawAnswer}</p>
                      ) : (
                        <p className="italic text-[#4b5853]">No answer provided.</p>
                      )}
                    </div>

                    <div
                      className={`p-3.5 rounded-md border text-xs sm:text-sm space-y-2 ${
                        qr.isPass
                          ? 'bg-[#eef5f1] border-[#137333]/25'
                          : 'bg-[#fdf4f4] border-[#c5221f]/25'
                      }`}
                    >
                      <p className="font-semibold text-[#14362b]">
                        Marking Scheme &amp; Expected Points:
                      </p>
                      <ul className="space-y-1.5">
                        {qr.criteriaResults.map((c, cIdx) => (
                          <li key={cIdx} className="flex items-start gap-2 text-xs">
                            {c.hit ? (
                              <CheckCircle2
                                className="w-4 h-4 text-[#137333] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                            ) : (
                              <XCircle
                                className="w-4 h-4 text-[#c5221f] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                            )}
                            <span className="text-[#1c2421]">
                              <strong className={c.hit ? 'text-[#137333]' : 'text-[#c5221f]'}>
                                {c.hit ? 'Matched' : 'Missed'}:
                              </strong>{' '}
                              {c.label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </article>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                >
                  <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Print / Save Marking Sheet (PDF)</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetPaper}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#c87d28] hover:bg-[#a8651b] text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Take Another Paper</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenStudentPortal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>View Saved Results</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
