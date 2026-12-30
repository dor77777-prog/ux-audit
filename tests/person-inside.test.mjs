// What one browser of the check learns inside its own business, in whatever form a product carries it to the page. With no browser: requests and answers that are made here.
// A number that the page made up for something new may go out. One that came from the product and was not understood may not: it can be anybody's.
import test from 'node:test';
import assert from 'node:assert/strict';

const { judge } = await import('../skills/ux-audit/scripts/lib/person/real.mjs'), { insideOf, readHeads } = await import('../skills/ux-audit/scripts/lib/person/inside.mjs');
/* as `setup` gets them: texts, with nothing around them */
const alone = (f) => Function(`return (${f})`)();
const J = JSON.stringify, HOME = 'https://app.example', NAME = 'Test studio 7';
const FRESH = '0b9d7c11-52f4-4a57-9c1e-5d1f3b7a6e21';
const IDS = { uuid: '7b3e9c1a-4f2d-4a8b-9c3e-1d2f3a4b5c6d', mongo: '65a1f0c2e4b0a1b2c3d4e5f6', ulid: '01HZX3K9V7Q2M4N6P8R0S2T4V6', cuid: 'clx3k9v7q2m4n6p8r0s2t4v6x', nanoid: 'V1StGXR8_Z5jdHi6B-myT' };

/** One browser that is in the business of the check: `asks` sends, and gives back what was said of it; `gets` lets an answer come. */
async function browser(known = []) {
  const place = { level: 'space', ours: [], space: { home: HOME, name: NAME, by: ['POST /api/signup'], allow: [] } }, ux = { places: { [HOME]: place }, reading: new Set() };
  const inside = alone(insideOf)({ cookies: async () => [] }, ux, { judge: alone(judge), readHeads: alone(readHeads) });
  inside.take(ux.places, [['used', 'POST /api/signup'], ['since', String(Date.now() - 600000)], ['own', '71', 'studio'], ['kind', 'studio'], ...known].map((row) => [HOME, ...row]), { [HOME]: 'in' });
  const asked = async (line, body, kind) => {
    const at = line.indexOf(' '), method = line.slice(0, at), url = `${HOME}${line.slice(at + 1)}`, request = { method: () => method, url: () => url, frame: () => null, redirectedFrom: () => null, resourceType: () => kind };
    const said = await inside.judged({ method, url, type: body === undefined ? '' : 'application/json', body: body === undefined ? '' : J(body) }, { request, headers: {} }, place);
    return { said, request };
  };
  const it = {
    asks: async (line, body) => { const { said } = await asked(line, body, 'fetch'); return `${said.go ? 'goes' : 'held'} ${said.kind}`; },
    gets: async (line, type, raw, { kind = /html/.test(type) ? 'document' : 'fetch', status = 200, body } = {}) => {
      const { said, request } = await asked(line, body, kind);
      assert.ok(said.go, `${line} ${said.kind}`);
      inside.answered({ request: () => request, status: () => status, headers: () => ({ 'content-type': type }), text: async () => raw });
      await Promise.all(ux.reading);
    },
    hears: (raw) => { let say; inside.line({ url: () => `${HOME.replace('http', 'ws')}/live`, send: () => {} }, { onMessage: (f) => { say = f; } }); say(raw); },
  };
  await it.gets('GET /api/me', 'application/json', J({ studio: { id: 71, name: NAME }, user: { id: 9, name: 'Dana Levi' } }));
  return it;
}
const page = (inner) => `<!doctype html><html><head><title>Settings</title></head><body><header>${NAME}</header>${inner}</body></html>`, escaped = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/* every one of these carries the number of a kind of class that all the studios share, or that is of another one */
const FORMS = {
  'a state in a plain script': (id) => ['text/html', page(`<script>window.__STATE__=${J({ kinds: [{ id, name: 'Ballet' }] })};</script>`)],
  'a state that is no JSON': (id) => ['text/html', page(`<script>window.__STATE__={kinds:[{id:"${id}",name:"Ballet",end:undefined}]}</script>`)],
  'a state in a function': (id) => ['text/html', page(`<script>window.__NUXT__=(function(a,b){return {data:[{kinds:[{id:a,name:b}]}]}}("${id}","Ballet"));</script>`)],
  'a state in a text of a script': (id) => ['text/html', page(`<script>window.__STATE__=JSON.parse("${J({ kinds: [{ id, name: 'Ballet' }] }).replace(/"/g, '\\u0022')}")</script>`)],
  'a state with its quotes in per cent': (id) => ['text/html', page(`<script>window.__STATE__=decodeURIComponent("${encodeURIComponent(J([id, 'Ballet']))}")</script>`)],
  'an attribute': (id) => ['text/html', page(`<div id="app" data-page="${escaped(J({ component: 'Settings', props: { kinds: [{ id, name: 'Ballet' }] } }))}"></div>`)],
  'an attribute with no form': (id) => ['text/html', page(`<li x-data="row('${id}')">Ballet</li>`)],
  'a part of a page': (id) => ['text/html', `<li data-key="${id}">Ballet <button>x</button></li>`, { kind: 'fetch' }],
  'rows with no names': (id) => ['application/json', J({ rows: [[id, 'Ballet']] })],
  'a name that says nothing': (id) => ['application/json', J({ rows: [{ k: id, t: 'Ballet' }] })],
  'the key of a map': (id) => ['application/json', J({ names: { [id]: 'Ballet' } })],
  'lines of JSON': (id) => ['application/x-ndjson', `${J({ k: 'a' })}\n${J({ k: id })}\n`],
  'a stream': (id) => ['text/event-stream', `event: row\ndata: ${J([id, 'Ballet'])}\n\n`],
  'plain text': (id) => ['text/plain', `Ballet;${id}\n`],
  'a table of commas': (id) => ['text/csv', `Ballet,${id}\n`],
  'a script that was asked for': (id) => ['text/javascript', `$("#kinds").html("<li onclick=\\"del('${id}')\\">Ballet</li>")`],
  'a script of the page': (id) => ['application/javascript', `window.KINDS=["${id}"]`, { kind: 'script' }],
};

