// How far `touched` follows a change, and that nothing is missed in silence: every changed place reaches a part or is named.
import assert from 'node:assert/strict';
import test from 'node:test';
import { made, names, ran } from './touched-bench.mjs';

// ---- every changed place, and not every file
const till = {
  'package.json': { scripts: { start: 'node main.mjs' } },
  'web/index.html': '<script type="module" src="/shell.js"></script>',
  'web/shell.js': "if (location.hash === '#/tables') import('./tables.js');\nif (location.hash === '#/bar') import('./bar.js');\n",
  'web/tables.js': "export const seat = (n) => fetch(`/api/tables/${n}/seat`, { method: 'POST' });\n",
  'web/bar.js': "export const show = () => fetch('/api/drinks');\n",
  'main.mjs': [
    "import http from 'node:http';",
    "// what the night leaves behind",
    "function sweepOld(list) {\n  const old = list.filter((x) => x.age > 30);\n  return old.length;\n}",
    "setInterval(() => sweepOld([]), 60000);",
    "http.createServer((req, res) => {\n  if (match(req.url, '/api/tables/:n/seat')) {\n    return seat(req);\n  }\n  if (req.url === '/api/drinks') {\n    return drinks(res);\n  }\n}).listen(4000);\n",
  ].join('\n\n'),
};
const main = till['main.mjs'];

test('of one file, a place that reached a part does not hide another that reached none', (t) => {
  const b = made(t, till);
  const said = b.change({ 'main.mjs': main.replace('seat(req)', 'seat(req, 1)').replace('> 30', '> 60') });
  assert.deepEqual([names(said), said.unplaced, said.places], [['tables'], [], 2]);
  assert.deepEqual(said.unreached, [{ file: 'main.mjs', from: 5, to: 8, name: 'sweepOld', function: true }]);
  assert.match(b.tool('touched', '--since', 'HEAD'), /\n {2}main\.mjs, lines 5 to 8 \(the function sweepOld\): reached no part\. Read it\n/);
});

test('a file of which nothing reached a part is named as before, and each place of it too', (t) => {
  const b = made(t, till);
  const said = b.change({ 'main.mjs': main.replace('> 30', '> 60').replace('60000', '90000') });
  assert.deepEqual([names(said), said.unplaced], [[], ['main.mjs']]);
  assert.deepEqual(said.unreached.map((p) => [p.from, p.to, p.name ?? null]), [[5, 8, 'sweepOld'], [10, 10, null]]);
  assert.match(b.tool('touched', '--since', 'HEAD'), /main\.mjs, lines 5 to 8 [^]*main\.mjs, line 10: reached no part\. Read it/);
});

test('a comment, a line that brings a file in and an empty line are no places of their own', (t) => {
  const b = made(t, till);
  const said = b.change({ 'main.mjs': main.replace('// what', '// all that').replace("'node:http';", "'node:http';\nimport 'node:fs';\n").replace('seat(req)', 'seat(req, 1)') });
  assert.deepEqual([names(said), said.places, said.unreached], [['tables'], 1, []]);
});

test('what was taken away whole is a place, under the name that it had', (t) => {
  const b = made(t, till);
  const said = b.change({ 'main.mjs': main.replace(/function sweepOld[^]*?\n}\n\n/, '').replace('seat(req)', 'seat(req, 1)') });
  assert.deepEqual([names(said), said.unreached.map((p) => p.name)], [['tables'], ['sweepOld']]);
});

test('a place that is shared by all is said beside the part that another place of the file reached', (t) => {
  const file = "app.get('/one', (q, r) => {\n  r.send(1);\n});\n\napp.get('/two', (q, r) => {\n  r.send(2);\n});\n\napp.listen(3000);\n";
  const b = made(t, { 'package.json': { dependencies: { express: '5' } }, 'server.js': file });
  const said = b.change({ 'server.js': file.replace('send(2)', 'send(3)').replace('3000', '4000') });
  assert.deepEqual([names(said), said.shared, said.unreached], [['two'], [{ file: 'server.js', parts: 2, from: 9, to: 9 }], []]);
  assert.match(b.tool('touched', '--since', 'HEAD'), /server\.js, line 9: shared by 2 parts/);
});

