// `paper`: what somebody would bring, made on this computer, marked as a sample, whole or spoiled in ten ways.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { bench } from './audit-bench.mjs';
import { decode } from '../skills/ux-audit/scripts/lib/person/png.mjs';

const listOf = (run) => JSON.parse(readFileSync(path.join(run, 'papers', 'papers.json'), 'utf8'));
const at = (run, file) => path.join(run, 'papers', file);
const head = (file, n = 8) => readFileSync(file).subarray(0, n);
const isPdf = (file) => head(file, 5).toString() === '%PDF-';
const isPng = (file) => head(file).toString('hex') === '89504e470d0a1a0a';
const isJpg = (file) => head(file, 3).toString('hex') === 'ffd8ff';
/* a reader that is not ours, where this computer has one: null where it has none */
const poppler = (program, ...args) => { const said = spawnSync(program, args, { encoding: 'utf8' }); return said.error ? null : { ok: said.status === 0, out: `${said.stdout}${said.stderr}` }; };
/* in the order in which it was drawn, and with no spaces: letters that lie on a slant are read one by one.
   The encoding is named: the reader that comes with git on Windows writes Latin1 by itself, and leaves every Hebrew letter out */
const textOf = (file) => { const said = poppler('pdftotext', '-enc', 'UTF-8', '-raw', file, '-'); return said && { ...said, out: said.out.replace(/\s+/g, '') }; };
/** How light a picture is, on the average. */
const light = (file) => { const { data } = decode(readFileSync(file)); let sum = 0; for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2]; return sum / (data.length / 4) / 3; };
const sizeOf = (file) => { const bytes = readFileSync(file); return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }; };

test('each kind is made, with SAMPLE across it, what was said on it, and a line in papers.json', (t) => {
  const b = bench(t), run = b.start();
  for (const kind of ['card', 'letter', 'bill', 'form', 'photo']) b.tool('paper', kind, '--who', 'Dana <b>Sample</b>', '--says', 'Number: 12-345-67', '--says', 'Mail: dana@example.com', '--as', 'pdf');
  const list = listOf(run);
  assert.deepEqual(list.map((p) => [p.kind, p.file, p.as]), ['card', 'letter', 'bill', 'form', 'photo'].map((k) => [k, `${k}-1.pdf`, 'pdf']));
  assert.ok(list.every((p) => p.who === 'Dana <b>Sample</b>' && p.says.length === 2 && p.should));
  for (const { file } of list) {
    assert.ok(isPdf(at(run, file)));
    const said = textOf(at(run, file));
    if (!said) { t.diagnostic('pdftotext is not here: the words were not looked at'); continue; }
    for (const words of ['SAMPLE', '12-345-67', 'dana@example.com', '<b>Sample</b>']) assert.ok(said.out.includes(words), `${file}: ${words} in ${said.out}`);
  }
});

test('the word across it is in the language of the run', (t) => {
  const b = bench(t);
  const run = b.start('full', '--language', 'he');
  b.tool('paper', 'letter');
  const said = textOf(at(run, 'letter-1.pdf'));
  if (said) assert.ok(said.out.includes('דוגמה') || said.out.includes([...'דוגמה'].reverse().join('')), said.out);
  assert.ok(isPdf(at(run, 'letter-1.pdf')));
});

test('a picture or a PDF, as asked; a card and a photo are pictures when nothing is asked', (t) => {
  const b = bench(t), run = b.start();
  b.tool('paper', 'card');
  b.tool('paper', 'photo');
  b.tool('paper', 'bill', '--as', 'png');
  b.tool('paper', 'bill', '--to', 'my receipt');
  assert.deepEqual(readdirSync(path.join(run, 'papers')).sort(), ['bill-1.png', 'card-1.jpg', 'my receipt.pdf', 'papers.json', 'photo-1.jpg']);
  assert.ok(isJpg(at(run, 'card-1.jpg')) && isPng(at(run, 'bill-1.png')) && isPdf(at(run, 'my receipt.pdf')));
  assert.match(b.refused('paper', 'bill', '--to', '../out'), /name/);
  assert.match(b.refused('paper', 'bill', '--to', 'my receipt'), /is there already/);
  assert.match(b.refused('paper', 'passport'), /card, letter, bill, form, photo/);
});

