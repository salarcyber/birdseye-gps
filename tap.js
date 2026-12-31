"use strict";
/* What the driver may touch while the car moves, kept to very little:
   - a tap on the screen brings three big buttons: Cop here, Mute, End. A few seconds later they are gone;
   - typing and Settings stay closed while moving. "Talk" opens the microphone, "I'm a passenger" opens everything until the next long stop;
   - after two hours of driving a card suggests a break and can add a stop on the way. */
window.TAP=(()=>{
const B=document.body,fa=()=>S.lang==='fa',t1=t=>fa()?tr(t):t;S.lock??=true;S.rest??=true;
Object.assign(FA,{'Mute':'قطع صدا','Unmute':'وصل صدا','Settings open when you stop':'تنظیمات وقتی بایستید باز می‌شود','You’re driving':'در حال رانندگی هستید','Say it instead of typing':'به‌جای نوشتن، بگویید','It is safer to do this while parked':'این کار هنگام توقف امن‌تر است','Talk':'صحبت کنید','I’m a passenger':'من مسافر هستم','OK':'باشد',
'No typing while the car moves':'بدون نوشتن هنگام حرکت','Search and Settings open when you stop. Talking always works':'جستجو و تنظیمات وقتی بایستید باز می‌شوند. صحبت کردن همیشه کار می‌کند','Remind me to take a break':'یادآوری استراحت','After 2 hours of driving':'بعد از ۲ ساعت رانندگی','A 15 minute break wakes you up':'۱۵ دقیقه استراحت سرحالتان می‌کند','Find a stop':'یک جای توقف','Not now':'الان نه','Looking for a stop on your way':'در جستجوی توقف سر راه','No stop found on your way. Try again later.':'توقفی سر راه پیدا نشد. بعداً دوباره امتحان کنید.','Rest area':'استراحتگاه','Gas station':'پمپ بنزین'});
{const base=tr;tr=t=>{const m=t.trim().match(/^(\d+) hours of driving$/),a=t.trim().match(/^Arrive (.+)$/);return m?fd(m[1])+' ساعت رانندگی':a?'رسیدن '+base(a[1]):base(t)}}
const V=(p,w=2.3)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
document.head.insertAdjacentHTML('beforeend',`<style>
#three,#lock,#rest{font-family:Overpass,Arial,sans-serif;position:fixed;left:10px;right:10px;max-width:620px;margin:auto;bottom:calc(14px + var(--b));color:#fff}.fa :is(#three,#lock,#rest){font-family:inherit;direction:rtl}
#three{display:none;z-index:7;gap:10px;grid-template-columns:1.25fr 1fr 1fr}
body.drive.tools:not(.asking):not(.replaying){--dash:calc(var(--three,190px) + 14px + var(--b,0px));--gap:10px}
.drive.tools:not(.asking):not(.replaying) #three{display:grid}.drive.tools:not(.asking) :is(#dash,#gear2,#here,.maplibregl-ctrl-attrib){display:none!important}.drive.tools #side>:not(#recenter){display:none!important}
.fresh #three{pointer-events:none}
#three>button{height:108px;border-radius:24px;background:#0c0b0ef5;border:2.5px solid rgb(var(--n));color:#fff;font-weight:900;font-size:23px;line-height:1.1;display:grid;place-content:center;justify-items:center;gap:7px}#three>button svg{width:42px;height:42px}
#three #t_cop{background:rgb(var(--n));color:var(--on)}#three>button:active{opacity:.7}
#three>div{grid-column:1/-1;display:flex;align-items:center;gap:10px;background:#0c0b0ef5;border:2px solid rgb(var(--n)/.6);border-radius:18px;padding:7px 8px 7px 16px}#three>div span{flex:1;font-weight:900;font-size:25px;line-height:1.1;padding-top:4px}#three>div small{display:block;font-weight:600;font-size:18px;color:#d9cfc6}#three>div .btn{min-height:52px;background:#ffffff1c;color:#fff}
#three #wrong{display:none;grid-column:1/-1;min-height:54px}
@media(max-width:374px){#three>button{height:96px;font-size:20px}}@media(orientation:landscape) and (max-height:520px){#three{left:auto;width:52vw}#three>button{height:78px;font-size:18px;gap:3px}#three>button svg{width:30px;height:30px}#three>div span{font-size:19px}#three>div small{font-size:15px}}
#lock,#rest{z-index:16;background:#0c0b0ef7;border:2.5px solid rgb(var(--n));border-radius:26px;padding:20px 16px 16px;text-align:center;box-shadow:0 8px 40px #000c}#rest{z-index:8}
#lock b,#rest b{font-weight:900;font-size:29px;line-height:1.15;display:block}#lock p,#rest p{margin:6px 0 14px;font-size:20px;line-height:1.3;color:#e8ded3}
#lock .big{height:112px;width:100%;border-radius:22px;background:rgb(var(--n));color:var(--on);font-weight:900;font-size:28px;display:flex;align-items:center;justify-content:center;gap:16px}#lock .big svg{width:52px;height:52px}#lock .big[hidden]{display:none}
#lock .two{display:grid;grid-template-columns:1.6fr 1fr;gap:10px;margin-top:10px}#lock .two button,#rest button{min-height:62px;border-radius:18px;background:#ffffff1c;color:#fff;font-weight:800;font-size:20px;line-height:1.15;padding:3px 8px 0}
#rest div{display:grid;grid-template-columns:1fr 1fr;gap:10px}#rest button{min-height:80px;font-size:23px}#rest button.go{background:rgb(var(--n));color:var(--on)}#rest .list{grid-template-columns:1fr}#rest .list button{min-height:66px;font-size:21px}#rest[hidden],#lock[hidden]{display:none}
.asking #rest,.arrived #rest,.replaying #rest,.drive.tools #rest{display:none}
</style>`);
/* ---------- three buttons ---------- */
B.insertAdjacentHTML('beforeend',`<div id="three"><div><span><i style="font-style:normal"></i><small></small></span></div><button type="button" id="t_cop">${$('cop').querySelector('svg').outerHTML}<span>Cop here</span></button><button type="button" id="t_mute"></button><button type="button" id="t_end">${V('<path d="M5 5l14 14M19 5L5 19"/>',3)}<span>End</span></button></div>`);
const three=$('three'),row=three.firstElementChild,A=row.querySelector('i'),L=row.querySelector('small');
/* "Send my arrival time" and the recorder's "That was wrong" used to sit on the bottom bar */
if($('eta2'))row.append($('eta2'));if($('wrong'))three.append($('wrong'));
const close=()=>{clearTimeout(toolT);B.classList.remove('tools')};
$('t_cop').onclick=()=>{close();mark()};$('t_end').onclick=()=>{close();$('end').click()};$('t_mute').onclick=()=>{$('snd').click();paint();tools()};
let muted=null;function paint(){if(S.mute!==muted||$('t_mute').dataset.l!==S.lang){muted=S.mute;$('t_mute').dataset.l=S.lang;$('t_mute').innerHTML=V('<path d="M4 9v6h4l5 4V5L8 9z"/>'+(S.mute?'<path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>':'<path d="M17 9l5 6M22 9l-5 6"/>'))+'<span></span>';$('t_mute').lastElementChild.textContent=t1(S.mute?'Unmute':'Mute')}
 const a=t1('Arrive '+(ORI.get($('eta').firstChild||{})?.en||$('eta').textContent)),b=$('left').textContent+($('stopof')?.textContent?' · '+$('stopof').textContent:'');if(A.textContent!==a)A.textContent=a;if(L.textContent!==b)L.textContent=b}
setInterval(()=>B.classList.contains('tools')&&driving&&paint(),400);{const base=tools;const w=()=>{if(driving)paint()};new MutationObserver(()=>B.classList.contains('tools')&&w()).observe(B,{attributes:true,attributeFilter:['class']})}
new ResizeObserver(()=>three.offsetHeight&&document.documentElement.style.setProperty('--three',three.offsetHeight+'px')).observe(three);

/* ---------- no typing while moving ---------- */
let moving=false,over=0,slowAt=0,pass=false,parkedAt=0,again=null,openFor=0;
const locked=()=>S.lock&&moving&&!pass&&!sim;
B.insertAdjacentHTML('beforeend',`<div id="lock" hidden role="dialog"><b></b><p></p><button type="button" class="big">${V('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',2.2)}<span>Talk</span></button><div class="two"><button type="button">I’m a passenger</button><button type="button">OK</button></div></div>`);
const K=$('lock'),[big]=K.getElementsByClassName('big'),[me1,ok]=K.querySelectorAll('.two button');let hideT;
function show(kind,then){again=then;K.querySelector('b').textContent=kind==='type'?'You’re driving':'Settings open when you stop';K.querySelector('p').textContent=kind==='type'?'Say it instead of typing':'It is safer to do this while parked';big.hidden=kind!=='type'||driving;K.hidden=false;clearTimeout(hideT);hideT=setTimeout(hide,9000);if(fa())trAll(K)}
function hide(){K.hidden=true;again=null;clearTimeout(hideT)}
big.onclick=()=>{hide();$('mic').click()};ok.onclick=hide;me1.onclick=()=>{const f=again;pass=true;hide();f?.()};
/* the tap itself is stopped, so the keyboard doesn't jump up and down again */
for(const n of['touchend','mousedown','click'])$('q').addEventListener(n,e=>{if(!locked())return;e.preventDefault();e.stopPropagation();if(n!=='mousedown'&&K.hidden)show('type',()=>$('q').focus())},{capture:true,passive:false});
$('q').addEventListener('focus',()=>{if(locked()){$('q').blur();show('type',()=>$('q').focus())}});
{const base=$('gear').onclick;$('gear').onclick=e=>{if(locked())return show('set',()=>base.call($('gear'),e));return base.call($('gear'),e)}}
setInterval(()=>{const now=Date.now(),v=sim?0:spd;
 if(v>2.4){if(++over>1)moving=true;slowAt=0;parkedAt=0}else{over=0;if(v<1){slowAt||=now;parkedAt||=now;if(now-slowAt>1500)moving=false}}
 /* a passenger stays a passenger until the car has stood still for five minutes: the next driver may be alone */
 if(pass&&parkedAt&&now-parkedAt>300000)pass=false;if(!moving&&!K.hidden)hide();
 /* started to drive with the keyboard or Settings open */
 if(locked()&&(document.activeElement===$('q')||!$('sheet').hidden)){if(++openFor>4){openFor=0;const s=!$('sheet').hidden;if(s)$('sheet').hidden=true;else $('q').blur();show(s?'set':'type',s?()=>$('gear').onclick():()=>$('q').focus())}}else openFor=0;
 rest(now,v)},1000);

/* ---------- a break after two hours ---------- */
const TWO=7200,PAUSE=900000;let D=Object.assign({s:0,at:0,next:TWO},load('awake',{}));if(!(Date.now()-D.at<PAUSE))D={s:0,at:0,next:TWO};let saved=0,shownAt=0;
B.insertAdjacentHTML('beforeend','<div id="rest" hidden role="dialog"><b></b><p>A 15 minute break wakes you up</p><div><button type="button" class="go">Find a stop</button><button type="button">Not now</button></div></div>');
const R0=$('rest'),btns=R0.querySelector('div');
function rest(now,v){if(v>2.4){if(D.at&&now-D.at>PAUSE)D={s:0,at:0,next:TWO};D.s+=D.at?Math.min(15,(now-D.at)/1000):1;D.at=now;if(now-saved>30000){saved=now;save('awake',D)}}
 if(!R0.hidden){if(v>2.4&&now-shownAt>40000){R0.hidden=true;D.next=D.s+1800}return}
 /* it waits for a red light, and comes up on the move only when there has been none for ten minutes and no turn is near */
 if(S.rest&&!sim&&D.s>=D.next&&(v<1?D.at&&now-D.at<PAUSE/3:D.s>D.next+600&&(!driving||(nextStep()?.at??1e9)-pn>900)))offer(now)}
function offer(now){shownAt=now;R0.querySelector('b').textContent=Math.max(2,Math.floor(D.s/3600))+' hours of driving';R0.querySelector('p').textContent='A 15 minute break wakes you up';btns.hidden=false;R0.querySelector('.list')?.remove();R0.hidden=false;chimeSoft();if(fa())trAll(R0)}
const chimeSoft=()=>S.beep&&chime(.12);
btns.lastElementChild.onclick=()=>{R0.hidden=true;D.next=D.s+3600;save('awake',D)};
btns.firstElementChild.onclick=async()=>{shownAt=Date.now();R0.querySelector('p').textContent='Looking for a stop on your way';const L=await places().catch(()=>[]);if(R0.hidden)return;if(!L.length){R0.querySelector('p').textContent='No stop found on your way. Try again later.';return}
 R0.querySelector('p').textContent='';btns.hidden=true;btns.style.display='none';const d=document.createElement('div');d.className='list';for(const x of[...L,null]){const b=document.createElement('button');b.type='button';b.textContent=x?t1(x.n)+' · '+t1(fmtD(x.m)):t1('Not now');if(x)b.classList.add('go');b.onclick=()=>{R0.hidden=true;btns.style.display='';d.remove();D.next=D.s+(x?1800:3600);save('awake',D);if(x){driving?TRIP.detour(x):pick({n:x.n,a:'',p:x.p,s:null})}};d.append(b)}R0.append(d)};
/* rest areas and gas stations close to the road ahead, or around the car when there is no route */
async function places(){if(!pos)return[];const P=driving&&route?[1500,5000,10000,16000,24000].filter(x=>pn+x<route.len).map(x=>at(pn+x).q):[pos],f=p=>p[1].toFixed(5)+','+p[0].toFixed(5);if(!P.length)P.push(pos);
 const e=await overpass('[out:json][timeout:20];('+P.map(p=>`nwr[highway~"^(rest_area|services)$"](around:2500,${f(p)});nwr[amenity=fuel][name](around:1200,${f(p)});`).join('')+');out tags center 80;'),o=[];
 for(const x of e){const c=x.center||x;if(c.lon==null)continue;const p=[c.lon,c.lat],hw=!!x.tags?.highway;let m=dist(pos,p);if(driving&&route){const s=snap(p,idx);if(s.d>(hw?250:350)||s.p<pn+400)continue;m=s.p-pn}else if(Math.abs(adiff(hdg,brg(pos,p)))>100&&m>800)continue;o.push({n:x.tags.name||(hw?'Rest area':'Gas station'),p,m,w:m-(hw?6000:0)})}
 const seen=[];return o.sort((a,b)=>a.w-b.w).filter(x=>!seen.some(y=>dist(y.p,x.p)<200)&&seen.push(x)).slice(0,3).sort((a,b)=>a.m-b.m)}
/* ---------- Settings ---------- */
const add=(k,a,b,ref)=>{const l=document.createElement('label');l.className='sw';l.innerHTML=`<span>${a}<small>${b}</small></span><input type="checkbox" id="s_${k}">`;$(ref).closest('label').after(l);const e=$('s_'+k);e.checked=S[k];e.onchange=()=>{S[k]=e.checked;save('set',S)};if(fa())trAll(l)};
add('rest','Remind me to take a break','After 2 hours of driving','s_over');add('lock','No typing while the car moves','Search and Settings open when you stop. Talking always works','s_over');
if(fa())for(const e of[three,K,R0])trAll(e);{const base=setLang;setLang=async l=>{const r=base(l);for(const e of[three,K,R0])trAll(e);muted=null;return r}}
return{locked,show,hide,get moving(){return moving},get awake(){return D},offer:()=>offer(Date.now()),places}})();