test('a file that is new or was taken away is one place', (t) => {
  const b = made(t, till);
  const said = b.change({ 'jobs/nightly.mjs': 'export const a = () => 1;\n\nexport const b = () => 2;\n' });
  assert.deepEqual([said.places, said.unplaced, said.unreached], [1, ['jobs/nightly.mjs'], [{ file: 'jobs/nightly.mjs', from: 1, to: 3 }]]);
});

test('due names the places that reached no part, also of a file that is a screen or whose other place is felt', (t) => {
  const b = ran(t, till);
  b.files({ 'main.mjs': main.replace('seat(req)', 'seat(req, 1)').replace('> 30', '> 60') });
  const said = JSON.parse(b.tool('due', '--json'));
  assert.deepEqual([said.behind.parts, said.unreached], [['tables'], [{ file: 'main.mjs', from: 5, to: 8, name: 'sweepOld', function: true }]]);
  assert.match(b.tool('due', '--language', 'en'), /1 changed place reached no part of the product, and has to be read:\n {4}main\.mjs, lines 5 to 8 \(sweepOld\)/);
  assert.match(b.tool('due', '--language', 'he'), /מקום אחד שהשתנה לא שויך לאף חלק של המוצר, וצריך לקרוא אותו:\n {4}main\.mjs, שורות 5 עד 8 \(sweepOld\)/);
  b.files({ 'main.mjs': main.replace('seat(req)', 'seat(req, 1)') });
  assert.equal('unreached' in JSON.parse(b.tool('due', '--json')), false);
});

// ---- from a changed function to whoever calls it, to the end
/** A server that asks by hand where it is, with its helpers in the same file, and a client whose screens stand in one script. */
const cafe = {
  'package.json': { scripts: { start: 'node main.js' } },
  'web/index.html': '<main id="root"></main>\n<script src="/cafe.js"></script>\n<script>begin();</script>\n',
  'web/cafe.js': [
    "const root = document.querySelector('#root');",
    "const coin = (n) => {\n  return n + ' ₪';\n};",
    "async function ask(verb, where, data) {\n  const r = await fetch(where, { method: verb, body: data && JSON.stringify(data) });\n  return r.json();\n}",
    "const line = (x) => `<li>${x.name} ${coin(x.price)}</li>`;",
    "const views = {};",
    "views.menu = async () => {\n  const list = await ask('GET', '/api/drinks');\n  root.innerHTML = `<a href=\"#/tables\">to the tables</a>${list.map(line).join('')}`;\n};",
    "views.tables = async (id) => {\n  const t = await ask('GET', '/api/tables/' + id);\n  root.innerHTML = `<p>${t.guests} guests</p><button data-do=\"close\">close</button><button data-do=\"split\">split</button>`;\n  root.onclick = async (e) => { await ask('POST', `/api/tables/${id}/${e.target.dataset.do}`); views.tables(id); };\n};",
    "views.staff = async () => {\n  root.innerHTML = (await ask('GET', '/api/staff')).map((s) => `<p>${s.name}</p><button data-do=\"dismiss\">x</button>`).join('');\n  root.onclick = async (e) => { await ask('POST', `/api/staff/${e.target.id}/${e.target.dataset.do}`); };\n};",
    "views.till = async () => {\n  const day = await ask('GET', '/api/till');\n  root.innerHTML = coin(day.sum);\n};",
    "function begin() {\n  const [, name, id] = location.hash.split('/');\n  (views[name] || views.menu)(id);\n}",
    "window.addEventListener('hashchange', begin);\n// #/menu #/staff\nconst HOME = '#/menu', OTHERS = ['#/staff', '#/till'];\n",
  ].join('\n\n'),
  'main.js': [
    "const http = require('http');",
    "const book = require('./lib/book');",
    "const handlers = [];\nconst handle = (verb, way, fn) => handlers.push({ verb, way: new RegExp(`^${way}$`), fn });",
    "function sumOf(t) {\n  return t.lines.reduce((s, l) => s + l.price, 0);\n}",
    "const shown = (t) => {\n  return { ...t, sum: sumOf(t) };\n};",
    "function mustBeOpen(t) {\n  if (t.closed) throw new Error('This table is closed');\n}",
    "handle('GET', '/api/drinks', () => {\n  return drinks.filter((d) => d.on);\n});",
    "handle('GET', '/api/tables/(\\\\d+)', ({ id }) => {\n  return shown(find(id));\n});",
    "handle('POST', '/api/tables/(\\\\d+)/close', ({ id }) => {\n  mustBeOpen(find(id));\n  return book.close(find(id));\n});",
    "handle('GET', '/api/staff', () => {\n  return staff;\n});",
    "handle('POST', '/api/staff/(\\\\d+)/(dismiss|recall)', ({ id }) => {\n  return book.move(id);\n});",
    "handle('GET', '/api/till', () => {\n  return { sum: tables.reduce((s, t) => s + shown(t).sum, 0) };\n});",
    "http.createServer((req, res) => {\n  const hit = handlers.find((h) => h.verb === req.method && h.way.test(req.url));\n  res.end(JSON.stringify(hit.fn(req)));\n}).listen(4000);\n",
  ].join('\n\n'),
  'lib/book.js': [
    "const stamp = () => new Date().toISOString();",
    "function row(kind, id) {\n  return { kind, id, at: stamp() };\n}",
    "function close(t) {\n  rows.push(row('close', t.id));\n}",
    "function move(id) {\n  people.push(id);\n}",
    "module.exports = { close, move };\n",
  ].join('\n\n'),
};
const of = (said) => names(said).sort();

