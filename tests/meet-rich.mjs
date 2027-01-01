// A rich page of a thing, for the tests of `meet`: its title and price are changed in place, a note with a bar that writes, a button that sleeps until something is typed and one that is
// called otherwise then, menus, a lock, and in the head two buttons of the whole place. It is drawn by a script and right in everything; `/richold` puts the old title back with a form that
// was open before, and `/richpicky` does not take the first title that anybody puts. `/richdots` has a menu without a name, and in it a button that opens a window in which a person is shut out.
const PEOPLE = ['Dana', 'Omer', 'Noa'], LABELS = ['Urgent', 'Fragile', 'Heavy'], worlds = new Map();
const fresh = () => new Map(Array.from({ length: 8 }, (_, i) => [String(i + 1), { id: String(i + 1), title: `Lamp ${'ABCDEFGH'[i]}`, price: 40 + i * 7, people: i % 3 ? [PEOPLE[i % 3]] : [], labels: i % 2 ? [LABELS[i % 3]] : [], notes: [], closed: false, locked: false, by: '', was: {}, deleted: false }]));
export const richWorld = (kind) => { if (!worlds.has(kind)) worlds.set(kind, { things: fresh(), follow: {} }); return worlds.get(kind); };

/* the page itself: `now` is what it was told last */
function draw() {
  const at = location.pathname, $ = (s) => document.querySelector(s), esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  let now = window.first, open = null;
  const ask = async (act, body) => {
    const a = await fetch(`${at}/${act}`, { method: 'POST', body: JSON.stringify(body ?? {}) }), got = await a.json();
    $('#said').innerHTML = got.error ? `<p role="alert">${esc(got.error)}</p>` : '';
    if (got.thing) { now = got.thing; open = null; show(); }
    return a.ok;
  };
  const menu = (what, all) => `<div><button aria-haspopup="menu" aria-expanded="${open === what}" data-menu="${what}">${what}</button> <span>${esc(now[what.toLowerCase()].join(', ') || `No ${what.toLowerCase()} yet`)}</span>${open === what ? `<div role="menu">${all.map((x) => `<div role="menuitemcheckbox" tabindex="0" aria-checked="${now[what.toLowerCase()].includes(x)}" data-choose="${what}">${x}</div>`).join('')}</div>` : ''}</div>`;
  function show(form) {
    const text = $('#text')?.value ?? '';
    $('#top').innerHTML = form ? `<form id="edit"><label>Title <input name="title" value="${esc(form.title)}"></label> <label>Price <input name="price" type="number" value="${form.price}"></label> <button>Save</button> <button type="button" id="leave">Cancel</button></form>` : `<h1>${esc(now.title)}</h1><p>Price: <b>${now.price}</b></p><button id="change">Edit</button>`;
    $('#side').innerHTML = `<p>State: <b>${now.closed ? 'closed' : 'open'}</b></p>${menu('People', window.people)}${menu('Labels', window.labels)}${window.dots ? `<div class="corner menu"><span>Written today</span> <button aria-haspopup="menu" aria-expanded="${open === 'dots'}" data-menu="dots"><svg class="dots" width="16" height="16"></svg></button><div class="menu"${open === 'dots' ? '' : ' style="display:none"'}><button type="button" class="item" id="copy">Copy link</button><button type="button" class="item opens-modal" id="shut">Block the member</button></div></div>` : ''}<button id="lock">${now.locked ? 'Unlock' : 'Lock'}</button> <button id="delete">Delete</button>`;
    $('#notes').innerHTML = now.notes.map((n) => `<li>${esc(n)}</li>`).join('');
    $('#note').innerHTML = now.locked ? '<p>Locked: nobody can write here.</p>' : `<form id="write"><div class="bar"><button type="button" data-with="**">Bold</button><button type="button" data-with="_">Italic</button><button type="button" data-with="> ">Quote</button></div><label>Note <textarea id="text">${esc(text)}</textarea></label><p>${now.closed ? '<button type="button" data-end="open">Open again</button>' : '<button type="button" data-end="close">Close</button>'} <button id="send" disabled>Comment</button></p></form>`;
    wake();
  }
  function wake() { const t = $('#text'), end = $('[data-end=close]'); if (!t) return; $('#send').disabled = !t.value.trim(); if (end) end.textContent = t.value.trim() ? 'Close with a note' : 'Close'; }
  document.addEventListener('input', wake);
  document.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (e.target.id === 'edit') { const f = new FormData(e.target); await ask('title', { title: f.get('title'), price: Number(f.get('price')), was: e.target.was }); } else if (await ask('note', { text: $('#text').value })) { $('#text').value = ''; wake(); }
  });
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button, [role=menuitemcheckbox]');
    if (!b) return;
    if (b.id === 'change') { const was = await (await fetch(`${at}/now`)).json(); show(was); $('#edit').was = { title: was.title, price: was.price }; }
    if (b.id === 'leave') show();
    if (b.dataset.menu) { open = open === b.dataset.menu ? null : b.dataset.menu; show(); }
    if (b.dataset.choose) await ask(b.dataset.choose.toLowerCase(), { one: b.textContent, on: b.getAttribute('aria-checked') !== 'true' });
    if (b.dataset.with) { $('#text').value += b.dataset.with; wake(); }
    if (b.dataset.end && await ask(b.dataset.end, { text: $('#text').value }) && $('#text')) { $('#text').value = ''; wake(); }
    if (b.id === 'shut') $('#said').innerHTML = '<div role="dialog" aria-modal="true"><p>Whoever is blocked cannot write here any more.</p><button type="button" id="block">Block</button> <button type="button" id="leave">Cancel</button></div>';
    if (b.id === 'block') await ask('block');
    if (b.id === 'lock') await ask('lock', { on: b.textContent === 'Lock' });
    if (b.id === 'delete' && confirm('Delete it for good?') && await ask('delete')) location.href = window.list;
  });
  show();
}