test('spoiled in ten ways, each told in papers.json with what a product should notice', (t) => {
  const b = bench(t), run = b.start();
  b.tool('paper', 'letter', '--as', 'png', '--to', 'good');
  for (const way of ['crooked', 'blurred', 'dark', 'cut']) b.tool('paper', 'letter', '--as', 'png', '--spoiled', way, '--to', way);
  assert.ok(light(at(run, 'dark.png')) < light(at(run, 'good.png')) / 2);
  assert.ok(sizeOf(at(run, 'cut.png')).width < sizeOf(at(run, 'good.png')).width * 0.75);
  assert.notDeepEqual(readFileSync(at(run, 'crooked.png')), readFileSync(at(run, 'good.png')));
  assert.notDeepEqual(readFileSync(at(run, 'blurred.png')), readFileSync(at(run, 'good.png')));
  b.tool('paper', 'letter', '--spoiled', 'other', '--to', 'other');
  b.tool('paper', 'letter', '--spoiled', 'pages', '--to', 'pages');
  b.tool('paper', 'letter', '--spoiled', 'locked', '--to', 'locked');
  b.tool('paper', 'letter', '--spoiled', 'broken', '--to', 'broken');
  b.tool('paper', 'letter', '--spoiled', 'large', '--to', 'large');
  b.tool('paper', 'letter', '--spoiled', 'empty', '--to', 'empty');
  assert.equal(statSync(at(run, 'empty.pdf')).size, 0);
  assert.ok(statSync(at(run, 'large.pdf')).size > 25 * 1024 * 1024);
  assert.ok(isPdf(at(run, 'broken.pdf')) && !readFileSync(at(run, 'broken.pdf')).includes('%%EOF'));
  const list = Object.fromEntries(listOf(run).map((p) => [p.file.replace(/\..*/, ''), p]));
  assert.equal(list.good.spoiled, undefined);
  for (const way of ['crooked', 'blurred', 'dark', 'cut', 'other', 'pages', 'locked', 'broken', 'large', 'empty']) assert.ok(list[way].spoiled === way && list[way].should, way);
  assert.ok(list.locked.password);
  if (!poppler('pdfinfo', '-v')) return t.diagnostic('pdfinfo is not here: what a reader makes of the files was not looked at');
  assert.match(poppler('pdfinfo', at(run, 'pages.pdf')).out, /Pages:\s+3/);
  assert.match(poppler('pdfinfo', at(run, 'large.pdf')).out, /Pages:\s+1/);
  assert.equal(poppler('pdfinfo', at(run, 'broken.pdf')).ok && /Pages:\s+1/.test(poppler('pdfinfo', at(run, 'broken.pdf')).out) && !!textOf(at(run, 'broken.pdf')).out.includes('SAMPLE'), false);
  /* it asks for its password, and with it the words are there */
  const shut = poppler('pdfinfo', at(run, 'locked.pdf'));
  assert.ok(!shut.ok && /password/i.test(shut.out), shut.out);
  const opened = poppler('pdfinfo', '-upw', list.locked.password, at(run, 'locked.pdf'));
  assert.ok(opened.ok && /Encrypted:\s+yes/.test(opened.out), opened.out);
  const picture = poppler('pdfimages', '-upw', list.locked.password, '-list', at(run, 'locked.pdf'));
  assert.match(picture.out, /jpeg/);
});

test('large and pages of a picture: still a picture, and three of them', (t) => {
  const b = bench(t), run = b.start();
  b.tool('paper', 'bill', '--as', 'png', '--spoiled', 'large', '--to', 'big');
  b.tool('paper', 'bill', '--as', 'jpg', '--spoiled', 'large', '--to', 'big2');
  b.tool('paper', 'bill', '--as', 'jpg', '--spoiled', 'pages', '--to', 'sheet');
  assert.ok(statSync(at(run, 'big.png')).size > 25 * 1024 * 1024 && decode(readFileSync(at(run, 'big.png'))).width > 100);
  assert.ok(statSync(at(run, 'big2.jpg')).size > 25 * 1024 * 1024 && isJpg(at(run, 'big2.jpg')));
  assert.deepEqual(readdirSync(path.join(run, 'papers')).filter((f) => f.startsWith('sheet')), ['sheet-1.jpg', 'sheet-2.jpg', 'sheet-3.jpg']);
  assert.match(b.refused('paper', 'bill', '--as', 'jpg', '--spoiled', 'locked'), /pdf/);
  assert.ok(!existsSync(at(run, 'bill-1.jpg')));
});

test('only invented details stand on a paper, and a name of a file is one that every system takes', (t) => {
  const b = bench(t), run = b.start();
  assert.match(b.refused('paper', 'letter', '--says', `Mail: dana@${'gmail'}.com`), /example\.com/);
  assert.match(b.refused('paper', 'letter', '--says', 'Phone: 052-1234567'), /050-0000/);
  assert.match(b.refused('paper', 'letter', '--who', 'Dana +972 52 123 4567'), /050-0000/);
  for (const name of ['a:b', 'what?', 'a*', 'a|b', '<x>']) assert.match(b.refused('paper', 'letter', '--to', name), /name/);
  assert.ok(!existsSync(path.join(run, 'papers', 'letter-1.pdf')));
});
