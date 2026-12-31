"use strict";
/* Which lane to be in, for every stretch of the way ahead. ride.js draws the line and the car there.
   Worked out backwards: first the lanes that make the next turn, then the lanes that lead into those, and lanes that end on the way.
   Then forwards: stay in the lane you are in, and move over early when it stops being a good one.
   Where the map doesn't know the lanes there is no lane here either, and the line stays in the middle of our side. */
const LanePlan=(()=>{
const STEP=5,SHORT=15;
/* the lanes on our side, seen by the driver: how many, where they are (meters right of the mapped line), how many are only for turning */
function row(t,fwd,lay=LaneLay){const y=lay.lay(t);if(!y||y.lone||y.vague||LaneLook.tricky(t))return null;const w=y.w,o=lay.spots(y);
 if(fwd){const s=o.x0-y.Lf*w;return{one:y.one,n:y.f,w,L:y.Lf,R:y.Rf,m:y.F,x:i=>s+(i+.5)*w}}const s=o.x0-(y.mid-y.Lb)*w;return{one:y.one,n:y.b,w,L:y.Lb,R:y.Rb,m:y.B,x:i=>(i+.5)*w-s}}
const thru=r=>r.n-r.L-r.R,all=r=>[...Array(r.n).keys()],inner=r=>all(r).slice(r.L,r.n-r.R);
const side=i=>/left|uturn/.test(i)?'L':/right/.test(i)?'R':/arrive/.test(i)?'A':'';
/* how early to move over, in meters: about a mile on a highway, half a mile on a fast road, a couple of blocks in the city.
   per: what every further lane to cross adds. Also used by the sign and the voice (moves.js), so all three agree */
const MPH={motorway:62,trunk:55,primary:45,secondary:40,tertiary:33};
function lead(h,mph){const v=mph||(/_link$/.test(h||'')?35:MPH[h]||25);return v>=60?{d:1650,per:450}:v>=50?{d:880,per:300}:v>=40?{d:640,per:220}:v>=30?{d:420,per:150}:{d:270,per:110}}
/* a posted limit in miles per hour, or 0 */
const limit=t=>{const m=/^(\d+)( mph)?$/.exec(t?.maxspeed||'');return m?m[2]?+m[1]:m[1]/1.609:0};
/* the lanes that make the turn at the end of this stretch */
function goal(r,s,best){const k=side(s.icon);if(!k)return null;if(k==='A')return[r.n-1];const n=r.n,L=s.lanes;
 if(L?.length>1){const on=best&&best.n===L.length?best.best:L.map((l,i)=>l.valid?i:-1).filter(i=>i>=0);if(on.length){if(L.length===n)return on;
  /* the sign counts other lanes than the road has here, because the lanes for turning only start further on. "The two left lanes" would then take in a lane that goes
     straight on. The outside lane on the side of the turn is always right. Only keeping to one side of a fork, the lanes themselves say which side they are on */
  if(/slight/.test(s.icon)){const l=on[0]===0,e=on.at(-1)===L.length-1,m=Math.min(n,on.length);if(l&&e)return all(r);if(l!==e)return l?all(r).slice(0,m):all(r).slice(n-m)}
  return[k==='L'?0:n-1]}}
 const bit=k==='L'?2:4,m=r.m?all(r).filter(i=>r.m[i]&bit):[];return m.length?m:[k==='L'?0:n-1]}
/* lanes that contradict the direction itself, such as "keep left" with "use the 2 right lanes", belong to another place on the road. Better none */
const clash=s=>{const k=side(s.icon),L=s.lanes;if(!L||L.length<2||!/^[LR]$/.test(k))return false;const o=L[k==='L'?0:L.length-1].valid,x=L[k==='L'?L.length-1:0].valid;return!o&&x};
/* the same lanes, only the arrows start here */
const alike=(A,B)=>A.n===B.n&&(!A.L&&!A.R||A.L===B.L&&A.R===B.R&&String(A.m)===String(B.m));
/* how the lanes of one stretch go on into the next. Lanes for turning come and go at the sides. When a lane is added or ends and the map doesn't say which,
   the one that lines up best goes on (jog: how far the mapped line itself moves to the right here). No clear answer: the right one is added or ends */
function link(A,B,jog=0){if(alike(A,B))return{f:j=>j,back:j=>[j]};const ta=thru(A),tb=thru(B),lo=Math.min(0,tb-ta),hi=Math.max(0,tb-ta);if(ta<1||tb<1)return{f:j=>Math.max(0,Math.min(B.n-1,j-A.L+B.L)),back:j=>[Math.max(0,Math.min(A.n-1,j-B.L+A.L))]};
 const cost=s=>{let e=0,n=0;for(let t=0;t<ta;t++)if(t+s>=0&&t+s<tb){e+=Math.abs(A.x(A.L+t)-jog-B.x(B.L+t+s));n++}return e/n};let s0=0,best=cost(0);for(let s=lo;s<=hi;s++)if(cost(s)<best-1){best=cost(s);s0=s}
 const cl=(v,n)=>Math.max(0,Math.min(n-1,v)),/* a lane for turning that was there already goes on as one, also when another one begins beside it */pk=(P,Q,j)=>j<P.L&&Q.L?cl(j+Q.L-P.L,Q.L):j>=P.n-P.R&&Q.R?Q.n-Q.R+cl(j-(P.n-P.R),Q.R):null;
 return{f:j=>pk(A,B,j)??B.L+cl(cl(j-A.L,ta)+s0,tb),back:j=>[pk(B,A,j)??A.L+cl(cl(j-B.L,tb)-s0,ta)],live:[...Array(A.n).keys()].filter(j=>pk(A,B,j)!=null||j>=A.L&&j<A.n-A.R&&j-A.L+s0>=0&&j-A.L+s0<tb)}}
/* S: [{r,h,mph,a,z}] stretches in order, T: turns [{at,icon,lanes}], best(turn), first: the lane to start in or null.
   Gives [{a,z,lane,r,held,want}]. want: the lanes that are right there. held: the map doesn't know the lanes here, this is the lane from before.
   All of it is weighed at once: a lane change costs something, being in the wrong lane costs more the closer the turn is. So the line moves over once, early,
   and never to a lane it has to leave again. It used to forget its lane wherever the map had a gap, start again on the right, and slide over just before the turn */
function plan(S,T,best=()=>null,first=null,jog=()=>0){if(!S.length)return[];
 /* stretches between turns, each with the lanes that are good in it, worked out backwards from the turn */
 const legs=[];let l=[],n=0;for(const s of S){while(n<T.length&&s.a>=T[n].at-STEP*.6){legs.push({s:l,t:T[n++]});l=[]}l.push(s)}legs.push({s:l,t:T[n]&&T[n].at<=S.at(-1).z+STEP?T[n]:null});
 for(const{s,t}of legs){let nx=null,c=[];for(let i=s.length-1;i>=0;i--){const e=s[i];e.C=[];if(!e.r)continue;
   if(!nx){const g=t&&goal(e.r,t,best(t));c=g?[{set:g,at:t.at,turn:side(t.icon)==='A'?2:1}]:[]}
   else{const k=nx.k=link(e.r,nx.r,jog(nx.a));c=c.map(q=>({...q,set:[...new Set(q.set.flatMap(j=>k.back(j)))]}));if(k.live?.length&&k.live.length<e.r.n)c.push({set:k.live,at:e.z})}
   e.C=c;nx=e}}
 /* forwards: the cheapest way through, lane by lane, in pieces short enough for one lane change each */
 const wrong=(q,j,a,z,h,mph)=>{const dl=q.set.reduce((b,s)=>Math.min(b,Math.abs(s-j)),9);if(!dl)return 0;const L=lead(h,mph),D=q.at-(a+z)/2,far=(q.turn===2?230:q.turn?L.d:L.d*.75)+(dl-1)*L.per;return(D<far?(z-a)/9*dl*(1+4*(1-D/far)**2):0)+(z>=q.at-16?5000*dl:0)};
 const P=[];let row=null,sideOf='',V=null;/* V: cost so far for each lane. sideOf: just out of a turn, lanes counted from that side */
 const enter=(m,f)=>{const C=Array(m).fill(1e9),F=Array(m).fill(-1);V.forEach((v,j)=>{const k=f(j);if(k!=null&&k>=0&&k<m&&v<C[k]){C[k]=v;F[k]=j}});V=C;return F};
 for(let g=0;g<legs.length;g++){const{s,t}=legs[g];
  for(const e of s){const r=e.r;let F=null;
   if(!r){if(V)P.push({e,a:e.a,z:e.z,r:row,m:V.length,from:V.map((_,j)=>j),held:!sideOf});else P.push({e,a:e.a,z:e.z,r:null,m:0});continue}
   const w=inner(r).length?inner(r):all(r);
   if(!V){V=all(r).map(j=>first!=null&&!P.length?(j===first?0:1e4):Math.abs(j-w.at(-1))*2+(w.includes(j)?0:8));F=V.map(()=>-1)}
   else if(sideOf)F=enter(r.n,j=>sideOf==='L'?w[Math.min(w.length-1,j)]:w[Math.max(0,w.length-1-j)]);
   else if(row!==r)F=enter(r.n,e.k?j=>e.k.f(j):j=>link(row,r).f(j));
   else F=V.map((_,j)=>j);
   sideOf='';row=r;const L=lead(e.h,e.mph),len=Math.max(45,Math.min(130,L.d*.09)),N=Math.max(1,Math.round((e.z-e.a)/len));
   for(let i=0;i<N;i++){const a=e.a+(e.z-e.a)*i/N,z=e.a+(e.z-e.a)*(i+1)/N,U=V.slice();if(i)F=V.map((_,j)=>j);const B=F.slice(),turnAt=t?t.at-a:1e9;
    /* one lane at a time. Close to the turn the lines are solid, and in a very short piece there is no room */
    const pay=26+Math.max(0,45-(z-a))*1.5+(turnAt<90?(90-turnAt)*.8:0);for(const d of[-1,1])for(let j=0;j<r.n;j++){const k=j+d;if(k<0||k>=r.n)continue;const x=V[k]+pay;if(x<U[j]-1e-6){U[j]=x;B[j]=F[k]}}
    /* still too few pieces for all the lanes to cross: better two at once than the wrong lane */
    if(i===N-1&&t&&turnAt<L.d)for(let j=0;j<r.n;j++)for(let k=0;k<r.n;k++){const q=Math.abs(k-j);if(q<2)continue;const x=V[k]+pay*q+400*(q-1);if(x<U[j]-1e-6){U[j]=x;B[j]=F[k]}}
    V=U.map((v,j)=>v+e.C.reduce((x,q)=>x+wrong(q,j,a,z,e.h,e.mph),0));P.push({e,a,z,r,m:r.n,from:B})}}
  if(t){const k=side(t.icon),e=s.findLast(e=>e.r);if(k==='A')break;if(!V||!e){if(P.length)P.at(-1).cut=V?V.indexOf(Math.min(...V)):-1;V=k?[0]:null;sideOf=k;continue}
   if(!k)continue;const G=goal(e.r,t,best(t))||[],m=G.length||1,F=Array(m).fill(0),C=Array(m).fill(1e9);V.forEach((v,j)=>{let i=G.indexOf(j);if(i<0)i=G.length?G.reduce((b,s,x)=>Math.abs(s-j)<Math.abs(G[b]-j)?x:b,0):0;const q=k==='L'?i:m-1-i;if(v<C[q]){C[q]=v;F[q]=j}});V=C;P.push({turn:true,m,from:F});sideOf=k}}
 /* back along the cheapest way */
 let j=V&&V.length?V.indexOf(Math.min(...V)):-1;const out=[];for(let i=P.length-1;i>=0;i--){const p=P[i];if(p.cut!=null)j=p.cut;if(!p.turn){const on=p.r&&p.m&&j>=0&&(p.r===p.e.r||p.held),q=on&&!p.held?p.e.C.slice().sort((x,y)=>x.at-y.at):[];let want=null;for(const x of q){const v=want?want.filter(y=>x.set.includes(y)):x.set;if(v.length)want=v}
   out.unshift({a:p.a,z:p.z,r:on?p.r:null,lane:on?j:null,held:!!(on&&p.held),want})}j=p.m&&j>=0?p.from[j]:-1}
 const o=[];for(const x of out){const y=o.at(-1);if(y&&y.lane===x.lane&&y.r===x.r&&y.held===x.held&&String(y.want)===String(x.want)&&!T.some(t=>Math.abs(t.at-x.a)<STEP))y.z=x.z;else o.push(x)}return o}
/* samples every STEP meters [{r (row or null), h (kind of road), key}] to stretches. A few meters of something else belong to their neighbor, turns always split */
function group(X,k0,cuts){const S=[];const cut=new Set(cuts.map(d=>Math.round(d/STEP)));for(let i=0;i<X.length;i++){const k=k0+i,x=X[i],e=S.at(-1);if(e&&e.key===x.key&&!cut.has(k))e.z=(k+1)*STEP;else S.push({key:x.key,r:x.r,h:x.h,mph:x.mph,a:k*STEP,z:(k+1)*STEP,head:cut.has(k)})}
 for(let i=0;i<S.length;i++){const s=S[i];if(s.z-s.a>=SHORT)continue;const p=S[i-1],n=S[i+1];if(n&&!n.head&&(s.head||!p)){n.a=s.a;n.head=s.head;S.splice(i--,1)}else if(p&&!s.head){p.z=s.z;S.splice(i--,1);if(S[i+1]&&!S[i+1].head&&S[i+1].key===p.key){p.z=S[i+1].z;S.splice(i+1,1)}}}return S}
return{STEP,row,plan,group,goal,lead,limit,clash,side}})();
if(typeof module!=='undefined')module.exports=LanePlan;
