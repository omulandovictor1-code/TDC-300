import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { TOPIC_PAPERS, TEACHER_EMAIL } from '../data/topicPapers';
import { PAST_PAPER_BANK, PAST_PAPER_IDS } from '../data/pastPapers';
import { LECTURE_NOTES } from '../data/lectureNotes';
import {
  buildAutoVerificationCode,
  buildCourseCoverageAnalytics,
  buildDefaultStudentName,
  filterCoreTopicIds,
  formatCountdown,
  getPastPaperGradeClassification,
  gradePastPaperSubmission,
  selectPastPaperQuestions,
  toStoredPastPaperSummary,
  validateFeedbackInput,
  validateStudentInfo,
  gradeTopicSubmission,
  buildDualEmailMailto,
  countAnsweredQuestions,
  getTopicTotalMarks,
  hasInactivityExpired,
  INACTIVITY_TIMEOUT_MS,
  isTeacherAdminEmail,
  isTopicUnlocked,
  getNextTopicId,
  sanitizeAnswersForStorage,
  restoreAnswersFromStorage,
  buildSubmissionsCsv,
  validateResetEmail,
  validatePasswordStrength,
  mapPasswordResetAuthError,
  mapPasswordResetConfirmError,
  mapGoogleSignInError,
  parseAuthActionParams,
  canStudentViewSubmissionResults,
  isAttemptLockedForStudent,
  normalizeWhatsAppPhone,
  buildWhatsAppInviteUrl,
  parseRosterInviteLines,
  buildResultReleaseMailto,
  getPaperIdForLectureTopic,
  LECTURE_TOPIC_GRAPHICS,
  buildNotesStudyAnalytics,
  hashPbkdf2Client,
  verifyPbkdf2Offline,
  buildPrintableAssessmentSummary,
  sanitizeEmailHeaderValue,
  encodeUtf8Base64Url,
  buildResultReleaseEmailContent,
  buildRawMimeEmail,
  buildGmailWebComposeUrl,
  computeEditedSubmissionTotals,
  selectMassReleaseTargets,
  filterReleasedSubmissions,
  buildReleasedResultsCsv,
  buildReleasedResultsExcelXml,
} from './assessment';

test('each TDC 300 topic paper contains at least 15 questions and teacher email is omulandovictor1@gmail.com', () => {
  assert.equal(TEACHER_EMAIL, 'omulandovictor1@gmail.com');
  assert.equal(TOPIC_PAPERS.length, 4);
  for (const topic of TOPIC_PAPERS) {
    assert.ok(topic.questions.length >= 15, `${topic.id} has fewer than 15 questions`);
  }
});

test('formatCountdown formats 90 minutes, zero, and negative bounds cleanly', () => {
  assert.equal(formatCountdown(5400), '01:30:00');
  assert.equal(formatCountdown(3661), '01:01:01');
  assert.equal(formatCountdown(59), '00:00:59');
  assert.equal(formatCountdown(0), '00:00:00');
  assert.equal(formatCountdown(-12), '00:00:00');
});

test('validateStudentInfo rejects empty or malformed inputs and accepts valid candidate info', () => {
  const invalid = validateStudentInfo({ name: '', phone: '123', email: 'not-an-email' });
  assert.ok(invalid.name);
  assert.ok(invalid.phone);
  assert.ok(invalid.email);

  const valid = validateStudentInfo({
    name: 'Jane Wanjiku Kamau',
    phone: '0712 345 678',
    email: 'jane.kamau@students.ac.ke',
  });
  assert.deepEqual(valid, {});
});

test('sequential topic unlocking requires previous topic submission for students', () => {
  assert.equal(isTopicUnlocked('topic1', []), true);
  assert.equal(isTopicUnlocked('topic2', []), false);
  assert.equal(isTopicUnlocked('topic4_5', ['topic1']), false);
  assert.equal(isTopicUnlocked('topic2', ['topic1']), true);
  assert.equal(isTopicUnlocked('topic6_7_8', ['topic1', 'topic2', 'topic4_5']), true);
  assert.equal(isTopicUnlocked('topic6_7_8', [], true), true);

  assert.equal(getNextTopicId('topic1'), 'topic2');
  assert.equal(getNextTopicId('topic6_7_8'), null);
});

test('gradeTopicSubmission scores MCQs and written keyword matches accurately', () => {
  const topic1 = TOPIC_PAPERS[0];
  const totalMarks = getTopicTotalMarks(topic1);
  assert.ok(totalMarks > 20);

  const partial = gradeTopicSubmission(topic1, {
    0: 1, // 2m
    1: 2, // 2m
    10: 'Physical, language, psychological, and technological barriers.', // 3/4m
  });

  assert.equal(partial.earnedMarks, 7);
  assert.equal(partial.totalMarks, totalMarks);
  assert.equal(partial.questionResults[0].passed, true);
  assert.equal(partial.questionResults[1].passed, true);
  assert.equal(partial.questionResults[2].passed, false);
  assert.equal(partial.questionResults[10].passed, true);
});

test('sanitizeAnswersForStorage and restoreAnswersFromStorage round-trip cleanly and bound payload size', () => {
  const longText = 'a'.repeat(5000);
  const sanitized = sanitizeAnswersForStorage({ 0: 2, 10: longText });
  assert.equal(sanitized['0'], 2);
  assert.equal((sanitized['10'] as string).length, 4000);

  const restored = restoreAnswersFromStorage(sanitized);
  assert.equal(restored[0], 2);
  assert.equal((restored[10] as string).length, 4000);
});

test('countAnsweredQuestions tracks answered MCQs and non-empty written responses', () => {
  const topic1 = TOPIC_PAPERS[0];
  assert.equal(countAnsweredQuestions(topic1, {}), 0);
  assert.equal(countAnsweredQuestions(topic1, { 0: 1, 10: '   ' }), 1);
  assert.equal(countAnsweredQuestions(topic1, { 0: 1, 10: 'Physical barriers' }), 2);
});

