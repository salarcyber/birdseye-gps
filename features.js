"use strict";
/* Extras that Waze and Google Maps don't have: plate camera alerts, a route past fewer plate cameras,
   deer crash areas after dark, and low sun warnings. Loaded after the main script and shares its globals. */
for(const k of['plates','deer','glare'])S[k]??=true;
SRC.plates='Plate cameras (open map)';SRC.deer='Deer crashes, Virginia';

/* ---------- words ---------- */
Object.assign(FA,{
"Plate cameras (open map)":"دوربین‌های پلاک‌خوان","Deer crashes, Virginia":"تصادف با گوزن، ویرجینیا","Covers Virginia only":"فقط ویرجینیا",
"Plate camera":"دوربین پلاک‌خوان","Deer crash area":"محل تصادف با گوزن","Low sun ahead":"آفتاب روبه‌رو",
"Fastest":"سریع‌ترین","Fewer cameras":"دوربین کمتر","Checking for plate cameras":"در حال بررسی دوربین‌های پلاک‌خوان",
"No mapped plate cameras on this route.":"دوربین پلاک‌خوان ثبت‌شده‌ای در این مسیر نیست.","Couldn’t check for plate cameras.":"دوربین‌های پلاک‌خوان بررسی نشد.",
"No route with fewer plate cameras was found.":"مسیری با دوربین پلاک‌خوان کمتر پیدا نشد.",
"Trips over 90 miles can’t avoid plate cameras yet.":"برای سفرهای بالای ۹۰ مایل هنوز نمی‌شود دوربین‌ها را دور زد.",
"Extra warnings":"هشدارهای بیشتر","Plate camera alerts":"هشدار دوربین پلاک‌خوان","Cameras that record license plates. Volunteers map them, so some are missing":"دوربین‌هایی که پلاک را ثبت می‌کنند. داوطلبان آن‌ها را ثبت کرده‌اند، پس بعضی‌ها جا افتاده‌اند",
"Deer warnings after dark":"هشدار گوزن در تاریکی","Places in Virginia with three or more deer crashes since 2021":"محل‌هایی در ویرجینیا با سه تصادف یا بیشتر با گوزن از سال ۲۰۲۱",
"Low sun warnings":"هشدار آفتاب روبه‌رو","When the road ahead points into a low sun":"وقتی جادهٔ پیش رو به سمت آفتاب پایین است"});
{const base=tr;tr=t=>{const k=t.trim();let m;
 if(m=k.match(/^(\d+) plate cameras? on this route\.$/))return fd(m[1])+' دوربین پلاک‌خوان در این مسیر.';
 if(m=k.match(/^Passes (\d+) mapped plate cameras? instead of (\d+)(?:, (\d+) min longer)?\. No live traffic\.$/))return`از ${fd(m[1])} دوربین پلاک‌خوان می‌گذرد، به‌جای ${fd(m[2])}${m[3]?`، ${fd(m[3])} دقیقه طولانی‌تر`:''}. بدون ترافیک زنده.`;
 if(m=k.match(/^Route past fewer plate cameras\.(.*) Arrive (.+?)\.$/))return'مسیر با دوربین پلاک‌خوان کمتر.'+(m[1]?' '+tr(m[1]):'')+' رسیدن: '+tr(m[2])+'.';
 if(m=k.match(/^(\d+) spots nearby$/))return fd(m[1])+' مورد در اطراف';
 return base(t)}}

