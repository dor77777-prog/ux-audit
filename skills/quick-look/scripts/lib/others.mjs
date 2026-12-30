// What one role may not see: the answers that a role got are asked for again as every other role and as nobody, from here and not from a screen.
// Told only where the first one's own data came back, and where the product itself shows that it was not meant for whoever got it.
import { hasSecret, isLeaving, moveTo, templateOf } from './address.mjs';
import { cameBack, knownIn, ofOnePerson, recordsIn, valuesIn, weigh } from './values.mjs';
import { comeIn, inLanes, listsIn } from './walk.mjs';

const A_FORM = 3, MOST = 150;

/** The cookies that a browser with this state would send to an address. */
export function cookiesFor(state, url) {
  const { hostname, pathname, protocol } = new URL(url);
  return (state?.cookies ?? []).filter((c) => {
    const domain = c.domain.replace(/^\./, ''), host = hostname === domain || (c.domain.startsWith('.') && hostname.endsWith(`.${domain}`));
    const path = c.path ?? '/', under = pathname === path || pathname.startsWith(path.endsWith('/') ? path : `${path}/`);
    return host && under && (!c.secure || protocol === 'https:' || hostname === 'localhost');
  }).map((c) => `${c.name}=${c.value}`).join('; ');
}

async function ask({ url, state, auth }) {
  const cookie = cookiesFor(state, url);
  try {
    const said = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { accept: 'application/json, text/html;q=0.8', ...auth, ...(cookie ? { cookie } : {}) } });
    if (said.status !== 200 || !/json/.test(said.headers.get('content-type') ?? '')) { await said.body?.cancel(); return null; }
    return await said.text();
  } catch { return null; }
}

/** How the product itself shows that this is not meant for that role: it is a stranger, or the screen that asks for it is closed to it, or its menus never lead there while those of the first do. Null when it does not. */
function whyNot({ answer, role, visits, byAddress }) {
  if (role === 'nobody') return 'stranger';
  if (answer.led !== false && byAddress.has(answer.url)) return 'hidden';
  const at = visits.filter((v) => v.role === role && v.url === answer.way && !v.press);
  return at.length && at.every((v) => v.landed || [401, 403].includes(v.status) || (v.calls ?? []).some((c) => [401, 403].includes(c.status))) ? 'closed' : null;
}

/**
 * Single things out of a list of the first: when both have that list, those that stand in the first one's alone; when the list is closed to the
 * other, those that no list of its own holds. Their addresses, in the form in which the first asked for one.
 */
function notTheirs({ reads, firstLists, ownLists, refused }) {
  const found = [], from = new Set();
  for (const list of firstLists) {
    const theirs = ownLists.filter((l) => l.path === list.path && l.key === list.key), closed = !theirs.length && refused.has(list.path);
    const like = reads.find((a) => { const { pathname, search } = new URL(a.url), at = pathname.lastIndexOf('/'); return !search && pathname.slice(0, at) === list.path && list.ids.includes(decodeURIComponent(pathname.slice(at + 1))); });
    if ((!theirs.length && !closed) || !like || from.has(list.path)) continue;
    from.add(list.path);
    const has = new Set((closed ? ownLists : theirs).flatMap((l) => l.ids));
    for (const id of list.ids.filter((i) => !has.has(i)).slice(0, 2)) found.push({ how: closed ? 'list closed' : 'not theirs', answer: { ...like, url: `${new URL(like.url).origin}${list.path}/${encodeURIComponent(id)}`, body: null } });
  }
  return found;
}

/** The parts of an address that nobody could guess, each without what stands between its letters. */
const secretsIn = (url) => { const { pathname, search } = new URL(url); return decodeURIComponent(pathname + search).split(/[/?&=]/).filter(hasSecret).map((part) => part.replace(/[^a-z0-9]/gi, '').toLowerCase()); };
/** A0001234 beside A0001239: the first half is the same, so it is a running number and no secret. */
const isSeries = (one, others) => others.some((other) => other !== one && other.slice(0, Math.ceil(one.length / 2)) === one.slice(0, Math.ceil(one.length / 2)));