test('buildDualEmailMailto uses omulandovictor1@gmail.com and includes score summary', () => {
  const topic1 = TOPIC_PAPERS[0];
  const student = {
    name: 'Jane Kamau',
    phone: '0712345678',
    email: 'jane@example.com',
  };
  const result = gradeTopicSubmission(topic1, { 0: 1, 1: 2 });
  const href = buildDualEmailMailto(TEACHER_EMAIL, student, topic1, result, 1);

  assert.ok(href.startsWith('mailto:omulandovictor1@gmail.com?cc=jane%40example.com'));
  assert.ok(decodeURIComponent(href).includes('Final Score: 4 /'));
  assert.ok(decodeURIComponent(href).includes('Proctoring Violations Recorded: 1'));
});

test('buildSubmissionsCsv neutralizes formula prefixes and formats rows cleanly', () => {
  const csv = buildSubmissionsCsv([
    {
      id: 'sub1',
      uid: 'u1',
      studentName: '=CMD()',
      studentPhone: '0712345678',
      studentEmail: 'jane@example.com',
      topicId: 'topic1',
      topicCode: 'Topic 1',
      topicTitle: 'Educational Technology & Communication',
      earnedMarks: 30,
      totalMarks: 39,
      percentage: 77,
      violationCount: 0,
      emailDispatched: true,
      resultsReleased: true,
      teacherComment: '',
      analyzedAtMs: 1700000005000,
      questionResults: [],
      submittedAtMs: 1700000000000,
    },
  ]);
  assert.ok(csv.includes('"\'=CMD()"'));
  assert.ok(csv.includes('"77%"'));
});

test('LECTURE_NOTES contains all 9 TDC 300 topics cleanly without citation artifacts', () => {
  assert.equal(LECTURE_NOTES.length, 9);
  LECTURE_NOTES.forEach((topic, idx) => {
    assert.equal(topic.topicNumber, idx + 1);
    assert.ok(topic.sections.length >= 2, `${topic.id} missing sections`);
    const serialized = JSON.stringify(topic);
    assert.ok(!serialized.includes('[cite:'), `${topic.id} contains raw cite tag`);
  });
});

test('isTeacherAdminEmail permanently recognizes omulandovictor1@gmail.com case-insensitively', () => {
  assert.equal(isTeacherAdminEmail('omulandovictor1@gmail.com'), true);
  assert.equal(isTeacherAdminEmail('  OmulandoVictor1@Gmail.COM '), true);
  assert.equal(isTeacherAdminEmail('student@students.ac.ke'), false);
  assert.equal(isTeacherAdminEmail(null), false);
  assert.equal(isTeacherAdminEmail(undefined), false);
});

test('hasInactivityExpired triggers cleanly at 10 minutes (600,000 ms)', () => {
  assert.equal(INACTIVITY_TIMEOUT_MS, 600000);
  const start = 1_700_000_000_000;
  assert.equal(hasInactivityExpired(start, start + 599_999), false);
  assert.equal(hasInactivityExpired(start, start + 600_000), true);
  assert.equal(hasInactivityExpired(start, start + 900_000), true);
});

test('buildCourseCoverageAnalytics computes topic and question coverage bars accurately', () => {
  const topic1 = TOPIC_PAPERS[0];
  const result = gradeTopicSubmission(topic1, {
    0: 1,
    1: 2,
    10: 'Physical, language, psychological, and technological barriers.',
  });
  const analytics = buildCourseCoverageAnalytics(
    TOPIC_PAPERS,
    ['topic1'],
    [],
    topic1,
    result
  );

  assert.equal(analytics.topicsCompletedCount, 1);
  assert.equal(analytics.totalTopicsCount, 4);
  assert.equal(analytics.courseTopicCoveragePct, 25);
  assert.equal(analytics.questionsCoveredCount, 15);
  assert.equal(analytics.totalCourseQuestionsCount, 60);
  assert.equal(analytics.courseQuestionCoveragePct, 25);
  assert.equal(analytics.questionBars.length, 15);
  assert.equal(analytics.questionBars[0].passed, true);
  assert.equal(analytics.questionBars[0].percentage, 100);
  assert.equal(analytics.currentTopicMcqPassed, 2);
  assert.equal(analytics.currentTopicWrittenPassed, 1);
  assert.equal(analytics.topicBars[0].status, 'current');
  assert.equal(analytics.topicBars[1].status, 'pending');
});

test('buildAutoVerificationCode and buildDefaultStudentName produce valid automatic student account credentials', () => {
  const codeA = buildAutoVerificationCode('student-uid-123');
  const codeB = buildAutoVerificationCode('student-uid-123');
  assert.equal(codeA, codeB);
  assert.match(codeA, /^OML-[0-9A-F]{8}$/);

  assert.equal(buildDefaultStudentName('Jane Wanjiku', 'jane@example.com'), 'Jane Wanjiku');
  assert.equal(buildDefaultStudentName('', 'john.kamau@example.com'), 'John Kamau');
  assert.equal(buildDefaultStudentName(null, null), 'TDC 300 Student');
});

test('validateFeedbackInput enforces rating bounds and message length limits', () => {
  assert.equal(validateFeedbackInput('general', 5, 'Very clear lecture notes!'), null);
  assert.ok(validateFeedbackInput('unknown', 5, 'Valid feedback text'));
  assert.ok(validateFeedbackInput('topic1', 0, 'Valid feedback text'));
  assert.ok(validateFeedbackInput('topic1', 4, 'Hi'));
});

