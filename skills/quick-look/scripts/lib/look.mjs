// One quick look from beginning to end: the walk, the groups, the two tries again, and what is kept of it.
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Problem, clock, writeJson } from '../../../ux-audit/scripts/lib/base.mjs';
import { templateOf } from './address.mjs';
import { groupsOf, tryAgain } from './again.mjs';
import { openFor, patient } from './browser.mjs';
import { joined, leaksAgain, leaksOf } from './others.mjs';
import { walk } from './walk.mjs';
import { waysInCode } from './ways.mjs';

export const DEVICES = ['computer', 'phone', 'iphone'];

export const screensOf = (visits) => {
  const all = new Map();
  for (const v of visits) {
    if (v.landed || v.none || [404, 410].includes(v.status) || v.source === 'other' || (v.status >= 400 && ['code', 'number'].includes(v.source)) || !(v.status || v.stuck)) continue;
    const screen = templateOf(v.url) + (v.press ? ` > ${v.press.words}` : ''), kept = all.get(screen) ?? { screen, title: v.title ?? '', roles: [], devices: [], languages: [] };
    all.set(screen, kept);
    for (const [list, one] of [[kept.roles, v.role], [kept.devices, v.device], [kept.languages, v.language]]) if (one && !list.includes(one)) list.push(one);
  }
  return [...all.values()].sort((a, b) => a.screen.localeCompare(b.screen));
};

export async function look({ place, run, minutes, most, devices = DEVICES, say }) {
  if (existsSync(path.join(run, 'quick.json'))) throw new Problem(`${run} holds a look already: name another folder`);
  mkdirSync(path.join(run, 'shots'), { recursive: true, mode: 0o700 });
  writeJson(path.join(run, 'run.json'), { quick: true, places: place.places }, 0o600);
  const from = Date.now(), ways = place.project ? waysInCode(place.project, place.avoid) : [];
  const { browser: opened, iphone } = await openFor({ folder: run, place, devices, say }), browser = patient(opened), on = devices.filter((d) => d !== 'iphone');
  const stop = () => { browser.close().finally(() => process.exit(130)); };
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, stop);
  try {
    say(`${place.roles.length} roles, ${ways.length} ways read in the code${place.trial ? '' : `; a place that real people use: it is only looked at${place.word ? ` (${place.word}. A place for trying by now? audit.mjs place URL --is trial --says "…")` : ''}`}`);
    const walked = await walk({ browser, place, ways, devices: on, iphone, minutes, most, say }), judged = walked.visits.filter((v) => !v.landed || v.none);
    const all = groupsOf(judged), unsure = all.filter((g) => g.unsure);
    say(`${walked.visits.length} visits; ${all.length - unsure.length} odd things are tried again, twice`);
    const leaks = await leaksOf({ place, ...walked }), leaked = await leaksAgain({ browser, place, found: leaks, states: walked.states });
    const again = await tryAgain({ browser, place, groups: all.filter((g) => !g.unsure), states: walked.states, thrown: new Map(walked.roles.map((r) => [r.name, r.thrown])), say });
    for (const kind of ['told', 'once', 'untried']) again[kind] = [...joined(leaked[kind]), ...again[kind]];
    const plain = ({ back, tried, box, path: at, drawn, ...g }) => ({ ...g, places: g.places.map(({ press, link, ...p }) => ({ ...p, ...(press ? { opened: press.words } : {}) })) });
    const nameless = (some) => some.map(plain).map(({ id, ...g }) => g);
    const groups = again.told.map((g, i) => {
      const id = `Q${i + 1}`, png = again.pictures.get(g);
      if (png) writeFileSync(path.join(run, 'shots', `${id}.png`), Buffer.from(png, 'base64'), { mode: 0o600 });
      return { ...plain(g), id, ...(png ? { shot: `shots/${id}.png` } : {}) };
    });
    const made = {
      version: 1, at: clock().minute, address: place.address, trial: place.trial, fresh: place.again.length, minutes: Math.round((Date.now() - from) / 6000) / 10, visits: walked.visits.length,
      roles: walked.roles, devices: [...on, ...(iphone ? ['iphone'] : [])], ...(devices.includes('iphone') && !iphone ? { no_iphone: place.trial ? 'missing' : 'real' } : {}), languages: place.languages.map((l) => l.name).filter(Boolean), screens: screensOf(walked.visits), groups,
      once: nameless(again.once), untried: nameless(again.untried), unsure: nameless(unsure), left: walked.left, alike: walked.alike, ...(browser.haste().times ? { haste: browser.haste() } : {}),
    };
    writeJson(path.join(run, 'quick.json'), made, 0o600);
    return made;
  } finally {
    for (const signal of ['SIGINT', 'SIGTERM']) process.removeListener(signal, stop);
    await browser.close();
    for (const name of readdirSync(run)) if (/^quick-\d+-/.test(name)) rmSync(path.join(run, name), { recursive: true, force: true });
  }
}
