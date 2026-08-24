import React, { Suspense, lazy, useMemo, useState, useCallback } from 'react';
import {
  MFA_STEPS,
  clearAuth,
  getSession,
  getToken,
  setSession,
  setToken,
} from '@banker/shared';

const LoginApp = lazy(() => import('loginApp/LoginApp'));
const CardApp = lazy(() => import('cardApp/CardApp'));
const OtpApp = lazy(() => import('otpApp/OtpApp'));
const IdApp = lazy(() => import('idApp/IdApp'));
const DashboardApp = lazy(() => import('dashboardApp/DashboardApp'));

const STEPS = [
  { id: MFA_STEPS.LOGIN, label: 'Login' },
  { id: MFA_STEPS.CARD, label: 'Card' },
  { id: MFA_STEPS.OTP, label: 'OTP' },
  { id: MFA_STEPS.ID, label: 'ID Verify' },
  { id: MFA_STEPS.DONE, label: 'Dashboard' },
];

function stepStatus(current, id) {
  const order = STEPS.map((s) => s.id);
  const currentIdx = order.indexOf(current);
  const idx = order.indexOf(id);
  if (idx < currentIdx) return 'done';
  if (idx === currentIdx) return 'active';
  return '';
}

export default function App() {
  const initial = getSession();
  const [step, setStep] = useState(initial?.step || MFA_STEPS.LOGIN);
  const [user, setUser] = useState(initial?.user || null);

  const persist = useCallback((nextStep, nextUser, token) => {
    if (token) setToken(token);
    const session = { step: nextStep, user: nextUser };
    setSession(session);
    setStep(nextStep);
    setUser(nextUser);
  }, []);

  const onLoginSuccess = useCallback(
    ({ token, user: nextUser }) => {
      persist(MFA_STEPS.CARD, nextUser, token);
    },
    [persist]
  );

  const onCardSuccess = useCallback(
    ({ token }) => {
      persist(MFA_STEPS.OTP, user, token);
    },
    [persist, user]
  );

  const onOtpSuccess = useCallback(
    ({ token }) => {
      persist(MFA_STEPS.ID, user, token);
    },
    [persist, user]
  );

  const onIdSuccess = useCallback(
    ({ token }) => {
      persist(MFA_STEPS.DONE, user, token);
    },
    [persist, user]
  );

  const onLogout = useCallback(() => {
    clearAuth();
    setUser(null);
    setStep(MFA_STEPS.LOGIN);
  }, []);

  const content = useMemo(() => {
    switch (step) {
      case MFA_STEPS.CARD:
        return <CardApp onSuccess={onCardSuccess} />;
      case MFA_STEPS.OTP:
        return <OtpApp onSuccess={onOtpSuccess} />;
      case MFA_STEPS.ID:
        return <IdApp onSuccess={onIdSuccess} />;
      case MFA_STEPS.DONE:
        return <DashboardApp user={user} onLogout={onLogout} />;
      case MFA_STEPS.LOGIN:
      default:
        return <LoginApp onSuccess={onLoginSuccess} />;
    }
  }, [step, user, onLoginSuccess, onCardSuccess, onOtpSuccess, onIdSuccess, onLogout]);

  return (
    <div className="bank-shell">
      <header className="bank-header">
        <div className="brand">
          Harbor <span>Trust</span>
        </div>
        <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
          {user ? `${user.fullName} · ${user.role}` : 'Secure banker portal'}
          {getToken() && step !== MFA_STEPS.LOGIN ? (
            <button
              type="button"
              className="btn secondary"
              style={{ width: 'auto', marginLeft: '0.75rem', padding: '0.35rem 0.7rem' }}
              onClick={onLogout}
            >
              Sign out
            </button>
          ) : null}
        </div>
      </header>

      {step !== MFA_STEPS.DONE ? (
        <nav className="stepper" aria-label="MFA progress">
          {STEPS.filter((s) => s.id !== MFA_STEPS.DONE).map((s) => (
            <span key={s.id} className={`step-pill ${stepStatus(step, s.id)}`}>
              {s.label}
            </span>
          ))}
        </nav>
      ) : null}

      <main>
        <Suspense fallback={<div className="panel">Loading secure module…</div>}>{content}</Suspense>
      </main>

      <footer className="bank-footer">
        Harbor Trust demo · REST + GraphQL · Module Federation microfrontends
      </footer>
    </div>
  );
}
