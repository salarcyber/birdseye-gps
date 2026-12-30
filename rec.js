"use strict";
/* Drive recorder. Off until it is turned on in Settings. During a drive to a place it writes down what the phone's GPS and motion sensors said,
   and what the app showed and said at that moment. "That was wrong" (hey.js, or the button that comes up with a tap) marks the spot.
   Drives stay in this phone's storage. The only way out is the Send button. Keys, the photo and the driver's name are never written down.
   This file only watches: it changes nothing about how the app drives. Loaded after hey.js.

   One line for each thing, as JSON: [what, milliseconds since the start, ...]
   g gps reading      m motion sensors, one second   c compass        r route in use    w roads near the route
   a where the app put the car, once a second        s big sign       v line spoken     q line asked for
   t message          x something happened           k "that was wrong"                 e error in the app */
window.DREC=(()=>{
S.rec??=false;S.recEar??=true;
const FMT=1,KEEP=30,ROOM=60e6,DB='drives';
Object.assign(FA,{'Drive recorder':'ضبط رانندگی','Record my drives':'رانندگی‌هایم را ضبط کن','Saves what the GPS saw and what the app showed, so a mistake can be found and fixed. Stays on this phone unless you send it':'آنچه جی‌پی‌اس دید و برنامه نشان داد ذخیره می‌شود تا اشتباه‌ها پیدا و درست شوند. فقط در همین گوشی می‌ماند، مگر خودتان بفرستید',
'Say “that was wrong” to mark a mistake':'بگویید «اشتباه بود» تا اشتباه ثبت شود','What you say in the next few seconds is saved with it. The microphone listens only while you drive, and may quiet your music and use more battery':'حرف‌های چند ثانیهٔ بعد هم با آن ذخیره می‌شود. میکروفون فقط هنگام رانندگی گوش می‌دهد و شاید صدای موسیقی کم شود و باتری بیشتری مصرف کند',
'That was wrong':'اشتباه بود','Mistake marked':'اشتباه ثبت شد','Send':'فرستادن','Send now':'حالا بفرستید','Getting it ready':'در حال آماده شدن','Delete all':'حذف همه','No drives yet. The next one you start is recorded.':'هنوز چیزی نیست. رانندگی بعدی ضبط می‌شود.',
'A drive you send shows your exact route and times, including where you started.':'رانندگی‌ای که می‌فرستید مسیر دقیق و ساعت‌ها را نشان می‌دهد، از جمله جایی که راه افتادید.','This phone can’t save drives':'این گوشی نمی‌تواند رانندگی را ذخیره کند','Couldn’t open that drive':'این رانندگی باز نشد','Drive deleted':'رانندگی حذف شد','Close':'بستن','The file shows your exact route and times.':'این فایل مسیر دقیق و ساعت‌ها را نشان می‌دهد.'});

/* ---------- storage ---------- */
let dbP=null;const db=()=>dbP||=new Promise((ok,no)=>{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>{q.result.createObjectStore('meta',{keyPath:'id'});q.result.createObjectStore('bits')};q.onsuccess=()=>{q.result.onclose=()=>dbP=null;ok(q.result)};q.onerror=()=>no(q.error)}).catch(e=>{dbP=null;throw e});
async function tx(mode,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction(['meta','bits'],mode);let r;t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error);r=fn(t.objectStore('meta'),t.objectStore('bits'))})}
const range=id=>IDBKeyRange.bound([id,0],[id,1e9]);
const all=async()=>(await tx('readonly',m=>m.getAll())).sort((a,b)=>b.id-a.id);
const drop=ids=>tx('readwrite',(m,b)=>{for(const id of ids){m.delete(id);b.delete(range(id))}});
/* room for the newest ones. Drives without a mark go first */
async function tidy(){const L=(await all()).filter(d=>d.id!==D?.id);let n=L.length,z=L.reduce((a,d)=>a+d.z,0);const out=[];for(const d of[...L].reverse().sort((a,b)=>!!a.k.length-!!b.k.length)){if(n<=KEEP&&z<=ROOM)break;out.push(d.id);n--;z-=d.z}if(out.length)await drop(out)}

