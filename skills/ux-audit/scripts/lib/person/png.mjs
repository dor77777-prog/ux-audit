// Just enough of PNG to set pictures of a browser side by side, with nothing but node: 8 bits, RGB or RGBA, not interlaced.
import { deflateSync, inflateSync } from 'node:zlib';

export function decode(file) {
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  const kind = file[25];
  if (file[24] !== 8 || (kind !== 2 && kind !== 6) || file[28] !== 0) throw new Error('this picture is of a kind that cannot be read here');
  const parts = [];
  for (let at = 8; at < file.length; at += 12 + file.readUInt32BE(at)) {
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
  }
  const raw = inflateSync(Buffer.concat(parts));
  const n = kind === 6 ? 4 : 3;
  const stride = width * n;
  const lines = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x += 1) {
      const a = x >= n ? lines[y * stride + x - n] : 0;
      const b = y ? lines[(y - 1) * stride + x] : 0;
      const c = x >= n && y ? lines[(y - 1) * stride + x - n] : 0;
      let add = 0;
      if (filter === 1) add = a;
      else if (filter === 2) add = b;
      else if (filter === 3) add = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      lines[y * stride + x] = (raw[y * (stride + 1) + 1 + x] + add) & 255;
    }
  }
  const data = Buffer.alloc(width * height * 4, 255);
  for (let i = 0; i < width * height; i += 1) lines.copy(data, i * 4, i * n, i * n + n);
  return { width, height, data };
}

const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export const crc = (buffer) => { let c = 0xffffffff; for (const byte of buffer) c = TABLE[(c ^ byte) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(name, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(name, 4, 'latin1');
  data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

export function encode({ width, height, data }) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 8;
  head[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) data.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

/** A picture made smaller, each point the mean of those it stands for. */
function shrink({ width, height, data }, toHeight) {
  if (height <= toHeight) return { width, height, data };
  const by = height / toHeight;
  const w = Math.max(1, Math.round(width / by));
  const out = Buffer.alloc(w * toHeight * 4);
  for (let y = 0; y < toHeight; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const sum = [0, 0, 0, 0];
      let count = 0;
      for (let v = Math.floor(y * by); v < Math.min(height, (y + 1) * by); v += 1) {
        for (let u = Math.floor(x * by); u < Math.min(width, (x + 1) * by); u += 1) {
          for (let k = 0; k < 4; k += 1) sum[k] += data[(v * width + u) * 4 + k];
          count += 1;
        }
      }
      for (let k = 0; k < 4; k += 1) out[(y * w + x) * 4 + k] = sum[k] / count;
    }
  }
  return { width: w, height: toHeight, data: out };
}

const GAP = 12;
/** Pictures in one row, no taller than `height`, with a grey strip between them. */
export function row(pictures, height = 640) {
  const small = pictures.map((p) => shrink(p, height));
  const tall = Math.max(...small.map((p) => p.height));
  const width = small.reduce((sum, p) => sum + p.width + GAP, -GAP);
  const data = Buffer.alloc(width * tall * 4, 128);
  let x = 0;
  for (const p of small) {
    for (let y = 0; y < p.height; y += 1) p.data.copy(data, (y * width + x) * 4, y * p.width * 4, (y + 1) * p.width * 4);
    x += p.width + GAP;
  }
  return { width, height: tall, data };
}
