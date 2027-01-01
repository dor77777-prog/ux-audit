// Which model does what in a check: the person chooses, for a project or for one run. Who was not chosen for gets "strong".
import path from 'node:path';
import { Problem, isObject, readJson, writeJson } from './base.mjs';
import { alone } from './lock.mjs';
import { keepSettings, settingsOf } from './places.mjs';

export const ROLES = ['people', 'sweeper', 'examiner', 'checker', 'reader'];
export const MODELS = ['opus', 'sonnet', 'haiku', 'fable', 'same'];
const AGENT = { people: 'ux-tester', sweeper: 'ux-sweeper', examiner: 'ux-examiner', checker: 'ux-checker', reader: 'ux-reader' };

const everybody = (model) => Object.fromEntries(ROLES.map((role) => [role, role === 'people' ? [model] : model]));
/** "strong" is what the pages of the agents carry, and the only one that the measure was made with. */
const STRONG = { ...everybody('opus'), reader: 'sonnet' };
export const PRESETS = {
  strong: { choice: STRONG, says: 'Opus for everybody, Sonnet for the reader. The most careful, and costs the most of the three.' },
  light: { choice: { ...STRONG, people: ['sonnet'], sweeper: 'sonnet' }, says: 'Sonnet for the people, the sweeper and the reader, Opus where a thing is judged (examiner, checker). Costs the least of the three.' },
  mixed: { choice: { ...STRONG, people: ['opus', 'sonnet', 'haiku'] }, says: 'the people in turn on Opus, Sonnet and Haiku, the rest as strong. People who do not all read a screen alike, for less than strong.' },
};

const unknown = (what, given, there) => new Problem(`${given || '(nothing)'}: no such ${what}. There are: ${there.join(', ')}`);
const HOW = () => `presets: ${Object.keys(PRESETS).join(', ')}. One model for everybody: ${MODELS.join(', ')}. A list: "people=opus+sonnet, checker=opus" (roles: ${ROLES.join(', ')})`;

/** A preset, one model for everybody, or a list by commas over what stands. */
export function readChoice(text, stands = STRONG) {
  const word = String(text).trim();
  if (Object.hasOwn(PRESETS, word)) return structuredClone(PRESETS[word].choice);
  if (MODELS.includes(word)) return everybody(word);
  if (!word.includes('=')) throw new Problem(`${word || '(nothing)'}: no such choice. There are ${HOW()}`);
  const choice = structuredClone(stands);
  for (const part of word.split(',')) {
    const [role, given, ...more] = part.split('=').map((s) => s.trim());
    if (!ROLES.includes(role)) throw unknown('role', role, ROLES);
    if (given === undefined || more.length) throw new Problem(`"${part.trim()}": write it as role=model, with a comma between two. There are ${HOW()}`);
    const models = given.split('+').map((s) => s.trim());
    const wrong = models.find((m) => !MODELS.includes(m));
    if (wrong !== undefined) throw unknown('model', wrong, MODELS);
    if (role !== 'people' && models.length > 1) throw new Problem(`${role}: one model. Several with "+" are for people alone, they are dealt in turn`);
    choice[role] = role === 'people' ? models : models[0];
  }
  return choice;
}

/** A choice as it stands in a file, which a person may have written by hand. */
function written(chosen, file) {
  const list = Object.entries(chosen).map(([role, model]) => `${role}=${[model].flat().join('+')}`).join(',');
  try {
    return list ? readChoice(list) : structuredClone(STRONG);
  } catch (error) {
    throw new Problem(`"models" in ${file}: ${error.message}`);
  }
}

/** What stands: the choice of the run, else of the project, else "strong". `by` is null when nobody ever chose. */
export function modelsOf(home, run) {
  const ofRun = run ? readJson(path.join(run, 'run.json'), {}).models : undefined;
  const chosen = ofRun ?? settingsOf(home).models;
  const file = ofRun ? path.join(run, 'run.json') : path.join(home, 'settings.json');
  return { models: isObject(chosen) ? written(chosen, file) : structuredClone(STRONG), by: ofRun ? 'run' : chosen ? 'project' : null };
}