const people = (body, open) => [...valuesIn(body).values()].filter((v) => ofOnePerson(v) && !open.has(v.value));
/** Whoever stands in a list of the first business and not in the same list of the second, with the address of that list. Where both hold the same names, they are sample data that each was given for itself, and nothing is learned from them. */
function alone({ mine, theirs, open }) {
  const all = new Map();
  for (const [url, body] of mine) {
    if (!theirs.has(url)) continue;
    const first = people(body, open).map((v) => v.value), second = new Set(people(theirs.get(url), open).map((v) => v.value));
    if (second.size && !first.some((v) => second.has(v))) for (const v of first) if (!all.has(v)) all.set(v, url);
  }
  return all;
}
/** What two businesses were both given, by answers that each was led to: whoever is of the first alone stands in another answer of the second, or the very same records of people stand in one list of both. */
function shared({ mine, theirs, open }) {
  const own = alone({ mine, theirs, open }), found = [];
  for (const [url, body] of theirs) {
    const came = people(body, open).filter((v) => own.has(v.value));
    if (came.length >= 2) { found.push({ url, how: 'business', back: came, against: own.get(came[0].value) }); continue; }
    if (!mine.has(url)) continue;
    const first = recordsIn(mine.get(url)), second = recordsIn(body), same = [...first].filter((r) => second.has(r)), back = same.flatMap((r) => people(r, open));
    if (same.length >= 3 && same.length * 2 >= Math.max(first.size, second.size) && back.length >= 3) found.push({ url, how: 'both', back });
  }
  return found;
}

