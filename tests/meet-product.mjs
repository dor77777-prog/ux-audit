// A small product of orders that two people work in at once, for the tests of `meet`. It is right in everything: a version with each form, a plain word to whoever comes second. The first
// part of an address says what is different in it: /wiped/orders/1 is the order 1 of a product with one fault. Each such product has orders of its own.
import { page } from './hands-kit.mjs';
import { serveRich } from './meet-rich.mjs';

const NAMES = ['ann', 'ben'], worlds = new Map();
const fresh = () => new Map(Array.from({ length: 9 }, (_, i) => [String(i + 1), { id: String(i + 1), name: `Table ${'ABCDEFGHI'[i]}`, price: 90 + i, state: 'open', pinned: false, notes: [], bills: [], version: 1, by: '', holds: null }]));
export const world = (name) => { if (!worlds.has(name)) worlds.set(name, { orders: fresh(), flash: {} }); return worlds.get(name); };
/** Everything that was asked of this server, as "POST /right/orders/1/close". */
export const sent = [];
export const startOver = () => worlds.clear();
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const EN = { orders: 'Orders', name: 'Name', price: 'Price', save: 'Save', note: 'Note', add: 'Add a note', close: 'Close order', del: 'Delete order', pin: 'Pin', unpin: 'Unpin', bill: 'Make a bill', state: 'State', open: 'open', closed: 'closed', saved: 'Saved', added: 'The note was added', isClosed: 'The order is closed', isDeleted: 'The order was deleted', pinned: 'Pinned to the top', billed: 'The bill was made',
  changed: (by) => `${by} changed this order while you had it open. Your change was not saved.`, already: (by) => `${by} closed this order in the meantime. Nothing was changed.`, away: (by) => `This order was deleted by ${by}.`, billedBy: (by) => `${by} made a bill for this order already.`, sure: 'Delete this order?', held: (by) => `${by} is working on this order now. It opens for you when they leave.` };
const HE = { ...EN, orders: 'הזמנות', name: 'שם', price: 'מחיר', save: 'שמירה', note: 'הערה', add: 'הוספת הערה', close: 'סגירת ההזמנה', del: 'מחיקת ההזמנה', pin: 'נעיצה', unpin: 'ביטול הנעיצה', bill: 'הפקת חשבון', state: 'מצב', open: 'פתוחה', closed: 'סגורה', saved: 'נשמר', added: 'ההערה נוספה', isClosed: 'ההזמנה נסגרה', isDeleted: 'ההזמנה נמחקה', pinned: 'ננעצה למעלה', billed: 'החשבון הופק',
  changed: (by) => `${by} שינתה את ההזמנה בזמן שהייתה פתוחה אצלך. השינוי שלך לא נשמר.`, already: (by) => `ההזמנה כבר נסגרה על ידי ${by}. לא השתנה דבר.`, away: (by) => `ההזמנה נמחקה על ידי ${by}.`, sure: 'למחוק את ההזמנה?' };

/** `parts`: which buttons this product has at all; a test of one fault needs only those that show it. */
export const PRODUCTS = {
  right: { parts: 'save note pin close delete' }, he: { parts: 'save note close', words: HE }, live: { parts: 'save close', live: true }, held: { parts: 'save close', held: true }, race: { parts: 'bill' }, once: { parts: 'pin note', once: true },
  wiped: { parts: 'save', fault: 'wiped' }, said: { parts: 'save close', fault: 'said' }, broke: { parts: 'save delete', fault: 'broke' }, naked: { parts: 'note delete', fault: 'naked' }, script: { parts: 'note close', fault: 'script', byScript: true },
  past: { parts: 'note close', fault: 'past' }, toggle: { parts: 'pin', fault: 'toggle' }, vague: { parts: 'save close', fault: 'vague' }, silent: { parts: 'save close', fault: 'silent' }, retype: { parts: 'note close', fault: 'retype' }, twice: { parts: 'bill', fault: 'twice' },
  hewiped: { parts: 'save', fault: 'wiped', words: HE }, last: { parts: 'save', fault: 'last' }, list: { parts: 'close delete', fault: 'list', rows: true }, rightlist: { parts: 'close delete', rows: true },
};

const send = (r, status, body, more = {}) => { r.writeHead(status, { 'content-type': 'text/html; charset=utf-8', ...more }); r.end(body); };
const go = (r, to) => { r.writeHead(303, { location: to }); r.end(); };
const read = (q) => new Promise((done) => { let body = ''; q.on('data', (d) => { body += d; }); q.on('end', () => done(body)); });