/* ---------- write down ---------- */
let D=null,PRE=null,buf=[],seq=0,saveT=0,chain=Promise.resolve(),lastR=null,lastSign='',lastRoads=null,waysR=null,ways=new Set,M=[],mt=0,ct=0,cv=null,at0=0,lastP=null;
const n2=(v,k)=>v==null||!isFinite(v)?null:Math.round(v*k)/k,now=()=>Date.now()-D.id;
/* PRE: what the app says while it is starting the drive, a moment before the recording begins */
const put=(k,...v)=>{if(D)buf.push(JSON.stringify([k,now(),...v]));else PRE?.push([k,...v])};
function flush(){if(!D||!buf.length)return chain;const t=buf.join('\n'),d=D,i=seq++;buf=[];d.z+=t.length;d.e=Date.now();const meta={...d,k:[...d.k]};
 return chain=chain.then(()=>tx('readwrite',(m,b)=>{m.put(meta);b.put(t,[d.id,i])})).catch(e=>{console.warn('recorder',e);if(D===d){halt();toast('This phone can’t save drives')}})}
/* what is only worked out from the rest, or drawn, is left out of a saved route */
const SKIP=new Set(['cum','bl','blk','ah','ahk','svg','span','sd','sdK','ang','done','go','ml','lr','lk','li']);
const slim=r=>{const cut=(k,v)=>k&&(SKIP.has(k)||v===r)||typeof v==='function'?undefined:v;try{return JSON.parse(JSON.stringify(r,cut))}catch{/* something new on it that points in a circle: the parts that matter */
 const{coords,len,dur,limits,names,jams,live,toll}=r;return JSON.parse(JSON.stringify({coords,len,dur,limits,names,jams,live,toll,steps:r.steps.map(({at,in:i,icon,text,name,lanes})=>({at,in:i,icon,text,name,lanes}))}))}};
function newRoute(){if(route===lastR)return;lastR=route;if(!route)return;try{put('r',slim(route),{pn:n2(pn,10)})}catch(e){put('e','route '+e.message)}waysR=null}
/* roads the app knew, the ones along the route. Lane advice is worked out from these, and the map may have changed by the time a drive is looked at */
function newRoads(){if(ROADS===lastRoads&&route===waysR||!route||!ROADS.length)return;if(ROADS!==lastRoads)put('x','roads',ROADS.length,roadC&&roadC.map(v=>n2(v,1e5)));lastRoads=ROADS;waysR=route;
 const C=.001,cell=(x,y)=>Math.round(x/C)+','+Math.round(y/C),near=new Set;for(let d=0;d<=route.len;d+=60){const q=at(d).q;for(const i of[-1,0,1])for(const j of[-1,0,1])near.add(cell(q[0]+i*C,q[1]+j*C))}
 const L=[];for(const r of ROADS){const id=r.g[0]+'|'+r.g.at(-1)+'|'+r.g.length;if(ways.has(id))continue;let hit=false;for(let i=0;i<r.g.length&&!hit;i++){const a=r.g[i],b=r.g[i+1]||a,k=Math.max(1,Math.ceil(dist(a,b)/80));for(let j=0;j<k&&!hit;j++)hit=near.has(cell(a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k))}
  if(hit){ways.add(id);L.push([r.t,r.g])}}
 if(L.length)put('w',L)}
const txt=id=>{const e=$(id);return!e||e.hidden?'':e.textContent.replace(/\s+/g,' ').trim()};
function sign(){const L=$('lanes'),s={m:$('turn').hidden?'hidden':$('turn').className,act:txt('tact'),name:txt('tname'),lanes:L.hidden?'':[...L.querySelectorAll('span')].map(e=>e.classList.contains('on')?1:0).join(''),why:L.hidden?'':[...L.querySelectorAll('p')].map(e=>e.textContent).join(' / '),skip:txt('skip'),then:txt('then'),cue:txt('tcue'),here:txt('here'),alert:txt('alert').replace(/[\d.,]+ ?(ft|mi|m|km)$/,'')},k=JSON.stringify(s);
 if(k===lastSign)return;lastSign=k;put('s',{...s,d:txt('tdist'),pn:n2(pn,10)})}
