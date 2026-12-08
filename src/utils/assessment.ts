import { TEACHER_EMAIL, TOPIC_PAPERS, type TopicPaper } from '../data/topicPapers';
import {
  PAST_PAPER_BANK,
  PAST_PAPER_METADATA,
  type PastPaperQuestion,
  type PastPaperSelection,
} from '../data/pastPapers';

export const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes

export function isTeacherAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === TEACHER_EMAIL.toLowerCase();
}

export function canUserCopyAndPaste(params: {
  email?: string | null;
  emailVerified?: boolean | null;
}): boolean {
  return Boolean(params.emailVerified && isTeacherAdminEmail(params.email));
}

export function hasInactivityExpired(
  lastActivityMs: number,
  nowMs: number,
  timeoutMs = INACTIVITY_TIMEOUT_MS
): boolean {
  if (!Number.isFinite(lastActivityMs) || !Number.isFinite(nowMs)) return false;
  return nowMs - lastActivityMs >= timeoutMs;
}

export interface StudentInfo {
  name: string;
  phone: string;
  email: string;
  autoVerified?: boolean;
  verificationCode?: string;
  verifiedThrough?: string;
}

export type FeedbackCategory =
  | 'general'
  | 'notes'
  | 'topic1'
  | 'topic2'
  | 'topic4_5'
  | 'topic6_7_8'
  | 'technical';

export const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  general: 'General Course Experience',
  notes: 'Lecture Notes (Topics 1–9)',
  topic1: 'Topic 1: Educational Technology & Communication',
  topic2: 'Topics 2 & 3: Visual Literacy, Print & Non-Print Media',
  topic4_5: 'Topics 4, 5 & 9: Community Resources, Broadcasting & LRCs',
  topic6_7_8: 'Topics 6, 7 & 8: ICTs, ASSURE Model & Distance Education',
  technical: 'Device, Speed & Offline App Support',
};

