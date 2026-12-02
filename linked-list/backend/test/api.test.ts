import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, test } from 'node:test';
import './setup.js';

const { create_server } = await import('../src/server.js');
const { db } = await import('../src/database.js');
const { ensure_admin } = await import('../src/users.js');

let base = '';
let cookie = '';
const server = create_server();

before(async () => {
  db.exec('DELETE FROM slides; DELETE FROM decks; DELETE FROM users; DELETE FROM sqlite_sequence;');
  await ensure_admin();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.close();
});

async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, headers: response.headers, json: text ? JSON.parse(text) : null };
}

const slide = (title: string, extra: Record<string, unknown> = {}) => ({
  layout: 'product',
  accent: 'flame',
  title,
  subtitle: '1 kg pack',
  body: 'Boil for 5 minutes.',
  temperature_c: -18,
  shelf_life_days: 270,
  price_php: 289,
  ...extra,
});

describe('auth', () => {
  test('every list route needs a login', async () => {
    assert.equal((await call('GET', '/api/decks')).status, 401);
    assert.equal((await call('GET', '/api/auth/me')).json.user, null);
  });

  test('wrong password is refused and the right one sets a cookie', async () => {
    assert.equal((await call('POST', '/api/auth/login', { email: 'admin@local.com', password: 'nope' })).status, 401);
    const ok = await call('POST', '/api/auth/login', { email: 'ADMIN@local.com', password: 'admin777' });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.user.name, 'John Ruenz');
    assert.equal('password_hash' in ok.json.user, false);
    const set_cookie = ok.headers.get('set-cookie') ?? '';
    assert.match(set_cookie, /HttpOnly/);
    assert.match(set_cookie, /SameSite=Strict/);
    cookie = set_cookie.split(';')[0]!;
    assert.equal((await call('GET', '/api/auth/me')).json.user.email, 'admin@local.com');
  });
});

