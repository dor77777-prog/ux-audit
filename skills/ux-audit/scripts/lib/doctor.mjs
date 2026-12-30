// Is this computer ready? Each line says fine, or the one thing to do. Nothing is installed.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { installedBrowser } from './person/tool.mjs';
import { lighter } from './pictures.mjs';
import { run, wayToCall, where } from './programs.mjs';

export async function doctor(home, { say }, { browser = true } = {}) {
  const lines = [], line = (what, ok, words) => lines.push({ what, ok, says: words });
  const major = Number(process.versions.node.split('.')[0]);
  line('node', major >= 20, say(major >= 20 ? 'doctor.node' : 'doctor.old_node', { version: process.versions.node }));

  const tool = where('playwright-cli'), version = tool && run(tool, ['--version'], { timeout: 30_000 });
  line('tool', Boolean(version?.ok), version?.ok ? say('doctor.tool', { version: version.out.trim().split('\n').pop() }) : say('doctor.no_tool'));
  if (version?.ok && browser) line('browser', ...(await opens(tool) ? [true, say('doctor.browser')] : [false, say('doctor.no_browser')]));
  else if (version?.ok) line('browser', null, say('doctor.browser_skipped'));

  const program = lighter();
  line('pictures', program ? true : null, program ? say('doctor.pictures', { program: program.name }) : say('doctor.no_pictures'));

  let writes = false;
  try {
    // the nearest folder that exists is tried, so that asking leaves no empty home behind
    let at = home;
    while (!existsSync(at) && path.dirname(at) !== at) at = path.dirname(at);
    const test = path.join(at, `.ux-audit-${process.pid}`);
    writeFileSync(test, '');
    rmSync(test);
    writes = true;
  } catch { /* said below */ }
  line('home', writes, say(writes ? 'doctor.home' : 'doctor.no_home', { home }));

  const copy = copyBeside();
  if (copy) line('copy', null, say('doctor.copy', { folder: copy }));
  return { ok: lines.every((l) => l.ok !== false), lines };
}

/** The folder of a plain copy, from before the plugin or beside it: both have one name, and Claude Code may open either. */
function copyBeside() {
  const base = process.env.CLAUDE_CONFIG_DIR || path.join(homedir(), '.claude'), folder = path.join(base, 'skills', 'ux-audit');
  try { return existsSync(path.join(folder, 'SKILL.md')) && readFileSync(path.join(base, 'plugins', 'installed_plugins.json'), 'utf8').includes('"ux-audit@ux-audit"') ? folder : null; } catch { return null; }
}

/** A page of our own, on this computer, opened by the browser that the testers use (person/hands.mjs) and closed again. */
async function opens(tool) {
  const word = `ux-audit-${process.pid}-${Date.now()}`, session = `ux-doctor-${process.pid}`;
  const server = createServer((_, answer) => answer.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(`<!doctype html><title>${word}</title><p>${word}</p>`));
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const box = mkdtempSync(path.join(tmpdir(), 'ux-audit-'));
  const executablePath = installedBrowser();
  writeFileSync(path.join(box, 'config.json'), JSON.stringify({ browser: { browserName: 'chromium', launchOptions: { headless: true, ...(executablePath ? { executablePath } : {}) } } }));
  const call = (...words) => new Promise((done) => {
    const way = wayToCall(tool, [`-s=${session}`, ...words]), child = spawn(way.file, way.words, { cwd: box, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'], ...way.options });
    let out = '';
    const late = setTimeout(() => child.kill(), 60_000);
    child.stdout.on('data', (d) => { out += d; });
    child.on('error', () => { clearTimeout(late); done({ ok: false, out }); });
    child.on('exit', (code) => { clearTimeout(late); setTimeout(() => done({ ok: code === 0, out }), 20); });
  });
  try {
    const opened = await call('--config=config.json', 'open', `http://127.0.0.1:${server.address().port}/`);
    return opened.ok && (await call('--raw', 'eval', 'document.title')).out.includes(word);
  } finally {
    await call('close');
    server.closeAllConnections?.();
    server.close();
    rmSync(box, { recursive: true, force: true, maxRetries: 3 });
  }
}

export const doctorInWords = (said, { say }) => said.lines.map((l) => `${say(l.ok === false ? 'doctor.do' : l.ok ? 'doctor.fine' : 'doctor.mind')}  ${l.says}`).join('\n');
