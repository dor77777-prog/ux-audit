// A product with one record that passes through three roles, and a switch for each fault that the walk is to find. With all of them off nothing here is wrong, and nine things look
// as if they were: each record has a link of its own that no other one has, what was sent to somebody once says the hour that was true then, each act is written down with the hour it was done at, a page that everything open stands on has a number of a part of it beside it, its page says how many places are free for whoever comes next, the worker's page has words of its own for a state, the reminders know two words for all of them, the list of a day lets go of what moved to another day, and
// what is owed is told in one state alone. The same views are drawn as pages (walk-browser) and handed over as they are (walk-hold), so both speak of one product.
import { page } from './hands-kit.mjs';

export const faults = new Set(), broken = (name) => faults.has(name);
/* `window`, no fault neither: a button that only opens a window, and the button in it has the same words */
/** No fault: a button that opens a moment after something was written in its form, as in half of all products. */
const shy = (label) => (broken('shy') ? `<button disabled>${label}</button><script>{ const b = document.currentScript.previousElementSibling; b.form.addEventListener('input', () => setTimeout(() => { b.disabled = false; }, 150)); }</script>` : `<button>${label}</button>`);
export const WORKERS = ['Noa', 'Yoav'], WORD = { waiting: 'Waiting', approved: 'Approved', done: 'Finished', cancelled: 'Cancelled' }, MINE = { approved: 'To do', done: 'Closed' };
/** The words of the worker's page. `named`: all of them are those of the others, but for one. */
const mine = (state) => (broken('named') ? { ...WORD, approved: 'Not approved yet', waiting: undefined } : MINE)[state];
let jobs = [], next = 1, times = 0;
export const db = () => jobs;
const add = (job) => { const hour = `${String(8 + (next % 9)).padStart(2, '0')}:30`, one = { id: next, state: 'waiting', paid: 0, worker: 'Noa', day: 'today', hour, note: '', log: ['Added'], reminder: true, ...job, sent: hour, told: hour }; one.list = { state: one.state, paid: one.paid, worker: one.worker }; next += 1; jobs.push(one); return one; };
export function reset() { faults.clear(); jobs = []; next = 41; for (const [name, state] of [['Tamar Levi', 'waiting'], ['Eitan Mor', 'approved'], ['Gal Peretz', 'done'], ['Shir Azulay', 'cancelled']]) add({ name, phone: '050-0000001', price: 80, state }); }
reset();

/** Days pass: what stood on the list of today does not stand there any more, and no page of a record says a word of it. */
export const pass = () => { for (const j of jobs) j.aged = true; };

/** { status, says }: what the server does with an act. */
export function act(role, id, what, given = {}) {
  if (what === 'add') { if (!given.name?.trim()) return { status: 422, says: 'A name is needed' }; return { status: 200, id: add({ name: given.name.trim(), phone: given.phone, price: Number(given.price) || 0 }).id }; }
  const job = jobs.find((j) => j.id === Number(id)), list = job?.list, no = (says) => ({ status: 409, says }), log = (words) => job.log.push(`${words} by ${role} at ${new Date().toTimeString().slice(0, 5)}`), to = (state) => { job.state = state; if (!(state === 'approved' && broken('state'))) list.state = state; };
  if (!job) return { status: 404, says: 'No such job' };
  if (what === 'approve') { if (job.state !== 'waiting' && !(broken('still') && job.state === 'approved')) return no('It does not wait any more'); if (job.state === 'waiting') log('Approved'); to('approved'); }
  if (what === 'finish') { if (job.state !== 'approved') return no('It is not approved'); to('done'); log('Finished'); }
  if (what === 'cancel') { if (!['waiting', 'approved'].includes(job.state)) return no('It is over'); if (broken('stays') || broken('counts')) job.left = true; job.was = job.state; to('cancelled'); log('Cancelled'); }
  if (what === 'reopen') {
    if (job.state !== 'cancelled') return no('It is open');
    if (broken('breaks') && job.paid) return { status: 500, says: 'Internal error' };
    to('waiting'); log('Opened again'); job.left = false;
    if (broken('missing')) job.lost = true;
    if (broken('undone')) { job.worker = 'Noa'; list.worker = 'Noa'; job.paid = 0; list.paid = 0; }
  }
  if (what === 'pay') { const n = Number(given.amount); if (!(n > 0)) return { status: 422, says: 'An amount above zero is needed' }; if (job.state === 'cancelled') return no('It was cancelled'); job.paid += n; if (!broken('amount')) list.paid = job.paid; log('Paid'); }
  if (what === 'assign') { if (['done', 'cancelled'].includes(job.state)) return no('It is over'); job.worker = given.worker; if (!broken('person')) list.worker = job.worker; if (broken('order')) { job.paid = 0; list.paid = 0; } log('Given to a worker'); }
  if (what === 'later') { if (['done', 'cancelled'].includes(job.state)) return no('It is over'); job.hour = given.hour; if (!broken('hour')) job.told = given.hour; log('Moved to another hour'); }
  if (what === 'lock') log('Locked');
  if (what === 'note') { job.note = given.note ?? ''; job.news = role; if (broken('gone') && role === 'boss') job.hidden = true; }
  /* `fickle`: it is taken every second time alone */
  if (what === 'tomorrow') { if (broken('fickle') && (times += 1) % 2 === 0) return no('Not now'); job.day = 'tomorrow'; log('Moved'); }
  return { status: 200, id: job.id };
}

