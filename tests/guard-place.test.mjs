// A fresh place for each way: a clone of the copy, the product started in it on a port that is free, and nothing left when it is over.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import { checkCopy, placeOf, settingsThatLeadOut } from '../skills/guard/scripts/lib/place.mjs';
import { alive } from '../skills/ux-audit/scripts/lib/person/store.mjs';

const base = mkdtempSync(path.join(tmpdir(), 'ux guard מקום '));
after(() => rmSync(base, { recursive: true, force: true, maxRetries: 5 }));

/* A product that stores what it is told in a file beside it, and starts a helper of its own. */
const PRODUCT = `const http=require('node:http'),fs=require('node:fs'),{spawn}=require('node:child_process');
const helper=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'});
const seen=()=>fs.existsSync('data.txt')?fs.readFileSync('data.txt','utf8'):'';
http.createServer((q,r)=>{if(q.url.startsWith('/add'))fs.appendFileSync('data.txt',q.url.slice(5)+' ');r.end(JSON.stringify({data:seen(),helper:helper.pid,shell:process.env.SHOP_TOKEN??null,api:process.env.API_PORT??null}))}).listen(process.env.PORT);
if(process.env.API_PORT)http.createServer((q,r)=>r.end('api')).listen(process.env.API_PORT);`;
let copies = 0;
function copy(files = {}) {
  const folder = path.join(base, `the copy ${copies += 1}`);
  mkdirSync(folder);
  for (const [name, text] of Object.entries({ 'server.cjs': PRODUCT, 'data.txt': 'first ', ...files })) writeFileSync(path.join(folder, name), text);
  return folder;
}
const said = async (url) => JSON.parse(await (await fetch(url)).text());
const clones = path.join(base, 'clones');
const start = (folder, more = {}) => placeOf({ folder, up: 'node server.cjs', clones, ...more });
const gone = async (pid) => { for (let i = 0; i < 40 && alive(pid); i += 1) await new Promise((done) => { setTimeout(done, 100); }); return !alive(pid); };

test('each place has the data of the copy, the copy stays as it was, and nothing runs or lies about when the place is given back', async () => {
  const folder = copy(), [one, two] = await Promise.all([start(folder), start(folder)]);
  assert.notEqual(one.origins[0], two.origins[0]);
  assert.equal((await said(`${one.origins[0]}/add/second`)).data, 'first second ');
  const other = await said(two.origins[0]);
  assert.equal(other.data, 'first ', 'what was done in the one is not in the other');
  assert.equal(readFileSync(path.join(folder, 'data.txt'), 'utf8'), 'first ');
  await Promise.all([one.stop(), two.stop()]);
  assert.ok(await gone(other.helper), 'a helper that the product started goes with it');
  await assert.rejects(fetch(one.origins[0]));
  assert.deepEqual(readdirSync(clones), []);
  await one.stop();
});

test('a product with two programs gets a port for each, in the order in which they were named', async () => {
  const place = await start(copy(), { ports: ['PORT', 'API_PORT'] });
  assert.equal(place.origins.length, 2);
  assert.equal((await said(place.origins[0])).api, new URL(place.origins[1]).port);
  assert.equal(await (await fetch(place.origins[1])).text(), 'api');
  await place.stop();
});

test('a command that ends, and one that never answers, are said in words, with the last that it said and no key in it', async () => {
  await assert.rejects(start(copy({ 'server.cjs': "console.error('no database here');console.error('key sk_live_abcdefgh12345678');process.exit(3)" })), (error) => /ended by itself/.test(error.message) && /no database here/.test(error.message) && !/sk_live/.test(error.message));
  await assert.rejects(start(copy({ 'server.cjs': 'setInterval(()=>{},1000)' }), { ready: 1500 }), /nothing answered.*PORT/s);
  assert.deepEqual(readdirSync(clones), []);
});

test('what the shell knows of real keys does not go to the product', async () => {
  process.env.SHOP_TOKEN = 'Zr8kQ2pLx91mVb77';
  try {
    const place = await start(copy());
    assert.equal((await said(place.origins[0])).shell, null);
    await place.stop();
  } finally { delete process.env.SHOP_TOKEN; }
});

test('the folder of the project itself is no copy, and neither is one inside it or around it', () => {
  const project = copy(), inside = path.join(project, 'src'), other = copy();
  mkdirSync(inside);
  for (const folder of [project, inside, base]) assert.throws(() => checkCopy(folder, project), /not a copy/);
  assert.throws(() => checkCopy(path.join(base, 'nowhere'), project), /is not a folder/);
  assert.equal(checkCopy(other, project), undefined);
});

test('a copy whose settings lead to a real place is refused by the name of the setting, and a file that is only an example is not', () => {
  const real = copy({ '.env': 'DATABASE_URL=postgres://u:p@db.shop.example.com/x\nSESSION_SECRET=anything-that-i-wrote-99\nLOCAL_URL=http://localhost:3000\n' });
  assert.deepEqual(settingsThatLeadOut(real), ['DATABASE_URL (.env)']);
  assert.throws(() => checkCopy(real, copy()), (error) => /DATABASE_URL/.test(error.message) && !/db\.shop/.test(error.message));
  assert.deepEqual(settingsThatLeadOut(copy({ '.env.example': 'DATABASE_URL=postgres://u:p@db.shop.example.com/x' })), []);
  mkdirSync(path.join(real, 'node_modules'));
  writeFileSync(path.join(real, 'node_modules', '.env'), 'X_URL=https://real.example.com');
  assert.equal(settingsThatLeadOut(real).length, 1);
  assert.ok(existsSync(real));
});
