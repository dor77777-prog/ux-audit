// `fill-secret --pad`: a code that is pressed on a pad of buttons, and of which nothing is written anywhere.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { decode } from '../skills/ux-audit/scripts/lib/person/png.mjs';
import { kit, page } from './hands-kit.mjs';

/* the long code is made of signs that stand nowhere else, so that any one of them in what is written is a leak */
const RARE = '§¶†‡';
Object.assign(process.env, { UX_PIN: '2580', UX_RARE: RARE, UX_SHORT: '12', UX_ONE: '4', UX_SIX: '135790', UX_OTHER: '1379' });

const got = {};
/* keys that are buttons; `after` runs after each press with what was pressed until now */
const pad = (signs, { after = '', id = 'pad', make = 'button' } = {}) => `<p id="dots"></p><div id="${id}" style="display:grid;grid-template-columns:repeat(3,70px);gap:6px"></div><script>(() => {
  let typed = ''; const box = document.getElementById('${id}');
  const draw = (signs) => box.replaceChildren(...signs.map((s) => { const b = document.createElement('${make}'); b.textContent = s; b.style.cssText = 'min-height:44px;border:1px solid;text-align:center';
    b.addEventListener('click', () => { typed += s; fetch('/typed/' + encodeURIComponent(location.pathname.slice(1)) + '?' + encodeURIComponent(typed)); document.getElementById('dots').textContent = '•'.repeat([...typed].length); ${after} }); return b; }));
  draw(${JSON.stringify(signs)});
})();</script>`;
const DIGITS = [...'1234567890'];
const phone = (keys, inner) => `<div>${keys.map(([d, l]) => `<button style="min-height:44px;min-width:70px" onclick="fetch('/typed/' + location.pathname.slice(1) + '?' + (window.t = (window.t ?? '') + '${d}'))">${inner(d, l)}</button>`).join('')}</div>`;
const SHUFFLE = 'const now = [...box.children].map((c) => c.textContent); now.push(now.shift(), now.shift(), now.shift()); draw(now.reverse());';
const PAGES = {
  '/fixed': () => page(`<h1>Till</h1>${pad(DIGITS)}`),
  '/he': () => page(`<h1>קוד אישי</h1>${pad(DIGITS)}`, 'dir="rtl" lang="he"'),
  '/shuffle': () => page(pad(DIGITS, { after: SHUFFLE })),
  '/divs': () => page(`<style>#pad div{cursor:pointer}</style>${pad(DIGITS, { make: 'div' })}<p>Total 120, table 12</p>`),
  '/named': () => page(`<div>${DIGITS.map((d) => `<button aria-label="${d}" onclick="fetch('/typed/named?' + (window.t = (window.t ?? '') + '${d}'))">●</button>`).join('')}</div>`),
  '/stray': () => page(`<p>How many <button onclick="tell('stray')">4</button></p><section>${pad(DIGITS)}</section>`),
  '/twopads': () => page(`<p>First</p>${pad(DIGITS, { id: 'a' })}<p>Second</p>${pad(DIGITS, { id: 'b' })}`),
  '/prices': () => page(`<p>Total 120</p><p>Item 412</p>${pad(DIGITS)}`),
  '/table': () => page(`<p>Total 120</p><p>Table 12</p>${pad(DIGITS)}`),
  '/nine': () => page(pad(DIGITS.filter((d) => d !== '8'))),
  /* after the second sign the page is another one, with a lone button of the next sign */
  '/gone': () => page(pad(DIGITS, { after: "if (typed.length === 2) document.body.innerHTML = '<p>Page</p><button>8</button>';" })),
  '/auto': () => page(`<h1>Code</h1>${pad(DIGITS, { after: "if (typed.length === 4) fetch('/check/' + typed + '?code=' + typed, { method: 'POST', body: typed }).then((r) => { document.getElementById('dots').textContent = 'Wrong code'; });" })}`),
  '/rare': () => page(pad([...DIGITS, ...RARE], { after: "fetch('/key/' + encodeURIComponent(s)); if (typed.length === 4) { console.error('refused ' + typed); fetch('/check/' + encodeURIComponent(typed) + '?c=' + encodeURIComponent(typed), { method: 'POST', body: typed }); document.getElementById('dots').textContent = 'Code ' + typed; document.getElementById('boxes').innerHTML = [...typed].map((c) => '<span style=\"border:1px solid;padding:4px\">' + c + '</span>').join(''); }" }) + '<div id="boxes"></div>'),
  '/boxes': () => page(pad(DIGITS, { after: "document.getElementById('boxes').innerHTML = [...typed].map((c) => '<span style=\"border:1px solid;padding:4px\">' + c + '</span>').join('');" }) + '<div id="boxes"></div>'),
  '/ask': () => page(pad(DIGITS, { after: "if (typed.length === 4) alert('No such code ' + typed);" })),
  '/early': () => page(pad(DIGITS, { after: "if (typed.length === 2) alert('Stop');" })),
  '/framed': () => page(`<h1>Outer</h1><p>Lines <button onclick="tell('stray')">2</button></p><iframe src="/fixed" style="width:300px;height:420px;border:0"></iframe>`),
  /* the pad of a telephone: letters stand under the digits, in a line of their own or beside them. `N days` is no key of a pad */
  '/letters': () => page(phone([['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['0', '+']], (d, l) => `<b style="display:block">${d}</b><small>${l}</small>`)),
  '/letters-he': () => page(phone([['1', ''], ['2', 'דהו'], ['3', 'אבג'], ['4', 'מנ'], ['5', 'יכל'], ['6', 'זחט'], ['7', 'רשת'], ['8', 'צק'], ['9', 'סעפ'], ['0', '']], (d, l) => `${d} ${l}`), 'dir="rtl" lang="he"'),
  '/days': () => page(phone(DIGITS.map((d) => [d, 'days']), (d, l) => `${d} ${l}`)),
  '/shadow': () => page(`<div id="host"></div><script>{ const root = document.getElementById('host').attachShadow({ mode: 'open' }); let t = '';
    for (const d of '1234567890') { const b = document.createElement('button'); b.textContent = d; b.style.minHeight = '44px'; b.onclick = () => fetch('/typed/shadow?' + (t += d)); root.append(b); } }</script>`),
};

const hands = kit((url, q, r) => {
  if (url.pathname.startsWith('/typed/')) { got[url.pathname.slice(7)] = decodeURIComponent(url.search.slice(1)); return r.end('ok'); }
  if (url.pathname.startsWith('/key/')) return r.end('ok');
  if (url.pathname === '/tell') { got.told = url.search.slice(1); return r.end('ok'); }
  if (url.pathname.startsWith('/check/')) { got.checked = decodeURIComponent(url.pathname.slice(7)); r.writeHead(401); return r.end('no'); }
  const make = PAGES[url.pathname];
  if (!make) { r.writeHead(404); return r.end('no'); }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  r.end(make().replace('<body>', "<body><script>window.tell = (what) => fetch('/tell?' + encodeURIComponent(what))</script>"));
});
before(() => hands.start());
after(() => hands.stop());

async function fill(member, name, extra = []) {
  delete got.told;
  return hands.ok('fill-secret', member, ...(name.startsWith('made:') ? ['--made', name.slice(5)] : ['--from-env', name]), '--pad', ...extra);
}
/** How much of the last picture is covered: the cover of the browser tool is one loud pink. */
function covered(said) {
  const { data } = decode(readFileSync(/^picture: (.*)$/m.exec(said)[1]));
  let n = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i] === 255 && data[i + 1] === 0 && data[i + 2] === 255) n += 1;
  return n;
}
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));

