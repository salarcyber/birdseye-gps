"use strict";
/* Ice, flood and high wind warnings along the route, not just at the car.
   Two sources: official alerts from the National Weather Service (US only), and an hourly forecast from Open-Meteo that is used
   to work out where water on the road could freeze by the time the car gets there. */
const RoadWx=(()=>{
const FLOOD=/^(Flash Flood|Flood|Coastal Flood|Lakeshore Flood) (Warning|Advisory)$/,ICE=/^(Ice Storm Warning|Winter Storm Warning|Winter Weather Advisory|Blizzard Warning|Snow Squall Warning|Lake Effect Snow Warning|Freezing Rain Advisory)$/,WIND=/^(Extreme Wind Warning|High Wind Warning|Wind Advisory)$/;
/* watches are left out on purpose: they cover many counties for a day and rarely mean a road is under water now */
function alertsAt(features,when){const o=[];for(const f of features||[]){const p=f.properties||{},e=p.event||'',c=FLOOD.test(e)?'flood':ICE.test(e)?'ice':WIND.test(e)?'wind':null;if(!c||p.status&&p.status!=='Actual'||p.messageType==='Cancel')continue;
  const from=Date.parse(p.onset||p.effective||p.sent||0)||0,to=p.ends?Date.parse(p.ends):Infinity;if(when<from||when>to)continue;o.push({c,t:e[0]+e.slice(1).toLowerCase(),big:/Flash Flood Warning|Ice Storm|Blizzard|Squall|Extreme Wind/.test(e),until:to<Infinity?to:0})}return o}
/* h: hourly lists, i: the hour of arrival. The hours before it say whether the road is wet */
function iceAt(h,i){const T=h.temperature_2m[i],g=h.soil_temperature_0cm?.[i],w=h.weather_code[i];if(T==null)return null;
 if([56,57,66,67].includes(w)&&T<=1.5)return{c:'ice',t:'Freezing rain',big:true};
 if([71,73,75,77,85,86].includes(w)&&T<=1&&(g==null||g<=1))return{c:'ice',t:'Snow on the road'};
 if(T>0||g!=null&&g>.5)return null;
 const back=k=>(h[k]||[]).slice(Math.max(0,i-12),i+1).filter(v=>v!=null),wet=back('precipitation').reduce((a,b)=>a+b,0),thaw=(h.snow_depth?.[i]||0)>=.01&&Math.max(...back('temperature_2m'))>1;
 return wet>=.4||thaw?{c:'ice',t:'Ice possible'}:null}
const RANK={flood:3,ice:2,wind:1},best=(L,c)=>L.filter(x=>x.c===c).sort((a,b)=>!!b.big-!!a.big||/warning/i.test(b.t)-/warning/i.test(a.t))[0];
/* one entry per stretch of road: neighbouring points with the same warning are joined */
function stretches(pts){const o=[];for(const c of['flood','ice','wind']){let cur=null;pts.forEach((p,i)=>{const b=best(p.found,c);if(!b){cur=null;return}if(cur&&cur.t===b.t){cur.to=p.q;return}
  /* it starts somewhere after the last clear point, so warn from halfway */
  const prev=pts[i-1],q=i&&!best(prev.found,c)?(prev.q+p.q)/2:p.q;o.push(cur={...b,big:!!b.big,from:q,to:p.q})})}return o.sort((a,b)=>a.from-b.from||RANK[b.c]-RANK[a.c])}
/* "5:45 PM", or "Tue 1 AM" when it isn't today */
function untilText(ms,now=Date.now()){if(!ms)return'';const d=new Date(ms),n=new Date(now),t=d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).replace(':00','').replace(/\s/g,' ');return d.toDateString()===n.toDateString()?t:d.toLocaleDateString('en-US',{weekday:'short'})+' '+t}
/* every different alert found, most serious first, each with its latest end */
function names(lists){const m=new Map;for(const f of lists.flat()){const o=m.get(f.t);if(!o)m.set(f.t,{...f});else if(!f.until||o.until&&f.until>o.until)o.until=f.until}
 return[...m.values()].sort((a,b)=>RANK[b.c]-RANK[a.c]||!!b.big-!!a.big||/warning/i.test(b.t)-/warning/i.test(a.t)).slice(0,3)}
return{alertsAt,iceAt,stretches,untilText,names,RANK}})();
if(typeof module!=='undefined')module.exports=RoadWx;
else window.WX=(()=>{
S.wx??=true;
SRC.alerts='Flood, winter and wind alerts (Weather Service)';SRC.icef='Ice forecast (Open-Meteo)';
const TXT={'Flash flood warning':'هشدار سیل ناگهانی','Flood warning':'هشدار سیل','Flood advisory':'احتمال آب‌گرفتگی','Flash flood advisory':'احتمال سیل ناگهانی','Coastal flood warning':'هشدار سیل ساحلی','Coastal flood advisory':'احتمال آب‌گرفتگی ساحلی','Lakeshore flood warning':'هشدار سیل کنار دریاچه','Lakeshore flood advisory':'احتمال آب‌گرفتگی کنار دریاچه','Ice storm warning':'هشدار یخ‌بندان','Winter storm warning':'هشدار طوفان زمستانی','Winter weather advisory':'هوای زمستانی','Blizzard warning':'هشدار کولاک','Snow squall warning':'هشدار بوران','Lake effect snow warning':'هشدار برف سنگین','Freezing rain advisory':'احتمال باران یخ‌زده','Freezing rain':'باران یخ‌زده','Snow on the road':'برف روی جاده','Ice possible':'احتمال یخ‌زدگی','High wind warning':'هشدار باد شدید','Wind advisory':'احتمال باد شدید','Extreme wind warning':'هشدار باد بسیار شدید'};
const DAYS={Sat:'شنبه',Sun:'یکشنبه',Mon:'دوشنبه',Tue:'سه‌شنبه',Wed:'چهارشنبه',Thu:'پنجشنبه',Fri:'جمعه'};
Object.assign(FA,TXT,{'Flood, winter and wind alerts (Weather Service)':'هشدار سیل، زمستان و باد (سازمان هواشناسی)','Ice forecast (Open-Meteo)':'پیش‌بینی یخ‌زدگی','Ice, flood and wind warnings':'هشدار یخ، سیل و باد','Along your whole route. Official alerts, plus a forecast of where wet roads could freeze. Weather by the National Weather Service and Open-Meteo.com':'در تمام مسیر. هشدارهای رسمی به‌همراه پیش‌بینی جاهایی که جادهٔ خیس ممکن است یخ بزند. منبع: سازمان هواشناسی آمریکا و Open-Meteo.com','No alerts near you':'هشداری در اطراف نیست','No ice expected':'یخ‌زدگی پیش‌بینی نشده','Covers the US only':'فقط آمریکا'});
{const base=tr;tr=t=>{const k=t.trim();let m;
 if(k.includes(' · ')){const L=k.split(' · ');if(L.every(x=>TXT[x.replace(/ until .*$/,'')]))return L.map(tr).join(' · ')}
 if((m=k.match(/^(.+?),? until (?:(Sat|Sun|Mon|Tue|Wed|Thu|Fri) )?(\d+)(:\d+)? ([AP]M)(\.?)$/))&&(TXT[m[1]]||/route$/.test(m[1])))return`${TXT[m[1]]||tr(m[1]+'.').replace(/\.$/,'،')} تا ${m[2]?DAYS[m[2]]+' ':''}${base(m[3]+(m[4]||':00')+' '+m[5])}${m[6]}`;
 if((m=k.match(/^(.+) at the start of this route\.$/))&&TXT[m[1]])return`${TXT[m[1]]} در ابتدای مسیر.`;if((m=k.match(/^(.+) about (.+) into this route\.$/))&&TXT[m[1]])return`${TXT[m[1]]} حدود ${base(m[2])} بعد از شروع مسیر.`;return base(t)}}
document.head.insertAdjacentHTML('beforeend','<style>#extra.wind{border-color:#c9b8ff;background:#352a55}#extra.ice{border-color:#bfe9ff;background:#0f2c3d}#extra.flood{border-color:#fff;background:#0b48b8}#wx{margin-top:8px}#wx p{margin:0 0 6px;padding:9px 14px;border-radius:12px;border-left:7px solid #bfe9ff;background:#0f2c3d;color:#fff;font-weight:700;font-size:16px;line-height:1.25}#wx p.flood{border-color:#fff;background:#0b48b8}#wx p.wind{border-color:#c9b8ff;background:#352a55}#srcs .src i.long{grid-column:1/-1;margin-top:3px}.fa #wx{direction:rtl}</style>');
$('toll').insertAdjacentHTML('afterend','<div id="wx" hidden></div>');

/* ---------- look along the road ---------- */
const FAR=80000,STEP=5000,MOST=16,HOLD=300000,NEAR=3200;let found=[],forRoute,at0=null,next=0,busy=false,memo=new Map;
const key=p=>p[1].toFixed(2)+','+p[0].toFixed(2);
async function once2(k,f){const m=memo.get(k);if(m&&Date.now()-m.at<HOLD)return m.v;const v=await f();memo.set(k,{at:Date.now(),v});if(memo.size>200)memo.delete(memo.keys().next().value);return v}
function points(){if(route){const a=driving?pn:0,span=Math.min(route.len-a,driving?FAR:route.len),n=Math.max(1,Math.min(MOST-1,Math.ceil(span/STEP)));return Array.from({length:n+1},(_,i)=>{const q=a+span*i/n;return{q,p:at(q).q,eta:route.dur*(q-a)/route.len*1000,found:[]}})}
 return[0,...(spd>3?[5000]:[])].map(m=>({q:m,p:m?move(pos,hdg,m):pos.slice(),eta:0,found:[]}))}
const alertText=pts=>RoadWx.names(pts.map(x=>x.found)).map(f=>f.t+(f.until?' until '+RoadWx.untilText(f.until):'')).join(' · ');
async function official(pts){const now=Date.now();let ok=0,out=0;await Promise.all([0,1,2,3].map(async w=>{for(let i=w;i<pts.length;i+=4){const x=pts[i],k=key(x.p);
  try{const f=await once2('a'+k,async()=>(await get(`https://api.weather.gov/alerts/active?status=actual&point=${k}`,{},12000)).features||[]);x.found.push(...RoadWx.alertsAt(f,now+x.eta));ok++}catch(e){if(e.code===400||e.code===404)out++}}}));
 if(out===pts.length){stat('alerts',true,'Covers the US only');return true}stat('alerts',ok+out===pts.length,ok+out===pts.length?(alertText(pts)||'No alerts near you'):'Not loading');return ok+out===pts.length}
async function forecast(pts){const few=pts.filter((_,i)=>pts.length<=8||i%2===0||i===pts.length-1),k=few.map(x=>key(x.p)).join('|');
 try{const j=await once2('f'+k,()=>get('https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({latitude:few.map(x=>x.p[1].toFixed(2)).join(),longitude:few.map(x=>x.p[0].toFixed(2)).join(),current:'temperature_2m,rain,showers,weather_code',hourly:'temperature_2m,precipitation,weather_code,snow_depth,soil_temperature_0cm',past_hours:'12',forecast_hours:'14',timeformat:'unixtime'}),{},12000)),L=Array.isArray(j)?j:[j];
  few.forEach((x,n)=>{const h=L[n]?.hourly;if(!h)return;const t=(Date.now()+x.eta)/1000;let i=-1;while(i+1<h.time.length&&h.time[i+1]<=t)i++;const r=i<0||t-h.time[i]>5400?null:RoadWx.iceAt(h,i);x.ice=r});
  /* the weather at the car, for the 3D world */const u=L[0]?.current,hh=L[0]?.hourly;if(u&&window.GLOW)GLOW.weather({c:u.weather_code,mm:(u.rain||0)+(u.showers||0),t:u.temperature_2m,was:hh?hh.time.reduce((a,t,i)=>a+(t<=Date.now()/1000&&t>Date.now()/1000-7200?hh.precipitation[i]||0:0),0):0});
  /* points in between take the answer of the one before; an official winter alert already says it */
  let last=null;for(const x of pts){if(few.includes(x))last=x.ice;if(last&&!x.found.some(f=>f.c==='ice'))x.found.push(last)}
  stat('icef',true,few.find(x=>x.ice)?.ice.t||'No ice expected');return true}catch{stat('icef',false,'Not loading');return false}}
function card(){const W=$('wx');W.textContent='';if(!route||driving||!S.wx)return W.hidden=true;for(const h of found.slice(0,3)){const p=document.createElement('p');p.className=h.c;const u=h.until?', until '+RoadWx.untilText(h.until):'';p.textContent=(h.from<800?`${h.t} at the start of this route`:`${h.t} about ${fmtD(h.from)} into this route`)+u+'.';W.append(p)}W.hidden=!found.length;document.documentElement.style.setProperty('--dash',$('dash').offsetHeight+'px')}
async function look(){busy=true;const r=route,pts=points();try{const a=await official(pts),b=await forecast(pts);if(r!==route)return void(next=0);found=RoadWx.stretches(pts);at0=pos.slice();next=Date.now()+(a&&b?HOLD:60000);card()}catch(e){console.warn('weather',e);next=Date.now()+60000}finally{busy=false}}
let soon=0;
setInterval(()=>{if(!pos||document.hidden)return;if(route!==forRoute){forRoute=route;found=[];card();next=0}if(!S.wx||busy||sim&&!route)return;
 if(!route&&at0&&dist(at0,pos)>5000)next=0;if(Date.now()<next||Date.now()<soon)return;soon=Date.now()+(driving?15000:3000);look()},1000);

/* ---------- warn while driving ---------- */
/* each warning is said when it is first found (big ones, from any distance), when it is 2 miles away, and when you reach it. Never twice within an hour */
const said2=new Map;let show=null;
const SAFE={flood:'Never drive through water on the road',ice:'Slow down. Bridges freeze first',wind:'Watch for strong gusts and fallen branches'};
/* a warning waits for a spoken direction to finish instead of being skipped, for up to 20 seconds */
let line=null;const talking=()=>S.vlang!=='fa'&&(window.speechSynthesis?.speaking||faTalking());
function speak(){if(!line)return;if(Date.now()>line.till)line=null;else if(!talking()){const t=line.t;line=null;tell(t)}}
function now(){if(!S.wx||!pos||!(driving||spd>3))return show=line=null;speak();const here=driving?pn:at0?Math.min(5000,dist(at0,pos)):0;
 for(const h of found){if(here>h.to+STEP/2)continue;const m=Math.max(0,h.from-here),stage=m<60?3:m<NEAR?2:h.big?1:0;if(!stage)continue;let s=said2.get(h.t);if(!s||Date.now()-s.at>3600000)said2.set(h.t,s={n:0,at:Date.now()});
  /* one at a time: a less serious warning waits until the one on screen is done */
  if(show&&show.h.t!==h.t&&Date.now()<show.till&&found.includes(show.h)&&RoadWx.RANK[h.c]<=RoadWx.RANK[show.h.c])continue;
  if(stage>s.n){const talk1=!(s.n===2&&stage===3);s.n=stage;s.at=Date.now();show={h,till:Date.now()+(stage===2?120000:14000)};if(talk1){line={t:h.t+(m<60?' in this area':stage===2?' ahead':' in '+sayD(m))+'. '+SAFE[h.c],till:Date.now()+20000};speak()}break}}
 if(!show||Date.now()>show.till||!found.includes(show.h))return null;return{c:show.h.c,t:show.h.t,m:Math.max(0,show.h.from-here)}}

{const l=document.createElement('label');l.className='sw';l.innerHTML='<span>Ice, flood and wind warnings<small>Along your whole route. Official alerts, plus a forecast of where wet roads could freeze. Weather by the National Weather Service and Open-Meteo.com</small></span><input type="checkbox" id="s_wx">';$('s_plates').closest('label').before(l);
 const e=$('s_wx');e.checked=S.wx;e.onchange=()=>{S.wx=e.checked;save('set',S);if(!S.wx)found=[];next=0;card();extras(true)};if(S.lang==='fa')trAll(l)}
return{now,look,get found(){return found}}})();
