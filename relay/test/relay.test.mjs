import test from 'node:test';
import assert from 'node:assert/strict';
import { Miniflare, Response, convertV4MiniflareOptions } from 'miniflare';

const ORIGIN = 'https://salarcyber.github.io', PW = 'correct horse battery', KEY = 'FAKEKEY1234567890';
let seen = [], reply = () => Response.json({ ok: 1 });
const make = (pw = PW) => new Miniflare(convertV4MiniflareOptions({
  modules: true, modulesRoot: new URL('..', import.meta.url).pathname,
  scriptPath: new URL('../src/index.js', import.meta.url).pathname, compatibilityDate: '2026-12-01',
  bindings: { OWNER_PASSWORD: pw, APP_ORIGIN: ORIGIN },
  durableObjects: { VAULT: { className: 'Vault', useSQLite: true } },
  outboundService: r => { seen.push(r.clone()); return reply(r); },
}));
const mf = make();
test.after(() => mf.dispose());
const call = (path, o = {}, m = mf) => m.dispatchFetch('https://relay.test' + path, { ...o, headers: { origin: ORIGIN, 'cf-connecting-ip': '9.9.9.9', ...o.headers } });
const own = (body, pw = PW, ip = '1.1.1.1', m = mf) => call('/owner', { method: 'POST', body: JSON.stringify(body), headers: { authorization: 'Bearer ' + encodeURIComponent(pw), 'cf-connecting-ip': ip } }, m);
const ROUTE = '/tt/routing/1/calculateRoute/39,-77:39.1,-77/json';
let code;