test('validateResetEmail, validatePasswordStrength, and mapPasswordResetAuthError handle password reset safely', () => {
  assert.equal(validateResetEmail('student@example.com'), null);
  assert.ok(validateResetEmail('not-an-email'));
  assert.ok(validateResetEmail(''));

  assert.equal(validatePasswordStrength('secret123'), null);
  assert.ok(validatePasswordStrength('12345'));

  const notFound = mapPasswordResetAuthError('auth/user-not-found', 'student@example.com');
  assert.equal(notFound.isSuccessNotice, true);
  assert.match(notFound.message, /If an email-password account exists/);

  const notEnabled = mapPasswordResetAuthError('auth/operation-not-allowed', 'student@example.com');
  assert.equal(notEnabled.isSuccessNotice, false);
  assert.match(notEnabled.message, /Firebase Console/);
});

test('PAST_PAPER_BANK contains 28 structured questions across 2022/2023, 2023/2024, and 2024/2025', () => {
  assert.equal(PAST_PAPER_BANK.length, 28);
  assert.equal(selectPastPaperQuestions('2022/2023', false).length, 10);
  assert.equal(selectPastPaperQuestions('2023/2024', false).length, 10);
  assert.equal(selectPastPaperQuestions('2024/2025', false).length, 8);

  const mixed = selectPastPaperQuestions('ALL');
  assert.equal(mixed.length, 10);
  assert.equal(new Set(mixed.map((q) => q.id)).size, 10);
  assert.equal(PAST_PAPER_IDS.length, 4);
});

test('gradePastPaperSubmission evaluates point-by-point criteria, enforces min length, and classifies grades', () => {
  const qs = selectPastPaperQuestions('2022/2023', false).slice(0, 2);
  // q0: 22_1a (2 marks, 2 criteria), q1: 22_1b (3 marks, 4 criteria) -> total 5 marks
  const graded = gradePastPaperSubmission('2022/2023', qs, {
    '22_1a': 'Systematic application of principles to improve teaching and learning.',
    '22_1b': 'abc', // < 5 chars -> 0 marks
  });

  assert.equal(graded.questionResults[0].awarded, 2);
  assert.equal(graded.questionResults[0].isPass, true);
  assert.equal(graded.questionResults[1].awarded, 0);
  assert.equal(graded.totalAwarded, 2);
  assert.equal(graded.totalPossible, 5);
  assert.equal(graded.percentage, 40);
  assert.equal(graded.gradeClassification, 'D (Bare Pass)');

  assert.equal(getPastPaperGradeClassification(75), 'A (Distinction)');
  assert.equal(getPastPaperGradeClassification(65), 'B (Credit)');
  assert.equal(getPastPaperGradeClassification(55), 'C (Pass)');
  assert.equal(getPastPaperGradeClassification(42), 'D (Bare Pass)');
  assert.equal(getPastPaperGradeClassification(20), 'E (Fail)');

  const summary = toStoredPastPaperSummary(graded);
  assert.equal(summary.topicId, 'past_2022_2023');
  assert.equal(Number.isInteger(summary.earnedMarks), true);
  assert.equal(summary.questionResults.length, 2);
});

test('filterCoreTopicIds keeps only sequential core unit IDs and excludes past paper IDs', () => {
  assert.deepEqual(
    filterCoreTopicIds(['topic1', 'past_mixed', 'topic2', 'past_2022_2023', 'topic1']),
    ['topic1', 'topic2']
  );
});

test('parseAuthActionParams and mapPasswordResetConfirmError handle expired/used and disabled-provider reset links cleanly', () => {
  const parsed = parseAuthActionParams('?mode=resetPassword&oobCode=ABC123xyz');
  assert.equal(parsed.mode, 'resetPassword');
  assert.equal(parsed.oobCode, 'ABC123xyz');

  assert.deepEqual(parseAuthActionParams(''), { mode: null, oobCode: null });

  const expiredMsg = mapPasswordResetConfirmError('auth/expired-action-code');
  assert.match(expiredMsg, /request a fresh reset email/i);
  const invalidMsg = mapPasswordResetConfirmError('auth/invalid-action-code');
  assert.match(invalidMsg, /already opened once/i);
  const disabledMsg = mapPasswordResetConfirmError('auth/operation-not-allowed');
  assert.match(disabledMsg, /Email\/Password sign-in is currently turned OFF/i);
});

test('mapGoogleSignInError treats popup cancellation as benign without alarming error messages', () => {
  const cancelled = mapGoogleSignInError('auth/cancelled-popup-request');
  assert.equal(cancelled.isBenignCancellation, true);
  assert.equal(cancelled.userMessage, null);

  const closed = mapGoogleSignInError('auth/popup-closed-by-user');
  assert.equal(closed.isBenignCancellation, true);
  assert.match(closed.userMessage ?? '', /closed before completing/i);

  const unauth = mapGoogleSignInError('auth/unauthorized-domain');
  assert.equal(unauth.isBenignCancellation, false);
  assert.match(unauth.userMessage ?? '', /Shared Portal/i);
});

test('gradeTopicSubmission and toStoredPastPaperSummary preserve exact student answers and question text for Teacher analysis', () => {
  const topic1 = TOPIC_PAPERS[0];
  const graded = gradeTopicSubmission(topic1, {
    0: 1,
    10: 'Noise and psychological barriers hinder message decoding.',
  });

  assert.equal(graded.questionResults[0].questionText, topic1.questions[0].question);
  assert.equal(
    graded.questionResults[0].studentAnswer,
    topic1.questions[0].type === 'mcq' ? topic1.questions[0].options[1] : ''
  );
  assert.equal(
    graded.questionResults[10].studentAnswer,
    'Noise and psychological barriers hinder message decoding.'
  );

  const pastQs = selectPastPaperQuestions('2022/2023', false).slice(0, 1);
  const pastGraded = gradePastPaperSubmission('2022/2023', pastQs, {
    [pastQs[0].id]: 'Systematic design and evaluation.',
  });
  const summary = toStoredPastPaperSummary(pastGraded);
  assert.match(summary.questionResults[0].questionText ?? '', /2022\/2023/);
  assert.equal(summary.questionResults[0].studentAnswer, 'Systematic design and evaluation.');
});