test('a helper of the server is felt wherever the handlers that use it are asked, also through another helper', (t) => {
  const b = made(t, cafe);
  assert.deepEqual(of(b.swap('main.js', 's + l.price', 's + l.price * l.many')), ['tables', 'till']);
  assert.deepEqual(of(b.swap('main.js', 'This table is closed', 'This table was closed already')), ['tables']);
});

test('what a screen asks with a word that changes is told by the word: only who has the button is touched', (t) => {
  const b = made(t, cafe);
  assert.deepEqual(of(b.swap('main.js', 'return book.close(find(id));', 'return book.close(find(id), 1);')), ['tables']);
  assert.deepEqual(of(b.swap('main.js', 'return book.move(id);', 'return book.move(id, 1);')), ['staff']);
});

test('a library of the server is followed through its own functions to the handlers, to the end', (t) => {
  const b = made(t, cafe);
  assert.deepEqual(of(b.swap('lib/book.js', 'return { kind, id,', 'return { kind, table: id,')), ['tables']);
  assert.deepEqual(of(b.swap('lib/book.js', 'people.push(id);', 'people.unshift(id);')), ['staff']);
});

// ---- a script that holds many screens
test('a screen that is known by its key alone holds what changed in it, whatever links stand there', (t) => {
  const b = made(t, cafe);
  assert.deepEqual(of(b.swap('web/cafe.js', 'to the tables', 'all the tables')), ['menu']);
  assert.deepEqual(of(b.swap('web/cafe.js', 't.guests} guests', 't.guests} people')), ['tables']);
});

test('a helper of the client is felt in the screens that use it, and what starts the page in all of them', (t) => {
  const b = made(t, cafe);
  assert.deepEqual(of(b.swap('web/cafe.js', '<li>', '<li class="a">')), ['menu']);
  assert.deepEqual(of(b.swap('web/cafe.js', "n + ' ₪'", "'₪ ' + n")), ['menu', 'till']);
  const said = b.swap('web/cafe.js', "location.hash.split('/')", "decodeURI(location.hash).split('/')");
  assert.deepEqual([names(said), said.shared], [[], [{ file: 'web/cafe.js', parts: 4 }]]);
});

