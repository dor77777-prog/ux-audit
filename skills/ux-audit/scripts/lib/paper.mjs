// A paper that somebody would bring to a product: a card, a letter, a bill, a form or a photograph, of nobody and of no body, with SAMPLE across it.
// Drawn on this computer by the browser that the testers use, with nothing from a network; whole, or spoiled in the way that was asked.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Problem, readJson, writeJson } from './base.mjs';
import { alone } from './lock.mjs';
import { lockedPdf } from './locked.mjs';
import { crc } from './person/png.mjs';
import { browserFor, findTool, MISSING, runTool } from './person/tool.mjs';
import { wordsOf } from './words.mjs';

export const KINDS = ['card', 'letter', 'bill', 'form', 'photo'];
export const SPOILED = ['crooked', 'blurred', 'dark', 'cut', 'other', 'pages', 'locked', 'broken', 'large', 'empty'];
/** Past what a product takes as one file, and past what this check keeps of one. */
const LARGE = 26 * 1024 * 1024;
/* the wrong paper: one that somebody could take for it in a hurry */
const OTHER = { card: 'bill', letter: 'bill', bill: 'letter', form: 'photo', photo: 'form' };
const SIZES = { card: [640, 404], letter: [794, 1123], bill: [794, 1123], form: [794, 1123], photo: [800, 600] };

const NOTICE = {
  whole: 'the paper is whole and readable: it is taken, and what stands on it is what was said here',
  crooked: 'it lies crooked: it is taken and readable, or the product asks for it again and says why',
  blurred: 'the words can hardly be read: the product, or whoever checks it there, should ask for it again and say why',
  dark: 'it is almost black: the product, or whoever checks it there, should ask for it again and say why',
  cut: 'a part of it is missing: nobody should treat it as whole, and the person should be told what is missing',
  other: 'it is not the paper that was asked for: that should be noticed and said, not filed as the one that was asked for',
  pages: 'it has three pages: all of them are kept and can be seen, not the first alone',
  locked: 'it asks for a password: the product should say so to the person, and not keep a file that nobody can open',
  broken: 'the file is damaged: it should be refused with a sentence that says so, and nothing should fall',
  large: 'it is larger than 25 MB: the product should say what the limit is, and not fail without a word',
  empty: 'the file holds nothing: it should be refused with a sentence that says so',
};

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rowsOf = (says) => says.map((line) => { const [, label, value] = /^([^:]{1,40}):\s*(.*)$/.exec(line) ?? [null, '', line]; return `<tr><th>${esc(label)}</th><td>${esc(value)}</td></tr>`; }).join('');

/** SAMPLE over the whole of one page, many times, so that no part of it can be taken without. */
function across(word, width, height) {
  const size = Math.round(width / 11), step = { x: size * Math.max(4, word.length * 0.9), y: size * 3 }, marks = [];
  for (let y = size, row = 0; y < height + step.y; y += step.y, row += 1) for (let x = (row % 2) * (step.x / 2) - step.x / 4; x < width + step.x / 2; x += step.x) marks.push(`<text x="${x}" y="${y}" transform="rotate(-24 ${x} ${y})">${esc(word)}</text>`);
  return `<svg class="across" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="font-size:${size}px">${marks.join('')}</svg>`;
}