/* ---------- screen ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>
#extra{background:#17130aee;color:#fffaf1;border-left:7px solid #5ad1ff;border-radius:12px;padding:9px 14px;display:flex;justify-content:space-between;gap:12px;align-items:baseline;font-weight:700;font-size:17px;line-height:1.2;margin-top:8px}
#extra[hidden]{display:none}#extra.deer{border-color:#c98a4b}#extra.glare{border-color:#ffe14d}#extra span:last-child{white-space:nowrap;font-weight:900;font-size:20px}
.easy #extra{position:relative;z-index:1}.turning #extra{display:none}.fa #extra{direction:rtl}
#plates{margin-top:8px}#plates .seg button{min-height:44px;font-size:16px}#plates p{margin:6px 0 0;font-size:15px}
</style>`);
$('alert').insertAdjacentHTML('afterend','<div id="extra" hidden role="status"><span></span><span></span></div>');
$('toll').insertAdjacentHTML('afterend','<div id="plates" hidden><div class="seg" role="group" aria-label="Plate cameras"><button type="button" data-f="0">Fastest</button><button type="button" data-f="1">Fewer cameras</button></div><p></p></div>');
{const h=document.createElement('div');h.innerHTML='<h3>Extra warnings</h3>'+[['plates','Plate camera alerts','Cameras that record license plates. Volunteers map them, so some are missing'],['deer','Deer warnings after dark','Places in Virginia with three or more deer crashes since 2021'],['glare','Low sun warnings','When the road ahead points into a low sun']].map(([k,a,b])=>`<label class="sw"><span>${a}<small>${b}</small></span><input type="checkbox" id="s_${k}"></label>`).join('');
 $('s_over').closest('label').after(h);
 for(const k of['plates','deer','glare']){const e=$('s_'+k);e.checked=S[k];e.onchange=()=>{S[k]=e.checked;save('set',S);if(k==='plates'){if(!S.plates)fewer=false;drawPlates();if(dest&&!driving)calc()}extras(true)}}}
if(S.lang==='fa')ROOTS.forEach(i=>trAll($(i)));

/* ---------- plate cameras ---------- */
let PLATES=[],plateC=null,plateBusy=false,plateWait=0,fewer=false;
const plateQ=b=>`[out:json][timeout:25];node["surveillance:type"="ALPR"](${b.map(v=>v.toFixed(4)).join()});out body qt;`;
const readPlates=e=>e.filter(n=>n.lat).map(n=>[n.lon,n.lat]);
async function loadPlates(){if(!S.plates||!pos||plateBusy||Date.now()<plateWait||plateC&&dist(plateC,pos)<6000)return;plateBusy=true;const c=pos.slice(),dy=.11,dx=dy/Math.cos(c[1]*R);
 try{PLATES=readPlates(await overpass(plateQ([c[1]-dy,c[0]-dx,c[1]+dy,c[0]+dx])));plateC=c;stat('plates',true,PLATES.length+' nearby');drawPlates()}catch{stat('plates',false,'Busy, retrying');plateWait=Date.now()+30000}finally{plateBusy=false}}
function drawPlates(){if(!ready)return;const d={type:'FeatureCollection',features:S.plates?PLATES.map(p=>({type:'Feature',properties:{},geometry:{type:'Point',coordinates:p}})):[]};
 if(map.getSource('plates'))return map.getSource('plates').setData(d);
 map.addSource('plates',{type:'geojson',data:d});map.addLayer({id:'plates',type:'circle',source:'plates',minzoom:9,paint:{'circle-color':'#5ad1ff','circle-stroke-color':'#17130a','circle-stroke-width':3,'circle-radius':['interpolate',['linear'],['zoom'],9,3,17,11]}},map.getLayer('num')?'num':undefined)}

/* where points sit along any route: distance along it for each one within reach */
function along(r,pts,reach){const o=[];for(const p of pts){let b=reach,q=null;for(let i=0;i<r.coords.length-1;i++){const s=segNear(p,r.coords[i],r.coords[i+1]);if(s.d<b){b=s.d;q=r.cum[i]+s.t*(r.cum[i+1]-r.cum[i])}}if(q!=null)o.push({p,q})}return o.sort((a,b)=>a.q-b.q)}
/* two camera records within 60 m along the road are one place to pass */
const spots=L=>L.filter((x,i)=>!i||x.q-L[i-1].q>60);
let boxK='',boxP=[];
async function platesFor(r){const x=r.coords.map(c=>c[0]),y=r.coords.map(c=>c[1]);let b=[Math.min(...y),Math.min(...x),Math.max(...y),Math.max(...x)];
 if(!(boxK&&b[0]>=boxK[0]&&b[1]>=boxK[1]&&b[2]<=boxK[2]&&b[3]<=boxK[3])){const m=.05;b=[b[0]-m,b[1]-m,b[2]+m,b[3]+m];boxP=readPlates(await overpass(plateQ(b)));boxK=b}
 return spots(along(r,boxP,45))}
