import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8')) as {
  projectId: string;
  apiKey?: string;
  firestoreDatabaseId?: string;
};

const TEACHER_EMAIL = 'omulandovictor1@gmail.com';
const DEFAULT_PUBLIC_ORIGIN =
  'https://ais-pre-ysoepoofkm6qj6xjrb26o4-526668850489.europe-west1.run.app';
const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

function resolvePublicOrigin(req: express.Request): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(configured)) {
    return configured;
  }
  const rawHost =
    typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0].trim()
      : (req.get('host')?.trim() ?? '');
  if (rawHost && /^[a-z0-9.-]+(:\d+)?$/i.test(rawHost)) {
    const isLocal = rawHost.startsWith('localhost') || rawHost.startsWith('127.0.0.1');
    const proto = isLocal
      ? 'http'
      : req.headers['x-forwarded-proto'] === 'http'
        ? 'http'
        : 'https';
    return `${proto}://${rawHost}`;
  }
  return DEFAULT_PUBLIC_ORIGIN;
}

interface NotifyPayload {
  studentName: string;
  studentPhone: string;
  topicCode: string;
  topicTitle: string;
  earnedMarks: number;
  totalMarks: number;
  percentage: number;
  violationCount: number;
  reportLines: string[];
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n\0]+/g, ' ').trim().slice(0, maxLen);
}

function parseNotifyPayload(body: unknown): NotifyPayload | null {
  if (!body || typeof body !== 'object') return null;
  const raw = body as Record<string, unknown>;
  const studentName = sanitizeText(raw.studentName, 120);
  const studentPhone = sanitizeText(raw.studentPhone, 30);
  const topicCode = sanitizeText(raw.topicCode, 40);
  const topicTitle = sanitizeText(raw.topicTitle, 160);

  const earnedMarks = Number(raw.earnedMarks);
  const totalMarks = Number(raw.totalMarks);
  const percentage = Number(raw.percentage);
  const violationCount = Number(raw.violationCount);

  if (
    studentName.length < 2 ||
    studentPhone.length < 7 ||
    !topicCode ||
    !topicTitle ||
    !Number.isInteger(earnedMarks) ||
    !Number.isInteger(totalMarks) ||
    totalMarks < 1 ||
    earnedMarks < 0 ||
    earnedMarks > totalMarks ||
    !Number.isInteger(percentage) ||
    percentage < 0 ||
    percentage > 100 ||
    !Number.isInteger(violationCount) ||
    violationCount < 0 ||
    violationCount > 20
  ) {
    return null;
  }

  const rawLines = Array.isArray(raw.reportLines) ? raw.reportLines.slice(0, 25) : [];
  const reportLines = rawLines.map((line) => sanitizeText(line, 200)).filter(Boolean);

  return {
    studentName,
    studentPhone,
    topicCode,
    topicTitle,
    earnedMarks,
    totalMarks,
    percentage,
    violationCount,
    reportLines,
  };
}

const ADMIN_PBKDF2_ITERATIONS = 120000;

