// What the people of a run did, as ways that a program can walk again (the skill guard), and the step at which each finding was seen.
// It stands here and not in the guard, because "tidy" writes it before the records go, also where the guard is not installed.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { readJson, writeJson } from './base.mjs';
import { decode } from './person/png.mjs';
import { realOf, recordsOf } from './real.mjs';
import { plainlySecret, shapedAsSecret } from './secrets.mjs';

export const waysFolder = (run) => path.join(run, 'ways');
const fileOf = (run) => path.join(waysFolder(run), 'ways.json');

/* What a person looked at or thought is no step, and neither is what the hands say touched nothing. */
const NO_ACT = ['open', 'begin', 'look', 'note', 'sift'];
const NOTHING = /^(stands in \d+ places|not in the picture|nothing to choose from|no field was open|no box to sign|the box to sign is covered|nothing was pressed on the pad)$/;
const KEEPS = ['words', 'point', 'text', 'over', 'key', 'times', 'way', 'seconds', 'what', 'twice', 'from', 'pad', 'gave'];
export const PASSWORD = /pass(word|code|phrase)|\bpin\b|secret|token|api.?key|סיסמ|קוד (אישי|סודי)|מפתח/i;

/** A text that may be a password or a key. A mail, an address and a sentence are none. */
const isSecret = (text, before) => PASSWORD.test(before ?? '') || plainlySecret(text) || (shapedAsSecret(text) && !/[@\s]|^https?:/.test(text));

/* A look at one point: 24 by 8 small squares around it, each as dark as it is there. */
const ACROSS = 24, DOWN = 8, SIDE = 4;
export function patchOf({ width, height, data }, x, y) {
  const out = Buffer.alloc(ACROSS * DOWN);
  for (let row = 0; row < DOWN; row += 1) for (let column = 0; column < ACROSS; column += 1) {
    let sum = 0;
    for (let v = 0; v < SIDE; v += 1) for (let u = 0; u < SIDE; u += 1) {
      const px = Math.round(x) + (column - ACROSS / 2) * SIDE + u, py = Math.round(y) + (row - DOWN / 2) * SIDE + v;
      if (px < 0 || py < 0 || px >= width || py >= height) continue;
      const at = (py * width + px) * 4;
      sum += (data[at] + data[at + 1] + data[at + 2]) / 3;
    }
    out[row * ACROSS + column] = sum / (SIDE * SIDE);
  }
  return out.toString('base64');
}

/** The same thing stands there: a cursor that blinks beside it, or a frame that is lit, changes a few squares and not the words. */
export function samePatch(a, b) {
  const [one, two] = [a, b].map((text) => Buffer.from(text, 'base64'));
  return one.length === two.length && [...one].filter((value, i) => Math.abs(value - two[i]) > 24).length <= one.length * 0.08;
}

const nameOf = (file) => String(file).split(/[\\/]/).at(-1).toLowerCase();
const point = (text) => text.split(',').map(Number);

function patchAt(entry) {
  if (!entry.point || entry.words || !entry.before || !existsSync(entry.before)) return {};
  try { return { patch: patchOf(decode(readFileSync(entry.before)), ...point(entry.point)) }; } catch { return {}; }
}