test('single-attempt lock, unreleased score hiding, WhatsApp phone normalization, and roster invite parsing behave accurately', () => {
  const lockedSub = {
    id: 's1',
    uid: 'u1',
    studentName: 'Jane',
    studentPhone: '0712345678',
    studentEmail: 'jane@example.com',
    topicId: 'topic1',
    topicCode: 'Topic 1',
    topicTitle: 'Ed Tech',
    earnedMarks: 28,
    totalMarks: 39,
    percentage: 72,
    violationCount: 0,
    emailDispatched: false,
    resultsReleased: false,
    teacherComment: '',
    analyzedAtMs: 0,
    questionResults: [],
    submittedAtMs: Date.now(),
  };

  assert.equal(canStudentViewSubmissionResults(lockedSub), false);
  assert.equal(canStudentViewSubmissionResults({ ...lockedSub, resultsReleased: true }), true);

  assert.equal(isAttemptLockedForStudent('topic1', [lockedSub], []), true);
  assert.equal(isAttemptLockedForStudent('topic1', [lockedSub], ['topic1']), false);
  assert.equal(isAttemptLockedForStudent('topic2', [lockedSub], []), false);
  assert.equal(isAttemptLockedForStudent('topic1', [lockedSub], [], true), false);

  const hiddenAnalytics = buildCourseCoverageAnalytics(
    TOPIC_PAPERS,
    ['topic1'],
    [lockedSub],
    undefined,
    null,
    { hideUnreleasedScores: true }
  );
  assert.equal(hiddenAnalytics.topicBars[0].status, 'submitted-pending');
  assert.equal(hiddenAnalytics.topicBars[0].earnedMarks, 0);
  assert.equal(hiddenAnalytics.topicBars[0].percentage, 0);

  assert.equal(normalizeWhatsAppPhone('0712 345 678'), '254712345678');
  assert.equal(normalizeWhatsAppPhone('+254 712-345-678'), '254712345678');
  assert.equal(normalizeWhatsAppPhone('123'), '');

  const waUrl = buildWhatsAppInviteUrl({
    phone: '0712345678',
    fullName: 'Jane Kamau',
    email: 'jane@example.com',
    role: 'student',
    portalOrigin: 'https://example.app/',
  });
  assert.ok(waUrl?.startsWith('https://wa.me/254712345678?text='));
  assert.ok(decodeURIComponent(waUrl ?? '').includes('https://example.app/?portal=student'));

  const parsed = parseRosterInviteLines(
    'Jane Kamau, jane@example.com, 0712345678\nbadline\njohn@example.com, +254722111222',
    'teacher'
  );
  assert.equal(parsed.entries.length, 2);
  assert.equal(parsed.entries[0].role, 'teacher');
  assert.equal(parsed.errors.length, 1);

  const releaseMail = buildResultReleaseMailto(
    { ...lockedSub, resultsReleased: true, teacherComment: 'Good analysis' },
    'https://example.app'
  );
  assert.ok(releaseMail.startsWith('mailto:jane%40example.com?subject='));
  assert.ok(decodeURIComponent(releaseMail).includes('Good analysis'));
});

test('getPaperIdForLectureTopic, LECTURE_TOPIC_GRAPHICS, and buildNotesStudyAnalytics cover all 9 lecture topics cleanly', () => {
  for (const nt of LECTURE_NOTES) {
    const mappedId = getPaperIdForLectureTopic(nt.topicNumber);
    assert.ok(
      TOPIC_PAPERS.some((tp) => tp.id === mappedId),
      `Note topic ${nt.topicNumber} mapped to invalid topic paper ${mappedId}`
    );
    const graphic = LECTURE_TOPIC_GRAPHICS[nt.topicNumber];
    assert.ok(graphic, `Missing graphic diagram for topic ${nt.topicNumber}`);
    assert.ok(graphic.flowSteps.length >= 3);
    assert.ok(graphic.conceptBars.length >= 2);
  }

  const analytics = buildNotesStudyAnalytics(
    LECTURE_NOTES,
    [1, 2, 7],
    TOPIC_PAPERS,
    ['topic1'],
    ['topic1'],
    [],
    [],
    false,
    true
  );

  assert.equal(analytics.readCount, 3);
  assert.equal(analytics.totalNotesCount, 9);
  assert.equal(analytics.readPercentage, 33);
  assert.equal(analytics.perNoteBars[0].isRead, true);
  assert.equal(analytics.perNoteBars[0].submitted, true);
  assert.equal(analytics.perNoteBars[1].unlocked, true);
  assert.equal(analytics.perNoteBars[3].unlocked, false);
});

test('hashPbkdf2Client produces server-compatible PBKDF2 hash verified by both Web Crypto and Node crypto', async () => {
  const creds = await hashPbkdf2Client('OmulandoAdmin2026!', 120000);
  assert.equal(creds.salt.length, 32);
  assert.equal(creds.passwordHash.length, 64);
  assert.equal(creds.iterations, 120000);

  const serverDerived = crypto
    .pbkdf2Sync('OmulandoAdmin2026!', creds.salt, creds.iterations, 32, 'sha256')
    .toString('hex');
  assert.equal(creds.passwordHash, serverDerived);

  const ok = await verifyPbkdf2Offline(
    'OmulandoAdmin2026!',
    creds.salt,
    creds.passwordHash,
    creds.iterations
  );
  assert.equal(ok, true);

  const wrong = await verifyPbkdf2Offline(
    'WrongPassword',
    creds.salt,
    creds.passwordHash,
    creds.iterations
  );
  assert.equal(wrong, false);
});

