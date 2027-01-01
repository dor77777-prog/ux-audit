// `learn <member> <name>`: one act of one role, done once by its words or by hand, and kept as a recipe: on which page, what is filled and what is pressed, by the names that
// `drive` knows controls by (play.mjs). It is proved on two new records before it is kept: a recipe that does not bring the same a second time is none.
import { join } from 'node:path';
import { todayOf } from '../clock/record.mjs';
import { alone } from '../lock.mjs';
import { shapeOf } from './controls.mjs';
import { whyNot } from './drive-plan.mjs';
import { player, putOf, wayOf } from './play.mjs';
import { readJson, writeJson } from './store.mjs';

const FIELDS = ['field', 'tick', 'choice'], quoted = (text) => `"${text}"`;
const plain = (text) => String(text ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/\s*[:*]+$/, '');
const short = (text, most = 90) => { const one = String(text ?? '').replace(/\s+/g, ' ').trim(); return one.length > most ? `${one.slice(0, most)}…` : one; };

/** What stands there, in a few words: first what shares a word with what was asked for, for a button at the foot of a long page is the one that is missed. */
export function there(words, said, most = 14) {
  const all = [...new Set(words.map((w) => short(w, 30)))], of = (text) => plain(text).split(/[^\p{L}\d]+/u).filter((w) => w.length > 2), asked = of(said), near = (w) => of(w).some((x) => asked.includes(x)), sorted = [...all.filter(near), ...all.filter((w) => !near(w))];
  return `${sorted.slice(0, most).map(quoted).join(', ')}${sorted.length > most ? ` and ${sorted.length - most} more` : ''}`;
}

/** The buttons of the window that stands there, or of the page where there is none. */
const opened = (look) => { const all = (look?.controls ?? []).filter((c) => ['act', 'send'].includes(c.kind) && c.words), its = all.filter((c) => c.win !== undefined); return (its.length ? its : all).map((c) => c.words); };

const fileOf = (run) => join(run, 'acts.json');
/** { acts: { name: { name, kind, after, amount, by: { role: recipe } } }, places }: `places` is what was learned on the way: of each role the page of the record, and where its rows lead. */
export const learnedIn = (run) => ({ acts: {}, places: {}, ...readJson(fileOf(run)) });
const keep = (run, change) => alone(run, () => { const now = learnedIn(run); change(now); writeJson(fileOf(run), now); });
export const keepPlaces = (run, { count = 0, own, ways, on, seen }) => keep(run, (now) => { now.places = { count: Math.max(count, now.places.count ?? 0), own, ways, on, seen }; });

/** What somebody did by hand, for `learn --by-hand`: which control, and of what was written only what `learn` needs to do it again. Never a secret. */
export function handed(acted = [], asked = {}) {
  if (['secret', 'pad'].includes(asked.kind)) return [];
  return acted.filter((a) => a.hit).map(({ hit, how, key, chosen, url }) => ({ at: url, kind: hit.kind, words: hit.words, how, ...(hit.many > 1 ? { row: true } : {}), ...(key ? { key } : {}), ...(chosen !== undefined ? { chosen } : how === 'type' ? { text: asked.text } : {}), ...(key === 'Enter' && hit.sends ? { sends: hit.sends.words } : {}) }));
}
const day = (text) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text) ?? /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(text); return m ? (m[1].length === 4 ? `${m[1]}-${m[2]}-${m[3]}` : `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`) : null; };
/** The same as somebody would have said it in words: { on, press, fill }. */
export function wordsOf(acts, kind, today) {
  const last = acts.at(-1), here = last ? shapeOf(last.at) : '', from = acts.findLastIndex((a) => shapeOf(a.at) !== here) + 1, mine = acts.slice(from), press = [], fill = new Map();
  for (const a of mine) {
    if (a.kind === 'link' || a.kind === 'view') continue;
    if (a.sends) press.push(a.sends);
    else if (!FIELDS.includes(a.kind)) press.push(a.words);
    else if (a.kind === 'tick') fill.set(a.words, 'yes');
    else if (a.chosen !== undefined) fill.set(a.words, a.chosen);
    /* a day is so many days from now, and a number is itself; a text is of the record, and gets one of its own the next time */
    else if (a.text && day(a.text)) { const n = Math.round((Date.parse(day(a.text)) - Date.parse(today)) / 86400000); fill.set(a.words, `${n < 0 ? '-' : '+'}${Math.abs(n)}`); } else if (a.text && /^\d+([.]\d+)?$/.test(a.text.trim()) && a.text.length < 7) fill.set(a.words, a.text.trim());
  }
  return { press, fill: [...fill].map(([name, v]) => `${name}=${v}`), ...(kind === 'make' || mine.some((a) => a.row) ? { on: last ? wayOf(last.at) : undefined } : {}) };
}

