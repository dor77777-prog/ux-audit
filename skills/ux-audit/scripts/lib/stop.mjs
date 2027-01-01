// Everything that a run opened is closed, also after it broke off: its people, and the servers whose numbers stand in RUN/pids.
// A number may belong to another program by now, so a program is signalled only when the system says that it began while the run was at work.
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pause, readJson } from './base.mjs';
import { backToNow } from './clock/command.mjs';
import { idleOf, members, sleepers } from './person/store.mjs';
import { run as call } from './programs.mjs';
import { wordsOf } from './words.mjs';

const PERSON = fileURLToPath(new URL('../person.mjs', import.meta.url));
const windows = process.platform === 'win32';
/** Seconds that two clocks of one computer may differ by: Linux counts a program's beginning from the start of the computer. */
const SLACK = 1;
const ASKED_MS = 5000, FIRM_MS = 3000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The numbers of programs that stand in the file. 0, 1 and whatever is no whole number is never a number to signal. */
export function numbersOf(text) {
  const numbers = new Set(), junk = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (/^[1-9]\d{0,9}$/.test(word) && Number(word) > 1) numbers.add(Number(word));
    else junk.push(word.slice(0, 20));
  }
  return { numbers: [...numbers], junk };
}

/** `ps -A -o pid=,ppid=,stat=,lstart=` in the C locale and in UTC: number → {ppid, started in seconds, ended}. */
export function tableOfPs(text) {
  const table = new Map();
  for (const line of text.split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\S+)\s+\w{3}\s+(\w{3})\s+(\d+)\s+(\d\d):(\d\d):(\d\d)\s+(\d{4})/.exec(line);
    if (!m) continue;
    const month = MONTHS.indexOf(m[4]);
    table.set(Number(m[1]), { ppid: Number(m[2]), started: month < 0 ? null : Date.UTC(+m[9], month, +m[5], +m[6], +m[7], +m[8]) / 1000, ended: m[3].startsWith('Z') });
  }
  return table;
}

const ON_WINDOWS = "Get-CimInstance Win32_Process | ForEach-Object { '{0} {1} {2}' -f $_.ProcessId, $_.ParentProcessId, $(if ($_.CreationDate) { $_.CreationDate.ToUniversalTime().ToString('o') }) }";

export function tableOfWindows(text) {
  const table = new Map();
  for (const line of text.split('\n')) {
    const m = /^\s*(\d+) (\d+) *(\S*)/.exec(line);
    if (!m) continue;
    const at = Date.parse(m[3].replace(/\.\d+/, ''));
    table.set(Number(m[1]), { ppid: Number(m[2]), started: Number.isNaN(at) ? null : at / 1000, ended: false });
  }
  return table;
}

