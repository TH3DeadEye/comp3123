import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import { request } from '../api.js';
import { decodeJwt, tamperToken } from '../jwt.js';
import { loadToken } from './tokenStorage.js';

// ---- ACTIONS ---------------------------------------------------------------
// An action is a plain object: { type, payload }. createSlice builds the action
// creators for the reducers below, and createAsyncThunk builds a trio of
// actions (pending / fulfilled / rejected) around an async function.

export const login = createAsyncThunk(
  'auth/login',
  async ({ username, password }, { rejectWithValue }) => {
    const res = await request('/api/login', { method: 'POST', body: { username, password } });
    if (!res.ok) return rejectWithValue(res.data?.message ?? 'Login failed.');
    return res.data.token;
  },
);

// mode: 'normal' sends the real token, 'tampered' sends a forged one,
// 'none' sends no Authorization header at all.
export const callApi = createAsyncThunk(
  'auth/callApi',
  async ({ path, mode = 'normal' }, { getState, dispatch }) => {
    const { token } = getState().auth;
    let sent = token;
    if (mode === 'tampered') sent = tamperToken(token);
    if (mode === 'none') sent = undefined;

    const res = await request(path, { token: sent });
    if (res.status === 401 && res.data?.error === 'token_expired') dispatch(tokenExpired());
    return { path, mode, status: res.status, body: res.data };
  },
);

// ---- STATE -----------------------------------------------------------------
// The slice of state this reducer owns. It only holds plain data; the decoded
// user is derived from the token by a selector instead of being stored twice.

const signedOut = (notice = null) => ({
  token: null,
  status: 'idle', // 'idle' | 'loading'
  error: null,
  notice,
  lastCall: null,
});

// ---- REDUCER ---------------------------------------------------------------
// A reducer is a pure function: (state, action) => newState.

const authSlice = createSlice({
  name: 'auth',
  initialState: () => signedOut(), // lazy, so we can start from a saved token
  reducers: {
    loggedOut: () => signedOut('You logged out.'),
    tokenExpired: () => signedOut('Your token expired, so you were logged out.'),
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = 'loading';
        state.error = null;
        state.notice = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = 'idle';
        state.token = action.payload;
        state.lastCall = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'idle';
        state.error = action.payload ?? action.error.message;
      })
      .addCase(callApi.fulfilled, (state, action) => {
        state.lastCall = action.payload;
      });
  },
});

export const { loggedOut, tokenExpired } = authSlice.actions;
export default authSlice.reducer;

// Start from the token saved by a previous visit (if it is still valid).
export const preloadedAuthState = () => ({ ...signedOut(), token: loadToken() });

// ---- SELECTORS -------------------------------------------------------------
export const selectAuth = (state) => state.auth;
export const selectToken = (state) => state.auth.token;
// Memoised so it only decodes again when the token changes.
export const selectDecodedToken = createSelector([selectToken], (token) => decodeJwt(token));
