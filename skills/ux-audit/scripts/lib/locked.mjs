// A PDF of one picture that asks for a password, by the standard handler of the format (version 2, revision 3, 128 bit). Written by hand: with
// one picture and one line of drawing there are two streams to lock, and no words.
import { createHash, randomBytes } from 'node:crypto';

const PAD = Buffer.from('28bf4e5e4e758a4164004e56fffa01082e2e00b6d0683e802f0ca9fe6453697a', 'hex');
const md5 = (...parts) => createHash('md5').update(Buffer.concat(parts)).digest();
const padded = (word) => Buffer.concat([Buffer.from(word, 'latin1'), PAD]).subarray(0, 32);

/** RC4: the format asks for it, and Node does not give it any more. */
function rc4(key, data) {
  const s = Array.from({ length: 256 }, (_, i) => i), out = Buffer.alloc(data.length);
  for (let i = 0, j = 0; i < 256; i += 1) { j = (j + s[i] + key[i % key.length]) & 255; [s[i], s[j]] = [s[j], s[i]]; }
  for (let n = 0, i = 0, j = 0; n < data.length; n += 1) {
    i = (i + 1) & 255;
    j = (j + s[i]) & 255;
    [s[i], s[j]] = [s[j], s[i]];
    out[n] = data[n] ^ s[(s[i] + s[j]) & 255];
  }
  return out;
}
const turns = (key, data) => Array.from({ length: 20 }, (_, i) => i).reduce((out, i) => rc4(Buffer.from(key.map((b) => b ^ i)), out), data);
const again = (hash) => { let h = hash; for (let i = 0; i < 50; i += 1) h = md5(h); return h; };

/** `jpeg` of `width` by `height` dots, on one page of that shape. */
export function lockedPdf({ jpeg, width, height, password }) {
  const id = randomBytes(16), permissions = Buffer.alloc(4);
  permissions.writeInt32LE(-4);
  const owner = turns(again(md5(padded(`${password} owner`))), padded(password));
  const key = again(md5(padded(password), owner, permissions, id));
  const user = Buffer.concat([turns(key, md5(PAD, id)), PAD.subarray(0, 16)]);
  const lock = (n, data) => rc4(md5(key, Buffer.from([n & 255, (n >> 8) & 255, (n >> 16) & 255, 0, 0])), data);
  const page = { width: 595, height: Math.round((595 * height) / width) };
  const stream = (n, dictionary, data) => { const locked = lock(n, data); return Buffer.concat([Buffer.from(`<<${dictionary}/Length ${locked.length}>>\nstream\n`), locked, Buffer.from('\nendstream')]); };
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${page.width} ${page.height}]/Resources<</XObject<</P 5 0 R>>>>/Contents 4 0 R>>`,
    stream(4, '', Buffer.from(`q ${page.width} 0 0 ${page.height} 0 0 cm /P Do Q`)),
    stream(5, `/Type/XObject/Subtype/Image/Width ${width}/Height ${height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode`, jpeg),
    `<</Filter/Standard/V 2/R 3/Length 128/P -4/O<${owner.toString('hex')}>/U<${user.toString('hex')}>>>`,
  ];
  const parts = [Buffer.from('%PDF-1.6\n%\xe2\xe3\xcf\xd3\n', 'latin1')], offsets = [];
  let at = parts[0].length;
  objects.forEach((body, i) => {
    const whole = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), Buffer.from(body), Buffer.from('\nendobj\n')]);
    offsets.push(at);
    at += whole.length;
    parts.push(whole);
  });
  const rows = offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  parts.push(Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${rows}trailer\n<</Size ${objects.length + 1}/Root 1 0 R/Encrypt 6 0 R/ID[<${id.toString('hex')}><${id.toString('hex')}>]>>\nstartxref\n${at}\n%%EOF\n`));
  return Buffer.concat(parts);
}
