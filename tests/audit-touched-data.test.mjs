// The second list of `touched`: the parts that only the data ties to a change. What the changed place writes, and who reads it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { made, names } from './touched-bench.mjs';

const of = (said) => names(said).sort();
const feel = (said) => said.feel.map((p) => p.name).sort();
const pages = (all) => Object.fromEntries(Object.entries(all).map(([name, body]) => [`public/${name}.html`, `<h1>${name}</h1>\n<script type="module">\n${body}\n</script>\n`]));

const LIBRARY = {
  'package.json': { dependencies: { express: '5' } },
  'server.js': [
    "const store = JSON.parse(readFileSync('data.json', 'utf8'));",
    'const loanOf = (id) => store.loans.find((l) => l.id === Number(id));',
    'const fineFor = (days) => days * 2;',
    "app.use(express.static('public'));",
    "app.get('/api/shelf', (req, res) => {\n  res.json(store.books.map((b) => ({ title: b.title, out: store.loans.some((l) => l.book === b.id && !l.back) })));\n});",
    "app.post('/api/loans', (req, res) => {\n  if (!req.body.member) throw new Error('no member');\n  const days = 14;\n  store.loans.push({\n    id: store.next++,\n    book: req.body.book,\n    until: addDays(days),\n    note: req.body.note || '',\n  });\n  res.json({ ok: true });\n});",
    "app.post('/api/loans/:id/return', (req, res) => {\n  const loan = loanOf(req.params.id);\n  loan.back = today();\n  loan.fine = fineFor(req.body.days);\n  res.json({ ok: true });\n});",
    "app.get('/api/late', (req, res) => {\n  res.json(store.loans.filter((l) => l.until < today()));\n});",
    "app.get('/api/cash', (req, res) => {\n  res.json({ sum: store.loans.reduce((sum, l) => sum + (l.fine || 0), 0) });\n});",
    "app.get('/api/members', (req, res) => {\n  res.json(store.members);\n});",
    "app.post('/api/members', (req, res) => {\n  store.members.push({ name: req.body.name, phone: req.body.phone });\n  res.json({ ok: true });\n});",
    '',
  ].join('\n\n'),
  ...pages({
    shelf: "const all = await (await fetch('/api/shelf')).json();",
    lend: "await fetch('/api/loans', { method: 'POST', body });",
    giveback: "await fetch(`/api/loans/${id}/return`, { method: 'POST' });",
    late: "for (const l of await (await fetch('/api/late')).json()) row(l.until, l.note);",
    cash: "show((await (await fetch('/api/cash')).json()).sum);",
    members: "const all = await (await fetch('/api/members')).json();",
    join: "await fetch('/api/members', { method: 'POST', body });",
    about: "show('open from nine to five');",
  }),
};

test('what is reached by the data alone is a list of its own, with the record and the field beside each', (t) => {
  const b = made(t, LIBRARY);
  let said = b.swap('server.js', 'until: addDays(days)', 'until: addDays(days + 7)');
  assert.deepEqual([of(said), feel(said)], [['lend'], ['late']]);
  assert.match(said.feel[0].why, /reads loans\.until, which server\.js, line \d+, writes/);
  said = b.swap('server.js', 'loan.back = today()', 'loan.back = now()');
  assert.deepEqual([of(said), feel(said)], [['giveback'], ['shelf']], 'a field of a record that a helper found');
  said = b.swap('server.js', 'fineFor = (days) => days * 2', 'fineFor = (days) => days * 3');
  assert.deepEqual([of(said), feel(said)], [['giveback'], ['cash']], 'a calculation, to where it is written');
  said = b.swap('server.js', 'const days = 14', 'const days = 21');
  assert.deepEqual([of(said), feel(said)], [['lend'], ['late']], 'a value that has a name on its way');
});

test('a check that writes nothing, a line that only reads and a field that nobody else shows bring no second list', (t) => {
  const b = made(t, LIBRARY);
  for (const [from, to, first] of [["throw new Error('no member')", "throw new Error('who takes it?')", 'lend'], ['l.until < today()', 'l.until <= today()', 'late'], ['phone: req.body.phone', 'phone: tidy(req.body.phone)', 'join']]) {
    const said = b.swap('server.js', from, to);
    assert.deepEqual([of(said), feel(said)], [[first], []], from);
  }
});

