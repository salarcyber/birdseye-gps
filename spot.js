"use strict";
/* Boxes around vehicles on a traffic camera. spot-worker.js finds them, this part follows each one between looks and draws.
   Green is moving, red is stopped. No speeds: a camera with unknown height and zoom can't tell them honestly. */
const Tracks=(()=>{
const over=(a,b)=>{const w=Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]),h=Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]);return w<=0||h<=0?0:w*h/(a[2]*a[3]+b[2]*b[3]-w*h)};
const where=(t,at)=>{const s=Math.min(1.2,Math.max(0,(at-t.at)/1000));return[t.b[0]+t.vx*s,t.b[1]+t.vy*s,t.b[2],t.b[3]]};
let ids=0;
/* T: what is being followed, L: what was just found, at: when that picture was taken (ms) */
function step(T,L,at){const pairs=[];T.forEach((t,i)=>{const g=where(t,at);L.forEach((d,j)=>{const o=over(g,d.b),far=Math.hypot(g[0]+g[2]/2-d.b[0]-d.b[2]/2,g[1]+g[3]/2-d.b[1]-d.b[3]/2)/Math.max(g[2],g[3]),z=Math.max(g[2]*g[3],d.b[2]*d.b[3])/Math.min(g[2]*g[3],d.b[2]*d.b[3]);if(z<2.6&&(o>.15||far<(t.n<2?1.1:.7)))pairs.push([o-far,i,j])})});
 pairs.sort((a,b)=>b[0]-a[0]);const ui=new Set,uj=new Set;
 for(const[,i,j]of pairs){if(ui.has(i)||uj.has(j))continue;ui.add(i);uj.add(j);const t=T[i],d=L[j],s=Math.max(.05,(at-t.at)/1000),g=where(t,at),c=[d.b[0]+d.b[2]/2,d.b[1]+d.b[3]/2],p=t.path.at(-1),k=t.n<2?1:.45;
  t.vx+=((c[0]-p[1])/s-t.vx)*k;t.vy+=((c[1]-p[2])/s-t.vy)*k;const w=g[2]+(d.b[2]-g[2])*.4,h=g[3]+(d.b[3]-g[3])*.4;t.b=[c[0]-w/2,c[1]-h/2,w,h];t.at=at;t.n++;t.miss=0;t.p=d.p;t.kinds[d.k]=(t.kinds[d.k]||0)+d.p;
  t.path.push([at,...c]);while(t.path.length>2&&at-t.path[0][0]>3500)t.path.shift();
  /* moved less than a third of its own size in 2 seconds or more: stopped */
  const a=t.path[0];if(at-a[0]>=2000)t.still=Math.hypot(c[0]-a[1],c[1]-a[2])<.3*Math.max(w,h);if(t.still){t.vx*=.3;t.vy*=.3}}
 T=T.filter((t,i)=>ui.has(i)||++t.miss<=(t.n>3?2:0));
 L.forEach((d,j)=>{if(!uj.has(j))T.push({id:++ids,b:d.b.slice(),vx:0,vy:0,at,n:1,miss:0,p:d.p,kinds:{[d.k]:d.p},path:[[at,d.b[0]+d.b[2]/2,d.b[1]+d.b[3]/2]],still:false})});return T}
