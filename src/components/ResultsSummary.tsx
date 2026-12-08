import {
  Mail,
  RotateCcw,
  Award,
  ArrowRight,
  CheckCircle2,
  FolderCheck,
  MessageSquarePlus,
  Clock,
  Lock,
  Printer,
} from 'lucide-react';
import { TOPIC_PAPERS, TEACHER_EMAIL, type TopicPaper } from '../data/topicPapers';
import {
  buildCourseCoverageAnalytics,
  buildDualEmailMailto,
  getNextTopicId,
  type GradedTopicResult,
  type StoredSubmission,
  type StudentInfo,
} from '../utils/assessment';
import { CoverageTrackingGraph } from './CoverageTrackingGraph';

interface ResultsSummaryProps {
  student: StudentInfo;
  topic: TopicPaper;
  result: GradedTopicResult;
  completedTopicIds?: string[];
  submissions?: StoredSubmission[];
  violationCount: number;
  saveStatus: 'saving' | 'saved' | 'queued';
  emailStatus: 'sending' | 'sent' | 'portal-only';
  isTeacher?: boolean;
  resultsReleased?: boolean;
  onProceedNextTopic: (nextTopicId: string) => void;
  onOpenStudentPortal: () => void;
  onOpenFeedback?: () => void;
  onRetake?: () => void;
  onPrint?: () => void;
}

