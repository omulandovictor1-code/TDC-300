import type { PrintableAssessmentSummaryData } from '../utils/assessment';

interface PrintableAssessmentSummaryProps {
  summary: PrintableAssessmentSummaryData;
}

export function PrintableAssessmentSummary({ summary }: PrintableAssessmentSummaryProps) {
  return (
    <section
      id="printable-assessment-summary"
      data-testid="printable-assessment-summary"
      aria-label="Printable Assessment Summary"
      className="hidden print-only-summary print:block bg-white text-[#1c2421] space-y-5"
    >
      <div className="border-b-2 border-[#14362b] pb-4 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4b5853]">
            TDC 300: Educational Technology &amp; Media · Teacher Omulando
          </p>
          <h2 className="font-display text-2xl font-bold text-[#14362b]">
            {summary.topicCode}: {summary.topicTitle}
          </h2>
          <p className="text-xs text-[#4b5853]">{summary.topicSubtitle}</p>
        </div>

        <div className="text-right shrink-0 space-y-1">
          <span className="inline-block px-2.5 py-1 border border-[#14362b] rounded text-[11px] font-semibold text-[#14362b]">
            {summary.statusLabel}
          </span>
          {summary.showScores && summary.earnedMarks !== null && summary.percentage !== null && (
            <p className="font-mono tabular-nums text-xl font-bold text-[#14362b]">
              {summary.earnedMarks} / {summary.totalMarks} ({summary.percentage}%)
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 border border-[#dde2df] rounded-md p-3.5 text-xs">
        <div>
          <span className="text-[#4b5853] block">Candidate</span>
          <strong className="text-[#14362b]">{summary.studentName}</strong>
        </div>
        <div>
          <span className="text-[#4b5853] block">Email</span>
          <strong className="text-[#14362b] break-all">{summary.studentEmail}</strong>
        </div>
        <div>
          <span className="text-[#4b5853] block">Phone</span>
          <strong className="text-[#14362b] font-mono tabular-nums">{summary.studentPhone}</strong>
        </div>
        <div>
          <span className="text-[#4b5853] block">Completion</span>
          <strong className="text-[#14362b] font-mono tabular-nums">
            {summary.answeredCount} / {summary.totalQuestions} answered ({summary.totalMarks} marks)
          </strong>
        </div>
        <div>
          <span className="text-[#4b5853] block">Timer / Integrity</span>
          <strong className="text-[#14362b] font-mono tabular-nums">
            {summary.timerRemainingFormatted} left · {summary.violationCount} violations
          </strong>
        </div>
        {summary.verificationCode && (
          <div>
            <span className="text-[#4b5853] block">Verification Pass</span>
            <strong className="text-[#14362b] font-mono">{summary.verificationCode}</strong>
          </div>
        )}
      </div>

      {summary.teacherComment && (
        <div className="border border-[#14362b]/30 rounded-md p-3.5 text-xs space-y-1">
          <p className="font-semibold text-[#14362b]">Teacher Omulando Remarks</p>
          <p className="text-[#1c2421] leading-relaxed">{summary.teacherComment}</p>
        </div>
      )}

      <div className="space-y-3">
        {summary.questions.map((item) => (
          <article
            key={item.questionNumber}
            className="border border-[#dde2df] rounded-md p-3.5 space-y-2 break-inside-avoid"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-semibold border-b border-[#dde2df]/80 pb-1.5">
              <span className="text-[#14362b]">
                Question {item.questionNumber} · {item.typeLabel}
              </span>
              <span className="font-mono tabular-nums text-[#4b5853]">
                {item.earnedMarks !== null
                  ? `${item.earnedMarks} / ${item.marks} marks · ${item.passed ? 'PASS' : 'REVIEW'}`
                  : `${item.marks} marks`}
              </span>
            </div>

            <p className="text-sm font-semibold text-[#14362b] leading-snug">
              {item.questionText}
            </p>

            <div className="text-xs text-[#1c2421] bg-[#f8f7f3] border border-[#dde2df] rounded p-2.5">
              <span className="font-semibold text-[#4b5853] block mb-0.5">
                Recorded Response:
              </span>
              <p
                className={`whitespace-pre-wrap break-words ${
                  item.isAnswered ? 'text-[#1c2421]' : 'italic text-[#4b5853]'
                }`}
              >
                {item.recordedResponse}
              </p>
            </div>

            {item.modelAnswer && (
              <p className="text-xs text-[#1c2421] leading-relaxed pt-0.5">
                <strong className="text-[#14362b]">Model Answer: </strong>
                {item.modelAnswer}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
