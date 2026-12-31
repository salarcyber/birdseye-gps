"use strict";
/* The route line close to the car, drawn in one piece: the line, its dark edge, its glow, and the white turn with its arrow head.
   The map library cuts its lines into tiles and rebuilds them while driving, which left gaps and torn ends. It still draws the line further out.
   In the 3D world the line and the car are in the lane to be in. */
window.RIDE=(()=>{
const MC=maplibregl.MercatorCoordinate,R0=Math.PI/180,FAR=900,NEAR=850;
/* ---------- where the car and the line go: the lane from lane-plan.js, as one smooth path ---------- */
let V=null,OLD=null,mixAt=0,amt=0,amtAt=0,X=new Map,XV='',XR=null,V0='',lastQ=null;const STEP=5,G={segNear,adiff,brg},soft=u=>u*u*(3-2*u);
/* no lanes on the map: the middle of our side, by kind of road */
const WIDE={motorway:0,trunk:2.8,primary:3.3,secondary:2.5,tertiary:2.3,residential:2,unclassified:2,living_street:1.6};
/* the road list hasn't arrived (a busy server, a weak signal): the roads of the drawn map stand in, with the usual two lanes on each half of a big road */
let ROUGH=[],roughAt=0;ROUGH.rough=true;const far=()=>!roadC||!ROADS.length||dist(roadC,show)>2600;
function roads(){if(!far())return ROADS;const n=performance.now();if(n-roughAt<4000)return ROUGH;roughAt=n;let L=[];try{for(const f of map.querySourceFeatures('osm',{sourceLayer:'transportation'})){const p=f.properties;if(!/^(primary|secondary|tertiary)$/.test(p.class)||p.ramp||!p.oneway)continue;for(const c of f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates||[]){if(c.length<2)continue;const g=+p.oneway<0?c.slice().reverse():c,x=g.map(q=>q[0]),y=g.map(q=>q[1]);L.push({g,t:{highway:p.class,oneway:'yes'},box:[Math.min(...x)-.0002,Math.min(...y)-.0002,Math.max(...x)+.0002,Math.max(...y)+.0002]})}}}catch{return ROUGH}
 if(L.length===ROUGH.length)return ROUGH;LaneLay.guess(L);L.rough=true;return ROUGH=L}
function sample(k){let v=X.get(k);if(v)return v;const a=at(k*STEP),l=X.get(k-1)?.u,u=LaneLook.under(a.q,a.h,ROADS,G,l)||(far()?LaneLook.under(a.q,a.h,ROUGH,G,l):null),t=u&&(u.r.s||u.r.t);v={u:u?.r,r:null,h:t?.highway||'',mph:LanePlan.limit(t),mid:null,key:'',sure:!!u&&u.r.s===u.r.t&&ROADS.includes(u.r)};
 if(t){const y=LaneLay.lay(t);v.r=LanePlan.row(t,u.f);v.mid=y&&!y.lone?LaneLay.middle(y,u.f):y||/^(yes|1|-1|true)$/.test(t.oneway||'')||t.junction==='roundabout'||/_link$/.test(t.highway)?0:WIDE[t.highway]||0;v.mid=Math.max(0,Math.min(9,v.mid));v.one=y?!!y.one:/^(yes|1|true)$/.test(t.oneway||'')}
 v.key=v.r?[v.r.n,v.r.L,v.r.R,v.r.x(0).toFixed(1),v.r.m||'',v.h].join():'u'+v.mid;X.set(k,v);return v}
const version=()=>roadC+'|'+ROADS.length+'|'+(far()?ROUGH.length:'');
/* a few samples at a time, so that no picture has to wait for them. true: known far enough ahead */
function fill(n,p){const v=version();if(XR!==route||XV!==v){X=new Map;XR=route;XV=v}const k0=Math.max(0,Math.floor((p-80)/STEP)),k1=Math.min(Math.ceil(route.len/STEP),k0+500);for(let k=k0;k<=k1;k++){if(X.has(k))continue;if(n--<=0)return k-k0;sample(k)}for(const k of X.keys()){if(k>=k0-20)break;X.delete(k)}return 1e9}
const turns=p=>route.steps.filter(s=>s.at>p&&s.at<p+2600),best=s=>{const i=route.steps.indexOf(s);try{return bestLane(s,route.steps[i+1],Math.max(0,s.at-pn))}catch{return null}};
const signs=()=>turns(pn).filter(s=>s.at<pn+1500).map(s=>best(s)?.best).join('/');
const pair=(q,o,c)=>[(q[0]-o[0])*111195*c,(q[1]-o[1])*111195];
/* the asphalt around a turn: each road with its real width. grass: how far the line, as wide as it is drawn, lies beside all of it */
function paving(t){const v=version();if(t.pvK===v&&t.pvR===route)return t.pv;t.pvK=v;t.pvR=route;const q=at(t.at).q,L=[],c=Math.cos(q[1]*R0);for(const r of far()?ROUGH:ROADS){if(/service|foot|path|cycle|steps|track|pedestrian/.test(r.t.highway)||q[0]<r.box[0]-.0007||q[0]>r.box[2]+.0007||q[1]<r.box[1]-.0006||q[1]>r.box[3]+.0006)continue;const y=LaneLay.lay(r.s||r.t),e=y&&!y.lone?LaneLay.spots(y):{l:-3.6,r:3.6};for(let i=0;i<r.g.length-1;i++)if(segNear(q,r.g[i],r.g[i+1]).d<55)L.push({a:pair(r.g[i],q,c),b:pair(r.g[i+1],q,c),l:e.l,r:e.r})}return t.pv=Object.assign(L,{q,c})}
function grass(C,N,O){const[ox,oy]=pair(O,N.q,N.c);let sum=0;for(let i=1;i<C.length;i++){const[ax,ay]=C[i-1],[bx,by]=C[i],l=Math.hypot(bx-ax,by-ay)||1,m=Math.max(1,Math.round(l/1.5));for(let k=0;k<m;k++)for(const w of[-1.3,1.3]){const x=ax+(bx-ax)*(k+.5)/m+ox+w*(by-ay)/l,y=ay+(by-ay)*(k+.5)/m+oy-w*(bx-ax)/l;let best=1e9;for(const s of N){const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],L=Math.hypot(dx,dy)||1,u=((x-s.a[0])*dx+(y-s.a[1])*dy)/L,o=((x-s.a[0])*dy-(y-s.a[1])*dx)/L,W=Math.max(-s.l,s.r),d=Math.max(s.l-o,o-s.r,-u-W,u-L-W);if(d<best){best=d;if(d<=0)break}}if(best>.25)sum+=Math.min(3,best)*l/m}}return sum}
function plan(p){const k0=Math.max(0,Math.floor((p-80)/STEP)),end=Math.ceil(route.len/STEP);let k1=k0;while(k1<end&&X.has(k1+1))k1++;if(k1-k0<4)return;
 const T=turns(k0*STEP),XS=[];for(let k=k0;k<=k1;k++)XS.push(X.get(k));/* inside a crossing the map has short pieces with other lanes, or none. Up to the bend you stay in the lane you came in */for(const t of T){const a=Math.floor(((t.in??t.at)-1)/STEP)-k0,z=Math.round(t.at/STEP)-k0;let i=a;while(i>0&&a-i<5&&!XS[i]?.r)i--;if(i>0&&XS[i]?.r)for(let m=i+1;m<z&&m<XS.length;m++)XS[m]=XS[i]}const S=LanePlan.group(XS,k0,T.map(s=>s.at));
 /* go on in the lane the line is in now */
 let first=null;const r0=S[0]?.r;if(r0){const i=V?.r===route?k0-V.k0:-1;if(i>=0&&V.N[i]===r0.n&&V.lane[i]!=null)first=V.lane[i];else if(lastQ){const a=at(p),c=Math.cos(a.q[1]*R0),[x,y]=pair(lastQ,a.q,c),d=x*Math.cos(a.h*R0)-y*Math.sin(a.h*R0);if(Math.hypot(x,y)<14)first=[...Array(r0.n).keys()].reduce((b,j)=>Math.abs(r0.x(j)-d)<Math.abs(r0.x(b)-d)?j:b,0)}}
 /* how far the mapped line itself moves sideways after (w=1) or before (w=-1) a point. A curve that was there already doesn't count */
 const swing=(i,w,m)=>{const g=j=>at((k0+j)*STEP),a=g(i-w),b=g(i-w*8),K0=adiff(b.h,a.h)/35,K=Math.abs(K0)<.06?0:Math.max(-.4,Math.min(.4,K0)),c=Math.cos(a.q[1]*R0),o=[];for(let j=0;j<=m;j++){const p=g(i+w*j);if(Math.abs(adiff(a.h,p.h))>40)break;const[x,y]=pair(p.q,a.q,c),s=(j+1)*STEP;o.push(x*Math.cos(a.h*R0)-y*Math.sin(a.h*R0)-K*R0*s*s/2)}return o};
 const L=LanePlan.plan(S,T,best,first,z=>{const i=Math.round(z/STEP)-k0,f=swing(i,1,8).at(-1)||0,b=swing(i,-1,8).at(-1)||0;return Math.abs(f)>=Math.abs(b)?f:-b}),n=k1-k0+1,O=at(k0*STEP).q,c=Math.cos(O[1]*R0),A=[],lane=[],N=[],Q=[],W=[];let e=0;
 for(let i=0;i<n;i++){const d=(k0+i)*STEP;while(e<L.length-1&&d>=L[e].z)e++;const s=L[e],a=at(d),on=s&&d>=s.a-STEP&&d<=s.z+STEP&&s.lane!=null&&(!s.held||s.z-s.a<350&&(!XS[i].u||XS[i].one===s.r.one)),o=on?s.r.x(s.lane):XS[i].mid;/* where the map has a gap the line keeps the lane it had */lane.push(on&&!s.held?s.lane:null);N.push(on&&!s.held?s.r.n:0);W.push(on&&!s.held&&XS[i].sure?s.want:null);Q.push({q:a.q,h:a.h,o})}
 /* a few meters the map knows nothing about: from the last known place to the next */
 /* right up to a turn the line stays where it was: sliding to the middle there would mean leaving the lane that turns */for(const t of T){const c=Math.round(t.at/STEP)-k0;if(c<2||c>=n||!/left|right/.test(t.icon))continue;let i=c;while(i>0&&lane[i-1]==null)i--;if(i<1||c-i>40)continue;const o=Q[i-1].o;for(let m=i;m<c;m++)Q[m].o=o}
 for(let i=0;i<n;i++)if(Q[i].o==null){let j=i;while(j<n&&Q[j].o==null)j++;const u=i?Q[i-1].o:j<n?Q[j].o:0,v=j<n?Q[j].o:0;for(let m=i;m<j;m++)Q[m].o=j-i>30?(m-i<8?u*(1-(m-i)/8):j-m<8?v*(1-(j-m)/8):0):u+(v-u)*(m-i+1)/(j-i+1);i=j}
 /* where a road splits or a ramp begins, the mapped line swings to the side. The place in the road gives way by just as much, so the path goes straight on */
 for(const s of S){const i=Math.round(s.a/STEP)-k0;if(i<2||i>=n-2)continue;const e=Q[i-1].o-Q[i].o,ramp=/_link/.test(s.h+S[S.indexOf(s)-1]?.h),m=ramp?26:9;if(Math.abs(e)<1.2||Math.abs(adiff(Q[i-1].h,Q[Math.min(n-1,i+2)].h))>40)continue;
  for(const w of[1,-1]){const D=swing(i,w,Math.min(m,w>0?n-1-i:i-1)),E=e*w,end=Math.max(...D.map(d=>d*Math.sign(E)));const off=ramp&&/_link/.test(w>0?s.h:S[S.indexOf(s)-1]?.h)&&!/_link/.test(w>0?S[S.indexOf(s)-1]?.h:s.h);if(D.length<4)continue;if(end<Math.abs(E)*.5){if(!off)continue;/* a ramp always leaves within a hundred meters or so */D.forEach((d,j)=>D[j]=Math.sign(E)*Math.max(d*Math.sign(E),Math.abs(E)*j/20))}let far=0;D.forEach((d,j)=>{const q=Q[w>0?i+j:i-1-j];if(!q)return;far=Math.max(far,d*Math.sign(E));q.o+=Math.sign(E)*Math.max(0,Math.abs(E)-far)*Math.min(1,(D.length-j)/4)});break}}
 for(const{q,h,o}of Q){const[x,y]=pair(q,O,c);A.push([x+o*Math.cos(h*R0),y-o*Math.sin(h*R0)])}
 /* around a corner the two lanes are joined by one round curve */
 const tight=new Uint8Array(n).fill(9);for(const t of T){const f=Math.floor((t.at-12)/STEP)-k0,g=Math.ceil((t.at+12)/STEP)-k0;if(f<0||g>=n)continue;const h1=Q[f].h*R0,h2=Q[g].h*R0,w=Math.abs(adiff(Q[f].h,Q[g].h));if(w<35||w>150)continue;
  const[p1,p2]=[A[f],A[g]],a1=Math.sin(h1),b1=Math.cos(h1),a2=Math.sin(h2),b2=Math.cos(h2),D=a1*b2-b1*a2,dx=p2[0]-p1[0],dy=p2[1]-p1[1],u=(dx*b2-dy*a2)/D,v=(dx*b1-dy*a1)/D;/* p1+u*dir1 = p2+v*dir2 */if(!(u>1&&u<45&&v<-1&&v>-45))continue;const m=[p1[0]+u*a1,p1[1]+u*b1];
  /* straight up to the corner of the two lanes, one round bend of the same size on both sides, then straight again. One wide curve over the whole crossing cut across the grass between the two halves of the road */
  const bend=(e1,e2)=>{e1=Math.min(u,e1);e2=Math.min(-v,e2);const q1=[m[0]-e1*a1,m[1]-e1*b1],q2=[m[0]+e2*a2,m[1]+e2*b2],C=[p1];for(let j=0;j<=12;j++){const s=j/12,z=1-s;C.push([q1[0]*z*z+2*m[0]*s*z+q2[0]*s*s,q1[1]*z*z+2*m[1]*s*z+q2[1]*s*s])}C.push(p2);return C};
  let C=null,least=1e9;const near=paving(t);for(const[e1,e2]of[[10,8],[8,6.5],[12,6.5],[7,5],[12,11],[15,12]]){const c=bend(e1,e2),x=near.length?grass(c,near,O):0;if(x<least-.6){least=x;C=c}if(x<.1)break}
  const U=[0];for(let j=1;j<C.length;j++)U.push(U[j-1]+Math.hypot(C[j][0]-C[j-1][0],C[j][1]-C[j-1][1]));let j=0;for(let i=f+1;i<g;i++){const d=U.at(-1)*(i-f)/(g-f);while(j<U.length-2&&U[j+1]<d)j++;const s=(d-U[j])/((U[j+1]-U[j])||1);A[i]=[C[j][0]+(C[j+1][0]-C[j][0])*s,C[j][1]+(C[j+1][1]-C[j][1])*s]}
  for(let i=Math.max(0,f-8);i<=Math.min(n-1,g+8);i++)tight[i]=Math.min(tight[i],i<f?f-i+1:i>g?i-g+1:1)}
 const P=A.map((p,i)=>{const b=Math.abs(adiff(Q[Math.max(0,i-5)].h,Q[Math.min(n-1,i+5)].h)),fast=/motorway|trunk/.test(X.get(k0+i).h),W=Math.min(tight[i],i,n-1-i,b>30?2:b>15?3:fast?8:5);let x=0,y=0,s=0;for(let j=-W;j<=W;j++){const w=W+1-Math.abs(j);x+=A[i+j][0]*w;y+=A[i+j][1]*w;s+=w}return[x/s,y/s]});
 const nv={r:route,k0,k1,P,O,c,lane,N,L,W};if(V&&V.r===route&&amt){OLD=halfway();mixAt=performance.now()}else OLD=null;V=nv;V0=XV+signs()}
/* a point of the path, between the samples along a round curve */
function pos(v,p){const u=p/STEP-v.k0,i=Math.floor(u),t=u-i;if(i<0||i>=v.P.length-1)return null;const b=v.P[i],c=v.P[i+1],a=v.P[i-1]||b,d=v.P[i+2]||c,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);return[v.O[0]+f(0)/111195/v.c,v.O[1]+f(1)/111195]}
/* still sliding when the next plan comes: slide on from where the car is now, not from where it was going */
function halfway(){const t=OLD?Math.min(1,(performance.now()-mixAt)/1600):1;if(t>=1)return V;const k=soft(t);return{...V,P:V.P.map((b,i)=>{const o=pos(OLD,(V.k0+i)*STEP);return o?mid([(o[0]-V.O[0])*111195*V.c,(o[1]-V.O[1])*111195],b,k):b})}}
const mid=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function spot(p){let q=pos(V,p);if(!q)return null;if(OLD){const o=pos(OLD,p),t=Math.min(1,(performance.now()-mixAt)/1600);if(o&&t<1)q=mid(o,q,soft(t));else if(t>=1)OLD=null}return amt<1?mid(p<8||p>route.len-8?at(p).q:glideQ(p),q,soft(amt)):q}
/* place and direction of the car at this point of the route. null: no lanes here, the plain route is used */
function place(p){if(!amt||S.look!=='world'||V?.r!==route)return null;/* also for the first and last few meters: they used to be drawn in the middle of the road, with a step to the lane */p=Math.max(0,Math.min(route.len-.01,p));const q=spot(p),a=spot(Math.max(0,p-1.2)),b=spot(Math.min(route.len-.01,p+1.2));if(!q||!a||!b)return null;if(Math.abs(p-showP)<1)lastQ=q;return{q,h:dist(a,b)>.3?brg(a,b):at(p).h}}
/* it moves over gently once the lanes are known */
function ease(){const t=performance.now(),dt=Math.min(.1,(t-amtAt)/1000);amtAt=t;const go=driving&&route&&(ROADS.length>0||ROUGH.length>0)&&typeof LanePlan!=='undefined';if(!go){amt=0;V=OLD=null;lastQ=null;return}
 if(V?.r!==route){const had=!!V;if(fill(had?260:90,pn)>210){plan(pn);if(!had)amt=0}else if(!had)amt=0}if(V?.r===route&&amt<1)amt=Math.min(1,amt+dt/1.6)}
