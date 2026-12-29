"use strict";
/* How to leave a stop, and driving where nothing is mapped. Loaded after the main script and shares its globals.
   A parked phone can't tell which way the car faces: GPS has no direction at a standstill and the compass follows the phone, which is often in a hand.
   So the direction the car last drove in is kept, corrected by the turn sensor for the last slow feet and for backing in, and trusted only near the spot where the car stopped. */

document.head.insertAdjacentHTML('beforeend',`<style>
#turn.leave{background:var(--route)}#turn.leave>div{border-color:var(--on);color:var(--on);grid-template-columns:92px 1fr;padding:12px 14px}#turn.leave #arrow svg{width:92px;height:92px;stroke:var(--on)!important}
#turn.leave #tact{font-size:33px;margin:0;color:var(--on)!important}#turn.leave #tname{font-size:21px;margin-top:6px}#turn.leave #tdist{font-size:26px;margin-top:4px}#turn.leave #tdist:empty,#turn.leave #tname:empty,#turn.leave #tbar{display:none}
#turn.leave.plain>div{grid-template-columns:1fr}#turn.leave.plain #arrow{display:none}
</style>`);

/* ---------- which way the parked car faces ---------- */
let CAR={h:null,ref:null,t:0,drift:0,rate:0,bad:true,still:false,rev:false},PARK=load('park',null),frozen=!!PARK,stopAt=0,fast=0,TR=[],lastFix=0,lastP=null;
const norm=h=>(h%360+360)%360;
function carFix(p,s,h){if(sim)return;const now=performance.now(),gap=lastFix?(now-lastFix)/1000:0,jump=lastP?dist(lastP,p):0;lastFix=now;lastP=p;
 if(stopAt&&now-stopAt>6000)frozen=true;
 /* after a real stop, slow movement is most likely the driver walking with the phone, so only driving speed counts */
 if(frozen){fast=s>3.5&&h!=null?fast+1:0;if(fast<2){if(!s&&carSpot())hdg=PARK.h;return}
  frozen=false;fast=0;stopAt=0;PARK=null;TR=[];CAR.bad=true}
 if(gap>8&&jump>4){CAR.bad=true;if(jump>60)TR=[]}
 if(s>1.2&&h!=null){const gy=sensing(),prev=CAR.h;let c=h,bad=CAR.bad,back=false;
  if(s>=3.5)bad=false;
  else if(prev!=null){const turned=gy&&CAR.ref!=null,off=Math.abs(adiff(turned?prev+yAt(fixAt-LAT*1000)-CAR.ref:prev,h));
   back=off>115||off>65&&CAR.rev;
   /* travel direction flipped but the car didn't turn: it is backing up */
   if(back){c=norm(h+180);if(!turned&&!CAR.still&&now-CAR.t>3000)bad=true}}
  CAR={h:c,ref:gy?yAt(fixAt-LAT*1000):null,t:now,drift:0,rate:prev==null?0:Math.abs(adiff(prev,c)),bad,still:false,rev:back};PARK=null;
  if(!TR.length||dist(TR.at(-1).p,p)>3){TR.push({p:p.slice(),r:!!roadAt(p,h,10)});if(TR.length>120)TR.shift()}}
 else if(s>0)CAR.drift+=s*Math.min(gap,2);
 if(s>0){stopAt=0;return}
 if(stopAt)return;stopAt=now;
 if(PARK&&dist(PARK.p,p)<4)return;
 const gy=sensing()&&CAR.ref!=null,sure=CAR.h!=null&&!CAR.bad&&(gy||CAR.drift<5&&CAR.rate<25);
 PARK={p:p.slice(),h:CAR.h==null?0:norm(CAR.h+(gy?yAt(now)-CAR.ref:0)),t:Date.now(),sure,trail:TR.slice(-120)};
 CAR.h=sure?PARK.h:CAR.h;CAR.ref=null;CAR.drift=0;CAR.rate=0;CAR.still=true;save('park',PARK);if(sure)hdg=PARK.h}
/* the car's place and direction, only when both are known */
const carSpot=()=>PARK?.sure&&pos&&spd<1.5&&Date.now()-PARK.t<10800000&&dist(pos,PARK.p)<Math.max(15,Math.min(25,acc))?PARK:null;

