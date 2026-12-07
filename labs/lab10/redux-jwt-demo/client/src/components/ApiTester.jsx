import { useDispatch, useSelector } from 'react-redux';
import { callApi, selectAuth } from '../store/authSlice.js';

const CALLS = [
  { label: 'GET /api/me', path: '/api/me', mode: 'normal', hint: 'Any valid token works.' },
  { label: 'GET /api/admin', path: '/api/admin', mode: 'normal', hint: 'Needs role "admin". Try it as bob.' },
  { label: 'GET /api/me with a tampered token', path: '/api/me', mode: 'tampered', hint: 'Payload edited, signature kept.' },
  { label: 'GET /api/me with no token', path: '/api/me', mode: 'none', hint: 'No Authorization header.' },
];

export default function ApiTester() {
  const dispatch = useDispatch();
  const { lastCall } = useSelector(selectAuth);

  return (
    <section className="card">
      <h2>Call the protected API</h2>
      <p className="muted">Each button sends the token as <code>Authorization: Bearer …</code> and shows what the server decides.</p>

      <div className="buttons">
        {CALLS.map((call) => (
          <button
            key={call.label}
            type="button"
            className="secondary"
            title={call.hint}
            onClick={() => dispatch(callApi({ path: call.path, mode: call.mode }))}
          >
            {call.label}
          </button>
        ))}
      </div>

      {lastCall && (
        <div className="result">
          <p>
            <code>{lastCall.path}</code> ({lastCall.mode}) →{' '}
            <span className={`badge ${lastCall.status >= 200 && lastCall.status < 300 ? 'ok' : 'bad'}`}>
              {lastCall.status || 'network error'}
            </span>
          </p>
          <pre>{JSON.stringify(lastCall.body, null, 2)}</pre>
        </div>
      )}
    </section>
  );
}