/* the lane the line is in at the car, and 50 to 800 meters ahead: shows how early it moved over */
const lane=p=>{try{const l=window.RIDE?.laneAt?.(p);return l?l.lane+1+'/'+l.n:''}catch{return''}};
function state(){if(!pos||!show)return;put('a',n2(pn,10),n2(offD,10),n2(vNow(),100),[n2(show[0],1e6),n2(show[1],1e6)],Math.round((showH+360)%360),limitHere||0,[0,50,100,200,400,800].map(d=>lane(pn+d)),(off?1:0)+(follow?0:2)+(S.mute?4:0),fps())}
/* pictures a second: a phone that falls behind shows the car late */
let pics=0,picT=0;const pic=()=>{if(!D)return;pics++;requestAnimationFrame(pic)},fps=()=>{const t=performance.now(),v=Math.round(pics*1000/Math.max(1,t-picT));pics=0;picT=t;return v};
function tick(){if(!D)return;if(!driving||sim)return end('stopped');newRoute();sign();const t=Date.now();if(t-at0>950){at0=t;state();if(lastRoads!==ROADS||waysR!==route)newRoads()}if(t-saveT>5000){saveT=t;feelOut();flush()}}
/* ten readings a second are enough to follow every turn and stop. Each is the average of what came in, so nothing is lost in between */
let acc6=null;function feel(e){if(!D)return;const r=e.rotationRate,g=e.accelerationIncludingGravity,c=e.acceleration;if(!r||!g||r.alpha==null||g.x==null)return;const t=performance.now(),v=[r.alpha,r.beta,r.gamma,g.x,g.y,g.z,c?.x??NaN,c?.y??NaN,c?.z??NaN];
 if(!acc6)acc6={t,n:0,s:v.map(()=>0)};acc6.n++;v.forEach((x,i)=>acc6.s[i]+=x);if(t-acc6.t<95)return;const n=acc6.n;M.push([now(),...acc6.s.map((x,i)=>isFinite(x)?Math.round(x/n*(i<3?10:100)):null)]);acc6=null;if(M.length>=10)feelOut()}
function feelOut(){if(!M.length||!D)return;const t0=M[0][0];buf.push(JSON.stringify(['m',t0,M.map(([t,...v])=>[t-t0,...v])]));M=[]}
function turnTo(e){if(!D)return;const h=e.webkitCompassHeading??(e.absolute&&e.alpha!=null?360-e.alpha:null),t=Date.now();if(h==null||isNaN(h)||t-ct<1000||cv!=null&&Math.abs(adiff(cv,h))<3)return;ct=t;cv=h;put('c',Math.round(h),n2(e.webkitCompassAccuracy,1))}

function start(){if(D)end('restarted');if(!S.rec||sim||!driving)return;const id=Date.now();D={id,s:id,e:id,m:0,z:0,k:[],to:String(dest?.n||'').slice(0,80),sent:0};buf=[];seq=0;saveT=id;lastR=lastRoads=waysR=null;lastSign='';ways=new Set;M=[];acc6=null;cv=null;at0=0;lastP=null;
 const s={};for(const k of['lang','vlang','metric','look','char','focus','easy','mute','voice','tolls','zoom','flat','bar','car','theme','real','street','over'])s[k]=S[k];
 put('h',{f:FMT,start:id,zone:-new Date(id).getTimezoneOffset(),app:[...document.scripts].map(e=>e.getAttribute('src')).filter(x=>/^[a-z-]+\.js/.test(x||'')).join(' '),ua:navigator.userAgent,native:!!window.NATIVE,w:innerWidth,h:innerHeight,set:s,lat:LAT,ymode:YM,live:!!KEY,dest:{n:dest?.n,p:dest?.p,s:dest?.s},pos,hdg:n2(hdg,10)});
 addEventListener('devicemotion',feel);addEventListener('deviceorientation',turnTo);addEventListener('deviceorientationabsolute',turnTo);document.body.classList.add('rec');pics=0;picT=performance.now();requestAnimationFrame(pic);for(const p of PRE||[])put(...p);newRoute();sign();flush();tidy().catch(()=>{})}
