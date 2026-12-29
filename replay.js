"use strict";
/* Drive replay: remembers the last drive on this phone only, flies over it, shows the way back out, and can save it as a video.
   Settings > "Drive replay" turns it off, which also erases the saved drive. Loaded after index.html's own script. */
(() => {
document.head.insertAdjacentHTML('beforeend', `<style>
#rp{display:flex;gap:8px;align-items:center;padding-bottom:10px}
#rp .btn{flex:1;min-height:52px;padding:3px 8px 0;font-size:17px;line-height:1.1}
#rpp{position:fixed;z-index:8;left:0;right:0;bottom:0;padding:14px max(16px,env(safe-area-inset-right,0px)) calc(14px + var(--b)) max(16px,env(safe-area-inset-left,0px));background:var(--road);border-radius:20px 20px 0 0}
.glow #rpp{border-top:2px solid rgb(var(--n));box-shadow:0 -4px 22px rgb(var(--n)/.53)}
#rpp>div{max-width:620px;margin:auto}
#rpt{font-weight:900;font-size:24px;line-height:1.15}
#rps{display:flex;gap:22px;font-weight:900;font-size:34px;line-height:1.1;margin-top:4px;font-variant-numeric:tabular-nums}
#rpn{font-size:16px;color:var(--dim);margin:6px 0 0}
#rpb{display:flex;gap:8px;margin-top:12px}#rpb .btn{flex:1;padding:3px 8px 0;font-size:17px;line-height:1.1}
#rpg{height:6px;border-radius:3px;background:var(--line);margin-top:12px;overflow:hidden}#rpg i{display:block;height:100%;background:var(--route);transform-origin:0 50%;transform:scaleX(0)}.fa #rpg i{transform-origin:100% 50%}
.fa #rpp>div,.fa #rp{direction:rtl}
.replaying #top,.replaying #side,.replaying #dash,.replaying #here{visibility:hidden}
</style>`);
$('dash').insertAdjacentHTML('afterbegin', '<div id="rp" hidden><button class="btn go" id="rpw">Watch my drive</button><button class="btn" id="rpo">Way back out</button><button class="ic" id="rpx" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>');
$('toast').insertAdjacentHTML('beforebegin', '<div id="rpp" hidden><div><div id="rpt"></div><div id="rps"><span></span><span></span></div><p id="rpn"></p><div id="rpg"><i></i></div><div id="rpb"></div></div></div>');

/* ---------- remember the drive ---------- */
const OLD = 12 * 3600e3, PARKED = 10 * 60e3;
let TR = S.replay ? load('trail', null) : null, trSaved = 0, wayOut = null, stillAt = TR ? 1 : 0;
const newTrail = () => TR = {s: Date.now(), e: Date.now(), m: 0, q: []};
const round = p => [+p[0].toFixed(6), +p[1].toFixed(6)];
function trailFix(p, s) {
  if (RPL && s > 4) endReplay();                               // the car is moving: give the map back
  if (wayOut && dist(p, wayOut.from) > wayOut.len * .85) clearWay();
  if (!S.replay || acc > 35) return;
  const now = Date.now(), l = TR?.q.at(-1), d = l ? dist(l, p) : 0;
  /* after a real stop, slow movement is most likely someone walking with the phone, so wait for driving speed */
  if (s < 1.2) { stillAt = stillAt || now; if (l) return; }
  else if (stillAt && now - stillAt > 20000 && s < 3.5) return; else stillAt = 0;
  if (!TR || !driving && now - TR.e > PARKED) newTrail();
  if (TR.q.length) { if (d < Math.max(7, s * 1.2)) return; if (now - TR.e < PARKED) TR.m += d; }
  TR.x = 0; TR.e = now; TR.q.push(round(p));
  if (TR.q.length > 6000) TR.q = TR.q.filter((_, i) => i > 4000 || !(i % 2));   // very long drives keep less detail at the start
  if (now - trSaved > 10000) { trSaved = now; save('trail', TR); }
}
function trailBegin() { clearWay(); if (S.replay) { newTrail(); if (pos) TR.q.push(round(pos)); } }
addEventListener('visibilitychange', () => { if (TR && document.hidden) save('trail', TR); });
const canReplay = () => S.replay && TR && !TR.x && TR.m > 150 && TR.q.length > 8 && Date.now() - TR.e < OLD;
function offerReplay() { const h = !(canReplay() && !driving && !dest && !RPL && spd < 1.5); if ($('rp').hidden !== h) $('rp').hidden = h; }
setInterval(offerReplay, 1000);

/* ---------- the line on the map ---------- */
function drawTrail(c, arrows) {
  if (!map.getSource('trail')) {
    const k = document.createElement('canvas'); k.width = k.height = 40; const x = k.getContext('2d');
    x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(12, 6); x.lineTo(28, 20); x.lineTo(12, 34); x.lineWidth = 13; x.strokeStyle = '#17130a'; x.stroke(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke();
    map.addImage('chev', x.getImageData(0, 0, 40, 40), {pixelRatio: 2});
    map.addSource('trail', {type: 'geojson', data: empty});
    const w = (a, b) => ['interpolate', ['linear'], ['zoom'], 12, a, 19, b], L = {'line-cap': 'round', 'line-join': 'round'};
    map.addLayer({id: 'trglow', type: 'line', source: 'trail', layout: L, paint: {'line-blur': w(8, 18), 'line-width': w(16, 44), 'line-opacity': .55}});
    map.addLayer({id: 'trcase', type: 'line', source: 'trail', layout: L, paint: {'line-width': w(8, 20)}});
    map.addLayer({id: 'trline', type: 'line', source: 'trail', layout: L, paint: {'line-width': w(5, 14)}});
    map.addLayer({id: 'trarr', type: 'symbol', source: 'trail', layout: {'symbol-placement': 'line', 'symbol-spacing': 60, 'icon-image': 'chev', 'icon-allow-overlap': true, 'icon-ignore-placement': true}});
  }
  map.setPaintProperty('trglow', 'line-color', COL.a); map.setPaintProperty('trline', 'line-color', COL.r); map.setPaintProperty('trcase', 'line-color', lum(COL.r) > .75 ? '#17130a' : '#fff');
  map.setLayoutProperty('trarr', 'visibility', arrows ? 'visible' : 'none'); map.setLayoutProperty('trglow', 'visibility', S.glow ? 'visible' : 'none');
  map.getSource('trail').setData(c.length > 1 ? {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: c}} : empty);
}
function clearWay() { wayOut = null; if (!RPL && map.getSource('trail')) map.getSource('trail').setData(empty); }

/* ---------- play ---------- */
/* a path with its running length, so the camera can move at a steady pace */
function makePath(q) { const c = q.filter((p, i) => !i || dist(q[i - 1], p) > .5), a = [0]; for (let i = 1; i < c.length; i++) a.push(a[i - 1] + dist(c[i - 1], c[i])); return {c, a, len: a.at(-1)}; }
function onPath(P, m) { m = Math.max(0, Math.min(P.len, m)); let lo = 0, hi = P.a.length - 1; while (hi - lo > 1) { const k = lo + hi >> 1; P.a[k] <= m ? lo = k : hi = k; } const A = P.c[lo], B = P.c[hi], f = (m - P.a[lo]) / ((P.a[hi] - P.a[lo]) || 1); return {p: [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f], i: lo}; }
const heading = (a, b) => (Math.atan2((b[0] - a[0]) * Math.cos(a[1] * R), b[1] - a[1]) / R + 360) % 360;
/* the last stretch of the drive, turned around */
function backOut() { const c = [...TR.q].reverse(), P = makePath(c), n = Math.min(P.len, 600), e = onPath(P, n); return makePath([...P.c.slice(0, e.i + 1), e.p]); }
function say(title, a, b, note) { $('rpt').textContent = title; const [x, y] = $('rps').children; x.textContent = a; y.textContent = b; $('rpn').textContent = note || ''; $('rpn').hidden = !note; }
function buttons(...L) { $('rpb').innerHTML = ''; for (const [t, f, go] of L) { const b = document.createElement('button'); b.className = 'btn' + (go ? ' go' : ''); b.textContent = t; b.onclick = f; $('rpb').append(b); } }
function play(kind, rec) {
  if (!ready || !TR || driving) return;
  const P = kind === 'out' ? backOut() : makePath(TR.q); if (P.len < 40) return;
  const D = kind === 'out' ? Math.max(6, Math.min(16, P.len / 35)) : Math.max(12, Math.min(30, P.len / 90)), v = P.len / D;
  RPL?.rec?.stop(true); clearWay();
  RPL = {kind, P, D, v, t: 0, end: 0, h: heading(P.c[0], onPath(P, Math.max(30, v)).p), z: Math.max(12.5, Math.min(18.2, 17.8 - Math.log2(Math.max(1, v / 40)))), rec: null, tick, lastDraw: -1, min: Math.max(1, (TR.e - TR.s) / 60000)};
  follow = false; document.body.classList.add('replaying'); $('rpp').hidden = false; $('list').hidden = true; $('q').blur();
  say(kind === 'out' ? 'Way back out' : 'Your drive', '', '', rec ? 'Making your video. Keep the app open.' : ''); buttons(['Close', endReplay]);
  if (rec) RPL.rec = record();
  if (matchMedia('(prefers-reduced-motion:reduce)').matches && !rec) RPL.t = D; else if (kind === 'drive') opening(RPL);
}
/* the whole drive from high up, then down to the start. It also loads wide photos, so the flight has no black gaps */
function opening(r) {
  r.wait = 1; const b = new maplibregl.LngLatBounds(r.P.c[0], r.P.c[0]); r.P.c.forEach(p => b.extend(p)); r.p = r.P.c[0]; drawTrail(r.P.c, false);
  me.setLngLat(r.p).setRotation(r.h).addTo(map); if (faceOn) face.setLngLat(r.p);
  map.setPadding({top: 0, bottom: 0, left: 0, right: 0}); map.fitBounds(b, {padding: {top: 80, left: 50, right: 50, bottom: 260}, pitch: 0, bearing: 0, maxZoom: 16, duration: 0});
  let went = false; const down = () => { if (went || RPL !== r) return; went = true; map.flyTo({...view(r), duration: 1900, essential: true}); setTimeout(() => { if (RPL === r) r.wait = 0; }, 1950); };
  setTimeout(() => { map.once('idle', down); setTimeout(down, 2200); map.triggerRepaint(); }, 900);
}
const view = r => ({center: r.p, zoom: r.z, pitch: S.flat ? 0 : 50, bearing: r.h, padding: {top: innerHeight * .22, bottom: innerHeight * .2, left: 0, right: 0}});
function tick(dt) {
  const r = RPL, P = r.P; if (r.end || r.wait) return;
  r.t += dt * (map.areTilesLoaded() ? 1 : .5);   // slows down while photos are still arriving
  const u = Math.min(1, r.t / r.D), e = u * u * (3 - 2 * u) * .35 + u * .65, m = P.len * e, at = onPath(P, m), ahead = onPath(P, m + Math.max(22, r.v * .9)).p;
  if (dist(at.p, ahead) > 3) r.h = (r.h + adiff(r.h, heading(at.p, ahead)) * Math.min(1, dt * 2.6) + 360) % 360;
  const face2 = onPath(P, m + 9).p; if (dist(at.p, face2) > 2) r.car = heading(at.p, face2);
  r.p = at.p; me.setLngLat(at.p).setRotation(r.car ?? r.h).addTo(map); if (faceOn) face.setLngLat(at.p);
  if (r.t - r.lastDraw > .08) { r.lastDraw = r.t; drawTrail(r.kind === 'out' ? P.c : [...P.c.slice(0, at.i + 1), at.p], r.kind === 'out');
    const [x, y] = $('rps').children, a = fmtD(r.kind === 'out' ? P.len - m : TR.m * e), b = r.kind === 'out' ? '' : fmtT(r.min * 60 * e); if (x.textContent !== a) x.textContent = a; if (y.textContent !== b) y.textContent = b; }
  $('rpg').firstElementChild.style.transform = `scaleX(${u})`;
  map.jumpTo(view(r));
  if (u >= 1) finish();
}
function finish() {
  const r = RPL, P = r.P; r.end = 1; drawTrail(P.c, r.kind === 'out');
  const b = new maplibregl.LngLatBounds(P.c[0], P.c[0]); P.c.forEach(p => b.extend(p));
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches && !r.rec;
  requestAnimationFrame(() => { if (RPL !== r) return; map.setPadding({top: 0, bottom: 0, left: 0, right: 0}); map.fitBounds(b, {padding: {top: 90, left: 50, right: 50, bottom: $('rpp').offsetHeight + 40}, pitch: 0, bearing: r.kind === 'out' ? heading(P.c[0], P.c.at(-1)) : 0, maxZoom: 18.5, duration: still ? 0 : 1600, essential: true}); });
  if (r.kind === 'out') {
    const st = roadAt(P.c.at(-1), heading(P.c.at(-2), P.c.at(-1)), 16)?.name; say('Follow this line to get out', fmtD(P.len), st || '', 'This is the way you came in, turned around. Watch for one-way signs.');
    buttons(['Close', endReplay], ['Play again', () => play('out')], ['Keep it on my map', () => { const w = {from: P.c[0], len: P.len}; endReplay(); drawTrail(P.c, true); wayOut = w; }, 1]);
    me.setLngLat(P.c[0]).setRotation(heading(P.c[0], onPath(P, 12).p)); if (faceOn) face.setLngLat(P.c[0]);
  } else {
    say('Your drive', fmtD(TR.m), fmtT(r.min * 60), r.rec ? 'Making your video. Keep the app open.' : '');
    const go = canRecord(); buttons(['Close', endReplay], ...(r.rec ? [] : [['Play again', () => play('drive')], ...(go ? [['Make a video', () => play('drive', true), 1]] : [])]));
    if (r.rec) setTimeout(() => RPL === r && r.rec.stop(), 3200);
  }
}
function endReplay() { if (!RPL) return; RPL.rec?.stop(true); RPL = null; document.body.classList.remove('replaying'); $('rpp').hidden = true; clearWay(); follow = true; chrome(); offerReplay(); }

/* ---------- save it as a video: the map, the car and the numbers are drawn onto one canvas while it plays ---------- */
const canRecord = () => !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream);
function record() {
  const W = 720, H = 1280, cv = Object.assign(document.createElement('canvas'), {width: W, height: H}), x = cv.getContext('2d'), n = carNow(), img = new Image(), svg = me.getElement().querySelector(n === 'photo' ? '.ring' : '.car');
  if (n === 'photo') img.src = PHOTO; else img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 60 60">${svg.innerHTML.replaceAll('var(--route)', COL.a).replaceAll('rgb(var(--n))', COL.a)}</svg>`);
  const paint = () => {
    const r = RPL, c = map.getCanvas(), k = Math.max(W / c.width, H / c.height), px = c.width / c.clientWidth * k, ox = (W - c.width * k) / 2, oy = (H - c.height * k) / 2; if (!r?.p) return;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.drawImage(c, ox, oy, c.width * k, c.height * k);
    const q = map.project(me.getLngLat()), s = (n === 'photo' ? 66 : n === 'arrow' ? 58 : 82) * px;
    const c3 = n === 'photo' ? null : window.CAR3D?.snap(), z3 = c3 && c3.clientWidth * px; if (c3) x.drawImage(c3, ox + q.x * px - z3 / 2, oy + q.y * px - z3 / 2, z3, z3);
    else if (img.complete && img.naturalWidth) { x.save(); x.translate(ox + q.x * px, oy + q.y * px);
      if (n === 'photo') { x.beginPath(); x.arc(0, 0, s / 2, 0, 7); x.lineWidth = 8; x.strokeStyle = COL.a; x.stroke(); x.clip(); } else { x.scale(1, Math.cos(map.getPitch() * R)); x.rotate((me.getRotation() - map.getBearing()) * R); }
      x.drawImage(img, -s / 2, -s / 2, s, s); x.restore(); }
    const g = x.createLinearGradient(0, H - 330, 0, H); g.addColorStop(0, '#0000'); g.addColorStop(.6, '#000c'); g.addColorStop(1, '#000e'); x.fillStyle = g; x.fillRect(0, H - 330, W, 330);
    const fa = S.lang === 'fa', [a, b] = [...$('rps').children].map(e => e.textContent), F = 'Overpass,Vazirmatn,Arial,sans-serif'; x.fillStyle = '#fff'; x.direction = fa ? 'rtl' : 'ltr';
    x.textAlign = 'start'; const l = fa ? W - 40 : 40, e = fa ? 40 : W - 40; x.font = '700 34px ' + F; x.fillText($('rpt').textContent, l, H - 150); x.font = '900 72px ' + F; x.fillText(a, l, H - 70); x.textAlign = 'end'; x.fillText(b, e, H - 70);
    x.font = '500 18px ' + F; x.direction = 'ltr'; x.textAlign = 'left'; x.fillStyle = '#ffffffb0'; x.fillText('Imagery © Esri, Maxar', 40, H - 24);
  };
  map.on('render', paint);
  const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)), parts = []; let drop = false, M;
  try { M = new MediaRecorder(cv.captureStream(30), {mimeType: type, videoBitsPerSecond: 7e6}); } catch { map.off('render', paint); toast('Could not make the video on this phone'); return null; }
  M.ondataavailable = e => e.data.size && parts.push(e.data);
  M.onstop = () => { map.off('render', paint); if (drop || !RPL) return; RPL.rec = null; const mp4 = M.mimeType.includes('mp4'); ready4(new File(parts, 'my-drive.' + (mp4 ? 'mp4' : 'webm'), {type: M.mimeType.split(';')[0]})); };
  M.start(1000);
  return {stop: d => { drop = !!d; if (M.state !== 'inactive') M.stop(); else map.off('render', paint); }};
}
function ready4(f) {
  REPLAY.file = f; const can = navigator.canShare?.({files: [f]});
  $('rpt').textContent = 'Your video is ready'; $('rpn').hidden = false; $('rpn').textContent = 'It shows where you started and where you stopped.';
  buttons(['Close', endReplay], ['Save or share', () => { if (can) return navigator.share({files: [f]}).catch(() => {}); const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }, 1]);
}

$('rpw').onclick = () => play('drive'); $('rpo').onclick = () => play('out');
$('rpx').onclick = () => { TR.x = 1; save('trail', TR); offerReplay(); };
$('s_replay').checked = S.replay;
$('s_replay').onchange = e => { S.replay = e.target.checked; save('set', S); if (!S.replay) { endReplay(); clearWay(); TR = null; try { localStorage.removeItem('be_trail'); } catch {} } offerReplay(); };
const REPLAY = window.REPLAY = {play, end: endReplay, offer: offerReplay, file: null, get trip() { return TR; }, get way() { return wayOut; }};
Object.assign(window, {trailFix, trailBegin});
})();
