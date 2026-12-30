// Jobs for people who exist, out of a finished run. They come from what was asked before anybody played, so they cannot say what was found;
// what the lead writes into them afterwards is held against the findings.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { isObject } from '../../../ux-audit/scripts/lib/base.mjs';
import { DRAFT, PRIORITIES } from '../../../ux-audit/scripts/lib/rules.mjs';
import { plainlySecret } from '../../../ux-audit/scripts/lib/secrets.mjs';
import { wordsFor } from './words.mjs';

/** A quarter of an hour holds no more, and three people are no more than three kinds. */
export const MOST_JOBS = 4, MOST_KINDS = 3, MINUTES = 15;
/** Letters of a job that is heard once, and done. */
const MOST_LETTERS = 220;
/** What nobody meets at a job of their own: it needs the keyboard alone, a hundred lines, or somebody else's screen. */
const NOT_AT_A_JOB = ['access', 'growth', 'permission', 'decision'];
const WEIGHT = [8, 4, 2, 1];

const text = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');
const isWritten = (v) => Boolean(text(v)) && text(v) !== DRAFT;
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const names = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
const unique = (all) => [...new Set(all)];
const liveOf = (data) => rows(data.findings).filter((f) => f.state !== 'fixed');

// ---- what was asked

/** The jobs on a card, each a sentence by itself, without the remarks to the tester that stand in brackets. */
function onCard(run, id) {
  const folder = path.join(run, 'cards'), file = existsSync(folder) && readdirSync(folder).find((f) => /\.(md|txt)$/.test(f) && f.replace(/\.\w+$/, '').toUpperCase() === id.toUpperCase());
  const jobs = file ? readFileSync(path.join(folder, file), 'utf8').split(/^Jobs\b.*$/m)[1] ?? '' : '';
  return [...jobs.matchAll(/^\s*\d+\.\s+[\w-]+\s*:\s*(.+)$/gm)].map((m) => text(m[1].trim().replace(/^["“«](.*)["”»]$/, '$1').replace(/\([^()]*\)/g, ' ')).replace(/ ([.,?!:;])/g, '$1')).filter(Boolean);
}
const askedOf = (run, s) => { const jobs = onCard(run, s.id); return jobs.length ? jobs : [text(s.goal)]; };

/** Whoever played one job together stand together: the seats of a group, or one person alone. */
function groupsOf(data) {
  const groups = new Map();
  for (const s of rows(data.scenarios)) if (s.status !== 'untested' && isWritten(s.goal)) { const key = /^(P\d+)-/i.exec(s.id)?.[1] ?? s.id; groups.set(key, [...(groups.get(key) ?? []), s]); }
  return [...groups.values()];
}

/** What somebody could meet at the job of these scenarios: what they named, and what stands on a stop, a word or a search of theirs. */
function metAt(seats, live) {
  const ids = new Set(seats.map((s) => s.id.toUpperCase())), named = new Set(seats.flatMap((s) => names(s.findings)));
  const noted = (f) => names(f.from).some((n) => { const [who, what = ''] = n.split(':'); return ids.has(who.toUpperCase()) && /^(\d+|missed-\d+|word-\d+)$/.test(what); });
  return live.filter((f) => !NOT_AT_A_JOB.includes(f.kind) && (named.has(f.id) || noted(f))).map((f) => f.id);
}

/** The jobs that are worth a person's quarter of an hour, the heaviest first: what one settles counts once, and what the lead named for a real person counts twice. */
export function draftOf(run, data) {
  const live = liveOf(data), asked = new Set(rows(data.real).flatMap((r) => names(r.findings)));
  const weight = new Map(live.map((f) => [f.id, WEIGHT[PRIORITIES.indexOf(f.priority)] * (asked.has(f.id) ? 2 : 1)]));
  const open = groupsOf(data).map((seats) => {
    const sentences = askedOf(run, seats[0]).map((say) => { const of = seats.filter((s) => askedOf(run, s).includes(say)); return { say, of: of.map((s) => s.id), met: metAt(of, live) }; });
    return { who: text(seats[0].role), seats, sentences, met: unique(sentences.flatMap((s) => s.met)) };
  });
  const chosen = [], taken = new Set(), kinds = new Map();
  for (;;) {
    const worth = (g) => g.met.reduce((sum, id) => sum + (taken.has(id) ? 0 : weight.get(id)), 0);
    const room = (g) => (kinds.has(g.who) ? kinds.get(g.who) < MOST_JOBS : kinds.size < MOST_KINDS);
    const best = open.filter((g) => !chosen.includes(g) && room(g) && worth(g)).sort((a, b) => worth(b) - worth(a) || b.seats.length - a.seats.length)[0];
    if (!best) break;
    chosen.push(best);
    best.met.forEach((id) => taken.add(id));
    kinds.set(best.who, (kinds.get(best.who) ?? 0) + best.sentences.length);
  }
  const jobs = [...kinds.keys()].flatMap((who) => chosen.filter((g) => g.who === who)).flatMap((g) => g.sentences.filter((s) => s.met.length).map((s) => ({
    who: g.who, say: s.say, ready: DRAFT, ...(g.sentences.length > 1 ? { findings: DRAFT, maybe: s.met } : { findings: s.met }), of: s.of,
  })));
  return { language: data.language, project: data.project, place: DRAFT, jobs: jobs.map((j, i) => ({ id: `J${i + 1}`, ...j })) };
}

