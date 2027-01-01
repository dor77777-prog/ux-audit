// What the walk of many routes holds. No browser here, and no rule of the product: after each act every place that shows the record was read, and the places are held against each
// other, against what they said at other times, and against what they said of other records. What a word means is learned from all of it together: a place that calls a state by a
// word of its own is no contradiction, and one that knows the word of the other place and says another is. A hard line was met on two records.

const tidy = (text) => String(text ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
const plain = (text) => tidy(text).toLowerCase().replace(/\s*[:*]+$/, '');
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const MADE = '‹made›', TIME = '‹time›';
const isWord = (t) => t.length <= 40 && /\p{L}{2}/u.test(t) && !/[\d‹]/.test(t);
const show = (t) => `"${tidy(t).length > 60 ? `${tidy(t).slice(0, 60)}…` : tidy(t)}"`;
const numberOf = (t) => { const m = /^[^\p{L}\d-]*(-?\d[\d,]*(?:\.\d+)?)[^\p{L}\d]*$/u.exec(tidy(t)); return m ? Number(m[1].replace(/,/g, '')) : null; };
/** One value in two writings: "40", "$40.00", "Dana" and "Dana Cohen". */
const sameValue = (a, b) => { const [x, y] = [plain(a), plain(b)], [m, n] = [numberOf(a), numberOf(b)]; if (x === y || !x || !y) return true; return m !== null && n !== null ? m === n : m === null && n === null && (` ${x} `.includes(` ${y} `) || ` ${y} `.includes(` ${x} `)); };
/** A number in the middle of words counts the world as well, "12 places free", and is no fact of this record when two moments or two records are held against each other. */
const lasting = (v) => (numberOf(v) === null && /\p{L}/u.test(v) ? plain(v).replace(/\d+/g, '#') : plain(v));
const groupBy = (list, by) => { const out = new Map(); for (const x of list) { const key = by(x); if (out.has(key)) out.get(key).push(x); else out.set(key, [x]); } return out; };
const both = (a, b) => [...a].filter((x) => b.has(x)), without = (a, b) => [...a].filter((x) => !b.has(x));

/* an hour or a day, in the writings that a page has for it: 09:30 and 9:30, 2026-12-31, 31.12.2026, 31.12 */
const WHEN = /^(\d{1,2}:\d{2}|\d{4}-\d\d-\d\d)$/, WHENS = /\d{4}-\d\d-\d\d|\b\d{1,2}:\d{2}\b|\b\d{1,2}[./]\d{1,2}(?:[./]\d{2,4})?\b/g;
const partsOf = (t) => { if (/:/.test(t)) return [t.replace(/^0/, '')]; const n = t.split(/[-./]/).map(Number); return t.includes('-') ? [`${n[2]}.${n[1]}`, `${n[1]}.${n[2]}`] : [`${n[0]}.${n[1]}`]; };
const sameWhen = (a, b) => partsOf(a).some((x) => partsOf(b).includes(x)), whensOf = (p) => [...new Set(p.raw.flatMap((t) => t.match(WHENS) ?? []))], saysWhen = (p, t) => whensOf(p).some((x) => sameWhen(x, t));

/** The text of one record as it would stand on any other: what was written into it, its number and the time of day are taken out. */
function barer(put, id) {
  const made = [...new Set(put.map(tidy).filter((p) => p.length > 2))].sort((a, b) => b.length - a.length), digits = made.filter((p) => /^[\d\s()+-]{7,}$/.test(p)).map((p) => p.replace(/\D/g, ''));
  const all = made.length ? new RegExp(made.map(escaped).join('|'), 'gi') : null;
  return (text) => {
    let t = tidy(text);
    if (all) t = t.replace(all, MADE);
    if (digits.some((d) => t.replace(/\D/g, '') === d)) t = MADE;
    if (id) t = t.replace(new RegExp(`#\\s?${escaped(id)}(?!\\d)`, 'g'), MADE);
    return t === id ? MADE : t.replace(/\b\d{1,2}:\d{2}(:\d{2})?(\s?[ap]m)?\b/gi, TIME);
  };
}

/**
 * `moments`: what was done and read, in its order: { route, step, of, record, act, amount, did, history, put, gave, refused: { status, says }, places }. `gave`: all that the act filled in, and not what stood there already. `history`: the acts that were done
 * with this record so far. A place: { role, at, asked, one, here, title, says, facts, words, counts, buttons }: `at` is its address without what is of this record, `one`: the page of
 * the record itself, `here`: the record stands there, `says`: every piece of words of its row or of its page, `words`: the short words of everything else there.
 * `acts`: by the name of the act and its hand: { kind, button, press }, `press`: nothing is filled in for it.
 * `given`: what the project said beforehand of its states, a line each: { line, says }.
 * { differs, look, once }: `once`: what came on one record alone and would be hard on two, [{ route, step }].
 */
export function judgeWalk({ moments, acts, given = [] }) {
  const all = moments.filter((m) => m.places).map((m) => ({ ...m, kind: acts[m.act]?.kind })), records = new Map(), made = new Map(), lines = new Map();
  for (const [i, m] of all.entries()) {
    const put = made.get(m.record) ?? [];
    made.set(m.record, [...put, ...m.put ?? []]);
    const id = m.places.find((p) => p.one && /\d/.test(p.asked))?.asked.match(/\d+/g)?.at(-1), bare = barer(made.get(m.record), id);
    m.i = i;
    m.bare = bare;
    m.before = records.get(m.record)?.at(-1) ?? null;
    m.last = all[i - 1] ?? null;
    /* days passed: what a place shows may have changed by them alone, and is held against no other moment, but against the other places as ever */
    m.later = !!m.days || !!m.before?.later;
    m.at = new Map();
    for (const p of m.places) m.at.set(`${p.role} ${p.at}`, { ...p, key: `${p.role} ${p.at}`, raw: (p.says ?? []).map(tidy), set: new Set((p.says ?? []).map(bare).filter((t) => t && t !== MADE)), facts: new Map(Object.entries(p.facts ?? {}).map(([name, v]) => [plain(name), { name: tidy(name), v: bare(v) }])), all: new Set([...p.words ?? [], ...p.says ?? []].map(bare).filter(isWord)) });
    records.set(m.record, [...records.get(m.record) ?? [], m]);
  }

  /* what each place says of the records, over all of the time: which words it knows, which stand there at which moments, and which gave way to another one */
  const knows = new Map(), stood = new Map(), turning = new Map(), here = new Map();
  const of = (map, key, fresh) => { if (!map.has(key)) map.set(key, fresh()); return map.get(key); };
  for (const m of all) for (const p of m.at.values()) {
    for (const w of p.all) of(knows, p.key, () => new Set()).add(w);
    if (!p.here) continue;
    of(here, p.key, () => []).push(m);
    for (const w of p.set) of(of(stood, p.key, () => new Map()), w, () => new Set()).add(m.i);
  }
  /* a value that no two records ever share is of the record itself, as its link is: two records are not held against each other by it */
  const shared = new Map();
  for (const m of all) for (const p of m.at.values()) for (const [name, f] of p.facts) of(of(shared, `${p.key}|${name}`, () => new Map()), plain(f.v), () => new Set()).add(m.record);
  const ownValue = (p, name) => { const by = [...shared.get(`${p.key}|${name}`).values()]; return new Set(by.flatMap((x) => [...x])).size > 1 && by.every((x) => x.size === 1); };
  const changes = (m) => [...m.at.values()].flatMap((p) => { const was = m.before?.at.get(p.key); return was ? [{ p, was, went: without(was.set, p.set), came: without(p.set, was.set) }] : []; });
  const never = (key, a, b) => { const [x, y] = [stood.get(key)?.get(a), stood.get(key)?.get(b)]; return !x || !y || !both(x, y).length; };
  for (const m of all) for (const { p, was, went } of changes(m)) if (p.here && was.here) for (const w of went.filter(isWord)) of(turning, p.key, () => new Set()).add(w);
  for (const m of all) for (const { p, was, went, came } of changes(m)) if (p.here && was.here) for (const w of went.filter((x) => turning.get(p.key)?.has(x))) for (const c of came.filter(isWord)) if (never(p.key, w, c)) of(turning, p.key, () => new Set()).add(c);
  const states = (p) => [...p.set].filter((w) => turning.get(p.key)?.has(w));
  /* the words of its state for whoever reads: what stands under a name of its own is told by that name, and is left out where something else is left */
  const stateOf = (p) => { const words = states(p), named = [...p.facts.values()].map((f) => f.v), bare = words.filter((w) => !named.includes(w)); return (bare.length ? bare : words).join(', '); };

  /* the page of the record itself that says the most often what stands of it */
  const own = [...here].filter(([, list]) => list[0].at && [...list.at(-1).at.values()].some((p) => p.one)).map(([key, list]) => [key, list]).filter(([key, list]) => list.at(-1).at.get(key).one).sort((a, b) => b[1].length - a[1].length)[0]?.[0];
  const ownOf = (m) => { const p = m.at.get(own); return p?.here ? p : null; };
  const standing = (p) => JSON.stringify([states(p).sort(), [...p.facts].filter(([k]) => !ownValue(p, k)).map(([k, f]) => `${k}=${lasting(f.v)}`).sort()]);

  const explained = new Set(), where = (p) => `${p.at}, ${p.role}`, wayOf = (m) => [...m.before ? wayOf(m.before) : [], ...(m.did ? [`${m.days ? `${m.days} day${m.days > 1 ? 's' : ''} later ` : ''}${m.act.replace('@', ' as ')}${m.amount ? ` (${m.amount})` : ''}`] : [])];
  const hit = (key, m, more) => { const line = of(lines, key, () => ({ key, seen: [], ...more, m })); line.seen.push({ record: m.record, route: m.route, step: m.step, side: more.side ?? 0, act: m.act, says: more.says, steps: more.steps, m }); return line; };
  const read = (p, what = 'what it says') => `as ${p.role} open ${p.asked} and read ${what}`;

  /* an act that is offered and refused, or that breaks */
  for (const m of all) if (m.refused) {
    const { status, says } = m.refused, words = acts[m.act]?.button ?? m.act, o = ownOf(m), last = o && stateOf(o) ? `while its page says ${show(stateOf(o))}` : `after ${m.history.at(-1)}`, said = says ? `: ${show(says)}` : '';
    if (status >= 500) hit(`broke ${m.act}`, m, { says: `${show(words)} (${m.act}) broke with ${status}${said}, after ${m.history.join(', ')}`, steps: [...wayOf(m), `as ${m.act.split('@').at(-1)} press ${show(words)}`] });
    else if (acts[m.act]?.press && status >= 400) {
      const line = hit(`refused ${m.act} ${says ? plain(says) : last}`, m, { says: `${show(words)} (${m.act}) is offered ${last}, and refused with ${status}${said}`, steps: [...wayOf(m), `as ${m.act.split('@').at(-1)} press ${show(words)}, which stands there`] });
      (line.states ??= new Set()).add(o ? stateOf(o) : '');
    }
  }

  /* done, and its button stands there as if it were not: pressed again it changes nothing */
  for (const m of all) {
    const p = m.before && ownOf(m), role = m.act.split('@').at(-1), was = m.before, a = acts[m.act];
    if (!p || !m.did || !was.did || was.act !== m.act || m.of !== was.of || !a?.press || m.kind === 'note') continue;
    const first = changes(was).find((c) => c.p.key === own), stands = [...was.at.values()].some((x) => x.one && x.role === role && x.buttons?.some((b) => plain(b) === plain(a.button)));
    if (stands && first?.went.some((w) => turning.get(own)?.has(w)) && standing(p) === standing(ownOf(was) ?? p)) hit(`stands ${m.act}`, m, { says: `${show(a.button)} (${m.act}) still stands after it was done, and pressed again it changes nothing`, steps: [...wayOf(was), `as ${role} look at the buttons of ${p.asked}`] });
  }

  /* two places that say two things of one record at the same moment: under one name, or by two words that both of them know */
  const odd = new Map(), agreed = new Map();
  const pairs = (m) => { const list = [...m.at.values()].filter((p) => p.here); return list.flatMap((a, i) => list.slice(i + 1).map((b) => [a, b])); };
  for (const m of all) for (const [a, b] of pairs(m)) {
    for (const [name, f] of a.facts) if (b.facts.has(name) && sameValue(f.v, b.facts.get(name).v)) of(agreed, `${a.key}|${b.key}|${name}`, () => new Set()).add(plain(f.v));
    for (const w of both(a.set, b.set)) if (turning.get(a.key)?.has(w) || turning.get(b.key)?.has(w)) of(agreed, `${a.key}|${b.key}`, () => new Set()).add(w);
  }
  /** Which of the two is behind: the one that did not change when the other one did, and else the one that is not the page of the record. */
  const behind = (m, a, b, id, stays) => { const key = `${m.record}|${a.key}|${b.key}|${id}`; if (!odd.has(key)) odd.set(key, { out: stays(b) && !stays(a) ? b.key : stays(a) && !stays(b) ? a.key : a.one ? b.key : b.one ? a.key : b.key, m }); const at = odd.get(key); return [m.at.get(at.out), m.at.get(at.out === a.key ? b.key : a.key), at.m]; };
  for (const m of all) for (const [a, b] of pairs(m)) {
    for (const [name, f] of a.facts) {
      const g = b.facts.get(name);
      if (!g || sameValue(f.v, g.v) || !agreed.has(`${a.key}|${b.key}|${name}`)) continue;
      const [late, right, from] = behind(m, a, b, name, (p) => { const was = m.before?.at.get(p.key)?.facts.get(name); return !!was && plain(was.v) === plain(p.facts.get(name).v); });
      hit(`two ${late.at} ${name}`, m, { says: `${where(late)}: ${late.facts.get(name).name} says ${show(late.facts.get(name).v)} after ${from.act}, and ${where(right)} says ${show(right.facts.get(name).v)}`, steps: [...wayOf(from), read(right, f.name), read(late, f.name)], place: late.asked });
      explained.add(`${late.at} ${name}`);
    }
    const [mine, theirs] = [states(a).filter((w) => !b.set.has(w)), states(b).filter((w) => !a.set.has(w))];
    for (const w of mine) for (const v of theirs) {
      if (!knows.get(b.key)?.has(w) || !knows.get(a.key)?.has(v) || !never(a.key, w, v) || !never(b.key, w, v)) continue;
      const named = (p, word) => [...p.facts].find(([, x]) => plain(x.v) === plain(word))?.[0], n = named(b, v) ?? named(a, w);
      if (n && a.facts.has(n) && b.facts.has(n)) continue;
      const [late, right, from] = behind(m, a, b, `${w}|${v}`, (p) => !!m.before?.at.get(p.key)?.set.has(p.key === a.key ? w : v)), [says, stands] = late.key === a.key ? [w, v] : [v, w];
      hit(`word ${late.at} ${says} ${stands}`, m, { says: `${where(late)}: it says ${show(says)} after ${from.act}, and ${where(right)} says ${show(stands)}`, steps: [...wayOf(from), read(right), read(late)], place: late.asked, soft: (agreed.get(`${a.key}|${b.key}`)?.size ?? 0) < 2 });
      explained.add(`${late.at} *`);
    }
  }

  /* one state that has a word of its own in one place, where all the others are called the same there. Whether it is another state or another name for it nobody can say from here; where
   * the other place has that word for something else, it says another state */
  const called = new Map(), slots = new Map();
  /* the words of one state stand where those of the others stood: after the same piece of words. The names of a form that comes and goes with a state do not */
  for (const m of all) for (const p of m.at.values()) if (p.here) { const texts = p.raw.map(m.bare); for (const [i, t] of texts.entries()) if (turning.get(p.key)?.has(t)) of(slots, `${p.key}|${t}`, () => new Set()).add(texts[i - 1] ?? ''); }
  const inTurn = (p, a, b) => both(slots.get(`${p.key}|${a}`) ?? new Set(), slots.get(`${p.key}|${b}`) ?? new Set()).length > 0;
  for (const m of all) for (const [a, b] of pairs(m)) for (const w of states(a).filter((x) => !b.set.has(x))) for (const v of states(b).filter((x) => !a.set.has(x))) {
    const [p, q, x, y] = a.key === own || (b.key !== own && a.one) ? [b, a, v, w] : [a, b, w, v], same = [...agreed.get(`${a.key}|${b.key}`) ?? []].filter((z) => never(p.key, z, x) && never(q.key, z, y) && inTurn(p, z, x) && inTurn(q, z, y)), one = of(called, `${p.key}|${q.key}`, () => new Map());
    if (same.length > 1 && !(knows.get(a.key)?.has(v) && knows.get(b.key)?.has(w))) of(one, `${x}|${y}`, () => ({ p, q, x, y, same, seen: [] })).seen.push(m);
  }
  const twins = new Map();
  for (const one of called.values()) for (const c of one.values()) {
    /* the two words go together always, and with no third one */
    if ([...one.values()].some((o) => o !== c && (o.x === c.x || o.y === c.y))) continue;
    const id = [c.x, c.y].sort().join('|'), was = twins.get(id), firm = knows.get(c.q.key).has(c.x) && never(c.q.key, c.x, c.y);
    if (!was || (firm && !was.firm) || (firm === was.firm && c.q.key === own && was.q.key !== own)) twins.set(id, { ...c, firm });
  }
  for (const { p, q, x, y, same, seen, firm } of twins.values()) for (const m of seen) if (!explained.has(`${p.at} *`) && !explained.has(`${q.at} *`)) hit(`called ${x} ${y}`, m, { says: `${where(p)}: it says ${show(x)} where ${where(q)} says ${show(y)}, and both say ${same.slice(0, 3).map(show).join(', ')} for the others`, steps: [...wayOf(m), read(q), read(p)], place: p.asked, soft: !firm });

  /* an hour or a day that an act moved, and a place that keeps the old one, though it said the hour of each record before. Where no state ever changes it may be a letter that was
   * sent, and that says rightly what was true then */
  const moved = new Map(), living = new Set([...turning].filter(([, words]) => words.size).map(([key]) => key));
  for (const m of all) {
    const o = m.before && m.did && ownOf(m), was = o && ownOf(m.before);
    if (!was || !own) continue;
    for (const v of (m.gave ?? []).filter((x) => WHEN.test(x))) for (const old of whensOf(was).filter((x) => /:/.test(x) === /:/.test(v))) {
      if (sameWhen(old, v) || saysWhen(was, v) || !saysWhen(o, v) || saysWhen(o, old)) continue;
      for (const p of m.at.values()) { const then = m.before.at.get(p.key); if (p.key !== own && living.has(p.key) && p.here && then?.here && saysWhen(then, old)) of(moved, p.key, () => []).push({ m, p, o, old, v, keeps: saysWhen(p, old) && !saysWhen(p, v) }); }
    }
  }
  for (const list of moved.values()) for (const { m, p, o, old, v, keeps } of list) if (keeps) hit(`old ${p.at} ${/:/.test(v) ? 'hour' : 'day'}`, m, { says: `${where(p)}: still says ${show(old)} after ${m.act}, and ${where(o)} says ${show(whensOf(o).find((x) => sameWhen(x, v)))}`, steps: [...wayOf(m), read(o), read(p)], place: p.asked, soft: new Set(list.map((x) => x.old)).size < 2 });

  /* a list that is called by a state, and keeps the record when it is in another one */
  for (const m of all) for (const p of m.at.values()) {
    const o = ownOf(m);
    if (!o || !p.here || p.one || !p.title) continue;
    const title = ` ${plain(p.title)} `, called = [...turning.get(own) ?? []].filter((w) => title.includes(` ${plain(w)} `)), now = states(o);
    for (const w of called) {
      const instead = now.find((v) => v !== w && never(own, w, v) && !title.includes(` ${plain(v)} `) && here.get(p.key).some((x) => ownOf(x)?.set.has(w)) && all.some((x) => changes(x).some((c) => c.p.key === own && c.went.includes(w) && c.came.includes(v))));
      if (!instead || now.includes(w)) continue;
      hit(`keeps ${p.at} ${instead}`, m, { says: `${where(p)}: ${show(p.title)} still has the record after ${m.act}, and its own page says ${show(instead)}`, steps: [...wayOf(m), read(o, 'its state'), `as ${p.role} open ${p.asked} and look for it`], place: p.asked });
      explained.add(`${p.at} here`);
    }
  }

  /* there and not there, while the page of the record says the very same */
  const stands = new Map();
  for (const m of all) { const o = !m.later && ownOf(m); if (o) for (const p of m.at.values()) if (!p.one && here.has(p.key)) of(stands, `${p.key}|${standing(o)}`, () => ({ yes: [], no: [] }))[p.here ? 'yes' : 'no'].push(m); }
  const recordsOf = (list) => new Set(list.map((m) => m.record)).size;
  /* where a record comes in by what somebody wrote, with its state as it was, stands what is new and not what is in a state: a list of messages, of what others did. What is missing there is worth a look, and never more */
  const news = new Set(all.filter((m) => m.kind === 'note' && m.before && !m.later).flatMap((m) => [...m.at.values()].filter((p) => p.here && !p.one && m.before.at.get(p.key)?.here === false && ownOf(m) && ownOf(m.before) && standing(ownOf(m)) === standing(ownOf(m.before))).map((p) => p.at)));
  const firm = (m, at) => ['note', 'undo', 'end'].includes(m.kind) && !news.has(at);
  for (const [id, { yes, no }] of stands) {
    if (!yes.length || !no.length) continue;
    const key = id.slice(0, id.indexOf('|')), few = recordsOf(no) <= recordsOf(yes) ? no : yes, many = few === no ? yes : no, other = many.find((m) => !m.before || !few.includes(m.before)) ?? many[0];
    for (const m of few) {
      const p = m.at.get(key), was = m.before?.at.get(key), o = ownOf(m), before = m.before && ownOf(m.before), flips = was && before && was.here !== p.here && standing(before) === standing(o);
      /* it began here: the record stood otherwise there a moment ago, or was in another state */
      if (!flips && before && was?.here === p.here && standing(before) === standing(o)) continue;
      if (explained.has(`${p.at} here`)) continue;
      hit(`there ${p.at}`, m, { flips, says: `${where(p)}: the record is ${p.here ? 'there' : 'not there'} after ${m.act}, and it was ${p.here ? 'not there' : 'there'} after ${other.act}, though its own page says the same (${stateOf(o) || 'nothing of its state'})`, steps: [...wayOf(m), read(o, 'its state'), `as ${p.role} open ${p.asked} and look for it`], place: p.asked, soft: !firm(m, p.at) });
    }
  }
  for (const line of lines.values()) if (line.key.startsWith('there ')) {
    /* the act that took it away by itself says it better than those that came after it */
    const by = groupBy(line.seen, (s) => s.act), best = [...by.values()].sort((a, b) => b.filter((s) => lineOf(s).flips).length - a.filter((s) => lineOf(s).flips).length || new Set(b.map((s) => s.record)).size - new Set(a.map((s) => s.record)).size)[0];
    Object.assign(line, { seen: best, soft: !firm(best[0].m, line.key.slice(6)) });
    explained.add(`${line.key.slice(6)} here`);
  }
  function lineOf(s) { const p = [...s.m.at.values()].find((x) => s.says.startsWith(`${x.at}, ${x.role}:`)), was = s.m.before?.at.get(p?.key), [o, before] = [ownOf(s.m), s.m.before && ownOf(s.m.before)]; return { flips: !!(was && before && was.here !== p.here && standing(before) === standing(o)) }; }

  /* a list that has the record only while its page names an amount, as what is owed, and at some moment lacks it though the page names it. The list may ask for something more than
   * that, so it is worth a look. Of the words of a state this is not told: a list of the open ones that are late lacks most of the open ones, and rightly */
  for (const [key, list] of here) {
    const { at, one } = list[0].at.get(key), seen = all.filter((m) => !m.later && m.at.has(key) && ownOf(m)), there = seen.filter((m) => m.at.get(key).here);
    if (one || !there.length || explained.has(`${at} here`)) continue;
    const marks = (m) => { const o = ownOf(m); return new Set([...o.facts.values()].filter((f) => numberOf(f.v) !== null).map((f) => f.name)); }, had = new Map(seen.map((m) => [m, marks(m)]));
    const always = there.reduce((left, m) => left.filter((k) => had.get(m).has(k)), [...had.get(there[0])]).filter((k) => new Set(there.filter((m) => m.before && had.has(m.before) && !m.before.at.get(key)?.here && !had.get(m.before).has(k)).map((m) => m.record)).size > 1);
    const best = always.map((k) => ({ k, lacks: seen.filter((m) => had.get(m).has(k) && !m.at.get(key).here) })).sort((a, b) => a.lacks.length - b.lacks.length)[0];
    if (!best || best.lacks.length > there.length) continue;
    for (const m of best.lacks) if (!best.lacks.includes(m.before)) {
      const p = m.at.get(key), o = ownOf(m);
      hit(`lacks ${p.at} ${m.act.split('@')[0]}`, m, { says: `${where(p)}: the record is not there after ${m.act}, and its own page says ${show(best.k)} (${o.facts.get(plain(best.k)).v}), as it did each time when it was there`, steps: [...wayOf(m), read(o, show(best.k)), `as ${p.role} open ${p.asked} and look for it`], place: p.asked, soft: true });
    }
  }

  /* a number that goes with a list, up and down, and once does not */
  const goes = new Map();
  for (const m of all) if (m.last && !m.later && !m.last.later) {
    const numbers = (x) => { const out = new Map(); for (const p of x.at.values()) for (const c of p.counts ?? []) if (!out.has(`${p.role}|${c.by}`)) out.set(`${p.role}|${c.by}`, Number(String(c.n).replace(/,/g, ''))); return out; }, [now, then] = [numbers(m), numbers(m.last)];
    for (const p of m.at.values()) {
      if (p.one || !here.has(p.key)) continue;
      const by = (p.here ? 1 : 0) - (m.before?.at.get(p.key)?.here ? 1 : 0);
      for (const [name, n] of now) if (name.startsWith(`${p.role}|`) && then.has(name) && (by || n !== then.get(name))) of(goes, `${name}|${p.key}`, () => []).push({ m, p, by, name: name.slice(p.role.length + 1), n, was: then.get(name) });
    }
  }
  /* a number is that of the list that is called the same, or of the one that it goes with the best: with another one it goes for a while only because both hang on the same acts */
  const its = groupBy([...goes.values()].map((list) => { const fits = list.filter((x) => x.by && x.n - x.was === x.by); return { list, fits, breaks: list.filter((x) => x.n - x.was !== x.by), called: plain(list[0].name) === plain(list[0].p.title) }; }).filter(({ fits, breaks, called }) => fits.length > 1 && breaks.length <= fits.length && (called || (fits.some((x) => x.by > 0) && fits.some((x) => x.by < 0)))), ({ list }) => `${list[0].p.role}|${list[0].name}`);
  for (const all1 of its.values()) {
    const { breaks, called } = all1.sort((a, b) => b.called - a.called || a.breaks.length / a.fits.length - b.breaks.length / b.fits.length)[0];
    for (const { m, p, by, name, n, was } of breaks) if (!explained.has(`${p.at} here`)) hit(`number ${name} ${p.at}`, m, { says: by ? `the number of ${show(name)} (${p.role}) ${n === was ? `stays ${n}` : `goes from ${was} to ${n}`} after ${m.act}, which ${by < 0 ? 'takes the record off' : 'brings the record to'} ${p.at}` : `the number of ${show(name)} (${p.role}) goes from ${was} to ${n} after ${m.act}, and nothing ${n > was ? 'came to' : 'left'} ${p.at}`, steps: [...wayOf(m), `as ${p.role} open ${p.asked}, count, and read the number of ${show(name)}`], place: p.asked, soft: !called });
  }

  /* what one act wrote is back to what it was after another one, which is no undoing, and whose own business is something else */
  const nameOf = (id) => id.slice(0, id.lastIndexOf('@')), backs = [], writes = new Set();
  for (const list of records.values()) for (const [i, m] of list.entries()) {
    const o = m.before && ownOf(m), was = m.before && ownOf(m.before);
    if (!o || !was || !m.did || m.days) continue;
    const other = [...o.facts].filter(([name, f]) => was.facts.has(name) && lasting(was.facts.get(name).v) !== lasting(f.v));
    for (const [name, f] of other) {
      const wrote = list.slice(1, i).findLast((x) => ownOf(x) && ownOf(x.before) && plain(ownOf(x.before).facts.get(name)?.v) !== plain(ownOf(x).facts.get(name)?.v));
      if (!wrote || !list.slice(0, i - 1).some((x) => plain(ownOf(x)?.facts.get(name)?.v) === plain(f.v))) { writes.add(`${nameOf(m.act)} ${name}`); continue; }
      if (m.kind !== 'undo' && nameOf(wrote.act) !== nameOf(m.act) && (numberOf(f.v) !== null || other.length > 1)) backs.push({ m, o, wrote, name, f, old: was.facts.get(name) });
    }
  }
  for (const { m, o, wrote, name, f, old } of backs) if (!writes.has(`${nameOf(m.act)} ${name}`)) {
    hit(`back ${m.act} ${name}`, m, { says: `${m.act} takes back what ${wrote.act} wrote: ${f.name} goes from ${show(old.v)} to ${show(f.v)} (${where(o)})`, steps: [...wayOf(m), read(o, f.name)], place: o.asked });
    explained.add(`${[wrote.act, m.act].sort().join('|')}`);
  }

  /* the same two acts the other way round, and another end */
  const clean = (m) => m?.did && !m.amount && !m.days && m.of !== 2, items = (p) => new Set([...p.set, ...p.here ? ['‹here›'] : []]);
  const starts = groupBy(all.filter((m) => m.step === 2 && clean(m) && clean(m.before) && m.before.step === 1 && m.before.before?.step === 0), (m) => `${m.before.act}|${m.act}`);
  for (const [id, one] of starts) {
    const [a, b] = id.split('|'), two = starts.get(`${b}|${a}`);
    if (!(a < b) || !two || explained.has([a, b].sort().join('|'))) continue;
    const does = (m) => [...m.at.values()].flatMap((p) => { const was = m.before.at.get(p.key); return was ? without(items(was), items(p)).map((x) => `${p.key} ${x}`) : []; });
    if (both(new Set(does(one[0].before)), new Set(does(two[0].before))).length) continue;
    for (const [side, m, o] of [...one.map((m) => [0, m, two[0]]), ...two.map((m) => [1, m, one[0]])]) {
      const other = [...m.at.values()].flatMap((p) => { const q = o.at.get(p.key); if (!q || explained.has(`${p.at} here`) || explained.has(`${p.at} *`)) return []; const name = [...p.facts].find(([k, f]) => q.facts.has(k) && !ownValue(p, k) && !sameValue(f.v, q.facts.get(k).v) && lasting(f.v) !== lasting(q.facts.get(k).v) && !explained.has(`${p.at} ${k}`))?.[0]; return name ? [{ p, what: `${p.facts.get(name).name} ${show(p.facts.get(name).v)}`, and: show(q.facts.get(name).v) }] : p.here !== q.here ? [{ p, what: `the record ${p.here ? 'there' : 'not there'}`, and: p.here ? 'it is not' : 'it is' }] : []; }).sort((x, y) => !!y.p.one - !!x.p.one)[0];
      if (other) hit(`turned ${a} ${b}`, m, { side, sides: 2, says: `${m.before.act} and then ${m.act} end with ${other.what} at ${where(other.p)}, and the other way round ${other.and}`, steps: [...wayOf(m), read(other.p)], place: other.p.asked });
    }
  }

  /* a way between two states of which the project said others. Its words are its own, so it is worth a look and no more */
  const words = [...turning.get(own) ?? []], ways = given.map(({ line, says }) => {
    /* the longest name first, so that "Not approved" is not read as "Approved"; Hebrew writes its small words together with the next one */
    let left = ` ${plain(says)} `;
    const met = [...words].sort((a, b) => b.length - a.length).flatMap((w) => { const at = new RegExp(`(?<=[^\\p{L}][\u05d1\u05d4\u05d5\u05db\u05dc\u05de\u05e9]{0,2})${escaped(plain(w))}(?![\\p{L}])`, 'u').exec(left); if (!at) return []; left = left.slice(0, at.index) + '\u0000'.repeat(at[0].length) + left.slice(at.index + at[0].length); return [{ w, i: at.index }]; });
    return { line, met: met.sort((a, b) => a.i - b.i).map((x) => x.w) };
  }).filter((l) => l.met.length > 1), named = new Set(ways.flatMap((l) => l.met));
  if (ways.length) for (const m of all) for (const { p, went, came } of m.did && m.before ? changes(m) : []) if (p.key === own) for (const w of went) for (const c of came) {
    if (!named.has(w) || !named.has(c) || !never(own, w, c) || ways.some(({ met }) => met.includes(w) && met.indexOf(w) < met.indexOf(c))) continue;
    hit(`way ${w} ${c}`, m, { says: `${where(p)}: it goes from ${show(w)} to ${show(c)} by ${m.act}, and no line of the project has that way (${ways.map((l) => l.line).join(', ')})`, steps: [...wayOf(m), read(p, 'its state')], place: p.asked, soft: true });
  }

  /* done and undone, and not as before */
  for (const m of all) {
    const x = m.before, was = x?.before, [o, mid, first] = [ownOf(m), x && ownOf(x), was && ownOf(was)];
    if (m.kind !== 'undo' || m.later || !m.did || !x?.did || !o || !mid || !first || !states(first).some((w) => !mid.set.has(w) && o.set.has(w))) continue;
    const lost = [...m.at.values()].flatMap((p) => { const q = was.at.get(p.key); if (!q) return []; const facts = [...q.facts].filter(([k, f]) => p.facts.has(k) && lasting(f.v) !== lasting(p.facts.get(k).v) && !explained.has(`${p.at} ${k}`)).map(([k, f]) => `${f.name} was ${show(f.v)} and is ${show(p.facts.get(k).v)}`); return [...facts, ...(q.here !== p.here && !explained.has(`${p.at} here`) ? [`the record is ${p.here ? 'there' : 'not there'}`] : [])].map((t) => ({ p, t })); }).sort((c, d) => !!d.p.one - !!c.p.one);
    if (lost.length) hit(`undone ${m.act}`, m, { says: `${x.act} and then ${m.act} do not bring back what was: ${[...new Set(lost.filter((l) => l.p.key === lost[0].p.key).map((l) => l.t))].slice(0, 3).join('; ')} (${where(lost[0].p)})`, steps: [...wayOf(m), read(lost[0].p)], place: lost[0].p.asked });
  }

  const out = { D: [], L: [] }, once = new Map();
  /* one act that is refused in the same words in several states is one thing */
  const others = ({ states }, says) => { const more = [...states ?? []].filter((w) => w && !says.includes(`page says ${show(w)}`)); return more.length ? `. The same while it says ${more.slice(0, 3).map(show).join(', ')}` : ''; };
  for (const line of lines.values()) {
    const sides = Array.from({ length: line.sides ?? 1 }, (_, n) => line.seen.filter((s) => s.side === n)), firm = !line.soft && sides.every((s) => new Set(s.map((x) => x.record)).size > 1), best = line.seen[0];
    if (!firm && !line.soft) for (const s of sides) if (s.length && new Set(s.map((x) => x.record)).size === 1 && Number.isInteger(s[0].route) && !all.some((m) => m.route === `${s[0].route} again` && m.step >= s[0].step)) once.set(`${s[0].route}|${s[0].step}`, { route: s[0].route, step: s[0].step });
    out[firm ? 'D' : 'L'].push({ key: line.key, rule: line.key.split(' ')[0], says: `${best.says}${others(line, best.says)}`, steps: best.steps, ...(line.place ? { place: line.place } : {}), seen: line.seen.map(({ record, route, step }) => ({ record, route, step })) });
  }
  /* two words for one state are first of what is worth a look */
  out.L.sort((a, b) => (b.rule === 'called') - (a.rule === 'called'));
  const numbered = (letter) => out[letter].map((l, i) => ({ n: `${letter}${i + 1}`, ...l }));
  return { differs: numbered('D'), look: numbered('L'), once: [...once.values()] };
}
