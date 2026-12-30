// What of one visit no product should do, and by which name. Nothing here asks anything of anybody: it reads what the visit brought.
import { templateOf } from './address.mjs';

/** The kinds, the heaviest first. */
export const KINDS = ['leak', 'server', 'stuck', 'error', 'deadlink', 'refused', 'sum', 'value', 'blank', 'failed', 'low', 'covered', 'cut', 'wide', 'counted', 'faint', 'nameless', 'untied'];
/** What is judged by how the page looks, and says nothing when its look did not come. */
const LOOK = ['covered', 'cut', 'wide', 'faint', 'blank'];
/** Somebody led the role there: the product itself, or the lead. */
const LED = ['start', 'given', 'link', 'opens', 'beside'];

const SMALL = /favicon|apple-touch-icon|\.map$|\/\.well-known\/|robots\.txt$|manifest\.(json|webmanifest)$/i;
const NOISE = /ResizeObserver loop|^AbortError|The operation was aborted|The user aborted|Load failed$|play\(\) request was interrupted/i;
const callOf = (c) => `${c.method} ${templateOf(c.url).split('#')[0]}`;
const messageOf = (text) => text.replace(/https?:\/\/\S+/g, 'an address').replace(/\d+/g, 'N').replace(/^Uncaught\s+/, '').slice(0, 160);

export function oddOf(seen) {
  if (seen.download || seen.gone) return [];
  const found = [], tell = (kind, what, more = {}) => { if (!found.some((o) => o.what === `${kind}: ${what}`)) found.push({ kind, what: `${kind}: ${what}`, words: '', ...more }); };
  const calls = seen.calls.filter((c) => !SMALL.test(new URL(c.url).pathname)), screen = templateOf(seen.url);
  if (seen.stuck) tell('stuck', screen);
  for (const c of calls) if (c.status >= 500) tell('server', `${callOf(c)} ${c.status}`);

  /* An address that was read in the code, or that is another role's: a refusal is right there, and a number may be one that is not */
  const refused = calls.some((c) => c.status === 401 || c.status === 403), missing = seen.status >= 400 || calls.some((c) => c.status === 404 || c.status === 410);
  const led = LED.includes(seen.source) || (['code', 'number'].includes(seen.source) && !refused && !missing);
  if (!led) return found;

  /* the product answers, and draws "not found": a fault of the link that leads there, and none when nobody's link does */
  const linked = !!seen.link && ['link', 'beside'].includes(seen.source), by = { words: seen.words ?? '', ...(linked && seen.from ? { from: seen.from } : {}) };
  if (seen.none && !linked) return found;
  if (seen.status === 404 || seen.status === 410) tell('deadlink', `${screen} ${seen.status}`, by);
  else if (seen.none) tell('deadlink', `${screen} draws "not found"`, { ...by, drawn: true });
  for (const c of calls) {
    if (c.type === 'document' && [404, 410].includes(c.status)) continue;
    if (c.status === 401 || c.status === 403) { if (seen.role !== 'nobody' && !seen.same && seen.source !== 'beside') tell('refused', `${callOf(c)} ${c.status}`); continue; }
    if (c.failed) tell('failed', `${callOf(c)} without an answer`);
    else if (c.status >= 400 && c.status < 500 && c.status !== 429 && c.status !== 408) tell('failed', `${callOf(c)} ${c.status}`);
  }
  /* What the check itself held may be what the page then stumbles over */
  const kept = seen.held.length ? `the check held: ${seen.held.slice(0, 3).join(', ')}` : null, from = (types) => seen.outside.find((o) => types.includes(o.type))?.origin;
  const code = from(['script', 'fetch', 'xhr', 'websocket']), look = from(['stylesheet']);
  const why = kept ?? (code ? `a part of the page comes from ${code}, which was not given` : null);
  for (const text of seen.errors) if (!NOISE.test(text)) tell('error', messageOf(text), { ...(seen.console.length ? { console: seen.console.slice(0, 3) } : {}), ...(why ? { unsure: why } : {}) });
  for (const o of seen.odd ?? []) {
    const unsure = LOOK.includes(o.kind) && look ? `the look of the page comes from ${look}, which was not given` : ['value', 'blank'].includes(o.kind) ? why : null;
    if (!found.some((x) => x.what === o.what)) found.push({ ...o, ...(unsure ? { unsure } : {}) });
  }
  return found;
}