export async function leaksOf({ place, visits, answers, states, lanes = 4 }) {
  if (!place.trial) return [];
  const reads = (role) => [...answers.get(role).all.values()].filter((a) => a.method === 'GET' && a.type === 'json' && place.origins.includes(new URL(a.url).origin) && !isLeaving(a.url));
  /* what a role came to by an address alone (one that was read in the code, or is another's) was not shown to it by the product */
  const known = new Map([...answers].map(([role, { all }]) => [role, new Set([...all.values()].flatMap((a) => (a.type === 'json' && a.led !== false ? [...knownIn(a.body)] : [])))]));
  /* what stands in the pages that were written by the server is known to whoever saw them */
  const pages = new Map([...answers].map(([role, { all }]) => [role, [...all.values()].filter((a) => a.type === 'html' && a.led !== false).map((a) => a.body).join('\n')]));
  const onPage = (role, { value, whole }) => (whole ? pages.get(role).includes(value) : new RegExp(`(?<![\\d.,])${value.replace(/[^\d]/g, '\\$&')}(?![\\d])`).test(pages.get(role).replace(/<(script|style)[^]*?<\/\1>|<[^>]*>/g, ' ')));
  const businesses = new Map(place.roles.map((r) => [r.name, r.business])), apartOf = (one, two) => Boolean(businesses.get(one) && businesses.get(two) && businesses.get(one) !== businesses.get(two));
  const open = known.get('nobody') ?? new Set(), given = (role) => new Map(reads(role).filter((a) => a.led !== false).map((a) => [a.url, a.body]));
  /* one hole that hands the second everybody would hide all the others: whoever is of the first alone is not known to the second by it */
  const knownBetween = new Map(), knownTo = (role, other) => {
    if (!apartOf(role, other)) return known.get(other);
    const pair = `${role}\n${other}`;
    if (!knownBetween.has(pair)) { const own = alone({ mine: given(role), theirs: given(other), open }); knownBetween.set(pair, new Set([...known.get(other)].filter((v) => !own.has(v)))); }
    return knownBetween.get(pair);
  };
  const lists = new Map([...answers].map(([role, { all }]) => [role, [...all.values()].flatMap(listsIn)])), found = new Map(), jobs = [];
  for (const role of [...answers.keys()].filter((r) => r !== 'nobody')) for (const other of [...answers.keys()].filter((r) => r !== role)) {
    const apart = apartOf(role, other), own = new Set(reads(other).filter((a) => a.led !== false).map((a) => a.url)), byAddress = new Set(reads(other).filter((a) => a.led === false).map((a) => a.url)), forms = new Map();
    const add = (answer, how) => {
      const form = templateOf(answer.url);
      if (own.has(answer.url) || (forms.get(form) ?? 0) >= A_FORM) return;
      forms.set(form, (forms.get(form) ?? 0) + 1);
      jobs.push({ role, other, answer, form, how, apart });
    };
    for (const answer of reads(role)) { const how = whyNot({ answer, role: other, visits, byAddress }) ?? (apart && answer.led !== false ? 'business' : null); if (how) add(answer, how); }
    const refused = new Set(visits.filter((v) => v.role === other).flatMap((v) => v.calls ?? []).filter((c) => c.method === 'GET' && [401, 403].includes(c.status)).map((c) => new URL(c.url).pathname));
    if (other !== 'nobody') for (const { answer, how } of notTheirs({ reads: reads(role), firstLists: lists.get(role), ownLists: lists.get(other), refused })) add(answer, how);
  }
  /* a link with a secret in it, which opens for whoever holds it, was made to be handed over. One that is closed to a stranger was not */
  const asStranger = new Map(), strangerGets = (url) => { if (!asStranger.has(url)) asStranger.set(url, ask({ url, state: null, auth: {} })); return asStranger.get(url); };
  const secrets = new Map();
  for (const url of new Set([...answers.values()].flatMap(({ all }) => [...all.values()].map((a) => a.url)))) secrets.set(templateOf(url), [...(secrets.get(templateOf(url)) ?? []), ...secretsIn(url)]);
  const handedOver = async (url, first) => { if (!secretsIn(url).some((one) => !isSeries(one, secrets.get(templateOf(url)) ?? []))) return false; const said = await strangerGets(url); return Boolean(said) && cameBack(first, said, new Set()).length > 0; };
  const keep = (at, { role, other, form, url, way, whose }, { how, sums }, back, probe) => {
    const what = `leak: GET ${form} as ${other}`, seen = visits.find((v) => v.role === whose && v.url === way), kept = found.get(what);
    const of = [...new Set([...(kept?.of ?? []), role])], heavier = kept && ((how === 'business' && kept.how !== how) || (kept.sums && !sums));
    if (kept && !heavier) { kept.of = of; return; }
    found.set(what, {
      at, kind: 'leak', what, words: '', more: [], how, ...(sums ? { sums } : {}), of, fields: [...new Set(back.map((v) => v.key))].filter(Boolean).slice(0, 8),
      places: [{ screen: templateOf(way), title: seen?.title ?? '', role: other, device: seen?.device ?? 'computer', language: seen?.language ?? '', url, source: 'other' }],
      probe: { role, other, url, ...probe },
    });
  };
  /* what lies between two businesses is asked first: it is the heaviest, and there is an end to the questions */
  jobs.sort((a, b) => b.apart - a.apart);
  await inLanes(jobs.slice(0, MOST), lanes, async ({ role, other, answer, form, how, apart }) => {
    const first = answer.body ?? await ask({ url: answer.url, state: states.get(role), auth: answers.get(role).auth });
    if (!first || await handedOver(answer.url, first)) return;
    const said = await ask({ url: answer.url, state: other === 'nobody' ? null : states.get(other), auth: other === 'nobody' ? {} : answers.get(other).auth });
    if (!said) return;
    const back = cameBack(first, said, knownTo(role, other)).filter((v) => !onPage(other, v)), is = weigh({ how, apart }, back);
    if (!is) return;
    /* what a stranger gets as well is no matter between two businesses: it is told as the stranger's, or it is for everybody */
    if (is.how === 'business') { const stranger = await strangerGets(answer.url); if (stranger && cameBack(first, stranger, new Set()).some(ofOnePerson)) return; }
    keep(jobs.findIndex((j) => j.answer === answer && j.role === role && j.other === other), { role, other, form, url: answer.url, way: answer.way, whose: role }, is, back, { how, apart, known: knownTo(role, other) });
  });
  for (const role of answers.keys()) for (const other of answers.keys()) if (apartOf(role, other)) {
    for (const { url, back, ...is } of shared({ mine: given(role), theirs: given(other), open })) {
      const stranger = await strangerGets(url);
      if (stranger && back.some((v) => valuesIn(stranger).has(v.value))) continue;
      keep(jobs.length, { role, other, form: templateOf(url), url, way: reads(other).find((a) => a.url === url).way, whose: other }, is, back, { shared: is.against ?? url, open });
    }
  }
  return [...found.values()].sort((a, b) => a.at - b.at).map(({ at, ...f }) => f);
}

