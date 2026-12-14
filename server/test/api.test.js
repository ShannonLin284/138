// End-to-end tests for the API. Run with: npm test
// Each test file gets a fresh in-memory database and a real HTTP server.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../app.js';
import { openDatabase } from '../db/database.js';

let server;
let baseUrl;

before(async () => {
  const db = openDatabase(':memory:');
  const { app } = createApp({ db, config: { isProduction: false, sessionDays: 30, publicDir: 'public' } });
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(() => server.close());

/** A tiny browser stand-in that remembers its session cookie. */
function makeClient() {
  let cookie = '';
  return async function call(method, path, body) {
    const res = await fetch(baseUrl + path, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const json = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
    return { status: res.status, json, setCookie };
  };
}

const newPlayer = { username: 'brie_lover', password: 'goudaluck138', displayName: 'Brie Lover', avatar: 'fish' };

describe('accounts', () => {
  test('a guest has no user', async () => {
    const call = makeClient();
    const { status, json } = await call('GET', '/auth/session');
    assert.equal(status, 200);
    assert.equal(json.user, null);
  });

  test('sign up logs you in with an http-only cookie', async () => {
    const call = makeClient();
    const signup = await call('POST', '/auth/signup', newPlayer);
    assert.equal(signup.status, 201);
    assert.equal(signup.json.user.username, 'brie_lover');
    assert.equal(signup.json.user.avatar, 'fish');
    assert.equal(signup.json.user.password_hash, undefined);
    assert.match(signup.setCookie, /HttpOnly/i);

    const me = await call('GET', '/me');
    assert.equal(me.json.user.displayName, 'Brie Lover');
  });

  test('usernames are unique, ignoring capitals', async () => {
    const call = makeClient();
    const again = await call('POST', '/auth/signup', { ...newPlayer, username: 'BRIE_LOVER' });
    assert.equal(again.status, 409);
    assert.equal(again.json.error.code, 'username_taken');
  });

  test('bad sign-up input gets a friendly 400', async () => {
    const call = makeClient();
    const short = await call('POST', '/auth/signup', { ...newPlayer, username: 'cheddar', password: 'short' });
    assert.equal(short.status, 400);
    assert.equal(short.json.error.code, 'invalid_password');
    const weird = await call('POST', '/auth/signup', { ...newPlayer, username: 'no spaces!' });
    assert.equal(weird.json.error.code, 'invalid_username');
    const avatar = await call('POST', '/auth/signup', { ...newPlayer, username: 'cheddar', avatar: 'dragon' });
    assert.equal(avatar.json.error.code, 'invalid_avatar');
  });

  test('log in, wrong password, log out', async () => {
    const call = makeClient();
    const wrong = await call('POST', '/auth/login', { username: 'brie_lover', password: 'nope-nope-nope' });
    assert.equal(wrong.status, 401);
    const unknown = await call('POST', '/auth/login', { username: 'nobody_here', password: 'whatever123' });
    assert.equal(unknown.status, 401);

    const ok = await call('POST', '/auth/login', { username: 'Brie_Lover', password: newPlayer.password });
    assert.equal(ok.status, 200);
    assert.equal((await call('GET', '/me')).status, 200);

    assert.equal((await call('POST', '/auth/logout')).status, 204);
    assert.equal((await call('GET', '/me')).status, 401);
  });

  test('edit your profile', async () => {
    const call = makeClient();
    await call('POST', '/auth/login', { username: 'brie_lover', password: newPlayer.password });
    const edited = await call('PATCH', '/me', { displayName: '  Big   Cheese ', avatar: 'pick' });
    assert.equal(edited.json.user.displayName, 'Big Cheese');
    assert.equal(edited.json.user.avatar, 'pick');
    const bad = await call('PATCH', '/me', { displayName: '' });
    assert.equal(bad.status, 400);
  });
});

describe('saved progress', () => {
  test('guests cannot save to the server', async () => {
    const call = makeClient();
    const res = await call('PUT', '/games/whey-off/saves/day-20261214', { data: { log: [] } });
    assert.equal(res.status, 401);
  });

  test('save, read back, overwrite, list and delete', async () => {
    const call = makeClient();
    await call('POST', '/auth/signup', { ...newPlayer, username: 'swiss_miss' });

    const first = await call('PUT', '/games/whey-off/saves/day-20261214', { data: { log: [{ s: 80, p: 80 }], done: false } });
    assert.equal(first.status, 200);
    assert.deepEqual(first.json.save.data.log, [{ s: 80, p: 80 }]);

    await call('PUT', '/games/whey-off/saves/day-20261214', { data: { log: [1, 2, 3, 4, 5], done: true } });
    await call('PUT', '/games/whey-off/saves/day-20261215', { data: { log: [], done: false } });

    const one = await call('GET', '/games/whey-off/saves/day-20261214');
    assert.equal(one.json.save.data.done, true);

    const all = await call('GET', '/games/whey-off/saves');
    assert.deepEqual(all.json.saves.map((s) => s.slot), ['day-20261214', 'day-20261215']);

    assert.equal((await call('DELETE', '/games/whey-off/saves/day-20261215')).status, 204);
    assert.equal((await call('GET', '/games/whey-off/saves/day-20261215')).status, 404);
  });

  test('players only ever see their own saves', async () => {
    const swiss = makeClient();
    await swiss('POST', '/auth/login', { username: 'swiss_miss', password: newPlayer.password });
    const brie = makeClient();
    await brie('POST', '/auth/login', { username: 'brie_lover', password: newPlayer.password });

    const brieSaves = await brie('GET', '/games/whey-off/saves');
    assert.deepEqual(brieSaves.json.saves, []);
    const swissSaves = await swiss('GET', '/games/whey-off/saves');
    assert.equal(swissSaves.json.saves.length, 1);
  });

  test('save data and names are checked', async () => {
    const call = makeClient();
    await call('POST', '/auth/login', { username: 'swiss_miss', password: newPlayer.password });
    assert.equal((await call('PUT', '/games/whey-off/saves/day-1', { data: [1, 2] })).status, 400);
    assert.equal((await call('PUT', '/games/whey-off/saves/day-1', { data: 'hi' })).status, 400);
    assert.equal((await call('PUT', '/games/Whey%20Off/saves/day-1', { data: {} })).status, 400);
    assert.equal((await call('PUT', '/games/whey-off/saves/..%2Fx', { data: {} })).status, 400);
    const huge = { blob: 'x'.repeat(20 * 1024) };
    assert.equal((await call('PUT', '/games/whey-off/saves/day-1', { data: huge })).status, 400);
  });

  test('unknown API routes answer with JSON', async () => {
    const call = makeClient();
    const res = await call('GET', '/nope');
    assert.equal(res.status, 404);
    assert.equal(res.json.error.code, 'not_found');
  });
});