/* more roads were loaded, the sign knows more, or the end of the plan comes closer */
function renew(){if(V?.r!==route)return;const far=fill(60,pn);if(far<1e9&&(far+Math.floor(Math.max(0,pn-80)/STEP))*STEP<Math.min(route.len,pn+1800))return;if(V0!==XV+signs()||V.k1*STEP<Math.min(route.len-STEP,pn+1900))plan(pn)}
/* for tests: the lane at a point, counted from the left */
const laneAt=p=>{if(V?.r!==route)return null;const i=Math.round(p/STEP)-V.k0;return V.lane[i]==null?null:{lane:V.lane[i],n:V.N[i],want:V.W[i]||null}};
/* the road here: its kind, posted limit and lanes */
const here=p=>XR===route&&X.get(Math.round(p/STEP))||null;
/* ---------- the line ---------- */
let P=null,B=null,n=0,O=null,k=1,d0=0,key='',bad=false,turn=null,seen=0;
const col=(()=>{const M=new Map,x=document.createElement('canvas').getContext('2d',{willReadFrequently:true});return s=>{let v=M.get(s);if(!v){x.clearRect(0,0,1,1);x.fillStyle='#000';x.fillStyle=s;x.fillRect(0,0,1,1);v=[...x.getImageData(0,0,1,1).data].slice(0,3).map(z=>z/255);M.set(s,v)}return v}})();
const paint=(l,p)=>{const v=map.getPaintProperty(l,p);return col(typeof v==='string'?v:'#ffffff')};
const VS=`#version 300 es
precision highp float;layout(location=0) in vec4 a;layout(location=1) in vec3 b;layout(location=2) in vec3 c;uniform mat4 m;uniform float w;uniform vec2 el;out vec2 u;out float hi;out vec2 rd;void main(){u=vec2(a.w,b.y*w);hi=c.z;rd=c.xy;vec2 p=a.xy+vec2(a.z,b.x)*b.y*w;gl_Position=m*vec4(p,b.z-el.x+el.y*.14,1.);/* counts as a little higher than it is, so that no edge of the road cuts into it */if(el.y>.5){vec4 q=m*vec4(p,b.z-el.x+1.,1.);gl_Position.z=q.z/q.w*gl_Position.w;}}`;
const FS=`#version 300 es
precision highp float;in vec2 u;in float hi;in vec2 rd;uniform vec2 el;out vec4 o;uniform vec3 c,c2;uniform vec4 z;uniform float from,to,h,kind,jn;uniform vec2 j[6];uniform vec3 head;uniform vec2 fx;uniform vec4 tn;uniform vec3 c3,ink;
/* half the width of the white turn at this point: a line, then an arrow head */
float wide(float s){float t=z.y-head.y;return s<t?h:head.x*max(0.,(z.y-s)/head.y)+head.z;}
/* el.y 1: only what lies on a raised road, and there the dark beside the lane ends with the road */
void main(){if(u.x<from||u.x>to||el.y>.5&&hi<.5)discard;if(kind>3.5&&el.y>.5&&(u.y<-rd.x||u.y>rd.y))discard;float y=abs(u.y),aa=max(fwidth(u.y),.001),a;vec3 k=c;
 if(kind>3.5){/* the lane to be in shines, the rest of the road beside it goes dark */float e=smoothstep(1.55,2.05,y),sh=(.5+.5*sin(u.x*.16-fx.y*5.))*.12+.34;float n=smoothstep(from,from+7.,u.x)*(1.-smoothstep(to-14.,to,u.x));a=mix(sh*(.55+.45*pow(y/1.6,3.)),.70*(1.-smoothstep(9.,14.,y)),e);float r=exp(-pow((y-1.66)/.11,2.))*.9;a=max(a,r)*n*h;o=vec4(mix(mix(c,vec3(.0,.005,.02),e),mix(c,vec3(1.),.45),r)*a,a);return;}
 if(kind<.5){a=.6*exp(-y*y/(h*h*.38));}
 else if(kind<1.5){a=1.-smoothstep(h-aa,h+aa*.2,y);/* it warms into the colour of the turn */if(tn.w>.5)k=mix(k,c3,smoothstep(tn.x-16.,tn.x-2.,u.x)*tn.y);for(int i=0;i<6;i++)if(float(i)<jn&&u.x>j[i].x&&u.x<j[i].y){/* a jam: white stripes in the red, for drivers who can't tell it from the orange. Fixed to the road, soft at the edges */float p=(u.x-j[i].x-y*1.3)/5.,b=max(fwidth(p),.02),q=abs(fract(p)-.5);k=mix(c2,vec3(1.),mix(1.-smoothstep(.19-b*.5,.19+b*.5,q),.38,smoothstep(.35,.8,b)));}
  /* at night the line is light itself: soft in the middle, burning at the edge, with arrows that run ahead */
  if(jn>=0.&&tn.w>.5){float e=min(y/h,1.);if(fx.x>.5)k=k*mix(.82,.62,e*e)*vec3(1.,.90,.80)+vec3(1.,.74,.42)*pow(e,8.)*.42;
   /* three arrows painted on the road before a turn, as real ones are: they stay where they are and the car drives over them */
   if(tn.y>.0){float q=tn.x-18.-u.x,g=floor(q/tn.z);if(q>0.&&g<3.){float s=h*8.8-(q-g*tn.z),hd=smoothstep(h*4.2,h*4.3,s)*(1.-smoothstep(h*.85*(h*8.8-s)/(h*4.6)-aa,h*.85*(h*8.8-s)/(h*4.6)+aa*.2,y)),st=(1.-smoothstep(h*.31-aa,h*.31+aa*.2,y))*smoothstep(0.,.25,s)*step(s,h*4.25);k=mix(k,ink,max(hd,st)*tn.y*.96);}}}
  else if(fx.x>.5&&jn>=0.){float e=y/h;k=k*mix(.60,.74,e)*vec3(1.,.80,.55)+vec3(1.,.66,.28)*pow(min(e,1.),9.)*.6;float s=mod(u.x+y*1.05-fx.y*9.,16.),b=0.;for(int i=0;i<3;i++){float q=s-3.-float(i)*3.1;b=max(b,smoothstep(0.,.25,q)*smoothstep(1.45,1.2,q));}float far=max(fwidth(u.x),.001);k=mix(k,vec3(1.,.95,.84),b*smoothstep(.80,.72,e)*smoothstep(120.,60.,u.x)*.95);}}
 else{if(u.x<z.x-4.||u.x>z.y+head.z*2.5)discard;a=(1.-smoothstep(wide(u.x)-aa,wide(u.x)+aa*.2,y))*smoothstep(z.x-4.,z.x,u.x);}
 if(fx.x>.5||fx.y>.5)a*=smoothstep(from+.4,from+5.,u.x);if(a<.004)discard;o=vec4(k*a,a);}`;
