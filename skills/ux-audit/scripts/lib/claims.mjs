// What the agents of a run wrote down (RUN/results/*.json), thing by thing. Whatever somebody saw goes into a finding, or is left out with a reason.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { isObject } from './base.mjs';
import { storyClaims } from './story-run.mjs';
import { fits, sumsOf } from './work.mjs';

/** Where things that were noticed stand, and the name of one that has none of its own. */
const KEPT = { claims: '', findings: '', stops: '', seen_on_the_way: 'way-', suspicions: 'suspicion-', words: 'word-', not_for_me: 'other-', handoffs: 'hand-', missed: 'missed-', needs: 'need-', forgotten: 'forgot-', piled: 'pile-', slow: 'slow-', sums: 'sum-' };
const UNANSWERED = (item) => !String(item?.answer ?? '').trim();
/** A hand-over that arrived whole is no question, nor a total that is what they put in, nor what somebody came for and found on the screen before them, or can do without. */
const ASKS = (field, item) => (field === 'sums' ? sumsOf({ sums: [item] }).some((s) => !fits(s)) : field === 'handoffs' ? ['gap', 'silent'].includes(item?.result) : field !== 'needs' || !(UNANSWERED(item) || item.answer === 'there' || item.without === ''));
/** What says which thing it is: its name, its place, and what happened there. */
const SAID = [['title'], ['where'], ['from'], ['to'], ['got', 'happened', 'what', 'seen', 'says', 'claim'], ['sees']];

/** The same of a line that was written before the screen was opened. */
const NEED = [['role'], ['area'], ['line'], ['answer'], ['where'], ['got']];

/** What was said of one line of a table: the name of a claim in the same file, or a reason, which is more than a word. */
const isAnswer = (says, claims) => typeof says === 'string' && (/^[A-Z]{1,2}\d+$/.test(says.trim()) ? (Array.isArray(claims) ? claims : []).some((c) => c?.id === says.trim()) : says.trim().split(/\s+/).length > 2);

const words = (item, said = SAID) => (isObject(item) ? said.map((names) => names.map((n) => item[n]).find((v) => typeof v === 'string' && v.trim())).filter(Boolean).join(' · ') : String(item ?? '')).replace(/\s+/g, ' ').trim();

/** The tables that the hands made by many acts of their own (sift, probe, trace, roam): {tables: Map of name and content, broken: ["tables/sift-desk-1.json"]}. */
export function tablesOf(run) {
  const folder = path.join(run, 'tables'), tables = new Map(), broken = [];
  for (const file of existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.json')).sort() : []) {
    try { tables.set(file.slice(0, -'.json'.length), JSON.parse(readFileSync(path.join(folder, file), 'utf8'))); } catch { broken.push(`tables/${file}`); }
  }
  return { tables, broken };
}

/** {claims: [{id: "S4:2", says, weight}], broken: ["results/S4.json"]}. A checker's own claims are those of others, tried again. */
export function claimsOf(run) {
  const folder = path.join(run, 'results'), claims = [], broken = [], answers = new Map();
  for (const file of existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.json')).sort() : []) {
    const name = file.slice(0, -'.json'.length);
    let data;
    try {
      data = JSON.parse(readFileSync(path.join(folder, file), 'utf8'));
    } catch {
      broken.push(`results/${file}`);
      continue;
    }
    if (isObject(data?.after) && Array.isArray(data.after.missed)) data.missed = data.after.missed;
    if (isObject(data?.lines)) for (const [line, says] of Object.entries(data.lines)) if (isAnswer(says, data.claims)) answers.set(line, says);
    for (const [field, before] of Object.entries(KEPT)) {
      if (!Array.isArray(data?.[field]) || (field === 'claims' && name.startsWith('check'))) continue;
      data[field].forEach((item, i) => {
        const says = field === 'sums' && isObject(item) ? `${item.where} · the screen: ${item.shown}, what they put in: ${item.mine}` : words(item, field === 'needs' ? NEED : SAID), own = isObject(item) && typeof item.id === 'string' && item.id.trim();
        if (says && ASKS(field, item)) claims.push({ id: `${name}:${own || `${before}${i + 1}`}`, says, weight: isObject(item) && /^P[0-3]$/.test(item.weight) ? item.weight : '' });
      });
      const open = field === 'needs' ? data[field].filter(UNANSWERED).length : 0;
      if (open) claims.push({ id: `${name}:unanswered`, says: `${open} lines of what people come for were written and not looked at`, weight: '' });
    }
  }
  /* what does not add up in a table was noted by nobody yet: a claim of whoever looked takes it, or words say why it is no fault */
  const made = tablesOf(run);
  for (const [name, table] of made.tables) for (const line of Array.isArray(table?.differs) ? table.differs : []) if (isObject(line) && line.n && !answers.has(`${name}:${line.n}`)) claims.push({ id: `${name}:${line.n}`, says: words(line, [['where'], ['says']]).replace(/^/, line.where || !table.where ? '' : `${table.where} · `), weight: '' });
  const stories = storyClaims(run);
  return { claims: [...claims, ...stories.claims], broken: [...broken, ...made.broken, ...stories.broken] };
}

/** What the round really did, by the files of those who went over the screens: [["sweep-1", ["orders.cancel"]]]. */
export function sweptOf(run) {
  const folder = path.join(run, 'results');
  return (existsSync(folder) ? readdirSync(folder).filter((f) => /^sweep.*\.json$/.test(f)).sort() : []).flatMap((file) => {
    try {
      const { round } = JSON.parse(readFileSync(path.join(folder, file), 'utf8'));
      return [[file.slice(0, -'.json'.length), [...new Set((Array.isArray(round) ? round : []).flatMap((row) => (Array.isArray(row?.did) ? row.did : [])).filter((id) => typeof id === 'string'))]]];
    } catch {
      return [];
    }
  });
}

/** Which finding took each of them, or why it was left out: a map from its name. */
export function takenBy(data) {
  const out = new Map(), rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []), names = (v) => (Array.isArray(v) ? v : []);
  const put = (id, by) => out.set(id, [...(out.get(id) ?? []), by]);
  for (const f of rows(data?.findings)) for (const id of names(f.from)) put(id, f.id);
  for (const l of rows(data?.left_out)) for (const id of names(l.claims)) put(id, 'left_out');
  return out;
}

const LONG = 170;
export function claimsInWords({ claims, broken }, taken, all) {
  const shown = claims.filter((c) => all || !taken.has(c.id)), wide = Math.max(0, ...shown.map((c) => c.id.length));
  const line = (c) => `${c.id.padEnd(wide)}  ${c.weight ? `${c.weight} · ` : ''}${c.says.length > LONG ? `${c.says.slice(0, LONG).trimEnd()}…` : c.says}${taken.has(c.id) ? `  (${taken.get(c.id).join(', ')})` : ''}`;
  return [
    ...broken.map((file) => `${file} cannot be read: it is not whole JSON. Ask whoever wrote it, or mend it`),
    shown.length ? `${shown.length} of ${claims.length} things that were noted${all ? '' : ' and stand nowhere in audit.json yet'}:` : claims.length ? `nothing is left: all ${claims.length} things that were noted stand in audit.json` : 'nothing was noted in results/',
    ...shown.map(line),
    ...(shown.length && !all ? ['', 'Each goes into a finding ("from": ["S4:2"]) or into "left_out": [{"claims": ["S4:2"], "why": "did not come back | a slip | known, and where | decided, and where"}]. Small is no reason: that is P3.'] : []),
  ].join('\n');
}
