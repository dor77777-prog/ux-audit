// Two small products for the tests of `probe` and `trace`: the same customers and orders, once drawn by the server and once in a single page with its form in a window.
// Both are right as they stand. `faults` holds the names of what is broken in them now, one at a time.
import { page } from './hands-kit.mjs';

const esc = (text) => String(text ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const FIRST = { id: 1, name: 'Dana Example', mail: 'dana@example.com', phone: '050-0000101', limit: 1200, from: '2026-05-10', to: '2026-05-20', state: 'open', news: true, note: 'Rings twice' };

export function product() {
  const faults = new Set(), sent = [];
  const it = { faults, sent, customers: [], reset() { faults.clear(); sent.length = 0; it.customers = [{ ...FIRST }, { ...FIRST, id: 2, name: 'Omer Sample', mail: 'omer@example.com', phone: '050-0000102', state: 'closed' }]; } };
  it.reset();

  /** What is wrong with this form: the field and the words. */
  const wrongIn = (f, id) => {
    const out = [], limit = Number(String(f.limit ?? '').replace(/,/g, ''));
    if (!f.name.trim() && !faults.has('takes empty')) out.push(['name', 'Write a name']);
    if (f.name.length > 80) out.push(['name', 'A name has 80 letters at the most']);
    if (f.name.trim() && it.customers.some((c) => c.name === f.name.trim() && c.id !== id)) out.push(['name', 'This name is there already']);
    if (f.mail && !/^\S+@\S+$/.test(f.mail.trim())) out.push(['mail', 'This mail is not whole']);
    if (!/^\d{3}-?\d{7}$/.test(f.phone.trim())) out.push(['phone', 'A phone has ten digits']);
    if (f.limit !== '' && !Number.isFinite(limit) && !faults.has('turns') && !faults.has('drops')) out.push(['limit', 'Write a number']);
    if (limit < 0 && !faults.has('takes low') && !faults.has('drops')) out.push(['limit', 'Not below zero']);
    if (limit > 1e6) out.push(['limit', 'A million at the most']);
    if (f.from && f.to && f.to < f.from) out.push(['to', 'The end is before the beginning']);
    return out;
  };
  const kept = (f) => ({ name: f.name.trim(), mail: f.mail.trim(), phone: f.phone.trim(), limit: f.limit === '' ? '' : faults.has('turns') ? parseInt(f.limit, 10) || 0 : Number(String(f.limit).replace(/,/g, '')), from: f.from, to: f.to, state: f.state, news: !!f.news, note: f.note.replace(/\r\n/g, '\n') });
  const save = (f, id) => {
    if (faults.has('breaks') && f.limit !== '' && !Number.isFinite(Number(f.limit))) return { status: 500 };
    const wrong = wrongIn(f, id);
    if (wrong.length) return { wrong };
    const next = kept(f), old = it.customers.find((c) => c.id === id);
    if (faults.has('drops') && old && !(Number(f.limit) >= 0)) next.limit = old.limit;
    if (old) Object.assign(old, next); else it.customers.push({ id: it.customers.at(-1).id + 1, ...next });
    return { id: id ?? it.customers.at(-1).id };
  };

  const form = (to, f, wrong = [], word = 'Save') => {
    const says = (key) => { const w = faults.has('silent') ? null : wrong.find(([k]) => k === key); return w ? `<span class="wrong" id="w-${key}">${esc(w[1])}</span>` : ''; };
    const v = (key) => (wrong.length && faults.has('wipes') && key !== wrong[0][0] ? '' : esc(f[key]));
    return `<form method="post" action="${to}" novalidate>
      <p><label>Name * <input name="name" required value="${v('name')}"></label> ${says('name')}</p>
      <p><label>Mail <input name="mail" value="${v('mail')}"></label> ${says('mail')}</p>
      <p><label>Phone <input name="phone" value="${v('phone')}"></label> ${says('phone')}</p>
      <p><label>Credit limit <input name="limit" inputmode="decimal" value="${v('limit')}"></label> ${says('limit')}</p>
      <p><label>From <input type="date" name="from" value="${v('from')}"></label></p>
      <p><label>To <input type="date" name="to" value="${v('to')}"></label> ${says('to')}</p>
      <p><label>State <select name="state">${['open', 'closed', 'waiting'].map((s) => `<option value="${s}" ${f.state === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label></p>
      <p><label><input type="checkbox" name="news" value="1" ${f.news ? 'checked' : ''}> Gets news</label></p>
      <p><label>Note <textarea name="note">${v('note')}</textarea></label></p>
      <button>${word}</button></form>`;
  };
  const EMPTY = { name: '', mail: '', phone: '', limit: '', from: '', to: '', state: 'open', news: false, note: '' };
  const money = (n) => (n === '' ? '-' : `$${Number(n).toLocaleString('en-US')}`);
  const list = () => `<h1>Customers</h1><p><a href="/new">New customer</a></p><table><tr><th>Name</th><th>Mail</th><th>Phone</th><th>Limit</th><th>State</th></tr>${it.customers.map((c) => `<tr><td><a href="/customers/${c.id}/edit">${esc(c.name) || '(no name)'}</a></td><td>${esc(c.mail)}</td><td>${esc(c.phone)}</td><td>${money(c.limit)}</td><td>${c.state}</td></tr>`).join('')}</table>`;

  const SPA = `<h1>Customers</h1><button id="new">New customer</button><ul id="list"></ul><dialog id="d"><form novalidate method="dialog"><h2>Customer</h2>
    <p><label>Name <input name="name" aria-required="true"></label><span class="wrong" id="w-name"></span></p><p><label>Mail <input name="mail"></label><span class="wrong" id="w-mail"></span></p><p><label>Phone <input name="phone"></label><span class="wrong" id="w-phone"></span></p>
    <p><label>Credit limit <input name="limit"></label><span class="wrong" id="w-limit"></span></p><p><label>Note <input name="note"></label></p><button type="submit">Save</button> <button type="button" id="no">Close</button></form></dialog>
    <script>const d=document.getElementById('d'),f=d.querySelector('form');let id=null;
    const draw=async()=>{const all=await (await fetch('/api/customers')).json();document.getElementById('list').innerHTML='';for(const c of all){const li=document.createElement('li');li.innerHTML='<b></b> <span></span> <i></i> <button>Edit</button>';li.querySelector('b').textContent=c.name;li.querySelector('span').textContent=c.phone;li.querySelector('i').textContent=c.limit;li.querySelector('button').onclick=()=>show(c);document.getElementById('list').append(li)}};
    const clear=()=>{for(const w of f.querySelectorAll('.wrong'))w.textContent=''};
    const show=(c)=>{id=c?c.id:null;clear();for(const k of ['name','mail','phone','limit','note'])f[k].value=c?c[k]:'';d.showModal()};
    document.getElementById('new').onclick=()=>show(null);document.getElementById('no').onclick=()=>d.close();
    f.onsubmit=async(e)=>{e.preventDefault();clear();const r=await fetch('/api/customers'+(id?'/'+id:''),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(f)))});
      if(r.ok){d.close();return draw()}const {wrong=[],wipe}=await r.json().catch(()=>({}));for(const [k,w] of wrong){const at=document.getElementById('w-'+k);if(at)at.textContent=w}if(wipe)for(const k of ['name','mail','phone','note'])f[k].value=''};
    draw()</script>`;

  it.serve = async (url, q, r) => {
    let body = '';
    for await (const part of q) body += part;
    const html = (text, status = 200) => { r.writeHead(status, { 'content-type': 'text/html; charset=utf-8' }); r.end(page(text)); return true; };
    const to = (where) => { r.writeHead(303, { location: where }); r.end(); };
    const at = url.pathname, id = Number(/^\/(?:api\/)?customers\/(\d+)/.exec(at)?.[1]) || undefined;
    if (q.method === 'POST') sent.push(`${at} ${body}`);
    if (at === '/api/customers' && q.method === 'GET') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(it.customers)); }
    if (at.startsWith('/api/customers')) {
      const said = save({ ...EMPTY, ...it.customers.find((c) => c.id === id), ...JSON.parse(body) }, id);
      r.writeHead(said.status ?? (said.wrong ? 422 : 200), { 'content-type': 'application/json' });
      return r.end(JSON.stringify({ ...said, ...(faults.has('silent') ? { wrong: [] } : {}), ...(said.wrong && faults.has('wipes') ? { wipe: true } : {}) }));
    }
    if (q.method === 'POST' && at.startsWith('/customers')) {
      const f = { ...EMPTY, ...Object.fromEntries(new URLSearchParams(body)) }, said = save(f, id);
      if (said.status) return html('<h1>Internal error</h1>', 500);
      if (said.wrong) return html(form(at, f, said.wrong), 422);
      return to(id ? `/customers/${id}/edit?saved` : '/');
    }
    if (at === '/') return html(list());
    if (at === '/new') return html(`<h1>New customer</h1>${form('/customers', EMPTY)}`);
    if (at === '/app') return html(SPA);
    if (/\/edit$/.test(at)) { const c = it.customers.find((x) => x.id === id); return c ? html(`<h1>${esc(c.name) || '(no name)'}</h1>${url.search === '?saved' ? '<p role="status">Saved</p>' : ''}${form(`/customers/${id}`, c)}`) : html('<h1>Not found</h1>', 404); }
    return it.more?.(url, q, r, html, body) ?? html('<h1>Not found</h1>', 404);
  };
  return it;
}