const around=(r,q)=>{let i=0;while(i<r.cum.length-2&&r.cum[i+1]<q)i++;const t=(q-r.cum[i])/((r.cum[i+1]-r.cum[i])||1),a=r.coords[i],b=r.coords[i+1],c=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];return[45,135,225,315,45].map(h=>move(c,h,18))};
/* blocks the road at each camera on the route, asks again, and keeps the best answer. The free route server accepts about 10 km of outline in total */
const plateLimit=144000;
async function fewerRoute(a,b,h){const ok=r=>!(noToll&&r.toll!==false);
 AVOID=[];const first=await valhalla(a,b,h);if(first.len>plateLimit){first.plateNote='far';squareUp(first);return first}
 let best=first,last=first,seen=await platesFor(first);const was=seen.length,cap=first.dur*1.6+600;best.plates=was;
 try{const polys=[];for(let k=0;k<4&&seen.length&&polys.length<60;k++){for(const s of seen)if(s.q>120&&s.q<last.len-120)polys.push(around(last,s.q));if(!polys.length)break;
  AVOID=polys.slice(0,60);let r;try{r=await valhalla(a,b,h)}catch{break}last=r;seen=await platesFor(r);r.plates=seen.length;if(ok(r)&&r.dur<=cap&&(r.plates<best.plates||r.plates===best.plates&&r.dur<best.dur))best=r}}finally{AVOID=[]}
 if(!ok(best)){const e=Error('Toll road on this route');e.toll=true;throw e}
 best.was=was;best.extra=best.dur-first.dur;squareUp(best);best.plateNote=best===first&&was?'none':'';return best}
{const base=fastest;fastest=async(a,b,h)=>{if(fewer&&S.plates){try{const r=await fewerRoute(a,b,h);stat('route',true,'No live traffic');return r}catch(e){console.warn(e)}}return base(a,b,h)}}
{const base=pick;pick=i=>{fewer=false;return base(i)}}
{const base=calc;calc=async()=>{const P=$('plates'),say=t=>{P.lastElementChild.textContent=t};P.hidden=!S.plates;P.querySelectorAll('button').forEach(b=>{const on=(b.dataset.f==='1')===fewer;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});say('Checking for plate cameras');
 await base();const r=route;if(!r||!S.plates)return say('');
 try{if(r.plates==null)r.plates=(await platesFor(r)).length;if(route!==r||driving)return;const n=r.plates,s=x=>x===1?'':'s';
  if(fewer&&r.was>n)$('cnote').textContent='Route past fewer plate cameras.'+(noToll?' No toll roads.':r.toll?' Includes a toll.':'')+' Arrive '+clock(r.dur)+'.';
  say(r.plateNote==='far'?'Trips over 90 miles can’t avoid plate cameras yet.':r.plateNote==='none'?'No route with fewer plate cameras was found.':fewer&&r.was>n?`Passes ${n} mapped plate camera${s(n)} instead of ${r.was}${r.extra>=30?`, ${Math.max(1,Math.round(r.extra/60))} min longer`:''}. No live traffic.`:n?`${n} plate camera${s(n)} on this route.`:'No mapped plate cameras on this route.')}
 catch{if(route===r)say('Couldn’t check for plate cameras.')}}}
$('plates').onclick=e=>{const b=e.target.closest('button');if(!b||(b.dataset.f==='1')===fewer)return;fewer=!fewer;calc()};

/* ---------- deer crash areas ---------- */
let DEER=[],deerC=null,deerBusy=false,deerWait=0;
async function loadDeer(){if(!S.deer||!pos||deerBusy||Date.now()<deerWait||deerC&&dist(deerC,pos)<9000)return;const c=pos.slice();if(c[0]<-83.7||c[0]>-75.2||c[1]<36.5||c[1]>39.5){DEER=[];deerC=c;return stat('deer',true,'Covers Virginia only')}
 deerBusy=true;const dy=.14,dx=dy/Math.cos(c[1]*R),q=new URLSearchParams({where:"COLLISION_TYPE='10' AND CRASH_YEAR>=2021",geometry:[c[0]-dx,c[1]-dy,c[0]+dx,c[1]+dy].map(v=>v.toFixed(4)).join(),geometryType:'esriGeometryEnvelope',inSR:'4326',outFields:'LAT,LON',orderByFields:'CRASH_DT DESC',returnGeometry:'false',resultRecordCount:'2000',f:'json'});
 try{const j=await get('https://services.arcgis.com/p5v98VHDX9Atv3l7/ArcGIS/rest/services/Full_Crash/FeatureServer/0/query?'+q,{},25000);if(j.error)throw Error(j.error.message);const g={};
  for(const{attributes:a}of j.features||[]){if(!a.LAT)continue;const k=Math.round(a.LAT/.0027)+'_'+Math.round(a.LON/.0035),o=g[k]||(g[k]={n:0,x:0,y:0});o.n++;o.x+=a.LON;o.y+=a.LAT}
  DEER=Object.values(g).filter(o=>o.n>2).map(o=>[o.x/o.n,o.y/o.n]);deerC=c;stat('deer',true,DEER.length+' spots nearby')}catch{stat('deer',false,'Not loading');deerWait=Date.now()+60000}finally{deerBusy=false}}

