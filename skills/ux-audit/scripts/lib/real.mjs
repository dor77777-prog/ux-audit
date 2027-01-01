// A place where real people are: what was said of it, and what the check itself made there. Read by the hands and by the tool.
import path from 'node:path';
import { appendFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { readJson } from './base.mjs';
import { isHere, placesOf, realBefore } from './word.mjs';

export { isHere, placesOf };

/**
 * As the run itself says it, which is what its report is held to. One address of the run is real: another one of which nothing was said may be what stands behind
 * it, also on this computer.
 */
const isCalledTrial = (places, origin) => places[origin]?.is === 'trial' || (!places[origin]?.is && isHere(origin) && !Object.values(places).some((p) => p?.is === 'real'));

/** And as things stand now: an address of this computer that was said to be real in another run of the project is real here too, until somebody says otherwise. */
const isForTrying = (run, places, origin) => isCalledTrial(places, origin) && !realBefore(run, origin);

/** How much may go out to one address: `trial` everything, `look` what reads, fills a basket and comes in, `own` also records of the check itself. */
export function levelOf(run, origin) {
  const places = placesOf(run), said = places[origin] ?? {};
  if (isForTrying(run, places, origin)) return { level: 'trial' };
  const reads = said.reads?.length ? { reads: said.reads } : {}, space = spaceAt(run, origin);
  if (space) { const taken = takenOf(run, origin), ours = [...(said.ours ?? placesOf(run)[space.home]?.ours ?? []), ...(space.given?.contacts ?? [])].filter((v) => !taken.includes(v)); return { level: 'space', space, ...(ours.length ? { ours } : {}), ...reads }; }
  if (!said.may?.length || !said.mark) return { level: 'look', ...reads };
  const taken = takenOf(run, origin), ours = (said.ours ?? []).filter((v) => !taken.includes(v));
  // from the first record on, what is seen of these may be the check's own
  const ofHere = madeOf(run).filter((r) => r.origin === origin), made = ofHere.length > 0, left = ofHere.filter((r) => !r.id && !r.gone && !isOnItsWay(r)).length;
  return { level: 'own', may: said.may, mark: said.mark, ...(left ? { nameless: left } : {}), ...(ours.length ? { ours } : {}), ...(said.fields?.length ? { fields: said.fields } : {}), ...(said.people?.length ? { people: said.people } : {}), ...(made ? { madeAt: 0 } : {}), ...reads, ...firstsOf(run, origin, said.stays) };
}

/**
 * What became of the places since somebody came in there, or null while they stand as they did. `open`: those that were for trying then, and all the others were
 * real. 'gone': there is no run.json where it was. 'real': one that was for trying is real now. 'trial': one that was real counts as one for trying now,
 * because somebody said so, or because the word was lost. Their browser was set up for what stood then, so in each of these they come in anew.
 */
export function movedFrom({ run, origins, open = [] }) {
  if (!existsSync(path.join(run, 'run.json'))) return { how: 'gone' };
  const places = placesOf(run), now = origins.filter((origin) => isForTrying(run, places, origin));
  const real = open.find((origin) => !now.includes(origin)), trial = now.find((origin) => !open.includes(origin));
  return real ? { how: 'real', origin: real } : trial ? { how: 'trial', origin: trial, said: places[trial]?.is === 'trial' } : null;
}

/** How a business of the check ended for this run, or null: closed, left there, never opened, given back, or kept open for the round after each update (kept.mjs). */
export const endOfSpace = (space) => ['gone', 'stays', 'failed', 'returned', 'kept'].find((k) => space[k]) ?? null;

/** An address of this computer that counts as real only because another one of the run is, in words: it may be the check's own copy. */
export function copyInWords(run, origins) {
  const places = placesOf(run), at = origins.filter((o) => isHere(o) && !places[o]?.is && levelOf(run, o).level === 'look' && !realBefore(run, o));
  return at.length ? `${at.join(', ')} is on this computer and nothing was said of it, so it counts as real beside the real one. If it is a copy of the check's own, whoever leads this check says so: ${at.map((o) => `audit.mjs place ${o} --is trial --says "…"`).join(', ')}` : null;
}

/**
 * The business of the check at one address, as long as it is not at its end, or null (docs/OWN-BUSINESS.md). Another address of the same product goes with it: one that was said
 * with --also, and one that is called by the name that the product gave to our business (bdika7.app.example beside app.example).
 */
export function spaceAt(run, origin) {
  const isOurs = ([home, { space }]) => {
    // one that was given lives until an hour, and nothing is written there after it
    if (!space || endOfSpace(space) || Date.parse(space.given?.until ?? '') < Date.now()) return false;
    if (home === origin || space.also?.includes(origin)) return true;
    const [from, at] = [new URL(home), new URL(origin)], base = from.hostname.replace(/^(www|app|my|api|login|portal|signup)\.(?=[^.]+\.)/, '');
    return from.protocol === at.protocol && from.port === at.port && (space.names ?? []).some((n) => [from.hostname, base].some((h) => at.hostname === `${n.toLowerCase()}.${h}`));
  };
  const [home, { space } = {}] = Object.entries(placesOf(run)).find(isOurs) ?? [];
  if (!home) return null;
  const rows = bookOf(run).filter((r) => r.space === home), once = (list) => [...new Set(list)];
  const people = space.given?.people;
  return { home, name: space.name, ...(people ? { given: { contacts: people.map((p) => p.phone ?? p.mail), names: people.map((p) => p.name) } } : {}), by: String(space.by ?? '').split(',').map((e) => e.trim()).filter(Boolean), allow: (space.allow ?? []).map((a) => a.what), ...(space.unwatched ? { unwatched: true } : {}), leaks: once(rows.filter((r) => r.leak).map((r) => r.leak)), looked: once(rows.flatMap((r) => r.looked ?? [])) };
}

/** The lines of the book that belong to one address, as they stand there. */
const linesOf = (run, origin) => bookOf(run).filter((r) => r.origin === origin);

/** Every line of the book. What the answer said of a record, and a number that was found only later, in a list, stands at once in the line that was written when the act went out. */
function bookOf(run) {
  const file = madeFile(run), rows = [];
  if (!existsSync(file)) return rows;
  for (const line of readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
    let row;
    try { row = JSON.parse(line); } catch { continue; }
    if (row.answers) {
      const { answers, made, k, by, at, eyes, origin, ...came } = row, act = rows.find((r) => r.went === answers && !r.leaves);
      if (act) { delete act.loose; delete act.refused; Object.assign(act, came); }
      continue;
    }
    const waits = row.numbers && rows.findLast((r) => (row.act ? r.went === row.act : r.made === row.numbers && r.path === row.from && !r.id && r.origin === row.origin));
    if (waits) Object.assign(waits, { path: row.path, id: row.id, also: row.also }); else rows.push(row);
  }
  return rows;
}

/** The phones, mails and numbers of the check that the product showed on somebody who is there: they are not used again. */
export const takenOf = (run, origin) => [...new Set(linesOf(run, origin).filter((r) => r.taken).map((r) => r.taken))];

/**
 * One record of a kind is made in a real place, and a second one only after the first was seen gone: in this run, or in an earlier one of this home.
 * `waits`: the acts that made one which was not seen gone yet. `many`: those that may make more, or true where the person said that such records may stay.
 */
function firstsOf(run, origin, stays) {
  if (stays) return { waits: [], many: true };
  const made = (folder) => madeOf(folder).filter((r) => r.origin === origin && r.path && !r.in);
  const runs = path.dirname(run), gone = readdirSync(runs).flatMap((name) => made(path.join(runs, name))).filter((r) => r.gone).map((r) => r.made);
  return { waits: [...new Set(made(run).map((r) => r.made))].filter((name) => !gone.includes(name)), many: [...new Set(gone)] };
}

/** Where all acts share one address the number alone says nothing: call 17 is not customer 17. */
const isKind = (row, key) => !row.key || !key || row.key === key;

export const madeFile = (run) => path.join(run, 'made.jsonl');

/* so long an act that nobody answered may still be on its way */
const ON_ITS_WAY = 60000;
const isOnItsWay = (row) => !!row.went && row.status === undefined && Date.now() - row.sentAt < ON_ITS_WAY;

/**
 * Every record that the check made in a real place, in the order in which the acts went out, and what became of each. One line is added for each thing that
 * happened. An act that the product did not take made nothing: it is left out, and the numbers of the others stay as they were said.
 */
export function madeOf(run) {
  const rows = [];
  const of = (id, said) => rows.findLast((r) => String(r.id) === String(id) && r.path === said.path && r.origin === said.origin && isKind(said, r.also?.[0]?.key));
  for (const said of bookOf(run)) {
    if (said.made) rows.push({ n: `M${rows.length + 1}`, ...said });
    else if (said.seen) {
      const row = of(said.seen, said);
      if (row) row.seen = true;
      // the product said that it was erased, or said nothing of it, and shows it still
      if ((row?.erased || row?.leaving) && said.asked > row.over) { delete row.erased; delete row.leaving; }
    }
    else if (said.denied) Object.assign(of(said.denied, said) ?? {}, { denied: said.why });
    else if (said.leaves) Object.assign(of(said.leaves, said) ?? {}, { leaving: said.went, over: Date.parse(said.at) + ON_ITS_WAY });
    else if (said.over) Object.assign(rows.find((r) => r.leaving === said.over) ?? {}, { over: Date.parse(said.at) });
    else if (said.erased) { const row = of(said.erased, said) ?? {}; delete row.leaving; Object.assign(row, { erased: said.by, over: Date.parse(said.at) }); }
    else if (said.settles) Object.assign(rows.find((r) => r.n === said.settles) ?? {}, { [said.how]: said.says });
  }
  return rows.filter((r) => !r.refused);
}

/** The acts that the product did not take, in its own words for it: a status. */
export const refusedOf = (run) => bookOf(run).filter((r) => r.refused).map((r) => ({ act: r.act, status: r.refused }));

/** What came into being in a record of the check, and may be somebody else's all the same: { act, in: ['M1'], id, denied, status, went }. */
export function insideOf(run) {
  const made = madeOf(run), rows = bookOf(run), isHis = (r, m) => r.origin === m.origin && r.path === m.path && isKind(r, m.also?.[0]?.key);
  return rows.filter((m) => m.act && m.made === null && !m.refused).map((m) => ({
    ...m, in: m.in.map((w) => made.findLast((r) => String(r.id) === String(w.id) && r.path === w.path && r.origin === m.origin)?.n ?? `${w.path} ${w.id}`),
    ...(m.id ? { denied: rows.find((r) => String(r.denied) === String(m.id) && isHis(r, m))?.why, seen: rows.some((r) => String(r.seen) === String(m.id) && isHis(r, m)) } : {}),
  }));
}

/**
 * The records of the check at one address, as they stand after everything that is written in the book, read in its order. `eyes` is the browser that asks.
 * One that this browser did not see with its mark is `unseen`: it is not touched. What another browser saw, or an earlier one of the same person, was
 * seen at another time: a run that broke off yesterday may find somebody else under the number today.
 * From the moment that an erasing goes out the number is nobody's, whatever came of it, until the product shows it with the mark to somebody who asked after
 * that. A record that was erased is `gone`, and what came into being in it goes with it. What the product showed to be there before is `denied` for good,
 * whatever is seen later and by whomever; `fresh` is what it showed to have come after the act.
 */
function standOf(run, origin, eyes) {
  const own = [], named = madeOf(run), kin = (row, id) => own.filter((m) => String(m.id) === String(id) && m.path === row.path && isKind(row, m.key));
  const isOwn = (w) => own.some((m) => !m.gone && String(m.id) === String(w.id) && m.path === w.path);
  const inside = (m) => own.filter((x) => x.in?.some((w) => String(w.id) === String(m.id) && w.path === m.path));
  const drop = (m) => { for (const x of inside(m)) drop(x); if (own.includes(m)) own.splice(own.indexOf(m), 1); };
  let anyGone = false;
  for (const row of bookOf(run)) {
    if (row.settles && row.how === 'gone') {
      const said = named.find((r) => r.n === row.settles && r.origin === origin && r.id);
      if (said) { anyGone = true; for (const m of kin(said, said.id)) drop(m); }
    }
    if (row.origin !== origin) continue;
    if (row.made !== undefined && !row.numbers) {
      const { made, path: at, id, also = [], in: within, since, loose, names, around, scope, days } = row;
      const known = { ...(since ? { since } : {}), ...(loose ? { loose } : {}), ...(names?.length ? { names } : {}), ...(around?.length ? { around } : {}), ...(scope ? { scope } : {}), ...(days?.length ? { days } : {}) };
      // what came into being in a record that is gone went with it. A line that does not say in what it stands is nobody's as soon as anything is gone
      if (within ? !within.every(isOwn) : !made && anyGone) continue;
      const add = (one, main) => {
        const same = kin({ path: at, key: one.key }, one.id);
        for (const m of same) if (m.gone) drop(m);
        if (!(main ? same : own).some((m) => !m.gone && String(m.id) === String(one.id))) own.push({ path: at, id: one.id, ...(one.key ? { key: one.key } : {}), ...(one.as ? { as: one.as } : {}), ...(within ? { in: within } : {}), ...known, unseen: true });
      };
      if (made && id) add({ ...also[0], id }, true);
      for (const one of also) add(one, false);
    } else if (row.leaves !== undefined) {
      const leaving = { went: row.went, at: Date.parse(row.at) };
      for (const m of kin(row, row.leaves)) for (const x of [m, ...inside(m)]) Object.assign(x, { unseen: true, leaving });
    } else if (row.erased !== undefined) {
      anyGone = true;
      for (const m of kin(row, row.erased)) { for (const x of inside(m)) drop(x); Object.assign(m, { unseen: true, gone: true, leaving: { over: Date.parse(row.at) } }); }
    } else if (row.over !== undefined) {
      for (const m of own) if (m.leaving?.went === row.over) m.leaving.over = Date.parse(row.at);
    } else if (row.seen !== undefined) {
      for (const m of kin(row, row.seen)) {
        if (m.leaving && !(row.asked > (m.leaving.over ?? m.leaving.at + ON_ITS_WAY))) continue;
        delete m.gone;
        if (row.eyes === eyes) { delete m.unseen; delete m.leaving; }
      }
    } else if (row.denied !== undefined) {
      /* after an erasing went out, whoever stands there may have come later */
      for (const m of kin(row, row.denied)) if (!m.leaving) m.denied ??= row.why;
    } else if (row.proven !== undefined) for (const m of kin(row, row.proven)) m.fresh = true;
    /* what its card said of it: whose it is, and in which branch. Where the mark stood, and the days and the names that a later change typed into it */
    else if (row.about !== undefined) for (const m of kin(row, row.about)) {
      const more = (what, told = row[what]) => (told ? { [what]: [...new Set([...(m[what] ?? []), ...told])] } : {});
      Object.assign(m, row.customer ? { customer: true } : {}, row.around ? { around: row.around } : {}, more('at', row.stood), more('days'), more('names'));
    }
  }
  return own.map(({ leaving, unseen, fresh, denied, ...m }) => (denied ? { ...m, denied } : { ...m, ...(fresh ? { fresh } : {}), ...(unseen ? { unseen } : {}) }));
}

/** The numbers of the check at one address: of the records that it made and did not erase, and of what came into being in them. */
export const ownOf = (run, origin, eyes) => standOf(run, origin, eyes).filter((m) => !m.gone);

/**
 * What may go out to each address now, with the records that this check made there and that are still there. `left`: those that were erased; one of them that is
 * shown again is still ours. `open`, for somebody who is in: the addresses that were for trying when they came in. Another one never becomes one for them.
 */
export function standing(run, origins, { window, eyes, open } = {}) {
  return Object.fromEntries(origins.map((origin) => {
    const all = standOf(run, origin, eyes), left = all.filter((m) => m.gone), now = levelOf(run, origin);
    return [origin, { ...(now.level === 'trial' && open && !open.includes(origin) ? { level: 'look' } : now), ...(window ? { window } : {}), mine: all.filter((m) => !m.gone), ...(left.length ? { left } : {}) }];
  }));
}

/* Everybody of the check together: a whole page every six seconds at the most, and when the place says "too many", ten minutes to an hour of nothing */
const GAP = 6000, paceFile = (run) => path.join(run, 'pace.jsonl');

/** What one act loaded from a real place: how many whole pages, and whether the place asked to slow down (the seconds that it named, or 0). */
export function keepPace(run, origin, { pages = 0, slow }, now = Date.now()) {
  if (slow !== undefined) appendFileSync(paceFile(run), `${JSON.stringify({ origin, until: now + Math.min(3600, Math.max(600, Number(slow) || 0)) * 1000 })}\n`);
  else if (pages && !isHere(origin)) appendFileSync(paceFile(run), `${JSON.stringify({ origin, page: now })}\n`);
}

/** Before an act on a real place: how long to wait, and until when nobody goes on there. */
export function paceOf(run, origin, now = Date.now()) {
  if (!existsSync(paceFile(run))) return { wait: 0 };
  const rows = readFileSync(paceFile(run), 'utf8').split('\n').filter(Boolean).flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } }).filter((r) => r.origin === origin);
  const until = Math.max(0, ...rows.filter((r) => r.until > now).map((r) => r.until)), last = Math.max(0, ...rows.filter((r) => r.page <= now).map((r) => r.page));
  return { wait: Math.max(0, last + GAP - now), ...(until ? { until } : {}) };
}

