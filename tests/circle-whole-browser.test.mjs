// One whole circle, from the paper that is brought to the page that tells of it: what the hands do, what the table expects and what the report says are held together here.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { ACTS } from '../skills/ux-audit/scripts/lib/rules.mjs';
import { audit, bench, finding, scenario } from './audit-bench.mjs';

const PERSON = fileURLToPath(new URL('../skills/ux-audit/scripts/person.mjs', import.meta.url));
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
const FORM = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Request</title><style>body{font:18px sans-serif;margin:16px}button,a,input{font:inherit;min-height:44px}</style></head><body><h1>New request</h1>
<p><label for="n">Name</label> <input id="n"></p><p><label for="f">Letter</label> <input type="file" id="f"></p><p>Sign here</p><canvas id="sig" width="300" height="140" style="border:1px solid;touch-action:none"></canvas><p><button onclick="send()">Send</button></p><p id="said"></p>
<script>let drawn=0;sig.addEventListener('pointermove',(e)=>{if(e.buttons)drawn++});
async function send(){await fetch('/api/requests',{method:'POST',body:JSON.stringify({name:n.value,letter:f.files[0]?.name??'',drawn})});said.innerHTML='Kept. <a href="/api/requests/summary">Download the summary</a>'}</script></body></html>`;

test('a letter is made, brought and signed for, the summary that comes out is kept, and the check, the report and a tidied run hold it all', async (t) => {
  const b = bench(t), got = [];
  const server = http.createServer((q, r) => {
    if (q.method === 'POST') { let body = ''; q.on('data', (d) => { body += d; }); return q.on('end', () => { got.push(JSON.parse(body)); r.end('{}'); }); }
    if (q.url === '/api/requests/summary') { r.writeHead(200, { 'content-type': 'application/pdf', 'content-disposition': 'attachment; filename="summary.pdf"' }); return r.end(PDF); }
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return r.end(FORM);
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  const env = { ...b.env, UX_AUDIT_PERSON_HOME: path.join(b.root, 'person') };
  const hands = (...args) => new Promise((done, fell) => { execFile(process.execPath, [PERSON, ...args], { cwd: b.root, env, encoding: 'utf8', timeout: 70_000 }, (error, stdout, stderr) => (error ? fell(new Error(`${args.join(' ')}\n${stdout}${stderr}`)) : done(stdout))); });
  try {
    b.files({ 'requests.html': FORM, 'docs/PAYING.md': 'who pays: the client, or the fund\n', 'server.js': "if (url === '/api/requests/summary') {\n  res.setHeader('Content-Type', 'application/pdf');\n}\n" });
    assert.match(b.tool('map'), /requests: seems to be signed/);
    const file = path.join(b.projectHome(), 'map.json'), map = b.read(file);
    map.parts = {
      requests: { ...map.parts.requests, title: 'קריאות', for: 'לפתוח בקשה', who: ['מוקדנית'], state: 'built', can: { open: 'לפתוח בקשה' }, papers: { letter: { says: 'מכתב הרופאה', is: ['in'] }, consent: { says: 'טופס הסכמה', is: ['sign'] }, summary: { says: 'סיכום הבקשה', is: ['out'] } } },
      invoices: { title: 'חשבוניות', for: 'לגבות', who: ['מוקדנית'], state: 'built', can: {} },
    };
    writeFileSync(file, JSON.stringify(map));

    // before anybody plays: the table, what is expected, and a letter to bring
    const run = b.start('full');
    b.files({ 'circles.json': { vary: { payer: { says: 'מי משלם', values: { self: 'הלקוח', fund: 'הקופה' }, from: 'docs/PAYING.md, line 1' } } } }, run);
    b.tool('circles', run);
    for (const id of ['C1', 'C2']) b.tool('circles', run, '--expect', id, 'הבקשה נשמרת עם המכתב, ויוצא סיכום');
    b.tool('paper', 'letter', '--who', 'Dana Example', '--to', 'letter.pdf', '--run', run);

    await hands('open', 's1', '--run', run, '--address', `http://127.0.0.1:${server.address().port}/`, '--device', 'phone', '--files', path.join(run, 'papers'));
    await hands('job', 's1', 'one');
    await hands('press', 's1', 'Name');
    await hands('type', 's1', 'Dana Example');
    await hands('press', 's1', 'Letter');
    await hands('choose', 's1', 'letter.pdf');
    await hands('sign', 's1', 'Sign here');
    await hands('press', 's1', 'Send');
    await hands('wait', 's1', '2');
    let said = await hands('press', 's1', 'Download the summary');
    for (let i = 0; i < 4 && !existsSync(path.join(run, 'files')); i += 1) said += await hands('wait', 's1', '2');
    assert.match(said, /a file was made/);
    await hands('end', 's1', 'done', 'the summary is there');
    await hands('close', 's1');
    assert.deepEqual([got.length, got[0].name, got[0].letter, got[0].drawn > 10], [1, 'Dana Example', 'letter.pdf', true]);
    const [kept] = readdirSync(path.join(run, 'files'));
    assert.deepEqual(readFileSync(path.join(run, 'files', kept)), PDF);

    const data = audit({
      scenarios: [scenario({ circle: 'C1', did: ['requests.open'], papers: { 'requests.letter': 'whole', 'requests.consent': 'whole', 'requests.summary': 'whole' } })], findings: [finding({ area: 'קריאות' })],
      round: [{ screen: 'בקשה חדשה', part: 'קריאות', role: 'מוקדנית', tried: Object.fromEntries(ACTS.map((a) => [a, 'ok'])), did: [] }],
      circles: [{ id: 'C1', stations: [{ who: 'S1', did: 'פתחה בקשה, עם מכתב וחתימה' }], ended: 'whole', stopped: '', after: '', papers: [{ paper: 'requests.summary', file: `files/${kept}`, looked: 'ok' }], as_expected: 'ok', findings: [] }],
      not_played: { חשבוניות: 'אין עדיין מה לגבות' }, not_done: { C2: 'no_time' }, not_tried: [{ left: ['acts:1'], what: 'מה שעומד במסך ואיש לא השתמש בו', why: 'המעגל לבדו נבדק כאן' }],
    });
    b.fill(run, data);
    const open = b.refused('check', run);
    assert.match(open, /C1: requests\.letter, requests\.consent: "whole" in a scenario of this circle, and no row of circles\[\]\.papers/, 'a paper that came to its end has its proof, also one that was brought or signed');
    assert.doesNotMatch(open, /requests\.summary/);
    data.circles[0].papers.push({ paper: 'requests.letter', file: 'shots/S1-01.png', looked: 'ok' }, { paper: 'requests.consent', file: 'shots/S1-01.png', looked: 'ok' });
    b.fill(run, data);
    assert.match(b.tool('check', run), /^ok/);
    b.tool('report', run);
    b.tool('tidy', run);
    assert.deepEqual([readdirSync(path.join(run, 'files')), existsSync(path.join(run, 'papers')), existsSync(path.join(run, 'circles.json'))], [[kept], true, true], 'the papers were given to somebody, and the guard gives them again');
    b.tool('report', run);
    assert.match(b.page(run), /סיכום הבקשה/);
  } finally {
    await hands('close', '--all').catch(() => {});
    server.closeAllConnections();
    server.close();
  }
});
