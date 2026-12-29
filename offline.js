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
async function load(url,signal){const h=await saved(url);if(h)return h.arrayBuffer();const r=await fetch(url,{signal});if(!r.ok)throw Error('HTTP '+r.status);const b=await r.arrayBuffer();store(url,b.slice(0));return b}
async function list(url,signal){let j;try{const r=await fetch(url,{signal});if(!r.ok)throw Error('HTTP '+r.status);j=await r.json();store(url,JSON.stringify(j))}catch(e){if(signal?.aborted)throw e;const h=await saved(url);if(!h)throw e;j=await h.json()}
 mem.set('tiles',j.tiles);return{...j,tiles:j.tiles.map(t=>t.replace(/^https:/,'keep:'))}}
maplibregl.addProtocol('keep',async(p,ac)=>{const u=p.url.replace(/^keep:/,'https:');return{data:p.type==='json'?await list(u,ac.signal):await load(u,ac.signal)}});
const xy=(p,z)=>{const n=2**z,s=Math.sin(p[1]*Math.PI/180);return[Math.floor((p[0]+180)/360*n),Math.floor((.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n)]};
/* the pieces within about half a mile of the route, nearest part of the trip first */
function pieces(coords,z=14,max=420){const o=new Set,add=p=>{const[x,y]=xy(p,z);o.add(x+'/'+y)};
 for(let i=0;i<coords.length&&o.size<max;i++){const a=coords[i],b=coords[i+1]||a,k=Math.cos(a[1]*Math.PI/180),n=Math.max(1,Math.ceil(Math.hypot((b[0]-a[0])*k,b[1]-a[1])*111195/400));
  for(let j=0;j<n;j++){const p=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];for(const[dx,dy]of[[0,0],[800,0],[-800,0],[0,800],[0,-800]])add([p[0]+dx/111195/k,p[1]+dy/111195])}}
 return[...o]}
async function route(coords){const T=mem.get('tiles')?.[0];if(!T||!navigator.onLine||navigator.connection?.saveData)return 0;const L=pieces(coords);let n=0;
 const work=async()=>{while(L.length){const[x,y]=L.shift().split('/'),u=T.replace('{z}',14).replace('{x}',x).replace('{y}',y);if(await saved(u)){n++;continue}try{await load(u);n++}catch{if(!navigator.onLine)return}}};
 await Promise.all([work(),work(),work()]);trim();return n}
return{route,pieces,saved}})();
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
window.SIGNAL={get lost(){return lost},set};
/* opens without signal after the first visit. The phone app has its files inside, so it doesn't need this */
if('serviceWorker'in navigator&&location.protocol==='https:'&&location.hostname!=='localhost'&&!window.NATIVE)navigator.serviceWorker.register('sw.js').then(async()=>{const w=(await navigator.serviceWorker.ready).active;w?.postMessage({keep:[location.origin+location.pathname,...performance.getEntriesByType('resource').map(r=>r.name)]})}).catch(e=>console.warn(e))
});
