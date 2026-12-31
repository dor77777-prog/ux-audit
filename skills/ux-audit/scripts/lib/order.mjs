// One order over everything that is open: steps, each of them one mend, and the small things apart. Whoever reads the report and whoever mends by it go the same way.
import { isObject } from './base.mjs';
import { EFFORTS, PRIORITIES } from './rules.mjs';
import { isAsked } from './suggested.mjs';

/** What a step says. */
const FORM = 'next: {"order": [{"title", "why", "effort", "findings"}], "small": ["U9"]}';
/** The lists of the reports before, by what says it now. */
const BEFORE = { now: 'the steps of "order"', decide: '"decisions"', later: 'the last steps of "order", and "boundaries"' };
/** More findings than this in one step are a subject, and nobody can say when it is done. */
const MOST = 10;
/** What is worth doing now: whoever gets fifty steps does none of them. After these the product is another one, and the rest is judged again. */
export const NOW = 10;
/** The steps that the message at the end brings whole. */
const FIRST = 3;

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const names = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
const same = (v) => text(v).toLowerCase().replace(/\s+/g, ' ');

export const ordered = (data) => isObject(data.next) && ('order' in data.next || 'small' in data.next);
export const stepsOf = (data) => rows(data.next?.order).map((s, i) => ({ ...s, n: i + 1, findings: names(s.findings) }));
export const smallOf = (data) => names(data.next?.small);

/** Where each finding stands in the order: U7 => the number of its step. The small ones have none. */
export const placesOf = (data) => new Map(stepsOf(data).flatMap((s) => s.findings.map((id) => [id, s.n])));

/** Everything that has to be mended in the order. A tool can count over seventy findings; whoever wrote them cannot. `waits`: held also to say why what stands after the ten can wait. */
export function problemsOfOrder(data, { waits = true } = {}) {
  if (!isObject(data.next) || !Array.isArray(data.next.order) || !Array.isArray(data.next.small)) return [`${FORM}: one order over every finding that is open, each step one mend`];
  const out = [], findings = new Map(rows(data.findings).map((f) => [f.id, f])), met = new Map(), reasons = new Map();
  const place = (id, at) => {
    const f = findings.get(id);
    if (!f) return out.push(`${at}: ${id} is not among the findings`);
    if (f.state === 'fixed') return out.push(`${at}: ${id} is mended, and has no place in what comes next`);
    return met.set(id, (met.get(id) ?? 0) + 1);
  };
  for (const [name, now] of Object.entries(BEFORE)) if (data.next[name] !== undefined) out.push(`next.${name}: is said by ${now}. Take it out`);

  let light = false;
  data.next.order.forEach((s, i) => {
    const at = `next.order[${i}]`;
    if (!isObject(s)) return out.push(`${at}: {"title", "why", "effort", "findings"}`);
    for (const field of ['title', 'why']) if (!text(s[field])) out.push(`${at}.${field}: is not written`);
    if (!EFFORTS.includes(s.effort)) out.push(`${at}.effort: one of ${EFFORTS.join(', ')}`);
    const why = same(s.why), ids = names(s.findings);
    if (why && reasons.has(why)) out.push(`${at}.why: the same words as in next.order[${reasons.get(why)}]. What makes this one stand here, and not further up or down?`);
    if (why && !reasons.has(why)) reasons.set(why, i);
    if (!Array.isArray(s.findings) || !ids.length) return out.push(`${at}.findings: which findings are gone when this alone was done, one at least`);
    ids.forEach((id) => place(id, at));
    if (ids.length > MOST) out.push(`${at}: ${ids.length} findings in one step. That is a subject and not one mend: part it by what is really done, ${MOST} at most`);
    const weights = ids.map((id) => findings.get(id)?.priority).filter(Boolean);
    if (weights.length && weights.every((p) => p === 'P3')) out.push(`${at}: holds nothing heavier than P3. It goes to "small", or along with a step whose mend settles it`);
    if (weights.includes('P0') && light) out.push(`${at}: ${ids.find((id) => findings.get(id)?.priority === 'P0')} is P0 and stands behind a step that has none. What loses data, money or somebody's details comes first`);
    light ||= !weights.includes('P0');
    return undefined;
  });
  for (const id of names(data.next.small)) {
    place(id, 'next.small');
    const weight = findings.get(id)?.priority;
    if (PRIORITIES.includes(weight) && weight !== 'P3') out.push(`next.small: ${id} is ${weight}. Only P3 is small: it gets a step, or it is weighed again`);
  }
  // what stands under the ten: whoever reads there that this is enough for now has to read also why
  const steps = data.next.order.length, until = same(data.next.until), at = until ? reasons.get(until) : undefined;
  if (steps > NOW && !until && waits) out.push(`next.until: ${steps} steps, and ten are for now. What is true of the product when these ten are done, so that the other ${steps - NOW} can wait? One or two sentences for whoever decides`);
  if (steps <= NOW && until) out.push('next.until: nothing waits after ten steps. Take it out');
  if (steps > NOW && at !== undefined) out.push(`next.until: the same words as in next.order[${at}].why. It speaks of what waits, not of one step`);
  for (const [id, n] of met) if (n > 1) out.push(`next: ${id} stands ${n === 2 ? 'twice' : `${n} times`}. It has one place, in the step whose mend makes it go away`);
  const left = [...findings.values()].filter((f) => f.state !== 'fixed' && !met.has(f.id)), by = PRIORITIES.map((p) => [p, left.filter((f) => f.priority === p).map((f) => f.id)]).filter(([, ids]) => ids.length);
  if (left.length) out.push(`next: ${left.length} open findings stand in no step and not among the small ones: ${by.map(([p, ids]) => `${p} ${ids.join(', ')}`).join(' · ')}. Whatever is not in the order, nobody knows when to do`);
  return out;
}

/** How much was joined, for whoever wrote it. */
export function joinedInWords(data) {
  const steps = stepsOf(data), alone = steps.filter((s) => s.findings.length === 1).length;
  return `order: ${steps.length} steps over ${steps.flatMap((s) => s.findings).length} findings, ${alone} of them for one finding alone, and ${smallOf(data).length} small apart`;
}

/** The first steps with their reasons and how much comes after, in the language of the report: what the message at the end says. */
export function orderInWords(data, say) {
  const steps = stepsOf(data), more = steps.length - FIRST, small = smallOf(data).length, whole = (v) => text(v).replace(/[.\s]+$/, ''), byId = new Map(rows(data.findings).map((f) => [f.id, f]));
  const may = (s) => s.findings.map((id) => byId.get(id)?.risk).filter((r) => text(r?.touches)).map((r) => ` (${say('report.may')} ${whole(r.touches)}, ${whole(r.worse)})`).join('');
  if (!steps.length) return [];
  return [say('order.message'), ...steps.slice(0, FIRST).map((s) => `${s.n}. ${whole(s.title)}. ${whole(s.why)}${isAsked(s, byId) ? ` (${say('report.asked')})` : ''}${may(s)}`), [more > 0 ? say('order.more', { n: more }) : '', small ? say('order.small', { n: small }) : ''].filter(Boolean).join(', ')].filter(Boolean);
}
