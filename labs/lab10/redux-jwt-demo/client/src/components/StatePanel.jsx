import { useSelector } from 'react-redux';

// Shorten the token so the state fits on screen.
const shorten = (key, value) =>
  key === 'token' && typeof value === 'string' ? `${value.slice(0, 14)}…${value.slice(-6)}` : value;

export default function StatePanel() {
  // The whole state tree, i.e. what store.getState() returns.
  const state = useSelector((s) => s);

  return (
    <section className="card">
      <h2>Redux state</h2>
      <p className="muted"><code>store.getState()</code></p>
      <pre>{JSON.stringify(state, shorten, 2)}</pre>
    </section>
  );
}
