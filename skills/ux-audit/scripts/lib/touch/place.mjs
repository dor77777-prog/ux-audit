// From a changed file to the parts of the product that it is felt in, and how that is known. The first way that holds counts.
import { addressesIn, plain, telling } from './addresses.mjs';
import { around, defined, namesAt } from './blocks.mjs';
import { dataOf } from './data.mjs';
import { MOST_PARTS, reacher } from './reach.mjs';
import { DECLARES } from './units.mjs';
import { CODE, usesIn } from './uses.mjs';
import { KEYS, NOT_OURS } from './source.mjs';

/** What nobody who uses the product sees: documents, tests, the settings of the build and of the keys. */
const UNSEEN = /(^|\/)(tests?|specs?|__tests__|__mocks__|e2e|cypress|playwright|stories|storybook|fixtures?|mocks?|snapshots?|evals?|docs?)\/|[._-](test|spec|stories|story|snap)\.[^/]+$|(^|\/)test_[^/]+\.py$|\.(md|txt|lock|map|log|d\.ts)$|(^|\/)(\.[^/]+(\/.*)?|package(-lock)?\.json|composer\.(json|lock)|pnpm-[\w-]+\.ya?ml|tsconfig[^/]*\.json|jsconfig\.json|[\w.-]+\.config\.[cm]?[jt]s|Dockerfile[^/]*|docker-compose[^/]*|Makefile|LICENSE[^/]*)$/i;
export const unseen = (file) => KEYS.test(file) || NOT_OURS.test(file) || UNSEEN.test(file);