const html = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Things</title><style>body{font:16px sans-serif;margin:16px} main{display:block}</style></head><body><main>${body}</main></body></html>`;
export async function serveRich(url, r, who, method, body) {
  const [, kind, , id, act] = url.pathname.split('/'), w = richWorld(kind), base = `/${kind}/things`, name = (n) => n && n[0].toUpperCase() + n.slice(1);
  const send = (status, text, type = 'text/html; charset=utf-8') => { r.writeHead(status, { 'content-type': type }); r.end(text); }, json = (status, x) => send(status, JSON.stringify(x), 'application/json');
  /* the head is the same on the page of the list */
  const head = `<p><a href="${base}">All things</a> <button data-of="follow">${w.follow[`${who} follow`] ? 'Following' : 'Follow'}</button> <button data-of="like">${w.follow[`${who} like`] ? 'Liked' : 'Like'}</button></p><script>for (const b of document.querySelectorAll('[data-of]')) b.onclick = async () => { await fetch('${base}/0/' + b.dataset.of, { method: 'POST' }); location.reload(); }</script>`;
  if (['follow', 'like'].includes(act)) { w.follow[`${who} ${act}`] = !w.follow[`${who} ${act}`]; return json(200, {}); }
  if (!id) return send(200, html(`${head}<h1>Things</h1><ul>${[...w.things.values()].filter((o) => !o.deleted).map((o) => `<li><a href="${base}/${o.id}">${o.title}</a></li>`).join('')}</ul>`));
  const o = w.things.get(id), away = o?.deleted && `${name(o.by)} deleted this`;
  if (!o) return send(404, html('<h1>There is no such thing</h1>'));
  if (method === 'GET' && act === 'now') return json(200, o);
  if (method === 'GET') return away ? send(404, html(`<h1>${away}</h1>`)) : send(200, html(`${head}<div id="said"></div><div id="top"></div><div id="side"></div><ul id="notes"></ul><div id="note"></div><script>Object.assign(window, ${JSON.stringify({ first: o, people: PEOPLE, labels: LABELS, list: base, dots: kind === 'richdots' })}); (${draw})();</script>`));
  if (away) return json(404, { error: `${away}. Nothing was changed.` });
  const got = JSON.parse(body || '{}'), fine = () => { o.by = who; return json(200, { thing: o }); }, no = (error) => json(409, { error });
  if (act === 'title') {
    if (kind === 'richpicky' && !w.said) { w.said = true; return no('Another thing has that title. Take another one.'); }
    /* right: only what was changed is written, and where the other one changed the same it is said */
    if (kind === 'richold') { o.title = got.title; o.price = got.price; return fine(); }
    for (const k of ['title', 'price']) if (got[k] !== got.was[k] && o[k] !== got.was[k]) return no(`${name(o.by)} changed the ${k} to ${o[k]} while you had it open. Yours was not saved.`);
    for (const k of ['title', 'price']) if (got[k] !== got.was[k]) o[k] = got[k];
    return fine();
  }
  if (act === 'people' || act === 'labels') { o[act] = got.on ? [...new Set([...o[act], got.one])] : o[act].filter((x) => x !== got.one); return fine(); }
  if (act === 'lock') { if (o.locked === got.on) return no(`${name(o.by)} did that already.`); o.locked = got.on; return fine(); }
  if (o.locked && ['note', 'close', 'open'].includes(act)) return no(`${name(o.by)} locked this. Nothing was changed.`);
  if (act === 'block') { (w.blocked ??= []).push(who); return fine(); }
  if (act === 'note') { o.notes.push(got.text); return fine(); }
  if (act === 'close' || act === 'open') { if (o.closed === (act === 'close')) return no(`${name(o.by)} did that already.`); o.closed = act === 'close'; if (got.text) o.notes.push(got.text); return fine(); }
  if (act === 'delete') { o.deleted = true; o.by = who; return json(200, {}); }
  return json(404, { error: 'There is no such page' });
}
