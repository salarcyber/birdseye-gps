"use strict";
/* The route line close to the car, drawn in one piece: the line, its dark edge, its glow, and the white turn with its arrow head.
   The map library cuts its lines into tiles and rebuilds them while driving, which left gaps and torn ends. It still draws the line further out.
   In the 3D world the line and the car keep to the right side of the road, where the lanes of the driver are. */
window.RIDE=(()=>{
const MC=maplibregl.MercatorCoordinate,R0=Math.PI/180,FAR=900,NEAR=850;
/* ---------- which part of the road is ours ---------- */
let sideR=null,sideV='',X=[],amt=0,amtAt=0;const STEP=5,G={segNear,adiff,brg};
const WIDE={motorway:0,trunk:2.8,primary:3.3,secondary:2.5,tertiary:2.3,residential:2,unclassified:2,living_street:1.6};
function raw(k){if(X[k]!=null)return X[k];const d=k*STEP;if(d<0||d>route.len)return null;const a=at(d),u=LaneLook.under(a.q,a.h,ROADS,G,null);if(!u)return null;const y=LaneLay.lay(u.r.t),t=u.r.t;let v;if(y)v=y.lone?0:LaneLay.middle(y,u.f);else v=/^(yes|1|-1|true)$/.test(t.oneway||'')||t.junction==='roundabout'||/_link$/.test(t.highway)?0:WIDE[t.highway]||0;return X[k]=Math.max(0,Math.min(9,v))}
let memo=new Map;
/* where a road splits around a median the mapped line itself swings over to the right. The offset gives way by just as much, so the car goes straight on */
function held(k){const v=raw(k);if(v==null||v>.5)return v;let best=v;for(const w of[-1,1])for(let i=1;i<=16;i++){const u=raw(k+w*i);if(u==null)break;if(u<1.5)continue;const a=at(Math.max(0,Math.min(route.len,(k+w*(i+1))*STEP))),p=at(k*STEP);if(Math.abs(adiff(a.h,p.h))>35)break;const x=(p.q[0]-a.q[0])*111195*Math.cos(a.q[1]*R0),y=(p.q[1]-a.q[1])*111195,h=a.h*R0;best=Math.max(best,Math.min(u,u-(x*Math.cos(h)-y*Math.sin(h)))*Math.min(1,(17-i)/8));break}return best}
function smooth(k){let m=memo.get(k);if(m!=null)return m;let s=0,n=0,W=5;for(let i=-5;i<=5;i++)if((held(k+i)||0)>(raw(k+i)||0)+.3)W=1;for(let i=-W;i<=W;i++){const v=held(k+i);if(v!=null){const w=W+1-Math.abs(i);s+=v*w;n+=w}}if(!n){for(let i=4;i<14&&!n;i++)for(const q of[k-i,k+i]){const v=raw(q);if(v!=null){s+=v;n++}}}m=n?s/n:0;memo.set(k,m);return m}
/* meters to the right of the mapped line at this point of the route */
function side(p){if(S.look!=='world'||!route||!ROADS.length||typeof LaneLay==='undefined')return 0;if(sideR!==route){sideR=route;X=[];memo=new Map;sideV=''}const v=roadC+'|'+ROADS.length;if(v!==sideV){sideV=v;memo=new Map}
 if(!amt)return 0;const k=Math.floor(p/STEP),u=p/STEP-k;return(smooth(k)*(1-u)+smooth(k+1)*u)*amt*amt*(3-2*amt)}
/* it moves over gently once the lanes are known */
function ease(){const t=performance.now(),dt=Math.min(.1,(t-amtAt)/1000);amtAt=t;const go=S.look==='world'&&driving&&route&&ROADS.length>0;if(!go){amt=0;return}if(amt<1)amt=Math.min(1,amt+dt/1.6)}
/* ---------- the line ---------- */
let P=null,B=null,n=0,O=null,k=1,d0=0,key='',bad=false,turn=null,seen=0;
const col=(()=>{const M=new Map,x=document.createElement('canvas').getContext('2d',{willReadFrequently:true});return s=>{let v=M.get(s);if(!v){x.clearRect(0,0,1,1);x.fillStyle='#000';x.fillStyle=s;x.fillRect(0,0,1,1);v=[...x.getImageData(0,0,1,1).data].slice(0,3).map(z=>z/255);M.set(s,v)}return v}})();
const paint=(l,p)=>{const v=map.getPaintProperty(l,p);return col(typeof v==='string'?v:'#ffffff')};
const VS=`#version 300 es
precision highp float;layout(location=0) in vec4 a;layout(location=1) in vec2 b;uniform mat4 m;uniform float w;out vec2 u;void main(){u=vec2(a.w,b.y*w);gl_Position=m*vec4(a.xy+vec2(a.z,b.x)*b.y*w,0.,1.);}`;
const FS=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform vec3 c,c2;uniform vec4 z;uniform float from,to,h,kind,jn;uniform vec2 j[6];uniform vec3 head;
/* half the width of the white turn at this point: a line, then an arrow head */
float wide(float s){float t=z.y-head.y;return s<t?h:head.x*max(0.,(z.y-s)/head.y)+head.z;}
void main(){if(u.x<from||u.x>to)discard;float y=abs(u.y),aa=max(fwidth(u.y),.001),a;vec3 k=c;
 if(kind<.5){a=.6*exp(-y*y/(h*h*.38));}
 else if(kind<1.5){a=1.-smoothstep(h-aa,h+aa*.2,y);for(int i=0;i<6;i++)if(float(i)<jn&&u.x>j[i].x&&u.x<j[i].y)k=c2;}
 else{if(u.x<z.x-4.||u.x>z.y+head.z*2.5)discard;a=(1.-smoothstep(wide(u.x)-aa,wide(u.x)+aa*.2,y))*smoothstep(z.x-4.,z.x,u.x);}
 if(a<.004)discard;o=vec4(k*a,a);}`;
function build(gl){const s0=Math.max(0,showP-12);d0=s0;const end=Math.min(route.len,s0+FAR),v=[];O=MC.fromLngLat(at(s0).q);k=O.meterInMercatorCoordinateUnits();let d=s0;for(;;){const q=glide(d),c=MC.fromLngLat(q.q),h=q.h*R0,x=(c.x-O.x)/k,y=(c.y-O.y)/k,nx=Math.cos(h),ny=Math.sin(h);v.push(x,y,nx,d-s0,ny,-1,x,y,nx,d-s0,ny,1);if(d>=end)break;const g=d-s0;d=Math.min(end,d+(g<140?1.5:g<420?3:8))}
 n=v.length/6;B||=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,B);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW)}
const layer={id:'ride',type:'custom',renderingMode:'2d',
 onAdd(m,gl){B=null;key='';if(!(gl instanceof WebGL2RenderingContext)){bad=true;return}const sh=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);return h},p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.warn('Own route line off: '+gl.getProgramInfoLog(p)+gl.getShaderInfoLog(gl.getAttachedShaders(p)[1]));bad=true;return}P={p};for(const u of['m','w','c','c2','z','from','to','h','kind','jn','j','head'])P[u]=gl.getUniformLocation(p,u)},
 onRemove(){P=null;B=null},
 render(gl,x){if(!live()||!P)return;ease();const K=route.len+'|'+Math.floor(showP/40)+'|'+sideV+'|'+amt+'|'+S.look+(sideR===route);if(K!==key||showP<d0){build(gl);key=route.len+'|'+Math.floor(showP/40)+'|'+sideV+'|'+amt+'|'+S.look+(sideR===route)}
  const M=x.defaultProjectionData.mainMatrix,m=new Float32Array(16);for(let i=0;i<4;i++){m[i]=M[i]*k;m[4+i]=M[4+i]*k;m[8+i]=M[8+i];m[12+i]=M[i]*O.x+M[4+i]*O.y+M[12+i]}
  gl.bindVertexArray?.(null);gl.useProgram(P.p);gl.uniformMatrix4fv(P.m,false,m);gl.bindBuffer(gl.ARRAY_BUFFER,B);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);
  gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);gl.disable(gl.STENCIL_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  /* as wide as the map library draws it further out. On the street it stays narrower than a lane, so the painted lanes can be seen */
  const zm=map.getZoom(),mp=78271.5*Math.cos(show[1]*R0)/2**zm,px=(a,b)=>(a+(b-a)*Math.max(0,Math.min(1,(zm-15)/4)))*mp/2,st=window.STREET?.on,h=st?1.3:px(10,20),e=st?.32:Math.max(px(14,26)-px(10,20),mp*1.5),to=Math.min(route.len-d0,FAR);
  const J=[];for(const q of route.jams||[]){if(q[1]>showP&&q[0]<d0+FAR&&J.length<12)J.push(q[0]-d0,q[1]-d0)}const jn=J.length/2;while(J.length<12)J.push(0);
  gl.uniform1f(P.from,showP-d0);gl.uniform1f(P.to,to);gl.uniform2fv(P.j,J);gl.uniform4f(P.z,0,0,0,0);gl.uniform3f(P.head,0,1,0);
  const go=(kind,hw,c,jam=0)=>{gl.uniform1f(P.kind,kind);gl.uniform1f(P.h,hw);gl.uniform3fv(P.c,c);gl.uniform1f(P.jn,jam);gl.drawArrays(gl.TRIANGLE_STRIP,0,n)},w=v=>gl.uniform1f(P.w,v);
  if(S.glow){const g=Math.max(h*3,st?0:px(38,64));w(g);go(0,g*.8,paint('rglow','line-color'))}
  w(h+e+mp*2);go(1,h+e,paint('rcase','line-color'));gl.uniform3f(P.c2,.89,.09,.165);go(1,h,paint('rline','line-color'),jn);
  if(turn&&!S.nv&&turn.r===route&&turn.z>showP){const H=h*2.35,L=h*3.1;w(H+e*2+mp*2);gl.uniform4f(P.z,turn.a-d0,turn.z-d0,0,0);gl.uniform3f(P.head,H,L,e);go(2,h+e,paint('tcase','line-color'));gl.uniform3f(P.head,H,L,0);go(2,h,paint('tline','line-color'))}
  gl.disableVertexAttribArray(1);seen=performance.now()}};
function live(){return!bad&&driving&&!!route&&route.len>30&&map.getZoom()>14.2&&!!map.getLayer('ride')}
/* the library's own line starts where this one ends */
let was=false;function check(){ease();if(!ready||bad)return;if(!map.getLayer('ride')&&map.getLayer('thead'))map.addLayer(layer,'b3d');const l=live();if(l!==was){was=l;turnK='';drawRoute()}}
setInterval(()=>{check()},500);
return{side,live,ease,NEAR,get turn(){return turn},set turn(v){turn=v},get info(){return{live:live(),seen,amt,n,bad}}}})();
