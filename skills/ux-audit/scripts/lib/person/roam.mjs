// `roam`: by itself, over every page that a signed-in member can reach by links. It opens and never presses.
import { chmodSync, copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { noteActs } from './acts.mjs';
import { DEVICES, UsageError } from './args.mjs';
import { controlsHere } from './controls.mjs';
import { hideSecret } from './page.mjs';
import { leave, lookPage, visit, visits } from './roam-page.mjs';
import { actsOf, addressOf, beside, findings, group, keyOf, kindOf, nextOf, shape, table } from './signs.mjs';
import { folder, lines as logLines, home, lastOf, readJson, writeJson } from './store.mjs';
import { left } from './tool.mjs';

/* a table is never written over: the next walk takes the next name, and --more goes on in the newest */
const fileOf = (run, member, n) => join(run, 'tables', `roam-${member}${n > 1 ? `-${n}` : ''}.json`);
const countOf = (run, member) => { let n = 0; while (existsSync(fileOf(run, member, n + 1))) n += 1; return n; };
const newest = (run, member) => readJson(fileOf(run, member, countOf(run, member)));
/* of a command's time, what is kept for closing the tab and writing */
const REST = 6000;

export const REAL = 'roam is not for a place that is said to be real, nor for a business of the check inside a living system: it opens every page by itself, at a pace that people there would feel';

/** `--beside`: two lists of one run held against each other. */
export function roamBeside(o) {
  const run = lastOf(o.member, o)?.run;
  if (!run) throw new UsageError(`no record of ${o.member}`);
  const read = (member) => newest(run, member);
  const missing = [o.member, o.beside].find((m) => !read(m));
  if (missing) throw new UsageError(`there is no list of ${missing} in this run yet: roam ${missing} first`);
  return beside(o.member, read(o.member), o.beside, read(o.beside));
}

/** `ask(function, order, fns)` runs in the browser of the member and gives its answer, or null. */
export async function roam(who, o, ask) {
  folder(who.run, 'tables');
  const kept = o.more ? newest(who.run, who.member) : null;
  const file = fileOf(who.run, who.member, countOf(who.run, who.member) + (kept ? 0 : 1));
  const sizes = (o.sizes ?? 'computer,phone').split(',').map((s) => ({ width: DEVICES[s].width, height: DEVICES[s].height }));
  const most = o.most ?? kept?.most ?? 80;
  const state = kept ?? { command: 'roam', member: who.member, where: '/', at: new Date().toISOString(), steps: 0, differs: [], look: [], pages: [], queue: [], skipped: [], known: {}, lines: [] };
  state.most = most;
  const done = new Set([...state.pages.map((p) => p.url), ...Object.values(state.known)]);
  const queued = new Set(state.queue.map((q) => q.url));
  const seen = new Map();
  for (const p of state.pages) seen.set(p.kind, (seen.get(p.kind) ?? 0) + 1);
  const doorLog = join(home(), 'work', who.session, 'held.jsonl');

  /* where the walk begins */
  const found = (url) => {
    state.queue.push({ url: addressOf(url), from: [] });
    queued.add(addressOf(url));
  };
  const start = await ask('async (page) => page.context().pages().at(-1).url()');
  if (!start || !who.origins.includes(new URL(start).origin)) { if (!kept) throw new UsageError(`${who.member} does not stand on a page of the product now`); } else if (!kept) { found(start); const url = new URL(start); state.where = `${url.pathname}${url.search}${url.hash}`; }

  let asked = 0;
  let note = null;
  let atOnce = 6;
  const temp = join(folder(home(), 'work', who.session), 'roam');
  /* who is next: one of each kind before a second */
  const take = (n) => {
    const picked = [];
    const counted = new Map(seen);
    while (state.queue.length && picked.length < n) {
      const [next] = state.queue.splice(nextOf(state.queue, counted), 1);
      queued.delete(next.url);
      if (done.has(next.url)) continue;
      picked.push(next);
      counted.set(kindOf(next.url), (counted.get(kindOf(next.url)) ?? 0) + 1);
    }
    return picked;
  };
  const write = () => writeJson(file, Object.assign(state, { steps: state.pages.length }, shape(state.lines, who.run)));
  const putBack = (list) => { state.queue.unshift(...list); for (const q of list) queued.add(q.url); };
  try {
    walking: while (state.queue.length && state.pages.length < most && left() > REST + 10_500) {
      const batch = take(Math.min(atOnce, most - state.pages.length));
      if (!batch.length) break;
      mkdirSync(temp, { recursive: true });
      const heldBefore = logLines(doorLog).length;
      const answer = await ask(visits, { urls: batch.map((b) => b.url), sizes, lasts: Math.min(15_000, left() - REST), shot: join(temp, 'page') }, { visit, lookPage, controlsHere, hideSecret });
      const held = logLines(doorLog).length - heldBefore;
      if (!answer) {
        await ask(leave);
        /* one of them does not answer: they are asked one by one, and the command's own time running short is no sign */
        if (left() < REST + 2000 || batch.length > 1) { putBack(batch); atOnce = 1; continue; }
      } else putBack(batch.slice(answer.length));
      /* none had its full time: the next command begins with it */
      if (answer && !answer.length) break;
      for (const [i, next] of batch.slice(0, answer?.length ?? 1).entries()) {
      const got = answer?.[i];
      if (got?.file) { done.add(next.url); state.skipped.push({ url: next.url, words: next.from[0]?.words ?? '', why: 'a file' }); continue; }
      let page;
      if (!got || got.failed) {
        /* the command's own time ran short: the page stays for the next one */
        page = { url: next.url, status: 0, title: '', from: next.from, links: [], signs: [{ sign: 'waiting', what: got ? `the page did not open: ${got.failed}` : 'the page did not answer', hard: true }] };
      } else {
        const url = addressOf(got.url);
        if (!who.origins.includes(new URL(url).origin)) { done.add(next.url); continue; }
        if (url !== next.url) { state.known[next.url] = next.url; done.add(next.url); if (done.has(url)) continue; }
        noteActs(who, { controls: got.controls ?? undefined });
        const [first] = got.looks;
        const signIn = url !== next.url && first.password && !state.pages[0]?.password;
        asked = signIn ? asked + 1 : 0;
        if (asked >= 3) { note = `three pages in a row asked to sign in: the sign-in of ${who.member} seems to have ended. Sign in again, then roam ${who.member} --more`; putBack(batch.slice(i)); break walking; }
        const union = (key) => [...new Set(got.looks.flatMap((l) => l[key]))];
        const errors = got.errors.map((e) => { const from = e.stack.match(/https?:\/\/[^/\s)]+/g) ?? []; return { text: e.text, other: from.length > 0 && !from.some((at) => who.origins.includes(at)) }; });
        const look = {
          url, status: got.status, took: got.took, title: first.title, texts: first.texts, links: [], errors, held,
          bad: got.bad.filter((b) => who.origins.includes(new URL(b.url).origin)),
          broken: got.broken.filter((src) => src.startsWith('data:') || who.origins.includes(new URL(src).origin)).map((src) => (src.startsWith('data:') ? 'written into the page' : new URL(src).pathname)),
          empty: first.empty, waiting: first.waiting, sideways: got.looks.some((l) => l.sideways), dir: first.dir, lang: first.lang,
          ...Object.fromEntries(['pale', 'cut', 'over', 'nameless', 'small', 'dead'].map((key) => [key, union(key)]))
        };
        const links = [];
        const out = new Set();
        for (const link of got.looks.flatMap((l) => l.links)) {
          let to;
          try { to = addressOf(link.url); } catch { continue; }
          if (!/^https?:/.test(to) || !who.origins.includes(new URL(to).origin) || out.has(to)) continue;
          out.add(to);
          const why = link.does ?? actsOf({ words: link.words, url: to });
          if (why) { if (!state.skipped.some((s) => s.url === to)) state.skipped.push({ url: to, words: link.words, why, on: url }); continue; }
          links.push({ url: to, words: link.words });
          const already = state.pages.find((p) => p.url === to) ?? state.queue.find((q) => q.url === to);
          if (already) { if (already.from.length < 5) already.from.push({ page: url, words: link.words }); } else if (!done.has(to) && !queued.has(to)) { state.queue.push({ url: to, from: [{ page: url, words: link.words }] }); queued.add(to); }
        }
        page = { url, status: got.status, title: first.title, dir: first.dir, lang: first.lang, password: first.password || undefined, took: got.took, from: next.from, links, signs: findings(look) };
      }
      page.kind = kindOf(page.url);
      state.pages.push(page);
      done.add(page.url);
      seen.set(page.kind, (seen.get(page.kind) ?? 0) + 1);
      state.lines = group(state.pages, state.lines);
      /* a sign that is new takes the picture that was made while it stood on the screen */
      for (const line of state.lines.filter((l) => l.hard && !l.picture && page.signs.some((s) => keyOf(s) === keyOf(l)))) {
        const from = (line.sign === 'wide' && got?.shots?.wide) || got?.shots?.first;
        if (!from || !existsSync(from)) continue;
        line.picture = join(folder(who.run, 'shots'), `roam-${who.member}-${line.id}.png`);
        copyFileSync(from, line.picture);
        chmodSync(line.picture, 0o600);
      }
      }
      rmSync(temp, { recursive: true, force: true });
      write();
    }
  } finally {
    await ask(leave);
    rmSync(temp, { recursive: true, force: true });
  }
  state.queue = state.queue.filter((q) => !done.has(q.url));
  write();
  const said = table({ ...state, most, file });
  return note ? [note, ...said] : said;
}
