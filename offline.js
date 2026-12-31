"use strict";
/* Keeps the drive going when signal drops. The drawn map along the route is saved when a trip starts, and shows by itself while there is
   no connection. Satellite photos are never saved. Loaded before the map is made, because the map asks for its street data through keep://. */
const KEEPMAP=(()=>{
const BOX='map1',MAX=900,mem=new Map;let warned=false;
const box=async()=>{try{return await caches.open(BOX)}catch{return null}};
/* only saved copies: this never waits for the network */
const saved=async u=>{const c=await box();try{const h=await c?.match(u);return h||null}catch{return null}};
async function store(u,b){const c=await box();try{await c?.put(u,new Response(b))}catch(e){if(!warned){warned=true;console.warn('map not saved',e)}}}
/* the oldest go first, once there are too many */
async function trim(){const c=await box();if(!c)return;try{const k=await c.keys();for(const r of k.slice(0,Math.max(0,k.length-MAX)))await c.delete(r)}catch{}}
/* street data has its date in the address and never changes, so a saved piece is as good as a new one. The list of addresses is asked for fresh */
/* the map around home, saved from Settings. It has a box of its own that is never trimmed, and no date in its names, so it still fits when
   the service brings out a newer map. A newer piece is used whenever it can be had within 5 seconds */
const AREA='area1',areaKey=u=>{const m=u.match(/openfreemap\.org\/planet\/[^/]+\/(\d+\/\d+\/\d+)\.pbf/);return m&&'https://area.invalid/'+m[1]};
const kept=async u=>{const k=load('area',null)&&areaKey(u);if(!k)return null;try{return await(await caches.open(AREA)).match(k)||null}catch{return null}};
async function piece(url,signal){const h=await saved(url);if(h)return h.arrayBuffer();const a=await kept(url);if(a&&!navigator.onLine)return a.arrayBuffer();
 const c=new AbortController,off=()=>c.abort(),t=a?setTimeout(off,5000):0;signal?.addEventListener('abort',off);
 try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);const b=await r.arrayBuffer();store(url,b.slice(0));return b}
 catch(e){if(a&&!signal?.aborted)return a.arrayBuffer();throw e}finally{clearTimeout(t);signal?.removeEventListener('abort',off)}}
async function list(url,signal){let j;try{const r=await fetch(url,{signal});if(!r.ok)throw Error('HTTP '+r.status);j=await r.json();store(url,JSON.stringify(j))}catch(e){if(signal?.aborted)throw e;const h=await saved(url);if(!h)throw e;j=await h.json()}
 mem.set('tiles',j.tiles);return{...j,tiles:j.tiles.map(t=>t.replace(/^https:/,'keep:'))}}
maplibregl.addProtocol('keep',async(p,ac)=>{const u=p.url.replace(/^keep:/,'https:');return{data:p.type==='json'?await list(u,ac.signal):await piece(u,ac.signal)}});
const xy=(p,z)=>{const n=2**z,s=Math.sin(p[1]*Math.PI/180);return[Math.floor((p[0]+180)/360*n),Math.floor((.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n)]};
/* the pieces within about half a mile of the route, nearest part of the trip first */
function pieces(coords,z=14,max=420){const o=new Set,add=p=>{const[x,y]=xy(p,z);o.add(x+'/'+y)};
 for(let i=0;i<coords.length&&o.size<max;i++){const a=coords[i],b=coords[i+1]||a,k=Math.cos(a[1]*Math.PI/180),n=Math.max(1,Math.ceil(Math.hypot((b[0]-a[0])*k,b[1]-a[1])*111195/400));
  for(let j=0;j<n;j++){const p=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];for(const[dx,dy]of[[0,0],[800,0],[-800,0],[0,800],[0,-800]])add([p[0]+dx/111195/k,p[1]+dy/111195])}}
 return[...o]}
