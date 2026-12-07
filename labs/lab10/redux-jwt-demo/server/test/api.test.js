import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { createApp } from '../app.js';

const SECRET = 'test-secret';

async function withServer(fn) {
  const server = createApp({ secret: SECRET, ttlSeconds: 60 }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function login(base, username, password) {
  return fetch(`${base}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
}

const get = (base, path, token) =>
  fetch(`${base}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });

test('login returns a signed token carrying the user claims', async () => {
  await withServer(async (base) => {
    const res = await login(base, 'alice', 'alice123');
    assert.equal(res.status, 200);
    const { token } = await res.json();
    const claims = jwt.verify(token, SECRET);
    assert.equal(claims.username, 'alice');
    assert.equal(claims.role, 'admin');
    assert.equal(claims.exp - claims.iat, 60);
  });
});

test('login rejects a wrong password', async () => {
  await withServer(async (base) => {
    const res = await login(base, 'alice', 'nope');
    assert.equal(res.status, 401);
    assert.equal((await res.json()).error, 'invalid_credentials');
  });
});

test('protected route needs a token', async () => {
  await withServer(async (base) => {
    const res = await get(base, '/api/me');
    assert.equal(res.status, 401);
    assert.equal((await res.json()).error, 'missing_token');
  });
});

test('protected route accepts a valid token', async () => {
  await withServer(async (base) => {
    const { token } = await (await login(base, 'bob', 'bob123')).json();
    const res = await get(base, '/api/me', token);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).user.username, 'bob');
  });
});

test('an expired token is rejected with token_expired', async () => {
  await withServer(async (base) => {
    const expired = jwt.sign({ sub: '1', username: 'alice', role: 'admin' }, SECRET, {
      expiresIn: -10,
    });
    const res = await get(base, '/api/me', expired);
    assert.equal(res.status, 401);
    assert.equal((await res.json()).error, 'token_expired');
  });
});

test('a token with an edited payload fails signature verification', async () => {
  await withServer(async (base) => {
    const { token } = await (await login(base, 'bob', 'bob123')).json();
    const [header, payload, signature] = token.split('.');
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
    const forged = Buffer.from(JSON.stringify({ ...claims, role: 'admin' })).toString('base64url');
    const res = await get(base, '/api/admin', `${header}.${forged}.${signature}`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.error, 'invalid_token');
    assert.match(body.message, /invalid signature/);
  });
});

test('an unsigned "alg: none" token is rejected', async () => {
  await withServer(async (base) => {
    const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const none = `${enc({ alg: 'none', typ: 'JWT' })}.${enc({ sub: '1', username: 'alice', role: 'admin' })}.`;
    const res = await get(base, '/api/me', none);
    assert.equal(res.status, 401);
  });
});

test('role check: a user gets 403, an admin gets 200', async () => {
  await withServer(async (base) => {
    const bob = (await (await login(base, 'bob', 'bob123')).json()).token;
    const alice = (await (await login(base, 'alice', 'alice123')).json()).token;
    assert.equal((await get(base, '/api/admin', bob)).status, 403);
    assert.equal((await get(base, '/api/admin', alice)).status, 200);
  });
});