test('in words: a section after the first list, and nobody in it is said again beside them', (t) => {
  const b = made(t, LIBRARY);
  b.map({ late: { from: ['lend'] }, cash: { from: ['lend'] } });
  b.files({ 'server.js': LIBRARY['server.js'].replace('until: addDays(days)', 'until: addDays(days + 7)') });
  const said = b.tool('touched', '--since', 'HEAD');
  assert.match(said, /may feel it, by what is written alone; look there after the first list:\n {2}late: reads loans\.until, which server\.js, line \d+, writes/);
  assert.match(said, /beside them:\n {2}cash: /);
  assert.doesNotMatch(said, /beside them:[^]*\n {2}late: /);
});

test('a table of SQL, a model of an ORM, a list by its name, a key of the browser and a file are records too', (t) => {
  const b = made(t, {
    'package.json': { dependencies: { express: '5' } },
    'server.js': [
      "app.use(express.static('public'));",
      "app.post('/api/tickets/:id', async (req, res) => {\n  await db.query('UPDATE tickets SET state = $1 WHERE id = $2', [req.body.state || 'open', req.params.id]);\n  res.json({});\n});",
      "app.get('/api/board', async (req, res) => {\n  res.json(await db.query(`SELECT id, title, state\n    FROM tickets ORDER BY id`));\n});",
      "app.post('/api/invoices/:id', async (req, res) => {\n  await prisma.invoice.update({ where: { id: Number(req.params.id) }, data: { total: Number(req.body.total) } });\n  res.json({});\n});",
      "app.get('/api/totals', async (req, res) => {\n  const all = await prisma.invoice.findMany();\n  res.json(all.map((i) => i.total));\n});",
      "app.post('/api/visits', (req, res) => {\n  repo.add('visits', { at: req.body.at });\n  res.json({});\n});",
      "app.get('/api/diary', (req, res) => {\n  res.json(repo.list('visits').map((v) => v.at));\n});",
      "app.post('/api/rules', (req, res) => {\n  writeFileSync('rules.json', JSON.stringify(req.body));\n  res.json({});\n});",
      "app.get('/api/door', (req, res) => {\n  res.json(JSON.parse(readFileSync('rules.json', 'utf8')));\n});",
      '',
    ].join('\n\n'),
    ...pages({
      ticket: "await fetch(`/api/tickets/${id}`, { method: 'POST', body });", board: "show(await (await fetch('/api/board')).json());",
      invoice: "await fetch(`/api/invoices/${id}`, { method: 'POST', body });", totals: "show(await (await fetch('/api/totals')).json());",
      visit: "await fetch('/api/visits', { method: 'POST', body });", diary: "show(await (await fetch('/api/diary')).json());",
      rules: "await fetch('/api/rules', { method: 'POST', body });", door: "show(await (await fetch('/api/door')).json());",
      choose: "localStorage.setItem('size', chosen);", wear: "fit(localStorage.getItem('size'));",
    }),
  });
  for (const [file, from, to, first, second] of [
    ['server.js', "req.body.state || 'open'", "req.body.state || 'new'", 'ticket', 'board'],
    ['server.js', 'total: Number(req.body.total)', 'total: Math.round(req.body.total)', 'invoice', 'totals'],
    ['server.js', '{ at: req.body.at }', '{ at: new Date(req.body.at) }', 'visit', 'diary'],
    ['server.js', 'JSON.stringify(req.body)', 'JSON.stringify({ ...req.body, at: 1 })', 'rules', 'door'],
    ['public/choose.html', "setItem('size', chosen)", "setItem('size', String(chosen))", 'choose', 'wear'],
  ]) {
    const said = b.swap(file, from, to);
    assert.deepEqual([of(said), feel(said)], [[first], [second]], from);
  }
});

test('a prepared statement: what is handed to it goes to the columns in their order', (t) => {
  const b = made(t, {
    'package.json': { dependencies: { express: '5' } },
    'server.js': [
      "app.use(express.static('public'));",
      "app.post('/api/lend', (req, res) => {\n  db.prepare('UPDATE bikes SET rider = ?, due = ? WHERE id = ?').run(req.body.rider, tomorrow(), req.body.id);\n  res.json({});\n});",
      "app.get('/api/riders', (req, res) => {\n  res.json(db.prepare('SELECT rider FROM bikes').all());\n});",
      "app.get('/api/due', (req, res) => {\n  res.json(db.prepare('SELECT id, due FROM bikes ORDER BY due').all());\n});",
      '',
    ].join('\n\n'),
    ...pages({ lend: "await fetch('/api/lend', { method: 'POST', body });", riders: "show(await (await fetch('/api/riders')).json());", due: "show(await (await fetch('/api/due')).json());", about: "show('us');" }),
  });
  const said = b.swap('server.js', 'tomorrow()', 'tonight()');
  assert.deepEqual([of(said), feel(said)], [['lend'], ['due']]);
});