function halt(){removeEventListener('devicemotion',feel);removeEventListener('deviceorientation',turnTo);removeEventListener('deviceorientationabsolute',turnTo);document.body.classList.remove('rec');D=null;buf=[];M=[]}
/* a start that went nowhere isn't kept */
function end(why){if(!D)return chain;const d=D;state();feelOut();put('x','end',why);const c=flush();halt();offerAt=0;return c.then(()=>{if(!d.k.length&&d.m<150)return drop([d.id])}).then(()=>{if(!$('sheet').hidden)paint();return offer(true)}).catch(()=>{})}

/* ---------- watch the app ---------- */
{const base=gps;gps=g=>{if(D&&!sim){const c=g.coords,t=Date.now(),p=[c.longitude,c.latitude];put('g',n2(p[0],1e7),n2(p[1],1e7),n2(c.accuracy,10),n2(c.speed,100),n2(c.heading,10),Math.abs(g.timestamp-t)<60000?Math.round(g.timestamp-t):null);if(c.accuracy<35){if(!lastP)lastP=p;else{const m=dist(lastP,p);if(m>12){if(m<3000)D.m+=m;lastP=p}}}}base(g);if(D)tick()}}
{const base=begin;begin=x=>{PRE=x?null:[];try{base(x);start()}finally{PRE=null}}}
{const base=stop;stop=k=>{const d=D;if(d)sign();base(k);if(d)end(k?'arrived':'stopped')}}
{const base=reroute;reroute=(m,h)=>{if(D&&!busy)put('x','reroute',m||'',h?1:0);return base(m,h)}}
{const base=toast;toast=(...a)=>{put('t',String(a[0]));return base(...a)}}
{const base=say;say=t=>{put('q',t);return base(t)}}
{const base=sayFa;sayFa=(i,n)=>{put('q',i.join(' '),n||'');return base(i,n)}}
addEventListener('error',e=>put('e',String(e.message).slice(0,200),(e.filename||'').split('/').pop()+':'+e.lineno));addEventListener('unhandledrejection',e=>put('e',String(e.reason?.message||e.reason).slice(0,200)));
document.addEventListener('visibilitychange',()=>{if(!D)return;put('x',document.hidden?'hidden':'visible');if(document.hidden){feelOut();flush()}});addEventListener('pagehide',()=>{feelOut();flush()});
setInterval(tick,250);

/* ---------- "that was wrong" ---------- */
let mark=null;
function wrong(how,note=''){if(!D)return false;const k={t:now(),how,note:note.slice(0,300),p:pos&&pos.map(v=>n2(v,1e6)),pn:n2(pn,10),sign:[txt('tact'),txt('tdist'),txt('tname')].filter(Boolean).join(', ')};D.k.push(k);mark=k;put('k',k);state();feelOut();flush();beep(900,60);
 toast('Mistake marked',()=>{const i=D?.k.indexOf(k)??-1;if(i<0)return;D.k.splice(i,1);if(mark===k)mark=null;put('x','unmark',k.t);flush();toast('Removed')});return true}
/* more of the same sentence arrives while it is still being said */
function note(t){if(!D||!mark||t.length<=mark.note.length)return;mark.note=t.slice(0,300);put('x','note',mark.t,mark.note)}

