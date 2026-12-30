// One browser of `playwright-cli`, with a door before it: a context for each role, language and device, and one call for each visit.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Problem } from '../../../ux-audit/scripts/lib/base.mjs';
import { DEVICES } from '../../../ux-audit/scripts/lib/person/args.mjs';
import { IN_REAL, inEveryDocument, lastLook, setup } from '../../../ux-audit/scripts/lib/person/page.mjs';
import { frame, judge } from '../../../ux-audit/scripts/lib/person/real.mjs';
import { alive, kill } from '../../../ux-audit/scripts/lib/person/store.mjs';
import { MISSING, browserFor, findTool, runTool } from '../../../ux-audit/scripts/lib/person/tool.mjs';
import { doSteps, enter, leave, rest, stateOf, visit, visits } from './inside.mjs';
import { readCounts, readLow, readSums } from './more.mjs';
import { readScreen, showPlace } from './screen.mjs';

const DOOR = fileURLToPath(new URL('../../../ux-audit/scripts/lib/person/door.mjs', import.meta.url));
const FNS = `{ setup: ${setup}, judge: ${judge}, frame: ${frame}, script: ${JSON.stringify(String(inEveryDocument))}, lastLook: ${lastLook}, inReal: ${JSON.stringify(IN_REAL)}, rest: ${rest}, doSteps: ${doSteps}, visit: ${visit}, readScreen: ${readScreen}, showPlace: ${showPlace}, readSums: ${readSums}, readCounts: ${readCounts}, readLow: ${readLow} }`;

const openDoor = (file, log, origins) => new Promise((done, failed) => {
  const child = spawn(process.execPath, [DOOR, JSON.stringify({ file, log, origins })], { stdio: ['ignore', 'ignore', 'ignore', 'ipc'], windowsHide: true });
  const late = setTimeout(() => { child.kill(); failed(new Error('the door of the browser did not open')); }, 8000);
  child.once('message', ({ port }) => { clearTimeout(late); child.unref(); done({ port, pid: child.pid }); });
  child.once('error', failed);
});