// ---- the same in other ways of writing
test('routers that stand under an address, a module of the client that asks, and a page of components', (t) => {
  const b = made(t, {
    'package.json': { dependencies: { express: '5', react: '19', 'react-router-dom': '7' } },
    'server/index.js': "import express from 'express';\nimport { trips } from './trips.js';\nimport { drivers } from './drivers.js';\nconst app = express();\napp.use('/api/trips', trips);\napp.use('/api/drivers', drivers);\napp.listen(3000);\n",
    'server/trips.js': "import { Router } from 'express';\nimport { fare } from './fare.js';\nexport const trips = Router();\n\ntrips.get('/', (req, res) => {\n  res.json(all.map(fare));\n});\n\ntrips.post('/:id/cancel', (req, res) => {\n  res.json({ done: true });\n});\n",
    'server/drivers.js': "import { Router } from 'express';\nexport const drivers = Router();\n\ndrivers.get(\n  '/',\n  (req, res) => {\n    res.json(people);\n  },\n);\n",
    'server/fare.js': 'const PER_KM = 4;\nexport const fare = (t) => ({ ...t, price: t.km * PER_KM });\n',
    'src/api.js': "const call = (way, options) => fetch(`/api${way}`, options).then((r) => r.json());\nexport const allTrips = () => call('/trips');\nexport const cancel = (id) => call(`/trips/${id}/cancel`, { method: 'POST' });\nexport const allDrivers = () => call('/drivers');\n",
    'src/App.jsx': "import { Routes, Route } from 'react-router-dom';\nimport Trips from './Trips';\nimport Trip from './Trip';\nimport Drivers from './Drivers';\nexport default () => (\n  <Routes>\n    <Route path=\"/trips\" element={<Trips />} />\n    <Route path=\"/trip/:id\" element={<Trip />} />\n    <Route path=\"/drivers\" element={<Drivers />} />\n  </Routes>\n);\n",
    'src/Trips.jsx': "import { allTrips as load } from './api';\nexport default function Trips() {\n  return <List of={load} />;\n}\n",
    'src/Trip.jsx': "import * as api from './api';\nexport default function Trip({ id }) {\n  return <button onClick={() => api.cancel(id)}>Cancel, don't go</button>;\n}\n",
    'src/Drivers.jsx': "import { allDrivers } from './api';\nexport default function Drivers() {\n  return <List of={allDrivers} />;\n}\n",
  });
  assert.deepEqual(of(b.swap('server/fare.js', 'PER_KM = 4', 'PER_KM = 5')), ['trips']);
  assert.deepEqual(of(b.swap('server/trips.js', '{ done: true }', '{ done: 1 }')), ['trip']);
  assert.deepEqual(of(b.swap('server/drivers.js', 'res.json(people)', 'res.json(people.slice(1))')), ['drivers']);
  assert.deepEqual(of(b.swap('src/api.js', "call('/drivers')", "call('/drivers?all=1')")), ['drivers']);
});

test('a server of Python, with an address under a prefix and a helper of another file', (t) => {
  const b = made(t, {
    'requirements.txt': 'fastapi\n',
    'main.py': "from fastapi import FastAPI\nfrom routes import stock, staff\napp = FastAPI()\napp.include_router(stock.api)\napp.include_router(staff.api, prefix='/api/staff')\n",
    'routes/stock.py': "from lib import money as cash\nfrom lib.dates import day as day_of\napi = APIRouter(prefix='/api/stock')\n\n\u0040api.get('/')\ndef listed():\n    # day_of is not used here\n    return [cash.whole(x) for x in items]\n\n\u0040api.post('/{id}/count')\ndef count(id: int):\n    return {'on': day_of(id)}\n",
    'routes/staff.py': "api = APIRouter()\n\n\u0040api.get('/')\ndef people():\n    return everybody\n",
    'lib/money.py': 'RATE = 1.17\n\ndef whole(x):\n    return x.price * RATE\n', 'lib/dates.py': 'def day(id):\n    return 1\n',
    'web/index.html': '<script src="/web.js"></script>',
    'web/web.js': "const screens = {\n  stock: async () => {\n    show(await (await fetch('/api/stock')).json());\n  },\n  count: async (id) => {\n    await fetch(`/api/stock/${id}/count`, { method: 'POST' });\n  },\n  staff: async () => {\n    show(await (await fetch('/api/staff')).json());\n  },\n};\nconst first = ['#/stock', '#/count', '#/staff'];\n",
  });
  assert.deepEqual(of(b.swap('lib/money.py', 'RATE = 1.17', 'RATE = 1.18')), ['stock']);
  assert.deepEqual(of(b.swap('lib/dates.py', 'return 1', 'return 2')), ['count']);
  assert.deepEqual(of(b.swap('routes/staff.py', 'return everybody', 'return everybody[1:]')), ['staff']);
});