async function verifySoleAdminToken(
  req: express.Request,
  res: express.Response
): Promise<{ uid: string; email: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Authentication token missing' });
    return null;
  }

  try {
    const { payload } = await jwtVerify(idToken, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${firebaseConfig.projectId}`,
      audience: firebaseConfig.projectId,
    });

    const verifiedEmail =
      typeof payload.email === 'string' && payload.email_verified === true
        ? payload.email.trim().toLowerCase()
        : '';

    if (verifiedEmail !== TEACHER_EMAIL.toLowerCase() || typeof payload.sub !== 'string') {
      res.status(403).json({ error: 'Restricted to the sole Admin account.' });
      return null;
    }

    return { uid: payload.sub, email: verifiedEmail };
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
    return null;
  }
}

async function verifyAuthorizedTeacherToken(
  req: express.Request,
  res: express.Response
): Promise<{ uid: string; email: string; isSuperAdmin: boolean } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Authentication token missing' });
    return null;
  }

  try {
    const { payload } = await jwtVerify(idToken, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${firebaseConfig.projectId}`,
      audience: firebaseConfig.projectId,
    });

    const verifiedEmail =
      typeof payload.email === 'string' && payload.email_verified === true
        ? payload.email.trim().toLowerCase()
        : '';

    if (!verifiedEmail || typeof payload.sub !== 'string') {
      res.status(403).json({ error: 'Verified teacher email required.' });
      return null;
    }

    if (verifiedEmail === TEACHER_EMAIL.toLowerCase()) {
      return { uid: payload.sub, email: verifiedEmail, isSuperAdmin: true };
    }

    const dbId = firebaseConfig.firestoreDatabaseId?.trim() || '(default)';
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${encodeURIComponent(dbId)}/documents/teacherDirectory/${encodeURIComponent(payload.sub)}`;
    const dirResp = await fetch(docUrl, {
      headers: { Authorization: `Bearer ${idToken}` },
    });

    if (!dirResp.ok) {
      res.status(403).json({ error: 'Restricted to authorized teachers or Admin.' });
      return null;
    }

    return { uid: payload.sub, email: verifiedEmail, isSuperAdmin: false };
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
    return null;
  }
}

async function verifyAuthenticatedUserToken(
  req: express.Request,
  res: express.Response
): Promise<{ uid: string; email: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Authentication token missing' });
    return null;
  }

  try {
    const { payload } = await jwtVerify(idToken, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${firebaseConfig.projectId}`,
      audience: firebaseConfig.projectId,
    });

    const verifiedEmail =
      typeof payload.email === 'string' && payload.email_verified === true
        ? payload.email.trim()
        : '';

    if (!verifiedEmail || typeof payload.sub !== 'string') {
      res.status(403).json({ error: 'Verified email required' });
      return null;
    }

    return { uid: payload.sub, email: verifiedEmail };
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
    return null;
  }
}