/* ---------- send ---------- */
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s).replace(/.{1,2000}/g,'$&\n')};
const len=m=>(m/MI).toFixed(1)+' miles',when=t=>new Date(t).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
async function pack(id){if(D?.id===id)await flush();const d=await tx('readonly',m=>m.get(id)),bits=await tx('readonly',(m,b)=>b.getAll(range(id)));if(!d||!bits.length)throw Error('empty');const raw=bits.join('\n')+'\n';let body,kind='text';
 if(window.CompressionStream){const s=new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'));body=b64(new Uint8Array(await new Response(s).arrayBuffer()));kind='gzip+base64'}else body=raw;
 const p=n=>String(n).padStart(2,'0'),s=new Date(d.s),mm=t=>Math.floor(t/60000)+':'+p(Math.floor(t/1000)%60);
 const head=['Salar’s GPS drive recording '+FMT,when(d.s)+', '+len(d.m)+', '+Math.max(1,Math.round((d.e-d.s)/60000))+' min',d.k.length+' marked as wrong',...d.k.map(k=>'  at '+mm(k.t)+(k.sign?' | sign: '+k.sign:'')+(k.note?' | said: '+k.note:'')),'data: '+kind,''].join('\n');
 return new File([head+body],`drive-${s.getFullYear()}-${p(s.getMonth()+1)}-${p(s.getDate())}-${p(s.getHours())}${p(s.getMinutes())}.txt`,{type:'text/plain'})}
/* the phone only opens its share menu right after a tap. If getting the file ready took too long, the button asks for one more */
const ready=new Map;async function send(id,b){const old=b.textContent;let f=ready.get(id);if(!f){b.disabled=true;b.textContent=tr1('Getting it ready');try{f=await pack(id)}catch(e){console.warn('recorder',e);b.disabled=false;b.textContent=old;return toast('Couldn’t open that drive')}b.disabled=false;ready.set(id,f)}
 if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name==='NotAllowedError'){b.textContent=tr1('Send now');return}ready.delete(id);b.textContent=tr1('Send');return}}
 else{const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
 ready.delete(id);b.textContent=tr1('Send');await tx('readwrite',m=>{const q=m.get(id);q.onsuccess=()=>{if(q.result)m.put({...q.result,sent:Date.now()})};return q}).catch(()=>{});offer(true)}

/* ---------- screen ---------- */
const tr1=t=>S.lang==='fa'?tr(t):t;
document.head.insertAdjacentHTML('beforeend',`<style>
#wrong{display:none}.rec.drive.tools:not(.asking) #wrong{display:flex;align-items:center;justify-content:center;gap:8px;min-height:50px;font-size:19px;line-height:1.05}
#wrong::before{content:"";flex:none;width:12px;height:12px;border-radius:50%;background:#ff3b30;margin-top:-4px}
.rec.drive.tools:not(.easy):not(.asking) #wrong{grid-row:2;grid-column:1/4}.rec.drive.tools:not(.easy):not(.asking) #end{grid-column:4/-1}
.rec.easy.drive.tools:not(.asking) #trip:not([hidden]){flex-wrap:wrap}.rec.easy.drive.tools #trip #wrong{order:3;flex:1 0 100%}.rec.easy.drive.tools #trip>span{flex:1}
#wr{display:flex;gap:8px;align-items:center;padding-bottom:10px}#wr[hidden]{display:none}#wr span{flex:1;font-weight:800;font-size:19px;line-height:1.15}#wr small{display:block;font-weight:500;font-size:14px;line-height:1.25;margin-top:3px}#wr .btn{min-height:52px;padding:3px 18px 0;font-size:19px}
.fa #wr{direction:rtl}.replaying #wr{visibility:hidden}
#drives .src{display:flex;align-items:center;gap:8px}#drives .src span{flex:1;min-width:0}#drives .src b,#drives .src small{display:block}#drives .btn{flex:none;padding-left:14px;padding-right:14px}#drives p{margin:6px 0}
</style>`);
{const b=document.createElement('button');b.type='button';b.className='btn';b.id='wrong';b.textContent='That was wrong';b.onclick=()=>wrong('tap');$('end').before(b);
 const w=document.createElement('div');w.id='wr';w.hidden=true;w.innerHTML='<span></span><button class="btn go" type="button">Send</button><button class="ic" type="button" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>';$('dash').prepend(w)}
const count=n=>S.lang==='fa'?fd(n)+' اشتباه ثبت شد':n===1?'1 mistake marked':n+' mistakes marked';
/* after a drive with a mark: one line, once the car stands still */
let last=null,offerAt=0;async function offer(fresh){if(fresh)last=S.rec?(await all().catch(()=>[]))[0]||null:null;const h=!(last&&last.k.length&&!last.sent&&!last.no&&!D&&!driving&&!dest&&!RPL&&spd<1.5&&Date.now()-last.e<432e5),w=$('wr');if(!h&&offerAt!==last.id){offerAt=last.id;const s=w.firstElementChild;s.textContent=count(last.k.length);const i=document.createElement('small');i.textContent=tr1('The file shows your exact route and times.');s.append(i);w.children[1].textContent=tr1('Send')}if(w.hidden!==h)w.hidden=h}
$('wr').children[1].onclick=e=>last&&send(last.id,e.currentTarget);
$('wr').children[2].onclick=()=>{if(!last)return;last.no=1;const id=last.id;tx('readwrite',m=>{const q=m.get(id);q.onsuccess=()=>{if(q.result)m.put({...q.result,no:1})};return q}).catch(()=>{});offer()};
setInterval(()=>offer(),1000);offer(true);

