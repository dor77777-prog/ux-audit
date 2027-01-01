// `probe` and `trace`: many acts of one kind with no look of a model, and a table of what came of them. What they do in the browser stands in form-page.mjs and
// record-page.mjs, and how it is judged in probe.mjs and trace.mjs. Everything is written into RUN/tables/ after each step, so that a command that was stopped is gone on with.
import { copyFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { todayOf } from '../clock/record.mjs';
import { canTry, digest, judge, kindOf, mayStandOnce, modeOf, moved, nameField, tagged, toTry, typedWith, whereSeen } from './probe.mjs';
import { folder, readJson, writeJson } from './store.mjs';
import { left } from './tool.mjs';
import { holdPlaces, movedSince, said } from './trace.mjs';

export const fileOf = (run, command, member, n) => join(folder(run, 'tables'), `${command}-${member}-${n}.json`);
/** The table of this command: a new one, or the one that is gone on with. */
export function tableOf(o, who, refuse, number = o.more) {
  if (number) return readJson(fileOf(who.run, o.command, who.member, number)) ?? refuse(`there is no table ${number}: RUN/tables/${o.command}-${who.member}-${number}.json`);
  const there = readdirSync(folder(who.run, 'tables')).map((f) => new RegExp(`^${o.command}-${who.member}-(\\d+)\\.json$`).exec(f)?.[1]).filter(Boolean).map(Number);
  return { command: o.command, member: who.member, where: '', at: new Date().toISOString(), steps: 0, differs: [], look: [], number: Math.max(0, ...there) + 1 };
}
/** The address as it is said in a table: without the place itself. */
export const wayOf = (url) => { try { const at = new URL(url); return `${at.pathname}${at.search}${at.hash}`; } catch { return String(url); } };
export const quoted = (text) => `"${text}"`;
export const short = (text, most = 90) => { const one = String(text ?? '').replace(/\s+/g, ' ').trim(); return one.length > most ? `${one.slice(0, most)}…` : one; };

/** One form, one other value at a time. `tools`: what hands.mjs gives: `perform`, `keep` (the record), `refuse`, and the folder of this browser. */
export async function probe(o, who, { perform, keep, refuse, work }) {
  const t = tableOf(o, who, refuse), started = Date.now(), until = started + (o.seconds ?? 45) * 1000, file = fileOf(who.run, 'probe', who.member, t.number), told = new Set();
  const save = () => { t.steps = t.tries?.length ?? 0; writeJson(file, t); };
  const pics = folder(work, 'pics'), pic = (i, side) => join(pics, `probe-${t.number}-${i}${side}.png`);
  const go = async (what, order) => {
    const result = await perform(who, { kind: 'form', id: `${t.number}`, send: t.send, at: t.place, address: t.address, open: t.open, openAt: t.openAt, count: t.count, ...order });
    if (result.dialog) { who.dialog = result.dialog; refuse(`a window of the system opened and holds the page: ${quoted(result.dialog.message)}. Answer it (answer ${who.member} ok|cancel), and ${existsSync(file) ? `go on: probe ${who.member} --more ${t.number}` : 'say it again'}`); }
    for (const line of keep(result, { what })) told.add(line);
    if (result.form.openAt !== undefined) t.openAt ??= result.form.openAt;
    return result.form;
  };
  const withKinds = (fields) => fields.map((f) => ({ ...f, kind: kindOf(f) }));
  const valuesOf = (fields) => Object.fromEntries(fields.filter((f) => !f.off && !['secret', 'file'].includes(f.kind)).map((f) => [f.key, f.value]));
  const words = (seen) => seen.said.map((s) => s.text).slice(0, 3).join(' / ');

  /** How one form is filled in step k: as it was, and for a form that makes records with a name of its own. */
  const fillOf = (k) => {
    const values = valuesOf(t.fields);
    if (t.mode !== 'makes') return { values, marks: [], mark: '' };
    const tag = tagged(t.fields, t.number, k);
    for (const key of t.once ?? []) if (!(key in tag.values)) tag.values[key] = moved(t.fields.find((f) => f.key === key), k, tag.mark);
    return { values: { ...values, ...tag.values }, marks: tag.marks, mark: tag.mark, named: tag.named, unsure: tag.unsure, own: tag.values };
  };
  /** The page was opened anew: the person's form is filled again as well as can be, so that nobody has to begin from nothing. */
  const asBefore = () => go('filled again', { do: 'fill', fill: valuesOf(t.fields) }).catch(() => undefined);
  const back = async (why) => { await asBefore(); refuse(why); };
  const missing = (raw) => {
    const { opened } = raw;
    if (opened?.missing) refuse(opened.places > 1 ? `${quoted(t.open.split(' > ').at(-1))} stands in ${opened.places} places: say also the words of its row, --open "Dana Example > ${t.open.split(' > ').at(-1)}"` : `${quoted(t.open)} is not on the page at ${t.address} once it is loaded anew: --open says what to press there to have the form`);
    if (opened?.gone) refuse(`the form with "${t.send}" does not stand at ${t.address} once it is loaded anew${t.open ? '' : '. Does it stand in a window over the page? Then say what opens it: --open "New customer"'}`);
  };
  /** Why the form as it stands did not go through, or null where it did. */
  const notThrough = (raw, seen) => {
    const asked = seen.asked?.find((a) => a.kind !== 'alert');
    if (asked) return `it asks ${quoted(asked.text)} before it sends, and nothing is pressed here but "${t.send}"`;
    if (seen.bubble !== undefined) return `the browser stopped it: ${quoted(seen.bubble)}`;
    if (seen.dead) return `"${t.send}" cannot be pressed`;
    const bad = seen.answers.find((a) => a.status >= 400);
    if (bad) return `the server answered ${bad.status}${words(seen) ? `, and it says ${quoted(short(words(seen)))}` : ''}`;
    if (t.mode === 'makes' && !seen.made && raw.form && Object.entries(raw.sent).some(([k, v]) => v && raw.after?.[k] === v && nameField(t.fields)?.key === k)) return `the form still stands there filled${words(seen) ? `, and it says ${quoted(short(words(seen)))}` : ''}`;
    return null;
  };

  if (!o.more) {
    Object.assign(t, { send: o.send, ...(o.open ? { open: o.open } : {}), took: 0 });
    const { form, address, places } = await go('the form as it stands', { do: 'see', open: o.open });
    if (form.several) refuse(`"${o.send}" stands in ${form.several} forms: press into a field of the one that you mean, and say it again`);
    if (!form.fields) refuse(`there is no form with a button "${o.send}" on this page`);
    if (form.dead) refuse(`"${o.send}" cannot be pressed as the form stands: fill it so that it would go through, and say it again`);
    const last = o.open?.split(' > ').at(-1);
    if (places > 1 && last === o.open) refuse(`"${last}" stands in ${places} places: say also the words of its row, --open "Dana Example > ${last}"`);
    Object.assign(t, { where: wayOf(address), address, place: form.at, fields: withKinds(form.fields), count: form.fields.length });
    const plan = (() => { try { return toTry(t.fields, { most: o.most ?? 40, only: o.fields }); } catch (error) { return refuse(error.message); } })();
    if (!plan.length) refuse('there is no field here that another value can be put in');
    const raw = await go('opened anew', { do: 'open' });
    missing(raw);
    t.count = Math.min(t.count, raw.opened.fields.length);
    t.fresh = valuesOf(withKinds(raw.opened.fields));
    t.mode = modeOf(withKinds(raw.opened.fields), t.fields);
    t.plan = plan;
    t.tries = [];
    /* the form as it was goes through first: everything after it is held against that */
    const first = async (k) => { const f = fillOf(k), got = await go('sent as it was', { do: 'step', fill: f.values, marks: f.marks.slice(0, 1), follow: true, shot: pic(`first${k}`, 'a'), checked: pic(`first${k}`, 'b'), ...(t.mode === 'changes' ? { check: true, back: {} } : {}) }); if (k > 1 && !got.opened?.fields) return null; missing(got); return { got, seen: digest(got, { fields: t.fields, mode: t.mode, marks: f.marks.slice(0, 1) }) }; };
    const one = await first(1), no = notThrough(one.got, one.seen);
    if (no) await back(`the form as it stands did not go through when it was filled anew and sent: ${no}. Nothing was tried. Fill it so that it goes through; what is chosen from a list of the page's own, or a file, cannot be filled again here`);
    t.base = one.seen;
    if (t.mode === 'makes') {
      t.made = 1;
      /* and once more: a second one alike may be refused because of the first, and then a refusal says nothing of a value */
      let two = await first(2);
      if (!two) {
        /* it went through, and what it needs is used up: a basket that is empty now. What is surely refused comes first, so that as much as can be is tried before it has to be made ready again */
        Object.assign(t, { single: true, gone: true });
        const no = (step) => /^(nothing|only spaces|letters|no @ in it|a digit|below zero|zero|an? (end|beginning) )/.test(step.name);
        t.plan = [...t.plan.filter(no), ...t.plan.filter((step) => !no(step))];
        two = one;
      } else for (const field of notThrough(two.got, two.seen) ? mayStandOnce(t.fields, two.seen.said) : []) {
        t.once = [...t.once ?? [], field.key];
        two = await first(2);
        if (!notThrough(two.got, two.seen)) break;
      }
      if (notThrough(two.got, two.seen)) { t.twice = two.seen.said.map((s) => s.text); delete t.once; } else if (!t.single) t.made = 2;
      t.where = whereSeen(t.fields, one.got, t.twice || t.single ? null : two.got);
    }
    save();
  }

  let longest = 2500;
  if (o.more) delete t.gone;
  while (t.tries.length < t.plan.length && !t.gone) {
    if (Date.now() + longest * 1.6 + 4000 > until || left() < longest * 1.6 + 4000) break;
    const from = Date.now(), i = t.tries.length, step = t.plan[i], f = fillOf(i + 3), typed = f.named === step.key ? typedWith(t.fields, step, f.mark) : step.typed;
    /* the mark of the field that is tried is in what is typed, or nowhere */
    const marks = f.marks.filter((m) => (step.key === f.named ? m !== f.mark || typed.includes(m) : m !== f.own?.[step.key])).slice(0, 1), sure = !f.unsure?.includes(marks[0]);
    if (t.mode === 'changes') { t.open_change = `${step.key}: ${step.name}`; save(); }
    const raw = await go(`${step.key}: ${step.name}`, {
      do: 'step', fill: f.values, put: { key: step.key, typed }, known: t.tries.filter((s) => s.key === step.key && s.held !== undefined).map((s) => s.held).concat(t.mode === 'changes' ? [t.fields.find((x) => x.key === step.key).value] : []),
      shot: pic(i, 'a'), checked: pic(i, 'b'), alsoRows: [typed.trim().slice(0, 60)].filter(Boolean),
      ...(t.mode === 'changes' ? { check: true, back: f.values } : { marks, follow: ['fields', 'line'].includes(t.where[step.key]?.in) }),
    });
    const base = { key: step.key, name: step.name, typed, i };
    if (raw.opened && !raw.opened.fields) {
      /* a form that is gone stays gone: the same step is tried again once it is there */
      if (t.single || t.tries.at(-1)?.unopened) t.gone = true;
      else t.tries.push({ ...base, unopened: true, not: 'the form could not be opened' });
    }
    else if (raw.lacks) t.tries.push({ ...base, not: 'the field was not there any more' });
    else if (raw.known) t.tries.push({ ...base, held: raw.held, not: `the field holds ${raw.held === '' ? 'nothing' : quoted(short(raw.held, 40))} then, which was tried already` });
    else {
      const seen = digest(raw, { key: step.key, fields: t.fields, mode: t.mode, marks, where: sure ? t.where : {}, base: t.base });
      if (seen.made) t.made += 1;
      t.tries.push({ ...base, ...seen, ...(f.mark && seen.made ? { mark: marks[0] } : {}), shot: pic(i, 'a'), checked: pic(i, 'b') });
    }
    delete t.open_change;
    longest = Math.max(longest, Date.now() - from);
    save();
  }
  const over = t.tries.length >= t.plan.length;
  if (over && t.mode === 'changes' && t.asItWas === undefined) {
    const differ = (fields) => withKinds(fields).filter((f) => f.key in t.fresh && !f.off && f.value !== t.fresh[f.key]).map((f) => f.key);
    let last = await go('what stands there at the end', { do: 'open' });
    if (last.opened.fields && differ(last.opened.fields).length) last = { opened: (await go('the first values, put back', { do: 'step', fill: t.fresh, check: true, back: {} })).again };
    t.asItWas = last.opened?.fields ? differ(last.opened.fields) : ['the form could not be opened'];
  }
  if (t.mode === 'makes') await asBefore();
  t.took += Date.now() - started;
  const judged = judge({ mode: t.mode, base: t.base, fields: t.fields, steps: t.tries.filter((s) => !s.not), twice: t.twice, once: t.once, how: { address: t.address, open: t.open, send: t.send }, today: todayOf(who.run, 0, who.origins) });
  /* the pictures of what is told go into the run, under the number of their step */
  const taken = ({ shot, ...line }) => {
    /* where what was made stood on the screen as soon as it was sent, there is no second picture */
    const from = [shot, shot?.replace(/b\.png$/, 'a.png')].find((x) => x && existsSync(x));
    if (!from) return { ...line, picture: '' };
    const name = `probe-${who.member}-${t.number}-${/(\w+)\.png$/.exec(from)[1]}.png`;
    copyFileSync(from, join(folder(who.run, 'shots'), name));
    return { ...line, picture: `shots/${name}` };
  };
  const rows = t.tries.map((s) => (s.not ? { key: s.key, name: s.name, typed: s.typed, held: s.held ?? '', came: 'not sent', why: s.not } : judged.rows.shift()));
  Object.assign(t, { rows, unseen: judged.unseen, differs: judged.differs.map(taken), look: judged.look.map(taken), done: over });
  save();
  return inWords(t, who, [...told]);
}

function inWords(t, who, told) {
  const { base } = t, tried = new Set(t.rows.map((r) => r.key)).size, out = [];
  const secret = t.fields.filter((f) => !canTry(f)).map((f) => f.key);
  out.push(`probe ${t.number} of ${who.member}: RUN/tables/probe-${who.member}-${t.number}.json`);
  out.push(`"${t.send}" at ${t.address}, a form that ${t.mode === 'makes' ? 'makes a record' : t.unseen ? 'stands as at first whatever is sent' : 'changes a record'}. ${t.rows.length} of ${t.plan.length} values in ${tried} fields, ${Math.round(t.took / 1000)} seconds`);
  out.push(`as it was it went through: ${base.answers.filter((a) => a.method !== 'GET').map((a) => `${a.method} ${a.path} ${a.status}`).join(', ') || 'nothing was sent to the server'}, then ${base.landed}${base.said.length ? `, "${short(base.said[0].text, 60)}"` : ''}`);
  if (t.once) out.push(`a second one alike is refused, so each has its own ${t.once.join(', ')}`);
  if (t.twice) out.push(`a second one alike is refused ("${short(t.twice.join(' / '), 80)}"): where these words came back, nothing is known of the value`);
  if (secret.length) out.push(`not tried: ${secret.join(', ')}`);
  /* they were tried one of each field at a time, so that a time that is over leaves no field out; they are read field by field */
  const rows = t.fields.flatMap((f) => t.rows.filter((r) => r.key === f.key));
  let last = null;
  /* the whole stays under 120 lines: what is told of the lines below comes first */
  const most = Math.max(30, 104 - Math.min(10, t.differs.length) * 3 - Math.min(8, t.look.length) * 2 - tried);
  for (const r of rows.slice(0, most)) {
    if (r.key !== last) { const f = t.fields.find((x) => x.key === r.key); out.push(`${r.key}${f.required ? ', required' : ''}, ${f.kind}, "${short(f.value, 40)}"`); last = r.key; }
    out.push(`  ${r.name}: ${r.came}${r.why ? ` (${short(r.why)})` : ''}${r.came === 'taken' && r.stands !== undefined && r.stands !== r.held ? `, "${short(r.stands, 40)}" stands there` : ''}${r.record ? ` [${r.record}]` : ''}`);
  }
  if (rows.length > most) out.push(`  and ${rows.length - most} more in the file`);
  return finish(t, out, told, who);
}
/* the picture that the member had before is not what stands there any more */
export const lookFirst = (member) => `the page was opened anew since the last picture. Before the next act: look ${member}`;
/** The lines that differ and those that are only worth a look, as they are printed. */
export function linesInWords(t, who) {
  const line = (l, whole) => [`${l.n} ${l.says}`, ...(whole ? [`   steps: ${short(l.steps.join(' -> '), 420)}`] : []), ...(l.picture ? [`   picture: ${join(who.run, l.picture)}`] : [])];
  const out = [t.differs.length ? 'It differs. Try each once by hand:' : 'Nothing differs.', ...t.differs.slice(0, 10).flatMap((l) => line(l, true))], weak = t.look.slice(0, 8);
  if (t.differs.length > 10) out.push(`and ${t.differs.length - 10} more in the file`);
  if (weak.length) out.push('Worth a look, and maybe nothing:', ...weak.flatMap((l) => line(l, false)));
  if (t.look.length > weak.length) out.push(`and ${t.look.length - weak.length} more in the file`);
  return out;
}
function finish(t, out, told, who) {
  out.push('', ...linesInWords(t, who));
  if (t.mode === 'makes') out.push(`${t.made} ${t.made === 1 ? 'record was' : 'records were'} made, each with a mark of its own in its name, mail or phone: they stand in brackets above`);
  else if (t.asItWas) out.push(t.asItWas.length ? `THE RECORD DOES NOT STAND AS IT WAS: ${t.asItWas.join(', ')}. Put it back by hand` : t.unseen ? 'what was sent went somewhere else: it is not taken back' : 'the record stands as it was');
  out.push(...told.slice(0, 4).map((x) => short(x, 200)));
  if (t.gone) out.push(`the form does not stand there any more after it went through: what it needs was used up, as a basket that is empty then. ${t.plan.length - t.rows.length} more to try. Make it ready again, and go on: probe ${who.member} --more ${t.number}`);
  else if (!t.done) out.push(`its time was over: ${t.plan.length - t.rows.length} more to try. Go on: probe ${who.member} --more ${t.number}`);
  return [...out, lookFirst(who.member)];
}

/** One record at every address, as every member that was named: what it shows of it. `again`: the same as in an earlier table, and only what is different since. */
export async function trace(o, run, { as, away, refuse }) {
  const who = { run, member: o.member }, t = tableOf(o, who, refuse), file = fileOf(run, 'trace', o.member, t.number), until = Date.now() + (o.seconds ?? 45) * 1000, told = new Set();
  if (!o.more) {
    const old = o.again ? tableOf(o, who, refuse, o.again) : null;
    Object.assign(t, old ? { words: old.words, on: old.on, as: old.as, again: o.again } : { words: o.words.trim(), on: o.on, as: [...new Set([o.member, ...o.as ?? []])] }, { places: [], took: 0 });
    t.where = t.on.join(', ');
  }
  const save = () => { t.steps = t.places.length; writeJson(file, t); }, started = Date.now(), quick = { longest: 3000 };
  const wanted = t.as.flatMap((member) => t.on.map((asked) => ({ member, asked }))), isDone = ({ member, asked }) => t.places.some((p) => p.member === member && p.asked === asked);
  for (const member of t.as) {
    const mine = wanted.filter((w) => w.member === member && !isDone(w));
    if (!mine.length) continue;
    const gone = away(member);
    if (gone) { for (const w of mine) t.places.push({ ...w, i: t.places.length, not: gone, rows: [], numbers: [] }); continue; }
    if (Date.now() + quick.longest > until) break;
    await as(member, async (one, { real, work, perform, keep }) => {
      const no = (why, list) => { for (const w of list) t.places.push({ ...w, i: t.places.length, not: why, rows: [], numbers: [] }); };
      if (one.dialog) return no(`has a window of the system open: answer ${member} ok|cancel`, mine);
      const base = new URL(one.asked.address), pics = folder(work, 'pics');
      let stood = null;
      for (const [n, w] of mine.entries()) {
        if (n && (Date.now() + quick.longest * 1.3 + 2000 > until || left() < quick.longest * 1.3 + 2000)) break;
        let to;
        try { to = new URL(w.asked, base.origin); } catch { refuse(`not an address: ${w.asked}`); }
        if (!one.origins.includes(to.origin)) refuse(`${w.asked} is not an address of ${member}: an address begins with "/", or with ${one.origins.join(' or ')}`);
        const from = Date.now(), i = t.places.length, shot = join(pics, `trace-${t.number}-${i}.png`);
        const result = await perform(one, { kind: 'record', address: to.href, words: t.words, shot });
        if (result.dialog) { one.dialog = result.dialog; no(`met a window of the system: ${quoted(result.dialog.message)}`, mine.slice(n)); break; }
        for (const line of keep(result, { what: w.asked })) told.add(line);
        const { landed, status, first, ...seen } = result.record;
        stood ??= result.record.stood;
        const place = { ...w, i, ...seen, landed: wayOf(landed), status, ...(status >= 500 || status === 0 ? { broke: true } : {}), ...(status >= 400 && first ? { first } : {}) };
        /* whoever is asked to sign in under the same address was led there too */
        t.places.push(place);
        const to2 = join(folder(run, 'shots'), `trace-${o.member}-${t.number}-${i}.png`);
        if (existsSync(shot)) { copyFileSync(shot, to2); place.picture = `shots/trace-${o.member}-${t.number}-${i}.png`; }
        quick.longest = Math.max(quick.longest, Date.now() - from);
        save();
      }
      if (real || one.expelled) told.add(`${member} stands now at the last address that was opened`);
      return undefined;
    });
  }
  t.done = wanted.every(isDone);
  t.took += Date.now() - started;
  const old = t.again ? tableOf(o, who, refuse, t.again) : null, before = old?.places ?? null, held = holdPlaces(t.places), since = before ? movedSince(before, t.places) : null;
  /* one and the same thing is one line; and what the table before said already is not said again, but named */
  const same = (a, b) => [...a.between ?? [a.place]].sort().join() === [...b.between ?? [b.place]].sort().join();
  const known = new Map([...old?.differs ?? [], ...old?.look ?? []].map((l) => [l.says, l.n])), stands = [];
  const lines = (kind) => [...since?.[kind] ?? [], ...held[kind].filter((l) => !since?.differs.some((s) => same(s, l)))].filter((l) => { if (known.has(l.says)) stands.push(known.get(l.says)); return !known.has(l.says); });
  const pictured = (list, letter) => list.map(({ place, between, ...line }, i) => ({ ...line, n: `${letter}${i + 1}`, picture: t.places.find((p) => p.i === place)?.picture ?? '' }));
  Object.assign(t, { differs: pictured(lines('differs'), 'D'), look: pictured(lines('look'), 'L'), ...(since ? { since: since.told, stands: stands.map((n) => `trace-${o.member}-${t.again}:${n}`) } : {}) });
  for (const p of t.places) delete p.stood;
  save();
  const out = [`trace ${t.number} of ${o.member}: RUN/tables/trace-${o.member}-${t.number}.json`, `"${t.words}" at ${t.places.length} of ${wanted.length} addresses${t.as.length > 1 ? `, as ${t.as.join(', ')}` : ''}, ${Math.round(t.took / 1000)} seconds. Nothing was pressed`];
  if (since) {
    out.push('', since.told.length ? `different since trace ${t.again}:` : `nothing is different since trace ${t.again}`, ...since.told.slice(0, 50).map((x) => `  ${short(x, 240)}`));
    if (since.stood.length) out.push(`as it was: ${since.stood.slice(0, 12).join('; ')}`);
    if (stands.length) out.push(`stands as it was said in trace ${t.again}: ${stands.join(', ')}`);
    if (since.numbers.length) out.push(`numbers that did not move: ${since.numbers.slice(0, 16).join('; ')}`);
  } else out.push('', ...said(t.places).slice(0, 84).map((x) => (x.length > 560 ? `${x.slice(0, 560)}…` : x)));
  out.push('', ...linesInWords(t, who), ...[...told].slice(0, 4).map((x) => short(x, 200)));
  if (!t.done) out.push(`its time was over: ${wanted.length - t.places.length} more to open. Go on: trace ${o.member} --more ${t.number}`);
  return [...out, lookFirst(o.member)];
}
