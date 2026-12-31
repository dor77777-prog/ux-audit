// What the product made as a file is kept in the run: under the name of who made it, with the ending that its first bytes say. It may hold
// details of people, so it goes the way the pictures go.
import { closeSync, constants, copyFileSync, mkdirSync, openSync, readdirSync, readSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const LIMIT = 25 * 1024 * 1024;

const taken = (folder, member, n) => readdirSync(folder).some((f) => f.startsWith(`${member}-${n}.`));
const starts = (bytes, hex) => bytes.subarray(0, hex.length / 2).toString('hex') === hex;
const ending = (name) => /\.([a-z0-9]{1,8})$/i.exec(name)?.[1].toLowerCase() ?? '';

/** What a file is, by its first bytes: {kind, ext}. The name only narrows what the bytes leave open (a zip that is a document, a text that is a list). */
export function kindOf(head, name = '') {
  const is = (kind, ext = kind) => ({ kind, ext }), by = ending(name);
  if (!head.length) return is('empty', 'bin');
  if (head.subarray(0, 1024).includes('%PDF-')) return is('pdf');
  if (starts(head, '89504e470d0a1a0a')) return is('png');
  if (starts(head, 'ffd8ff')) return is('jpg');
  if (starts(head, '47494638')) return is('gif');
  if (starts(head, '52494646') && head.subarray(8, 12).toString('latin1') === 'WEBP') return is('webp');
  if (starts(head, '504b0304') || starts(head, '504b0506')) return is(['docx', 'xlsx', 'pptx', 'odt', 'ods', 'odp', 'epub'].includes(by) ? by : 'zip');
  if (starts(head, 'd0cf11e0a1b11ae1')) return is(['doc', 'xls', 'ppt', 'msg'].includes(by) ? by : 'ole', ['doc', 'xls', 'ppt', 'msg'].includes(by) ? by : 'bin');
  if (starts(head, '1f8b')) return is('gz');
  let text = null;
  // the head may end in the middle of a letter
  if (!head.includes(0)) try { text = new TextDecoder('utf-8', { fatal: true }).decode(head.subarray(0, 4096), { stream: true }); } catch { /* it is no text */ }
  if (text === null) return is('unknown', 'bin');
  const begin = text.replace(/^\uFEFF/, '').trimStart().slice(0, 200);
  if (/^BEGIN:VCALENDAR/i.test(begin)) return is('ics');
  if (/^BEGIN:VCARD/i.test(begin)) return is('vcf');
  if (/^(<!doctype html|<html)/i.test(begin)) return is('html');
  if (/^(<\?xml[^>]*>\s*)?<svg/i.test(begin)) return is('svg');
  if (/^<\?xml/i.test(begin)) return is('xml');
  if (/^[[{]/.test(begin)) return is('json');
  if (by === 'csv' || by === 'tsv') return is(by);
  return is('txt');
}

function headOf(file) {
  const head = Buffer.alloc(8192), handle = openSync(file, 'r');
  try { return head.subarray(0, readSync(handle, head, 0, head.length, 0)); } finally { closeSync(handle); }
}

/** Moves what the browser saved aside into RUN/files and says of each: {name, job, size, kind, file, how, at}. `made`: [{name, how, at, size?, failed?}]. */
export function keepFiles(run, member, job, made) {
  return made.map(({ name, how, at, failed, partial, size: told, head }) => {
    const about = { name: String(name).replace(/[\u0000-\u001f\u007f]+/g, ' ').slice(0, 200), job, how, when: new Date().toISOString(), ...(partial ? { partial: true } : {}) };
    if (failed) return { ...about, failed: true };
    try {
      /* one that was too large to be given over at all */
      if (!at) return { ...about, size: told, kind: kindOf(Buffer.from(head ?? '', 'base64'), name).kind, tooLarge: true };
      const size = statSync(at).size, { kind, ext } = kindOf(headOf(at), name);
      if (size > LIMIT) return { ...about, size, kind, tooLarge: true };
      const folder = join(run, 'files');
      mkdirSync(folder, { recursive: true, mode: 0o700 });
      for (let n = 1; ; n += 1) {
        const file = join(folder, `${member}-${n}.${ext}`);
        /* the number is the member's own, whatever the ending is */
        if (taken(folder, member, n)) continue;
        try { copyFileSync(at, file, constants.COPYFILE_EXCL); } catch (error) { if (error.code === 'EEXIST') continue; throw error; }
        return { ...about, size, kind, file };
      }
    } catch {
      return { ...about, failed: true };
    } finally {
      if (at) rmSync(at, { force: true });
    }
  });
}
