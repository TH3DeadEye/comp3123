import { decodeJwt, isExpired } from '../jwt.js';

const KEY = 'redux-jwt-demo.token';

const hasStorage = () => typeof localStorage !== 'undefined';

// Used once, when the store is created, so a page refresh keeps you logged in.
export function loadToken() {
  if (!hasStorage()) return null;
  const token = localStorage.getItem(KEY);
  const decoded = decodeJwt(token);
  if (!decoded || isExpired(decoded.payload)) {
    localStorage.removeItem(KEY);
    return null;
  }
  return token;
}

export function saveToken(token) {
  if (!hasStorage()) return;
  if (token) {
    if (localStorage.getItem(KEY) !== token) localStorage.setItem(KEY, token);
  } else {
    localStorage.removeItem(KEY);
  }
}
