// The people that the audit made to play with: who they are, how they come in, and how they are removed again.
import { chmodSync, existsSync } from 'node:fs';
import path from 'node:path';
import { Problem, clock, readJson, writeJson } from './base.mjs';
import { alone } from './lock.mjs';
import { holdsSecret } from './secrets.mjs';

const fileOf = (home) => path.join(home, 'people.json');
const MINE = 0o600;

export const peopleOf = (home) => readJson(fileOf(home), { people: [] }).people ?? [];

function change(home, act) {
  return alone(home, () => {
    const people = peopleOf(home), answer = act(people);
    writeJson(fileOf(home), { version: 1, people }, MINE);
    if (process.platform !== 'win32') chmodSync(fileOf(home), MINE);
    return answer;
  });
}

export const personLine = (p) => `  ${p.id} ${p.name} · ${p.role}\n     comes in: ${p.via}\n     made: ${p.made}\n     to remove: ${p.remove}${p.gone ? `\n     removed: ${p.gone}` : ''}`;

export function addPerson(home, { name, role, via, made, remove }) {
  for (const [where, text] of Object.entries({ name, role, '--via': via, '--made': made, '--remove': remove })) {
    if (text && holdsSecret(text)) throw new Problem(`${where}: this looks like a password, a code or a key. Write where it stands (a file, a page, a variable's name), never what it is`);
  }
  return change(home, (people) => {
    if (people.some((p) => !p.gone && p.name === name)) throw new Problem(`${name} is in the list already. Another name, or first: audit.mjs people gone "${name}"`);
    const id = `T${Math.max(0, ...people.map((p) => Number(p.id.slice(1)) || 0)) + 1}`;
    const person = { id, name, role, via, made: made ? `${made} (${clock().day})` : clock().day, remove };
    people.push(person);
    return person;
  });
}

export function personGone(home, who) {
  return change(home, (people) => {
    const found = people.filter((p) => !p.gone && (p.id === who || p.name === who));
    if (!found.length) throw new Problem(`${who} is not among the people that are there${existsSync(fileOf(home)) ? '' : ': none was written yet'}`);
    found[0].gone = clock().day;
    return found[0];
  });
}
