/* Key relay for the GPS app. It holds the owner's TomTom key and Mapbox token, so phones with the
   tester link can use them without the TomTom key ever leaving this server.
   No key belongs in this file: the owner sends keys from the app's Settings. */
import { DurableObject } from 'cloudflare:workers';

/* TomTom's free allowance is per month: 20,000 routes, 2,500 searches, 200,000 traffic tiles (docs.tomtom.com/pricing,
   Dec 2026). These caps stay under it, which leaves room for the owner's phone: it calls TomTom directly. */
export const LIMITS = {
  route: { month: 14000, day: 900, phone: 300 },
  search: { month: 1700, day: 150, phone: 60 },
  tiles: { month: 140000, day: 9000, phone: 2500 },
  /* Mapbox: 20,000 free photo tiles a month with no card. Counted in packs of 100 that a phone asks for */
  photos: { month: 150, day: 30, phone: 10 },
  /* Google Street View: 10,000 free pictures a month, then paid. The cap keeps this server from ever asking for a paid one */
  house: { month: 9000, day: 600, phone: 150 },
};
/* Cop spots shared between drivers. One mobile network address can be many phones, so the caps are generous */
export const COPS = { life: 60 * 6e4, doubted: 15 * 6e4, same: 120, reach: 0.25, most: 2000, addDay: 60, voteDay: 200, everyDay: 6000 };
/* Virginia's live traffic cameras, from the public list behind the state's own 511 map. The list is 1.7 MB and covers the whole
   state, so it is fetched here at most twice an hour and a phone only gets the ones near it. The video itself goes straight
   from the state to the phone. Only phones with the owner's or tester's link can ask. */
export const CAMS = { feed: 'https://511.vdot.virginia.gov/services/511/map/layers/map/cams', fresh: 30 * 6e4, keep: 24 * 36e5, most: 300, widest: 4, day: 600 };
/* Crashes, stalled cars and hazards from the same public 511 map. Kept for just over a minute */
export const ROAD = { feed: 'https://511.vdot.virginia.gov/services/511/map/layers/map/incidents', fresh: 75e3, keep: 15 * 6e4, most: 150, day: 1500 };
const BAD_LOGINS = 20; // per network, per day

const PACK = 100;
const MAPBOX = 'https://api.mapbox.com/styles/v1/mapbox/satellite-v9/tiles/512/1/0/0?access_token=';
const TOMTOM = 'https://api.tomtom.com';
const ALLOWED = [
  ['route', 'POST', /^\/maps\/orbis\/routing\/routes\/calculate$/],
  ['route', 'GET', /^\/routing\/1\/calculateRoute\/[^/]+\/json$/],
  ['search', 'GET', /^\/(search\/2|maps\/orbis\/places)\/(?!batch)[a-z]+(\/[^/]*){1,3}$/i],
  ['tiles', 'GET', /^\/maps\/orbis\/traffic\/flow\/raster\/tile\/\d+\/\d+\/\d+$/],
  ['tiles', 'GET', /^\/traffic\/map\/4\/tile\/flow\/[\w-]+\/\d+\/\d+\/\d+\.png$/],
];
const PASS_HEADERS = ['content-type', 'accept-language', 'attributes', 'tomtom-api-version'];

