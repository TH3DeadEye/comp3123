import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loggedOut, selectDecodedToken, tokenExpired } from '../store/authSlice.js';
import { isExpired } from '../jwt.js';
import TokenInspector from './TokenInspector.jsx';
import ApiTester from './ApiTester.jsx';

export default function Dashboard() {
  const dispatch = useDispatch();
  const decoded = useSelector(selectDecodedToken);
  const claims = decoded?.payload;

  // A clock that ticks twice a second, shared with the token countdown.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  // When the exp claim passes, drop the token instead of waiting for a 401.
  useEffect(() => {
    if (claims && isExpired(claims, now)) dispatch(tokenExpired());
  }, [claims, now, dispatch]);

  if (!claims) return null;

  return (
    <>
      <section className="card">
        <div className="row">
          <div>
            <h2>
              Hello, {claims.username} <span className={`badge role-${claims.role}`}>{claims.role}</span>
            </h2>
            <p className="muted">These details come from the token&apos;s payload, not from a server session.</p>
          </div>
          <button type="button" className="secondary" onClick={() => dispatch(loggedOut())}>
            Log out
          </button>
        </div>
      </section>

      <TokenInspector decoded={decoded} now={now} />
      <ApiTester />
    </>
  );
}