/** One hole is one thing to tell, by how many roles ever it is open. What is open to another business, or to a stranger, stands by itself, and first. */
export function joined(found) {
  const all = new Map();
  for (const { what, ...f } of found) {
    const to = { stranger: ' to whoever did not sign in', business: ' to another business', both: ' to another business' }[f.how] ?? '', name = what.replace(/ as [^/]*$/, '') + to, kept = all.get(name);
    if (!kept) { all.set(name, { ...f, what: name, of: [...f.of], fields: [...f.fields], places: [...f.places] }); continue; }
    kept.places.push(...f.places);
    if (!f.sums) delete kept.sums;
    if (f.how === 'business') kept.how = f.how;
    for (const key of ['of', 'fields']) for (const one of f[key]) if (!kept[key].includes(one)) kept[key].push(one);
  }
  const heavy = (f) => (f.sums ? -1 : ['both', 'stranger', 'business'].indexOf(f.how) + 1);
  return [...all.values()].sort((a, b) => heavy(b) - heavy(a));
}

/** The same, twice more: each time both come in anew, at another copy when there is one, the first is asked and then the other. */
export async function leaksAgain({ browser, place, found, states }) {
  const back = new Map(found.map((f) => [f, 0])), tried = new Map(found.map((f) => [f, 0]));
  for (const turn of found.length ? [0, 1] : []) {
    const copy = place.again.length ? Math.min(turn + 1, place.again.length) : 0, address = [place.address, ...place.again][copy], tag = `-leak-${turn}`, came = new Map();
    for (const name of new Set(found.flatMap((f) => [f.probe.role, f.probe.other]))) {
      if (name === 'nobody') { came.set(name, { state: null, auth: {} }); continue; }
      const role = place.roles.find((r) => r.name === name), context = `${name}-computer${place.languages[0].name ? `-${place.languages[0].name}` : ''}${tag}`;
      try {
        const { state } = await comeIn({ browser, place, role, devices: ['computer'], language: place.languages[0], copy, tag, from: copy === 0 && !role.in ? states.get(name) : null });
        const [seen] = await browser.visits(context, [{ url: address }]);
        came.set(name, { state: state ?? await browser.stateOf(context), auth: seen?.auth ?? {} });
        await browser.leave(context);
      } catch (error) { if (error.dead) throw error; }
    }
    for (const f of found.filter((x) => back.get(x) === turn)) {
      const one = came.get(f.probe.role), two = came.get(f.probe.other), url = moveTo(f.probe.url, place.address, address);
      if (!one || !two) continue;
      if (f.probe.shared) {
        const mine = new Map(), theirs = new Map();
        for (const from of new Set([moveTo(f.probe.shared, place.address, address), url])) for (const [who, all] of [[one, mine], [two, theirs]]) { const said = await ask({ url: from, ...who }); if (said) all.set(from, said); }
        if (!mine.size) continue;
        tried.set(f, tried.get(f) + 1);
        if (shared({ mine, theirs, open: f.probe.open }).some((s) => s.url === url)) back.set(f, back.get(f) + 1);
        continue;
      }
      const first = await ask({ url, ...one });
      if (!first) continue;
      tried.set(f, tried.get(f) + 1);
      const said = await ask({ url, ...two });
      if (said && weigh(f.probe, cameBack(first, said, f.probe.known))) back.set(f, back.get(f) + 1);
    }
  }
  const plain = ({ probe, ...f }) => f, rest = found.filter((f) => back.get(f) < 2);
  return { told: found.filter((f) => back.get(f) === 2).map(plain), once: rest.filter((f) => tried.get(f) > back.get(f)).map(plain), untried: rest.filter((f) => tried.get(f) === back.get(f)).map(plain) };
}