/** The phone of the other maker: as large as the phone, in the browser that its maker allows there. */
const IPHONE = { ...DEVICES.phone, agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' };

export async function openBrowser({ folder, origins, engine = 'chromium' }) {
  if (!findTool()) throw new Problem(MISSING);
  const session = `quick-${process.pid}-${randomBytes(3).toString('hex')}`, work = join(folder, session);
  mkdirSync(work, { recursive: true, mode: 0o700 });
  const here = join(work, 'in'), log = join(work, 'held.jsonl');
  writeFileSync(here, session, { mode: 0o600 });
  /* WebKit goes to this computer's own addresses past a door as often as through it: there what is sent on is looked at request by request (`straight` in inside.mjs) */
  const straight = engine === 'webkit', door = straight ? null : await openDoor(here, log, origins);
  let pid = 0, codes = 0;
  const shut = () => {
    if (alive(pid)) kill(pid);
    if (door) kill(door.pid);
    // on Windows a folder in which a program still closes itself cannot go yet
    try { rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { /* it goes with the run */ }
  };
  writeFileSync(join(work, 'config.json'), JSON.stringify({ outputDir: 'out', browser: { browserName: engine, launchOptions: { ...(engine === 'chromium' ? { ...browserFor(), args: ['--force-webrtc-ip-handling-policy=disable_non_proxied_udp'] } : { headless: true }), ...(door ? { proxy: { server: `http://127.0.0.1:${door.port}` } } : {}) } } }), { mode: 0o600 });
  const opened = await runTool([`-s=${session}`, '--config=config.json', 'open', 'about:blank'], { cwd: work, timeout: 30000 });
  pid = Number(/opened with pid (\d+)/.exec(opened.out)?.[1] ?? 0);
  if (opened.failed || !pid) {
    shut();
    const missing = /not installed|Executable doesn't exist|install-browser/.test(opened.out);
    throw Object.assign(new Problem(missing ? `The browser is missing. Install it with: playwright-cli install-browser ${engine}` : `the browser did not open: ${(/Error: (.*)/.exec(opened.out)?.[1] ?? opened.out).slice(0, 300)}`), { missing });
  }

  /** One function in the tool. What it is given goes in a file, so that nothing of a person or a page is on a command line. */
  const call = async (fn, order, timeout = 45000) => {
    const name = `code-${codes += 1}.js`, file = join(work, name);
    writeFileSync(file, `async page => (${fn})(page, ${JSON.stringify(order)}, ${FNS})`, { mode: 0o600 });
    let ran;
    try { ran = await runTool([`-s=${session}`, '--raw', 'run-code', `--filename=${name}`], { cwd: work, timeout }); } finally { rmSync(file, { force: true }); }
    try { if (!ran.failed) return JSON.parse(ran.out); } catch { /* said below */ }
    throw Object.assign(new Error(ran.late ? 'the page did not answer in time' : `the browser could not do this: ${(/Error: (.*)/.exec(ran.out)?.[1] ?? 'no answer').replace(/https?:\/\/\S+/g, 'an address').slice(0, 200)}`), { late: ran.late, dead: !alive(pid) });
  };

  return {
    pid,
    async enter({ name, device, address, places, state, steps = [], locale }) {
      const { width, height, scale, touch, agent } = device === 'iphone' ? IPHONE : DEVICES[device], real = Object.values(places).some((p) => p.level !== 'trial');
      if (straight && real) throw new Problem('WebKit has no second hold here, so it is opened on a place for trying alone');
      const values = steps.map((s) => (s.secret ? { ...s, value: process.env[s.secret] ?? (() => { throw new Problem(`the variable ${s.secret} is not set, and ${name} comes in by it`); })() } : s));
      const said = await call(enter, { name, viewport: { width, height }, scale, touch, agent, straight, address, origins, places, real, state, locale, steps: values }, 90000);
      if (said.fell) throw new Error(values.reduce((text, s) => (s.value ? text.split(s.value).join('[hidden]') : text), said.fell));
      return said;
    },
    visit: (order) => call(visit, order),
    /** In one call. Fewer may come back than were asked for: whoever asks sees how many. */
    visits: (name, list, { stranger = false } = {}) => call(visits, { name, list, stranger }, 20000 + 45000 * list.length),
    stateOf: (name) => call(stateOf, { name }),
    leave: (name) => call(leave, { name }).catch(() => undefined),
    async close() {
      await runTool([`-s=${session}`, 'close'], { cwd: work, timeout: 10000 });
      shut();
    },
  };
}

/**
 * All that one look needs, as one browser: { browser, iphone }. In a place that real people use each device has a browser of its own: the last look
 * there is at everything that leaves the browser, so two that stand open in one would each judge, and write at its own screen, what the other sent.
 */
export async function openFor({ folder, place, devices, say = () => undefined }) {
  const on = devices.filter((d) => d !== 'iphone');
  if (!place.trial && on.length > 2) throw new Problem('a place that real people use is looked at on two devices at the most: name two in --devices');
  let browser = await openBrowser({ folder, origins: place.origins }), iphone = null;
  if (!place.trial && on.length > 1) try { browser = beside(browser, { [on[1]]: await openBrowser({ folder, origins: place.origins }) }); } catch (error) { await browser.close(); throw error; }
  /* never installed by itself: whoever has it gets it looked at, and to others it is said that it was not */
  if (devices.includes('iphone') && !place.trial) say('an iPhone is looked at in a place for trying alone');
  else if (devices.includes('iphone')) try { iphone = await openBrowser({ folder, origins: place.origins, engine: 'webkit' }); browser = beside(browser, { iphone }); } catch (error) { say(error.missing ? 'WebKit is not installed (playwright-cli install-browser webkit), so an iPhone is not looked at' : `an iPhone is not looked at: ${error.message}`); }
  return { browser, iphone: !!iphone };
}

/** Several browsers as one: `others` has one for a device, and whoever came in on that device is asked there. */
export function beside(one, others) {
  const home = new Map(), at = (name) => home.get(name) ?? one;
  return {
    pid: one.pid, enter: (order) => { home.set(order.name, others[order.device] ?? one); return at(order.name).enter(order); }, visit: (order) => at(order.name).visit(order), visits: (name, ...more) => at(name).visits(name, ...more),
    stateOf: (name) => at(name).stateOf(name), leave: (name) => at(name).leave(name), close: async () => { await Promise.all([one, ...Object.values(others)].map((b) => b.close())); },
  };
}

const GAP = 2000, REFUSED = 4;
/**
 * The same browser for whoever asks too fast: a refusal for haste is waited out and asked again, from then on one screen at a time and with a
 * pause between. After four refusals in a row the place is left alone, and every further visit comes back as `tired`.
 */
export function patient(browser, { wait = (ms) => new Promise((done) => { setTimeout(done, ms); }) } = {}) {
  const form = (url) => url?.replace(/\/+$/, '');
  let times = 0, row = 0, stopped = false, line = Promise.resolve();
  const inLine = (work) => { const mine = line.then(work); line = mine.catch(() => undefined); return mine; };
  const visits = async (name, list, options = {}) => {
    const all = [];
    while (all.length < list.length) {
      if (stopped) return [...all, { tired: true }];
      const slow = times > 0, some = slow ? [list[all.length]] : list.slice(all.length);
      const came = await (slow ? inLine(async () => { if (stopped) return [{ tired: true }]; await wait(GAP); return browser.visits(name, some, options); }) : browser.visits(name, some, options));
      if (came.at(-1)?.tired) return [...all, ...came];
      const at = came.findIndex((seen) => seen.haste);
      all.push(...(at < 0 ? came : came.slice(0, at)));
      if (at >= 0) {
        times += 1; row += 1;
        if (row >= REFUSED) stopped = true;
        else await (line = line.then(() => wait(Math.min(Math.max(came[at].haste.wait * 1000, 10_000 * row), 90_000))));
        continue;
      }
      row = 0;
      const last = all.at(-1);
      if (came.length < some.length || last.stuck || last.gone || (options.stranger && form(last.at) !== form(list[all.length - 1].url))) return all;
    }
    return all;
  };
  return { ...browser, visits, tired: () => stopped, haste: () => ({ times, stopped }) };
}