/** What stands on one page of a kind. `say`: the words of the language of the run. */
function inside(kind, { who, says, say, date }) {
  const table = `<table>${rowsOf(says)}</table>`;
  if (kind === 'card') return `<div class="band">${say('paper.association')}</div><div class="cardbody"><div class="face"><i></i><b></b></div><div><h1>${say('paper.card')}</h1><p class="big">${esc(who)}</p>${table}<p>${say('paper.valid')}: 31.12.${Number(date.slice(-4)) + 1}</p></div></div>`;
  if (kind === 'letter') return `<header>${say('paper.authority')}</header><p>${say('paper.date')}: ${date}</p><p>${esc(say('paper.to', { who }))}</p><h1>${say('paper.letter')}</h1><p>${say('paper.body')}</p>${table}<p class="sign">${say('paper.signature')}: ______________</p>`;
  if (kind === 'bill') return `<header>${say('paper.company')}</header><h1>${say('paper.bill')} 0001</h1><p>${say('paper.date')}: ${date} · ${say('paper.name')}: ${esc(who)}</p><table class="lines"><tr><th>${say('paper.item')}</th><th>${say('paper.amount')}</th></tr><tr><td>${say('paper.goods')}</td><td>120.00</td></tr><tr><td>${say('paper.service')}</td><td>80.00</td></tr><tr><th>${say('paper.total')}</th><th>200.00</th></tr></table>${table}`;
  if (kind === 'form') return `<header>${say('paper.authority')}</header><h1>${say('paper.form')}</h1><table class="boxes"><tr><th>${say('paper.name')}</th><td>${esc(who)}</td></tr><tr><th>${say('paper.date')}</th><td>${date}</td></tr>${rowsOf(says)}</table><p><span class="tick">✓</span> ${say('paper.agree')}</p><p class="sign">${say('paper.signature')}: ______________</p>`;
  return `<svg class="scene" viewBox="0 0 800 450"><rect width="800" height="450" fill="#bcd3e6"/><circle cx="660" cy="90" r="46" fill="#f2d37a"/><path d="M0 330 Q200 250 420 320 T800 300 V450 H0Z" fill="#7f9c6b"/><rect x="250" y="220" width="190" height="150" fill="#c79a6b"/><path d="M235 225 L345 140 L455 225Z" fill="#8a5a44"/><rect x="320" y="290" width="50" height="80" fill="#5c4033"/></svg><div class="caption"><b>${say('paper.photo')}</b> · ${esc(who)} · ${date}${table}</div>`;
}

const CSS = `*{box-sizing:border-box}body{margin:0;font:20px/1.5 system-ui,"Segoe UI",Arial,sans-serif;color:#17202a;background:#fff}
.sheet{position:relative;overflow:hidden;background:#fff;break-after:page}.pad{padding:56px 64px}
.across{position:absolute;inset:0;fill:#c0392b;fill-opacity:.26;font-weight:800;pointer-events:none}
header{border-bottom:3px solid #17202a;font-size:30px;font-weight:700;padding-bottom:12px;margin-bottom:28px}
h1{font-size:30px;margin:18px 0}table{border-collapse:collapse;width:100%;margin:18px 0}th,td{text-align:start;padding:8px 10px;vertical-align:top}
.lines th,.lines td,.boxes th,.boxes td{border:1px solid #6b7785}.sign{margin-top:64px}.tick{display:inline-block;border:2px solid;width:1.3em;text-align:center}
.card{border:3px solid #17202a;border-radius:26px}.card .band{background:#2c3e50;color:#fff;font-weight:700;padding:14px 26px}
.cardbody{display:flex;gap:22px;padding:14px 26px;font-size:17px;line-height:1.3}.cardbody h1{margin:0;font-size:22px}.cardbody table{margin:4px 0}.cardbody th,.cardbody td{padding:1px 6px 1px 0}.big{font-size:24px;font-weight:700;margin:4px 0}
.face{width:150px;height:190px;background:#d5dbe1;position:relative;flex:none}.face i{position:absolute;width:70px;height:70px;border-radius:50%;background:#8995a1;left:40px;top:34px}.face b{position:absolute;width:120px;height:80px;border-radius:60px 60px 0 0;background:#8995a1;left:15px;bottom:0}
.scene{display:block;width:100%}.caption{padding:14px 26px;font-size:18px}.caption table{margin:6px 0}.caption th,.caption td{padding:1px 8px 1px 0}`;

/** The page that is drawn: one sheet or three, whole or spoiled as it looks. */
function htmlOf(kind, spoiled, fill, words) {
  const [width, height] = SIZES[kind], many = spoiled === 'pages' ? 3 : 1;
  const sheets = Array.from({ length: many }, (_, i) => `<div class="sheet ${kind}" style="width:${width}px;height:${height}px"><div class="${kind === 'card' || kind === 'photo' ? '' : 'pad'}">${inside(kind, fill)}${many > 1 ? `<p>${words.say('paper.page', { n: i + 1, all: many })}</p>` : ''}</div>${across(words.say('paper.sample'), width, height)}</div>`);
  const style = { crooked: `body{background:#9a958c;width:${width}px;height:${height}px;overflow:hidden}.sheet{transform:rotate(7deg) scale(.86);box-shadow:0 6px 30px #0006}`, blurred: '.sheet{filter:blur(3px)}', dark: '.sheet{filter:brightness(.2)}body{background:#000}', cut: `body{width:${Math.round(width * 0.62)}px;overflow:hidden}` }[spoiled] ?? '';
  return `<!doctype html><html lang="${words.spoken}" dir="${words.direction}"><head><meta charset="utf-8"><style>${CSS}${style}</style></head><body>${sheets.join('')}</body></html>`;
}

