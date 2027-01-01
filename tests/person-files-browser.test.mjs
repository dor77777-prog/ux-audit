// What a product makes as a file is kept: a download, a file in a tab of its own, and what goes to the printer.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { kit, page } from './hands-kit.mjs';

/* a PDF of one empty page, small and whole */
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const button = (name, js) => `<p><button onclick="${js}">${name}</button></p>`;
const PAGES = {
  /* what a printout can be made of that a copy of the markup alone does not carry: a part in a shadow tree, a picture only this page holds, a frame */
  '/parts': () => page(`<div id="h"></div><iframe src="/inner" style="width:300px;height:80px"></iframe>${button('Print', 'window.print()')}<img id="i" width="40" height="40"><script>h.attachShadow({mode:'open'}).innerHTML='<style>p{color:green}</style><p>Shadow words 6120</p>';const c=document.createElement('canvas');c.width=c.height=40;c.getContext('2d').fillRect(0,0,40,40);c.toBlob((b)=>{i.src=window.URL.createObjectURL(b)})</script>`),
  '/inner': () => page('<p>Framed words 9043</p>'),
  '/real': () => page(`<p>Sign here</p><canvas id="c" width="300" height="140" style="border:1px solid;touch-action:none"></canvas><p><a href="/get/invoice">Download the invoice</a></p>${button('Print', 'window.print()')}<script>c.addEventListener('pointerup',()=>fetch('/signature',{method:'POST',body:'{"line":"x"}',headers:{'content-type':'application/json'}}))</script>`),
  '/asks': () => page(`${button('Close the call', "if(confirm('Sure?'))fetch('/close',{method:'POST',body:'{}',headers:{'content-type':'application/json'}}).catch(()=>0)")}${button('Get it', "if(confirm('Sure?'))location.href='/get/invoice'")}${button('Show it', "if(confirm('Sure?'))window.open('/inner')")}${button('Open the bell', "window.open('/bell','_blank','noopener')")}<script>new BroadcastChannel('bell').onmessage=()=>alert('It rang')</script>`),
  '/bell': () => page(button('Ring', "new BroadcastChannel('bell').postMessage(1);fetch('/close',{method:'POST',body:'{}',headers:{'content-type':'application/json'}}).catch(()=>0)")),
  '/endless': () => page(`<p><a href="/get/endless">Get everything</a></p>${button('Something else', "this.textContent='Done it';for(const w of ['signed {','coming other.bin'])__uxTell(w)")}${button('Print', 'window.print()')}`),
  /* everything that a page fetches, each under a name of its own */
  '/heavy': () => page(`${button('Print', 'window.print()')}<p>Heavy page 5577</p><img src="/f/whole.png" width="20" height="20"><img src="/f/broken.png" width="20" height="20"><video src="/f/film.mp4" width="40" preload="auto"></video><audio src="/f/sound.mp3" preload="auto"></audio>
    <object data="/f/object.svg" width="40" height="40"></object><embed src="/f/embed.svg" width="40" height="40"><iframe src="/f/frame" width="200" height="60"></iframe><iframe sandbox="allow-scripts" srcdoc="<script>fetch('/f/from-the-sandbox',{mode:'no-cors'})</script>hi" width="60" height="40"></iframe>
    <div id="h"></div><div class="missing"></div><div class="back"></div><style>.back{background:url(/f/back.png);width:20px;height:20px}.missing{background:url(/f/gone.png);width:20px;height:20px}</style><link rel="preload" as="image" href="/f/preload.png"><link rel="prefetch" href="/f/prefetch"><link rel="stylesheet" href="/f/look/all.css"><div class="deep">a</div><svg width="20" height="20"><use href="/f/signs.svg#one"/></svg><script>h.attachShadow({mode:'open'}).innerHTML='<img src="/f/shadow.png" width="20" height="20">'</script>`),
  '/leaves': () => page(`<p>Receipt 118</p>${button('Print', "const m=document.createElement('meta');m.httpEquiv='refresh';m.content='0;url=/f/till';document.head.append(m);window.print();m.remove()")}`),
  '/around': () => page(`<p id="said">-</p>${button('Print', 'window.print()')}<script>addEventListener('beforeprint',()=>{said.textContent+=' listened-before'});addEventListener('afterprint',()=>{said.textContent+=' listened-after'})</script>`, '').replace('<body>', `<body onbeforeprint="said.textContent+=' body-before'" onafterprint="said.textContent+=' body-after'">`),
  '/early': () => page('<p id="said">-</p><script>window.print()</script><p>Below 3141</p>', '').replace('<body>', `<body onload="said.textContent='the page began'">`),
  '/held-picture': () => page(`${button('Print', 'window.print()')}<p>Order 18</p><img src="/orders/18/cancel" width="20" height="20"><div style="background:url(/orders/19/cancel);width:20px;height:20px"></div>`),
  '/attach': () => page('<input type="file" id="f">'),
  /* a plain field: only the browser's own button stands there, and no word of the page is on it */
  '/plain': () => page('<p><label for="l">Your letter</label> <input type="file" id="l"></p>'),
  '/bare': () => page('<p><input type="file"></p>'),
  '/two': () => page('<p><label for="a">Your letter</label> <input type="file" id="a"></p><p>Pictures <input type="file" id="b" multiple></p><p><input type="file"></p>'),
  /* a field that nobody sees: laid over a button of the product, or hidden beside it */
  '/dressed': () => page('<div style="position:relative;display:inline-block"><button>Attach a paper</button><input type="file" style="position:absolute;inset:0;opacity:0"></div><p><input type="file" id="h" hidden><button onclick="document.getElementById(\'h\').click()">Scan it</button></p><p style="position:relative"><input type="file"><span style="position:absolute;left:0;top:0;width:340px;height:60px;background:#eee">Covered</span></p>'),
  '/deep': () => page(`<iframe src="/inner-field" style="width:340px;height:90px"></iframe><div id="s"></div><script>s.attachShadow({mode:'open'}).innerHTML='<input type="file" multiple>'</script>`),
  '/shut': () => page(`<div id="s"></div><script>s.attachShadow({mode:'closed'}).innerHTML='<input type="file">'</script>`),
  '/inner-field': () => page('<input type="file">'),
  '/away': (other) => page(`<iframe src="${other}/inner-field" style="width:340px;height:90px"></iframe>`),
  '/uploads': () => page(`<p><input type="file" onchange="fetch('/upload',{method:'POST',body:this.files[0]})"></p>`),
  '/links': () => page(`<p><a href="/get/invoice">Download the invoice</a></p><p><a href="/pdf" target="_blank">Show the terms</a></p>${button('Open the copy', "window.open('/get/copy')")}<p><a href="/get/lies">Get the scan</a></p><p><a href="/get/huge">Get the archive</a></p>${button('Make a list', "const a=document.createElement('a');a.href=window.URL.createObjectURL(new Blob(['name,sum\\n1,2\\n'],{type:'text/csv'}));a.download='list.csv';a.click()")}`),
  '/print': () => page(`<h1>Order 4417</h1><p><input id="q" value=""></p>${button('Print', "document.getElementById('q').value='12 chairs';window.print()")}`),
  '/receipt': () => page(button('Receipt', "const w=window.open('');w.document.write('<h1>Receipt 5521</h1>');w.document.close();w.print();w.close()")),
  '/hidden': () => page(`<h1>The whole screen</h1>${button('Print label', "const f=document.createElement('iframe');f.style.display='none';document.body.append(f);const d=f.contentWindow.document;d.open();d.write('<h1>Label 7788</h1>');d.close();f.contentWindow.print();f.remove()")}`),
  '/swap': () => page(`<div id="s"><h1>The whole screen</h1></div>${button('Print slip', "const d=document.createElement('div');d.innerHTML='<style>@media print{#s,button{display:none}}</style><h1>Slip 3302</h1>';document.body.append(d);window.print();d.remove()")}`),
};