/** `tools` (hands.mjs): `held` (several members at once), `inside` (who is in this run: [{ member, role, origins, learning }]), `refuse`. */
export async function learn(o, run, { held, inside, refuse }) {
  const started = Date.now(), { acts, places: t } = learnedIn(run), me = inside().find((m) => m.member === o.member);
  if (o.forget) {
    if (!acts[o.name]?.by[me?.role]) refuse(`nothing to forget: ${o.member} taught no act ${o.name}`);
    keep(run, (now) => { const { by } = now.acts[o.name]; delete by[me.role]; if (!Object.keys(by).length) delete now.acts[o.name]; });
    return [`forgotten: ${o.name}, by ${me.role}`];
  }
  if (o.byHand) return held([o.member], (sides) => { sides[o.member].who.learning = { name: o.name, kind: o.kind, after: o.after, acts: [] }; return [`what ${o.member} does by hand from now on is the act ${o.name}: on a record of the check, from the page on which its button stands to the last press. Then: learn ${o.member} ${o.name} --done`]; });
  let asked = o;
  if (o.done) {
    const was = me?.learning;
    if (!was || was.name !== o.name) refuse(was ? `${o.member} is doing ${was.name} by hand, and not ${o.name}` : `nothing was begun by hand: learn ${o.member} ${o.name} --kind … --by-hand`);
    const words = wordsOf(was.acts, was.kind, todayOf(run, 0, me.origins));
    if (!words.press.length) refuse(was.acts.length ? `only what opens or leads on was pressed (${was.acts.map((a) => quoted(short(a.words, 30))).slice(0, 4).join(', ')}), and no button that carries something out. A choice that a menu saves when it closes cannot be taught: go on without it` : 'nothing was pressed since: do the act by hand first, and then --done');
    asked = { ...o, ...was, ...words };
  }
  const { name, kind, after = [], press } = asked, fill = new Map((asked.fill ?? []).map((f) => { const at = f.indexOf('='); return at > 0 ? [f.slice(0, at).trim(), f.slice(at + 1).trim()] : refuse(`--fill "${f}": the words of the field, "=", and what goes in`); }));
  const byWhom = (act) => { const one = acts[act] ?? refuse(`the act ${act} was not learned yet`), roles = Object.keys(one.by), by = roles.includes(me?.role) ? me.role : roles.find((r) => inside().some((m) => m.role === r)); return { recipe: one.by[by], role: by ?? refuse(`${act} is an act of ${roles.join(' or ')}, and nobody of them is in: open ${roles[0]}`) }; };
  const makes = Object.values(acts).filter((a) => a.kind === 'make');
  if (kind !== 'make' && !makes.length) refuse(`every act is learned on a new record, so the act that makes one comes first: learn ${o.member} <name> --kind make --on "/orders/new" --press "Save"`);
  const maker = kind === 'make' ? null : byWhom((makes.find((a) => a.by[me?.role]) ?? makes.find((a) => Object.keys(a.by).some((r) => inside().some((m) => m.role === r))) ?? makes[0]).name), before = kind === 'make' ? [] : after.map((x) => ({ act: x, ...byWhom(x) }));
  /* of two browsers of one person it is the one in which the act was taught: the other may stand in the middle of something */
  const ofRole = ({ role, recipe }) => { const all = inside().filter((m) => m.role === role); return (all.find((m) => m.member === recipe.taught) ?? all[0]).member; };
  const names = [...new Set([o.member, ...[maker, ...before].filter(Boolean).map((x) => (x.role === me?.role ? o.member : ofRole(x)))])];

  /* also where nothing is learned, the values that were used are used up: two records of one name would be taken for one. The page that was named goes with what was refused: every walk would look for its buttons there */
  const named = t.on;
  return held(names, async (sides) => { try { return await taught(sides); } catch (error) { t.on = named; throw error; } finally { keepPlaces(run, t); } });

  async function taught(sides) {
    let recipe;
    const waits = () => recipe?.presses.at(-1)?.waits, side = sides[o.member], { role } = side, p = player({ sides, run, t, refuse, on: kind !== 'make' && asked.on ? [asked.on] : [] }), why = (r) => (r.left ? `it is left alone here: ${r.left}` : r.missing ? (waits() ? 'its button stays closed, also after its form was filled' : 'its button does not stand there') : `it answered: ${r.refused?.status || ''} ${r.refused?.says || ''}`.trim());
    delete side.who.learning;
    const fresh = async () => {
      const { record, done } = await p.make(maker.recipe, maker.role);
      if (!record) refuse(`a new record could not be made by ${maker.recipe.name}: ${why(done)}`);
      for (const { act, recipe, role: by } of before) { const did = await p.act(recipe, by, record); if (!did.did) refuse(`${act} comes before it, and could not be done with a new record: ${why(did)}`); }
      return record;
    };

    let record = kind === 'make' ? null : await fresh(), on = asked.on && wayOf(p.addressOf(asked.on, role));
    const stood = record ? await p.look(record) : [];
    /* somebody stood on the page of one record, and that page was named: what is meant is the page of each */
    if (record && on && shapeOf(on) === t.own[role]) { on = undefined; t.on = named; }
    const row = kind !== 'make' && !!on, own = !on && (t.own[role] ?? refuse(`no page of the record was found for ${o.member}: neither ${record.landed ? wayOf(record.landed) : 'the page after it was made'} nor a list that they saw leads to one. Open the list that has it with them once, or name it: --on "/orders"`)), address = on ? p.addressOf(on, role) : p.pageFor({ on: own }, role, record);
    const unused = new Set(fill.keys());
    recipe = { name, on: own || shapeOf(on), ...(on ? { at: on } : {}), presses: [] };
    const words = record?.words, open = async () => { await side.go('the page of it', { do: 'home', address }); return (await side.go('what stands there', { do: 'stand', address, words })).look; };
    let look = await open();
    for (const [i, said] of press.entries()) {
      const buttons = look.controls.filter((c) => !FIELDS.includes(c.kind) && c.kind !== 'file' && c.words && (!row || i || c.mine)), was = (c) => recipe.presses.some((x) => x.key === c.key && x.nth === c.nth), left = [...buttons.filter((c) => !was(c)), ...buttons.filter(was)], found = left.find((c) => plain(c.words) === plain(said)) ?? left.find((c) => plain(c.words).includes(plain(said)));
      if (!found) refuse(`${quoted(said)} does not stand ${i ? `there after ${quoted(press[i - 1])}` : row ? `in the row of a new record at ${on}` : `on ${wayOf(address)}`}${kind === 'make' ? '' : after.length ? `, after ${after.join(', ')}` : ', on a new record'}. There is: ${there(buttons.filter((c) => ['act', 'send'].includes(c.kind)).map((c) => c.words), said) || 'no button at all'}${kind === 'make' || after.length ? '' : '. Where something has to be done with it first: --after "approve"'}`);
      /* a button that waits for something to be written opens when its form is filled */
      const stop = whyNot({ ...found, off: false }, { last: true });
      if (stop) refuse(`${quoted(found.words)} is left alone here: ${stop}. An act that does this is no act of a route`);
      const fields = look.controls.filter((c) => FIELDS.includes(c.kind) && !c.off && !c.secret && !c.folded), its = fields.filter((c) => c.win === found.win && (found.form === undefined ? found.win !== undefined : c.form === found.form)), put = [];
      for (const c of fields) {
        const key = [...fill.keys()].find((k) => plain(k) === plain(c.words)) ?? [...fill.keys()].find((k) => plain(c.words).startsWith(plain(k)) && !fields.some((x) => plain(x.words) === plain(k)));
        if (key === undefined && !its.includes(c)) continue;
        if (key !== undefined && its.length && !its.includes(c) && its.some((x) => plain(x.words) === plain(c.words))) continue;
        /* of several that exclude each other the one that was named, and no other */
        if (key !== undefined && c.group !== undefined && plain(c.words) !== plain(key)) continue;
        if (key !== undefined) unused.delete(key);
        const one = putOf(c, { ...(key === undefined ? {} : { asked: fill.get(key) }), act: kind, alone: its.length === 1, words });
        if (one) put.push(one);
      }
      if (found.off && !put.length) refuse(`${quoted(found.words)} cannot be pressed now, and it has no field that could be filled first. Where something has to be done before it: --after "approve"`);
      recipe.presses.push({ key: found.key, nth: found.nth, kind: found.kind, words: found.words, ...(row && !i ? { mine: true } : {}), ...(found.folded ? { folded: true } : {}), ...(found.menu ? { menu: found.menu } : {}), ...(found.off ? { waits: true } : {}), ...(put.length ? { put } : {}) });
      if (i < press.length - 1) { const step = await p.act({ ...recipe, on: recipe.on }, role, record); if (!step.look) refuse(`${quoted(found.words)} could not be pressed: ${why(step)}`); look = step.look; }
      else if (unused.size) refuse(`no field is called ${[...unused].map(quoted).join(', ')}. There is: ${there(fields.map((c) => c.words).filter(Boolean), [...unused].join(' ')) || 'no field'}`);
    }

    /* a box that only listens, an icon: the reading of a page does not know it as a button, and the walk would say of it that it is not there */
    if (kind !== 'make' && p.offered(recipe, role, stood) === false) recipe.presses[0].unseen = true;
    /* twice, on two records, and the same both times */
    const seen = [], failed = [], values = recipe.presses.some((x) => x.put?.length);
    /* a value may be taken by another record, and is tried once more with another one; a press alone has no such reason */
    for (let n = 0; n < (values ? 3 : 2) && seen.length < 2; n += 1) {
      let did;
      if (kind === 'make') { const made = await p.make({ ...recipe, writes: seen[0]?.writes }, role); did = made.done; if (made.record) { record = made.record; did.record = record; } } else { if (n || press.length > 1) record = await fresh(); did = await p.act({ ...recipe, writes: seen[0]?.writes }, role, record); }
      if (did.did) seen.push(did); else { failed.push(did); if (did.left || failed.length > 1) break; }
    }
    const [one, two] = seen, says = (r) => r.came.filter((x) => !r.put.some((v) => x.includes(v)) && !(r.mark && /\d{2}:\d{2}/.test(x)) && !/\d\s?ms$/.test(x)).slice(0, 3);
    if (!one) refuse(`${name} could not be done: ${why(failed[0])}. Nothing was kept${/^4/.test(failed[0].refused?.status) || !failed[0].refused?.status ? '. Where a field needs another value: --fill "Day=+2"' : ''}`);
    /* where making a record sends something, an act that sends nothing and leads nowhere has only opened something */
    if (maker?.recipe.writes?.length && !one.sent && !o.done) refuse(`${name} sends nothing, and the page stays where it is: ${quoted(press.at(-1))} only opened something. There is now: ${there(opened(one.look), press.at(-1)) || 'no button at all'}. What carries it out is one more --press. Nothing was kept`);
    if (!two) refuse(`${name} was done once, and the second time, on another record, it was not: ${why(failed[0])}. A recipe that does not bring the same twice is none, and nothing was kept`);
    if (one.writes.join() !== two.writes.join() || (!one.writes.length && says(one).join() !== says(two).join())) refuse(`${name} did not bring the same on two records: ${one.writes.join(', ') || says(one).join(', ')}, and then ${two.writes.join(', ') || says(two).join(', ')}. Nothing was kept`);
    const amount = kind === 'money' && recipe.presses.some((x) => x.put?.some((f) => f.as === 'number'));
    keep(run, (now) => {
      const act = now.acts[name] ??= { name, by: {} };
      Object.assign(act, { kind, ...(after.length ? { after } : {}), ...(amount ? { amount } : {}) });
      act.by[role] = { ...recipe, writes: one.writes, taught: o.member };
    });
    await side.home();
    const twin = Object.values(acts).find((a) => a.name !== name && a.kind === kind && one.writes.length && Object.values(a.by).some((r) => r.writes?.join() === one.writes.join() && plain(r.presses.at(-1).words) === plain(recipe.presses.at(-1).words)));
    const puts = recipe.presses.flatMap((x) => x.put ?? []), as = { given: (f) => quoted(f.v), other: () => 'another one', days: (f) => `${f.days} days from today`, number: (f) => f.v, time: () => 'an hour' };
    return [`learned: ${name} (${kind}), by ${role}, in ${Math.round((Date.now() - started) / 1000)} seconds: ${fileOf(run)}`, `on ${recipe.at ?? recipe.on}: press ${recipe.presses.map((x) => quoted(x.words)).join(', then ')}${row ? ', in its row' : ''}`,
      ...(puts.length ? [`with: ${puts.map((f) => `${short(f.words || f.name || 'a field with no name', 30)} (${as[f.as]?.(f) ?? 'its own each time'})`).join(', ')}`] : []), `the same on two records: ${one.writes.join(', ') || 'nothing is sent'}${says(two).length ? `, and then the page says ${says(two).map((x) => quoted(short(x, 50))).join(', ')}` : ''}`,
      ...(kind === 'make' ? [`found again by ${quoted(record.words)}${record.landed ? `, at ${wayOf(record.landed)}` : ''}`] : []), ...(twin ? [`the same as ${twin.name}: if it is one act, it has one name, whoever does it (learn ${o.member} ${name} --forget, and teach it as ${twin.name})`] : []), kind === 'make' ? 'next: each act that can be done with it, by whoever does it' : 'next: another act, or audit.mjs routes'];
  }
}
