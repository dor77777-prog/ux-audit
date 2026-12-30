// Which version of a product is there now, as far as it can be told from outside: the scripts and the styles that its front page sends, by name and by content. A system that is updated while somebody works in it
// meets them with two versions, and what fell in the middle is then no fault of either. It only looks: GET, nobody's cookies, and nothing at another address. `gate` is the "name:password" of a site that stands behind the password window of the browser. What only the server changed cannot be seen from here.
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { clock } from './base.mjs';

const PATIENCE = 6000, MOST = 24, LARGEST = 6_000_000, AGAIN = 5 * 60_000;

async function get(url, signal, gate) {
  for (let at = url, n = 0; n < 5; n += 1) {
    const answer = await fetch(at, { redirect: 'manual', signal, headers: { accept: '*/*', ...(gate ? { authorization: `Basic ${Buffer.from(gate).toString('base64')}` } : {}) } }), to = answer.status >= 300 && answer.status < 400 ? answer.headers.get('location') : null;
    if (!to) return { answer, at };
    await answer.body?.cancel();
    const next = new URL(to, at);
    if (next.origin !== at.origin) return null;
    at = next;
  }
  return null;
}

/** One look: the path of each script and style of the front page, and a print of what is in it. Null when that cannot be told now. */
async function look(address, gate) {
  try {
    const signal = AbortSignal.timeout(PATIENCE), page = await get(new URL(address), signal, gate);
    if (!page?.answer.ok || !/html/i.test(page.answer.headers.get('content-type') ?? '')) { await page?.answer.body?.cancel(); return null; }
    const html = (await page.answer.text()).replace(/<!--[\s\S]*?-->/g, ''), files = new Map();
    for (const [tag, name] of html.matchAll(/<(script|link)\b[^>]*>/gi)) {
      const of = (what) => { const m = new RegExp(`\\s${what}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag); return m ? m[1] ?? m[2] ?? m[3] : ''; };
      const to = name.toLowerCase() === 'script' ? of('src') : /\b(stylesheet|modulepreload)\b|\bpreload\b/i.test(of('rel')) && !/^(image|font|video|audio|fetch)$/i.test(of('as')) ? of('href') : '';
      if (!to) continue;
      let url; try { url = new URL(to.replaceAll('&amp;', '&'), page.at); } catch { continue; }
      if (url.origin === page.at.origin) files.set(url.pathname, url);
    }
    const parts = await Promise.all([...files].slice(0, MOST).map(async ([name, url]) => {
      const got = await get(url, signal, gate);
      if (!got || got.answer.status === 429 || got.answer.status >= 500) throw new Error('not now');
      if (!got.answer.ok || Number(got.answer.headers.get('content-length') ?? 0) > LARGEST) { await got.answer.body?.cancel(); return [name, String(got.answer.status)]; }
      return [name, createHash('sha256').update(Buffer.from(await got.answer.arrayBuffer())).digest('hex').slice(0, 16)];
    }));
    return parts.length ? Object.fromEntries(parts) : null;
  } catch { return null; }
}

/** Looked at twice, one right after the other: what differs already then is written anew each time, and tells nothing. */
export async function firstServed(address, gate) {
  const one = await look(address, gate), two = one && await look(address, gate);
  if (!two) return null;
  const steady = Object.entries(one).filter(([name, print]) => two[name] === print);
  return steady.length ? Object.fromEntries(steady) : null;
}

const differs = (before, now) => Object.entries(before).some(([name, print]) => now[name] !== print);

/** 'other' when another version is there now than `before`, and only when two looks say so; 'same'; or null when it cannot be told. */
async function against(address, before, gate) {
  for (let n = 0; n < 2; n += 1) {
    const now = before && await look(address, gate);
    if (!now) return null;
    if (!differs(before, now)) return 'same';
  }
  return 'other';
}

/** Whatever cannot be told is no update. */
export const updatedSince = async (address, before, gate) => await against(address, before, gate) === 'other';

const fileOf = (run) => path.join(run, 'served.jsonl');
const rowsOf = (run) => (existsSync(fileOf(run)) ? readFileSync(fileOf(run), 'utf8').split('\n').flatMap((line) => { try { return line ? [JSON.parse(line)] : []; } catch { return []; } }) : []);

/** Written down whenever somebody comes in, so that it is known between which two moments an update came. Whether one came since the last time. */
export async function noteServed(run, origin, now = Date.now(), gate = undefined) {
  try {
    const rows = rowsOf(run).filter((r) => r.origin === origin), last = rows.at(-1), before = rows.findLast((r) => r.parts)?.parts, write = (more) => appendFileSync(fileOf(run), `${JSON.stringify({ origin, at: new Date(now).toISOString(), ...more })}\n`, { mode: 0o600 });
    if (last && now - Date.parse(last.at) < AGAIN) return false;
    const is = before ? await against(origin, before, gate) : 'other';
    if (is === 'same') write({});
    const parts = is === 'other' && await firstServed(origin, gate);
    if (parts) write({ parts });
    return !!before && !!parts;
  } catch { return false; }
}

/** The updates that came while a run worked: at which address, and between which two moments. */
export function updatesOf(run) {
  const last = {}, updates = [];
  for (const row of rowsOf(run)) {
    const was = last[row.origin];
    if (was && row.parts && differs(was.parts, row.parts)) updates.push({ origin: row.origin, from: was.at, to: row.at });
    last[row.origin] = { at: row.at, parts: row.parts ?? was?.parts ?? {} };
  }
  return updates;
}

/** The same for the report, in the hours of this computer. */
export const updatesFor = (run) => updatesOf(run).map(({ origin, from, to }) => ({ address: origin, from: clock(new Date(from)).minute, to: clock(new Date(to)).minute }));