test('a record that more than half of the parts read is said once, with the three that write or show it the most', (t) => {
  const readers = Object.fromEntries(['home', 'week', 'month', 'print', 'phone', 'wall'].map((n) => [n, `show(await (await fetch('/api/${n}')).json());`]));
  const twice = (n) => (n === 'week' || n === 'wall' ? '\n  log(store.shifts.length);' : n === 'month' ? '\n  log(store.shifts.length, store.shifts[0]);\n  store.shifts.sort(byDay);' : '');
  const b = made(t, {
    'package.json': { dependencies: { express: '5' } },
    'server.js': ["app.use(express.static('public'));", ...Object.keys(readers).map((n) => `app.get('/api/${n}', (req, res) => {${twice(n)}\n  res.json(store.shifts.filter((s) => s.day));\n});`),
      "app.post('/api/shifts', (req, res) => {\n  store.shifts.push({ day: req.body.day });\n  res.json({});\n});", ''].join('\n\n'),
    ...pages({ ...readers, plan: "await fetch('/api/shifts', { method: 'POST', body });", about: "show('us');" }),
  });
  const said = b.swap('server.js', 'day: req.body.day', 'day: Number(req.body.day)');
  assert.deepEqual([of(said), feel(said)], [['plan'], []]);
  assert.equal(said.wide.length, 1);
  assert.deepEqual([said.wide[0].record, said.wide[0].parts, said.wide[0].most.map((m) => m.name).sort()], ['shifts', 6, ['month', 'wall', 'week']]);
  b.files({ 'server.js': b.now['server.js'].replace('Number(req.body.day)', 'req.body.day') });
  assert.match(b.tool('touched', '--since', 'HEAD'), /shifts is shared by 6 parts: month, wall, week write or show it the most/);
});

test('pages that ask the data by themselves, and an address that is a file: the field that one writes and another shows', (t) => {
  const page = (body) => `import { prisma } from '../../lib/prisma';\nexport default async function Page() {\n${body}\n}\n`;
  const b = made(t, {
    'package.json': { dependencies: { next: '15', react: '19' } },
    'lib/prisma.ts': "export const prisma = new PrismaClient();\n",
    'lib/orders.ts': "import { prisma } from './prisma';\nexport async function openOrders() {\n  return prisma.order.findMany({ where: { state: 'open' } });\n}\n",
    'app/api/orders/route.ts': "import { prisma } from '../../../lib/prisma';\nexport async function POST(req: Request) {\n  const body = await req.json();\n  const total = body.items.reduce((sum, i) => sum + i.price, 0);\n  const order = await prisma.order.create({\n    data: { state: 'open', total, table: body.table },\n  });\n  return Response.json({ id: order.id });\n}\n",
    'app/waiter/page.tsx': "'use client';\nexport default function Page() {\n  const send = () => fetch('/api/orders', { method: 'POST', body });\n  return <button onClick={send}>send</button>;\n}\n",
    'app/kitchen/page.tsx': "import { openOrders } from '../../lib/orders';\nexport default async function Page() {\n  const orders = await openOrders();\n  return <ul>{orders.map((o) => <li key={o.id}>{o.table}</li>)}</ul>;\n}\n",
    'app/till/page.tsx': page("  const orders = await prisma.order.findMany();\n  return <ul>{orders.map((o) => <li key={o.id}>{o.total}</li>)}</ul>;"),
    'app/staff/page.tsx': page("  const people = await prisma.person.findMany();\n  return <ul>{people.map((o) => <li key={o.id}>{o.total} {o.state} {o.table}</li>)}</ul>;"),
  });
  for (const [from, to, second] of [["state: 'open'", "state: 'new'", ['kitchen']], ['sum + i.price', 'sum + i.price * 1.1', ['till']], ['table: body.table', 'table: Number(body.table)', ['kitchen']]]) {
    const said = b.swap('app/api/orders/route.ts', from, to);
    assert.deepEqual([of(said), feel(said)], [['waiter'], second], from);
  }
});

