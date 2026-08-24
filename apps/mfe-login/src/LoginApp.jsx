import React, { useState } from 'react';
import { restRequest } from '@banker/shared';

export default function LoginApp({ onSuccess }) {
  const [username, setUsername] = useState('banker');
  const [password, setPassword] = useState('Secure@123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await restRequest('/api/auth/login', {
        method: 'POST',
        body: { username, password },
      });
      onSuccess?.({ token: data.token, user: data.user, nextStep: data.nextStep });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <h2>Banker sign-in</h2>
      <p>Authenticate with your Harbor Trust credentials to begin MFA.</p>
      {error ? <div className="alert error">{error}</div> : null}
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button className="btn" type="submit" disabled={loading}>
          {loading ? 'Verifying…' : 'Continue'}
        </button>
      </form>
      <p className="hint" style={{ marginTop: '1rem' }}>
        Demo: banker / Secure@123 · via REST <code>/api/auth/login</code>
      </p>
    </section>
  );
}
