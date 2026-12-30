// The whole of the guard once, as it is used: somebody plays, the check ends and tidies up, the ways are kept, the product changes, and it is told what became of it.
import assert from 'node:assert/strict';
import { execFile, spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { audit, bench, finding, printOf } from './audit-bench.mjs';
import { freePorts } from '../skills/ux-audit/scripts/lib/ports.mjs';

const SKILLS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills');
const PERSON = path.join(SKILLS, 'ux-audit', 'scripts', 'person.mjs'), GUARD = path.join(SKILLS, 'guard', 'scripts', 'guard.mjs');

/* A phone that is stored in a file beside the program, a note that the server refuses, and a queue for whoever counts the visitors. */
const PRODUCT = `const http=require('node:http'),fs=require('node:fs');
const read=()=>JSON.parse(fs.readFileSync('data.json','utf8'));
const page=(b)=>'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>body{font:18px sans-serif}button,a,input{font:inherit;min-height:44px}</style></head><body><script>window.dataLayer=[]</script>'+b+'</body></html>';
const send=(to,what)=>"fetch('"+to+"',{method:'POST',body:"+what+"}).then((r)=>{document.getElementById('said').textContent=r.ok?'Saved':'It did not work'})";
http.createServer((q,r)=>{
  if(q.method==='POST'){let b='';q.on('data',(d)=>{b+=d});q.on('end',()=>{
    if(q.url==='/phone'){/*SAVE*/fs.writeFileSync('data.json',JSON.stringify({phone:b}));/*SAVED*/return r.end('ok')}
    r.writeHead(/*NOTE*/500/*NOTED*/);r.end('')});return}
  if(q.url==='/favicon.ico'){r.writeHead(204);return r.end()}
  r.setHeader('content-type','text/html; charset=utf-8');
  if(q.url==='/dana')return r.end(page('<h1>Dana</h1><p><label for="p">Phone</label> <input id="p" value="'+read().phone+'"></p><p><button onclick="/*COUNT*/dataLayer.push({event:\\'phone_saved\\'});/*COUNTED*/'+send('/phone',"document.getElementById('p').value")+'">Save</button> <button onclick="'+send('/note',"'x'")+'">Send note</button></p><p id="said"></p>'));
  r.end(page('<h1>People</h1><p><a href="/dana">Dana</a></p>'));
}).listen(process.env.PORT);`;

const run = (file, args, { cwd, env }) => new Promise((done) => { const child = execFile(process.execPath, [file, ...args], { cwd, env, encoding: 'utf8', timeout: 400_000 }, (error, stdout, stderr) => done({ code: error ? error.code : 0, said: stdout, beside: stderr, pid: child.pid })); });

test('what the people of a check did is kept, walked again, and told: nothing when nothing changed, and each change for what it is', async (t) => {
  const b = bench(t), env = { ...b.env, UX_AUDIT_PERSON_HOME: path.join(b.root, 'person') };
  // what a guard that was killed left behind goes when the next one begins
  const left = path.join(tmpdir(), `ux-guard-${spawnSync(process.execPath, ['-e', '0']).pid}-test`);
  mkdirSync(left);
  b.files({ 'server.cjs': PRODUCT, 'data.json': '{"phone":"050-0000101"}' });
  const [port] = await freePorts(1), before = path.join(b.root, 'version before');
  cpSync(b.project, before, { recursive: true });
  const played = path.join(b.root, 'played');
  cpSync(b.project, played, { recursive: true });
  const project = printOf(b.project), folder = b.start('quick');

  const product = spawn(process.execPath, ['server.cjs'], { cwd: played, env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  t.after(() => product.kill());
  const hands = async (...args) => { const r = await run(PERSON, args, { cwd: b.project, env }); assert.equal(r.code, 0, r.said + r.beside); };
  await hands('open', 's1', '--run', folder, '--address', `http://localhost:${port}/`, '--device', 'phone');
  await hands('job', 's1', 'phone');
  for (const act of [['press', 's1', 'Dana'], ['press', 's1', 'Phone'], ['type', 's1', '050-0000417', '--over'], ['press', 's1', 'Save'], ['press', 's1', 'Send note']]) await hands(...act);
  await hands('close', 's1');
  product.kill();

  // the report: one finding on the note, one on the word "Saved", one that the owner will choose to leave
  const entries = b.read(path.join(folder, 'people', 's1', 'record.json')).jobs[0].entries, shot = (words) => `shots/${path.basename(entries.find((e) => e.words === words).after)}`;
  for (const words of ['Save', 'Send note']) if (!existsSync(path.join(folder, shot(words)))) cpSync(entries.find((e) => e.words === words).after, path.join(folder, shot(words)));
  const findings = [finding({ id: 'U1', title: 'The note is refused', happened: 'Pressed "Send note", and it says "It did not work".', evidence: [shot('Send note')], look: { [shot('Send note')]: [10, 10, 300, 100] } }), finding({ id: 'U2', title: 'Nobody knows what was saved', happened: 'It says "Saved" and no more.', evidence: [shot('Save')], look: { [shot('Save')]: [10, 10, 300, 100] } }), finding({ id: 'U3', title: 'The word is small', happened: '"Saved" is small.', evidence: [shot('Save')], look: { [shot('Save')]: [10, 10, 300, 100] } })];
  b.fill(folder, audit({ language: 'en', mode: 'quick', findings, scenarios: [{ ...audit().scenarios[0], goal: 'mend a phone', findings: ['U1', 'U2', 'U3'], evidence: [shot('Save')] }] }));
  b.tool('report', folder);
  b.tool('tidy', folder);
  assert.ok(!existsSync(path.join(folder, 'people')), 'the records are gone, as after every check');
  b.tool('settle', 'U3', 'refused', 'by my choice');

  const guard = (...args) => run(GUARD, args, { cwd: b.project, env });
  const kept = await guard('keep', '--folder', before, '--up', 'node server.cjs');
  assert.equal(kept.code, 0, kept.said + kept.beside);
  assert.match(kept.said, /^One way/);

  const same = path.join(b.root, 'version now, the same');
  cpSync(before, same, { recursive: true });
  const nothing = await guard('walk', '--folder', same);
  assert.equal(nothing.code, 0, nothing.said + nothing.beside);
  assert.match(nothing.said, /^Nothing changed\. One way[^\n]*\nStill there, with the same error: U1\.\nAt the step where they were seen it looks as before: U2\.\n\nWas there before, and still is\n- S1 [^\n]*500 POST \/note\n$/);

  const now = path.join(b.root, 'version now');
  cpSync(before, now, { recursive: true });
  // the note is mended; the phone is not saved any more though it says so; and nobody counts it
  writeFileSync(path.join(now, 'server.cjs'), PRODUCT.replace(/\/\*SAVE\*\/.*?\/\*SAVED\*\//, '').replace(/\/\*NOTE\*\/500\/\*NOTED\*\//, '200').replace(/\/\*COUNT\*\/.*?\/\*COUNTED\*\//, ''));
  const told = await guard('walk', '--folder', now);
  assert.equal(told.code, 3, told.said + told.beside);
  const part = (head) => told.said.split('\n\n').find((p) => p.startsWith(head)) ?? '';
  assert.match(part('New faults'), /"050-0000417" was typed and does not stay/);
  assert.equal(part('New faults').split('\n').length, 2, told.said);
  assert.match(part('What goes out'), /step 5, pressing "Save": the product does not report "phone_saved \(dataLayer\)" any more/);
  assert.match(part('Mended'), /500 POST \/note/);
  assert.match(part('The findings'), /U1 "The note is refused": gone.*\n\s+before: .*s1-5\.png {2}now: .*U1\.png/);
  assert.doesNotMatch(told.said, /U3/, 'what the owner chose to leave is never raised again');
  for (const picture of ['ways/shots/s1-5.png', 'ways/now/U1.png']) assert.ok(existsSync(path.join(folder, picture)), picture);

  assert.equal(printOf(b.project), project, 'nothing in the project was touched');
  assert.deepEqual(readFileSync(path.join(before, 'data.json'), 'utf8'), '{"phone":"050-0000101"}', 'nor in the copy');
  assert.deepEqual(readdirSync(path.join(b.root, 'person', 'members')), []);
  assert.deepEqual(readdirSync(tmpdir()).filter((n) => [kept, nothing, told].some(({ pid }) => n.startsWith(`ux-guard-${pid}-`))), [], 'the clones are gone');
  assert.ok(!existsSync(left));
});
