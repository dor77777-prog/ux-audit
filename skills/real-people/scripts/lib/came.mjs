// What came back from people who exist: read as something from outside, held beside the findings, and joined to the audit when nothing in it is open.
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { Problem, isObject, readJson } from '../../../ux-audit/scripts/lib/base.mjs';
import { plainlySecret } from '../../../ux-audit/scripts/lib/secrets.mjs';

export const ENDED = ['reached', 'trouble', 'gave_up', ''];
/** Larger than this is no file of the page, and longer than this is no line of somebody who sat beside. */
const MOST_BYTES = 1_000_000, MOST_LETTERS = 2000;

const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const text = (v) => (typeof v === 'string' ? v.trim() : '');
/** Addresses of mail and long numbers belong to somebody, and a key opens something: the page takes them out, and here once more, for a file that was made otherwise. */
export const clean = (v) => text(v).replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/[^\s@<>()"',;:]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/gu, '•••').replace(/\+?\d(?:[\s().-]?\d){8,}/g, (n) => (DATE.test(n) ? n : '•••')).split(/(\s+)/).map((w) => (plainlySecret(w) ? '•••' : w)).join('').slice(0, MOST_LETTERS);
/** A day, with or without an hour after it, is nobody's telephone. */
const DATE = /^(?:(?:19|20)\d\d[-./]\d{1,2}[-./]\d{1,2}|\d{1,2}[-./]\d{1,2}[-./](?:19|20)?\d\d)(?!\d)/;

/** One file of the page, or why it is none. `askedOf` gives the jobs that a page of this name was made with. */
export function readBack(file, { run, askedOf }) {
  const name = path.basename(file), no = (why) => new Problem(`${name}: ${why}`);
  if (!existsSync(file)) throw no('is not there');
  let all;
  try { all = statSync(file).size <= MOST_BYTES ? JSON.parse(readFileSync(file, 'utf8').replace(/^\ufeff/, '')) : null; } catch { all = null; }
  if (!isObject(all) || all.kind !== 'ux-audit real people' || all.version !== 1) throw no('is not a file that the page for real people saved');
  if (all.run !== run) throw no(`came back from a page of another run, ${clean(all.run).slice(0, 60)}. Take it there`);
  const asked = /^[0-9a-f]{6,20}$/.test(text(all.jobs)) ? askedOf(all.jobs) : null;
  if (!asked) throw no('this run made no such page: the jobs that were asked on it are not known, and an answer without its question says nothing');
  if (!/^[0-9a-f]{8,32}$/.test(text(all.sheet)) || Number.isNaN(Date.parse(all.saved))) throw no('is not a file that the page for real people saved');
  const jobs = new Map(rows(asked.jobs).map((j) => [j.id, j]));
  const people = rows(all.people).slice(0, 3).map((p, i) => ({
    n: Number.isInteger(p.n) && p.n > 0 && p.n < 10 ? p.n : i + 1, who: '', device: ['phone', 'computer'].includes(p.device) ? p.device : '', knows: ['yes', 'first'].includes(p.knows) ? p.knows : '',
    jobs: rows(p.jobs).map((j) => {
      if (!jobs.has(j.id)) throw no(`${clean(j.id).slice(0, 20)} is no job of this page`);
      if (!ENDED.includes(j.ended)) throw no(`${j.id}.ended: one of ${ENDED.filter(Boolean).join(', ')}`);
      return { id: j.id, ended: j.ended, stopped: clean(j.stopped), said: clean(j.said) };
    }),
  })).filter((p) => p.jobs.length).map((p) => ({ ...p, who: text(jobs.get(p.jobs[0].id).who) }));
  if (!people.length) throw no('nobody did a job on it yet');
  return { sheet: all.sheet, jobs: all.jobs, saved: all.saved, people };
}

/** The same page again takes the place of what it said before, and an older copy of it changes nothing. */
export function takeIn(came, back) {
  const old = came.sheets.findIndex((s) => s.sheet === back.sheet);
  if (old < 0) return { came: { ...came, sheets: [...came.sheets, back] }, older: false };
  const older = Date.parse(back.saved) < Date.parse(came.sheets[old].saved);
  return { came: older ? came : { ...came, sheets: came.sheets.with(old, back) }, older };
}

/** Every job that somebody did, one row each. People are numbered over all the files in the order in which they came. */
export function doneBy(came, askedOf) {
  let n = 0;
  return came.sheets.flatMap((s) => {
    const jobs = new Map(rows(askedOf(s.jobs)?.jobs).map((j) => [j.id, j]));
    return s.people.flatMap((p) => { n += 1; const at = n; return p.jobs.map((j) => {
      const row = { at: `${at}.${j.id}`, n: at, key: `${s.sheet}:${p.n}:${j.id}`, print: s.jobs, job: jobs.get(j.id), who: p.who, device: p.device, knows: p.knows, ...j }, match = came.matched[row.key];
      // what was said of a stop is of that stop alone: when its words are others, it waits again
      return { ...row, match: match && match.of === wordsOf(row) ? match : null };
    }); });
  });
}
const wordsOf = (row) => [row.ended, row.stopped, row.said].join('\n');
/** Whoever got there and had nothing to say met nothing that has to be named. */
export const waits = (row) => !row.match && (row.ended !== 'reached' || Boolean(row.stopped || row.said));

/** `U1 U3`, `new "what it is"`, `nothing "why"`: what a stop was. */
export function matchOf(words, data) {
  const known = new Map(rows(data.findings).map((f) => [f.id, f])), findings = [], said = {}, rest = [...words];
  while (rest.length) {
    const word = rest.shift();
    if (word === 'new' || word === 'nothing') {
      const what = clean(rest.shift());
      if (!what || known.has(what)) throw new Problem(`${word}: ${word === 'new' ? 'what they met that the check did not, in a line for the owner' : 'why it is nothing of the product'}`);
      if (plainlySecret(what)) throw new Problem(`${word}: looks like a password or a key. It goes into no report`);
      said[word] = what;
    } else if (known.has(word)) findings.push(word);
    else throw new Problem(`${word} is not among the findings. A stop is one or several of them, or: new "what it is", or: nothing "why"`);
  }
  if (!findings.length && !said.new && !said.nothing) throw new Problem('what was it? One or several findings (U1 U3), or: new "what it is", or: nothing "why"');
  if (said.nothing && (findings.length || said.new)) throw new Problem('"nothing" stands alone: a stop that is a finding is something');
  return { findings: [...new Set(findings)], ...said };
}

const unique = (all) => [...new Set(all)];
const goesThrough = (row) => (Array.isArray(row.job?.findings) ? row.job.findings : []);

/** Whoever gave up, or was not marked, did not surely come to all that the job goes through: of them only what they met is said. */
const wentThrough = (row, id) => ['reached', 'trouble'].includes(row.ended) && goesThrough(row).includes(id);
/** Of one finding: did people who exist meet it? {is, saw, tried}, by people and not by jobs. */
export function markOf(finding, done) {
  const saw = unique(done.filter((r) => r.match?.findings.includes(finding.id)).map((r) => r.n)), tried = unique([...saw, ...done.filter((r) => wentThrough(r, finding.id)).map((r) => r.n)]);
  return { is: saw.length ? 'seen' : tried.length ? 'not_seen' : 'not_tried', saw: saw.length, tried: tried.length };
}

/** What the audit is told of them, without a name and without the file it came from. */
export function toldOf(done) {
  const jobs = new Map();
  for (const r of done) { const key = `${r.print}:${r.id}`; jobs.set(key, [...(jobs.get(key) ?? []), r]); }
  const news = new Map();
  for (const r of done) if (r.match?.new) news.set(r.match.new, [...(news.get(r.match.new) ?? []), r]);
  return {
    people: new Set(done.map((r) => r.n)).size,
    jobs: [...jobs.values()].map((all) => ({ id: all[0].id, who: all[0].job.who, say: all[0].job.say, people: all.map((r) => ({ n: r.n, ended: r.ended, ...(r.device ? { device: r.device } : {}), ...(r.knows ? { knows: r.knows } : {}), ...(r.stopped ? { stopped: r.stopped } : {}), ...(r.said ? { said: r.said } : {}), findings: r.match?.findings ?? [] })) })),
    only_they: [...news].map(([what, all]) => ({ what, saw: new Set(all.map((r) => r.n)).size, job: all[0].id })),
  };
}

export const keep = (came, row, match) => ({ ...came, matched: { ...came.matched, [row.key]: { of: wordsOf(row), ...match } } });
export const cameOf = (file) => { const all = readJson(file, null); return { sheets: rows(all?.sheets), matched: isObject(all?.matched) ? all.matched : {} }; };

export function waitingInWords(done, data) {
  const title = new Map(rows(data.findings).map((f) => [f.id, `${f.id} ${f.priority} ${f.title}`])), open = done.filter(waits);
  if (!open.length) return ['nothing waits for a word. Now: people.mjs join RUN'];
  return [`${open.length} to match with what was found. Read what they did, and say what each was:`, ...open.flatMap((r) => [
    `  ${r.at}  ${r.who}, ${r.ended || 'not marked how it ended'}: ${r.job?.say}`,
    ...(r.stopped ? [`      stopped: ${r.stopped}`] : []), ...(r.said ? [`      said: ${r.said}`] : []),
    `      the job goes through: ${goesThrough(r).map((id) => title.get(id) ?? id).join(' | ')}`,
  ]), '', 'people.mjs match RUN 1.J2 U1 U3   |   match RUN 1.J2 new "what it is, in a line for the owner"   |   match RUN 1.J2 nothing "why"'];
}