test('buildPrintableAssessmentSummary generates draft summary and hides unreleased marks/model answers until released', () => {
  const topic = TOPIC_PAPERS[0];
  const student = {
    name: 'Jane Wanjiku',
    phone: '0712345678',
    email: 'jane@example.com',
    verificationCode: 'TDC-9021',
  };
  const mcqIdx = topic.questions.findIndex((q) => q.type === 'mcq');
  const firstMcq = topic.questions[mcqIdx];
  const draftAnswers = {
    [mcqIdx]: firstMcq.type === 'mcq' ? firstMcq.answerIndex : 0,
  };

  const draftSummary = buildPrintableAssessmentSummary({
    topic,
    student,
    answers: draftAnswers,
    timerSeconds: 4200,
    violationCount: 0,
    isTeacher: false,
  });

  assert.equal(draftSummary.statusLabel, 'In-Progress Assessment Draft');
  assert.equal(draftSummary.showScores, false);
  assert.equal(draftSummary.answeredCount, 1);
  assert.equal(draftSummary.earnedMarks, null);
  assert.equal(draftSummary.questions[mcqIdx].modelAnswer, null);
  assert.ok(draftSummary.questions[mcqIdx].recordedResponse.startsWith(`${String.fromCharCode(65 + (firstMcq.type === 'mcq' ? firstMcq.answerIndex : 0))}. `));

  const graded = gradeTopicSubmission(topic, draftAnswers);
  const withheldSummary = buildPrintableAssessmentSummary({
    topic,
    student,
    answers: draftAnswers,
    timerSeconds: 4100,
    violationCount: 1,
    isTeacher: false,
    gradedResult: graded,
    resultsReleased: false,
  });

  assert.equal(withheldSummary.showScores, false);
  assert.equal(withheldSummary.earnedMarks, null);
  assert.equal(withheldSummary.questions[mcqIdx].modelAnswer, null);

  const releasedSummary = buildPrintableAssessmentSummary({
    topic,
    student,
    answers: draftAnswers,
    timerSeconds: 4100,
    violationCount: 1,
    isTeacher: false,
    gradedResult: graded,
    resultsReleased: true,
  });

  assert.equal(releasedSummary.showScores, true);
  assert.equal(releasedSummary.earnedMarks, graded.earnedMarks);
  assert.equal(releasedSummary.percentage, graded.percentage);
  assert.ok(releasedSummary.questions[mcqIdx].modelAnswer);
});

