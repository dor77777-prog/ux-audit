#!/usr/bin/env node
// The tool of the skill ux-audit. Node 20 or newer, no package to install, no request to any network.
import { Problem } from './lib/base.mjs';
import { COMMANDS, helpOf, parse } from './lib/commands.mjs';

async function answer(words) {
  const asked = parse(words);
  const said = asked.help ? helpOf(asked.command) : await COMMANDS[asked.command].act(asked);
  return typeof said === 'string' ? { text: said } : said;
}

try {
  if (Number(process.versions.node.split('.')[0]) < 20) throw new Problem(`Node ${process.versions.node} is too old: version 20 or newer is needed (https://nodejs.org)`);
  const { text, code = 0 } = await answer(process.argv.slice(2));
  process.stdout.write(`${text}\n`);
  process.exitCode = code;
} catch (error) {
  // what has to be done otherwise is said in words; only a fault of our own shows where it is
  const plain = error instanceof Problem || (typeof error.code === 'string' && error.path);
  process.stderr.write(`${plain ? error.message : error.stack}\n`);
  process.exitCode = 1;
}