export class Vault extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS kept (k TEXT PRIMARY KEY, v TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS used (k TEXT PRIMARY KEY, n INTEGER)');
    /* pass: known only to the phone that added the spot. doubt: who said the police had left */
    this.sql.exec('CREATE TABLE IF NOT EXISTS cops (id TEXT PRIMARY KEY, pass TEXT, x REAL, y REAL, h INTEGER, seen INTEGER, doubt TEXT)');
  }
  read(k) { return this.sql.exec('SELECT v FROM kept WHERE k=?', k).toArray()[0]?.v || ''; }
  write(k, v) { this.sql.exec('INSERT OR REPLACE INTO kept VALUES (?,?)', k, v); }
  count(k) { return this.sql.exec('SELECT n FROM used WHERE k=?', k).toArray()[0]?.n || 0; }
  add(k) { this.sql.exec('INSERT INTO used VALUES (?,1) ON CONFLICT(k) DO UPDATE SET n=n+1', k); }
  today() {
    const day = new Date().toISOString().slice(0, 10), month = day.slice(0, 7);
    if (this.day !== day) {
      this.day = day;
      this.sql.exec("DELETE FROM used WHERE k NOT LIKE ? AND k NOT LIKE ?", day + '|%', month + '|%');
    }
    return { day, month };
  }

  hello(code) {
    if (!code || code !== this.read('code')) return null;
    return { tomtom: !!this.read('tomtom'), mapbox: !!this.read('mapbox'), google: !!this.read('google') };
  }
  /* Counts one request and hands back the key, or says why not */
  take(code, kind, phone) {
    if (!code || code !== this.read('code')) return { error: 'link' };
    const key = this.read({ photos: 'mapbox', house: 'google' }[kind] || 'tomtom');
    if (!key) return { error: 'nokey' };
    const { day, month } = this.today(), L = LIMITS[kind];
    const rows = [[`${month}|${kind}`, L.month], [`${day}|${kind}`, L.day], [`${day}|${kind}|${phone}`, L.phone]];
    if (rows.some(([k, max]) => this.count(k) >= max)) return { error: 'limit' };
    rows.forEach(([k]) => this.add(k));
    return { key };
  }
  /* ---- shared cop spots ---- */
  room(kind, phone, max) {
    const { day } = this.today(), rows = [[`${day}|${kind}|${phone}`, max], [`${day}|${kind}`, COPS.everyDay]];
    if (rows.some(([k, m]) => this.count(k) >= m)) return false;
    rows.forEach(([k]) => this.add(k));
    return true;
  }
  copList(x, y, now = Date.now()) {
    const w = COPS.reach / Math.max(0.2, Math.cos(y * Math.PI / 180));
    return this.sql.exec('SELECT id,x,y,h,seen FROM cops WHERE seen>? AND y BETWEEN ? AND ? AND x BETWEEN ? AND ? ORDER BY seen DESC LIMIT 200',
      now - COPS.life, y - COPS.reach, y + COPS.reach, x - w, x + w).toArray()
      .map(c => ({ id: c.id, p: [c.x, c.y], h: c.h, ago: Math.max(0, Math.round((now - c.seen) / 1000)) }));
  }
  copAdd({ id, pass, p: [x, y], h }, phone, now = Date.now()) {
    this.sql.exec('DELETE FROM cops WHERE seen<=?', now - COPS.life);
    if (this.sql.exec('SELECT 1 FROM cops WHERE id=?', id).toArray().length) return { id };
    if (!this.room('cop', phone, COPS.addDay)) return { error: 'limit' };
    /* two drivers marking the same police car make one spot */
    const near = this.copList(x, y, now).find(c => metres(c.p, [x, y]) < COPS.same);
    if (near) { this.sql.exec("UPDATE cops SET seen=?, doubt='' WHERE id=?", now, near.id); return { id: near.id }; }
    if (this.sql.exec('SELECT COUNT(*) n FROM cops').one().n >= COPS.most) return { error: 'limit' };
    this.sql.exec("INSERT INTO cops VALUES (?,?,?,?,?,?,'')", id, pass, x, y, h, now);
    return { id };
  }
  /* Yes starts the hour again. No from the phone that added it, or from two different networks, removes it.
     A single No from someone else only shortens it, so one wrong tap can't hide a real warning */
  copVote({ id, pass, yes }, phone, now = Date.now()) {
    const c = this.sql.exec('SELECT * FROM cops WHERE id=? AND seen>?', id, now - COPS.life).toArray()[0];
    if (!c) return { gone: true };
    if (!this.room('vote', phone, COPS.voteDay)) return { error: 'limit' };
    if (yes) { this.sql.exec("UPDATE cops SET seen=?, doubt='' WHERE id=?", now, id); return { gone: false }; }
    if ((pass && pass === c.pass) || (c.doubt && c.doubt !== phone)) { this.sql.exec('DELETE FROM cops WHERE id=?', id); return { gone: true }; }
    this.sql.exec('UPDATE cops SET seen=?, doubt=? WHERE id=?', Math.min(c.seen, now - COPS.life + COPS.doubted), phone, id);
    return { gone: false };
  }
  /* ---- live traffic cameras ---- */
  async camsNear(code, box, phone, now = Date.now()) {
    if (!code || code !== this.read('code')) return { error: 'link' };
    if (!this.room('cams', phone, CAMS.day)) return { error: 'limit' };
    if (!this.cams) { try { this.cams = JSON.parse(this.read('cams') || 'null'); } catch { this.cams = null; } }
    if (!this.cams || now - this.cams.at > CAMS.fresh && now > (this.camsRetry || 0)) {
      this.loading ??= loadCams().finally(() => { this.loading = null; });
      try { this.cams = { at: now, list: await this.loading }; this.write('cams', JSON.stringify(this.cams)); }
      catch (e) { console.warn('cameras', String(e)); this.camsRetry = now + 6e4; }
    }
    if (!this.cams || now - this.cams.at > CAMS.keep) return { error: 'cams' };
    const [w, s, e, n] = box, mx = (w + e) / 2, my = (s + n) / 2;
    return { cams: this.cams.list.filter(c => c[1] >= w && c[1] <= e && c[2] >= s && c[2] <= n)
      .sort((a, b) => metres([a[1], a[2]], [mx, my]) - metres([b[1], b[2]], [mx, my])).slice(0, CAMS.most)
      .map(([id, x, y, name, still, video]) => ({ id, p: [x, y], name, still, video })) };
  }
  async roadNews(code, box, phone, now = Date.now()) {
    if (!code || code !== this.read('code')) return { error: 'link' };
    if (!this.room('road', phone, ROAD.day)) return { error: 'limit' };
    if (!this.road || now - this.road.at > ROAD.fresh && now > (this.roadRetry || 0)) {
      this.roadLoading ??= loadRoad().finally(() => { this.roadLoading = null; });
      try { this.road = { at: now, list: await this.roadLoading }; }
      catch (e) { console.warn('incidents', String(e)); this.roadRetry = now + 3e4; }
    }
    /* old crash reports are worse than none */
    if (!this.road || now - this.road.at > ROAD.keep) return { error: 'road' };
    const [w, s, e, n] = box;
    return { age: Math.round((now - this.road.at) / 1000), list: this.road.list.filter(c => c.p[0] >= w && c.p[0] <= e && c.p[1] >= s && c.p[1] <= n).slice(0, ROAD.most) };
  }
  /* the key without counting, for the free "is there a picture" question */
  googleKey(code) { return !code || code !== this.read('code') ? { error: 'link' } : this.read('google') ? { key: this.read('google') } : { error: 'nokey' }; }
  locked(phone) { return this.count(`${this.today().day}|login|${phone}`) >= BAD_LOGINS; }
  badLogin(phone) { this.add(`${this.today().day}|login|${phone}`); }
  owner(change) {
    for (const k of ['tomtom', 'mapbox', 'google']) if (k in change) this.write(k, change[k]);
    if (change.newLink || !this.read('code')) {
      this.write('code', [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''));
    }
    return { code: this.read('code'), tomtom: !!this.read('tomtom'), mapbox: !!this.read('mapbox'), google: !!this.read('google') };
  }
}

