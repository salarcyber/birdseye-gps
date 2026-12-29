"use strict";
/* Things standing at the road: traffic lights and stop signs, so a turn can be "at the second light", and warnings for schools,
   speed bumps and train tracks. All of it comes from OpenStreetMap, where a light can be missing. A wrong count is worse than none,
   so when a big street crosses the way and no light is mapped there, nothing is counted until the car is past it. */
const LightLook=(()=>{
const SIDE=14,GAP=55,TURN=/^(sharp )?(left|right)$/;
/* where points sit along part of a route */
function on(r,pts,a,b,G,reach=SIDE){const o=[];let i=0,j=r.cum.length-1;while(i<j-1&&r.cum[i+1]<a)i++;while(j>i+1&&r.cum[j-1]>b)j--;
 for(const p of pts){let d=reach,q=null;for(let k=i;k<j;k++){const s=G.segNear(p.p,r.coords[k],r.coords[k+1]);if(s.d<d){d=s.d;q=r.cum[k]+s.t*(r.cum[k+1]-r.cum[k])}}if(q!=null&&q>=a&&q<=b)o.push({q,p})}return o.sort((x,y)=>x.q-y.q)}
/* one crossing often has several mapped lights: one for each side of a divided road */
function groups(L){const o=[];for(const x of L){const g=o.at(-1);if(g&&x.q-g.z<GAP)g.z=x.q;else o.push({a:x.q,z:x.q})}return o}
/* big streets that meet the way without a mapped light */
function unlit(r,a,b,lights,roads,G){const o=[];for(let d=a;d<=b;d+=12){const m=G.at(d,r);
  for(const w of roads){if(!/^(trunk|primary|secondary)$/.test(w.t?.highway||'')||w.t.bridge||w.t.tunnel||m.q[0]<w.box[0]||m.q[0]>w.box[2]||m.q[1]<w.box[1]||m.q[1]>w.box[3])continue;
   for(let i=0;i<w.g.length;i++){if(G.dist(w.g[i],m.q)>9)continue;const u=w.g[i-1]||w.g[i],v=w.g[i+1]||w.g[i];let t=Math.abs(G.adiff(m.h,G.brg(u,v)));t=Math.min(t,180-t);if(t>40&&!lights.some(g=>d>g.a-60&&d<g.z+60)&&!(o.at(-1)>d-60))o.push(d)}}}return o}
/* what stands at this turn. {light,before:[…],unsure:[…]} or {stop,others:[…]} or null */
function look(s,r,data,roads,G,from){if(!TURN.test(s.icon))return null;const a=Math.max(0,from,s.at-1100),b=Math.min(r.len,s.at+28),L=groups(on(r,data.lights,a,b,G)),me=L.find(g=>g.z>s.at-48&&g.a<s.at+28);
 if(me)return{light:true,before:L.filter(g=>g!==me&&g.z<me.a).map(g=>g.z),unsure:unlit(r,a,s.at-60,L,roads,G)};
 const st=on(r,data.stops,Math.max(a,s.at-500),s.at+4,G,9),mine=st.filter(x=>x.q>s.at-34);
 return mine.length?{stop:true,others:st.filter(x=>x.q<=s.at-34).map(x=>x.q)}:null}
/* the words for right now: 1 is the next light, 'stop' a stop sign, null means say nothing */
function now(x,pn){if(!x)return null;if(x.stop)return x.others.some(q=>q>pn+3)?null:'stop';if(x.unsure.some(q=>q>pn-10))return null;const n=x.before.filter(q=>q>pn+3).length+1;return n>3?null:n}
return{look,now,on,groups}})();
if(typeof module!=='undefined')module.exports=LightLook;
else window.ROADSIDE=(()=>{
S.lights??=true;S.roadside??=true;SRC.roadside='Lights, stop signs, schools, speed bumps';
Object.assign(FA,{'Lights, stop signs, schools, speed bumps':'چراغ‌ها، تابلوی ایست، مدرسه و سرعت‌گیر','School ahead':'مدرسه در پیش است','Speed bump':'سرعت‌گیر','Train tracks':'ریل قطار',
'Turns by traffic light':'پیچ‌ها با چراغ راهنما','“Turn left at the second light”. Shown only when the map is sure about every light on the way':'«سر چراغ دوم به چپ بپیچید». فقط وقتی نشان داده می‌شود که نقشه از همهٔ چراغ‌های مسیر مطمئن باشد',
'Schools, speed bumps and train tracks':'مدرسه، سرعت‌گیر و ریل قطار','One short warning before each. Schools only on weekdays, in school hours':'پیش از هرکدام یک هشدار کوتاه. مدرسه فقط روزهای کاری و در ساعت مدرسه'});
{const base=tr;tr=t=>{const m=t.trim().match(/^(\d+) lights nearby$/);return m?fd(m[1])+' چراغ در اطراف':base(t)}}
const LIGHT='<svg viewBox="0 0 24 40" aria-hidden="true"><rect x="2" y="1" width="20" height="38" rx="6" fill="#17130a" stroke="#fff" stroke-width="2"/><circle cx="12" cy="9" r="4.500" fill="#ff4d3d"/><circle cx="12" cy="20" r="4.500" fill="#ffc21a"/><circle cx="12" cy="31" r="4.500" fill="#35d07f"/></svg>',STOP='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 2h14l11 11v14L27 38H13L2 27V13z" fill="#d81f0d" stroke="#fff" stroke-width="3"/><text x="20" y="25" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="12.500" textLength="29" lengthAdjust="spacingAndGlyphs" fill="#fff">STOP</text></svg>';
document.head.insertAdjacentHTML('beforeend',`<style>#tcue{display:inline-flex;align-items:center;gap:8px;margin-top:7px;padding:5px 12px 4px 8px;border-radius:10px;background:#17130a;color:#fff;font-weight:900;font-size:22px;line-height:1.1}#tcue[hidden]{display:none}#tcue svg{height:30px;width:auto;flex:none}
#turn.now #tcue{margin-top:4px}.easy #tcue{font-size:28px}.easy #tcue svg{height:38px}.nv #tcue{align-self:flex-start;border:1.5px solid rgb(var(--n))}.easy.drive:not(.tools) #turn:is(.far,.mid) #tcue{font-size:min(8vw,4.500vh)}
#extra.school{border-color:#ffe14d;background:#5a4b00}#extra.bump{border-color:#ffb02e;background:#4a3000}#extra.rail{border-color:#fff;background:#7a1408}
@media(orientation:landscape) and (max-height:520px){#tcue,.easy #tcue{font-size:18px;margin-top:3px;padding:3px 9px 2px 6px}#tcue svg,.easy #tcue svg{height:22px}}</style>`);
$('tdist').insertAdjacentHTML('afterend','<div id="tcue" hidden></div>');

/* ---------- what is on the map around the car ---------- */
let D={lights:[],stops:[],bumps:[],rails:[],schools:[]},C=null,busy=false,rest=0,ver=0;
async function load1(){if(busy||!pos||!(S.lights||S.roadside)||Date.now()<rest||C&&dist(C,pos)<1500||document.hidden||roadBusy)return;busy=true;const c=pos.slice(),a=c[1].toFixed(5)+','+c[0].toFixed(5);
 try{const e=await overpass(`[out:json][timeout:20];(node[highway~"^(traffic_signals|stop)$"](around:3200,${a});node[traffic_calming~"^(bump|hump|cushion|table)$"](around:2600,${a});node[railway=level_crossing](around:3200,${a});nwr[amenity=school](around:2600,${a}););out tags geom;`),n={lights:[],stops:[],bumps:[],rails:[],schools:[]};
  for(const x of e){const t=x.tags||{};if(t.amenity==='school'){const g=x.geometry?x.geometry.map(p=>[p.lon,p.lat]):x.lat!=null?[[x.lon,x.lat]]:(x.members||[]).flatMap(m=>m.role!=='inner'&&m.geometry?m.geometry.map(p=>[p.lon,p.lat]):[]);if(g.length)n.schools.push({g});continue}
   if(x.lat==null)continue;const o={p:[x.lon,x.lat]};(t.highway==='traffic_signals'?n.lights:t.highway==='stop'?n.stops:t.railway?n.rails:n.bumps).push(o)}
  D=n;C=c;ver++;stat('roadside',true,D.lights.length+' lights nearby')}
 catch{stat('roadside',false,'Busy, retrying');rest=Date.now()+25000}finally{busy=false}}
setInterval(load1,2000);

/* ---------- turns ---------- */
const G={at,segNear,adiff,brg,dist,move};
/* the whole way to the turn has to be inside the loaded area, or a light could be missing from the count */
const inside=s=>C&&dist(C,at(s.at).q)<2900&&dist(C,pos)<2900;
function cue(s,d){if(!S.lights||!route||d>900||!TURNS(s)||!inside(s))return null;const k=ver+'/'+ROADS.length;if(s.lk!==k||s.lr!==route){s.lk=k;s.lr=route;const i=route.steps.indexOf(s);try{s.li=LightLook.look(s,route,D,ROADS,G,Math.max(0,Math.min(pn,route.steps[i-1]?.at||0)))}catch(e){console.warn(e);s.li=null}}
 const n=LightLook.now(s.li,pn);return n==='stop'&&d>400?null:n}
const TURNS=s=>/^(sharp )?(left|right)$/.test(s.icon);
const EN={1:'Next light',2:'2nd light',3:'3rd light',stop:'Stop sign'},F={1:'چراغ بعدی',2:'چراغ دوم',3:'چراغ سوم',stop:'تابلوی ایست'};
/* on the sign: a small picture and two words */
function sign(n,close){const e=$('tcue'),k=n?n+S.lang+(close&&n===1?'x':''):'';if(e.dataset.k===k)return;e.dataset.k=k;e.hidden=!n;if(!n)return void(e.textContent='');e.innerHTML=n==='stop'?STOP:LIGHT;const b=document.createElement('span');b.textContent=S.lang==='fa'?(close&&n===1?'همین چراغ':F[n]):close&&n===1?'This light':EN[n];e.append(b)}
/* spoken, before the turn itself. These exact words are recorded for the voice characters */
const say1=(n,close)=>!n?'':n==='stop'?(close?'at this stop sign, ':'at the stop sign, '):close&&n===1?'at this light, ':`at the ${['','next','second','third'][n]} light, `;
const fa1=(n,close)=>!n?[]:n==='stop'?['stopsign']:[close&&n===1?'light0':'light'+n];

/* ---------- schools, speed bumps, train tracks ---------- */
const told=new Map,fresh=(k,ms)=>{const t=told.get(k);return!t||Date.now()-t>ms};
const schoolTime=(d=new Date)=>{const h=d.getHours()+d.getMinutes()/60;return d.getDay()>0&&d.getDay()<6&&d.getMonth()!==6&&h>=6.5&&h<17};
function next(L,max,reach){let b=null;for(const x of L){const m=ahead(x.p,max,reach,14);if(m!=null&&(!b||m<b.m))b={x,m}}return b}
let near=[],nearAt=0;
/* the closest edge of each school's grounds. The warning ends when the car gets there */
function schools(){if(performance.now()-nearAt<900)return near;nearAt=performance.now();near=[];for(const s of D.schools){let b=null;for(let i=0;i<s.g.length;i++){const a=s.g[i],c=s.g[i+1]||a;if(dist(a,pos)>900&&dist(c,pos)>900)continue;for(let k=0;k<=4;k++){const p=[a[0]+(c[0]-a[0])*k/4,a[1]+(c[1]-a[1])*k/4],m=ahead(p,320,45,30);if(m!=null&&(!b||m<b.m))b={x:{p:s.g[0]},m}}}if(b&&b.m>12)near.push(b)}return near}
function tellOnce(kind,p,en,ids,every=0){const k=kind+p.map(v=>v.toFixed(3));if(!fresh(k,600000)||every&&!fresh(kind,every))return;if(window.speechSynthesis?.speaking||faTalking())return;told.set(k,Date.now());told.set(kind,Date.now());talk(en,ids)}
function warn(){if(!S.roadside||!pos||spd<3)return null;
 const r=next(D.rails,380,16);if(r){tellOnce('rail',r.x.p,'Train tracks ahead. Look both ways',['rail']);return{k:'rail',t:'Train tracks',m:r.m}}
 if(schoolTime()&&spd>5){const s=schools().sort((a,b)=>a.m-b.m)[0];if(s){tellOnce('school',s.x.p,'School ahead. Watch for children',['school']);return{k:'school',t:'School ahead',m:s.m}}}
 /* a street can have a dozen bumps: each one shows, but it is only spoken again after two quiet minutes */
 const b=next(D.bumps,160,9);if(b){tellOnce('bump',b.x.p,'Speed bump ahead',['bump'],120000);told.set('bump',Date.now());return{k:'bump',t:'Speed bump',m:b.m}}
 return null}

/* ---------- Settings ---------- */
{const add=(k,a,b,ref)=>{const l=document.createElement('label');l.className='sw';l.innerHTML=`<span>${a}<small>${b}</small></span><input type="checkbox" id="s_${k}">`;$(ref).closest('label').after(l);const e=$('s_'+k);e.checked=S[k];e.onchange=()=>{S[k]=e.checked;save('set',S)};if(S.lang==='fa')trAll(l)};
 add('lights','Turns by traffic light','“Turn left at the second light”. Shown only when the map is sure about every light on the way','s_voice');
 add('roadside','Schools, speed bumps and train tracks','One short warning before each. Schools only on weekdays, in school hours','s_glare')}
return{cue,sign,say:say1,fa:fa1,warn,schoolTime,get data(){return D},set(d){D={...D,...d};C=pos.slice();ver++;rest=0}}})();
