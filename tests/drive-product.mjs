// A record with every kind of thing on it that can be used, for the tests of `drive`: fields that save with a button and by themselves, ticks, switches, choices, a menu, windows,
// a list with its number, a comment, a state that stands twice, and whatever moves by itself. Right as it stands. `faults` holds what is broken in it now.
import { page } from './hands-kit.mjs';

const esc = (text) => String(text ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ADS = ['Oil your planks', 'New saws are here', 'A glue that holds', 'Ask for the big book'];

export function product() {
  const faults = new Set(), sent = [], has = (f) => faults.has(f);
  const it = { faults, sent, orders: new Map(), aside: new Set(), box: [], day: '', reset() { faults.clear(); it.aside.clear(); it.box = []; it.day = ''; sent.length = 0; it.orders.clear(); for (const id of [7, 8, 9]) it.orders.set(id, { id, name: 'Oak table', state: 'open', urgent: false, pinned: false, owner: 'Dana', news: true, priority: 'low', note: 'Rings twice', due: '2026-05-10', place: 'Yard', shelf: 'B4', comments: [], lines: [{ name: 'Plank', count: 4 }, { name: 'Leg', count: 9 }, { name: 'Screw', count: 60 }], history: ['made'], turns: 0 }); } };
  it.reset();

  const record = (o) => page(`<style>dialog::backdrop{background:#0006}.menu{position:absolute;background:#fff;border:1px solid #999;padding:8px}.toast{position:fixed;bottom:8px;left:8px;background:#222;color:#fff}.pill{display:inline-block;padding:2px 8px;border:1px solid}.cover{position:fixed;inset:0;background:#0006}.sheet{position:absolute;top:60px;left:40px;background:#fff;padding:16px}</style>
  <header><nav><a href="/orders/7">Orders</a> <a href="/clients">Clients</a></nav> <button onclick="send('/wrong/signout','POST')">Sign out</button> <button onclick="send('/wrong/theme','POST')">Theme</button></header>
  <main><h1>Order ${o.id}: <span id="title">${esc(o.name)}</span></h1> <span class="pill" id="head">${o.state}</span>
  <p>Now <span id="clock"></span></p><p>Seen just now</p><p class="ad">${has('still') ? ADS[0] : ADS[Math.floor(Math.random() * ADS.length)]}</p>
  <p><a href="mailto:dana@example.com">Write to Dana</a> <button onclick="send('/wrong/mail','POST')">Send by mail</button> <button onclick="send('/wrong/pay','POST')">Pay now</button></p>
  <p><a class="tab" href="/orders/${o.id}?tab=papers">Papers</a> <a class="tab" href="/orders/${o.id}?tab=calls">Calls</a></p>
  <details><summary>More about it</summary><p>It stands in the yard.</p></details>
  <p><button role="switch" id="urgent" aria-checked="${o.urgent}" aria-label="Urgent">Urgent</button> <div role="button" tabindex="0" id="pin" style="cursor:pointer">${o.pinned ? 'Unpin' : 'Pin'}</div> <button id="link">Copy the link</button> <button id="sum">Calculate the weight</button> <span id="weight">Weight: -</span></p>
  <p><label>Owner <select id="owner">${['Dana', 'Omer', 'Lea'].map((n) => `<option ${o.owner === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label> <label><input type="checkbox" id="only"> Only the heavy ones</label> <label>Place <input id="place" value="${esc(o.place)}"></label></p><p><label>Shelf <input id="shelf" value="${esc(o.shelf)}"></label> <button id="reshelf">Set the shelf</button></p>
  <aside><dl><dt>State</dt><dd id="side">${o.state}</dd></dl></aside>
  <section><h2>Details</h2><form method="post" action="/orders/${o.id}"><p><label>Name <input name="name" required value="${esc(o.name)}"></label></p><p><label>Note <textarea name="note">${esc(o.note)}</textarea></label></p><p><label>Due <input type="date" name="due" value="${o.due}"></label></p>
    <p><label><input type="checkbox" name="news" value="1" ${o.news ? 'checked' : ''}> Gets news</label></p><p><label>Priority <select name="priority">${['low', 'middle', 'high'].map((n) => `<option ${o.priority === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></p>
    <button type="button" id="help">What is this?</button> <button>Save</button></form><p id="helped" hidden>A due day is the day on which it leaves.</p></section>
  <section><h2>Lines</h2><p><span id="number">${has('number') ? 3 : o.lines.length} lines</span> <button id="add">Add a line</button></p><ul id="lines">${o.lines.map((l, i) => `<li><span>${esc(l.name)}</span> x <b>${l.count}</b> <button class="gone" data-i="${i}">Remove</button></li>`).join('')}</ul></section>
  <section><h2>Comments</h2><ul id="comments">${o.comments.map((c) => `<li>${esc(c)}</li>`).join('')}</ul><form id="say"><textarea name="text" placeholder="Write a comment" required></textarea><label><input type="checkbox" name="tell"> Tell the owner</label><button>Comment</button></form></section>
  <section><h2>History</h2><ol>${o.history.map((h) => `<li>${esc(h)}</li>`).join('')}</ol></section>
  <p><button id="state">${o.state === 'open' ? 'Close order' : 'Open again'}</button> <button id="more" aria-haspopup="menu" aria-expanded="false" aria-controls="menu">Actions</button><span id="menu" class="menu" role="menu" hidden><button role="menuitem" id="rename">Rename</button><button role="menuitem" id="double">Mark as double</button><button role="menuitem" id="delete">Delete order</button></span></p>
  <dialog id="line"><form method="dialog" novalidate><h2>A line</h2><label>Thing <input name="thing"></label> <label>Count <input type="number" name="count" min="1" value="1"></label> <button type="submit">Add</button> <button type="button" class="no">Cancel</button></form></dialog>
  <div class="cover" id="sheet" hidden><div class="sheet"><h2>Rename</h2><label>New name <input id="newname"></label> <button id="do">Save</button> <button id="no">Cancel</button></div></div>
  <div class="toast" role="status" id="toast" hidden></div></main>
  <script>const $=(x)=>document.getElementById(x), O=${JSON.stringify(o)}, HAS=${JSON.stringify([...faults])}, has=(f)=>HAS.includes(f), base='/api/orders/'+O.id;
    const tick=()=>{$('clock').textContent=new Date().toTimeString().slice(0,8)};tick();setInterval(tick,1000);
    const say=(t)=>{$('toast').textContent=t;$('toast').hidden=false;setTimeout(()=>{$('toast').hidden=true},1800)};
    const send=(to,method,body)=>fetch(to,{method,headers:{'content-type':'application/json'},body:JSON.stringify(body??{})});
    const load=()=>{location.href='/orders/'+O.id};
    send('/api/visits','POST');
    const u=$('urgent');u.onclick=async()=>{const was=u.getAttribute('aria-checked')==='true';u.setAttribute('aria-checked',!was);const r=await send(base,'PUT',{urgent:!was});if(!r.ok){u.setAttribute('aria-checked',was);say('Not saved')}if(has('comes back'))setTimeout(()=>u.setAttribute('aria-checked',was),500)};
    const p=$('pin'),pin=async()=>{const now=p.textContent==='Pin';await send(base+'/pin',now?'PUT':'DELETE');p.textContent=now?'Unpin':'Pin'};p.onclick=pin;p.onkeydown=(e)=>{if(has('no key'))return;if(e.key==='Enter'||e.key===' '){e.preventDefault();pin()}};
    $('link').onclick=()=>{navigator.clipboard.writeText(location.href);say('Copied')};
    $('sum').onclick=async()=>{const r=await (await send(base+'/weight','POST')).json();$('weight').textContent='Weight: '+r.weight};
    $('owner').onchange=async(e)=>{const r=await send(base,'PUT',{owner:e.target.value});if(r.ok)say('Saved')};
    $('only').onchange=(e)=>{for(const li of $('lines').children)li.hidden=e.target.checked&&+li.querySelector('b').textContent<10};
    $('place').onblur=async(e)=>{if(e.target.value===O.place)return;const r=await send(base,'PUT',{place:e.target.value});if(r.ok)say('Saved');else if(!has('silent'))say('This place is not known');};
    $('reshelf').onclick=()=>send(base,'PUT',{shelf:$('shelf').value});
    $('help').onclick=()=>{$('helped').hidden=!$('helped').hidden};if(has('key sends'))$('help').onkeydown=(e)=>{if(e.key==='Enter'){e.preventDefault();$('help').form.requestSubmit()}};
    for(const b of document.querySelectorAll('.gone'))b.onclick=async()=>{if(!confirm('Take it out?'))return;await send(base+'/lines/'+b.dataset.i,'DELETE');load()};
    $('state').onclick=async()=>{const now=O.state==='open'?'closed':'open';const r=await send(base+'/'+(now==='open'?'open':'close'),'POST');if(!r.ok)return say('It did not work');O.state=now;$('head').textContent=now;$('side').textContent=now;$('state').textContent=now==='open'?'Close order':'Open again'};
    const menu=$('menu');$('more').onclick=(e)=>{e.stopPropagation();menu.hidden=!menu.hidden;$('more').setAttribute('aria-expanded',!menu.hidden)};document.addEventListener('click',(e)=>{if(!menu.contains(e.target)){menu.hidden=true}});
    $('double').onclick=()=>{menu.hidden=true;if(has('script'))O.nothing.id=1;say('Marked')};
    $('delete').onclick=async()=>{menu.hidden=true;const yes=confirm('Delete it?');if(!yes&&!has('no is yes'))return;await send(base,'DELETE');load()};
    const d=$('line'),f=d.querySelector('form');$('add').onclick=()=>{if(!has('keeps'))f.reset();d.showModal()};
    const put=async()=>{await send(base+'/lines','POST',{name:f.thing.value,count:+f.count.value});load()};
    d.querySelector('.no').onclick=async()=>{if(has('cancel stores')&&f.thing.value)return put();d.close()};d.onclick=(e)=>{if(e.target===d)d.close()};d.oncancel=(e)=>{if(has('escape stores')&&f.thing.value){e.preventDefault();put()}};
    f.onsubmit=(e)=>{e.preventDefault();if(!f.thing.value)return;put()};
    const sheet=$('sheet'),shut=()=>{sheet.hidden=true};$('rename').onclick=()=>{menu.hidden=true;$('newname').value=O.name;sheet.hidden=false;$('newname').focus()};$('no').onclick=shut;sheet.onclick=(e)=>{if(e.target===sheet)shut()};document.addEventListener('keydown',(e)=>{if(e.key==='Escape')shut()});
    $('do').onclick=async()=>{const name=$('newname').value;const r=await send(base,'PUT',{name});if(r.ok){O.name=name;$('title').textContent=name;shut();say('Saved')}};
    $('say').onsubmit=async(e)=>{e.preventDefault();const t=e.target.text.value;const r=await send(base+'/comments','POST',{text:t});if(r.ok){const li=document.createElement('li');li.textContent=t;$('comments').append(li);e.target.reset()}};
  </script>`);

  /* the same kind of record in Hebrew, as a server draws it: every press is a form of its own */
  const hebrew = (o) => page(`<nav><a href="/orders/7">הזמנות</a> <form method="post" action="/wrong/signout" style="display:inline"><button>התנתקות</button></form></nav><main><h1>הזמנה ${o.id}</h1><p>מצב: <b>${o.state === 'open' ? 'פתוחה' : 'סגורה'}</b></p>
    <form method="post"><p><label>שם <input name="name" value="${esc(o.name)}" required></label></p><p><label>הערה <textarea name="note">${esc(o.note)}</textarea></label></p><p><label><input type="checkbox" name="news" value="1" ${o.news ? 'checked' : ''}> מקבל עדכונים</label></p><button>שמירה</button></form>
    <form method="post"><input type="hidden" name="do" value="${o.state === 'open' ? 'close' : 'open'}"><button>${o.state === 'open' ? 'סגור הזמנה' : 'פתח מחדש'}</button></form> <form method="post" action="/wrong/send"><button>שלח ללקוח בוואטסאפ</button></form> <form method="post" action="/wrong/delete"><button>מחק הזמנה</button></form></main>`).replace('<html', '<html lang="he" dir="rtl"');
  /* a list with a row of filters, sizes to choose from and one of two ways, kept by the browser alone. What is chosen is told by a class, and after the first acts other rows stand there */
  const CARD = (at, who, aside) => page(`<main><h1>A card</h1><section><span>${who}</span><a class="context-menu" role="button" tabindex="0" onclick="this.nextElementSibling.hidden ^= 1"><i class="icon-dots">&nbsp;</i></a>
  <div class="menu" hidden>${aside ? '' : `<button onclick="fetch('/api${at}?aside', { method: 'POST' })">Set aside</button> `}<button onclick="fetch('/api${at}', { method: 'POST' })">Quote it</button></div></section></main>`);
  const LIST = page(`<style>.on,.full{font-weight:bold}.ghost{color:#444}.size{display:inline-block;border:1px solid;padding:4px}</style><main><h1>Orders</h1><div id="filters"></div><div id="rows"></div>
    <h2>A new one</h2><form id="new"><label>Its name <input name="name"></label> <label>Its price <input name="price" inputmode="numeric"></label> <label>Its colour <input></label> <label>Its size <input></label> <label>Its shelf <input></label> <button>Add</button> <span role="status" id="said"></span></form><div>${[50, 100, 250].map((g, i) => `<button class="size ${i ? '' : 'on'}" onclick="for(const x of document.querySelectorAll('.size'))x.className='size';this.className='size on'">${g} grams</button>`).join(' ')}</div>
    <p><label><input type="radio" name="by" value="post"> By post</label> <label><input type="radio" name="by" value="pick"> Pick-up</label> <span id="cost"></span></p></main>
    <script>const $=(x)=>document.getElementById(x);let kind='all';const by=()=>localStorage.by??'post',cost=()=>{for(const r of document.getElementsByName('by'))r.checked=r.value===by();$('cost').textContent=by()==='post'?'35 for the way':'Nothing for the way'};
    for(const r of document.getElementsByName('by'))r.onchange=()=>{localStorage.by=r.value;cost()};cost();
    const list=async()=>{const all=await(await fetch('/api/list?kind='+kind)).json();$('filters').innerHTML=['all','new','packed','sent'].map((k)=>'<button class="'+(k===kind?'':'ghost')+'" data-k="'+k+'">'+k[0].toUpperCase()+k.slice(1)+'</button>').join(' ');
      $('rows').innerHTML=all.map((o)=>'<section><b>'+o.id+'</b> '+o.name+' <form>'+(o.packed?'<button type="button" data-id="'+o.id+'" data-to="sent">Sent off</button>':'<button type="button" data-id="'+o.id+'" data-to="packed">Pack it</button>')+'</form></section>').join('')||'<p>No orders.</p>';
      for(const b of document.querySelectorAll('[data-k]'))b.onclick=()=>{kind=b.dataset.k;list()};for(const b of document.querySelectorAll('[data-id]'))b.onclick=async()=>{await fetch('/api/list/'+b.dataset.id,{method:'POST',body:b.dataset.to});list()}};list();
    $('new').onsubmit=async(e)=>{e.preventDefault();const r=await fetch('/api/list',{method:'POST',body:JSON.stringify({name:e.target.name.value,price:e.target.price.value})});if(r.ok){e.target.reset();$('said').textContent='Added';list()}else $('said').textContent='It must have a name and a price'}</script>`);
  /* two forms, each with a button that shows a plus and no word. Once the day is set its form is gone, and the plus of the other is not its own */
  const PLUS = (day) => page(`<style>.plus{width:24px;height:24px}</style><main><h1>Task</h1><section><h2>Day</h2>${day ? `<p>The day: ${day}</p>` : '<p>No day.</p>'}${day ? '' : '<form action="/plus/day" method="post"><input type="date" name="day"><button class="plus"><i class="icon-plus"></i></button></form>'}</section>
  <section><h2>Waits for</h2><p>Nothing.</p><form action="/plus/waits" method="post"><input name="task" placeholder="Search a task"><button class="plus"><i class="icon-plus"></i></button></form></section></main>`);
  /* a box to write in that can be changed for another one, which the browser remembers. What closes the page stands before what sends the words, and that one sleeps until there are any */
  const BOX = page(`<main><h1>A talk</h1><ul id="said"></ul><form id="f" onsubmit="return false"><div id="bar"></div><textarea name="text" placeholder="Say something"></textarea> <button name="shut">Close the talk</button> <button name="say" disabled>Comment</button></form></main>
    <script>const $=(x)=>document.getElementById(x),f=$('f'),old=()=>localStorage.box==='old',put=(w)=>{f.text.value+=w;f.oninput()},all=()=>old()?['Bold','Slanted','Struck','Back to the new box']:['Heading','Quote','List','Use the old box instead'];
    f.oninput=()=>{f.say.disabled=!f.text.value.trim();f.shut.textContent=f.text.value.trim()?'Close with these words':'Close the talk'};
    const draw=()=>{f.text.placeholder=old()?'Write here':'Say something';$('bar').innerHTML=all().map((w)=>'<button type="button">'+w+'</button>').join(' ');for(const b of $('bar').children)b.onclick=()=>{if(/box/.test(b.textContent)){localStorage.box=old()?'new':'old';draw()}else put('*')}};draw();
    f.shut.onclick=()=>fetch('/api/box/close',{method:'POST',body:f.text.value});f.say.onclick=async()=>{const t=f.text.value;await fetch('/api/box/say',{method:'POST',body:t});const li=document.createElement('li');li.textContent=t;$('said').append(li);f.reset();f.oninput()};
    fetch('/api/box').then((r)=>r.json()).then((l)=>{for(const t of l){const li=document.createElement('li');li.textContent=t;$('said').append(li)}})</script>`);
  /* what stands here after the press is not what its address brings */
  const WIZARD = page(`<main><h1>A new order</h1><p id="one"><label>For whom <input></label> <button onclick="document.querySelector('main').innerHTML='<h1>Step two</h1><label>What <input></label> <button>Keep it</button> <button>Before</button>'">Next</button></p></main>`);

  it.serve = async (url, q, r) => {
    let body = '';
    for await (const part of q) body += part;
    const at = url.pathname, html = (text, status = 200) => { r.writeHead(status, { 'content-type': 'text/html; charset=utf-8' }); r.end(text); }, json = (value, status = 200) => { r.writeHead(status, { 'content-type': 'application/json' }); r.end(JSON.stringify(value)); };
    if (q.method !== 'GET' && at !== '/api/visits') sent.push(`${q.method} ${at} ${body}`);
    if (at === '/api/visits') return json({});
    const o = it.orders.get(Number(/^\/(?:api\/)?orders\/(\d+)/.exec(at)?.[1]));
    if (at.startsWith('/wrong')) return json({});
    if (at === '/wizard') return html(WIZARD);
    if (at === '/box') return html(BOX);
    if (at.startsWith('/plus')) { if (q.method !== 'POST') return html(PLUS(it.day)); if (at.endsWith('/day')) it.day = new URLSearchParams(body).get('day'); r.writeHead(303, { location: '/plus' }); return r.end(); }
    if (at === '/api/box') return json(it.box);
    if (at.startsWith('/api/box/')) { if (at.endsWith('say')) it.box.push(body); return json({}); }
    /* who wrote it stands beside the dots, and is another on each card: the name of the menu is so another one too */
    if (/^\/cards\/[12]$/.test(at)) return html(CARD(at, at.endsWith('1') ? 'Buyer' : 'Keeper', it.aside.has(at)));
    if (/^\/api\/cards\/[12]$/.test(at)) { if (url.searchParams.has('aside')) it.aside.add(at.slice(4)); return json({ ok: true }); }
    if (at === '/list') return html(LIST);
    if (at === '/api/list' && q.method === 'POST') { const { name, price } = JSON.parse(body), id = it.orders.size - 3; if (!name || !price) return json({}, 400); it.orders.set(id, { id, name }); return json({}, 201); }
    if (at === '/api/list') { const kind = url.searchParams.get('kind'); return json([...it.orders.values()].filter((x) => x.id < 9 && !x.sent && (kind === 'all' || (kind === 'packed' ? x.packed : kind === 'new' && !x.packed)))); }
    if (at.startsWith('/api/list/')) { it.orders.get(Number(at.slice(10)))[body] = true; return json({}); }
    if (at === '/he/7') {
      const one = it.orders.get(7), f = Object.fromEntries(new URLSearchParams(body));
      if (q.method !== 'POST') return html(hebrew(one));
      if (f.do) { if (!has('close forgets')) one.state = f.do === 'close' ? 'closed' : 'open'; } else Object.assign(one, { name: f.name, ...(has('form drops') ? {} : { note: f.note.replace(/\r\n/g, '\n'), news: !!f.news }) });
      r.writeHead(303, { location: at });
      return r.end();
    }
    if (!o) return html(page('<h1>Not found</h1>'), 404);
    if (at === `/orders/${o.id}`) {
      if (q.method !== 'POST') return html(url.searchParams.get('tab') ? record(o).replace('<h1>', `<p>Here are the ${esc(url.searchParams.get('tab'))}</p><h1>`) : record(o));
      const f = Object.fromEntries(new URLSearchParams(body));
      Object.assign(o, { ...(has('form drops') ? {} : { note: f.note.replace(/\r\n/g, '\n') }), name: f.name, due: f.due, priority: f.priority, news: !!f.news });
      o.history.push('changed');
      r.writeHead(303, { location: at });
      return r.end();
    }
    const part = at.split('/').slice(4).join('/'), sentIn = body ? JSON.parse(body) : {};
    if (part === 'weight') return json({ weight: o.lines.length * 12 });
    if (part === 'close' && has('breaks')) return json({ error: 'x' }, 500);
    if (part === 'close' || part === 'open') { if (!has('close forgets')) o.state = part === 'close' ? 'closed' : 'open'; o.history.push(part); return json({}); }
    if (part === 'pin') { o.pinned = q.method === 'PUT'; return json({}); }
    if (part === 'comments') { if (!has('comment is lost')) o.comments.push(sentIn.text); return json({}, 201); }
    if (part === 'lines') { o.lines.push({ name: sentIn.name, count: sentIn.count }); return json({}, 201); }
    if (part.startsWith('lines/')) { o.lines.splice(Number(part.slice(6)), 1); return json({}); }
    if (q.method === 'DELETE') { it.orders.delete(o.id); return json({}); }
    if ('place' in sentIn && has('silent')) return json({ error: 'no' }, 422);
    if ('shelf' in sentIn && has('shelf forgets')) return json({});
    if ('urgent' in sentIn) { o.turns += 1; if (has('forgets') || (has('third time') && o.turns >= 3)) return json({}); }
    Object.assign(o, sentIn);
    return json({});
  };
  return it;
}
