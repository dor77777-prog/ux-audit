#!/usr/bin/env node
// The tool of the skill quick-look. Node 20 or newer, no package to install, no model.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { Problem, clock, readJson, writeJson } from '../../ux-audit/scripts/lib/base.mjs';
import { homeOf, rootOf } from '../../ux-audit/scripts/lib/places.mjs';
import { look } from './lib/look.mjs';
import { readPlace } from './lib/place.mjs';
import { forPerson, groupsInWords } from './lib/words.mjs';

const HELP = `quick.mjs look --place <place.json> [--run <folder>] [--minutes 10] [--most 80] [--devices computer,phone,iphone]
    goes over every screen as every role, tries every odd thing again twice, and prints the groups
quick.mjs groups <folder of the run>                              prints the groups again
quick.mjs say <folder of the run> <Q1> fault|fine|ask ["a sentence"]  what a group is, after a look at its picture and at the code
quick.mjs tell <folder of the run> --language he|en               the message for the person: what was said to be a fault, and what to ask`;

function parse(words) {
  const [command, ...rest] = words, flags = {}, plain = [];
  for (let i = 0; i < rest.length; i += 1) {
    if (!rest[i].startsWith('--')) { plain.push(rest[i]); continue; }
    if (rest[i + 1] === undefined) throw new Problem(`${rest[i]} needs a value`);
    flags[rest[i].slice(2)] = rest[i += 1];
  }
  return { command, flags, plain };
}
const whole = (text, other, name) => { if (text === undefined) return other; if (!/^\d+$/.test(text) || Number(text) < 1) throw new Problem(`--${name} is a number`); return Number(text); };

function runOf(folder) {
  if (!folder) throw new Problem(`name the folder of the run\n${HELP}`);
  const file = path.join(path.resolve(folder), 'quick.json');
  if (!existsSync(file)) throw new Problem(`${path.dirname(file)} holds no look`);
  return { file, made: readJson(file) };
}

const COMMANDS = {
  async groups({ plain }) { return groupsInWords(runOf(plain[0]).made); },
  async say({ plain: [folder, id, is, says] }) {
    const { file, made } = runOf(folder), group = made.groups.find((g) => g.id === id);
    if (!group) throw new Problem(`there is no ${id}: ${made.groups.map((g) => g.id).join(', ')}`);
    if (!['fault', 'fine', 'ask'].includes(is)) throw new Problem(`a group is fault or fine, or ask when only the person can say, and not ${is}`);
    if (is === 'ask' && !says?.trim()) throw new Problem('ask needs the question itself, in the words of the person');
    delete group.says;
    Object.assign(group, { is, ...(says ? { says } : {}) });
    writeJson(file, made, 0o600);
    return `${id}: ${is}. ${made.groups.filter((g) => !g.is).length} wait for a word.`;
  },
  async tell({ plain, flags }) { return forPerson(runOf(plain[0]).made, flags.language); },
  async look({ flags }) {
    if (!flags.place) throw new Problem(`look needs --place <place.json>\n${HELP}`);
    const place = readPlace(path.resolve(flags.place));
    const run = path.resolve(flags.run ?? path.join(homeOf(rootOf(place.project ?? process.cwd())), 'quick', `${clock().stamp}-${process.pid}`));
    const devices = flags.devices?.split(',');
    if (devices?.some((d) => !['phone', 'tablet', 'computer', 'large', 'iphone'].includes(d))) throw new Problem('--devices: of phone, tablet, computer, large, iphone');
    if (devices && devices.every((d) => d === 'iphone')) throw new Problem('--devices: an iphone goes over what another device found, so name one more');
    const made = await look({ place, run, minutes: whole(flags.minutes, 10, 'minutes'), most: whole(flags.most, 80, 'most'), devices, say: (line) => process.stderr.write(`${line}\n`) });
    return `${groupsInWords(made)}\nkept: ${run}`;
  },
};

try {
  if (Number(process.versions.node.split('.')[0]) < 20) throw new Problem(`Node ${process.versions.node} is too old: version 20 or newer is needed (https://nodejs.org)`);
  const asked = parse(process.argv.slice(2));
  if (!asked.command || /^(-h|--help|help)$/.test(asked.command)) process.stdout.write(`${HELP}\n`);
  else if (!Object.hasOwn(COMMANDS, asked.command)) throw new Problem(`unknown command: ${asked.command}\n${HELP}`);
  else process.stdout.write(`${await COMMANDS[asked.command](asked)}\n`);
} catch (error) {
  const plain = error instanceof Problem || (typeof error.code === 'string' && error.path);
  process.stderr.write(`${plain ? error.message : error.stack}\n`);
  process.exitCode = 1;
}