test('a long number that came in any form was not made up by the page: it is held, and what the page does make up goes', async () => {
  for (const [form, make] of Object.entries(FORMS)) for (const [of, id] of Object.entries(IDS)) {
    const it = await browser(), [type, raw, more] = make(id);
    assert.equal(await it.asks('POST /api/classes', { id: FRESH, title: 'Ballet for all' }), 'goes space', `${form}: what the page makes up`);
    await it.gets('GET /settings', type, raw, more);
    for (const [line, body] of [[`DELETE /api/kinds/${id}`], [`PUT /api/kinds/${id}`, { name: 'x' }]]) assert.match(await it.asks(line, body), /^held (unshown|shared|unsure|older|another)$/, `${form}, ${of}: ${line}`);
  }
});

test('and over an open line', async () => {
  for (const frame of [(id) => J({ row: [id] }), (id) => `42${J(['kinds', [[id, 'Ballet']]])}`, (id) => `a${J([J({ k: id })])}`, (id) => `kinds|${id}|Ballet`]) for (const id of Object.values(IDS)) {
    const it = await browser();
    it.hears(frame(id));
    assert.match(await it.asks(`DELETE /api/kinds/${id}`), /^held /, frame(id));
  }
});

test('a page that could not be read, and one with too many numbers to keep: from then on nothing passes for made up', async () => {
  const it = await browser(), many = await browser();
  await it.gets('GET /settings', 'text/html', null);
  assert.equal(await it.asks('POST /api/classes', { id: FRESH, title: 'Ballet for all' }), 'held unshown');
  const hex = (n) => n.toString(16).padStart(12, '0');
  await many.gets('GET /settings', 'text/html', page(`<script>window.X=[${Array.from({ length: 30000 }, (_, n) => `"7b3e9c1a-4f2d-4a8b-9c3e-${hex(n)}"`).join()}]</script>`));
  assert.match(await many.asks(`DELETE /api/kinds/7b3e9c1a-4f2d-4a8b-9c3e-${hex(29999)}`), /^held /);
});

