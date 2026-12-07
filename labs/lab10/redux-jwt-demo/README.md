# Redux + JWT demo

COMP3123 Lab 10, self-directed research and innovation exercise.

A small full-stack app that shows how **Redux** manages front-end state and how **JSON Web Tokens (JWT)** protect an API. You log in, the server hands back a signed token, and the page lets you inspect the token, call protected routes, and watch every Redux action as it is dispatched.

- **Client:** React 19, Redux Toolkit, React Redux, Vite
- **Server:** Node, Express 5, `jsonwebtoken`
- **Tests:** `node:test` for the reducer, the JWT helpers and the API (21 tests)

## Screenshots

| | |
|---|---|
| **Login page** (empty store, no actions yet)<br>![Login page](screenshots/01-login-page.png) | **Wrong password**: `auth/login/rejected` updates `error` in state<br>![Wrong password](screenshots/02-wrong-password.png) |
| **Logged in as alice**: token, decoded claims, state and actions<br>![Logged in](screenshots/03-logged-in-as-alice.png) | **Admin route allowed**: alice's token has `role: admin`, so `/api/admin` returns 200<br>![Admin allowed](screenshots/04-admin-route-allowed.png) |
| **Admin route forbidden**: bob's token has `role: user`, so the server returns 403<br>![Forbidden](screenshots/05-admin-route-forbidden-for-bob.png) | **Tampered token**: payload edited, signature kept, so the server says `invalid signature`<br>![Tampered](screenshots/06-tampered-token-rejected.png) |
| **Token expired**: the `exp` claim passed, so `auth/tokenExpired` logs the user out<br>![Expired](screenshots/07-token-expired-auto-logout.png) | |

## Running it

You need Node 20.19 or newer (Vite 8 requires it). Use two terminals.

```bash
# Terminal 1: API on http://localhost:4000
cd server
npm install
npm start

# Terminal 2: React app on http://localhost:5173
cd client
npm install
npm run dev
```

Open http://localhost:5173 and log in with one of the demo accounts:

| Username | Password   | Role    |
|----------|------------|---------|
| `alice`  | `alice123` | `admin` |
| `bob`    | `bob123`   | `user`  |

Vite proxies `/api` to the Express server, so the browser only talks to one origin and CORS is not needed.

Optional environment variables for the server:

| Variable            | Default                                  | Meaning                              |
|---------------------|------------------------------------------|--------------------------------------|
| `PORT`              | `4000`                                   | Port the API listens on              |
| `JWT_SECRET`        | `demo-secret-do-not-use-in-production`   | Key used to sign and verify tokens   |
| `TOKEN_TTL_SECONDS` | `60`                                     | Token lifetime (short, to show expiry) |

Run the tests with `npm test` inside `server/` and inside `client/`.

---

## Part 1: Redux

Redux keeps the application's state in one place and only lets it change in one predictable way. Components never edit state directly. They describe what happened, and a pure function works out the new state.

```
 component ──dispatch(action)──▶ store ──(state, action)──▶ reducer
     ▲                             │                           │
     │                             ◀────────── new state ──────┘
     └──── useSelector / subscribe notifies listeners ◀────────┘
```

### The six concepts and where they live in this app