const box=document.createElement('div');box.innerHTML='<h3>Drive recorder</h3><label class="sw"><span>Record my drives<small>Saves what the GPS saw and what the app showed, so a mistake can be found and fixed. Stays on this phone unless you send it</small></span><input type="checkbox" id="s_rec"></label><label class="sw" id="recEarRow"><span>Say “that was wrong” to mark a mistake<small>What you say in the next few seconds is saved with it. The microphone listens only while you drive, and may quiet your music and use more battery</small></span><input type="checkbox" id="s_recEar"></label><div id="drives"></div>';
$('s_focus').closest('label').previousElementSibling.before(box);
async function paint(){$('recEarRow').hidden=!S.rec;$('s_rec').checked=S.rec;$('s_recEar').checked=S.recEar;const L=await all().catch(()=>[]),B=$('drives');B.textContent='';if(!L.length&&!S.rec)return;const p=document.createElement('p');p.textContent=L.length?'A drive you send shows your exact route and times, including where you started.':'No drives yet. The next one you start is recorded.';B.append(p);
 for(const d of L){if(d.id===D?.id)continue;const r=document.createElement('div');r.className='src';const s=document.createElement('span'),b=document.createElement('b'),i=document.createElement('small'),go=document.createElement('button'),x=document.createElement('button');b.textContent=new Date(d.s).toLocaleString(S.lang==='fa'?'fa-IR':[],{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});i.textContent=(S.lang==='fa'?fd(fmtD(d.m).replace(/[a-z]+$/,u=>UN[u]||u)):fmtD(d.m))+(d.k.length?(S.lang==='fa'?'، ':', ')+count(d.k.length):'');if(d.k.length)i.style.fontWeight=800;s.append(b,i);
  go.className='btn'+(d.k.length&&!d.sent?' go':'');go.type=x.type='button';go.textContent='Send';go.onclick=()=>send(d.id,go);x.className='btn';x.textContent='Delete';x.onclick=async()=>{await drop([d.id]).catch(()=>{});ready.delete(d.id);toast('Drive deleted');paint();offer(true)};r.append(s,go,x);B.append(r)}
 if(L.length>1){const a=document.createElement('button');a.className='btn';a.type='button';a.textContent='Delete all';let sure=0;a.onclick=async()=>{if(Date.now()-sure>4000){sure=Date.now();a.textContent=S.lang==='fa'?'همه حذف شود؟ دوباره بزنید':'Delete all? Tap again';return}await drop((await all()).filter(d=>d.id!==D?.id).map(d=>d.id));ready.clear();paint();offer(true)};B.append(a)}
 if(S.lang==='fa')trAll(B)}
{const base=$('gear').onclick;$('gear').onclick=e=>{base?.call($('gear'),e);paint()}}
$('s_rec').onchange=async e=>{const on=S.rec=e.target.checked;save('set',S);if(on){try{await db()}catch{S.rec=false;save('set',S);toast('This phone can’t save drives');return paint()}if(driving&&!sim)start();if(S.recEar&&window.HEY?.ask()===false){S.recEar=false;save('set',S)}}else if(D)end('turned off');paint()};
$('s_recEar').onchange=e=>{S.recEar=e.target.checked;if(S.recEar&&window.HEY?.ask()===false)S.recEar=e.target.checked=false;save('set',S)};
if(S.lang==='fa'){trAll(box);trAll($('wrong'));trAll($('wr'))}paint();
return{wrong,note,voice:x=>put('v',x.t||(x.ids||[]).join(' '),x.k),pack,all,drop,get ears(){return!!(S.rec&&S.recEar&&D)},get on(){return!!D},get now(){return D}}})();
