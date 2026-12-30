// What was odd, as groups: one fault on five screens is one. And every group tried again, twice, before it is told.
import { moveTo, templateOf } from './address.mjs';
import { askNowhere } from './nowhere.mjs';
import { KINDS, oddOf } from './odd.mjs';
import { STRONG, comeIn, inLanes } from './walk.mjs';

const same = (words) => words.replace(/\d+/g, 'N');
/** What a call says is itself wherever it was made. What stands on a screen is the same when the screen is, or the words are. */
const EVERYWHERE = ['server', 'failed', 'refused', 'faint', 'deadlink', 'leak'];

export function groupsOf(visits, find = oddOf) {
  const groups = [];
  for (const seen of visits) {
    const screen = templateOf(seen.url);
    for (const { kind, what, words, more = [], unsure, ...rest } of find(seen)) {
      let group = groups.find((g) => g.what === what && !!g.unsure === !!unsure && (EVERYWHERE.includes(kind) || g.places.some((p) => p.screen === screen) || (words && same(words) === same(g.words))));
      if (!group) groups.push(group = { kind, what, words, more: [], ...rest, ...(unsure ? { unsure } : {}), places: [] });
      for (const w of [words, ...more]) if (w && w !== group.words && !group.more.includes(w) && group.more.length < 4) group.more.push(w);
      if (!group.places.some((p) => p.screen === screen && p.role === seen.role && p.device === seen.device && p.language === seen.language)) {
        group.places.push({ screen, title: seen.title ?? '', role: seen.role, device: seen.device, language: seen.language, url: seen.url, source: seen.source, ...(seen.press ? { press: seen.press } : {}), ...(kind === 'deadlink' && seen.link ? { link: seen.link } : {}) });
      }
    }
  }
  const weight = (g) => KINDS.indexOf(g.kind);
  return groups.sort((a, b) => weight(a) - weight(b) || b.places.length - a.places.length).map((g, i) => ({ id: `Q${i + 1}`, ...g }));
}

/**
 * Every group is looked for again, twice, each time in a fresh browser and at another copy of the product when there is one. What came both times
 * is told, what did not come is `once`, and what could not be tried (its role did not come in there, the page did not answer) is `untried`.
 * The second time a picture is taken, with a ring where it stands. `thrown` are the screens that throw a role out: after them it comes in again.
 */
export async function tryAgain({ browser, place, groups, states, thrown = new Map(), find = oddOf, lanes = 4, say = () => undefined }) {
  const pictures = new Map(), failed = new Set();
  for (const group of groups) Object.assign(group, { back: 0, tried: 0 });
  for (const turn of [0, 1]) {
    const copy = place.again.length ? Math.min(turn + 1, place.again.length) : 0, address = [place.address, ...place.again][copy], contexts = new Map();
    for (const group of groups.filter((g) => g.back === turn)) {
      const elsewhere = (p) => !!p.link && p.link.device !== p.device, at = [...group.places].sort((a, b) => STRONG.indexOf(a.source) - STRONG.indexOf(b.source) || elsewhere(a) - elsewhere(b))[0], key = `${at.role} ${at.device} ${at.language}`;
      if (!contexts.has(key)) contexts.set(key, { ...at, jobs: new Map() });
      const { jobs } = contexts.get(key), to = moveTo(at.url, place.address, address);
      /* a link that leads nowhere is pressed where it stands. In a place that real people use nothing is pressed */
      const link = place.trial && at.link ? { path: at.link.path, href: moveTo(at.link.href, place.address, address) } : undefined, press = link ? at.link.press : at.press, url = link ? moveTo(at.link.url, place.address, address) : to;
      const job = `${url} ${press?.path ?? ''} ${link ? `${link.path} ${link.href}` : ''}`;
      if (!jobs.has(job)) jobs.set(job, { url, to, press, link, source: at.source, throws: thrown.get(at.role)?.includes(at.screen), groups: [] });
      jobs.get(job).groups.push(group);
    }
    await inLanes([...contexts.values()], place.trial ? lanes : 1, async ({ role: name, device, language: spoken, jobs }) => {
      const role = place.roles.find((r) => r.name === name), language = place.languages.find((l) => l.name === spoken), tag = `-again-${turn}`, stranger = name === 'nobody';
      const context = [name, device, spoken].filter(Boolean).join('-') + tag, wait = [...jobs.values()].sort((a, b) => !!a.throws - !!b.throws);
      const enter = () => comeIn({ browser, place, role, devices: [device], language, copy, tag, from: copy === 0 && !role.in ? states?.get(name) : null });
      try {
        await enter();
        const lost = wait.filter((j) => j.groups.some((g) => g.drawn)).map((j) => j.to), nowhere = lost.length ? await askNowhere({ browser, name: context, address, urls: lost, options: { stranger } }) : null;
        if (stranger && nowhere) await enter();
        while (wait.length) {
          const some = wait.splice(0, place.trial && !wait[0].throws ? 4 : 1);
          let came;
          try { came = await browser.visits(context, some.map((j) => ({ url: j.url, press: j.press, ...(j.link ? { link: j.link } : {}), shots: turn ? [...new Set(j.groups.map((g) => g.what))] : [] })), { stranger }); } catch (error) { if (error.dead) throw error; came = [{ stuck: true }]; }
          for (const [i, seen] of came.entries()) {
            const { to, source, groups: of } = some[i], drawn = of.some((g) => g.drawn);
            const odd = find({ role: name, device, language: spoken, source, url: to, calls: [], errors: [], console: [], outside: [], held: [], odd: [], ...(drawn ? { link: true, none: !seen.unled && nowhere.is(to, seen) } : {}), ...seen });
            for (const group of of) {
              const found = odd.some((o) => o.what === group.what && !o.unsure);
              if (found || seen.status) group.tried += 1;
              if (!found) continue;
              group.back += 1;
              if (seen.pictures?.[group.what]) pictures.set(group, seen.pictures[group.what]);
            }
          }
          wait.unshift(...some.slice(came.length));
          const last = came.at(-1);
          if (wait.length && (last.stuck || last.gone || some[0].throws || (stranger && last.at !== some[came.length - 1].url))) await enter();
          if (!place.trial) await new Promise((r) => { setTimeout(r, 700); });
        }
        await browser.leave(context);
      } catch (error) {
        if (error.dead) throw error;
        if (!failed.has(name)) say(`${name} did not come in at ${address}, so what they met could not be tried again there: ${error.message}`);
        failed.add(name);
      }
    });
  }
  const told = groups.filter((g) => g.back === 2), rest = groups.filter((g) => g.back < 2);
  return { told, once: rest.filter((g) => g.tried > g.back), untried: rest.filter((g) => g.tried === g.back), pictures, failed: [...failed] };
}
