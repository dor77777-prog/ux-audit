// The commands: a member comes in, acts, and is written down.
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, closeSync, existsSync, openSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyInWords, countSent, isHere, keepPace, paceOf, standing } from '../real.mjs';
import { noteServed } from '../served.mjs';
import { DEVICES, UsageError, allowed } from './args.mjs';
import { atTheDoor, insideAct, inWords, keepState, noteUnread, toldInside } from './business.mjs';
import { insideOf, notePressed, readHeads } from './inside.mjs';
import { act, IN_REAL, inEveryDocument, lastLook, markSecrets, readFocus, readWords, setup } from './page.mjs';
import { keep } from './keeper.mjs';
import { passwordOf } from './passwords.mjs';
import { decode, encode, row } from './png.mjs';
import { frame, judge } from './real.mjs';
import { alive, folder, home, isIn, keepRecord, kill, lastOf, leftBehind, lines, logFile, memberFile, members, peopleDir, placeOf, recordOf, seenFile, whose, withLock, writeJson } from './store.mjs';
import { browserFor, findTool, left, MISSING, runTool } from './tool.mjs';
import { findWords } from './words.mjs';

const DOOR = fileURLToPath(new URL('./door.mjs', import.meta.url));
const refuse = (message) => { throw new UsageError(message); };
const workDir = (session) => folder(home(), 'work', session);

/* The browser. */

let codes = 0;
/** Runs a function of page.mjs through the tool: the code goes in a file, so that nothing a person wrote is on a command line. */
async function inBrowser(who, body) {
  const name = `code-${process.pid}-${(codes += 1)}.js`;
  const file = join(workDir(who.session), name);
  writeFileSync(file, body, { mode: 0o600 });
  try {
    return await runTool([`-s=${who.session}`, '--raw', 'run-code', `--filename=${name}`], { cwd: workDir(who.session) });
  } finally {
    rmSync(file, { force: true });
  }
}
const tool = (who, ...args) => runTool([`-s=${who.session}`, ...args], { cwd: workDir(who.session) });
/* what the tool writes beside its answers holds the words of the page */
const sweep = (who) => rmSync(join(workDir(who.session), 'out'), { recursive: true, force: true });

/** The window of the system that waits, in the tool's own words, or null. */
async function dialogOf(who) {
  const { out } = await tool(who, 'screenshot', '--filename=none.png');
  rmSync(join(workDir(who.session), 'none.png'), { force: true });
  const found = /\["(\w+)" dialog with message "([\s\S]*?)"\]: can be handled/.exec(out);
  return found ? { kind: found[1], message: found[2] } : null;
}

const failure = (answer) => (answer.late ? 'the page did not answer in time (it may be stuck): try "look", or "reload"'
  : /is not open/.test(answer.out) ? 'the browser of this member is gone: "close" and "open" again'
    : `the tool could not do this: ${(/Error: (.*)/.exec(answer.out)?.[1] ?? answer.out).replace(/https?:\/\/\S+/g, 'an address').slice(0, 160)}`);

/** What may go out to each address now, with the records that this check made there and that are still there. */
const placesOf = (run, origins, window, eyes) => standing(run, origins, { window, eyes });
/** One pace for everybody of the check on a real place, and nobody goes on there after it said "too many". */
async function inPace(run, places) {
  const paces = Object.entries(places).filter(([, p]) => p.level !== 'trial').map(([origin]) => paceOf(run, origin));
  const until = Math.max(0, ...paces.map((p) => p.until ?? 0));
  if (until) refuse(`${SLOW}: go on after ${new Date(until).toTimeString().slice(0, 5)}`);
  const wait = Math.max(0, ...paces.map((p) => p.wait));
  if (wait) await new Promise((done) => { setTimeout(done, wait); });
}
const SLOW = 'the place asked to slow down, because of this check: it is no fault of the product, and nobody of the check goes on there now';
const copyOf = (who) => { const copy = copyInWords(who.run, who.origins); return copy ? `. ${copy}` : ''; };
const isReal = (places) => Object.values(places).some((p) => p.level !== 'trial');

/** One act in the browser. Returns its result, or `{ dialog }` when a window of the system stands. */
const perform = (who, asked, secret) => insideAct(who, placesOf(who.run, who.origins, who.window, who.eyes), (inside) => performed(who, { ...asked, ...inside }, secret));
async function performed(who, asked, secret) {
  const order = { ...asked, viewport: who.viewport, places: placesOf(who.run, who.origins, who.window, who.eyes) };
  await inPace(who.run, order.places);
  if ((who.open ?? []).some((at) => order.places[at].level !== 'trial')) refuse(`it was said only now that real people use this place, and ${who.member} came in before that: close ${who.member}, and open again${copyOf(who)}`);
  const answer = await inBrowser(who, `async page => (${act})(page, ${JSON.stringify(order)}, { readWords: ${readWords}, readFocus: ${readFocus}, markSecrets: ${markSecrets} })`);
  sweep(who);
  let result = null;
  try { if (!answer.failed) result = JSON.parse(answer.out); } catch { /* said below */ }
  /* lines of the book that could not be written beside the door */
  if (result && who.real && (result.made?.length || result.read?.length)) await keep(who, { rows: result.made, read: result.read });
  if (result) return result;
  /* a window of the system that opens in the middle leaves the answer empty */
  const dialog = answer.late || /is not open/.test(answer.out) ? null : await dialogOf(who);
  sweep(who);
  if (dialog) return { dialog };
  const why = failure(answer);
  throw new Error(secret ? why.split(secret).join('[hidden]') : why);
}