describe('presentations and slides', () => {
  let deck_id = 0;
  const made: number[] = [];

  test('creates a presentation and validates the title', async () => {
    assert.equal((await call('POST', '/api/decks', { title: '  ' })).status, 400);
    const created = await call('POST', '/api/decks', { title: 'Hotdog', subtitle: 'Franks', category: 'Frozen Meats' });
    assert.equal(created.status, 201);
    deck_id = created.json.deck.id;
    assert.deepEqual(created.json.slides, []);
    assert.equal(created.json.deck.head_id, null);
  });

  test('adds slides at the tail, head, after and index and returns them in list order', async () => {
    const first = await call('POST', `/api/decks/${deck_id}/slides`, slide('B', { placement: { kind: 'tail' } }));
    assert.equal(first.status, 201);
    made.push(first.json.focus_id);
    const head = await call('POST', `/api/decks/${deck_id}/slides`, slide('A', { placement: { kind: 'head' } }));
    made.unshift(head.json.focus_id);
    const after_a = await call('POST', `/api/decks/${deck_id}/slides`, slide('A2', { placement: { kind: 'after', slide_id: made[0] } }));
    made.splice(1, 0, after_a.json.focus_id);
    const at = await call('POST', `/api/decks/${deck_id}/slides`, slide('C', { placement: { kind: 'index', index: 3 } }));
    made.push(at.json.focus_id);
    const loaded = await call('GET', `/api/decks/${deck_id}`);
    assert.deepEqual(loaded.json.slides.map((s: { title: string }) => s.title), ['A', 'A2', 'B', 'C']);
    assert.deepEqual(loaded.json.slides.map((s: { position: number }) => s.position), [0, 1, 2, 3]);
    assert.equal(loaded.json.deck.length, 4);
    assert.equal(loaded.json.deck.head_id, made[0]);
    assert.equal(loaded.json.integrity.ok, true);
    assert.ok(Array.isArray(at.json.trace) && at.json.trace.length > 0);
  });

  test('rejects bad slide input with a clear message', async () => {
    assert.equal((await call('POST', `/api/decks/${deck_id}/slides`, slide('X', { layout: 'poster' }))).status, 400);
    assert.equal((await call('POST', `/api/decks/${deck_id}/slides`, slide('X', { temperature_c: 99 }))).status, 400);
    assert.equal((await call('POST', `/api/decks/${deck_id}/slides`, slide('X', { price_php: 'free' }))).status, 400);
    assert.equal((await call('POST', `/api/decks/${deck_id}/slides`, slide('X', { placement: { kind: 'index', index: 99 } }))).status, 400);
    assert.equal((await call('POST', `/api/decks/${deck_id}/slides`, slide(''))).status, 400);
    assert.equal((await call('GET', `/api/decks/${deck_id}`)).json.deck.length, 4);
  });

  test('refuses a body that is not json', async () => {
    const response = await fetch(`${base}/api/decks`, { method: 'POST', headers: { 'Content-Type': 'text/plain', Cookie: cookie }, body: 'title=x' });
    assert.equal(response.status, 415);
  });

  test('edits a slide without touching the pointers', async () => {
    const before_edit = await call('GET', `/api/decks/${deck_id}`);
    const edited = await call('PATCH', `/api/slides/${made[2]}`, slide('B Edited', { price_php: 305 }));
    assert.equal(edited.status, 200);
    assert.deepEqual(
      edited.json.slides.map((s: { id: number; next_id: number | null }) => [s.id, s.next_id]),
      before_edit.json.slides.map((s: { id: number; next_id: number | null }) => [s.id, s.next_id]),
    );
    assert.equal(edited.json.slides[2].title, 'B Edited');
    assert.equal(edited.json.slides[2].price_php, 305);
  });

  test('moves a slide, reverses the list and deletes slides', async () => {
    const moved = await call('POST', `/api/slides/${made[3]}/move`, { after_id: null });
    assert.deepEqual(moved.json.slides.map((s: { id: number }) => s.id), [made[3], made[0], made[1], made[2]]);
    const reversed = await call('POST', `/api/decks/${deck_id}/reverse`, {});
    assert.deepEqual(reversed.json.slides.map((s: { id: number }) => s.id), [made[2], made[1], made[0], made[3]]);
    const removed = await call('DELETE', `/api/slides/${made[1]}`);
    assert.equal(removed.status, 200);
    assert.deepEqual(removed.json.slides.map((s: { id: number }) => s.id), [made[2], made[0], made[3]]);
    assert.equal(removed.json.deck.length, 3);
    assert.equal(removed.json.integrity.ok, true);
    assert.equal((await call('DELETE', `/api/slides/${made[1]}`)).status, 404);
  });

  test('lists presentations with their size and first slide', async () => {
    const listed = await call('GET', '/api/decks');
    const found = listed.json.decks.find((d: { id: number }) => d.id === deck_id);
    assert.equal(found.length, 3);
    assert.equal(found.head_title, 'B Edited');
  });

  test('renames and deletes a presentation together with its slides', async () => {
    const renamed = await call('PATCH', `/api/decks/${deck_id}`, { title: 'Hotdogs', subtitle: '', category: '' });
    assert.equal(renamed.json.deck.title, 'Hotdogs');
    assert.equal((await call('DELETE', `/api/decks/${deck_id}`)).status, 204);
    assert.equal((await call('GET', `/api/decks/${deck_id}`)).status, 404);
    const rows = db.prepare('SELECT COUNT(*) AS total FROM slides').get() as { total: number };
    assert.equal(rows.total, 0);
    assert.equal((await call('GET', '/api/decks/abc')).status, 400);
  });

  test('logout clears the session', async () => {
    assert.equal((await call('POST', '/api/auth/logout')).status, 204);
    cookie = '';
    assert.equal((await call('GET', '/api/decks')).status, 401);
  });
});