/** Every program of the computer, or an empty table when the system does not say. */
function programs() {
  if (windows) {
    const said = call('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ON_WINDOWS], { timeout: 30_000 });
    return said.ok ? tableOfWindows(said.out) : new Map();
  }
  const said = call('ps', ['-A', '-o', 'pid=,ppid=,stat=,lstart='], { timeout: 30_000, env: { ...process.env, LC_ALL: 'C', TZ: 'UTC' } });
  return said.ok ? tableOfPs(said.out) : new Map();
}

/**
 * What is to be done with each number. `from` and `to` are the seconds in which a program of this run can have begun.
 * @returns {{stop: {pid, started, children}[], gone: number[], left: {pid, why}[]}}
 */
export function planOf(numbers, table, { from, to, own = process.pid }) {
  const above = new Set();
  for (let pid = own; pid > 0 && !above.has(pid); pid = table.get(pid)?.ppid ?? 0) above.add(pid);
  const stop = [], gone = [], left = [], taken = new Set();
  for (const pid of numbers) {
    const is = table.get(pid);
    const why = above.has(pid) ? 'own' : !is || is.ended ? null : is.started === null ? 'unknown' : is.started < from - SLACK ? 'before' : is.started > to + SLACK ? 'after' : 'ours';
    if (why === null) gone.push(pid);
    else if (why !== 'ours') left.push({ pid, why });
    else if (!taken.has(pid)) {
      taken.add(pid);
      const tree = [{ pid, started: is.started }];
      for (let i = 0; i < tree.length; i += 1) {
        for (const [child, c] of table) {
          // a child is never older than its parent: whoever is, holds the number of a parent that is long gone
          if (c.ppid !== tree[i].pid || c.ended || taken.has(child) || above.has(child) || c.started === null || c.started < tree[i].started - SLACK) continue;
          taken.add(child);
          tree.push({ pid: child, started: c.started });
        }
      }
      stop.push({ pid, started: is.started, children: tree.slice(1) });
    }
  }
  return { stop, gone, left };
}

/** Asks a program to go, or makes it go. */
function signal(pid, firm) {
  if (windows) call('taskkill', [...(firm ? ['/F'] : []), '/PID', String(pid)], { timeout: 10_000 });
  else try { process.kill(pid, firm ? 'SIGKILL' : 'SIGTERM'); } catch { /* it is gone, or not ours to signal: the table tells which */ }
}

/** Those of them that the system still shows, and that are the same program as before. */
export const stillThere = (members, table) => members.filter((m) => {
  const is = table.get(m.pid);
  return is && !is.ended && Math.abs(is.started - m.started) <= SLACK;
});

/** Asked first, and made to go after a few seconds. Returns who had to be made to, and who is still there. */
function end(members) {
  const wait = (ms, list) => {
    for (const until = Date.now() + ms; list.length && Date.now() < until;) {
      pause(200);
      const table = programs();
      if (table.size) list = stillThere(list, table);
    }
    return list;
  };
  for (const m of members) signal(m.pid, false);
  const firm = wait(ASKED_MS, members);
  for (const m of firm) signal(m.pid, true);
  return { firm: new Set(firm.map((m) => m.pid)), stays: new Set(wait(FIRM_MS, firm).map((m) => m.pid)) };
}

/** The seconds in which the servers of a run began: from its opening to the last writing of a number. */
function window(run, file) {
  const about = readJson(path.join(run, 'run.json'), {});
  // a run of an earlier version kept the minute alone
  const opened = Date.parse(about.opened ?? String(about.at ?? '').replace(' ', 'T'));
  return Number.isNaN(opened) ? null : { from: Math.floor(opened / 1000), to: Math.ceil(statSync(file).mtimeMs / 1000) };
}

function servers(run, say) {
  const file = path.join(run, 'pids');
  let text;
  try { text = readFileSync(file, 'utf8'); } catch { return { lines: [say('stop.no_server')], failed: false }; }
  const { numbers, junk } = numbersOf(text), lines = junk.map((word) => say('stop.junk', { word }));
  if (!numbers.length) return { lines: [...lines, say('stop.no_server')], failed: false };
  const during = window(run, file), table = programs();
  if (!during || !table.size) return { lines: [...lines, say(during ? 'stop.no_table' : 'stop.no_time', { numbers: numbers.join(', ') })], failed: true };
  const plan = planOf(numbers, table, during);
  const { firm, stays } = end(plan.stop.flatMap((s) => [s, ...s.children]));
  let failed = false;
  for (const { pid, children } of plan.stop) {
    const all = [pid, ...children.map((c) => c.pid)], still = all.filter((n) => stays.has(n));
    if (still.length) {
      failed = true;
      lines.push(say('stop.stays', { pid: still.join(', ') }));
      continue;
    }
    lines.push([say('stop.stopped', { pid }), ...(children.length ? [say('stop.children', { numbers: children.map((c) => c.pid).join(', ') })] : []), ...(all.some((n) => firm.has(n)) ? [say('stop.firmly')] : [])].join(', '));
  }
  lines.push(...plan.gone.map((pid) => say('stop.gone', { pid })), ...plan.left.map(({ pid, why }) => say('stop.left', { pid, why: say(`stop.why.${why}`) })));
  // Git Bash on Windows gives numbers of its own for `$!`, which the system does not know
  if (windows && plan.gone.length) lines.push(say('stop.windows'));
  return { lines, failed };
}

/** When the report is built: who of this run did not move for five minutes is closed, and who moved since is named. Whatever happens here, the report stands. */
export function closeIdle(run) {
  try {
    const mine = [...members(), ...sleepers()].filter((m) => m.run === path.resolve(run));
    const idle = mine.filter((m) => m.asleep || (!m.opening && !m.window && idleOf(m) > 5 * 60_000));
    const closed = idle.filter((m) => call(process.execPath, [PERSON, 'close', '--run', m.run, m.member], { timeout: 60_000 }).ok).map((m) => m.member);
    const stay = mine.map((m) => m.member).filter((name) => !closed.includes(name));
    return [...(closed.length ? [`people of this run who did not move for five minutes were closed: ${closed.join(', ')}`] : []),
      ...(stay.length ? [`people of this run are still in: ${stay.join(', ')}. Whoever is done is closed with: node "${PERSON}" close --all --run "${run}"`] : [])];
  } catch { return []; }
}

/** Closes the people of the run by the hands' own command, then stops its servers: {text, code}. */
export function stop(run, language) {
  const { say } = wordsOf(language ?? 'en');
  const people = call(process.execPath, [PERSON, 'close', '--all', '--run', run], { timeout: 90_000 });
  const lines = people.ok ? people.out.trim().split('\n') : [say('stop.people_failed', { why: (people.err.trim().split('\n')[0] ?? '').slice(0, 160), run })];
  const done = servers(run, say);
  if (backToNow(run)) done.lines.push(say('stop.clock'));
  return { text: [...lines, ...done.lines].join('\n'), code: people.ok && !done.failed ? 0 : 1 };
}
