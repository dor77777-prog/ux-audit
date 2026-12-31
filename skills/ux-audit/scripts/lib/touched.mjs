// What a change touches: from the changed files to the parts of the product, to the parts beside them, to what can be done
// there, to what is open there, and to the ways of the last run that pass there.
import path from 'node:path';
import { Problem, isObject, readJson } from './base.mjs';
import { changedSince, daysSince, linesSince } from './changed.mjs';
import { circleInWords, circleToPlay } from './circles-after.mjs';
import { inState, ledgerOf } from './ledger.mjs';
import { closedBy } from './look/files.mjs';
import { pagesOf } from './look/pages.mjs';
import { mapOf, partsOf } from './map.mjs';
import { git, names as split } from './programs.mjs';
import { realOf, recordsOf } from './real.mjs';
import { inGit } from './repo.mjs';
import { auditOf, runsOf } from './runs.mjs';
import { placer } from './touch/place.mjs';
import { openSource } from './touch/source.mjs';
import { placesOf } from './touch/units.mjs';
import { waysFolder } from './ways.mjs';

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

/** The runs of a home with what they hold; one that cannot be read is left out. */
export const readRuns = (home) => runsOf(home).flatMap((r) => {
  try {
    return [{ ...r, data: auditOf(r.folder) }];
  } catch {
    return [];
  }
});

/**
 * The parts of the product as `touched` and `known` see them: by map.json, or by the pages alone where no map was made.
 * A part that was joined to another counts as that other; one that was dropped or is gone, not at all.
 */
export function modelOf(root, home, source, map = mapOf(home)) {
  const pages = pagesOf(source), parts = new Map();
  if (map) for (const p of partsOf(map)) if (p.state !== 'planned') parts.set(p.name, p);
  if (!map) for (const { part, page } of pages) {
    if (!parts.has(part)) parts.set(part, { name: part, title: part, pages: [] });
    parts.get(part).pages.push(page);
  }
  const followed = (name, seen = new Set()) => {
    const into = map && text(map.parts[name]?.into);
    return into && !seen.has(into) ? followed(into, seen.add(into)) : name;
  };
  const listing = new Map();
  for (const [name, p] of parts) for (const page of strings(p.pages)) listing.set(page, [...(listing.get(page) ?? []), name]);
  const found = pages.map((x) => ({ ...x, names: [...new Set([followed(x.part), ...(listing.get(x.page) ?? [])])].filter((n) => parts.has(n)) }));
  return { map, parts, rows: found };
}

/** A run as the point since which is asked: when it was, at which commit, and what was not in a commit then. */
export function pointOf(r, kept) {
  const row = kept.find((k) => k.run === r.run) ?? {};
  return { kind: 'run', run: r.run, number: r.number, row: { run: r.run, at: r.about.at ?? row.at, commit: r.about.commit ?? row.commit }, dirty: r.about.dirty ?? {} };
}

/** By what a run or a commit is named, the point since which is asked. */
function point(root, home, since) {
  const runs = runsOf(home), kept = ledgerOf(home).runs;
  const ofRun = (r) => pointOf(r, kept);
  if (since === undefined) {
    const last = kept[kept.length - 1];
    const run = runs.find((r) => r.run === last?.run) ?? runs[runs.length - 1];
    if (run) return ofRun(run);
    if (last) return { kind: 'run', run: last.run, number: last.number, row: last, dirty: {} };
    throw new Problem('no run was made here yet: say since when, touched --since COMMIT (or a branch)');
  }
  const run = runs.find((r) => r.run === since || String(r.number) === since);
  if (run) return ofRun(run);
  const commit = !since.startsWith('-') && git(root, 'rev-parse', '--verify', '-q', `${since}^{commit}`);
  if (commit?.ok) return { kind: 'ref', ref: since, row: { run: since, commit: commit.out.trim() }, dirty: {} };
  throw new Problem(`--since ${since}: no run of this home and no commit or branch of this project has that name`);
}

