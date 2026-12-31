"use strict";
/* Several stops in one trip. The app always drives to one place at a time (dest); this keeps the ones after it.
   At each stop a single big button starts the next leg, so the first move out of the parking lot is worked out from where the car is parked.
   The list survives closing the app. */
window.TRIP=(()=>{
const T={'Add a stop':'افزودن توقف','Fastest order':'سریع‌ترین ترتیب','The first stop stays first.':'توقف اول همیشه اول می‌ماند.','Next stop':'توقف بعدی','Go':'برو','Skip':'رد کن','End trip':'پایان سفر','8 stops is the most for one trip.':'هر سفر حداکثر ۸ توقف دارد.','Already in the fastest order':'همین حالا سریع‌ترین ترتیب است','Now in the fastest order':'به سریع‌ترین ترتیب چیده شد','Move up':'یکی بالاتر','Remove':'حذف','Last stop':'توقف آخر','Stop added':'توقف اضافه شد'};
Object.assign(FA,Object.fromEntries(Object.entries(T).filter(([k])=>!(k in FA))));
{const base=tr;tr=t=>{const k=t.trim();let m;if(m=k.match(/^Stop (\d+) of (\d+)$/))return`توقف ${fd(m[1])} از ${fd(m[2])}`;if(m=k.match(/^All (\d+) stops: about (.+) of driving$/))return`هر ${fd(m[1])} توقف: حدود ${base(m[2])} رانندگی`;return base(t)}}
const MAX=8,DAY=43200000;let later=[],count=0,inner=false,arriving=false,wait=false,pins=[],sumN=0;
const slim=i=>({n:i.n,a:i.a||'',p:i.p,...(i.s!==undefined?{s:i.s}:{}),...(i.addr?{addr:i.addr}:{}),...(i.own?{own:1}:{})});
const all=()=>[...(dest?[dest]:[]),...later];
function keep(){const L=all();save('trip',later.length||count&&L.length?{L:L.map(slim),count,t:Date.now()}:null)}
document.head.insertAdjacentHTML('beforeend',`<style>#stops{margin-top:12px}#stops ol{list-style:none;margin:0 0 8px;padding:0;max-height:30vh;overflow:auto}#stops li{display:flex;align-items:center;gap:10px;min-height:52px;border-top:1px solid var(--line)}#stops li:first-child{border:0}#stops i,.stopn{flex:none;width:34px;height:34px;border-radius:50%;background:rgb(var(--n));color:var(--on);display:grid;place-items:center;font:900 19px/1 Overpass,Arial,sans-serif;font-style:normal;padding-top:3px}
.stopn{border:3px solid #fff;box-shadow:0 2px 6px #000a}#stops b{flex:1;font-size:18px;line-height:1.15;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}#stops .ic{width:44px;height:48px}#stops .two{display:flex;gap:8px}#stops .two .btn{flex:1;font-size:17px}#stops p{margin:0 0 8px;font-weight:700;font-size:17px}
#nextup h2{margin:0;font-size:28px;font-weight:900;line-height:1.1}#nextup small{display:block;color:var(--dim);font-size:17px;font-weight:700}#nextup .btn.go{width:100%;min-height:76px;font-size:30px;margin-top:12px}#nextup div{display:flex;gap:8px;margin-top:8px}#nextup div .btn{flex:1}.fa #nextup,.fa #stops{direction:rtl}#stopof{display:block;font-weight:700}#stopof:empty{display:none}.onward #rp,.onward #arr .d{display:none!important}</style>`);
$('card').querySelector('.row').insertAdjacentHTML('beforebegin','<div id="stops"></div>');
$('card').insertAdjacentHTML('afterend','<div id="nextup" hidden><small id="nlab"></small><h2 id="nname" dir="auto"></h2><small id="naddr" dir="auto"></small><button type="button" class="btn go" id="ngo">Go</button><div><button type="button" class="btn" id="nskip">Skip</button><button type="button" class="btn" id="nend">End trip</button></div></div>');
$('left').insertAdjacentHTML('afterend','<small id="stopof"></small>');

/* ---------- the order ---------- */
/* driving times between all points in seconds: from the free route server, or straight lines when it doesn't answer */
async function times(P){try{const j=await get('https://router.project-osrm.org/table/v1/driving/'+P.map(p=>p.map(v=>v.toFixed(5)).join()).join(';')+'?annotations=duration',{},9000);if(j.durations?.length===P.length)return{M:j.durations.map((r,a)=>r.map((v,b)=>v??dist(P[a],P[b])/11)),real:true}}catch{}
 return{M:P.map(a=>P.map(b=>dist(a,b)/11)),real:false}}
const sum=(M,o)=>o.reduce((t,x,i)=>t+M[i?o[i-1]:0][x],0);
/* the first stop stays first: for deliveries that is the pickup. Every order of the rest is tried */
function best(M){const n=M.length-1;let b=null,bt=1e12;const go=(o,left,t)=>{if(t>=bt)return;if(!left.length){b=o;bt=t;return}for(const x of left)go([...o,x],left.filter(y=>y!==x),t+M[o.at(-1)][x])};go([1],[...Array(n-1).keys()].map(i=>i+2),M[0][1]);return b}
async function sort(){const L=all(),{M}=await times([pos,...L.map(i=>i.p)]);if(L.some((x,i)=>all()[i]!==x)||driving)return;const o=best(M),now=L.map((_,i)=>i+1);if(sum(M,o)>sum(M,now)-20)return toast('Already in the fastest order');later=o.slice(1).map(i=>L[i-1]);keep();paint();toast('Now in the fastest order')}

/* ---------- route screen ---------- */
async function put(L){later=L.slice(1);if(L[0]!==dest){inner=true;try{const r=pick(L[0]);inner=false;await r}finally{inner=false}}keep();paint()}
function add(){if(all().length>=MAX)return toast('8 stops is the most for one trip.');PLACES.ask('Type a place, then tap it',i=>{later.push(slim(i));keep();paint();chrome();toast('Stop added')},false)}
const SV={up:'<svg viewBox="0 0 24 24"><path d="M12 20V5M5 12l7-7 7 7"/></svg>',x:'<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>'};
function paint(){const B=$('stops'),L=all();B.textContent='';
 pins.forEach(m=>m.remove());pins=[];if(ready&&later.length)later.forEach((x,i)=>{const e=document.createElement('div');e.className='stopn';e.textContent=i+2+(wait?-1:0);pins.push(new maplibregl.Marker({element:e}).setLngLat(x.p).addTo(map))});
 $('stopof').textContent=driving&&(later.length||count)?`Stop ${count+1} of ${count+L.length}`:'';
 if(later.length){const o=document.createElement('ol');L.forEach((x,i)=>{const l=document.createElement('li'),n=document.createElement('i'),b=document.createElement('b');n.textContent=S.lang==='fa'?fd(i+1):i+1;b.textContent=x.n;b.dir='auto';l.append(n,b);const ic=(k,t,fn)=>{const y=document.createElement('button');y.type='button';y.className='ic';y.setAttribute('aria-label',t+': '+x.n);y.innerHTML=SV[k];y.onclick=fn;l.append(y)};
   if(i)ic('up','Move up',()=>{const Z=all();[Z[i-1],Z[i]]=[Z[i],Z[i-1]];put(Z)});ic('x','Remove',()=>put(all().filter((_,k)=>k!==i)));o.append(l)});B.append(o);
  const p=document.createElement('p');B.append(p);total(p)}
 const w=document.createElement('div');w.className='two';const btn=(t,f)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=t;b.onclick=f;w.append(b)};btn('Add a stop',add);if(L.length>2)btn('Fastest order',sort);B.append(w);
 document.documentElement.style.setProperty('--bar',$('dash').offsetHeight+'px')}
async function total(p){const n=++sumN,L=all();if(!pos||driving)return;const{M,real}=await times([pos,...L.map(i=>i.p)]);if(n!==sumN||!p.isConnected||!real)return;p.textContent=`All ${L.length} stops: about ${fmtT(sum(M,L.map((_,i)=>i+1)))} of driving`}

/* ---------- at a stop ---------- */
function next(){wait=later.length>0;if(wait){$('nlab').textContent=later.length>1?'Next stop':'Last stop';$('nname').textContent=later[0].n;$('naddr').textContent=later[0].a||''}else{count=0}keep();paint();chrome()}
async function go(){if(!pos)return toast('Waiting for GPS');audio();const i=later.shift();wait=false;inner=true;let r;try{r=pick(i)}finally{inner=false}keep();paint();await r;if(dest===i&&route&&!driving&&!$('go').disabled)$('go').click()}
/* a break on the way: drive there first, then on to where the trip was going */
function detour(i){if(!driving||!dest||sim)return;later.unshift(slim(i),slim(dest));arriving=true;try{stop(true)}finally{arriving=false}return go()}
function clear(){later=[];count=0;wait=false;keep();paint();chrome()}
$('ngo').onclick=go;$('nskip').onclick=()=>{later.shift();count++;next()};$('nend').onclick=clear;
/* a place chosen in the search is a new trip; one chosen for this list isn't */
{const base=pick;pick=i=>{if(!inner&&!PLACES.asking){later=[];count=0;wait=false}const r=base(i);if(!inner)keep();paint();return r}}
{const base=begin;begin=x=>{base(x);wait=false;keep();paint()}}
{const base=arrived;arrived=()=>{const cur=dest,was=!!sim;arriving=true;try{base()}finally{arriving=false}
 if(was){if(later.length)put([cur,...later]);return}
 if(later.length){count++;next();window.HOUSE?.frame()}else{count=0;keep();paint()}}}
/* End in the middle of a trip keeps the rest, so nothing has to be typed again. Closing the route screen forgets it */
{const base=stop;stop=k=>{const cur=dest,was=driving,pre=!!sim;base(k);if(arriving)return;if(was&&cur&&later.length){if(pre)return void put([cur,...later]);later.unshift(cur);return next()}clear()}}
{const base=chrome;chrome=()=>{base();$('nextup').hidden=!wait||driving||!!dest;document.body.classList.toggle('onward',!$('nextup').hidden);if(!$('nextup').hidden)$('gauges').hidden=true}}
{const s=load('trip',null);if(s?.L?.length&&Date.now()-s.t<DAY){later=s.L;count=s.count||0;next()}else paint()}
{const base=setLang;setLang=async l=>{const r=base(l);paint();return r}}
if(!ready)map.once('style.load',()=>setTimeout(paint));
return{waiting:()=>wait,all,best,sum,add,sort,go,detour,get left(){return later.length},get count(){return count}}})();