async function route(coords){const T=mem.get('tiles')?.[0];if(!T||!navigator.onLine||navigator.connection?.saveData)return 0;const L=pieces(coords);let n=0;
 const work=async()=>{while(L.length){const[x,y]=L.shift().split('/'),u=T.replace('{z}',14).replace('{x}',x).replace('{y}',y);if(await saved(u)){n++;continue}try{await piece(u);n++}catch{if(!navigator.onLine)return}}};
 await Promise.all([work(),work(),work()]);trim();return n}
/* everything within about 8 miles, and the wider view of it */
function around(p,m=13000){const o=[],k=Math.cos(p[1]*Math.PI/180);for(let z=8;z<=14;z++){const r=z<12?m*1.6:m,a=xy([p[0]-r/111195/k,p[1]+r/111195],z),b=xy([p[0]+r/111195/k,p[1]-r/111195],z);for(let x=a[0];x<=b[0];x++)for(let y=a[1];y<=b[1];y++)o.push(z+'/'+x+'/'+y)}return o}
/* the old area goes only when the new one is complete */
let busy=null;
async function area(p,tell){if(busy)return busy;return busy=(async()=>{const T=mem.get('tiles')?.[0];if(!T)throw Error('no map');const L=around(p),all=L.length,c=await caches.open(AREA),want=new Set;let n=0,size=0,bad=0;
 try{navigator.storage?.persist?.().catch(()=>{})}catch{}
 const work=async()=>{while(L.length&&bad<4){const t=L.shift(),[z,x,y]=t.split('/');try{const r=await fetch(T.replace('{z}',z).replace('{x}',x).replace('{y}',y));if(!r.ok&&r.status!==404)throw Error('HTTP '+r.status);const b=r.ok?await r.arrayBuffer():new ArrayBuffer(0);await c.put('https://area.invalid/'+t,new Response(b));want.add('https://area.invalid/'+t);size+=b.byteLength;tell?.(++n/all)}catch(e){if(++bad<4){L.push(t);await new Promise(r=>setTimeout(r,1500))}else throw e}}};
 await Promise.all([work(),work(),work(),work()]);if(want.size<all)throw Error('not complete');for(const r of await c.keys())if(!want.has(r.url))await c.delete(r);const a={p,t:Date.now(),size};save('area',a);return a})().finally(()=>busy=null)}