test('buildResultReleaseEmailContent, buildRawMimeEmail, and buildGmailWebComposeUrl sanitize headers and encode Unicode cleanly', () => {
  assert.equal(
    sanitizeEmailHeaderValue("Bad\r\nBcc: attacker@evil.com"),
    'Bad Bcc: attacker@evil.com'
  );

  const email = buildResultReleaseEmailContent({
    studentName: 'Jane <script>alert(1)</script> Wanjiku',
    studentEmail: 'Jane.Wanjiku@Example.com',
    topicCode: 'Topic 1',
    topicTitle: 'Educational Technology & Media',
    earnedMarks: 32,
    totalMarks: 39,
    percentage: 82,
    teacherComment: 'Strong analysis — keep revising ASSURE model.',
    questionResults: [
      {
        questionIndex: 0,
        questionText: 'Define educational technology.',
        studentAnswer: 'Systematic application of resources.',
        earnedMarks: 2,
        maxMarks: 2,
        passed: true,
        modelAnswer: 'Systematic process & resources for learning.',
      },
    ],
    portalOrigin: 'https://portal.example.app/',
    teacherEmail: 'omulandovictor1@gmail.com',
  });

  assert.equal(email.to, 'jane.wanjiku@example.com');
  assert.equal(
    email.subject,
    'TDC 300 Results Released - Topic 1: Educational Technology & Media (32/39, 82%)'
  );
  assert.ok(email.textBody.includes('Official Score: 32 / 39 (82%)'));
  assert.ok(email.textBody.includes('Strong analysis — keep revising ASSURE model.'));
  assert.ok(email.textBody.includes('https://portal.example.app/?portal=student'));
  assert.ok(email.htmlBody.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!email.htmlBody.includes('<script>'));

  const encoded = buildRawMimeEmail({
    to: email.to,
    from: 'omulandovictor1@gmail.com',
    replyTo: 'omulandovictor1@gmail.com',
    subject: email.subject,
    textBody: email.textBody,
    htmlBody: email.htmlBody,
  });

  assert.ok(!encoded.includes('+'));
  assert.ok(!encoded.includes('/'));
  assert.ok(!encoded.includes('='));

  const base64Standard = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const decodedMime = Buffer.from(base64Standard, 'base64').toString('utf8');
  assert.ok(decodedMime.includes('To: jane.wanjiku@example.com\r\n'));
  assert.ok(decodedMime.includes('Subject: =?UTF-8?B?'));
  assert.ok(decodedMime.includes('multipart/alternative'));

  const sampleUtf8 = encodeUtf8Base64Url('TDC 300 © 2026 — Omulando');
  assert.equal(
    Buffer.from(sampleUtf8.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'),
    'TDC 300 © 2026 — Omulando'
  );

  assert.throws(() =>
    buildRawMimeEmail({
      to: 'not-an-email',
      subject: 'Test',
      textBody: 'Body',
    })
  );

  const gmailUrl = buildGmailWebComposeUrl(
    {
      id: 'sub_1',
      uid: 'u_1',
      studentName: 'Jane Wanjiku',
      studentPhone: '0712345678',
      studentEmail: 'jane@example.com',
      topicId: 'topic1',
      topicCode: 'Topic 1',
      topicTitle: 'Ed Tech',
      earnedMarks: 30,
      totalMarks: 39,
      percentage: 77,
      violationCount: 0,
      emailDispatched: false,
      resultsReleased: true,
      teacherComment: 'Well done',
      analyzedAtMs: 1700000000000,
      questionResults: [],
      submittedAtMs: 1700000000000,
    },
    'https://portal.example.app'
  );
  assert.ok(gmailUrl.startsWith('https://mail.google.com/mail/?view=cm&fs=1&to=jane%40example.com'));
});

test('selectMassReleaseTargets targets only students who submitted tests, merges score edits, and preserves individual notes over shared note', () => {
  const subPending1 = {
    id: 'sub_p1',
    uid: 'u1',
    studentName: 'Jane Wanjiku',
    studentPhone: '0712345678',
    studentEmail: 'jane@example.com',
    topicId: 'topic1',
    topicCode: 'Topic 1',
    topicTitle: 'Ed Tech',
    earnedMarks: 10,
    totalMarks: 20,
    percentage: 50,
    violationCount: 0,
    emailDispatched: false,
    resultsReleased: false,
    teacherComment: '',
    analyzedAtMs: 0,
    questionResults: [
      {
        questionIndex: 0,
        earnedMarks: 10,
        maxMarks: 20,
        passed: true,
        modelAnswer: 'Model answer',
      },
    ],
    submittedAtMs: 1700000000000,
  };

  const subPending2 = {
    ...subPending1,
    id: 'sub_p2',
    uid: 'u2',
    studentName: 'John Kamau',
    studentEmail: 'john@example.com',
    topicId: 'topic2',
    topicCode: 'Topic 2',
    earnedMarks: 16,
    percentage: 80,
    questionResults: [
      {
        questionIndex: 0,
        earnedMarks: 16,
        maxMarks: 20,
        passed: true,
        modelAnswer: 'Model answer',
      },
    ],
  };

  const subAlreadyReleased = {
    ...subPending1,
    id: 'sub_r1',
    uid: 'u1',
    topicId: 'topic2',
    topicCode: 'Topic 2',
    resultsReleased: true,
    teacherComment: 'Existing released note',
  };

  // Default behavior (no explicit selection): only pending test-takers included
  const defaultPlan = selectMassReleaseTargets({
    submissions: [subPending1, subAlreadyReleased, subPending2, subPending1],
    editedScores: { sub_p1: { 0: 15 } },
    commentDrafts: { sub_p2: 'Custom feedback for John' },
    sharedTeacherNote: 'Class summary note',
  });

  assert.equal(defaultPlan.targets.length, 2);
  assert.equal(defaultPlan.uniqueStudentCount, 2);
  assert.equal(defaultPlan.pendingCount, 2);
  assert.equal(defaultPlan.alreadyReleasedCount, 0);
  assert.equal(defaultPlan.targets[0].submission.id, 'sub_p1');
  assert.equal(defaultPlan.targets[0].earnedMarks, 15);
  assert.equal(defaultPlan.targets[0].percentage, 75);
  assert.equal(defaultPlan.targets[0].teacherComment, 'Class summary note');
  assert.equal(defaultPlan.targets[1].teacherComment, 'Custom feedback for John');
  assert.deepEqual(defaultPlan.topicCounts, [
    { topicCode: 'Topic 1', count: 1 },
    { topicCode: 'Topic 2', count: 1 },
  ]);

  // Explicit selection including already-released entry supports re-release + counts unique students properly
  const explicitPlan = selectMassReleaseTargets({
    submissions: [subPending1, subAlreadyReleased],
    selectedIds: ['sub_p1', 'sub_r1'],
    sharedTeacherNote: 'Fallback note',
  });
  assert.equal(explicitPlan.targets.length, 2);
  assert.equal(explicitPlan.uniqueStudentCount, 1);
  assert.equal(explicitPlan.pendingCount, 1);
  assert.equal(explicitPlan.alreadyReleasedCount, 1);
  assert.equal(explicitPlan.targets[1].teacherComment, 'Existing released note');

  const computed = computeEditedSubmissionTotals(subPending1, { 0: 999 });
  assert.equal(computed.earnedMarks, 20);
  assert.equal(computed.percentage, 100);
});

test('buildReleasedResultsCsv and buildReleasedResultsExcelXml export only released results with formula neutralization and Excel compatibility', () => {
  const releasedSub = {
    id: 'rel_1',
    uid: 'u1',
    studentName: '=CMD() <script>Jane</script>',
    studentPhone: '0712345678',
    studentEmail: 'jane@example.com',
    topicId: 'topic1',
    topicCode: 'Topic 1',
    topicTitle: 'Ed Tech & Media',
    earnedMarks: 31,
    totalMarks: 39,
    percentage: 79,
    violationCount: 0,
    emailDispatched: true,
    resultsReleased: true,
    resultEmailSent: true,
    resultEmailSentAtMs: 1700000050000,
    resultEmailChannel: 'gmail' as const,
    teacherComment: 'Strong grasp of SMCR\nmodel',
    analyzedAtMs: 1700000050000,
    questionResults: [],
    submittedAtMs: 1700000000000,
  };

  const unreleasedSub = {
    ...releasedSub,
    id: 'unrel_1',
    uid: 'u2',
    studentName: 'Hidden Student',
    resultsReleased: false,
  };

  const filtered = filterReleasedSubmissions([releasedSub, unreleasedSub]);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'rel_1');

  const csv = buildReleasedResultsCsv([releasedSub, unreleasedSub]);
  assert.ok(csv.startsWith('\uFEFF"Released At","Submitted At","Student Name"'));
  assert.ok(csv.includes('"\'=CMD() <script>Jane</script>"'));
  assert.ok(csv.includes('"0712345678"'));
  assert.ok(csv.includes('"A (Distinction)"'));
  assert.ok(csv.includes('"Emailed via Gmail"'));
  assert.ok(csv.includes('"Strong grasp of SMCR model"'));
  assert.ok(!csv.includes('Hidden Student'));

  const xls = buildReleasedResultsExcelXml([releasedSub, unreleasedSub], 'Batch: 2026/12?');
  assert.ok(xls.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xls.includes('<?mso-application progid="Excel.Sheet"?>'));
  assert.ok(xls.includes('<Worksheet ss:Name="Batch  2026 12">'));
  assert.ok(xls.includes('<Data ss:Type="String">&apos;=CMD() &lt;script&gt;Jane&lt;/script&gt;</Data>'));
  assert.ok(xls.includes('<Data ss:Type="String">0712345678</Data>'));
  assert.ok(xls.includes('<Data ss:Type="Number">31</Data>'));
  assert.ok(xls.includes('<Data ss:Type="Number">79</Data>'));
  assert.ok(!xls.includes('Hidden Student'));
});

