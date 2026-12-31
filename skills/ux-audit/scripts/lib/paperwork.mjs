// The papers of a product: what it takes, what it makes as a file or on a printer, and what it lets somebody sign.
// The map says so, part by part. What the code seems to say is only proposed: somebody who looked writes it.
import { isObject } from './base.mjs';
import { partsOf } from './map.mjs';
import { modelOf } from './touched.mjs';
import { placer, unseen } from './touch/place.mjs';
import { openSource } from './touch/source.mjs';
import { CODE } from './touch/uses.mjs';

export const PAPER_WAYS = ['in', 'out', 'sign'];
const text = (v) => (typeof v === 'string' ? v.trim() : '');

/** A part that says something of papers: anything but nothing at all and {}, which says that somebody looked and there are none. */
const speaks = (part) => part.papers !== undefined && part.papers !== null && !(isObject(part.papers) && !Object.keys(part.papers).length);
/** Whether the map says anything of papers at all. Where it does not, nothing is asked for, printed or shown. */
export const hasPapers = (map) => partsOf(map).some((p) => p.state !== 'planned' && speaks(p));

const isWays = (v) => Array.isArray(v) && v.length > 0 && v.every((w) => PAPER_WAYS.includes(w)) && new Set(v).size === v.length;
const whole = (key, paper) => /^[a-z0-9][a-z0-9-]*$/.test(key) && isObject(paper) && Boolean(text(paper.says)) && isWays(paper.is);

/** All the papers that are written whole: "calls.report", what it is called, what is done with it, and in which part. */
export const mapPapers = (map) => partsOf(map).filter((p) => p.state !== 'planned' && isObject(p.papers))
  .flatMap((p) => Object.entries(p.papers).filter(([key, paper]) => whole(key, paper)).map(([key, paper]) => ({ id: `${p.name}.${key}`, says: text(paper.says), is: paper.is, part: p.title })));

/** What is written wrongly of a paper, each with what to write. */
export function problemsOfPapers(map) {
  const form = '{"says": "Consent to treatment", "is": ["sign", "out"]}';
  return partsOf(map).filter((p) => p.state !== 'planned' && speaks(p)).flatMap((p) => {
    if (!isObject(p.papers)) return [`map.json: ${p.name}.papers: {"consent": ${form}}, and {} where there are none`];
    return Object.entries(p.papers).flatMap(([key, paper]) => {
      const at = `map.json: ${p.name}.papers.${key}`;
      if (!/^[a-z0-9][a-z0-9-]*$/.test(key) || !isObject(paper)) return [`${at}: a short name in small letters, digits and -, and ${form}`];
      return [...(text(paper.says) ? [] : [`${at}.says: what its people call it`]), ...(isWays(paper.is) ? [] : [`${at}.is: a list, of in (the product takes it), out (it makes it as a file or on a printer), sign`])];
    });
  });
}

// ---- what the code seems to say

