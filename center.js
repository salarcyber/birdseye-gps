"use strict";
/* Command center: one screen for when the car is parked. Live camera with car boxes, a radar of everything within 5 miles, and a list.
   It only puts together what the other files already know: cams.js, crashes.js, cops.js, weather.js. Opened by tapping the round radar. */
window.CENTER=(()=>{
const T={'Command center':'مرکز فرماندهی','Police':'پلیس','Crashes':'تصادف','Cameras':'دوربین','Traffic':'ترافیک','Weather':'هوا','Clear':'آرام','none near':'نزدیک نیست','No trouble within 15 miles':'تا ۱۵ مایلی خبری نیست','Closed while you drive':'هنگام رانندگی بسته شد','Command center opens when you stop':'مرکز فرماندهی وقتی بایستید باز می‌شود','No alerts':'هشداری نیست','on your route':'در مسیر شما','moving':'روان','Radar, 5 miles':'رادار، ۵ مایل','Loading cameras':'در حال پیدا کردن دوربین‌ها','No live camera here':'اینجا دوربین زنده نیست','Police seen just now':'پلیس همین حالا دیده شد','Your cop mark':'علامت شما','Not loading':'باز نمی‌شود'};
Object.assign(FA,Object.fromEntries(Object.entries(T).filter(([k])=>!(k in FA))));
const RANGE=5*MI,LIST=15*MI,DIRS=['N','NE','E','SE','S','SW','W','NW'],DFA=['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'],fa=()=>S.lang==='fa',t1=t=>fa()?tr(t):t;
const dir=h=>(fa()?DFA:DIRS)[Math.round(((h%360)+360)%360/45)%8];
document.head.insertAdjacentHTML('beforeend',`<style>
#toast{z-index:60}
#ctr{position:fixed;inset:0;z-index:39;background:#020a05;color:#c9ffd6;display:grid;grid-template-rows:auto auto auto auto 1fr;gap:10px;padding:calc(10px + var(--t)) 12px calc(12px + var(--b));overflow:hidden;font-weight:700}#ctr[hidden]{display:none}#ctr>*{min-width:0}
#ctrh{display:flex;align-items:center;gap:12px}#ctrh h2{margin:0;flex:1;font-size:23px;font-weight:900;line-height:1.1;padding-top:4px}#ctrh span{font-variant-numeric:tabular-nums;font-size:17px;padding-top:4px}#ctrx{width:46px;height:46px;border-radius:14px;border:1.500px solid #7dff9b;display:grid;place-items:center;color:#c9ffd6}
#ctrv{position:relative;aspect-ratio:16/10;max-height:36vh;width:100%;border:1.500px solid #7dff9b;border-radius:14px;overflow:hidden;background:#031208;box-shadow:0 0 18px #7dff9b40}#ctrv img,#ctrv video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.35) brightness(.95) sepia(1) hue-rotate(65deg) saturate(3.4)}#ctrv::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,#0000 0 2px,#00140a55 2px 4px)}
#ctrv .tag{position:absolute;z-index:2;padding:6px 10px 4px;border-radius:8px;background:#020a05d9;font-size:14px;font-weight:900;line-height:1.2}#ctrn{left:8px;top:8px;max-width:66%}#ctrk{left:8px;bottom:8px}#ctrk:empty,#ctrn:empty{display:none}#ctrv .camlive{left:auto;right:8px;top:8px}#ctrv.off .camlive{display:none}
#ctrs{display:grid;grid-auto-flow:column;grid-auto-columns:76px;gap:8px;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}#ctrs::-webkit-scrollbar{display:none}#ctrs button{height:57px;border:2px solid #2c5a39;border-radius:10px;overflow:hidden;background:#031208;position:relative;color:#c9ffd6}#ctrs button.on{border-color:#7dff9b}#ctrs img{width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.300) sepia(1) hue-rotate(65deg) saturate(3)}#ctrs span{position:absolute;left:3px;bottom:3px;background:#020a05d9;border-radius:5px;padding:3px 5px 1px;font-size:12px;font-weight:900;line-height:1.1}#ctrs:empty{display:none}
#ctrm{display:grid;grid-template-columns:172px minmax(0,1fr);gap:10px}#ctrr{width:172px;height:172px;display:block}#ctrt{display:grid;gap:8px;grid-template-rows:repeat(3,1fr)}#ctrt div{border:1.500px solid #2c5a39;border-radius:12px;padding:8px 12px 5px;display:grid;align-content:center;line-height:1.15;min-width:0}#ctrt b{font-size:19px;font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ctrt span{font-size:14px;color:#9fd9ae;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ctrt .hot{border-color:#ff6a50}#ctrt .hot b{color:#ff9a86}
#ctrl{overflow-y:auto;-webkit-overflow-scrolling:touch;min-height:0;border-top:1.500px solid #2c5a39}#ctrl button,#ctrl p{display:flex;width:100%;align-items:center;gap:12px;min-height:54px;margin:0;padding:6px 4px;border-bottom:1px solid #1c3b26;color:#c9ffd6;font-weight:700;font-size:16px;line-height:1.2;text-align:start}#ctrl svg,#ctrl .ph{width:32px;height:32px;flex:none}#ctrl span{flex:1;min-width:0}#ctrl small{display:block;color:#9fd9ae;font-size:14px;font-weight:700}#ctrl b{font-weight:900;white-space:nowrap;text-align:end}
.fa #ctrv .tag,.fa #ctrs span,.fa #camhud div{direction:rtl}
.fa #ctrh,.fa #ctrt,.fa #ctrl{direction:rtl}
@media(orientation:landscape) and (max-height:520px){#ctr{grid-template:auto auto 1fr/minmax(0,1.1fr) minmax(0,1fr)}#ctrh{grid-column:1/-1}#ctrv{max-height:none;height:100%;aspect-ratio:auto;grid-row:2/4}#ctrs{display:none}}
</style>`);
document.body.insertAdjacentHTML('beforeend',`<div id="ctr" hidden role="dialog" aria-label="Command center"><div id="ctrh"><h2>Command center</h2><span></span><button type="button" id="ctrx" aria-label="Close"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>
<div id="ctrv" class="off"><video playsinline muted autoplay disableremoteplayback></video><img alt="" hidden><span class="camlive"></span><span class="tag" id="ctrn"></span><span class="tag" id="ctrk"></span></div><div id="ctrs"></div>
<div id="ctrm"><canvas id="ctrr" width="344" height="344" aria-label="Radar, 5 miles"></canvas><div id="ctrt"><div><b></b><span></span></div><div><b></b><span></span></div><div><b></b><span></span></div></div></div><div id="ctrl"></div></div>`);
let on=false,cam=null,stopV=null,stopB=null,moved=0,raf=0,picked=false;
const start=()=>sim?sim.back||pos:pos,near=(L,max)=>L.map(x=>({...x,m:dist(start(),x.p),h:brg(start(),x.p)})).filter(x=>x.m<max).sort((a,b)=>a.m-b.m);
/* own cop marks from the last hour, plus everyone else's */
function cops(max){const mine=LOG.filter(c=>Date.now()-c.t<3600000).map(c=>({p:c.p,t:c.t,mine:true})),other=(window.COPS?.haz()||[]).filter(c=>!mine.some(m=>dist(m.p,c.p)<120)).map(c=>({p:c.p,t:c.when}));return near([...mine,...other],max)}
const trouble=max=>near((window.ROAD?.list||[]).map(c=>({p:c.p,c})),max);
const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<2?t1('Police seen just now'):fa()?tr(`Police seen ${m} min ago`):`Police seen ${m} min ago`};

/* ---------- camera ---------- */
function show(x){if(cam?.c===x?.c&&stopV)return;stopB?.();stopV?.();stopB=stopV=null;cam=x;$('ctrk').textContent='';$('ctrv').classList.toggle('off',!x);if(!x)return;$('ctrn').textContent=x.c.name;stopV=CCTV.show($('ctrv'),x.c,true);stopB=SPOT.start($('ctrv'),t=>{$('ctrk').textContent=t});strip()}
function strip(){const L=(window.CCTV?.on()?CCTV.pickList():[]).slice(0,12),G=$('ctrs'),k=L.map(x=>x.c.id).join()+'|'+cam?.c.id;if(G.dataset.k===k)return;G.dataset.k=k;const sx=G.scrollLeft;G.textContent='';for(const x of L){const b=document.createElement('button'),i=document.createElement('img'),s=document.createElement('span');b.type='button';b.className=x.c===cam?.c?'on':'';b.setAttribute('aria-label',x.c.name);i.alt='';i.src=CCTV.still(x.c);i.onerror=()=>{i.style.visibility='hidden'};s.textContent=fmtD(x.m);b.append(i,s);b.onclick=()=>{picked=true;show(x)};G.append(b)}G.scrollLeft=sx}

/* ---------- radar ---------- */
const calm=matchMedia('(prefers-reduced-motion:reduce)');let blips=[];
function radar(now=0){if(!on)return;raf=requestAnimationFrame(radar);const g=$('ctrr').getContext('2d'),C=172,Q=160,sw=calm.matches?-1:(now/4000%1)*2*Math.PI;g.clearRect(0,0,344,344);g.fillStyle='#04180c';g.beginPath();g.arc(C,C,Q,0,7);g.fill();
 if(sw>=0&&g.createConicGradient){const c=g.createConicGradient(sw-Math.PI/2,C,C);c.addColorStop(0,'#7dff9b00');c.addColorStop(.8,'#7dff9b00');c.addColorStop(1,'#7dff9b88');g.fillStyle=c;g.beginPath();g.arc(C,C,Q,0,7);g.fill()}
 g.strokeStyle='#7dff9b55';g.lineWidth=2;for(const r of[.2,.4,.6,.8]){g.beginPath();g.arc(C,C,Q*r,0,7);g.stroke()}g.beginPath();g.moveTo(C-Q,C);g.lineTo(C+Q,C);g.moveTo(C,C-Q);g.lineTo(C,C+Q);g.stroke();g.strokeStyle='#7dff9b';g.lineWidth=4;g.beginPath();g.arc(C,C,Q,0,7);g.stroke();
 for(const b of blips){const a=b.h*R,r=b.m/RANGE*Q,x=C+Math.sin(a)*r,y=C-Math.cos(a)*r,since=sw<0?0:((sw-a)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)/(2*Math.PI);g.globalAlpha=b.k==='cam'?.75-.4*since:1-.45*since;
  if(b.k==='cam'){g.fillStyle='#7dff9b';g.fillRect(x-3,y-3,6,6)}else{g.fillStyle=b.k==='cop'?'#5aa2ff':'#ff5a3d';g.strokeStyle='#fff';g.lineWidth=2.500;g.beginPath();if(b.k==='cop')g.arc(x,y,9,0,7);else{g.moveTo(x,y-11);g.lineTo(x+10,y+8);g.lineTo(x-10,y+8);g.closePath()}g.fill();g.stroke()}}
 g.globalAlpha=1;g.fillStyle='#fff';g.beginPath();g.moveTo(C,C-11);g.lineTo(C+8,C+9);g.lineTo(C,C+4);g.lineTo(C-8,C+9);g.closePath();g.save();g.translate(C,C);g.rotate((hdg||0)*R);g.translate(-C,-C);g.fill();g.restore();g.font='900 22px sans-serif';g.textAlign='center';g.fillStyle='#c9ffd6';g.fillText(fa()?'شمال':'N',C,36)}

/* ---------- numbers and list ---------- */
const COP='<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="#2f6bff" stroke="#fff" stroke-width="4"/><path d="M32 15l5 10 11 1.500-8 7.700 2 11-10-5.200-10 5.200 2-11-8-7.700L27 25z" fill="#fff"/></svg>';
function tile(i,b,s,hot){const d=$('ctrt').children[i];d.className=hot?'hot':'';if(d.children[0].textContent!==b)d.children[0].textContent=b;if(d.children[1].textContent!==s)d.children[1].textContent=s}
const count=(n,one,many,f)=>fa()?`${fd(n)} ${f}`:`${n} ${n===1?one:many}`,far=x=>x?fa()?`${tr(fmtD(x.m))}، ${dir(x.h)}`:`${fmtD(x.m)} ${dir(x.h)}`:t1('none near');
function paint(){if(!start())return;$('ctrh').children[1].textContent=new Date().toLocaleTimeString(fa()?'fa-IR':'en-US',{hour:'numeric',minute:'2-digit',second:'2-digit'});
 const C=cops(LIST),X=trouble(LIST),L=window.CCTV?.on()?CCTV.pickList():[];tile(0,count(C.length,'cop spot','cop spots','پلیس'),far(C[0]),C.length&&C[0].m<2*MI);
 const jam=route?.live&&route.delay>60;tile(1,count(X.length,'road alert','road alerts','هشدار جاده'),far(X[0]),X.some(x=>x.c.big||x.c.k==='crash'));
 const w=STAT.alerts,al=w?.ok&&w.msg&&!/^(No alerts near you|Covers the US only)$/.test(w.msg)?w.msg.split(' · '):[];
 if(al.length){const m=al[0].match(/^(.*?)( until .*)?$/);tile(2,t1(m[1]),m[2]?fa()?tr(al[0]).replace(tr(m[1]),'').trim():m[2].trim():al.length>1?'+'+(al.length-1):'',true)}else if(jam)tile(2,fa()?`${tr(fmtT(route.delay))} ترافیک`:fmtT(route.delay)+' of traffic',t1('on your route'),true);else tile(2,t1(w?.ok===false?'Weather':'No alerts'),w?.ok===false?t1('Not loading'):STAT.icef?.ok?t1(STAT.icef.msg):'');
 blips=[...L.filter(x=>dist(start(),x.c.p)<RANGE).map(x=>({k:'cam',m:dist(start(),x.c.p),h:brg(start(),x.c.p)})),...X.filter(x=>x.m<RANGE).map(x=>({k:'bad',m:x.m,h:x.h})),...C.filter(x=>x.m<RANGE).map(x=>({k:'cop',m:x.m,h:x.h}))];
 const all=[...C.map(x=>({...x,key:'c'+x.p.join()+Math.round((Date.now()-x.t)/60000)})),...X.map(x=>({...x,key:x.c.id}))].sort((a,b)=>a.m-b.m).slice(0,20),B=$('ctrl'),k=all.map(x=>x.key+Math.round(x.m/80)).join('|')+(al.length>1||jam&&al.length?al.join()+Math.round((route?.delay||0)/60):'')+(all.length?'':'0');
 if(B.dataset.k!==k){B.dataset.k=k;const y=B.scrollTop;B.textContent='';
  for(const x of all){const b=document.createElement('button'),s=document.createElement('span'),d=document.createElement('b');b.type='button';b.innerHTML=x.c?ROAD.svg(x.c.k):COP;s.textContent=x.c?t1(ROAD.words(x.c)):ago(x.t);const pl=x.c?ROAD.place(x.c):x.mine?t1('Your cop mark'):'';if(pl){const q=document.createElement('small');q.textContent=pl;s.append(q)}d.textContent=far(x);b.append(s,d);b.onclick=()=>x.c?ROAD.tap(x.c):toCam(x.p);B.append(b)}
  if(!all.length){const p=document.createElement('p');p.textContent='No trouble within 15 miles';B.append(p)}B.scrollTop=y}
 if(L.length){if(!cam||!picked&&!L.some(x=>x.c===cam.c))show(L.find(x=>x.slow)||L[0]);strip()}else{$('ctrn').textContent=t1(window.CCTV?.on()?STAT.tcams?.ok?'No cameras near here':'Loading cameras':'No live camera here')}}
function toCam(p){const x=window.CCTV?.by(p);if(!x)return toast('No camera close to it');picked=true;show(x)}

/* ---------- open and close ---------- */
const parked=()=>sim||spd<2.5||!!window.CCTV?.stopped();
function open(){if(on)return;if(!pos)return toast('Waiting for GPS');if(!parked())return toast('Command center opens when you stop');on=true;picked=false;moved=0;CCTV?.peekOff();$('ctr').hidden=false;$('ctrl').dataset.k=$('ctrs').dataset.k='';COPS?.poll();paint();radar();$('ctrx').focus({preventScroll:true})}
function close(){if(!on)return;on=false;cancelAnimationFrame(raf);show(null);cam=null;$('ctr').hidden=true}
$('ctrx').onclick=close;$('ctrv').onclick=()=>{if(cam){const x=cam;stopB?.();stopV?.();stopB=stopV=null;CCTV.view(x)}};addEventListener('keydown',e=>{if(e.key==='Escape'&&on&&!CCTV.open)close()});
setInterval(()=>{if(!on)return;if(parked())moved=0;else if(++moved>2){close();return toast('Closed while you drive')}
 /* the full camera view lies on top: its video is the only one that runs */
 if(CCTV.open){if(stopV){stopB?.();stopV();stopB=stopV=null}return}if(cam&&!stopV&&!document.hidden){const x=cam;cam=null;show(x)}paint()},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stopV){stopB?.();stopV();stopB=stopV=null}});
const sb=$('scopeBox');sb.setAttribute('role','button');sb.tabIndex=0;sb.setAttribute('aria-label','Open the command center');sb.style.cursor='pointer';sb.onclick=open;sb.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}};
if(fa())trAll($('ctr'));
return{open,close,get on(){return on}}})();