test('a code is pressed sign by sign: on a phone with a finger, on a computer with a mouse, in English and in Hebrew', async () => {
  for (const [member, path, device] of [['dana', 'fixed', 'phone'], ['noa', 'he', 'computer']]) {
    await hands.enter(member, `/${path}`, device);
    const said = await fill(member, 'UX_PIN');
    assert.match(said, /^written on the pad, 4 signs$/m);
    assert.match(said, /^picture: /m);
    assert.equal(got[path], '2580');
    assert.ok(!said.includes('2580'));
  }
  const entry = hands.record('noa').jobs[0].entries.at(-1);
  assert.deepEqual([entry.act, entry.from, entry.pad, entry.point], ['fill-secret', 'UX_PIN', true, undefined]);
});

test('a pad that changes its order after each press, one in a shadow tree, one inside a frame, one of boxes that only show the hand, and keys that are named for a machine alone', async () => {
  for (const [path, key] of [['shuffle', 'shuffle'], ['shadow', 'shadow'], ['framed', 'fixed'], ['divs', 'divs'], ['named', 'named']]) {
    await hands.enter('omer', `/${path}`);
    delete got[key];
    assert.match(await fill('omer', 'UX_PIN'), /^written on the pad, 4 signs$/m, path);
    assert.equal(got[key], '2580', path);
    if (path === 'framed') assert.equal(got.told, undefined, 'the button outside the frame was pressed');
  }
});

