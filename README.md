# Banker MFA Microfrontends

Banker authentication application built with **React microfrontends** (Webpack Module Federation), a **Node REST API**, and a **GraphQL API**. Multi-factor authentication covers password login, debit/credit card validation, OTP, and ID verification.

## Architecture

| App / Service | Port | Role |
|---|---|---|
| `@banker/shell` | 5000 | Host application (Module Federation) |
| `@banker/mfe-login` | 5001 | Username / password |
| `@banker/mfe-card` | 5002 | Card validation MFA |
| `@banker/mfe-otp` | 5003 | One-time password MFA |
| `@banker/mfe-id-verify` | 5004 | Government ID verification |
| `@banker/mfe-dashboard` | 5005 | Post-auth banker dashboard |
| `@banker/rest-api` | 4000 | REST API (auth, card, OTP) |
| `@banker/graphql-api` | 4001 | GraphQL API (ID verify, accounts) |
| `@banker/shared` | — | Shared types, API clients, styles |

```
Browser → Shell (host)
            ├── Login MFE      → REST  /api/auth/login
            ├── Card MFE       → REST  /api/mfa/card
            ├── OTP MFE        → REST  /api/mfa/otp
            ├── ID Verify MFE  → GraphQL mutation verifyIdentity
            └── Dashboard MFE  → GraphQL query me / accounts
```

## Demo credentials

| Field | Value |
|---|---|
| Username | `banker` |
| Password | `Secure@123` |
| Card number | `4111111111111111` |
| Expiry | `12/28` |
| CVV | `123` |
| OTP | `654321` (also printed in REST API console) |
| ID type | `passport` |
| ID number | `P12345678` |

## Quick start

```bash
npm install
npm run dev
```

Open **http://localhost:5000**

## Scripts

- `npm run dev` — start APIs + all microfrontends
- `npm run dev:apis` — REST + GraphQL only
- `npm run dev:mfes` — frontend remotes + shell only

## MFA flow

1. Sign in with username and password (REST).
2. Validate debit/credit card details (REST).
3. Enter the SMS OTP (REST; demo code `654321`).
4. Verify government ID (GraphQL).
5. Land on the banker dashboard with account data (GraphQL).

## Tech stack

- React 18 + Vite + `@originjs/vite-plugin-federation`
- Express REST API + JWT sessions
- Apollo Server GraphQL
- npm workspaces monorepo
