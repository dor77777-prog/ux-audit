// How `playwright-cli` is found and run, and the one deadline of a command: every child gets what is left of it.
import { execFile } from 'node:child_process';
import { closeSync, existsSync, openSync, readdirSync, readSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';

export const DEADLINE = Date.now() + 50_000;
export const left = () => Math.max(1000, DEADLINE - Date.now());

export const MISSING = 'The browser tool is missing. Install it with: npm install -g @playwright/cli';

/** Its own JavaScript entry, which node runs with no shell; on Windows the `.cmd` only when the entry is not beside it. */
export function findTool(env = process.env, platform = process.platform) {
  if (env.UX_AUDIT_PLAYWRIGHT_CLI) return env.UX_AUDIT_PLAYWRIGHT_CLI;
  for (const dir of (env.PATH ?? env.Path ?? '').split(delimiter).filter(Boolean)) {
    if (platform === 'win32') {
      const cmd = join(dir, 'playwright-cli.cmd');
      if (!existsSync(cmd)) continue;
      const js = join(dir, 'node_modules', '@playwright', 'cli', 'playwright-cli.js');
      return existsSync(js) ? js : cmd;
    }
    const file = join(dir, 'playwright-cli');
    if (existsSync(file)) return realpathSync(file);
  }
  return null;
}

/* Through a shell only what this tool wrote itself may pass: letters, digits and a few signs that no shell reads. */
const SHELL_SAFE = /^[A-Za-z0-9_\-=./:\\]+$/;

/** A shim of a package manager is a program of its own: node cannot read it. */
export function isNodeScript(file) {
  if (/\.[cm]?js$/i.test(file)) return true;
  if (!existsSync(file)) return false;
  const head = Buffer.alloc(128);
  const handle = openSync(file, 'r');
  try { readSync(handle, head, 0, 128, 0); } finally { closeSync(handle); }
  return /^#!.*\bnode\b/.test(head.toString('latin1').split('\n')[0]);
}

export function commandFor({ platform = process.platform, script, args }) {
  if (platform === 'win32' && /\.(cmd|bat)$/i.test(script)) {
    const unsafe = args.find((a) => !SHELL_SAFE.test(a));
    if (unsafe !== undefined) throw new Error('this text cannot pass through the Windows shell safely: install @playwright/cli with npm, so that node can run it directly');
    return { file: `"${script}"`, args, options: { shell: true } };
  }
  if (platform !== 'win32' && !isNodeScript(script)) return { file: script, args, options: { shell: false } };
  return { file: process.execPath, args: [script, ...args], options: { shell: false } };
}

/** Runs one command of the browser tool. Never rejects: what it printed and whether it failed. */
export function runTool(args, { cwd, timeout = left() } = {}) {
  const script = findTool();
  if (!script) return Promise.resolve({ failed: true, out: MISSING, missing: true });
  const { file, args: list, options } = commandFor({ script, args });
  return new Promise((resolve) => {
    execFile(file, list, { ...options, cwd, timeout, killSignal: 'SIGKILL', maxBuffer: 64 * 1024 * 1024, encoding: 'utf8', windowsHide: true }, (error, stdout, stderr) => {
      resolve({ failed: !!error || /^### Error|^Error: /m.test(stdout.slice(0, 200)), late: !!error?.killed, out: `${stdout}${stderr}` });
    });
  });
}

/** The program of a browser inside its folder: never at its top, and on a Mac five folders down. */
function programIn(dir, depth) {
  const inside = readdirSync(dir, { withFileTypes: true });
  const program = depth > 1 && inside.find((e) => !e.isDirectory() && /^(chrome-headless-shell|headless_shell|chrome|Google Chrome for Testing)(\.exe)?$/.test(e.name));
  if (program) return join(dir, program.name);
  if (depth < 7) for (const e of inside) { const found = e.isDirectory() && programIn(join(dir, e.name), depth + 1); if (found) return found; }
  return null;
}

/** The newest Chromium that is already on the computer: the tool may ask for a build that was never downloaded, and nothing is downloaded here. */
export function installedBrowser(env = process.env, platform = process.platform, window = false) {
  const cache = env.PLAYWRIGHT_BROWSERS_PATH
    || (platform === 'win32' ? join(env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'), 'ms-playwright')
      : join(homedir(), platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright'));
  if (!existsSync(cache)) return null;
  const folders = readdirSync(cache);
  for (const prefix of window ? ['chromium'] : ['chromium_headless_shell', 'chromium']) {
    const newest = folders.filter((f) => new RegExp(`^${prefix}-\\d+$`).test(f)).sort((a, b) => b.split('-').at(-1) - a.split('-').at(-1));
    for (const folder of newest) {
      const found = programIn(join(cache, folder), 1);
      if (found) return found;
    }
  }
  return null;
}

/** With what a browser is opened. In a window that the person sees: a whole Chromium, or the Chrome of the computer when there is none. */
export function browserFor({ window = false, env = process.env, platform = process.platform } = {}) {
  const executablePath = installedBrowser(env, platform, window);
  return { headless: !window, ...(executablePath ? { executablePath } : window ? { channel: 'chrome' } : {}) };
}
