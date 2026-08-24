import React, { useEffect, useState } from 'react';
import { graphqlRequest } from '@banker/shared';

const DASHBOARD_QUERY = `
  query Dashboard {
    me {
      id
      username
      fullName
      role
      email
      mfaComplete
    }
    accounts {
      id
      name
      type
      balance
      currency
    }
  }
`;

function money(value, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
}

export default function DashboardApp({ user, onLogout }) {
  const [me, setMe] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await graphqlRequest(DASHBOARD_QUERY);
        if (!active) return;
        setMe(data.me);
        setAccounts(data.accounts || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const display = me || user;

  return (
    <div>
      <section className="panel" style={{ width: 'min(720px, calc(100% - 2rem))' }}>
        <h2>Welcome{display?.fullName ? `, ${display.fullName}` : ''}</h2>
        <p>
          MFA complete. Account data is loaded over GraphQL from the banker API gateway
          layer.
        </p>
        {error ? <div className="alert error">{error}</div> : null}
        {loading ? <div className="alert info">Loading portfolio…</div> : null}
        {display ? (
          <div className="hint">
            {display.role} · {display.email || display.username} · MFA{' '}
            {display.mfaComplete === false ? 'pending' : 'verified'}
          </div>
        ) : null}
        <button
          type="button"
          className="btn secondary"
          style={{ marginTop: '1rem', width: 'auto' }}
          onClick={onLogout}
        >
          Sign out
        </button>
      </section>

      <div className="dashboard-grid">
        {accounts.map((account) => (
          <article className="stat" key={account.id}>
            <div className="hint">{account.type}</div>
            <div>{account.name}</div>
            <strong>{money(account.balance, account.currency)}</strong>
          </article>
        ))}
      </div>
    </div>
  );
}
