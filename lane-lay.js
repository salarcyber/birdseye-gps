"use strict";
/* The lanes of a road, side by side, from its OpenStreetMap tags. Used by the page (where the car goes) and by real-work.js (what is painted).
   Everything is seen along the way as it is mapped. null: the map doesn't say, so nothing is claimed. */
var LaneLay=(()=>{
const num=(t,k)=>/^\d+$/.test(t[k]||'')?Math.min(9,+t[k]):null;
/* one number for each lane: 1 straight, 2 left, 4 right, 8 this lane ends, 0 nothing painted */
const row=v=>v?String(v).split('|').map(x=>{let m=0;for(const y of x.split(';')){if(/through/.test(y))m|=1;else if(/merge/.test(y))m|=8;else if(/left|reverse/.test(y))m|=2;else if(/right/.test(y))m|=4}return m}):null;
const goes=m=>m===0||!!(m&1);
/* lanes only for turning, on the left and on the right of the ones that go on */
function pockets(M){if(!M)return[0,0];let L=0,R=0;while(L<M.length&&!goes(M[L]))L++;if(L===M.length)return[0,0];while(R<M.length-L&&!goes(M[M.length-1-R]))R++;return[L,R]}
function lay(t){const h=t.highway||'',one=/^(yes|1|true)$/.test(t.oneway||'')||/^motorway(_link)?$/.test(h)&&t.oneway!=='no'||t.junction==='roundabout';if(t.oneway==='-1'||t.oneway==='reversible')return null;
 const w=/^motorway/.test(h)?3.65:/^(trunk|primary)/.test(h)?3.5:3.3,all=num(t,'lanes'),both=Math.min(1,num(t,'lanes:both_ways')||(t['turn:lanes:both_ways']?1:0));
 let F=row(t['turn:lanes:forward']||(one?t['turn:lanes']:'')),B=one?null:row(t['turn:lanes:backward']),f,b=0,vague=false;
 if(one){f=all??F?.length;if(!f)return null}
 else{f=num(t,'lanes:forward');b=num(t,'lanes:backward');if(all!=null){if(f==null&&b!=null)f=all-both-b;if(b==null&&f!=null)b=all-both-f}
  if(f==null||b==null){if(all==null)return null;const r=all-both;if(F&&!B&&r-F.length>0){f=F.length;b=r-f}else if(B&&!F&&r-B.length>0){b=B.length;f=r-b}else if(r===1)return{one:false,w,f:1,b:1,F:null,B:null,both:0,lone:true,tf:1,tb:1,mid:0,Lf:0,Rf:0,Lb:0,Rb:0};else if(r%2){vague=true;f=b=r/2}else f=b=r/2}
  if(f<=0||b<=0)return null}
 if(F&&F.length!==f)F=null;if(B&&B.length!==b)B=null;const[Lf,Rf]=pockets(F),[Lb,Rb]=pockets(B),mid=one?0:Math.max(both,Lf+Lb);
 return{one,w,f,b,F,B,both,vague,tf:f-Lf-Rf,tb:b-Lb-Rb,mid,Lf,Rf,Lb,Rb,bare:t.lane_markings==='no'}}
/* where things are, in meters to the right of the mapped line: l and r the edges, x0 the left side of the lanes that go on */
function spots(y){const w=y.w,x0=y.one?-y.tf*w/2:-(y.tb+y.mid+y.tf)*w/2+(y.tb+y.mid)*w;return y.one?{x0,l:x0-y.Lf*w,r:x0+(y.tf+y.Rf)*w}:{x0,l:x0-(y.tb+y.mid+y.Rb)*w,r:x0+(y.tf+y.Rf)*w}}
/* the middle of the lanes that go on, for a car going along the way (f) or against it. Always to the right of that car */
const middle=(y,f)=>y.lone||y.one?0:f?spots(y).x0+y.tf*y.w/2:-(spots(y).x0-(y.mid+y.tb/2)*y.w);
/* a road whose lanes nobody has counted yet: as many as the same road has just before or after. If that isn't known either, a one-way half of a big road
   nearly always has two (checked on 200 km of real roads). r.s holds these tags. Only the drawing and the place of the car use them, the lane advice on the sign never does */
const BIG=/^(primary|secondary|tertiary)$/;function guess(R){const E=new Map,k=p=>p[0].toFixed(5)+','+p[1].toFixed(5);for(const r of R)if(num(r.t,'lanes'))for(const p of[r.g[0],r.g.at(-1)]){const q=k(p);E.has(q)?E.get(q).push(r):E.set(q,[r])}
 for(const r of R){r.s=r.t;const t=r.t;if(lay(t)||num(t,'lanes')||t.oneway==='-1'||t.oneway==='reversible')continue;const one=/^(yes|1|true)$/.test(t.oneway||'');let n=0;for(const p of[r.g[0],r.g.at(-1)])for(const o of E.get(k(p))||[]){if(o.t.highway!==t.highway||(o.t.name||'')!==(t.name||'')||/^(yes|1|true)$/.test(o.t.oneway||'')!==one)continue;const y=lay(o.t);if(y)n=n?Math.min(n,one?y.tf:y.tf+y.tb):one?y.tf:y.tf+y.tb}
  if(!n&&one&&BIG.test(t.highway))n=2;if(n&&(one||n%2===0))r.s={...t,lanes:String(n)}}}
return{lay,spots,middle,guess}})();