export interface StoredFeedback {
  id: string;
  uid: string;
  studentName: string;
  studentEmail: string;
  category: FeedbackCategory;
  rating: number;
  message: string;
  teacherReply: string;
  repliedAtMs: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StudentDirectoryEntry {
  uid: string;
  name: string;
  phone: string;
  email: string;
  completedTopicIds: string[];
  approvedRedoTopicIds: string[];
  autoVerified: boolean;
  verificationCode: string;
  verifiedThrough: string;
  updatedAtMs: number;
}

export interface StudentValidationErrors {
  name?: string;
  phone?: string;
  email?: string;
}

export type TopicAnswers = Record<number, number | string>;

export interface GradedQuestionResult {
  questionIndex: number;
  questionText?: string;
  studentAnswer?: string;
  earnedMarks: number;
  maxMarks: number;
  passed: boolean;
  modelAnswer: string;
  matchedKeywords?: number;
  totalKeywords?: number;
}

export interface GradedTopicResult {
  earnedMarks: number;
  totalMarks: number;
  percentage: number;
  questionResults: GradedQuestionResult[];
  reportLines: string[];
}

export interface StoredSubmission {
  id: string;
  uid: string;
  studentName: string;
  studentPhone: string;
  studentEmail: string;
  topicId: string;
  topicCode: string;
  topicTitle: string;
  earnedMarks: number;
  totalMarks: number;
  percentage: number;
  violationCount: number;
  emailDispatched: boolean;
  resultsReleased: boolean;
  resultEmailSent?: boolean;
  resultEmailSentAtMs?: number;
  resultEmailChannel?: 'gmail' | 'smtp' | '';
  teacherComment: string;
  analyzedAtMs: number;
  questionResults: GradedQuestionResult[];
  submittedAtMs: number;
}

export type RedoRequestStatus = 'pending' | 'approved' | 'rejected';

export interface RedoRequestEntry {
  id: string;
  uid: string;
  studentName: string;
  studentEmail: string;
  topicId: string;
  topicCode: string;
  reason: string;
  status: RedoRequestStatus;
  teacherNote: string;
  resolvedAtMs: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export type RosterInviteRole = 'student' | 'teacher';
export type RosterInviteStatus = 'invited' | 'joined';

export interface RosterInviteEntry {
  id: string;
  role: RosterInviteRole;
  fullName: string;
  email: string;
  phone: string;
  invitedByEmail: string;
  status: RosterInviteStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export function formatCountdown(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hrs = String(Math.floor(safeSeconds / 3600)).padStart(2, '0');
  const mins = String(Math.floor((safeSeconds % 3600) / 60)).padStart(2, '0');
  const secs = String(safeSeconds % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export function validateStudentInfo(info: StudentInfo): StudentValidationErrors {
  const errors: StudentValidationErrors = {};
  const trimmedName = info.name.trim();
  const trimmedPhone = info.phone.trim();
  const trimmedEmail = info.email.trim();

  if (trimmedName.length < 2 || trimmedName.length > 120) {
    errors.name = 'Please enter your full name (2 to 120 characters).';
  }

  const digitsOnly = trimmedPhone.replace(/\D/g, '');
  if (digitsOnly.length < 7 || trimmedPhone.length > 30) {
    errors.phone = 'Please enter a valid phone number (at least 7 digits).';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(trimmedEmail) || trimmedEmail.length > 160) {
    errors.email = 'Please enter a valid student email address.';
  }

  return errors;
}

export function getTopicTotalMarks(topic: TopicPaper): number {
  return topic.questions.reduce((sum, q) => sum + q.marks, 0);
}

export function countAnsweredQuestions(topic: TopicPaper, answers: TopicAnswers): number {
  return topic.questions.reduce((count, q, idx) => {
    const val = answers[idx];
    if (q.type === 'mcq') {
      return typeof val === 'number' && val >= 0 ? count + 1 : count;
    }
    return typeof val === 'string' && val.trim().length > 0 ? count + 1 : count;
  }, 0);
}

export function isTopicUnlocked(
  topicId: string,
  completedTopicIds: string[],
  isTeacher = false
): boolean {
  if (isTeacher) return true;
  const idx = TOPIC_PAPERS.findIndex((t) => t.id === topicId);
  if (idx <= 0) return idx === 0;
  const prevTopicId = TOPIC_PAPERS[idx - 1].id;
  return completedTopicIds.includes(prevTopicId);
}

export function getNextTopicId(currentTopicId: string): string | null {
  const idx = TOPIC_PAPERS.findIndex((t) => t.id === currentTopicId);
  if (idx < 0 || idx >= TOPIC_PAPERS.length - 1) return null;
  return TOPIC_PAPERS[idx + 1].id;
}

export function sanitizeAnswersForStorage(
  answers: TopicAnswers
): Record<string, number | string> {
  const sanitized: Record<string, number | string> = {};
  const entries = Object.entries(answers).slice(0, 20);
  for (const [key, value] of entries) {
    if (!/^\d+$/.test(key)) continue;
    if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 10) {
      sanitized[key] = value;
    } else if (typeof value === 'string') {
      sanitized[key] = value.slice(0, 4000);
    }
  }
  return sanitized;
}

export function restoreAnswersFromStorage(
  raw: Record<string, unknown> | undefined | null
): TopicAnswers {
  if (!raw || typeof raw !== 'object') return {};
  const restored: TopicAnswers = {};
  for (const [key, val] of Object.entries(raw)) {
    const idx = Number(key);
    if (!Number.isInteger(idx) || idx < 0 || idx > 50) continue;
    if (typeof val === 'number' || typeof val === 'string') {
      restored[idx] = val;
    }
  }
  return restored;
}

export function gradeTopicSubmission(
  topic: TopicPaper,
  answers: TopicAnswers
): GradedTopicResult {
  let earnedMarks = 0;
  let totalMarks = 0;
  const questionResults: GradedQuestionResult[] = [];
  const reportLines: string[] = [];

  topic.questions.forEach((q, idx) => {
    totalMarks += q.marks;
    let qScore = 0;
    let passed = false;

    if (q.type === 'mcq') {
      const selected = answers[idx];
      const chosenIdx = typeof selected === 'number' ? selected : -1;
      const chosenText =
        chosenIdx >= 0 && q.options[chosenIdx]
          ? q.options[chosenIdx].slice(0, 400)
          : 'No option selected';
      if (chosenIdx === q.answerIndex) {
        qScore = q.marks;
        passed = true;
      }
      questionResults.push({
        questionIndex: idx,
        questionText: q.question.slice(0, 300),
        studentAnswer: chosenText,
        earnedMarks: qScore,
        maxMarks: q.marks,
        passed,
        modelAnswer: q.modelAnswer,
      });
    } else {
      const rawWritten = typeof answers[idx] === 'string' ? answers[idx].trim() : '';
      const responseText = rawWritten.toLowerCase();
      let matchedKeywords = 0;
      q.keywords.forEach((kw) => {
        if (responseText.includes(kw.toLowerCase())) {
          matchedKeywords++;
        }
      });

      const targetKeywordCount = Math.max(1, Math.ceil(q.keywords.length * 0.6));
      const ratio = Math.min(1, matchedKeywords / targetKeywordCount);
      qScore = Math.round(q.marks * ratio);
      passed = qScore >= Math.ceil(q.marks * 0.6);

      questionResults.push({
        questionIndex: idx,
        questionText: q.question.slice(0, 300),
        studentAnswer: rawWritten ? rawWritten.slice(0, 1200) : 'No answer written',
        earnedMarks: qScore,
        maxMarks: q.marks,
        passed,
        modelAnswer: q.modelAnswer,
        matchedKeywords,
        totalKeywords: q.keywords.length,
      });
    }

    earnedMarks += qScore;
    reportLines.push(
      `Q${idx + 1} (${q.marks}m): Scored ${qScore}/${q.marks} | Status: ${passed ? 'PASS' : 'FAIL'}`
    );
  });

  const percentage = totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0;

  return {
    earnedMarks,
    totalMarks,
    percentage,
    questionResults,
    reportLines,
  };
}

export function buildDualEmailMailto(
  teacherEmail: string,
  student: StudentInfo,
  topic: TopicPaper,
  result: GradedTopicResult,
  violationCount: number
): string {
  const fullTopicLabel = `${topic.code}: ${topic.title}`;
  const subject = encodeURIComponent(
    `TDC 300 Assessment Result - ${student.name} - ${fullTopicLabel}`
  );
  const body = encodeURIComponent(
    `TDC 300 BY TEACHER OMULANDO - OFFICIAL TOPICAL RESULT\n` +
      `====================================================\n` +
      `Student Name: ${student.name}\n` +
      `Phone Number: ${student.phone}\n` +
      `Student Email: ${student.email}\n` +
      `Topic Attempted: ${fullTopicLabel}\n` +
      `Final Score: ${result.earnedMarks} / ${result.totalMarks} (${result.percentage}%)\n` +
      `Proctoring Violations Recorded: ${violationCount}\n\n` +
      `QUESTION BREAKDOWN:\n${result.reportLines.join('\n')}\n`
  );

  return `mailto:${teacherEmail}?cc=${encodeURIComponent(student.email)}&subject=${subject}&body=${body}`;
}

function neutralizeSpreadsheetFormula(value: string | number): string {
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function escapeCsvCell(value: string | number): string {
  const str = neutralizeSpreadsheetFormula(value);
  return `"${str.replace(/"/g, '""')}"`;
}

function escapeXmlCell(value: string | number): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildSubmissionsCsv(submissions: StoredSubmission[]): string {
  const headers = [
    'Submitted At',
    'Student Name',
    'Phone',
    'Student Email',
    'Topic',
    'Earned Marks',
    'Total Marks',
    'Percentage',
    'Violations',
  ];
  const rows = submissions.map((s) => [
    escapeCsvCell(new Date(s.submittedAtMs).toISOString()),
    escapeCsvCell(s.studentName),
    escapeCsvCell(s.studentPhone),
    escapeCsvCell(s.studentEmail),
    escapeCsvCell(`${s.topicCode}: ${s.topicTitle}`),
    escapeCsvCell(s.earnedMarks),
    escapeCsvCell(s.totalMarks),
    escapeCsvCell(`${s.percentage}%`),
    escapeCsvCell(s.violationCount),
  ]);

  return [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function filterReleasedSubmissions(
  submissions: readonly StoredSubmission[]
): StoredSubmission[] {
  return submissions.filter((s) => s.resultsReleased === true);
}

function formatEmailDeliveryChannelLabel(sub: StoredSubmission): string {
  if (!sub.resultEmailSent) return 'Portal Only';
  if (sub.resultEmailChannel === 'gmail') return 'Emailed via Gmail';
  if (sub.resultEmailChannel === 'smtp') return 'Emailed via Mail Relay';
  return 'Emailed';
}

export function buildReleasedResultsCsv(
  submissions: readonly StoredSubmission[],
  options?: { includeBom?: boolean }
): string {
  const includeBom = options?.includeBom !== false;
  const released = filterReleasedSubmissions(submissions);
  const headers = [
    'Released At',
    'Submitted At',
    'Student Name',
    'Phone',
    'Student Email',
    'Topic Code',
    'Topic Title',
    'Earned Marks',
    'Total Marks',
    'Percentage (%)',
    'Classification',
    'Result Status',
    'Email Delivery',
    'Teacher Analysis Note',
    'Violations',
  ];

  const rows = released.map((s) => {
    const releasedAtIso = new Date(
      s.analyzedAtMs > 0 ? s.analyzedAtMs : s.submittedAtMs
    ).toISOString();
    const submittedAtIso = new Date(s.submittedAtMs).toISOString();
    const safeComment = (s.teacherComment || '').replace(/\r?\n/g, ' ').trim();

    return [
      escapeCsvCell(releasedAtIso),
      escapeCsvCell(submittedAtIso),
      escapeCsvCell(s.studentName),
      escapeCsvCell(s.studentPhone),
      escapeCsvCell(s.studentEmail),
      escapeCsvCell(s.topicCode),
      escapeCsvCell(s.topicTitle),
      escapeCsvCell(s.earnedMarks),
      escapeCsvCell(s.totalMarks),
      escapeCsvCell(s.percentage),
      escapeCsvCell(getPastPaperGradeClassification(s.percentage)),
      escapeCsvCell('Released'),
      escapeCsvCell(formatEmailDeliveryChannelLabel(s)),
      escapeCsvCell(safeComment),
      escapeCsvCell(s.violationCount),
    ];
  });

  const csvBody = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.join(',')),
  ].join('\r\n');

  return includeBom ? `\uFEFF${csvBody}` : csvBody;
}

export function buildReleasedResultsExcelXml(
  submissions: readonly StoredSubmission[],
  sheetName = 'Released Results'
): string {
  const released = filterReleasedSubmissions(submissions);
  const safeSheetName =
    sheetName.replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31) || 'Released Results';

  const columns: Array<{ header: string; width: number }> = [
    { header: 'Released At', width: 155 },
    { header: 'Submitted At', width: 155 },
    { header: 'Student Name', width: 170 },
    { header: 'Phone', width: 110 },
    { header: 'Student Email', width: 190 },
    { header: 'Topic Code', width: 95 },
    { header: 'Topic Title', width: 210 },
    { header: 'Earned Marks', width: 90 },
    { header: 'Total Marks', width: 90 },
    { header: 'Percentage (%)', width: 95 },
    { header: 'Classification', width: 120 },
    { header: 'Result Status', width: 95 },
    { header: 'Email Delivery', width: 130 },
    { header: 'Teacher Analysis Note', width: 240 },
    { header: 'Violations', width: 75 },
  ];

  const colDefs = columns
    .map((c) => `      <Column ss:AutoFitWidth="0" ss:Width="${c.width}"/>`)
    .join('\n');

  const headerCells = columns
    .map(
      (c) =>
        `        <Cell ss:StyleID="sHeader"><Data ss:Type="String">${escapeXmlCell(
          c.header
        )}</Data></Cell>`
    )
    .join('\n');

  const xmlTextCell = (val: string) =>
    `        <Cell ss:StyleID="sText"><Data ss:Type="String">${escapeXmlCell(
      neutralizeSpreadsheetFormula(val)
    )}</Data></Cell>`;

  const xmlNumberCell = (val: number) => {
    const safeNum = Number.isFinite(val) ? val : 0;
    return `        <Cell ss:StyleID="sNumber"><Data ss:Type="Number">${safeNum}</Data></Cell>`;
  };

  const dataRows = released
    .map((s) => {
      const releasedAtIso = new Date(
        s.analyzedAtMs > 0 ? s.analyzedAtMs : s.submittedAtMs
      ).toISOString();
      const submittedAtIso = new Date(s.submittedAtMs).toISOString();
      const safeComment = (s.teacherComment || '').replace(/\r?\n/g, ' ').trim();

      return [
        '      <Row>',
        xmlTextCell(releasedAtIso),
        xmlTextCell(submittedAtIso),
        xmlTextCell(s.studentName),
        xmlTextCell(s.studentPhone),
        xmlTextCell(s.studentEmail),
        xmlTextCell(s.topicCode),
        xmlTextCell(s.topicTitle),
        xmlNumberCell(s.earnedMarks),
        xmlNumberCell(s.totalMarks),
        xmlNumberCell(s.percentage),
        xmlTextCell(getPastPaperGradeClassification(s.percentage)),
        xmlTextCell('Released'),
        xmlTextCell(formatEmailDeliveryChannelLabel(s)),
        xmlTextCell(safeComment),
        xmlNumberCell(s.violationCount),
        '      </Row>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<?mso-application progid="Excel.Sheet"?>',
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"',
    ' xmlns:o="urn:schemas-microsoft-com:office:office"',
    ' xmlns:x="urn:schemas-microsoft-com:office:excel"',
    ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"',
    ' xmlns:html="http://www.w3.org/TR/REC-html40">',
    '  <Styles>',
    '    <Style ss:ID="Default" ss:Name="Normal">',
    '      <Alignment ss:Vertical="Center"/>',
    '      <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#1C2421"/>',
    '    </Style>',
    '    <Style ss:ID="sHeader">',
    '      <Alignment ss:Horizontal="Left" ss:Vertical="Center" ss:WrapText="1"/>',
    '      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>',
    '      <Interior ss:Color="#14362B" ss:Pattern="Solid"/>',
    '    </Style>',
    '    <Style ss:ID="sText">',
    '      <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>',
    '    </Style>',
    '    <Style ss:ID="sNumber">',
    '      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>',
    '      <NumberFormat ss:Format="0"/>',
    '    </Style>',
    '  </Styles>',
    `  <Worksheet ss:Name="${escapeXmlCell(safeSheetName)}">`,
    `    <Table ss:ExpandedColumnCount="${columns.length}" ss:ExpandedRowCount="${
      released.length + 1
    }">`,
    colDefs,
    '      <Row ss:Height="24">',
    headerCells,
    '      </Row>',
    dataRows,
    '    </Table>',
    '  </Worksheet>',
    '</Workbook>',
  ].join('\n');
}

export interface TopicCoverageBar {
  topicId: string;
  code: string;
  title: string;
  totalQuestions: number;
  totalMarks: number;
  earnedMarks: number;
  percentage: number;
  status: 'completed' | 'submitted-pending' | 'current' | 'pending';
}

export interface QuestionCoverageBar {
  questionNumber: number;
  type: 'mcq' | 'written';
  earnedMarks: number;
  maxMarks: number;
  percentage: number;
  passed: boolean;
}

export interface CoverageAnalytics {
  topicsCompletedCount: number;
  totalTopicsCount: number;
  courseTopicCoveragePct: number;
  questionsCoveredCount: number;
  totalCourseQuestionsCount: number;
  courseQuestionCoveragePct: number;
  currentTopicPassedCount: number;
  currentTopicMcqPassed: number;
  currentTopicMcqTotal: number;
  currentTopicWrittenPassed: number;
  currentTopicWrittenTotal: number;
  topicBars: TopicCoverageBar[];
  questionBars: QuestionCoverageBar[];
}

export function buildCourseCoverageAnalytics(
  topics: TopicPaper[],
  completedTopicIds: string[],
  submissions: StoredSubmission[],
  currentTopic?: TopicPaper,
  currentResult?: GradedTopicResult | null,
  options?: { hideUnreleasedScores?: boolean }
): CoverageAnalytics {
  const hideUnreleasedScores = Boolean(options?.hideUnreleasedScores);
  const releasedTopicIds = new Set(
    submissions.filter((s) => s.resultsReleased).map((s) => s.topicId)
  );

  const bestByTopic = new Map<string, { earnedMarks: number; totalMarks: number; percentage: number }>();
  for (const sub of submissions) {
    if (hideUnreleasedScores && !sub.resultsReleased) continue;
    const existing = bestByTopic.get(sub.topicId);
    if (!existing || sub.percentage > existing.percentage) {
      bestByTopic.set(sub.topicId, {
        earnedMarks: sub.earnedMarks,
        totalMarks: sub.totalMarks,
        percentage: sub.percentage,
      });
    }
  }

  if (!hideUnreleasedScores && currentTopic && currentResult) {
    const existing = bestByTopic.get(currentTopic.id);
    if (!existing || currentResult.percentage >= existing.percentage) {
      bestByTopic.set(currentTopic.id, {
        earnedMarks: currentResult.earnedMarks,
        totalMarks: currentResult.totalMarks,
        percentage: currentResult.percentage,
      });
    }
  }

  const effectiveCompletedSet = new Set<string>([
    ...completedTopicIds,
    ...submissions.map((s) => s.topicId),
    ...(currentTopic && currentResult ? [currentTopic.id] : []),
  ]);

  let questionsCoveredCount = 0;
  let totalCourseQuestionsCount = 0;

  const topicBars: TopicCoverageBar[] = topics.map((t) => {
    totalCourseQuestionsCount += t.questions.length;
    const totalMarks = getTopicTotalMarks(t);
    const best = bestByTopic.get(t.id);
    const isCompleted = effectiveCompletedSet.has(t.id);
    const isCurrent = Boolean(currentTopic && currentTopic.id === t.id && currentResult);
    const isReleased = releasedTopicIds.has(t.id);

    if (isCompleted || isCurrent) {
      questionsCoveredCount += t.questions.length;
    }

    let status: TopicCoverageBar['status'] = 'pending';
    if (hideUnreleasedScores) {
      status = isCompleted ? (isReleased ? 'completed' : 'submitted-pending') : 'pending';
    } else {
      status = isCurrent ? 'current' : isCompleted ? 'completed' : 'pending';
    }

    return {
      topicId: t.id,
      code: t.code,
      title: t.title,
      totalQuestions: t.questions.length,
      totalMarks,
      earnedMarks: best?.earnedMarks ?? 0,
      percentage: best?.percentage ?? 0,
      status,
    };
  });

  const topicsCompletedCount = topicBars.filter((b) => b.status !== 'pending').length;
  const totalTopicsCount = topics.length;
  const courseTopicCoveragePct =
    totalTopicsCount > 0 ? Math.round((topicsCompletedCount / totalTopicsCount) * 100) : 0;
  const courseQuestionCoveragePct =
    totalCourseQuestionsCount > 0
      ? Math.round((questionsCoveredCount / totalCourseQuestionsCount) * 100)
      : 0;

  let currentTopicPassedCount = 0;
  let currentTopicMcqPassed = 0;
  let currentTopicMcqTotal = 0;
  let currentTopicWrittenPassed = 0;
  let currentTopicWrittenTotal = 0;

  const questionBars: QuestionCoverageBar[] =
    !hideUnreleasedScores && currentTopic && currentResult
      ? currentResult.questionResults.map((qr, idx) => {
          const qType = currentTopic.questions[idx]?.type ?? 'mcq';
          if (qType === 'mcq') {
            currentTopicMcqTotal += 1;
            if (qr.passed) currentTopicMcqPassed += 1;
          } else {
            currentTopicWrittenTotal += 1;
            if (qr.passed) currentTopicWrittenPassed += 1;
          }
          if (qr.passed) currentTopicPassedCount += 1;

          return {
            questionNumber: qr.questionIndex + 1,
            type: qType,
            earnedMarks: qr.earnedMarks,
            maxMarks: qr.maxMarks,
            percentage: qr.maxMarks > 0 ? Math.round((qr.earnedMarks / qr.maxMarks) * 100) : 0,
            passed: qr.passed,
          };
        })
      : [];

  return {
    topicsCompletedCount,
    totalTopicsCount,
    courseTopicCoveragePct,
    questionsCoveredCount,
    totalCourseQuestionsCount,
    courseQuestionCoveragePct,
    currentTopicPassedCount,
    currentTopicMcqPassed,
    currentTopicMcqTotal,
    currentTopicWrittenPassed,
    currentTopicWrittenTotal,
    topicBars,
    questionBars,
  };
}

export async function hashPbkdf2Client(
  password: string,
  iterations = 120000
): Promise<{ salt: string; passwordHash: string; iterations: number }> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle || !globalThis.crypto?.getRandomValues) {
    throw new Error('Secure Web Crypto API is unavailable in this browser.');
  }
  const saltBytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(saltBytes);
  const salt = Array.from(saltBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const encoder = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const passwordHash = Array.from(new Uint8Array(derivedBits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return { salt, passwordHash, iterations };
}

export async function verifyPbkdf2Offline(
  password: string,
  salt: string,
  expectedHashHex: string,
  iterations: number
): Promise<boolean> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    return false;
  }
  const encoder = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const derivedHex = Array.from(new Uint8Array(derivedBits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  if (derivedHex.length !== expectedHashHex.length) return false;
  let diff = 0;
  for (let i = 0; i < derivedHex.length; i++) {
    diff |= derivedHex.charCodeAt(i) ^ expectedHashHex.charCodeAt(i);
  }
  return diff === 0;
}

export function buildAutoVerificationCode(
  uid: string,
  teacherEmail = TEACHER_EMAIL
): string {
  const seed = `${uid.trim()}|${teacherEmail.trim().toLowerCase()}|TDC300`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `OML-${hex}`;
}

export function buildDefaultStudentName(
  displayName?: string | null,
  email?: string | null
): string {
  const cleanDisplay = (displayName ?? '').trim().slice(0, 120);
  if (cleanDisplay.length >= 2) return cleanDisplay;
  const emailPrefix = (email ?? '').split('@')[0]?.replace(/[._-]+/g, ' ').trim() ?? '';
  if (emailPrefix.length >= 2) {
    return emailPrefix
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ')
      .slice(0, 120);
  }
  return 'TDC 300 Student';
}

export function validateFeedbackInput(
  category: string,
  rating: number,
  message: string
): string | null {
  if (!(category in FEEDBACK_CATEGORY_LABELS)) {
    return 'Please select a valid feedback category.';
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return 'Please choose a rating between 1 and 5 stars.';
  }
  const cleanMsg = message.trim();
  if (cleanMsg.length < 5) {
    return 'Please write at least 5 characters in your feedback message.';
  }
  if (cleanMsg.length > 1000) {
    return 'Feedback message must be 1000 characters or fewer.';
  }
  return null;
}

export function validateResetEmail(email: string): string | null {
  const clean = email.trim();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!clean || clean.length > 160 || !emailPattern.test(clean)) {
    return 'Please enter a valid student email address to send the password reset link.';
  }
  return null;
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 6) {
    return 'Password must be at least 6 characters long.';
  }
  if (password.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  return null;
}

export function mapPasswordResetAuthError(
  code: string,
  email: string
): { isSuccessNotice: boolean; message: string } {
  const clean = email.trim();
  if (code === 'auth/user-not-found') {
    return {
      isSuccessNotice: true,
      message: `If an email-password account exists for ${clean}, a password reset link has been sent. Please check your inbox and spam folder.`,
    };
  }
  if (code === 'auth/invalid-email') {
    return {
      isSuccessNotice: false,
      message: 'Please enter a valid email address.',
    };
  }
  if (code === 'auth/too-many-requests') {
    return {
      isSuccessNotice: false,
      message: 'Too many reset emails requested recently. Please wait a few minutes and check your inbox.',
    };
  }
  if (code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri') {
    return {
      isSuccessNotice: false,
      message: 'Please send the password reset email from the official Shared Portal URL so the link redirects safely.',
    };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      isSuccessNotice: false,
      message:
        'Email/Password sign-in must be enabled in Firebase Console (Authentication → Sign-in method → Email/Password) to send reset links. Google users can also reset via Google Account recovery.',
    };
  }
  return {
    isSuccessNotice: false,
    message: 'Unable to send the password reset email right now. Please check your internet connection and try again.',
  };
}

export const FIREBASE_AUTH_PROVIDERS_URL =
  'https://console.firebase.google.com/project/elated-axiom-0drm3/authentication/providers';

export const PASSWORD_LOGIN_DISABLED_MESSAGE =
  'Email/Password sign-in is currently turned OFF in Firebase Console. While it is OFF, Firebase sends reset emails whose links immediately say "expired or already used". Open Firebase Authentication → Sign-in method → Email/Password → Enable → Save, then request a new reset email.';

export function parseAuthActionParams(search: string): {
  mode: string | null;
  oobCode: string | null;
} {
  try {
    const params = new URLSearchParams(search);
    const mode = params.get('mode')?.trim() || null;
    const oobCode = params.get('oobCode')?.trim() || null;
    return { mode, oobCode };
  } catch {
    return { mode: null, oobCode: null };
  }
}

export function mapPasswordResetConfirmError(code: string): string {
  if (code === 'auth/operation-not-allowed' || code === 'PASSWORD_LOGIN_DISABLED') {
    return PASSWORD_LOGIN_DISABLED_MESSAGE;
  }
  if (code === 'auth/expired-action-code' || code === 'auth/invalid-action-code') {
    return 'This password reset link has expired, was already opened once, or was replaced by a newer email. Please request a fresh reset email below and open only the newest email once.';
  }
  if (code === 'auth/weak-password') {
    return 'Please choose a stronger password (at least 6 characters).';
  }
  return 'Could not complete the password reset with this link. Please request a fresh reset email below.';
}

export function mapGoogleSignInError(code: string): {
  userMessage: string | null;
  isBenignCancellation: boolean;
} {
  if (code === 'auth/cancelled-popup-request') {
    return { userMessage: null, isBenignCancellation: true };
  }
  if (code === 'auth/popup-closed-by-user') {
    return {
      userMessage:
        'Google Sign-In window was closed before completing. Click "Sign in with Google to Open Portal" again and select your account.',
      isBenignCancellation: true,
    };
  }
  if (code === 'auth/popup-blocked') {
    return {
      userMessage:
        'Your browser blocked the sign-in popup. Please allow popups for this site or open the Shared Portal directly in Chrome or Safari.',
      isBenignCancellation: false,
    };
  }
  if (code === 'auth/unauthorized-domain') {
    return {
      userMessage:
        'Please open the portal via the official Shared Portal link so Google Sign-In can verify this domain.',
      isBenignCancellation: false,
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      userMessage:
        'Network connection was interrupted during Google Sign-In. Please check your internet connection and try again.',
      isBenignCancellation: false,
    };
  }
  return {
    userMessage:
      'Google Sign-In could not complete. Please allow the sign-in popup or try again in your main browser.',
    isBenignCancellation: false,
  };
}

export interface PastPaperCriterionResult {
  label: string;
  hit: boolean;
}

export interface GradedPastPaperQuestion {
  id: string;
  paper: PastPaperQuestion['paper'];
  section: string;
  question: string;
  marks: number;
  rawAnswer: string;
  awarded: number;
  isPass: boolean;
  criteriaResults: PastPaperCriterionResult[];
}

export interface GradedPastPaperResult {
  selection: PastPaperSelection;
  totalAwarded: number;
  totalPossible: number;
  percentage: number;
  gradeClassification: string;
  questionResults: GradedPastPaperQuestion[];
  reportLines: string[];
}

export function shufflePastQuestions<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function selectPastPaperQuestions(
  selection: PastPaperSelection,
  shuffle = true
): PastPaperQuestion[] {
  const pool =
    selection === 'ALL'
      ? PAST_PAPER_BANK
      : PAST_PAPER_BANK.filter((q) => q.paper === selection);
  const ordered = shuffle ? shufflePastQuestions(pool) : [...pool];
  return selection === 'ALL' ? ordered.slice(0, 10) : ordered;
}

export function getPastPaperGradeClassification(percentage: number): string {
  if (percentage >= 70) return 'A (Distinction)';
  if (percentage >= 60) return 'B (Credit)';
  if (percentage >= 50) return 'C (Pass)';
  if (percentage >= 40) return 'D (Bare Pass)';
  return 'E (Fail)';
}

export function gradePastPaperSubmission(
  selection: PastPaperSelection,
  questions: readonly PastPaperQuestion[],
  answers: Record<string, string>
): GradedPastPaperResult {
  let totalAwarded = 0;
  let totalPossible = 0;
  const reportLines: string[] = [];

  const questionResults: GradedPastPaperQuestion[] = questions.map((q, idx) => {
    const rawAnswer = (answers[q.id] ?? '').trim();
    const lowerAnswer = rawAnswer.toLowerCase();
    totalPossible += q.marks;

    let matchedCriteria = 0;
    const criteriaResults: PastPaperCriterionResult[] = q.criteria.map((c) => {
      const hit = c.keywords.some((kw) => lowerAnswer.includes(kw.toLowerCase()));
      if (hit) matchedCriteria++;
      return { label: c.label, hit };
    });

    const rawScore =
      q.criteria.length > 0 ? (matchedCriteria / q.criteria.length) * q.marks : 0;
    const awarded =
      rawAnswer.length < 5
        ? 0
        : Math.min(q.marks, Math.round(rawScore * 2) / 2);

    totalAwarded += awarded;
    const isPass = awarded >= q.marks * 0.5;
    reportLines.push(
      `Q${idx + 1} (${q.paper} · ${q.section}, ${q.marks}m): Scored ${awarded}/${q.marks} | Status: ${isPass ? 'PASS' : 'REVIEW'}`
    );

    return {
      id: q.id,
      paper: q.paper,
      section: q.section,
      question: q.question,
      marks: q.marks,
      rawAnswer,
      awarded,
      isPass,
      criteriaResults,
    };
  });

  const percentage =
    totalPossible > 0 ? Math.round((totalAwarded / totalPossible) * 100) : 0;

  return {
    selection,
    totalAwarded,
    totalPossible,
    percentage,
    gradeClassification: getPastPaperGradeClassification(percentage),
    questionResults,
    reportLines,
  };
}

export function toStoredPastPaperSummary(
  graded: GradedPastPaperResult
): {
  topicId: string;
  topicCode: string;
  topicTitle: string;
  earnedMarks: number;
  totalMarks: number;
  percentage: number;
  questionResults: GradedQuestionResult[];
} {
  const meta = PAST_PAPER_METADATA[graded.selection];
  const roundedEarned = Math.min(graded.totalPossible, Math.round(graded.totalAwarded));
  const questionResults: GradedQuestionResult[] = graded.questionResults.map((qr, idx) => ({
    questionIndex: idx,
    questionText: `${qr.paper} (${qr.section}): ${qr.question}`.slice(0, 300),
    studentAnswer: qr.rawAnswer ? qr.rawAnswer.slice(0, 1200) : 'No answer written',
    earnedMarks: Math.min(qr.marks, Math.round(qr.awarded)),
    maxMarks: qr.marks,
    passed: qr.isPass,
    modelAnswer: qr.criteriaResults.map((c) => c.label).join(' • '),
    matchedKeywords: qr.criteriaResults.filter((c) => c.hit).length,
    totalKeywords: qr.criteriaResults.length,
  }));

  return {
    topicId: meta.topicId,
    topicCode: meta.code,
    topicTitle: meta.title,
    earnedMarks: roundedEarned,
    totalMarks: graded.totalPossible,
    percentage: graded.percentage,
    questionResults,
  };
}

export function filterCoreTopicIds(ids: readonly string[]): string[] {
  const validCore = new Set(TOPIC_PAPERS.map((t) => t.id));
  return Array.from(new Set(ids.filter((id) => validCore.has(id))));
}

export function canStudentViewSubmissionResults(submission: StoredSubmission): boolean {
  return submission.resultsReleased === true;
}

export function isAttemptLockedForStudent(
  topicId: string,
  submissions: readonly StoredSubmission[],
  approvedRedoTopicIds: readonly string[],
  isTeacher = false
): boolean {
  if (isTeacher) return false;
  const hasSubmitted = submissions.some((sub) => sub.topicId === topicId);
  if (!hasSubmitted) return false;
  return !approvedRedoTopicIds.includes(topicId);
}

export function normalizeWhatsAppPhone(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[^\d+]/g, '');
  let digits = cleaned.replace(/\D/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (/^0[17]\d{8}$/.test(digits)) {
    digits = `254${digits.slice(1)}`;
  } else if (/^[17]\d{8}$/.test(digits)) {
    digits = `254${digits}`;
  }
  if (digits.length < 7 || digits.length > 15) {
    return '';
  }
  return digits;
}

export function buildWhatsAppInviteUrl(params: {
  phone: string;
  fullName: string;
  email: string;
  role: RosterInviteRole;
  portalOrigin: string;
}): string | null {
  const digits = normalizeWhatsAppPhone(params.phone);
  if (!digits) return null;
  const cleanOrigin = params.portalOrigin.replace(/\/+$/, '');
  const portalUrl = `${cleanOrigin}/?portal=${params.role}`;
  const roleLabel = params.role === 'teacher' ? 'Co-Teacher Portal' : 'Student Portal';
  const text =
    `Hello ${params.fullName.trim()},\n\n` +
    `Teacher Omulando has added you to the *TDC 300 Educational Technology & Media* ${roleLabel}.\n` +
    `Registered Email: ${params.email.trim().toLowerCase()}\n` +
    `Open Portal: ${portalUrl}\n\n` +
    `Sign in using your registered email (${params.email.trim().toLowerCase()}) to access your portal automatically.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function buildWhatsAppNotificationUrl(
  phone: string,
  message: string
): string | null {
  const digits = normalizeWhatsAppPhone(phone);
  if (!digits || !message.trim()) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message.trim())}`;
}

export function parseRosterInviteLines(
  rawText: string,
  defaultRole: RosterInviteRole
): {
  entries: Array<{ role: RosterInviteRole; fullName: string; email: string; phone: string }>;
  errors: string[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const entries: Array<{
    role: RosterInviteRole;
    fullName: string;
    email: string;
    phone: string;
  }> = [];
  const errors: string[] = [];
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  lines.forEach((line, idx) => {
    const parts = line
      .split(/[,;\t|]+/)
      .map((p) => p.trim())
      .filter(Boolean);

    let fullName = '';
    let email = '';
    let phone = '';

    if (parts.length >= 3) {
      fullName = parts[0];
      email = parts[1].toLowerCase();
      phone = parts.slice(2).join(' ');
    } else if (parts.length === 2) {
      email = parts[0].toLowerCase();
      phone = parts[1];
      fullName = buildDefaultStudentName(null, email);
    } else {
      errors.push(`Line ${idx + 1}: Use "Full Name, Email, WhatsApp Phone" or "Email, Phone".`);
      return;
    }

    if (!emailPattern.test(email) || email.length > 160) {
      errors.push(`Line ${idx + 1}: Invalid email "${email}".`);
      return;
    }
    if (!normalizeWhatsAppPhone(phone)) {
      errors.push(`Line ${idx + 1}: Invalid WhatsApp phone number "${phone}".`);
      return;
    }
    if (fullName.length < 2) {
      fullName = buildDefaultStudentName(null, email);
    }

    entries.push({
      role: defaultRole,
      fullName: fullName.slice(0, 120),
      email,
      phone: phone.slice(0, 30),
    });
  });

  return { entries, errors };
}

export function buildResultReleaseMailto(
  submission: StoredSubmission,
  portalOrigin: string
): string {
  const cleanOrigin = portalOrigin.replace(/\/+$/, '');
  const portalUrl = `${cleanOrigin}/?portal=student`;
  const subject = encodeURIComponent(
    `TDC 300 Results Released - ${submission.topicCode}: ${submission.topicTitle}`
  );
  const body = encodeURIComponent(
    `Hello ${submission.studentName},\n\n` +
      `Teacher Omulando has reviewed and analyzed your ${submission.topicCode}: ${submission.topicTitle} assessment.\n\n` +
      `Final Score: ${submission.earnedMarks} / ${submission.totalMarks} (${submission.percentage}%)\n` +
      (submission.teacherComment
        ? `Teacher Analysis Note: ${submission.teacherComment}\n\n`
        : '\n') +
      `Open your Student Portal to inspect the full breakdown: ${portalUrl}\n`
  );
  return `mailto:${encodeURIComponent(submission.studentEmail)}?subject=${subject}&body=${body}`;
}

export function getPaperIdForLectureTopic(topicNumber: number): string {
  switch (topicNumber) {
    case 1:
      return 'topic1';
    case 2:
    case 3:
      return 'topic2';
    case 4:
    case 5:
    case 9:
      return 'topic4_5';
    case 6:
    case 7:
    case 8:
      return 'topic6_7_8';
    default:
      return 'topic1';
  }
}

export interface LectureTopicGraphicSpec {
  diagramTitle: string;
  subtitle: string;
  flowSteps: Array<{ label: string; detail: string }>;
  conceptBars: Array<{ label: string; focusWeightPct: number }>;
}

export const LECTURE_TOPIC_GRAPHICS: Record<number, LectureTopicGraphicSpec> = {
  1: {
    diagramTitle: 'Instructional Communication & Technology Flow',
    subtitle: 'How classroom ideas move through encoding, media selection, and learner feedback',
    flowSteps: [
      { label: 'Teacher (Sender)', detail: 'Encodes objectives' },
      { label: 'Message & Medium', detail: 'Selects appropriate channel' },
      { label: 'Learner (Receiver)', detail: 'Decodes & filters noise' },
      { label: 'Feedback Loop', detail: 'Confirms mastery' },
    ],
    conceptBars: [
      { label: 'Communication Models (SMCR, Shannon-Weaver, Schramm)', focusWeightPct: 90 },
      { label: 'Instructional Barriers & Mitigation', focusWeightPct: 80 },
      { label: 'Media Classification & Selection Principles', focusWeightPct: 75 },
    ],
  },
  2: {
    diagramTitle: 'Visual Design & Literacy Pipeline',
    subtitle: 'Systematic stages for planning, producing, and evaluating classroom visuals',
    flowSteps: [
      { label: 'Identify & Analyse', detail: 'Objective & learners' },
      { label: 'Plan & Design', detail: 'Contrast, balance, proximity' },
      { label: 'Produce Visual', detail: 'Chart, map, graph, diagram' },
      { label: 'Evaluate & Revise', detail: 'Test legibility from rear' },
    ],
    conceptBars: [
      { label: 'Visual Design Principles (Contrast, Simplicity, Size)', focusWeightPct: 92 },
      { label: 'Format Matching (Maps, Graphs, Flow Charts, Infographics)', focusWeightPct: 85 },
      { label: 'Evaluating Visual Accuracy & Bias', focusWeightPct: 70 },
    ],
  },
  3: {
    diagramTitle: 'Print vs. Non-Print Media Selection Cycle',
    subtitle: 'Blending offline print strengths with multi-sensory non-print media',
    flowSteps: [
      { label: 'Print Strengths', detail: 'Low cost, offline, portable' },
      { label: '3D Models & Realia', detail: 'Cutaways & real specimens' },
      { label: 'Audio / Digital Media', detail: 'Dynamic & interactive' },
      { label: 'ASSURE Integration', detail: 'Balanced multimodal blend' },
    ],
    conceptBars: [
      { label: 'Print Media (Textbooks, Handouts, Charts)', focusWeightPct: 82 },
      { label: '3D Realia, Cutaway Models & Dioramas', focusWeightPct: 88 },
      { label: 'Multimedia & Classroom Board Technique', focusWeightPct: 78 },
    ],
  },
  4: {
    diagramTitle: 'Community Resource & Field Trip Execution Sequence',
    subtitle: 'Connecting classroom theory to community sites and resource persons safely',
    flowSteps: [
      { label: 'Before the Trip', detail: 'Reconnaissance, consent, safety' },
      { label: 'During the Trip', detail: 'Observation & supervision' },
      { label: 'After the Trip', detail: 'Debrief, reporting & grading' },
      { label: 'Resource Persons', detail: 'Local expertise in class' },
    ],
    conceptBars: [
      { label: 'Three-Stage Field Trip Planning', focusWeightPct: 95 },
      { label: 'Safety, Risk Assessment & Logistics', focusWeightPct: 84 },
      { label: 'Resource Persons & Community Projects', focusWeightPct: 76 },
    ],
  },
  5: {
    diagramTitle: 'Educational Broadcast Lesson Production Chain',
    subtitle: 'Structuring radio and television programmes for active learner participation',
    flowSteps: [
      { label: 'Audience & Need', detail: 'Define objectives & medium' },
      { label: 'Script & Rehearse', detail: 'Intro, cues, camera/sound' },
      { label: 'Broadcast Delivery', detail: 'Guided active listening/viewing' },
      { label: 'Follow-Up Activity', detail: 'Consolidate & assess' },
    ],
    conceptBars: [
      { label: 'Instructional Radio vs. TV Comparison', focusWeightPct: 88 },
      { label: 'Six-Part Broadcast Lesson Structure', focusWeightPct: 90 },
      { label: 'Kenyan Rural & Equity Access Context', focusWeightPct: 74 },
    ],
  },
  6: {
    diagramTitle: 'ICTs, OER 5Rs & Digital Literacy Framework',
    subtitle: 'Integrating open resources and digital learning systems across African classrooms',
    flowSteps: [
      { label: 'Digital Access', detail: 'LMS, m-learning, simulations' },
      { label: 'OER 5Rs', detail: 'Retain, Reuse, Revise, Remix, Share' },
      { label: 'Digital Literacy', detail: 'Safety, ethics & critical use' },
      { label: 'Overcome Barriers', detail: 'Power, bandwidth & backups' },
    ],
    conceptBars: [
      { label: 'OER 5Rs & Open Access Publishing', focusWeightPct: 90 },
      { label: 'Computer-Mediated Learning & LMS', focusWeightPct: 85 },
      { label: 'Digital Divide & Infrastructure Strategies', focusWeightPct: 80 },
    ],
  },
  7: {
    diagramTitle: 'The 6-Step ASSURE Instructional Planning Model',
    subtitle: 'Systematic step-by-step framework for integrating media into every lesson',
    flowSteps: [
      { label: 'A · Analyse Learners', detail: 'Competencies & preferences' },
      { label: 'S · State Objectives', detail: 'ABCD criteria' },
      { label: 'S · Select & U · Utilise', detail: '5 Ps preparation' },
      { label: 'R · Require & E · Evaluate', detail: 'Active practice & revision' },
    ],
    conceptBars: [
      { label: 'ASSURE 6-Stage Sequence', focusWeightPct: 96 },
      { label: 'ABCD Objective Writing Method', focusWeightPct: 92 },
      { label: 'The 5 Ps Media Utilisation Rule', focusWeightPct: 84 },
    ],
  },
  8: {
    diagramTitle: 'Distance Education & Learner Support Architecture',
    subtitle: 'Bridging physical separation through synchronous, asynchronous, and blended modes',
    flowSteps: [
      { label: 'Delivery Mode', detail: 'Online, mobile, blended' },
      { label: 'Two-Way Media', detail: 'Synchronous & async dialogue' },
      { label: 'Support Systems', detail: 'Tutors, feedback, counselling' },
      { label: 'Quality Assurance', detail: 'Equity & completion' },
    ],
    conceptBars: [
      { label: 'Synchronous, Asynchronous & Blended Modes', focusWeightPct: 90 },
      { label: 'Learner Support & Preventing Dropout', focusWeightPct: 86 },
      { label: 'Managing Practical Skills & Access Gaps', focusWeightPct: 78 },
    ],
  },
  9: {
    diagramTitle: 'Learning Resource Centre (LRC) Management Cycle',
    subtitle: 'Coordinating print, non-print, ICT labs, and user orientation in schools',
    flowSteps: [
      { label: 'Acquire & Catalogue', detail: 'Needs check & indexing' },
      { label: 'Store & Maintain', detail: 'ICT upkeep & digital licences' },
      { label: 'Orient & Train', detail: 'Information literacy support' },
      { label: 'Evaluate Usage', detail: 'Budget, equity & safety' },
    ],
    conceptBars: [
      { label: 'LRC Acquisition, Cataloguing & Circulation', focusWeightPct: 88 },
      { label: 'Local Media Production & ICT Maintenance', focusWeightPct: 84 },
      { label: 'Governance, Budgeting & Copyright Ethics', focusWeightPct: 78 },
    ],
  },
};

export interface NoteTopicStudyBar {
  topicNumber: number;
  title: string;
  isRead: boolean;
  mappedPaperId: string;
  mappedPaperCode: string;
  totalQuestions: number;
  totalMarks: number;
  unlocked: boolean;
  submitted: boolean;
  released: boolean;
  redoApproved: boolean;
  releasedMarks: number | null;
}

export interface NotesStudyAnalytics {
  readCount: number;
  totalNotesCount: number;
  readPercentage: number;
  mappedSubmittedCount: number;
  perNoteBars: NoteTopicStudyBar[];
}

export function buildNotesStudyAnalytics(
  noteTopics: ReadonlyArray<{ topicNumber: number; title: string }>,
  readNoteTopicNumbers: readonly number[],
  topicPapers: readonly TopicPaper[],
  completedTopicIds: readonly string[],
  submittedTopicIds: readonly string[],
  approvedRedoTopicIds: readonly string[],
  submissions: readonly StoredSubmission[],
  isTeacher = false,
  hideUnreleasedScores = true
): NotesStudyAnalytics {
  const readSet = new Set(readNoteTopicNumbers);
  const completedSet = new Set(completedTopicIds);
  const submittedSet = new Set(submittedTopicIds);
  const redoSet = new Set(approvedRedoTopicIds);

  const paperMap = new Map(topicPapers.map((p) => [p.id, p]));
  const bestReleasedByPaper = new Map<string, number>();
  for (const sub of submissions) {
    if (hideUnreleasedScores && !sub.resultsReleased) continue;
    const prev = bestReleasedByPaper.get(sub.topicId);
    if (prev === undefined || sub.earnedMarks > prev) {
      bestReleasedByPaper.set(sub.topicId, sub.earnedMarks);
    }
  }

  const perNoteBars: NoteTopicStudyBar[] = noteTopics.map((nt) => {
    const mappedPaperId = getPaperIdForLectureTopic(nt.topicNumber);
    const paper = paperMap.get(mappedPaperId) ?? topicPapers[0];
    const totalQuestions = paper ? paper.questions.length : 0;
    const totalMarks = paper ? getTopicTotalMarks(paper) : 0;
    const unlocked = paper
      ? isTopicUnlocked(paper.id, Array.from(completedSet), isTeacher)
      : true;
    const submitted = paper ? submittedSet.has(paper.id) : false;
    const redoApproved = paper ? redoSet.has(paper.id) : false;
    const releasedMarks = paper ? (bestReleasedByPaper.get(paper.id) ?? null) : null;

    return {
      topicNumber: nt.topicNumber,
      title: nt.title,
      isRead: readSet.has(nt.topicNumber),
      mappedPaperId: paper?.id ?? mappedPaperId,
      mappedPaperCode: paper?.code ?? `Topic ${nt.topicNumber}`,
      totalQuestions,
      totalMarks,
      unlocked,
      submitted,
      released: releasedMarks !== null,
      redoApproved,
      releasedMarks,
    };
  });

  const readCount = perNoteBars.filter((b) => b.isRead).length;
  const totalNotesCount = noteTopics.length;
  const readPercentage =
    totalNotesCount > 0 ? Math.round((readCount / totalNotesCount) * 100) : 0;
  const mappedSubmittedCount = new Set(
    perNoteBars.filter((b) => b.submitted).map((b) => b.mappedPaperId)
  ).size;

  return {
    readCount,
    totalNotesCount,
    readPercentage,
    mappedSubmittedCount,
    perNoteBars,
  };
}

export interface PrintableQuestionItem {
  questionNumber: number;
  typeLabel: 'Multiple Choice' | 'Structured Written';
  questionText: string;
  marks: number;
  recordedResponse: string;
  isAnswered: boolean;
  earnedMarks: number | null;
  passed: boolean | null;
  modelAnswer: string | null;
}

export interface PrintableAssessmentSummaryData {
  topicCode: string;
  topicTitle: string;
  topicSubtitle: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  verificationCode?: string;
  statusLabel: string;
  answeredCount: number;
  totalQuestions: number;
  totalMarks: number;
  earnedMarks: number | null;
  percentage: number | null;
  showScores: boolean;
  timerRemainingFormatted: string;
  violationCount: number;
  teacherComment: string;
  questions: PrintableQuestionItem[];
}

export function buildPrintableAssessmentSummary(params: {
  topic: TopicPaper;
  student: StudentInfo;
  answers: TopicAnswers;
  timerSeconds: number;
  violationCount: number;
  isTeacher?: boolean;
  gradedResult?: GradedTopicResult | null;
  storedSubmission?: StoredSubmission | null;
  resultsReleased?: boolean;
}): PrintableAssessmentSummaryData {
  const {
    topic,
    student,
    answers,
    timerSeconds,
    violationCount,
    isTeacher = false,
    gradedResult = null,
    storedSubmission = null,
    resultsReleased = false,
  } = params;

  const isSubmitted = Boolean(gradedResult || storedSubmission);
  const effectiveReleased = Boolean(resultsReleased || storedSubmission?.resultsReleased);
  const showScores = isSubmitted && (isTeacher || effectiveReleased);
  const totalMarks = getTopicTotalMarks(topic);
  const sourceResults = gradedResult?.questionResults ?? storedSubmission?.questionResults ?? [];

  const questions: PrintableQuestionItem[] = topic.questions.map((q, idx) => {
    const storedQr = sourceResults[idx];
    const draftVal = answers[idx];
    let recordedResponse = '';
    let isAnswered = false;

    if (q.type === 'mcq') {
      if (typeof draftVal === 'number' && draftVal >= 0 && draftVal < q.options.length) {
        const optionLetter = String.fromCharCode(65 + draftVal);
        recordedResponse = `${optionLetter}. ${q.options[draftVal]}`;
        isAnswered = true;
      } else if (storedQr?.studentAnswer && storedQr.studentAnswer !== 'Not answered') {
        recordedResponse = storedQr.studentAnswer;
        isAnswered = true;
      } else {
        recordedResponse = 'Not answered';
      }
    } else {
      if (typeof draftVal === 'string' && draftVal.trim().length > 0) {
        recordedResponse = draftVal.trim();
        isAnswered = true;
      } else if (storedQr?.studentAnswer && storedQr.studentAnswer !== 'Not answered') {
        recordedResponse = storedQr.studentAnswer;
        isAnswered = true;
      } else {
        recordedResponse = 'No written response recorded.';
      }
    }

    return {
      questionNumber: idx + 1,
      typeLabel: q.type === 'mcq' ? 'Multiple Choice' : 'Structured Written',
      questionText: q.question,
      marks: q.marks,
      recordedResponse,
      isAnswered,
      earnedMarks: showScores && storedQr ? storedQr.earnedMarks : null,
      passed: showScores && storedQr ? storedQr.passed : null,
      modelAnswer: showScores && storedQr ? storedQr.modelAnswer : null,
    };
  });

  const answeredCount = questions.filter((q) => q.isAnswered).length;
  const statusLabel = !isSubmitted
    ? 'In-Progress Assessment Draft'
    : showScores
      ? 'Official Analyzed Assessment Summary'
      : 'Submitted · Awaiting Teacher Analysis & Release';

  return {
    topicCode: topic.code,
    topicTitle: topic.title,
    topicSubtitle: topic.subtitle,
    studentName: student.name,
    studentEmail: student.email,
    studentPhone: student.phone,
    verificationCode: student.verificationCode,
    statusLabel,
    answeredCount,
    totalQuestions: topic.questions.length,
    totalMarks,
    earnedMarks: showScores
      ? (gradedResult?.earnedMarks ?? storedSubmission?.earnedMarks ?? null)
      : null,
    percentage: showScores
      ? (gradedResult?.percentage ?? storedSubmission?.percentage ?? null)
      : null,
    showScores,
    timerRemainingFormatted: formatCountdown(timerSeconds),
    violationCount: storedSubmission?.violationCount ?? violationCount,
    teacherComment: showScores ? (storedSubmission?.teacherComment ?? '') : '',
    questions,
  };
}

export function sanitizeEmailHeaderValue(value: string, maxLen = 200): string {
  return value.replace(/[\r\n\0]+/g, ' ').trim().slice(0, maxLen);
}

export function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function encodeUtf8Base64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function encodeUtf8Base64Url(input: string): string {
  return encodeUtf8Base64(input)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export interface ResultReleaseEmailContent {
  to: string;
  replyTo?: string;
  subject: string;
  portalUrl: string;
  textBody: string;
  htmlBody: string;
}

export function buildResultReleaseEmailContent(params: {
  studentName: string;
  studentEmail: string;
  topicCode: string;
  topicTitle: string;
  earnedMarks: number;
  totalMarks: number;
  percentage: number;
  teacherComment?: string;
  questionResults?: GradedQuestionResult[];
  portalOrigin: string;
  teacherEmail?: string;
}): ResultReleaseEmailContent {
  const cleanTo = sanitizeEmailHeaderValue(params.studentEmail, 160).toLowerCase();
  const cleanName = sanitizeEmailHeaderValue(params.studentName, 120) || 'Student';
  const cleanCode = sanitizeEmailHeaderValue(params.topicCode, 40) || 'TDC 300';
  const cleanTitle = sanitizeEmailHeaderValue(params.topicTitle, 160) || 'Assessment';
  const safeEarned = Math.max(0, Math.round(params.earnedMarks));
  const safeTotal = Math.max(1, Math.round(params.totalMarks));
  const safePct = Math.max(0, Math.min(100, Math.round(params.percentage)));
  const cleanComment = (params.teacherComment ?? '').replace(/\0/g, '').trim().slice(0, 1000);
  const cleanOrigin = params.portalOrigin.replace(/\/+$/, '');
  const portalUrl = `${cleanOrigin}/?portal=student`;
  const cleanReplyTo = params.teacherEmail
    ? sanitizeEmailHeaderValue(params.teacherEmail, 160).toLowerCase()
    : undefined;

  const subject = sanitizeEmailHeaderValue(
    `TDC 300 Results Released - ${cleanCode}: ${cleanTitle} (${safeEarned}/${safeTotal}, ${safePct}%)`,
    180
  );

  const items = (params.questionResults ?? []).slice(0, 20);
  const textBreakdownLines = items.map((qr, idx) => {
    const qNum = Number.isFinite(qr.questionIndex) ? qr.questionIndex + 1 : idx + 1;
    const status = qr.passed ? 'PASS' : 'REVIEW';
    const studentAns = (qr.studentAnswer || 'No response recorded').replace(/\s+/g, ' ').trim();
    const modelAns = (qr.modelAnswer || '').replace(/\s+/g, ' ').trim();
    return [
      `Q${qNum} [${qr.earnedMarks}/${qr.maxMarks} - ${status}]: ${qr.questionText || `Question ${qNum}`}`,
      `   Your Answer: ${studentAns.slice(0, 320)}`,
      modelAns ? `   Marking Guide: ${modelAns.slice(0, 320)}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  });

  const textBody = [
    'TDC 300 BY TEACHER OMULANDO - ANALYZED RESULTS RELEASED',
    '=========================================================',
    `Hello ${cleanName},`,
    '',
    `Your ${cleanCode}: ${cleanTitle} assessment has been analyzed and forwarded to your Student Portal.`,
    '',
    `Official Score: ${safeEarned} / ${safeTotal} (${safePct}%)`,
    ...(cleanComment ? ['', `Teacher Analysis Note:`, cleanComment] : []),
    ...(textBreakdownLines.length > 0
      ? ['', 'QUESTION-BY-QUESTION BREAKDOWN:', ...textBreakdownLines]
      : []),
    '',
    `Open your Student Portal to review your full script and feedback:`,
    portalUrl,
    '',
    'Copyright © 2026 Teacher Omulando · TDC 300 Educational Technology & Media.',
  ].join('\n');

  const htmlRows = items
    .map((qr, idx) => {
      const qNum = Number.isFinite(qr.questionIndex) ? qr.questionIndex + 1 : idx + 1;
      const badgeBg = qr.passed ? '#e6f4ea' : '#fce8e6';
      const badgeColor = qr.passed ? '#137333' : '#c5221f';
      const status = qr.passed ? 'PASS' : 'REVIEW';
      const studentAns = (qr.studentAnswer || 'No response recorded').trim().slice(0, 320);
      const modelAns = (qr.modelAnswer || '').trim().slice(0, 320);

      return `<div style="margin:0 0 12px 0;padding:12px;border:1px solid #dde2df;border-radius:6px;background:#fcfcfa;">
        <div style="font-weight:700;color:#14362b;font-size:13px;margin-bottom:6px;">
          Q${qNum} · ${qr.earnedMarks}/${qr.maxMarks} marks
          <span style="display:inline-block;margin-left:8px;padding:2px 8px;border-radius:4px;font-size:11px;background:${badgeBg};color:${badgeColor};">${status}</span>
        </div>
        ${qr.questionText ? `<div style="font-size:13px;color:#1c2421;margin-bottom:6px;">${escapeEmailHtml(qr.questionText)}</div>` : ''}
        <div style="font-size:12px;color:#1c2421;margin-bottom:4px;"><strong>Your Answer:</strong> ${escapeEmailHtml(studentAns)}</div>
        ${modelAns ? `<div style="font-size:12px;color:#4b5853;"><strong>Marking Guide:</strong> ${escapeEmailHtml(modelAns)}</div>` : ''}
      </div>`;
    })
    .join('');

  const htmlBody = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:20px;background:#f8f7f3;font-family:Arial,Helvetica,sans-serif;color:#1c2421;">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #dde2df;border-top:4px solid #14362b;border-radius:8px;padding:24px;">
      <p style="margin:0 0 6px 0;font-size:12px;font-weight:700;color:#c87d28;letter-spacing:0.04em;text-transform:uppercase;">TDC 300 by Teacher Omulando</p>
      <h1 style="margin:0 0 14px 0;font-size:20px;color:#14362b;">Official Analyzed Results Released</h1>
      <p style="margin:0 0 16px 0;font-size:14px;line-height:1.5;color:#4b5853;">
        Hello <strong style="color:#14362b;">${escapeEmailHtml(cleanName)}</strong>,<br/>
        Your <strong style="color:#14362b;">${escapeEmailHtml(cleanCode)}: ${escapeEmailHtml(cleanTitle)}</strong> submission has been analyzed and forwarded to your Student Portal.
      </p>
      <div style="padding:14px 16px;background:#eef5f1;border:1px solid #14362b33;border-radius:6px;margin-bottom:16px;">
        <div style="font-size:12px;color:#4b5853;">Official Score</div>
        <div style="font-size:22px;font-weight:700;color:#14362b;">${safeEarned} / ${safeTotal} (${safePct}%)</div>
      </div>
      ${
        cleanComment
          ? `<div style="padding:12px 14px;background:#fcf6eb;border-left:4px solid #c87d28;border-radius:4px;margin-bottom:18px;font-size:13px;line-height:1.5;">
              <strong style="color:#14362b;">Teacher Analysis Note:</strong><br/>
              ${escapeEmailHtml(cleanComment).replace(/\r?\n/g, '<br/>')}
            </div>`
          : ''
      }
      ${
        htmlRows
          ? `<h2 style="margin:18px 0 10px 0;font-size:15px;color:#14362b;">Question-by-Question Breakdown</h2>${htmlRows}`
          : ''
      }
      <div style="margin-top:20px;">
        <a href="${escapeEmailHtml(portalUrl)}" style="display:inline-block;padding:10px 18px;background:#14362b;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;border-radius:6px;">Open Student Portal</a>
      </div>
      <p style="margin:18px 0 0 0;font-size:11px;color:#4b5853;">
        Portal link: ${escapeEmailHtml(portalUrl)}
      </p>
    </div>
  </body>
</html>`;

  return {
    to: cleanTo,
    replyTo: cleanReplyTo,
    subject,
    portalUrl,
    textBody,
    htmlBody,
  };
}

export function buildRawMimeEmail(params: {
  to: string;
  cc?: string;
  from?: string;
  replyTo?: string;
  subject: string;
  textBody: string;
  htmlBody?: string;
}): string {
  const cleanTo = sanitizeEmailHeaderValue(params.to, 160);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
    throw new Error('Valid student recipient email address is required.');
  }

  const cleanSubject = sanitizeEmailHeaderValue(params.subject, 200) || 'TDC 300 Results Released';
  const encodedSubject = `=?UTF-8?B?${encodeUtf8Base64(cleanSubject)}?=`;
  const headers: string[] = [`To: ${cleanTo}`];

  if (params.cc) {
    const cleanCc = sanitizeEmailHeaderValue(params.cc, 160);
    if (
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanCc) &&
      cleanCc.toLowerCase() !== cleanTo.toLowerCase()
    ) {
      headers.push(`Cc: ${cleanCc}`);
    }
  }
  if (params.from) {
    const cleanFrom = sanitizeEmailHeaderValue(params.from, 160);
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanFrom)) {
      headers.push(`From: ${cleanFrom}`);
    }
  }
  if (params.replyTo) {
    const cleanReplyTo = sanitizeEmailHeaderValue(params.replyTo, 160);
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanReplyTo)) {
      headers.push(`Reply-To: ${cleanReplyTo}`);
    }
  }

  headers.push(`Subject: ${encodedSubject}`, 'MIME-Version: 1.0');

  let rawMessage = '';
  if (params.htmlBody) {
    const boundary = `tdc300_${Date.now().toString(36)}_alt`;
    headers.push(`Content-Type: multipart/alternative; boundary="${boundary}"`);
    rawMessage = [
      ...headers,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      encodeUtf8Base64(params.textBody),
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      encodeUtf8Base64(params.htmlBody),
      '',
      `--${boundary}--`,
      '',
    ].join('\r\n');
  } else {
    headers.push(
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: base64'
    );
    rawMessage = [...headers, '', encodeUtf8Base64(params.textBody), ''].join('\r\n');
  }

  return encodeUtf8Base64Url(rawMessage);
}

export function buildGmailWebComposeUrl(
  submission: StoredSubmission,
  portalOrigin: string
): string {
  const email = buildResultReleaseEmailContent({
    studentName: submission.studentName,
    studentEmail: submission.studentEmail,
    topicCode: submission.topicCode,
    topicTitle: submission.topicTitle,
    earnedMarks: submission.earnedMarks,
    totalMarks: submission.totalMarks,
    percentage: submission.percentage,
    teacherComment: submission.teacherComment,
    questionResults: submission.questionResults,
    portalOrigin,
  });
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email.to)}&su=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(email.textBody)}`;
}

export interface MassReleaseTarget {
  submission: StoredSubmission;
  questionResults: GradedQuestionResult[];
  earnedMarks: number;
  percentage: number;
  teacherComment: string;
}

export interface MassReleasePlan {
  targets: MassReleaseTarget[];
  uniqueStudentCount: number;
  pendingCount: number;
  alreadyReleasedCount: number;
  topicCounts: Array<{ topicCode: string; count: number }>;
}

export function computeEditedSubmissionTotals(
  submission: StoredSubmission,
  editedMarksByQuestion?: Record<number, number>
): {
  questionResults: GradedQuestionResult[];
  earnedMarks: number;
  percentage: number;
} {
  const edits = editedMarksByQuestion ?? {};
  const questionResults = submission.questionResults.map((qr) => {
    const override = edits[qr.questionIndex];
    const earnedMarks =
      typeof override === 'number' && Number.isFinite(override)
        ? Math.max(0, Math.min(qr.maxMarks, Math.round(override)))
        : qr.earnedMarks;
    return {
      ...qr,
      earnedMarks,
      passed: earnedMarks >= Math.ceil(qr.maxMarks * 0.5),
    };
  });

  const computedEarned =
    questionResults.length > 0
      ? questionResults.reduce((sum, qr) => sum + qr.earnedMarks, 0)
      : Math.max(0, Math.min(submission.totalMarks, Math.round(submission.earnedMarks)));
  const percentage =
    submission.totalMarks > 0
      ? Math.min(100, Math.round((computedEarned / submission.totalMarks) * 100))
      : submission.percentage;

  return {
    questionResults,
    earnedMarks: computedEarned,
    percentage,
  };
}

export function selectMassReleaseTargets(params: {
  submissions: readonly StoredSubmission[];
  selectedIds?: readonly string[];
  editedScores?: Record<string, Record<number, number>>;
  commentDrafts?: Record<string, string>;
  sharedTeacherNote?: string;
  includeAlreadyReleased?: boolean;
}): MassReleasePlan {
  const {
    submissions,
    selectedIds = [],
    editedScores = {},
    commentDrafts = {},
    sharedTeacherNote = '',
    includeAlreadyReleased = false,
  } = params;

  const selectedSet = new Set(selectedIds);
  const usingExplicitSelection = selectedSet.size > 0;
  const seenIds = new Set<string>();
  const cleanSharedNote = sharedTeacherNote.replace(/\0/g, '').trim().slice(0, 1000);

  const chosen = submissions.filter((sub) => {
    if (seenIds.has(sub.id)) return false;
    if (usingExplicitSelection) {
      if (!selectedSet.has(sub.id)) return false;
    } else if (!includeAlreadyReleased && sub.resultsReleased) {
      return false;
    }
    seenIds.add(sub.id);
    return true;
  });

  const topicMap = new Map<string, number>();
  const studentIdentitySet = new Set<string>();
  let pendingCount = 0;
  let alreadyReleasedCount = 0;

  const targets: MassReleaseTarget[] = chosen.map((sub) => {
    const totals = computeEditedSubmissionTotals(sub, editedScores[sub.id]);
    const hasDraft = Object.prototype.hasOwnProperty.call(commentDrafts, sub.id);
    const individualComment = (hasDraft ? commentDrafts[sub.id] : sub.teacherComment)
      .replace(/\0/g, '')
      .trim()
      .slice(0, 1000);
    const teacherComment = individualComment || cleanSharedNote;

    if (sub.resultsReleased) {
      alreadyReleasedCount += 1;
    } else {
      pendingCount += 1;
    }

    const identityKey = (sub.studentEmail || sub.uid || sub.id).trim().toLowerCase();
    studentIdentitySet.add(identityKey);
    topicMap.set(sub.topicCode, (topicMap.get(sub.topicCode) ?? 0) + 1);

    return {
      submission: sub,
      questionResults: totals.questionResults,
      earnedMarks: totals.earnedMarks,
      percentage: totals.percentage,
      teacherComment,
    };
  });

  const topicCounts = Array.from(topicMap.entries()).map(([topicCode, count]) => ({
    topicCode,
    count,
  }));

  return {
    targets,
    uniqueStudentCount: studentIdentitySet.size,
    pendingCount,
    alreadyReleasedCount,
    topicCounts,
  };
}

export interface MassReleaseFailureItem {
  studentName: string;
  studentEmail: string;
  topicCode: string;
  reason: string;
  stage?: 'release' | 'email';
}

export interface MassReleaseProgress {
  done: number;
  total: number;
  releasedCount: number;
  emailedCount: number;
  succeededCount: number;
  failedCount: number;
  sendEmail: boolean;
  currentStudentName?: string;
  failures: MassReleaseFailureItem[];
}

export interface MassReleaseBatchResult {
  total: number;
  releasedCount: number;
  emailedCount: number;
  succeededCount: number;
  failedCount: number;
  failedEmails: MassReleaseFailureItem[];
  sessionExpired: boolean;
}

export interface MassReleaseBarStats {
  total: number;
  done: number;
  succeededCount: number;
  failedCount: number;
  remainingCount: number;
  completedPercent: number;
  succeededPercent: number;
  failedPercent: number;
}

export function computeMassReleaseProgressStats(
  progress: Pick<MassReleaseProgress, 'done' | 'total' | 'succeededCount' | 'failedCount'>
): MassReleaseBarStats {
  const safeTotal =
    Number.isFinite(progress.total) && progress.total > 0 ? Math.floor(progress.total) : 0;
  if (safeTotal === 0) {
    return {
      total: 0,
      done: 0,
      succeededCount: 0,
      failedCount: 0,
      remainingCount: 0,
      completedPercent: 0,
      succeededPercent: 0,
      failedPercent: 0,
    };
  }

  const rawSucceeded = Number.isFinite(progress.succeededCount)
    ? Math.max(0, Math.floor(progress.succeededCount))
    : 0;
  const rawFailed = Number.isFinite(progress.failedCount)
    ? Math.max(0, Math.floor(progress.failedCount))
    : 0;
  const rawDone = Number.isFinite(progress.done) ? Math.max(0, Math.floor(progress.done)) : 0;

  const succeededCount = Math.min(safeTotal, rawSucceeded);
  const failedCount = Math.min(safeTotal - succeededCount, rawFailed);
  const done = Math.min(safeTotal, Math.max(rawDone, succeededCount + failedCount));
  const remainingCount = Math.max(0, safeTotal - done);

  const succeededPercent = Math.min(100, Math.round((succeededCount / safeTotal) * 100));
  const failedPercent = Math.min(
    100 - succeededPercent,
    Math.round((failedCount / safeTotal) * 100)
  );
  const completedPercent = Math.min(100, Math.round((done / safeTotal) * 100));

  return {
    total: safeTotal,
    done,
    succeededCount,
    failedCount,
    remainingCount,
    completedPercent,
    succeededPercent,
    failedPercent,
  };
}

export type SortDirection = 'asc' | 'desc';

export type StudentDirectorySortKey =
  | 'name'
  | 'latestSubmissionMs'
  | 'completedTopics'
  | 'updatedAtMs';

export interface EnrichedStudentDirectoryRow extends StudentDirectoryEntry {
  latestSubmissionMs: number | null;
  submissionCount: number;
  completedCount: number;
}

export function buildEnrichedStudentDirectory(
  students: readonly StudentDirectoryEntry[],
  submissions: readonly StoredSubmission[]
): EnrichedStudentDirectoryRow[] {
  const byUid = new Map<string, { latestMs: number; count: number }>();
  const byEmail = new Map<string, { latestMs: number; count: number }>();

  for (const sub of submissions) {
    if (sub.uid) {
      const prev = byUid.get(sub.uid);
      byUid.set(sub.uid, {
        latestMs: prev ? Math.max(prev.latestMs, sub.submittedAtMs) : sub.submittedAtMs,
        count: (prev?.count ?? 0) + 1,
      });
    }
    const lowerEmail = sub.studentEmail.trim().toLowerCase();
    if (lowerEmail) {
      const prev = byEmail.get(lowerEmail);
      byEmail.set(lowerEmail, {
        latestMs: prev ? Math.max(prev.latestMs, sub.submittedAtMs) : sub.submittedAtMs,
        count: (prev?.count ?? 0) + 1,
      });
    }
  }

  return students.map((st) => {
    const uidStats = byUid.get(st.uid);
    const emailStats = byEmail.get(st.email.trim().toLowerCase());
    const matched = uidStats ?? emailStats;
    return {
      ...st,
      latestSubmissionMs: matched ? matched.latestMs : null,
      submissionCount: matched ? matched.count : 0,
      completedCount: st.completedTopicIds.length,
    };
  });
}

export function sortStudentDirectoryRows(
  rows: readonly EnrichedStudentDirectoryRow[],
  sortKey: StudentDirectorySortKey,
  direction: SortDirection
): EnrichedStudentDirectoryRow[] {
  const factor = direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (sortKey === 'name') {
      const cmp = a.name.trim().localeCompare(b.name.trim(), undefined, {
        sensitivity: 'base',
      });
      if (cmp !== 0) return cmp * factor;
      return a.email.localeCompare(b.email) * factor;
    }

    if (sortKey === 'latestSubmissionMs') {
      if (a.latestSubmissionMs === null && b.latestSubmissionMs === null) {
        return a.name.trim().localeCompare(b.name.trim(), undefined, { sensitivity: 'base' });
      }
      if (a.latestSubmissionMs === null) return 1;
      if (b.latestSubmissionMs === null) return -1;
      if (a.latestSubmissionMs !== b.latestSubmissionMs) {
        return (a.latestSubmissionMs - b.latestSubmissionMs) * factor;
      }
      return a.name.trim().localeCompare(b.name.trim(), undefined, { sensitivity: 'base' });
    }

    if (sortKey === 'completedTopics') {
      if (a.completedCount !== b.completedCount) {
        return (a.completedCount - b.completedCount) * factor;
      }
      if ((a.latestSubmissionMs ?? 0) !== (b.latestSubmissionMs ?? 0)) {
        return ((a.latestSubmissionMs ?? 0) - (b.latestSubmissionMs ?? 0)) * -1;
      }
      return a.name.trim().localeCompare(b.name.trim(), undefined, { sensitivity: 'base' });
    }

    if (a.updatedAtMs !== b.updatedAtMs) {
      return (a.updatedAtMs - b.updatedAtMs) * factor;
    }
    return a.name.trim().localeCompare(b.name.trim(), undefined, { sensitivity: 'base' });
  });
}

export type SubmissionSortKey =
  | 'submittedAtMs'
  | 'studentName'
  | 'percentage'
  | 'topicCode';

export function sortSubmissions(
  submissions: readonly StoredSubmission[],
  sortKey: SubmissionSortKey,
  direction: SortDirection
): StoredSubmission[] {
  const factor = direction === 'asc' ? 1 : -1;
  return [...submissions].sort((a, b) => {
    if (sortKey === 'studentName') {
      const cmp = a.studentName.trim().localeCompare(b.studentName.trim(), undefined, {
        sensitivity: 'base',
      });
      if (cmp !== 0) return cmp * factor;
      return b.submittedAtMs - a.submittedAtMs;
    }
    if (sortKey === 'percentage') {
      if (a.percentage !== b.percentage) {
        return (a.percentage - b.percentage) * factor;
      }
      return b.submittedAtMs - a.submittedAtMs;
    }
    if (sortKey === 'topicCode') {
      const cmp = a.topicCode.trim().localeCompare(b.topicCode.trim(), undefined, {
        sensitivity: 'base',
      });
      if (cmp !== 0) return cmp * factor;
      return b.submittedAtMs - a.submittedAtMs;
    }
    return (a.submittedAtMs - b.submittedAtMs) * factor;
  });
}

export interface VerificationRequestEntry {
  id: string;
  uid: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string;
  requesterRole: 'student' | 'teacher';
  verificationCode: string;
  status: 'pending' | 'sent';
  requestedAtMs: number;
  sentAtMs: number;
  sentChannel: '' | 'gmail' | 'smtp';
  sentToRequester: boolean;
  sentCopyToTeacher: boolean;
}

export interface VerificationRecipientPlan {
  requesterEmail: string;
  teacherEmail: string;
  includeTeacherCopy: boolean;
  requesterIsTeacher: boolean;
  recipients: string[];
}

export function resolveVerificationRecipients(params: {
  requesterEmail: string;
  teacherEmail?: string;
  includeTeacherCopy?: boolean;
}): VerificationRecipientPlan {
  const requesterEmail = sanitizeEmailHeaderValue(params.requesterEmail, 160).toLowerCase();
  const teacherEmail = sanitizeEmailHeaderValue(
    params.teacherEmail || TEACHER_EMAIL,
    160
  ).toLowerCase();
  const includeTeacherCopy = params.includeTeacherCopy !== false;
  const requesterIsTeacher = Boolean(requesterEmail && requesterEmail === teacherEmail);

  const recipients: string[] = [];
  if (requesterEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requesterEmail)) {
    recipients.push(requesterEmail);
  }
  if (
    includeTeacherCopy &&
    teacherEmail &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(teacherEmail) &&
    teacherEmail !== requesterEmail
  ) {
    recipients.push(teacherEmail);
  }

  return {
    requesterEmail,
    teacherEmail,
    includeTeacherCopy,
    requesterIsTeacher,
    recipients,
  };
}

export interface VerificationEmailContent {
  to: string;
  replyTo?: string;
  subject: string;
  portalUrl: string;
  textBody: string;
  htmlBody: string;
}

export function buildVerificationEmailContent(params: {
  recipientEmail: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone?: string;
  requesterRole: 'student' | 'teacher';
  verificationCode: string;
  portalOrigin: string;
  teacherEmail?: string;
  isTeacherCopy?: boolean;
}): VerificationEmailContent {
  const cleanRecipient = sanitizeEmailHeaderValue(params.recipientEmail, 160).toLowerCase();
  const cleanName = sanitizeEmailHeaderValue(params.requesterName, 120) || 'TDC 300 User';
  const cleanReqEmail = sanitizeEmailHeaderValue(params.requesterEmail, 160).toLowerCase();
  const cleanPhone = sanitizeEmailHeaderValue(params.requesterPhone || 'Not Provided', 30);
  const cleanCode = sanitizeEmailHeaderValue(params.verificationCode, 40) || 'OML-VERIFIED';
  const cleanTeacher = sanitizeEmailHeaderValue(
    params.teacherEmail || TEACHER_EMAIL,
    160
  ).toLowerCase();
  const roleLabel = params.requesterRole === 'teacher' ? 'Teacher / Co-Teacher' : 'Student Candidate';
  const cleanOrigin = params.portalOrigin.replace(/\/+$/, '');
  const portalUrl = `${cleanOrigin}/?portal=${params.requesterRole}`;
  const isTeacherCopy = Boolean(params.isTeacherCopy);

  const subject = sanitizeEmailHeaderValue(
    isTeacherCopy
      ? `TDC 300 Verification Copy (${roleLabel}) - ${cleanName} - Pass ${cleanCode}`
      : `TDC 300 Account Verified - Pass ${cleanCode} (${cleanName})`,
    180
  );

  const textBody = [
    isTeacherCopy
      ? 'TDC 300 BY TEACHER OMULANDO - VERIFICATION NOTIFICATION COPY'
      : 'TDC 300 BY TEACHER OMULANDO - ACCOUNT VERIFICATION CONFIRMATION',
    '================================================================',
    isTeacherCopy
      ? `Hello Teacher Omulando (${cleanTeacher}),`
      : `Hello ${cleanName},`,
    '',
    isTeacherCopy
      ? `A verification email has been issued to ${cleanName} (${cleanReqEmail}). Below is your official verification copy:`
      : `Your TDC 300 ${roleLabel} account (${cleanReqEmail}) is verified and active on the portal.`,
    '',
    `Account Role: ${roleLabel}`,
    `Full Name: ${cleanName}`,
    `Registered Email: ${cleanReqEmail}`,
    `WhatsApp / Phone: ${cleanPhone}`,
    `Verification Pass Code: ${cleanCode}`,
    `Verified Through: Teacher Omulando (${cleanTeacher})`,
    '',
    `Open Portal: ${portalUrl}`,
    '',
    'If you requested a verification link for Email & Password sign-in, also check your Inbox/Spam for noreply@elated-axiom-0drm3.firebaseapp.com or use Google Sign-In for instant access.',
    '',
    'Copyright © 2026 Teacher Omulando · TDC 300 Educational Technology & Media.',
  ].join('\n');

  const htmlBody = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:20px;background:#f8f7f3;font-family:Arial,Helvetica,sans-serif;color:#1c2421;">
    <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #dde2df;border-top:4px solid #14362b;border-radius:8px;padding:24px;">
      <p style="margin:0 0 6px 0;font-size:12px;font-weight:700;color:#c87d28;letter-spacing:0.04em;text-transform:uppercase;">TDC 300 by Teacher Omulando</p>
      <h1 style="margin:0 0 12px 0;font-size:20px;color:#14362b;">${
        isTeacherCopy
          ? 'Verification Email Copy (Teacher &amp; Admin Record)'
          : 'Account Verified &amp; Active'
      }</h1>
      <p style="margin:0 0 16px 0;font-size:14px;line-height:1.5;color:#4b5853;">
        ${
          isTeacherCopy
            ? `Verification issued for <strong style="color:#14362b;">${escapeEmailHtml(cleanName)}</strong> (<span style="color:#14362b;">${escapeEmailHtml(cleanReqEmail)}</span>).`
            : `Hello <strong style="color:#14362b;">${escapeEmailHtml(cleanName)}</strong>, your ${escapeEmailHtml(roleLabel)} portal access is verified and active.`
        }
      </p>
      <div style="padding:14px 16px;background:#eef5f1;border:1px solid #13733333;border-radius:6px;margin-bottom:16px;">
        <div style="font-size:12px;color:#4b5853;">Official Verification Pass</div>
        <div style="font-size:20px;font-weight:700;font-family:monospace;color:#137333;">${escapeEmailHtml(cleanCode)}</div>
        <div style="margin-top:6px;font-size:12px;color:#14362b;">
          Role: <strong>${escapeEmailHtml(roleLabel)}</strong> · Email: <strong>${escapeEmailHtml(cleanReqEmail)}</strong> · Phone: <strong>${escapeEmailHtml(cleanPhone)}</strong>
        </div>
      </div>
      <div style="margin-top:18px;">
        <a href="${escapeEmailHtml(portalUrl)}" style="display:inline-block;padding:10px 18px;background:#c87d28;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;border-radius:6px;">Open ${escapeEmailHtml(roleLabel)} Portal</a>
      </div>
      <p style="margin:16px 0 0 0;font-size:11px;color:#4b5853;">
        Portal link: ${escapeEmailHtml(portalUrl)}
      </p>
    </div>
  </body>
</html>`;

