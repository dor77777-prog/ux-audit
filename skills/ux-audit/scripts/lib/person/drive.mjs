// `drive <member>`: one record or one screen of the check's own, and every control of it used, one after the other, with no look of a model. What it does in the browser stands in
// drive-page.mjs, what is used and when in drive-plan.mjs, and how it is judged in drive-hold.mjs. The table is written after each step, so that a command that was stopped is gone
// on with. Whatever would be a hard line is tried a second time first, on the same record loaded anew.
import { copyFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { todayOf } from '../clock/record.mjs';
import { shapeOf } from './controls.mjs';
import { judgeStep, learnFrom, movesAlone } from './drive-hold.mjs';
import { afterStep, inOneGo, ordinary, planOf, queueWith, saversOf } from './drive-plan.mjs';
import { folder, readJson, writeJson } from './store.mjs';
import { left } from './tool.mjs';

const wayOf = (url) => { try { const at = new URL(url); return `${at.pathname}${at.search}${at.hash}`; } catch { return String(url); } };
const quoted = (text) => `"${text}"`, short = (text, most = 90) => { const one = String(text ?? '').replace(/\s+/g, ' ').trim(); return one.length > most ? `${one.slice(0, most)}…` : one; };
const idOf = (c) => `${c.key}#${c.nth ?? 0}`;
/* what the next step needs to know of a control: what it holds, and what may be written into it */
const toKeep = ({ key, nth, kind, words, v, form, tag, type, name, required, min, max, maxlength, step, inputmode, off, secret, win }) => ({ key, nth, kind, words, v, form, tag, type, name, required, min, max, maxlength, step, inputmode, off, secret, win });
const FIELDS = ['field', 'tick', 'choice'];

/** `tools`: what hands.mjs gives: `perform`, `keep` (the record), `refuse`, `dismiss` (a window of the system), `endLook` (the last picture), and the folder of this browser. */
export async function drive(o, who, { perform, keep, refuse, dismiss, endLook, work }) {
  const tables = folder(who.run, 'tables'), fileOf = (n) => join(tables, `drive-${who.member}-${n}.json`), started = Date.now(), until = started + (o.seconds ?? 45) * 1000, told = new Set();
  const numbers = readdirSync(tables).map((f) => Number(new RegExp(`^drive-${who.member}-(\\d+)\\.json$`).exec(f)?.[1] ?? 0));
  const t = o.more ? readJson(fileOf(o.more)) ?? refuse(`there is no table ${o.more}: RUN/tables/drive-${who.member}-${o.more}.json`) : { command: 'drive', member: who.member, where: '', at: new Date().toISOString(), steps: 0, differs: [], look: [], tried: [], number: Math.max(0, ...numbers) + 1 };
  const save = () => { t.steps = t.rows.length; writeJson(fileOf(t.number), t); }, pics = folder(work, 'pics'), pic = (i, side) => join(pics, `drive-${t.number}-${i}${side}.png`);
  const go = async (what, order) => {
    const result = await perform(who, { kind: 'drive', ...order });
    if (result.dialog) { const asked = await dismiss() ?? result.dialog; return { dialog: asked }; }
    for (const line of keep(result, { what })) told.add(line);
    return result.drive;
  };
  const known = (look) => { const all = new Map(t.known.map((c) => [idOf(c), c])); for (const c of look?.controls ?? []) if (FIELDS.includes(c.kind)) all.set(idOf(c), toKeep(c)); t.known = [...all.values()].slice(-300); };
  const infoOf = (ref) => t.known.find((c) => idOf(c) === idOf(ref));
  const value = (ref) => { const info = infoOf(ref) ?? ref; return info.kind === 'field' ? ordinary(info, { n: t.number, k: (t.count += 1), today: todayOf(who.run, 0, who.origins) }) : undefined; };

  if (!o.more) await begin();
  const ctx = { wild: Object.fromEntries(Object.entries(t.wild).map(([k, list]) => [k, new Set(list)])), usual: t.usual, thrown: t.thrown };
  Object.assign(t, { ...(o.more ? { most: t.rows.length + (o.most ?? 60) } : {}) });
  delete t.stopped;
  const since = t.rows.length;
  let longest = 2500, full = false, pending = [];
  while (t.queue.length && !t.stopped) {
    if (t.rows.length >= t.most) { full = true; break; }
    /* the way back, the last picture and the longest step yet have to fit in as well */
    const room = Math.min(until - Date.now(), left()) - 4000 - longest * 1.3;
    if (room < 0) break;
    await take(t.queue.splice(0, inOneGo(t.queue, Math.min(12, t.most - t.rows.length))), Math.min(6000, room));
    save();
  }
  t.done = !t.queue.length;
  t.took += Date.now() - started;
  settle();
  save();
  await go('back to where it stood', { do: 'home', address: t.stood }).catch(() => undefined);
  const picture = await endLook().catch(() => null);
  return inWords(t, who, fileOf(t.number), [...told], { full, picture, since });

  async function begin() {
    const stands = o.on ? null : await go('what stands there', { do: 'stand', address: '' });
    if (stands?.dialog) refuse(`a window of the system stood open and was closed: ${quoted(stands.dialog.message)}. Say it again`);
    const base = new URL(who.asked?.address ?? who.origins[0]).origin, addressOf = (at) => { let to; try { to = new URL(at, base); } catch { refuse(`not an address: ${at}`); } if (!who.origins.includes(to.origin)) refuse(`${at} is not an address of ${who.member}: an address begins with "/", or with ${who.origins.join(' or ')}`); return to.href; };
    const on = o.on ? o.on.map(addressOf) : [stands.address], seen = await go('opened anew, and once more', { do: 'see', address: on[0] });
    if (seen.dialog) refuse(`the page opens a window of the system by itself: ${quoted(seen.dialog.message)}. Here every control is used from a page that is loaded anew, so try this one by hand`);
    if (seen.status >= 400) refuse(`${wayOf(on[0])} answers ${seen.status}`);
    const last = seen.looks.at(-1), here = stands?.look.controls.filter((c) => c.own && c.win === undefined && !c.folded) ?? [], again = new Set(last.controls.map((c) => c.key));
    if (here.length && here.filter((c) => again.has(c.key)).length < here.length / 2) refuse('the address of this page, opened by itself, does not bring back what stands on it now, and drive comes back to it before each step. Nothing was used: try it by hand, or name the address with --on');
    const { steps, left: alone } = (() => { try { return planOf(last, { only: o.only, last: !!o.last || on.length > 1 }); } catch (error) { return refuse(error.message); } })();
    if (!steps.length) refuse(`there is nothing on this page to use by itself${alone.length ? `. Left alone: ${alone.map((a) => `${quoted(a.words)} (${a.why})`).join(', ')}` : ''}`);
    Object.assign(t, {
      where: wayOf(on[0]), stood: stands?.address ?? on[0], on, now: 0, last: !!o.last || on.length > 1, most: o.most ?? 60, took: 0, count: 0, controls: steps.length, queue: steps, rows: [], weak: [], left: alone,
      wild: Object.fromEntries(Object.entries(movesAlone(seen.looks)).map(([k, set]) => [k, [...set]])), usual: seen.usual, thrown: seen.thrown, known: [], savers: saversOf(last),
    });
    known(last);
    if (seen.broke.length) t.weak.push({ kind: 'opens', key: '', words: t.where, says: `the page itself asks for something that the server breaks at: ${seen.broke.map((a) => `${a.method} ${a.path} ${a.status}`).join(', ')}` });
    save();
  }

  /** Some steps in one call of the browser. What it did not come to stays in the queue. */
  async function take(steps, most) {
    const address = t.on[t.now], n = t.rows.length, raw = await go(steps.map(nameOf).join(', '), { do: 'use', address, most, savers: t.savers, steps: steps.map((step, j) => orderOf(step, n + j)) });
    /* a window of the system stopped them all, and which of them opened it nobody knows: each alone */
    if (raw.dialog && steps.length > 1) { t.queue.unshift(...steps.map((s) => ({ ...s, alone: true }))); return; }
    const did = raw.dialog ? [raw] : raw.did;
    longest = Math.max(longest, ...did.map((d) => d.ms ?? 0));
    t.queue.unshift(...steps.slice(did.length));
    pending = steps.slice(0, did.length);
    for (const one of did) judge(pending.shift(), one, address);
  }
  /** One step: judged, and what follows from it put into the row. */
  function judge(step, raw, address) {
    const i = t.rows.length, inside = step.how === 'cancelled' ? step.open.slice(0, -1) : step.open, base = { key: step.key, nth: step.nth, words: step.words, kind: step.kind, how: step.how, ...(step.press ? { press: step.press } : {}), ...(step.out ? { out: step.out } : {}), ...(step.second || step.check ? { second: true } : {}), ...(step.of ? { of: step.of } : {}), ...(inside.length ? { open: inside.map((x) => x.words) } : {}), ...(t.now ? { on: wayOf(address) } : {}) };
    const turns = raw.turns ?? [], unsure = (why) => { for (const l of step.first ?? []) t.weak.push({ kind: `${l.kind} once`, key: step.key, words: step.words, says: `${l.says} (seen once: ${why})` }); };
    if (raw.dialog) { t.rows.push({ ...base, came: `a window of the system opened (${quoted(short(raw.dialog.message, 80))}) and was closed with "cancel"` }); mark(step, [], 'a window of the system'); unsure('then a window of the system opened'); return; }
    if ((raw.gone || raw.missing) && !turns.length) {
      /* it was used up by an earlier act: the next record has it still */
      if (t.now + 1 < t.on.length && (step.moved ?? 0) < t.on.length) { t.now += 1; t.queue.unshift({ ...step, moved: (step.moved ?? 0) + 1 }); return; }
      if (raw.gone) { t.queue.unshift(step); t.stopped = 'gone'; return; }
      t.rows.push({ ...base, not: 'it does not stand there any more' });
      unsure('it does not stand there any more');
      return;
    }
    for (const turn of turns) learnFrom(ctx.wild, turn, ctx.usual);
    t.wild = Object.fromEntries(Object.entries(ctx.wild).map(([k, set]) => [k, [...set]]));
    const judged = judgeStep(step, raw, ctx), last = turns.at(-1);
    t.rows.push({ ...base, came: judged.came });
    mark(step, turns, judged.came);
    known(last?.after); known(last?.opened); known(last?.loaded);
    if (judged.effect.marked) t.sets = [...new Set([...t.sets ?? [], judged.effect.marked])];
    if (step.check) { checked(step, judged.effect); return; }
    /* told of this control already, by a press: the same by a key or done twice is no other line */
    const sure = judged.lines.filter((l) => l.sure && !t.differs.some((d) => d.key === step.key && d.kind === l.kind));
    for (const l of judged.lines) if (!l.sure && !step.second) { const weak = { kind: l.kind, key: step.key, words: step.words, says: l.says, ...(l.set ? { set: l.set } : {}) }; if (l.nothing) again(step, { weak }, l); else t.weak.push(weak); }
    if (step.second) {
      const both = (step.first ?? []).filter((l) => sure.some((s) => s.kind === l.kind)), once = (step.first ?? []).filter((l) => !both.includes(l));
      /* what a key sends beside a press is held against a press of now before it is told */
      for (const l of both) (l.kind === 'key' ? (line) => again(step, { line, writes: judged.effect.writes }, l) : (line) => t.differs.push(line))({ n: '', says: `${quoted(step.words)}${step.how === 'twice' ? ', done and undone' : ''}: ${sure.find((s) => s.kind === l.kind).says}`, steps: stepsOf(step, turns, address), kind: l.kind, key: step.key, shot: [pic(i, ['broke', 'script', 'blank', 'key', 'alone'].includes(l.kind) ? 'a' : 'b'), pic(i, 'a')] });
      for (const l of once) t.weak.push({ kind: `${l.kind} once`, key: step.key, words: step.words, says: `${l.says} (seen once, and not when it was tried again)` });
    }
    /* used up: what was seen is tried again on the next record, where there is one */
    const used = last?.loaded?.gone, over = used && t.now + 1 >= t.on.length;
    if (used && !over) t.now += 1;
    if (over && t.queue.length) t.stopped = 'used';
    if (sure.length && !step.second) { if (over) unsureAll(sure, step); else t.queue.splice(t.queue.filter((s) => s.second).length, 0, { ...step, second: true, first: sure }); }
    if (!step.second) follow(step, raw, judged);
  }
  /** What a key did not do, or did beside what a press does, is held against a press of now: other acts may have come between the two, and changed what there is to do. */
  function again(step, check, { kind, says }) { t.queue.unshift({ ...step, ...(step.prior ? { ...step.prior, native: undefined, prior: undefined } : {}), how: 'mouse', press: undefined, second: undefined, alone: true, check, first: [{ kind, says }] }); }
  function checked({ check }, { writes, opened, changed }) {
    const path = (w) => w.split(' ')[1], same = check.writes ? check.writes.every((w) => writes.some((m) => path(m) === path(w))) : !writes.length && !opened && !changed;
    if (!same) (check.line ? t.differs : t.weak).push(check.line ?? check.weak);
  }
  function unsureAll(sure, step) { for (const l of sure) t.weak.push({ kind: `${l.kind} once`, key: step.key, words: step.words, says: `${l.says} (seen once: the record is gone, and it could not be tried again)` }); }

  function follow(step, raw, judged) {
    const turn = raw.turns?.at(-1), broken = judged.lines.some((l) => ['broke', 'script', 'blank'].includes(l.kind));
    const next = afterStep(step, raw, { judged, last: t.last }).filter((s) => !(broken && s.how !== 'mouse'));
    /* the button that saved it was used with it; by the keyboard it is tried once */
    if (step.how === 'mouse' && turn?.saved && !t.saved?.includes(idOf(turn.saved))) {
      (t.saved ??= []).push(idOf(turn.saved));
      t.queue = t.queue.filter((s) => !(s.how === 'mouse' && !s.open.length && idOf(s) === idOf(turn.saved)));
      if (!broken) next.push({ how: 'key', press: 'Enter', key: turn.saved.key, nth: turn.saved.nth, words: turn.saved.words, kind: 'send', native: true, rank: step.rank, open: step.open, mouse: judged.effect, prior: { key: step.key, nth: step.nth, words: step.words, kind: step.kind } });
    }
    /* what a form needs is not always marked: one that was refused with one field filled is sent once with all of its empty ones */
    const own = infoOf(step), form = turn?.saved && !step.fields && FIELDS.includes(step.kind) && own?.form !== undefined ? `${step.open.map((x) => x.words)}|${turn.saved.key}` : null;
    if (form !== null && !t.whole?.includes(form) && (turn.bubble !== undefined || turn.answers.some((a) => a.method !== 'GET' && a.status >= 400 && a.status < 500))) {
      const { key, nth, words } = turn.saved, empty = t.known.filter((c) => c.form === own.form && c.win === own.win && c.v === '' && !c.off && !c.secret && c.kind !== 'tick');
      if (empty.length > 1) { (t.whole ??= []).push(form); next.push({ how: 'mouse', key, nth, words, kind: 'send', rank: step.rank, open: step.open, fields: empty }); }
    }
    if (step.how === 'twice') for (const s of [...t.queue, ...pending]) if (s.how === 'key' && idOf(s) === idOf(step)) { s.both = true; s.mouse = { ...s.mouse, writes: [...new Set([...s.mouse.writes, ...judged.effect.writes])] }; }
    t.queue = queueWith(t.queue, next, t.rows);
  }

  function orderOf(step, i) {
    const own = infoOf(step.prior ?? step), withIt = own?.form === undefined || step.open.length ? [] : t.known.filter((c) => c.form === own.form && idOf(c) !== idOf(step.prior ?? step) && c.kind === 'field' && c.required && !c.v && !c.off && !c.secret && c.win === undefined);
    const turns = (step.turns ?? [{}]).map((turn) => ({ ...turn, ...(step.kind === 'field' && turn.v === undefined ? { v: value(step) } : {}), ...(step.prior ? { prior: { ...step.prior, v: value(step.prior) } } : {}), ...(withIt.length && (step.prior || FIELDS.includes(step.kind)) ? { with: withIt.map((c) => ({ ...c, v: value(c) })) } : {}) }));
    const { how, press, out, by, window, yes, second, key, nth, kind, words, native, swap, open } = step;
    return { step: { how, press, out, by, window, yes, second, key, nth, kind, words, native, swap, open }, turns, ...(step.fields ? { fills: step.fields.map((f) => ({ ...f, v: value(f) })) } : {}), ...(step.second ? { shots: [pic(i, 'a'), pic(i, 'b')] } : {}) };
  }

  /** What `T acts` counts: which control was used, on which page, and in which ways. */
  function mark(step, turns, came) {
    const page = shapeOf(t.on[t.now]), add = (key, how, says) => { const one = t.tried.find((x) => x.key === key && x.page === page) ?? (t.tried.push({ key, page, how: [], came: short(says, 140) }), t.tried.at(-1)); if (!one.how.includes(how)) one.how.push(how); };
    add(step.key, step.how, came);
    for (const turn of turns) {
      for (const put of [turn.put ?? []].flat()) if (put.key && put.key !== step.key) add(put.key, step.how === 'cancelled' ? 'cancelled' : 'mouse', `with ${quoted(step.words)}`);
      if (turn.saved) add(turn.saved.key, 'mouse', `with ${quoted(step.words)}`);
    }
    if (step.by) add(step.by.key, 'mouse', `a way out of ${quoted(step.words)}`);
  }

  /** The lines get their numbers and their pictures. One weak line for each kind. */
  function settle() {
    t.differs = t.differs.map(({ shot, ...line }, i) => {
      const from = shot?.find((x) => existsSync(x));
      if (!from) return { picture: '', ...line, n: `D${i + 1}` };
      const name = `drive-${who.member}-${t.number}-${/(\w+)\.png$/.exec(from)[1]}.png`;
      copyFileSync(from, join(folder(who.run, 'shots'), name));
      return { ...line, n: `D${i + 1}`, picture: `shots/${name}` };
    });
    const kinds = new Map();
    /* one that looked other than the rest of its row, and another took that look when it was pressed: it was the chosen one, and had nothing to do */
    for (const w of t.weak) if (!(w.set && t.sets?.includes(w.set)) && !t.differs.some((d) => d.key === w.key && d.kind === w.kind.replace(' once', ''))) kinds.set(w.kind, [...kinds.get(w.kind) ?? [], w]);
    t.look = [...kinds].map(([kind, all], i) => {
      const [one] = all, others = [...new Set(all.map((w) => w.words))].filter((w) => w !== one.words), same = all.every((w) => w.says === one.says);
      return { n: `L${i + 1}`, says: same ? `${[one.words, ...others].slice(0, 8).map((w) => quoted(short(w, 40))).join(', ')}${others.length > 7 ? ` and ${others.length - 7} more` : ''}: ${one.says}` : `${quoted(one.words)}: ${one.says}${others.length ? `. Much the same: ${others.slice(0, 7).map((w) => quoted(short(w, 40))).join(', ')}` : ''}`, kind, of: all.map((w) => ({ words: w.words, says: w.says })).slice(0, 30) };
    });
  }
}

/** The way there in words that a person can repeat. */
function stepsOf(step, turns, address) {
  const turn = turns.at(-1) ?? {}, puts = [turn.put ?? []].flat().filter((p) => p.to !== undefined && p.to !== p.from), nameOf = (p) => p.key.split('|')[3], write = (p) => (p.kind === 'tick' ? `press "${nameOf(p)}"` : p.kind === 'choice' ? `choose "${p.text ?? p.to}" in "${nameOf(p)}"` : `write "${short(p.to, 60)}" in "${nameOf(p)}"`);
  const out = [`open ${wayOf(address)}`, ...step.open.map((x) => `press "${x.words}"`)];
  if (step.how === 'cancelled') out.push(...puts.map(write), step.out === 'Escape' ? 'key Escape' : step.out === 'beside' ? 'press beside the window' : step.out === 'back' ? 'back' : `press "${step.out}"`);
  else if (step.how === 'key') out.push(...puts.map(write), `go to "${step.words}" with Tab`, `key ${step.press}`);
  else out.push(...(FIELDS.includes(step.kind) && puts.length ? puts.map(write) : [...puts.map(write), `press "${step.words}"`]), ...(turn.saved ? [`press "${turn.saved.words}"`] : step.kind === 'field' ? ['leave the field'] : []), ...(turn.asked?.length ? [`answer ${step.yes ? 'ok' : 'cancel'}`] : []), ...(step.how === 'twice' ? ['the same back, and once more'] : []));
  return [...out, 'load the page anew'];
}

const nameOf = (s) => `${s.words}: ${s.how === 'mouse' ? 'used' : s.how}${s.press ? ` ${s.press}` : s.out ? ` by ${s.out}` : ''}`;
const KIND = { field: 'field', tick: 'tick', choice: 'choice', act: 'button', send: 'button of a form', view: 'view' };
function inWords(t, who, file, told, { full, picture, since }) {
  const acts = t.rows.filter((r) => !r.not).length, used = new Map(), out = [`drive ${t.number} of ${who.member}: ${file}`], plenty = (list, most) => { if (list.length > most) out.push(`and ${list.length - most} more in the file`); };
  t.rows.forEach((r, i) => { const id = `${(r.open ?? []).join(' > ')} ${r.key}#${r.nth}`; used.set(id, [...used.get(id) ?? [], { ...r, now: i >= since }]); });
  out.push(`${t.where}${t.on.length > 1 ? ` (and ${t.on.slice(1).map(wayOf).join(', ')})` : ''}: ${used.size} controls used, ${acts} acts, ${Math.round(t.took / 1000)} seconds`);
  out.push('', t.differs.length ? 'It differs. Each was seen twice. Try each once by hand:' : 'Nothing differs.');
  for (const l of t.differs.slice(0, 8)) out.push(`${l.n} ${short(l.says, 420)}`, `   steps: ${short(l.steps.join(' -> '), 420)}`, ...(l.picture ? [`   picture: ${join(who.run, l.picture)}`] : []));
  plenty(t.differs, 8);
  if (t.look.length) out.push('Worth a look, and maybe nothing:', ...t.look.slice(0, 9).map((l) => `${l.n} ${short(l.says, 380)}`));
  plenty(t.look, 9);
  const lines = [...used.values()].filter((rows) => rows.some((r) => r.now)).map((rows) => {
    const [one] = rows, outs = rows.filter((r) => r.how === 'cancelled' && !r.second), rest = rows.filter((r) => r.how !== 'cancelled' && !r.second), head = `${(one.open ?? []).map((w) => `${short(w, 24)} > `).join('')}"${short(one.words, 40)}" ${KIND[one.kind] ?? one.kind}${one.of ? ` (one of ${one.of} alike)` : ''}`;
    const plain = rest.filter((r) => r.how === 'mouse'), others = rest.filter((r) => r.how !== 'mouse'), wayOut = outs.map((r) => (r.not ? '' : `${r.out}${/stays open/.test(r.came) ? ' (stays)' : ''}`)).filter(Boolean);
    return `  ${head}: ${[...plain.map((r) => short(r.not ?? r.came, 170)), ...others.map((r) => `${r.press ?? 'there and back'}: ${short(r.not ?? r.came, 80)}`), ...(wayOut.length ? [`left by ${wayOut.join(', ')}`] : [])].join(' | ')}`;
  });
  out.push('', `Used${since ? ' this time' : ''}, and what came:`, ...lines.slice(0, 55));
  plenty(lines, 55);
  if (t.left.length) out.push(`left alone, for a person: ${t.left.slice(0, 14).map((l) => `${quoted(short(l.words, 40))} (${l.why})`).join(', ')}${t.left.length > 14 ? `, and ${t.left.length - 14} more` : ''}`);
  out.push(...told.filter((x) => !/^the page asks for a file/.test(x)).slice(0, 3).map((x) => short(x, 200)));
  if (t.stopped) out.push(`the record is used up: it was deleted, or its address leads nowhere now. ${t.queue.length} acts are left. Name others that may be used up: drive ${who.member} --on "/a, /b"`);
  else if (!t.done) out.push(`${full ? `${t.rows.length} acts were done` : 'its time was over'}: at least ${t.queue.length} more to do. Go on: drive ${who.member} --more ${t.number}`);
  return [...out, `${who.member} stands at ${wayOf(t.stood)} again, loaded anew`, ...(picture ? [`picture: ${picture}`] : [])];
}
