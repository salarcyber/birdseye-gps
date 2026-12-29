"use strict";
/* The last stretch, on the map itself: the building lights up with its number on it, the camera keeps both the car and the building in view,
   and on arrival a small card says which side it is on. The map never goes away by itself.
   The street picture comes from Google (see /house in relay/README.md). Google's terms don't allow it on the same screen as
   another company's map, so it opens on a screen of its own, only when the driver taps for it. Pictures are never saved. */
window.HOUSE=(()=>{
S.house??=true;
const URL0=window.RELAY_URL||'',pass=()=>load('mycode','')||load('pass',''),fa=()=>S.lang==='fa',t1=t=>fa()?tr(t):t;
Object.assign(FA,{'Picture of your destination':'عکس مقصد','A button near the end of the drive shows the building from the street. The address is sent to Google to find the picture':'در آخر مسیر با یک دکمه ساختمان را از خیابان می‌بینید. نشانی برای پیدا کردن عکس به گوگل فرستاده می‌شود','You’re here':'رسیدید','Almost there':'نزدیک شدید','Map':'نقشه','Done':'تمام','From above':'از بالا','Street picture':'عکس خیابان','See the building':'دیدن ساختمان','Loading picture':'در حال باز کردن عکس','No picture here':'عکسی نیست','Working. Houses now show up when you arrive.':'درست است. از این به بعد عکس مقصد نشان داده می‌شود.','Google Street View key':'کلید عکس خیابان گوگل','Google key removed.':'کلید گوگل حذف شد.','Checking key':'در حال بررسی کلید','Google refused that key. Check that billing is on and Street View Static API is turned on.':'گوگل این کلید را قبول نکرد. پرداخت و سرویس Street View Static API باید روشن باشد.','That key works from any website. In Google, limit it to this app’s web address first.':'این کلید از هر سایتی کار می‌کند. اول در گوگل آن را به آدرس این برنامه محدود کنید.','That doesn’t look like a key.':'این شبیه کلید نیست.'});
const MON=['ژانویه','فوریه','مارس','آوریل','مه','ژوئن','ژوئیه','اوت','سپتامبر','اکتبر','نوامبر','دسامبر'];
const when=d=>{const[y,m]=(d||'').split('-');if(!y)return'';return fa()?`${m?MON[m-1]+' ':''}${fd(y)}`:m?new Date(+y,m-1,15).toLocaleDateString('en-US',{month:'long',year:'numeric'}):y};
document.head.insertAdjacentHTML('beforeend',`<style>
#arr{background:var(--route);color:var(--on);border-radius:16px;padding:5px}#arr[hidden]{display:none}#arr>div{border:3px solid var(--on);border-radius:12px;padding:10px 12px;display:grid;grid-template-columns:auto 1fr auto;gap:4px 14px;align-items:center}
#arr .i svg{width:72px;height:72px;stroke:var(--on)}#arr .i:empty{display:none}#arr .w{min-width:0}#arr .w b{display:block;font-weight:900;font-size:30px;line-height:1.05}#arr .w span{display:block;font-weight:700;font-size:19px;line-height:1.2;margin-top:4px;overflow-wrap:anywhere}#arr .w small{display:block;font-size:16px;font-weight:700;margin-top:3px}
#arr .f{width:64px;height:64px;border-radius:50%;border:3px solid var(--on);background:#000 center/cover}#arr .f[hidden]{display:none}
#arr .d{grid-column:1/-1;min-height:52px;margin-top:6px;border-radius:12px;background:var(--on);color:var(--route);font-weight:900;font-size:20px;padding-top:3px}.fa #arr .w{direction:rtl;text-align:right}.fa #arr .w span{unicode-bidi:plaintext}
.arrived #find,.arrived #list,.arrived #recenter{display:none!important}.arrived:not(.tools) #side>:not(#swap){display:none}
#hsee{justify-self:end;background:#0b0f0c;color:#fff;border:2px solid #fff;border-radius:14px;min-height:48px;padding:4px 16px 0;font-weight:900;font-size:17px;box-shadow:0 2px 8px #0009}#hsee[hidden]{display:none}
.spot{pointer-events:none;display:grid;justify-items:center}.spot b{background:var(--route);color:var(--on);border:3px solid #fff;border-radius:10px;padding:5px 12px 2px;font:900 24px/1.1 Overpass,Arial,sans-serif;white-space:nowrap;max-width:200px;overflow:hidden;text-overflow:ellipsis;box-shadow:0 3px 12px #000c}.spot::after{content:"";border:11px solid #0000;border-top:14px solid #fff;border-bottom:0;margin-top:-1px;filter:drop-shadow(0 3px 3px #0008)}
#house{position:fixed;inset:0;z-index:13;background:var(--road);color:var(--ink);display:flex;flex-direction:column;font-weight:700;overflow:hidden;padding-bottom:calc(12px + var(--b))}#house[hidden]{display:none}.house #map{visibility:hidden}
#hph{position:relative;flex:none;width:100%;aspect-ratio:4/3;max-height:60vh;margin-top:var(--t);background:#0b0f0c;overflow:hidden}#hph>img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
#hx{order:9;margin:auto 14px 0;min-height:60px;border-radius:16px;background:var(--route);color:var(--on);font-weight:900;font-size:22px;padding-top:3px}
#hcap{margin:0;padding:7px 16px 0;font-size:14px;color:var(--dim);min-height:28px}
#hinf{padding:14px 18px 0;text-align:center}#hinf b{display:block;font-size:26px;font-weight:900;line-height:1.15}#hinf p{margin:6px 0 0;font-size:24px;font-weight:900}.fa #hinf p,.fa #hcap{direction:rtl}
@media(orientation:landscape) and (max-height:520px){#house{display:grid;grid-template:1fr auto auto/1.4fr 1fr;column-gap:12px}#hph{grid-row:1/3;max-height:none;height:100%;aspect-ratio:auto}#hcap{grid-row:3;grid-column:1}#hinf{grid-column:2;grid-row:1;align-self:center}#hx{grid-column:2;grid-row:2/4;margin:0 14px}#arr .i svg{width:48px;height:48px}#arr .d{min-height:44px}}
</style>`);
document.body.insertAdjacentHTML('beforeend',`<div id="house" hidden role="dialog" aria-label="Your destination"><div id="hph"></div><button type="button" id="hx">Map</button><p id="hcap"></p><div id="hinf"><b dir="ltr"></b><p></p></div></div>`);
$('turn').insertAdjacentHTML('afterend','<div id="arr" hidden role="status"><div><div class="i"></div><div class="w"><b></b><span></span><small></small></div><div class="f" hidden></div><button type="button" class="d">Done</button></div></div><button type="button" id="hsee" hidden>See the building</button>');

/* ---------- the picture ---------- */
let H=null,rest=0;const LOOK=450;
/* the building itself, not the point on the road in front of it. Many addresses are only known as a point on the street:
   that spot is lit instead (guess), never a building that might be the wrong one */
function target(d,r){const end=r.coords.at(-1),sure=d.s||(dist(d.p,end)>8&&dist(d.p,end)<250?d.p:null),pt=sure||d.p,n=(d.n||'').trim(),a=(d.a||'').trim(),num=/^\d+[A-Za-z]?\s+\S/;
 const address=num.test(n)?(a&&!n.includes(',')?n+', '+a.replace(n,'').replace(/^[,\s]+/,''):n):num.test(a)?a:'';return{end,pt,guess:!sure,address}}
async function lookup(h){const{end,address}=h,pt=h.guess?null:h.pt;if(!S.house||!URL0||!pass()||Date.now()<rest||!pt&&!address)return;
 try{const r=await fetch(`${URL0}/house?t=${encodeURIComponent(pass())}`,{method:'POST',body:JSON.stringify({road:end,at:pt,address})});if(r.status===503||r.status===429)rest=Date.now()+600000;if(!r.ok)return;const j=await r.json();if(!j.url||H!==h)return;
  const im=new Image;im.onload=()=>{if(H!==h)return;h.pic=im;h.date=j.date;paint()};im.onerror=()=>{};im.src=j.url}catch{}}
function picture(){/* the very same picture element is put on screen, so Google is asked once per trip */
 const P=$('hph'),old=P.firstChild;if(old!==H.pic){P.textContent='';H.pic.alt='';P.append(H.pic)}$('hcap').textContent=[t1('Street picture'),when(H.date)].filter(Boolean).join(fa()?'، ':', ')}
const on=()=>!$('house').hidden;
function openPic(){if(!H?.pic)return;$('house').hidden=false;document.body.classList.add('house');CCTV?.peekOff?.();picture();$('hinf').firstElementChild.textContent=H.name;$('hinf').lastElementChild.textContent=H.sd?sideTxt(H.sd):'';if(fa())trAll($('house'))}
function hide(){$('hph').textContent='';$('house').hidden=true;document.body.classList.remove('house')}
$('hsee').onclick=openPic;$('hx').onclick=hide;addEventListener('keydown',e=>{if(e.key==='Escape'&&on()&&!CCTV?.open)hide()});

/* ---------- the building on the map ---------- */
const spot=new maplibregl.Marker({element:el('spot','<b dir="ltr"></b>'),anchor:'bottom'});
const inside=(p,g)=>{let c=false;for(let i=0,j=g.length-1;i<g.length;j=i++)if((g[i][1]>p[1])!==(g[j][1]>p[1])&&p[0]<(g[j][0]-g[i][0])*(p[1]-g[i][1])/(g[j][1]-g[i][1])+g[i][0])c=!c;return c};
/* the drawn outline of the building at this point, or of the closest one within 15 m */
function outline(p){let best=null,bd=15;try{for(const f of map.querySourceFeatures('osm',{sourceLayer:'building'})){const G=f.geometry,A=G.type==='Polygon'?[G.coordinates]:G.type==='MultiPolygon'?G.coordinates:[];
  for(const q of A){const g=q[0];if(Math.abs(g[0][0]-p[0])>.003||Math.abs(g[0][1]-p[1])>.003)continue;if(inside(p,g))return q;for(let i=0;i<g.length-1;i++){const d=segNear(p,g[i],g[i+1]).d;if(d<bd){bd=d;best=q}}}}}catch{}return best}
/* the address is only a point on the street: the map's own house numbers show which building it is. Two houses with that number close by: no guess */
function byNumber(d){const n=(/^(\d+[A-Za-z]?)\s+\S/.exec((d.n||'').trim())||/^(\d+[A-Za-z]?)\s+\S/.exec((d.a||'').trim())||[])[1];if(!n)return null;const L=[];
 try{for(const f of map.querySourceFeatures('osm',{sourceLayer:'housenumber'})){if(String(f.properties.housenumber).toLowerCase()!==n.toLowerCase())continue;for(const p of f.geometry.type==='Point'?[f.geometry.coordinates]:f.geometry.coordinates)if(dist(p,d.p)<150)L.push(p)}}catch{}
 return L.length&&L.every(p=>dist(p,L[0])<20)?L[0]:null}
/* a row of homes is one shape on the map. The house numbers in it show where this home begins and ends: every spot belongs to the closest number */
function unit(q,p){let g=q[0].slice(0,-1);const k=Math.cos(p[1]*R),N=[],far=(a,b)=>Math.hypot((a[0]-b[0])*k,a[1]-b[1])*111195;
 try{for(const f of map.querySourceFeatures('osm',{sourceLayer:'housenumber'}))for(const n of f.geometry.type==='Point'?[f.geometry.coordinates]:f.geometry.coordinates)if(far(n,p)>2.6&&far(n,p)<60&&inside(n,q[0]))N.push(n)}catch{}
 for(const n of N){const mx=(n[0]+p[0])/2,my=(n[1]+p[1])/2,dx=(n[0]-p[0])*k*k,dy=n[1]-p[1],s=a=>(a[0]-mx)*dx+(a[1]-my)*dy,o=[];for(let i=0;i<g.length;i++){const a=g[i],b=g[(i+1)%g.length],u=s(a),v=s(b);if(u<=0)o.push(a);if(u<0&&v>0||u>0&&v<0){const t=u/(u-v);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}g=o}
 let A=0;for(let i=0;i<g.length;i++){const a=g[i],b=g[(i+1)%g.length];A+=(a[0]-p[0])*(b[1]-p[1])-(b[0]-p[0])*(a[1]-p[1])}return N.length&&g.length>2&&Math.abs(A)/2*k*111195**2>18?[[...g,g[0]]]:q}
/* a slow, soft pulse so the eye finds it */
/* in the 3D world the light lies on the ground around the building, so the building itself stays in plain sight. On the other maps it lies on top */
let under=null;const lay=()=>{if(!map.getLayer('houseG'))return;const u=!!map.getLayer('real')&&!!window.REAL?.on;if(u===under&&(!u||map.getLayersOrder().indexOf('houseG')<map.getLayersOrder().indexOf('real')))return;under=u;const b=u?'real':map.getLayer('hazHeat')?'hazHeat':undefined;for(const l of['houseG','houseF','houseW','houseL'])map.moveLayer(l,b);map.setPaintProperty('houseG','line-width',u?64:38);map.setPaintProperty('houseG','line-blur',u?34:16)};
/* in the 3D world the sign points at the roof, not at the ground below it. The small numbers lie on the ground too: from the car they would seem to sit on the wrong home, so they rest while the home glows */
let lift=0,mute=false;const rise=()=>{const on=!!(H?.pt&&window.REAL?.on&&REAL.glow),y=on?-Math.round(8*Math.sin(map.getPitch()*R)/(78271.5*Math.cos(H.pt[1]*R)/2**map.getZoom())):0;if(y!==lift)spot.setOffset([0,lift=y]);if(on!==mute&&map.getLayer('num')){mute=on;map.setPaintProperty('num','text-opacity',on?0:1)}};
map.on('move',rise);
let beat=0;const calm=matchMedia('(prefers-reduced-motion:reduce)');
setInterval(()=>{rise();if(H?.pt)lay();if(H?.pt&&!calm.matches&&map.getLayer('houseG'))map.setPaintProperty('houseG','line-opacity',(beat^=1)?.35:1)},900);
function light(h){if(!ready)return;if(!map.getSource('house')){map.addSource('house',{type:'geojson',data:empty});const b=map.getLayer('hazHeat')?'hazHeat':undefined;
  map.addLayer({id:'houseG',type:'line',source:'house',layout:{'line-join':'round'},paint:{'line-width':38,'line-blur':16,'line-opacity':1,'line-opacity-transition':{duration:800,delay:0}}},b);map.addLayer({id:'houseF',type:'fill',source:'house',paint:{'fill-opacity':.5}},b);map.addLayer({id:'houseW',type:'line',source:'house',layout:{'line-join':'round'},paint:{'line-color':'#fff','line-width':8}},b);map.addLayer({id:'houseL',type:'line',source:'house',layout:{'line-join':'round'},paint:{'line-width':4}},b)}
 if(window.REAL)REAL.glow=null;if(!h?.pt){spot.remove();return void map.getSource('house').setData(empty)}
 for(const i of['houseF','houseG'])map.setPaintProperty(i,i==='houseF'?'fill-color':'line-color',COL.r);map.setPaintProperty('houseL','line-color',COL.r);lay();
 let o=h.guess?null:outline(h.pt);if(o){o=unit(o,h.pt);if(window.REAL){const c=document.createElement('canvas').getContext('2d');c.fillStyle=COL.r;c.fillRect(0,0,1,1);REAL.glow={ring:o[0],c:[...c.getImageData(0,0,1,1).data].slice(0,3).map(v=>v/255)}}}h.found=!!o||h.guess;map.getSource('house').setData({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:o||[Array.from({length:37},(_,i)=>move(h.pt,i*10,12))]}});
 spot.getElement().firstElementChild.textContent=(h.name.match(/^\d+[A-Za-z]?(?=\s)/)||[h.dest.n||h.name])[0];spot.setLngLat(h.pt).addTo(map);pin.remove()}
/* close enough to read, wide enough that the building beside the road stays on the screen */
function zoom(z){if(!H?.pt||H.here)return z;const a=adiff(showH,brg(show,H.pt))*R,d=dist(show,H.pt),k=78271.5*Math.cos(show[1]*R),x=Math.abs(d*Math.sin(a)),y=-d*Math.cos(a);
 return Math.max(16.5,Math.min(z,Math.log2(k*(innerWidth/2-64)/Math.max(8,x)),y>0?Math.log2(k*innerHeight*.12/Math.max(4,y)):99))}
/* arrived: car and building together, turned the way the car stands so left stays left */
function frameBoth(){if(!H?.here||!H.pt)return false;const b=new maplibregl.LngLatBounds();b.extend(show);b.extend(H.pt);map.stop();map.setPadding({top:0,bottom:0,left:0,right:0});const T=$('top').offsetHeight||190,D=$('dash').offsetHeight||150,L=innerHeight<520;
 map.fitBounds(b,{bearing:showH,pitch:S.flat?0:window.STREET?.world?54:30,maxZoom:18.7,padding:{top:L?70:Math.min(innerHeight*.42,T+90),bottom:Math.min(innerHeight*.35,D+60),left:L?innerWidth*.46:75,right:75},duration:matchMedia('(prefers-reduced-motion:reduce)').matches?0:1200});return true}

/* ---------- the arrival card ---------- */
function paint(){const h=H,A=$('arr');document.body.classList.toggle('arrived',!!h?.here);$('hsee').hidden=!(h?.pic&&(h.here||h.left<250));A.hidden=!h?.here;if(!h?.here)return;
 A.querySelector('.i').innerHTML=h.sd?sideIcon(h.sd):'';A.querySelector('b').textContent=h.sd?sideTxt(h.sd):t1('You’re here');A.querySelector('span').textContent=h.name;A.querySelector('small').textContent=fa()?`رسیدی${S.who?' '+S.who:''}!`:`You made it${S.who?', '+S.who:''}!`;
 const f=A.querySelector('.f');f.hidden=!PHOTO;f.style.backgroundImage=PHOTO?`url(${PHOTO})`:'';if(fa())trAll(A)}
/* put the map back to normal */
function clear(){const was=H?.here;hide();H=null;drove=0;light(null);paint();if(was&&!driving){if(parkAt){parkAt=null;if(pos)show=pos.slice()}follow=true;camZ=map.getZoom();chrome()}}
$('arr').querySelector('.d').onclick=clear;

let drove=0;
function tick(){
 if(H?.here){/* leaves by itself when the car drives off, or after 3 minutes */
  if(driving||dest||(!parkAt&&spd>4&&dist(pos,H.near)>Math.max(120,(H.gone=Math.min(H.gone||1e9,dist(pos,H.near)))+60)?++drove>6:(drove=0,false))||Date.now()-H.at>180000)clear();return}
 if(!driving||!route||!dest){if(H)clear();return}
 const left=route.len-pn;if(left>LOOK+150){if(H)clear();return}if(left>LOOK)return;
 if(!H||H.dest!==dest||H.route!==route){const old=H?.dest===dest?H:null;H={dest,route,...target(dest,route),name:streetOf(dest)||dest.n||'',sd:null,here:false,left,pic:old?.pic,date:old?.date,near:route.coords.at(-1)};if(!H.pic)lookup(H);light(H)}
 H.left=Math.max(0,left);H.sd=arriveSide();
 /* the house number was found on the map after the first look */
 if(H.guess&&!dest.s&&Date.now()-(H.seek||0)>900){H.seek=Date.now();const p=byNumber(dest);if(p)dest.s=p}
 if(H.guess&&dest.s){H.pt=dest.s;H.guess=false;light(H);if(!H.pic&&!H.address)lookup(H)}
 /* the outline may load a little later than the car gets here */
 if(!H.found&&Date.now()-(H.tried||0)>1500){H.tried=Date.now();light(H)}
 paint()}
setInterval(tick,300);
/* arriving: the card on the map instead of a full screen */
celebrate=(street,sd)=>{if(!dest||!route)return;const n=H&&H.dest===dest?H:{dest,...target(dest,route),left:0};if(n!==H){H=n;lookup(n)}Object.assign(n,{sd,here:true,at:Date.now(),name:street||n.name||dest.n||'',near:route.coords.at(-1)});drove=0;light(n);setTimeout(()=>{if(H===n){$('toast').hidden=true;paint()}})};

/* ---------- Settings ---------- */
{const l=document.createElement('label');l.className='sw';l.innerHTML='<span>Picture of your destination<small>A button near the end of the drive shows the building from the street. The address is sent to Google to find the picture</small></span><input type="checkbox" id="s_house">';($('s_wx')||$('s_plates')).closest('label').before(l);const e=$('s_house');e.checked=S.house;e.onchange=()=>{S.house=e.checked;save('set',S)};if(fa())trAll(l);
 if(window.SHARE){const d=document.createElement('div');d.id='gset';d.innerHTML='<div style="display:flex;gap:8px;margin:8px 0"><input id="gkey" placeholder="Google Street View key" aria-label="Google Street View key" autocomplete="off" autocapitalize="off" spellcheck="false" style="direction:ltr;flex:1;min-width:0"><button class="btn" id="gsave">Save</button></div><small id="gmsg"></small>';$('mmsg').after(d);d.hidden=!SHARE.owner;
  $('gear').addEventListener('click',()=>{d.hidden=!SHARE.owner});if(fa())trAll(d);
  $('gsave').onclick=async()=>{const k=$('gkey').value.replace(/\s+/g,''),M=t=>{$('gmsg').textContent=t};M('Checking key');try{await SHARE.tell({google:k});rest=0;$('gkey').value='';M(k?'Working. Houses now show up when you arrive.':'Google key removed.')}catch(x){M(x.message)}}}}
return{get on(){return on()},get now(){return H},target,zoom,frame(){paint();return frameBoth()}}})();