| # | Concept | What it is | In this project |
|---|---------|-----------|-----------------|
| 0 | **State** | The single object holding all app data. It is plain, serialisable data. | `signedOut()` in [`authSlice.js`](client/src/store/authSlice.js) defines the shape: `{ token, status, error, notice, lastCall }`. The **Redux state** panel shows the live value. |
| 1 | **Store** | The object that holds the state, runs actions through the reducer, and notifies subscribers. Exposes `getState`, `dispatch` and `subscribe`. | `configureStore(...)` in [`store/index.js`](client/src/store/index.js). `<Provider store={store}>` in [`main.jsx`](client/src/main.jsx) makes it available to components. |
| 2 | **Reducer** | A pure function `(state, action) => newState`. No side effects, no mutation of the old state. | `createSlice({ reducers, extraReducers })` in `authSlice.js`. Redux Toolkit uses Immer, so `state.token = ...` is written as a mutation but produces a new object. |
| 3 | **Action** | A plain object `{ type, payload }` that says what happened. | `loggedOut` and `tokenExpired` come from the slice. `login` and `callApi` are async thunks that each produce `pending`, `fulfilled` and `rejected` actions, such as `auth/login/fulfilled`. |
| 4 | **Dispatch** | The only way to send an action to the store. | `dispatch(login({ username, password }))` in [`LoginForm.jsx`](client/src/components/LoginForm.jsx), `dispatch(loggedOut())` in [`Dashboard.jsx`](client/src/components/Dashboard.jsx), `dispatch(callApi(...))` in [`ApiTester.jsx`](client/src/components/ApiTester.jsx). |
| 5 | **Subscribe** | Registers a listener that runs after every dispatch. | `store.subscribe(...)` in `store/index.js` saves the token to `localStorage`. React Redux's `useSelector` is built on the same mechanism. [`ActionLog.jsx`](client/src/components/ActionLog.jsx) shows how many times the listener has fired. |

Two extras that are not on the lab list but matter in practice:

- **Selectors** read from state. `selectDecodedToken` is memoised with `createSelector`, so the token is only decoded again when it changes. The user's name and role are derived from the token instead of being stored twice.
- **Middleware** sits between `dispatch` and the reducer. Redux Toolkit adds the thunk middleware, which is what lets `login` run async code. My `actionLogMiddleware` in [`actionLog.js`](client/src/store/actionLog.js) records every action for the **Dispatched actions** panel.

### What happens when you log in

1. You submit the form. `LoginForm` calls `dispatch(login({ username, password }))`.
2. The thunk middleware starts the async function and dispatches `auth/login/pending`. The reducer sets `status: 'loading'`.
3. The thunk calls `POST /api/login`.
4. On success it dispatches `auth/login/fulfilled` with the token as payload. The reducer stores `token`. On failure it dispatches `auth/login/rejected` and the reducer stores `error`.
5. The `store.subscribe` listener writes the token to `localStorage`, so a refresh keeps you logged in.
6. `App` reads the token with `useSelector`. It is now set, so React renders `Dashboard` instead of `LoginForm`.

You can watch steps 2 to 5 happen in the two panels on the right.

---

## Part 2: JWT

