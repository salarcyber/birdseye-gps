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
  assert.deepEqual(h, { tomtom: true, mapbox: false, google: false });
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

/* ---- shared cop spots ---- */
const post = (path, body, ip) => call(path, { method: 'POST', body: JSON.stringify(body), headers: { 'cf-connecting-ip': ip } });
const list = async (x = -77.5, y = 39) => (await (await call(`/cops?at=${x},${y}`)).json()).cops;
const spot = (id, p = [-77.5, 39]) => ({ id, pass: 'secret-' + id, p, h: 361 });
test('a cop marked on one phone shows on others nearby, with nothing about who sent it', async () => {
  assert.deepEqual(await (await post('/cops', spot('spot-one'), '2.0.0.1')).json(), { id: 'spot-one' });
  const [c] = await list(); assert.deepEqual(Object.keys(c).sort(), ['ago', 'h', 'id', 'p']); assert.equal(c.h, 1); assert.ok(c.ago < 5);
  assert.equal((await list(-77.7, 39.1)).length, 1); assert.equal((await list(-80, 39)).length, 0);
});
test('sending it twice, or two drivers at one police car, makes one spot', async () => {
  await post('/cops', spot('spot-one'), '2.0.0.1');
  assert.deepEqual(await (await post('/cops', spot('spot-two', [-77.5005, 39.0003]), '2.0.0.2')).json(), { id: 'spot-one' });
  assert.equal((await list()).length, 1);
});
test('one No shortens it, Yes restores it, two Nos remove it', async () => {
  const no = ip => post('/cops/vote', { id: 'spot-one', yes: false }, ip);
  await no('2.0.0.3'); assert.ok((await list())[0].ago >= 44 * 60);
  await no('2.0.0.3'); assert.equal((await list()).length, 1, 'the same phone twice counts once');
  await post('/cops/vote', { id: 'spot-one', yes: true }, '2.0.0.4'); assert.ok((await list())[0].ago < 5);
  await no('2.0.0.3'); assert.deepEqual(await (await no('2.0.0.5')).json(), { gone: true }); assert.equal((await list()).length, 0);
});
test('the phone that added it can take it back alone', async () => {
  await post('/cops', spot('spot-mine'), '2.0.0.1');
  await post('/cops/vote', { id: 'spot-mine', yes: false, pass: 'secret-guess' }, '2.0.0.9'); assert.equal((await list()).length, 1);
  await post('/cops/vote', { id: 'spot-mine', yes: false, pass: 'secret-spot-mine' }, '2.0.0.9'); assert.equal((await list()).length, 0);
});
test('spots run out after an hour', async () => {
  const ns = await mf.getDurableObjectNamespace('VAULT'), o = ns.get(ns.idFromName('cops')), t = Date.now();
  await o.copAdd({ id: 'spot-old', pass: 'x', p: [-70, 40], h: 0 }, 'p', t - 61 * 6e4); await o.copAdd({ id: 'spot-ok', pass: 'x', p: [-70, 40.1], h: 0 }, 'p', t - 59 * 6e4);
  assert.deepEqual((await list(-70, 40)).map(c => c.id), ['spot-ok']);
});
test('bad spots and floods are refused', async () => {
  for (const b of [null, {}, { id: 'x' }, { ...spot('spot-bad'), p: [500, 1] }, { ...spot('spot-bad'), p: ['a', 1] }, { ...spot('spot-bad'), pass: '' }, { ...spot("a';DROP") }]) assert.equal((await post('/cops', b, '2.0.0.1')).status, 400);
  assert.equal((await call('/cops?at=')).status, 400); assert.equal((await call('/cops?at=1,2', { headers: { origin: 'https://evil.example' } })).status, 403);
  let last; for (let i = 0; i < 61; i++) last = await post('/cops', spot('flood-' + i + '-x', [10 + i / 50, 10]), '4.4.4.4');
  assert.equal(last.status, 429); assert.equal((await post('/cops', spot('spot-fine', [20, 20]), '4.4.4.5')).status, 200);
});