  return {
    to: cleanRecipient,
    replyTo: cleanTeacher,
    subject,
    portalUrl,
    textBody,
    htmlBody,
  };
}

export function buildVerificationGmailWebUrl(params: {
  requesterName: string;
  requesterEmail: string;
  requesterPhone?: string;
  requesterRole: 'student' | 'teacher';
  verificationCode: string;
  portalOrigin: string;
  teacherEmail?: string;
  includeTeacherCopy?: boolean;
}): string {
  const plan = resolveVerificationRecipients({
    requesterEmail: params.requesterEmail,
    teacherEmail: params.teacherEmail,
    includeTeacherCopy: params.includeTeacherCopy,
  });
  const content = buildVerificationEmailContent({
    recipientEmail: plan.requesterEmail || plan.teacherEmail,
    requesterName: params.requesterName,
    requesterEmail: plan.requesterEmail || plan.teacherEmail,
    requesterPhone: params.requesterPhone,
    requesterRole: params.requesterRole,
    verificationCode: params.verificationCode,
    portalOrigin: params.portalOrigin,
    teacherEmail: plan.teacherEmail,
    isTeacherCopy: false,
  });
  const ccParam =
    plan.includeTeacherCopy && !plan.requesterIsTeacher && plan.teacherEmail
      ? `&cc=${encodeURIComponent(plan.teacherEmail)}`
      : '';
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(content.to)}${ccParam}&su=${encodeURIComponent(content.subject)}&body=${encodeURIComponent(content.textBody)}`;
}

export function buildVerificationMailtoUrl(params: {
  requesterName: string;
  requesterEmail: string;
  requesterPhone?: string;
  requesterRole: 'student' | 'teacher';
  verificationCode: string;
  portalOrigin: string;
  teacherEmail?: string;
  includeTeacherCopy?: boolean;
}): string {
  const plan = resolveVerificationRecipients({
    requesterEmail: params.requesterEmail,
    teacherEmail: params.teacherEmail,
    includeTeacherCopy: params.includeTeacherCopy,
  });
  const content = buildVerificationEmailContent({
    recipientEmail: plan.requesterEmail || plan.teacherEmail,
    requesterName: params.requesterName,
    requesterEmail: plan.requesterEmail || plan.teacherEmail,
    requesterPhone: params.requesterPhone,
    requesterRole: params.requesterRole,
    verificationCode: params.verificationCode,
    portalOrigin: params.portalOrigin,
    teacherEmail: plan.teacherEmail,
    isTeacherCopy: false,
  });
  const ccParam =
    plan.includeTeacherCopy && !plan.requesterIsTeacher && plan.teacherEmail
      ? `cc=${encodeURIComponent(plan.teacherEmail)}&`
      : '';
  return `mailto:${encodeURIComponent(content.to)}?${ccParam}subject=${encodeURIComponent(content.subject)}&body=${encodeURIComponent(content.textBody)}`;
}

export function mapEmailVerificationError(code: string, email: string): string {
  const target = email.trim() || 'your email address';
  switch (code) {
    case 'auth/too-many-requests':
      return `Firebase temporarily rate-limited verification emails for ${target}. Wait 1–2 minutes before retrying, or click "Request Teacher Verification" so Teacher Omulando can send your verification directly via Gmail.`;
    case 'auth/invalid-email':
      return 'The email address on this account is invalid.';
    case 'auth/network-request-failed':
      return 'Network connection error while requesting verification email. Check your internet connection and retry.';
    case 'auth/user-token-expired':
    case 'auth/requires-recent-login':
      return 'Please sign out and sign back in once, then resend your verification email.';
    default:
      return `Could not deliver automatic Firebase verification to ${target}. Check your Spam/All Mail folder for noreply@elated-axiom-0drm3.firebaseapp.com, or click "Request Teacher Verification" so it is sent to both you and Teacher Omulando.`;
  }
}





