// What is compared between two versions of a product, and what is told of it. Sets of facts alone: no browser, no file.
// A fact of the version before is one that came in both of its walks. A fact of the version now is told only when it came in both of its own and never before.

const MONTH = '(?:ינואר|פברואר|מרץ|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?';
const SPAN = '(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?|mins?|secs?|hrs?)', SPAN_HE = '(?:שני(?:ה|ות)|דק(?:ה|ות)|שע(?:ה|ות|תיים)|י(?:ום|מים|ומיים)|שבוע(?:ות|יים)?|חוד(?:ש|שים|שיים)|שנ(?:ה|ים|תיים))';
/* What the clock or a draw puts into a line. The two walks of one version take out the rest. */
const CHANCE = [
  [/https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?/g, ''],
  [/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '*'], [/\b(?=[0-9a-f]*\d)[0-9a-f]{16,}\b/gi, '*'], [/\b1[5-9]\d{8}(?:\d{3})?\b/g, '*'],
  [/\b\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z?)?/g, '#date'], [/\b\d{1,2}([./-])\d{1,2}\1\d{2,4}\b/g, '#date'],
  [new RegExp(`\\b\\d{1,2}\\s+ב?${MONTH}(?:,?\\s*\\d{4})?`, 'g'), '#date'], [new RegExp(`${MONTH}\\s+\\d{1,2}(?:,?\\s*\\d{4})?\\b`, 'g'), '#date'],
  [/\b\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?/gi, '#time'],
  [new RegExp(`\\b(?:\\d+|an?|one)\\s+${SPAN}\\s+ago|\\bin\\s+(?:\\d+|an?)\\s+${SPAN}|\\bjust now\\b`, 'gi'), '#ago'], [new RegExp(`(?:לפני|בעוד)\\s+(?:כ-?)?(?:\\d+\\s+)?${SPAN_HE}(?:\\s+אחת)?|(?:ממש )?עכשיו`, 'g'), '#ago'],
];
const chance = (text) => CHANCE.reduce((out, [way, by]) => out.replace(way, by), text);
export const plain = (line) => chance(String(line).replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ')).trim();

/** An address without where the copy stands and without what was drawn for one record. */
export const placeKey = (url) => { const at = /^[a-z]+:\/\/[^/?#]*(.*)$/i.exec(url)?.[1] ?? url; return plain(at || '/'); };

/** What the page said behind the scenes, when it is a fault: how long something took is the computer's matter. */
export function errorOf(said) {
  const text = String(said).replace(/^after something was held by the check: /, '');
  if (!/^(\d{3} |failed: |console: |page error: )/.test(text)) return null;
  const [, head, rest] = /^(\d{3} |failed: |console: |page error: )([^]*)$/.exec(text);
  return `${head}${plain(rest).replace(/:\d+:\d+\)?/g, '').replace(/\/\d+(?=[/?#\s]|$)/g, '/#')}`.slice(0, 200).trim();
}

const both = (a, b) => { const other = new Set(b); return [...new Set(a)].filter((x) => other.has(x)); };
const without = (a, ...lists) => { const gone = new Set(lists.flat()); return [...new Set(a)].filter((x) => !gone.has(x)); };
/** How much of the one stands in the other. */
const shared = (a, b) => (a.length ? both(a, b).length / new Set(a).size : 1);

const reach = (walk, way) => (walk.stopped ? walk.stopped.step : way.steps.length);

/** A way as it is kept: its steps, how far it goes in the version before, and its two walks there. */
export function keptOf(way, walks) {
  const until = Math.min(...walks.map((w) => reach(w, way))), short = walks.find((w) => reach(w, way) === until);
  return { ...way, until, ...(short.stopped ? { why: short.stopped } : {}), walks };
}

const digits = (text) => text.replace(/(\d)[,\u00a0](?=\d{3}(?!\d))/g, '$1');
const CHARACTER = /[\p{L}\p{N}]/u;
/** Does the line hold this value as a whole, and not inside a longer number or word? */
function holds(line, value) {
  const [text, wanted] = [digits(line), digits(value)];
  for (let at = text.indexOf(wanted); at !== -1; at = text.indexOf(wanted, at + 1)) if (!CHARACTER.test(text[at - 1] ?? '') && !CHARACTER.test(text[at + wanted.length] ?? '')) return true;
  return false;
}
const WRITE = /^[A-Z]+ /;
/**
 * What goes out: what the product stores, and what it tells whoever counts its visitors. By name and by how many times, over the whole way, because a count may leave a moment after the act.
 * In a way that was cut short only what had a whole step more to go out is missed. What two walks of one version send at other steps goes by the clock, and is no fact.
 */
function countsOf(kept, [a1, a2], [b1, b2], until) {
  const whole = until === kept.until, rows = [];
  const all = (walk, to, late) => [...walk.steps.slice(0, to), ...(late ? [{ calls: walk.late ?? [] }] : [])].flatMap((s, step) => (s.calls ?? []).map((name) => ({ name, step })));
  /* A call that the product refused is not missed when it does not go out any more: that is the mend, and it is told as one. */
  const refused = (walk, name) => walk.steps.slice(0, until).filter((s) => (s.errors ?? []).some((e) => e.replace(/^\d{3} /, '') === name)).length;
  const compare = (was, is, about) => {
    const names = (list) => new Set(list.map((c) => c.name)), at = (list, name) => list.filter((c) => c.name === name).map((c) => c.step);
    // each stands where it stood, and what is more stands at the same step or at the one after it
    const fits = (now, then) => (now.length > then.length ? then.every((s) => now.includes(s)) : true) && now.every((s) => then.includes(s) || (now.length > then.length && then.includes(s - 1)));
    const came = [...names(is[0])].filter((n) => !names(was[0]).has(n) && !names(was[1]).has(n));
    for (const name of names(was[0])) {
      const [w1, w2, i1, i2] = [at(was[0], name), at(was[1], name), at(is[0], name), at(is[1], name)], others = came.filter((n) => WRITE.test(n) === WRITE.test(name));
      if (w1.length !== w2.length || i1.length !== i2.length || w1.length === i1.length || rows.some((r) => r.name === name)) continue;
      if (!fits(w1, w2) || !fits(i1, w1) || !fits(i2, w1)) continue;
      if (i1.length < w1.length && w1.length - i1.length <= refused(a1, name) - refused(b1, name)) continue;
      // the same save under another address is no matter of the owner: whether it saves is seen by what stays
      if (i1.length ? !whole : WRITE.test(name) && others.length) continue;
      rows.push({ ...about(w1[0]), kind: i1.length === 0 ? 'silent' : i1.length > w1.length ? 'more' : 'fewer', name, was: w1.length, now: i1.length, other: i1.length ? [] : others });
    }
  };
  compare([a1, a2].map((w) => all(w, whole ? until : until - 1, whole)), [b1, b2].map((w) => all(w, until, true)), (step) => ({ step: Math.min(step, until - 1), at: a1.steps[Math.min(step, until - 1)].at }));
  if (whole) for (const at of Object.keys(a1.again ?? {})) {
    const calls = [a1, a2, b1, b2].map((w) => w.again?.[at]?.calls?.map((name) => ({ name, step: 0 })));
    if (calls.every(Boolean)) compare(calls.slice(0, 2), calls.slice(2), () => ({ step: until - 1, at }));
  }
  return rows;
}

const typedOf = (way) => [...new Set(way.steps.slice(0, way.until).flatMap((s) => [s.text, s.what]).filter((v) => typeof v === 'string').map(plain).filter((v) => v.length >= 3 && !v.startsWith('#')))];
/** Where a value that was typed stands when everything is opened again, and did not stand at first. */
const staysAt = (walk, value) => Object.keys(walk.again ?? {}).find((at) => walk.again[at].lines.some((l) => holds(l, value)) && !walk.again[at].first.some((l) => holds(l, value)));

/* One look at a whole picture: small squares, each as dark as it is. A date that moved lights a few of them. */
const SAME_LOOK = 0.001;
export function sameLook(a, b) {
  const [one, two] = [a, b].map((text) => Buffer.from(text, 'base64'));
  return one.length === two.length && [...one].filter((v, i) => Math.abs(v - two[i]) > 16).length <= one.length * SAME_LOOK;
}

const linesAt = (walk, i) => walk.steps[i]?.lines ?? [], passedAt = (walk, i) => walk.steps[i]?.passed ?? [];
/** Is it a message that goes away by itself, which the others had too? Then the hour of the look decided who saw it. It was there for a moment about that step, or it stood there one step before and goes one step later here. */
function passes(line, i, own, others) {
  if (others.some((w) => [i - 1, i, i + 1].some((j) => passedAt(w, j).includes(line)))) return true;
  const next = (w) => (w.steps[i + 1] ?? w.end)?.lines;
  return others.some((w) => linesAt(w, i - 1).includes(line)) && own.every((w) => next(w) && !next(w).includes(line));
}

/** One way: what differs between its two walks before and its walks now. With one walk now it says what has to be walked again. */
function compareWay(kept, walks, fresh) {
  const [a1, a2] = kept.walks, b1 = walks[0], b2 = walks[1] ?? walks[0], out = { stops: [], faults: [], mended: [], already: [], words: [], counts: [], moved: [], unsure: [] };
  const about = (step, more) => ({ way: kept.id, step, ...(kept.steps[step]?.job ? { job: kept.steps[step].job } : {}), ...more });
  const goes = { steps: kept.steps.slice(0, kept.until) }, ends = [b1, b2].map((b) => Math.min(reach(b, goes), kept.until));
  let until = Math.min(...ends);
  const stopped = ends[0] === ends[1] && until < kept.until;
  if (stopped) out.stops.push(about(until, { ...b1.stopped, step: until, now: both(b1.stopped.now ?? [], b2.stopped.now ?? []) }));
  else if (ends[0] !== ends[1]) out.unsure.push(about(until, { words: (ends[0] < ends[1] ? b1 : b2).stopped?.words }));

  const guess = kept.steps.slice(0, until).findIndex((_, i) => b1.steps[i]?.guess && b2.steps[i]?.guess);
  if (guess >= 0) {
    out.stops.push(about(guess, { kind: 'gone', words: kept.steps[guess].words ?? kept.steps[guess].target?.name ?? '', guess: b1.steps[guess].guess, now: [] }));
    // the new button is believed when it did what the old one did, and the rest of the way could be walked behind it
    if (until < kept.until || shared(both(linesAt(a1, guess), linesAt(a2, guess)), linesAt(b1, guess)) < 0.6) { until = guess; out.stops = out.stops.filter((s) => s.step === guess); }
  }
  const steps = Array.from({ length: until }, (_, i) => i);

  const errors = (walk, to) => walk.steps.slice(0, to).flatMap((s, step) => (s.errors ?? []).map((text) => ({ text, step }))), texts = (list) => list.map((e) => e.text);
  const [was1, was2, now1, now2] = [errors(a1, until), errors(a2, until), errors(b1, until), errors(b2, until)];
  const before = both(texts(was1), texts(was2)), now = both(texts(now1), texts(now2));
  const row = (list, text) => about(list.find((e) => e.text === text).step, { kind: 'error', text });
  for (const text of without(now, texts(errors(a1)), texts(errors(a2)))) out.faults.push(row(now1, text));
  for (const text of without(before, texts(errors(b1)), texts(errors(b2)))) out.mended.push(row(was1, text));
  for (const text of both(before, now)) out.already.push(row(now1, text));

  /* a file that both walks before were given by a step, and neither walk now is given anywhere: by its kind, and not by its bytes */
  const kinds = (walk) => walk.steps.slice(0, until).flatMap((s) => s.gave ?? []);
  const lostKinds = without(both(kinds(a1), kinds(a2)), kinds(b1), kinds(b2)), newKinds = without(both(kinds(b1), kinds(b2)), kinds(a1), kinds(a2));
  const stepOf = (walk, kind) => walk.steps.findIndex((s) => s.gave?.includes(kind));
  for (const kind of lostKinds) out.faults.push(about(stepOf(a1, kind), { kind: 'nofile', text: kind }));
  for (const kind of newKinds) out.mended.push(about(stepOf(b1, kind), { kind: 'nofile', text: kind }));

  for (const i of steps) {
    const [asked, quiet] = [a1.steps[i].asks && a1.steps[i].asks === a2.steps[i]?.asks, b1.steps[i].quiet && b2.steps[i].quiet];
    if (asked && quiet) out.stops.push(about(i, { kind: 'quiet', words: quiet, now: [] }));
    if (b1.steps[i].moved && b2.steps[i].moved && !a1.steps[i].moved && !a2.steps[i].moved) out.moved.push(about(i, { words: kept.steps[i].words ?? kept.steps[i].target?.name ?? kept.steps[i].focus?.name ?? '' }));
  }

  const changed = new Map(); // which steps look otherwise, for the findings
  const note = (at, more) => { const has = out.words.find((w) => w.at === at && !w.other === !more.other); if (!has) out.words.push({ at, ways: [kept.id], step: more.step, gone: [], came: [], ...more }); else for (const k of ['gone', 'came']) has[k] = [...new Set([...has[k], ...more[k]])]; };
  const differs = (was, is) => ({ gone: without(both(...was), ...is), came: without(both(...is), ...was) });
  if (fresh) for (const i of steps) {
    const was = [linesAt(a1, i), linesAt(a2, i)], is = [linesAt(b1, i), linesAt(b2, i)], held = both(...was);
    if (held.length && !is[0].length && !is[1].length) { out.faults.push(about(i, { kind: 'empty', at: a1.steps[i].at, text: '' })); changed.set(i, { gone: held, came: [] }); continue; }
    const all = differs(was, is), said = { gone: all.gone.filter((l) => !passes(l, i, [a1, a2], [b1, b2])), came: all.came.filter((l) => !passes(l, i, [b1, b2], [a1, a2])) };
    if (!said.gone.length && !said.came.length) continue;
    changed.set(i, said);
    if (held.length > 3 && shared(held, is[0]) < 0.3) note(a1.steps[i].at, { step: i, other: true, gone: [], came: is[0].slice(0, 3) });
    else note(a1.steps[i].at, { step: i, ...said });
  }

  if (until === kept.until && a1.again && a2.again && b1.again && b2.again) {
    const lost = [], effect = (walk, at) => (walk.again[at] ? without(walk.again[at].lines, walk.again[at].first) : null);
    for (const value of typedOf(kept)) {
      const [was, is] = [[staysAt(a1, value), staysAt(a2, value)], [b1, b2].map((b) => Object.keys(b.again).find((at) => b.again[at].lines.some((l) => holds(l, value))))];
      if (was[0] && was[1] && !is[0] && !is[1]) { lost.push(value); out.faults.push(about(until - 1, { kind: 'lost', text: value, at: was[0] })); }
      const comes = [staysAt(b1, value), staysAt(b2, value)];
      if (!was[0] && !was[1] && comes[0] && comes[1]) { lost.push(value); out.mended.push(about(until - 1, { kind: 'lost', text: value, at: comes[0] })); }
    }
    const places = Object.keys(a1.again).filter((at) => [a2, b1, b2].every((w) => w.again[at]));
    for (const at of places) {
      const left = [a1, a2, b1, b2].map((w) => effect(w, at)), some = (l) => l.length > 0, told = left.flat().some((l) => lost.some((v) => holds(l, v)));
      if (!told && both(left[0], left[1]).length && !some(left[2]) && !some(left[3])) { out.faults.push(about(until - 1, { kind: 'undone', at, text: both(left[0], left[1]).slice(0, 2).join(' · ') })); continue; }
      if (!told && both(left[2], left[3]).length && !some(left[0]) && !some(left[1])) { out.mended.push(about(until - 1, { kind: 'undone', at, text: both(left[2], left[3]).slice(0, 2).join(' · ') })); continue; }
      if (!fresh) continue;
      if (both(a1.again[at].lines, a2.again[at].lines).length && !b1.again[at].lines.length && !b2.again[at].lines.length) { if (!out.faults.some((f) => f.kind === 'empty' && f.at === at)) out.faults.push(about(until - 1, { kind: 'empty', at, text: '' })); continue; }
      const said = differs([a1.again[at].lines, a2.again[at].lines], [b1.again[at].lines, b2.again[at].lines]), rest = (list) => list.filter((l) => !lost.some((v) => holds(l, v)));
      if (rest(said.gone).length || rest(said.came).length) note(at, { step: until - 1, gone: rest(said.gone), came: rest(said.came) });
    }
  }
  out.counts = countsOf(kept, [a1, a2], [b1, b2], until).map(({ step, ...more }) => about(step, more));
  return { ...out, until, changed, errorsAt: (i) => [errors(a1), errors(a2)].map((list) => list.filter((e) => e.step === i).map((e) => e.text)), errorsNow: [...texts(errors(b1)), ...texts(errors(b2))] };
}

const LISTS = ['stops', 'faults', 'mended', 'already', 'words', 'counts', 'moved', 'unsure'];
const any = (said, lists) => lists.some((l) => said[l].length);

/** gone: what was seen there does not come. there: its error comes again. same: nothing changed there, and a mend may still show elsewhere. changed: something did, and somebody has to look. unreached: nobody came so far. */
function tryFinding(f, kept, walks, said, fresh) {
  const is = (state, why) => ({ ...f, is: state, ...(why ? { why } : {}) });
  if (!f.way || !kept) return is('unreached', 'noway');
  const step = f.step ?? kept.until - 1;
  if (step >= kept.until) return is('unreached', 'cannot');
  if (!walks || !said) return is('unreached', 'stopped');
  if (step === said.until && said.until < kept.until) return is('changed', 'stopped');
  if (step >= said.until) return is('unreached', 'stopped');
  if (f.step === null) return any(said, ['stops', 'faults', 'mended', 'words']) ? is('changed', 'words') : is('same');
  const [a1, a2] = kept.walks, b1 = walks[0], b2 = walks[1] ?? b1, seen = (walk, ...at) => at.flatMap((i) => [...linesAt(walk, i), ...passedAt(walk, i)]);
  const error = both(...said.errorsAt(step));
  if (error.length && !both(error, said.errorsNow).length) return is('gone', 'error');
  const stands = (lines, quote) => lines.some((l) => holds(l, plain(quote))), quoted = f.quotes.filter((q) => stands(seen(a1, step), q) && stands(seen(a2, step), q));
  if (quoted.length && quoted.every((q) => ![b1, b2].some((b) => stands(seen(b, step - 1, step, step + 1), q)))) return is('gone', 'words');
  if (!fresh && !error.length) return quoted.length ? is('same') : is('changed', 'unsure');
  if (!fresh) return is('there');
  if (said.changed.has(step)) return is('changed', 'words');
  if (said.mended.length) return is('changed', 'mended');
  const [p1, p2, q1, q2] = [a1, a2, b1, b2].map((w) => w.steps[step]?.print);
  if (p1 && p2 && q1 && q2 && sameLook(p1, p2) && !sameLook(p1, q1) && !sameLook(p1, q2)) return is('changed', 'picture');
  return is(error.length ? 'there' : 'same');
}

/** Everything that is told: over all the ways that were walked now, `walks` a map from the name of a way to its one or two walks. */
export function verdict(kept, walks, { fresh = true } = {}) {
  const out = Object.fromEntries(LISTS.map((l) => [l, []])), said = new Map(), broken = new Map();
  out.unwalked = [];
  const same = { faults: (a, b) => a.kind === b.kind && a.text === b.text && (a.kind === 'error' || (a.at === b.at && a.step === b.step)), counts: (a, b) => a.kind === b.kind && a.name === b.name, stops: () => false, moved: () => false, unsure: () => false };
  const add = (list, row, way) => {
    const has = out[list].find((r) => (same[list] ?? same.faults)(r, row));
    if (has) { if (!has.ways.includes(way)) has.ways.push(way); } else out[list].push({ ...row, ways: [way] });
  };
  for (const way of kept.ways.filter((w) => walks.has(w.id) || broken.has(w.chain))) {
    const because = broken.get(way.chain);
    if (because || !walks.get(way.id)?.length) { out.unwalked.push({ way: way.id, because: because ?? null }); continue; }
    const found = compareWay(way, walks.get(way.id), fresh);
    said.set(way.id, found);
    for (const list of LISTS) {
      if (list !== 'words') { for (const row of found[list]) add(list, row, way.id); continue; }
      for (const row of found.words) {
        const has = out.words.find((w) => w.at === row.at && !w.other === !row.other);
        if (!has) { out.words.push(row); continue; }
        for (const k of ['gone', 'came', 'ways']) has[k] = [...new Set([...has[k], ...row[k]])];
      }
    }
    if (found.stops.some((s) => s.kind !== 'quiet' && !s.guess) || found.faults.some((f) => ['lost', 'undone'].includes(f.kind))) broken.set(way.chain, way.id);
  }
  // a button that was told by its name is not told again as a word that went or came
  const named = (at) => out.stops.flatMap((s) => [s.words, s.guess, ...(s.now ?? [])]).filter(Boolean).map(plain).includes(at);
  out.words = out.words.map((w) => ({ ...w, gone: w.gone.filter((l) => !named(l)), came: w.came.filter((l) => !named(l)) })).filter((w) => w.other || w.gone.length || w.came.length);
  out.findings = kept.findings.map((f) => tryFinding(f, kept.ways.find((w) => w.id === f.way), walks.get(f.way), said.get(f.way), fresh));
  return out;
}

/** Is there anything to look at that was not there before? */
export const tells = (said) => any(said, ['stops', 'faults', 'mended', 'words', 'counts', 'moved', 'unsure']);
