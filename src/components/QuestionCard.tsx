import { memo } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { AssessmentQuestion } from '../data/topicPapers';
import type { GradedQuestionResult } from '../utils/assessment';

interface QuestionCardProps {
  question: AssessmentQuestion;
  index: number;
  value: number | string | undefined;
  isSubmitted: boolean;
  hideResults?: boolean;
  gradedResult?: GradedQuestionResult;
  onSelectMcq: (questionIndex: number, optionIndex: number) => void;
  onChangeWritten: (questionIndex: number, text: string) => void;
}

export const QuestionCard = memo(function QuestionCard({
  question,
  index,
  value,
  isSubmitted,
  hideResults = false,
  gradedResult,
  onSelectMcq,
  onChangeWritten,
}: QuestionCardProps) {
  const questionLabel = `Question ${index + 1}`;
  const typeLabel = question.type === 'mcq' ? 'Multiple Choice' : 'Structured Written';
  const revealFeedback = isSubmitted && !hideResults;

  return (
    <article
      data-testid={`question-card-${index}`}
      className="p-4 sm:p-6 bg-[#fcfcfa] border border-[#dde2df] rounded-lg space-y-4 min-w-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <div className="flex items-center gap-2 text-[#c87d28]">
          <span>{questionLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{typeLabel}</span>
        </div>
        <span className="font-mono tabular-nums text-[#4b5853]">
          {question.marks} Marks
        </span>
      </div>

      <h3 className="text-base font-semibold text-[#14362b] leading-snug break-words">
        {question.question}
      </h3>

      {question.type === 'mcq' ? (
        <fieldset className="space-y-2.5" disabled={isSubmitted}>
          <legend className="sr-only">{question.question}</legend>
          {question.options.map((opt, optIdx) => {
            const isChecked = value === optIdx;
            const isCorrectOption = revealFeedback && optIdx === question.answerIndex;
            const isWrongChosen = revealFeedback && isChecked && optIdx !== question.answerIndex;

            let optionBorder = 'border-[#dde2df] bg-white hover:border-[#1f4e3e]';
            if (isCorrectOption) {
              optionBorder = 'border-[#137333] bg-[#e6f4ea]/60';
            } else if (isWrongChosen) {
              optionBorder = 'border-[#c5221f] bg-[#fce8e6]/60';
            } else if (isChecked) {
              optionBorder = 'border-[#14362b] bg-[#f3f6f4]';
            }

            return (
              <label
                key={optIdx}
                className={`flex items-start gap-3 p-3.5 border rounded-md text-sm transition-colors ${
                  isSubmitted ? 'cursor-default' : 'cursor-pointer'
                } ${optionBorder}`}
              >
                <input
                  type="radio"
                  name={`question_${index}`}
                  value={optIdx}
                  checked={isChecked}
                  onChange={() => onSelectMcq(index, optIdx)}
                  className="mt-1 accent-[#14362b] shrink-0"
                />
                <span className="text-[#1c2421] leading-relaxed min-w-0 break-words">{opt}</span>
              </label>
            );
          })}
        </fieldset>
      ) : (
        <div>
          <label htmlFor={`written_${index}`} className="sr-only">
            Written response for {questionLabel}
          </label>
          <textarea
            id={`written_${index}`}
            value={typeof value === 'string' ? value : ''}
            disabled={isSubmitted}
            onChange={(e) => onChangeWritten(index, e.target.value)}
            placeholder="Write your clear, well-structured answer here..."
            rows={4}
            className="w-full p-3.5 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md text-[#1c2421] placeholder:text-[#4b5853]/70 focus:outline-none focus:border-[#c87d28] focus-visible:ring-2 focus-visible:ring-[#c87d28]/30 disabled:bg-[#f3f4f2] disabled:text-[#4b5853] resize-y"
          />
        </div>
      )}

      {revealFeedback && gradedResult && (
        <div
          data-testid={`question-feedback-${index}`}
          role="status"
          className={`p-4 rounded-md border text-sm space-y-1.5 ${
            gradedResult.passed
              ? 'bg-[#e6f4ea] border-[#137333]/30 text-[#137333]'
              : 'bg-[#fce8e6] border-[#c5221f]/30 text-[#c5221f]'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {gradedResult.passed ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {gradedResult.passed
                ? question.type === 'mcq'
                  ? 'Correct'
                  : 'Passed'
                : question.type === 'mcq'
                  ? 'Incorrect'
                  : 'Incomplete / Failed'}
              {' · '}
              <span className="font-mono tabular-nums">
                {gradedResult.earnedMarks}/{gradedResult.maxMarks} marks
              </span>
            </span>
          </div>
          <p className="text-[#1c2421] leading-relaxed">
            <strong className="font-semibold">Model Answer: </strong>
            {gradedResult.modelAnswer}
          </p>
        </div>
      )}
    </article>
  );
});