async function verifyAnySignedInToken(
  req: express.Request,
  res: express.Response
): Promise<{ uid: string; email: string; emailVerified: boolean } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Authentication token missing' });
    return null;
  }

  try {
    const { payload } = await jwtVerify(idToken, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${firebaseConfig.projectId}`,
      audience: firebaseConfig.projectId,
    });

    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    if (!email || typeof payload.sub !== 'string') {
      res.status(403).json({ error: 'Account email is required.' });
      return null;
    }

    return {
      uid: payload.sub,
      email,
      emailVerified: payload.email_verified === true,
    };
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
    return null;
  }
}

function buildPassThroughVerificationCode(uid: string): string {
  const seed = `${uid.trim()}|${TEACHER_EMAIL.toLowerCase()}|TDC300`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `OML-${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  if (!/^[0-9a-f]+$/i.test(aHex) || !/^[0-9a-f]+$/i.test(bHex) || aHex.length !== bHex.length) {
    return false;
  }
  const aBuf = Buffer.from(aHex, 'hex');
  const bBuf = Buffer.from(bHex, 'hex');
  return aBuf.length === bBuf.length && crypto.timingSafeEqual(aBuf, bBuf);
}

async function startServer() {
  const app = express();
  const httpServer = createHttpServer(app);
  app.use(express.json({ limit: '64kb' }));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    } else {
      res.setHeader(
        'X-Robots-Tag',
        'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      );
    }
    next();
  });

  app.get('/robots.txt', (req, res) => {
    const origin = resolvePublicOrigin(req);
    res.type('text/plain; charset=utf-8');
    res.send(
      [
        '# Allow all search engines (Google, Bing, DuckDuckGo, Yahoo, Yandex, Baidu, etc.)',
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        '',
        `Sitemap: ${origin}/sitemap.xml`,
        '',
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolvePublicOrigin(req);
    const today = new Date().toISOString().slice(0, 10);
    res.type('application/xml; charset=utf-8');
    res.send(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url>',
        `    <loc>${origin}/</loc>`,
        `    <lastmod>${today}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        '    <priority>1.0</priority>',
        '  </url>',
        '</urlset>',
        '',
      ].join('\n')
    );
  });

  function isSmtpConfigured(): boolean {
    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpPort = Number(process.env.SMTP_PORT || '587');
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser;
    return Boolean(smtpHost && Number.isFinite(smtpPort) && smtpUser && smtpPass && smtpFrom);
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, smtpConfigured: isSmtpConfigured() });
  });

  app.get('/api/auth/email-provider-status', async (_req, res) => {
    const providersUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;
    const apiKey = firebaseConfig.apiKey?.trim();
    if (!apiKey) {
      res.json({ emailPasswordEnabled: true, reason: null, providersUrl });
      return;
    }

    try {
      const response = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:resetPassword?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ oobCode: 'PROVIDER_STATUS_CHECK' }),
        }
      );
      const data = (await response.json()) as {
        error?: { message?: string };
      };
      const errorMessage = String(data?.error?.message ?? '');
      const disabled = errorMessage === 'PASSWORD_LOGIN_DISABLED';
      res.json({
        emailPasswordEnabled: !disabled,
        reason: disabled ? 'PASSWORD_LOGIN_DISABLED' : null,
        providersUrl,
      });
    } catch {
      res.json({ emailPasswordEnabled: true, reason: null, providersUrl });
    }
  });

  app.get('/api/admin/status', async (req, res) => {
    const admin = await verifySoleAdminToken(req, res);
    if (!admin) return;
    res.json({
      isSoleAdmin: true,
      envPasswordConfigured: Boolean(process.env.ADMIN_DATA_PASSWORD?.trim()),
    });
  });

  app.post('/api/admin/hash-password', async (req, res) => {
    const admin = await verifySoleAdminToken(req, res);
    if (!admin) return;

    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      res.status(400).json({ error: 'Admin password must be between 6 and 128 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto
      .pbkdf2Sync(rawPassword, salt, ADMIN_PBKDF2_ITERATIONS, 32, 'sha256')
      .toString('hex');

    res.json({ salt, passwordHash, iterations: ADMIN_PBKDF2_ITERATIONS });
  });

  app.post('/api/admin/verify-password', async (req, res) => {
    const admin = await verifySoleAdminToken(req, res);
    if (!admin) return;

    const candidate = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!candidate || candidate.length > 128) {
      res.status(400).json({ verified: false, error: 'Password is required.' });
      return;
    }

    const envPassword = process.env.ADMIN_DATA_PASSWORD?.trim();
    if (envPassword) {
      const candidateDigest = crypto.createHash('sha256').update(candidate).digest('hex');
      const envDigest = crypto.createHash('sha256').update(envPassword).digest('hex');
      res.json({ verified: timingSafeHexEqual(candidateDigest, envDigest) });
      return;
    }

    const salt = typeof req.body?.salt === 'string' ? req.body.salt : '';
    const storedHash = typeof req.body?.passwordHash === 'string' ? req.body.passwordHash : '';
    const iterations = Number(req.body?.iterations);

    if (
      salt.length < 16 ||
      salt.length > 128 ||
      storedHash.length !== 64 ||
      !Number.isInteger(iterations) ||
      iterations < 100000 ||
      iterations > 500000
    ) {
      res.status(400).json({ verified: false, error: 'Invalid credential record.' });
      return;
    }

    const derived = crypto.pbkdf2Sync(candidate, salt, iterations, 32, 'sha256').toString('hex');
    res.json({ verified: timingSafeHexEqual(derived, storedHash) });
  });

  app.post('/api/student/auto-verify', async (req, res) => {
    const user = await verifyAuthenticatedUserToken(req, res);
    if (!user) return;

    const studentName = sanitizeText(req.body?.studentName, 120) || 'TDC 300 Student';
    const studentPhone = sanitizeText(req.body?.studentPhone, 30) || 'Not Provided';
    const verificationCode = buildPassThroughVerificationCode(user.uid);
    const verifiedAtMs = Date.now();

    let emailDispatched = false;
    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpPort = Number(process.env.SMTP_PORT || '587');
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser;

    if (smtpHost && smtpUser && smtpPass && smtpFrom) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: Number.isFinite(smtpPort) ? smtpPort : 587,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
        });
        await transporter.sendMail({
          from: smtpFrom,
          to: user.email,
          cc: TEACHER_EMAIL,
          subject: `TDC 300 Account Verified Automatically - Pass ${verificationCode}`,
          text:
            `TDC 300 BY TEACHER OMULANDO - AUTOMATIC STUDENT ACCOUNT VERIFICATION\n` +
            `====================================================================\n` +
            `Student Name: ${studentName}\n` +
            `Phone Number: ${studentPhone}\n` +
            `Student Email: ${user.email}\n` +
            `Verification Pass: ${verificationCode}\n` +
            `Verified Through: Teacher Omulando (${TEACHER_EMAIL})\n` +
            `Status: AUTO-VERIFIED & ACTIVE IMMEDIATELY (No manual wait required)\n`,
        });
        emailDispatched = true;
      } catch (err) {
        console.warn('Auto-verify SMTP dispatch notice:', err);
      }
    }

    res.json({
      verified: true,
      autoVerified: true,
      verificationCode,
      verifiedThrough: TEACHER_EMAIL,
      verifiedAtMs,
      emailDispatched,
    });
  });

  app.post('/api/request-verification', async (req, res) => {
    const caller = await verifyAnySignedInToken(req, res);
    if (!caller) return;

    const isSuperAdminCaller = caller.email === TEACHER_EMAIL.toLowerCase();
    const requestedTargetEmail = sanitizeText(req.body?.targetEmail, 160).toLowerCase();
    const requesterEmail =
      isSuperAdminCaller && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requestedTargetEmail)
        ? requestedTargetEmail
        : caller.email;
    const requesterName =
      sanitizeText(req.body?.requesterName, 120) ||
      (requesterEmail === TEACHER_EMAIL.toLowerCase() ? 'Teacher Omulando' : 'TDC 300 Student');
    const requesterPhone = sanitizeText(req.body?.requesterPhone, 30) || 'Not Provided';
    const requesterRole =
      req.body?.requesterRole === 'teacher' && (isSuperAdminCaller || caller.emailVerified)
        ? 'teacher'
        : 'student';
    const targetUid = sanitizeText(req.body?.targetUid, 128) || caller.uid;
    const verificationCode =
      sanitizeText(req.body?.verificationCode, 40) ||
      buildPassThroughVerificationCode(targetUid);
    const includeTeacherCopy = req.body?.includeTeacherCopy !== false;
    const origin = resolvePublicOrigin(req);
    const portalUrl = `${origin}/?portal=${requesterRole}`;

    let sentToRequester = false;
    let sentCopyToTeacher = false;

    if (isSmtpConfigured()) {
      const smtpHost = process.env.SMTP_HOST!.trim();
      const smtpPort = Number(process.env.SMTP_PORT || '587');
      const smtpUser = process.env.SMTP_USER!.trim();
      const smtpPass = process.env.SMTP_PASS!.trim();
      const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser;

      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: Number.isFinite(smtpPort) ? smtpPort : 587,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
        });

        await transporter.sendMail({
          from: smtpFrom,
          to: requesterEmail,
          replyTo: TEACHER_EMAIL,
          subject: `TDC 300 Account Verification - Pass ${verificationCode} (${requesterName})`,
          text:
            `TDC 300 BY TEACHER OMULANDO - ACCOUNT VERIFICATION\n` +
            `==================================================\n` +
            `Hello ${requesterName},\n\n` +
            `Your verification request has been confirmed.\n` +
            `Email: ${requesterEmail}\n` +
            `Phone: ${requesterPhone}\n` +
            `Verification Pass: ${verificationCode}\n` +
            `Verified Through: Teacher Omulando (${TEACHER_EMAIL})\n` +
            `Open Portal: ${portalUrl}\n`,
        });
        sentToRequester = true;

        if (requesterEmail === TEACHER_EMAIL.toLowerCase()) {
          sentCopyToTeacher = true;
        } else if (includeTeacherCopy) {
          await transporter.sendMail({
            from: smtpFrom,
            to: TEACHER_EMAIL,
            replyTo: requesterEmail,
            subject: `TDC 300 Verification Copy - ${requesterName} (${verificationCode})`,
            text:
              `TDC 300 BY TEACHER OMULANDO - VERIFICATION COPY\n` +
              `===============================================\n` +
              `Verification was dispatched to: ${requesterName} (${requesterEmail})\n` +
              `Phone: ${requesterPhone}\n` +
              `Verification Pass: ${verificationCode}\n` +
              `Portal Link: ${portalUrl}\n`,
          });
          sentCopyToTeacher = true;
        }
      } catch (err) {
        console.warn('Request-verification SMTP notice:', err);
      }
    }

    res.json({
      ok: true,
      configured: isSmtpConfigured(),
      verificationCode,
      requesterEmail,
      sentToRequester,
      sentCopyToTeacher,
      channel: sentToRequester || sentCopyToTeacher ? 'smtp' : '',
      portalUrl,
    });
  });

  app.post('/api/notify-feedback', async (req, res) => {
    const user = await verifyAuthenticatedUserToken(req, res);
    if (!user) return;

    const studentName = sanitizeText(req.body?.studentName, 120) || 'TDC 300 Student';
    const category = sanitizeText(req.body?.category, 40) || 'general';
    const rating = Number(req.body?.rating);
    const message = sanitizeText(req.body?.message, 1000);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || message.length < 5) {
      res.status(400).json({ error: 'Valid rating (1-5) and feedback message are required.' });
      return;
    }

    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpPort = Number(process.env.SMTP_PORT || '587');
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser;

    if (!smtpHost || !smtpUser || !smtpPass || !smtpFrom) {
      res.json({ sent: false, configured: false });
      return;
    }

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 587,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: smtpFrom,
        to: TEACHER_EMAIL,
        replyTo: user.email,
        subject: `TDC 300 Student Feedback (${rating}/5 ★) - ${studentName}`,
        text:
          `TDC 300 BY TEACHER OMULANDO - STUDENT FEEDBACK\n` +
          `=============================================\n` +
          `From: ${studentName} (${user.email})\n` +
          `Category: ${category}\n` +
          `Rating: ${rating} / 5\n\n` +
          `Message:\n${message}\n`,
      });
      res.json({ sent: true, configured: true });
    } catch (err) {
      console.error('Feedback email error:', err);
      res.status(500).json({ sent: false, error: 'Failed to send feedback email' });
    }
  });

  app.post('/api/notify-teacher', async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const idToken = authHeader.slice('Bearer '.length).trim();
      if (!idToken) {
        res.status(401).json({ error: 'Authentication token missing' });
        return;
      }

      const { payload } = await jwtVerify(idToken, FIREBASE_JWKS, {
        issuer: `https://securetoken.google.com/${firebaseConfig.projectId}`,
        audience: firebaseConfig.projectId,
      });

      const verifiedEmail =
        typeof payload.email === 'string' && payload.email_verified === true
          ? payload.email
          : null;

      if (!verifiedEmail) {
        res.status(403).json({ error: 'Verified email required' });
        return;
      }

      const parsed = parseNotifyPayload(req.body);
      if (!parsed) {
        res.status(400).json({ error: 'Invalid assessment payload' });
        return;
      }

      const smtpHost = process.env.SMTP_HOST?.trim();
      const smtpPort = Number(process.env.SMTP_PORT || '587');
      const smtpUser = process.env.SMTP_USER?.trim();
      const smtpPass = process.env.SMTP_PASS?.trim();
      const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser;

      if (!smtpHost || !smtpUser || !smtpPass || !smtpFrom) {
        res.json({ sent: false, configured: false });
        return;
      }

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 587,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const fullTopic = `${parsed.topicCode}: ${parsed.topicTitle}`;
      const textBody =
        `TDC 300 BY TEACHER OMULANDO - OFFICIAL TOPICAL RESULT\n` +
        `====================================================\n` +
        `Student Name: ${parsed.studentName}\n` +
        `Phone Number: ${parsed.studentPhone}\n` +
        `Student Email: ${verifiedEmail}\n` +
        `Topic Attempted: ${fullTopic}\n` +
        `Final Score: ${parsed.earnedMarks} / ${parsed.totalMarks} (${parsed.percentage}%)\n` +
        `Proctoring Violations Recorded: ${parsed.violationCount}\n\n` +
        `QUESTION BREAKDOWN:\n${parsed.reportLines.join('\n')}\n\n` +
        `Copyright © 2026 Teacher Omulando. All rights reserved.\n`;

      await transporter.sendMail({
        from: smtpFrom,
        to: TEACHER_EMAIL,
        replyTo: verifiedEmail,
        subject: `TDC 300 Student Work Submitted (Awaiting Teacher Analysis) - ${parsed.studentName} - ${fullTopic}`,
        text: textBody,
      });

      res.json({ sent: true, configured: true });
    } catch (error) {
      console.error('Email dispatch error:', error);
      res.status(500).json({ sent: false, error: 'Failed to dispatch email notification' });
    }
  });

  app.post('/api/release-results', async (req, res) => {
    const teacher = await verifyAuthorizedTeacherToken(req, res);
    if (!teacher) return;

    const studentEmail = sanitizeText(req.body?.studentEmail, 160).toLowerCase();
    const studentName = sanitizeText(req.body?.studentName, 120);
    const topicCode = sanitizeText(req.body?.topicCode, 40);
    const topicTitle = sanitizeText(req.body?.topicTitle, 160);
    const teacherComment = sanitizeText(req.body?.teacherComment, 1000);
    const earnedMarks = Number(req.body?.earnedMarks);
    const totalMarks = Number(req.body?.totalMarks);
    const percentage = Number(req.body?.percentage);

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentEmail) ||
      studentName.length < 2 ||
      !topicCode ||
      !topicTitle ||
      !Number.isInteger(earnedMarks) ||
      !Number.isInteger(totalMarks) ||
      totalMarks < 1 ||
      earnedMarks < 0 ||
      earnedMarks > totalMarks ||
      !Number.isInteger(percentage) ||
      percentage < 0 ||
      percentage > 100
    ) {
      res.status(400).json({ error: 'Invalid result release payload.' });
      return;
    }

    const rawQuestions = Array.isArray(req.body?.questionResults)
      ? req.body.questionResults.slice(0, 20)
      : [];
    const breakdownLines = rawQuestions
      .map((item: unknown, idx: number) => {
        if (!item || typeof item !== 'object') return '';
        const qr = item as Record<string, unknown>;
        const qIndex = Number(qr.questionIndex);
        const qNum = Number.isInteger(qIndex) && qIndex >= 0 ? qIndex + 1 : idx + 1;
        const earned = Number.isFinite(Number(qr.earnedMarks)) ? Math.round(Number(qr.earnedMarks)) : 0;
        const max = Number.isFinite(Number(qr.maxMarks)) ? Math.max(1, Math.round(Number(qr.maxMarks))) : 1;
        const status = qr.passed ? 'PASS' : 'REVIEW';
        const qText = sanitizeText(qr.questionText, 160);
        const studentAns = sanitizeText(qr.studentAnswer, 240);
        return `Q${qNum} [${earned}/${max} - ${status}]${qText ? ` ${qText}` : ''}${studentAns ? ` | Answer: ${studentAns}` : ''}`;
      })
      .filter(Boolean);

    const origin = resolvePublicOrigin(req);
    const portalUrl = `${origin}/?portal=student`;

    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpPort = Number(process.env.SMTP_PORT || '587');
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser;

    if (!smtpHost || !smtpUser || !smtpPass || !smtpFrom) {
      res.json({ sent: false, configured: false, portalUrl });
      return;
    }

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 587,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      await transporter.sendMail({
        from: smtpFrom,
        to: studentEmail,
        replyTo: teacher.email,
        subject: `TDC 300 Results Released - ${topicCode}: ${topicTitle} (${earnedMarks}/${totalMarks}, ${percentage}%)`,
        text:
          `TDC 300 BY TEACHER OMULANDO - ANALYZED RESULTS RELEASED\n` +
          `=========================================================\n` +
          `Hello ${studentName},\n\n` +
          `Your ${topicCode}: ${topicTitle} submission has been analyzed and forwarded to your Student Portal.\n\n` +
          `Official Score: ${earnedMarks} / ${totalMarks} (${percentage}%)\n` +
          (teacherComment ? `Teacher Analysis Note: ${teacherComment}\n\n` : '\n') +
          (breakdownLines.length > 0
            ? `QUESTION BREAKDOWN:\n${breakdownLines.join('\n')}\n\n`
            : '') +
          `Sign in to view your full question-by-question feedback: ${portalUrl}\n`,
      });

      res.json({ sent: true, configured: true, portalUrl });
    } catch (error) {
      console.error('Result release email error:', error);
      res.status(500).json({ sent: false, error: 'Failed to email released result' });
    }
  });

  app.post('/api/invite-member', async (req, res) => {
    const teacher = await verifyAuthorizedTeacherToken(req, res);
    if (!teacher) return;

    const role = req.body?.role === 'teacher' ? 'teacher' : 'student';
    if (role === 'teacher' && !teacher.isSuperAdmin) {
      res.status(403).json({ error: 'Only the permanent Admin can invite co-teachers.' });
      return;
    }

    const fullName = sanitizeText(req.body?.fullName, 120);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const phone = sanitizeText(req.body?.phone, 30);

    if (
      fullName.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      phone.replace(/\D/g, '').length < 7
    ) {
      res.status(400).json({ error: 'Valid name, email, and WhatsApp phone number are required.' });
      return;
    }

    const origin = resolvePublicOrigin(req);
    const portalUrl = `${origin}/?portal=${role}`;
    const roleLabel = role === 'teacher' ? 'Co-Teacher Portal' : 'Student Portal';

    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpPort = Number(process.env.SMTP_PORT || '587');
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser;

    if (!smtpHost || !smtpUser || !smtpPass || !smtpFrom) {
      res.json({ ok: true, sent: false, configured: false, portalUrl });
      return;
    }

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 587,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      await transporter.sendMail({
        from: smtpFrom,
        to: email,
        replyTo: teacher.email,
        subject: `TDC 300 Invitation (${roleLabel}) - Teacher Omulando`,
        text:
          `TDC 300 BY TEACHER OMULANDO - ${roleLabel.toUpperCase()} INVITATION\n` +
          `==============================================================\n` +
          `Hello ${fullName},\n\n` +
          `You have been automatically added by Teacher Omulando (${TEACHER_EMAIL}) to the TDC 300 ${roleLabel}.\n` +
          `Registered Email: ${email}\n` +
          `WhatsApp Number on Record: ${phone}\n` +
          `Open Portal: ${portalUrl}\n\n` +
          `Sign in using your registered email address (${email}) to enter immediately.\n`,
      });

      res.json({ ok: true, sent: true, configured: true, portalUrl });
    } catch (error) {
      console.error('Member invite email error:', error);
      res.status(500).json({ sent: false, error: 'Failed to send invite email' });
    }
  });

  app.post('/api/redo-decision', async (req, res) => {
    const teacher = await verifyAuthorizedTeacherToken(req, res);
    if (!teacher) return;

    const studentEmail = sanitizeText(req.body?.studentEmail, 160).toLowerCase();
    const studentName = sanitizeText(req.body?.studentName, 120);
    const topicCode = sanitizeText(req.body?.topicCode, 60);
    const decision = req.body?.decision === 'approved' ? 'approved' : 'rejected';
    const teacherNote = sanitizeText(req.body?.teacherNote, 500);

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentEmail) ||
      studentName.length < 2 ||
      !topicCode
    ) {
      res.status(400).json({ error: 'Invalid redo decision payload.' });
      return;
    }

    const origin = resolvePublicOrigin(req);
    const portalUrl = `${origin}/?portal=student`;

    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpPort = Number(process.env.SMTP_PORT || '587');
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser;

    if (!smtpHost || !smtpUser || !smtpPass || !smtpFrom) {
      res.json({ ok: true, sent: false, configured: false, portalUrl });
      return;
    }

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 587,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      await transporter.sendMail({
        from: smtpFrom,
        to: studentEmail,
        replyTo: teacher.email,
        subject: `TDC 300 Redo Request ${decision === 'approved' ? 'Approved' : 'Declined'} - ${topicCode}`,
        text:
          `Hello ${studentName},\n\n` +
          `Your request to redo ${topicCode} has been ${decision.toUpperCase()} by Teacher Omulando.\n` +
          (teacherNote ? `Teacher Note: ${teacherNote}\n\n` : '\n') +
          (decision === 'approved'
            ? `You now have 1 unlocked redo attempt inside your Student Portal: ${portalUrl}\n`
            : `Please review your current results inside your Student Portal: ${portalUrl}\n`),
      });

      res.json({ ok: true, sent: true, configured: true, portalUrl });
    } catch (error) {
      console.error('Redo decision email error:', error);
      res.status(500).json({ sent: false, error: 'Failed to send redo decision email' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || '3000');
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`TDC 300 Portal server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
