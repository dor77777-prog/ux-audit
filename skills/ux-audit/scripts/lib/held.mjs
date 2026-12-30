// A picture shows its finding to somebody who was not there: whoever wrote the report sees in it what they know. So somebody fresh holds the two beside each other, and what they say decides.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { isObject, readJson } from './base.mjs';
import { asksOf } from './reading.mjs';

const FILE = /^pictures(?:-([a-z0-9]+))?\.json$/;
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
/** The first holding, and after it those for what came in later. */
const nth = (name) => { const n = FILE.exec(name)[1]; return /^\d+$/.test(n ?? '') ? Number(n) : 1; };

/** Every word on every picture, in the order in which they were said: [{id, picture, after, says, why}]. */
function heldOf(run) {
  const folder = path.join(run, 'results'), files = (existsSync(folder) ? readdirSync(folder) : []).filter((f) => FILE.test(f)).sort((a, b) => nth(a) - nth(b));
  return files.flatMap((f) => rows(readJson(path.join(folder, f), null)?.pictures)).map((p) => ({ id: text(p.id ?? p.finding), picture: text(p.picture), after: text(p.after), says: text(p.says ?? p.verdict), why: text(p.why ?? p.note) }));
}

const failed = (id, picture, { says, why }) => `${id}: ${picture} does not show it to somebody who was not there (${says}${why ? `: ${why}` : ''}). `;

/** @param shown the findings that are open and have a picture @param tried whether somebody repeated the claims of this run */
export function problemsOfPictures(run, shown, tried) {
  const first = readJson(path.join(run, 'results', 'pictures.json'), null), out = [];
  if (shown.length && tried && !first) return ['results/pictures.json is not there: a fresh ux-checker holds every finding beside its picture (references/testers.md, "The pictures")'];
  if (asksOf(run) < 3) {
    // held to what it was asked for then: another picture was enough
    for (const p of rows(first?.pictures)) {
      const f = shown.find((x) => x.id === p.id);
      if (f && text(p.says) && p.says !== 'shows' && !text(f.no_picture) && f.evidence[0] === p.picture) out.push(`${failed(p.id, p.picture, p)}Take another picture, or say in no_picture what stands in its place`);
    }
    return out;
  }
  const held = heldOf(run), nobody = [];
  for (const f of held.length ? shown : []) {
    const [picture, after] = f.evidence, last = held.filter((p) => p.id === f.id && p.picture === picture && (!p.after || p.after === after)).pop();
    if (!last) nobody.push(`${f.id} (${picture})`);
    else if (last.says !== 'shows') out.push(`${failed(f.id, picture, last)}It goes out of "evidence": another one takes its place and is held too, or no_picture says what stands there instead`);
  }
  if (nobody.length) out.push(`${nobody.length} finding${nobody.length > 1 ? 's stand' : ' stands'} beside a picture that nobody held: ${nobody.join(', ')}. A fresh ux-checker holds these alone, into the next results/pictures-2.json; or the picture goes, and no_picture says what stands in its place`);
  return out;
}
