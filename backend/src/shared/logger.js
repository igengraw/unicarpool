// Structured logging + tiny in-memory metrics (see docs/observability.md).
// One JSON object per line: easy to read by a human and easy to grep/parse later.
// Never pass tokens, passwords or e-mail addresses here; user IDs are fine.
const counters = new Map();
let sink = (line) => console.log(line);

export function log(level, event, fields = {}) {
  counters.set(event, (counters.get(event) ?? 0) + 1);
  sink(JSON.stringify({ time: new Date().toISOString(), level, event, ...fields }));
}

export const metrics = () => Object.fromEntries(counters);

// Test helpers: capture output and reset counters.
export const setLogSink = (fn) => { sink = fn; };
export const resetLogger = () => { counters.clear(); sink = (line) => console.log(line); };
