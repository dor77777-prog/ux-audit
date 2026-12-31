// Addresses as they are written in code, brought to one form: what changes in them is held as equal.
/* a route is written as it is asked, with what changes in it, or as an expression: "/staff/(\d+)/invite" */
const LITERAL = /(?<=["'`])\^?#?\/(?:\$\{[^}\n]*\}|<[\w:]+>|\((?:\\{1,2}\w|[^()"'`\n\\])*\)[+*?]?|[^"'`\s?#<>\\$()]|\$(?!\{))*(?=\$?["'`?#])/gu;
/** In a line that declares a route, the first word in quotes is an address also without a slash at its head. */
const DECLARED = /(?:\b(?:re_)?path\(|\bRoute::\w+\(|\bpath\s*[:=]\s*\{?)\s*r?["'`]([^"'`\n]{0,120})["'`]|^\s*(?:resources?|get|post|match)\s+[:"']+([\w/:-]+)/g;
/** These stand everywhere, and say nothing of where a change is felt. */
const EVERYWHERE = /^\/(static|assets|public|login|logout|signin|signout)?(\/|$)|\.\w{1,5}$/;

export function plain(address) {
  const steps = address.replace(/\([^)]*\)[+*?]?/g, '*').replace(/^\^?#?/, '').replace(/[?#].*$/, '').split('/').filter(Boolean)
    .map((s) => (/\$\{|^:|^\[|^\{|^<|^\$|^\d+$|^\*/.test(s) ? '*' : s.toLowerCase()));
  return `/${steps.join('/')}`;
}

/** Every address that stands in a text. */
export function addressesIn(text) {
  const found = new Set();
  for (const m of text.matchAll(LITERAL)) {
    // "'/orders/' + id" goes on
    const goesOn = m[0].endsWith('/') && m[0].length > 1 && /^["'`]\s*[+.]/.test(text.slice(m.index + m[0].length, m.index + m[0].length + 6));
    found.add(plain(goesOn ? `${m[0]}*` : m[0]));
  }
  for (const line of text.split('\n')) for (const m of line.matchAll(DECLARED)) found.add(plain((m[1] ?? m[2]).replace(/^\^|\$$/g, '')));
  return found;
}

/** An address that tells one place of the product from another. */
export const telling = (address) => !EVERYWHERE.test(address) && !/^(\/\*)+$/.test(address);

/**
 * What a screen asks and a server answers: the same, or the server's written without the prefix that it stands under
 * ("/orders" answers what is asked as "/api/orders"). Never the other way: "#/orders" asks nothing of "/api/orders".
 */
export const same = (asked, answered) => asked === answered || (answered.length > 1 && asked.endsWith(answered) && /^\/(api|v\d+)(\/v\d+)?$/.test(asked.slice(0, -answered.length)));

/** The address of a file that answers by the place where it stands. */
export function byPlace(file) {
  const m = /(?:^|\/)(?:src\/)?app\/((?:.*\/)?)route\.[cm]?[tj]sx?$/.exec(file) ?? /(?:^|\/)(?:src\/)?routes\/((?:.*\/)?)\+server\.[tj]s$/.exec(file)
    ?? /(?:^|\/)(?:src\/)?pages\/(api\/.+)\.[cm]?[tj]sx?$/.exec(file) ?? /(?:^|\/)server\/(api\/.+)\.[cm]?[tj]s$/.exec(file);
  return m ? plain(`/${m[1].replace(/\/index$/, '').split('/').filter((s) => !/^\(.*\)$|^@/.test(s)).join('/')}`.replace(/\.(get|post|put|patch|delete)$/, '')) : null;
}

/** The end of an expression that stands in the middle of an address: "id + '/pay'" ends before the second "+". */
function afterExpression(text, from) {
  let deep = 0, i = from;
  for (; i < text.length && text[i] !== '\n'; i += 1) {
    const c = text[i];
    if ('([{'.includes(c)) deep += 1;
    else if (')]}'.includes(c)) { if (!deep) break; deep -= 1; }
    else if ('"\'`'.includes(c)) { const end = text.indexOf(c, i + 1); if (end < 0) break; i = end; }
    else if (!deep && '+,;?:'.includes(c)) break;
  }
  return i;
}

/** What stands in quotes from here, with what is added to it: {raw, end}. What changes in it is written as "*". */
export function joinedAt(text, at) {
  let raw = '', i = at;
  while ('"\'`'.includes(text[i] ?? ' ')) {
    const quote = text[i];
    let j = i + 1;
    for (; j < text.length && text[j] !== quote; j += 1) {
      if (text[j] === '\n') return null;
      if (text[j] === '\\') { raw += text.slice(j, j + 2); j += 1; continue; }
      if (quote === '`' && text[j] === '$' && text[j + 1] === '{') {
        let deep = 0;
        for (j += 1; j < text.length; j += 1) { if (text[j] === '{') deep += 1; else if (text[j] === '}' && !(deep -= 1)) break; }
        raw += '*';
        continue;
      }
      raw += text[j];
    }
    if (j >= text.length) return null;
    i = j + 1;
    let plus = /^\s*\+\s*/.exec(text.slice(i, i + 20))?.[0];
    while (plus) {
      i += plus.length;
      if ('"\'`'.includes(text[i] ?? ' ')) break;
      raw += '*';
      i = afterExpression(text, i);
      plus = /^\s*\+\s*/.exec(text.slice(i, i + 20))?.[0];
    }
    if (!plus) break;
  }
  return { raw, end: i };
}

/** The addresses that one text stands for: "(on|off)" is two, "(/x)?" is with and without. */
export function spread(raw) {
  let all = [raw];
  for (let grew = true; grew && all.length < 24;) {
    grew = false;
    all = all.flatMap((one) => {
      const either = /\((?:\?:)?([\w-]+(?:\|[\w-]+)+)\)/.exec(one), maybe = /\((?:\?:)?(\/(?:\([^()]*\)|[^()])*)\)\?/.exec(one), m = maybe ?? either;
      if (!m) return [one];
      grew = true;
      const put = (s) => one.slice(0, m.index) + s + one.slice(m.index + m[0].length);
      return maybe ? [put(''), put(m[1])] : m[1].split('|').map(put);
    });
  }
  return [...new Set(all.map((a) => plain(a.replace(/^\^/, '').replace(/\$$/, '').replace(/(?<![(\w])\\{1,2}[wdS][+*]?|\[\^\/\]\+/g, '*'))))];
}

/** An address without its "#" at the head and without what is asked behind it: "?date=" and all after it. */
function pathOf(raw) {
  const whole = raw.replace(/^\^?#?/, '').replace(/\(\?(?:P?<\w+>)/g, '(');
  let deep = 0;
  for (let i = 0; i < whole.length; i += 1) {
    if (whole[i] === '(') deep += 1;
    else if (whole[i] === ')') deep -= 1;
    else if (!deep && (whole[i] === '#' || (whole[i] === '?' && whole[i - 1] !== ')'))) return whole.slice(0, i);
  }
  return whole;
}

/** Every address in a text with where it stands: [{raw, addresses, at, end, hash}]. `hash` is one of a page inside a page: "#/orders". */
export function literalsIn(text) {
  const out = [];
  for (const m of text.matchAll(/["'`]\^?(#?)\/(?!\/)/g)) {
    if (out.length && m.index < out.at(-1).end) continue;
    const found = joinedAt(text, m.index);
    if (!found) continue;
    const raw = pathOf(found.raw);
    if (/[\s<>"'`,;=]/.test(raw)) continue;
    out.push({ raw, addresses: spread(raw), at: m.index, end: found.end, hash: Boolean(m[1]) });
  }
  for (const m of text.matchAll(/(?<![\w)\]])\/(\^\\\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+)\/[a-z]*/g)) {
    const raw = m[1].replace(/\\\//g, '/').replace(/^\^/, '');
    out.push({ raw, addresses: spread(raw), at: m.index, end: m.index + m[0].length, hash: false });
  }
  return out;
}