test('a sign that stands also on a button outside the pad is pressed in the pad; two pads cannot be told apart, and nothing is pressed', async () => {
  await hands.enter('lior', '/stray');
  assert.match(await fill('lior', 'UX_ONE'), /^written on the pad, 1 signs$/m);
  assert.equal(got.stray, '4');
  assert.equal(got.told, undefined);
  await hands.enter('lior', '/twopads');
  const said = await fill('lior', 'UX_PIN');
  assert.match(said, /^the pad: the same sign stands on more than one button$/m);
  assert.equal(got.twopads, undefined);
  assert.ok(!said.includes('2580'));
});

test('a sign on no button stops the pad and says how far it came, also where a lone button of that sign stands on a page that is no pad', async () => {
  await hands.enter('gil', '/nine');
  assert.match(await fill('gil', 'UX_PIN'), /^written on the pad, 2 of 4 signs: the next sign stands on no button$/m);
  assert.equal(got.nine, '25');
  await hands.enter('gil', '/gone');
  assert.match(await fill('gil', 'UX_PIN'), /^written on the pad, 2 of 4 signs: the next sign stands on no button$/m);
  assert.equal(got.told, undefined);
});

test('a pad that sends by itself after the fourth sign and refuses: the refusal is told as after any act, and the code is in no address that is written down', async () => {
  await hands.enter('tal', '/auto');
  const said = await fill('tal', 'UX_PIN');
  assert.equal(got.checked, '2580');
  const written = `${said}\n${(await hands.ok('record', 'tal'))}\n${(await hands.ok('record', 'tal', '--json'))}`;
  assert.match(written, /401 POST \S+\/check\/\[hidden\]/);
  assert.ok(!written.includes('2580'));
});

test('what is written of the addresses is the same whatever the code: a sign that is starred, and one that is not, would say which signs it holds', async () => {
  const lines = [];
  for (const name of ['UX_PIN', 'UX_OTHER']) {
    await hands.enter('ben', '/auto');
    await fill('ben', name);
    lines.push(hands.record('ben').jobs.at(-1).entries.at(-1).said.find((line) => line.startsWith('401 ')));
  }
  assert.equal(lines[0], lines[1]);
});

test('nothing that is written holds one sign of the code: not what is printed, not the record, not the run, not the addresses of each press', async () => {
  await hands.enter('adi', '/rare');
  const said = await fill('adi', 'UX_RARE');
  assert.equal(got.rare, RARE);
  const written = [said, await hands.ok('record', 'adi'), await hands.ok('record', 'adi', '--json'), await hands.ok('look', 'adi'), ...files(hands.run).filter((f) => !f.endsWith('.png'))
    .map((f) => readFileSync(f, 'utf8')), ...files(join(hands.base, 'home')).filter((f) => /\.(json|jsonl|js)$/.test(f) && !/[\\/]work[\\/][^\\/]+[\\/](Default|profile)/.test(f)).map((f) => readFileSync(f, 'utf8'))].join('\n');
  for (const sign of RARE) assert.ok(!written.includes(sign) && !written.includes(encodeURIComponent(sign)), `a sign of the code is written: ${written.split('\n').find((l) => l.includes(sign) || l.includes(encodeURIComponent(sign)))}`);
  assert.ok(covered(said) > 500, 'the code that the page shows is not covered');
  /* the pad was used, and that is all that is told of it */
  const pads = Object.values(JSON.parse(readFileSync(join(hands.run, 'acts', 'adi.json'), 'utf8')).screens['/rare'].controls).filter((c) => c.kind === 'act');
  assert.deepEqual(pads.map((c) => [c.words, c.used]), [['*', { mouse: 1 }]]);
});