A JSON Web Token ([RFC 7519](https://datatracker.ietf.org/doc/html/rfc7519)) is a compact, signed string a server gives to a client after login. The client sends it back on later requests as proof of who it is.

### Structure

A token is three base64url parts separated by dots. The **JWT** card colours them so they are easy to tell apart.

| Part | Contents | This app |
|------|----------|----------|
| **Header** | Token type and signing algorithm | `{ "alg": "HS256", "typ": "JWT" }` |
| **Payload** | The claims: statements about the user and the token | `sub`, `username`, `role`, `iat`, `exp` |
| **Signature** | `HMAC-SHA256(base64url(header) + "." + base64url(payload), secret)` | Created and checked only on the server |

Standard ("registered") claims used here: `sub` (subject, the user id), `iat` (issued at) and `exp` (expiry), all in Unix seconds. `username` and `role` are custom claims.

### Encoded is not encrypted

The payload is only base64url-encoded, so anyone holding the token can read it. The browser decodes it in [`jwt.js`](client/src/jwt.js) to show the user's name and the countdown. What the browser cannot do is change the payload and keep the token valid, because the signature covers the payload and only the server knows the secret. Do not put passwords or other private data in a JWT.

### How the server uses it ([`server/app.js`](server/app.js))

1. `POST /api/login` checks the credentials and calls `jwt.sign({ sub, username, role }, secret, { algorithm: 'HS256', expiresIn })`.
2. The client sends `Authorization: Bearer <token>` on each protected request.
3. The `requireAuth` middleware calls `jwt.verify(token, secret, { algorithms: ['HS256'] })`. This recomputes the signature, compares it, and checks `exp`.
4. If it passes, the claims land on `req.auth`. `requireRole('admin')` then checks `req.auth.role` for authorisation.

The server stores no session, so it is **stateless**: everything it needs is in the token.

### API

| Method | Route         | Auth                  | Responses |
|--------|---------------|-----------------------|-----------|
| POST   | `/api/login`  | none                  | `200 { token }`, `401 invalid_credentials` |
| GET    | `/api/me`     | any valid token       | `200` user and timestamps, `401 missing_token`, `401 token_expired`, `401 invalid_token` |
| GET    | `/api/admin`  | token with `role: admin` | `200`, `403 forbidden`, plus the `401`s above |

### Things the demo lets you try

- **Role check.** Log in as bob and call `/api/admin`. The token is valid, but the role is wrong, so the answer is **403**, not 401. Authentication and authorisation are different checks.
- **Tampering.** *GET /api/me with a tampered token* rewrites the payload to `role: admin` and keeps the old signature. The server answers `401 invalid signature`.
- **No token.** The last button sends no header and gets `401 missing_token`.
- **Expiry.** Tokens last 60 seconds. When `exp` passes, the dashboard dispatches `auth/tokenExpired` and returns to the login page. The server also rejects expired tokens with `token_expired`, which is covered by a test.

### Security notes

- **Pinned algorithm.** `verify` is called with `algorithms: ['HS256']`, which blocks the classic `alg: none` and algorithm-swap attacks. A server test sends an unsigned token to confirm it is rejected.
- **Where to keep the token.** This demo uses `localStorage` because it is simple and easy to inspect. Any script running on the page (XSS) can read it. A more defensive setup stores the token in an `httpOnly`, `Secure`, `SameSite` cookie that JavaScript cannot read, at the cost of needing CSRF protection.
- **Short lifetime.** A JWT cannot be revoked once issued, so a stolen one works until `exp`. Real systems keep access tokens short-lived and add a refresh token, or keep a denylist.
- **Demo shortcuts.** The users are hard-coded with plain-text passwords and the default secret is public. A real app stores salted password hashes (bcrypt or argon2), loads `JWT_SECRET` from the environment, and serves everything over HTTPS.

---

## Project structure

```
redux-jwt-demo/
├── server/
│   ├── app.js              Express app: login, requireAuth, requireRole, routes
│   ├── server.js           Reads env vars and starts the app
│   └── test/api.test.js    8 API tests (login, expiry, tampering, alg none, roles)
├── client/
│   ├── vite.config.js      Dev server and /api proxy
│   ├── src/
│   │   ├── main.jsx        Mounts <Provider store={store}>
│   │   ├── App.jsx         Chooses LoginForm or Dashboard from the token
│   │   ├── jwt.js          Decode, expiry check and tamper helpers
│   │   ├── api.js          fetch wrapper
│   │   ├── store/
│   │   │   ├── index.js        Store, middleware, store.subscribe
│   │   │   ├── authSlice.js    State, reducers, actions, thunks, selectors
│   │   │   ├── actionLog.js    Middleware and observable for the action panel
│   │   │   └── tokenStorage.js localStorage load and save
│   │   └── components/     LoginForm, Dashboard, TokenInspector, ApiTester,
│   │                       StatePanel, ActionLog
│   └── test/               13 tests for the reducer and JWT helpers
└── screenshots/
```

## References

- Redux Fundamentals, "Redux Overview" and "Redux Essentials": https://redux.js.org/tutorials/index
- Redux Toolkit docs (`configureStore`, `createSlice`, `createAsyncThunk`): https://redux-toolkit.js.org
- React Redux hooks (`useSelector`, `useDispatch`): https://react-redux.js.org/api/hooks
- RFC 7519, JSON Web Token: https://datatracker.ietf.org/doc/html/rfc7519
- `jsonwebtoken` package: https://github.com/auth0/node-jsonwebtoken
- OWASP, JSON Web Token for Java Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html
