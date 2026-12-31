// What is worth checking now: what changed since the last run, what waits, and one recommendation with its reason.
import path from 'node:path';
import { changedSince, daysSince } from './changed.mjs';
import { ledgerOf, inState, waitsForALook } from './ledger.mjs';
import { settingsOf, SETTINGS } from './places.mjs';
import { git } from './programs.mjs';
import { inGit } from './repo.mjs';
import { runsOf } from './runs.mjs';
import { placeChanges } from './touched.mjs';
import { areaOf, isScreen } from './screens.mjs';

/** How many files that are no screens are felt in parts of the product, in which, and how many the whole stands on. Null when none. */
function behindOf({ parts, shared, model }, files) {
  const felt = new Map([...parts].map(([name, of]) => [name, of.filter((f) => files.includes(f.file))]).filter(([, of]) => of.length));
  const placed = new Set([...felt.values()].flat().map((f) => f.file)), whole = new Set(shared.map((f) => f.file).filter((f) => files.includes(f) && !placed.has(f)));
  if (!felt.size && !whole.size) return null;
  const names = [...felt].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([name]) => String(model.parts.get(name).title || name));
  return { files: placed.size + whole.size, parts: names, shared: whole.size };
}

export function due(root, home) {
  const ledger = ledgerOf(home), kept = settingsOf(home);
  const by = Object.fromEntries(Object.keys(SETTINGS).map((k) => [k, Number(kept[k])]));
  const runs = ledger.runs, last = runs[runs.length - 1] ?? null, full = [...runs].reverse().find((r) => r.mode === 'full' || /-full(-\d+)?$/.test(r.run)) ?? null;
  const open = inState(ledger, 'open'), waits = inState(ledger, 'fixed').filter(([, f]) => waitsForALook(f)).map(([id]) => id);
  const out = {
    recommend: 'nothing', areas: [], reason: null, since: null, last_full: full && { run: full.run, days: daysSince(full) },
    changed: { screens: [], areas: [], others: 0 },
    open: { P0: open.filter(([, f]) => f.priority === 'P0').length, P1: open.filter(([, f]) => f.priority === 'P1').length, all: open.length },
    waits, decided_by: by,
  };
  const say = (recommend, reason, areas = []) => Object.assign(out, { recommend, reason, areas });
  if (!last) return say('full', { key: 'never' });

  const about = (row) => runsOf(home).find((r) => r.run === row.run)?.about ?? {};
  const days = daysSince(last), base = full ?? runs[0];
  if (!inGit(root) || !git(root, 'rev-parse', '--verify', '-q', 'HEAD').ok) {
    out.since = { run: last.run, number: last.number, mode: last.mode ?? null, days, commits: null, by: 'days' };
    if (daysSince(base) >= by.full_after_days) return say('full', { key: 'days_alone', n: daysSince(base) });
    if (waits.length >= by.retest_after_mends && waits.length) return say('retest', { key: 'waits', n: waits.length });
    return say('nothing', { key: 'days_alone', n: days });
  }

  const now = changedSince(root, last, about(last).dirty ?? {});
  out.since = { run: last.run, number: last.number, mode: last.mode ?? null, days, commits: now.commits, by: now.by };
  const areasOf = (files) => {
    const many = new Map();
    for (const f of files) many.set(areaOf(f, kept.areas), (many.get(areaOf(f, kept.areas)) ?? 0) + 1);
    return [...many].map(([area, n]) => ({ area, files: n })).sort((a, b) => b.files - a.files || a.area.localeCompare(b.area));
  };
  const screens = now.files.filter(isScreen);
  out.changed = { screens, areas: areasOf(screens), others: now.files.length - screens.length };
  // a change behind the screens is felt on them: which parts, by the same reading as "touched"
  const placed = now.files.length ? placeChanges(root, home, now.files, now.by === 'commit' ? last.commit : 'HEAD') : null;
  const behind = placed && behindOf(placed, now.files.filter((f) => !isScreen(f)));
  if (behind) out.behind = behind;
  if (placed?.unreached.length && placed.model.parts.size) out.unreached = placed.unreached;

  // the whole is counted from the last time the whole was checked, whatever small runs there were since
  const wide = base === last ? now : changedSince(root, base, about(base).dirty ?? {});
  const wideScreens = wide.files.filter(isScreen), wideAreas = areasOf(wideScreens).filter((a) => !/(^|: )(look|words|home)$/.test(a.area));
  if (wideScreens.length) {
    if (wideAreas.length >= by.full_after_areas) return say('full', { key: 'areas', n: wideAreas.length }, wideAreas.map((a) => a.area));
    if (wide.commits >= by.full_after_commits) return say('full', { key: 'commits', n: wide.commits });
    if (daysSince(base) >= by.full_after_days) return say('full', { key: 'days', n: daysSince(base) });
  }
  if (waits.length && waits.length >= by.retest_after_mends) return say('retest', { key: 'waits', n: waits.length });
  const large = out.changed.areas.filter((a) => a.files >= by.area_after_files);
  if (large.length) return say('area', { key: 'large', n: large[0].files }, large.map((a) => a.area));
  let small = 0;
  while (small < runs.length && runs[runs.length - 1 - small].mode === 'quick') small += 1;
  if (screens.length && small >= by.area_after_quick_runs) return say('area', { key: 'many_quick', n: small }, out.changed.areas.slice(0, 1).map((a) => a.area));
  if (screens.length && screens.length >= by.quick_after_files) return say('quick', { key: 'screens', n: screens.length }, out.changed.areas.slice(0, 3).map((a) => a.area));
  if (behind?.parts.length) return say('quick', { key: 'behind', n: behind.files }, behind.parts.slice(0, 3));
  if (behind?.shared) return say('quick', { key: 'shared', n: behind.shared });
  if (out.changed.others >= by.quick_after_other_files) return say('quick', { key: 'others', n: out.changed.others });
  return say('nothing', { key: now.files.length ? 'inside' : 'same', n: now.files.length });
}

