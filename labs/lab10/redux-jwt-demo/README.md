# Redux + JWT demo

Lab 10 research exercise. You log in, an Express server hands back a JWT, and Redux keeps track of what happened. The page shows the token, the store's state, and every action as it's dispatched.

## Run it

Needs Node 20.19 or newer. Two terminals:

```bash
cd server && npm install && npm start    # API on http://localhost:4000
cd client && npm install && npm run dev  # app on http://localhost:5173
```

Log in as `alice` / `alice123` (admin) or `bob` / `bob123` (user). `npm test` runs the tests in either folder.

## Redux

The store holds the state. Components don't edit it. They dispatch an action, and a reducer returns the next state.

| Concept | Where it is |
|---|---|
| State | `signedOut()` in `client/src/store/authSlice.js`: `{ token, status, error, notice, lastCall }` |
| Store | `configureStore` in `client/src/store/index.js` |
| Reducer | `createSlice` in `authSlice.js` |
| Action | `loggedOut`, `tokenExpired`, and the `login` and `callApi` thunks, which produce actions like `auth/login/pending` |
| Dispatch | `dispatch(login(...))` in `LoginForm.jsx` |
| Subscribe | `store.subscribe` in `store/index.js` saves the token to localStorage. `useSelector` uses the same mechanism. |

A login goes like this: the form dispatches `login`, the reducer sets `status: 'loading'`, the thunk calls `POST /api/login`, then `auth/login/fulfilled` arrives with the token and the reducer stores it. `App` sees a token and shows the dashboard instead of the form.

## JWT

A JWT is three base64url parts joined by dots: a header, a payload with claims (`sub`, `role`, `exp`), and a signature. The server signs it with a secret (HS256) and checks the signature and expiry on every protected request, so it never has to store a session.

The payload is encoded, not encrypted. The browser decodes it to show the username and the countdown, but it can't change a claim without breaking the signature.

| Route | Needs |
|---|---|
| `POST /api/login` | nothing |
| `GET /api/me` | any valid token |
| `GET /api/admin` | a token with `role: admin` |

The buttons on the dashboard try the interesting cases. Bob calling `/api/admin` gets a 403, because his token is valid but his role is wrong. A tampered token gets `401 invalid signature`. Tokens last 60 seconds, then the app dispatches `auth/tokenExpired` and logs out.

I kept the token in localStorage because it's easy to inspect, not because it's the safest place. Any script on the page can read it, and an httpOnly cookie would be better in a real app. The users are hard-coded and the default secret is public, so this is a demo only.

## Screenshots

Login page, empty store:
![Login page](screenshots/01-login-page.png)

Wrong password, `auth/login/rejected` puts the message in state:
![Wrong password](screenshots/02-wrong-password.png)

Logged in as alice, with the token, state and actions:
![Logged in](screenshots/03-logged-in-as-alice.png)

Alice's token has `role: admin`, so `/api/admin` returns 200:
![Admin allowed](screenshots/04-admin-route-allowed.png)

Bob's token has `role: user`, so the same route returns 403:
![Forbidden](screenshots/05-admin-route-forbidden-for-bob.png)

Payload edited, signature kept, so the server rejects it:
![Tampered token](screenshots/06-tampered-token-rejected.png)

After 60 seconds the token expires and the app logs out:
![Expired token](screenshots/07-token-expired-auto-logout.png)

Sources: [redux.js.org](https://redux.js.org/tutorials/index), [Redux Toolkit](https://redux-toolkit.js.org), [RFC 7519](https://datatracker.ietf.org/doc/html/rfc7519).
