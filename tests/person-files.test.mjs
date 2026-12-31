// What a file is, by its first bytes, and what is kept of it.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { keepFiles, kindOf, LIMIT } from '../skills/ux-audit/scripts/lib/person/files.mjs';

test('the kind is told by the first bytes, and the name only narrows what they leave open', () => {
  const zip = Buffer.from('PK\x03\x04 and more', 'latin1');
  for (const [bytes, name, kind] of [
    [Buffer.from('%PDF-1.7\n'), 'a.png', 'pdf'], [Buffer.from('89504e470d0a1a0a', 'hex'), 'a.pdf', 'png'], [Buffer.from('ffd8ffe0', 'hex'), 'a', 'jpg'], [Buffer.from('GIF89a'), 'a', 'gif'],
    [zip, 'b.docx', 'docx'], [zip, 'b.xlsx', 'xlsx'], [zip, 'b.pdf', 'zip'], [Buffer.from('d0cf11e0a1b11ae1', 'hex'), 'c.xls', 'xls'],
    [Buffer.from('a,b\n1,2\n'), 'list.csv', 'csv'], [Buffer.from('BEGIN:VCALENDAR\n'), 'x', 'ics'], [Buffer.from('<!DOCTYPE html><p>'), 'x.pdf', 'html'], [Buffer.from('{"a":1}'), 'x', 'json'], [Buffer.from('שלום\n'), 'x', 'txt'],
    [Buffer.from([0, 1, 2, 3]), 'x.pdf', 'unknown'], [Buffer.alloc(0), 'x.pdf', 'empty'],
  ]) assert.equal(kindOf(bytes, name).kind, kind, `${name}: ${bytes.toString('hex').slice(0, 16)}`);
});

test('a file goes into the run under the name of who made it, the ending by what it is; past 25 MB only its size is kept', (t) => {
  const base = mkdtempSync(path.join(tmpdir(), 'ux files קבצים ')), run = path.join(base, 'run'), stash = path.join(base, 'stash');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(stash);
  const given = (name, bytes) => { const at = path.join(stash, `${readdirSync(stash).length}`); writeFileSync(at, bytes); return { name, how: 'download', at }; };
  const [one, two, large, failed] = keepFiles(run, 'dana', 'pay', [given('../../evil חשבונית.pdf', '%PDF-1.4 x'), given('scan.pdf', Buffer.from('ffd8ffe000', 'hex')), given('huge.pdf', Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(LIMIT)])), { name: 'gone.pdf', how: 'download', failed: true }]);
  assert.deepEqual([one.kind, one.name, one.job, path.basename(one.file)], ['pdf', '../../evil חשבונית.pdf', 'pay', 'dana-1.pdf']);
  assert.equal(path.dirname(one.file), path.join(run, 'files'));
  assert.equal(readFileSync(one.file, 'utf8'), '%PDF-1.4 x');
  assert.equal(path.basename(two.file), 'dana-2.jpg');
  assert.deepEqual([large.tooLarge, large.size, large.file, large.kind], [true, LIMIT + 5, undefined, 'pdf']);
  assert.equal(failed.failed, true);
  assert.deepEqual(readdirSync(path.join(run, 'files')).sort(), ['dana-1.pdf', 'dana-2.jpg']);
  assert.deepEqual(readdirSync(stash), [], 'nothing stays behind');
  assert.ok(!existsSync(path.join(base, 'evil חשבונית.pdf')));
});
