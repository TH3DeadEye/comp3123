// A tiny observable log used by the "Dispatched actions" panel.
//
// A middleware sees every action as it is dispatched. It records the action
// here, and React components read the log with useSyncExternalStore, which is
// the same subscribe / getSnapshot contract that store.subscribe() uses.

const MAX_ENTRIES = 40;
const listeners = new Set();
let nextId = 1;
let snapshot = { entries: [], subscriberCalls: 0 };

function publish(patch) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((listener) => listener());
}

// Long strings (like the JWT) are shortened so the log stays readable.
const shorten = (value) =>
  typeof value === 'string' && value.length > 28 ? `${value.slice(0, 12)}…${value.slice(-6)}` : value;

function describePayload(payload) {
  if (payload === undefined) return '';
  const text = JSON.stringify(payload, (_key, value) => shorten(value));
  return text.length > 110 ? `${text.slice(0, 110)}…` : text;
}

// Redux middleware signature: store => next => action
export const actionLogMiddleware = () => (next) => (action) => {
  const result = next(action);
  publish({
    entries: [
      { id: nextId++, time: new Date(), type: action.type, payload: describePayload(action.payload) },
      ...snapshot.entries,
    ].slice(0, MAX_ENTRIES),
  });
  return result;
};

export const recordSubscriberCall = () => publish({ subscriberCalls: snapshot.subscriberCalls + 1 });

export const subscribeToLog = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getLogSnapshot = () => snapshot;