test('a page that the server makes: its form, and what answers the form from another page', (t) => {
  const b = made(t, {
    'package.json': { dependencies: { express: '5' } },
    'app.js': [
      "const jobs = [];",
      "const doneButton = (j) => `<form method=\"post\" action=\"/jobs/${j.id}/done\"><button>done</button></form>`;",
      "app.get('/', (req, res) => {\n  res.send(jobs.slice(0, 3).map(doneButton).join(''));\n});",
      "app.get('/jobs', (req, res) => {\n  res.send(`<a href=\"/team\">team</a>`);\n});",
      "app.get('/jobs/new', (req, res) => {\n  res.send('<form method=\"post\" action=\"/jobs\"><input name=\"what\"></form>');\n});",
      "app.post('/jobs', (req, res) => {\n  jobs.push(req.body);\n  res.redirect('/jobs');\n});",
      "app.post('/jobs/:id/done', (req, res) => {\n  finish(req.params.id);\n  res.redirect('/jobs');\n});",
      "app.get('/team', (req, res) => {\n  res.send('<a href=\"/jobs\">jobs</a>');\n});",
      "function finish(id) {\n  jobs[id].done = true;\n}\n",
    ].join('\n\n'),
  });
  assert.deepEqual(of(b.swap('app.js', 'jobs[id].done = true;', 'jobs[id].done = 1;')), ['home', 'jobs']);
  assert.deepEqual(of(b.swap('app.js', "'<a href=\"/jobs\">jobs</a>'", "'<a href=\"/jobs\">the jobs</a>'")), ['team']);
});

test('an address that is first matched into a name: the line that matches it, and what is asked of the name below', (t) => {
  const b = made(t, {
    'package.json': { scripts: { start: 'node main.mjs' } },
    'web/index.html': '<script type="module" src="/web.js"></script>',
    'web/web.js': "const screens = {\n  seat: async (n) => {\n    await fetch(`/api/tables/${n}/seat`, { method: 'POST' });\n  },\n  drinks: async () => {\n    show(await (await fetch('/api/drinks')).json());\n  },\n  bill: async (n) => {\n    show(await (await fetch(`/api/tables/${n}`)).json());\n  },\n};\nconst first = ['#/seat', '#/drinks', '#/bill'];\n",
    'main.mjs': "import http from 'node:http';\nhttp.createServer(async (req, res) => {\n  const at = req.url;\n  const table = /^\\/api\\/tables\\/(\\d+)(\\/\\w+)?$/.exec(at);\n  if (table) {\n    const n = Number(table[1]);\n    if (table[2] === '/seat') return seat(res, n);\n    return bill(res, n);\n  }\n  if (at === '/api/drinks') return drinks(res);\n}).listen(4000);\n",
  });
  assert.deepEqual(of(b.swap('main.mjs', '(\\d+)(\\/\\w+)?$/', '(\\d{1,3})(\\/\\w+)?$/')), ['bill', 'seat']);
  assert.deepEqual(of(b.swap('main.mjs', 'return seat(res, n)', 'return seat(res, n + 1)')), ['seat']);
});