test('stores with names of their own, lists that stand by themselves, and those of a service', (t) => {
  const b = made(t, {
    'package.json': { dependencies: { express: '5' } },
    'keep.js': "const shelf = { jars: [], notes: [] };\nclass Jars {\n  save(jar) {\n    shelf.jars.push({ label: jar.label, weight: Number(jar.weight) });\n  }\n}\nconst jars = new Jars();\nconst heavy = () => shelf.jars.filter((j) => j.weight > 2);\nconst noted = () => shelf.notes.filter((n) => n.weight);\nmodule.exports = { jars, heavy, noted, shelf };\n",
    'server.js': [
      "const { jars, heavy, noted } = require('./keep');\nconst queue = [];",
      "app.use(express.static('public'));",
      "app.post('/api/jars', (req, res) => {\n  jars.save(req.body);\n  res.json({});\n});",
      "app.get('/api/heavy', (req, res) => {\n  res.json(heavy());\n});",
      "app.get('/api/noted', (req, res) => {\n  res.json(noted());\n});",
      "app.post('/api/call', (req, res) => {\n  queue.push({ who: req.body.who, at: Date.now() });\n  res.json({});\n});",
      "app.get('/api/next', (req, res) => {\n  res.json({ who: queue[0].who });\n});",
      "app.post('/api/tour', async (req, res) => {\n  await updateDoc(doc(db, 'tours', req.body.id), { seats: Number(req.body.seats) });\n  res.json({});\n});",
      "app.get('/api/seats', async (req, res) => {\n  const all = await getDocs(collection(db, 'tours'));\n  res.json(all.docs.map((d) => d.data().seats));\n});",
      "app.post('/api/guide', async (req, res) => {\n  await supabase.from('guides').update({ phone: req.body.phone }).eq('id', req.body.id);\n  res.json({});\n});",
      "app.get('/api/guides', async (req, res) => {\n  const { data } = await supabase.from('guides').select('name, phone');\n  res.json(data);\n});",
      "app.post('/api/count', async (req, res) => {\n  await kv.set('visitors', Number(req.body.n));\n  res.json({});\n});",
      "app.get('/api/crowd', async (req, res) => {\n  res.json(await kv.get('visitors'));\n});",
      '',
    ].join('\n\n'),
    ...pages(Object.fromEntries([['pack', 'jars', 1], ['heavy', 'heavy'], ['noted', 'noted'], ['ring', 'call', 1], ['next', 'next', 0, '.who'], ['tour', 'tour', 1], ['seats', 'seats'], ['guide', 'guide', 1], ['guides', 'guides', 0, '.map((g) => `${g.name}: ${g.phone}`)'], ['door', 'count', 1], ['crowd', 'crowd']]
      .map(([name, api, sends, of = '']) => [name, sends ? `await fetch('/api/${api}', { method: 'POST', body });` : `show((await (await fetch('/api/${api}')).json())${of});`]))),
  });
  for (const [file, from, to, first, second] of [
    ['keep.js', 'weight: Number(jar.weight)', 'weight: Math.round(jar.weight)', 'pack', ['heavy']],
    ['server.js', 'who: req.body.who', 'who: String(req.body.who)', 'ring', ['next']],
    ['server.js', 'seats: Number(req.body.seats)', 'seats: Math.max(1, req.body.seats)', 'tour', ['seats']],
    ['server.js', 'phone: req.body.phone', 'phone: tidy(req.body.phone)', 'guide', ['guides']],
    ['server.js', 'Number(req.body.n)', 'Math.round(req.body.n)', 'door', ['crowd']],
  ]) {
    const said = b.swap(file, from, to);
    assert.deepEqual([of(said), feel(said)], [[first], second], from);
  }
});

