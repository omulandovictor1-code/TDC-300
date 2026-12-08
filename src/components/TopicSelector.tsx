import { memo } from 'react';
import { Lock, CheckCircle2, Clock, RotateCcw } from 'lucide-react';
import type { TopicPaper } from '../data/topicPapers';
import { getTopicTotalMarks, isTopicUnlocked } from '../utils/assessment';

interface TopicSelectorProps {
  topics: TopicPaper[];
  activeTopicId: string;
  completedTopicIds: string[];
  submittedTopicIds: string[];
  approvedRedoTopicIds: string[];
  releasedTopicScores: Record<string, { earned: number; total: number }>;
  isTeacher: boolean;
  onSelectTopic: (topicId: string) => void;
}

export const TopicSelector = memo(function TopicSelector({
  topics,
  activeTopicId,
  completedTopicIds,
  submittedTopicIds,
  approvedRedoTopicIds,
  releasedTopicScores,
  isTeacher,
  onSelectTopic,
}: TopicSelectorProps) {
  return (
    <section
      id="topic-selector"
      aria-labelledby="topic-selector-heading"
      className="mb-8 no-print print:hidden"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <h2
          id="topic-selector-heading"
          className="font-display text-xl sm:text-2xl font-bold text-[#14362b]"
        >
          TDC 300 Sequential Assessment Topics
        </h2>
        <span className="text-xs font-medium text-[#4b5853]">
          One attempt per topic · 1 Hr 30 Mins each · Teacher approval required for redo
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {topics.map((topic, index) => {
          const isSelected = topic.id === activeTopicId;
          const totalMarks = getTopicTotalMarks(topic);
          const released = releasedTopicScores[topic.id];
          const hasSubmitted = submittedTopicIds.includes(topic.id);
          const redoApproved = approvedRedoTopicIds.includes(topic.id);
          const attemptLocked = !isTeacher && hasSubmitted && !redoApproved;
          const unlocked = isTopicUnlocked(topic.id, completedTopicIds, isTeacher);
          const prevTopicCode = index > 0 ? topics[index - 1].code : '';

          return (
            <button
              key={topic.id}
              type="button"
              disabled={!unlocked}
              aria-disabled={!unlocked}
              onClick={() => unlocked && onSelectTopic(topic.id)}
              aria-pressed={isSelected}
              className={`text-left p-4 rounded-lg border transition-colors flex flex-col justify-between gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c87d28] ${
                !unlocked
                  ? 'bg-[#f3f4f2] border-[#dde2df] text-[#4b5853] opacity-80 cursor-not-allowed'
                  : attemptLocked
                    ? 'bg-[#f9faf9] border-[#dde2df] hover:border-[#c87d28] cursor-pointer'
                    : isSelected
                      ? 'bg-[#fffcf7] border-[#c87d28] ring-1 ring-[#c87d28] cursor-pointer'
                      : 'bg-white border-[#dde2df] hover:border-[#1f4e3e] cursor-pointer'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#4b5853] mb-1.5">
                  <span className="font-semibold text-[#c87d28] flex items-center gap-1">
                    {(!unlocked || attemptLocked) && (
                      <Lock className="w-3.5 h-3.5 text-[#4b5853]" aria-hidden="true" />
                    )}
                    <span>{topic.code}</span>
                  </span>
                  <span className="font-mono tabular-nums">
                    {topic.questions.length} Qs · {totalMarks}m
                  </span>
                </div>
                <div className="font-semibold text-sm text-[#14362b] leading-snug">
                  {topic.title}
                </div>
              </div>

              <div className="text-xs text-[#4b5853] pt-2 border-t border-[#dde2df]/80">
                {!unlocked ? (
                  <span>Locked · Submit {prevTopicCode} first</span>
                ) : redoApproved ? (
                  <span className="font-semibold text-[#c87d28] inline-flex items-center gap-1">
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Redo Approved · Attempt Ready</span>
                  </span>
                ) : attemptLocked ? (
                  released ? (
                    <span className="font-semibold text-[#137333] font-mono tabular-nums inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Released: {released.earned}/{released.total} marks
                      </span>
                    </span>
                  ) : (
                    <span className="font-semibold text-[#c87d28] inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Submitted · Awaiting Analysis</span>
                    </span>
                  )
                ) : isSelected ? (
                  <span className="font-medium text-[#14362b]">Active paper</span>
                ) : (
                  <span>Unlocked · Click to attempt</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
});
