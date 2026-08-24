export const REST_API_URL = import.meta.env?.VITE_REST_API_URL || 'http://localhost:4000';
export const GRAPHQL_API_URL = import.meta.env?.VITE_GRAPHQL_API_URL || 'http://localhost:4001/graphql';

export const MFA_STEPS = {
  LOGIN: 'login',
  CARD: 'card',
  OTP: 'otp',
  ID: 'id',
  DONE: 'done',
};

const TOKEN_KEY = 'banker_mfa_token';
const SESSION_KEY = 'banker_mfa_session';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(SESSION_KEY);
}

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}

export function setSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function restRequest(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const auth = token ?? getToken();
  if (auth) headers.Authorization = `Bearer ${auth}`;

  const res = await fetch(`${REST_API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export async function graphqlRequest(query, variables = {}, token) {
  const auth = token ?? getToken();
  const res = await fetch(GRAPHQL_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });

  const payload = await res.json();
  if (payload.errors?.length) {
    throw new Error(payload.errors[0].message || 'GraphQL error');
  }
  return payload.data;
}

export function maskCard(number = '') {
  const digits = String(number).replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `**** **** **** ${digits.slice(-4)}`;
}
