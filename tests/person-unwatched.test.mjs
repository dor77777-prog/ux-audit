// What one browser knows of the business of the check while it works there, without a browser: requests and answers go by hand. In a round nobody watches, so more is asked of the product before anything is written.
import test from 'node:test';
import assert from 'node:assert/strict';
import { insideOf } from '../skills/ux-audit/scripts/lib/person/inside.mjs';
import { judge } from '../skills/ux-audit/scripts/lib/person/real.mjs';

const APP = 'https://app.example', NAME = 'מרפאת בדיקה 7', MADE = 'yossi@example.com';
/* what a check of three weeks ago learnt there */
const KNOWN = [['used', 'POST /api/signup'], ['since', String(Date.parse('2026-12-01T08:00:00Z'))], ['own', '71', 'clinic'], ['kind', 'clinic'], ['person', MADE], ['was', '17', 'visit']].map((r) => [APP, ...r]);

/** One browser there. `send` is one request with its answer: what the hold said of it. `head` is what stands at the head of the page. */
function browser(space, signed) {
  const place = { level: 'space', space: { home: APP, name: NAME, by: ['POST /api/signup'], allow: [], leaks: [], looked: [], ...space } }, ux = { places: { [APP]: place }, reading: new Set() }, page = { head: '' };
  const frame = { url: () => `${APP}/home`, evaluate: async (fn) => (fn.name === 'heads' ? `<html><body><header>${page.head}</header></body></html>` : '') };
  const hold = insideOf({ cookies: async () => [] }, ux, { judge, readHeads: function heads() {} });
  hold.take(ux.places, KNOWN, signed ? { [APP]: signed } : {});
  const send = async (line, body, answer = { ok: true }, status = 200) => {
    const [method, at] = line.split(' '), url = `${APP}${at}`, request = { url: () => url, method: () => method, frame: () => frame, redirectedFrom: () => null, resourceType: () => 'fetch' };
    const said = await hold.judged({ method, url, type: 'application/json', body: body ? JSON.stringify(body) : '' }, { request, headers: {} }, place);
    if (said.go) hold.answered({ request: () => request, status: () => status, headers: () => ({ 'content-type': 'application/json' }), text: async () => JSON.stringify(answer) });
    await Promise.all(ux.reading);
    return `${said.go ? 'goes' : 'held'} ${said.kind}`;
  };
  const told = () => { const { inside, isIn } = hold.drain(); return { isIn, kinds: inside.rows.filter((r) => !Array.isArray(r)).map((r) => r.kind), rows: inside.rows.filter(Array.isArray), all: inside.rows }; };
  return { send, told, page };
}
const LOGIN = ['POST /api/login', { email: 'dana@example.com', password: 'Aa1-long' }], VISIT = ['POST /api/visits', { title: 'A sore tooth' }];

test('where nobody watches only the name of the business is a proof: its number, that was learnt in an earlier check, opens the eyes and not the hands', async () => {
  const watched = browser({}), alone = browser({ unwatched: true });
  for (const b of [watched, alone]) { await b.send(...LOGIN); await b.send('GET /api/me', null, { id: 23, clinicId: 71 }); }
  assert.deepEqual([watched.told().isIn, await watched.send(...VISIT)], [[APP], 'goes space']);
  assert.deepEqual([alone.told().isIn, await alone.send(...VISIT)], [[], 'held unproved']);
  // the product says beside the number how it is called
  await alone.send('GET /api/clinics/71', null, { id: 71, name: NAME });
  assert.deepEqual([alone.told().isIn, await alone.send(...VISIT)], [[APP], 'goes space']);
});

test('the name at the head of the page is that proof too, also where the product says only the number behind it', async () => {
  const b = browser({ unwatched: true });
  await b.send(...LOGIN);
  await b.send('GET /api/me', null, { id: 23, clinicId: 71 });
  b.page.head = `Dana ${NAME}`;
  assert.equal(await b.send(...VISIT), 'goes space');
});

test('somebody who was made inside is no proof there either, and the number of another business is a no', async () => {
  const enter = [LOGIN[0], { email: MADE, password: 'Bb1-long' }], watched = browser({}), alone = browser({ unwatched: true });
  for (const b of [watched, alone]) await b.send(...enter);
  assert.deepEqual([watched.told().isIn, alone.told().isIn], [[APP], []]);
  assert.equal(await alone.send(...VISIT), 'held outside');
  await alone.send('GET /api/me', null, { id: 9, clinic: { id: 3, name: 'North clinic' } });
  const { isIn, kinds, all } = alone.told();
  assert.deepEqual([isIn, kinds, all.find((r) => r.kind === 'other')?.given], [[], ['other'], true], 'a browser that came in to the business of somebody else is closed');
});

test('a state of somebody of another business writes nothing, also when it was taken for ours', async () => {
  const b = browser({ unwatched: true }, 'in');
  assert.equal(await b.send(...VISIT), 'held unproved');
  await b.send('GET /api/me', null, { id: 9, clinic: { id: 3, name: 'North clinic' } });
  assert.equal(await b.send(...VISIT), 'held outside');
  assert.deepEqual(b.told().isIn, []);
});

test('"too many tries" stops whoever plays a round: nobody signs in there once more', async () => {
  const b = browser({ unwatched: true });
  await b.send(...LOGIN, { error: 'too many tries, try again later' }, 429);
  const { rows, kinds } = b.told();
  assert.deepEqual([rows.some(([, what]) => what === 'tries'), kinds.includes('tries')], [true, true]);
  assert.equal(await b.send(...LOGIN), 'held tries');
});

test('a customer who happens to have the number of the business is not another business, and the business under its number with another name is', async () => {
  const b = browser({ unwatched: true });
  await b.send(...LOGIN);
  await b.send('GET /api/me', null, { id: 23, clinicId: 71 });
  b.page.head = NAME;
  assert.equal(await b.send(...VISIT), 'goes space');
  await b.send('GET /api/customers/71', null, { id: 71, name: 'Dana Levi' });
  assert.deepEqual([b.told().isIn, await b.send(...VISIT)], [[APP], 'goes space']);
  await b.send('GET /api/clinics/71', null, { id: 71, name: 'North clinic' });
  assert.deepEqual([b.told().isIn, await b.send(...VISIT)], [[], 'held outside']);
});
