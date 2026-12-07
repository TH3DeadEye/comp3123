import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { login, selectAuth } from '../store/authSlice.js';

const DEMO_USERS = [
  { username: 'alice', password: 'alice123', role: 'admin' },
  { username: 'bob', password: 'bob123', role: 'user' },
];

export default function LoginForm() {
  const dispatch = useDispatch();
  const { status, error, notice } = useSelector(selectAuth);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    // Dispatching sends an action to the store. The thunk calls the API and
    // then dispatches auth/login/fulfilled or auth/login/rejected.
    dispatch(login({ username, password }));
  }

  return (
    <section className="card">
      <h2>Log in</h2>
      {notice && <p className="banner info">{notice}</p>}
      {error && <p className="banner error">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        <button type="submit" disabled={status === 'loading'}>
          {status === 'loading' ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <div className="hint">
        <p>Demo accounts (click to fill):</p>
        {DEMO_USERS.map((user) => (
          <button
            key={user.username}
            type="button"
            className="chip"
            onClick={() => {
              setUsername(user.username);
              setPassword(user.password);
            }}
          >
            {user.username} <small>({user.role})</small>
          </button>
        ))}
      </div>
    </section>
  );
}