/** The changed files with the lines of each. */
export function changesSince(root, at) {
  if (at.kind === 'ref') {
    const files = [...new Set([...split(git(root, 'diff', '--name-only', '--no-renames', '--no-ext-diff', '-z', at.row.commit).out), ...split(git(root, 'ls-files', '-z', '--others', '--exclude-standard').out)])].sort();
    return { files, by: 'ref', base: at.row.commit };
  }
  const now = changedSince(root, at.row, at.dirty);
  return { files: now.files, by: now.by, base: now.by === 'commit' ? at.row.commit : 'HEAD' };
}

/** What is said of a place in a file: its lines from 1, and the name of the function or block that it stands in. */
const spot = ({ from, to, name, function: is }) => ({ from, to, ...(name ? { name } : {}), ...(is ? { function: true } : {}) });

/** So many parts are always named one by one; of more, only where they are not more than half of all. */
const FEW = 3;

/** Of what the changed places write: {feel: the parts that only the data ties to them, with why, wide: the records that most parts share}. */
function feltIn(writes, model, first) {
  const records = new Map(), titled = (name) => ({ name, title: text(model.parts.get(name).title) || name });
  for (const w of writes) {
    if (!records.has(w.key)) records.set(w.key, { word: w.word, parts: new Map() });
    const r = records.get(w.key), what = w.fields.length && w.fields.length <= 3 ? w.fields.map((f) => `${w.word}.${f}`).join(', ') : w.word;
    for (const [name, lines] of w.parts) if (!first.has(name)) { const p = r.parts.get(name) ?? { lines: 0, why: `reads ${what}, which ${w.file}, line ${w.line}, writes` }; p.lines = Math.max(p.lines, lines); r.parts.set(name, p); }
  }
  const feel = new Map(), wide = [];
  for (const r of records.values()) {
    if (r.parts.size > FEW && r.parts.size * 2 > model.parts.size) {
      wide.push({ record: r.word, parts: r.parts.size, most: [...r.parts].sort((a, b) => b[1].lines - a[1].lines || a[0].localeCompare(b[0])).slice(0, 3).map(([name]) => titled(name)) });
      continue;
    }
    for (const [name, p] of r.parts) { if (!feel.has(name)) feel.set(name, { records: new Set(), why: new Set() }); feel.get(name).records.add(r.word); feel.get(name).why.add(p.why); }
  }
  return { feel: [...feel].map(([name, f]) => ({ ...titled(name), records: [...f.records], why: [...f.why].slice(0, 2).join('; ') })).sort((a, b) => a.name.localeCompare(b.name)), wide };
}

/**
 * Which parts the changed files are felt in: {parts: name → [{file, how, via}], feel, wide, shared, unplaced, unreached, places, unseen}.
 * Every changed place of a file is asked by itself: one that reached a part does not speak for another that reached none.
 */
export function placeChanges(root, home, files, base) {
  const map = mapOf(home), avoid = strings(map?.avoid);
  const seen = files.filter((f) => !closedBy(avoid, f));
  const source = openSource(root, avoid), model = modelOf(root, home, source), hunks = linesSince(root, base);
  const there = new Set(source.names), gone = seen.filter((f) => !there.has(f));
  const { place, holds, felt } = placer({ source, parts: model.parts, rows: model.rows, rails: Boolean(source.has(/^config\/routes\.rb$/)), gone });
  const writes = [];
  const out = { model, holds, source, parts: new Map(), shared: [], unplaced: [], unreached: [], places: 0, unseen: 0, closed: files.length - seen.length };
  for (const file of seen) {
    const lines = source.text(file).split('\n'), whole = { lines: [], gone: [], whole: true, from: 1, to: Math.max(1, lines.length - (lines.at(-1) ? 0 : 1)) };
    const places = hunks.has(file) && there.has(file) ? placesOf(lines, hunks.get(file).map((h) => ({ ...h, lines: h.lines.map((n) => n - 1) }))) : [whole];
    const said = (places.length ? places : [whole]).map((p) => ({ ...spot(p), ...(model.parts.size ? place(file, p) : place(file, p).unseen ? { unseen: true } : { unplaced: true }) }));
    if (said.some((p) => p.unseen)) { out.unseen += 1; continue; }
    out.places += said.length;
    if (model.parts.size) for (const p of places.length ? places : [whole]) writes.push(...felt(file, p.whole ? { lines: lines.map((_, i) => i).slice(0, 400), gone: [] } : p));
    for (const p of said.filter((x) => x.parts)) for (const [name, way] of p.parts) {
      if (!out.parts.has(name)) out.parts.set(name, []);
      const already = out.parts.get(name);
      if (!already.some((f) => f.file === file)) already.push({ file, how: way.how, ...(way.via ? { via: way.via } : {}) });
    }
    const shared = said.filter((p) => p.shared), none = said.filter((p) => p.unplaced);
    if (shared.length === said.length) out.shared.push({ file, parts: Math.max(...shared.map((p) => p.shared)) });
    else out.shared.push(...shared.map((p) => ({ file, parts: p.shared, ...spot(p) })));
    if (none.length === said.length) out.unplaced.push(file);
    out.unreached.push(...none.map((p) => ({ file, ...spot(p) })));
  }
  return Object.assign(out, feltIn(writes, model, out.parts));
}