// ---- the guard

const QUOTED = /"([^"\n]{2,60})"|«([^»\n]{2,60})»|“([^”\n]{2,60})”|(?<![\p{L}\p{N}])'([^'\n]{2,60})'(?!\p{L})/gu;
const quotesIn = (v) => [...text(v).matchAll(QUOTED)].map((m) => [m.slice(1).find(Boolean).trim(), text(v).slice(0, m.index)]);
/** Before a quotation it says that this was pressed, opened or is a button: the rest of what is quoted are names, sums and what people said. */
const PRESSED = /(?:לחצ|ללחו|לחיצ|לוחצ|כפתור|תפריט|הקיש|להקיש|press|button|click|tap|menu)[^"'«“]{0,25}$/i;
const plain = (v) => text(v).toLowerCase().replace(/[״׳"'`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const wordsIn = (v) => plain(v).split(' ').filter(Boolean);

/** Whatever stands on the screen beside these findings and scenarios: names of places and of what is pressed. What has a digit in it is a record and not a name. */
function onScreen(findings, scenarios) {
  const all = [...findings.flatMap((f) => quotesIn(f.where).map(([q]) => q)),
    ...[...findings.flatMap((f) => [f.title, f.happened, f.fix, f.check]), ...scenarios.flatMap((s) => [s.observed, ...names(s.steps)])].flatMap(quotesIn).filter(([, before]) => PRESSED.test(before)).map(([q]) => q)];
  return unique(all.map((q) => q.replace(/[.…:]+$/, '').trim())).filter((q) => plain(q).length > 1 && !/\d/.test(q));
}
/** Does it stand there, whole words of it? In Hebrew one or two letters may be tied to its beginning. */
const stands = (label, say) => new RegExp(`(^| )[ולבמשהכ]{0,2}${plain(label)}( |$)`, 'u').test(plain(say));

/** The forms by which two words are one: without the letters that Hebrew ties before, and the endings of English. */
const formsOf = (word) => (/[\u05d0-\u05ea]/.test(word) ? unique([word, word.replace(/^[ולבמשהכ]/, ''), word.replace(/^[ולבמשהכ]{2}/, '')]).filter((w) => w.length > 2) : [word.replace(/(ing|ed|es|s)$/, '')]);

/** Words of the finding or of its mend that no job had when it was played: {word: finding}. */
function hintsIn(say, findings, known) {
  const told = new Map();
  for (const f of findings) for (const w of wordsIn(`${text(f.title)} ${text(f.fix)}`)) for (const form of formsOf(w)) if (!told.has(form)) told.set(form, f.id);
  return unique(wordsIn(say)).filter((w) => w.length > 3 && !/\d/.test(w) && !formsOf(w).some((form) => known.has(form))).map((w) => [w, formsOf(w).map((form) => told.get(form)).find(Boolean)]).filter(([, id]) => id);
}

/** {wrong, look}: what has to be mended before the page is made, and what only has to be looked at. */
export function problemsOfJobs(asked, run, data) {
  const wrong = [], look = [], jobs = rows(asked?.jobs), live = new Map(liveOf(data).map((f) => [f.id, f])), scenarios = new Map(rows(data.scenarios).map((s) => [s.id, s]));
  const known = new Set([...rows(data.scenarios).flatMap((s) => [...askedOf(run, s), text(s.goal), text(s.role)]), text(data.project), text(data.scope), ...wordsFor(data.language).get('common')].flatMap(wordsIn).flatMap(formsOf));
  const buttons = onScreen(rows(data.findings), rows(data.scenarios)).filter((l) => plain(l).includes(' '));
  const shown = (v, at) => {
    if (/(?<![\p{L}\p{N}])U\d+(?![\p{L}\p{N}])/u.test(text(v))) wrong.push(`${at}: names a finding, and the page says nothing of what was found`);
    if (plainlySecret(text(v))) wrong.push(`${at}: looks like a password or a key. It goes on no page`);
  };
  if (!isWritten(asked?.place)) wrong.push('place: where the person will work, in words for the owner: which address or device, and that it is a place for trying. In a real one: where they stop before anything is paid, sent or erased');
  shown(asked?.place, 'place');
  if (!jobs.length) wrong.push('jobs: at least one');
  const ids = jobs.map((j) => j.id);
  if (new Set(ids).size < ids.length || !ids.every((id) => /^J\d{1,3}$/.test(id))) wrong.push('jobs: each has a name of its own, J1, J2 …');
  for (const j of jobs) {
    const at = (field) => `${j.id}.${field}`, say = text(j.say), kept = isObject(j.kept) ? j.kept : {}, keeps = (w) => isWritten(kept[w]);
    if (!isWritten(j.who)) wrong.push(`${at('who')}: whose work it is`);
    if (!isWritten(j.say)) wrong.push(`${at('say')}: the job, in the words of whoever does this work`);
    else if (say.length > MOST_LETTERS) wrong.push(`${at('say')}: ${say.length} letters, and a person hears it once. ${MOST_LETTERS} at most: make two jobs of it`);
    if (typeof j.ready !== 'string' || text(j.ready) === DRAFT) wrong.push(`${at('ready')}: what has to be there before the person comes (the customer, an order that waits), or "" when nothing has to`);
    for (const field of ['say', 'ready']) shown(j[field], at(field));
    const of = names(j.of).map((id) => scenarios.get(id)).filter(Boolean), found = names(j.findings);
    if (!found.length) wrong.push(`${at('findings')}: which findings somebody goes through who does this job${names(j.maybe).length ? `, out of ${j.maybe.join(', ')}` : ''}. A job that goes through none is taken out`);
    for (const id of found) if (!live.has(id)) wrong.push(`${at('findings')}: ${id} is not among the findings that are open`);
    const own = unique([...found, ...names(j.maybe)]).map((id) => live.get(id)).filter(Boolean);
    // a name of two words or more is a name whoever wrote it down; one word alone is looked at only beside its own findings
    for (const label of unique([...onScreen(own, of), ...buttons]).filter((l) => stands(l, say) && !keeps(l))) {
      if (plain(label).includes(' ')) wrong.push(`${at('say')}: "${label}" stands on the screen, and whoever hears it finds the button. Say what they want, and not how; or, when it is somebody's name or the work has no other word for it, "kept": {"${label}": "which of the two"}`);
      else look.push(`${at('say')}: "${label}" is also a word of the screen. Is there another for it?`);
    }
    for (const [word, id] of hintsIn(say, own, known)) if (!keeps(word)) wrong.push(`${at('say')}: "${word}" stands in ${id} and in no job as it was played: a hint. Take it out, or "kept": {"${word}": "why it gives nothing away"}`);
  }
  const kinds = unique(jobs.map((j) => text(j.who)));
  if (kinds.length > MOST_KINDS) wrong.push(`jobs: ${kinds.length} kinds of people (${kinds.join(', ')}), and three people come. ${MOST_KINDS} at most`);
  for (const who of kinds) { const n = jobs.filter((j) => text(j.who) === who).length; if (n > MOST_JOBS) wrong.push(`jobs: ${n} jobs for ${who}, and a person has a quarter of an hour. ${MOST_JOBS} at most: keep those that settle the most`); }
  return { wrong, look };
}

export function draftInWords(asked, data, file) {
  const titles = new Map(rows(data.findings).map((f) => [f.id, f])), line = (id) => `      ${id} ${titles.get(id)?.priority} ${titles.get(id)?.title}`, told = new Map();
  /** Several jobs of one person have one list, and it is told once. */
  const maybe = (j) => { const key = j.maybe.join(), first = told.get(key); if (!first) told.set(key, j.id); return first ? [`      maybe: as ${first}`] : ['      maybe (their person had more than one job):', ...j.maybe.map((id) => `  ${line(id)}`)]; };
  return [`${asked.jobs.length} jobs, a proposal: ${file}`, ...asked.jobs.flatMap((j) => {
    const station = j.of.find((id) => /^FLOW\d+-[B-Z]/i.test(id));
    return [`  ${j.id}  ${j.who}, as ${j.of.join(', ')} had it: ${j.say}`, ...(station ? [`      stands on what was done before ${station}: "ready" says what has to be there`] : []), ...(j.maybe ? maybe(j) : j.findings.map(line))];
  }), '',
  'Finish it before the page: "place", "ready" of each job, "findings" where it is open ("maybe" says out of which), and names and numbers that are not in the place where a person will work.',
  `No more than ${MOST_JOBS} jobs for one kind of person, no more than ${MOST_KINDS} kinds. What you write in "say" is heard by the person: no word of the screen, no hint.`].join('\n');
}
