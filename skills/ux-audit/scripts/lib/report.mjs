// Closing a run: the audit is checked, the page is made, and the memory of the project learns what was seen.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { Problem, readJson, writeJson, writeWhole } from './base.mjs';
import { backToNow } from './clock/command.mjs';
import { circlesOf } from './circles.mjs';
import { ASKS_CIRCLES } from './circles-check.mjs';
import { givenOf } from './given.mjs';
import { compare } from './compare.mjs';
import { worksOf } from './work.mjs';
import { toldOf, voicesOf } from './group.mjs';
import { changeLedger, ledgerOf, orderOf } from './ledger.mjs';
import { alone } from './lock.mjs';
import { placeOf } from './made.mjs';
import { updatesFor } from './served.mjs';
import { mapOf } from './map.mjs';
import { orderInWords } from './order.mjs';
import { seatModels } from './models.mjs';
import { makePage } from './page.mjs';
import { forReport } from './pictures.mjs';
import { againIn, asksOf, readOf, triedIn, triedOf } from './reading.mjs';
import { STATUSES, problemsOf } from './rules.mjs';
import { auditOf } from './runs.mjs';
import { fillStories } from './story-run.mjs';
import { markSuggestions } from './suggested.mjs';
import { auditsOf, metOf } from './use.mjs';
import { wordsOf } from './words.mjs';

const homeOfRun = (folder) => path.dirname(path.dirname(folder));

/** The map as it was when the run was reported, and before that the one of the project. */
export const mapOfRun = (folder) => readJson(path.join(folder, 'map.json'), null) ?? mapOf(homeOfRun(folder));

/** The audit of a run when nothing in it has to be mended. The numbers of its new findings are kept for it from here on. */
export function checked(folder) {
  const home = homeOfRun(folder), name = path.basename(folder), data = auditOf(folder), map = mapOfRun(folder);
  const met = metOf(auditsOf(home, folder));
  const mend = (wrong) => new Problem([`${wrong.length} to mend in ${path.join(folder, 'audit.json')}:`, ...wrong.map((w) => `  ${w}`)].join('\n'));
  let wrong = problemsOf(data, folder, ledgerOf(home), map, met);
  if (wrong.length) throw mend(wrong);
  const fresh = (ledger) => data.findings.filter((f) => f.state === 'new' && !ledger.findings[f.id] && !ledger.taken[f.id]);
  if (fresh(ledgerOf(home)).length) {
    changeLedger(home, (ledger) => {
      wrong = problemsOf(data, folder, ledger, map, met);
      if (wrong.length) throw mend(wrong);
      for (const f of fresh(ledger)) ledger.taken[f.id] = name;
    });
  }
  return data;
}

/** What one finding of this run does to its row in the ledger. */
function rowOf(f, old, name, later) {
  if (old && later) return old;
  // decided after this very run was reported: making the page again does not undo it
  if (old?.settled && old.last === name) return { ...old, title: f.title, priority: f.priority };
  const keeps = ['accepted', 'refused'].includes(old?.state) && f.state !== 'back';
  const state = f.state === 'fixed' ? 'fixed' : keeps ? old.state : 'open';
  const row = { ...old, title: f.title, priority: f.priority, state, first: old?.first ?? name, last: name };
  if (old && old.state !== state) delete row.why;
  if (f.risk?.touches) row.risk = f.risk.touches;
  if (f.twins?.length) row.twins = f.twins;
  if (f.elsewhere) for (const name of ['risk', 'twins']) delete row[name];
  if (old?.state === 'fixed' || f.state === 'fixed' || f.state === 'back') row.looked = name;
  return row;
}