/** Draws with the browser, offline: each of `shots` is {pdf|png|jpg, html, width, height}. Returns the bytes of each. */
async function draw(shots) {
  if (!findTool()) throw new Problem(MISSING);
  const work = mkdtempSync(path.join(tmpdir(), 'ux-paper-')), session = `ux-paper-${process.pid}`;
  const tool = (...args) => runTool([`-s=${session}`, ...args], { cwd: work });
  try {
    writeFileSync(path.join(work, 'config.json'), JSON.stringify({ outputDir: 'out', browser: { browserName: 'chromium', launchOptions: browserFor(), contextOptions: { viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 } } }));
    const opened = await tool('--config=config.json', 'open', 'about:blank');
    if (opened.failed) throw new Problem(`the browser did not open: ${(/Error: (.*)/.exec(opened.out)?.[1] ?? opened.out).slice(0, 300)}`);
    const files = shots.map((s, i) => ({ ...s, file: path.join(work, `${i}.${s.as}`) }));
    writeFileSync(path.join(work, 'draw.js'), `async page => {
      await page.route('**/*', (route) => route.abort());
      for (const s of ${JSON.stringify(files)}) {
        await page.setViewportSize({ width: s.width, height: s.height });
        await page.setContent(s.html);
        if (s.as === 'pdf') await page.pdf({ path: s.file, width: s.width + 'px', height: s.height + 'px', printBackground: true });
        else await page.screenshot({ path: s.file, type: s.as === 'jpg' ? 'jpeg' : 'png', clip: { x: 0, y: (s.index || 0) * s.height, width: s.width, height: s.height }, fullPage: true });
      }
      return true;
    }`);
    const drawn = await tool('--raw', 'run-code', '--filename=draw.js');
    if (drawn.failed || files.some((f) => !existsSync(f.file))) throw new Problem(`the paper could not be drawn: ${(/Error: (.*)/.exec(drawn.out)?.[1] ?? drawn.out).slice(0, 300)}`);
    return files.map((f) => readFileSync(f.file));
  } finally {
    await tool('close');
    rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}

/* Made large in a way that a reader of the format passes over: the file stays what it was. */
function enlarge(bytes, as) {
  const filler = Buffer.alloc(LARGE, 'x');
  if (as === 'png') {
    const chunk = Buffer.alloc(12 + 8 + filler.length);
    chunk.writeUInt32BE(8 + filler.length, 0);
    chunk.write('tEXtComment\0', 4, 'latin1');
    filler.copy(chunk, 16);
    chunk.writeUInt32BE(crc(chunk.subarray(4, chunk.length - 4)), chunk.length - 4);
    return Buffer.concat([bytes.subarray(0, -12), chunk, bytes.subarray(-12)]);
  }
  if (as === 'jpg') {
    const comment = Buffer.alloc(65537, 'x');
    comment.writeUInt16BE(0xfffe, 0);
    comment.writeUInt16BE(65535, 2);
    return Buffer.concat([bytes.subarray(0, 2), ...Array(Math.ceil(LARGE / comment.length)).fill(comment), bytes.subarray(2)]);
  }
  /* a PDF is written on: one more thing that nothing points at, and a table of it behind */
  const tail = bytes.subarray(-2048).toString('latin1'), previous = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(tail)?.[1], size = Number(/\/Size\s+(\d+)/.exec(tail)?.[1]), root = /\/Root\s+(\d+ \d+ R)/.exec(tail)?.[1];
  if (!previous || !size || !root) throw new Problem('this browser writes a PDF that cannot be made large: use --as png or jpg');
  const head = Buffer.from(`\n${size} 0 obj\n<</Length ${filler.length}>>\nstream\n`), end = Buffer.from('\nendstream\nendobj\n');
  const object = bytes.length + 1, table = bytes.length + head.length + filler.length + end.length;
  return Buffer.concat([bytes, head, filler, end, Buffer.from(`xref\n${size} 1\n${String(object).padStart(10, '0')} 00000 n \ntrailer\n<</Size ${size + 1}/Root ${root}/Prev ${previous}>>\nstartxref\n${table}\n%%EOF\n`)]);
}

const listOf = (folder) => readJson(path.join(folder, 'papers.json'), []);

/** The names that the paper takes: --to as it is (the ending is added), else the kind and the next number. Several pictures are numbered. */
function namesOf(folder, { kind, to, as, many }) {
  const full = (stem) => (many > 1 ? Array.from({ length: many }, (_, i) => `${stem}-${i + 1}.${as}`) : [`${stem}.${as}`]);
  const free = (names) => names.every((name) => !existsSync(path.join(folder, name)));
  if (to !== undefined) {
    if (/[\\/:*?"<>|\u0000-\u001f]/.test(to) || to.startsWith('.') || /^papers(\.json)?$/i.test(to)) throw new Problem(`--to takes a name for the file, and no path: ${to}`);
    const names = full(to.replace(new RegExp(`\\.${as}$`, 'i'), ''));
    if (!free(names)) throw new Problem(`${names.join(', ')} is there already in ${folder}`);
    return names;
  }
  let n = 1;
  while (!free(full(`${kind}-${n}`))) n += 1;
  return full(`${kind}-${n}`);
}

export async function paper(run, kind, { who, says, as, spoiled, to } = {}, language = 'en') {
  if (!KINDS.includes(kind)) throw new Problem(`paper: ${kind} is no kind. There are: ${KINDS.join(', ')}`);
  /* invented, and seen to be: a mail and a phone of the kinds that are nobody's */
  for (const text of [who ?? '', ...says ?? []]) {
    const mail = /[\w.+-]+@(?!example\.com\b)[\w-]+\.[\w.-]+/.exec(text)?.[0];
    if (mail) throw new Problem(`${mail}: a mail on a paper is one at example.com`);
    const phone = (text.match(/(?<![\d-])(?:\+972[- ]?|0)5\d[- ]?\d{3}[- ]?\d{4}(?![\d-])/g) ?? []).find((p) => !/^050-?0000\d{3}$/.test(p));
    if (phone) throw new Problem(`${phone}: a phone on a paper is 050-0000xxx`);
  }
  const format = as ?? (spoiled !== 'locked' && (kind === 'card' || kind === 'photo') ? 'jpg' : 'pdf');
  if (spoiled === 'locked' && format !== 'pdf') throw new Problem('a locked paper is a pdf: leave out --as, or --as pdf');
  const words = wordsOf(language), date = new Date().toLocaleDateString('en-GB').replaceAll('/', '.');
  const fill = { who: who ?? words.say('paper.who'), says: says ?? [`${words.say('paper.number')}: 12-345-67`, `${words.say('paper.phone')}: 050-0000123`, `${words.say('paper.mail')}: sample@example.com`], say: words.say, date };
  const folder = path.join(run, 'papers');
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const drawnKind = spoiled === 'other' ? OTHER[kind] : kind, many = spoiled === 'pages' && format !== 'pdf' ? 3 : 1;
  namesOf(folder, { kind, to, as: format, many }); // said before anything is drawn
  const [width, height] = SIZES[drawnKind], html = htmlOf(drawnKind, spoiled, fill, words), shown = spoiled === 'cut' ? Math.round(width * 0.62) : width;
  const password = spoiled === 'locked' ? 'sample-1234' : null;
  let bytes = [];
  if (spoiled === 'empty') bytes = [Buffer.alloc(0)];
  else if (password) {
    const [jpeg] = await draw([{ as: 'jpg', html, width, height }]);
    bytes = [lockedPdf({ jpeg, width, height, password })];
  } else bytes = await draw(Array.from({ length: many }, (_, index) => ({ as: format, html, width: shown, height, index })));
  if (spoiled === 'broken') bytes = bytes.map((b) => b.subarray(0, Math.floor(b.length * 0.4)));
  if (spoiled === 'large') bytes = bytes.map((b) => enlarge(b, format));
  const names = alone(folder, () => {
    const taken = namesOf(folder, { kind, to, as: format, many });
    taken.forEach((name, i) => writeFileSync(path.join(folder, name), bytes[i], { mode: 0o600, flag: 'wx' }));
    writeJson(path.join(folder, 'papers.json'), [...listOf(folder), ...taken.map((file) => ({ file, kind, as: format, who: fill.who, says: fill.says, ...(spoiled ? { spoiled } : {}), ...(password ? { password } : {}), should: NOTICE[spoiled ?? 'whole'] }))], 0o600);
    return taken;
  });
  return [...names.map((name) => path.join(folder, name)), `${spoiled ? `spoiled, ${spoiled}: ` : ''}${NOTICE[spoiled ?? 'whole']}`, ...(password ? [`its password: ${password}`] : []), `what each paper is stands in papers.json; the folder can be given to a person: person.mjs open … --files "${folder}"`].join('\n');
}