const FRAMES = /^(layout|template|\+layout|_app|_document)\.[cm]?[tj]sx?$|^\+layout\.svelte$/;
const IMPORTS = /^\s*(import\b|export\b[^=]*\bfrom\b)|\brequire\(\s*["'`]/;
/** A line that brings a file in, also in the middle of it. */
const BRINGS = /^\s*(import|export)\b|\b(import|require)\s*\(/;
const HOME = /(\.(get|post|put|delete|all|page)\(|\bpath\s*[:=]\s*\{?|route\()\s*["'`]\/["'`]/;
const wordIn = (name, line) => new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])`).test(line);
const folderOf = (f) => f.slice(0, f.lastIndexOf('/') + 1);

/** A file of a pattern that somebody wrote in map.json: the file itself, a folder, or the beginning of a path with "*" after it. */
export const fits = (file, patterns) => [].concat(patterns ?? []).some((p) => {
  if (typeof p !== 'string' || !p) return false;
  const way = p.replace(/^\.\//, ''), head = way.replace(/\*+$/, '');
  return way.endsWith('*') ? file.startsWith(head) : file === way || file.startsWith(way.replace(/\/?$/, '/'));
});

/**
 * `parts` is a Map of name → {title, pages, files}; `rows` what pages.mjs found, each with the parts of the map that it is.
 * `gone` are files that are no longer there.
 */
export function placer({ source, parts, rows, rails, gone }) {
  const uses = usesIn(source, gone), total = parts.size;
  /** For each file that holds pages: which parts, and by which addresses. */
  const holds = new Map();
  for (const { file, also = [], page, names } of rows) for (const at of [file, ...also]) for (const name of names) {
    if (!holds.has(at)) holds.set(at, new Map());
    if (!holds.get(at).has(name)) holds.get(at).set(name, new Set());
    holds.get(at).get(name).add(page);
  }
  // in a Rails project the address of a controller and of its views is in their names
  if (rails) for (const file of source.names) {
    const name = /^app\/controllers\/([\w/]+?)_controller\.rb$/.exec(file)?.[1] ?? /^app\/views\/([\w/]+?)\/[^/]+$/.exec(file)?.[1];
    if (name && parts.has(name.split('/')[0])) holds.set(file, new Map([[name.split('/')[0], new Set([`/${name}`])]]));
  }

  // a part that no address was found for, and that has a page of its own name
  const placed = new Set([...holds.values()].flatMap((of) => [...of.keys()]));
  for (const name of parts.keys()) if (!placed.has(name)) for (const file of source.names) {
    if (/\.html?$/i.test(file) && !unseen(file) && !holds.has(file) && file.slice(file.lastIndexOf('/') + 1).replace(/\.\w+$/, '').toLowerCase() === name.toLowerCase()) holds.set(file, new Map([[name, new Set()]]));
  }

  const lines = new Map();
  const linesOf = (file) => {
    if (!lines.has(file)) lines.set(file, source.text(file).split('\n'));
    return lines.get(file);
  };

  /** The parts whose pages are spoken of in these lines of a file that holds several. */
  function said(file, text) {
    // "/students/*" is the page "/students": what changes in an address is no other page
    const found = new Set(), here = new Set([...addressesIn(text)].map((a) => a.replace(/(\/\*)+$/, '') || '/'));
    for (const [name, pages] of holds.get(file)) for (const page of pages) {
      if (page === '/' ? HOME.test(text) : page.startsWith('/') ? here.has(plain(page).replace(/(\/\*)+$/, '')) : wordIn(page, text)) found.add(name);
    }
    return found;
  }

  /** The line that declares the screen around a line says which it is, whatever links stand inside it. */
  function declared(file, i) {
    const all = linesOf(file), many = holds.get(file).size;
    for (const block of around(all, i)) for (let head = block.from; head <= block.to; head += 1) {
      const found = DECLARES.test(all[head]) ? said(file, all[head]) : null;
      if (found?.size && found.size < many) return found;
      if (!/^\s*(@|#\[)/.test(all[head])) break;
    }
    return null;
  }

  /** Which of the parts of a file of many a line of it belongs to, or null when nothing there says. */
  function narrowLine(file, i, deep = 0) {
    const all = linesOf(file), many = holds.get(file).size;
    const first = declared(file, i);
    if (first) return first;
    for (const block of around(all, i)) {
      const found = said(file, all.slice(block.from, block.to + 1).join('\n'));
      if (found.size && found.size < many) return found;
      if (found.size) return null;
      // a helper with a name is felt where it is used, and not in all that stands around it
      let name = null, head = block.from;
      for (; head <= block.to && !name; head += 1) { name = defined(all[head]); if (!/^\s*(@|#\[)/.test(all[head])) break; }
      if (name && deep < 2) {
        const used = new Set();
        for (let u = 0; u < all.length; u += 1) {
          if ((u >= block.from && u <= block.to) || IMPORTS.test(all[u]) || !wordIn(name, all[u])) continue;
          for (const part of narrowLine(file, u, deep + 1) ?? []) used.add(part);
        }
        if (used.size) return used.size < many ? used : null;
      }
    }
    return null;
  }
  function narrow(file, at) {
    const found = new Set();
    for (const i of at) for (const part of narrowLine(file, i) ?? []) found.add(part);
    return found.size ? found : null;
  }

  /** The lines of a file in which these names stand, beside the lines that only bring them in. */
  const usedAt = (file, names) => linesOf(file).map((line, i) => (!IMPORTS.test(line) && names.some((n) => wordIn(n, line)) ? i : -1)).filter((i) => i >= 0);

  const owned = new Map();
  /** In a file of many pages, the parts that one thing it brings in belongs to; null for all of them. */
  function ownersOf(file, edge) {
    const key = `${file}\0${edge.to}\0${edge.names}`;
    if (!owned.has(key)) {
      // where its names are used; and where nothing is named, the line that brings it in: "if (hash === '#/menu') import('./menu.js')"
      const used = usedAt(file, edge.names), stem = edge.to.slice(edge.to.lastIndexOf('/') + 1).replace(/\.\w+$/, '');
      owned.set(key, narrow(file, used.length ? used : linesOf(file).map((line, i) => (BRINGS.test(line) && line.includes(stem) ? i : -1)).filter((i) => i >= 0)));
    }
    return owned.get(key);
  }

  const theme = source.has(/(^|\/)layout\/theme\.liquid$/);
  const frames = source.names.filter((f) => FRAMES.test(f.slice(f.lastIndexOf('/') + 1)));
  const closures = new Map();
  /** All the files that a part stands on: its pages, what frames them, what map.json gives it, and all that these use. */
  function closure(name) {
    if (closures.has(name)) return closures.get(name);
    const own = [...holds].filter(([, of]) => of.has(name)).map(([file]) => file);
    const start = new Set([...own, ...frames.filter((f) => own.some((o) => o.startsWith(folderOf(f)) && o !== f)), ...(theme ? [theme] : []), ...source.names.filter((f) => fits(f, parts.get(name).files))]);
    const seen = new Set(start), queue = [...start];
    while (queue.length) {
      const file = queue.shift(), many = start.has(file) && (holds.get(file)?.size ?? 0) > 1;
      for (const edge of uses(file)) {
        if (seen.has(edge.to)) continue;
        if (many && holds.get(file).has(name)) {
          const of = ownersOf(file, edge);
          if (of && !of.has(name)) continue;
        }
        seen.add(edge.to);
        queue.push(edge.to);
      }
    }
    closures.set(name, seen);
    return seen;
  }
  const ownersAll = (file) => new Set([...parts.keys()].filter((name) => closure(name).has(file)));

  let importers = null;
  function importersOf(file) {
    if (!importers) {
      importers = new Map();
      for (const from of source.names.filter((f) => CODE.test(f) && !UNSEEN.test(f))) for (const edge of uses(from)) {
        if (!importers.has(edge.to)) importers.set(edge.to, []);
        importers.get(edge.to).push({ from, names: edge.names, ...(edge.clause ? { clauses: [edge.clause] } : {}) });
      }
    }
    return importers.get(file) ?? [];
  }
  /** Whether a file that imports this one by name speaks of one of the names that changed. */
  const speaks = ({ from, names }, changed) => !changed.length || !names.length || names.some((n) => changed.includes(n)) || usedAt(from, changed).length > 0;

  const reaching = new Map();
  /** Whether a file is part of what stands above the whole product: the start of the server, the frame around every screen. */
  function inFrame(file, changed) {
    if (total <= 3) return false;
    const seen = new Set([file]), queue = importersOf(file).filter((e) => speaks(e, changed)).map((e) => e.from);
    while (queue.length) {
      const at = queue.shift();
      if (seen.has(at) || holds.has(at)) continue;
      seen.add(at);
      if (!reaching.has(at)) {
        const below = new Set([at]), next = [at];
        while (next.length) for (const e of uses(next.shift())) if (!e.named && !below.has(e.to)) { below.add(e.to); next.push(e.to); }
        const covered = new Set([...holds].filter(([f]) => below.has(f)).flatMap(([, of]) => [...of.keys()]));
        reaching.set(at, covered.size * 2 > total);
      }
      if (reaching.get(at)) return true;
      queue.push(...importersOf(at).map((e) => e.from));
    }
    return false;
  }

  const engine = reacher({ source, parts, holds, rows, uses, importersOf, ownersAll, unseen }), { reach } = engine;
  const all = (names, how, via) => ({ parts: new Map([...names].map((name) => [name, { how, ...(via ? { via } : {}) }])) });
  const pageOf = (name) => [...holds].find(([, of]) => of.has(name))?.[0];

  /**
   * `change` is one place: {lines: [numbers from 0], gone: [text], whole}. Said of it: {parts: Map(name → {how, via})}, or
   * {shared: of how many parts}, or {unplaced}, or {unseen}.
   */
  function place(file, change) {
    const by = [...parts].filter(([, p]) => fits(file, p.files)).map(([name]) => name);
    if (by.length) return all(by, 'files');
    const held = holds.get(file);
    if (!held && unseen(file)) return { unseen: true };

    const own = linesOf(file), lines = change.whole ? own.map((_, i) => i).filter((i) => own[i].trim()) : change.lines, at = lines.slice(0, 400), gone = change.gone ?? [];
    const names = [...namesAt(own, at), ...gone.filter((l) => !/^\s/.test(l)).map(defined).filter(Boolean)];
    const owners = held ? new Set() : ownersAll(file);
    const found = reach(file, { lines: at, gone });
    const told = found.parts.size > MOST_PARTS || (total > 3 && found.parts.size === total) ? { shared: found.parts.size } : found.parts.size ? { parts: found.parts } : null;
    if (owners.size && inFrame(file, names)) return told && [...addressesIn([...at.map((i) => own[i] ?? ''), ...gone].join('\n'))].some(telling) ? told : { shared: total };
    if (told) return told;
    // nothing here names a part, and still the parts that stand on the file are known
    if (owners.size) return owners.size <= MOST_PARTS ? all(owners, 'used', pageOf([...owners][0])) : { shared: owners.size };
    if (!held && inFrame(file, names)) return { shared: total };
    return found.wide ? { shared: found.wide } : { unplaced: true };
  }

  return { place, holds, felt: dataOf({ ...engine, importersOf, uses }) };
}
