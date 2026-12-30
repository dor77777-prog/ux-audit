// Which papers of a project say what the product is, what was decided and what is planned. By names alone.
const PAPER = /\.(md|mdx|rst|adoc|txt)$/i;
/** Papers of something else: texts of the site itself, notes of tools, of pictures, of tests, and what was put away. */
const APART = /(^|\/)(\.[^/]+|content|posts?|_posts|blog|archived?|old|attic|assets|images?|pictures?|icons?|fonts?|tools?|scripts?|skills|agents|prompts|templates?|tests?|e2e|fixtures?|examples?|samples?|changelogs?|licen[cs]es?)\/|(^|\/)(change-?log|licen[cs]e|notice|security|code_of_conduct|pull_request_template|robots|requirements[^/]*)\.[a-z]+$/i;
const README = /(^|\/)README(\.[\w-]+)?\.(md|rst|txt)$/i;
const WORTH = /decision|adr|architect|status|state|road-?map|spec|requirement|plan|glossary|roles?|flows?|feature|project|product|overview|about|domain|getting|set-?up|install|develop|vision|scope|אפיון|החלט|מצב|תוכנית|תכנית|דרישות/i;
const DOCS = /(^|\/)(docs?|documentation|wiki)$/i;
const MOST = 10, SHELF = 7;

const depth = (f) => f.split('/').length;
const nearer = (a, b) => depth(a) - depth(b) || (a < b ? -1 : 1);

export function papersOf(names) {
  const all = names.filter((f) => PAPER.test(f) && !APART.test(f));
  const folders = new Map();
  for (const f of all) {
    const folder = f.includes('/') ? f.slice(0, f.lastIndexOf('/')) : '';
    folders.set(folder, [...(folders.get(folder) ?? []), f]);
  }
  // a folder with many papers is said once, with the last of them: whoever needs one opens the folder
  const shelves = [...folders].filter(([folder, files]) => folder && !DOCS.test(folder) && files.length >= SHELF)
    .map(([folder, files]) => ({ folder, many: files.length, last: [...files].sort().pop() })).sort((a, b) => nearer(a.folder, b.folder));
  const shelved = new Set(shelves.map((s) => s.folder));
  const worth = (f) => (README.test(f) ? (f.includes('/') ? 2 : 0) : WORTH.test(f.split('/').pop()) || /(^|\/)(adr|decisions)\//i.test(f) ? 1 : 3);
  const one = all.filter((f) => !shelved.has(f.includes('/') ? f.slice(0, f.lastIndexOf('/')) : '')).sort((a, b) => worth(a) - worth(b) || nearer(a, b));
  return { papers: one.slice(0, MOST).map((file) => ({ file, sure: worth(file) < 2 })), shelves: shelves.slice(0, 8) };
}