/** Those of which nobody said yet that they are gone, or why they stay. */
export const waitingToGo = (run) => madeOf(run).filter((r) => !r.gone && !r.stays);

/** What the hands kept of each person of the run. It goes with "tidy". */
export function recordsOf(run) {
  const folder = path.join(run, 'people');
  return existsSync(folder) ? readdirSync(folder).map((member) => readJson(path.join(folder, member, 'record.json'), null)).filter(Boolean) : [];
}

const sessionsOf = (run) => recordsOf(run).flatMap((r) => r.sessions ?? []);

/** Every address of the run: those that were said, and those that somebody was let into. */
export const addressesOf = (run) => [...new Set([...Object.keys(placesOf(run)), ...sessionsOf(run).flatMap((s) => s.origins ?? [])])];

/** Those of them where real people are, by the words of the run itself: what another run said later changes nothing in what this one did. */
export const realOf = (run) => { const places = placesOf(run); return addressesOf(run).filter((origin) => !isCalledTrial(places, origin)); };

export const signedInReal = (run) => { const places = placesOf(run); return sessionsOf(run).some((s) => s.signedIn && (s.origins ?? []).some((o) => !isCalledTrial(places, o))); };

/** Adds what a page sent to the count of one person. One name may stand twice: what was held before it was opened, and what went out after. */
export function countSent(sent, rows) {
  for (const { what: named, kind, go, fields } of rows) {
    // a field that nobody knows is opened by its name, so the name has to stand there
    const what = ['field', 'beside'].includes(kind) && !go ? `${named}: ${fields.join(', ')}` : named;
    if (go && sent[what]?.go === false) { sent[`${what} (held)`] = sent[what]; delete sent[what]; }
    const at = !go && sent[what]?.go ? `${what} (held)` : what;
    if (!sent[at] && Object.keys(sent).length >= 300) continue;
    sent[at] = { kind, go, n: (sent[at]?.n ?? 0) + 1 };
  }
}

/** How many times something went out and how many times it was held, over all the people: by its kind, and by its name but for what only reads or counts visitors. */
export function sentOf(run) {
  const went = {}, held = {}, names = new Map();
  for (const [name, { kind, go, n = 1 }] of recordsOf(run).flatMap((r) => Object.entries(r.sent ?? {}))) {
    const into = go ? went : held, what = name.replace(/ \(held\)$/, '');
    into[kind] = (into[kind] ?? 0) + n;
    if (['read', 'free', 'counts', 'itself'].includes(kind)) continue;
    const key = `${go} ${kind} ${what}`;
    names.set(key, { what, kind, go, n: (names.get(key)?.n ?? 0) + n });
  }
  return { went, held, names: [...names.values()].sort((a, b) => b.n - a.n || a.what.localeCompare(b.what)) };
}