/* ---------- first move ---------- */
const WORD={straight:['Go straight','مستقیم بروید','straight','Go straight'],right:['Pull out right','از سمت راست بیرون بروید','right','Pull out to your right'],left:['Pull out left','از سمت چپ بیرون بروید','left','Pull out to your left'],around:['Turn around','دور بزنید','uturn','Turn around first']};
const sector=a=>Math.abs(a)<=50?'straight':Math.abs(a)>=130?'around':a>0?'right':'left';
const startH=r=>{const s=r.steps.find(x=>x.at>2);return brg(r.coords[0],at(Math.max(6,Math.min(18,s?s.at:18)),r).q)};
/* where the route first meets a real street, and that street's name */
function firstRoad(r,from=0){for(let d=from;d<=Math.min(r.len,from+700);d+=10){const q=at(d,r),x=roadAt(q.q,q.h,10);if(x?.name)return{p:q.q,name:x.name}}
 const n=r.names.find(x=>x[1]);return{p:at(Math.max(from,n?n[0]:0),r).q,name:n?n[1]:''}}
/* the way the car came in: back along its own track to the last mapped street */
function wayIn(P){const T=P.trail||[];for(let i=T.length-1;i>=0;i--)if(T[i].r)return T.slice(i).reverse().map(x=>x.p);return null}
/* Each service knows different parking lots. When the main route starts out on the street, ask the open-map services for a way out through the lot lanes and join it to the main route,
   which keeps its traffic and lane details */
async function throughLot(a,r){const gap=dist(a,r.coords[0]);if(gap<16||gap>600||r.len<150)return r;
 const X=Math.min(r.len-20,Math.max(120,Math.min(400,gap*2))),J=at(X,r),hide=STAT.route,ok=[];
 await Promise.all([valhalla,osrm].map(f=>f(a,J.q,null).then(x=>{const g=dist(a,x.coords[0]);if(g<Math.min(14,gap-8)&&x.len<X+gap*4+300&&(!noToll||x.toll===false)&&Math.abs(adiff(at(x.len-4,x).h,J.h))<60)ok.push(x)},()=>{})));
 if(hide)STAT.route=hide;if(!ok.length)return r;const e=ok.reduce((p,c)=>c.dur<p.dur?c:p);squareUp(e);
 const shift=e.len-X,s0=[...r.steps].reverse().find(s=>s.at<=X)||{at:0,t:0},s1=r.steps.find(s=>s.at>X)||{at:r.len,t:r.dur},tx=s0.t+(s1.t-s0.t)*(X-s0.at)/((s1.at-s0.at)||1),
  cut=L=>(L||[]).filter(v=>v[1]>X).map(v=>[Math.max(X,v[0])+shift,v[1]+shift,...v.slice(2)]),nm=[...r.names].reverse().find(v=>v[0]<=X);
 return mkRoute([...e.coords,...r.coords.slice(J.i+1)],e.dur+r.dur-tx,[...e.steps.filter(s=>s.icon!=='arrive'),...r.steps.filter(s=>s.at>X).map(s=>({...s,at:s.at+shift,t:s.t-tx+e.dur}))],
  {...Object.fromEntries(['live','delay','from','toll'].filter(k=>k in r).map(k=>[k,r[k]])),limits:cut(r.limits),jams:cut(r.jams),names:[...e.names.filter(v=>v[0]<e.len-5),...(nm?[[e.len,nm[1]]]:[]),...r.names.filter(v=>v[0]>X).map(v=>[v[0]+shift,v[1]])],lot:true})}
