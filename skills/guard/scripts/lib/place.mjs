// A fresh place for each way: a clone of the copy that is there for trying, the product started in it on a port that nobody has, and all of it gone when the way is over.
import { spawn, spawnSync } from 'node:child_process';
import { closeSync, constants, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, rmSync, statSync } from 'node:fs';
import { cp } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { Problem, pause } from '../../../ux-audit/scripts/lib/base.mjs';
import { freePorts, isFree } from '../../../ux-audit/scripts/lib/ports.mjs';
import { holdsSecret, hostOf, isReal, plainlySecret, verdictOf } from '../../../ux-audit/scripts/lib/secrets.mjs';

const windows = process.platform === 'win32';
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

/** Would the product reach something real with it? The address of a real place, or a key that works. */
const leadsOut = (name, value) => isReal(verdictOf(name, value)) && (Boolean(hostOf(value)) || /_live_/i.test(value) || plainlySecret(value));

/** The settings in a copy that lead to a real place, by their names alone. */
export function settingsThatLeadOut(folder) {
  const found = [];
  const go = (at, deep) => {
    for (const d of readdirSync(at, { withFileTypes: true })) {
      if (d.isDirectory() && deep < 3 && !d.name.startsWith('.') && !['node_modules', 'vendor', 'dist', 'build'].includes(d.name)) go(path.join(at, d.name), deep + 1);
      if (!d.isFile() || !/^(\.env(\..+|rc)?|\.dev\.vars)$/.test(d.name) || /example|sample|template|dist$/i.test(d.name)) continue;
      const file = path.join(at, d.name);
      for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
        const [, name, value] = /^\s*(?:export\s+)?([A-Za-z_][\w.-]{0,80})\s*[=:]\s*(.*)$/.exec(line) ?? [];
        if (name && leadsOut(name, value.replace(/^(['"`])([^]*)\1\s*$/, '$2'))) found.push(`${name} (${path.relative(folder, file).split(path.sep).join('/')})`);
      }
    }
  };
  go(folder, 0);
  return found;
}

/** Nothing is ever started in the project itself, nor with settings that lead to where real people are. */
export function checkCopy(folder, root) {
  if (!existsSync(folder) || !statSync(folder).isDirectory()) throw new Problem(`${folder} is not a folder`);
  const [copy, project] = [folder, root].map((f) => realpathSync.native(path.resolve(f))), holds = (a, b) => { const way = path.relative(a, b); return !way || (!way.startsWith('..') && !path.isAbsolute(way)); };
  if (holds(copy, project) || holds(project, copy)) throw new Problem(`${folder} is not a copy: it is the project itself, or stands in it or around it. The guard starts the product only in a copy that stands elsewhere, with settings that you wrote for it`);
  const real = settingsThatLeadOut(copy);
  if (real.length) throw new Problem(`the settings of the copy lead to a real place, or hold a key that works: ${real.join(', ')}. A copy for trying gets settings that you wrote yourself, with a database of its own`);
}

/** What the product gets of what this shell knows: no key and no address of anything real. */
const surroundings = () => Object.fromEntries(Object.entries(process.env).filter(([name, value]) => !(isReal(verdictOf(name, value)) && (/KEY|SECRET|TOKEN|PASS|CREDENTIAL|PRIVATE|DSN/i.test(name) || leadsOut(name, value)))));

/** The last that it said, without a line that may hold a key. */
function lastWords(file) {
  const lines = existsSync(file) ? readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim()).slice(-8) : [];
  return lines.map((l) => `  ${holdsSecret(l) || leadsOut('x', l) ? '(a line that may hold a key)' : l.slice(0, 200)}`).join('\n');
}

const listens = (port) => new Promise((done) => {
  const socket = net.connect({ port, host: 'localhost' }), end = (said) => { socket.destroy(); done(said); };
  socket.setTimeout(1000, () => end(false));
  socket.once('connect', () => end(true)).once('error', () => end(false));
});
/** The first is the product and has to answer as a page does; the others have to listen. */
const answers = async (port, first) => { if (!first) return listens(port); try { await (await fetch(`http://localhost:${port}/`, { redirect: 'manual', signal: AbortSignal.timeout(5000) })).arrayBuffer(); return true; } catch { return false; } };

/** The program and everything that it started, by its own number. */
function tell(pid, signal) {
  if (windows) return spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true }).status === 0;
  try { process.kill(-pid, signal); return true; } catch { return false; }
}

const open = new Set();
/** For a stop in the middle: what was started goes, whatever happens. */
export const stopAll = () => { for (const place of [...open]) place.stopNow(); };

/** `NAME`, or `NAME=4600` for a product that knows its own port by heart. */
export const portsOf = (names) => names.map((text) => { const [name, port] = text.split('='); return { name, ...(port ? { port: Number(port) } : {}) }; });

/** `folder` a copy, `up` the command that starts the product in it, `ports` the variables from which it takes its ports. */
export async function placeOf({ folder, up, ports = ['PORT'], clones, ready = 120_000 }) {
  mkdirSync(clones, { recursive: true });
  const place = mkdtempSync(path.join(clones, 'place-')), clone = path.join(place, 'copy'), log = path.join(place, 'said.txt'), wanted = portsOf(ports);
  let child = null, over = false;
  const clear = () => rmSync(place, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  const me = {
    stopNow() { if (over) return; over = true; open.delete(me); if (child?.pid) { tell(child.pid, 'SIGTERM'); pause(200); tell(child.pid, 'SIGKILL'); } clear(); },
    async stop() {
      if (over) return;
      over = true;
      if (child?.pid) { tell(child.pid, 'SIGTERM'); for (let i = 0; i < 40 && child.exitCode === null && child.signalCode === null; i += 1) await wait(50); tell(child.pid, 'SIGKILL'); }
      open.delete(me);
      clear();
    },
  };
  open.add(me);
  try {
    await cp(folder, clone, { recursive: true, verbatimSymlinks: true, mode: constants.COPYFILE_FICLONE, filter: (from) => { const s = lstatSync(from); return !s.isSocket() && !s.isFIFO(); } });
    const taken = [];
    for (const { port } of wanted) if (port && !await isFree(port)) taken.push(port);
    if (taken.length) throw new Problem(`somebody listens at ${taken.join(', ')} already: the guard stops nobody. Stop it yourself if it is yours`);
    const free = await freePorts(wanted.length), given = wanted.map((w, i) => w.port ?? free[i]), out = openSync(log, 'a');
    child = spawn(up, { shell: true, cwd: clone, detached: !windows, windowsHide: true, stdio: ['ignore', out, out], env: { ...surroundings(), ...Object.fromEntries(wanted.map((w, i) => [w.name, String(given[i])])) } });
    closeSync(out);
    let ended = false;
    child.on('error', () => { ended = true; }).on('exit', () => { ended = true; });
    const until = Date.now() + ready;
    for (const [i, port] of given.entries()) {
      while (!await answers(port, i === 0)) {
        if (ended) throw new Problem(`the command ended by itself, and the product did not come up:\n  ${up}\n${lastWords(log)}`);
        if (Date.now() > until) throw new Problem(`nothing answered at the port that was given in ${wanted[i].name} within ${Math.round(ready / 1000)} seconds. Does the product take its port from there? --ports says from which variables, and "${wanted[i].name}=4600" gives a port that is written in it:\n  ${up}\n${lastWords(log)}`);
        await wait(150);
      }
    }
    // the helper of the shell may be over while the product runs on: only a product that nobody holds any more is a matter of ours
    if (ended) throw new Problem(`the command ended by itself and the product runs on without it, so the guard could not stop it. The command has to stay as long as the product does:\n  ${up}`);
    return { origins: given.map((p) => `http://localhost:${p}`), stop: me.stop };
  } catch (error) {
    await me.stop();
    throw error;
  }
}
