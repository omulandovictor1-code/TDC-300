import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GitCommitHorizontal,
  Lock,
  RotateCcw,
  Search,
} from 'lucide-react';
import { LECTURE_NOTES, type LectureNoteTopic } from '../data/lectureNotes';
import { TOPIC_PAPERS } from '../data/topicPapers';
import {
  buildNotesStudyAnalytics,
  getPaperIdForLectureTopic,
  isAttemptLockedForStudent,
  isTopicUnlocked,
  LECTURE_TOPIC_GRAPHICS,
  type StoredSubmission,
} from '../utils/assessment';

interface LectureNotesPanelProps {
  audienceLabel: 'Student Portal' | 'Teacher Portal';
  studentUid?: string;
  isTeacher?: boolean;
  completedTopicIds?: string[];
  submittedTopicIds?: string[];
  approvedRedoTopicIds?: string[];
  submissions?: StoredSubmission[];
  onAttemptTopicQuestions?: (topicId: string) => void;
  onOpenStudentPortal?: () => void;
}

export function LectureNotesPanel({
  audienceLabel,
  studentUid = 'guest',
  isTeacher = false,
  completedTopicIds = [],
  submittedTopicIds = [],
  approvedRedoTopicIds = [],
  submissions = [],
  onAttemptTopicQuestions,
  onOpenStudentPortal,
}: LectureNotesPanelProps) {
  const [selectedTopicId, setSelectedTopicId] = useState<string>(LECTURE_NOTES[0].id);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const deferredQuery = useDeferredValue(searchQuery);
  const [readNoteNumbers, setReadNoteNumbers] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(`tdc300_read_notes_${studentUid}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((n): n is number => typeof n === 'number' && Number.isInteger(n))
        : [];
    } catch {
      return [];
    }
  });
  const [revealedTopicNumbers, setRevealedTopicNumbers] = useState<number[]>([]);
  const graphSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`tdc300_read_notes_${studentUid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setReadNoteNumbers(
            parsed.filter((n): n is number => typeof n === 'number' && Number.isInteger(n))
          );
          return;
        }
      }
      setReadNoteNumbers([]);
    } catch {
      setReadNoteNumbers([]);
    }
  }, [studentUid]);

  const markTopicAsReadAndShowGraph = useCallback(
    (topicNumber: number) => {
      setReadNoteNumbers((prev) => {
        const next = prev.includes(topicNumber) ? prev : [...prev, topicNumber];
        try {
          localStorage.setItem(`tdc300_read_notes_${studentUid}`, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });
      setRevealedTopicNumbers((prev) =>
        prev.includes(topicNumber) ? prev : [...prev, topicNumber]
      );
      window.setTimeout(() => {
        graphSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    },
    [studentUid]
  );

  const filteredTopics = useMemo<LectureNoteTopic[]>(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return LECTURE_NOTES;
    return LECTURE_NOTES.filter((topic) => {
      if (
        topic.title.toLowerCase().includes(q) ||
        topic.label.toLowerCase().includes(q)
      ) {
        return true;
      }
      return topic.sections.some((sec) => {
        if (sec.heading.toLowerCase().includes(q)) return true;
        if (
          sec.paragraphs?.some(
            (p) =>
              p.body.toLowerCase().includes(q) ||
              (p.lead?.toLowerCase().includes(q) ?? false)
          )
        ) {
          return true;
        }
        if (
          sec.bullets?.some(
            (b) =>
              b.text.toLowerCase().includes(q) ||
              (b.label?.toLowerCase().includes(q) ?? false)
          )
        ) {
          return true;
        }
        if (
          sec.table?.rows.some((row) =>
            row.some((cell) => cell.toLowerCase().includes(q))
          )
        ) {
          return true;
        }
        if (
          sec.closingNote &&
          (sec.closingNote.body.toLowerCase().includes(q) ||
            (sec.closingNote.lead?.toLowerCase().includes(q) ?? false))
        ) {
          return true;
        }
        return false;
      });
    });
  }, [deferredQuery]);

  const activeTopic =
    filteredTopics.find((t) => t.id === selectedTopicId) ??
    filteredTopics[0] ??
    LECTURE_NOTES[0];

  const isTopicRead = readNoteNumbers.includes(activeTopic.topicNumber);
  const showGraphicalView =
    isTopicRead || revealedTopicNumbers.includes(activeTopic.topicNumber);

  const notesAnalytics = useMemo(
    () =>
      buildNotesStudyAnalytics(
        LECTURE_NOTES,
        readNoteNumbers,
        TOPIC_PAPERS,
        completedTopicIds,
        submittedTopicIds,
        approvedRedoTopicIds,
        submissions,
        isTeacher,
        !isTeacher
      ),
    [
      approvedRedoTopicIds,
      completedTopicIds,
      isTeacher,
      readNoteNumbers,
      submissions,
      submittedTopicIds,
    ]
  );

  const topicGraphic =
    LECTURE_TOPIC_GRAPHICS[activeTopic.topicNumber] ?? LECTURE_TOPIC_GRAPHICS[1];
  const mappedPaperId = getPaperIdForLectureTopic(activeTopic.topicNumber);
  const mappedPaper =
    TOPIC_PAPERS.find((p) => p.id === mappedPaperId) ?? TOPIC_PAPERS[0];
  const mappedPaperIdx = TOPIC_PAPERS.findIndex((p) => p.id === mappedPaper.id);
  const prerequisitePaper = mappedPaperIdx > 0 ? TOPIC_PAPERS[mappedPaperIdx - 1] : null;
  const isPaperUnlocked = isTopicUnlocked(mappedPaper.id, completedTopicIds, isTeacher);
  const isAttemptLocked = isAttemptLockedForStudent(
    mappedPaper.id,
    submissions,
    approvedRedoTopicIds,
    isTeacher
  );
  const isRedoApproved = approvedRedoTopicIds.includes(mappedPaper.id);
  const mcqCount = mappedPaper.questions.filter((q) => q.type === 'mcq').length;
  const writtenCount = mappedPaper.questions.length - mcqCount;
  const mcqMarks = mappedPaper.questions
    .filter((q) => q.type === 'mcq')
    .reduce((sum, q) => sum + q.marks, 0);
  const totalPaperMarks = mappedPaper.questions.reduce((sum, q) => sum + q.marks, 0);
  const writtenMarks = totalPaperMarks - mcqMarks;
  const mcqMarkPct =
    totalPaperMarks > 0 ? Math.round((mcqMarks / totalPaperMarks) * 100) : 50;

  return (
    <section
      data-testid="lecture-notes-panel"
      aria-labelledby="lecture-notes-heading"
      className="space-y-6"
    >
      <div className="bg-white border border-[#dde2df] rounded-lg p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#dde2df] pb-5">
          <div>
            <p className="text-xs font-semibold text-[#c87d28] mb-1">
              {audienceLabel} · Official Course Reference
            </p>
            <h2
              id="lecture-notes-heading"
              className="font-display text-2xl font-bold text-[#14362b]"
            >
              TDC 300 Lecture Notes (Topics 1–9)
            </h2>
            <p className="text-sm text-[#4b5853] mt-1">
              Read each topic&apos;s notes, unlock its graphical summary chart, and jump straight into the corresponding assessment questions.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            <div className="px-3 py-2 rounded-md bg-[#eef5f1] border border-[#137333]/25 text-xs font-mono tabular-nums font-semibold text-[#14362b] whitespace-nowrap">
              Notes Read: {notesAnalytics.readCount}/{notesAnalytics.totalNotesCount} (
              {notesAnalytics.readPercentage}%)
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-[#4b5853] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="notes-search-input" className="sr-only">
                Search lecture notes
              </label>
              <input
                id="notes-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes (e.g., ASSURE, OER, Berlo)..."
                className="w-full pl-9 pr-3 py-2 text-base sm:text-sm bg-white border border-[#dde2df] rounded-md text-[#1c2421] focus:outline-none focus:border-[#c87d28]"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredTopics.map((topic) => {
            const isSelected = topic.id === activeTopic.id;
            const readDone = readNoteNumbers.includes(topic.topicNumber);
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedTopicId(topic.id)}
                aria-pressed={isSelected}
                className={`text-left px-3.5 py-2.5 rounded-md border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c87d28] ${
                  isSelected
                    ? 'bg-[#14362b] text-white border-[#14362b]'
                    : 'bg-[#fcfcfa] text-[#14362b] border-[#dde2df] hover:border-[#1f4e3e]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`text-[11px] font-semibold ${
                      isSelected ? 'text-[#f4c483]' : 'text-[#c87d28]'
                    }`}
                  >
                    Topic {topic.topicNumber}
                  </p>
                  {readDone && (
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                        isSelected ? 'text-[#a7e3b9]' : 'text-[#137333]'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Read</span>
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm font-semibold leading-snug mt-0.5">
                  {topic.title}
                </p>
              </button>
            );
          })}
        </div>

        {filteredTopics.length === 0 && (
          <div className="p-6 text-center border border-[#dde2df] rounded-md bg-[#fcfcfa]">
            <p className="text-sm font-medium text-[#4b5853]">
              No lecture note topics matched &ldquo;{searchQuery}&rdquo;. Showing Topic 1 instead or clear your search.
            </p>
          </div>
        )}
      </div>

      <article
        data-testid={`lecture-topic-${activeTopic.topicNumber}`}
        className="bg-white border border-[#dde2df] rounded-lg overflow-hidden"
      >
        <div className="bg-gradient-to-br from-[#14362b] to-[#1f4e3e] text-white px-6 py-6 sm:px-8 sm:py-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#f4c483] mb-1.5 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{activeTopic.label}</span>
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              {activeTopic.title}
            </h3>
          </div>

          <span className="px-3 py-1.5 rounded bg-white/10 border border-white/20 text-xs font-mono text-white">
            Maps to {mappedPaper.code} ({mappedPaper.questions.length} Qs · {totalPaperMarks}m)
          </span>
        </div>

        <div className="p-4 sm:p-8 space-y-5 sm:space-y-6">
          {activeTopic.sections.map((section) => (
            <section
              key={section.id}
              className="border border-[#dde2df] rounded-lg p-4 sm:p-6 bg-[#fcfcfa] space-y-3 min-w-0"
            >
              <h4 className="font-display text-lg font-bold text-[#14362b] border-b-2 border-[#c87d28] pb-1.5">
                {section.heading}
              </h4>

              {section.paragraphs?.map((para, pIdx) => (
                <p key={pIdx} className="text-sm text-[#1c2421] leading-relaxed">
                  {para.lead && (
                    <strong className="font-semibold text-[#14362b] mr-1">
                      {para.lead}
                    </strong>
                  )}
                  {para.body}
                </p>
              ))}

              {section.bullets && section.bullets.length > 0 && (
                <ul className="list-disc pl-5 space-y-2 text-sm text-[#1c2421] leading-relaxed">
                  {section.bullets.map((bullet, bIdx) => (
                    <li key={bIdx}>
                      {bullet.label && (
                        <strong className="font-semibold text-[#14362b]">
                          {bullet.label}:{' '}
                        </strong>
                      )}
                      {bullet.text}
                    </li>
                  ))}
                </ul>
              )}

              {section.table && (
                <div className="overflow-x-auto max-w-full rounded border border-[#dde2df]">
                  <table className="w-full min-w-[440px] border-collapse text-sm text-left">
                    <thead>
                      <tr>
                        {section.table.headers.map((header) => (
                          <th
                            key={header}
                            className="bg-[#14362b] text-white font-semibold px-3.5 py-2.5 border border-[#14362b]"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={rIdx % 2 === 0 ? 'bg-white' : 'bg-[#f8f7f3]'}
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-3.5 py-2.5 border border-[#dde2df] text-[#1c2421] align-top"
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {section.closingNote && (
                <p className="text-sm text-[#1c2421] leading-relaxed pt-1">
                  {section.closingNote.lead && (
                    <strong className="font-semibold text-[#14362b] mr-1">
                      {section.closingNote.lead}
                    </strong>
                  )}
                  {section.closingNote.body}
                </p>
              )}
            </section>
          ))}

          {/* Post-Notes Milestone Bar */}
          <div
            data-testid="notes-completion-cta"
            className="border border-[#c87d28]/45 rounded-lg p-5 sm:p-6 bg-[#fcf6eb] flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#c87d28]">
                {isTopicRead
                  ? `Topic ${activeTopic.topicNumber} Notes Completed`
                  : `Finished Reading Topic ${activeTopic.topicNumber}?`}
              </p>
              <h4 className="font-display text-lg font-bold text-[#14362b]">
                {showGraphicalView
                  ? `Graphical Concept Map & ${mappedPaper.code} Questions Ready`
                  : `Complete Topic ${activeTopic.topicNumber} to View Graphical Summary & Attempt Questions`}
              </h4>
              <p className="text-xs sm:text-sm text-[#4b5853]">
                {showGraphicalView
                  ? 'Review the visual framework and syllabus coverage chart below, then proceed directly to the questions.'
                  : 'Click the button to mark these notes as read, reveal the interactive topic graph, and launch the topic questions.'}
              </p>
            </div>

            <button
              type="button"
              data-testid="complete-notes-show-graph-btn"
              onClick={() => markTopicAsReadAndShowGraph(activeTopic.topicNumber)}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer shrink-0"
            >
              {isTopicRead ? (
                <>
                  <BarChart3 className="w-4 h-4 shrink-0 text-[#f4c483]" aria-hidden="true" />
                  <span>Notes Read · Refresh Graphical View</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#f4c483]" aria-hidden="true" />
                  <span>Mark Notes Read &amp; Show Graphical View</span>
                </>
              )}
            </button>
          </div>
        </div>
      </article>

      {/* Post-Notes Graphical View + Direct Attempt Questions Section */}
      {showGraphicalView && (
        <section
          ref={graphSectionRef}
          data-testid="notes-graphical-summary"
          aria-labelledby="notes-graphic-heading"
          className="bg-white border border-[#14362b]/25 border-t-4 border-t-[#c87d28] rounded-lg p-5 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#dde2df] pb-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#c87d28] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>GRAPHICAL STUDY SUMMARY · TOPIC {activeTopic.topicNumber}</span>
              </p>
              <h3
                id="notes-graphic-heading"
                className="font-display text-xl sm:text-2xl font-bold text-[#14362b]"
              >
                {topicGraphic.diagramTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#4b5853]">{topicGraphic.subtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
              <span className="px-3 py-1.5 rounded bg-[#eef5f1] border border-[#137333]/30 text-[#137333] font-semibold">
                Topics Read: {notesAnalytics.readCount}/{notesAnalytics.totalNotesCount} (
                {notesAnalytics.readPercentage}%)
              </span>
              <span className="px-3 py-1.5 rounded bg-[#f8f7f3] border border-[#dde2df] text-[#14362b] font-semibold">
                {mappedPaper.code}: {mappedPaper.questions.length} Qs · {totalPaperMarks} Marks
              </span>
            </div>
          </div>

          {/* 1. Interactive Visual Flow Diagram for this Topic */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#14362b] flex items-center gap-1.5">
              <GitCommitHorizontal className="w-4 h-4 text-[#c87d28]" aria-hidden="true" />
              <span>Visual Concept Flow Diagram (Topic {activeTopic.topicNumber})</span>
            </p>
            <div
              data-testid="topic-concept-flow-diagram"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
            >
              {topicGraphic.flowSteps.map((step, idx) => (
                <div
                  key={step.label}
                  className="relative p-4 rounded-lg bg-[#fcfcfa] border border-[#dde2df] flex flex-col justify-between gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#14362b] text-[#f4c483] font-mono text-xs font-bold">
                      {idx + 1}
                    </span>
                    {idx < topicGraphic.flowSteps.length - 1 && (
                      <ArrowRight
                        className="w-4 h-4 text-[#c87d28] hidden lg:block"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="text-sm font-bold text-[#14362b]">{step.label}</p>
                  <p className="text-xs text-[#4b5853] leading-relaxed">{step.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Side-by-Side Graphical Charts: Exam Weighting & All 9 Topics Progress Graph */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-[#dde2df]">
            {/* Left Chart: Key Topic Emphasis + Question Composition */}
            <div className="space-y-4">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#14362b]">
                  Topic {activeTopic.topicNumber} Key Exam Focus Areas
                </p>
                <div className="space-y-2.5">
                  {topicGraphic.conceptBars.map((cb) => (
                    <div key={cb.label} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#1c2421]">{cb.label}</span>
                        <span className="font-mono tabular-nums text-[#c87d28] font-semibold">
                          {cb.focusWeightPct}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded bg-[#f1f3f1] overflow-hidden border border-[#dde2df]/80">
                        <div
                          className="h-full rounded bg-[#c87d28]"
                          style={{ width: `${cb.focusWeightPct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-md bg-[#f8f7f3] border border-[#dde2df] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#14362b]">
                    {mappedPaper.code} Question Marks Distribution ({totalPaperMarks} Marks)
                  </span>
                  <span className="font-mono tabular-nums text-[#4b5853]">
                    {mcqCount} MCQs ({mcqMarks}m) · {writtenCount} Written ({writtenMarks}m)
                  </span>
                </div>
                <div
                  className="h-4 w-full rounded overflow-hidden flex border border-[#dde2df]"
                  role="img"
                  aria-label={`${mcqMarks} MCQ marks and ${writtenMarks} written marks`}
                >
                  <div
                    className="bg-[#14362b] h-full"
                    style={{ width: `${mcqMarkPct}%` }}
                    title={`MCQs: ${mcqMarks} marks`}
                  />
                  <div
                    className="bg-[#c87d28] h-full flex-1"
                    title={`Structured Written: ${writtenMarks} marks`}
                  />
                </div>
                <div className="flex items-center gap-4 text-[11px] text-[#4b5853]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#14362b]" aria-hidden="true" />
                    Multiple Choice ({mcqMarks}m)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#c87d28]" aria-hidden="true" />
                    Structured Written ({writtenMarks}m)
                  </span>
                </div>
              </div>
            </div>

            {/* Right Chart: 9-Topic Notes Reading & Assessment Coverage Graph */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <p className="font-semibold text-[#14362b]">
                  Course Notes &amp; Assessment Graph (Topics 1–9)
                </p>
                <span className="font-mono tabular-nums text-[#4b5853]">
                  {notesAnalytics.readCount}/9 Read
                </span>
              </div>
              <div className="space-y-2">
                {notesAnalytics.perNoteBars.map((bar) => {
                  const pct = bar.submitted ? 100 : bar.isRead ? 60 : 12;
                  const fillClass = bar.submitted
                    ? 'bg-[#137333]'
                    : bar.isRead
                      ? 'bg-[#c87d28]'
                      : 'bg-[#dde2df]';

                  return (
                    <div key={bar.topicNumber} className="space-y-0.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`truncate ${
                            bar.topicNumber === activeTopic.topicNumber
                              ? 'font-bold text-[#14362b]'
                              : 'font-medium text-[#4b5853]'
                          }`}
                        >
                          Topic {bar.topicNumber}: {bar.title}
                        </span>
                        <span className="font-mono tabular-nums text-[#4b5853] shrink-0">
                          {bar.submitted
                            ? `${bar.mappedPaperCode} · Submitted`
                            : bar.isRead
                              ? `Read · ${bar.totalQuestions} Qs Ready`
                              : 'Unread'}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded bg-[#f1f3f1] overflow-hidden border border-[#dde2df]/80">
                        <div
                          className={`h-full rounded transition-all duration-300 ${fillClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Direct Call to Attempt Questions for This Topic */}
          {onAttemptTopicQuestions && (
            <div className="p-4 sm:p-5 rounded-lg bg-[#eef5f1] border border-[#137333]/30 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-semibold text-[#14362b]">
                  {mappedPaper.code}: {mappedPaper.title}
                </p>
                <p className="text-xs sm:text-sm text-[#4b5853]">
                  {isRedoApproved
                    ? `Your redo request for ${mappedPaper.code} is approved. Attempt now to submit updated answers.`
                    : isAttemptLocked
                      ? `You already submitted your single allowed attempt for ${mappedPaper.code}. Open My Results to check release status or request a redo.`
                      : !isPaperUnlocked && prerequisitePaper
                        ? `Sequential progression: submit ${prerequisitePaper.code} first to unlock ${mappedPaper.code}.`
                        : `Ready to test your understanding of Topic ${activeTopic.topicNumber}? Start ${mappedPaper.code} (${mappedPaper.questions.length} questions, ${totalPaperMarks} marks).`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isAttemptLocked ? (
                  onOpenStudentPortal && (
                    <button
                      type="button"
                      data-testid="notes-attempt-questions-btn"
                      onClick={onOpenStudentPortal}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-sm font-semibold rounded-md cursor-pointer"
                    >
                      <Lock className="w-4 h-4 shrink-0 text-[#f4c483]" aria-hidden="true" />
                      <span>View Status / Request Redo</span>
                    </button>
                  )
                ) : !isPaperUnlocked && prerequisitePaper ? (
                  <button
                    type="button"
                    data-testid="notes-attempt-questions-btn"
                    onClick={() => onAttemptTopicQuestions(prerequisitePaper.id)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#14362b] hover:bg-[#1f4e3e] text-white text-sm font-semibold rounded-md cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Open Prerequisite ({prerequisitePaper.code})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="notes-attempt-questions-btn"
                    onClick={() => onAttemptTopicQuestions(mappedPaper.id)}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#c87d28] hover:bg-[#a8651b] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    {isRedoApproved ? (
                      <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {isRedoApproved
                        ? `Start Approved Redo (${mappedPaper.code})`
                        : `Attempt ${mappedPaper.code} Questions (${mappedPaper.questions.length} Qs)`}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </section>
  );
}

