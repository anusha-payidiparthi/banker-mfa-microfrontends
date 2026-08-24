import cors from 'cors';
import express from 'express';
import jwt from 'jsonwebtoken';
import { v4 as uuid } from 'uuid';

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'banker-mfa-dev-secret-change-me';

app.use(cors());
app.use(express.json());

/** Demo banker user + MFA fixtures */
const USERS = [
  {
    id: 'usr_1',
    username: 'banker',
    password: 'Secure@123',
    fullName: 'Alex Rivera',
    role: 'relationship_manager',
    email: 'alex.rivera@harbortrust.demo',
    phoneLast4: '4821',
    cardNumber: '4111111111111111',
    cardExpiry: '12/28',
    cardCvv: '123',
  },
];

/** In-memory MFA sessions: sessionId -> state */
const sessions = new Map();

function signToken(payload, expiresIn = '2h') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: 'Missing authorization token' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function getSession(sessionId) {
  return sessions.get(sessionId);
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'rest-api' });
});

/** Step 1 — username / password */
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = USERS.find((u) => u.username === username && u.password === password);
  if (!user) {
    return res.status(401).json({ message: 'Invalid username or password' });
  }

  const sessionId = uuid();
  const otp = '654321';
  sessions.set(sessionId, {
    userId: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    email: user.email,
    steps: { login: true, card: false, otp: false, id: false },
    otp,
    otpExpiresAt: Date.now() + 5 * 60 * 1000,
  });

  const token = signToken({
    sub: user.id,
    sessionId,
    username: user.username,
    mfaComplete: false,
  });

  res.json({
    token,
    sessionId,
    nextStep: 'card',
    user: {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
    },
    message: 'Password verified. Continue with card validation.',
  });
});

/** Step 2 — debit/credit card validation */
app.post('/api/mfa/card', authMiddleware, (req, res) => {
  const session = getSession(req.user.sessionId);
  if (!session?.steps.login) {
    return res.status(400).json({ message: 'Complete login before card validation' });
  }

  const { cardNumber, expiry, cvv } = req.body || {};
  const user = USERS.find((u) => u.id === session.userId);
  const normalized = String(cardNumber || '').replace(/\s+/g, '');

  const valid =
    user &&
    normalized === user.cardNumber &&
    String(expiry || '').trim() === user.cardExpiry &&
    String(cvv || '').trim() === user.cardCvv;

  if (!valid) {
    return res.status(400).json({ message: 'Card validation failed. Check number, expiry, and CVV.' });
  }

  session.steps.card = true;
  console.log(`[OTP] Demo OTP for ${user.username}: ${session.otp}`);

  const token = signToken({
    sub: user.id,
    sessionId: req.user.sessionId,
    username: user.username,
    mfaComplete: false,
  });

  res.json({
    token,
    nextStep: 'otp',
    message: `Card verified. OTP sent to ***${user.phoneLast4}.`,
    demoHint: 'Use OTP 654321 in this demo environment.',
  });
});

/** Step 3 — request / resend OTP */
app.post('/api/mfa/otp/send', authMiddleware, (req, res) => {
  const session = getSession(req.user.sessionId);
  if (!session?.steps.card) {
    return res.status(400).json({ message: 'Complete card validation before OTP' });
  }

  session.otp = '654321';
  session.otpExpiresAt = Date.now() + 5 * 60 * 1000;
  console.log(`[OTP] Resent demo OTP for ${session.username}: ${session.otp}`);

  res.json({
    message: 'OTP resent',
    expiresInSeconds: 300,
    demoHint: 'Use OTP 654321 in this demo environment.',
  });
});

/** Step 3 — verify OTP */
app.post('/api/mfa/otp/verify', authMiddleware, (req, res) => {
  const session = getSession(req.user.sessionId);
  if (!session?.steps.card) {
    return res.status(400).json({ message: 'Complete card validation before OTP' });
  }

  const { otp } = req.body || {};
  if (!otp || String(otp) !== session.otp) {
    return res.status(400).json({ message: 'Invalid OTP' });
  }
  if (Date.now() > session.otpExpiresAt) {
    return res.status(400).json({ message: 'OTP expired. Request a new code.' });
  }

  session.steps.otp = true;
  const token = signToken({
    sub: session.userId,
    sessionId: req.user.sessionId,
    username: session.username,
    mfaComplete: false,
  });

  res.json({
    token,
    nextStep: 'id',
    message: 'OTP verified. Continue with ID verification.',
  });
});

/** Sync ID completion from GraphQL service */
app.post('/api/mfa/id/complete', authMiddleware, (req, res) => {
  const session = getSession(req.user.sessionId);
  if (!session?.steps.otp) {
    return res.status(400).json({ message: 'Complete OTP before ID verification sync' });
  }

  session.steps.id = true;
  const token = signToken({
    sub: session.userId,
    sessionId: req.user.sessionId,
    username: session.username,
    mfaComplete: true,
    fullName: session.fullName,
    role: session.role,
  });

  res.json({
    token,
    nextStep: 'done',
    mfaComplete: true,
    message: 'All MFA factors completed.',
  });
});

app.get('/api/mfa/status', authMiddleware, (req, res) => {
  const session = getSession(req.user.sessionId);
  if (!session) {
    return res.status(404).json({ message: 'Session not found' });
  }
  res.json({
    steps: session.steps,
    mfaComplete: Object.values(session.steps).every(Boolean),
    user: {
      id: session.userId,
      username: session.username,
      fullName: session.fullName,
      role: session.role,
    },
  });
});

/** Shared secret endpoint used by GraphQL to validate JWT + session */
app.get('/api/internal/session', (req, res) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Unauthorized' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const session = getSession(payload.sessionId);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    res.json({ payload, session });
  } catch {
    res.status(401).json({ message: 'Unauthorized' });
  }
});

app.listen(PORT, () => {
  console.log(`REST API listening on http://localhost:${PORT}`);
});
