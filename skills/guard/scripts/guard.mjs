#!/usr/bin/env node
// The guard: walks again, without a model, what the people of a check did, and tells what changed. Node 20 or newer, nothing to install.
import { Problem } from '../../ux-audit/scripts/lib/base.mjs';
import { COMMANDS, helpOf, parse } from './lib/command.mjs';
import { leave } from './lib/rounds.mjs';

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => { leave(); process.exit(130); });

try {
  if (Number(process.versions.node.split('.')[0]) < 20) throw new Problem(`Node ${process.versions.node} is too old: version 20 or newer is needed (https://nodejs.org)`);
  const asked = parse(process.argv.slice(2)), { text, code = 0 } = asked.help ? { text: helpOf() } : await COMMANDS[asked.command].act(asked);
  process.stdout.write(`${text}\n`);
  process.exitCode = code;
} catch (error) {
  leave();
  // what has to be done otherwise is said in words; only a fault of our own shows where it is
  process.stderr.write(`${error instanceof Problem || (typeof error.code === 'string' && error.path) ? error.message : error.stack}\n`);
  process.exitCode = 1;
}