const posted = [];
const asked = [];
let endIt;
const hands = kit((url, q, r) => {
  asked.push(url.pathname);
  if (url.pathname.startsWith('/f/')) {
    const [type, body] = url.pathname.endsWith('.svg') ? ['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect id="one" width="40" height="40"/></svg>'] : /broken|gone/.test(url.pathname) ? ['text/plain', 'x'] : url.pathname.endsWith('.png') ? ['image/png', PNG] : url.pathname.endsWith('.css') ? ['text/css', '@font-face{font-family:Own;src:url("own.woff2")}.deep{background:url("deep.png");width:20px;height:20px;font-family:Own}'] : url.pathname === '/f/frame' ? ['text/html', '<p>Framed words 8812</p><img src="/f/in-frame.png" width="20" height="20">'] : ['text/plain', 'x'];
    r.writeHead(url.pathname === '/f/gone.png' ? 404 : 200, { 'content-type': type, 'cache-control': 'no-store' });
    return r.end(body);
  }
  if (url.pathname === '/get/endless') {
    r.writeHead(200, { 'content-type': 'application/octet-stream', 'content-disposition': 'attachment; filename="everything.bin"' });
    const more = setInterval(() => r.write(Buffer.alloc(1024, 'x')), 200);
    endIt = () => r.end();
    return r.on('close', () => clearInterval(more)).on('finish', () => clearInterval(more));
  }
  if (q.method === 'POST') { posted.push(url.pathname); return r.end('ok'); }
  const get = { '/get/invoice': ['חשבונית 12.pdf', PDF], '/get/copy': ['copy.pdf', PDF], '/get/lies': ['scan.pdf', PNG], '/get/huge': ['archive.zip', Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), Buffer.alloc(26 * 1024 * 1024)])] }[url.pathname];
  if (get) { r.writeHead(200, { 'content-type': 'application/octet-stream', 'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(get[0])}` }); return r.end(get[1]); }
  if (url.pathname === '/pdf') { r.writeHead(200, { 'content-type': 'application/pdf' }); return r.end(PDF); }
  const make = PAGES[url.pathname];
  if (!make) { r.writeHead(404); return r.end('no'); }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  r.end(make(`http://localhost:${q.socket.localPort}`));
});
before(() => hands.start());
after(() => hands.stop());

const files = () => { try { return readdirSync(join(hands.run, 'files')).sort(); } catch { return []; } };
/** Presses, and returns what was said and what the record holds of the file that came of it. */
async function makes(member, words) {
  const had = (hands.record(member).files ?? []).length;
  let out = await hands.ok('press', member, words);
  for (let i = 0; i < 4 && (hands.record(member).files ?? []).length === had; i += 1) out += await hands.ok('wait', member, '2');
  return { out, made: (hands.record(member).files ?? []).slice(had) };
}

test('a download of the page, of a tab that it opened and of a blob, and a PDF that opens in a tab of its own, are each kept', async () => {
  await hands.enter('dana', '/links', 'computer');
  for (const [words, name, kind] of [['Download the invoice', 'חשבונית 12.pdf', 'pdf'], ['Open the copy', 'copy.pdf', 'pdf'], ['Make a list', 'list.csv', 'csv'], ['Show the terms', 'pdf.pdf', 'pdf']]) {
    const { out, made } = await makes('dana', words);
    assert.equal(made.length, 1, `${words}: ${out}`);
    assert.deepEqual([made[0].kind, made[0].job], [kind, 'one'], words);
    assert.ok(made[0].name === name || words === 'Show the terms', `${words}: ${made[0].name}`);
    assert.equal(made[0].size, statSync(made[0].file).size);
    assert.match(out, new RegExp(`^a file was made: .*\\(${kind}, `, 'm'));
    assert.ok(!out.includes(basename(made[0].file)) && !out.includes(join(hands.run, 'files')), 'the person gets no path');
  }
  assert.deepEqual(files(), ['dana-1.pdf', 'dana-2.pdf', 'dana-3.csv', 'dana-4.pdf']);
  assert.deepEqual(readFileSync(join(hands.run, 'files', 'dana-1.pdf')), PDF);
  const told = await hands.ok('record', 'dana');
  assert.match(told, /חשבונית 12\.pdf.*pdf.*dana-1\.pdf/);
  assert.equal(JSON.parse(await hands.ok('record', 'dana', '--json')).files.length, 4);
});

test('the ending is by the first bytes and not by the name; past 25 MB only the size is kept', async () => {
  await hands.enter('noa', '/links', 'phone');
  const scan = (await makes('noa', 'Get the scan')).made[0];
  assert.deepEqual([scan.name, scan.kind, basename(scan.file)], ['scan.pdf', 'png', 'noa-1.png']);
  const { out, made } = await makes('noa', 'Get the archive');
  assert.deepEqual([made[0].tooLarge, made[0].size, made[0].file], [true, 26 * 1024 * 1024 + 4, undefined], out);
  assert.match(out, /too large to keep/);
});

/** The words of a PDF, where a program for that is on this computer. */
const wordsOf = (file) => { const said = spawnSync('pdftotext', [file, '-'], { encoding: 'utf8' }); return said.status === 0 ? said.stdout : null; };

test('what goes to the printer is kept as a PDF of what would have come out, also when the page takes it away at once', async (t) => {
  for (const [path, words, on, not] of [['/print', 'Print', 'Order 4417', null], ['/receipt', 'Receipt', 'Receipt 5521', 'Receipt\n'], ['/hidden', 'Print label', 'Label 7788', 'whole screen'], ['/swap', 'Print slip', 'Slip 3302', 'whole screen']]) {
    const member = `p${path.slice(1)}`;
    await hands.enter(member, path, 'phone');
    const { out, made } = await makes(member, words);
    assert.equal(made.length, 1, `${path}: ${out}`);
    assert.deepEqual([made[0].kind, made[0].how], ['pdf', 'print'], path);
    assert.match(out, /^a file was made: .*\(pdf, /m);
    const text = wordsOf(made[0].file);
    if (text === null) { t.diagnostic('pdftotext is not here: the words of the PDF were not looked at'); continue; }
    assert.ok(text.includes(on), `${path}: ${text}`);
    if (not) assert.ok(!text.includes(not), `${path}: ${text}`);
    if (path === '/print') assert.ok(text.includes('12 chairs'), 'what was typed stands in it');
    /* the printer takes nothing from the person: they are where they were */
    assert.doesNotMatch(out, /a new tab opened/);
  }
});

test('a person attaches from the folder of the made papers, and is not offered the list that says what is wrong with each', async () => {
  const folder = join(hands.base, 'papers');
  mkdirSync(folder, { recursive: true });
  for (const name of ['card-1.jpg', 'papers.json']) writeFileSync(join(folder, name), 'x');
  await hands.enter('dana', '/attach', 'computer', '--files', folder);
  const out = await hands.ok('press', 'dana', '--at', '40,30');
  assert.match(out, /You have: card-1\.jpg  \(/);
  assert.match((await hands.person('choose', 'dana', 'papers.json')).out, /no open list|no field/);
});

/** Comes in where real people work, in a run of its own, and returns how its record is read. */
async function comesToReal(member, path, device) {
  const run = join(hands.base, `real ${member}`);
  mkdirSync(run, { recursive: true });
  writeFileSync(join(run, 'run.json'), JSON.stringify({ places: { [hands.address]: { is: 'real' } } }));
  await hands.person('close', '--all');
  await hands.ok('open', member, '--run', run, '--address', `${hands.address}${path}`, '--device', device);
  await hands.ok('job', member, 'one');
  return { run, record: () => JSON.parse(readFileSync(join(run, 'people', member, 'record.json'), 'utf8')) };
}

test('what came of a window of the system is told with its answer and written down: what was held, a file, and a new tab', async () => {
  const { record } = await comesToReal('rona', '/asks', 'computer'), had = posted.length;
  assert.match(await hands.ok('press', 'rona', 'Close the call'), /asks \(confirm\): "Sure\?"/);
  assert.match(await hands.ok('answer', 'rona', 'ok'), /held by this check, because real people use this place: it would have been saved/);
  assert.equal(posted.length, had);
  assert.deepEqual(record().jobs[0].entries.at(-1).acts.map(({ go, kind, what }) => ({ go, kind, what })), [{ go: false, kind: 'write', what: 'POST /close' }]);
  await hands.ok('press', 'rona', 'Get it');
  assert.match(await hands.ok('answer', 'rona', 'ok'), /^a file was made: .*\(pdf, /m);
  assert.deepEqual((record().files ?? []).map((f) => [f.how, f.kind]), [['download', 'pdf']]);
  await hands.ok('press', 'rona', 'Show it');
  assert.match(await hands.ok('answer', 'rona', 'ok'), /^a new tab opened, and you are in it/m);
});

test('a window of the system in another tab takes nothing from what is told of this one', async () => {
  await comesToReal('lea', '/asks', 'computer');
  assert.match(await hands.ok('press', 'lea', 'Open the bell'), /^a new tab opened, and you are in it/m);
  assert.match(await hands.ok('press', 'lea', 'Ring'), /held by this check, because real people use this place: it would have been saved/);
});

test('in a place that real people use a file is kept the same way, and a signature that would be saved there is held as any saving is', async () => {
  const { run, record } = await comesToReal('gal', '/real', 'phone');
  assert.match(await hands.ok('sign', 'gal', 'Sign here'), /held by this check, because real people use this place: it would have been saved/);
  assert.deepEqual(posted, []);
  await hands.ok('press', 'gal', 'Download the invoice');
  await hands.ok('press', 'gal', 'Print');
  const made = record().files;
  assert.deepEqual(made.map((f) => [f.how, f.kind]), [['download', 'pdf'], ['print', 'pdf']]);
  assert.deepEqual(readdirSync(join(run, 'files')).sort(), ['gal-1.pdf', 'gal-2.pdf']);
});

test('the printout holds what the page held: a part in a shadow tree, a frame, and a picture that the page made, with nothing asked of the product again', async (t) => {
  await hands.enter('dana', '/parts', 'computer');
  const before = asked.filter((p) => p === '/inner').length;
  const { made, out } = await makes('dana', 'Print');
  assert.equal(made.length, 1, out);
  assert.equal(asked.filter((p) => p === '/inner').length, before, 'the frame is not fetched once more');
  const text = wordsOf(made[0].file);
  if (text === null) return t.diagnostic('pdftotext is not here: the words of the PDF were not looked at');
  assert.ok(text.includes('6120') && text.includes('9043'), text);
  assert.match(spawnSync('pdfimages', ['-list', made[0].file], { encoding: 'utf8' }).stdout ?? 'image', /image/);
});

test('printing asks the product for nothing but the pictures of the style: no frame, no film, no script of a frame, and nothing that did not come before', async (t) => {
  await hands.enter('peer', '/heavy', 'computer');
  await hands.ok('wait', 'peer', '1');
  const count = () => Object.fromEntries([...new Set(asked)].map((p) => [p, asked.filter((q) => q === p).length])), before = count();
  for (const p of ['whole.png', 'broken.png', 'film.mp4', 'object.svg', 'embed.svg', 'frame', 'from-the-sandbox', 'gone.png', 'back.png', 'preload.png', 'shadow.png', 'in-frame.png', 'look/all.css', 'look/deep.png', 'look/own.woff2', 'signs.svg']) assert.ok(before[`/f/${p}`] >= 1, `${p} was asked for by the page itself: ${JSON.stringify(before)}`);
  const { made, out } = await makes('peer', 'Print'), now = count();
  assert.equal(made.length, 1, out);
  assert.match(out, /, without a part that this check cannot read: that it is missing there is not the product's fault/, 'the frame that is shut to everybody');
  const again = ['/f/back.png', '/f/look/deep.png', '/f/look/own.woff2'];
  assert.deepEqual(Object.keys(now).filter((p) => now[p] !== before[p]).sort(), again, JSON.stringify([before, now]));
  assert.deepEqual(again.map((p) => now[p] - before[p]), [1, 1, 1], 'and once');
  assert.equal(hands.record('peer').jobs.at(-1).entries.at(-1).said, undefined, 'and nothing of it is told as a word of the page');
  const text = wordsOf(made[0].file);
  if (text === null) return t.diagnostic('pdftotext is not here: the words of the PDF were not looked at');
  assert.ok(text.includes('5577') && text.includes('8812'), text);
});

test('a page that leads on by itself is not led on by its printout', async () => {
  await hands.enter('ella', '/leaves', 'computer');
  const { made, out } = await makes('ella', 'Print');
  assert.equal(made.length, 1, out);
  assert.equal(asked.filter((p) => p === '/f/till').length, 1, 'the page itself goes there once');
});

test('what a page does before and after printing, and when it began, happens as it does for a person, also where it is written at its body', async () => {
  await hands.enter('uri', '/around', 'computer');
  await hands.ok('press', 'uri', 'Print');
  assert.doesNotMatch(await hands.ok('press', 'uri', '- body-before listened-before body-after listened-after'), /not in the picture/);
  await hands.enter('uri', '/early', 'computer');
  assert.doesNotMatch(await hands.ok('press', 'uri', 'the page began'), /not in the picture/);
});

test('what was held in a place that real people use is not tried again by printing', async () => {
  const { record } = await comesToReal('adi', '/held-picture', 'computer'), before = JSON.stringify(record().sent);
  assert.match(before, /"GET \/orders\/\*\/cancel":\{"kind":"itself","go":false,"n":2/);
  assert.match(await hands.ok('press', 'adi', 'Print'), /^a file was made: .*\(pdf, /m);
  assert.equal(JSON.stringify(record().sent), before);
  assert.ok(!asked.some((p) => /cancel/.test(p)));
});

test('a file that never ends is told once, is waited for once, and keeps nothing else waiting', async () => {
  await hands.enter('nir', '/endless', 'computer');
  const first = await hands.ok('press', 'nir', 'Get everything');
  assert.match(first, /^a file is on its way and did not end yet: everything\.bin\. /m);
  const from = Date.now(), second = await hands.ok('press', 'nir', 'Something else');
  assert.ok(Date.now() - from < 8000, `${Date.now() - from} ms`);
  assert.doesNotMatch(second, /everything\.bin/);
  assert.doesNotMatch(second, /signed|other\.bin/, 'what the hands say of themselves no page can say');
  const { made, out } = await makes('nir', 'Print');
  assert.deepEqual(made.map((f) => [f.how, f.kind]), [['print', 'pdf']], out);
  endIt();
  assert.match(await hands.ok('wait', 'nir', '1') + await hands.ok('wait', 'nir', '1'), /^a file was made: everything\.bin \(/m, 'and it is told when it did end');
});

/* The words of the browser's own button are of the browser that the hands open: these are of the Chromium that stands here */
const BUTTON = 'Choose File';
const paper = () => {
  const folder = join(hands.base, 'letters');
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'letter.pdf'), PDF);
  return folder;
};

test('the button that the browser itself draws on a plain file field is pressed by its words, and the picture then shows the name of the file', async () => {
  for (const [member, device] of [['dana', 'phone'], ['noa', 'computer']]) {
    await hands.enter(member, '/plain', device, '--files', paper());
    const out = await hands.ok('press', member, BUTTON);
    assert.match(out, /the page asks for a file\. You have: letter\.pdf/);
    await hands.ok('choose', member, 'letter.pdf');
    assert.match((await hands.ok('press', member, 'No file chosen')), /"No file chosen" is not in the picture/);
    assert.match(await hands.ok('press', member, 'letter.pdf'), /the page asks for a file/);
  }
});

test('of several file fields none is chosen: they are listed with what stands beside each, and their places', async () => {
  await hands.enter('dana', '/two', 'computer', '--files', paper());
  const out = await hands.ok('press', 'dana', BUTTON);
  assert.match(out, /^"Choose File" stands in 2 places, nothing was touched\. Choose one:\n  press dana --at \d+,\d+  \(the file field by "Your letter"\)\n  press dana --at \d+,\d+  \(a file field with nothing written beside it\)\n/);
  assert.doesNotMatch(out, /asks for a file/);
  const many = await hands.ok('press', 'dana', 'Choose Files');
  assert.match(many, /the page asks for a file/);
  assert.match(await hands.ok('press', 'dana', '--at', /press dana --at (\d+,\d+)/.exec(out)[1]), /the page asks for a file/);
});

test('a field that is not seen gives no words of its own, and the product\'s button opens it as before', async () => {
  await hands.enter('dana', '/dressed', 'computer', '--files', paper());
  assert.match(await hands.ok('press', 'dana', BUTTON), /"Choose File" is not in the picture/);
  for (const words of ['Attach a paper', 'Scan it']) {
    assert.match(await hands.ok('press', 'dana', words), /the page asks for a file/, words);
    assert.doesNotMatch((await hands.ok('choose', 'dana', 'letter.pdf')), /no field/);
  }
});

test('a field inside a frame, of this site or of another that was given, and inside a shadow tree, is found too', async () => {
  await hands.enter('dana', '/deep', 'computer', '--files', paper());
  for (const words of [BUTTON, 'Choose Files']) {
    assert.match(await hands.ok('press', 'dana', words), /the page asks for a file/, words);
    assert.doesNotMatch(await hands.ok('choose', 'dana', 'letter.pdf'), /no field/);
  }
  await hands.enter('tom', '/shut', 'computer', '--files', paper());
  assert.match(await hands.ok('press', 'tom', BUTTON), /the page asks for a file/);
  assert.doesNotMatch(await hands.ok('choose', 'tom', 'letter.pdf'), /no field/);
  await hands.enter('noa', '/away', 'computer', '--files', paper(), '--also', hands.address.replace('127.0.0.1', 'localhost'));
  assert.match(await hands.ok('press', 'noa', BUTTON), /the page asks for a file/);
  assert.doesNotMatch(await hands.ok('choose', 'noa', 'letter.pdf'), /no field/);
});

test('in a place that real people use, the button and the choosing send nothing, and what a page uploads of itself is held as any saving is', async () => {
  const run = join(hands.base, 'real-field');
  mkdirSync(run, { recursive: true });
  writeFileSync(join(run, 'run.json'), JSON.stringify({ places: { [hands.address]: { is: 'real' } } }));
  await hands.person('close', '--all');
  const sent = posted.length;
  for (const [member, path] of [['gal', '/plain'], ['tom', '/uploads']]) {
    await hands.ok('open', member, '--run', run, '--address', `${hands.address}${path}`, '--device', 'phone', '--files', paper());
    await hands.ok('job', member, 'one');
    const out = await hands.ok('press', member, BUTTON) + await hands.ok('choose', member, 'letter.pdf') + await hands.ok('wait', member, '2');
    if (member === 'gal') assert.doesNotMatch(out, /held by this check/);
    else assert.match(out, /held by this check, because real people use this place: it would (have been saved|have gone)/);
  }
  assert.equal(posted.length, sent, 'nothing reached the product');
});

test('the guard finds the field again from what was written down of the press, also when nothing names it, and gives it the same file', async () => {
  process.env.UX_AUDIT_PERSON_HOME = join(hands.base, 'home');
  const { walkWay, learned } = await import('../skills/guard/scripts/lib/walk.mjs');
  const { waysOf } = await import('../skills/ux-audit/scripts/lib/ways.mjs');
  for (const [member, path] of [['ella', '/plain'], ['omer', '/bare']]) {
    await hands.person('close', '--all');
    const run = join(hands.base, `kept ${member}`);
    mkdirSync(run, { recursive: true });
    writeFileSync(join(run, 'run.json'), '{}');
    await hands.ok('open', member, '--run', run, '--address', `${hands.address}${path}`, '--device', 'computer', '--files', paper());
    await hands.ok('job', member, 'one');
    await hands.ok('press', member, BUTTON);
    await hands.ok('choose', member, 'letter.pdf');
    await hands.ok('close', member);
    const [way] = waysOf(run).ways;
    const walk = async (which, name) => {
      const at = join(hands.base, `${name} ${member}`);
      mkdirSync(at, { recursive: true });
      writeFileSync(join(at, 'run.json'), '{}');
      return walkWay({ way: which, origins: [hands.address], run: at });
    };
    const first = await walk(way, 'first'), second = await walk(learned(way, first), 'second');
    assert.deepEqual([first.stopped, second.stopped], [null, null], path);
  }
});