/** The steps of one member, and after which of them each picture was taken. */
function wayOf(record) {
  const said = [
    ...record.sessions.map((s) => ({ at: s.at, open: s })), ...(record.between ?? []).map((entry) => ({ at: entry.at, entry })),
    ...record.jobs.flatMap((job) => job.entries.map((entry) => ({ at: entry.at, entry, job: job.name }))),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const steps = [], pictures = [];
  let pressed = '', several = null;
  for (const { open, entry, job } of said) {
    if (open) {
      const address = new URL(open.address);
      steps.push({ act: 'open', path: `${address.pathname}${address.search}${address.hash}`, origin: address.origin, origins: open.origins ?? [address.origin], device: open.device, hands: open.hands, zoom: open.zoom, lang: open.lang, dark: open.dark, signedIn: open.signedIn, ...(open.gate ? { gate: open.gate } : {}), ...(open.files ? { files: open.files } : {}) });
    } else if (!NO_ACT.includes(entry.act) && !NOTHING.test(entry.note ?? '')) {
      const step = { act: entry.act, ...(job ? { job } : {}) };
      for (const key of KEEPS) if (entry[key] !== undefined) step[key] = entry[key];
      // one of several that are called the same: the hands named it a moment before, and the point says which
      if (entry.act === 'press' && !entry.words && several) Object.assign(step, { words: several, several: true });
      if (entry.act === 'press') { pressed = step.words ?? ''; Object.assign(step, patchAt(entry)); }
      if (entry.act === 'type' && isSecret(entry.text, pressed)) { delete step.text; step.hidden = true; }
      steps.push(step);
    } else if (!open && entry.gave && steps.length) {
      /* a file that came only later: it came of the last thing that was done */
      const last = steps.at(-1);
      last.gave = [...new Set([...last.gave ?? [], ...entry.gave])].sort();
    }
    if (entry && !['look', 'note', 'sift'].includes(entry.act)) several = /^stands in/.test(entry.note ?? '') ? entry.words : null;
    const shot = entry?.after ?? entry?.picture;
    if (shot && steps.length) pictures.push({ file: shot, step: steps.length - 1 });
  }
  return { id: record.member, from: said[0]?.at ?? '', steps, pictures };
}

const QUOTED = /(?<![\p{L}\p{N}])["“”״„«]([^"“”„«»\n]{2,80}?)["“”״»](?![\p{L}\p{N}])/gu;
const quotesOf = (text) => [...new Set([...text.matchAll(QUOTED)].map((m) => m[1].trim()))];

/** Who saw it, and at which step: by the picture of the finding, by the notes that it was made of, and at least by the person. */
function tieOf(run, ways) {
  const folder = path.join(run, 'results'), results = new Map(), bytes = new Map();
  for (const file of existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.json')) : []) {
    try { results.set(file.slice(0, -5), JSON.parse(readFileSync(path.join(folder, file), 'utf8'))); } catch { /* `check` speaks of it */ }
  }
  const print = (file) => {
    if (!bytes.has(file)) bytes.set(file, existsSync(file) ? createHash('sha1').update(readFileSync(file)).digest('hex') : null);
    return bytes.get(file);
  };
  const whole = (name) => { const way = ways.find((w) => w.id === String(name).toLowerCase()); return way ? { way: way.id, step: null } : null; };
  const byPicture = (name) => {
    if (typeof name !== 'string') return null;
    const first = (is) => { for (const way of ways) { const found = way.pictures.find(is); if (found) return { way: way.id, step: found.step }; } return null; };
    const named = first((p) => nameOf(p.file) === nameOf(name)), own = named ? null : print(path.join(run, 'shots', String(name).split(/[\\/]/).at(-1)));
    return named ?? (own && first((p) => print(p.file) === own));
  };
  const byNote = (name, deep = 0) => {
    const [file, key = ''] = String(name).split(':'), data = results.get(file) ?? {};
    const list = (v) => (Array.isArray(v) ? v : []);
    const note = /^\d+$/.test(key) ? list(data.stops)[key - 1] : [...list(data.stops), ...list(data.claims)].find((n) => n?.id === key);
    const seen = byPicture(note?.picture);
    if (seen) return seen;
    const led = deep < 2 ? list(note?.of).map((of) => byNote(of, deep + 1)).filter(Boolean) : [];
    return led.find((l) => l.step !== null) ?? led[0] ?? whole(file);
  };
  return (finding) => {
    const list = (v) => (Array.isArray(v) ? v : []);
    const found = [...list(finding.evidence).map(byPicture), ...list(finding.from).map((name) => byNote(name))].filter(Boolean);
    return found.find((f) => f.step !== null) ?? found[0] ?? { way: null, step: null };
  };
}

/** {ways, findings} of a run whose records still stand. The people of one flow (FLOW1-A, FLOW1-B) hand a record on: they are one chain. */
export function waysOf(run) {
  const audit = readJson(path.join(run, 'audit.json'), {}), asked = Array.isArray(audit.scenarios) ? audit.scenarios : [];
  const ways = recordsOf(run).filter((r) => r.sessions?.length).map(wayOf).filter((w) => w.steps.some((s) => s.act !== 'open')).sort((a, b) => a.from.localeCompare(b.from) || a.id.localeCompare(b.id));
  const tie = tieOf(run, ways);
  const findings = (Array.isArray(audit.findings) ? audit.findings : []).filter((f) => f && f.state !== 'fixed')
    .map((f) => ({ id: String(f.id), title: String(f.title ?? ''), priority: String(f.priority ?? ''), ...tie(f), quotes: quotesOf(`${f.title ?? ''}\n${f.happened ?? ''}`) }));
  return {
    version: 1, findings,
    ways: ways.map(({ id, steps }) => {
      const asks = asked.find((s) => String(s?.id).toLowerCase() === id);
      return { id, chain: /^(flow\d*)-/.exec(id)?.[1] ?? id, ...(asks ? { asks: String(asks.goal ?? '') } : {}), signedIn: steps.some((s) => s.signedIn), steps };
    }),
  };
}

/** Writes the ways of a run beside its report. Of a place that real people use nothing is kept: there only the report stays. How many were kept. */
export function keepWays(run) {
  if (!recordsOf(run).length || realOf(run).length) return 0;
  const found = waysOf(run);
  if (found.ways.length) writeJson(fileOf(run), found, 0o600);
  return found.ways.length;
}

/** The ways of a run: out of its records, or as "tidy" left them. Null when neither is there. */
export function storedWays(run) {
  if (recordsOf(run).length) return realOf(run).length ? null : waysOf(run);
  return readJson(fileOf(run), null);
}
