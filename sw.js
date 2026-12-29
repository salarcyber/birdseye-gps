/* Lets the web app open without signal. With signal, the newest version always wins: saved files are only used when the network fails. */
const BOX='app1',LIB=/^https:\/\/(cdn\.jsdelivr\.net\/npm\/maplibre-gl@|fonts\.(googleapis|gstatic)\.com\/)/,HERE=new URL('./',location).href;
/* the page itself is saved once, without what follows the ?, so a tester's code is never kept here */
const page=HERE+'index.html',mine=u=>u.startsWith(HERE)&&/(\/|\.html|\.js|\.mp3|\.json|\.webp)(\?|$)/.test(u)&&!/\/(voices|models|relay|app)\/|\/sw\.js/.test(u);
const key=u=>/\/(index\.html)?(\?|$)/.test(u.slice(HERE.length-1))?page:u;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('message',e=>{if(!Array.isArray(e.data?.keep))return;e.waitUntil((async()=>{const c=await caches.open(BOX),L=[...new Set(e.data.keep.filter(u=>mine(u)||LIB.test(u)))];
 await Promise.all(L.map(async u=>{const k=key(u);if(LIB.test(u)&&await c.match(k))return;try{const r=await fetch(k===page?page:u);if(r.ok)await c.put(k,r)}catch{}}));
 /* older versions of the same file */
 const now=new Set(L.map(key));for(const q of await c.keys())if(mine(q.url)&&q.url!==page&&!now.has(q.url)&&[...now].some(n=>n.split('?')[0]===q.url.split('?')[0]))await c.delete(q)})())});
self.addEventListener('fetch',e=>{const r=e.request,u=r.url;if(r.method!=='GET'||r.headers.has('range')||!(mine(u)||LIB.test(u)))return;
 e.respondWith((async()=>{const c=await caches.open(BOX);if(LIB.test(u)){const h=await c.match(u);if(h)return h}
  try{const n=await fetch(r);if(n.ok)e.waitUntil(c.put(key(u),n.clone()).catch(()=>{}));return n}
  catch(x){const h=await c.match(key(u))||await c.match(u,{ignoreSearch:true});if(h)return h;throw x}})())});