test('the number of a moment, by which some products count: one that came is held, one that the page makes now goes', async () => {
  const it = await browser(), theirs = String(Date.now() - 3600000);
  assert.equal(await it.asks('POST /api/classes', { id: Date.now(), title: 'Ballet for all' }), 'goes space');
  await it.gets('GET /settings', 'text/html', page(`<script>window.__STATE__={kinds:[{id:${theirs}}]}</script>`));
  assert.match(await it.asks(`DELETE /api/kinds/${theirs}`), /^held /);
});

/* THE SAME FORMS CARRY WHAT IS OURS, and the work on it goes */
const ours = (id) => ({ lessons: [{ id, title: 'Ballet for all', studioId: 71, status: 'open' }] });
const CARRIED = {
  'a state in a plain script': (id) => ['text/html', page(`<script>window.__STATE__=${J(ours(id))};</script>`)],
  'a state with what is not said': (id) => ['text/html', page(`<script>window.__STATE__={"user":undefined,"lessons":${J(ours(id).lessons)}}</script>`)],
  'a state in a text of a script': (id) => ['text/html', page(`<script>window.__STATE__=JSON.parse(${J(J(ours(id)))})</script>`)],
  'an attribute': (id) => ['text/html', page(`<div id="app" data-page="${escaped(J({ component: 'Lessons', props: ours(id) }))}"></div>`)],
  /* these two write every value once, and in its place its number in the list */
  'the list of Nuxt': (id) => ['text/html', page(`<script type="application/json" id="__NUXT_DATA__" data-ssr="true">${J([['ShallowReactive', 1], { data: 2 }, ['ShallowReactive', 3], { lessons: 4 }, [5], { id: 6, title: 7, studioId: 8, status: 9 }, id, 'Ballet for all', 71, 'open'])}</script>`)],
  'the list of SvelteKit': (id) => ['application/json', J({ type: 'data', nodes: [null, { type: 'data', data: [{ lessons: 1 }, [2], { id: 3, title: 4, studioId: 5, status: 6 }, id, 'Ballet for all', 71, 'open'], uses: {} }] })],
};
test('what is ours is known in each of these forms, by a long number and by a small one, and may be worked on', async () => {
  for (const [form, make] of Object.entries(CARRIED)) for (const id of [IDS.uuid, 512]) {
    const it = await browser(), [type, raw] = make(id);
    assert.equal(await it.asks('PATCH /api/lessons/512', { status: 'done' }), 'held unshown');
    await it.gets(/Svelte/.test(form) ? 'GET /lessons/__data.json' : 'GET /lessons', type, raw);
    assert.equal(await it.asks(`PATCH /api/lessons/${id}`, { status: 'done' }), 'goes space', `${form}: ${id}`);
    /* the place of a value in the list is the number of nothing */
    for (const n of [3, 4, 5, 6, 7]) assert.equal(await it.asks(`PATCH /api/lessons/${n}`, { status: 'done' }), 'held unshown', `${form}: ${n}`);
  }
});

test('and what is of another business there is held, and told', async () => {
  for (const [form, make] of Object.entries(CARRIED)) {
    const it = await browser(), [type, raw] = make(512);
    await it.gets(/Svelte/.test(form) ? 'GET /lessons/__data.json' : 'GET /lessons', type, raw.replace(/71/g, '3'));
    assert.match(await it.asks('PATCH /api/lessons/512', { status: 'done' }), /^held (another|leak|stopped|older|unshown)/, form);
  }
});
