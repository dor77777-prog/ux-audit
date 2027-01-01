// What makes a finding mendable without asking its writer: what stood before, what was expected, what is kept, who is harmed; what of it does not hold; and one cause in one finding.
import { isObject } from './base.mjs';
import { asksOf, triedIn, triedOf } from './reading.mjs';

/** Since this, a run is asked. */
export const ASKS_MEND = 8;
export const KEPT = ['stored', 'shown', 'both'];

const text = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');
/** Letters and digits alone. */
const plain = (v) => text(v).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** "public/app.js:40": a file and a line. A file alone says nothing, much is in one file. */
const PLACE = /[\p{L}\p{N}_@.\\/-]*[\p{L}\p{N}_-]\.[A-Za-z][A-Za-z0-9]{0,6}:\d+/gu;
const placesOf = (cause) => [...new Set((text(cause).match(PLACE) ?? []).map((p) => p.replace(/\\/g, '/').replace(/^\.\//, '')))];

/** Which rule a finding has to name: one whose lack would not make it a suggestion (suggested.mjs), where the lack says it by itself. */
const needsRule = (f) => ['P0', 'P1'].includes(f.priority) || (f.priority === 'P2' && ['fault', 'hollow'].includes(f.kind));

function factsOf(f) {
  if (!['P0', 'P1', 'P2'].includes(f.priority)) return [];
  const out = [], ask = (field, says) => { if (!text(f[field])) out.push(`${f.id}.${field}: ${says}`); };
  ask('before', 'the role, and the state of the record before');
  ask('expected', 'what had to happen');
  if (needsRule(f)) ask('rule', 'by which rule that was expected: a document by its name, or the words of the product in quotation marks');
  if (!KEPT.includes(f.kept)) out.push(`${f.id}.kept: one of ${KEPT.join(', ')}: is it wrong in what is stored, only on the screen, or both`);
  ask('harm', 'who is harmed, and how often it comes');
  return out;
}

/** The groups of findings that say one thing: [[what, ids]]. */
function sameAs(findings) {
  const groups = new Map(), put = (what, id) => groups.set(what, [...(groups.get(what) ?? []), id]);
  for (const f of findings) {
    const places = placesOf(f.cause);
    for (const place of places) put(`the same cause (${place})`, f.id);
    if (!places.length && plain(f.cause)) put(`the same cause\u0000${plain(f.cause)}`, f.id);
    if (plain(f.fix)) put(`the same fix\u0000${plain(f.fix)}`, f.id);
  }
  return [...groups].map(([what, ids]) => [what.split('\u0000')[0], ids]);
}

export function problemsOfMending(run, data) {
  if (asksOf(run) < ASKS_MEND || !Array.isArray(data.findings)) return [];
  const findings = data.findings.filter((f) => isObject(f) && f.state !== 'fixed'), byId = new Map(findings.map((f) => [f.id, f])), tried = triedOf(run), out = [];
  for (const f of findings) {
    out.push(...factsOf(f));
    const part = triedIn(f, tried).find((r) => r.hand === 'checker' && r.holds === 'part');
    if (part && !text(f.not_so)) out.push(`${f.id}.not_so: ${part.id} says that it holds in part${part.notSo ? `, and not: ${part.notSo}` : ''}. Write the sentence by what holds, and in "not_so" what does not, in words of a person`);
  }
  const told = new Set();
  for (const [what, ids] of sameAs(findings)) {
    // every one of them but one says why it stands alone
    const silent = [...new Set(ids)].filter((id) => !text(byId.get(id).apart)), key = [...new Set(ids)].join(', ');
    if (new Set(ids).size < 2 || silent.length < 2 || told.has(key)) continue;
    told.add(key);
    out.push(`${key}: ${what}. One mend: join them into one finding and keep every case in "cases" (a case that the mend passes by stays a finding of its own), or say in "apart" of each but one why they are two`);
  }
  return out;
}