export function report(folder) {
  const home = homeOfRun(folder), name = path.basename(folder), data = checked(folder);
  const about = readJson(path.join(folder, 'run.json'), {}), map = mapOfRun(folder), retried = triedOf(folder), { say } = wordsOf(data.language);
  // the page counts by itself; whoever reads audit.json alone finds the same there
  const counted = data.findings.filter((f) => !f.repeated && triedIn(f, retried).length);
  for (const f of counted) f.repeated = againIn(f, retried, say);
  const place = placeOf(folder, data.place), moved = JSON.stringify(place ?? undefined) !== JSON.stringify(data.place);
  if (place) data.place = place; else delete data.place;
  const updated = updatesFor(folder), newer = updated.length > 0 && JSON.stringify(updated) !== JSON.stringify(data.updated);
  if (newer) data.updated = updated;
  const marked = asksOf(folder) >= 3 && markSuggestions(data);
  const storied = fillStories(folder, data);
  /* the run ends here: no copy is left in another day, and what was moved stays in the run and in the page */
  const back = backToNow(folder, 'report');
  if (counted.length || moved || newer || marked || storied) writeJson(path.join(folder, 'audit.json'), data);
  const page = makePage(data, { picture: (file) => forReport(path.join(folder, file)), runs: compare(home, { upTo: name }), voices: voicesOf(folder), works: worksOf(toldOf(folder)), models: seatModels(folder), retried, read: readOf(folder, data), given: givenOf(folder), map, rounds: asksOf(folder) >= ASKS_CIRCLES ? { table: circlesOf(folder) } : null });
  if (map && !existsSync(path.join(folder, 'map.json'))) writeJson(path.join(folder, 'map.json'), map);
  const file = path.join(folder, 'report.html');
  writeWhole(file, page);
  changeLedger(home, (ledger) => {
    const number = about.number ?? orderOf(ledger, name) ?? (ledger.counter += 1);
    for (const f of data.findings) {
      const old = ledger.findings[f.id], last = old && orderOf(ledger, old.last);
      ledger.findings[f.id] = rowOf(f, old, name, last !== null && last > number);
    }
    const results = Object.fromEntries(STATUSES.map((s) => [s, data.scenarios.filter((c) => c.status === s).length]));
    const row = { run: name, number, mode: data.mode, ...(data.area ? { area: data.area } : {}), at: about.at ?? data.date, commit: about.commit ?? null, build: data.build, results };
    ledger.runs = [...ledger.runs.filter((r) => r.run !== name), row].sort((a, b) => a.number - b.number);
  });
  learn(home, data);
  const weight = Buffer.byteLength(page);
  return [file, `${data.scenarios.length} scenarios, ${data.findings.length} findings, ${Math.round(weight / 1024)} KB`,
    ...(weight > 20_000_000 ? ['The page is heavy to send. Fewer pictures in evidence, or a program that makes them lighter: audit.mjs doctor'] : []),
    ...(data.lessons.length ? [`${say('lessons').replace(/^#+\s*/, '')}: ${path.join(home, 'project.md')}`] : []),
    ...(back ? [say('stop.clock')] : []),
    ...orderInWords(data, say), say('closing')].join('\n');
}

/** What the audit will do otherwise next time stands in project.md, under one heading, each line once. */
function learn(home, data) {
  if (!data.lessons.length) return;
  const file = path.join(home, 'project.md'), heading = wordsOf(data.language).say('lessons');
  alone(home, () => {
    const lines = (existsSync(file) ? readFileSync(file, 'utf8') : '').split(/\r?\n/);
    const known = lines.map((l) => l.replace(/^\s*[-*]\s*/, '').trim());
    const fresh = data.lessons.map((l) => l.trim().replace(/\s+/g, ' ')).filter((l, i, all) => !known.includes(l) && all.indexOf(l) === i);
    if (!fresh.length) return;
    let at = lines.findIndex((l) => l.trim() === heading);
    if (at < 0) {
      while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
      if (lines.length) lines.push('');
      lines.push(heading, '');
      at = lines.length - 1;
    } else {
      const next = lines.findIndex((l, i) => i > at && /^#{1,6}\s/.test(l));
      let end = next < 0 ? lines.length : next;
      while (end - 1 > at && !lines[end - 1].trim()) end -= 1;
      at = end - 1;
    }
    lines.splice(at + 1, 0, ...fresh.map((l) => `- ${l}`));
    writeWhole(file, `${lines.join('\n').trimEnd()}\n`);
  });
}
