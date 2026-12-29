"use strict";
/* Which lane to be in, for every stretch of the way ahead. ride.js draws the line and the car there.
   Worked out backwards: first the lanes that make the next turn, then the lanes that lead into those, and lanes that end on the way.
   Then forwards: stay in the lane you are in, and move over early when it stops being a good one.
   Where the map doesn't know the lanes there is no lane here either, and the line stays in the middle of our side. */
const LanePlan=(()=>{
const STEP=5,SHORT=15;
/* the lanes on our side, seen by the driver: how many, where they are (meters right of the mapped line), how many are only for turning */
function row(t,fwd,lay=LaneLay){const y=lay.lay(t);if(!y||y.lone||y.vague||LaneLook.tricky(t))return null;const w=y.w,o=lay.spots(y);
 if(fwd){const s=o.x0-y.Lf*w;return{n:y.f,w,L:y.Lf,R:y.Rf,m:y.F,x:i=>s+(i+.5)*w}}const s=o.x0-(y.mid-y.Lb)*w;return{n:y.b,w,L:y.Lb,R:y.Rb,m:y.B,x:i=>(i+.5)*w-s}}
const thru=r=>r.n-r.L-r.R,all=r=>[...Array(r.n).keys()],inner=r=>all(r).slice(r.L,r.n-r.R);
const side=i=>/left|uturn/.test(i)?'L':/right/.test(i)?'R':/arrive/.test(i)?'A':'';
/* how early to move over, by kind of road. Never later than the sign shows the lanes */
const EARLY={motorway:[1300,800],trunk:[950,650]},early=h=>EARLY[(h||'').replace('_link','')]||[600,400];
/* the lanes that make the turn at the end of this stretch */
function goal(r,s,best){const k=side(s.icon);if(!k)return null;if(k==='A')return[r.n-1];const n=r.n,L=s.lanes;
 if(L?.length>1){let on=best&&best.n===L.length?best.best:L.map((l,i)=>l.valid?i:-1).filter(i=>i>=0);if(on.length){/* the sign counts other lanes than the road has here, because the lanes for turning only start further on. "The two left lanes" would then take in a lane that goes straight on. The outside lane on the side of the turn is always right */if(L.length!==n)return[k==='L'?0:n-1];return on}}
 const bit=k==='L'?2:4,m=r.m?all(r).filter(i=>r.m[i]&bit):[];return m.length?m:[k==='L'?0:n-1]}
/* the same lanes, only the arrows start here */
const alike=(A,B)=>A.n===B.n&&(!A.L&&!A.R||A.L===B.L&&A.R===B.R&&String(A.m)===String(B.m));
/* how the lanes of one stretch go on into the next. Lanes for turning come and go at the sides. When a lane is added or ends and the map doesn't say which,
   the one that lines up best goes on (jog: how far the mapped line itself moves to the right here). No clear answer: the right one is added or ends */
function link(A,B,jog=0){if(alike(A,B))return{f:j=>j,back:j=>[j]};const ta=thru(A),tb=thru(B),lo=Math.min(0,tb-ta),hi=Math.max(0,tb-ta);if(ta<1||tb<1)return{f:j=>Math.max(0,Math.min(B.n-1,j-A.L+B.L)),back:j=>[Math.max(0,Math.min(A.n-1,j-B.L+A.L))]};
 const cost=s=>{let e=0,n=0;for(let t=0;t<ta;t++)if(t+s>=0&&t+s<tb){e+=Math.abs(A.x(A.L+t)-jog-B.x(B.L+t+s));n++}return e/n};let s0=0,best=cost(0);for(let s=lo;s<=hi;s++)if(cost(s)<best-1){best=cost(s);s0=s}
 const cl=(v,n)=>Math.max(0,Math.min(n-1,v)),/* a lane for turning that was there already goes on as one, also when another one begins beside it */pk=(P,Q,j)=>j<P.L&&Q.L?cl(j+Q.L-P.L,Q.L):j>=P.n-P.R&&Q.R?Q.n-Q.R+cl(j-(P.n-P.R),Q.R):null;
 return{f:j=>pk(A,B,j)??B.L+cl(cl(j-A.L,ta)+s0,tb),back:j=>[pk(B,A,j)??A.L+cl(cl(j-B.L,tb)-s0,ta)],live:[...Array(A.n).keys()].filter(j=>pk(A,B,j)!=null||j>=A.L&&j<A.n-A.R&&j-A.L+s0>=0&&j-A.L+s0<tb)}}
/* S: [{r,h,a,z}] stretches in order, T: turns [{at,icon,lanes}], best(turn), first: the lane to start in or null. Gives [{a,z,lane,r}] */
function plan(S,T,best=()=>null,first=null,jog=()=>0){for(let i=1;i<S.length;i++)if(S[i].r&&S[i-1].r)S[i].k=link(S[i-1].r,S[i].r,jog(S[i].a));const legs=[];let l=[],n=0;for(const s of S){while(n<T.length&&s.a>=T[n].at-STEP*.6){legs.push({s:l,t:T[n++]});l=[]}l.push(s)}legs.push({s:l,t:T[n]&&S.length&&T[n].at<=S.at(-1).z+STEP?T[n]:null});
 const out=[];let cur=first,came=null;
 for(const{s,t}of legs){const C=[];let c=[];
  for(let i=s.length-1;i>=0;i--){const{r,z}=s[i],nx=s[i+1]?.r;if(!r){c=[];C[i]=c;continue}
   if(i===s.length-1){const g=t&&goal(r,t,best(t));c=g?[{set:g,at:t.at,turn:side(t.icon)!=='A'?1:2}]:[]}
   else if(!nx)c=[];else{c=c.map(q=>({...q,set:[...new Set(q.set.flatMap(j=>s[i+1].k.back(j)))]}));const live=s[i+1].k.live;if(live?.length&&live.length<r.n)c.push({set:live,at:z})}
   C[i]=c}
  s.forEach((e,i)=>{const{r,a,z}=e;if(!r||thru(r)<1&&!C[i].length){out.push({a,z,r,lane:null});cur=null;return}
   if(i===0&&came){/* out of a turn into the same lane, counted from the side of the turn */const w=inner(r).length?inner(r):all(r);cur=came.k==='L'?w[Math.min(w.length-1,came.i)]:came.k==='R'?w[Math.max(0,w.length-1-came.i)]:cur!=null&&came.r&&e.k?e.k.f(cur):null}
   else if(i>0&&cur!=null&&s[i-1].r)cur=e.k.f(cur);
   if(cur==null||cur>=r.n){const w=inner(r);cur=w.length?w.at(-1):r.n-1}
   const E=early(e.h),G=C[i].map(q=>({...q,from:Math.max(a,q.at-(q.turn===2?220:q.turn?E[0]:E[1]))})).filter(q=>q.from<z).sort((p,q)=>p.from-q.from);let p=a;
   for(let k=0;k<G.length;k++){const act=G.slice(0,k+1).sort((p,q)=>p.at-q.at);let ok=null;for(const q of act){const v=ok?ok.filter(j=>q.set.includes(j)):q.set;if(v.length)ok=v}if(!ok||ok.includes(cur))continue;
    const to=ok.reduce((b,j)=>Math.abs(j-cur)<Math.abs(b-cur)?j:b),gap=Math.min(70,Math.max(20,(z-G[k].from)/(Math.abs(to-cur)+1)));let at=Math.max(p,G[k].from);
    while(cur!==to){if(at>p)out.push({a:p,z:Math.min(at,z),r,lane:cur});p=Math.min(at,z);cur+=Math.sign(to-cur);at+=gap}}
   if(z>p)out.push({a:p,z,r,lane:cur})});
  const e=s.at(-1);came=null;if(t){const k=side(t.icon);if(k==='A')break;if(e?.r&&cur!=null){const g=goal(e.r,t,best(t))||[cur],i=Math.max(0,g.indexOf(cur));came=k?{k,i:k==='L'?i:g.length-1-i}:{k:'',r:e.r}}else if(k)came={k,i:0};if(!came)cur=null}}
 return out}
/* samples every STEP meters [{r (row or null), h (kind of road), key}] to stretches. A few meters of something else belong to their neighbor, turns always split */
function group(X,k0,cuts){const S=[];const cut=new Set(cuts.map(d=>Math.round(d/STEP)));for(let i=0;i<X.length;i++){const k=k0+i,x=X[i],e=S.at(-1);if(e&&e.key===x.key&&!cut.has(k))e.z=(k+1)*STEP;else S.push({key:x.key,r:x.r,h:x.h,a:k*STEP,z:(k+1)*STEP,head:cut.has(k)})}
 for(let i=0;i<S.length;i++){const s=S[i];if(s.z-s.a>=SHORT)continue;const p=S[i-1],n=S[i+1];if(n&&!n.head&&(s.head||!p)){n.a=s.a;n.head=s.head;S.splice(i--,1)}else if(p&&!s.head){p.z=s.z;S.splice(i--,1);if(S[i+1]&&!S[i+1].head&&S[i+1].key===p.key){p.z=S[i+1].z;S.splice(i+1,1)}}}return S}
return{STEP,row,plan,group,goal}})();
if(typeof module!=='undefined')module.exports=LanePlan;
