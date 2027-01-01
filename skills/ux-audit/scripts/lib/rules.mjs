// What a whole audit.json is. Every problem is said at once, in words that say what to write.
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { isObject, readJson } from './base.mjs';
import { problemsOfCalendar } from './calendar.mjs';
import { castOf } from './cast.mjs';
import { circleWords, problemsOfCircles } from './circles-check.mjs';
import { claimsOf, sweptOf, takenBy } from './claims.mjs';
import { flowsOf } from './flows.mjs';
import { SEATS, panelsOf, voicesOf } from './group.mjs';
import { described, partsOf } from './map.mjs';
import { problemsOfPictures } from './held.mjs';
import { problemsOfLeft } from './left.mjs';
import { problemsOfWork, seatOf } from './work.mjs';
import { ordered, problemsOfOrder } from './order.mjs';
import { sizeOf } from './pictures.mjs';
import { asksOf, triedIn, triedOf, unreadOf } from './reading.mjs';
import { problemsOfCases } from './cases.mjs';
import { problemsOfGiven } from './given.mjs';
import { problemsOfMending } from './mending.mjs';
import { problemsOfSecond } from './second.mjs';
import { problemsOfStories } from './story-run.mjs';
import { realOf, waitingToGo } from './real.mjs';
import { waitsOfSpaces } from './space.mjs';
import { problemsOfRisk } from './risk.mjs';
import { plainlySecret } from './secrets.mjs';
import { areSpaces } from './space-words.mjs';
import { problemsOfRule } from './suggested.mjs';
import { canOf, nameOf, saysCan } from './use.mjs';
import { directionOf, short, wordsOf } from './words.mjs';

export const MODES = ['quick', 'area', 'full', 'retest'];
export const STATUSES = ['pass', 'friction', 'partial', 'blocked', 'untested'];
export const KINDS = ['fault', 'handoff', 'missing', 'duplicate', 'load', 'words', 'permission', 'access', 'decision', 'growth', 'hollow', 'dead'];
export const PRIORITIES = ['P0', 'P1', 'P2', 'P3'];
export const STATES = ['new', 'open', 'known', 'fixed', 'back'];
export const PROOFS = ['seen', 'code', 'judgement'];
export const RESULTS = ['ok', 'gap', 'silent', 'untested'];
export const COVERED = ['played', 'seen', 'read', 'not'];
export const VALUES = [3, 2, 1];
export const EFFORTS = ['S', 'M', 'L'];
/** What is tried on every screen, the same list for all of them (agents/ux-sweeper.md). */
export const ACTS = ['sight', 'way', 'empty', 'wrong', 'twice', 'left', 'offline', 'again', 'undo', 'two', 'both', 'none', 'list', 'many', 'keyboard', 'small', 'address'];
/** Asked for since runs that ask for 5: one that was opened before is not refused for the lack of them. */
const SINCE_5 = ['both', 'list'];
/** What came of the thing that somebody brought and that is not so (audit.mjs cast): the screen saw it, they did, it stopped them, it went in unseen, it never came up. */
export const CAME = ['caught', 'mended', 'stopped', 'through', 'unused'];
/** A picture no wider than this is read whole beside a finding: a phone. */
const NARROW = 500;
export const DRAFT = '…';
/** Things that were not real, at the head of the report. */
const PRETENDED = 5;
/** What the owner is asked to try with a real person: more than this and nobody does it. */
const MOST_REAL = 5;
/** Letters of the summary's first line, which is read in large type. */
export const FIRST_LINE = 160;

const isText = (v) => typeof v === 'string' && Boolean(v.trim()) && v.trim() !== DRAFT;
const isTexts = (v) => Array.isArray(v) && v.every(isText);
const isCount = (v) => Number.isInteger(v) && v >= 0;
const oneOf = (list) => `one of ${list.join(', ')}`;

