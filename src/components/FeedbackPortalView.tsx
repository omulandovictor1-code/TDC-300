import { useState, type FormEvent } from 'react';
import {
  MessageSquarePlus,
  Star,
  Send,
  CheckCircle2,
  AlertCircle,
  MessageCircleReply,
} from 'lucide-react';
import {
  FEEDBACK_CATEGORY_LABELS,
  validateFeedbackInput,
  type FeedbackCategory,
  type StoredFeedback,
} from '../utils/assessment';
import { TEACHER_EMAIL } from '../data/topicPapers';

interface FeedbackPortalViewProps {
  studentName: string;
  studentEmail: string;
  feedbackList: StoredFeedback[];
  submitting: boolean;
  onSubmitFeedback: (
    category: FeedbackCategory,
    rating: number,
    message: string
  ) => Promise<void>;
}

const CATEGORY_ENTRIES = Object.entries(FEEDBACK_CATEGORY_LABELS) as [
  FeedbackCategory,
  string,
][];

export function FeedbackPortalView({
  studentName,
  studentEmail,
  feedbackList,
  submitting,
  onSubmitFeedback,
}: FeedbackPortalViewProps) {
  const [category, setCategory] = useState<FeedbackCategory>('general');
  const [rating, setRating] = useState<number>(5);
  const [message, setMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<boolean>(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSentNotice(false);
    const validationError = validateFeedbackInput(category, rating, message);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    try {
      await onSubmitFeedback(category, rating, message.trim());
      setMessage('');
      setRating(5);
      setCategory('general');
      setSentNotice(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save your feedback right now. Please try again.'
      );
    }
  };

  return (
    <section
      data-testid="feedback-portal-view"
      aria-labelledby="feedback-portal-heading"
      className="space-y-6"
    >
      <div className="bg-white border border-[#dde2df] rounded-lg p-4 sm:p-8 space-y-6 min-w-0">
        <div className="border-b border-[#dde2df] pb-4 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#c87d28]">
            <MessageSquarePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Share Feedback Directly with Teacher Omulando</span>
          </div>
          <h2
            id="feedback-portal-heading"
            className="font-display text-2xl font-bold text-[#14362b]"
          >
            Course &amp; Portal Feedback
          </h2>
          <p className="text-sm text-[#4b5853]">
            Share comments, topic questions, or improvement suggestions for TDC 300. Every submission is delivered automatically to{' '}
            <strong className="text-[#14362b]">{TEACHER_EMAIL}</strong> and Teacher replies appear right here.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-md bg-[#fce8e6] border border-[#c5221f]/30 text-xs font-medium text-[#c5221f] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {sentNotice && (
          <div
            role="status"
            className="p-3.5 rounded-md bg-[#eef5f1] border border-[#137333]/30 text-xs font-semibold text-[#137333] flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Thank you, {studentName}! Your feedback has been saved and shared with Teacher Omulando.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="feedback-category"
                className="block text-sm font-semibold text-[#14362b] mb-1.5"
              >
                Topic or Portal Area
              </label>
              <select
                id="feedback-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md text-[#1c2421] focus:outline-none focus:border-[#c87d28]"
              >
                {CATEGORY_ENTRIES.map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-sm font-semibold text-[#14362b] mb-1.5">
                Experience Rating
              </span>
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="radiogroup"
                aria-label="Course experience rating from 1 to 5 stars"
              >
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const selected = starValue <= rating;
                  return (
                    <button
                      key={starValue}
                      type="button"
                      onClick={() => setRating(starValue)}
                      aria-label={`Rate ${starValue} out of 5 stars`}
                      aria-pressed={rating === starValue}
                      className={`inline-flex items-center gap-1 px-3 py-2 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#fcf6eb] border-[#c87d28] text-[#14362b]'
                          : 'bg-white border-[#dde2df] text-[#4b5853] hover:bg-[#f8f7f3]'
                      }`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          selected ? 'fill-[#c87d28] text-[#c87d28]' : 'text-[#9aa39f]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{starValue}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="feedback-message"
                className="block text-sm font-semibold text-[#14362b]"
              >
                Your Feedback or Suggestion
              </label>
              <span className="text-xs font-mono tabular-nums text-[#4b5853]">
                {message.length}/1000
              </span>
            </div>
            <textarea
              id="feedback-message"
              rows={4}
              maxLength={1000}
              required
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Write what worked well, any unclear question or note section, or suggestions for Teacher Omulando..."
              className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md text-[#1c2421] focus:outline-none focus:border-[#c87d28]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#4b5853]">
              Sending as <strong className="text-[#14362b]">{studentName}</strong> ({studentEmail})
            </p>
            <button
              type="submit"
              disabled={submitting}
              data-testid="submit-feedback-btn"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#c87d28] hover:bg-[#a8651b] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{submitting ? 'Sending Feedback...' : 'Submit Feedback'}</span>
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-[#dde2df] rounded-lg p-4 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dde2df] pb-3">
          <h3 className="font-display text-lg font-bold text-[#14362b]">
            My Submitted Feedback ({feedbackList.length})
          </h3>
          <span className="text-xs text-[#4b5853]">
            Teacher replies appear automatically below each entry
          </span>
        </div>

        {feedbackList.length === 0 ? (
          <p className="text-sm text-[#4b5853] py-4">
            You have not submitted any feedback yet. Use the form above anytime to share comments with Teacher Omulando.
          </p>
        ) : (
          <div className="space-y-3">
            {feedbackList.map((entry) => (
              <article
                key={entry.id}
                className="p-4 rounded-md border border-[#dde2df] bg-[#fcfcfa] space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#14362b]">
                    {FEEDBACK_CATEGORY_LABELS[entry.category] ?? entry.category}
                  </span>
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-flex items-center gap-0.5 font-mono font-semibold text-[#c87d28]"
                      aria-label={`Rated ${entry.rating} out of 5`}
                    >
                      {Array.from({ length: entry.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="w-3.5 h-3.5 fill-[#c87d28] text-[#c87d28]"
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                    <span className="font-mono text-[#4b5853]">
                      {new Date(entry.createdAtMs).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-[#1c2421] leading-relaxed whitespace-pre-wrap break-words">
                  {entry.message}
                </p>

                {entry.teacherReply ? (
                  <div className="p-3 rounded bg-[#eef5f1] border border-[#137333]/25 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#137333]">
                      <MessageCircleReply className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Reply from Teacher Omulando</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#14362b] leading-relaxed whitespace-pre-wrap break-words">
                      {entry.teacherReply}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#4b5853] italic">
                    Delivered to Teacher Omulando · Waiting for optional teacher note
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