test('a line that was taken away, a condition, a helper that writes, a job of the night: each to who reads it, and another record of the same field to nobody', (t) => {
  const b = made(t, {
    'package.json': { dependencies: { express: '5' } },
    'server.js': [
      "const data = JSON.parse(readFileSync('all.json', 'utf8'));\nconst { hours } = require('./hours');",
      "app.use(express.static('public'));",
      "function move(job, from, to) {\n  if (!from.includes(job.state)) throw new Error('not now');\n  job.state = to;\n}",
      "app.post('/api/jobs/:id/start', (req, res) => {\n  const job = data.jobs.find((j) => j.id === req.params.id);\n  move(job, ['new'], 'started');\n  job.begun = Date.now();\n  res.json({});\n});",
      "app.post('/api/jobs/:id/end', (req, res) => {\n  const job = data.jobs.find((j) => j.id === req.params.id);\n  if (job.begun && Date.now() - job.begun > 60) job.ended = Date.now();\n  res.json({});\n});",
      "app.get('/api/board', (req, res) => {\n  res.json(data.jobs.filter((j) => j.state !== 'gone').map((j) => ({ id: j.id })));\n});",
      "app.get('/api/wages', (req, res) => {\n  const people = data.people.filter((p) => p.state === 'here');\n  res.json(people.map((p) => ({ name: p.name, hours: data.jobs.filter((j) => j.who === p.id).reduce((sum, j) => sum + hours(j), 0) })));\n});",
      "function sweep() {\n  for (const job of data.jobs) if (job.ended < monthAgo()) job.state = 'gone';\n}\nsetInterval(sweep, 60000);",
      '',
    ].join('\n\n'),
    'hours.js': "const hours = ({ begun, ended }) => (ended - begun) / 3600;\nmodule.exports = { hours };\n",
    ...pages({ start: "await fetch(`/api/jobs/${id}/start`, { method: 'POST' });", end: "await fetch(`/api/jobs/${id}/end`, { method: 'POST' });", board: "show(await (await fetch('/api/board')).json());", wages: "show(await (await fetch('/api/wages')).json());" }),
  });
  let said = b.swap('server.js', "['new'], 'started'", "['new', 'late'], 'started'");
  assert.deepEqual([of(said), feel(said)], [['start'], ['board']], 'what a function writes into what it was handed');
  said = b.swap('server.js', '> 60) job.ended', '> 90) job.ended');
  assert.deepEqual([of(said), feel(said)], [['end'], ['wages']], 'what a condition decides, read by a function that the record is handed to');
  said = b.swap('server.js', "< monthAgo()) job.state = 'gone'", "< weekAgo()) job.state = 'gone'");
  assert.deepEqual([of(said), feel(said)], [[], ['board', 'start']], 'one shows it and one refuses by it');
  assert.deepEqual(said.unreached.map((p) => p.name), ['sweep'], 'no part is reached by the code itself, and that is still said');
  said = b.swap('server.js', "  job.begun = Date.now();\n", '');
  assert.deepEqual([of(said), feel(said)], [['start'], ['end', 'wages']], 'what is written no more');
});

test('a server of Python: rows of a table, by the names of their columns', (t) => {
  const b = made(t, {
    'requirements.txt': 'fastapi\n',
    'main.py': [
      "from fastapi import FastAPI\napp = FastAPI()",
      "def price(nights):\n    return nights * 90",
      "@app.post('/api/book')\ndef book(body: dict):\n    if not body.get('guest'):\n        raise HTTPException(400, 'who comes?')\n    db.execute(\n        'INSERT INTO stays (guest, nights, sum) VALUES (?, ?, ?)',\n        (body['guest'], body['nights'], price(body['nights'])),\n    )\n    return {'ok': True}",
      "@app.get('/api/income')\ndef income():\n    rows = db.execute('SELECT sum FROM stays').fetchall()\n    return {'all': sum(r['sum'] for r in rows)}",
      "@app.get('/api/rooms')\ndef rooms():\n    return db.execute('SELECT id, beds FROM rooms').fetchall()\n",
    ].join('\n\n\n'),
    'web/index.html': '<script src="/web.js"></script>',
    'web/web.js': "const screens = {\n  book: async () => {\n    await fetch('/api/book', { method: 'POST', body });\n  },\n  income: async () => {\n    show((await (await fetch('/api/income')).json()).all);\n  },\n  rooms: async () => {\n    show(await (await fetch('/api/rooms')).json());\n  },\n};\nconst first = ['#/book', '#/income', '#/rooms'];\n",
  });
  let said = b.swap('main.py', 'nights * 90', 'nights * 95');
  assert.deepEqual([of(said), feel(said)], [['book'], ['income']]);
  assert.match(said.feel[0].why, /^reads stays\.sum, which main\.py/, 'the column of the value that changed, and not all that are written with it');
  said = b.swap('main.py', 'who comes?', 'who is it?');
  assert.deepEqual([of(said), feel(said)], [['book'], []]);
});
