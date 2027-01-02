// One browser of somebody of the check in a business that was given, with no browser: requests, answers, cookies, headers and the address of the page go by hand, in the order that a test wants.
import { judge } from '../skills/ux-audit/scripts/lib/person/real.mjs';
import { insideOf } from '../skills/ux-audit/scripts/lib/person/inside.mjs';

/* as `setup` gets them: texts, with nothing around them */
const alone = (f) => Function(`return (${f})`)();
export const APP = 'https://app.example', OURS = 'Test workshop 7', REAL = 'North workshop', OLD = '7b3e9c1a-4f2d-4a8b-9c3e-1d2f3a4b5c6d', MADE = '8c3e9c1a-4f2d-4a8b-9c3e-1d2f3a4b5c6e';
export const LIST = { items: [{ orderId: OLD, title: 'Suit', customerName: 'Dalia Mor', state: 'open' }, { orderId: MADE, title: 'Wedding dress', customerName: 'Tamar Trial', state: 'open' }] };
export const ME = { workerId: 50, name: 'Noa Bar', shop: { shopId: 5, name: OURS } }, THEM = { workerId: 50, name: 'Noa Bar', shop: { shopId: 3, name: REAL } };

/** One browser of somebody whom the lead gave. `asks` sends a request, and gives back what was said of it and what lets its answer come. `goes(path)` changes the address in the same page, `opens(path)` asks for a new one. */
export function browser({ typed = ['Tamar Trial', 'Wedding dress'], more = {} } = {}) {
  const place = { level: 'space', ours: [], space: { home: APP, name: OURS, by: [], allow: [], given: { contacts: ['050-1111321'], names: [] }, ...more } }, ux = { places: { [APP]: place }, reading: new Set() };
  const at = { path: '/', window: {}, head: '', cookies: {}, headers: {} }, frame = { url: () => `${APP}${at.path}`, parentFrame: () => null, evaluate: async (fn) => { if (fn.name === 'heads') return `<html><body>${at.head}</body></html>`; if (fn.name === 'whereIs') return { spot: null, text: null }; try { return Function('window', 'document', 'performance', `return (${fn})()`)(at.window, { querySelectorAll: () => [] }, { getEntriesByType: () => [{ name: `${APP}${at.opened ?? at.path}`, responseStart: 0 }], timeOrigin: at.born ?? 0 }); } catch { return ''; } } };
  const context = { cookies: async () => Object.entries(at.cookies).map(([name, value]) => ({ name, value })), pages: () => [{ frames: () => [frame], mainFrame: () => frame }] }, hold = alone(insideOf)(context, ux, { judge: alone(judge), readHeads: function heads() {} });
  hold.take(ux.places, typed.map((t) => [APP, 'text', t.toLowerCase()]));
  const asks = async (line, body, { page = false } = {}) => {
    const i = line.indexOf(' '), method = line.slice(0, i), url = `${APP}${line.slice(i + 1)}`, request = { url: () => url, method: () => method, frame: () => frame, redirectedFrom: () => null, resourceType: () => (page ? 'document' : 'fetch'), isNavigationRequest: () => page };
    const said = await hold.judged({ method, url, type: body ? 'application/json' : '', body: body ? JSON.stringify(body) : '' }, { request, headers: { ...at.headers }, page }, place);
    const comes = async (answer = { ok: true }, status = 200) => { hold.answered({ request: () => request, status: () => status, headers: () => ({ 'content-type': page ? 'text/html' : 'application/json' }), text: async () => (page ? answer : JSON.stringify(answer)) }); await Promise.all(ux.reading); };
    return { said: `${said.go ? 'goes' : 'held'} ${said.kind}`, comes };
  };
  const gets = async (line, answer, body) => { const r = await asks(line, body); await r.comes(answer); return r.said; };
  const signs = async (answer = { ok: true }) => { await gets('POST /api/auth/send-code', { ok: true }, { phone: '050-1111321' }); return gets('POST /api/auth/verify', answer, { code: '123456' }); };
  const opens = async (path, head = '') => { const r = await asks(`GET ${path}`, null, { page: true }); Object.assign(at, { path, opened: path, window: {}, head, born: Date.now() }); await r.comes(`<html><body>${head}</body></html>`); };
  const save = async (id) => (await asks('POST /api/save_line', { orderId: id, text: 'Lining' })).said;
  return { at, asks, gets, signs, opens, save, goes: (path) => { at.path = path; }, says: (more) => { Object.assign(place.space, more); hold.take(ux.places); }, takes: (rows) => hold.take(ux.places, rows), rows: () => hold.drain().inside.rows.filter(Array.isArray), leaks: () => hold.drain().inside.rows.filter((r) => Array.isArray(r) && r[1] === 'leak').map((r) => r[2]), looks: () => hold.look(frame), isIn: () => hold.drain().isIn.length > 0 };
}

