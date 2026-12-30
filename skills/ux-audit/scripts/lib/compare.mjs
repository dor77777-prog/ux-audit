// Runs beside each other: every finding and every scenario in each of them, and what stands out.
import path from 'node:path';
import { Problem, isObject } from './base.mjs';
import { ledgerOf, numberOf } from './ledger.mjs';
import { auditOf, runsOf } from './runs.mjs';

const RANK = { pass: 0, friction: 1, partial: 2, blocked: 3 };
const LIVE = ['new', 'open', 'known', 'back'];
const list = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const count = (v) => (Number.isFinite(v) ? v : null);

/**
 * {runs, findings, scenarios, stands_out, unreadable}. Runs that were reported, in their order; `only` names some of them,
 * `upTo` takes those up to one run and that run itself.
 */
export function compare(home, { only, upTo } = {}) {
  const all = runsOf(home);
  let chosen = all.filter((r) => r.reported);
  if (upTo) {
    const at = all.findIndex((r) => r.run === upTo);
    chosen = all.slice(0, at + 1).filter((r) => r.reported || r.run === upTo);
  } else if (only?.length) {
    const names = only.map((n) => path.basename(path.resolve(n)));
    for (const n of names) if (!all.some((r) => r.run === n)) throw new Problem(`${n} is not a run of this project (audit.mjs status --json lists them)`);
    chosen = all.filter((r) => names.includes(r.run));
  }
  const unreadable = [], runs = [];
  for (const r of chosen) {
    try {
      const data = auditOf(r.folder);
      runs.push({ run: r.run, number: r.number, mode: data.mode, ...(data.area ? { area: data.area } : {}), date: String(data.date ?? '').slice(0, 10), version: data.version, data });
    } catch {
      unreadable.push(r.run);
    }
  }

  const kept = ledgerOf(home).findings, findings = new Map();
  for (const r of runs) for (const f of list(r.data.findings)) if (/^U\d+$/.test(f.id ?? '')) findings.set(f.id, { id: f.id, title: String(f.title), priority: f.priority, weights: [...(findings.get(f.id)?.weights ?? []), f.priority] });
  const rows = [...findings.values()].sort((a, b) => String(a.priority).localeCompare(String(b.priority)) || numberOf(a.id) - numberOf(b.id)).map((f) => {
    const cells = {}, decided = kept[f.id];
    let met = false;
    for (const r of runs) {
      const here = list(r.data.findings).find((x) => x.id === f.id);
      met ||= Boolean(here);
      cells[r.run] = here ? here.state : !met ? '' : decided?.state === 'refused' && r.date >= (decided.settled ?? '') ? 'refused' : 'unseen';
    }
    return { ...f, cells };
  });

  // a scenario is the same one when it is the same job of the same role; its number alone does not say so
  const scenarios = new Map();
  for (const r of runs) {
    for (const s of list(r.data.scenarios)) {
      const key = [s.id, s.role, s.goal].join('\0'), row = scenarios.get(key) ?? { id: String(s.id), role: String(s.role), goal: String(s.goal), cells: {} };
      row.cells[r.run] = { status: s.status, moves: count(s.moves), wrong: count(s.wrong) };
      scenarios.set(key, row);
    }
  }

  const out = [];
  for (const f of rows) {
    const seen = runs.map((r) => f.cells[r.run]).filter((c) => c && !['unseen', 'refused'].includes(c));
    const last = seen[seen.length - 1];
    if (!LIVE.includes(last)) continue;
    if (last === 'back' || (seen.includes('fixed') && seen.lastIndexOf('fixed') < seen.length - 1)) out.push({ kind: 'back', id: f.id, title: f.title });
    const since = seen.length - 1 - seen.lastIndexOf('fixed');
    if (since >= 3 && !['refused', 'accepted', 'fixed'].includes(kept[f.id]?.state)) out.push({ kind: 'long', id: f.id, title: f.title, runs: since });
    const [before, now] = f.weights.slice(-2);
    if (now && before > now) out.push({ kind: 'heavier', id: f.id, title: f.title, from: before, to: now });
  }
  for (const s of scenarios.values()) {
    const [a, b] = runs.map((r) => s.cells[r.run]).filter((c) => c && c.status in RANK).slice(-2);
    if (!b) continue;
    const longer = a.moves !== null && b.moves !== null && Math.abs(b.moves - a.moves) >= Math.max(3, a.moves * 0.3) ? Math.sign(b.moves - a.moves) : 0;
    const way = Math.sign(RANK[b.status] - RANK[a.status]) || longer;
    if (way) out.push({ kind: way > 0 ? 'worse' : 'better', id: s.id, title: s.goal, from: a, to: b });
  }
  const order = ['back', 'long', 'heavier', 'worse', 'better'];
  out.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  return {
    runs: runs.map(({ data, ...r }) => r), findings: rows.map(({ weights, ...f }) => f),
    scenarios: [...scenarios.values()].sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })), stands_out: out, unreadable,
  };
}

/** One sentence for each thing that stands out. */
export function outstanding(one, { say }) {
  const name = `${one.id}, ${one.title}`;
  if (one.kind === 'back') return say('compare.back', { name });
  if (one.kind === 'long') return say('compare.long', { name, n: one.runs });
  if (one.kind === 'heavier') return say('compare.heavier', { name, from: say(`priority.${one.from}`), to: say(`priority.${one.to}`) });
  const how = one.from.status !== one.to.status ? say('compare.by_result', { from: say(`status_of.${one.from.status}`), to: say(`status_of.${one.to.status}`) }) : say('compare.by_moves', { from: one.from.moves, to: one.to.moves });
  return say(`compare.${one.kind}`, { name, how });
}

export function compareInWords(said, words) {
  const { say } = words;
  if (!said.runs.length) throw new Problem('no run was reported here yet: audit.mjs start --mode quick');
  const out = said.runs.map((r) => `${r.number}  ${r.run}  ${say(`mode.${r.mode}`)}${r.area ? `: ${r.area}` : ''}`);
  for (const run of said.unreadable) out.push(say('compare.unreadable', { run }));
  out.push('', say('compare.stands_out'), ...(said.stands_out.length ? said.stands_out.map((o) => `  ${outstanding(o, words)}`) : [`  ${say('compare.nothing')}`]));
  const line = (cells, act) => said.runs.map((r) => `${r.number}: ${act(cells[r.run])}`).join(' · ');
  if (said.findings.length) out.push('', say('compare.findings'), ...said.findings.flatMap((f) => [`  ${f.id} ${f.priority} ${f.title}`, `     ${line(f.cells, (c) => (c ? say(`state.${c}`) : '–'))}`]));
  if (said.scenarios.length) out.push('', say('compare.scenarios'), ...said.scenarios.flatMap((s) => [`  ${s.id} ${s.goal}`, `     ${line(s.cells, (c) => (c ? `${say(`status_of.${c.status}`)}${c.moves === null ? '' : `, ${say('moves', { n: c.moves })}`}` : '–'))}`]));
  return out.join('\n');
}
