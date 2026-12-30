// The pictures of a run: how large they are, and a lighter copy when this computer has a program for it.
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { run, where } from './programs.mjs';

/** {kind, width, height} of a PNG, a JPEG or a WebP, read from its first bytes; null when it is none of them. */
export function sizeOf(bytes) {
  try {
    if (bytes.readUInt32BE(0) === 0x89504e47 && bytes.toString('latin1', 12, 16) === 'IHDR') return sized('png', bytes.readUInt32BE(16), bytes.readUInt32BE(20));
    if (bytes.readUInt16BE(0) === 0xffd8) {
      for (let at = 2; at < bytes.length - 9;) {
        if (bytes[at] !== 0xff) return null;
        const mark = bytes[at + 1];
        if (mark === 0xff) { at += 1; continue; }
        if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark)) return sized('jpeg', bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5));
        at += 2 + bytes.readUInt16BE(at + 2);
      }
      return null;
    }
    if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') {
      const form = bytes.toString('latin1', 12, 16);
      if (form === 'VP8X') return sized('webp', bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1);
      if (form === 'VP8 ') return sized('webp', bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff);
      if (form === 'VP8L') {
        const bits = bytes.readUInt32LE(21);
        return sized('webp', (bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1);
      }
    }
  } catch { /* shorter than a picture */ }
  return null;
}

const sized = (kind, width, height) => (width && height ? { kind, width, height } : null);

const HEAVY = 150_000;

/** Programs that make a picture lighter. The first that is on this computer is used; without one the picture goes in as it is. */
const windows = process.platform === 'win32';
export const LIGHTERS = [
  ['sips', (from, to) => ['-s', 'format', 'jpeg', '-s', 'formatOptions', '72', from, '--out', to]],
  ['magick', (from, to) => [from, '-background', 'white', '-flatten', '-quality', '72', to]],
  // the older name of the same program, as Ubuntu has it. On Windows another program is called so
  ...(windows ? [] : [['convert', (from, to) => [from, '-background', 'white', '-flatten', '-quality', '72', to]]]),
  ['gm', (from, to) => ['convert', from, '-quality', '72', to]],
  ['ffmpeg', (from, to) => ['-v', 'error', '-y', '-i', from, '-q:v', '5', to]],
];

export const lighter = () => LIGHTERS.map(([name, words]) => ({ name, file: where(name), words })).find((p) => p.file) ?? null;

/** The picture as the report holds it: {kind, width, height, data}. The file itself stays as it was. */
export function forReport(file) {
  const bytes = readFileSync(file);
  const own = { ...sizeOf(bytes), bytes };
  const best = statSync(file).size > HEAVY ? lightened(file) ?? own : own;
  return { kind: best.kind, width: best.width, height: best.height, data: `data:image/${best.kind};base64,${best.bytes.toString('base64')}` };
}

function lightened(file) {
  const program = lighter();
  if (!program) return null;
  const box = mkdtempSync(path.join(tmpdir(), 'ux-audit-'));
  try {
    const to = path.join(box, 'small.jpg');
    if (!run(program.file, program.words(file, to)).ok) return null;
    const bytes = readFileSync(to), size = sizeOf(bytes);
    return size && bytes.length < statSync(file).size ? { ...size, bytes } : null;
  } catch {
    return null;
  } finally {
    rmSync(box, { recursive: true, force: true });
  }
}