export function dueInWords(said, { say }) {
  const sum = (key, n) => say(`due.${key}`, { n });
  const out = [`${say(`due.recommend.${said.recommend}`)}${said.areas.length ? `: ${said.areas.join(', ')}` : ''}`, `  ${say(`due.why.${said.reason.key}`, { n: said.reason.n ?? 0 })}`, ''];
  if (said.since) {
    out.push(say('due.since', { number: said.since.number, run: said.since.run, days: sum('days', said.since.days) }));
    if (said.since.by === 'days') out.push(`  ${say('due.no_git')}`);
    else {
      if (said.since.by === 'date') out.push(`  ${say('due.no_commit')}`);
      out.push(`  ${sum('commits', said.since.commits)} · ${sum('screens', said.changed.screens.length)} · ${sum('others', said.changed.others)}`);
      for (const a of said.changed.areas.slice(0, 12)) out.push(`  ${a.area}: ${a.files}`);
      if (said.unreached) {
        out.push(`  ${sum('unreached', said.unreached.length)}`);
        for (const p of said.unreached.slice(0, 12)) out.push(`    ${p.file}, ${p.from === p.to ? say('due.line', { from: p.from }) : say('due.lines', { from: p.from, to: p.to })}${p.name ? ` (${p.name})` : ''}`);
        if (said.unreached.length > 12) out.push(`    ${say('due.and_more', { n: said.unreached.length - 12 })}`);
      }
      if (said.behind?.parts.length) out.push(`  ${say('due.behind', { n: said.behind.files - said.behind.shared, parts: said.behind.parts.slice(0, 12).join(', ') })}`);
    }
  }
  out.push(said.last_full ? say('due.last_full', { days: sum('days', said.last_full.days) }) : say('due.no_full'));
  const heavy = said.open.P0 + said.open.P1;
  if (heavy) out.push(sum('heavy', heavy));
  if (said.waits.length) out.push(`${say('status.waits')}: ${said.waits.join(', ')}`);
  out.push('', `${say('due.decided_by')} ${Object.entries(said.decided_by).map(([k, v]) => `${k}: ${v}`).join(', ')}`);
  return out.join('\n');
}