const waits = (j) => (j.state === 'waiting' && !(j.lost && broken('missing'))) || (broken('stays') && j.left);
const money = (n) => `$${n}`, linkOf = (j) => `/a/${j.id}-${(j.id * 7919 + 4096).toString(16)}`;
/** The numbers in the menu: how many wait, and how many there are at all. */
const counts = () => [{ by: 'Waiting', n: jobs.filter((j) => j.state === 'waiting' || ((broken('counts') || broken('stays')) && j.left)).length }, { by: 'All', n: jobs.length }];
const buttonsOf = (role, j) => [
  ...(role === 'boss' && (j.state === 'waiting' || (broken('still') && j.state === 'approved')) ? ['Approve'] : []), ...(role === 'boss' && j.state === 'cancelled' ? ['Open again'] : []),
  ...(role === 'worker' && j.state === 'approved' ? ['Finish'] : []), ...(role === 'desk' && (['waiting', 'approved'].includes(j.state) || (broken('refused') && j.state === 'done')) ? ['Cancel job'] : []),
  ...(role === 'desk' && j.state !== 'cancelled' ? ['Take payment'] : []), ...(role === 'desk' && ['waiting', 'approved'].includes(j.state) ? ['Give', 'Set hour'] : []), ...(role === 'desk' && j.day === 'today' ? ['To tomorrow'] : []),
  ...(role !== 'worker' ? ['Save note'] : []),
];
/** The pages of a role: { at, title, columns, rows: [{ id, cells }] } or, with an id, { at, title, badge, facts, lines, buttons }. */
export const lists = {
  '/jobs': { roles: ['desk', 'boss'], title: 'Jobs of today', columns: ['Name', 'State', 'Worker', 'Paid', 'Price'], rows: () => jobs.filter((j) => j.day === 'today' && !j.aged && !(broken('gone') && j.hidden)).map((j) => ({ id: j.id, cells: [j.name, WORD[j.list.state], j.list.worker, money(j.list.paid), money(j.price)] })) },
  '/waiting': { roles: ['desk', 'boss'], title: 'Waiting', columns: ['Name', 'Phone'], rows: () => jobs.filter(waits).map((j) => ({ id: j.id, cells: [j.name, j.phone] })) },
  '/reminders': { roles: ['desk'], title: 'Reminders', columns: ['Name', 'Reminder', 'At', 'Text'], rows: () => jobs.map((j) => ({ id: j.id, cells: [j.name, j.state === 'cancelled' ? 'Stopped' : 'Goes out', j.told, `Hello ${j.name}, your job is here: ${linkOf(j)}`] })) },
  '/board': { roles: ['boss'], title: 'Board', columns: ['Name', 'Worker'], counts: () => [{ by: 'To be answered', n: jobs.filter((j) => j.state === 'waiting').length }], rows: () => jobs.filter((j) => ['waiting', 'approved'].includes(j.state)).map((j) => ({ id: j.id, cells: [j.name, j.list.worker] })) },
  '/owing': { roles: ['boss'], title: 'Not paid yet', columns: ['Name', 'Phone'], rows: () => jobs.filter((j) => j.state === 'done' && j.paid < j.price && !(broken('owed') && j.paid)).map((j) => ({ id: j.id, cells: [j.name, j.phone] })) },
  /* no fault: what others wrote since, as in every product that tells its people of news. It stands there by the writing alone, whatever the state of the record is */
  '/news': { roles: ['desk', 'boss'], title: 'News', columns: ['Name'], only: 'news', rows: (role) => jobs.filter((j) => j.news && j.news !== role).map((j) => ({ id: j.id, cells: [j.name] })) },
  '/sent': { roles: ['desk'], title: 'Sent', columns: ['Name', 'Message'], rows: () => jobs.map((j) => ({ id: j.id, cells: [j.name, `We come at ${j.sent}`] })) },
  '/my': { roles: ['worker'], title: 'My work', columns: ['Job', 'State'], rows: () => jobs.filter((j) => mine(j.state)).map((j) => ({ id: j.id, cells: [j.name, mine(j.state)] })) },
};
export function own(role, id) {
  const j = jobs.find((x) => x.id === Number(id));
  if (!j || (role === 'worker' && !mine(j.state))) return null;
  return { title: j.name, badge: role === 'worker' ? mine(j.state) : WORD[j.state], ...(j.state === 'done' && j.paid < j.price && role !== 'worker' ? { owes: `Owes ${money(j.price - j.paid)}` } : {}),
    facts: { Phone: j.phone, Day: j.day, Hour: j.hour, Worker: j.worker, ...(role === 'worker' ? {} : { Paid: money(j.paid), Price: money(j.price), Link: linkOf(j), Round: `Morning round, ${999 - jobs.length} places free` }) }, note: j.note, lines: role === 'worker' ? [] : j.log, buttons: buttonsOf(role, j) };
}

