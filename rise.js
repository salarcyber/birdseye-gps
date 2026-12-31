"use strict";
/* How high every road is. The open map says which roads are bridges and what lies over what, not how many meters. So: where a bridge crosses
   another road it is lifted until a truck fits under it, stays level to its end, and the roads that lead to it climb gently. A bridge
   over water or a creek stays level with its road, like the real ones here. The heights are for the picture, they are not surveyed.
   Used by real-work.js, beside the page. */
const RISE=(()=>{
const CLEAR=6.3,STEP=8,NEAR=1.2,TOP=26;
const len=r=>r.L[r.L.length-1],spot=(r,s)=>{let a=0,b=r.L.length-1;while(a<b-1){const m=(a+b)>>1;r.L[m]<=s?a=m:b=m}const p=r.P[a],q=r.P[b],l=r.L[b]-r.L[a]||1,u=Math.max(0,Math.min(1,(s-r.L[a])/l));return[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,(q[0]-p[0])/l,(q[1]-p[1])/l]};
/* pieces of road by place */
function grid(R,size,wide=0){const G=new Map;R.forEach((r,n)=>{const w=wide?r.w0/2+wide:0;for(let i=1;i<r.P.length;i++){const a=r.P[i-1],b=r.P[i],m=Math.max(1,Math.ceil((r.L[i]-r.L[i-1])/size)),did=new Set;for(let k=0;k<m;k++){const x0=a[0]+(b[0]-a[0])*k/m,y0=a[1]+(b[1]-a[1])*k/m,x1=a[0]+(b[0]-a[0])*(k+1)/m,y1=a[1]+(b[1]-a[1])*(k+1)/m;for(let x=Math.floor((Math.min(x0,x1)-w)/size);x<=(Math.max(x0,x1)+w)/size;x++)for(let y=Math.floor((Math.min(y0,y1)-w)/size);y<=(Math.max(y0,y1)+w)/size;y++){const q=x+','+y;if(did.has(q))continue;did.add(q);let v=G.get(q);if(!v)G.set(q,v=[]);v.push([n,i])}}}});return G}
const foot=(x,y,r,i)=>{const a=r.P[i-1],b=r.P[i],dx=b[0]-a[0],dy=b[1]-a[1],l=r.L[i]-r.L[i-1]||1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(l*l)));return{d:Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t),s:r.L[i-1]+t*l,ux:dx/l,uy:dy/l,side:((y-a[1])*dx-(x-a[0])*dy)/l}};
const slope=r=>r.up?.004:r.ramp?.07:/motorway|trunk/.test(r.c)?.045:.06;
/* R: the roads of this square and the ones around it, all in the same meters. Gives r.h={s,z} to those that rise, and r.ends: bridge ends that rest on the ground */
function lift(R){R=R.filter(r=>!r.foot);const B=R.filter(r=>r.up);if(!B.length)return 0;
 /* only what is near a bridge matters */
 const K=new Set;for(const r of B)for(let s=0,l=len(r);;s=Math.min(l,s+90)){const p=spot(r,s),x=Math.floor(p[0]/100),y=Math.floor(p[1]/100);for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)K.add((x+i)+','+(y+j));if(s>=l)break}
 R=R.filter(r=>r.up||r.P.some((p,i)=>{if(K.has(Math.floor(p[0]/100)+','+Math.floor(p[1]/100)))return true;if(!i)return false;const n=Math.ceil((r.L[i]-r.L[i-1])/90);for(let k=1;k<n;k++){const q=r.P[i-1];if(K.has(Math.floor((q[0]+(p[0]-q[0])*k/n)/100)+','+Math.floor((q[1]+(p[1]-q[1])*k/n)/100)))return true}return false}));
 const G=grid(R,40),J=[],over=[],cuts=R.map(r=>[0,len(r)]),seen=new Set,join=(a,s,b,t)=>{J.push([a,s,b,t]);cuts[a].push(s);cuts[b].push(t)};
 const same=(a,b)=>a.up===b.up;
 /* where roads meet: an end that touches another road */
 R.forEach((r,n)=>{for(const s of[0,len(r)]){const p=spot(r,s),v=new Map;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const[m,k]of G.get(Math.floor(p[0]/40+i*.05)+','+Math.floor(p[1]/40+j*.05))||[]){if(m===n)continue;const f=foot(p[0],p[1],R[m],k);if(f.d<NEAR&&(!v.has(m)||v.get(m).d>f.d))v.set(m,f)}for(const[m,f]of v)join(n,s,m,f.s)}});
 for(const v of G.values())for(let m=0;m<v.length;m++)for(let n=m+1;n<v.length;n++){const[p,i]=v[m],[q,j]=v[n];if(p===q)continue;const k=p<q?p+'.'+i+'.'+q+'.'+j:q+'.'+j+'.'+p+'.'+i;if(seen.has(k))continue;seen.add(k);const A=R[p],B=R[q],a=A.P[i-1],b=A.P[i],c=B.P[j-1],d=B.P[j],x1=b[0]-a[0],y1=b[1]-a[1],x2=d[0]-c[0],y2=d[1]-c[1],D=x1*y2-y1*x2;if(Math.abs(D)<1e-6)continue;const t=((c[0]-a[0])*y2-(c[1]-a[1])*x2)/D,u=((c[0]-a[0])*y1-(c[1]-a[1])*x1)/D;if(t<0||t>1||u<0||u>1)continue;const s=A.L[i-1]+t*(A.L[i]-A.L[i-1]),o=B.L[j-1]+u*(B.L[j]-B.L[j-1]),end=(r,s)=>s<2.5||s>len(r)-2.5;
  if(same(A,B)||end(A,s)||end(B,o)){if(!end(A,s)&&!end(B,o))join(p,s,q,o);continue}const up=A.up>B.up;over.push(up?[p,s,q,o]:[q,o,p,s]);cuts[p].push(s);cuts[q].push(o)}
 if(!over.length)return 0;
 /* points along every road; points where roads meet are one and the same */
 const at=[],id=[],own=[];let N=0;const par=[],root=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i};
 R.forEach((r,n)=>{const C=cuts[n].sort((a,b)=>a-b),S=[];for(const s of C){const l=S[S.length-1];if(l===undefined){S.push(s);continue}if(s-l<.05)continue;const m=Math.ceil((s-l)/STEP);for(let k=1;k<=m;k++)S.push(l+(s-l)*k/m)}at.push(S);id.push(N);for(const s of S){par.push(N++);own.push(n)}});
 const node=(n,s)=>{const S=at[n];let a=0,b=S.length-1;while(a<b){const m=(a+b)>>1;S[m]<s-.06?a=m+1:b=m}return id[n]+a};
 for(const[a,s,b,t]of J)par[root(node(a,s))]=root(node(b,t));
 const E=Array.from({length:N},()=>null),edge=(u,v,w,l)=>{u=root(u);v=root(v);if(u===v)return;(E[u]||=[]).push([v,w,l]);(E[v]||=[]).push([u,w,l])};
 R.forEach((r,n)=>{const g=slope(r),S=at[n];for(let k=1;k<S.length;k++)edge(id[n]+k-1,id[n]+k,g*(S[k]-S[k-1]),S[k]-S[k-1])});
 /* side by side with no gap between them (a ramp that is just leaving): still one surface */
 R.forEach((r,n)=>{const S=at[n];for(let k=0;k<S.length;k++){const p=spot(r,S[k]),done=new Map;for(const[m,i]of G.get(Math.floor(p[0]/40)+','+Math.floor(p[1]/40))||[]){if(m===n||!same(R[m],r))continue;const f=foot(p[0],p[1],R[m],i);if(f.d>(r.w0+R[m].w0)/2*.95||Math.abs(f.ux*p[2]+f.uy*p[3])<.85)continue;if(!done.has(m)||done.get(m).d>f.d)done.set(m,f)}for(const[m,f]of done){const S2=at[m];let a=0,b=S2.length-1;while(a<b){const q=(a+b)>>1;S2[q]<f.s?a=q+1:b=q}for(const q of[a-1,a])if(q>=0)edge(id[n]+k,id[m]+q,.05*Math.abs(S2[q]-f.s)+.001,Math.abs(S2[q]-f.s))}}});
 const O=over.map(([a,s,b,t])=>[root(node(a,s)),root(node(b,t)),R[b].up])
  /* two lines that cross on the map where one is about to join the other: no bridge fits in between */
  .filter(([a,b])=>{if(a===b)return false;const D=new Map([[a,0]]),L=[a];while(L.length){const u=L.shift(),d=D.get(u);for(const[v,,l]of E[u]||[]){const e=d+l;if(e>55||D.get(v)<=e)continue;if(v===b)return false;D.set(v,e);L.push(v)}}return true}),h=new Float64Array(N),most=new Float64Array(N).fill(TOP),pins=new Map;
 const go=()=>{h.fill(0);let Q=[],moved=[];const raise=(i,z)=>{z=Math.min(most[i],z);if(z>h[i]+.01){h[i]=z;Q.push(i);return true}};
  for(let n=0;n<6;n++){moved=O.filter(([a,b])=>raise(a,h[b]+CLEAR));if(!Q.length)return O.filter(([a])=>h[a]>=TOP-.1);while(Q.length){const L=Q.sort((a,b)=>h[b]-h[a]);Q=[];for(const u of L)for(const[v,w]of E[u]||[])raise(v,h[u]-w)}}return moved};
 /* a loop ramp can lead from the upper road down to the lower one so soon that each would push the other up for ever. Then the lower one stays down where it is crossed, and the ramp is steeper */
 for(let n=0;n<8;n++){const L=go();if(!L.length)break;for(const[a,b,up]of L)if(!pins.has(b))pins.set(b,CLEAR*Math.max(0,up));most.fill(TOP);let Q=[];for(const[b,z]of pins){most[b]=Math.min(most[b],z);Q.push(b)}while(Q.length){const L=Q.sort((a,b)=>most[a]-most[b]);Q=[];for(const u of L)for(const[v,,l]of E[u]||[]){const z=most[u]+l*.1;if(z<most[v]-.01){most[v]=z;Q.push(v)}}}}
 /* no kinks at the foot and the top of a slope */
 let z=h;for(let n=0;n<14;n++){const y=Float64Array.from(z);for(let i=0;i<N;i++){const e=E[i];if(!e||par[i]!==i)continue;let s=0;for(const[v]of e)s+=z[v];y[i]=z[i]*.5+s/e.length*.5}z=y}
 /* where the room was too short for all that, the upper road makes a short hump: a bridge that lies in the road below would be wrong */
 {const low=new Set(O.map(o=>o[1])),h=z=Float64Array.from(z);let Q=[];for(const[a,b]of O)if(h[a]<h[b]+5){h[a]=h[b]+5.2;Q.push(a)}while(Q.length){const L=Q.sort((a,b)=>h[b]-h[a]);Q=[];for(const u of L)for(const[v,,l]of E[u]||[])if(!low.has(v)&&h[u]-l*.12>h[v]+.01){h[v]=h[u]-l*.12;Q.push(v)}}}
 R.forEach((r,n)=>{const Z=at[n].map((s,k)=>z[root(id[n]+k)]);if(Math.max(...Z)<.06)return;r.h={s:at[n],z:Z.map(v=>v<.02?0:v)};r.up||(r.up=0)});
 /* a bridge that ends on the ground has a wall there */
 for(const r of R)if(r.up)r.ends=[false,false];const on=new Map;for(const[a,s,b,t]of J)for(const[p,x,q]of[[a,s,b],[b,t,a]]){const r=R[p];if(!r.up)continue;const e=x<1.5?0:x>len(r)-1.5?1:-1;if(e<0)continue;const k=p+'/'+e,v=on.get(k)||[0,0];v[R[q].up?1:0]++;on.set(k,v)}
 for(const[k,v]of on)if(v[0]&&!v[1]){const[p,e]=k.split('/');R[+p].ends[+e]=true}
 return{pins:pins.size,over:O.map(([a,b])=>z[a]-z[b]),nodes:N,O,own,R,pos:i=>spot(R[own[i]],at[own[i]][i-id[own[i]]])}}
/* height of a road at a point along it */
const high=(r,s)=>{const h=r.h;if(!h)return 0;const S=h.s;let a=0,b=S.length-1;if(s<=S[0])return h.z[0];if(s>=S[b])return h.z[b];while(a<b-1){const m=(a+b)>>1;S[m]<=s?a=m:b=m}return h.z[a]+(h.z[b]-h.z[a])*(s-S[a])/(S[b]-S[a]||1)};
return{lift,high,grid,foot,spot,CLEAR}})();
if(typeof module!=='undefined')module.exports=RISE;