test('computeMassReleaseProgressStats computes bounded percentages for succeeded vs failed mass operations', async () => {
  const { computeMassReleaseProgressStats } = await import('./assessment.ts');

  const empty = computeMassReleaseProgressStats({
    done: 0,
    total: 0,
    succeededCount: 0,
    failedCount: 0,
  });
  assert.deepEqual(empty, {
    total: 0,
    done: 0,
    succeededCount: 0,
    failedCount: 0,
    remainingCount: 0,
    completedPercent: 0,
    succeededPercent: 0,
    failedPercent: 0,
  });

  const midBatch = computeMassReleaseProgressStats({
    done: 3,
    total: 5,
    succeededCount: 2,
    failedCount: 1,
  });
  assert.equal(midBatch.done, 3);
  assert.equal(midBatch.remainingCount, 2);
  assert.equal(midBatch.completedPercent, 60);
  assert.equal(midBatch.succeededPercent, 40);
  assert.equal(midBatch.failedPercent, 20);

  const clamped = computeMassReleaseProgressStats({
    done: 99,
    total: 3,
    succeededCount: 2,
    failedCount: 2,
  });
  assert.equal(clamped.succeededCount, 2);
  assert.equal(clamped.failedCount, 1);
  assert.equal(clamped.done, 3);
  assert.equal(clamped.remainingCount, 0);
  assert.ok(clamped.succeededPercent + clamped.failedPercent <= 100);
});

test('canUserCopyAndPaste grants clipboard privileges exclusively to verified omulandovictor1@gmail.com', async () => {
  const { canUserCopyAndPaste } = await import('./assessment.ts');

  assert.equal(
    canUserCopyAndPaste({ email: 'omulandovictor1@gmail.com', emailVerified: true }),
    true
  );
  assert.equal(
    canUserCopyAndPaste({ email: '  OMULANDOVICTOR1@GMAIL.COM ', emailVerified: true }),
    true
  );
  assert.equal(
    canUserCopyAndPaste({ email: 'omulandovictor1@gmail.com', emailVerified: false }),
    false
  );
  assert.equal(
    canUserCopyAndPaste({ email: 'coteacher@school.ac.ke', emailVerified: true }),
    false
  );
  assert.equal(
    canUserCopyAndPaste({ email: 'student@students.ac.ke', emailVerified: true }),
    false
  );
  assert.equal(canUserCopyAndPaste({ email: null, emailVerified: false }), false);
});

test('buildEnrichedStudentDirectory, sortStudentDirectoryRows, and sortSubmissions sort accurately by name, latest submission, and completed topics', async () => {
  const { buildEnrichedStudentDirectory, sortStudentDirectoryRows, sortSubmissions } =
    await import('./assessment.ts');

  const students = [
    {
      uid: 'u_zara',
      name: 'Zara Chebet',
      phone: '0711111111',
      email: 'zara@example.com',
      completedTopicIds: ['topic1', 'topic2', 'topic4_5'],
      approvedRedoTopicIds: [],
      autoVerified: true,
      verificationCode: 'VRF-ZARA01',
      verifiedThrough: 'google',
      updatedAtMs: 1000,
    },
    {
      uid: 'u_alice',
      name: 'Alice Mwangi',
      phone: '0722222222',
      email: 'alice@example.com',
      completedTopicIds: ['topic1'],
      approvedRedoTopicIds: [],
      autoVerified: true,
      verificationCode: 'VRF-ALICE1',
      verifiedThrough: 'google',
      updatedAtMs: 3000,
    },
    {
      uid: 'u_brian',
      name: 'Brian Otieno',
      phone: '0733333333',
      email: 'brian@example.com',
      completedTopicIds: [],
      approvedRedoTopicIds: [],
      autoVerified: true,
      verificationCode: 'VRF-BRIAN1',
      verifiedThrough: 'email_password',
      updatedAtMs: 2000,
    },
  ];

  const submissions = [
    {
      id: 'sub_1',
      uid: 'u_zara',
      studentName: 'Zara Chebet',
      studentPhone: '0711111111',
      studentEmail: 'zara@example.com',
      topicId: 'topic1',
      topicCode: 'Topic 1',
      topicTitle: 'Intro',
      earnedMarks: 28,
      totalMarks: 39,
      percentage: 72,
      violationCount: 0,
      emailDispatched: false,
      resultsReleased: true,
      teacherComment: '',
      analyzedAtMs: 0,
      questionResults: [],
      submittedAtMs: 1700000100000,
    },
    {
      id: 'sub_2',
      uid: 'u_alice',
      studentName: 'Alice Mwangi',
      studentPhone: '0722222222',
      studentEmail: 'alice@example.com',
      topicId: 'topic2',
      topicCode: 'Topic 2',
      topicTitle: 'SMCR',
      earnedMarks: 36,
      totalMarks: 40,
      percentage: 90,
      violationCount: 0,
      emailDispatched: false,
      resultsReleased: false,
      teacherComment: '',
      analyzedAtMs: 0,
      questionResults: [],
      submittedAtMs: 1700000500000,
    },
  ];

  const enriched = buildEnrichedStudentDirectory(students, submissions);
  const byNameAsc = sortStudentDirectoryRows(enriched, 'name', 'asc');
  assert.deepEqual(
    byNameAsc.map((r) => r.uid),
    ['u_alice', 'u_brian', 'u_zara']
  );

  const byLatestDesc = sortStudentDirectoryRows(enriched, 'latestSubmissionMs', 'desc');
  assert.deepEqual(
    byLatestDesc.map((r) => r.uid),
    ['u_alice', 'u_zara', 'u_brian']
  );

  const byLatestAsc = sortStudentDirectoryRows(enriched, 'latestSubmissionMs', 'asc');
  assert.deepEqual(
    byLatestAsc.map((r) => r.uid),
    ['u_zara', 'u_alice', 'u_brian']
  );

  const byCompletedDesc = sortStudentDirectoryRows(enriched, 'completedTopics', 'desc');
  assert.deepEqual(
    byCompletedDesc.map((r) => r.uid),
    ['u_zara', 'u_alice', 'u_brian']
  );

  const subByScoreDesc = sortSubmissions(submissions, 'percentage', 'desc');
  assert.deepEqual(
    subByScoreDesc.map((s) => s.id),
    ['sub_2', 'sub_1']
  );

  const subByNameAsc = sortSubmissions(submissions, 'studentName', 'asc');
  assert.deepEqual(
    subByNameAsc.map((s) => s.id),
    ['sub_2', 'sub_1']
  );
});