/** What the walk would read of all of this, of one record known by its name: the places of walk-page.mjs, without a browser. */
export function lookAt(roles, id) {
  const j = jobs.find((x) => x.id === id), out = [];
  for (const role of roles) {
    for (const [at, list] of Object.entries(lists)) {
      if (!list.roles.includes(role) || (list.only && !broken(list.only))) continue;
      const all = list.rows(role), row = all.find((r) => r.id === id);
      out.push({ role, member: role, at, asked: at, title: list.title, here: !!row, says: row?.cells ?? [], facts: row ? Object.fromEntries(list.columns.map((c, i) => [c, row.cells[i]])) : {}, words: [...new Set([list.title, ...list.columns, ...all.flatMap((r) => r.cells)])], counts: role === 'worker' ? [] : [...counts(), ...(list.counts?.() ?? [])], buttons: [] });
    }
    const p = own(role, id);
    out.push({ role, member: role, at: '/jobs/#', asked: `/jobs/${id}`, one: true, ...(p ? { title: p.title, here: true, says: [p.title, p.badge, ...(p.badge === 'Approved' ? ['For the worker', 'Goes with the car'] : []), ...(p.owes ? [p.owes] : []), ...Object.entries(p.facts).flat(), ...(p.note ? [p.note] : []), ...p.lines], facts: { ...(p.owes ? { Owes: p.owes.slice(5) } : {}), ...p.facts }, words: [p.title, p.badge], counts: role === 'worker' ? [] : counts(), buttons: p.buttons } : { title: 'Not here', here: false, says: [], facts: {}, words: ['Not here'], counts: [], buttons: [] }) });
  }
  return out;
}
export const nameOf = (id) => jobs.find((j) => j.id === id)?.name;

export const ACTS = [
  { name: 'add', kind: 'make', roles: ['desk'], button: 'Add job' }, { name: 'approve', kind: 'answer', roles: ['boss'], button: 'Approve', press: true }, { name: 'finish', kind: 'end', roles: ['worker'], after: ['approve'], button: 'Finish', press: true },
  { name: 'cancel', kind: 'end', roles: ['desk'], button: 'Cancel job', press: true }, { name: 'reopen', kind: 'undo', roles: ['boss'], after: ['cancel'], button: 'Open again', press: true }, { name: 'pay', kind: 'money', roles: ['desk'], button: 'Take payment', amount: true },
  { name: 'assign', kind: 'move', roles: ['desk'], button: 'Give' }, { name: 'later', kind: 'move', roles: ['desk'], button: 'Set hour' }, { name: 'tomorrow', kind: 'move', roles: ['desk'], button: 'To tomorrow', press: true }, { name: 'note', kind: 'note', roles: ['desk', 'boss'], button: 'Save note' },
];