const SEEMS = { in: 'take a file', sign: 'be signed', out: 'make a file or to print' };
const TAKES = /\btype\s*[:=]\s*\{?\s*\\?["'`]file\\?["'`]|<InputFile\b|\bshowOpenFilePicker\b|\bfile_field\b|\bFileField\b|\$_FILES\b|\brequest\.(FILES|files)\b/;
const PAD_LIBRARY = /signature[-_]?pad|signature[-_]?canvas/i;
const SIGNING = /signature|\bsign[-_ ]?(here|pad|box|canvas)\b|חתימה|חתום|חתמ/i;
const DRAWN_ON = /<canvas\b|\bgetContext\(|createElement\(\s*["'`]canvas|\bpointerdown\b|\btouchstart\b|\bpad\b/i;
const NEAR = 12;
const MAKES = /\bwindow\.print\b|application\/pdf|content-disposition|\bjspdf\b|\bpdfkit\b|\bpdf-lib\b|@react-pdf\b|\bpdfmake\b|\bhtml2pdf\b|\.pdf\(\s*\{|\bweasyprint\b|\breportlab\b|\bwkhtmltopdf\b|\bwicked_pdf\b|\bdompdf\b|\btcpdf\b|\bfpdf\b|\bprawn\b/i;
/** A bare print() is the printer on a page, and a line on the console in Python and Ruby. */
const PRINTS = /(?<![\w.$])print\s*\(\s*\)(?!\s*\{)/, ON_A_PAGE = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|html?|liquid|php|erb|ejs|hbs)$/i;
/** A field that says what it takes names a PDF and makes none. */
const ONLY_TAKES = /\baccept\s*[=:]/i;

/** The first line of a file at which each kind is seen, from 0. */
function signsIn(file, content) {
  const lines = content.split('\n'), found = new Map();
  lines.forEach((line, i) => {
    if (line.length > 2000) return;
    const sign = PAD_LIBRARY.test(line) || (SIGNING.test(line) && lines.slice(Math.max(0, i - NEAR), i + NEAR + 1).some((l) => DRAWN_ON.test(l)));
    const out = (MAKES.test(line) && !ONLY_TAKES.test(line)) || (ON_A_PAGE.test(file) && PRINTS.test(line) && !/\bfunction\b/.test(line));
    for (const [kind, is] of [['in', TAKES.test(line)], ['sign', sign], ['out', out]]) if (is && !found.has(kind)) found.set(kind, i);
  });
  return found;
}

/**
 * Where the code seems to handle a paper: [{where, kind, file, line}]. `where` is a part, or why none is told.
 * A line belongs to the part where a change of it would be felt: the same reading as `touched`.
 */
export function proposedPapers(root, map) {
  const avoid = Array.isArray(map.avoid) ? map.avoid.filter((a) => typeof a === 'string') : [];
  const source = openSource(root, avoid), signs = source.names.filter((f) => CODE.test(f) && !unseen(f)).flatMap((file) => [...signsIn(file, source.text(file))].map(([kind, i]) => ({ file, kind, i })));
  if (!signs.length) return [];
  const model = modelOf(root, null, source, map);
  const { place } = placer({ source, parts: model.parts, rows: model.rows, rails: Boolean(source.has(/^config\/routes\.rb$/)), gone: [] });
  const out = new Map();
  for (const { file, kind, i } of signs) {
    const said = model.parts.size ? place(file, { lines: [i], gone: [], whole: false }) : { unplaced: true };
    const where = said.parts ? [...said.parts.keys()] : said.shared ? [`in a file shared by ${said.shared} parts`] : said.unplaced ? ['part not known'] : [];
    for (const at of where) {
      // whoever wrote what a part has, or that it has nothing, has answered
      if (said.parts && isObject(model.parts.get(at)?.papers)) continue;
      const key = said.parts ? `${at} ${kind}` : `${at} ${kind} ${file}`;
      if (!out.has(key)) out.set(key, { where: at, kind, file, line: i + 1 });
    }
  }
  return [...out.values()].sort((a, b) => (a.where < b.where ? -1 : a.where > b.where ? 1 : PAPER_WAYS.indexOf(a.kind) - PAPER_WAYS.indexOf(b.kind)) || (a.file < b.file ? -1 : 1));
}

const MOST_SAID = 40;

export function proposedInWords(rows) {
  if (!rows.length) return [];
  return [
    'Papers, by the code alone. Look, and write into map.json what a part has: "papers": {"consent": {"says": "Consent to treatment", "is": ["sign", "out"]}}, is of in, out, sign; and {} where there are none.',
    ...rows.slice(0, MOST_SAID).map((r) => `  ${r.where}: seems to ${SEEMS[r.kind]} (${r.file}:${r.line})`),
    ...(rows.length > MOST_SAID ? [`  and ${rows.length - MOST_SAID} more places`] : []),
  ];
}