/* ---------- sun ---------- */
/* height above the horizon and compass direction, in degrees (standard low-precision solar formula) */
function sunAt(p,ms){const n=ms/864e5+2440587.5-2451545,L=(280.46+.9856474*n)%360,g=(357.528+.9856003*n)*R,l=(L+1.915*Math.sin(g)+.02*Math.sin(2*g))*R,e=(23.439-4e-7*n)*R,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),de=Math.asin(Math.sin(e)*Math.sin(l)),H=((280.46062+360.98564737*n+p[0])%360)*R-ra,f=p[1]*R;
 return{alt:Math.asin(Math.sin(f)*Math.sin(de)+Math.cos(f)*Math.cos(de)*Math.cos(H))/R,az:(Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(f)-Math.tan(de)*Math.cos(f))/R+540)%360}}
/* clouds hide the sun, so the hourly forecast can cancel a warning. No answer means warn anyway */
let sky={at:0,known:false,dull:false};
async function checkSky(){if(Date.now()-sky.at<1800000)return;sky.at=Date.now();try{const p=await get(`https://api.weather.gov/points/${pos[1].toFixed(2)},${pos[0].toFixed(2)}`,{},8000),f=await get(p.properties.forecastHourly,{},8000);sky.dull=/^(mostly )?cloudy|overcast|rain|snow|showers|storm|fog|sleet|drizzle/i.test(f.properties.periods[0].shortForecast)}catch{sky.dull=false}sky.known=true}

/* ---------- warnings while moving ---------- */
let extraAt=0,glareTill=0,glareNext=0,deerNext=0;const told=new Map;
/* distance to a place on the road ahead, or null when it isn't on the way */
function ahead(p,max,reach,cone){const d=dist(pos,p);if(d>max)return null;if(driving&&route){const s=snap(p,Math.max(0,idx-4),idx+400,pn);return s.d<reach&&s.p>pn-10&&s.p-pn<max?Math.max(0,s.p-pn):null}return Math.abs(adiff(hdg,brg(pos,p)))<cone||d<30?d:null}
function closest(L,...a){let b=null;for(const p of L){const m=ahead(p,...a);if(m!=null&&(!b||m<b.m))b={p,m}}return b}
const once=p=>{const k=p.map(v=>v.toFixed(3)).join(),t=told.get(k);if(t&&Date.now()-t<600000)return false;told.set(k,Date.now());return true};
/* no recorded Farsi clips exist for these, so Farsi gets a soft chime and the words on screen */
const tell=t=>{if(S.vlang==='fa'){if(S.voice)beep(760,140,.12);return}if(!window.speechSynthesis?.speaking&&!faTalking())say(t)};
function extras(now){if(!pos||!now&&performance.now()-extraAt<450)return;extraAt=performance.now();loadPlates();loadDeer();
 const E=$('extra'),show1=(k,t,m)=>{E.hidden=false;E.className=k;if(E.children[0].dataset.t!==t){E.children[0].dataset.t=t;E.children[0].textContent=t}E.children[1].textContent=m==null?'':m<40?'here':fmtD(m)};
 const moving=spd>3,sun=sunAt(pos,Date.now());
 /* crashes and closed roads, see crashes.js */
 const rd=window.ROAD?.now();if(rd)return show1(rd.c.big||rd.c.k==='crash'?'crash':'crash soft',ROAD.words(rd.c),rd.m);
 /* ice and flood warnings, see weather.js */
 const wx=window.WX?.now();if(wx)return show1(wx.c,wx.t,wx.m);
 /* schools, speed bumps and train tracks, see roadside.js */
 const rs=window.ROADSIDE?.warn();if(rs)return show1(rs.k,rs.t,rs.m);
 const cam=S.plates&&moving&&closest(PLATES,450,40,25);if(cam){if(cam.m<400&&once(cam.p))tell('Plate camera ahead');return show1('plates','Plate camera',cam.m)}
 const deer=S.deer&&spd>11&&sun.alt<6&&closest(DEER,600,150,25);if(deer){if(Date.now()>deerNext&&once(deer.p)){deerNext=Date.now()+240000;tell('Deer crash area ahead. Watch the roadside')}return show1('deer','Deer crash area',deer.m)}
 if(S.glare&&moving&&sun.alt>0&&sun.alt<16){const into=h=>Math.abs(adiff(h,sun.az))<22,ways=driving&&route?[80,200,350,500].filter(m=>pn+m<route.len).map(m=>at(pn+m).h):[hdg];
  if(ways.length>(driving?2:0)&&ways.filter(into).length>=Math.max(1,ways.length-1)){checkSky();if(sky.known&&!sky.dull){if(Date.now()>glareNext){glareNext=Date.now()+900000;glareTill=Date.now()+12000;tell('Low sun ahead. Slow down if you can’t see')}if(Date.now()<glareTill)return show1('glare','Low sun ahead')}}}
 E.hidden=true}
{const base=think;think=()=>{base();try{extras()}catch(e){console.warn(e)}}}
if(ready)drawPlates();else map.once('style.load',drawPlates);