export async function serve(url, q, r) {
  sent.push(`${q.method} ${url.pathname}`);
  const [, kind, , id, act] = url.pathname.split('/'), who = /who=(\w+)/.exec(q.headers.cookie ?? '')?.[1] ?? '', it = PRODUCTS[kind];
  if (kind === 'in') { r.writeHead(303, { location: url.searchParams.get('to'), 'set-cookie': `who=${url.pathname.split('/')[2]}; path=/` }); return r.end(); }
  /* a record behind a door: whoever is not in comes to the page that asks for the name */
  if (kind === 'gate') { r.writeHead(303, { location: '/door' }); return r.end(); }
  if (kind === 'door') return send(r, 200, page('<h1>Come in</h1><form method="post"><label>Name <input name="name"></label> <label>Password <input type="password" name="word"></label> <button>Come in</button></form>'));
  if (kind.startsWith('rich')) return serveRich(url, r, who, q.method, q.method === 'POST' ? await read(q) : '');
  if (!it) return send(r, 404, page('<p>nothing here</p>'));
  if (!NAMES.includes(who)) return send(r, 200, page('<p>Who are you?</p>'));
  const { orders, flash } = world(kind), W = it.words ?? EN, has = (part) => it.parts.split(' ').includes(part), base = `/${kind}/orders`, name = (n) => n && n[0].toUpperCase() + n.slice(1);
  const nav = `<header><nav><a href="${base}">${W.orders}</a> <a href="/in/ann?to=${base}">Sign out</a></nav></header>`, attrs = it.words === HE ? 'dir="rtl" lang="he"' : 'lang="en"', whole = (body) => page(`${nav}<main>${body}</main>`, attrs);
  const said = flash[who] ? `<p role="status">${esc(flash[who])}</p>` : '', tell = (text) => { flash[who] = text; };
  if (q.method === 'GET') delete flash[who];
  if (!id) return send(r, 200, whole(`<h1>${W.orders}</h1>${said}<table>${[...orders.values()].filter((o) => o.state !== 'deleted').map((o) => `<tr><td><a href="${base}/${o.id}">${o.id}</a></td><td>${esc(o.name)}</td><td>${W[o.state]}</td>${it.rows ? `<td>${o.state === 'open' ? `<form method="post" action="${base}/${o.id}/close"><input type="hidden" name="back" value="list"><button>${W.close}</button></form>` : ''}</td>` : ''}</tr>`).join('')}</table>`));
  const o = orders.get(id);
  if (!o) return send(r, 404, whole('<h1>There is no such order</h1>'));
  const at = `${base}/${id}`, closed = o.state === 'closed';

  if (q.method === 'GET' && act === 'now') return send(r, 200, String(o.version), { 'content-type': 'text/plain' });
  /* `keep`: what was typed and not saved stands in the form again */
  const show = (status = 200, word = '', keep = null) => {
    if (o.state === 'deleted') return send(r, status === 200 ? 404 : status, whole(`<h1>${W.away(name(o.by))}</h1><a href="${base}">${W.orders}</a>`));
    if (it.held && !act) { o.holds ??= who; if (o.holds !== who) return send(r, 200, whole(`<h1>${W.orders} ${id}: ${esc(o.name)}</h1><p>${W.held(name(o.holds))}</p>`)); }
    const off = closed && it.fault !== 'wiped' ? 'disabled' : '', form = (part, body) => (has(part) ? `<form method="post" action="${at}/${part}" ${it.byScript ? 'onsubmit="go(event)"' : ''}>${body}</form>` : '');
    return send(r, status, whole(`<h1>${W.orders} ${id}: ${esc(o.name)}</h1>${said}${word ? `<p role="alert">${esc(word)}</p>` : ''}
      <p>${W.state}: <b>${W[o.state]}</b></p>${o.pinned ? '<p>★</p>' : ''}
      ${form('save', `<input type="hidden" name="version" value="${o.version}"><input type="hidden" name="was" value="${esc(JSON.stringify([o.name, o.price]))}"><label>${W.name} <input name="name" value="${esc(keep?.name ?? o.name)}" ${off}></label> <label>${W.price} <input name="price" type="number" value="${esc(keep?.price ?? o.price)}" ${off}></label> ${off ? '' : `<button>${W.save}</button>`}`)}
      <ul>${o.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>${(closed && !keep?.text) || (it.once && o.notes.length) ? '' : form('note', `<label>${W.note} <textarea name="text">${esc(keep?.text ?? '')}</textarea></label> <button>${W.add}</button>`)}
      ${o.bills.map((b) => `<p>Bill ${b} of ${o.price}</p>`).join('')}${o.bills.length && it.fault !== 'twice' ? '' : form('bill', `<button>${W.bill}</button>`)}
      ${form('pin', `<input type="hidden" name="to" value="${o.pinned ? '' : 'yes'}"><button>${o.pinned ? W.unpin : W.pin}</button>`)}${closed ? '' : form('close', `<button>${W.close}</button>`)}
      ${has('delete') ? `<form method="post" action="${at}/delete" onsubmit="return confirm('${W.sure}')"><button>${W.del}</button></form>` : ''}
      ${it.live ? `<script>setInterval(async () => { if (await (await fetch('${at}/now')).text() !== '${o.version}') location.reload(); }, 1500)</script>` : ''}
      ${it.byScript ? `<script>async function go(e) { e.preventDefault(); const f = e.target, a = await fetch(f.action, { method: 'POST', headers: { accept: 'application/json' }, body: new URLSearchParams(new FormData(f)) }), got = await a.json(); if (got.order.version) location.reload(); }</script>` : ''}`));
  };
  if (q.method === 'GET') return show();

  const body = Object.fromEntries(new URLSearchParams(await read(q))), done = (word) => { o.version += 1; o.by = who; tell(word); if (it.byScript) return send(r, 200, JSON.stringify({ order: o }), { 'content-type': 'application/json' }); return go(r, body.back ? base : at); };
  /* whoever comes second hears it: in plain words here, and otherwise where this product has a fault */
  const refuse = (word, keep) => {
    if (it.byScript) return send(r, 409, JSON.stringify({ error: 'closed' }), { 'content-type': 'application/json' });
    if (it.fault === 'vague') return show(409, 'Something went wrong. Please try again.', keep);
    if (it.fault === 'silent') return go(r, at);
    return show(409, word, it.fault === 'retype' ? null : keep);
  };
  if (o.state === 'deleted') {
    if (it.fault === 'broke') return send(r, 500, whole('<h1>500</h1>'));
    if (it.fault === 'naked') return send(r, 404, `Cannot POST ${url.pathname}`, { 'content-type': 'text/plain' });
    if (it.fault === 'list') { r.writeHead(500, { 'content-type': 'text/plain' }); return r.end('TypeError: Cannot read properties of undefined'); }
    return show(404);
  }
  if (act === 'save') {
    if (it.fault === 'wiped') { o.name = body.name; o.price = Number(body.price); return done(W.saved); }
    /* only what she really changed is written, and nobody hears that somebody else changed it too */
    if (it.fault === 'last') { const [name, price] = JSON.parse(body.was); if (body.name !== name) o.name = body.name; if (Number(body.price) !== price) o.price = Number(body.price); return done(W.saved); }
    if (closed) return it.fault === 'said' ? (tell(W.saved), go(r, at)) : refuse(W.already(name(o.by)), body);
    if (Number(body.version) !== o.version) return refuse(W.changed(name(o.by)), body);
    o.name = body.name; o.price = Number(body.price);
    return done(W.saved);
  }
  if (act === 'note' && it.once && o.notes.length) return refuse(`${name(o.by)} wrote the one note of this order already.`, body);
  if (act === 'note') { if (closed && it.fault !== 'past') return refuse(W.already(name(o.by)), body); o.notes.push(body.text); return done(W.added); }
  if (act === 'pin') { o.pinned = it.fault === 'toggle' ? !o.pinned : !!body.to; return done(it.fault === 'toggle' ? '' : o.pinned ? W.pinned : W.saved); }
  if (act === 'bill') { if (o.bills.length && it.fault !== 'twice') return refuse(W.billedBy(name(o.by)), body); await new Promise((d) => { setTimeout(d, 50); }); if (o.bills.length && it.fault !== 'twice') return refuse(W.billedBy(name(o.by)), body); o.bills.push(10 + o.bills.length + 1); return done(W.billed); }
  if (act === 'close') { if (closed) return refuse(W.already(name(o.by)), body); o.state = 'closed'; return done(W.isClosed); }
  if (act === 'delete') { o.state = 'deleted'; o.by = who; tell(W.isDeleted); return go(r, base); }
  return send(r, 404, whole('<h1>There is no such page</h1>'));
}
