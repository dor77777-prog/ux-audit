#!/usr/bin/env node
// The hands of a person who tries a product: they see pictures of a window and press what they see. `node person.mjs --help`.
import { HELP, parse, UsageError } from './lib/person/args.mjs';
import { run } from './lib/person/hands.mjs';

/* whatever is made here, by the browser tool too, is this user's alone */
process.umask(0o077);
const argv = process.argv.slice(2);
if (argv.length === 0 || ['--help', '-h', 'help'].includes(argv[0])) console.log(HELP);
else {
  const late = setTimeout(() => { console.error('this took too long and was stopped: try "look"; if it stays, "close" and "open" again'); process.exit(1); }, 57_000);
  try {
    console.log((await run(parse(argv))).join('\n'));
  } catch (error) {
    console.error(error instanceof UsageError ? error.message : `${error.message}`);
    process.exitCode = 1;
  } finally {
    clearTimeout(late);
  }
}
