import React, { useState } from 'react';
import { restRequest } from '@banker/shared';

export default function CardApp({ onSuccess }) {
  const [cardNumber, setCardNumber] = useState('4111111111111111');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('123');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const data = await restRequest('/api/mfa/card', {
        method: 'POST',
        body: { cardNumber, expiry, cvv },
      });
      setInfo(data.message);
      onSuccess?.({ token: data.token, nextStep: data.nextStep });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <h2>Card validation</h2>
      <p>Confirm the debit or credit card linked to your banker profile.</p>
      {error ? <div className="alert error">{error}</div> : null}
      {info ? <div className="alert success">{info}</div> : null}
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="cardNumber">Card number</label>
          <input
            id="cardNumber"
            inputMode="numeric"
            value={cardNumber}
            onChange={(e) => setCardNumber(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="expiry">Expiry (MM/YY)</label>
          <input
            id="expiry"
            placeholder="12/28"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="cvv">CVV</label>
          <input
            id="cvv"
            inputMode="numeric"
            maxLength={4}
            value={cvv}
            onChange={(e) => setCvv(e.target.value)}
            required
          />
        </div>
        <button className="btn" type="submit" disabled={loading}>
          {loading ? 'Validating…' : 'Validate card'}
        </button>
      </form>
      <p className="hint" style={{ marginTop: '1rem' }}>
        Demo card 4111111111111111 · 12/28 · 123 · REST <code>/api/mfa/card</code>
      </p>
    </section>
  );
}
