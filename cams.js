"use strict";
/* Live traffic cameras (Virginia 511). Loaded last; uses along() and around() from features.js, loadHls() and appleHls() from scanner.js.
   The list comes from the key server and only for the owner and testers, see relay/README.md. Pictures and video come straight from the state.
   Every camera is on the map all the time. Tapping one opens the live video when the car is stopped. While it moves, a tap
   opens a small card on the map that closes by itself: live video, or a still picture when S.camLive is off. The owner chose live as his
   default; testers turn it on themselves. A passenger can say so and get the full screen. To look at again before the app is published. */
window.CCTV=(()=>{
S.cctv??=true;S.camLive??=!!load('mycode','');
const URL0=window.RELAY_URL||'',pass=()=>load('mycode','')||load('pass',''),able=()=>!!(URL0&&pass()),on=()=>S.cctv&&able();
const T={'Live traffic cameras':'دوربین‌های زندهٔ ترافیک','Virginia roads. Tap any camera on the map. Full screen when you’re stopped, a small card while you drive. On your phone and your testers’ phones for now':'جاده‌های ویرجینیا. روی هر دوربین در نقشه بزنید. وقتی ایستاده‌اید تمام‌صفحه، هنگام رانندگی یک کادر کوچک. فعلاً فقط برای شما و آزمایش‌کننده‌ها','Live video while driving':'ویدیوی زنده هنگام رانندگی','The small card plays live video while the car moves. Off shows a photo instead. Keep your eyes on the road':'کادر کوچک هنگام حرکت ویدیوی زنده پخش می‌کند. اگر خاموش باشد عکس نشان می‌دهد. حواستان به جاده باشد','Nearest camera':'نزدیک‌ترین دوربین','OFF':'خاموش','Virginia has this camera off right now. Pick another one.':'این دوربین الان خاموش است. یکی دیگر را انتخاب کنید.','That camera is off. Here’s the next one':'آن دوربین خاموش است. این بعدی است','I’m a passenger':'من مسافرم','Live at your next stop':'در توقف بعدی زنده می‌شود','Closed for the driver':'برای راننده بسته شد','Live traffic cameras (Virginia 511)':'دوربین‌های زندهٔ ترافیک ویرجینیا','LIVE':'زنده','PHOTO':'عکس','Loading':'در حال باز شدن','Go around it':'راه دیگر','Spy view':'نمای جاسوسی','Cameras on your route':'دوربین‌های مسیر شما','Cameras near you':'دوربین‌های نزدیک شما','Slow traffic':'ترافیک سنگین','Slow':'سنگین','Traffic is moving':'ترافیک روان است','Moving':'روان','Cameras open when you stop':'دوربین‌ها وقتی بایستید باز می‌شوند','Camera closed while you drive':'دوربین هنگام رانندگی بسته شد','No cameras near here':'این اطراف دوربینی نیست','Loading cameras':'در حال پیدا کردن دوربین‌ها','This camera isn’t sending video right now':'این دوربین الان ویدیو نمی‌فرستد','Looking for another way':'در حال پیدا کردن راه دیگر','No other way was found.':'راه دیگری پیدا نشد.','Use it':'همین راه','Route changed':'مسیر عوض شد','Video: Virginia 511, VDOT':'ویدیو: سازمان راه ویرجینیا','Covers Virginia only':'فقط ویرجینیا','Your car is already past it.':'از آن گذشته‌اید.','Route around the slow traffic. Live traffic isn’t counted.':'مسیری دور از ترافیک سنگین. ترافیک زنده حساب نشده است.','See it':'دیدن'};
Object.assign(FA,Object.fromEntries(Object.entries(T).filter(([k])=>!(k in FA))));
{const base=tr;tr=t=>{const k=t.trim();let m;
 if(m=k.match(/^(\d+) live cameras? on this route$/))return`${fd(m[1])} دوربین زنده در این مسیر`;
 if(m=k.match(/^Traffic adds (.+)$/))return`ترافیک ${base(m[1])} اضافه می‌کند`;
 if(m=k.match(/^Other way: (.+?), about (.+?) (longer|faster)\. Live traffic isn’t counted\.$/))return`راه دیگر: ${base(m[1])}، حدود ${base(m[2])} ${m[3]==='longer'?'بیشتر':'کمتر'}. ترافیک زنده حساب نشده.`;
 return base(t)}}

/* ---------- screen ---------- */
const EYE='<path d="M3 7l13-3 1.600 6-13 3.500z"/><path d="M17 6.500l4-1 1 3.500-4 1"/><path d="M9 12.500l1 4.500H4M4 14v6"/>',ico=(n,c='currentColor')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="${c}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EYE}</svg>`;
document.head.insertAdjacentHTML('beforeend',`<style>
#camrow{width:100%;display:flex;align-items:center;gap:12px;min-height:52px;margin-top:8px;padding:6px 14px 4px;border-radius:14px;background:var(--road2);color:var(--ink);font-weight:700;font-size:17px;text-align:start}#camrow.slow{background:#ff4326;color:#17130a}#camrow span{flex:1}#camrow b{font-weight:900}#camrow[hidden]{display:none}.fa #camrow{direction:rtl}
#camway{width:100%;display:flex;align-items:center;gap:12px;margin-top:8px;padding:8px 14px 8px 8px;border-radius:14px;background:#ff4326;color:#17130a;text-align:start;position:relative;z-index:1}#camway[hidden],.turning #camway{display:none}#camway img{width:84px;height:63px;object-fit:cover;border-radius:9px;background:#0003;flex:none}#camway div{flex:1;min-width:0;font-size:16px;font-weight:700;line-height:1.2}#camway div b{display:block;font-size:20px;font-weight:900}#camway div span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#camway i{font-style:normal;font-size:21px;font-weight:900;white-space:nowrap}.fa #camway{direction:rtl}#camway.scene{background:#17130aee;color:#fffaf1}
.campop{width:176px;padding:0;border:3px solid #fff;border-radius:14px;overflow:hidden;background:#0b0f0c;color:#fff;box-shadow:0 8px 24px #000b;display:block;text-align:start;font-weight:700;font-size:14px}.campop .v{position:relative;display:block;height:104px;background:#0b0f0c}.campop img,.campop video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.campop .n{display:flex;justify-content:space-between;gap:8px;padding:8px 10px 5px;line-height:1.2}.campop .n span:first-child{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.campop .n span:last-child{font-weight:900;white-space:nowrap}
.camlive{position:absolute;left:8px;top:8px;display:flex;align-items:center;gap:6px;padding:5px 9px 3px;border-radius:8px;background:#0b0f0c;color:#fff;font-weight:900;font-size:13px;line-height:1.2;z-index:2}.camlive::before{content:"";width:9px;height:9px;border-radius:9px;background:#9aa39c;margin-top:-2px}.camlive.on::before{background:#ff4326}
#cam{position:fixed;inset:0;z-index:40;background:var(--road);color:var(--ink);display:flex;flex-direction:column;overflow:hidden}#cam[hidden]{display:none}
#camv{position:relative;flex:none;width:100%;aspect-ratio:4/3;max-height:52vh;margin-top:env(safe-area-inset-top);background:#0b0f0c}#camv img,#camv video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
#camv .camlive{left:14px;top:auto;bottom:14px;font-size:15px;padding:7px 11px 5px}#camx{position:absolute;right:14px;top:calc(14px + env(safe-area-inset-top));z-index:3;width:50px;height:50px;border-radius:16px;background:#0b0f0c;color:#fff;display:grid;place-items:center}
#caminfo{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:18px 18px calc(20px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:14px}#caminfo h2{margin:0;font-size:25px;font-weight:900;line-height:1.12}#caminfo h3{margin:4px 0 0;font-size:17px}
#camh{display:flex;justify-content:space-between;align-items:baseline;gap:12px}#camh h2{flex:1;min-width:0}#camh b{font-size:22px;font-weight:900;white-space:nowrap}
#camst{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 16px 9px;border-radius:14px;background:var(--road2);font-weight:700;font-size:18px;line-height:1.2}#camst b{font-size:20px;font-weight:900}#camst.slow{background:#ff4326;color:#17130a}#camst[hidden]{display:none}
#camb{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:10px}#camb .btn{min-height:56px;font-size:19px;font-weight:900}#camm{margin:0;font-size:16px;font-weight:700;display:flex;gap:12px;align-items:center}#camm[hidden]{display:none}#camm span{flex:1}#camm .btn{min-height:48px;padding-inline:18px;white-space:nowrap}
#caml{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 10px;align-items:start}#caml button{text-align:start;font-weight:700;font-size:14px;line-height:1.2;color:inherit;display:block}#caml img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;border:3px solid transparent;background:#0b0f0c;margin-bottom:5px;box-sizing:border-box}#caml .on img{border-color:var(--route)}#caml span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}#caml i{font-style:normal;display:flex;justify-content:space-between;gap:6px;margin-top:3px;font-weight:900}#caml .slow i em{color:#ff8f7c}#caml em{font-style:normal}
#camoff{margin:0;font-size:18px;font-weight:700;line-height:1.3}#camoff[hidden]{display:none}#camscene{margin:0;padding:12px 16px 9px;border-radius:14px;background:#4a3000;color:#fff;font-weight:700;font-size:18px;line-height:1.25}#camscene.big{background:#c22413}#camscene[hidden]{display:none}#camscene b{display:block;font-size:20px;font-weight:900}
.spots{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}
#campk{position:fixed;z-index:5;left:10px;bottom:calc(var(--dash,150px) + 14px);width:min(64vw,270px);border:3px solid #fff;border-radius:16px;overflow:hidden;background:#0b0f0c;color:#fff;box-shadow:0 8px 26px #000c;font-weight:700}#campk[hidden]{display:none}#campk .v{position:relative;aspect-ratio:4/3;background:#0b0f0c}#campk .v img,#campk .v video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}#campk .n{display:flex;justify-content:space-between;gap:10px;padding:10px 12px 7px;font-size:16px;line-height:1.2;width:100%;text-align:start;color:inherit}#campk .n span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}#campk .n b{font-weight:900;white-space:nowrap}#peekx{position:absolute;right:0;top:0;z-index:3;width:56px;height:56px;display:grid;place-items:center;color:#fff}#peekx svg{background:#0b0f0c;border-radius:12px;padding:8px;width:42px;height:42px}#peekp{display:block;width:100%;min-height:48px;border-top:2px solid #fff3;font-weight:900;font-size:16px;color:#fff}#peekp[hidden]{display:none}#campk i{display:block;height:4px;background:#7dff9b;transform-origin:0 50%}.fa #campk .n{direction:rtl}.campk #here{display:none}
@media(orientation:landscape) and (max-height:520px){#campk{left:auto;right:10px;width:min(30vw,240px)}}
#camc{margin:0;font-size:13px;opacity:.75}.fa #caminfo{direction:rtl}
#cam.spy{background:#020a05}#cam.spy #caminfo{display:none}#cam.spy #camv{position:absolute;inset:0;max-height:none;aspect-ratio:auto;margin:0}#cam.spy #camv img,#cam.spy #camv video{object-fit:cover;filter:grayscale(1) contrast(1.35) brightness(.95) sepia(1) hue-rotate(65deg) saturate(3.4)}
#cam.spy #camv::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,#0000 0 2px,#00140a55 2px 4px),radial-gradient(ellipse at center,#0000 55%,#000b)}
#camhud{display:none}#cam.spy #camhud{display:block;position:absolute;inset:0;z-index:2;pointer-events:none;color:#c9ffd6;font-weight:900}#camhud div{position:absolute;padding:8px 12px 5px;border-radius:9px;background:#020a05d9;font-size:16px;line-height:1.2}#hudn{left:24px;top:18px;max-width:62%}#hudt{left:24px;bottom:18px;font-variant-numeric:tabular-nums}#huds{right:24px;bottom:18px;border:2px solid #7dff9b}#huds.slow{border-color:#ff6a50;color:#ff9a86}#huds:empty,#hudk:empty{display:none}#hudk{left:50%;transform:translateX(-50%);bottom:18px;white-space:nowrap}#cam.spy .camlive{left:24px;top:64px;bottom:auto}#cam.spy #camx{right:20px;top:16px}
@media(orientation:portrait){#cam.spy{inset:auto;left:100vw;top:0;width:100vh;height:100vw;height:100dvw;transform-origin:0 0;transform:rotate(90deg)}@supports(height:100dvh){#cam.spy{width:100dvh}}}
@media(orientation:landscape) and (max-height:520px){#cam:not(.spy){flex-direction:row}#cam:not(.spy) #camv{width:50%;aspect-ratio:auto;height:100%;max-height:none}}
</style>`);
($('wx')||$('toll')).insertAdjacentHTML('afterend',`<button type="button" id="camrow" hidden>${ico(28)}<span></span><b>See it</b></button>`);
$('extra').insertAdjacentHTML('afterend','<button type="button" id="camway" hidden><img alt=""><div><b>Slow traffic</b><span></span></div><i></i></button>');
$('snd').insertAdjacentHTML('beforebegin',`<button class="ic" id="camside" aria-label="Live traffic cameras" hidden>${ico(24)}</button>`);
document.body.insertAdjacentHTML('beforeend',`<div id="cam" hidden role="dialog" aria-label="Live traffic camera"><div id="camv"><video playsinline muted autoplay disableremoteplayback></video><img alt=""><span class="camlive">Loading</span></div><button type="button" id="camx" aria-label="Close"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button><div id="camhud"><div id="hudn"></div><div id="hudt"></div><div id="hudk"></div><div id="huds"></div></div>
<div id="caminfo"><div id="camh"><h2></h2><b></b></div><p id="camoff" hidden>Virginia has this camera off right now. Pick another one.</p><p id="camscene" hidden><b></b><span></span></p><div id="camst" hidden><b></b><span></span></div><div id="camb"><button type="button" class="btn go" id="camgo">Go around it</button><button type="button" class="btn" id="camspy">Spy view</button></div><p id="camm" hidden><span></span><button type="button" class="btn go" id="camuse">Use it</button></p><h3></h3><div id="caml"></div><p id="camc">Video: Virginia 511, VDOT</p></div></div>
<div id="campk" hidden role="dialog" aria-label="Live traffic camera"><i></i><div class="v"><video playsinline muted autoplay disableremoteplayback></video><img alt=""><span class="camlive"></span></div><button type="button" id="peekx" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button><button type="button" class="n" id="peekn"><span></span><b></b></button><button type="button" id="peekp">I’m a passenger</button></div>`);

/* ---------- the list ---------- */
let list=[],box=null,next=0,busy=false,way=[],wayOf=null,wayN=-1;
const start=()=>sim?sim.back||pos:pos;
/* what has to be covered (the route, or the area right around the car) and what to ask for (a bit more, so short moves need no new list).
   The server answers for at most 4 degrees, so on a very long trip the next part of it is asked for along the way */
function areas(){const p=start(),fit=(b,m)=>[Math.max(b[0],p[0]-m),Math.max(b[1],p[1]-m),Math.min(b[2],p[0]+m),Math.min(b[3],p[1]+m)];if(!route)return{core:[p[0]-.05,p[1]-.04,p[0]+.05,p[1]+.04],want:[p[0]-.19,p[1]-.15,p[0]+.19,p[1]+.15]};
 let[w,s]=p,[e,n]=p;for(let i=driving?idx:0;i<route.coords.length;i++){const c=route.coords[i];if(c[0]<w)w=c[0];if(c[0]>e)e=c[0];if(c[1]<s)s=c[1];if(c[1]>n)n=c[1]}const b=[w,s,e,n];return{core:fit(b,1.4),want:fit([w-.12,s-.1,e+.12,n+.1],1.9)}}
const inside=(a,b)=>a[0]>=b[0]&&a[1]>=b[1]&&a[2]<=b[2]&&a[3]<=b[3];
async function fetchList(){if(!on()||!pos||busy||document.hidden||Date.now()<next)return;const{core,want:b}=areas();if(box&&inside(core,box.b)&&Date.now()-box.at<1800000)return;busy=true;
 try{const j=await get(`${URL0}/cams?t=${encodeURIComponent(pass())}&box=${b.map(v=>v.toFixed(3)).join()}`,{},15000);list=(j.cams||[]).map(c=>({id:c.id,p:c.p,still:c.still,video:c.video,get name(){return clean(c.name)}}));box={b,at:Date.now()};wayOf=null;stat('tcams',true,list.length?list.length+' nearby':'No cameras near here');draw();refresh()}
 catch(e){stat('tcams',false,'Not loading');next=Date.now()+(e.code===401?600000:30000)}finally{busy=false}}
/* "VA-28 / MM 42.2 / NB" reads better as "Route 28 northbound, mile 42". On the Farsi side only street names stay in English */
const DIR={NB:['northbound','به سمت شمال'],SB:['southbound','به سمت جنوب'],EB:['eastbound','به سمت شرق'],WB:['westbound','به سمت غرب']};
function clean(t){const fa=S.lang==='fa',num=n=>fa?`جادهٔ ${fd(n)}`:'Route '+n,road=x=>x.replace(/\b(?:VA|SR|RT|US|ROUTE)[-. ]*(\d+)\b/gi,(_,n)=>num(n)).replace(/\.$/,''),gap=fa?'، ':', ';t=t.replace(/\s+/g,' ').trim();
 const p=t.split('/').map(x=>x.trim()).filter(Boolean);let dir='',mile='',rest=[];for(const x of p.slice(1)){const m=x.match(/^MM\s*([\d.]+)$/i),d=DIR[x.toUpperCase()];if(d)dir=' '+d[fa?1:0];else if(m)mile=fa?'مایل '+fd(Math.round(+m[1])):'mile '+Math.round(+m[1]);else rest.push(road(x))}
 let o=road(p[0]||t)+dir+(rest.length?gap+rest.join(gap):mile?gap+mile:'');if(fa)o=o.replace(/،?\s*\b(?:at|near|@)\s+/gi,'، ').replace(/\s(?:and|&)\s/gi,' و ').replace(/\b(?:north|south|east|west) of\s+/gi,'نزدیک ');return o}
/* The state sends one fixed 1920x1080 picture ("stream not available") for a camera that is off; working ones send 320x240.
   Cameras that are off stay on the map, faded, and are skipped everywhere else. Looked at again after 15 minutes */
const dead=new Map,seen=new Map;let offN=0;const HOLD=900000,isOff=c=>{const t=dead.get(c.id);return!!t&&Date.now()-t<HOLD};
const mark=(c,off)=>{const was=isOff(c);seen.set(c.id,Date.now());off?dead.set(c.id,Date.now()):dead.delete(c.id);if(was!==!!off){offN++;return true}return false};
const isBlank=im=>im.naturalWidth===1920&&im.naturalHeight===1080;
let probing=0;
/* the next 12 on the route and the 6 closest are looked at ahead of time, so a dead one is never offered */
function probe(){if(!on()||document.hidden||!list.length)return;const w=route?allWay().filter(x=>x.q>here()-150).slice(0,12).map(x=>x.c):[],n=list.map(c=>({c,m:dist(pos,c.p)})).sort((a,b)=>a.m-b.m).slice(0,6).map(x=>x.c);
 for(const c of new Set([...w,...n])){if(probing>2)return;if(!c.still||Date.now()-(seen.get(c.id)||0)<HOLD)continue;seen.set(c.id,Date.now());probing++;const im=new Image;im.onload=()=>{probing--;if(mark(c,isBlank(im)))refresh()};im.onerror=()=>{probing--};im.src=still(c)}}
/* cameras along the route, in driving order */
const onWay=()=>allWay().filter(x=>!isOff(x.c));
function allWay(){if(!route)return[];if(wayOf!==route||wayN!==list.length){const m=new Map(list.map(c=>[c.p,c]));wayOf=route;wayN=list.length;way=along(route,list.map(c=>c.p),70).map(x=>({c:m.get(x.p),q:x.q}))}return way}
const slowAt=q=>!!route?.live&&(route.jams||[]).some(j=>q>j[0]-500&&q<j[1]+300);
const here=()=>driving?pn:0;
/* what to show: the route ahead, or the nearest ones */
function pickList(){const w=onWay().filter(x=>x.q>here()-150);if(route&&w.length)return w.slice(0,30).map(x=>({c:x.c,q:x.q,m:Math.max(0,x.q-here()),slow:slowAt(x.q),way:true}));return pos?list.filter(c=>!isOff(c)).map(c=>({c,m:dist(pos,c.p)})).sort((a,b)=>a.m-b.m).slice(0,24):[]}
const still=c=>c.still?c.still+(c.still.includes('?')?'&':'?')+'t='+Math.floor(Date.now()/20000):'';
/* a passenger may watch while the car moves. Asked again on every trip */
let rider=false;
const halted=()=>sim||spd<2.5,stopped=()=>rider||halted();
/* the closest camera to a place, for "see the crash" */
function by(p,max=1300){let b=null;if(!on())return b;for(const c of list){if(isOff(c))continue;const m=dist(c.p,p);if(m<max&&(!b||m<b.d))b={c,d:m}}return b&&{...(pickList().find(x=>x.c===b.c)||{c:b.c,m:pos?dist(pos,b.c.p):0}),d:b.d}}

/* ---------- video ---------- */
/* The video stays under the picture the whole time, because an iPhone doesn't start a hidden one.
   The badge says LIVE only once frames are really moving. If the video fails, the picture is refreshed instead */
/* boxes: the app has to read the picture. An iPhone only allows that for video it plays through hls.js (iOS 17.1 and later) */
const viaHls=()=>!appleHls()||!!window.ManagedMediaSource;let hlsBad=false;
function show(rootEl,c,boxes=false){const v=rootEl.querySelector('video'),img=rootEl.querySelector('img'),tag=rootEl.querySelector('.camlive');let hls=null,dead=false,t=0,lastT=-1,stuck=0;
 const say=(k,live)=>{if(tag.dataset.k===k)return;tag.dataset.k=k;tag.textContent=k;tag.classList.toggle('on',!!live)};
 const photo=()=>{if(dead)return;const o=isOff(c);img.hidden=o;say(o?'OFF':'PHOTO')};
 say('Loading');img.hidden=false;img.src=still(c);img.onerror=()=>{img.hidden=true};img.onload=()=>{if(dead||tag.dataset.k==='LIVE')return;const o=isBlank(img);mark(c,o);if(o)photo();else if(tag.dataset.k==='OFF')say('PHOTO')};
 const fail=()=>{hls?.destroy();hls=null;v.removeAttribute('src');v.load();if(boxes&&appleHls()&&!hlsBad&&!dead){hlsBad=true;v.onerror=()=>{v.onerror=null;fail()};v.src=c.video;v.play?.().catch(()=>{});return}photo()};
 (async()=>{if(!c.video)return photo();try{if(appleHls()&&!(boxes&&viaHls()&&!hlsBad)){v.onerror=fail;v.src=c.video}else{await loadHls();if(dead)return;hls=new Hls({liveSyncDurationCount:3,maxBufferLength:12});hls.on(Hls.Events.ERROR,(_,d)=>{if(d.fatal)fail()});hls.loadSource(c.video);hls.attachMedia(v)}v.muted=true;v.play?.().catch(()=>{})}catch(e){console.warn('camera',e);fail()}})();
 t=setInterval(()=>{if(v.currentTime>0&&v.currentTime!==lastT&&!v.paused){lastT=v.currentTime;stuck=0;img.hidden=true;if(isOff(c))mark(c,false);say('LIVE',true)}else if(++stuck===9)photo();
  if(tag.dataset.k==='PHOTO'){const s=still(c);if(img.src!==s)img.src=s}},1000);
 return()=>{dead=true;img.onload=null;clearInterval(t);hls?.destroy();v.onerror=null;v.pause();v.removeAttribute('src');v.load()}}

/* ---------- full view ---------- */
let open=null,stop=null,movedFor=0,alt=null,scene=null,boxOff=null;
let auto=false;
function view(x,at1=null,byApp=false){auto=byApp;if(!stopped())return peek(x,at1);popOff();peekOff();const first=!open;open=x;scene=at1;alt=null;stop?.();$('cam').hidden=false;play();$('camm').hidden=true;paint();if(first)$('camx').focus({preventScroll:true})}
/* spy view adds the boxes around the cars */
function play(){boxOff?.();boxOff=null;stop?.();const spy=$('cam').classList.contains('spy');stop=show($('camv'),open.c,spy);$('hudk').textContent='';if(spy&&window.SPOT)boxOff=SPOT.start($('camv'),t=>{$('hudk').textContent=t})}
function shut(){if(!open)return;boxOff?.();stop?.();boxOff=stop=open=alt=scene=null;$('cam').hidden=true;$('cam').classList.remove('spy');refresh()}
function paint(){if(!open)return;const gone=isOff(open.c);if(gone&&auto){const n=pickList();if(n.length){toast('That camera is off. Here’s the next one');return view(n.find(x=>x.slow)||n[0],scene,true)}}$('camoff').hidden=!gone;$('camspy').hidden=gone;const L=pickList(),me1=L.find(x=>x.c===open.c);if(me1)open=me1;const x=open,name=x.c.name;$('camh').children[0].textContent=$('hudn').textContent=name;$('camh').children[1].textContent=fmtD(x.m);
 const st=$('camst'),known=x.way&&route?.live;st.hidden=!known;st.classList.toggle('slow',!!x.slow);if(known){st.children[0].textContent=x.slow?'Slow traffic':'Traffic is moving';st.children[1].textContent=x.slow&&route.delay>60?'Traffic adds '+fmtT(route.delay):''}
 $('huds').textContent=known?(x.slow?'Slow traffic':'Traffic is moving'):'';$('huds').classList.toggle('slow',!!x.slow);const Z=$('camscene');Z.hidden=!scene;if(scene){Z.className=scene.big||scene.k==='crash'?'big':'';Z.children[0].textContent=ROAD.words(scene);Z.children[1].textContent=[ROAD.place(scene),S.lang==='fa'?`${tr(fmtD(dist(scene.p,x.c.p)))} از این دوربین`:fmtD(dist(scene.p,x.c.p))+' from this camera'].filter(Boolean).join(S.lang==='fa'?'، ':', ')}
 $('camgo').hidden=!(dest&&!sim&&(known&&x.slow||sceneAt()!=null));
 $('caminfo').querySelector('h3').textContent=(gone?L[0]?.way:x.way)?'Cameras on your route':'Cameras near you';const G=$('caml'),k=L.map(y=>y.c.id+(y.slow?'s':'')).join()+'|'+x.c.id;
 if(G.dataset.k!==k){G.dataset.k=k;G.textContent='';for(const y of L){const b=document.createElement('button');b.type='button';b.className=(y.c===x.c?'on ':'')+(y.slow?'slow':'');const im=document.createElement('img');im.alt='';im.loading='lazy';im.src=still(y.c);im.onerror=()=>{im.style.visibility='hidden'};const n=document.createElement('span'),i=document.createElement('i'),d=document.createElement('em'),s=document.createElement('em');n.textContent=y.c.name;d.textContent=fmtD(y.m);s.textContent=y.way&&route?.live?(y.slow?'Slow':'Moving'):'';i.append(d,s);b.append(im,n,i);b.onclick=()=>{view(y,scene);$('caminfo').scrollTop=0};G.append(b)}}}
function openBest(){const L=pickList();if(!L.length){next=0;fetchList();return toast(box?'No cameras near here':'Loading cameras')}view(L.find(x=>x.slow)||L[0],null,true)}
$('camx').onclick=()=>{if($('cam').classList.contains('spy')){$('cam').classList.remove('spy');if(appleHls()&&viaHls()&&!hlsBad)play();else{boxOff?.();boxOff=null}}else shut()};
$('camspy').onclick=()=>{$('cam').classList.add('spy');play()};
/* where on the route the crash on screen is, or null */
const sceneAt=()=>scene&&route&&window.ROAD?ROAD.onWay().find(y=>y.c.id===scene.id&&y.q>here()+300)?.q??null:null;
addEventListener('keydown',e=>{if(e.key==='Escape'&&open)$('camx').click()});
$('camrow').onclick=openBest;$('camway').onclick=()=>{const x=near1();x&&view(x,x.scene)};$('camside').onclick=()=>{if(stopped())return openBest();const L=pickList();if(!L.length)return openBest();peek(L.find(x=>x.slow)||L[0])};

/* ---------- another way round the slow part ---------- */
$('camgo').onclick=async()=>{const r0=route,x=open;if(!r0||!dest||!x)return;const M=$('camm'),say=(t,b)=>{M.hidden=false;M.firstElementChild.textContent=t;$('camuse').hidden=!b};const J=(r0.jams||[]).filter(j=>x.q>j[0]-500&&x.q<j[1]+300),sq=sceneAt();if(sq!=null)J.push([sq-120,sq+120]);if(!J.length)return say('Your car is already past it.');
 say('Looking for another way');$('camgo').disabled=true;
 try{const p=[];for(const j of J)for(let q=Math.max(j[0],here()+250);q<=Math.min(j[1],r0.len-250)&&p.length<40;q+=220)p.push(around(r0,q));if(!p.length)return say('No other way was found.');
  AVOID=p;let r;try{r=await valhalla(driving?pos:r0.coords[0],dest.p,null)}finally{AVOID=[]}if(route!==r0||open!==x&&open?.c!==x.c)return;squareUp(r);if(noToll&&r.toll!==false)return say('No other way was found.');
  const left=r0.dur*(1-here()/r0.len),d=r.dur-left;alt=r;say(`Other way: ${fmtT(r.dur)}, about ${fmtT(Math.abs(d))} ${d>=0?'longer':'faster'}. Live traffic isn’t counted.`,true)}
 catch(e){console.warn('around',e);if(open)say('No other way was found.')}finally{$('camgo').disabled=false}};
$('camuse').onclick=()=>{if(!alt||!dest)return;const r=alt;shut();route=r;lastCalc=Date.now();idx=0;prog=0;showP=0;pn=0;prepTurns();said.clear();toast('Route changed');drawRoute();
 if(driving){LEAVE.again?.();track()}else{$('ctime').textContent=fmtT(r.dur)+' · '+fmtD(r.len);$('cnote').textContent='Route around the slow traffic. Live traffic isn’t counted.';try{overview()}catch{}}};

/* ---------- on the map ---------- */
let ready2=false;
async function layer(){if(ready2)return;const im=new Image;im.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="160" height="160"><circle cx="32" cy="32" r="29" fill="#fff" stroke="#0b0f0c" stroke-width="5"/><g transform="translate(13 12.500) scale(1.580)" fill="none" stroke="#0b0f0c" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${EYE}</g></svg>`);try{await im.decode()}catch{return}
 const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d');x.drawImage(im,0,0,160,160);map.addImage('cctv',x.getImageData(0,0,160,160),{pixelRatio:2.5});map.addSource('cctv',{type:'geojson',data:empty});
 map.addLayer({id:'cctvPic',type:'symbol',source:'cctv',minzoom:9.5,layout:{'icon-image':'cctv','icon-size':['interpolate',['linear'],['zoom'],10,.34,17,.72],'icon-allow-overlap':true,'symbol-sort-key':['get','r']},paint:{'icon-opacity':['case',['==',['get','o'],1],.35,1]}},map.getLayer('copGlow')?'copGlow':undefined);ready2=true;
 /* a finger is wide and the map moves: the closest icon within reach counts, not only a direct hit */
 map.on('click',e=>{if(!on()&&!window.ROAD?.list.length||!pos)return;const n=26,q=e.point,L=map.queryRenderedFeatures([[q.x-n,q.y-n],[q.x+n,q.y+n]],{layers:['cctvPic','roadPic'].filter(l=>map.getLayer(l))}).map(f=>{const s=map.project(f.geometry.coordinates);return{f,d:Math.hypot(s.x-q.x,s.y-q.y)-(f.layer.id==='roadPic'?6:0)}}).sort((a,b)=>a.d-b.d)[0]?.f;if(!L)return;const id=L.properties.id;
  if(L.layer.id==='roadPic'){const c=ROAD.list.find(c=>c.id===id);return c&&ROAD.tap(c)}const c=list.find(c=>c.id===id);if(c)view(pickList().find(x=>x.c===c)||{c,m:dist(pos,c.p)})});draw()}
let drawn='';
function draw(){if(!ready2)return;const w=new Set(onWay().map(x=>x.c)),L=on()?list:[],k=L.length+'|'+w.size+'|'+(box?.at||0)+'|'+offN;if(k===drawn)return;drawn=k;map.getSource('cctv').setData({type:'FeatureCollection',features:L.map(c=>({type:'Feature',properties:{id:c.id,r:w.has(c)?1:0,o:isOff(c)?1:0},geometry:{type:'Point',coordinates:c.p}}))})}

/* ---------- small live picture pinned to the route, while planning ---------- */
let pop=null;
function popOff(){if(!pop)return;pop.stop();pop.m.remove();pop=null}
function popup(){const plan=!!dest&&!driving&&!!route&&!open&&on()&&$('intro').hidden&&$('sheet').hidden;const L=plan?pickList().filter(x=>x.way):[],x=L.find(x=>x.slow)||L[0];if(!x)return popOff();if(pop?.c===x.c&&pop.r===route)return;popOff();
 const b=document.createElement('button');b.type='button';b.className='campop';b.setAttribute('aria-label','Live traffic camera');b.innerHTML='<span class="v"><video playsinline muted autoplay disableremoteplayback></video><img alt=""><span class="camlive"></span></span><span class="n"><span></span><span></span></span>';const n=b.querySelector('.n');n.children[0].textContent=x.c.name;n.children[1].textContent=fmtD(x.m);b.onclick=e=>{e.stopPropagation();view(x)};
 pop={c:x.c,r:route,m:new maplibregl.Marker({element:b,anchor:'bottom',offset:[0,-20]}).setLngLat(x.c.p).addTo(map),stop:show(b,x.c)}}

/* ---------- small card on the map while the car moves ---------- */
let pk=null;const GLANCE=20000;
function peek(x,at1=null){if(!pos)return;peekOff();popOff();const R0=$('campk');R0.hidden=false;document.body.classList.add('campk');$('peekn').firstElementChild.textContent=at1?ROAD.words(at1):x.c.name;pk={x,scene:at1,till:Date.now()+GLANCE,live:null,free:null,stop:null};peekTick()}
function peekOff(){if(!pk)return;pk.stop?.();pk=null;$('campk').hidden=true;document.body.classList.remove('campk')}
/* the 20 seconds start once the video is really playing, so a slow connection doesn't eat them. No countdown when stopped or for a passenger */
function peekTick(){if(!pk)return;if(open||document.hidden)return peekOff();const free=stopped(),live=free||S.camLive;if(live!==pk.live){pk.stop?.();pk.live=live;pk.since=Date.now();pk.stop=show($('campk'),live?pk.x.c:{...pk.x.c,video:''})}
 if(free!==pk.free){pk.free=free;pk.till=Date.now()+GLANCE;$('peekp').hidden=free}if(!free&&live&&$('campk').querySelector('.camlive').dataset.k==='Loading'&&Date.now()-pk.since<15000)pk.till=Date.now()+GLANCE;
 const left=pk.till-Date.now(),bar=$('campk').querySelector('i');if(!free&&left<=0)return peekOff();bar.style.transition=free?'none':'transform 1s linear';bar.style.transform=`scaleX(${free?0:Math.max(0,left/GLANCE)})`;
 const y=pickList().find(z=>z.c===pk.x.c);$('peekn').lastElementChild.textContent=fmtD(y&&y.way?y.m:dist(pos,pk.x.c.p))}
$('peekx').onclick=peekOff;$('peekn').onclick=()=>{if(pk&&stopped())view(pk.x,pk.scene)};$('peekp').onclick=()=>{rider=true;peekTick()};

/* ---------- while driving ---------- */
/* one still picture when slow traffic is coming up: when it is first known, and again 2 miles before */
const told=new Map;let shown=null;
/* slow traffic, or a crash with a camera next to it */
const near1=()=>{const j=pickList().find(x=>x.way&&x.slow&&x.m>250),r=window.ROAD&&route?ROAD.onWay().find(y=>(y.c.k==='crash'||y.c.k==='closed')&&y.q-pn>250&&y.q-pn<8000&&by(y.c.p)):null;return r&&(!j||r.q-pn<j.m+800)?{...by(r.c.p),m:r.q-pn,scene:r.c}:j};
function wayUp(){const W=$('camway'),x=driving&&on()&&!open?near1():null;if(!x||x.m>16000||!$('alert').hidden||pk||!$('extra').hidden&&!$('extra').classList.contains('crash')){W.hidden=true;return}
 const st=x.m<3200?2:1;if((told.get(x.c.id)||0)<st){told.set(x.c.id,st);shown={id:x.c.id,till:Date.now()+20000}}
 if(shown?.id!==x.c.id||Date.now()>shown.till&&!(stopped()&&!sim)){W.hidden=true;return}
 const im=W.querySelector('img');if(W.dataset.id!==x.c.id){W.dataset.id=x.c.id;im.style.visibility='';im.onerror=()=>{im.style.visibility='hidden'};im.src=still(x.c)}W.classList.toggle('scene',!!x.scene);W.querySelector('b').textContent=x.scene?'Nearest camera':'Slow traffic';W.querySelector('span').textContent=x.c.name;W.lastElementChild.textContent=fmtD(x.m);W.hidden=false}
function refresh(){const B=$('camrow'),W=on()&&route&&!driving?onWay():[];B.hidden=!W.length;if(W.length){const s=W.some(x=>slowAt(x.q));B.classList.toggle('slow',s);B.children[1].textContent=s?'Slow traffic':`${W.length} live camera${W.length===1?'':'s'} on this route`}
 $('camside').hidden=!on();if(!$('dash').hidden)document.documentElement.style.setProperty('--dash',$('dash').offsetHeight+'px')}
let seenRoute;
setInterval(()=>{if(route!==seenRoute){seenRoute=route;if(!driving)told.clear();refresh()}if(!pos)return;if(rider&&!driving&&halted()&&!open&&!pk)rider=false;fetchList();probe();draw();popup();peekTick();wayUp();
 if(open){if(stopped()||sim)movedFor=0;else if(++movedFor>2){movedFor=0;shut();toast('Camera closed while you drive')}
  if(open)paint();const d=new Date;$('hudt').textContent=d.toLocaleTimeString(S.lang==='fa'?'fa-IR':'en-US',{hour:'numeric',minute:'2-digit',second:'2-digit'})}},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){popOff();peekOff();if(open){boxOff?.();stop?.();boxOff=stop=null}}else if(open&&!stop)play()});

{if(able())SRC.tcams='Live traffic cameras (Virginia 511)';const l=document.createElement('label');l.className='sw';l.innerHTML='<span>Live traffic cameras<small>Virginia roads. Tap any camera on the map. Full screen when you’re stopped, a small card while you drive. On your phone and your testers’ phones for now</small></span><input type="checkbox" id="s_cctv">';($('s_wx')||$('s_plates')).closest('label').before(l);l.hidden=!able();
 const e=$('s_cctv');e.checked=S.cctv;e.onchange=()=>{S.cctv=e.checked;save('set',S);next=0;drawn='';draw();popOff();refresh()};const l2=document.createElement('label');l2.className='sw';l2.innerHTML='<span>Live video while driving<small>The small card plays live video while the car moves. Off shows a photo instead. Keep your eyes on the road</small></span><input type="checkbox" id="s_camLive">';l.after(l2);l2.hidden=l.hidden;const e2=$('s_camLive');e2.checked=S.camLive;e2.onchange=()=>{S.camLive=e2.checked;save('set',S)};
 if(S.lang==='fa'){trAll(l);trAll(l2)}for(const i of['cam','camrow','camway','campk'])if(S.lang==='fa')trAll($(i))}
if(ready)layer();else map.once('style.load',()=>setTimeout(layer));
return{view,shut,openBest,by,look:view,peek,peekOff,show,stopped,still,on,ride:()=>{rider=true},get peeking(){return pk},fetchList,get list(){return list},get open(){return open},pickList,clean,isOff}})();