async function leaveRoute(a,b,h,start){
 if(sim)return fastest(a,b,h);if(spd>1.5){const r=await fastest(a,b,h);return quiet&&spd<7?throughLot(a,r):r}
 const P=carSpot();if(!start)return fastest(a,b,h??P?.h??null);
 if(!P){const r=await throughLot(a,await fastest(a,b,null));r.leave={k:'line'};return r}
 let r=await throughLot(P.p,await fastest(P.p,b,null)),gap=dist(P.p,r.coords[0]),out=null;const W=wayIn(P);
 if(W&&W.length>1&&gap>10&&!r.lot){
  /* the nearest street may be behind a fence or a house: start from the one the car really came from */
  const E=W.at(-1),n=at(500,r).i+1;let d=1e9;for(let i=0;i<Math.min(n,r.coords.length-1);i++)d=Math.min(d,segNear(E,r.coords[i],r.coords[i+1]).d);
  if(d>30)try{r=await fastest(E,b,null);gap=dist(P.p,r.coords[0])}catch{}
  if(gap>25)out=W}
 if(gap>25&&!out){r.leave={k:'toward',P};return r}
 const T=out?brg(P.p,out.find(q=>dist(P.p,q)>14)||out.at(-1)):startH(r);let k=sector(adiff(P.h,T));
 /* needing to turn around on a street: go forward instead when that costs under a minute, and always where turning around isn't possible */
 if(k==='around'&&gap<15)try{const f=await fastest(P.p,b,P.h),near=dist(P.p,f.coords[0])<25&&Math.abs(adiff(P.h,startH(f)))<60,one=roadAt(P.p,P.h,14)?.one||dist(f.coords[0],r.coords[0])>8;
  if(near&&(one||f.from===r.from&&f.dur-r.dur<60)){r=f;k='straight'}}catch{}
 r.leave={k,P,out};return r}

let active=null,quiet=0,quietP=null,leftAt=0;
function leaveBegin(talkIt){active=null;const L=route?.leave;if(!L||sim)return null;if(spd>2.5||L.P&&dist(pos,L.P.p)>30)return null;
 active=L;L.at=pos.slice();L.gap=dist(L.P?.p||pos,route.coords[0]);turnK='leave';arrowOn(true);mapArrow();if(!talkIt)return null;const n=firstRoad(route),w=WORD[L.k],t=faTime(route.dur),far=fmtT(route.dur).replace('min','minutes').replace('hr','hours')+' to your destination.';
 talk((w?w[3]:L.k==='toward'?'Head toward '+(n.name||'the road'):'Follow the line on the map')+'. '+far,w?[w[2],t]:['go',t]);return true}
/* the car stands on the street the route starts on: then it is shown there with the line ahead of it, just like while driving */
const onStreet=L=>/^(line|straight)$/.test(L.k)&&!L.out&&L.gap<=Math.max(14,Math.min(25,acc*1.2));
const arrowOn=on=>['tcase','tline','thead'].forEach(l=>map.getLayer(l)&&map.setLayoutProperty(l,'visibility',on?'visible':'none'));
function leaveEnd(){active=null;arrowOn(!S.nv);leftAt=Date.now();turnK='leave';$('arrow').dataset.k='';map.getSource('tarrow')?.setData(empty)}
/* white arrow on the photo, from the car along the way out. The glowing line shows the way along the street by itself: then the arrow only leads from the car to where the line begins */
let ownLine=null;
function mapArrow(){const L=active,src=map.getSource('tarrow');if(!src)return;blade.remove();ownLine=!!window.RIDE?.live();if(L.k==='toward'||ownLine&&L.gap<=14)return src.setData(empty);
 let c=[L.P?L.P.p:ownLine?L.at:null,...(L.out||[])].filter(Boolean),m=0;if(ownLine)c.push(route.coords[0]);else if(!L.out){const B=at(L.P?26:40);c.push(...route.coords.slice(0,B.i+1),B.q)}
 for(let i=1;i<c.length;i++){const d=dist(c[i-1],c[i]);if(m+d>30){const f=(30-m)/d;c=[...c.slice(0,i),[c[i-1][0]+(c[i][0]-c[i-1][0])*f,c[i-1][1]+(c[i][1]-c[i-1][1])*f]];break}m+=d}
 c=c.filter((q,i)=>!i||dist(q,c[i-1])>.5);if(c.length<2)return src.setData(empty);const e=c.at(-1),h=brg(c.at(-2),e),l=move(e,h-90,6),r=move(e,h+90,6);
 src.setData({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:c}},{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[l,move(e,h,11),r,l]]}}]})}