test('a code that the page shows one box to a sign is covered in the picture', async () => {
  await hands.enter('adi', '/boxes');
  assert.ok(covered(await fill('adi', 'UX_SIX')) > 500);
});

test('a short code covers no page: "12" does not cover 120, and a code of one sign covers no key', async () => {
  for (const name of ['UX_SHORT', 'UX_ONE']) {
    await hands.enter('rom', '/prices');
    assert.equal(covered(await fill('rom', name)), 0, name);
  }
  /* where it stands as a word of its own it is covered, with the line that holds it and no more */
  await hands.enter('rom', '/table');
  const some = covered(await fill('rom', 'UX_SHORT'));
  assert.ok(some > 500 && some < 100_000, String(some));
});

test('a code that was made up for a person of the check is pressed by --made', async () => {
  await hands.enter('rom', '/shuffle');
  delete got.shuffle;
  /* such a password has letters that no key holds: what matters is that it is taken and pressed as far as it goes */
  assert.match(await fill('rom', 'made:owner'), /^written on the pad, \d+ of \d+ signs: the next sign stands on no button$/m);
});

test('a window of the system: after the last sign it is told without the code, and in the middle nothing more is pressed', async () => {
  await hands.enter('shir', '/ask');
  const said = await fill('shir', 'UX_PIN');
  assert.match(said, /a window of the system asks \(alert\): "No such code \[hidden\]"/);
  const after = await hands.ok('answer', 'shir', 'ok');
  assert.match(after, /^written on the pad, 4 signs$/m);
  assert.ok(![said, after, await hands.ok('record', 'shir')].join('\n').includes('2580'));
  await hands.enter('shir', '/early');
  await fill('shir', 'UX_PIN');
  assert.match(await hands.ok('answer', 'shir', 'ok'), /^written on the pad, 2 of 4 signs: a window of the system opened$/m);
  assert.equal(got.early, '25');
});

test('whoever uses the keyboard alone presses no pad', async () => {
  await hands.enter('uri', '/fixed', 'computer', '--hands', 'keyboard');
  const said = await hands.person('fill-secret', 'uri', '--from-env', 'UX_PIN', '--pad');
  assert.equal(said.code, 1);
  assert.match(said.out, /keyboard alone/);
});

/* last: from here the address of the run is one where real people work, and what sends is held and written down by its address */
test('in a real place the hold judges the request of a pad, and what it writes of it holds no sign of the code', async () => {
  writeFileSync(join(hands.run, 'run.json'), JSON.stringify({ places: { [hands.address]: { is: 'real' } } }));
  for (const [member, path, name, secret] of [['ella', '/auto', 'UX_PIN', '2580'], ['yam', '/rare', 'UX_RARE', RARE]]) {
    delete got.checked;
    await hands.enter(member, path);
    const said = await fill(member, name);
    assert.equal(got.checked, undefined, 'it went out');
    const written = `${said}\n${await hands.ok('record', member)}\n${await hands.ok('record', member, '--json')}`;
    assert.match(written, /held: POST \/check\//);
    for (const form of path === '/rare' ? [...secret].flatMap((c) => [c, encodeURIComponent(c)]) : [secret]) assert.ok(!written.includes(form), written.split('\n').find((l) => l.includes(form)));
  }
});

test('the pad of a telephone has letters under its digits: the digit is the key, and "2 days" is none', async () => {
  for (const path of ['letters', 'letters-he']) {
    await hands.enter('rina', `/${path}`, 'phone');
    assert.match(await fill('rina', 'UX_PIN'), /^written on the pad, 4 signs$/m, path);
    assert.equal(got[path], '2580', path);
    await hands.ok('close', 'rina');
  }
  await hands.enter('rina', '/days', 'phone');
  assert.match(await fill('rina', 'UX_PIN'), /0 of 4 signs: the next sign stands on no button/);
  assert.equal(got.days, undefined);
});
