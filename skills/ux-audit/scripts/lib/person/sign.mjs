// The line that a person draws for a signature: made of their name alone, so that the same one signs the same way and two do not.
import { createHash } from 'node:crypto';

/** Numbers from 0 to 1 that the name alone decides. */
function drawn(name) {
  let block = 0, at = 32, bytes;
  return () => {
    if (at >= 32) { bytes = createHash('sha256').update(`${block++} ${name}`).digest(); at = 0; }
    const value = bytes.readUInt16BE(at);
    at += 2;
    return value / 65535;
  };
}

const within = (v) => Math.min(1, Math.max(0, v));

/** Strokes, each a list of [x, y] from 0 to 1 inside the box: the name, with its loops, and a flourish under it. */
export function signatureOf(name) {
  const next = drawn(name), between = (least, most) => least + (most - least) * next();
  const waves = [between(1, 2.4), between(2.6, 4.5), between(4.8, 7)].map((turns, i) => ({ turns, from: between(0, 6.3), high: between(...[[0.14, 0.28], [0.07, 0.17], [0.03, 0.09]][i]) }));
  const loop = { turns: between(2, 6), wide: between(0.02, 0.09) }, lean = between(-0.2, 0.2), middle = between(0.32, 0.55);
  const main = Array.from({ length: 70 }, (_, i) => {
    const t = i / 69;
    const x = 0.04 + 0.9 * t + loop.wide * Math.sin(2 * Math.PI * loop.turns * t);
    const y = middle + lean * (t - 0.5) + waves.reduce((sum, w) => sum + w.high * Math.sin(2 * Math.PI * w.turns * t + w.from), 0);
    return [within(x), within(y)];
  });
  const start = between(0.05, 0.4), end = between(0.6, 0.95), low = between(0.75, 0.95), bend = between(-0.2, 0.2);
  const under = Array.from({ length: 14 }, (_, i) => {
    const t = i / 13;
    return [within(end + (start - end) * t), within(low + bend * Math.sin(Math.PI * t))];
  });
  return [main, under];
}