/* ---------- parking lots and roads that aren't mapped ---------- */
const mapped=()=>!roadC||dist(roadC,pos)>2800||!!roadAt(pos,hdg,spd<7?Math.max(9,Math.min(16,acc)):Math.max(16,Math.min(30,acc)));
/* close to the destination, the way out of the lot no longer matters: point at the place itself */
const atEnd=()=>dest&&dist(pos,dest.p)<350&&route&&route.len-prog<600;
/* true when the car is off the line somewhere the map doesn't cover, or has only just left its spot: look again silently, without announcing a new route each time */
function leaveTrack(wrong){if(sim)return false;if(active){off=0;return true}
 if(!wrong){if(offD<15){quiet=0;quietP=null}return false}
 const m=mapped(),just=Date.now()-Math.max(leftAt,quiet)<25000;if(m&&!just)return false;
 if(!m){quiet=Date.now();if(spd<2.5&&dist(pos,dest.p)<45){setTimeout(()=>driving&&!sim&&dist(pos,dest.p)<60&&arrived());return true}}if(++off<3)return true;
 if(!busy&&Date.now()-lastCalc>(m||!quietP||spd>=7?4000:15000)&&(m||!quietP||dist(quietP,pos)>60)){quietP=pos.slice();reroute('',true)}return true}

/* ---------- the sign ---------- */
let aimR=null,aimV=null;
function leaveSign(){const off=!active&&quiet&&offD>20&&!sim&&!mapped();if(!active&&!off){if($('turn').classList.contains('leave'))$('arrow').dataset.k='';return false}
 const L=active||{k:'toward'},fa=S.lang==='fa',w=WORD[L.k],T=$('turn');if(aimR!==route){aimR=route;aimV=firstRoad(route)}const V=!active&&atEnd()?{p:dest.p,name:dest.n}:aimV,n=V.name;
 let key='leave'+L.k+n,ic='';if(L.k==='toward'){const f=L.P?.p||pos,a=Math.round(adiff(L.P?L.P.h:hdg,brg(f,V.p))/15)*15;key+=a;ic=arrow('straight').replace('<svg','<svg style="transform:rotate('+a+'deg)"');$('tdist').textContent=fmtD(dist(f,V.p))}
 else{$('tdist').textContent='';if(w)ic=arrow({straight:'straight',right:'right',left:'left',around:'uturn'}[L.k])}
 T.hidden=false;T.className='leave'+(L.k==='line'?' plain':'');
 if($('arrow').dataset.k!==key){$('arrow').dataset.k=key;$('arrow').innerHTML=ic;
  $('tact').textContent=w?w[fa?1:0]:L.k==='toward'?(fa?'بروید به طرف':'Head toward'):fa?'خط را دنبال کنید':'Follow the line';
  /* which way the car faces isn't known: say what to do if it is the other way. Not on a one-way street */
  $('tname').textContent=L.k==='toward'?n||(fa?'خیابان':'the road'):L.k==='line'&&L.gap<=25&&!roadAt(route.coords[0],startH(route),12)?.one?(fa?'اگر رو به طرف دیگر هستید، اول دور بزنید':'Facing the other way? Turn around'):n}
 $('lanes').hidden=$('then').hidden=$('here').hidden=true;$('top').classList.remove('turning');if(off&&turnK){turnOnMap(null)}
 focusMap();$('eta').textContent=clock(tLeft());$('left').textContent=fmtT(tLeft())+', '+fmtD(route.len-pn)+(route.live?', live traffic':'');return true}

Object.assign(LEAVE,{route:leaveRoute,begin:leaveBegin,track:leaveTrack,sign:leaveSign,sure:()=>!!carSpot(),
 again(){if(route?.leave){const k=active?.k;leaveBegin(k!==route.leave.k)}else if(active)leaveEnd()},
 active:()=>!!active,
 stop(){if(active)arrowOn(!S.nv);active=null;quiet=0;quietP=null;leftAt=0},
 fix(p,s,h){carFix(p,s,h);if(active){const d=dist(p,active.P?.p||active.at);if(d>12&&s>2.5||d>60)leaveEnd()}},
 /* what the map shows while waiting to leave: the car as it really stands. When its direction isn't known it is drawn facing along the route, never as a bare dot: people look for their car */
 view(){if(!driving||!active)return null;const L=active;if(ownLine!==!!window.RIDE?.live())mapArrow();if(onStreet(L))return null;return L.P?{p:L.P.p,h:L.P.h}:{p:pos,h:brg(pos,route.coords[0])}}});
/* the driver came back to the car after typing the address somewhere else */
setInterval(()=>{if(driving&&active?.k==='line'&&!busy&&carSpot()&&Date.now()-lastCalc>3000)reroute('',true)},1000);
