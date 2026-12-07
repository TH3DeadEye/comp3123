import { useSyncExternalStore } from 'react';
import { getLogSnapshot, subscribeToLog } from '../store/actionLog.js';

export default function ActionLog() {
  const { entries, subscriberCalls } = useSyncExternalStore(subscribeToLog, getLogSnapshot);

  return (
    <section className="card">
      <div className="row">
        <h2>Dispatched actions</h2>
        <span className="badge ok" title="Times the listener passed to store.subscribe() ran">
          store.subscribe fired {subscriberCalls}×
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="muted">Nothing dispatched yet. Log in to see actions arrive.</p>
      ) : (
        <ol className="log">
          {entries.map((entry) => (
            <li key={entry.id}>
              <time>{entry.time.toLocaleTimeString()}</time>
              <code className="type">{entry.type}</code>
              {entry.payload && <code className="payload">{entry.payload}</code>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