async function forget(){save('area',null);await caches.delete(AREA)}
return{route,pieces,saved,around,area,forget}})();
/* starts after everything else has loaded */
addEventListener('load',()=>{
Object.assign(FA,{'No signal. Showing the saved map':'اینترنت نیست. نقشهٔ ذخیره‌شده نشان داده می‌شود','Signal is back':'اینترنت برگشت'});
let mine=false,bad=0,lost=false;
/* left over from a drive that ended without signal */
if(load('autoplain',0)){S.plain=false;save('set',S);save('autoplain',0);if(ready)dress()}
function set(off){if(off===lost)return;lost=off;if(off){if(!S.plain&&ready){mine=true;S.plain=true;save('autoplain',1);dress();if(driving)toast('No signal. Showing the saved map')}}
 else{bad=0;if(mine){mine=false;save('autoplain',0);if(S.plain){S.plain=false;dress()}if(driving)toast('Signal is back')}}}
addEventListener('offline',()=>set(true));addEventListener('online',()=>set(false));if(!navigator.onLine)set(true);
/* choosing a map by hand wins */
$('swap').addEventListener('click',()=>{mine=false;save('autoplain',0)});
/* a phone with one weak bar says it is online: several failed photos in a row mean the same thing */
map.on('error',e=>{if(e.sourceId==='sat'&&driving&&++bad>7)set(true)});map.on('sourcedata',e=>{if(e.sourceId==='sat'&&e.tile)bad=0});
setInterval(async()=>{if(!lost||!navigator.onLine||document.hidden)return;try{const c=new AbortController,t=setTimeout(()=>c.abort(),5000);const r=await fetch('https://tiles.openfreemap.org/planet',{cache:'no-store',signal:c.signal});clearTimeout(t);if(r.ok)set(false)}catch{}},15000);
{const base=begin;begin=x=>{base(x);if(!x&&route)KEEPMAP.route(route.coords).catch(()=>{})}}
/* ---------- Settings: save the map around me ---------- */
{Object.assign(FA,{'Save the map around me':'ذخیرهٔ نقشهٔ اطراف من','About 8 miles in every direction, for when there is no signal. Uses some storage and data, so Wi-Fi is best. New directions still need signal':'حدود ۱۳ کیلومتر از هر طرف، برای وقتی اینترنت نیست. کمی حافظه و اینترنت مصرف می‌کند، پس وای‌فای بهتر است. مسیر جدید همچنان اینترنت لازم دارد','Save map':'ذخیره','Save again':'ذخیرهٔ دوباره','Saving':'در حال ذخیره','Could not save all of it. Try again with better signal.':'همه‌اش ذخیره نشد. با اینترنت بهتر دوباره امتحان کنید.','Saved map deleted':'نقشهٔ ذخیره‌شده پاک شد'});
const d=document.createElement('div');d.id='area';d.style.marginTop='12px';d.innerHTML='<b>Save the map around me</b><small style="display:block;margin:3px 0 8px">About 8 miles in every direction, for when there is no signal. Uses some storage and data, so Wi-Fi is best. New directions still need signal</small><div style="display:flex;gap:8px"><button type="button" class="btn go" id="arsave" style="flex:1"></button><button type="button" class="btn" id="ardel">Delete</button></div><small id="armsg" role="status" style="display:block;margin-top:6px"></small>';
$('s_hd').closest('label').after(d);const fa=()=>S.lang==='fa',t1=t=>fa()?tr(t):t;let run=false;
const paint=()=>{const a=load('area',null);$('ardel').hidden=!a||run;$('arsave').disabled=run;if(run)return;$('arsave').textContent=t1(a?'Save again':'Save map');
 const mb=a&&Math.max(1,Math.round(a.size/1e6)),day=a&&new Date(a.t).toLocaleDateString(fa()?'fa-IR-u-ca-gregory':[],{month:'short',day:'numeric'}),far=a&&pos&&dist(pos,a.p)>13000?fmtD(dist(pos,a.p)):'';
 $('armsg').textContent=!a?'':fa()?`ذخیره شد، ${day}، ${fd(mb)} مگابایت`+(far?`. ${tr(far)} از اینجا فاصله دارد`:''):`Saved ${day}, ${mb} MB`+(far?`. It is ${far} from here`:'')};
$('arsave').onclick=async()=>{if(!pos)return toast('Waiting for GPS');run=true;paint();let bad=false;try{await KEEPMAP.area(pos.slice(),x=>{const n=Math.round(x*100);$('arsave').textContent=t1('Saving')+' '+(fa()?fd(n)+'٪':n+'%')})}catch(e){bad=true;console.warn(e)}run=false;paint();if(bad)$('armsg').textContent=t1('Could not save all of it. Try again with better signal.')};
$('ardel').onclick=async()=>{await KEEPMAP.forget();paint();toast('Saved map deleted')};
$('gear').addEventListener('click',paint);if(fa())trAll(d);paint();{const base=setLang;setLang=async l=>{const r=base(l);paint();return r}}}
window.SIGNAL={get lost(){return lost},set};
/* opens without signal after the first visit. The phone app has its files inside, so it doesn't need this */
if('serviceWorker'in navigator&&location.protocol==='https:'&&location.hostname!=='localhost'&&!window.NATIVE)navigator.serviceWorker.register('sw.js').then(async()=>{const w=(await navigator.serviceWorker.ready).active;w?.postMessage({keep:[location.origin+location.pathname,...performance.getEntriesByType('resource').map(r=>r.name)]})}).catch(e=>console.warn(e))
});
