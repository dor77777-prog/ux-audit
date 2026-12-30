// A way that is not there, in a product that answers 200 to everything and draws "not found" by itself: known by what it draws for a way that surely does not exist.
import { templateOf } from './address.mjs';

const WORD = 'no-such-page-zz', MOST = 4;
/** An address to which a product sends whatever it does not know, and that says so itself. */
const SAYS_SO = /(^|[/#!_-])(404|not[-_]?found)([/.?_-]|$)/i;
const markOf = (url) => { const { hash } = new URL(url), mark = /^#!?\/?/.exec(hash)?.[0] ?? ''; return hash === '#' ? '' : mark; };
/** `#name`, with no slash: it may as well be a part of the page, or be handled by the page itself. */
export const isBare = (url) => markOf(url) === '#';

/** The same form of address with a word that is nobody's: `ask` is the way that is not there, and `plain` the page under it. */
export function unknownOf(url, address) {
  const { origin, pathname } = new URL(url), mark = markOf(url);
  return mark ? { form: pathname + mark, ask: origin + pathname + mark + WORD, plain: origin + pathname } : { form: '/', ask: new URL(WORD, address).href, plain: address };
}

/* where somebody can come in, it is the sign-in and not "not found"; and what never came to rest is not known */
const drawnBy = (seen) => (seen?.said !== undefined && seen.status && seen.status < 400 && seen.rested !== false && !seen.asks ? seen : null);
const alike = (a, b) => a.shape === b.shape && (a.said === b.said || a.bare === b.bare);

/** What the product draws for a way that is not there. Null when that says nothing: it is the first page, the page under it, a sign-in, or another page to which it sends. */
function drawingOf({ ask }, none, base, start) {
  const drawn = drawnBy(none), moved = drawn && templateOf(none.at ?? ask) !== templateOf(ask), at = drawn && new URL(none.at ?? ask);
  if (!drawn || base?.said === undefined || (moved && !SAYS_SO.test(at.pathname + at.hash))) return null;
  if ([base, start].some((page) => page?.said !== undefined && alike(drawn, page)) || (isBare(ask) && base.shape === drawn.shape)) return null;
  return { shape: drawn.shape, said: drawn.said, bare: drawn.bare, at: moved ? templateOf(none.at) : null };
}

/** Asks in the name of one role, once for each form of address among the ways, and returns what is drawn there. `seen` are screens that were looked at already, by their address. */
export async function askNowhere({ browser, name, address, urls, seen = new Map(), options = {}, pause = async () => undefined }) {
  const forms = new Map(urls.map((url) => unknownOf(url, address)).map((one) => [one.form, one])), found = new Map();
  const visit = async (url) => {
    if (!seen.has(url) && !browser.tired?.()) {
      await pause();
      try { const [came] = await browser.visits(name, [{ url }], options); seen.set(url, came); } catch (error) { if (error.dead) throw error; }
    }
    return seen.get(url);
  };
  for (const one of [...forms.values()].slice(0, MOST)) {
    const none = await visit(one.ask), draw = async () => drawingOf(one, none, await visit(one.plain), await visit(address));
    if (!await draw()) continue;
    /* a page that was seen a while ago may have changed since, by a message that came: what is to prove anything is looked at again */
    for (const url of [one.plain, address]) seen.delete(url);
    found.set(one.form, await draw());
  }
  return { is: (url, came) => {
    const known = found.get(unknownOf(url, address).form), drawn = known && drawnBy(came);
    return !!drawn && alike(drawn, known) && templateOf(came.at ?? url) === (known.at ?? templateOf(url));
  } };
}
