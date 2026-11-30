// Repository integration test: real trips repository + real supabase-js client,
// only the network (fetch) is replaced by a fake PostgREST server.
import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_ANON_KEY = 'test-anon-key';
process.env.UNIVERSITY_EMAIL_DOMAIN = 'sdu.edu.kz';

const repo = await import('./repository.js');

const realFetch = globalThis.fetch;
let calls;

function fakeFetch(status, body) {
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: new URL(String(url)), headers: new Headers(init.headers) });
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  };
}

beforeEach(() => { calls = []; });
afterEach(() => { globalThis.fetch = realFetch; });

const RANGE = { from: '2026-01-01T00:00:00Z', to: '2026-12-31T00:00:00Z' };

test('search returns active trips and queries as the signed-in user (RLS applies)', async () => {
  const rows = [{ id: 't1', origin: 'Almaty', destination: 'SDU', seats_available: 2 }];
  fakeFetch(200, rows);

  const result = await repo.search('user-jwt', { origin: 'Almaty', ...RANGE });

  assert.deepEqual(result, rows);
  const { url, headers } = calls[0];
  assert.equal(url.pathname, '/rest/v1/trips');
  assert.equal(url.searchParams.get('status'), 'eq.active');
  assert.equal(url.searchParams.get('seats_available'), 'gt.0');
  assert.equal(headers.get('authorization'), 'Bearer user-jwt');
});

test('edge case: LIKE wildcards in the search text are escaped, not interpreted', async () => {
  fakeFetch(200, []);

  await repo.search('user-jwt', { origin: '100%_off', ...RANGE });

  const filter = calls[0].url.searchParams.get('origin');
  assert.equal(filter, 'ilike.%100\\%\\_off%');
});

test('trip hidden by RLS or missing is reported as 404', async () => {
  fakeFetch(406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: 'The result contains 0 rows' });

  await assert.rejects(repo.findById('user-jwt', 'missing-id'), (e) => {
    assert.equal(e.status, 404);
    return true;
  });
});

test('database failure becomes a generic 500 without leaking internals', async () => {
  fakeFetch(500, { code: 'XX000', message: 'secret internal detail: relation trips_x broken' });
  const realError = console.error;
  console.error = () => {};
  try {
    await assert.rejects(repo.findById('user-jwt', 't1'), (e) => {
      assert.equal(e.status, 500);
      assert.equal(e.message, 'Internal server error');
      assert.ok(!e.message.includes('secret'));
      return true;
    });
  } finally {
    console.error = realError;
  }
});