/* The same as pages. Who is in is said by the address: /desk/jobs, /boss/jobs/41. */
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export function serve(url, q, r) {
  const [, role, ...rest] = url.pathname.split('/'), path = `/${rest.join('/')}`, html = (body, status = 200) => { r.writeHead(status, { 'content-type': 'text/html; charset=utf-8' }); r.end(page(`<nav>${Object.entries(lists).filter(([, l]) => l.roles.includes(role) && (!l.only || broken(l.only))).map(([at, l]) => `<a href="/${role}${at}">${at === '/waiting' ? `Waiting <span>${counts()[0].n}</span>` : l.title}</a> `).join('')}${role === 'worker' ? '' : `<a href="/${role}/jobs">All <span>${counts()[1].n}</span></a>`}</nav><main>${body}</main>`)); };
  if (q.method === 'POST') {
    let text = '';
    q.on('data', (d) => { text += d; });
    q.on('end', () => { const given = Object.fromEntries(new URLSearchParams(text)), [, id, what] = /^\/jobs\/(\d+)\/(\w+)$/.exec(path) ?? [], did = act(role, id, what ?? 'add', given); if (did.status >= 400) return html(`<p role="alert">${esc(did.says)}</p><p><a href="/${role}/jobs">Back to the list</a></p>`, did.status); r.writeHead(303, { location: `/${role}/jobs/${did.id}` }); r.end(); });
    return;
  }
  if (path === '/jobs/new') return html(`<h1>New job</h1><form method="post" action="/${role}/jobs"><p><label>Name <input name="name"></label></p><p><label>Phone <input name="phone" type="tel"></label></p><p><label>Price <input name="price" type="number" value="100"></label></p>${shy('Add job')}</form>`);
  /* an act by an address alone, as in older products */
  const seen = /^\/jobs\/(\d+)\/seen$/.exec(path)?.[1];
  if (seen && broken('window')) { r.writeHead(303, { location: `/${role}/jobs/${seen}` }); r.end(); return; }
  const list = lists[path], inRow = path === '/waiting' && role === 'boss';
  if (list?.roles.includes(role)) return html(`<h1>${list.title}</h1>${(list.counts?.() ?? []).map((c) => `<h2>${c.by} (${c.n})</h2>`).join('')}${path === '/jobs' && role === 'desk' ? '<p><a href="/desk/jobs/new">New</a></p>' : ''}<table><thead><tr>${list.columns.map((c) => `<th>${c}</th>`).join('')}${inRow ? '<th></th>' : ''}</tr></thead><tbody>${list.rows(role).map((row) => `<tr>${row.cells.map((c, i) => `<td>${i ? esc(c) : `<a href="/${role}/jobs/${row.id}">${esc(c)}</a>`}</td>`).join('')}${inRow ? `<td><form method="post" action="/${role}/jobs/${row.id}/approve"><button>Approve</button></form></td>` : ''}</tr>`).join('')}</tbody></table>`);
  const id = /^\/jobs\/(\d+)$/.exec(path)?.[1], p = id && own(role, id);
  if (!p) return html('<h1>Not here</h1>', 404);
  const form = (what, inside, label) => `<form method="post" action="/${role}/jobs/${id}/${what}">${inside}${what === 'note' ? shy(label) : `<button>${label}</button>`}</form>`, has = (label) => p.buttons.includes(label), press = [['approve', 'Approve'], ['finish', 'Finish'], ['cancel', 'Cancel job'], ['reopen', 'Open again'], ['tomorrow', 'To tomorrow']];
  return html(`<h1>${esc(p.title)}</h1><p><span class="badge">${p.badge}</span>${p.owes ? ` <span class="badge">${p.owes}</span>` : ''}</p><dl>${Object.entries(p.facts).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${press.filter(([, label]) => has(label)).map(([what, label]) => form(what, '', label)).join('')}
    ${has('Take payment') ? form('pay', '<label>Amount <input name="amount" type="number" value="40"></label>', 'Take payment') : ''}${has('Give') ? form('assign', `<label>Give to <select name="worker">${WORKERS.map((w) => `<option${w === p.facts.Worker ? ' selected' : ''}>${w}</option>`).join('')}</select></label>`, 'Give') : ''}${has('Set hour') ? form('later', `<label>Hour <input name="hour" type="time" value="${p.facts.Hour}"></label>`, 'Set hour') : ''}
    ${broken('window') ? `<footer><span>Page: ${times += 7}ms</span></footer>` : ''}
    ${broken('window') && role === 'boss' ? `<form method="get" action="/boss/jobs/${id}/seen"><button>Seen</button></form>` : ''}
    ${broken('window') && role === 'boss' ? `<button type="button" onclick="document.getElementById('sure').showModal()">Lock job</button><dialog id="sure"><h2>Lock this job?</h2>${form('lock', '', 'Lock job')}<button type="button" onclick="this.closest('dialog').close()">Leave it</button></dialog>` : ''}
    ${broken('window') && role === 'boss' ? `<div style="cursor:pointer" onclick="this.nextElementSibling.hidden = false">More things</div><div hidden>${form('lock', '', 'Pause')}</div>` : ''}
    ${has('Save note') ? form('note', `<label>Note <textarea name="note">${esc(p.note)}</textarea></label>`, 'Save note') : ''}<ul>${p.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`);
}
