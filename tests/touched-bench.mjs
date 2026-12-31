// What the tests of `touched` share: a small project in git with its map made, and a change in it to ask about.
import { renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { audit, bench, scenario } from './audit-bench.mjs';

/** A project in git, its map made, and all of it in a commit: what is changed after that is what `touched` is asked about. */
export const made = (t, files, opts) => {
  const b = bench(t, opts);
  b.git('init', '-q', '.');
  b.files(files);
  b.commit();
  b.tool('map');
  b.said = (...more) => JSON.parse(b.tool('touched', '--since', 'HEAD', '--json', ...more));
  b.change = (tree) => { b.files(tree); return b.said(); };
  /** A change of one text of one file; asked about alone, and then taken into a commit. */
  b.swap = (file, from, to) => {
    const was = b.now?.[file] ?? files[file];
    if (!was.includes(from)) throw new Error(`${file} does not hold: ${from}`);
    b.now = { ...b.now, [file]: was.replace(from, () => to) };
    const said = b.change({ [file]: b.now[file] });
    b.commit();
    return said;
  };
  b.map = (more) => {
    const file = path.join(b.projectHome(), 'map.json'), map = b.read(file);
    for (const [name, part] of Object.entries(more)) map.parts[name] = { ...map.parts[name], ...part };
    writeFileSync(file, JSON.stringify(map));
  };
  return b;
};
export const names = (said) => said.parts.map((p) => p.name);
export const hows = (said) => Object.fromEntries(said.parts.map((p) => [p.name, p.files.map((f) => f.how).join()]));

export const calm = (more = {}) => audit({ findings: [], scenarios: [scenario({ status: 'pass', findings: [] })], proposals: [], conclusions: [{ title: 'א', says: 'ב', findings: [] }], ...more });

/** A run with its report. The map is put away meanwhile: a report over a map asks much of it, and that is another matter. */
export const aside = (b, act) => {
  const file = path.join(b.projectHome(), 'map.json'), away = `${file}.away`;
  renameSync(file, away);
  try {
    return act();
  } finally {
    renameSync(away, file);
  }
};
export const ran = (t, files) => {
  const b = made(t, files);
  aside(b, () => b.whole(calm()));
  return b;
};