export function ResultsSummary({
  student,
  topic,
  result,
  completedTopicIds = [],
  submissions = [],
  violationCount,
  saveStatus,
  emailStatus,
  isTeacher = false,
  resultsReleased = false,
  onProceedNextTopic,
  onOpenStudentPortal,
  onOpenFeedback,
  onRetake,
  onPrint,
}: ResultsSummaryProps) {
  const canSeeScores = isTeacher || resultsReleased;
  const nextTopicId = getNextTopicId(topic.id);
  const coverageAnalytics = buildCourseCoverageAnalytics(
    TOPIC_PAPERS,
    completedTopicIds,
    submissions,
    topic,
    result,
    { hideUnreleasedScores: !canSeeScores }
  );

  const mailtoHref = canSeeScores
    ? buildDualEmailMailto(TEACHER_EMAIL, student, topic, result, violationCount)
    : null;

  return (
    <section
      id="results-summary"
      data-testid="results-summary"
      aria-labelledby="results-heading"
      className="mt-8 p-6 sm:p-8 bg-[#eef5f1] border border-[#14362b]/25 rounded-lg space-y-5 no-print print:hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#14362b]/15 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#14362b]">
            {canSeeScores ? (
              <Award className="w-5 h-5 shrink-0 text-[#c87d28]" aria-hidden="true" />
            ) : (
              <Clock className="w-5 h-5 shrink-0 text-[#c87d28]" aria-hidden="true" />
            )}
            <h3 id="results-heading" className="font-display text-xl font-bold">
              {canSeeScores
                ? 'Topic Assessment Summary'
                : 'Topic Work Submitted for Teacher Analysis'}
            </h3>
          </div>
          <p className="text-sm text-[#4b5853]">
            Candidate: <strong className="text-[#14362b]">{student.name}</strong> ·{' '}
            {topic.code}: {topic.title}
          </p>
        </div>

        {canSeeScores ? (
          <div className="text-left sm:text-right">
            <div className="font-mono tabular-nums text-2xl font-bold text-[#14362b]">
              {result.earnedMarks} / {result.totalMarks}{' '}
              <span className="text-[#c87d28]">({result.percentage}%)</span>
            </div>
            <div className="text-xs text-[#4b5853] font-mono tabular-nums">
              Security Violations Recorded: {violationCount}
            </div>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#fcf6eb] border border-[#c87d28]/45 text-xs font-semibold text-[#c87d28]">
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Awaiting Teacher Review &amp; Release</span>
          </div>
        )}
      </div>

      {canSeeScores ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-[#14362b]/15 border border-[#14362b]/15 rounded-md overflow-hidden">
          {result.questionResults.map((qr) => (
            <div
              key={qr.questionIndex}
              className="bg-[#f4f8f5] py-2.5 px-3 flex items-center justify-between text-xs"
            >
              <span className="font-semibold text-[#14362b]">
                Q{qr.questionIndex + 1}
              </span>
              <span
                className={`font-mono tabular-nums font-semibold ${
                  qr.passed ? 'text-[#137333]' : 'text-[#c5221f]'
                }`}
              >
                {qr.earnedMarks}/{qr.maxMarks} · {qr.passed ? 'PASS' : 'FAIL'}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div
          data-testid="results-withheld-notice"
          className="p-4 rounded-md bg-white border border-[#c87d28]/35 text-sm text-[#1c2421] space-y-2"
        >
          <p className="font-semibold text-[#14362b]">
            Your answers have been safely received for Teacher analysis.
          </p>
          <p className="text-xs sm:text-sm text-[#4b5853] leading-relaxed">
            Your official marks, question breakdown, and teacher feedback will remain withheld until{' '}
            <strong className="text-[#14362b]">Teacher Omulando</strong> inspects your answers and forwards your analyzed results to your Student Portal and email ({student.email}). Each paper permits <strong>one attempt only</strong> unless you request a redo approval.
          </p>
        </div>
      )}

      <CoverageTrackingGraph
        analytics={coverageAnalytics}
        currentTopicCode={topic.code}
      />

      <div className="space-y-1.5 text-sm text-[#14362b]">
        <p className="flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-[#137333] shrink-0" aria-hidden="true" />
          <span>
            {saveStatus === 'saving'
              ? 'Sending your completed script to Teacher Omulando’s Inbox...'
              : saveStatus === 'queued'
                ? 'Saved offline locally and queued for automatic cloud sync when connection resumes.'
                : 'Your script is saved and locked in Teacher Omulando’s Inbox.'}
          </span>
        </p>
        <p className="text-xs text-[#4b5853]">
          {emailStatus === 'sending'
            ? `Notifying ${TEACHER_EMAIL} that new student work is ready for analysis...`
            : emailStatus === 'sent'
              ? `Submission alert sent to ${TEACHER_EMAIL}. You will receive your result email once Teacher Omulando forwards your analyzed marks.`
              : `Recorded directly inside Teacher Omulando's portal (${TEACHER_EMAIL}) for review and forwarding.`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {nextTopicId && (
          <button
            type="button"
            data-testid="proceed-next-topic-btn"
            onClick={() => onProceedNextTopic(nextTopicId)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#c87d28] hover:bg-[#a8651b] text-white text-sm font-semibold rounded-md transition-colors whitespace-normal sm:whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14362b]"
          >
            <span>Proceed to Next Topic</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenStudentPortal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-sm font-semibold rounded-md transition-colors whitespace-normal sm:whitespace-nowrap cursor-pointer"
        >
          <FolderCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{canSeeScores ? 'View My Saved Results' : 'Open My Results & Redo Requests'}</span>
        </button>

        {onOpenFeedback && (
          <button
            type="button"
            onClick={onOpenFeedback}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-normal sm:whitespace-nowrap cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4 shrink-0 text-[#c87d28]" aria-hidden="true" />
            <span>Share Feedback</span>
          </button>
        )}

        {canSeeScores && mailtoHref && emailStatus !== 'sent' && (
          <a
            data-testid="mailto-dispatch-link"
            href={mailtoHref}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-normal sm:whitespace-nowrap"
          >
            <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Email Copy (Teacher &amp; Student)</span>
          </a>
        )}

        {onPrint && (
          <button
            type="button"
            data-testid="results-print-btn"
            onClick={onPrint}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-normal sm:whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0 text-[#14362b]" aria-hidden="true" />
            <span>Print Summary</span>
          </button>
        )}

        {isTeacher && onRetake && (
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-[#f8f7f3] text-[#14362b] border border-[#dde2df] text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-normal sm:whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Retake Topic (Teacher Preview)</span>
          </button>
        )}
      </div>
    </section>
  );
}
