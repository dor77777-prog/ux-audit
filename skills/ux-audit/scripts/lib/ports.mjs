// Free ports for the copies of a product. A number that one way calls free may have somebody else's server on the other:
// "localhost" goes to 127.0.0.1 or to ::1, and whoever sends there reaches a product that is not theirs.
import net from 'node:net';

/** Nobody answers there, and it can be taken. To take it is not enough to know: on a Mac it is given beside somebody who holds one way alone. */
export async function isFree(port) {
  for (const host of ['127.0.0.1', '::1']) if (await answers(port, host)) return false;
  return canTake(port);
}
const answers = (port, host) => new Promise((done) => {
  const socket = net.connect({ port, host });
  const end = (said) => { socket.destroy(); done(said); };
  socket.setTimeout(1000, () => end(true)); // whoever keeps silent is somebody
  socket.once('connect', () => end(true)).once('error', () => end(false));
});
const canTake = (port) => new Promise((done) => {
  const server = net.createServer();
  server.once('error', () => done(false)).listen(port, () => server.close(() => done(true)));
});

/** By chance, so that two runs that ask at the same moment do not get the same ones. Below what the systems give by themselves. */
export async function freePorts(many) {
  const found = new Set();
  for (let tries = 0; found.size < many && tries < 2000; tries += 1) {
    const port = 21000 + Math.floor(Math.random() * 11000);
    if (!found.has(port) && await isFree(port)) found.add(port);
  }
  return [...found].sort((a, b) => a - b);
}
