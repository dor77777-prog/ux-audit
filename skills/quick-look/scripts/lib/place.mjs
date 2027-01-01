// What the lead says of the place: where it stands, who comes in and how. `place.json`:
// { address, again: [two more copies], also: [addresses that belong to it], project, trial | real: "<what says so>",
//   roles: { desk: "desk.json" | { states: [one for each copy] } | { in: [steps], business: "the first" } }, pages: ["/admin.html"], languages: [{ name, locale, in }] }
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { Problem, isObject, readJson } from '../../../ux-audit/scripts/lib/base.mjs';
import { homeOf, rootOf } from '../../../ux-audit/scripts/lib/places.mjs';
import { isHere } from '../../../ux-audit/scripts/lib/real.mjs';
import { realIn, saidIn } from '../../../ux-audit/scripts/lib/word.mjs';

const FIELDS = ['address', 'again', 'also', 'project', 'avoid', 'trial', 'real', 'roles', 'pages', 'languages'];
/** What a way in is made of. `into` is the name of a field, as it is read on the screen. */
export const STEPS = { open: [], press: [], type: ['into'], secret: ['into'], choose: ['into'], wait: [] };
const NAME = /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,31}$/u;

const bad = (message) => { throw new Problem(`place.json: ${message}`); };
const webAddress = (text, field) => {
  let url;
  try { url = new URL(text); } catch { bad(`${field} is no address: ${text ?? '(missing)'}`); }
  return /^https?:$/.test(url.protocol) ? url.href : bad(`${field}: only http and https`);
};

function stepsOf(list, who) {
  if (!Array.isArray(list) || !list.length) bad(`${who}: "in" is a list of steps`);
  for (const step of list) {
    const act = isObject(step) ? Object.keys(step).find((k) => k in STEPS) : null;
    if (!act) bad(`${who}: no such step: ${JSON.stringify(step)}. The steps: ${Object.keys(STEPS).join(', ')}`);
    for (const more of STEPS[act]) if (typeof step[more] !== 'string') bad(`${who}: "${act}" needs "${more}", the name of the field`);
    if (act === 'secret' && !/^[A-Za-z_]\w*$/.test(step.secret)) bad(`${who}: "secret" is the name of a variable, and never the secret itself`);
  }
  return list;
}

export function readPlace(file) {
  if (!existsSync(file)) throw new Problem(`${file} is not there: write in it where the product stands and who comes in`);
  const said = readJson(file), near = (name) => path.resolve(path.dirname(file), name);
  if (!isObject(said)) bad('it holds no fields');
  for (const name of Object.keys(said)) if (!FIELDS.includes(name)) bad(`there is no field "${name}". There are: ${FIELDS.join(', ')}`);
  const address = webAddress(said.address, 'address'), again = [].concat(said.again ?? []).map((a) => webAddress(a, 'again')), also = [].concat(said.also ?? []).map((a) => webAddress(a, 'also'));
  const all = [address, ...again], origins = [...new Set([...all, ...also].map((a) => new URL(a).origin))];
  if (new Set(all.map((a) => new URL(a).origin)).size < all.length) bad('again: each copy stands at an address of its own');
  const project = said.project === undefined ? null : near(said.project);
  if (project && !(existsSync(project) && statSync(project).isDirectory())) bad(`project: there is no folder ${project}`);

  if (said.roles !== undefined && !isObject(said.roles)) bad('roles: a name for each, and how it comes in');
  const roles = Object.entries(said.roles ?? {}).filter(([name]) => name !== 'nobody').map(([name, how]) => {
    if (!NAME.test(name)) bad(`a role is named with letters, digits and "-": ${name}`);
    if (how?.business !== undefined && !(typeof how.business === 'string' && how.business.trim())) bad(`${name}: "business" is the name of the business that they belong to, where one system holds many`);
    const business = how?.business ? { business: how.business.trim() } : {};
    if (isObject(how) && how.in) return { name, in: stepsOf(how.in, name), ...business };
    let states = typeof how === 'string' ? all.map(() => how) : how?.states;
    if (!Array.isArray(states) || !states.length) bad(`${name}: how do they come in? A file of state, "states" or "in"`);
    if (states.length !== all.length) bad(`${name}: ${states.length} states for ${all.length} copies: one for each, in their order`);
    states = states.map(near);
    for (const state of states) if (!existsSync(state)) bad(`${name}: there is no file ${state}`);
    return { name, states, ...business };
  });
  const languages = (said.languages ?? [{ name: '' }]).map((l) => {
    if (typeof l?.name !== 'string') bad('languages: a list of { name, locale, in }');
    return { ...l, in: l.in ? stepsOf(l.in, l.name) : [] };
  });
  // what a check of this project said of an address of this computer holds here too, whatever this file says: only "audit.mjs place" takes it back
  const home = origins.some(isHere) ? homeOf(rootOf(project ?? process.cwd())) : null, word = origins.map((o) => realIn(home, o)).find(Boolean), real = said.real ?? (word && `${word.origin}: real people use it, as was ${saidIn(word)}`);
  const isTrial = (origin) => !real && (isHere(origin) || !!said.trial);
  return {
    address, again, also, origins, project, avoid: [].concat(said.avoid ?? []), pages: [].concat(said.pages ?? []), languages,
    roles: [...roles, { name: 'nobody' }],
    trial: all.every((a) => isTrial(new URL(a).origin)), ...(word ? { word: real } : {}),
    /* as run.json keeps it, for whoever judges what may go out. What belongs to it from outside is only read */
    places: Object.fromEntries(origins.map((o) => [o, { is: isTrial(o) && (isHere(o) || all.some((a) => new URL(a).origin === o)) ? 'trial' : 'real', says: real ?? said.trial ?? (isHere(o) ? 'it stands on this computer' : 'nobody said that it is for trying') }])),
  };
}
