"use strict";
/* My trips: the date, miles, minutes and place of every drive, and the totals. Kept only on this phone, without the way that was driven.
   Also "send my arrival time": a normal text message with the time and a map link, sent by the driver from the phone's own share menu.
   Loaded after replay.js, whose trailFix() hears every GPS reading of a real drive (never a preview). */
window.TRIPS=(()=>{
S.trips??=true;
const T={'My trips':'سفرهای من','Remember my trips':'سفرهایم را به خاطر بسپار','Date, miles and place of each drive. Saved only on this phone, and only while the app is open':'تاریخ، مسافت و مقصد هر رانندگی. فقط روی همین گوشی و فقط وقتی برنامه باز است','Today':'امروز','This week':'این هفته','This year':'امسال','No trips yet. Your next drive shows up here.':'هنوز سفری نیست. رانندگی بعدی اینجا می‌آید.',
 'Drive':'رانندگی','Show more':'بیشتر','Send my list':'فرستادن فهرست','Erase all':'پاک کردن همه','Trips erased':'سفرها پاک شد','Trip erased':'سفر پاک شد','Send my arrival time':'فرستادن زمان رسیدن من','Stop first, then send it':'اول بایستید، بعد بفرستید','Copied. Paste it in a message':'کپی شد. در یک پیام بچسبانید','Could not send it from this phone':'از این گوشی فرستاده نشد','Not during a preview':'در پیش‌نمایش نمی‌شود'};
Object.assign(FA,Object.fromEntries(Object.entries(T).filter(([k])=>!(k in FA))));
const fa=()=>S.lang==='fa',t1=t=>fa()?tr(t):t,MAX=12000;
/* [start, end, meters, place], oldest first */
let L=load('trips',[]),C=load('tripnow',null),still=0,saved=0;if(!Array.isArray(L))L=[];
const keep=()=>{save('trips',L)};
function close(){if(C&&C.m>=300){L.push([C.s,C.e,Math.round(C.m),C.n]);if(L.length>MAX)L=L.slice(-MAX);keep()}C=null;still=0;save('tripnow',null)}
if(C&&Date.now()-C.e>600000)close();
const open=n=>{C={s:Date.now(),e:Date.now(),m:0,n:n||'',p:pos&&pos.slice()}};
/* only driving counts: a trip opens at driving speed, and after a stop slow movement is most likely somebody walking with the phone */
function fix(p,s){if(!S.trips||acc>35)return;const t=Date.now();if(C&&t-C.e>600000)close();
 if(s<1.2){still=still||t;return}if(!C){if(s<3.5)return;open()}
 if(still&&t-still>20000&&s<3.5)return;still=0;
 if(!C.p){C.p=p.slice();C.e=t;return}const d=dist(C.p,p);if(d<Math.max(7,s*1.2))return;
 /* a jump no car can make is a bad reading, not a road */
 if(d/Math.max(1,(t-C.e)/1000)<60)C.m+=d;C.p=p.slice();C.e=t;if(t-saved>10000){saved=t;save('tripnow',C)}}
{const base=window.trailFix;window.trailFix=(p,s)=>{base?.(p,s);fix(p,s)}}
{const base=begin;begin=x=>{base(x);if(!x&&S.trips){close();open(dest?.n)}}}
{const base=stop;stop=k=>{const real=driving&&!sim;base(k);if(real)close()}}
addEventListener('visibilitychange',()=>{if(document.hidden&&C)save('tripnow',C)});

/* ---------- Settings ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>#trsum{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#trsum div{background:var(--road2);border-radius:12px;padding:10px 6px 7px;text-align:center}#trsum b,#trsum small{display:block}#trsum b{font-size:22px;font-weight:900;line-height:1.1;white-space:nowrap}
#trlist .src{display:flex;align-items:center;gap:8px}#trlist .src span{flex:1;min-width:0}#trlist .src b,#trlist .src small{display:block;overflow:hidden;text-overflow:ellipsis}#trlist .btn{flex:none;padding-inline:14px}#trlist p{margin:8px 0}#trbtn{display:flex;gap:8px;margin-top:8px}#trbtn .btn{flex:1}#trips>.sw{margin-top:10px}
#sendeta,#eta2{flex:none}#eta2{padding-inline:12px}#eta2 svg,#sendeta svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;vertical-align:middle}
/* while driving it sits next to End, and like End it only comes up with a tap */
.drive:not(.tools) #eta2{display:none}.drive.tools #eta2{display:grid;place-items:center}.drive.tools:not(.easy) #eta2{grid-row:2;grid-column:5;min-height:50px;padding-top:0}.drive.tools:not(.easy):not(.asking) #end{grid-column:1/5}
.rec.drive.tools:not(.easy):not(.asking) #eta2{grid-column:4;padding-inline:0}.rec.drive.tools:not(.easy):not(.asking) #end{grid-column:5;padding-inline:4px}</style>`);
{const d=document.createElement('div');d.id='trips';d.innerHTML='<h3>My trips</h3><div id="trsum"></div><div id="trlist"></div><div id="trbtn"><button type="button" class="btn go" id="trsend">Send my list</button><button type="button" class="btn" id="trdel">Erase all</button></div><label class="sw"><span>Remember my trips<small>Date, miles and place of each drive. Saved only on this phone, and only while the app is open</small></span><input type="checkbox" id="s_trips"></label>';
 $('log').previousElementSibling.before(d);if(fa())trAll(d);const e=$('s_trips');e.checked=S.trips;e.onchange=()=>{S.trips=e.checked;save('set',S);if(!S.trips)close();paint()}}
let show=8;
const since=k=>{const d=new Date;d.setHours(0,0,0,0);if(k==='week')d.setDate(d.getDate()-d.getDay());if(k==='year')d.setMonth(0,1);return+d};
const sum=k=>{const a=since(k);let m=C&&C.s>=a?C.m:0;for(let i=L.length-1;i>=0&&L[i][0]>=a;i--)m+=L[i][2];return m};
const when=t=>new Date(t).toLocaleString(fa()?'fa-IR-u-ca-gregory':[],{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const el=(t,x,c)=>{const e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;return e};
function paint(){const A=$('trsum'),B=$('trlist');A.textContent=B.textContent='';$('trbtn').hidden=!L.length;$('trbtn').style.display=L.length?'':'none';
 A.style.display=L.length||C?'':'none';for(const[k,n]of[['day','Today'],['week','This week'],['year','This year']]){const d=el('div');d.append(el('b',t1(fmtD(sum(k)))),el('small',t1(n)));A.append(d)}
 if(!L.length)B.append(el('p',t1('No trips yet. Your next drive shows up here.')));
 for(const r of L.slice(-show).reverse()){const d=el('div','','src'),s=el('span');const b=el('b',t1(r[3]||'Drive'));b.dir='auto';s.append(b,el('small',[when(r[0]),t1(fmtD(r[2])),t1(fmtT((r[1]-r[0])/1000))].join(' · ')));
  const x=el('button',t1('Delete'),'btn');x.type='button';x.onclick=()=>{const old=L;L=L.filter(y=>y!==r);keep();paint();toast('Trip erased',()=>{L=old;keep();paint();$('toast').hidden=true})};d.append(s,x);B.append(d)}
 if(L.length>show){const b=el('button',t1('Show more'),'btn');b.type='button';b.style.width='100%';b.onclick=()=>{show+=30;paint()};B.append(b)}}
$('trdel').onclick=()=>{const old=L;L=[];keep();paint();toast('Trips erased',()=>{L=[...old,...L];keep();paint();$('toast').hidden=true})};
/* opens in Numbers, Excel and Google Sheets. A place name must not turn into a formula there */
const cell=v=>{let s=String(v);if(/^[=+\-@\t]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'},two=n=>String(n).padStart(2,'0');
function sheet(){const u=S.metric?1000:MI,day=t=>{const d=new Date(t);return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())},hm=t=>{const d=new Date(t);return two(d.getHours())+':'+two(d.getMinutes())};
 return'\ufeff'+[['Date','Start','End',S.metric?'Kilometers':'Miles','Place'],...L.map(r=>[day(r[0]),hm(r[0]),hm(r[1]),(r[2]/u).toFixed(1),r[3]])].map(r=>r.map(cell).join(',')).join('\r\n')}
$('trsend').onclick=async()=>{const f=new File([sheet()],'my-trips.csv',{type:'text/csv'});
 if(navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)};
{const base=$('gear').onclick;$('gear').onclick=e=>{show=8;paint();return base?.call($('gear'),e)}}
{const base=setLang;setLang=async l=>{const r=base(l);paint();return r}}

/* ---------- send my arrival time ---------- */
const MSG=(at,p)=>{const u='https://www.google.com/maps?q='+p[1].toFixed(5)+','+p[0].toFixed(5);return fa()?`در راهم. حدود ${tr(at)} می‌رسم. الان اینجا هستم: ${u}`:`On my way. I should be there around ${at}. I’m here now: ${u}`};
async function send(){if(!pos||!route)return toast('Waiting for GPS');if(sim)return toast('Not during a preview');
 /* the share menu covers the map, so never while the car moves */
 if(spd>2.2)return toast('Stop first, then send it');
 const text=MSG(clock(driving?tLeft():route.dur),pos);
 if(navigator.share)try{await navigator.share({text});return}catch(e){if(e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(text);toast('Copied. Paste it in a message')}catch{toast('Could not send it from this phone')}}
const PIC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/></svg>';
const button=(id,c)=>{const b=document.createElement('button');b.type='button';b.id=id;b.className=c;b.setAttribute('aria-label',t1('Send my arrival time'));b.innerHTML=PIC;b.onclick=send;return b};
$('cx').before(button('sendeta','ic'));$('end').before(button('eta2','btn'));
paint();
return{fix,send,MSG,sheet,sum,get list(){return L},get now(){return C}}})();
