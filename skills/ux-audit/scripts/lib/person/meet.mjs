// `meet`: two members on one record, and a page that is out of date. What they do is chosen in meet-plan.mjs, done in meet-page.mjs, and judged in meet-judge.mjs; here is the order of it.
// The first one (`--with`) changes the record; the member has old pages of it open, one for each act that is tried, and does them one after the other. Each act of the first is done once
// for as many acts of the second as still find it standing, so few records are enough. What would be a hard line is done a second time, and then the page has time to tell by itself.
import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { todayOf } from '../clock/record.mjs';
import { doubtful, foldSaid, judge, togetherOf, unsure, usualKey } from './meet-judge.mjs';
import { inPieces, notFound, passOver, wasFound } from './meet-line.mjs';
import { actInWords, actsOf, kindIn, openersOf, planOf, valueFor } from './meet-plan.mjs';
import { markFor } from './probe.mjs';
import { folder, writeJson } from './store.mjs';
import { fileOf, linesInWords, lookFirst, quoted, short, tableOf, wayOf } from './tables.mjs';
import { left } from './tool.mjs';

const OLD = 6, PATIENT = 5000, puts = (a) => ['save', 'set', 'make'].includes(a.how);

/** `held(names, work)`: hands.mjs holds both members for this command and gives of each { who, perform, keep, work }. */
export async function meet(o, run, { held, away, refuse, place }) {
  const t = tableOf(o, { run, member: o.member }, refuse), ann = o.member, ben = t.with ?? o.with, started = Date.now(), until = started + (o.seconds ?? 45) * 1000;
  if (ben === ann) refuse(`${ann} cannot meet ${ann}: open the same person a second time under another name, and say that one`);
  for (const name of [ann, ben]) { const gone = away(name); if (gone) refuse(`${name} ${gone}`); }
  return held([ann, ben], async (sides) => {
    for (const { who } of Object.values(sides)) if (who.dialog) refuse(`a window of the system stands with ${who.member}: answer ${who.member} ok|cancel`);
    const m = meeting(o, t, { ann, ben, sides, refuse, until, run, place });
    try { await m.play(); } finally { t.took = (t.took ?? 0) + Date.now() - started; m.save(); await m.close(); }
    return m.told(await place.picture(sides[ann]));
  });
}