const high=p=>window.REAL?.up?.(p)||0;
function build(gl){const s0=Math.max(0,showP-12);d0=s0;const end=Math.min(route.len,s0+FAR),v=[];O=MC.fromLngLat(at(s0).q);k=O.meterInMercatorCoordinateUnits();let d=s0;for(;;){const q=glide(d),c=MC.fromLngLat(q.q),h=q.h*R0,x=(c.x-O.x)/k,y=(c.y-O.y)/k,nx=Math.cos(h),ny=Math.sin(h),z=high(d),f=z>0||high(Math.max(0,d-9))>0||high(d+9)>0?1:0,e=z>.02?V?.r===route&&V.lane[Math.round(d/STEP)-V.k0]!=null?Math.round(d/STEP)-V.k0:-1:-1,l=e<0?2.2:(V.lane[e]+.5)*3.5+.2,R=e<0?2.2:(V.N[e]-V.lane[e]-.5)*3.5+.2;v.push(x,y,nx,d-s0,ny,-1,z,l,R,f,x,y,nx,d-s0,ny,1,z,l,R,f);if(d>=end)break;const g=d-s0;d=Math.min(end,d+(g<140?1.5:g<420?3:8))}
 n=v.length/10;B||=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,B);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW)}
const layer={id:'ride',type:'custom',renderingMode:'2d',
 onAdd(m,gl){B=null;key='';if(!(gl instanceof WebGL2RenderingContext)){bad=true;return}const sh=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);return h},p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.warn('Own route line off: '+gl.getProgramInfoLog(p)+gl.getShaderInfoLog(gl.getAttachedShaders(p)[1]));bad=true;return}P={p};for(const u of['m','w','c','c2','z','from','to','h','kind','jn','j','head','fx','el','tn','c3','ink'])P[u]=gl.getUniformLocation(p,u)},
 onRemove(){P=null;B=null},
 render(gl,x){if(!live()||!P)return;ease();const K=()=>route.len+'|'+Math.floor(showP/40)+'|'+V0+'|'+(V?V.k0:0)+'|'+amt+'|'+(OLD?performance.now():0)+'|'+S.look+'|'+(window.REAL?.on?REAL.heights?.p:'');if(K()!==key||showP<d0){build(gl);key=K();lift=false;for(let d=d0,e=Math.min(route.len,d0+FAR);d<e&&!lift;d+=12)lift=high(d)>.03}draw(gl,x,0);last=x}};