/* ---- live traffic cameras ---- */
const feature = (id, x, y, o = {}) => ({ geometry: { type: 'Point', coordinates: [x, y] }, properties: { id, active: true, problem_stream: false, description: 'Cam ' + id, image_url: `https://snapshot.vdotcameras.com/thumbs/${id}.flv.png`, https_url: `https://media-sfs1.vdotcameras.com/rtplive/${id}/playlist.m3u8`, ...o } });
const cams = (t = code, box = '-77.7,38.8,-77.3,39.2') => call(`/cams?t=${t}&box=${box}`);
test('cameras: list is trimmed to the area, bad ones are dropped, and it is fetched once', async () => {
  await own({}); seen = [];
  reply = () => Response.json({ features: [feature('1', -77.54084, 38.97621), feature('2', -77.43, 38.99, { problem_stream: true }), feature('3', -77.43, 38.99, { active: false }), feature('4', -76.3, 36.9),
    feature('5', -77.5, 39, { image_url: 'https://evil.example/a.png', https_url: 'javascript:alert(1)' }), feature('1c42d1ff118b421d9ae22f93', -77.5, 38.99, { https_url: '' }), feature('1', -77.5, 39), { nothing: 1 }] });
  const r = await cams(); assert.equal(r.status, 200);
  const { cams: L } = await r.json(); assert.deepEqual(L.map(c => c.id), ['1c42d1ff118b421d9ae22f93', '1']); assert.deepEqual(Object.keys(L[1]), ['id', 'p', 'name', 'still', 'video']); assert.equal(L[0].video, '');
  await cams(); assert.equal(seen.length, 1); assert.equal(new URL(seen[0].url).host, '511.vdot.virginia.gov');
});
test('cameras need the link, and a sensible area', async () => {
  for (const t of ['', 'wrong']) assert.equal((await cams(t)).status, 401);
  for (const b of ['', '1,2,3', '-77,39,-78,40', '-84,36,-75,40', 'a,b,c,d']) assert.equal((await cams(code, b)).status, 400, b);
});
test('cameras: an outage at the state keeps the last list', async () => {
  const ns = await mf.getDurableObjectNamespace('VAULT'), o = ns.get(ns.idFromName('main')), box = [-78, 38, -77, 40];
  reply = () => new Response('', { status: 500 }); const later = await o.camsNear(code, box, 'p', Date.now() + 36e5); assert.equal(later.cams.length, 2);
  assert.equal((await o.camsNear(code, box, 'p', Date.now() + 30 * 36e5)).error, 'cams', 'but not for more than a day'); reply = () => Response.json({ ok: 1 });
});

/* ---- crashes ---- */
const crash = (id, x, y, o = {}) => ({ type: 'Feature', id, properties: { id, priority: 'Minor', route: 'I-66E', type: 'Vehicle Accident', message_511: 'On I-66 at mile marker 50, motorists can expect delays  due to a vehicle crash. The east right shoulder is closed.', ...o }, geometry: { type: 'Point', coordinates: [x, y] } });
const road = (t = code) => call(`/road?t=${t}&box=-77.7,38.8,-77.3,39.2`);
test('crashes near the phone, without junk', async () => {
  seen = []; reply = () => Response.json({ type: 'FeatureCollection', features: [crash('IN-1', -77.5, 39), crash('IN-1', -77.5, 39), crash('IN-2', -80, 37), crash('<b>', -77.5, 39), {}] });
  const j = await (await road()).json(); assert.equal(j.list.length, 1); assert.equal(j.list[0].road, 'I-66E'); assert.ok(!j.list[0].text.includes('  ')); assert.ok(j.age < 3);
  await road(); assert.equal(seen.length, 1, 'asked once a minute'); assert.equal((await road('wrong')).status, 401);
});
test('crashes: none is not an error, and old ones are not shown', async () => {
  const ns = await mf.getDurableObjectNamespace('VAULT'), o = ns.get(ns.idFromName('main')), box = [-78, 38, -77, 40], t = Date.now();
  reply = () => Response.json({ error: 'no results found', success: false }); assert.deepEqual((await o.roadNews(code, box, 'p', t + 2 * 6e4)).list, []);
  reply = () => new Response('', { status: 500 }); assert.deepEqual((await o.roadNews(code, box, 'p', t + 5 * 6e4)).list, []); assert.equal((await o.roadNews(code, box, 'p', t + 20 * 6e4)).error, 'road');
  reply = () => Response.json({ ok: 1 });
});

