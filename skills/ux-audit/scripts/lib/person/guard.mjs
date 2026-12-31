#!/usr/bin/env node
// The guard of a person who plays: a PreToolUse hook. The call comes as JSON on stdin; exit 0 lets it through, exit 2 refuses it and stderr
// says why. Any other exit code would let the call through, so nothing here may end with one, and nothing outside node and this folder is used.
import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TESTER } from './args.mjs';
import { home } from './store.mjs';

const PERSON = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'person.mjs');
const SHAPE = `node "${PERSON}" <command> <your name> ...`;
const real = (path) => { try { return realpathSync(path); } catch { return null; } };

/** The words of one simple command line, or null when it is more than that. */
function words(line) {
  const text = line.trim();
  if (/[\x00-\x1f\x7f]/.test(text)) return null;
  const out = [];
  let word = null;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === ' ') { if (word !== null) out.push(word); word = null; continue; }
    if (c === "'" || c === '"') {
      const end = text.indexOf(c, i + 1);
      if (end < 0) return null;
      const inside = text.slice(i + 1, end);
      if (c === '"' && /[$`\\]/.test(inside) && !(process.platform === 'win32' && !/[$`]/.test(inside))) return null;
      word = (word ?? '') + inside;
      i = end;
      continue;
    }
    if (/[;&|<>$`\\(){}*?[\]!#~^%]/.test(c) && !(c === '\\' && process.platform === 'win32')) return null;
    word = (word ?? '') + c;
  }
  if (word !== null) out.push(word);
  return out;
}

/** The runs in which a member is in now. */
function openRuns() {
  try {
    const dir = join(home(), 'members');
    return readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')).run);
  } catch { return []; }
}

function within(path, runs, folder, ending) {
  if (typeof path !== 'string' || !isAbsolute(path) || !path.endsWith(ending) || path.split(/[\\/]/).includes('..')) return false;
  const target = real(path) ?? (real(dirname(path)) && join(real(dirname(path)), path.split(/[\\/]/).at(-1)));
  return !!target && runs.some((run) => real(run) && target.startsWith(join(real(run), folder) + sep));
}

/** Null when the call may go on, else why not. */
export function decide(call, { runs = openRuns() } = {}) {
  const input = call?.tool_input ?? {};
  if (call?.tool_name === 'Read') return within(input.file_path, runs, 'shots', '.png') ? null : 'You may read only the pictures (.png) that the tool printed for you.';
  if (call?.tool_name === 'Write') return within(input.file_path, runs, 'results', '.json') ? null : 'You may write only your result: <run>/results/<your id>.json.';
  if (call?.tool_name !== 'Bash' || typeof input.command !== 'string') return `Your only acts are ${SHAPE}, reading the pictures, and writing your result.`;
  if (input.run_in_background) return 'Run the command and wait for what it prints.';
  const [program, script, command, ...rest] = words(input.command) ?? [];
  if (program !== 'node' || !script || !real(script) || real(script) !== real(PERSON)) return `Run one command alone, as ${SHAPE}; no ; & | $ or redirection.`;
  /* the password that was made up for a person of the check, and nothing out of the environment */
  if (command === 'fill-secret' && (rest.length === 3 || (rest.length === 4 && rest[3] === '--pad')) && rest[1] === '--made' && !rest[0].startsWith('-') && !rest[2].startsWith('-')) return null;
  if (!TESTER.includes(command)) return `Your commands: ${TESTER.join(', ')}.`;
  return null;
}

if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) {
  process.exitCode = 2;
  try {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    const refusal = decide(JSON.parse(Buffer.concat(chunks).toString('utf8')));
    if (refusal) process.stderr.write(`${refusal}\n`);
    else process.exitCode = 0;
  } catch {
    process.stderr.write(`The guard could not judge this call, so it is refused. Your only acts are ${SHAPE}, reading the pictures, and writing your result.\n`);
  }
}
