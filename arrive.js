"use strict";
/* The last stretch: what the building looks like and which side it is on.
   The street picture comes from Google (see /house in relay/README.md). Google's terms don't allow it on the same screen as
   another company's map, so this is a screen of its own and the map is hidden while it shows. Pictures are never saved.
   Without a street picture the building is shown from above, turned so that up is the way the car is going. */
window.HOUSE=(()=>{
S.house??=true;
const URL0=window.RELAY_URL||'',pass=()=>load('mycode','')||load('pass',''),fa=()=>S.lang==='fa',t1=t=>fa()?tr(t):t;
Object.assign(FA,{'Picture of your destination':'عکس مقصد','For the last part of the drive: what the building looks like and which side it’s on. The address is sent to Google to find the picture':'در آخر مسیر نشان می‌دهد ساختمان چه شکلی است و کدام سمت شماست. نشانی برای پیدا کردن عکس به گوگل فرستاده می‌شود','You’re here':'رسیدید','Almost there':'نزدیک شدید','Map':'نقشه','Done':'تمام','From above':'از بالا','Street picture':'عکس خیابان','Loading picture':'در حال باز کردن عکس','No picture here':'عکسی نیست','Working. Houses now show up when you arrive.':'درست است. از این به بعد عکس مقصد نشان داده می‌شود.','Google Street View key':'کلید عکس خیابان گوگل','Google key removed.':'کلید گوگل حذف شد.','Checking key':'در حال بررسی کلید','Google refused that key. Check that billing is on and Street View Static API is turned on.':'گوگل این کلید را قبول نکرد. پرداخت و سرویس Street View Static API باید روشن باشد.','That key works from any website. In Google, limit it to this app’s web address first.':'این کلید از هر سایتی کار می‌کند. اول در گوگل آن را به آدرس این برنامه محدود کنید.','That doesn’t look like a key.':'این شبیه کلید نیست.'});
const MON=['ژانویه','فوریه','مارس','آوریل','مه','ژوئن','ژوئیه','اوت','سپتامبر','اکتبر','نوامبر','دسامبر'];
const when=d=>{const[y,m]=(d||'').split('-');if(!y)return'';return fa()?`${m?MON[m-1]+' ':''}${fd(y)}`:m?new Date(+y,m-1,15).toLocaleDateString('en-US',{month:'long',year:'numeric'}):y};
document.head.insertAdjacentHTML('beforeend',`<style>
#house{position:fixed;inset:0;z-index:13;background:var(--road);color:var(--ink);display:flex;flex-direction:column;font-weight:700;overflow:hidden;padding-bottom:calc(12px + var(--b))}#house[hidden]{display:none}.house #map{visibility:hidden}
#hph{position:relative;flex:none;width:100%;aspect-ratio:4/3;max-height:52vh;margin-top:var(--t);background:#0b0f0c;overflow:hidden}#hph>img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}#hph>p{position:absolute;inset:0;margin:0;display:grid;place-items:center;color:#fffaf1;font-size:18px}
#hsky{position:absolute;left:50%;top:50%;width:0;height:0}#hsky img{position:absolute;width:256px;height:256px;max-width:none}#hring{position:absolute;left:50%;top:50%;width:92px;height:92px;margin:-46px;border:5px solid #fff;border-radius:50%;box-shadow:0 0 0 4px var(--route),0 0 0 7px #000a}
#hx{position:absolute;right:12px;top:calc(12px + var(--t));z-index:2;min-width:50px;height:46px;padding:4px 16px 0;border-radius:14px;background:#0b0f0c;color:#fff;font-weight:900;font-size:17px}
#hcap{margin:0;padding:7px 16px 0;font-size:14px;color:var(--dim);min-height:28px}
#hside{margin:4px 14px 0;flex:1;min-height:120px;max-height:230px;border-radius:22px;background:var(--route);color:var(--on);display:grid;place-content:center;justify-items:center;gap:6px;text-align:center}#hside svg{width:min(46vw,190px);height:auto;display:block}#hside b{font-size:36px;font-weight:900;line-height:1.05;padding-top:6px}#hside.plain b{font-size:42px}
#hinf{padding:14px 18px 0;text-align:center}#hinf b{display:block;font-size:26px;font-weight:900;line-height:1.15}#hinf p{margin:5px 0 0;font-size:17px;color:var(--dim)}
#hbar{display:flex;align-items:center;gap:16px;padding:12px 18px 0;margin-top:auto}#hbar span{font-size:17px;color:var(--dim);white-space:nowrap}#hbar span b{font-size:44px;font-weight:900;line-height:1;color:var(--ink);font-variant-numeric:tabular-nums}#hbar .far{margin-inline-start:auto;font-size:34px;font-weight:900;color:var(--ink)}#hdone{flex:1;min-height:58px;font-size:21px;font-weight:900}#hdone[hidden]{display:none}.fa #hinf,.fa #hcap,.fa #hbar .far{direction:rtl}
@media(orientation:landscape) and (max-height:520px){#house{display:grid;grid-template:auto auto 1fr auto/1fr 1fr;column-gap:12px}#hph{grid-row:1/4;max-height:none;height:auto;align-self:start}#hcap{grid-row:4;grid-column:1}#hside{grid-column:2;margin-top:calc(66px + var(--t))}#hinf,#hbar{grid-column:2}}
</style>`);
document.body.insertAdjacentHTML('beforeend',`<div id="house" hidden role="dialog" aria-label="Your destination"><div id="hph"><p></p><div id="hsky"></div><div id="hring" hidden></div></div><button type="button" id="hx">Map</button><p id="hcap"></p><div id="hside"></div><div id="hinf"><b dir="ltr"></b><p></p></div><div id="hbar"><span><b></b> <i style="font-style:normal"></i></span><button type="button" class="btn go" id="hdone" hidden>Done</button><span class="far"></span></div></div>`);

/* ---------- the picture ---------- */
let H=null,rest=0;const LOOK=450,SHOW=200;
/* the building itself, not the point on the road in front of it */
function target(d,r){const end=r.coords.at(-1),pt=d.s||(dist(d.p,end)>8&&dist(d.p,end)<250?d.p:null),n=(d.n||'').trim(),a=(d.a||'').trim(),num=/^\d+[A-Za-z]?\s+\S/;
 const address=num.test(n)?(a&&!n.includes(',')?n+', '+a.replace(n,'').replace(/^[,\s]+/,''):n):num.test(a)?a:'';return{end,pt,address}}
async function lookup(h){const{end,pt,address}=h;if(!URL0||!pass()||Date.now()<rest||!pt&&!address)return;
 try{const r=await fetch(`${URL0}/house?t=${encodeURIComponent(pass())}`,{method:'POST',body:JSON.stringify({road:end,at:pt,address})});if(r.status===503||r.status===429)rest=Date.now()+600000;if(!r.ok)return;const j=await r.json();if(!j.url||H!==h)return;
  const im=new Image;im.onload=()=>{if(H!==h)return;h.pic=im;h.date=j.date;if(on())picture()};im.onerror=()=>{};im.src=j.url}catch{}}
/* satellite tiles around the building, turned to match the drive */
function above(h){const B=$('hsky');B.textContent='';const c=h.pt||h.near||null;if(!c)return false;const Z=19,n=2**Z*256,x=(c[0]+180)/360*n,y=(1-Math.asinh(Math.tan(c[1]*R))/Math.PI)/2*n,q=330,x0=Math.floor((x-q)/256),y0=Math.floor((y-q)/256);
 for(let i=x0;i*256<x+q;i++)for(let j=y0;j*256<y+q;j++){const m=new Image;m.alt='';m.src=`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${Z}/${j}/${i}`;m.style.left=i*256-x+'px';m.style.top=j*256-y+'px';B.append(m)}
 B.style.transform=`rotate(${-h.h}deg)`;return true}
function picture(){/* the very same picture element is put on screen, so Google is asked once per trip */
 const P=$('hph').querySelector('p'),old=$('hph').querySelector(':scope>img');if(old&&old!==H.pic)old.remove();
 if(H.pic){if(!H.pic.isConnected){H.pic.alt='';$('hph').append(H.pic)}$('hsky').textContent='';$('hring').hidden=true;P.textContent='';$('hcap').textContent=[t1('Street picture'),when(H.date)].filter(Boolean).join(fa()?'، ':', ');return}
 const k=(H.pt||H.near||'')+'';if(H.sky!==k||!$('hsky').firstChild&&k){H.sky=k;H.up=above(H)}$('hring').hidden=!H.up||!H.pt;P.textContent=H.up?'':'No picture here';$('hcap').textContent=H.up?t1('From above')+' · © Esri, Maxar':''}

/* ---------- the screen ---------- */
const on=()=>!$('house').hidden,ARROW={right:'M10 45h112M84 10l38 35-38 35',left:'M130 45H18M56 10L18 45l38 35'};
function side(sd,here){const B=$('hside'),k=sd+here+S.lang;if(B.dataset.k===k)return;B.dataset.k=k;B.className=sd?'':'plain';B.innerHTML=sd?`<svg viewBox="0 0 140 90" fill="none" stroke="currentColor" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ARROW[sd]}"/></svg>`:'';const b=document.createElement('b');b.textContent=sd?sideTxt(sd):t1(here?'You’re here':'Almost there');B.append(b)}
function paint(){const h=H;if(!h)return;side(h.sd,h.here);$('hinf').firstElementChild.textContent=h.name;const p=$('hinf').lastElementChild;p.textContent=h.here?(fa()?`رسیدی${S.who?' '+S.who:''}!`:`You made it${S.who?', '+S.who:''}!`):'';
 $('hbar').firstElementChild.hidden=h.here;$('hbar').querySelector('.far').hidden=h.here;$('hbar').querySelector('.far').textContent=h.here?'':fmtD(h.left);$('hbar').querySelector('b').textContent=Math.round(vNow()*(S.metric?3.6:MPH));$('hbar').querySelector('i').textContent=S.metric?'km/h':'mph';$('hdone').hidden=!h.here}
function show(){if(!H)return;$('house').hidden=false;document.body.classList.add('house');CCTV?.peekOff?.();picture();paint();if(fa())trAll($('house'))}
function hide(){$('hph').querySelector(':scope>img')?.remove();$('house').hidden=true;document.body.classList.remove('house');$('hside').dataset.k=''}
$('hx').onclick=()=>{if(H)H.shut=true;const done=H?.here;hide();if(done)H=null};$('hdone').onclick=()=>$('hx').click();
addEventListener('keydown',e=>{if(e.key==='Escape'&&on()&&!CCTV?.open)$('hx').click()});

let drove=0;
function tick(){if(!S.house){if(on())hide();H=null;return}
 if(H?.here){/* leaves by itself when the car drives off, or after 3 minutes */
  if(driving||(spd>4&&dist(pos,H.near)>Math.max(120,(H.gone=Math.min(H.gone||1e9,dist(pos,H.near)))+60)?++drove>6:(drove=0,false))||Date.now()-H.at>180000){hide();H=null;drove=0}else if(on())paint();return}
 if(!driving||!route||!dest){if(H){hide();H=null}return}
 const left=route.len-pn,last=route.steps.find(s=>s.at>pn+2&&!s.done),end=!last||last.icon==='arrive';
 if(left>LOOK+150){if(H){hide();H=null}return}
 if(left>LOOK)return;
 if(!H||H.dest!==dest||H.route!==route){const shut=H?.dest===dest&&H.shut,old=H?.dest===dest?H:null;H={dest,route,...target(dest,route),h:at(Math.max(0,route.len-3)).h,name:streetOf(dest)||dest.n||'',sd:null,shut,here:false,pic:old?.pic,date:old?.date,near:route.coords.at(-1)};if(!H.pic)lookup(H)}
 H.left=Math.max(0,left);H.sd=arriveSide();
 /* the house number was found on the map after the first look */
 if(!H.pt&&dest.s){H.pt=dest.s;if(!H.pic&&!H.address)lookup(H)}
 if(left<SHOW&&end&&!H.shut&&!on())show();else if(on()){picture();paint()}}
setInterval(tick,300);
/* arriving: this screen instead of the driver's own photo */
{const base=celebrate;celebrate=(street,sd)=>{if(!S.house||!dest||!route)return base(street,sd);const n=H&&H.dest===dest?H:{dest,...target(dest,route),h:at(Math.max(0,route.len-3)).h};if(n!==H){H=n;lookup(n)}Object.assign(n,{sd,here:true,at:Date.now(),name:street||n.name||'',shut:false,near:route.coords.at(-1)});drove=0;$('hside').dataset.k='';setTimeout(()=>{if(H===n){$('toast').hidden=true;show()}})}}

/* ---------- Settings ---------- */
{const l=document.createElement('label');l.className='sw';l.innerHTML='<span>Picture of your destination<small>For the last part of the drive: what the building looks like and which side it’s on. The address is sent to Google to find the picture</small></span><input type="checkbox" id="s_house">';($('s_wx')||$('s_plates')).closest('label').before(l);const e=$('s_house');e.checked=S.house;e.onchange=()=>{S.house=e.checked;save('set',S)};if(fa())trAll(l);
 if(window.SHARE){const d=document.createElement('div');d.id='gset';d.innerHTML='<div style="display:flex;gap:8px;margin:8px 0"><input id="gkey" placeholder="Google Street View key" aria-label="Google Street View key" autocomplete="off" autocapitalize="off" spellcheck="false" style="direction:ltr;flex:1;min-width:0"><button class="btn" id="gsave">Save</button></div><small id="gmsg"></small>';$('mmsg').after(d);d.hidden=!SHARE.owner;
  $('gear').addEventListener('click',()=>{d.hidden=!SHARE.owner});if(fa())trAll(d);
  $('gsave').onclick=async()=>{const k=$('gkey').value.replace(/\s+/g,''),M=t=>{$('gmsg').textContent=t};M('Checking key');try{await SHARE.tell({google:k});rest=0;$('gkey').value='';M(k?'Working. Houses now show up when you arrive.':'Google key removed.')}catch(x){M(x.message)}}}}
return{get on(){return on()},get now(){return H},target}})();
