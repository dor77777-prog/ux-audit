// The cases of a finding. A finding that joins several notes is written from one of them, and its wide sentence hides the others: whoever mends it mends the one that is told.
// So each note that was joined has its case in the report: where it was, what was done and what came. Of the faults that a check missed, one in six was seen by somebody and lost here.
import { isObject } from './base.mjs';

const text = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');
const names = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()) : []);
/** "sweep-1:W2" is the second thing that sweep-1 wrote of this kind: a hand writes two only for two things. A stop and a word of one tester may be of one moment. */
const kindOf = (note) => note.replace(/\d+$/, '');

export const casesOf = (f) => (Array.isArray(f?.cases) ? f.cases.filter((c) => isObject(c) && text(c.says)) : []);

/** What is wrong with the cases of one finding, each in one sentence. */
export function problemsOfCases(f) {
  if (f.cases !== undefined && !Array.isArray(f.cases)) return [`${f.id}.cases: a list of {"of": ["sweep-1:W2"], "says": "where, what was done, what came"}`];
  const out = [], notes = [...new Set(names(f.from))], told = new Set();
  (f.cases ?? []).forEach((c, i) => {
    const at = `${f.id}.cases[${i}]`, of = names(c?.of), first = new Map();
    if (!text(c?.says)) out.push(`${at}.says: where it was, what was done there and what came, in one sentence`);
    if (!of.length) out.push(`${at}.of: the notes that this case is made of, ["sweep-1:W2"]`);
    for (const note of of) {
      told.add(note);
      if (!notes.includes(note)) out.push(`${at}: ${note} is not in its "from"`);
      const other = first.get(kindOf(note));
      if (other && other !== note) out.push(`${at}: ${other} and ${note} were written by one hand as two things, so they are two cases, each with its own place and act`);
      else first.set(kindOf(note), note);
    }
  });
  const silent = notes.filter((note) => !told.has(note));
  if (notes.length > 1 && silent.length) out.push(`${f.id} joins ${notes.length} notes and names no case of ${silent.join(', ')}: whoever reads it does not know that it happens there too. "cases": [{"of": ["${silent[0]}"], "says": "where, what was done, what came"}], one for each; a note that somebody else wrote of the same act at the same place goes into the same "of". One that its mend passes by is a finding of its own`);
  return out;
}