function meeting(o, t, { ann, ben, sides, refuse, until, run }) {
  const file = fileOf(run, 'meet', ann, t.number), pics = folder(sides[ann].work, 'pics'), told = new Set(), started = Date.now();
  const save = () => { t.steps = (t.rounds ?? []).reduce((n, r) => n + r.thens.length, 0) + (t.moments ?? []).length; writeJson(file, t); };
  const fits = (ms) => Date.now() + ms + 5500 < until && left() > ms + 6000;
  const ask = async (name, what, order) => {
    const side = sides[name], result = await side.perform(side.who, { kind: 'meet', pages: t.inner ?? [''], base: t.base?.[name], list: t.list, living: t.living, mark: markFor('', 7, t.n += 1), tomorrow: todayOf(run, 1, side.who.origins), ...order });
    if (result.dialog) { side.who.dialog = result.dialog; refuse(`a window of the system opened with ${name} and holds the page: ${quoted(result.dialog.message)}. Answer it (answer ${name} ok|cancel), and go on: meet ${ann} --more ${t.number}`); }
    for (const line of side.keep(result, { what })) told.add(line);
    return result.meet;
  };
  const shot = (name) => join(pics, `meet-${t.number}-${name}.png`);
  const addressOf = (name, asked) => { const { who } = sides[name]; let to; try { to = new URL(asked, new URL(who.asked.address).origin); } catch { refuse(`not an address: ${asked}`); } if (!who.origins.includes(to.origin)) refuse(`${asked} is not an address of ${name}: an address begins with "/", or with ${who.origins.join(' or ')}`); return to.href; };
  const idOf = (url) => /([\p{L}\d_-]*\d[\p{L}\d_-]*)\/?$/u.exec(url.split('?')[0])?.[1] ?? '';

  /* What is put in: each time another value, and never the one that the other one put */
  const other = (field, not) => { for (let k = 0; k < 4; k += 1) { const v = valueFor(field, t.n += 1, todayOf(run, 0, sides[ann].who.origins)); if (v === null || v !== not) return v; } return null; };
  /* a field that stands there only after a button was pressed is not in what was read: what we put into it last is remembered with the record */
  const placeOf = (act, c) => `${act.open.key} ${c.page}|${c.key}|${c.n ?? 0}`;
  const typedOf = (act, controls, not, r) => {
    const now = (c) => (act.open ? { ...c, field: { ...c.field, value: r?.stood?.[placeOf(act, c)] ?? c.field.value } } : { ...c, ...(controls.find((x) => x.key === c.key && (x.n ?? 0) === (c.n ?? 0) && x.page === c.page && x.field) ?? {}) });
    if (act.how === 'save' || act.how === 'set') { const value = other(now(act.field), not); return value === null ? null : { fill: [{ key: act.field.key, n: act.field.n, menu: act.field.menu, value }], typed: [value], ...(kindIn(act.field) === 'choice' ? { shown: now(act.field).field.options?.find((x) => x.value === value)?.text } : {}) }; }
    if (act.how !== 'make') return { typed: [] };
    const written = act.fill.map(now).filter((c) => !['tick'].includes(kindIn(c)) && (kindIn(c) !== 'choice' || !c.field.value)), fill = written.map((c) => ({ key: c.key, n: c.n, value: valueFor(c, t.n += 1, todayOf(run, 0, sides[ann].who.origins)) })).filter((f) => f.value !== null);
    return { fill, typed: fill.filter((f, i) => ['text', 'long'].includes(kindIn(written[i]))).map((f) => f.value) };
  };
  const orderOf = (act, more) => ({ page: act.list ? undefined : act.page, how: act.how, key: act.key, n: act.n, words: act.words, menu: act.menu, send: act.send, off: act.off, open: act.open, item: act.item, pick: act.pick, ...(act.list ? { row: { to: more.record, id: idOf(more.record), ...(more.record === t.list.row.to ? { title: t.list.row.title } : {}) } } : {}), fill: more.fill, typed: more.typed, marks: more.fill?.map((f) => f.value) });
  const keepPut = (r, act, value) => { if (act.open && act.field) (r.stood ??= {})[placeOf(act, act.field)] = value.fill[0].value; };
  const wordsIn = (act, value) => actInWords(act, value?.shown ?? value?.typed?.[0]);

  /** What a button says and does when nobody meets anybody. */
  const learn = (act, got, typed, by) => {
    const key = usualKey(act), { did, f } = got;
    if (by === ann && !did.missing && f?.any) (t.mine ??= {})[key] = { came: f.came.map((l) => foldSaid(l, typed)) };
    if (did.missing || t.known[key]?.stores) return;
    t.known[key] = { said: did.said.map((w) => foldSaid(w, typed)), stores: !!f?.any, adds: !!f && f.came.length > f.went.length, came: (f?.came ?? []).map((l) => foldSaid(l, typed)), errors: did.errors, depth: (did.through?.length ?? 0) + 1, by, ...(did.answers.some((a) => a.status >= 500) ? { broke: true } : {}), ...(did.naked ? { naked: true } : {}) };
  };

  /** The next record on which this act can be done: the one that was used last as long as it offers it, then one that nobody touched. */
  const recordFor = (act, fresh) => {
    const by = act.open ?? act.send ?? act, wakes = act.off || act.send?.off, open = t.records.filter((r) => !r.gone && !r.lacks?.includes(act.id) && (!r.last || r.last.some((c) => (!c.off || wakes) && ((c.key === by.key && c.page === act.page) || c.words === by.words))));
    return (fresh ? null : open.find((r) => r.used && !r.refuses?.includes(act.id))) ?? open.find((r) => !r.used && !r.refuses?.includes(act.id)) ?? open.find((r) => !r.used) ?? null;
  };

  async function look() {
    for (const r of t.records) for (const name of [ann, ben]) addressOf(name, r.asked);
    const record = addressOf(ann, t.records[0].asked), list = { url: o.list ? addressOf(ann, o.list) : null }, order = { do: 'look', record, id: idOf(record), living: [], pages: [''] };
    const [a, b] = await Promise.all([ask(ann, 'looks at the record', { ...order, ...(list.url ? { list } : {}) }), ask(ben, 'looks at the record', { ...order, record: addressOf(ben, t.records[0].asked), list: undefined })]);
    for (const [name, got] of [[ann, a], [ben, b]]) if (got.status >= 400 || got.door || !got.state.lines.length) refuse(`${t.records[0].asked} does not open for ${name}: ${got.status >= 400 ? `the server answers ${got.status}` : got.door ? `${got.landed} stands there, and asks for a password` : 'the page is empty'}. Both have to see the record`);
    Object.assign(t, { inner: a.pages, living: a.living, base: { [ann]: a.state, [ben]: b.state } });
    /* the list is the page on which the member stands, where the record has a row in it */
    let listed = a.list;
    if (!list.url && a.home.startsWith('http') && !t.records.some((r) => addressOf(ann, r.asked) === a.home)) { list.url = a.home; listed = (await ask(ann, 'looks at the list', { ...order, inner: false, list })).list; }
    if (listed) t.list = { url: list.url, row: listed.row };
    t.pages = { '@list': list.url ? wayOf(list.url) : '' };
    const from = { page: '@list', list: true }, row = !listed ? [] : [
      { id: '@list follow', ...from, how: 'follow', key: 'link|main||*', words: 'the row', rank: 1 },
      ...listed.acts.map((c) => ({ id: `@list press ${c.menu ?? ''} ${c.key}`, ...from, how: 'press', rank: 2, ...c })), ...listed.bulk.map((c) => ({ id: `@list tick ${c.key}`, ...from, how: 'tick', rank: 2, ...c }))];
    /* what a button shows in place, a form or a menu, is an act as well; and what stands around the record too is of its parent */
    const [mine, theirs] = await Promise.all([[ann, a], [ben, b]].map(async ([name, got]) => {
      const ways = openersOf(got.state.controls).map(({ key, n, words, page }) => ({ key, n, words, page })), { opened = [] } = ways.length ? await ask(name, `opens ${ways.map((w) => quoted(w.words)).join(', ')}`, { do: 'opens', record: addressOf(name, t.records[0].asked), ways }) : {};
      return actsOf(got.state.controls, opened).map((x) => ((got.around ?? []).includes((x.open ?? x).key) && x.how !== 'save' ? { ...x, aside: true } : x));
    }));
    if (!mine.length && !theirs.length) refuse(`there is nothing that ${ann} or ${ben} can do at ${t.records[0].asked}`);
    /* one of the two sees the record and no act on it: a product that holds it for one person looks so, and so does a right that is not given */
    const without = !mine.length ? ann : !theirs.length ? ben : null;
    if (without) {
      Object.assign(t, { plan: [], alone: [], solo: [], queue: [], phase: 'nobody' });
      t.not.push({ first: '', says: `${without} can do nothing there, and ${without === ann ? ben : ann} can: ${without} has no right to it, or the product holds it for one person while it is open` });
      return;
    }
    try { t.plan = planOf({ ben: theirs, ann: [...mine, ...row], does: o.does, then: o.then, most: o.most ?? 30, records: t.records.length }); t.spare = t.plan.spare; } catch (error) { refuse(error.message); }
    if (!t.plan.length) refuse(`there is nothing that ${ben} can change at ${t.records[0].asked}`);
    const all = t.plan.flatMap((r) => r.thens), firsts = new Set(t.plan.map((r) => usualKey(r.first)));
    t.alone = [...new Map(all.filter((a) => puts(a) && !a.list && a.rank < 2 && !firsts.has(usualKey(a))).map((a) => [usualKey(a), a])).values()];
    t.solo = [...t.alone];
    t.queue = t.plan.flatMap(inPieces);
    t.phase = 'rounds';
  }

  /** An act of the member alone, on a page of today: what it says then is what is usual. */
  async function alone(act, fresh) {
    const r = recordFor(act, fresh);
    if (!r) return false;
    const record = addressOf(ann, r.asked), value = typedOf(act, r.last ?? t.base[ann].controls, undefined, r);
    if (!value) return true;
    const got = await ask(ann, `${wordsIn(act, value)}, alone`, { do: 'first', record, act: orderOf(act, { ...value, record }) });
    if (got.did.missing) { (r.lacks ??= []).push(act.id); r.last ??= got.before.controls; return !notFound(t, act) && recordFor(act, fresh) ? alone(act, fresh) : false; }
    wasFound(t, act);
    learn(act, got, act.item ? [got.did.picked] : value.typed, ann);
    keepPut(r, act, value);
    r.last = got.after.controls;
    r.used ||= got.f.any;
    return true;
  }

  /** The first one does one act, and the second one what is asked, on pages that were open before it. What was not reached comes back into the queue. */
  async function round({ first, thens, second, turns = 0, fresh, refused = 0 }) {
    const r = recordFor(first, fresh || (second && first.rank > 1));
    if (!r) { t.not.push({ first: first.key, says: `${wordsIn(first)}: ${second ? 'a second time ' : ''}${fresh ? `with ${thens.map((a) => wordsIn(a)).join(', ')}, ` : ''}no record is left on which it can be done` }); return; }
    const record = addressOf(ann, r.asked), theirs = addressOf(ben, r.asked), opened = await ask(ann, `opens ${r.asked} ${thens.length + 1} times and leaves it open`, { do: 'open', record, olds: thens.map((a, i) => ({ name: `old${i}`, page: a.page, list: !!a.list, ...(a.early ? { early: a.open } : {}) })) }), untouched = !r.used, worked = second || t.rounds.some((x) => x.first.id === first.id);
    r.last ??= opened.state.controls;
    for (const l of opened.living) if (!t.living.includes(l)) t.living.push(l);
    if (!opened.state.there) { r.gone = true; r.last = []; t.queue.unshift({ first, thens, second, turns, fresh }); return; }
    const value = typedOf(first, opened.state.controls, undefined, r);
    if (!value) { t.not.push({ first: first.key, says: `${wordsIn(first)}: there is no other value to put` }); if (!worked) passOver(t, first); return; }
    const one = await ask(ben, `${wordsIn(first, value)}, while ${ann} has it open`, { do: 'first', record: theirs, act: orderOf(first, { ...value, record: theirs }) });
    if (one.did.missing) { (r.lacks ??= []).push(first.id); if (!notFound(t, first)) t.queue.unshift({ first, thens, second, turns, fresh }); return; }
    wasFound(t, first);
    if (first.item) Object.assign(value, { typed: [one.did.picked], shown: one.did.picked });
    learn(first, one, value.typed, ben);
    const answer = one.did.answers.find((a) => a.status >= 400);
    /* it may be used up on this record, or the product did not take this one value: once more, on a record that nobody touched and with another value, before it gives way */
    const not = !one.f.any && !!answer && puts(first);
    if (not) (r.refuses ??= []).push(first.id);
    if (!one.f.any && (not ? refused < 2 : !untouched && !fresh && !second) && (second || t.records.some((q) => !q.used && !q.gone))) { r.last = one.after.controls; t.queue.unshift({ first, thens, second, turns, fresh: second ? fresh : true, refused: refused + 1 }); return; }
    if (!one.f.any) { r.last = one.after.controls; t.not.push({ first: first.key, says: `${wordsIn(first, value)}: nothing of the record changed${answer ? `, the server answered ${answer.status}` : ''}${one.did.said.length ? `, the page said ${quoted(short(one.did.said[0], 80))}` : ''}` }); if (!worked) passOver(t, first, { refused: not, nothing: !one.did.answers.length && one.did.landed === wayOf(theirs + first.page), opened: one.did.opened }); return; }
    r.used = true;
    const what = thens.map((a) => typedOf(a, opened.state.controls, a.key === first.key ? value.typed[0] : undefined, r)), n = t.rounds.length;
    keepPut(r, first, value);
    const got = await ask(ann, `on the old pages: ${thens.map((a, i) => wordsIn(a, what[i])).join('; ')}`, {
      do: 'tries', record, before: opened.state, since: one.did.pressed, until: Math.min(until - 5000, Date.now() + left() - 8000), anyway: true, ...(second ? { patient: PATIENT } : {}),
      tries: thens.map((a, i) => ({ i, name: `old${i}`, ends: a.rank > 1 || (a.rank > 0 && !puts(a)), shot: shot(`${n}-${i}`), act: orderOf(a, { ...what[i] ?? {}, record }) })).filter((s) => what[s.i]),
    });
    /* what the first one changed is told as the second sees it, and where she does not see it, as he does */
    const f = got.f.any ? got.f : one.f, entry = { i: n, first, typed: value.shown ?? value.typed[0], record: r.asked, f, second: !!second, stands: got.now.lines.map((l) => l.text), ...(got.itself ? { itself: got.itself } : {}), did: one.did, thens: [] };
    const done = new Set(), elsewhere = [], back = got.tries.some((x) => x.undone), read = back ? await ask(ben, 'loads it anew', { do: 'read', record: theirs, f: one.f }) : null;
    for (const x of got.tries) {
      if (x.later) continue;
      done.add(x.i);
      const then = thens[x.i];
      if (then.item && x.did?.picked) Object.assign(what[x.i], { typed: [x.did.picked], shown: x.did.picked });
      const typed = what[x.i].typed[0], shown = what[x.i].shown ?? typed;
      /* used up before anybody met, as what can be done once: it is tried on a record that nobody touched */
      if (x.missing && untouched && notFound(t, then)) continue;
      if (x.missing && !fresh && t.records.some((q) => !q.used && !q.gone)) { elsewhere.push(then); continue; }
      if (!x.missing) wasFound(t, then);
      if (x.missing) { t.not.push({ first: first.key, then: then.key, says: `${wordsIn(then)}: it does not stand on this record` }); continue; }
      if (x.itself) { entry.thens.push({ then, typed: shown, itself: true, after: x.after, did: { answers: [], said: [], errors: [] } }); continue; }
      const { i, value: stands, there, ...more } = x, marks = what[i].typed.map(String), seen = (text) => marks.some((v) => v && text.includes(v));
      const field = what[i].fill?.length === 1 && stands !== undefined;
      /* what was put stands in its field; or something else came of it, as of a form that makes a new thing each time */
      const always = t.known[usualKey(then)]?.came, isSeen = x.s.came.some(seen);
      const stored = !puts(then) ? x.s.any : then.how === 'make' && marks.length ? isSeen || (x.s.any && !always?.some((l) => l.includes('*'))) : (field && stands === String(typed)) || (x.s.any && !x.undone);
      if (x.s.any) keepPut(r, then, what[i]);
      entry.thens.push({ then, typed: shown, stored, there, ...more, ...(x.undone && read ? { undoneB: read.undone } : {}) });
    }
    t.rounds.push(entry);
    r.last = (back && read ? read.state : got.last).controls;
    if (!got.last.there) { r.gone = true; r.last = []; }
    const rest = thens.filter((_, i) => !done.has(i) && what[i]);
    if (elsewhere.length) t.queue.push({ first, thens: elsewhere, second, fresh: true });
    if (rest.length && turns < 3) t.queue.unshift({ first, thens: rest, second, turns: rest.length < thens.length ? 0 : turns + 1, fresh });
  }

  /** Both press the same button at one moment. */
  async function moment(act, lead = 2600, again = false) {
    const r = recordFor(act);
    if (!r) { t.not.push({ first: act.key, says: `${wordsIn(act)}, both at one moment: no record is left for it` }); return; }
    const values = { [ann]: typedOf(act, t.base[ann].controls), [ben]: typedOf(act, t.base[ben].controls) }, at = Date.now() + lead, depth = t.known[usualKey(act)]?.depth ?? 1;
    const both = await Promise.all([ann, ben].map((name) => { const record = addressOf(name, r.asked); return ask(name, `${wordsIn(act, values[name])}, both at one moment`, { do: 'first', record, act: orderOf(act, { ...values[name], record }), moment: { at, depth }, shot: shot(`moment-${t.moments.length}-${name}`) }); }));
    if (both.some((x) => x.did.missing)) { (r.lacks ??= []).push(act.id); r.last ??= both[0].before.controls; if (!notFound(t, act)) t.together.unshift(act); return; }
    r.used = true;
    const apart = Math.abs(both[0].did.pressed - both[1].did.pressed), after = await ask(ben, 'loads it anew', { do: 'read', record: addressOf(ben, r.asked), from: both[1].before, shot: shot(`moment-${t.moments.length}`) });
    /* what stands on the page of the record was not said to anybody */
    for (const { did } of both) did.said = did.said.filter((w) => !after.state.lines.some((l) => l.text === w));
    r.last = after.state.controls;
    if (!after.state.there) { r.gone = true; r.last = []; }
    if (apart > 400 && !again && fits(9000)) return moment(act, lead * 2, true);
    t.moments.push({ act, record: r.asked, apart, s: after.s, did: { [ann]: both[0].did, [ben]: both[1].did }, ...(puts(act) && values[ann].typed.length ? { typed: { [ann]: values[ann].typed[0], [ben]: values[ben].typed[0] } } : {}), shot: shot(`moment-${t.moments.length}`) });
  }

  async function play() {
    if (!o.more) {
      Object.assign(t, { with: ben, where: o.on.join(', '), records: o.on.map((asked) => ({ asked })), n: 0, known: {}, rounds: [], moments: [], not: [], phase: 'look', took: 0 });
      await look();
      save();
    } else if (o.on) { t.records.push(...o.on.filter((asked) => !t.records.some((r) => r.asked === asked)).map((asked) => ({ asked }))); if (t.done) Object.assign(t, { done: false, phase: 'again', twice: [] }); }
    let longest = 6000;
    const timed = async (work, least) => { if (!fits(Math.max(least, longest))) return false; const from = Date.now(); await work(); longest = Math.max(longest * 0.8, Date.now() - from); save(); return true; };
    while (t.alone.length) if (!await timed(() => alone(t.alone.shift()), 3500)) return;
    while (t.phase === 'rounds' && t.queue.length) if (!await timed(() => round(t.queue.shift()), 6000)) return;
    if (t.phase === 'rounds') Object.assign(t, { phase: 'again', twice: [] });
    /* what would be hard is played once more; those that take the first change back one at a time, the others together */
    while (t.phase === 'again') {
      if (t.queue.length) { if (!await timed(() => round(t.queue.shift()), 12000)) return; continue; }
      const doubts = doubtful(t).filter((d) => !t.twice.includes(`${d.first.id} >> ${d.then.id}`));
      const lone = unsure(t).find((a) => !t.twice.includes(usualKey(a)));
      if (!doubts.length && lone) { if (!fits(4000)) return; t.twice.push(usualKey(lone)); await alone(lone, true); save(); continue; }
      if (!doubts.length) { t.phase = 'moment'; break; }
      const [d] = doubts;
      if (d.alone && !t.known[usualKey(d.then)] && !(t.lone ??= []).includes(d.then.id)) { if (!fits(3500)) return; t.lone.push(d.then.id); await alone(d.then, true); save(); if (t.known[usualKey(d.then)]) continue; }
      const same = doubts.filter((x) => x.first.id === d.first.id && !!x.alone === !!d.alone).slice(0, OLD);
      t.twice.push(...same.map((x) => `${x.first.id} >> ${x.then.id}`));
      if (!d.alone || t.known[usualKey(d.then)]) t.queue.push({ first: d.first, thens: same.map((x) => x.then), second: true });
    }
    if (t.phase === 'moment') {
      /* what makes something, or ends it: two at one moment would make it twice */
      t.together ??= togetherOf([...t.plan.map((r) => r.first), ...t.solo], t.known);
      while (t.together.length) if (!await timed(() => moment(t.together.shift()), 7000)) return;
    }
    t.done = true;
  }

  const close = async () => { await Promise.all([ann, ben].map((name) => ask(name, 'the pages beside are closed', { do: 'close', record: addressOf(name, t.records?.[0]?.asked ?? '/') }).catch(() => undefined))); };

  /** The table in words, the hard lines first. */
  function inWords(picture) {
    const judged = judge(t), keep = (list, letter) => list.map(({ pics: from, ...line }, i) => {
      const n = `${letter}${i + 1}`, shots = from.filter((p) => existsSync(p)).slice(0, 2).map((p, k) => { const name = `meet-${ann}-${t.number}-${n}${k ? 'b' : ''}.png`; copyFileSync(p, join(folder(run, 'shots'), name)); return `shots/${name}`; });
      return { ...line, n, picture: shots[0] ?? '' };
    });
    Object.assign(t, { tried: judged.tried, differs: keep(judged.differs, 'D'), look: keep(judged.look, 'L') });
    save();
    const still = t.alone.length + t.queue.reduce((n, q) => n + q.thens.length, 0) + (t.together?.length ?? 0), out = [`meet ${t.number} of ${ann}: ${file}`, `${ann} and ${ben} at ${t.where}: ${judged.tried.filter((x) => !x.moment).length} times an act on a page that was out of date, ${t.moments.length} times both at one moment, ${Math.round(t.took / 1000)} seconds${t.rounds.length || t.moments.length ? '. The records were really changed' : ''}`];
    if (t.list) out.push(`the list: ${t.pages['@list']}`); else out.push('no list was played: no page with a row of this record. Stand on it first, or say it: --list "/orders"');
    const cameOf = new Map(judged.tried.map((x, i) => [i, x.came]));
    let i = -1;
    const seen = new Map();
    for (const round of t.rounds) for (const x of round.thens) { const id = `${round.first.id} >> ${x.then.id}`; if (!seen.has(id)) seen.set(id, { first: round.first, x, came: cameOf.get(i += 1) }); else seen.get(id).twice = true; }
    let last = null;
    const rows = [...seen.values()].sort((a, b) => t.plan.findIndex((p) => p.first.id === a.first.id) - t.plan.findIndex((p) => p.first.id === b.first.id)), most = Math.max(25, 78 - t.differs.length * 3 - t.look.length * 2);
    for (const { first, x, came, twice } of rows.slice(0, most)) {
      if (first.id !== last) { out.push(`${ben}: ${wordsIn(first)}`); last = first.id; }
      out.push(`  ${ann}: ${wordsIn(x.then)}: ${came}${came.startsWith('told') && x.did.said[0] ? `, ${quoted(short(x.did.said[0], 70))}` : ''}${twice ? ' (played twice)' : ''}`);
    }
    if (rows.length > most) out.push(`  and ${rows.length - most} more in the file`);
    for (const m of t.moments) out.push(`both at one moment (${m.apart} ms apart): ${wordsIn(m.act)}: ${judged.tried.find((x) => x.moment && x.first === m.act.key).came.replace('at the same moment: ', '')}`);
    if (t.not.some((x) => !x.then)) out.push(`not played: ${[...new Set(t.not.filter((x) => !x.then).map((x) => x.says))].slice(0, 6).join('; ')}${t.not.length > 6 ? '; and more in the file' : ''}`);
    out.push('', ...linesInWords(t, { run }), ...[...told].slice(0, 4).map((x) => short(x, 200)));
    if (!t.done) out.push(`its time was over: ${still || 'some'} more to try. Go on: meet ${ann} --more ${t.number}`);
    else if (t.not.some((x) => /no record is left/.test(x.says))) out.push(`with more records of the check it goes further: meet ${ann} --more ${t.number} --on "/…, /…"`);
    return [...out, ...(picture ? [`picture: ${picture}`] : [lookFirst(ann)])];
  }
  return { play, save, close, told: inWords, started };
}
