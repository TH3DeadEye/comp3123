import test from 'node:test';
import assert from 'node:assert/strict';
import reducer, { login, callApi, loggedOut, tokenExpired } from '../src/store/authSlice.js';

const init = () => reducer(undefined, { type: '@@INIT' });
const loggedIn = () => reducer(init(), login.fulfilled('tok.en.123', 'req1', {}));

test('initial state is signed out', () => {
  assert.deepEqual(init(), { token: null, status: 'idle', error: null, notice: null, lastCall: null });
});

test('login.pending marks the request as loading and clears old messages', () => {
  const failed = reducer(init(), login.rejected(null, 'r', {}, 'Wrong username or password.'));
  const state = reducer(failed, login.pending('r2', {}));
  assert.equal(state.status, 'loading');
  assert.equal(state.error, null);
});

test('login.fulfilled stores the token', () => {
  const state = loggedIn();
  assert.equal(state.token, 'tok.en.123');
  assert.equal(state.status, 'idle');
});

test('login.rejected stores the server message and no token', () => {
  const state = reducer(init(), login.rejected(null, 'r', {}, 'Wrong username or password.'));
  assert.equal(state.error, 'Wrong username or password.');
  assert.equal(state.token, null);
});

test('loggedOut clears the token and leaves a notice', () => {
  const state = reducer(loggedIn(), loggedOut());
  assert.equal(state.token, null);
  assert.equal(state.notice, 'You logged out.');
});

test('tokenExpired clears the token and explains why', () => {
  const state = reducer(loggedIn(), tokenExpired());
  assert.equal(state.token, null);
  assert.match(state.notice, /expired/);
});

test('callApi.fulfilled keeps the last response for the UI', () => {
  const result = { path: '/api/me', mode: 'normal', status: 200, body: { ok: true } };
  const state = reducer(loggedIn(), callApi.fulfilled(result, 'r', { path: '/api/me' }));
  assert.deepEqual(state.lastCall, result);
});

test('reducers are pure: the previous state object is never mutated', () => {
  const before = loggedIn();
  const snapshot = JSON.stringify(before);
  reducer(before, loggedOut());
  assert.equal(JSON.stringify(before), snapshot);
});
