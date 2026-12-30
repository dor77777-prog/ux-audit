// The walk: every role on every device comes to every screen that anybody can come to.
import { readJson } from '../../../ux-audit/scripts/lib/base.mjs';
import { isLeaving, parentOf, templateOf } from './address.mjs';
import { askNowhere, isBare } from './nowhere.mjs';
import { fillWays } from './ways.mjs';

/** How somebody came to a screen, the strongest first. `beside` is a link that stands on a screen to which the role came by its address alone. */
export const STRONG = ['start', 'given', 'link', 'opens', 'beside', 'code', 'number', 'other'];
const LED = STRONG.slice(0, STRONG.indexOf('code')), BY_ADDRESS = STRONG.slice(STRONG.indexOf('beside'));
const stronger = (a, b) => STRONG.indexOf(a) < STRONG.indexOf(b);

/** Which screens still wait for a visit. The same screen with other data is gone to until two look the same, four times at the most; brothers under one path until four do. */
export function newQueue() {
  const known = new Map(), forms = new Map(), parents = new Map();
  let skipped = 0;
  const at = (map, key) => { if (!map.has(key)) map.set(key, { out: 0, shapes: [] }); return map.get(key); };
  const roots = (parent) => /^\/?(#\/?)?$/.test(parent);
  const enough = (way) => {
    const form = at(forms, way.template), s = form.shapes, taken = s.length + form.out;
    const two = way.template.includes('*') || way.template.includes('?');
    if (!two && taken >= 1) return true;
    if (two && (taken >= 4 || (s.length >= 2 && s.at(-1) === s.at(-2)))) return true;
    if (two && taken >= 2 && form.out) return true;
    const parent = at(parents, way.parent), most = roots(way.parent) ? 8 : 4;
    return !two && ['link', 'beside'].includes(way.source) && parent.shapes.length + parent.out >= most && new Set(parent.shapes).size <= 1;
  };
  return {
    add({ url, source, words, ...more }) {
      const key = url + (more.press ? ` ${more.press.path}` : ''), old = known.get(key);
      if (old) { if (stronger(source, old.source) || (source === old.source && more.link && !old.link)) Object.assign(old, { source, words, ...(more.link ? { from: more.from, link: more.link } : {}) }); return false; }
      const template = templateOf(url) + (more.press ? ` > ${more.press.of}` : '');
      known.set(key, { url, source, words, ...more, key, template, parent: more.press ? template : parentOf(template), state: 'waits' });
      return true;
    },
    next(most) {
      const some = [];
      for (const way of [...known.values()].filter((w) => w.state === 'waits').sort((a, b) => STRONG.indexOf(a.source) - STRONG.indexOf(b.source))) {
        if (some.length >= most) break;
        const form = at(forms, way.template), parent = at(parents, way.parent);
        if (enough(way)) {
          /* what is still being looked at decides later */
          if (!form.out && !parent.out) { way.state = 'same'; skipped += 1; }
          continue;
        }
        way.state = 'out'; form.out += 1; parent.out += 1;
        some.push(way);
      }
      if (some.length || ![...known.values()].some((w) => w.state === 'waits')) return some;
      return [...known.values()].some((w) => w.state === 'out') ? some : this.next(most);
    },
    done({ url, press }, shape) {
      const way = known.get(url + (press ? ` ${press.path}` : ''));
      way.state = 'done';
      for (const kept of [at(forms, way.template), at(parents, way.parent)]) { kept.out -= 1; kept.shapes.push(shape); }
    },
    /** It was not looked at after all, and waits again. */
    back({ url, press }) {
      const way = known.get(url + (press ? ` ${press.path}` : ''));
      way.state = 'waits';
      for (const kept of [at(forms, way.template), at(parents, way.parent)]) kept.out -= 1;
    },
    wayOf: (url) => known.get(url),
    sourceOf: ({ url, press }) => known.get(url + (press ? ` ${press.path}` : ''))?.source,
    all: () => [...known.values()],
    left: () => [...new Set([...known.values()].filter((w) => w.state === 'waits').map((w) => w.template))],
    same: () => skipped,
  };
}

/** The lists in an answer, each with the numbers of what is in it: from them come the addresses of single things. */
export function listsIn({ type, url, body }) {
  if (type !== 'json') return [];
  let said;
  try { said = JSON.parse(body); } catch { return []; }
  const found = [], path = new URL(url).pathname;
  const look = (at, key, deep) => {
    if (deep > 4 || !at || typeof at !== 'object') return;
    if (Array.isArray(at)) {
      const ids = at.map((row) => row?.id ?? row?._id ?? row?.uuid ?? row?.slug).filter((id) => ['string', 'number'].includes(typeof id)).map(String);
      if (ids.length) found.push({ path, key, ids: [...new Set(ids)].slice(0, 200) });
      return;
    }
    for (const [name, value] of Object.entries(at)) look(value, name, deep + 1);
  };
  look(said, '', 0);
  return found;
}

const byDevice = (role, device, language) => [role, device, language].filter(Boolean).join('-');
const REENTER = 3;

/** Opens the contexts of one role: by its state, or by its steps on the first device and by what these gave on the others. Says what lets it in from now on, and where its steps ended. */
export async function comeIn({ browser, place, role, devices, language, copy = 0, tag = '', from = null }) {
  const address = [place.address, ...place.again][copy], state = role.states?.[copy] ? moved(readJson(role.states[copy]), place.address, address) : null;
  const common = { address, places: placesFor(place), locale: language.locale };
  let given = from ?? state, at = null;
  for (const [i, device] of devices.entries()) {
    const name = byDevice(role.name, device, language.name) + tag, steps = [...(given ? [] : role.in ?? []), ...language.in];
    const came = await browser.enter({ name, device, state: given, steps, ...common });
    if (i === 0 && steps.length) at = came?.at;
    if (i === 0 && !given && role.in) given = await browser.stateOf(name);
  }
  return { state: given, at };
}
export const placesFor = (place) => Object.fromEntries(Object.entries(place.places).map(([origin, said]) => [origin, { level: said.is === 'trial' ? 'trial' : 'look' }]));

/** A state that was saved at one copy, for another: what the browser keeps by the address moves with it. */
export function moved(state, from, to) {
  const a = new URL(from), b = new URL(to);
  return { cookies: (state.cookies ?? []).map((c) => (c.domain.replace(/^\./, '') === a.hostname ? { ...c, domain: b.hostname } : c)), origins: (state.origins ?? []).map((o) => (o.origin === a.origin ? { ...o, origin: b.origin } : o)) };
}

/**
 * Every role on every device: first the ways that are its own, then those that only others have. Returns the visits, what each role was answered
 * (in memory alone), what was not reached, and who did not come in or was thrown out.
 */
export async function walk({ browser, place, ways = [], devices = ['computer', 'phone'], minutes = 10, most = 80, lanes = 4, iphone = false, say = () => undefined }) {
  const until = Date.now() + minutes * 60_000, visits = [], answers = new Map(), queues = new Map(), roles = new Map(), first = place.languages[0];
  const origin = new URL(place.address).origin, batch = place.trial ? 5 : 1;
  const late = () => Date.now() > until || !!browser.tired?.();
  let strange = new Map();

  const keep = (role, device, language, way, seen) => {
    const { answers: came = [], auth, pictures, links, language: spoken, ...rest } = seen, of = answers.get(role.name);
    if (auth && Object.keys(auth).length) of.auth = auth;
    const led = LED.includes(queues.get(role.name).sourceOf({ url: way.url }) ?? way.source);
    for (const a of came) { const key = `${a.method} ${a.url} ${a.post ?? ''}`, old = of.all.get(key); if (!old || (led && !old.led)) of.all.set(key, { ...a, way: way.url, led }); }
    const kept = { role: role.name, device, language: language.name, url: way.url, source: way.source, words: way.words, ...(way.press ? { press: way.press } : {}), calls: [], errors: [], console: [], outside: [], dialogs: [], held: [], odd: [], links: links ?? [], opens: [], ...(spoken ? { spoken } : {}), ...rest };
    if (kept.at && kept.status && kept.status < 400 && !way.press && templateOf(kept.at) !== templateOf(way.url)) kept.landed = templateOf(kept.at);
    /* under this address it was shown its first screen: that is where it was sent to, whatever stands in the line of the address */
    const home = roles.get(role.name).start.get(device), shown = ['start', 'given', 'link'].includes(way.source) && role.name !== 'nobody';
    if (!kept.landed && !way.press && home && language === first && kept.shape === home && templateOf(way.url) !== templateOf(place.address) && !shown) kept.landed = templateOf(place.address);
    visits.push(kept);
    return kept;
  };

  const oneRole = async (role, language, second) => {
    const now = roles.get(role.name), queue = queues.get(role.name), stranger = role.name === 'nobody', before = now.visited;
    const on = second === 'iphone' ? ['iphone'] : second === 'others' ? devices.slice(0, 1) : devices;
    const harvest = (kept, device) => {
      /* where it led to is looked at by itself, by its own address: what a stranger was given on the way is not theirs */
      if (kept.landed) { if (templateOf(kept.at) === kept.landed) queue.add({ url: kept.at, source: 'link' }); return; }
      for (const link of kept.links) {
        const url = new URL(link.href);
        if (url.origin !== origin || link.no || link.part || link.file) continue;
        if (isLeaving(link.href, link.words)) { now.left.add(templateOf(link.href)); continue; }
        queue.add({ url: link.href, source: BY_ADDRESS.includes(queue.sourceOf({ url: kept.url })) ? 'beside' : 'link', words: link.words, from: { screen: templateOf(kept.url), title: kept.title ?? '' }, link: { url: kept.url, path: link.path, href: link.href, device, ...(kept.press ? { press: kept.press } : {}) } });
      }
      if (!kept.press && !second) for (const press of kept.opens) if (!isLeaving(kept.url, press.words)) queue.add({ url: kept.url, source: 'opens', words: press.words, press, only: device });
      const lists = [...answers.get(role.name).all.values()].flatMap(listsIn);
      for (const { way } of ways) if (way.includes('*')) for (const url of fillWays(way, lists, place.address)) queue.add({ url, source: 'number' });
    };
    /** One device over some ways. What did not come back waits again; a role that was thrown out comes in again. */
    const go = async (device, some) => {
      const name = byDevice(role.name, device, language.name), done = [];
      let list = some.filter((w) => !w.only || w.only === device);
      while (list.length && !now.lost.has(device) && !browser.tired?.()) {
        let came;
        try { came = await browser.visits(name, list.map(({ url, press }) => ({ url, press })), { stranger }); } catch (error) { if (error.dead) throw error; came = [{ stuck: true }]; }
        if (came.at(-1)?.tired) came.pop();
        if (!came.length) break;
        const looks = strange.get(device), out = !stranger && looks && now.start.get(device) !== looks ? came.findIndex((s) => s.shape === looks) : -1;
        let from = came.length, again = came.some((s) => s.stuck || s.gone) || (stranger && came.length < list.length) || (stranger && came.at(-1)?.at !== list[came.length - 1].url);
        if (out >= 0) {
          const [home] = await browser.visits(name, [{ url: place.address }]);
          if (home?.shape === looks) {
            from = out; again = true;
            const guilty = done.length || out ? [...done.map((d) => d.way), ...list][done.length + out - 1] : now.last.get(device);
            if (guilty) now.thrown.add(templateOf(guilty.url));
          }
        }
        for (let i = 0; i < from; i += 1) done.push({ way: list[i], seen: came[i] });
        now.last.set(device, done.at(-1)?.way);
        list = list.slice(from);
        if (again && list.length) {
          if ((now.again += stranger && !came.some((x) => x.stuck) ? 0 : 1) > REENTER * devices.length * 4) { now.lost.add(device); break; }
          try { await comeIn({ browser, place, role, devices: [device], language, from: stranger ? null : role.in ? null : now.state }); } catch (error) { now.lost.add(device); now.why = error.message; }
        }
        if (!place.trial) await new Promise((r) => { setTimeout(r, 700); });
      }
      return done.map(({ way, seen }) => keep(role, device, language, way, seen));
    };
    while (!late() && now.visited - before < most && on.some((d) => !now.lost.has(d))) {
      const some = queue.next(batch);
      if (!some.length) break;
      const came = await Promise.all(on.map((device) => go(device, some)));
      for (const way of some) {
        const kept = came.flat().filter((k) => k.url === way.url && k.press?.path === way.press?.path);
        if (!kept.length) { if (browser.tired?.()) queue.back(way); else queue.done(way, `nobody came to it ${way.key}`); continue; }
        queue.done(way, kept[0].landed ? `led to ${kept[0].landed}` : kept[0].shape ?? kept[0].status);
        now.visited += 1;
        if (!['others', 'iphone'].includes(second)) for (const k of kept) harvest(k, k.device);
      }
    }
  };

  /* a product may answer 200 to every way, and draw "not found" by itself: each role asks once for a way that surely is not there, and what looks the same is not there either */
  const findNowhere = async (role) => {
    const now = roles.get(role.name), queue = queues.get(role.name);
    for (const device of devices.filter((d) => !now.lost.has(d))) {
      const own = visits.filter((v) => v.role === role.name && v.device === device && v.language === first.name), may = own.filter((v) => !v.press && v.status < 400 && ['link', ...BY_ADDRESS].includes(queue.sourceOf(v)) && (place.trial || !isBare(v.url)));
      if (!may.length) continue;
      const seen = new Map(own.filter((v) => !v.press).map((v) => [v.url, v]));
      const nowhere = await askNowhere({ browser, name: byDevice(role.name, device, first.name), address: place.address, urls: may.map((v) => v.url), seen, options: { stranger: role.name === 'nobody' }, pause: async () => { if (!place.trial) await new Promise((r) => { setTimeout(r, 700); }); } });
      const none = new Set(may.filter((v) => v.url !== place.address && nowhere.is(v.url, v)).map((v) => v.url));
      for (const v of own) if (none.has(v.url)) v.none = true;
    }
  };

  const begin = async (role) => {
    queues.set(role.name, newQueue());
    answers.set(role.name, { all: new Map(), auth: {} });
    const now = { name: role.name, visited: 0, again: 0, start: new Map(), last: new Map(), lost: new Set(), thrown: new Set(), left: new Set() };
    roles.set(role.name, now);
    let at = null;
    try { ({ state: now.state, at } = await comeIn({ browser, place, role, devices, language: first })); } catch (error) {
      if (error.dead) throw error;
      now.why = error.message;
      return;
    }
    now.in = true;
    for (const device of devices) {
      const [home] = await browser.visits(byDevice(role.name, device, first.name), [{ url: place.address }]);
      if (home.tired) { now.in = false; now.why = 'the place refused, because it was asked too fast'; return; }
      now.start.set(device, home.shape);
    }
    const queue = queues.get(role.name);
    queue.add({ url: place.address, source: 'start' });
    if (at && new URL(at).origin === origin) queue.add({ url: at, source: 'given' });
    for (const page of place.pages) queue.add({ url: new URL(page, place.address).href, source: 'given' });
    for (const { way } of ways) if (!way.includes('*')) queue.add({ url: new URL(way[0] === '#' ? `/${way}` : way, place.address).href, source: 'code' });
  };

  const nobody = place.roles.find((r) => r.name === 'nobody'), people = place.roles.filter((r) => r !== nobody);
  await begin(nobody);
  strange = roles.get('nobody').start;
  await inLanes([nobody, ...people], place.trial ? lanes : 1, async (role) => {
    if (role !== nobody) await begin(role);
    const now = roles.get(role.name);
    if (!now.in) { say(`${role.name} did not come in: ${now.why}`); return; }
    await oneRole(role, first);
    await findNowhere(role);
    say(`${role.name}: ${now.visited} screens looked at`);
    if (!place.trial) for (const device of devices) await browser.leave(byDevice(role.name, device, first.name));
  });

  /* the ways of the others, by their address alone */
  if (place.trial) await inLanes([nobody, ...people].filter((r) => roles.get(r.name).in), lanes, async (role) => {
    const queue = queues.get(role.name), mine = new Set(queue.all().map((w) => w.template)), told = new Set();
    for (const v of visits) {
      const template = templateOf(v.url);
      if (v.role === role.name || v.press || v.landed || v.none || v.status >= 400 || mine.has(template) || told.has(template)) continue;
      told.add(template);
      queue.add({ url: v.url, source: 'other' });
    }
    await oneRole(role, first, 'others');
  });

  /* whoever is shown on every screen what a stranger is shown there did perhaps not come in */
  const form = (v) => `${v.device} ${v.url} ${v.press?.path ?? ''}`, strangers = new Map(visits.filter((v) => v.role === 'nobody').map((v) => [form(v), v.shape]));
  for (const { name } of people) { const own = visits.filter((v) => v.role === name); if (own.length && own.every((v) => strangers.get(form(v)) === v.shape)) roles.get(name).same = true; }

  /* once more over one screen of each form that a role came to by itself: in every other language, and on the phone of the other maker */
  const again = async (language, on, name) => inLanes([nobody, ...people].filter((r) => roles.get(r.name).in && !late()), place.trial ? lanes : 1, async (role) => {
    /* what throws a role out is not gone to here: whatever came after it would be seen as a stranger sees it */
    const { thrown } = roles.get(role.name), ways = [...new Map(visits.filter((v) => v.role === role.name && v.language === first.name && !v.press && !v.landed && !v.none && ['start', 'given', 'link', 'beside'].includes(v.source) && !(v.source === 'beside' && v.status >= 400)).filter((v) => !thrown.has(templateOf(v.url))).map((v) => [templateOf(v.url), v]).reverse()).values()].reverse();
    try { await comeIn({ browser, place, role, devices: on, language, from: role.in && language !== first ? null : roles.get(role.name).state }); } catch (error) { say(`${role.name} did not come in, ${name}: ${error.message}`); return; }
    const kept = queues.get(role.name);
    queues.set(role.name, newQueue());
    for (const { url, source } of ways) queues.get(role.name).add({ url, source: source === 'beside' ? source : 'link' });
    await oneRole(role, language, on[0] === 'iphone' ? 'iphone' : 'language');
    queues.set(role.name, kept);
    for (const device of on) await browser.leave(byDevice(role.name, device, language.name));
  });
  for (const language of place.languages.slice(1)) await again(language, devices, `in ${language.name}`);
  if (iphone) await again(first, ['iphone'], 'on an iPhone');

  /* what opens on a screen leads somebody there only as far as the screen itself does */
  for (const v of visits) {
    const queue = queues.get(v.role), screen = queue.sourceOf({ url: v.url }), way = queue.wayOf(v.url);
    if (roles.get(v.role).same) v.same = true;
    v.source = v.press && BY_ADDRESS.includes(screen) ? screen : queue.sourceOf(v) ?? v.source;
    if (way?.link && !v.press) Object.assign(v, { words: way.words, from: way.from, link: way.link });
  }
  /* a link to it may have been met only after it was looked at */
  for (const [role, { all }] of answers) for (const a of all.values()) a.led ||= LED.includes(queues.get(role).sourceOf({ url: a.way }));
  return {
    visits, answers,
    roles: [...roles.values()].map((r) => ({ name: r.name, in: !!r.in, visited: r.visited, ...(r.why ? { why: r.why } : {}), ...(r.same ? { same: true } : {}), ...(r.thrown.size ? { thrown: [...r.thrown] } : {}), ...(r.lost.size ? { lost: [...r.lost] } : {}) })),
    left: [...new Set([...queues.values()].flatMap((q) => q.left()))],
    alike: [...queues.values()].reduce((n, q) => n + q.same(), 0),
    states: new Map([...roles.values()].map((r) => [r.name, r.state])),
  };
}

/** Some at a time. */
export async function inLanes(all, many, work) {
  const wait = [...all];
  await Promise.all(Array.from({ length: Math.min(many, wait.length) }, async () => { while (wait.length) await work(wait.shift()); }));
}