const metres = (a, b) => Math.hypot((b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180), b[1] - a[1]) * 111195;
const vdot = (u, end) => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)vdotcameras\.com$/.test(x.hostname) && end.test(x.pathname) ? x.href : ''; } catch { return ''; } };
/* the state's own flags decide which cameras are in use */
export function readCams(j) {
  const seen = new Set();
  return (j?.features || []).flatMap(f => {
    const p = f?.properties, [x, y] = (f?.geometry?.coordinates || []).map(Number), id = String(p?.id ?? '');
    if (!p || p.active === false || p.problem_stream === true || !/^[\w-]{1,60}$/.test(id) || seen.has(id) || !(x > -84 && x < -75 && y > 36 && y < 40)) return [];
    const still = vdot(p.image_url, /\.(png|jpe?g)$/i), video = vdot(p.https_url, /\.m3u8$/i);
    if (!still && !video) return [];
    seen.add(id);
    return [[id, +x.toFixed(5), +y.toFixed(5), String(p.description || p.route || 'Traffic camera').trim().slice(0, 80), still, video]];
  });
}
async function loadCams() {
  const r = await fetch(CAMS.feed, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw Error('HTTP ' + r.status);
  const list = readCams(await r.json());
  if (!list.length) throw Error('empty list');
  return list;
}
export function readRoad(j) {
  /* the state answers "no results found" when nothing is going on */
  if (j?.success === false && /no results/i.test(j.error || '')) return [];
  if (!Array.isArray(j?.features)) throw Error('unexpected answer');
  const seen = new Set();
  return j.features.flatMap(f => {
    const p = f?.properties || {}, [x, y] = (f?.geometry?.coordinates || []).map(Number), id = String(p.id || f?.id || ''), t = v => String(v || '').replace(/\s+/g, ' ').trim();
    if (!/^[\w-]{3,60}$/.test(id) || seen.has(id) || !(x > -84 && x < -75 && y > 36 && y < 40)) return [];
    seen.add(id);
    return [{ id, p: [+x.toFixed(5), +y.toFixed(5)], type: t(p.type).slice(0, 60), road: t(p.route).slice(0, 60), text: t(p.message_511).slice(0, 500), big: /major|severe|high/i.test(p.priority || '') }];
  });
}
async function loadRoad() {
  const r = await fetch(ROAD.feed, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
  const j = await r.json().catch(() => null);
  if (!r.ok && !(j?.success === false)) throw Error('HTTP ' + r.status);
  return readRoad(j);
}
/* ---- a street picture of the destination (Google Street View Static API) ----
   Google's terms: no storing, no passing pictures through another server, and never on the same screen as another company's map.
   So this only finds the right spot and direction, and the phone loads the picture from Google itself. The key travels in that
   address, as Google intends for websites; it only works from the app's own web address (checked when the owner saves it). */
const GOOGLE = 'https://maps.googleapis.com/maps/api/streetview';
const course = (a, b) => (Math.atan2((b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180), b[1] - a[1]) * 180 / Math.PI + 360) % 360;
/* road: where the trip ends. at: the building, when known. address: with a house number, or '' */
export async function findHouse(key, origin, { road, at, address }) {
  const ask = async q => {
    const r = await fetch(GOOGLE + '/metadata?' + new URLSearchParams({ ...q, source: 'outdoor', key }), { headers: { referer: origin + '/' }, signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    if (!['OK', 'ZERO_RESULTS', 'NOT_FOUND'].includes(j.status)) throw Error(j.status || 'HTTP ' + r.status);
    return j.status === 'OK' && j.pano_id ? { pano: j.pano_id, p: [+j.location.lng, +j.location.lat], date: /^\d{4}(-\d\d)?/.exec(j.date || '')?.[0] || '' } : null;
  };
  /* the address first: it lands on the street in front of the house, not on the one behind it */
  let found = address ? await ask({ location: address }) : null, byAddress = !!found && metres(found.p, road) < 200;
  if (!byAddress) found = at ? await ask({ location: road[1] + ',' + road[0], radius: '45' }) : null;
  if (!found) return null;
  const q = { size: '640x480', source: 'outdoor', return_error_code: 'true' }, d = at && metres(found.p, at);
  if (at && d > 4 && d < 130) Object.assign(q, { pano: found.pano, heading: course(found.p, at).toFixed(1), fov: String(Math.round(Math.min(90, Math.max(48, 2 * Math.atan(14 / d) * 180 / Math.PI)))) });
  /* without a direction Google turns the camera to the address itself */
  else if (byAddress) Object.assign(q, { location: address, fov: '80' });
  else return null;
  return { url: GOOGLE + '?' + new URLSearchParams({ ...q, key }), date: found.date };
}
const decode = t => { try { return decodeURIComponent(t); } catch { return ''; } };
const sha = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
/* A short scrambled stand-in for the network address, so no real address is stored */
async function phoneId(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || 'none';
  const net = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;
  return [...(await sha(net + '|' + env.OWNER_PASSWORD)).slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('');
}

const PHONE_APP = ['capacitor://localhost', 'https://localhost'];

export default {
  async fetch(req, env) {
    /* the website, and the iPhone and Android app, whose pages live inside the phone */
    const from = req.headers.get('origin'), known = from === env.APP_ORIGIN || PHONE_APP.includes(from);
    const cors = {
      'access-control-allow-origin': known ? from : env.APP_ORIGIN,
      'access-control-allow-methods': 'GET, POST',
      'access-control-allow-headers': 'authorization, ' + PASS_HEADERS.join(', '),
      'access-control-max-age': '86400',
      vary: 'origin',
    };
    const say = (status, body) => Response.json(body, { status, headers: { ...cors, 'cache-control': 'no-store' } });
    if (!known) return say(403, { error: 'origin' });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url), vault = env.VAULT.get(env.VAULT.idFromName('main')), code = url.searchParams.get('t') || '';

    if (url.pathname === '/hello' && req.method === 'GET') {
      const r = await vault.hello(code);
      return r ? say(200, r) : say(401, { error: 'link' });
    }
    if (url.pathname === '/photos' && req.method === 'POST') {
      const r = await vault.take(code, 'photos', await phoneId(req, env));
      return r.error ? say(r.error === 'limit' ? 429 : r.error === 'link' ? 401 : 503, { error: r.error }) : say(200, { token: r.key, tiles: PACK });
    }
    if (url.pathname === '/house' && req.method === 'POST') return house(req, env, vault, code, say);
    if (url.pathname === '/owner' && req.method === 'POST') return owner(req, env, vault, say);
    if ((url.pathname === '/cams' || url.pathname === '/road') && req.method === 'GET') {
      const box = (url.searchParams.get('box') || '').split(',').map(v => v.trim() ? +v : NaN), [w, s, e, n] = box;
      if (box.length !== 4 || !box.every(Number.isFinite) || !(w < e && s < n) || e - w > CAMS.widest || n - s > CAMS.widest) return say(400, { error: 'place' });
      const r = await vault[url.pathname === '/road' ? 'roadNews' : 'camsNear'](code, box, await phoneId(req, env));
      return r.error ? say(r.error === 'limit' ? 429 : r.error === 'link' ? 401 : 503, r) : say(200, r);
    }
    if (url.pathname === '/cops' || url.pathname === '/cops/vote') return cops(req, env, url, say);
    if (url.pathname.startsWith('/tt/')) return tomtom(req, env, vault, url, code, cors, say);
    return say(404, { error: 'path' });
  },
};

/* Open to everyone who uses the app, no tester link needed. A spot is a place, a direction and a time, nothing about who sent it */
async function cops(req, env, url, say) {
  const store = env.VAULT.get(env.VAULT.idFromName('cops')), place = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 85;
  if (req.method === 'GET' && url.pathname === '/cops') {
    const at = (url.searchParams.get('at') || '').split(',').map(v => v.trim() ? +v : NaN);
    return place(at) ? say(200, { cops: await store.copList(at[0], at[1]) }) : say(400, { error: 'place' });
  }
  if (req.method !== 'POST') return say(405, { error: 'method' });
  let b;
  try { b = JSON.parse((await req.text()).slice(0, 500)); } catch { return say(400, { error: 'body' }); }
  const word = v => typeof v === 'string' && /^[\w-]{8,40}$/.test(v);
  if (!b || !word(b.id)) return say(400, { error: 'body' });
  let r;
  if (url.pathname === '/cops') {
    if (!word(b.pass) || !place(b.p)) return say(400, { error: 'body' });
    r = await store.copAdd({ id: b.id, pass: b.pass, p: b.p.map(v => +v.toFixed(5)), h: Number.isFinite(b.h) ? ((Math.round(b.h) % 360) + 360) % 360 : null }, await phoneId(req, env));
  } else {
    if (typeof b.yes !== 'boolean') return say(400, { error: 'body' });
    r = await store.copVote({ id: b.id, pass: word(b.pass) ? b.pass : '', yes: b.yes }, await phoneId(req, env));
  }
  return r.error ? say(429, r) : say(200, r);
}

async function house(req, env, vault, code, say) {
  const place = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 85;
  let b;
  try { b = JSON.parse((await req.text()).slice(0, 1000)); } catch { return say(400, { error: 'body' }); }
  const address = typeof b?.address === 'string' && /^\d/.test(b.address) ? b.address.replace(/\s+/g, ' ').trim().slice(0, 160) : '';
  if (!b || !place(b.road) || (b.at != null && !place(b.at)) || (!address && !b.at)) return say(400, { error: 'body' });
  const why = e => (e === 'limit' ? 429 : e === 'link' ? 401 : 503), k = await vault.googleKey(code);
  if (k.error) return say(why(k.error), { error: k.error });
  let found;
  try { found = await findHouse(k.key, env.APP_ORIGIN, { road: b.road, at: b.at || null, address }); } catch (e) { console.warn('street view', String(e).replaceAll(k.key, '')); return say(502, { error: 'google' }); }
  if (!found) return say(200, { none: true });
  const got = await vault.take(code, 'house', await phoneId(req, env));
  return got.error ? say(why(got.error), { error: got.error }) : say(200, found);
}

async function owner(req, env, vault, say) {
  const want = env.OWNER_PASSWORD || '';
  if (want.length < 12) return say(503, { error: 'setup' });
  const phone = await phoneId(req, env);
  if (await vault.locked(phone)) return say(429, { error: 'locked' });
  const got = decode((req.headers.get('authorization') || '').replace(/^Bearer /, ''));
  if (!crypto.subtle.timingSafeEqual(await sha(got), await sha(want))) {
    await vault.badLogin(phone);
    return say(401, { error: 'password' });
  }
  let b;
  try { b = JSON.parse((await req.text()).slice(0, 2000) || '{}'); } catch { return say(400, { error: 'body' }); }
  const change = { newLink: b.newLink === true };
  if (typeof b.tomtom === 'string') {
    if (!/^[\w-]{0,200}$/.test(b.tomtom)) return say(400, { error: 'key' });
    change.tomtom = b.tomtom;
  }
  if (typeof b.mapbox === 'string') {
    if (b.mapbox && !/^pk\.[\w.-]{10,400}$/.test(b.mapbox)) return say(400, { error: 'key' });
    /* Mapbox's terms forbid passing its photos through another server, so testers' phones do receive this token.
       Only share one that works from the app's address and is refused from anywhere else. Both are asked, because
       a refusal alone can also mean a problem with the account. */
    if (b.mapbox) {
      const from = headers => fetch(MAPBOX + b.mapbox, { headers });
      const [app, other] = await Promise.all([from({ referer: env.APP_ORIGIN + '/' }), from({ referer: 'https://example.com/' })]);
      if (!app.ok) return say(409, { error: 'mapbox' });
      if (other.status !== 403) return say(409, { error: 'unlocked' });
    }
    change.mapbox = b.mapbox;
  }
  if (typeof b.google === 'string') {
    if (b.google && !/^[\w.-]{20,200}$/.test(b.google)) return say(400, { error: 'key' });
    /* the picture itself is asked for, because the free question can work while billing is still off */
    if (b.google) {
      const from = referer => fetch(GOOGLE + '?' + new URLSearchParams({ size: '100x100', location: '38.8977,-77.0365', radius: '500', return_error_code: 'true', key: b.google }), { headers: { referer } });
      const [app, other] = await Promise.all([from(env.APP_ORIGIN + '/'), from('https://example.com/')]);
      if (!app.ok) return say(409, { error: 'google' });
      if (other.ok) return say(409, { error: 'gopen' });
    }
    change.google = b.google;
  }
  return say(200, await vault.owner(change));
}

async function tomtom(req, env, vault, url, code, cors, say) {
  const path = url.pathname.slice(3);
  let plain;
  try { plain = decodeURIComponent(path); } catch { return say(400, { error: 'path' }); }
  const rule = ALLOWED.find(([, m, re]) => m === req.method && re.test(path));
  if (!rule || /(^|[\\/])\.\.([\\/]|$)/.test(plain)) return say(404, { error: 'path' });
  const body = req.method === 'POST' ? await req.text() : undefined;
  if (body?.length > 20000) return say(413, { error: 'body' });

  const got = await vault.take(code, rule[0], await phoneId(req, env));
  if (got.error) return say(got.error === 'limit' ? 429 : got.error === 'link' ? 401 : 503, { error: got.error });

  const to = new URL(TOMTOM + path), headers = {};
  for (const [k, v] of url.searchParams) if (k !== 't' && k !== 'key') to.searchParams.append(k, v);
  for (const h of PASS_HEADERS) if (req.headers.has(h)) headers[h] = req.headers.get(h);
  if (rule[1] === 'POST') headers['tomtom-api-key'] = got.key;
  else to.searchParams.set('key', got.key);

  let r;
  try { r = await fetch(to, { method: req.method, headers, body, redirect: 'manual' }); } catch { return say(502, { error: 'tomtom' }); }
  const out = { ...cors, 'content-type': r.headers.get('content-type') || 'application/json' };
  if (!r.ok) {
    /* never let an error message carry the key back out */
    const t = (await r.text()).replaceAll(got.key, '');
    return new Response(t, { status: r.status >= 400 ? r.status : 502, headers: { ...out, 'cache-control': 'no-store' } });
  }
  if (rule[0] === 'tiles') out['cache-control'] = 'private, max-age=120';
  return new Response(r.body, { headers: out });
}
