/* The turn arrow in the real shape of the turn, from the route's own line. Returns null when a plain arrow is clearer:
   forks, roundabouts, U-turns, and bends too small to see at a glance. */
const TurnShape=(()=>{
const BACK=45,FWD=170,STEP=3;
/* where the bend starts and ends along the route */
function span(s,nx,len,G){if(!/^(sharp |slight )?(left|right)$/.test(s.icon))return null;
 const lo=Math.max(0,s.at-BACK),hi=Math.min(len,s.at+FWD,nx&&nx.at-s.at>30?nx.at-12:nx?s.at+16:len);if(s.at-lo<12||hi-s.at<12)return null;
 const h0=G.at(lo+1).h,H=d=>G.adiff(h0,G.at(d).h);let a=lo;while(a<Math.min(hi-9,s.at+45)&&Math.abs(H(a+STEP))<12)a+=STEP;
 let z=Math.min(hi,a+STEP);while(z<hi){let still=Math.abs(H(z))>=30;for(let d=z;still&&d<=Math.min(hi,z+24);d+=STEP)if(Math.abs(G.adiff(G.at(z).h,G.at(d).h))>12)still=false;if(still)break;z+=STEP}
 /* total turn, followed step by step so a loop ramp counts as more than half a circle */
 let turn=0,p=h0;for(let d=lo+1;d<=z;d+=STEP){const h=G.at(d).h;turn+=G.adiff(p,h);p=h}turn+=G.adiff(p,G.at(z).h);
 return Math.abs(turn)<35||Math.abs(turn)>300||Math.abs(turn)>150&&Math.abs(turn)<210||turn<0!==/left/.test(s.icon)||/slight/.test(s.icon)&&Math.abs(turn)<60?null:{a,z,turn,h0}}
/* drop points that don't change the shape */
function thin(P,e){if(P.length<3)return P;const[A,B]=[P[0],P.at(-1)],L=Math.hypot(B[0]-A[0],B[1]-A[1]);let m=0,k=0;for(let i=1;i<P.length-1;i++){const p=P[i],d=L?Math.abs((B[0]-A[0])*(A[1]-p[1])-(A[0]-p[0])*(B[1]-A[1]))/L:Math.hypot(p[0]-A[0],p[1]-A[1]);if(d>m){m=d;k=i}}
 return m<=e?[A,B]:[...thin(P.slice(0,k+1),e).slice(0,-1),...thin(P.slice(k),e)]}
/* svg for a span: driving direction is up, stem and head long enough to read */
function svg(sp,G){const{a,z,h0}=sp,R=Math.PI/180,o=G.at(a).q,k=Math.cos(o[1]*R)*111195,c=Math.cos(h0*R),n=Math.sin(h0*R),P=[];
 for(let d=a;d<z+1.5;d+=1.5){const q=G.at(Math.min(d,z)).q,x=(q[0]-o[0])*k,y=(q[1]-o[1])*111195;P.push([x*c-y*n,-(x*n+y*c)])}
 let xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);const size=Math.max(14,Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)),T0=Math.abs(sp.turn),stem=size*(T0>200?.9:1),tail=size*(T0>200?.12:T0>110?1.25:1),hz=G.adiff(h0,G.at(z).h)*R;
 let Q=thin([[P[0][0],P[0][1]+stem],...P,[P.at(-1)[0]+Math.sin(hz)*tail,P.at(-1)[1]-Math.cos(hz)*tail]],size*.05);
 xs=Q.map(p=>p[0]);ys=Q.map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),f=44/Math.max(x1-x0,y1-y0);
 Q=Q.map(p=>[32+(p[0]-(x0+x1)/2)*f,32+(p[1]-(y0+y1)/2)*f]);const r=v=>v.toFixed(1),E=Q.at(-1),T=t=>r(E[0]-Math.sin(hz+t*R)*15)+' '+r(E[1]+Math.cos(hz+t*R)*15);
 /* round each corner a little: a single corner stays crisp, a run of small ones becomes a smooth curve */
 let d=`M${r(Q[0][0])} ${r(Q[0][1])}`;for(let i=1;i<Q.length-1;i++){const[p,q,s]=[Q[i-1],Q[i],Q[i+1]],u=Math.hypot(q[0]-p[0],q[1]-p[1]),v=Math.hypot(s[0]-q[0],s[1]-q[1]),b=Math.abs(G.adiff(Math.atan2(q[1]-p[1],q[0]-p[0])/R,Math.atan2(s[1]-q[1],s[0]-q[0])/R)),m=b>50?4:99,e=Math.min(m,u/2)/u,g=Math.min(m,v/2)/v;
  d+=`L${r(q[0]+(p[0]-q[0])*e)} ${r(q[1]+(p[1]-q[1])*e)}Q${r(q[0])} ${r(q[1])} ${r(q[0]+(s[0]-q[0])*g)} ${r(q[1]+(s[1]-q[1])*g)}`}
 d+=`L${r(E[0])} ${r(E[1])}`;
 const hx=[-42,42].map(t=>[E[0]-Math.sin(hz+t*R)*15,E[1]+Math.cos(hz+t*R)*15]),all=[...Q,...hx],X=all.map(p=>p[0]),Y=all.map(p=>p[1]),w=Math.max(Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y))+10,vx=(Math.max(...X)+Math.min(...X)-w)/2,vy=(Math.max(...Y)+Math.min(...Y)-w)/2;
 return`<svg viewBox="${r(vx)} ${r(vy)} ${r(w)} ${r(w)}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/><path d="M${T(-42)}L${r(E[0])} ${r(E[1])}L${T(42)}"/></svg>`}
return{span,svg}})();
if(typeof module!=='undefined')module.exports=TurnShape;
