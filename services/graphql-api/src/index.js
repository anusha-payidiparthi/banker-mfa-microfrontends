import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import bodyParser from 'body-parser';
import cors from 'cors';
import express from 'express';
import jwt from 'jsonwebtoken';

const PORT = process.env.PORT || 4001;
const JWT_SECRET = process.env.JWT_SECRET || 'banker-mfa-dev-secret-change-me';
const REST_API_URL = process.env.REST_API_URL || 'http://localhost:4000';

const VALID_IDS = {
  passport: 'P12345678',
  drivers_license: 'D99887766',
  national_id: 'N44556677',
};

const ACCOUNTS = [
  { id: 'acc_1', name: 'Operating Checking', type: 'CHECKING', balance: 248350.42, currency: 'USD' },
  { id: 'acc_2', name: 'Treasury Reserve', type: 'SAVINGS', balance: 1520040.0, currency: 'USD' },
  { id: 'acc_3', name: 'Client Escrow', type: 'ESCROW', balance: 875500.25, currency: 'USD' },
];

const typeDefs = `#graphql
  type User {
    id: ID!
    username: String!
    fullName: String!
    role: String!
    email: String
    mfaComplete: Boolean!
  }

  type Account {
    id: ID!
    name: String!
    type: String!
    balance: Float!
    currency: String!
  }

  type IdentityResult {
    verified: Boolean!
    idType: String!
    maskedIdNumber: String!
    nextStep: String!
    token: String
    message: String!
  }

  type Query {
    health: String!
    me: User
    accounts: [Account!]!
  }

  type Mutation {
    verifyIdentity(idType: String!, idNumber: String!): IdentityResult!
  }
`;

async function loadSession(token) {
  if (!token) return null;
  try {
    jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }

  const res = await fetch(`${REST_API_URL}/api/internal/session`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  return res.json();
}

const resolvers = {
  Query: {
    health: () => 'graphql-api ok',
    me: async (_parent, _args, ctx) => {
      const data = await loadSession(ctx.token);
      if (!data) return null;
      const { payload, session } = data;
      return {
        id: session.userId,
        username: session.username,
        fullName: session.fullName,
        role: session.role,
        email: session.email,
        mfaComplete: Boolean(payload.mfaComplete) || Object.values(session.steps).every(Boolean),
      };
    },
    accounts: async (_parent, _args, ctx) => {
      const data = await loadSession(ctx.token);
      if (!data) throw new Error('Unauthorized');
      const complete =
        Boolean(data.payload.mfaComplete) || Object.values(data.session.steps).every(Boolean);
      if (!complete) throw new Error('Complete MFA before viewing accounts');
      return ACCOUNTS;
    },
  },
  Mutation: {
    verifyIdentity: async (_parent, { idType, idNumber }, ctx) => {
      const data = await loadSession(ctx.token);
      if (!data) throw new Error('Unauthorized');
      if (!data.session.steps.otp) {
        throw new Error('Complete OTP verification before ID check');
      }

      const expected = VALID_IDS[idType];
      const normalized = String(idNumber || '').trim().toUpperCase();
      if (!expected || normalized !== expected) {
        throw new Error('Identity document could not be verified');
      }

      const restRes = await fetch(`${REST_API_URL}/api/mfa/id/complete`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ctx.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });
      const restBody = await restRes.json();
      if (!restRes.ok) throw new Error(restBody.message || 'Failed to finalize MFA');

      return {
        verified: true,
        idType,
        maskedIdNumber: `${normalized.slice(0, 1)}*******${normalized.slice(-2)}`,
        nextStep: 'done',
        token: restBody.token,
        message: restBody.message,
      };
    },
  },
};

const app = express();
const server = new ApolloServer({ typeDefs, resolvers });
await server.start();

app.use(
  '/graphql',
  cors(),
  bodyParser.json(),
  expressMiddleware(server, {
    context: async ({ req }) => {
      const header = req.headers.authorization || '';
      const token = header.startsWith('Bearer ') ? header.slice(7) : null;
      return { token };
    },
  })
);

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'graphql-api' });
});

app.listen(PORT, () => {
  console.log(`GraphQL API listening on http://localhost:${PORT}/graphql`);
});
