import { configureStore } from '@reduxjs/toolkit';
import authReducer, { preloadedAuthState } from './authSlice.js';
import { actionLogMiddleware, recordSubscriberCall } from './actionLog.js';
import { saveToken } from './tokenStorage.js';

// ---- STORE -----------------------------------------------------------------
// The store holds the whole state tree, runs actions through the reducer,
// and tells subscribers when the state changed.
export const store = configureStore({
  reducer: { auth: authReducer },
  preloadedState: { auth: preloadedAuthState() },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(actionLogMiddleware),
});

// ---- SUBSCRIBE -------------------------------------------------------------
// store.subscribe(listener) runs the listener after every dispatch. Here it
// keeps localStorage in step with the token. (react-redux's useSelector uses
// this same mechanism to re-render components when their slice changes.)
store.subscribe(() => {
  saveToken(store.getState().auth.token);
  recordSubscriberCall();
});
