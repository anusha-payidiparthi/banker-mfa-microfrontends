import React, { useState } from 'react';
import { restRequest } from '@banker/shared';

export default function OtpApp({ onSuccess }) {
  const [otp, setOtp] = useState('654321');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  async function resend() {
    setError('');
    try {
      const data = await restRequest('/api/mfa/otp/send', { method: 'POST', body: {} });
      setInfo(data.demoHint || data.message);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const data = await restRequest('/api/mfa/otp/verify', {
        method: 'POST',
        body: { otp },
      });
      onSuccess?.({ token: data.token, nextStep: data.nextStep });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <h2>One-time password</h2>
      <p>Enter the OTP sent to your registered mobile number.</p>
      {error ? <div className="alert error">{error}</div> : null}
      {info ? <div className="alert info">{info}</div> : null}
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="otp">6-digit OTP</label>
          <input
            id="otp"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            required
          />
        </div>
        <button className="btn" type="submit" disabled={loading}>
          {loading ? 'Checking…' : 'Verify OTP'}
        </button>
      </form>
      <button
        type="button"
        className="btn secondary"
        style={{ marginTop: '0.75rem' }}
        onClick={resend}
      >
        Resend OTP
      </button>
      <p className="hint" style={{ marginTop: '1rem' }}>
        Demo OTP <strong>654321</strong> · REST <code>/api/mfa/otp/*</code>
      </p>
    </section>
  );
}
