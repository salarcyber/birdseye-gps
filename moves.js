"use strict";
/* Changing lanes in good time. Three steps, and the sign, the voice and the line say the same thing:
   1. "In half a mile, turn left. Start moving left"   2. "In 700 feet, turn left. Be in the left lane now"   3. "Turn left at this light"
   How early depends on the road: about a mile on a highway, half a mile on a fast road, a couple of blocks in the city, and sooner with more lanes to cross.
   lane-plan.js holds those distances, ride.js draws the line by them. The phone can't tell which lane the car is in, so this is always the lane to be in. */
window.MOVES=(()=>{
let last=null;
const sideOf=s=>/left/.test(s?.icon)?'left':/right/.test(s?.icon)?'right':'';
/* what is known here: null when every lane is fine, or nothing is sure. set: the good lanes, counted from the left, of the n lanes the car is on now */
function view(s,d){const side=sideOf(s);if(!side||d<0||typeof LanePlan==='undefined'||s.circ||s.leaves)return null;const l=window.RIDE?.laneAt(pn),h=window.RIDE?.here(pn),L=LanePlan.lead(h?.h||'',Math.max(h?.mph||limitHere||0,h?.h?0:spd*MPH)||0);
 if(!l?.want)/* a short gap in the map: the sign doesn't go away and come back */return last&&last.s===s&&last.r===route&&pn-last.p<170&&pn>=last.p?last.v:null;if(l.n<2)return last=null;let set=l.want.slice().sort((a,b)=>a-b);if(set.at(-1)-set[0]!==set.length-1)return null;/* no arrows on the map: which lane begins or ends here is a guess, so the lanes on the side of the turn all count */if(!h?.r?.m)set=[...Array(l.n).keys()].filter(i=>side==='left'?i<=set.at(-1):i>=set[0]);if(set.length>=l.n)return null;
 /* the farthest any lane is from a good one */const far=Math.max(set[0],l.n-1-set.at(-1)),lead=L.d+(Math.min(3,far)-1)*L.per,near=Math.max(180,spd*18);if(d>lead)return null;
 const k=set[0]===0?'L':set.at(-1)===l.n-1?'R':'M';/* beside a lane that must turn off first, the good lanes lie away from the turn for a while. "Turn right, start moving left" would only confuse: the line shows it, and the words come when the way is free */if(set[0]!==l.n-1-set.at(-1)&&(side==='left')===(set[0]>l.n-1-set.at(-1)))return last=null;const to=side;
 const v={n:l.n,set,side,to,k,lead,stage:d>Math.max(near,L.d*.45)?'move':'be'};last={s,r:route,p:pn,v};return v}
const N=['','','2 ','3 ','4 '],F=['','','دو ','سه ','چهار '],FS={left:'چپ',right:'راست'};
/* "left lane", "2 right lanes", "2nd lane from the left" */
function lanes(v){const m=v.set.length;if(v.k!=='M')return(N[m]??m+' ')+(v.k==='L'?'left':'right')+' lane'+(m>1?'s':'');if(m===1&&v.n>3){const a=v.set[0]+1,b=v.n-v.set[0];return a<=b?`${['','','2nd','3rd','4th'][a]} lane from the left`:`${['','','2nd','3rd','4th'][b]} lane from the right`}return'middle lane'+(m>1?'s':'')}
const lanesFa=v=>v.k==='M'?'خط وسط':(F[v.set.length]??'')+'خط سمت '+FS[v.k==='L'?'left':'right'];
const words=(v,fa)=>v.stage==='move'?fa?'به سمت '+FS[v.to]+' بروید':'Start moving '+v.to:fa?'در '+lanesFa(v)+' باشید':'Be in the '+lanes(v);
const say=v=>v.stage==='move'?'. Start moving '+v.to:'. Be in the '+lanes(v)+' now';
const sayFa=v=>v.stage==='move'?['over'+(v.to==='left'?'L':'R')]:v.k==='M'?['laneM']:['lane'+v.k+Math.min(3,v.set.length)];
const cells=(v,s)=>[...Array(v.n).keys()].map(i=>[v.set.includes(i),v.set.includes(i)?(/slight/.test(s.icon)?'slight ':'')+v.side:'straight']);
const key=v=>v?['m',v.n,v.set,v.stage].join():'';

/* ---------- directions that aren't any ----------
   Route services say "keep left" where a road only bends or changes its name, with nothing to choose. At a crossing with a light that made no sense, and it pulled
   the line to the wrong side. Kept only when another road really leaves there. */
const RAMP=/_link$/,CAR=/^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street)(_link)?$/;
function forks(p){const hi=at(p-20).h,ho=at(p+25).h,o=[];for(const r of ROADS){const t=r.t.highway||'';if(!CAR.test(t))continue;const q0=at(p).q;if(q0[0]<r.box[0]-.0004||q0[0]>r.box[2]+.0004||q0[1]<r.box[1]-.0004||q0[1]>r.box[3]+.0004)continue;
  const one=/^(yes|1|true)$/.test(r.t.oneway||'')||/^motorway/.test(t);for(let i=0;i<r.g.length;i++){let on=null;for(let d=-30;d<=30;d+=6){const q=at(p+d);if(dist(q.q,r.g[i])<9){on=d;break}}if(on==null)continue;
   for(const w of one?[1]:[1,-1]){let j=i,l=0;while(r.g[j+w]&&l<32){l+=dist(r.g[j],r.g[j+w]);j+=w}if(l<12)continue;const e=r.g[j],h=brg(r.g[i],e),x=adiff(ho,h);if(Math.abs(adiff(hi,h))>65||Math.abs(x)<3)continue;let gap=1e9;for(let d=0;d<=80;d+=8)gap=Math.min(gap,dist(at(p+on+d).q,e));if(gap>5)o.push({side:x>0?'right':'left',t})}}}return o}
function fake(s){if(!/^slight /.test(s.icon)||/\b(exit|ramp|merge)\b/i.test(s.text||'')||s.tunnel||s.circ||s.leaves||s.board||s.at<30)return false;if(Math.abs(adiff(at(s.at-25).h,at(s.at+30).h))>28)return false;const under=d=>LaneLook.under(at(s.at+d).q,at(s.at+d).h,ROADS,{segNear,adiff,brg})?.r,a=under(-28),b=under(35);if(!a||!b||/motorway|trunk|_link/.test(a.t.highway+b.t.highway))return false;
 /* a small ramp for turning right beside the crossing is no fork either: you just drive on */
 return!forks(s.at).some(f=>!RAMP.test(f.t))}
function tidy(){const r=route;if(!r||!driving||!ROADS.length||!roadC)return;for(let i=r.steps.length-1;i>=0;i--){const s=r.steps[i];if(s.real||s.icon==='arrive'||s.at<pn+5||s.at>pn+2600||dist(roadC,at(s.at).q)>2700)continue;s.real=true;try{if(fake(s)){r.steps.splice(i,1);$('arrow').dataset.k=''}}catch(e){console.warn('tidy',e)}}}

/* ---------- no room to cross ----------
   A turn, and right after it one to the other side across two lanes or more. When that can't be done calmly, take another way if it costs little time. */
let asked=new WeakSet,looking=false;
function tight(){const L=RIDE.debug()?.L;if(!L||!route)return null;const X=route.steps.filter(s=>s.at>2&&s.at<pn+1600);for(let i=0;i<X.length;i++){const s=X[i],a=i?X[i-1].at:route.fresh?pn:null;if(a==null||asked.has(s)||!/^(sharp )?(left|right)$/.test(s.icon))continue;if(i&&a-pn<Math.max(150,spd*10))continue;
  const P=L.filter(e=>e[2]!=null&&e[1]>a+3&&e[0]<s.at-3);if(P.length<2)continue;const k=Math.abs(P[0][2]-P.at(-1)[2]),len=s.at-Math.max(a,P[0][0]),v=Math.max(9,Math.min(20,limitHere/MPH||12));if(P[0][3]===P.at(-1)[3]&&k>=2&&len<k*v*5+25)return s}return null}
async function around(){if(looking||sim||!driving||busy||!route||!dest||spd<3||LEAVE.active?.())return;const s=tight();if(!s)return;asked.add(s);looking=true;const r=route,keep=AVOID,q=at(s.at+18).q,x=.00012,y=.0001,box=[[q[0]-x,q[1]-y],[q[0]+x,q[1]-y],[q[0]+x,q[1]+y],[q[0]-x,q[1]+y],[q[0]-x,q[1]-y]];
 try{AVOID=[...keep,box];const p=valhalla(pos,dest.p,hdg);AVOID=keep;const n=squareUp(await p);if(route!==r||!driving||n.dur>tLeft()+90||noToll&&n.toll!==false)return;const f=n.steps.find(s=>s.at>2);if(!f||f.at<spd*10)return;route=n;idx=0;prog=showP=pn=0;prepTurns();said.clear();toast(S.lang==='fa'?'راه آرام‌تر، بدون عوض کردن سریع خط':'Calmer way, no rushed lane change');talk('New route',['reroute']);drawRoute();track()}catch{}finally{AVOID=keep;looking=false}}
setInterval(()=>{tidy();around()},1000);
/* while there is a lane to get into: your lane shines and everything beside it steps back. S.lanelight false switches it off */
let shine=0,shineAt=0;function light(){const n=performance.now(),dt=Math.min(.1,(n-shineAt)/1000);shineAt=n;const on=S.lanelight!==false&&driving&&last?.r===route&&last&&pn>=last.p-5&&(pn-last.p<60||last.s.at-pn<Math.max(180,spd*18))&&pn<last.s.at-3;shine=Math.max(0,Math.min(1,shine+(on?dt:-dt)*1.4));document.body.classList.toggle('lanelight',!!on);return shine?{k:shine*shine*(3-2*shine),to:last?last.s.at-9:0}:null}
document.head.insertAdjacentHTML('beforeend','<style>#wx,.pinx,.maplibregl-marker:not(.me){transition:opacity .5s}.lanelight :is(#wx,.wx),.lanelight .maplibregl-marker:not(.me):not(.blade){opacity:.18!important}</style>');
return{view,light,words,say,sayFa,cells,key,tidy,fake,forks,tight}})();
