import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeJwt, isExpired, tamperToken } from '../src/jwt.js';

const enc = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const makeToken = (payload) => `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc(payload)}.c2lnbmF0dXJl`;

test('decodeJwt reads the header and payload', () => {
  const decoded = decodeJwt(makeToken({ sub: '1', username: 'alice', role: 'admin' }));
  assert.equal(decoded.header.alg, 'HS256');
  assert.equal(decoded.payload.username, 'alice');
  assert.equal(decoded.signature, 'c2lnbmF0dXJl');
});

test('decodeJwt returns null for things that are not tokens', () => {
  assert.equal(decodeJwt(null), null);
  assert.equal(decodeJwt('not-a-token'), null);
  assert.equal(decodeJwt('a.b.c'), null);
});

test('decodeJwt handles non-ASCII claims', () => {
  assert.equal(decodeJwt(makeToken({ username: 'zoë' })).payload.username, 'zoë');
});

test('isExpired compares exp (seconds) with the clock', () => {
  const now = Date.now();
  assert.equal(isExpired({ exp: Math.floor(now / 1000) - 5 }, now), true);
  assert.equal(isExpired({ exp: Math.floor(now / 1000) + 60 }, now), false);
  assert.equal(isExpired({}, now), false);
});

test('tamperToken changes the payload but keeps the signature', () => {
  const original = makeToken({ sub: '2', username: 'bob', role: 'user' });
  const forged = tamperToken(original);
  const [h1, , s1] = original.split('.');
  const [h2, , s2] = forged.split('.');
  assert.equal(h2, h1);
  assert.equal(s2, s1);
  assert.notEqual(forged, original);
  assert.equal(decodeJwt(forged).payload.role, 'admin');
});