const kind=t=>Object.entries(t.kinds).sort((a,b)=>b[1]-a[1])[0][0];
/* shown once it was found twice, or right away when it is certain */
const sure=t=>t.n>1||t.p>.6;
return{step,where,kind,sure}})();
if(typeof module!=='undefined')module.exports=Tracks;
else window.SPOT=(()=>{
const T={'CAR':'خودرو','TRUCK':'کامیون','BUS':'اتوبوس','BIKE':'موتور','Finding cars':'در حال پیدا کردن خودروها','No cars in view':'خودرویی دیده نمی‌شود','Car boxes need the live video':'کادر خودروها فقط با ویدیوی زنده','Car boxes don’t work on this phone':'کادر خودروها روی این گوشی کار نمی‌کند'};
Object.assign(FA,Object.fromEntries(Object.entries(T).filter(([k])=>!(k in FA))));
{const base=tr;tr=t=>{const m=t.trim().match(/^(\d+) vehicles?(?: · (\d+) stopped)?$/);return m?fd(m[1])+' خودرو'+(m[2]?` · ${fd(m[2])} ایستاده`:''):base(t)}}
let W=null,dead=false,alive=false,n=0,wait=null,fast=false,slow=0;
function worker(){if(W||dead)return;try{W=new Worker('spot-worker.js?v=1')}catch{dead=true;return}W.onerror=()=>{dead=true;W=null;wait?.(null)};W.onmessage=({data:m})=>{if(m.ready)return void(alive=true);if(m.dead){console.warn('car boxes',m.dead);dead=true;W=null;return wait?.(null)}if(m.ms>1500&&++slow>2)fast=true;wait?.(m.err?null:m.L)}}
const ask=(px,w,h)=>new Promise(ok=>{wait=v=>{wait=null;ok(v)};W.postMessage({n:++n,px:px.buffer,W:w,H:h,fast},[px.buffer])});
/* box: element with <video>, <img> and .camlive (see show() in cams.js). say(text) gets the count */
function start(box,say){let off=false,tr1=[],raf=0,size=null,said='';const cv=document.createElement('canvas');cv.className='spots';cv.setAttribute('aria-hidden','true');box.append(cv);const v=box.querySelector('video'),im=box.querySelector('img'),tag=box.querySelector('.camlive'),g=cv.getContext('2d'),grab=document.createElement('canvas'),gx=grab.getContext('2d',{willReadFrequently:true});
 const tell1=t=>{if(t!==said)say(said=t)};let lastPic='',pic=null,bad=0;
 /* one picture to look at, or null when there is nothing new. Throws when the phone won't let the app read it */
 async function frame(){let s=v,w=v.videoWidth,h=v.videoHeight;if(tag.dataset.k==='LIVE'){if(!w)return null}else if(tag.dataset.k==='PHOTO'&&im.src){if(im.src===lastPic)return null;lastPic=im.src;pic=new Image;pic.crossOrigin='anonymous';pic.src=im.src+(im.src.includes('?')?'&':'?')+'b=1';try{await pic.decode()}catch{tr1=[];tell1('Car boxes need the live video');return null}s=pic;w=pic.naturalWidth;h=pic.naturalHeight}else return null;
  const r=Math.min(1,720/w);grab.width=Math.round(w*r);grab.height=Math.round(h*r);const at=performance.now();gx.drawImage(s,0,0,grab.width,grab.height);const d=gx.getImageData(0,0,grab.width,grab.height).data;return{d,at,w:grab.width,h:grab.height,photo:s!==v}}
 (async()=>{tell1('Finding cars');worker();while(!off){if(dead){tr1=[];tell1('Car boxes don’t work on this phone');break}
   let f=null;try{f=await frame()}catch(e){if(++bad>2){tr1=[];tell1('Car boxes don’t work on this phone');break}}
   if(!f||wait){await new Promise(r=>setTimeout(r,250));continue}
   const L=await ask(f.d,f.w,f.h);if(off)break;if(!L){await new Promise(r=>setTimeout(r,400));continue}
   if(f.photo)tr1=[];size=[f.w,f.h];tr1=Tracks.step(tr1,L,f.at);if(f.photo)tr1.forEach(t=>t.photo=true);
   const S1=tr1.filter(t=>Tracks.sure(t)||t.photo),st=S1.filter(t=>t.still).length;tell1(S1.length?`${S1.length} vehicle${S1.length===1?'':'s'}${st?` · ${st} stopped`:''}`:'No cars in view');await new Promise(r=>setTimeout(r,60))}})();
 const NAME={car:'CAR',truck:'TRUCK',bus:'BUS',bike:'BIKE'};
 function draw(){if(off)return;raf=requestAnimationFrame(draw);const w=box.clientWidth,h=box.clientHeight,d=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);if(!size)return;
  const cover=getComputedStyle(v).objectFit==='cover',k=(cover?Math.max:Math.min)(w/size[0],h/size[1]),ox=(w-size[0]*k)/2,oy=(h-size[1]*k)/2,now=performance.now();g.textBaseline='alphabetic';
  for(const t of tr1){if(!Tracks.sure(t)&&!t.photo)continue;const b=Tracks.where(t,now),pad=3,x=ox+b[0]*k-pad,y=oy+b[1]*k-pad,bw=b[2]*k+2*pad,bh=b[3]*k+2*pad,c=t.still?'#ff5a3d':'#7dff9b',a=Math.max(5,Math.min(bw,bh)*.3);if(x>w||y>h||x+bw<0||y+bh<0)continue;
   g.strokeStyle=c;g.lineWidth=bw<26?1.6:2.4;g.beginPath();for(const[px,py,sx,sy]of[[x,y,1,1],[x+bw,y,-1,1],[x,y+bh,1,-1],[x+bw,y+bh,-1,-1]]){g.moveTo(px+sx*a,py);g.lineTo(px,py);g.lineTo(px,py+sy*a)}g.stroke();
   if(bw>30){const s=S.lang==='fa'?tr(NAME[Tracks.kind(t)]):NAME[Tracks.kind(t)];g.font='900 11px '+getComputedStyle(document.body).fontFamily;const tw=g.measureText(s).width;g.fillStyle=c;g.fillRect(x-1,y-16,tw+10,14);g.fillStyle='#020a05';g.fillText(s,x+4,y-5)}}}
 draw();return()=>{off=true;cancelAnimationFrame(raf);cv.remove()}}
return{start,get dead(){return dead}}})();