/* the same line once more, on the raised roads: they are drawn later than the ground and would cover it */
let lift=false,last=null;const above=gl=>{if(!lift||!last||!P||!live())return;gl.activeTexture(gl.TEXTURE0);draw(gl,last,1)};
function draw(gl,x,on){{
  const M=x.defaultProjectionData.mainMatrix,m=new Float32Array(16);for(let i=0;i<4;i++){m[i]=M[i]*k;m[4+i]=M[4+i]*k;m[8+i]=M[8+i]*k;m[12+i]=M[i]*O.x+M[4+i]*O.y+M[12+i]}
  gl.bindVertexArray?.(null);gl.useProgram(P.p);gl.uniformMatrix4fv(P.m,false,m);gl.bindBuffer(gl.ARRAY_BUFFER,B);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,40,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,16);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,3,gl.FLOAT,false,40,28);gl.uniform2f(P.el,window.REAL?.el||0,on);
  gl.disable(gl.CULL_FACE);if(on){gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)}else gl.disable(gl.DEPTH_TEST);gl.disable(gl.STENCIL_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  /* as wide as the map library draws it further out. On the street it stays narrower than a lane, so the painted lanes can be seen */
  const lit=!!window.GLOW?.on;const zm=map.getZoom(),mp=78271.5*Math.cos(show[1]*R0)/2**zm,px=(a,b)=>(a+(b-a)*Math.max(0,Math.min(1,(zm-15)/4)))*mp/2,st=window.STREET?.on,h=st?(lit?1.2:1.08):px(10,20),e=st?(lit?.12:.26):Math.max(px(14,26)-px(10,20),mp*1.5),to=Math.min(route.len-d0,FAR);
  const J=[];for(const q of route.jams||[]){if(q[1]>showP&&q[0]<d0+FAR&&J.length<12)J.push(q[0]-d0,q[1]-d0)}const jn=J.length/2;while(J.length<12)J.push(0);
  gl.uniform1f(P.from,showP-d0);gl.uniform1f(P.to,to);gl.uniform2fv(P.j,J);gl.uniform4f(P.z,0,0,0,0);gl.uniform3f(P.head,0,1,0);gl.uniform2f(P.fx,lit?1:0,performance.now()/1000%600);const hot=(c,a)=>lit?c.map(v=>v+(1-v)*a):c;
  const go=(kind,hw,c,jam=0)=>{gl.uniform1f(P.kind,kind);gl.uniform1f(P.h,hw);gl.uniform3fv(P.c,c);gl.uniform1f(P.jn,jam);gl.drawArrays(gl.TRIANGLE_STRIP,0,n)},w=v=>gl.uniform1f(P.w,v);
  {const q=window.MOVES?.light();if(q&&st&&q.to>showP+6){gl.uniform2f(P.fx,0,performance.now()/1000%600);gl.uniform1f(P.to,q.to-d0);w(14);go(4,q.k,lit?hot(paint('rline','line-color'),.35):paint('rline','line-color'));gl.uniform1f(P.to,to);gl.uniform2f(P.fx,lit?1:0,performance.now()/1000%600)}}
  if(S.glow){const g=Math.max(h*3,st?0:px(38,64));w(g);go(0,g*.8,lit?paint('rglow','line-color').map((v,i)=>v*[.62,.5,.4][i]):paint('rglow','line-color'))}
  /* Calm line: nothing on it moves by itself, because something that starts to move pulls the eyes off the road. S.calm false brings the running arrows back */
  const calm=S.calm!==false,T=turn&&!S.nv&&turn.r===route&&turn.z>showP?turn:null,c0=paint('rline','line-color'),lum=.3*c0[0]+.59*c0[1]+.11*c0[2],/* a pale colour would dazzle at night */dim=calm&&lit?1-.15*Math.max(0,Math.min(1,(lum-.5)/.3)):1,rc=c0.map(v=>v*dim),gold=lit?calm?[.90,.62,.28]:[1,.80,.46]:paint('tline','line-color');if(T){const n=performance.now();T.k=Math.min(1,(T.k||0)+Math.min(100,n-(T.t||n))/1200);T.t=n;T.gap??=Math.max(h*17,Math.min(46,spd*1.4));if(T.k<1)map.triggerRepaint()}
  gl.uniform4f(P.tn,T?T.a-d0:-1e6,T?T.k*T.k*(3-2*T.k):0,T?T.gap:1,calm?1:0);gl.uniform3fv(P.c3,gold);gl.uniform3fv(P.ink,lum>.62?[.09,.075,.04]:[1,.97,.90]);
  w(h+e+mp*2);gl.uniform2f(P.fx,0,1);go(1,h+e,lit?hot(rc,calm?.10:.18):paint('rcase','line-color'),-1);gl.uniform2f(P.fx,lit?1:0,performance.now()/1000%600);gl.uniform3f(P.c2,.89,.09,.165);go(1,h,rc,jn);
  if(turn&&!S.nv&&turn.r===route&&turn.z>showP){const H=h*2.35,L=h*3.1;w(H+e*2+mp*2);gl.uniform4f(P.z,turn.a-d0,turn.z-d0,0,0);gl.uniform3f(P.head,H,L,e);go(2,h+e,lit?hot(rc,calm?.12:.3):paint('tcase','line-color'));gl.uniform3f(P.head,H,L,0);go(2,h,gold)}
  gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(2);seen=performance.now()}};
function live(){return!bad&&driving&&!!route&&route.len>30&&map.getZoom()>14.2&&!!map.getLayer('ride')}
/* the library's own line starts where this one ends */
let was=false;function check(){ease();if(!ready||bad)return;if(!map.getLayer('ride')&&map.getLayer('thead'))map.addLayer(layer,'b3d');const l=live();if(l)renew();if(l!==was){was=l;turnK='';drawRoute()}}
setInterval(()=>{check()},500);
return{above,roads,debug:()=>V&&{done:amt>=1&&!OLD,L:V.L.map(e=>[e.a,e.z,e.lane,e.r?.n])},place,laneAt,here,live,ease,NEAR,get turn(){return turn},set turn(v){turn=v},get info(){return{live:live(),seen,amt,n,bad}}}})();
