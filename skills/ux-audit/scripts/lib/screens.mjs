// Which files of a project a person sees, and which part of the product each belongs to. By names alone.

export const NEVER = /(^|\/)(node_modules|vendor|bower_components|dist|build|out|coverage|target|Pods|DerivedData|__pycache__|\.[^/]+)\/|(^|\/)(tests?|specs?|__tests__|__mocks__|e2e|cypress|playwright|stories|storybook|fixtures?|mocks?|snapshots?|migrations?|evals?)\/|[._-](test|spec|stories|story|snap|mock|d|config|min)\.[^/]+$|\.(d\.ts|map|lock)$/i;
const ALWAYS = /\.(tsx|jsx|vue|svelte|astro|html?|liquid|twig|erb|haml|slim|cshtml|razor|xaml|ejs|hbs|handlebars|mustache|pug|jade|njk|j2|jinja2?|heex|leex|storyboard|xib|mdx|wxml|qml)$|\.blade\.php$/i;
const LOOKS = /\.(css|scss|sass|less|styl)$/i;
const BY_FOLDER = [
  [/(^|\/)(screens?|pages?|views?|widgets?|ui|features?|components?|presentation)\/.*\.(dart|swift|kt|kts|js|ts|php)$/i, null],
  [/(Screen|Page|View|Dialog|Sheet|Activity|Fragment|ViewController|Widget|Form)\.(dart|swift|kt|java|cs|js|ts)$/, null],
  [/_(screen|page|view|dialog|sheet|widget|form)\.dart$/, null],
  [/(^|\/)res\/(layout|menu)[^/]*\/.*\.xml$/, null],
  [/(^|\/)(public|static|www|assets)\/(?!.*(vendor|lib)\/).*\.(js|mjs)$/i, null],
  [/(^|\/)(wp-content\/)?themes\/.*\.php$|(^|\/)(admin|templates?|partials|template-parts|woocommerce)\/.*\.php$/i, null],
  [/(^|\/)(locales?|i18n|lang|languages|messages|translations?)\/.*\.(json|ya?ml|po|php|arb|strings|properties)$/i, null],
  [/(^|\/)(cmd|commands?|bin)\/[^/]+(\/[^/]+)*\.(js|mjs|cjs|ts|go|rs|py|rb|sh)$|(^|\/)cli\.(js|mjs|cjs|ts|py|rb)$/i, null],
  [/(^|\/)(content|posts?|_posts|blog)\/.*\.mdx?$/i, null],
];

export function isScreen(file) {
  const plain = file.replace(/(^|\/)\.maestro\//, '$1x/');
  if (NEVER.test(plain)) return false;
  return ALWAYS.test(file) || LOOKS.test(file) || BY_FOLDER.some(([way]) => way.test(file));
}

/** Folders that say how a project is built and not what a part of it is for. */
const HOLDERS = new Set(('src app apps packages package libs lib web www client frontend front-end main java kotlin com org res layout views view pages page screens screen routes route templates template '
  + 'components component features feature modules module ui widgets widget presentation resources assets asset public static styles style css scss sections snippets blocks layouts partials template-parts '
  + 'admin-pages wp-content themes plugins theme includes inc php js ts html content cmd commands command bin internal pkg lib source sources project core shared common base global default server').split(' '));
const PLAIN = /^(index|page|layout|main|app|root|default|template|style|styles|theme|loading|error|not-found|_app|_document|\+page|\+layout|show|list|edit|new|create|detail|details|form|view|screen|home)$/i;
const WORDS = /[_-]?(screen|page|view|dialog|sheet|widget|form|activity|fragment|controller|card|list|table|panel|modal|drawer|section|template|detail|details|edit|new)s?$/i;
const LANGUAGE = /^[a-z]{2}([-_][A-Za-z]{2})?$/;

const clean = (word) => word.replace(/([a-z\d])([A-Z])/g, '$1-$2').replace(/[_\s]+/g, '-').toLowerCase();

/** The part of the product that a file belongs to, as well as names can say it. `named` is what the person wrote in the settings. */
export function areaOf(file, named = {}) {
  for (const [area, places] of Object.entries(named)) {
    if ([].concat(places).some((p) => file === p || file.startsWith(p.replace(/\*+$/, '').replace(/([^/])$/, '$1/')) || (p.endsWith('*') && file.startsWith(p.replace(/\*+$/, ''))))) return area;
  }
  const steps = file.split('/'), last = steps.pop();
  if (/(^|\/)(locales?|i18n|lang|languages|messages|translations?)\//i.test(file)) return 'words';
  const monorepo = /^(apps|packages)$/.test(steps[0]) && steps.length > 2 ? `${steps[1]}: ` : '';
  const folders = steps.slice(monorepo ? 2 : 0).filter((s) => !/^[([@_{:$]/.test(s) && !HOLDERS.has(s.toLowerCase()) && !LANGUAGE.test(s));
  if (folders.length) return monorepo + clean(folders[0]);
  const name = last.replace(/^\d{4}-\d\d-\d\d-/, '').replace(/\..*$/, '').replace(/^[_[(+]+|[\])]+$/g, '');
  if (LOOKS.test(last)) return `${monorepo}look`;
  if (PLAIN.test(name) || !name) return `${monorepo}home`;
  const bare = clean(name).replace(WORDS, '');
  return monorepo + (bare || clean(name)).split('-').slice(0, 2).join('-');
}
