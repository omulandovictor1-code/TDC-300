import { BarChart3 } from 'lucide-react';
import type { CoverageAnalytics } from '../utils/assessment';

interface CoverageTrackingGraphProps {
  analytics: CoverageAnalytics;
  currentTopicCode?: string;
}

export function CoverageTrackingGraph({
  analytics,
  currentTopicCode,
}: CoverageTrackingGraphProps) {
  return (
    <section
      data-testid="coverage-tracking-graph"
      aria-label="Topic and question coverage tracking graph"
      className="bg-white border border-[#dde2df] rounded-lg p-4 sm:p-6 space-y-5 min-w-0"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#dde2df] pb-3.5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-[#14362b]">
            <BarChart3 className="w-4 h-4 shrink-0 text-[#c87d28]" aria-hidden="true" />
            <h4 className="font-display text-base sm:text-lg font-bold">
              Topic &amp; Question Coverage Graph
            </h4>
          </div>
          <p className="text-xs text-[#4b5853]">
            Live syllabus progress across all {analytics.totalTopicsCount} topics and{' '}
            {analytics.totalCourseQuestionsCount} course questions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
          <div className="px-2.5 py-1 rounded bg-[#f8f7f3] border border-[#dde2df] text-[#14362b] font-semibold">
            Topics: {analytics.topicsCompletedCount}/{analytics.totalTopicsCount} (
            {analytics.courseTopicCoveragePct}%)
          </div>
          <div className="px-2.5 py-1 rounded bg-[#f8f7f3] border border-[#dde2df] text-[#c87d28] font-semibold">
            Questions: {analytics.questionsCoveredCount}/{analytics.totalCourseQuestionsCount} (
            {analytics.courseQuestionCoveragePct}%)
          </div>
        </div>
      </div>

      {/* Topic Coverage Bar Graph */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-[#14362b]">
          Topic Coverage &amp; Score Mastery
        </p>
        <div className="space-y-2.5">
          {analytics.topicBars.map((bar) => {
            const widthPct =
              bar.status === 'pending'
                ? 0
                : bar.status === 'submitted-pending'
                  ? 100
                  : Math.max(8, Math.min(100, bar.percentage));
            const barColor =
              bar.status === 'pending'
                ? 'bg-[#dde2df]'
                : bar.status === 'submitted-pending'
                  ? 'bg-[#c87d28]/70'
                  : bar.status === 'current'
                    ? 'bg-[#c87d28]'
                    : 'bg-[#14362b]';

            return (
              <div key={bar.topicId} className="space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#14362b]">
                    {bar.code}: <span className="font-normal text-[#4b5853]">{bar.title}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[#4b5853] shrink-0">
                    {bar.status === 'pending'
                      ? `0/${bar.totalQuestions} Qs · Pending`
                      : bar.status === 'submitted-pending'
                        ? `${bar.totalQuestions}/${bar.totalQuestions} Qs · Awaiting Teacher Analysis`
                        : `${bar.totalQuestions}/${bar.totalQuestions} Qs · ${bar.earnedMarks}/${bar.totalMarks}m (${bar.percentage}%)`}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={
                    bar.status === 'submitted-pending'
                      ? `${bar.code} submitted awaiting analysis`
                      : `${bar.code} mastery ${bar.percentage}%`
                  }
                  aria-valuenow={bar.status === 'submitted-pending' ? 100 : bar.percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-3 w-full rounded bg-[#f1f3f1] overflow-hidden border border-[#dde2df]/80"
                >
                  <div
                    className={`h-full rounded transition-all duration-300 ${barColor}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Question-by-Question Bar Graph for the Just-Submitted Topic */}
      {analytics.questionBars.length > 0 && (
        <div className="pt-4 border-t border-[#dde2df] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="font-semibold text-[#14362b]">
              {currentTopicCode ? `${currentTopicCode} Question Breakdown (Q1–Q${analytics.questionBars.length})` : 'Question Breakdown'}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-[#4b5853] font-mono tabular-nums">
              <span>
                MCQs: {analytics.currentTopicMcqPassed}/{analytics.currentTopicMcqTotal} passed
              </span>
              <span>·</span>
              <span>
                Written: {analytics.currentTopicWrittenPassed}/
                {analytics.currentTopicWrittenTotal} passed
              </span>
            </div>
          </div>

          <div
            className="grid grid-cols-5 sm:grid-cols-15 gap-1.5 sm:gap-2 items-end pt-2"
            aria-label="Per-question score chart"
          >
            {analytics.questionBars.map((qb) => {
              const heightPx = Math.max(8, Math.round((qb.percentage / 100) * 72));
              const fillClass = qb.passed
                ? 'bg-[#137333]'
                : qb.earnedMarks > 0
                  ? 'bg-[#c87d28]'
                  : 'bg-[#c5221f]/80';

              return (
                <div
                  key={qb.questionNumber}
                  title={`Q${qb.questionNumber} (${qb.type.toUpperCase()}): ${qb.earnedMarks}/${qb.maxMarks} marks (${qb.percentage}%)`}
                  aria-label={`Question ${qb.questionNumber}: ${qb.earnedMarks} out of ${qb.maxMarks} marks`}
                  className="flex flex-col items-center gap-1 min-w-0"
                >
                  <span className="text-[10px] font-mono tabular-nums text-[#4b5853] leading-none">
                    {qb.earnedMarks}/{qb.maxMarks}
                  </span>
                  <div className="w-full h-[74px] bg-[#f8f7f3] border border-[#dde2df] rounded-sm flex items-end justify-center p-0.5">
                    <div
                      className={`w-full rounded-xs ${fillClass}`}
                      style={{ height: `${heightPx}px` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-[#14362b] leading-none">
                    Q{qb.questionNumber}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#4b5853]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#137333]" aria-hidden="true" />
              Passed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#c87d28]" aria-hidden="true" />
              Partial marks
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#c5221f]/80" aria-hidden="true" />
              Missed / 0 marks
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
