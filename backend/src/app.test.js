// Smoke test of the whole HTTP app: it must load (catches broken imports/merges),
// and protected routes must refuse anonymous callers.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';

const { app } = await import('./app.js');
const { setLogSink, resetLogger, metrics } = await import('./shared/logger.js');

let server;
let base;
before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); resetLogger(); });

test('health endpoint answers without authentication', async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('anonymous user cannot reserve a seat, and the attempt is logged and counted', async () => {
  const lines = [];
  setLogSink((l) => lines.push(JSON.parse(l)));

  const res = await fetch(`${base}/api/reservations`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tripId: 'trip-1' }),
  });

  assert.equal(res.status, 401);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].event, 'auth_failed');
  assert.equal(lines[0].reason, 'missing_token');
  assert.ok(metrics().auth_failed >= 1);
});

test('metrics endpoint is not available to anonymous users', async () => {
  const res = await fetch(`${base}/api/metrics`);
  assert.equal(res.status, 401);
});
