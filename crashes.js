"use strict";
/* Crashes, stalled cars, hazards and closed roads (Virginia 511), along the route and around the car.
   The list comes from the key server, for the owner and testers only like the cameras, see relay/README.md.
   Loaded before cams.js, which shows the nearest camera when one of these is tapped. */
const RoadTrouble=(()=>{
const SIDE={left:'Left',right:'Right',center:'Center',middle:'Center'};
/* what the message says is shut, worst first. '' when it doesn't say */
function shut(text){const L=String(text||'').split(/(?<=[.;])\s+/).filter(s=>/clos|block|narrow/i.test(s)).map(s=>s.toLowerCase()),o=[];
 for(const s of L){const shutIt=/clos|block/.test(s),ramp=/\bramp\b|\bexit\b|\bentrance\b/.test(s),n=s.match(/\bexit (?:ramp )?(\d+\s?[a-z]?)\b/);let m;
  if(ramp){const w=n?'Exit '+n[1].replace(/\s/,'').toUpperCase():/entrance/.test(s)?'Entrance ramp':/exit/.test(s)?'Exit ramp':'Ramp';o.push(shutIt?{r:3,t:w+' closed'}:{r:1,t:w+' is narrow'})}
  else if(/shoulder/.test(s))o.push({r:1,t:(m=s.match(/\b(left|right)\b/))?SIDE[m[1]]+' shoulder closed':'Shoulder closed'});
  else if(shutIt&&(/\ball\b[^.]*\blanes?\b|\b(road|roadway|highway|bridge|tunnel)\b (is|are)( \w+)? (closed|blocked)|\b(all|both) directions\b/.test(s)))o.push({r:5,t:'Road closed'});
  else if(m=s.match(/\b(\d|one|two|three|four)\b[^.]*\blanes?\b/))o.push({r:4,t:({one:1,two:2,three:3,four:4}[m[1]]||m[1])+(/^(1|one)$/.test(m[1])?' lane closed':' lanes closed')});
  else if((m=s.match(/\b(left|right|center|middle)\b/))&&/lane/.test(s))o.push(shutIt?{r:4,t:SIDE[m[1]]+(/lanes\b/.test(s)?' lanes':' lane')+' closed'}:{r:2,t:SIDE[m[1]]+' lane is narrow'});
  else if(/lane/.test(s)&&shutIt)o.push({r:4,t:'Lanes closed'})}
 return o.sort((a,b)=>b.r-a.r)[0]||{r:0,t:''}}
function read(c){const y=(c.type||'')+' ',s=shut(c.text),k=s.r===5?'closed':/accident|crash|collision/i.test(y)?'crash':/disabled|stalled|abandoned/i.test(y)?'stall':'hazard';
 const t=k==='closed'?'Road closed':k==='crash'?(/truck|tractor|trailer/i.test(y)?'Truck crash':'Crash'):k==='stall'?'Stalled car':/fire/i.test(y)?'Fire':/flood|water/i.test(y)?'High water':/debris/i.test(y)?'Debris on the road':'Road hazard';
 const m=String(c.road||'').match(/^\s*(I|VA|US|SR|Rt\.?|Route)[\s.-]*(\d+)\s*([NSEW])?\b/i);
 return{id:c.id,p:c.p,k,t,shut:k==='closed'?'':s.t,rank:s.r,big:!!c.big||s.r>=4,no:m?m[2]:'',inter:!!m&&/^i$/i.test(m[1]),dir:m&&m[3]?m[3].toUpperCase():''}}
/* signs say "north" on roads that lean east or west for a while, so only the clearly opposite side is ruled out */
const WAY={N:0,E:90,S:180,W:270};
const mySide=(dir,h)=>!(dir in WAY)||h==null||Math.abs(((h-WAY[dir])%360+540)%360-180)<=115;
return{shut,read,mySide}})();
if(typeof module!=='undefined')module.exports=RoadTrouble;
else window.ROAD=(()=>{
S.road511??=true;
const URL0=window.RELAY_URL||'',pass=()=>load('mycode','')||load('pass',''),able=()=>!!(URL0&&pass()),on=()=>S.road511&&able();
const T={'Crash':'تصادف','Truck crash':'تصادف کامیون','Stalled car':'خودروی خراب','Road hazard':'خطر در جاده','Road closed':'جاده بسته است','Fire':'آتش‌سوزی','High water':'آب روی جاده','Debris on the road':'مانع روی جاده',
 'Shoulder closed':'شانهٔ راه بسته','Left shoulder closed':'شانهٔ چپ بسته','Right shoulder closed':'شانهٔ راست بسته','Lanes closed':'چند لاین بسته','Left lane closed':'لاین چپ بسته','Right lane closed':'لاین راست بسته','Center lane closed':'لاین وسط بسته','Left lanes closed':'لاین‌های چپ بسته','Right lanes closed':'لاین‌های راست بسته','Center lanes closed':'لاین‌های وسط بسته','Left lane is narrow':'لاین چپ باریک','Right lane is narrow':'لاین راست باریک','Center lane is narrow':'لاین وسط باریک','Entrance ramp closed':'ورودی بسته','Exit ramp closed':'خروجی بسته','Ramp closed':'رمپ بسته','Entrance ramp is narrow':'ورودی باریک','Exit ramp is narrow':'خروجی باریک','Ramp is narrow':'رمپ باریک',
 'Crashes and closed roads':'تصادف‌ها و جاده‌های بسته','Virginia only, updated every minute or two. Tap one to see it on the nearest camera. On your phone and your testers’ phones for now':'فقط ویرجینیا، هر یکی دو دقیقه تازه می‌شود. روی هرکدام بزنید تا از نزدیک‌ترین دوربین ببینید. فعلاً فقط برای شما و آزمایش‌کننده‌ها','Crashes and closed roads (Virginia 511)':'تصادف‌ها و جاده‌های بستهٔ ویرجینیا','None nearby':'چیزی نزدیک نیست','No camera close to it':'دوربینی نزدیک آن نیست'};
Object.assign(FA,Object.fromEntries(Object.entries(T).filter(([k])=>!(k in FA))));
{const base=tr;tr=t=>{const k=t.trim();let m;
 if(k.includes(' · ')){const L=k.split(' · ');if(T[L[0]]&&L.slice(1).every(x=>T[x]||/^(\d lanes? closed|Exit \d+[A-Z]? (closed|is narrow))$/.test(x)))return L.map(tr).join(' · ')}
 if(m=k.match(/^(\d) lanes? closed$/))return`${fd(m[1])} لاین بسته`;if(m=k.match(/^Exit (\d+)([A-Z]?) (closed|is narrow)$/))return`خروجی ${fd(m[1])}${m[2]} ${m[3]==='closed'?'بسته':'باریک'}`;
 if((m=k.match(/^(.+) at the start of this route\.$/))&&m[1].split(' · ').every(x=>tr(x)!==x)&&T[m[1].split(' · ')[0]])return`${tr(m[1])}، در ابتدای مسیر.`;
 if((m=k.match(/^(.+) about (.+) into this route\.$/))&&T[m[1].split(' · ')[0]])return`${tr(m[1])}، حدود ${base(m[2])} بعد از شروع مسیر.`;
 return base(t)}}
document.head.insertAdjacentHTML('beforeend','<style>#extra.crash{border-color:#fff;background:#c22413}#extra.crash.soft{border-color:#ffb02e;background:#4a3000}#road5{margin-top:8px}#road5 button{display:flex;width:100%;gap:10px;align-items:center;margin:0 0 6px;padding:9px 14px;min-height:48px;border-radius:12px;border-left:7px solid #ffb02e;background:#4a3000;color:#fff;font-weight:700;font-size:16px;line-height:1.25;text-align:start}#road5 button.big{border-color:#fff;background:#c22413}#road5 button span,#road5 button b{display:block;font-size:16px;line-height:1.25;text-shadow:none;color:#fff;margin:0;letter-spacing:0}#road5 button span{flex:1;font-weight:700}#road5 button b{font-weight:900;white-space:nowrap}.fa #road5{direction:rtl}</style>');
$('toll').insertAdjacentHTML('afterend','<div id="road5" hidden></div>');

/* ---------- the list ---------- */
let list=[],next=0,busy=false,at0=null,way=[],wayOf=null,wayL=null;
const start=()=>sim?sim.back||pos:pos,EVERY=90000,STALE=900000;let got=0;
function want(){const p=start();let[w,s,e,n]=[p[0]-.35,p[1]-.27,p[0]+.35,p[1]+.27];if(route)for(let i=driving?idx:0;i<route.coords.length;i++){const c=route.coords[i];w=Math.min(w,c[0]-.03);e=Math.max(e,c[0]+.03);s=Math.min(s,c[1]-.03);n=Math.max(n,c[1]+.03)}
 return[Math.max(w,p[0]-1.9),Math.max(s,p[1]-1.9),Math.min(e,p[0]+1.9),Math.min(n,p[1]+1.9)]}
let forRoute=null;
async function fetchList(){if(!on()||!pos||busy||document.hidden||Date.now()<next)return;busy=true;const r=route;
 try{const j=await get(`${URL0}/road?t=${encodeURIComponent(pass())}&box=${want().map(v=>v.toFixed(3)).join()}`,{},15000);list=(j.list||[]).map(RoadTrouble.read);got=Date.now()-(j.age||0)*1000;next=Date.now()+EVERY;at0=start().slice();forRoute=r;stat('road511',true,near().length?near().length+' nearby':'None nearby')}
 catch(e){stat('road511',false,'Not loading');next=Date.now()+(e.code===401?600000:60000);if(Date.now()-got>STALE)list=[]}finally{busy=false}draw();card()}
/* on the route and on this side of the road, in driving order */
function onWay(){if(!route)return[];if(wayOf!==route||wayL!==list){const m=new Map(list.map(c=>[c.p,c]));wayOf=route;wayL=list;way=along(route,list.map(c=>c.p),60).map(x=>({c:m.get(x.p),q:x.q})).filter(x=>RoadTrouble.mySide(x.c.dir,at(Math.min(x.q,route.len-1)).h))}return way}
const near=(max=24000)=>pos?list.map(c=>({c,m:dist(start(),c.p)})).filter(x=>x.m<max).sort((a,b)=>a.m-b.m):[];
/* "Crash · right lane closed" */
const words=c=>c.shut?c.t+' · '+c.shut:c.t;
/* the same thing as a camera caption */
const place=c=>{if(!c.no)return'';const fa=S.lang==='fa',d={N:['north','شمال'],S:['south','جنوب'],E:['east','شرق'],W:['west','غرب']}[c.dir];return fa?`جادهٔ ${fd(c.no)}${d?' به سمت '+d[1]:''}`:(c.inter?'I-':'Route ')+c.no+(d?' '+d[0]:'')};

/* ---------- route card ---------- */
function card(){const W=$('road5');W.textContent='';const L=on()&&route&&!driving?onWay().filter(x=>x.c.rank!==1||x.c.k==='crash').sort((a,b)=>b.c.big-a.c.big||a.q-b.q).slice(0,3).sort((a,b)=>a.q-b.q):[];
 for(const x of L){const b=document.createElement('button'),s=document.createElement('span');b.type='button';b.className=x.c.big?'big':'';s.textContent=x.q<800?words(x.c)+' at the start of this route.':words(x.c)+' about '+fmtD(x.q)+' into this route.';b.append(s);b.onclick=()=>tap(x.c);if(window.CCTV?.by(x.c.p)){const i=document.createElement('b');i.textContent='See it';b.append(i)}W.append(b)}
 W.hidden=!L.length;document.documentElement.style.setProperty('--dash',$('dash').offsetHeight+'px')}

/* ---------- on the map ---------- */
const CAR='<path d="M15 35l4-11q1-3 4-3h18q3 0 4 3l4 11q3 1 3 4v9q0 2-2 2h-3q-2 0-2-2v-2H19v2q0 2-2 2h-3q-2 0-2-2v-9q0-3 3-4zM20 33h24l-3-8H23z" fill-rule="evenodd"/>';
const PIC={crash:'<path d="M32 2l7 12 13-6-3 14 14 3-10 10 9 11-14 1 1 14-12-7-8 10-5-13-13 5 4-14-14-4 11-9-7-12 14 1z" fill="#ff4326" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M32 17v18" stroke="#fff" stroke-width="6.500" stroke-linecap="round"/><circle cx="32" cy="45" r="4" fill="#fff"/>',
 closed:'<circle cx="32" cy="32" r="28" fill="#d81f0d" stroke="#fff" stroke-width="4"/><rect x="15" y="26" width="34" height="12" rx="2" fill="#fff"/>',
 stall:`<circle cx="32" cy="32" r="29" fill="#ffb02e" stroke="#17130a" stroke-width="4"/><g fill="#17130a" transform="translate(0 -3)">${CAR}</g>`,
 hazard:'<path d="M32 6L60 56H4z" fill="#ffb02e" stroke="#17130a" stroke-width="4.500" stroke-linejoin="round"/><path d="M32 24v14" stroke="#17130a" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="47" r="3.600" fill="#17130a"/>'};
const svg=k=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="160" height="160">${PIC[k]}</svg>`;
let ready2=false,drawn=null;
async function layer(){for(const k in PIC){const im=new Image;im.src='data:image/svg+xml,'+encodeURIComponent(svg(k));try{await im.decode()}catch{continue}const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d');x.drawImage(im,0,0,160,160);if(!map.hasImage('road-'+k))map.addImage('road-'+k,x.getImageData(0,0,160,160),{pixelRatio:2.5})}
 map.addSource('road511',{type:'geojson',data:empty});map.addLayer({id:'roadPic',type:'symbol',source:'road511',minzoom:7,layout:{'icon-image':['concat','road-',['get','k']],'icon-size':['interpolate',['linear'],['zoom'],8,.36,17,.8],'icon-allow-overlap':true,'symbol-sort-key':['get','r']}},map.getLayer('copGlow')?'copGlow':undefined);ready2=true;draw()}
function draw(){if(!ready2)return;const L=on()?list:[];if(L===drawn)return;drawn=L;map.getSource('road511').setData({type:'FeatureCollection',features:L.map(c=>({type:'Feature',properties:{id:c.id,k:c.k,r:c.rank},geometry:{type:'Point',coordinates:c.p}}))})}
/* the nearest camera, or just the words when there is none close by */
function tap(c){const x=window.CCTV?.by(c.p);if(x)return CCTV.look(x,c);toast(S.lang==='fa'?[tr(words(c)),place(c),tr('No camera close to it')].filter(Boolean).join('، '):[words(c),place(c)].filter(Boolean).join(', ')+'. No camera close to it')}

/* ---------- warn while driving ---------- */
/* said when first found if it takes a lane or the road, again from 2 miles, never twice at the same stage */
const said3=new Map;let show=null,line=null;
const talking=()=>S.vlang!=='fa'&&(window.speechSynthesis?.speaking||faTalking());
function speak(){if(!line)return;if(Date.now()>line.till)line=null;else if(!talking()){const t=line.t;line=null;tell(t)}}
/* without a route only what is straight ahead on this side counts */
function ahead1(){if(driving&&route)return onWay().map(x=>({c:x.c,m:x.q-pn,far:true})).filter(x=>x.m>-40);return spd>8?list.filter(c=>RoadTrouble.mySide(c.dir,hdg)).map(c=>({c,m:ahead(c.p,1600,60,16)})).filter(x=>x.m!=null).sort((a,b)=>a.m-b.m):[]}
function now(){if(!on()||!pos||!(driving||spd>3)||Date.now()-got>STALE)return show=line=null;speak();
 for(const x of ahead1()){const c=x.c,st=x.m<3200?2:c.big&&x.m<80000?1:0;if(!st||st<=(said3.get(c.id)||0))continue;said3.set(c.id,st);show={id:c.id,till:Date.now()+(st===2?240000:14000)};
  const w=c.t+(st===2?(x.m<400?' right here':' ahead'):' in '+sayD(x.m))+'.'+(c.shut?' '+c.shut+'.':'');line={t:w,till:Date.now()+20000};speak();break}
 const x=ahead1().find(x=>x.m<3200)||show&&Date.now()<show.till&&ahead1().find(x=>x.c.id===show.id);return x?{c:x.c,m:Math.max(0,x.m)}:null}
$('extra').addEventListener('click',()=>{const n=$('extra').classList.contains('crash')&&nowC;if(n)tap(n)});let nowC=null;

setInterval(()=>{if(!pos)return;if(route!==forRoute&&Date.now()-got>5000){forRoute=route;if(route)next=Math.min(next,Date.now());card()}if(at0&&dist(at0,start())>15000)next=0;fetchList();if(got&&Date.now()-got>STALE&&list.length)list=[];draw()},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)next=Math.min(next,Date.now()+500)});
{if(able())SRC.road511='Crashes and closed roads (Virginia 511)';const l=document.createElement('label');l.className='sw';l.innerHTML='<span>Crashes and closed roads<small>Virginia only, updated every minute or two. Tap one to see it on the nearest camera. On your phone and your testers’ phones for now</small></span><input type="checkbox" id="s_road511">';($('s_wx')||$('s_plates')).closest('label').before(l);l.hidden=!able();
 const e=$('s_road511');e.checked=S.road511;e.onchange=()=>{S.road511=e.checked;save('set',S);next=0;draw();card();extras(true)};if(S.lang==='fa')trAll(l)}
if(ready)setTimeout(layer);else map.once('style.load',()=>setTimeout(layer));
return{now:()=>{const n=now();nowC=n?.c||null;return n},near,onWay,words,place,tap,card,fetchList,svg,get list(){return list}}})();