/** The parts that keep the same record as a touched one, or stand before or after it. */
function besideOf(parts, touched, felt) {
  // a record that a large share of all parts keeps ties everything to everything
  const keepers = new Map();
  for (const p of parts.values()) for (const r of strings(p.records)) keepers.set(r, (keepers.get(r) ?? 0) + 1);
  const common = (r) => keepers.get(r) > Math.max(3, parts.size / 5);
  const out = new Map();
  const add = (name, why) => {
    if (!parts.has(name) || touched.has(name) || felt.some((f) => f.name === name)) return;
    if (!out.has(name)) out.set(name, new Set());
    out.get(name).add(why);
  };
  for (const name of touched.keys()) {
    const p = parts.get(name), title = text(p.title) || name, records = new Set(strings(p.records).filter((r) => !common(r)));
    for (const to of strings(p.to)) add(to, `takes from ${title}`);
    for (const from of strings(p.from)) add(from, `hands to ${title}`);
    for (const [other, o] of parts) {
      if (strings(o.to).includes(name)) add(other, `hands to ${title}`);
      if (strings(o.from).includes(name)) add(other, `takes from ${title}`);
      const shared = strings(o.records).filter((r) => records.has(r));
      if (shared.length) add(other, `keeps ${shared.slice(0, 2).join(', ')}, as ${title} does`);
    }
  }
  return [...out].map(([name, why]) => ({ name, title: text(parts.get(name).title) || name, why: [...why].slice(0, 2).join('; ') }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Under which names a run may speak of a part: its name in the map, its title, and without the app before it. */
export const calledAs = (name, part) => [name, text(part.title), name.replace(/^.*: /, '')].filter(Boolean).map((s) => s.toLowerCase());

/** Which parts a finding of the runs stands in, by its area and by the rows of the round that it came of. */
export function findingsOf(runs, parts) {
  const by = new Map();
  for (const [name, part] of parts) for (const n of calledAs(name, part)) if (!by.has(n)) by.set(n, name);
  const of = new Map();
  const add = (id, said) => {
    const name = by.get(text(said).toLowerCase());
    if (!name) return;
    if (!of.has(id)) of.set(id, new Set());
    of.get(id).add(name);
  };
  for (const { data } of runs) {
    for (const f of rows(data.findings)) add(f.id, f.area);
    for (const row of rows(data.round)) for (const came of Object.values(isObject(row.tried) ? row.tried : {})) for (const id of strings(came)) add(id, row.part ?? row.screen);
  }
  return of;
}

/** The ways of the newest run that has any: who walked, and the pages they opened. Nothing of a picture is read. */
function waysOfLast(runs) {
  for (const run of [...runs].reverse()) {
    const kept = readJson(path.join(waysFolder(run.folder), 'ways.json'), null);
    if (kept?.ways?.length) {
      return { run, ways: kept.ways.map((w) => ({ id: w.id, chain: w.chain, opened: rows(w.steps).filter((s) => s.act === 'open').map((s) => s.path), findings: rows(kept.findings).filter((f) => f.way === w.id).map((f) => f.id) })) };
    }
    const records = recordsOf(run.folder);
    // of a place that real people use no ways are kept
    if (records.length && !realOf(run.folder).length) {
      const ways = records.filter((r) => r.sessions?.length && rows(r.jobs).some((j) => rows(j.entries).some((e) => !['open', 'begin', 'look', 'note', 'sift'].includes(e.act))))
        .map((r) => ({ id: r.member, chain: /^(flow\d*)-/.exec(r.member)?.[1] ?? r.member, opened: r.sessions.map((s) => { try { const u = new URL(s.address); return `${u.pathname}${u.search}${u.hash}`; } catch { return ''; } }), findings: [] }));
      if (ways.length) return { run, ways };
    }
  }
  return null;
}

/** The ids of the ways that pass in each part: by what their person did there, by the page they opened, by what they found. */
function passing(last, model, ofFinding) {
  const out = new Map([...model.parts.keys()].map((n) => [n, new Set()]));
  if (!last) return out;
  for (const way of last.ways) {
    const scenario = rows(last.run.data.scenarios).find((s) => String(s.id).toLowerCase() === way.id);
    const did = [...strings(scenario?.did), ...strings(scenario?.sent)].map((d) => d.slice(0, d.lastIndexOf('.')));
    const opened = way.opened.map((p) => String(p).replace(/^\/#/, '').replace(/[?#].*$/, '') || '/');
    for (const [name, part] of model.parts) {
      // the root is where everybody begins, and says of nobody that they passed somewhere
      const here = did.includes(name) || strings(part.pages).some((page) => page !== '/' && opened.includes(page)) || way.findings.some((id) => ofFinding.get(id)?.has(name));
      if (here) out.get(name).add(way.id);
    }
  }
  return out;
}

export function touched(root, home, since) {
  if (!inGit(root)) {
    const last = ledgerOf(home).runs.at(-1);
    return { git: false, days: last ? daysSince(last) : null };
  }
  const at = point(root, home, since), changes = changesSince(root, at);
  const placed = placeChanges(root, home, changes.files, changes.base);
  const { model } = placed, runs = readRuns(home), ofFinding = findingsOf(runs, model.parts);
  const ledger = ledgerOf(home), stateIds = (state, name) => inState(ledger, state).map(([id]) => id).filter((id) => ofFinding.get(id)?.has(name));
  const last = waysOfLast(runs), pass = passing(last, model, ofFinding);
  const parts = [...placed.parts].map(([name, files]) => {
    const p = model.parts.get(name);
    return { name, title: text(p.title) || name, files, can: isObject(p.can) ? p.can : {}, open: stateIds('open', name), mended: stateIds('fixed', name), ways: [...pass.get(name)] };
  }).sort((a, b) => b.files.length - a.files.length || a.name.localeCompare(b.name));
  // whoever hands a record on walks with those who take it: a chain is walked whole
  const chosen = new Set(parts.flatMap((p) => p.ways)), chains = new Set((last?.ways ?? []).filter((w) => chosen.has(w.id)).map((w) => w.chain));
  const only = (last?.ways ?? []).filter((w) => chains.has(w.chain)).map((w) => w.id);
  const circle = circleToPlay(runs, new Set(placed.parts.keys()));
  return {
    git: true,
    since: { by: changes.by, ...(at.kind === 'run' ? { run: at.run, number: at.number, days: daysSince(at.row) } : { ref: at.ref }) },
    map: Boolean(model.map), files: changes.files.length, parts, feel: placed.feel, wide: placed.wide, shared: placed.shared, beside: besideOf(model.parts, placed.parts, placed.feel),
    places: placed.places, unplaced: placed.unplaced, unreached: placed.unreached, unseen: placed.unseen, closed: placed.closed, cut: placed.source.cut,
    ways: { run: last?.run.run ?? null, only: only.join(',') },
    ...(circle ? { circle } : {}),
  };
}

const some = (list, most) => `${list.slice(0, most).join(', ')}${list.length > most ? ` and ${list.length - most} more` : ''}`;
const HOW = { files: () => 'map.json gives it this file', page: () => 'a page of it', used: (via) => `a page uses it${via ? ` (${via})` : ''}`, address: (via) => `it answers ${via}` };

/** "server.mjs, lines 120 to 131 (the function saveOrder)" */
export const placeInWords = ({ file, from, to, name, function: is }) => `${file}${from ? `, ${from === to ? `line ${from}` : `lines ${from} to ${to}`}` : ''}${name ? ` (${is ? 'the function ' : ''}${name})` : ''}`;

export function touchedInWords(said) {
  if (!said.git) return `this folder is not in git: which files changed cannot be told.${said.days === null ? '' : ` The last run was ${said.days} days ago.`}`;
  const { since } = said;
  const head = since.ref ? `since ${since.ref}` : `since run ${since.number} (${since.run}, ${since.days} days ago${since.by === 'date' ? '; its commit is gone, counted by the date' : ''})`;
  const one = said.files === 1, part = said.parts.length === 1 ? 'part' : 'parts';
  const out = [`${said.files} ${one ? 'file' : 'files'} changed ${head}. ${one ? 'It touches' : 'They touch'} ${said.parts.length} ${part}.`];
  if (!said.map) out.push('no map.json yet: the parts are told by their pages alone, and nothing is known of what is done there (audit.mjs map)');
  for (const p of said.parts.slice(0, 20)) {
    out.push('', `${p.name}${p.title !== p.name ? ` (${p.title})` : ''}`);
    for (const f of p.files.slice(0, 8)) out.push(`  ${f.file}: ${HOW[f.how](f.via)}`);
    if (p.files.length > 8) out.push(`  and ${p.files.length - 8} more files`);
    const can = Object.entries(p.can);
    if (can.length) out.push(`  can be done: ${some(can.map(([key, says]) => `${p.name}.${key} (${says})`), 12)}`);
    if (p.open.length) out.push(`  open findings: ${some(p.open, 20)}`);
    if (p.mended.length) out.push(`  said to be mended: ${some(p.mended, 20)}`);
    out.push(`  ways that pass here: ${p.ways.length ? some(p.ways, 20) : 'none'}`);
  }
  if (said.parts.length > 20) out.push('', `and ${said.parts.length - 20} more parts: ${some(said.parts.slice(20).map((p) => p.name), 40)}`);
  const called = (p) => `${p.name}${p.title !== p.name ? ` (${p.title})` : ''}`;
  if (said.feel.length || said.wide.length) out.push('', 'may feel it, by what is written alone; look there after the first list:', ...said.feel.slice(0, 20).map((p) => `  ${called(p)}: ${p.why}`), ...(said.feel.length > 20 ? [`  and ${said.feel.length - 20} more: ${some(said.feel.slice(20).map((p) => p.name), 40)}`] : []),
    ...said.wide.map((w) => `  ${w.record} is shared by ${w.parts} parts: ${w.most.map((p) => called(p)).join(', ')} write or show it the most`));
  if (said.shared.length) out.push('', 'shared, and not told of one part:', ...said.shared.slice(0, 12).map((s) => `  ${placeInWords(s)}: shared by ${s.parts} parts`), ...(said.shared.length > 12 ? [`  and ${said.shared.length - 12} more`] : []));
  if (said.beside.length) out.push('', 'beside them:', ...said.beside.slice(0, 12).map((b) => `  ${b.name}${b.title !== b.name ? ` (${b.title})` : ''}: ${b.why}`), ...(said.beside.length > 12 ? [`  and ${said.beside.length - 12} more: ${some(said.beside.slice(12).map((b) => b.name), 30)}`] : []));
  if (said.unreached.length) out.push('', `not placed, ${said.unreached.length} of ${said.places} changed places: read each, and say in map.json which part its file belongs to: files`, ...said.unreached.slice(0, 30).map((p) => `  ${placeInWords(p)}: reached no part. Read it`), ...(said.unreached.length > 30 ? [`  and ${said.unreached.length - 30} more`] : []));
  if (said.unseen) out.push('', `${said.unseen} changed files that nobody sees (documents, tests, settings of the build)`);
  if (said.cut) out.push('', 'the project is very large and not all of its code was read: who uses a file may be missing');
  out.push('', said.ways.only ? `ways of ${said.ways.run} to walk again: --only ${said.ways.only}` : said.ways.run ? `no way of ${said.ways.run} passes there` : 'no ways are kept of any run here');
  if (said.circle) out.push(...circleInWords(said.circle));
  return out.join('\n');
}