const doorLog = (who) => lines(join(home(), 'work', who.session, 'held.jsonl'));

/** A redirect to another site over https is seen by the door alone: the person is taken back to where they were. */
async function andBack(who, result) {
  if (!result.browserError || result.wentBack || who.offline || doorLog(who).length <= (who.heldRead ?? 0)) return result;
  const back = await perform(who, { kind: 'back' });
  return back.dialog ? result : { ...back, wentBack: true, held: [...result.held, ...back.held], said: [...result.said, ...back.said], told: [...result.told, ...back.told], spaces: [...(result.spaces ?? []), ...(back.spaces ?? [])] };
}

/* Coming and going. */

async function shut(state) {
  if (state.session) {
    await runTool([`-s=${state.session}`, 'close'], { cwd: workDir(state.session), timeout: Math.min(10000, left()) });
    if (alive(state.browserPid)) kill(state.browserPid);
  }
  kill(state.doorPid);
  rmSync(memberFile(state.member, state.run), { force: true });
  // on Windows a folder in which a program still closes itself cannot go yet: a few more tries, and what stays harms nobody
  if (state.session) try { rmSync(join(home(), 'work', state.session), { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { /* it goes next time */ }
}

function startDoor(who) {
  return new Promise((done, failed) => {
    const child = spawn(process.execPath, [DOOR, JSON.stringify(who)], { detached: true, stdio: ['ignore', 'ignore', 'ignore', 'ipc'], windowsHide: true });
    const late = setTimeout(() => { child.kill(); failed(new Error('the door of the browser did not open')); }, 8000);
    child.once('message', ({ port, key }) => { clearTimeout(late); child.unref(); done({ port, key, pid: child.pid }); });
    child.once('error', failed);
  });
}

const originOf = (address) => {
  let url;
  try { url = new URL(address); } catch { refuse(`not an address: ${address}`); }
  if (!/^https?:$/.test(url.protocol)) refuse('only http and https addresses can be opened');
  return url.origin;
};

/** The name and the password for the window that the browser itself opens in front of a whole site. Out of the environment, for one address, and written nowhere. */
function gateOf(name, address) {
  if (!name) return null;
  const text = process.env[name], at = text?.indexOf(':') ?? -1;
  if (!text) refuse(`the variable ${name} is not set, or empty`);
  if (at < 1 || at === text.length - 1) refuse(`the variable ${name} does not hold "name:password"`);
  return { text, given: { username: text.slice(0, at), password: text.slice(at + 1), origin: originOf(address) } };
}
const GATE = 'a password window of the browser';

async function open(o) {
  if (!findTool()) refuse(MISSING);
  const gate = gateOf(o['gate-from-env'], o.address);
  const run = resolve(o.run);
  const from = process.cwd();
  const file = memberFile(o.member, run);
  const origins = [...new Set([o.address, ...o.also].map(originOf))];
  const places = placesOf(run, origins, o.window), real = isReal(places), most = o.most ?? (real ? 2 : 4);
  await inPace(run, places);
  if (o.files && !(existsSync(o.files) && statSync(o.files).isDirectory())) refuse(`--files: there is no folder ${o.files}`);
  if (o.state && !existsSync(o.state)) refuse(`--state: there is no file ${o.state}`);
  await withLock('places', async () => {
    for (const other of members()) if (!isIn(other) || leftBehind(other)) await shut(other);
    const inside = members().filter((m) => m.run === run).map((m) => m.member);
    if (inside.includes(o.member)) refuse(`${o.member} is in already: "close ${o.member}" first`);
    const before = members().find((m) => m.member === o.member && m.from === from);
    if (before) refuse(`a ${o.member} of another check from this folder is still in (${before.run}). If that check is over: close --run "${before.run}" ${o.member}`);
    if (inside.length >= most) refuse(`${inside.length} are in (${inside.join(', ')}), and at most ${most} may be${real ? ' in a place where real people work' : ''}: "close" one first`);
    writeJson(file, { member: o.member, run, from, opening: process.pid });
  });
  const session = `ux-${createHash('sha1').update(run + home()).digest('hex').slice(0, 8)}-${o.member}`;
  /* what this browser sees is of this browser: what an earlier one of the same person saw may be somebody else's by now */
  const state = { member: o.member, run, from, session, origins, real, eyes: randomBytes(6).toString('hex'), open: origins.filter((at) => places[at].level === 'trial'), ...(o.window ? { window: true } : {}), opening: process.pid };
  try {
    folder(run, 'shots');
    folder(run, 'results');
    peopleDir(run, o.member);
    const work = workDir(session);
    const heldLog = join(work, 'held.jsonl');
    const door = await startDoor({ file, log: heldLog, origins, run, member: o.member, eyes: state.eyes, window: !!o.window, open: state.open });
    state.doorPid = door.pid;
    writeJson(file, state);
    const device = DEVICES[o.device];
    const viewport = { width: Math.round((device.width * 100) / o.zoom), height: Math.round((device.height * 100) / o.zoom) };
    const scale = Math.min((device.scale * o.zoom) / 100, 1500 / Math.max(viewport.width, viewport.height));
    writeFileSync(join(work, 'config.json'), JSON.stringify({
      outputDir: 'out',
      browser: {
        browserName: 'chromium',
        launchOptions: { ...browserFor({ window: o.window }), proxy: { server: `http://127.0.0.1:${door.port}` }, args: ['--force-webrtc-ip-handling-policy=disable_non_proxied_udp'] },
        contextOptions: { viewport, deviceScaleFactor: scale, hasTouch: device.touch, isMobile: device.touch, ignoreHTTPSErrors: !real, ...(real ? { serviceWorkers: 'block' } : {}), colorScheme: o.dark ? 'dark' : 'light', ...(o.lang ? { locale: o.lang } : {}), ...(o.state ? { storageState: resolve(o.state) } : {}) }
      }
    }), { mode: 0o600 });
    const opened = await runTool([`-s=${session}`, '--config=config.json', 'open', 'about:blank'], { cwd: work, timeout: Math.min(25000, left()) });
    state.browserPid = Number(/opened with pid (\d+)/.exec(opened.out)?.[1] ?? 0);
    if (opened.failed || !state.browserPid) {
      throw new Error(/not installed|Executable doesn't exist/.test(opened.out) ? 'The browser is missing. Install it with: playwright-cli install-browser chromium'
        : `the browser did not open: ${(/Error: (.*)/.exec(opened.out)?.[1] ?? opened.out).slice(0, 300)}`);
    }
    const ready = await inBrowser(state, `async page => { await (${setup})(page, ${JSON.stringify({ origins, script: String(inEveryDocument), places: placesOf(run, origins, o.window, state.eyes), ...(real ? { book: `http://127.0.0.1:${door.port}${door.key}`, eyes: state.eyes, ...IN_REAL } : {}), ...atTheDoor(state, places, o.state) })}, { judge: ${judge}, frame: ${frame}, lastLook: ${lastLook}, insideOf: ${insideOf}, readHeads: ${readHeads}, notePressed: ${notePressed} });
      ${gate ? `await page.context().setHTTPCredentials(${JSON.stringify(gate.given)});` : ''}
      return await page.goto(${JSON.stringify(o.address)}, { timeout: 20000 }).then((r) => (r?.status() === 401 && /basic|digest/i.test(r.headers()['www-authenticate'] ?? '') ? ${JSON.stringify(GATE)} : true), (e) => { const held = page.context().__ux.sent.findLast((s) => !s.go && s.kind !== 'counts'); return held ? 'it leads to ' + held.what + ', which may change something for real people, and that is held by this check' : e.message.split('\\n')[0]; }); }`);
    let went = null;
    try { went = JSON.parse(ready.out); } catch { /* a window of the system, or a failure */ }
    const dialog = went === null && !ready.late ? await dialogOf(state) : null;
    if (went === null && !dialog) went = failure(ready);
    if (went === GATE) throw new Error(gate ? `the name or the password in ${o['gate-from-env']} was not taken at ${gate.given.origin}` : `${GATE} stands in front of ${originOf(o.address)}: open again with --gate-from-env NAME, where the variable NAME holds "name:password" (in a round of the guard: "gate": "NAME"). Ask the person for it, and never write it down`);
    if (!dialog && went !== true) {
      const to = doorLog(state).map((h) => new URL(h.url).origin).find((at) => !origins.includes(at));
      throw new Error(to && /TUNNEL|ABORTED/.test(went) ? `the address leads to ${to}, which was not given. If that is the same product: --address ${to}` : `the address did not open: ${went}`);
    }
    Object.assign(state, { opening: undefined, device: o.device, hands: o.hands ?? 'both', touch: device.touch, files: o.files ? resolve(o.files) : null, patience: { moves: o.moves, wrong: o.wrong }, viewport, scale, shot: null, heldRead: 0 });
    if (dialog) state.dialog = dialog;
    writeJson(file, state);
    writeJson(seenFile(o.member, run), { member: o.member, run, from, at: Date.now() });
    const record = recordOf(run, o.member);
    record.sessions.push({ at: new Date().toISOString(), device: o.device, hands: state.hands, zoom: o.zoom, lang: o.lang, dark: !!o.dark, address: o.address, origins, signedIn: !!o.state, ...(gate ? { gate: o['gate-from-env'] } : {}) });
    // which version is there, for whoever reads the run: a place that others may update while somebody works in it, and no copy on this computer
    const noted = places[origins[0]].level !== 'trial' || !isHere(origins[0]) ? noteServed(run, origins[0], Date.now(), gate?.text) : null;
    let first = dialog ? { dialog } : await perform(state, { kind: 'wait', seconds: 0 });
    if (first.dialog) state.dialog = first.dialog;
    const kept = first.dialog ? null : keepPicture(state, first);
    keepSaid(state, record, first, record.between, { at: new Date().toISOString(), act: 'open', after: kept });
    writeJson(file, state);
    keepRecord(run, o.member, record);
    await noted;
    if (state.expelled) { await shut(state); return record.between.at(-1).told ?? []; }
    sweep(state);
    return [`${o.member} is in, on the ${o.device}`, ...(o.window ? ['the window is open on the screen: the person comes in there by themselves, and you type nothing. When they say that they are in: state, and close'] : []), ...(real ? [`a real place: ${origins.filter((at) => places[at].level !== 'trial').map((at) => `${at} (${places[at].level === 'space' ? inWords(places[at].space) : places[at].level === 'own' ? `looking, and records of this check with "${places[at].mark}" in them` : 'looking only'})`).join(', ')}. ${origins.some((at) => places[at].level === 'space') ? 'What really pays, what is of another business and what is of the whole system is held.' : 'What pays, sends, erases or would be saved there is held.'} Is it a place for trying? audit.mjs place`] : []), ...[copyInWords(run, origins)].filter(Boolean), ...toldInside(first), kept ? `picture: ${kept}` : pageLine(state)];
  } catch (error) {
    await shut(state);
    if (gate) error.message = [gate.text, gate.given.password, Buffer.from(gate.text).toString('base64')].reduce((text, secret) => text.split(secret).join('[hidden]'), error.message);
    throw error;
  }
}

/* What is written down. */

function keepPicture(who, result) {
  if (!result.png) return who.shot;
  const shots = folder(who.run, 'shots');
  for (let n = readdirSync(shots).filter((f) => new RegExp(`^${who.member}-\\d+\\.png$`).test(f)).length + 1; ; n += 1) {
    const file = join(shots, `${who.member}-${String(n).padStart(3, '0')}.png`);
    try { closeSync(openSync(file, 'wx', 0o600)); } catch (error) { if (error.code === 'EEXIST') continue; throw error; }
    writeFileSync(file, Buffer.from(result.png, 'base64'));
    who.shot = file;
    return file;
  }
}

/* what a person is told of something that did not go out */
const HELD = {
  write: 'have been saved in the product', unread: 'have gone to the product, and the check cannot read what it is', erase: 'have been deleted', pay: 'have been a payment or an order',
  send: 'have been sent to somebody', contact: 'have left a name\'s mail or phone with the shop, which writes to whoever left in the middle'
};
const UNSEEN = 'held by this check: the record was made here but was not seen with its mark yet in this browser, or not since an erasing went out for it, so it is not sure that it is ours. Open it once on the screen and try again';
const FIRST = 'held by this check: one record of this kind was made here already, and nobody has seen yet that it can be removed. A second one is made only after that. It did not go out, and what the page says of it now is not its fault';
const THEIRS = 'held by this check: the product showed that this record was there before the check, so it belongs to somebody. Nobody of the check changes or removes it any more. Leave it, and write down what you saw and where';
const LATE = 'held by this check: the product has not finished answering what it knows of this record, and that may say whose it is. Wait a moment and try again';
const GUEST = 'held by this check: it would have changed the customer of this record, and the product has not shown yet that this customer is the check\'s own. Open the record once on the screen, where its customer is seen, and try again';
const UNSURE = 'held by this check: a person is erased only after the product showed the moment at which they came into being, and it did not. Open their card once on the screen and try again. If it is held again they stay, and whoever has the system removes them: write that down';

const STRANGER = (fields) => `held by this check: it would have given the record what is not one of the check's own (${fields.join(', ')}). By a name without the mark, a phone, a mail or a number the product may find a real customer and write over them. Use those that your card gives. Whoever leads this check names another one with audit.mjs place --ours`;

const FIELD = (fields) => `held by this check: nobody of the check knows yet what this does in the product: ${fields.join(', ')}. It did not go out, and what the page says of it now is not its fault. Go on without it where you can, and write down what you wanted. Whoever leads this check looks it up in the form or in the code, and opens it when it only keeps a value: audit.mjs place URL --fields "${fields.join(', ')}" --says "where that stands"`;

const BESIDE = (fields) => `held by this check: with the record of the check something else would have been touched, which is not its own, or something would have been paid, sent, shown to everybody or put away: ${fields.join(', ')}. It did not go out, and what the page says of it now is not its fault. Nobody gets further here: go on without it, and write down what you wanted`;

/** What went out to a real place and what was held: counted in the record. The records that were made there stand in the book already (keeper.mjs). */
function keepSent(who, record, result) {
  for (const [origin, pages] of result.pages ?? []) keepPace(who.run, origin, { pages });
  for (const [origin, slow] of result.slow ?? []) keepPace(who.run, origin, { slow });
  record.sent ??= {};
  countSent(record.sent, result.sent ?? []);
  const fieldsOf = (kind) => [...new Set(result.sent.filter((s) => s.kind === kind && !s.space).flatMap((s) => s.fields ?? []))];
  const told = [...new Set((result.sent ?? []).filter((s) => !s.go && !s.space && (HELD[s.kind] || ['unseen', 'first', 'whose', 'field', 'beside', 'theirs', 'unsure', 'guest', 'late'].includes(s.kind))).map((s) => s.kind))]
    .map((kind) => (kind === 'unseen' ? UNSEEN : kind === 'first' ? FIRST : kind === 'theirs' ? THEIRS : kind === 'unsure' ? UNSURE : kind === 'guest' ? GUEST : kind === 'late' ? LATE : kind === 'whose' ? STRANGER(fieldsOf(kind)) : kind === 'field' ? FIELD(fieldsOf(kind)) : kind === 'beside' ? BESIDE(fieldsOf(kind)) : `held by this check, because real people use this place: it would ${HELD[kind]}. It did not go out, and nobody gets further here. What the page says of it now is not its fault`));
  const copy = told.length ? copyInWords(who.run, who.origins) : null;
  return [...(result.slow?.length ? [SLOW] : []), ...told, ...(copy ? [copy] : [])];
}

/** Puts into an entry what the page said, and returns the lines that the person is told. */
function keepSaid(who, record, result, into, entry) {
  const door = doorLog(who);
  const fresh = door.slice(who.heldRead ?? 0);
  who.heldRead = door.length;
  const held = [...(result.held ?? []), ...fresh];
  /* where to, and not what was sent with it */
  for (const h of held) {
    const to = h.url.split(/[?#]/)[0];
    if (record.outside.length < 500 && !record.outside.includes(to)) record.outside.push(to);
  }
  const tell = [...toldInside(result), ...keepSent(who, record, result)];
  const origin = (url) => new URL(url).origin;
  const led = new Set(held.filter((h) => h.navigation || (result.wentBack && !h.frame)).map((h) => origin(h.url)));
  for (const o of led) tell.push(`this leads outside: ${o} - it is not opened`);
  for (const o of new Set(held.filter((h) => h.frame).map((h) => origin(h.url)))) tell.push(`part of this page comes from outside and is not shown: ${o}`);
  for (const what of new Set(result.told ?? [])) {
    if (what === 'file') {
      const names = who.files ? readdirSync(who.files).filter((f) => !f.startsWith('.')) : [];
      tell.push(names.length ? `the page asks for a file. You have: ${names.join(' | ')}  (choose ${who.member} "<name>")` : 'the page asks for a file, and you have none to give');
    } else if (what === 'picker') tell.push('the page opened a window of files of the system, which this check cannot play: it was closed');
    else if (what === 'print') tell.push('the window for printing opened; you close it and nothing was printed');
    else if (what.startsWith('program')) tell.push(`this opens another program of the device (${what.slice(8)}), outside this check`);
    else tell.push(`a file was downloaded: ${what.slice(9)}`);
  }
  if (result.choices) tell.push(`the cursor is on a list: ${result.choices.join(' | ')}  (choose ${who.member} "<one of them>")`);
  if (result.newTab) tell.push('a new tab opened, and you are in it ("back" returns)');
  if (result.browserError && !result.wentBack) tell.push('the browser cannot show the page: there is no connection');
  const out = [...new Set((result.sent ?? []).filter((x) => x.kind !== 'counts').map((x) => `${x.go ? 'went out' : 'held'}: ${x.what}`))];
  /* the same for a program that walks and does not read the words: what the person's act sent to a real place, and what was learnt of the business of the check */
  const acts = who.real ? (result.sent ?? []).filter((x) => !['counts', 'itself', 'read', 'free'].includes(x.kind)).map(({ go, kind, what }) => ({ go, kind, what })) : [], came = [...new Set((result.spaces ?? []).map((s) => s.kind))];
  into.push({ ...entry, ...(out.length ? { sent: out } : {}), ...(acts.length ? { acts } : {}), ...(came.length ? { came } : {}), ...(result.said?.length ? { said: result.said } : {}), ...(tell.length ? { told: tell } : {}) });
  return tell;
}

const openJob = (record) => record.jobs.find((j) => !j.end) ?? null;
const leftLine = (job) => (job ? `left: ${Math.max(0, job.movesAllowed - job.moves)} of ${job.movesAllowed} moves, ${Math.max(0, job.wrongAllowed - job.wrong)} of ${job.wrongAllowed} wrong turns` : 'left: no job is open');
const pageLine = (who, result = {}) => (who.dialog
  ? `page: a window of the system asks (${who.dialog.kind}): "${who.dialog.message}"  -> answer ${who.member} ok|cancel${who.dialog.kind === 'prompt' ? ' "<text>"' : ''}`
  : `page: ${result.loading ? 'still loading' : 'ready'}`);

/** Ends a job that has used up its patience, and says so. */
function spent(job) {
  const why = job.moves >= job.movesAllowed ? 'no moves left' : job.wrong >= job.wrongAllowed ? 'no wrong turns left' : null;
  if (!why || job.end) return [];
  job.end = { how: 'gaveup', sentence: why, auto: true, at: new Date().toISOString() };
  return [`the job ${job.name} ended as gaveup: ${why}. Say in one sentence how it went: end <you> gaveup "<sentence>"`];
}

const inNow = (member, run) => {
  const who = whose(member, { run });
  if (!who || who.opening) refuse(`${member} is not in: "open" first`);
  if (!alive(who.doorPid) || !alive(who.browserPid)) refuse(`the browser of ${member} is gone: "close ${member}" and "open" again`);
  return who;
};

/** Holds a member for one command: what was changed in it is written when the command ends. */
const withMember = ({ member, run }, work) => withLock(`member-${placeOf(member, inNow(member, run).run)}`, async () => {
  const who = inNow(member, run);
  const record = recordOf(who.run, member);
  try { return await work(who, record, openJob(record)); } finally {
    writeJson(memberFile(member, who.run), who);
    keepRecord(who.run, member, record);
    if (who.expelled) await shut(who);
  }
});

/* The keys of a person. The keyboard of one finger has two of them. */
const KEYS = ['Tab', 'Shift+Tab', 'Enter', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape', 'Backspace', 'PageUp', 'PageDown', 'Home', 'End', 'SelectAll'];
function keyOf(name, hands) {
  if (!KEYS.includes(name)) refuse(`no such key: ${name}. The keys: ${KEYS.join(', ')}`);
  if (hands === 'finger' && !['Enter', 'Backspace', 'SelectAll'].includes(name)) refuse('with a finger there is no such key: you have Enter, Backspace and SelectAll');
  return name === 'SelectAll' ? 'ControlOrMeta+a' : name;
}

async function touch(o) {
  return withMember(o, async (who, record, job) => {
    if (!job) refuse(`no job is open: job ${o.member} <name> first`);
    if (o.command === 'answer') { if (!who.dialog) refuse('no window of the system is open'); } else if (who.dialog) refuse(pageLine(who).slice(6));
    if (who.hands === 'keyboard' && (o.command === 'press' || o.command === 'scroll')) refuse(`you use the keyboard alone: "${o.command}" is not yours, only "key", "type" and "choose"`);
    const at = (p) => `${Math.round(p.x * who.scale)},${Math.round(p.y * who.scale)}`;
    const entry = { at: new Date().toISOString(), act: o.command, before: who.shot };
    for (const k of ['words', 'text', 'key', 'way', 'seconds', 'what', 'twice', 'over', 'times']) if (o[k] !== undefined) entry[k] = o[k];
    const finish = (said, result = {}) => {
      job.moves += 1;
      return [...said, ...(result.png ? [`picture: ${entry.after}`] : who.shot ? [`picture: ${who.shot}`] : []), ...(ends => [...ends])(spent(job)), leftLine(job), pageLine(who, result)];
    };

    const moves = job.moves;
    try {
      let order;
      if (o.command === 'press') {
        let point;
        if (o.at) {
          const { width, height } = who.viewport;
          if (o.at.x >= width * who.scale || o.at.y >= height * who.scale) refuse(`that point is not on the picture, which is ${Math.floor(width * who.scale)} by ${Math.floor(height * who.scale)}`);
          point = { x: o.at.x / who.scale, y: o.at.y / who.scale };
          entry.point = `${o.at.x},${o.at.y}`;
        } else {
          const read = await perform(who, { kind: 'words' });
          if (read.dialog) { who.dialog = read.dialog; return finish([]); }
          const places = findWords(read.groups, o.words);
          if (places.length > 1) {
            job.entries.push({ ...entry, note: `stands in ${places.length} places` });
            return [`"${o.words}" stands in ${places.length} places, nothing was touched. Choose one:`, ...places.map((p) => `  press ${o.member} --at ${at(p)}`), leftLine(job)];
          }
          if (places.length === 0) {
            job.entries.push({ ...entry, note: 'not in the picture' });
            return finish([`"${o.words}" is not in the picture`]);
          }
          [point] = places;
          entry.point = at(point);
        }
        order = { kind: who.touch ? 'tap' : 'click', ...point, ...(o.twice ? { twice: true } : {}) };
      } else if (o.command === 'key') order = { kind: 'key', key: keyOf(o.key, who.hands), ...(o.times ? { times: o.times } : {}) };
      else if (o.command === 'choose') {
        const names = who.files ? readdirSync(who.files).filter((f) => !f.startsWith('.')) : [];
        order = { kind: 'choose', text: o.what, ...(names.includes(o.what) ? { file: join(who.files, o.what) } : {}) };
        if (!order.file && /[\\/]/.test(o.what)) refuse('choose takes a name, not a path');
      } else if (o.command === 'answer') {
        const answered = await tool(who, ...(o.way === 'ok' ? ['dialog-accept', ...(o.text === undefined ? [] : ['--', o.text])] : ['dialog-dismiss']));
        sweep(who);
        if (answered.failed) throw new Error(failure(answered));
        delete who.dialog;
        order = { kind: 'wait', seconds: 1 };
      } else order = { kind: o.command, ...(o.text === undefined ? {} : { text: o.text }), ...(o.way ? { way: o.way } : {}), ...(o.over ? { over: true } : {}), ...(o.seconds ? { seconds: o.seconds } : {}) };

      if (o.command === 'turn') who.viewport = { width: who.viewport.height, height: who.viewport.width };
      if (o.command === 'net') who.offline = o.way === 'off';
      let result = await perform(who, order);
      if (!result.dialog) result = await andBack(who, result);
      if (result.dialog) {
        who.dialog = result.dialog;
        job.entries.push({ ...entry, told: [pageLine(who)] });
        return finish([]);
      }
      if (result.noField) { entry.note = 'no field was open'; }
      if (result.chosen === false) {
        job.entries.push({ ...entry, note: 'nothing to choose from' });
        return finish([order.file ? 'no field of the page asks for a file now' : `there is no open list with "${o.what}" in it`]);
      }
      if (result.tabChanged) await tool(who, 'tab-select', String(result.tabs - 1));
      entry.after = keepPicture(who, result);
      const tell = keepSaid(who, record, result, job.entries, entry);
      return finish([...(result.noField ? ['nothing is written: the cursor is in no field'] : []), ...tell], result);
    } catch (error) {
      /* a page that does not answer leaves its trace, and nobody tries it for ever */
      if (!(error instanceof UsageError) && job.moves === moves) {
        job.moves += 1;
        job.entries.push({ ...entry, failed: error.message });
        spent(job);
      }
      throw error;
    }
  });
}

/** Before a member leaves a real place: a record that was made there a moment ago is written down too. A window of the system that nobody answered is closed first: behind it the page stands still. */
async function lastWord(who) {
  if (!who.real || !isIn(who)) return;
  try {
    let result = who.dialog ? { dialog: who.dialog } : await perform(who, { kind: 'drain' });
    for (let n = 0; n < 3 && result.dialog; n += 1) {
      await tool(who, 'dialog-dismiss');
      result = await perform(who, { kind: 'drain' });
    }
    if (result.dialog) return;
    const record = recordOf(who.run, who.member);
    keepSent(who, record, result);
    keepRecord(who.run, who.member, record);
  } catch { /* the browser is gone, and what it knew with it */ }
}

/* The other commands. */

const commands = {
  open,

  job: (o) => withMember(o, async (who, record, job) => {
    if (job) refuse(`the job ${job.name} is still open: "end" it first`);
    let result = who.dialog ? { dialog: who.dialog } : await perform(who, { kind: 'look' });
    if (result.dialog) who.dialog = result.dialog;
    const fresh = { name: o.job, device: who.device, hands: who.hands, movesAllowed: allowed(who.patience?.moves, o.moves, 40), wrongAllowed: allowed(who.patience?.wrong, o.wrong, 4), moves: 0, wrong: 0, startedAt: new Date().toISOString(), entries: [] };
    record.jobs.push(fresh);
    const shot = keepPicture(who, result);
    const tell = keepSaid(who, record, result, fresh.entries, { at: fresh.startedAt, act: 'begin', after: shot });
    return [...tell, ...(shot ? [`picture: ${shot}`] : []), leftLine(fresh), pageLine(who, result)];
  }),

  look: (o) => withMember(o, async (who, record, job) => {
    if (who.dialog) return [...(who.shot ? [`picture: ${who.shot}`] : []), leftLine(job), pageLine(who)];
    const result = await perform(who, { kind: 'look' });
    if (result.dialog) { who.dialog = result.dialog; return [`picture: ${who.shot}`, leftLine(job), pageLine(who)]; }
    const shot = keepPicture(who, result);
    const tell = keepSaid(who, record, result, job?.entries ?? record.between, { at: new Date().toISOString(), act: 'look', after: shot });
    return [...tell, `picture: ${shot}`, leftLine(job), pageLine(who, result)];
  }),

  note: (o) => withMember(o, async (who, record, job) => {
    if (!job) refuse('no job is open');
    job.wrong += 1;
    job.entries.push({ at: new Date().toISOString(), act: 'note', note: o.note, picture: who.shot });
    return [...spent(job), leftLine(job)];
  }),

  end: (o) => withMember(o, async (who, record, job) => {
    const last = job ?? record.jobs.at(-1);
    if (!job && !(last?.end?.auto && o.how === 'gaveup')) refuse(last?.end?.auto ? 'this job ran out of patience: only "gaveup" can be said of it' : 'no job is open');
    last.end = { how: o.how, sentence: o.sentence, at: new Date().toISOString() };
    return [`${last.name} ended: ${o.how}. ${last.moves} moves, ${last.wrong} wrong turns`];
  }),

  'fill-secret': (o) => withMember(o, async (who, record, job) => {
    const name = o.made ? `made up for ${o.made}` : o['from-env'];
    const value = o.made ? passwordOf(who.run, o.made) : process.env[name];
    if (!value) refuse(`the variable ${name} is not set, or empty`);
    if (who.dialog) refuse(pageLine(who).slice(6));
    const result = await perform(who, { kind: 'secret', text: value }, value);
    if (result.noField) refuse('the cursor is in no field: press into the field first');
    const shot = result.dialog ? who.shot : keepPicture(who, result);
    keepSaid(who, record, result, job?.entries ?? record.between, { at: new Date().toISOString(), act: 'fill-secret', from: name, after: shot });
    return ['written into the field that has the cursor', `picture: ${shot}`];
  }),

  state: (o) => withMember(o, async (who, record) => {
    const file = resolve(o.save);
    if (who.real && !file.startsWith(join(who.run, sep))) refuse(`in a real place what lets a person in stays in the folder of the run, and goes with it: --save "${join(who.run, `${who.member}.json`)}"`);
    const saved = await tool(who, 'state-save', file);
    sweep(who);
    if (saved.failed || !existsSync(file)) throw new Error(failure(saved));
    chmodSync(file, 0o600);
    const heard = await noteUnread(who, placesOf(who.run, who.origins, who.window, who.eyes), file, () => perform(who, { kind: 'drain' }));
    keepState(who, file);
    return [...(heard ? [...toldInside(heard), ...keepSent(who, record, heard)] : []), `the signed-in state is saved: ${file}${process.platform === 'win32' ? ' (Windows has no mode 0600: keep the folder your own)' : ''}`];
  }),

  async record(o) {
    const run = lastOf(o.member, o)?.run ?? refuse(`no record of ${o.member}`);
    const record = recordOf(run, o.member);
    if (o.json) return [JSON.stringify(record, null, 2)];
    const out = [`record of ${o.member}  (${logFile(run, o.member)})`];
    const entry = (e, i) => {
      out.push(`${i + 1}. ${e.at.slice(11, 19)} ${e.act} ${[e.words && `"${e.words}"`, e.text !== undefined && `"${e.text}"`, e.what && `"${e.what}"`, e.key, e.times && `x${e.times}`, e.way, e.point && `at ${e.point}`, e.twice && 'twice', e.over && 'over', e.from && `from ${e.from}`, e.note].filter(Boolean).join(' ')}`.trimEnd());
      for (const t of e.told ?? []) out.push(`     told: ${t}`);
      if (e.failed) out.push(`     failed: ${e.failed}`);
      for (const s of e.said ?? []) out.push(`     page: ${s}`);
      if (e.after ?? e.picture) out.push(`     picture: ${e.after ?? e.picture}`);
    };
    record.between.forEach(entry);
    for (const job of record.jobs) {
      out.push('', `== ${job.name} (${job.device}, ${job.hands}): ${job.moves} of ${job.movesAllowed} moves, ${job.wrong} of ${job.wrongAllowed} wrong turns, from ${job.startedAt}`);
      job.entries.forEach(entry);
      out.push(job.end ? `ended ${job.end.how}: ${job.end.sentence}` : 'still open');
    }
    if (record.outside.length) out.push('', 'held back, outside the addresses that were given (--also opens one):', ...record.outside.slice(0, 40).map((u) => `  ${u}`));
    return out;
  },

  async strip(o) {
    const run = lastOf(o.member, o)?.run ?? refuse(`no record of ${o.member}`);
    const job = recordOf(run, o.member).jobs.findLast((j) => j.name === o.job) ?? refuse(`${o.member} has no job ${o.job}`);
    const shots = [...new Set(job.entries.map((e) => e.after).filter((f) => f && existsSync(f)))];
    if (!shots.length) refuse('this job has no pictures');
    const file = join(folder(run, 'shots'), `${o.member}-${o.job}-strip.png`);
    const some = shots.length <= 24 ? shots : [...shots.slice(0, 12), ...shots.slice(-12)];
    writeFileSync(file, encode(row(some.map((f) => decode(readFileSync(f))))));
    return [`${some.length} of ${shots.length} pictures`, file];
  },

  async close(o) {
    const everybody = members();
    const going = o.all ? everybody.filter((m) => (o.run ? m.run === resolve(o.run) : m.from === process.cwd())) : [whose(o.member, o) ?? refuse(`${o.member} is not in`)];
    for (const who of going) { await lastWord(who); await shut(who); }
    const said = [going.length ? `closed: ${going.map((m) => m.member).join(', ')}` : 'nobody was in'];
    const others = everybody.length - going.length;
    if (o.all && others) said.push(`${others} of another check still in, and left alone: "list" says whose`);
    return said;
  },

  async list() {
    const all = members();
    return all.length ? all.map((m) => `${m.member}  ${m.opening ? 'opening' : isIn(m) ? m.device : 'gone'}  ${m.run}`) : ['nobody is in'];
  }
};

export const run = (order) => (commands[order.command] ?? touch)(order);