/* ---- picture of the destination ---- */
const G = 'g'.repeat(39), house = (b, t = code) => call('/house?t=' + t, { method: 'POST', body: JSON.stringify(b) });
const gURL = x => { const u = new URL(x.url || x); return { path: u.pathname, q: Object.fromEntries(u.searchParams), referer: x.headers?.get?.('referer') }; };
test('google key: only one locked to the app is kept', async () => {
  assert.equal((await house({ road: [-77.5, 39], at: [-77.5, 39.0003] })).status, 503, 'no key yet');
  reply = () => new Response('', { status: 403 }); assert.equal((await own({ google: G })).status, 409);
  reply = () => new Response('img'); assert.equal((await (await own({ google: G })).json()).error, 'gopen');
  reply = q => new Response('img', { status: q.headers.get('referer').includes('example.com') ? 403 : 200 }); const r = await own({ google: G }); assert.equal(r.status, 200); assert.equal((await r.json()).google, true);
});
test('house picture faces the building', async () => {
  const meta = (o = {}) => Response.json({ status: 'OK', pano_id: 'P1', location: { lat: 39, lng: -77.5 }, date: '2024-05', ...o });
  seen = []; reply = () => meta(); const j = await (await house({ road: [-77.5, 39], at: [-77.4998, 39], address: '123 Main St, Ashburn, VA' })).json(), u = gURL(j);
  assert.equal(j.date, '2024-05'); assert.equal(u.q.pano, 'P1'); assert.ok(Math.abs(u.q.heading - 90) < 1, 'looks east'); assert.equal(u.q.size, '640x480'); assert.equal(seen.length, 1);
  const a = gURL(await (await house({ road: [-77.5, 39], at: null, address: '123 Main St' })).json()); assert.equal(a.q.location, '123 Main St'); assert.equal(a.q.heading, undefined);
  /* the address was found in another town: go by the map instead */
  reply = q => meta(/Main/.test(decodeURIComponent(q.url)) ? { location: { lat: 40, lng: -77.5 } } : {}); const b = gURL(await (await house({ road: [-77.5, 39], at: [-77.5, 39.0002], address: '123 Main St' })).json()); assert.ok(b.q.heading < 1 || b.q.heading > 359);
  reply = () => Response.json({ status: 'ZERO_RESULTS' }); assert.deepEqual(await (await house({ road: [-77.5, 39], at: [-77.5, 39.0002] })).json(), { none: true });
  reply = () => Response.json({ status: 'REQUEST_DENIED' }); assert.equal((await house({ road: [-77.5, 39], at: [-77.5, 39.0002] })).status, 502);
  assert.equal((await house({ road: [-77.5, 39], at: null })).status, 400); assert.equal((await house({ road: [-77.5, 39], at: null, address: '123 Main St' }, 'wrong')).status, 401);
  reply = () => Response.json({ ok: 1 });
});
test('house pictures stop before Google would charge', async () => { const src = await (await import('node:fs/promises')).readFile(new URL('../src/index.js', import.meta.url), 'utf8'); assert.ok(+/house: \{ month: (\d+)/.exec(src)[1] < 10000); });