export const keepModels = (home, models) => alone(home, () => keepSettings(home, { models }));
/** run.json holds also what was said of each place, and is read and written anew: under the lock that "place" takes, so that neither loses the word of the other. */
export const keepForRun = (run, models) => alone(path.dirname(path.dirname(run)), () => {
  const file = path.join(run, 'run.json');
  writeJson(file, { ...readJson(file, {}), models });
});

/** One line of what stands, for "start". */
export function modelsLine({ models, by }) {
  if (!by) return 'models: nobody chose yet (strong)';
  const preset = Object.keys(PRESETS).find((name) => ROLES.every((role) => String(PRESETS[name].choice[role]) === String(models[role])));
  return `models: ${preset ? `${preset}, ` : ''}chosen for this ${by}: ${ROLES.map((role) => `${role} ${[models[role]].flat().join('+')}`).join(', ')}`;
}

/** Leaving the model out would give the one of the agent's page: "same" has to be said by its name. */
const OWN = 'the model that this conversation runs on';
const startWith = (model, whom) => (model === 'same' ? `start ${whom} with model: set to ${OWN} (left out, the one of the agent's page is taken)` : `start ${whom} with model: "${model}"`);

/** A line for each role, with what to pass when its agent is started. */
export function inWords(models) {
  return ROLES.map((role) => {
    const list = [models[role]].flat();
    const how = list.length > 1 ? `${list.join(', ')} in turn: each person is started with the model of their line in "audit.mjs cast"` : startWith(list[0], role === 'people' ? 'them' : 'it');
    return `  ${role.padEnd(9)} ${AGENT[role].padEnd(12)} ${how}`;
  }).join('\n');
}

export function modelsInWords(standing) {
  return [
    modelsLine(standing),
    '',
    inWords(standing.models),
    '',
    'presets:',
    ...Object.entries(PRESETS).map(([name, p]) => `  ${name.padEnd(7)} ${p.says}`),
    `A model's name alone (${MODELS.join(', ')}) puts everybody on it. "same" is ${OWN}.`,
    'A list: audit.mjs models "people=opus+sonnet, checker=opus". What is not named stays as it was. "+" is for people alone.',
    '',
    'How good a check is was measured with strong alone. With another choice, what it misses is not known.',
    'The lead is this conversation itself: its model is chosen in Claude Code (/model), not here.',
    'To choose for this project: audit.mjs models "light". For the open run alone: add --run. For one new run: audit.mjs start --models "light".',
  ].join('\n');
}

// ---- the people

/** The model of one who is dealt. Whoever hands a record on gets the first; the others take turns, and a seat moves on by one from panel to panel. */
export function modelFor(list, id) {
  if (id.startsWith('FLOW')) return list[0];
  const panel = /^P(\d+)-([A-Z])/.exec(id);
  const turn = panel ? Number(panel[1]) - 1 + panel[2].charCodeAt(0) - 'A'.charCodeAt(0) : Number(/\d+/.exec(id)[0]) - 1;
  return list[turn % list.length];
}

/** The model of each who was dealt in a run, by the name of the scenario. */
export function seatModels(run) {
  const people = readJson(path.join(run, 'cast.json'), null)?.people;
  return new Map((Array.isArray(people) ? people : []).filter((p) => isObject(p) && p.model).map((p) => [String(p.id).toUpperCase(), p.model]));
}
export const severalModels = (models, ids) => new Set(ids.map((id) => models.get(String(id).toUpperCase())).filter(Boolean)).size > 1;
export const seatModelInWords = (model) => (model === 'same' ? 'the one of the conversation' : model);
export const onLine = (model) => (model === 'same' ? OWN : model);