test('owner saves a key and gets a link code, never the key', async () => {
  const r = await own({ tomtom: KEY }), t = await r.text();
  assert.equal(r.status, 200); assert.ok(!t.includes(KEY));
  code = JSON.parse(t).code; assert.equal(code.length, 24);
  assert.equal((await (await own({})).json()).code, code, 'signing in again keeps the link');
});
test('tester gets a route; the key goes only to TomTom', async () => {
  seen = [];
  const r = await call(ROUTE + `?key=shared&traffic=true&t=${code}`);
  assert.equal(r.status, 200); assert.ok(!(await r.text()).includes(KEY));
  const u = new URL(seen[0].url);
  assert.equal(u.host, 'api.tomtom.com'); assert.equal(u.searchParams.get('key'), KEY);
  assert.equal(u.searchParams.get('t'), null); assert.equal(u.searchParams.get('traffic'), 'true');
  const h = await (await call('/hello?t=' + code)).json();
  assert.deepEqual(h, { tomtom: true, mapbox: false });
});
test('newer routing service gets body and headers', async () => {
  seen = [];
  const r = await call('/tt/maps/orbis/routing/routes/calculate?t=' + code, { method: 'POST', body: '{"a":1}', headers: { attributes: 'routes', 'tomtom-api-version': '3', 'content-type': 'application/json' } });
  assert.equal(r.status, 200);
  assert.equal(seen[0].headers.get('tomtom-api-key'), KEY); assert.equal(seen[0].headers.get('attributes'), 'routes');
  assert.equal(await seen[0].text(), '{"a":1}');
});
test('strangers are refused before TomTom is called', async () => {
  seen = [];
  for (const c of ['', 'wrong']) { assert.equal((await call(ROUTE + '?t=' + c)).status, 401); assert.equal((await call('/hello?t=' + c)).status, 401); }
  assert.equal((await call(ROUTE + '?t=' + code, { headers: { origin: 'https://evil.example' } })).status, 403);
  assert.equal(seen.length, 0);
});
test('only the services the app uses are reachable', async () => {
  seen = [];
  for (const p of ['/search/2/batch.json', '/search/2/batch/sync.json', '/routing/1/matrix/json', '/search/2/search/..%2f..%2fx', '/search/2/search/%2e%2e/%2e%2e/%2e%2e/map/1/x', '/map/1/tile/basic/main/1/1/1.png', '//evil.example/x'])
    assert.equal((await call('/tt' + p + '?t=' + code)).status, 404, p);
  assert.equal(seen.length, 0);
  for (const p of ['/search/2/search/gas%20matrix.json', '/search/2/nearbySearch/.json', '/maps/orbis/places/search/7%2F11.json', '/maps/orbis/traffic/flow/raster/tile/14/1/2', '/traffic/map/4/tile/flow/relative0/14/1/2.png'])
    assert.equal((await call('/tt' + p + '?t=' + code)).status, 200, p);
});
test('an error message never leaks the key', async () => {
  reply = () => new Response('bad key ' + KEY, { status: 403 });
  const r = await call(ROUTE + '?t=' + code), t = await r.text();
  reply = () => Response.json({ ok: 1 });
  assert.equal(r.status, 403); assert.ok(!t.includes(KEY));
});
test('one phone runs out alone; others keep working', async () => {
  const s = '/tt/search/2/search/x.json?t=' + code; let last;
  for (let i = 0; i < 61; i++) last = await call(s, { headers: { 'cf-connecting-ip': '5.5.5.5' } });
  assert.equal(last.status, 429); assert.deepEqual(await last.json(), { error: 'limit' });
  assert.equal((await call(s, { headers: { 'cf-connecting-ip': '6.6.6.6' } })).status, 200);
  for (let i = 0; i < 160; i++) last = await call(s, { headers: { 'cf-connecting-ip': '7.7.' + (i >> 5) + '.1' } });
  assert.equal(last.status, 429, 'everyone together has a daily cap');
});
test('Mapbox token is shared only when locked to the app address', async () => {
  const mb = 'pk.abcdefghijklmnop.qrst';
  const why = async () => { const r = await own({ mapbox: mb }); return [r.status, (await r.json()).error]; };
  reply = () => new Response('img'); assert.deepEqual(await why(), [409, 'unlocked']);
  reply = () => new Response('', { status: 401 }); assert.deepEqual(await why(), [409, 'mapbox']);
  reply = () => new Response('', { status: 403 }); assert.deepEqual(await why(), [409, 'mapbox'], 'refused everywhere is not the same as locked');
  assert.equal((await (await call('/hello?t=' + code)).json()).mapbox, false);
  reply = r => new Response('', { status: r.headers.get('referer') === ORIGIN + '/' ? 200 : 403 }); assert.deepEqual(await why(), [200, undefined]);
  assert.equal((await own({ mapbox: 'sk.abcdefghijklmnop.q' })).status, 400);
  reply = () => Response.json({ ok: 1 });
  assert.equal((await (await call('/hello?t=' + code)).json()).mapbox, true);
  const pack = (t, ip) => call('/photos?t=' + t, { method: 'POST', headers: { 'cf-connecting-ip': ip } });
  assert.deepEqual(await (await pack(code, '3.3.3.3')).json(), { token: mb, tiles: 100 });
  assert.equal((await pack('wrong', '3.3.3.3')).status, 401);
  for (let i = 0; i < 9; i++) await pack(code, '3.3.3.3');
  assert.equal((await pack(code, '3.3.3.3')).status, 429, 'one phone cannot use up the photos');
  assert.equal((await pack(code, '3.3.3.4')).status, 200);
});
test('a new link switches the old one off', async () => {
  const n = (await (await own({ newLink: true })).json()).code;
  assert.notEqual(n, code); assert.equal((await call('/hello?t=' + code)).status, 401); assert.equal((await call('/hello?t=' + n)).status, 200); code = n;
});
test('removing the key stops sharing it', async () => {
  await own({ tomtom: '' }); assert.equal((await call(ROUTE + '?t=' + code)).status, 503);
});
test('wrong passwords lock that network out', async () => {
  for (let i = 0; i < 20; i++) assert.equal((await own({}, 'nope', '8.8.8.8')).status, 401);
  assert.equal((await own({}, PW, '8.8.8.8')).status, 429); assert.equal((await own({})).status, 200);
});
test('an empty or short password never works', async () => {
  for (const pw of ['', 'short']) { const m = make(pw); assert.equal((await own({}, pw, '1.1.1.1', m)).status, 503); await m.dispose(); }
});