export function problemsOf(data, run, ledger, map = null, met = new Map()) {
  if (!isObject(data)) return ['audit.json holds one object'];
  const out = [], name = path.basename(run);
  const say = (ok, words) => {
    if (!ok) out.push(words);
    return Boolean(ok);
  };
  const written = (row, label, ...fields) => {
    for (const f of fields) say(isText(row[f]), `${label}${label ? '.' : ''}${f}: is not written`);
  };
  const rows = (field) => {
    const v = data[field], ok = Array.isArray(v) && v.every(isObject);
    say(ok, `${field}: a list of objects`);
    return ok ? v : [];
  };
  const pictures = (row, label) => {
    const v = row.evidence ?? [];
    if (!say(isTexts(v), `${label}.evidence: a list of paths`)) return;
    for (const file of v) {
      if (!say(/^shots\/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(png|jpe?g|webp)$/i.test(file), `${label}: ${file} is not shots/<letters, digits, . _ ->.png, .jpg or .webp`)) continue;
      const wrong = pictureProblem(path.join(run, file));
      say(!wrong, `${label}: ${file} ${wrong}`);
    }
  };
  /** Where on its pictures a finding is seen: a whole screen of a computer, made small, shows nobody anything. */
  const looked = (row, label) => {
    const files = isTexts(row.evidence) ? row.evidence : [], look = row.look ?? {}, form = (file) => `{"${file}": [x, y, width, height]}`;
    if (!say(isObject(look), `${label}.look: ${form('shots/…')}`)) return;
    for (const [file, at] of Object.entries(look)) {
      if (!say(files.includes(file), `${label}.look: ${file} is not in its evidence`)) continue;
      if (!say(Array.isArray(at) && at.length === 4 && at.every((n) => Number.isFinite(n) && n >= 0) && at[2] > 0 && at[3] > 0, `${label}.look: ${form(file)}, in pixels of the picture`)) continue;
      const is = sizeAt(path.join(run, file));
      say(!is || (at[0] + at[2] <= is.width && at[1] + at[3] <= is.height), `${label}.look: ${at.join(', ')} is outside of the picture, which is ${is?.width}x${is?.height}`);
    }
    const first = files[0], wide = first && !look[first] && sizeAt(path.join(run, first))?.width > NARROW;
    if (row.proof === 'seen' && row.state !== 'fixed') say(!wide, `${label}.look: where to look in ${first}, ${form(first)}, in pixels of the picture`);
  };
  const heavy = data.mode === 'full', parts = partsOf(map), called = new Set(parts.flatMap((p) => [p.title, p.name]));
  const can = canOf(map), able = new Set(can.map((c) => c.id));
  const foreign = can.filter((c) => otherTongue(c.says, data.language)).map((c) => c.id);
  say(!foreign.length, `map.json: what can be done stands in another language than the report, and the page shows it: ${listed(foreign)}. Say it in "can" in the language of the report`);
  /** What was done there, by the names that the map gives. */
  const deeds = (row, label, field = 'did') => {
    if (row[field] === undefined || !say(isTexts(row[field]), `${label}.${field}: a list, ["orders.cancel"]`)) return;
    if (map) for (const id of row[field]) say(able.has(id), `${label}.${field}: ${id} is not among what can be done by the map: ${listed(can.map((c) => c.id))}`);
  };

  say(data.version === 3, 'version: 3');
  say(MODES.includes(data.mode), `mode: ${oneOf(MODES)}`);
  written(data, '', 'project', 'date', 'build', 'environment', 'scope', 'summary');
  const first = isText(data.summary) ? data.summary.trim().split(/\n/)[0].trim().length : 0;
  say(first <= FIRST_LINE, `summary: its first line is read in large type. It has ${first} letters, ${FIRST_LINE} at most: the one thing that matters most, good and bad together, and the rest on lines of its own`);
  if (data.mode === 'area') say(isText(data.area), 'area: which part of the system was checked');
  if (say(typeof data.language === 'string' && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(data.language), 'language: the language the report is written in, he or en for example')) {
    const runs = wordsOf(data.language).direction, looks = directionOf([data.summary, data.scope, ...[].concat(data.findings ?? []).map((f) => f?.happened)].filter(isText).join(' '));
    say(!isText(data.summary) || runs === looks, `language: says ${data.language}, and the words are written from ${looks === 'rtl' ? 'right to left' : 'left to right'}`);
  }
  for (const field of ['boundaries', 'lessons']) say(isTexts(data[field]), `${field}: a list of sentences`);
  if (asksOf(run) >= 3 || data.pretended !== undefined) {
    if (say(isTexts(data.pretended), 'pretended: a list of sentences, what was not real in the place that was used (a sign-in without a code, messages that go to a folder, a database that is empty again tomorrow), and [] when everything was'))
      say(data.pretended.length <= PRETENDED, `pretended: ${data.pretended.length} of them, and it stands at the head of the report: ${PRETENDED} at most, whatever a reader would else take for tried, and the rest in boundaries`);
  }
  // a run that was opened before there was one order is held to the three lists that it was asked for
  if (asksOf(run) >= 3 || ordered(data)) out.push(...problemsOfOrder(data, { waits: asksOf(run) >= 4 }));
  else if (say(isObject(data.next), 'next: {now, decide, later}')) for (const f of ['now', 'decide', 'later']) say(isTexts(data.next[f]), `next.${f}: a list of sentences`);
  if (say(Array.isArray(data.keep), 'keep: a list')) {
    data.keep.forEach((k, i) => {
      if (isText(k)) return;
      say(isObject(k) && isText(k.says), `keep[${i}].says: is not written`);
      say(isObject(k) && PROOFS.includes(k.proof), `keep[${i}].proof: ${oneOf(PROOFS)}`);
    });
  }
  const models = rows('models');
  say(models.length, 'models: who did what on which model, at least one row {who, did, model}');
  models.forEach((m, i) => written(m, `models[${i}]`, 'who', 'did', 'model'));

  // the findings
  const findings = new Map(), tries = triedOf(run);
  rows('findings').forEach((f, i) => {
    const label = typeof f.id === 'string' && f.id ? f.id : `findings[${i}]`;
    say(/^U\d{1,6}$/.test(String(f.id)), `${label}.id: U and a number (audit.mjs id gives the next)`);
    say(!findings.has(label), `${label}: twice`);
    findings.set(label, f);
    written(f, label, 'title', 'who', 'where', 'happened', 'impact', 'fix', 'check');
    say(KINDS.includes(f.kind), `${label}.kind: ${oneOf(KINDS)}`);
    say(PRIORITIES.includes(f.priority), `${label}.priority: ${oneOf(PRIORITIES)}`);
    say(STATES.includes(f.state), `${label}.state: ${oneOf(STATES)}`);
    say(PROOFS.includes(f.proof), `${label}.proof: ${oneOf(PROOFS)}`);
    if (heavy && parts.length) say(called.has(f.area), `${label}.area: the part of the product, as the map calls it (${isText(f.area) ? `"${f.area}" is not there` : 'it is not written'}): ${listed(parts.map((p) => p.title))}`);
    else say(f.area === undefined || isText(f.area), `${label}.area: the part of the product`);
    for (const field of ['cause', 'cost', 'no_picture', 'known_ref', 'repeated']) say(f[field] === undefined || f[field] === null || typeof f[field] === 'string', `${label}.${field}: a sentence`);
    pictures(f, label);
    looked(f, label);
    if (f.proof === 'seen') say((Array.isArray(f.evidence) && f.evidence.length) || isText(f.no_picture), `${label}: a picture in evidence, or in no_picture what stands in its place (the exact words, the log line) and why`);
    if (['P0', 'P1'].includes(f.priority) && f.state !== 'fixed') {
      say(['seen', 'code'].includes(f.proof), `${label}.proof: P0 and P1 are seen or read in the code, never a judgement`);
      say(isText(f.repeated) || triedIn(f, tries).length, `${label}.repeated: P0 and P1 are tried again. The claim of a checker says in "of" which note it is, and the page counts by itself; without that, how many times out of how many and by whom`);
    }
    if (f.state === 'known') say(isText(f.known_ref), `${label}.known_ref: where the project already says it`);
    if (f.mended !== undefined) say(isText(f.mended) && f.state === 'open', `${label}.mended: what already holds of a finding that is "open", in words`);
    const old = ledger.findings[label], holder = ledger.taken[label];
    if (f.state === 'new') {
      say(!old || old.first === name, `${label}: the ledger already has it: "${old?.title}". Something else takes the next free number (audit.mjs id), the same thing is open, back or fixed`);
      say(old || !holder || holder === name, `${label}: this number was given to another run (${holder}). Take one with: audit.mjs id ${name}`);
    } else if (['open', 'back', 'fixed'].includes(f.state)) {
      say(old, `${label}: is not in the ledger, so it is new or known`);
    }
  });
  out.push(...problemsOfRisk(data, map, ledger.findings), ...problemsOfRule(rows('findings')));
  /** A list of ids of findings that are really there. */
  const links = (row, label, must) => {
    const v = row.findings;
    if (!say(Array.isArray(v) && v.every((id) => typeof id === 'string'), `${label}.findings: a list of ids`)) return [];
    for (const id of v) say(findings.has(id), `${label}: ${id} is not among the findings`);
    if (must) say(v.length, `${label}.findings: which findings it stands on`);
    return v;
  };

  // who tried what
  const scenarios = rows('scenarios'), ids = new Set(), dealt = new Map(castOf(run).map((p) => [p.id, p]));
  say(scenarios.length, 'scenarios: at least one, also when nothing could be run (untested)');
  scenarios.forEach((s, i) => {
    const label = typeof s.id === 'string' && s.id ? s.id : `scenarios[${i}]`;
    say(/^[A-Z][A-Z0-9]{0,11}(-[A-Z0-9]{1,8})?$/.test(String(s.id)), `${label}.id: capital letters and digits, S1 or FLOW1-A`);
    say(!ids.has(label), `${label}.id: twice`);
    ids.add(label);
    written(s, label, 'persona', 'role', 'device', 'goal', 'checkpoint', 'observed');
    const known = say(STATUSES.includes(s.status), `${label}.status: ${oneOf(STATUSES)}`), played = s.status !== 'untested';
    say(isTexts(s.steps) && (s.steps.length || !played), `${label}.steps: what was really done`);
    pictures(s, label);
    deeds(s, label);
    deeds(s, label, 'sent');
    const brings = played && dealt.get(s.id)?.brings;
    if (brings && say(isObject(s.brought) && isText(s.brought.what), `${label}.brought: {what, came}: what they were given that is not so (${brings.kind}), and what came of it`)) {
      const known = say(CAME.includes(s.brought.came), `${label}.brought.came: ${oneOf(CAME)}`);
      if (known && ['stopped', 'through'].includes(s.brought.came)) say((Array.isArray(s.findings) && s.findings.length) || isText(s.brought.why), `${label}.brought: it ${s.brought.came === 'through' ? 'went in and nobody noticed' : 'stopped them and nothing said why'}. That is a finding, or "why" says why it is none`);
    }
    const who = dealt.get(seatOf(String(s.id)));
    if (who && played) say(nameOf(s) === who.name, `${label}.persona: ${who.name} was dealt to it: "${who.persona}"`);
    if (['full', 'area'].includes(data.mode) && played) say(!met.has(nameOf(s)), `${label}.persona: ${nameOf(s)} played already in run ${met.get(nameOf(s))}. Every run has people of its own`);
    if (played) {
      if (heavy && can.length) say(s.did !== undefined, `${label}.did: what was really done, of what can be done by the map ([] when they got to nothing): ${listed(can.map((c) => c.id))}`);
      if (heavy && can.length && dealt.has(s.id)) say(isTexts(s.sent) && s.sent.length, `${label}.sent: what their jobs asked them to do, by the same names, whether they got there or not`);
      say(s.moves === null || isCount(s.moves), `${label}.moves: how many moves it took, a whole number, or null when nobody counted`);
      say(s.wrong === null || isCount(s.wrong), `${label}.wrong: how many of them were wrong turns, a whole number, or null when nobody counted`);
      say(s.minutes === null || (Number.isFinite(s.minutes) && s.minutes >= 0), `${label}.minutes: a number, or null when nobody measured`);
      if (isCount(s.moves) && isCount(s.wrong)) say(s.wrong <= s.moves, `${label}.wrong: more than its moves`);
    }
    const named = links({ findings: s.findings ?? [] }, label);
    if (known && !['pass', 'untested'].includes(s.status)) say(named.length, `${label}: did not pass, and names no finding`);
  });

  // the same list on every screen
  const round = data.round === undefined && !['full', 'area'].includes(data.mode) ? [] : rows('round'), not = data.round_not ?? {}, tried = new Set();
  const whole = ['full', 'area'].includes(data.mode) && scenarios.some((s) => s.status !== 'untested');
  round.forEach((row, i) => {
    const label = `round[${i}]`;
    written(row, label, 'screen', 'role');
    if (heavy && parts.length) say(called.has(row.part), `${label}.part: the part of the map that this screen belongs to (${isText(row.part) ? `"${row.part}" is not there` : 'it is not written'}): ${listed(parts.map((p) => p.title))}`);
    deeds(row, label);
    if (!say(isObject(row.tried) && Object.keys(row.tried).length, `${label}.tried: {"empty": "ok", "twice": ["U3"], …}`)) return;
    for (const [act, came] of Object.entries(row.tried)) {
      if (!say(ACTS.includes(act), `${label}.tried.${act}: ${oneOf(ACTS)}`)) continue;
      if (Array.isArray(came)) links({ findings: came }, `${label}.tried.${act}`, true);
      else say(came === 'ok', `${label}.tried.${act}: "ok", or the findings that came of it, ["U3"]. What was not tried there is left out`);
      tried.add(act);
    }
  });
  out.push(...problemsOfLeft(run, data, whole));
  out.push(...problemsOfSecond(run, data, whole, ACTS));
  out.push(...problemsOfStories(run, data, whole && asksOf(run) >= 8));
  if (say(isObject(not), 'round_not: {"offline": "why nobody could try it"}')) for (const [act, why] of Object.entries(not)) say(ACTS.includes(act) && isText(why), `round_not.${act}: ${ACTS.includes(act) ? 'why nobody tried it' : oneOf(ACTS)}`);
  if (whole) {
    // one goes over a screen whole and another tries a few acts there: the screen was looked at
    const looked = new Set(round.filter((row) => isObject(row.tried) && 'sight' in row.tried).map((row) => row.screen)), unseen = [...new Set(round.map((row) => row.screen))].filter((s) => !looked.has(s));
    if (tried.has('sight')) say(!unseen.length, `round: ${unseen.length} screens on which something was tried and nobody looked at them whole ("sight"): ${unseen.slice(0, 8).join(', ')}${unseen.length > 8 ? ' …' : ''}`);
    const left = ACTS.filter((act) => !tried.has(act) && !(isObject(not) && act in not) && (asksOf(run) >= 5 || !SINCE_5.includes(act)));
    say(!left.length, `round: nobody tried ${left.join(', ')} on any screen. An agent ux-sweeper tries them, or round_not says why it could not be done`);
    const told = new Set(round.flatMap((row) => (Array.isArray(row.did) ? row.did : [])));
    // their file stays as they wrote it: what another name of theirs is, the lead says here
    const known = data.round_names ?? {};
    if (say(isObject(known), 'round_names: {"a name in results/": "the name in the map, or in words why it is none"}')) for (const [theirs, ours] of Object.entries(known)) say(isText(ours), `round_names.${theirs}: the name in the map that it is, or in words why it is none`);
    for (const [name, all] of able.size ? sweptOf(run) : []) {
      const strange = all.filter((id) => !able.has(id) && !isText(known[id])), did = [...new Set(all.map((id) => (able.has(id) ? id : known[id])))], lost = did.filter((id) => able.has(id) && !told.has(id));
      say(!strange.length, `round: results/${name}.json says that these were done, and the map does not know them: ${listed(strange)}. Their file stays as it is: round_names says for each its name in the map, or why it is none; what the map misses is added to its "can"`);
      say(!lost.length, `round: results/${name}.json says that these were done, and no row has them in "did": ${listed(lost)}`);
    }
  }

  // the same job by people who are not alike, and what the group says
  if (whole) {
    const must = heavy ? 2 : 1, sat = panelsOf(scenarios.filter((s) => s.status !== 'untested')).filter((p) => p.seats.length >= SEATS);
    say(sat.length >= must || isText(data.panel_not), `panel: ${heavy ? 'the two jobs' : 'the one job'} that matter most, each done by three people who are not alike (P1-A, P1-B, P1-C). There ${sat.length === 1 ? 'is one' : 'is none'}: one person alone does not tell the product from the person. Nobody could play them: panel_not says why`);
  }
  if (whole) say(dealt.size || isText(data.cast_not) || isText(data.panel_not), 'cast: the people of a whole check are dealt, so that they are not alike and are not those of the runs before: audit.mjs cast. They were not: cast_not says why');
  out.push(...problemsOfWork(run, data, scenarios, dealt.size > 0));
  out.push(...problemsOfCalendar(data, scenarios, heavy && asksOf(run) >= 3 && dealt.size > 0 && !isText(data.work_not)));
  if (whole && voicesOf(run).size >= SEATS) {
    const said = data.group, some = isObject(said) && [said.agree, said.split].some((v) => Array.isArray(v) && v.length);
    say(some, 'group: {"agree": [{"says", "who": ["P1-A", "S4"]}], "split": [ … ]}: where the people agree and where they part. "audit.mjs group" lays their answers beside each other');
  }
  if (isObject(data.group)) {
    for (const field of ['agree', 'split']) {
      const list = data.group[field] ?? [];
      if (!say(Array.isArray(list) && list.every(isObject), `group.${field}: a list of {"says", "who"}`)) continue;
      list.forEach((g, i) => {
        written(g, `group.${field}[${i}]`, 'says');
        if (say(isTexts(g.who) && g.who.length >= 2, `group.${field}[${i}].who: two people at least, by the names of their scenarios`)) for (const id of g.who) say(ids.has(id), `group.${field}[${i}]: ${id} is not among the scenarios`);
      });
    }
  }

  // nothing that somebody saw is lost on the way
  const { claims, broken } = claimsOf(run), taken = takenBy(data), noted = new Set(claims.map((c) => c.id));
  for (const file of broken) say(false, `${file}: cannot be read, it is not whole JSON. What stands in it is not in the report`);
  for (const f of rowsOf(data.findings)) if (f.from !== undefined && say(isTexts(f.from), `${f.id}.from: a list of what was noted, ["S4:2"]`)) for (const id of f.from) say(noted.has(id), `${f.id}.from: ${id} is written nowhere in results/. "audit.mjs claims --all" lists what is`);
  for (const f of rowsOf(data.findings)) if (f.state !== 'fixed' && (asksOf(run) >= 7 || f.cases !== undefined)) out.push(...problemsOfCases(f));
  if (data.left_out !== undefined) {
    rows('left_out').forEach((l, i) => {
      written(l, `left_out[${i}]`, 'why');
      if (say(isTexts(l.claims) && l.claims.length, `left_out[${i}].claims: a list of what was noted, ["S4:2"]`)) for (const id of l.claims) say(noted.has(id), `left_out[${i}]: ${id} is written nowhere in results/`);
    });
  }
  for (const [id, by] of taken) say(!by.includes('left_out') || by.length === 1, `${id} stands in both: left_out and ${by.find((b) => b !== 'left_out') ?? 'left_out again'}`);
  const lost = claims.filter((c) => !taken.has(c.id)).map((c) => c.id);
  say(!lost.length, `${lost.length} things that were noted are neither in a finding ("from") nor in left_out with a reason. "audit.mjs claims" shows each: ${listed(lost)}`);

  // somebody who was not there held every finding beside its picture
  const shown = [...findings.values()].filter((f) => f.state !== 'fixed' && isTexts(f.evidence) && f.evidence.length), results = path.join(run, 'results');
  out.push(...problemsOfPictures(run, shown, heavy && existsSync(results) && readdirSync(results).some((f) => /^check.*\.json$/.test(f))));

  // whoever did not write it has read it beside its sources
  if (data.answered !== undefined) say(isObject(data.answered) && Object.values(data.answered).every(isText), 'answered: {"what was held against the report": "why it stays as it is"}');
  if (data.reading_not !== undefined) say(isText(data.reading_not), 'reading_not: why nobody but its writer read the report, in words');
  out.push(...unreadOf(run, data));

  // a real place: what was made there is gone or told of, and what it did not let anybody try is told
  for (const line of waitsOfSpaces(run)) say(false, line);
  const waits = waitingToGo(run);
  say(!waits.length, `${waits.length} records that the check made in a real place wait to be removed: ${waits.map((w) => [w.n, w.made, w.id].filter(Boolean).join(' ')).join(', ')}. Remove each and see that it is gone, then: audit.mjs made gone ${waits[0]?.n} "how it was seen", or for one that stays: audit.mjs made stays ${waits[0]?.n} "why, and where it stands"`);
  if (data.place !== undefined) {
    const at = data.place, count = (n) => Number.isInteger(n) && n >= 0;
    say(isObject(at) && isTexts(at.real) && at.real.length && at.real.every((o) => /^https?:\/\//.test(o)) && isObject(at.held) && ['pay', 'send', 'write', 'erase'].every((k) => count(at.held[k]))
      && count(at.made) && count(at.gone) && Array.isArray(at.stays) && at.stays.every((s) => isObject(s) && isText(s.what) && isText(s.why)) && [undefined, true].includes(at.signedIn) && (at.spaces === undefined || areSpaces(at.spaces)),
    'place: written by "report" from what the run holds, {"real": [address], "held": {"pay", "send", "write", "erase"}, "made", "gone", "stays": [{"what", "why"}], "spaces": [{"name", "gone" or "stays" or "returned" or "kept" or "failed"}]}. Take it out, and it is written again');
  }
  if (data.updated !== undefined) say(Array.isArray(data.updated) && data.updated.every((u) => isObject(u) && isText(u.address) && [u.from, u.to].every((at) => /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(at))), 'updated: written by "report" from what the run holds, [{"address", "from", "to"}]. Take it out, and it is written again');
  const real = realOf(run);
  if (real.length || data.place) say(Array.isArray(data.boundaries) && data.boundaries.length, `boundaries: the run was on a real place${real.length ? ` (${real.join(', ')})` : ''}, and what it did not let anybody try has to be told. A place that is in truth for trying: audit.mjs place URL --is trial --says "who said so, and where it stands"`);

  // from hand to hand
  rows('handoffs').forEach((h, i) => {
    const label = `handoffs[${i}]`;
    written(h, label, 'from', 'to', 'what', 'sees', 'back');
    say(RESULTS.includes(h.result), `${label}.result: ${oneOf(RESULTS)}`);
    if (h.result !== 'untested' || h.proof !== undefined) say(PROOFS.includes(h.proof), `${label}.proof: ${oneOf(PROOFS)}`);
    const lost = ['gap', 'silent'].includes(h.result);
    if (h.findings !== undefined) links(h, label);
    if (lost) say((Array.isArray(h.findings) && h.findings.length) || isText(h.why), `${label}.findings: "${h.what}" did not arrive whole. Which finding says so, ["U3"], or "why" it is none (decided, known: where it is written)`);
    if (h.between !== undefined && say(Array.isArray(h.between) && h.between.length === 2, `${label}.between: two ids of a flow, ["FLOW1-A", "FLOW1-B"]`)) for (const id of h.between) say(ids.has(id), `${label}: ${id} is not among the scenarios`);
  });
  for (const flow of flowsOf({ scenarios: scenarios.filter((s) => typeof s.id === 'string'), handoffs: rowsOf(data.handoffs) })) {
    flow.passages.forEach((found, i) => {
      const [a, b] = [flow.stations[i], flow.stations[i + 1]];
      say(found.length || a.status === 'untested' || b.status === 'untested', `${a.id} to ${b.id}: what passed between them, and did it arrive? A row in handoffs with "between": ["${a.id}", "${b.id}"]`);
    });
  }

  // what was covered
  const coverage = rows('coverage'), areas = areasOf(coverage);
  if (heavy) say(coverage.length, 'coverage: a full run says of every role and every area whether it was played, seen, read or not');
  coverage.forEach((c, i) => {
    say(isText(c.role), `coverage[${i}].role: is not written`);
    if (!say(isObject(c.areas) && Object.keys(c.areas).length, `coverage[${i}].areas: {"orders": "played", …}`)) return;
    // with a map, whatever is not written was not covered: the page says it so
    for (const area of areas) say(COVERED.includes(c.areas[area]) || (parts.length && c.areas[area] === undefined), `coverage[${i}].areas.${area}: ${oneOf(COVERED)}`);
  });
  if (parts.length) {
    const covers = (p) => coverage.some((c) => isObject(c.areas) && [c.areas[p.title], c.areas[p.name]].some((how) => how && how !== 'not'));
    const forgotten = parts.filter((p) => !covers(p) && round.some((row) => [p.title, p.name].includes(row.part)));
    say(!forgotten.length, `coverage: ${listed(forgotten.map((p) => p.title))}: stands as not covered, and the round went over its screens. It is at least "seen", for the role that the round was in`);
    for (const area of areas) say(called.has(area), `coverage: "${area}" is not a part of the map. Its parts: ${listed(parts.map((p) => p.title))}`);
    // a part that was left out of the plan without a word is how the heavy things of a large product get missed
    const idle = isObject(data.not_played) ? data.not_played : {}, worked = (p) => coverage.some((c) => isObject(c.areas) && [c.areas[p.title], c.areas[p.name]].includes('played'));
    const silent = parts.filter((p) => p.state !== 'planned' && !worked(p) && !isText(idle[p.title] ?? idle[p.name]));
    if (heavy) say(!silent.length, `not_played: ${silent.length} parts in which nobody did a job, and it is not said why: ${listed(silent.map((p) => p.title ?? p.name))}. Give somebody a job there, or {"${silent[0]?.title ?? ''}": "why nobody could"}`);
    for (const area of Object.keys(idle)) say(called.has(area), `not_played: "${area}" is not a part of the map`);
    const unsaid = parts.filter((p) => !described(p));
    if (heavy) say(!unsaid.length, `map.json: ${unsaid.length} parts are not described (title, for, who, state), and nothing can be said of the whole without them: ${listed(unsaid.map((p) => p.name))}`);
    const mute = parts.filter((p) => p.state !== 'planned' && !saysCan(p));
    if (heavy) say(!mute.length, `map.json: ${mute.length} parts do not say what can be done in them, "can": {"cancel": "Cancel an order"} (small letters, digits and -), or {} where one only looks: ${listed(mute.map((p) => p.name))}`);
  }

  // conclusions and proposals
  const conclusions = rows('conclusions');
  if (heavy) say(conclusions.length, 'conclusions: a full run ends with one at least: a pattern, or one cause under several findings');
  conclusions.forEach((c, i) => {
    written(c, `conclusions[${i}]`, 'title', 'says');
    links(c, `conclusions[${i}]`, findings.size > 0);
  });
  rows('proposals').forEach((p, i) => {
    const label = `proposals[${i}]`;
    written(p, label, 'title', 'gives', 'how', 'first_step');
    say(VALUES.includes(p.value), `${label}.value: 1, 2 or 3 (3 is worth the most)`);
    say(EFFORTS.includes(p.effort), `${label}.effort: ${oneOf(EFFORTS)}`);
    links(p, label);
  });
  rows('decisions').forEach((d, i) => written(d, `decisions[${i}]`, 'question', 'recommend', 'why', 'otherwise'));
  // what a simulated person cannot settle
  if (data.real !== undefined || (heavy && [...findings.values()].some((f) => f.state !== 'fixed'))) {
    const real = data.real === undefined ? [] : rows('real');
    say(real.length > 0 && real.length <= MOST_REAL, `real: what to try with one real person, one to five things {try, watch, findings}: where people here understood, guessed or gave up, and only a person who exists can say whether it is so. It has ${real.length}`);
    real.forEach((x, i) => {
      written(x, `real[${i}]`, 'try', 'watch');
      if (say(isTexts(x.findings) && x.findings.length, `real[${i}].findings: which findings it would settle, one at least`)) for (const id of x.findings) say(findings.has(id), `real[${i}]: ${id} is not among the findings`);
    });
  }

  out.push(...problemsOfCircles(run, data, map, findings, (t) => otherTongue(t, data.language)));
  out.push(...problemsOfGiven(run, data, findings), ...problemsOfMending(run, data));

  eachText(data, '', (text, at) => say(!plainlySecret(text), `${at}: looks like a password or a key. It does not go into a report`));
  return out;
}

/** Whole words in letters that whoever reads the report does not read in it. One word alone may be a name. */
const otherTongue = (text, language) => (short(language) === 'he' ? !/[\u05d0-\u05ea]/.test(text) && (text.match(/[A-Za-z]{2,}/g) ?? []).length > 1 : short(language) === 'en' && /[\u05d0-\u05ea]/.test(text));
const listed = (names) => `${names.slice(0, 40).join(', ')}${names.length > 40 ? ' …' : ''}`;
const rowsOf = (v) => (Array.isArray(v) ? v.filter(isObject) : []);

/** The areas of the whole table, in the order in which they are first met. */
export const areasOf = (coverage) => [...new Set(coverage.flatMap((c) => (isObject(c.areas) ? Object.keys(c.areas) : [])))];

/** The whole table: every part of the map for every role, and what nobody wrote was not covered. Without a map, what was written. */
export function coverageOf(data, map) {
  const parts = partsOf(map).filter((p) => p.state !== 'planned' || rowsOf(data.coverage).some((c) => c.areas?.[p.title] ?? c.areas?.[p.name]));
  if (!parts.length) return { parts: areasOf(rowsOf(data.coverage)).map((title) => ({ title })), roles: rowsOf(data.coverage) };
  return { parts, roles: rowsOf(data.coverage).map((c) => ({ role: c.role, areas: Object.fromEntries(parts.map((p) => [p.title, c.areas[p.title] ?? c.areas[p.name] ?? 'not'])) })) };
}

function sizeAt(file) {
  try {
    return sizeOf(readFileSync(file));
  } catch {
    return null;
  }
}

function pictureProblem(file) {
  let is;
  try {
    is = lstatSync(file);
  } catch {
    return 'is missing';
  }
  if (is.isSymbolicLink()) return 'is a link, and not a file of this run';
  if (!is.isFile() || !is.size) return 'is empty';
  return sizeOf(readFileSync(file)) ? '' : 'is not a picture';
}

function eachText(value, at, act) {
  if (typeof value === 'string') act(value, at);
  else if (Array.isArray(value)) value.forEach((v, i) => eachText(v, `${at}[${i}]`, act));
  else if (isObject(value)) for (const [k, v] of Object.entries(value)) eachText(v, at ? `${at}.${k}` : k, act);
}

const JARGON = /(?<![\p{L}\p{N}_./])(?<![A-Za-z0-9]-)(?:README|API|JSON|HTTP|HTML|CSS|DOM|SQL|null|undefined|endpoint|cookies?|commit|back-?end|front-?end|localStorage|retest|(?:apps?|src|lib|packages|pages|server|client|public)\/[\w./-]+|[\w./-]+\.(?:m?[jt]sx?|py|rb|php|go|java|cs|vue|svelte|liquid|css|html|json|ya?ml|sql|env))(?![\p{L}\p{N}_])|(?<=^|[\s(\u200e])\/[a-z][\w/-]*|(?<![\p{L}\p{N}_./])[a-z]\w*\.(?:[a-z]+[A-Z]\w*|(?!(?:com|net|org|co|io|il|uk|eu|app|dev|shop|store|site|info|ai|me|test|local|edu|gov)(?![\w-]))[a-z]{2,}(?![\w.]))|(?<!\p{L})[והבלמש]{0,2}עדשה \d+|(?<!\p{L})[Ll]ens \d+|(?<![A-Za-z0-9_])(?<![A-Za-z0-9]-)(?:sweep|check|needs)-\d+(?![\w-])|(?<![A-Za-z0-9_])(?<![A-Za-z0-9]-)ux-(?:tester|sweeper|checker|examiner|reader)s?(?![\w-])|(?<!\p{L})[והבלמש]{0,2}(?:עוגיי?ה|עוגיות|קומיט|אנדפוינט|באק-?אנד|פרונט-?אנד|רינדור)(?!\p{L})/gu;
/** The names that the package gives to its own things: those that are no word of any language, and those that are plain words in English alone. */
const OWN = /(?<![A-Za-z0-9_])(?<![A-Za-z0-9_]-)(?:left_out|round_not|round_names|not_so|not_for_me|not_played|not_tried|seen_on_the_way|panel_not|work_not|cast_not|reading_not|story_not|exam-\d+|(?:hand|need|way|word|missed|suspicion|other|left|forgot|pile|slow|sum|state|told|setting|decided|not-built)-\d+)(?![\w-])/g;
const OWN_ENGLISH = /(?<![A-Za-z0-9_])(?<![A-Za-z0-9_]-)(?:real|pretended|decisions|round|brought|handoffs|boundaries|lessons|scenarios|findings|conclusions|proposals|coverage|mended|through|stopped|caught|unused|friction|partial|blocked|untested|silent|judgement|sweep|check)(?![\w-])/g;
/** What the person reads. `cause` and the like are for whoever mends. */
const READ = { '': ['project', 'scope', 'summary'], findings: ['title', 'where', 'before', 'happened', 'expected', 'harm', 'not_so', 'impact', 'fix', 'stays', 'elsewhere', 'check'], conclusions: ['title', 'says'], proposals: ['title', 'gives', 'how', 'first_step'], decisions: ['question', 'recommend', 'why', 'otherwise'], real: ['try', 'watch'], given: ['where'], scenarios: ['goal', 'observed'], handoffs: ['what', 'sees', 'back'], stories: ['came'], left_out: ['why'] };

/** Words that only a programmer knows, where the person reads: "U3.happened: JSON". What is quoted from the screen stays as it is. `names` are those that the map gives to what can be done. */
export function jargonOf(data, names = []) {
  const out = [], look = (text, at) => {
    const said = isText(text) ? text.replace(/"[^"]*"|«[^»]*»|“[^”]*”|'[^']*'/g, ' ') : '', whole = new Set(said.match(/[a-z][\w-]*\.[\w-]+/g) ?? []);
    const met = [...new Set([JARGON, OWN, ...(short(data.language) === 'en' ? [] : [OWN_ENGLISH])].flatMap((of) => said.match(of) ?? []).concat(names.filter((name) => whole.has(name))))];
    if (met.length) out.push(`${at}: ${met.join(', ')}`);
  };
  for (const [field, names] of Object.entries(READ)) {
    (field ? rowsOf(data[field]) : [data]).forEach((row, i) => names.forEach((name) => look(row[name], `${field ? `${row.id ?? `${field}[${i}]`}.` : ''}${name}`)));
  }
  for (const f of rowsOf(data.findings)) if (isObject(f.risk)) eachText(f.risk, `${f.id}.risk`, look);
  if (isObject(data.next)) eachText(data.next, 'next', look);
  eachText(data.boundaries, 'boundaries', look);
  eachText(data.pretended, 'pretended', look);
  rowsOf(data.calendar).forEach(({ what, not, moved }, i) => eachText({ what, not, moved }, `calendar[${i}]`, look));
  rowsOf(data.not_tried).forEach(({ what, why }, i) => eachText({ what, why }, `not_tried[${i}]`, look));
  eachText(data.keep, 'keep', look);
  for (const [at, said] of circleWords(data)) look(said, at);
  if (isObject(data.group)) for (const side of ['agree', 'split']) rowsOf(data.group[side]).forEach((row, i) => look(row.says, `group.${side}[${i}].says`));
  return out;
}
