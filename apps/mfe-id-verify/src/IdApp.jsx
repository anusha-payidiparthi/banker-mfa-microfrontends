import React, { useState } from 'react';
import { graphqlRequest } from '@banker/shared';

const VERIFY_IDENTITY = `
  mutation VerifyIdentity($idType: String!, $idNumber: String!) {
    verifyIdentity(idType: $idType, idNumber: $idNumber) {
      verified
      idType
      maskedIdNumber
      nextStep
      token
      message
    }
  }
`;

export default function IdApp({ onSuccess }) {
  const [idType, setIdType] = useState('passport');
  const [idNumber, setIdNumber] = useState('P12345678');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const data = await graphqlRequest(VERIFY_IDENTITY, { idType, idNumber });
      const result = data.verifyIdentity;
      setInfo(`${result.message} (${result.maskedIdNumber})`);
      onSuccess?.({ token: result.token, nextStep: result.nextStep });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <h2>Identity verification</h2>
      <p>Confirm your government-issued ID to finish multi-factor authentication.</p>
      {error ? <div className="alert error">{error}</div> : null}
      {info ? <div className="alert success">{info}</div> : null}
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="idType">ID type</label>
          <select id="idType" value={idType} onChange={(e) => setIdType(e.target.value)}>
            <option value="passport">Passport</option>
            <option value="drivers_license">Driver&apos;s license</option>
            <option value="national_id">National ID</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="idNumber">ID number</label>
          <input
            id="idNumber"
            value={idNumber}
            onChange={(e) => setIdNumber(e.target.value)}
            required
          />
        </div>
        <button className="btn" type="submit" disabled={loading}>
          {loading ? 'Verifying…' : 'Verify identity'}
        </button>
      </form>
      <p className="hint" style={{ marginTop: '1rem' }}>
        Demo passport <strong>P12345678</strong> · GraphQL <code>verifyIdentity</code>
      </p>
    </section>
  );
}