test('resolveVerificationRecipients, buildVerificationEmailContent, buildRawMimeEmail CC, and mapEmailVerificationError support dual requester and teacher delivery', async () => {
  const {
    resolveVerificationRecipients,
    buildVerificationEmailContent,
    buildVerificationGmailWebUrl,
    buildVerificationMailtoUrl,
    mapEmailVerificationError,
  } = await import('./assessment.ts');

  const studentPlan = resolveVerificationRecipients({
    requesterEmail: 'Student@Example.com',
    teacherEmail: 'OmulandoVictor1@Gmail.com',
    includeTeacherCopy: true,
  });
  assert.equal(studentPlan.requesterEmail, 'student@example.com');
  assert.equal(studentPlan.teacherEmail, 'omulandovictor1@gmail.com');
  assert.equal(studentPlan.requesterIsTeacher, false);
  assert.deepEqual(studentPlan.recipients, [
    'student@example.com',
    'omulandovictor1@gmail.com',
  ]);

  const teacherSelfPlan = resolveVerificationRecipients({
    requesterEmail: 'omulandovictor1@gmail.com',
    teacherEmail: 'omulandovictor1@gmail.com',
    includeTeacherCopy: true,
  });
  assert.equal(teacherSelfPlan.requesterIsTeacher, true);
  assert.deepEqual(teacherSelfPlan.recipients, ['omulandovictor1@gmail.com']);

  const studentEmail = buildVerificationEmailContent({
    recipientEmail: 'student@example.com',
    requesterName: 'Jane Wanjiku',
    requesterEmail: 'student@example.com',
    requesterPhone: '0712345678',
    requesterRole: 'student',
    verificationCode: 'OML-1234ABCD',
    portalOrigin: 'https://portal.example.app/',
    teacherEmail: 'omulandovictor1@gmail.com',
    isTeacherCopy: false,
  });
  assert.equal(studentEmail.to, 'student@example.com');
  assert.match(studentEmail.subject, /OML-1234ABCD/);
  assert.ok(studentEmail.textBody.includes('https://portal.example.app/?portal=student'));

  const teacherCopy = buildVerificationEmailContent({
    recipientEmail: 'omulandovictor1@gmail.com',
    requesterName: 'Jane Wanjiku',
    requesterEmail: 'student@example.com',
    requesterPhone: '0712345678',
    requesterRole: 'student',
    verificationCode: 'OML-1234ABCD',
    portalOrigin: 'https://portal.example.app/',
    teacherEmail: 'omulandovictor1@gmail.com',
    isTeacherCopy: true,
  });
  assert.equal(teacherCopy.to, 'omulandovictor1@gmail.com');
  assert.match(teacherCopy.subject, /Verification Copy/);

  const mimeWithCc = buildRawMimeEmail({
    to: 'student@example.com',
    cc: 'omulandovictor1@gmail.com',
    from: 'omulandovictor1@gmail.com',
    subject: studentEmail.subject,
    textBody: studentEmail.textBody,
  });
  const decodedWithCc = Buffer.from(
    mimeWithCc.replace(/-/g, '+').replace(/_/g, '/'),
    'base64'
  ).toString('utf8');
  assert.ok(decodedWithCc.includes('To: student@example.com\r\n'));
  assert.ok(decodedWithCc.includes('Cc: omulandovictor1@gmail.com\r\n'));

  const mimeSameCc = buildRawMimeEmail({
    to: 'omulandovictor1@gmail.com',
    cc: 'OMULANDOVICTOR1@gmail.com',
    subject: 'Self verify',
    textBody: 'Body',
  });
  const decodedSameCc = Buffer.from(
    mimeSameCc.replace(/-/g, '+').replace(/_/g, '/'),
    'base64'
  ).toString('utf8');
  assert.ok(!decodedSameCc.includes('Cc: '));

  const gmailUrl = buildVerificationGmailWebUrl({
    requesterName: 'Jane Wanjiku',
    requesterEmail: 'student@example.com',
    requesterRole: 'student',
    verificationCode: 'OML-1234ABCD',
    portalOrigin: 'https://portal.example.app',
  });
  assert.ok(gmailUrl.includes('to=student%40example.com'));
  assert.ok(gmailUrl.includes('cc=omulandovictor1%40gmail.com'));

  const mailtoUrl = buildVerificationMailtoUrl({
    requesterName: 'Jane Wanjiku',
    requesterEmail: 'student@example.com',
    requesterRole: 'student',
    verificationCode: 'OML-1234ABCD',
    portalOrigin: 'https://portal.example.app',
  });
  assert.ok(mailtoUrl.startsWith('mailto:student%40example.com?cc=omulandovictor1%40gmail.com'));

  assert.match(
    mapEmailVerificationError('auth/too-many-requests', 'student@example.com'),
    /Request Teacher Verification/
  );
  assert.match(
    mapEmailVerificationError('auth/unknown', 'student@example.com'),
    /noreply@elated-axiom-0drm3\.firebaseapp\.com/
  );
});







