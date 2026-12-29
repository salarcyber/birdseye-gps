"use strict";
/* The realistic street view: walls with real-looking brick, stone, siding and glass, pointed roofs on houses, roofs colored by the
   satellite photo, and trees that stand up where that photo shows trees. Walls and trees are drawn, they are not photos of the place.
   The ground is cut in squares of about 240 m. Squares near the car get the photo and the trees, squares further out only buildings.
   Work is done one square at a time. street.js shows its simpler buildings until this is ready, or when the phone can't keep up. */
window.REAL=(()=>{
const MC=maplibregl.MercatorCoordinate,CZ=2**17,PH=1024,PHOTO='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/',wait=(ms=0)=>new Promise(r=>setTimeout(r,ms));
let gl=null,G=null,walls=null,trees=null,leaf=null,mode='',lite=0,dead=false,cells=new Map,idx=null,idxKey=-1,busy=false,fresh=0,lastTick=0,osmV=0,sorted=-1e5;
/* ---------- walls: 4 windows by 4 floors on a 512 picture ---------- */
const ST=[['brick','#9d4f38',50,74,'#e2d6c2'],['stone','#cdb48a',56,76,'#efe3c9'],['stone','#d9cfbb',46,80,'#f3ecdc'],['glass','#3f5a6c',118,112,'#9fb3bf'],['plain','#bdb4a4',104,62,'#d8d1c2'],['brick','#6e3a2c',56,78,'#cbb79c'],
 ['siding','#ece7db',44,66,'#ffffff','#2c3d4f'],['siding','#cdb995',44,66,'#fffdf5','#5a2f28'],['siding','#93a9b8',44,66,'#ffffff','#26333d'],['brick','#a45c43',44,68,'#fbf5e8','#20302a'],['shop','#8b8172'],['shingle','#6d655d'],['gravel','#a39c90']],SHOP=10,SHINGLE=11,GRAVEL=12;
let seed=1;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,shade=(h,f)=>{const n=parseInt(h.slice(1),16);return`rgb(${[n>>16,n>>8&255,n&255].map(v=>Math.max(0,Math.min(255,v*f|0))).join()})`};
function wall([t,b,w,h,trim,sh],n){seed=t.length*977+(w||1);const dim=n==='day'?1:n==='night'?.3:.55,c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d',{willReadFrequently:true}),C=(q,f=1)=>shade(q,f*dim),R=(q,X,Y,W,H)=>{x.fillStyle=q;x.fillRect(X,Y,W,H)};R(C(b),0,0,512,512);
 if(t==='brick')for(let y=0,r=0;y<512;y+=5,r++)for(let X=-(r%2)*7;X<512;X+=14)R(C(b,.8+rnd()*.42),X,y,13,4);
 if(t==='stone')for(let y=0,r=0;y<512;y+=16,r++)for(let X=-(r%2)*20;X<512;X+=40)R(C(b,.93+rnd()*.13),X,y,39.3,15.3);
 if(t==='siding')for(let y=0;y<512;y+=8){R(C(b,1),0,y,512,6);R(C(b,.74),0,y+6,512,2)}
 if(t==='shingle')for(let y=0,r=0;y<512;y+=12,r++)for(let X=-(r%2)*9;X<512;X+=18)R(C(b,.75+rnd()*.45),X,y,17,11);
 if(t==='gravel')for(let i=0;i<5000;i++)R(C(b,.85+rnd()*.3),rnd()*512,rnd()*512,5,5);
 for(let i=0;i<900;i++){x.globalAlpha=.04;R(i%2?'#fff':'#000',rnd()*512,rnd()*512,3+rnd()*22,2+rnd()*4)}x.globalAlpha=1;
 const pane=(X,Y,W,H,p)=>{const lit=n!=='day'&&rnd()<p;let g=x.createLinearGradient(X,Y,X+W*.4,Y+H);const a=.75+rnd()*.5;if(lit){g.addColorStop(0,shade('#ffe2a6',a*.95));g.addColorStop(1,shade('#e79f45',a*.9))}else for(const[s,q]of[[0,'#a9c6da'],[.42,'#5f7f95'],[.5,'#2c3e4b'],[1,'#1d2a33']])g.addColorStop(s,shade(q,a*(n==='day'?1:.28)));R(g,X,Y,W,H);if(rnd()<.45){x.globalAlpha=lit?.25:.55*dim;R('#efe9da',X,Y,W,H*(.15+rnd()*.5));x.globalAlpha=1}};
 if(t==='plain')for(let j=0;j<4;j++){R(C(b,.8),0,j*128,512,3);R(C(b,1.12),0,j*128+3,512,14)}
 if(t==='shop')for(let i=0;i<4;i++){const X=i*128;R(C('#2b2723'),X+6,150,116,362);pane(X+12,190,104,300,.85);R(C(['#7c1f22','#1f4a3a','#22365e','#3a3a3a'][i]),X+4,128,120,50);x.globalAlpha=.5;R(C('#ffffff',n==='night'?2:1),X+30,148,68,9);x.globalAlpha=1;R('#1b1815',X+62,190,4,300)}
 else if(w)for(let i=0;i<4;i++)for(let j=0;j<4;j++){if(sh&&i%2)continue;const X=i*128+(128-w)/2,Y=j*128+(128-h)/2,m=t==='glass'?2:w>90?3:1;
  if(t!=='glass'){R('#0005',X-5,Y-3,w+12,h+12);R(C(trim),X-5,Y-7,w+10,h+12);R(C(trim,.75),X-8,Y+h+4,w+16,5);if(sh){R(C(sh),X-24,Y-5,17,h+8);R(C(sh),X+w+7,Y-5,17,h+8)}}
  pane(X,Y,w,h,sh?.35:.45);R('#0006',X,Y,w,5);for(let q=1;q<=m;q++)R(C(trim),X+w*q/(m+1)-1.5,Y,3,h);if(t!=='glass'&&m===1)R(C(trim),X,Y+h/2-1.5,w,3)}
 return x.getImageData(0,0,512,512).data}
async function paint(k){const o=[];for(const s of ST){o.push(wall(s,k));await wait()}return o}
/* ---------- the open map, sorted into squares ---------- */
const cell=p=>{const c=MC.fromLngLat(p);return[Math.floor(c.x*CZ),Math.floor(c.y*CZ)]},first=g=>{while(Array.isArray(g[0]))g=g[0];return g};
function sort(){const m=new Map,at0=k=>{let v=m.get(k);if(!v)m.set(k,v={b:[],r:[]});return v},seen=new Set;
 for(const f of map.querySourceFeatures('osm',{sourceLayer:'building'})){if(f.properties.hide_3d)continue;const g=f.geometry;for(const q of g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]){const r=q[0],k=r.length+r[0].map(v=>v.toFixed(5)).join();if(r.length<4||seen.has(k))continue;seen.add(k);at0(cell(r[0]).join()).b.push([r,Math.max(3,f.properties.render_height??6),f.properties.render_min_height||0])}}
 const W={motorway:9,trunk:9,primary:8,secondary:7,tertiary:6,minor:4.5,service:3};for(const f of map.querySourceFeatures('osm',{sourceLayer:'transportation'})){const w=W[f.properties.class],g=f.geometry;if(!w||f.properties.brunnel==='tunnel')continue;for(const l of g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[])for(let i=1;i<l.length;i++){const a=cell(l[i-1]),b=cell(l[i]);for(let x=Math.min(a[0],b[0]);x<=Math.max(a[0],b[0]);x++)for(let y=Math.min(a[1],b[1]);y<=Math.max(a[1],b[1]);y++)at0(x+','+y).r.push([l[i-1],l[i],w])}}
 return m}
/* cut a flat shape into triangles */
function ears(P){const I=[...P.keys()],T=[],cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(P.length>90)return T;let g=0;while(I.length>3&&g++<400){let ok=false;for(let i=0;i<I.length;i++){const u=P[I[(i+I.length-1)%I.length]],v=P[I[i]],w=P[I[(i+1)%I.length]];if(cr(u,v,w)<=0||I.some(j=>{const t=P[j];return t!==u&&t!==v&&t!==w&&cr(u,v,t)>=0&&cr(v,w,t)>=0&&cr(w,u,t)>=0}))continue;T.push(u,v,w);I.splice(i,1);ok=true;break}if(!ok)break}if(I.length===3)T.push(...I.map(j=>P[j]));return T}
const inside=(x,y,P)=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if(P[i][1]>y!==P[j][1]>y&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])r=!r;return r};
const SUN=[-.55,.62];
function houses(c){const V=[],F=[],k=c.k,loc=p=>{const q=MC.fromLngLat(p);return[(q.x-c.ox)/k,(q.y-c.oy)/k]},add=(A,p,u,v,l,t)=>A.push(p[0],p[1],p[2],u,v,l,t);c.polys=[];
 for(const[r,h,b]of c.src.b){const P=r.slice(0,-1).map(loc);let a=0,cx=0,cy=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];cx+=p[0];cy+=p[1]});if(a<0)P.reverse();a=Math.abs(a/2);if(a<12)continue;cx/=P.length;cy/=P.length;c.polys.push([P,cx,cy,Math.max(...P.map(p=>Math.hypot(p[0]-cx,p[1]-cy)))]);
  const home=h<=10&&a<420&&!b,q=Math.abs(Math.round(r[0][0]*1e5)+Math.round(r[0][1]*1e5)),H=home?Math.max(5.6,h*.95):h,st=home?[6,7,9,8,6,9][q%6]:h>=9?[0,1,3,2,4,5,3,1][q%8]:[4,1,0,2][q%4],fl=Math.max(1,Math.round((H-b)/3.2)),shop=!home&&h>12&&b<1?4.4:0;
  P.forEach((p,i)=>{const r=P[(i+1)%P.length],dx=r[0]-p[0],dy=r[1]-p[1],len=Math.hypot(dx,dy);if(len<.2)return;const l=.62+.44*Math.max(0,dy/len*SUN[0]-dx/len*SUN[1])+.1*Math.max(0,dx/len),n=len<2.2?0:Math.max(1,Math.round(len/3.3)),o=(i*2%4)/4,u0=n?o:.005,u1=n?o+n/4:.02;
   const quad=(t,z0,z1,v0,v1,L)=>{const A=[p[0],p[1],z0],B=[r[0],r[1],z0],C=[r[0],r[1],z1],D=[p[0],p[1],z1];add(V,A,u0,v0,L*.86,t);add(V,B,u1,v0,L*.86,t);add(V,C,u1,v1,L,t);add(V,A,u0,v0,L*.86,t);add(V,C,u1,v1,L,t);add(V,D,u0,v1,L,t)};
   if(shop)quad(SHOP,0,shop,1,0,l);quad(st,b+shop,H,fl/4,0,l);if(!home)quad(GRAVEL,H,H+(h>9?1:.6),.05,0,l*1.15)});
  if(home){/* a pointed roof along the long side */let ax=1,ay=0,bl=-1;P.forEach((p,i)=>{const r=P[(i+1)%P.length],d=Math.hypot(r[0]-p[0],r[1]-p[1]);if(d>bl){bl=d;ax=(r[0]-p[0])/d;ay=(r[1]-p[1])/d}});const m=(x,y)=>{const t=P.map(p=>p[0]*x+p[1]*y);return[Math.min(...t),Math.max(...t)]};let A=m(ax,ay),B=m(-ay,ax);if(B[1]-B[0]>A[1]-A[0]){[ax,ay]=[-ay,ax];[A,B]=[B,[-A[1],-A[0]]]}
   const w=(B[1]-B[0])/2,mid=(B[0]+B[1])/2,rh=H+Math.min(3.6,w*.62),top=p=>{const t=Math.max(A[0]+w*.55,Math.min(A[1]-w*.55,p[0]*ax+p[1]*ay));return[t*ax-mid*ay,t*ay+mid*ax,rh]},E=.45;
   P.forEach((p,i)=>{const r=P[(i+1)%P.length],dx=r[0]-p[0],dy=r[1]-p[1],len=Math.hypot(dx,dy)||1,nx=dy/len,ny=-dx/len,l=(.72+.36*Math.max(0,nx*SUN[0]+ny*SUN[1]))*1.12,a=[p[0]+nx*E,p[1]+ny*E,H-.2],b=[r[0]+nx*E,r[1]+ny*E,H-.2],s=top(p),t=top(r);for(const[v,U,W]of[[a,0,1],[b,len/8,1],[t,len/8,0],[a,0,1],[t,len/8,0],[s,0,0]])add(F,v,U,W*.8,l,SHINGLE)})}
  else for(const t of ears(P))add(F,[t[0],t[1],h>9?H+.5:H+.05],t[0]/12,t[1]/12,1.05,GRAVEL)}
 c.V=new Float32Array(V);c.F=new Float32Array(F)}
/* ---------- the photo of one square, and the trees in it ---------- */
async function photo(c){const v=document.createElement('canvas');v.width=v.height=PH;const x=v.getContext('2d',{willReadFrequently:true});let ok=0;await Promise.all([...Array(16).keys()].map(async i=>{try{const r=await fetch(PHOTO+(c.y*4+(i>>2))+'/'+(c.x*4+i%4));if(!r.ok)return;const b=await createImageBitmap(await r.blob());x.drawImage(b,i%4*256,(i>>2)*256);b.close?.();ok++}catch{}}));
 if(ok<16)return null;return v}
function grow(c,v){const D=v.getContext('2d').getImageData(0,0,PH,PH).data,size=c.size,mpp=size/PH,n=Math.round(5/mpp),T=[],Q=[],spot=new Set;seed=(c.x*31+c.y*17)%99991+7;
 const loc=p=>{const q=MC.fromLngLat(p);return[(q.x-c.ox)/c.k,(q.y-c.oy)/c.k]},R=c.src.r.map(([a,b,w])=>[loc(a),loc(b),w]),line=[];if(route)for(let d=Math.max(0,pn-80);d<Math.min(route.len,pn+900);d+=6){const q=loc(at(d).q);if(Math.abs(q[0]-size/2)<size&&Math.abs(q[1]-size/2)<size)line.push(q)}
 const near=(X,Y,r)=>{const[a,b]=r,dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((X-a[0])*dx+(Y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(X-a[0]-dx*t,Y-a[1]-dy*t)};let grey=0,all=0;
 for(let y=0;y+n<=PH;y+=n)for(let x=0;x+n<=PH;x+=n){let r=0,g=0,b=0,m=0,s=0,s2=0;for(let j=0;j<n;j+=2)for(let i=0;i<n;i+=2){const q=((y+j)*PH+x+i)*4,A=D[q],B=D[q+1],C=D[q+2],l=(A+B+C)/3;r+=A;g+=B;b+=C;s+=l;s2+=l*l;m++}r/=m;g/=m;b/=m;s/=m;all++;if(Math.abs(r-g)<1.5&&Math.abs(g-b)<1.5)grey++;
  if(!(g>r*1.03&&g>b*1.1&&s<92&&s>14&&s2/m-s*s>42))continue;let X=(x+n*(.2+rnd()*.6))*mpp,Y=(y+n*(.2+rnd()*.6))*mpp,w=null,e0=0;const N=R.filter(q=>Math.min(q[0][0],q[1][0])-18<X&&Math.max(q[0][0],q[1][0])+18>X&&Math.min(q[0][1],q[1][1])-18<Y&&Math.max(q[0][1],q[1][1])+18>Y);
  for(const q of N){const e=near(X,Y,q)-q[2]-2;if(e<e0){e0=e;w=q}}
  /* a crown over the edge of the road: its trunk stands at the curb */
  if(w){const[a,b]=w,dx=b[0]-a[0],dy=b[1]-a[1],t=((X-a[0])*dx+(Y-a[1])*dy)/(dx*dx+dy*dy||1),fx=a[0]+dx*t,fy=a[1]+dy*t,e=Math.hypot(X-fx,Y-fy);if(e<w[2]*.35)continue;X=fx+(X-fx)/e*(w[2]+2.6);Y=fy+(Y-fy)/e*(w[2]+2.6);if(N.some(q=>near(X,Y,q)<q[2]+1.2))continue}
  const sk=(X/5.5|0)+','+(Y/5.5|0);if(spot.has(sk)||c.polys.some(o=>Math.hypot(o[1]-X,o[2]-Y)<o[3]&&inside(X,Y,o[0])))continue;spot.add(sk);let dl=99;for(const q of line)dl=Math.min(dl,Math.hypot(q[0]-X,q[1]-Y));if(dl<8)continue;
  const pine=s<44&&rnd()<.18,ht=(6.5+rnd()*5)*(dl<16?.8:1)*(pine?1.2:1),wd=ht*(pine?.62:.82+rnd()*.25),v=pine?4+(rnd()*2|0):rnd()*4|0,L=(r+g+b)/3||1,f=.8+rnd()*.24;T.push(X,Y,wd,ht,v,(r/L*.45+.46)*f,(g/L*.45+.54)*f,(b/L*.45+.36)*f)}
 c.nophoto=grey>all*.85;c.T=new Float32Array(c.nophoto?[]:T)}
/* ---------- drawing ---------- */
const VS='#version 300 es\nprecision highp float;uniform mat4 m;uniform vec4 c;uniform vec3 e;',FS='#version 300 es\nprecision highp float;precision highp sampler2DArray;uniform vec4 c;uniform vec3 e,tint,haze;out vec4 o;vec3 fog(vec3 q,float d){return mix(q,haze,clamp((d-140.)/900.,0.,.6));}'+
 /* nothing stands between you and your car */
 'bool block(vec3 p){vec2 f=c.xy-e.xy;float L=length(f);f/=L;vec2 q=p.xy-e.xy;float a=dot(q,f);return a<L-4.&&a>-20.&&abs(q.x*f.y-q.y*f.x)<9.;}vec3 look(vec3 q){return c.w>.5?vec3(.16,1.,.42)*dot(q,vec3(.3,.59,.11)):q;}';
const layer={id:'real',type:'custom',renderingMode:'3d',onAdd(m,g){gl=g;G=null;if(!(g instanceof WebGL2RenderingContext)){dead=true;return}
 const sh=(t,s)=>{const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);return h},pg=(v,f)=>{const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,VS+v));g.attachShader(p,sh(g.FRAGMENT_SHADER,FS+f));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS)){console.warn('Realistic view off: '+g.getProgramInfoLog(p));dead=true}const u={};for(const n of['m','c','e','tint','haze','r','w','p','has','size'])u[n]=g.getUniformLocation(p,n);return{p,u}};
 G={wall:pg('layout(location=0) in vec3 a;layout(location=1) in vec4 b;out vec3 u;out float l;out vec3 q;void main(){gl_Position=m*vec4(a,1.);u=b.xyw;l=b.z;q=a;}','in vec3 u;in float l;in vec3 q;uniform sampler2DArray w;uniform sampler2D p;uniform float has,size;void main(){if(block(q))discard;vec3 k=texture(w,vec3(u.xy,floor(u.z+.5))).rgb;/* a little drawn roof over the photo, or a flat roof would look like the ground around it */if(has>.5)k=mix(texture(p,q.xy/size).rgb*tint,k*1.1,u.z>11.5?.45:.22);k=k*l*vec3(1.04,1.01,.96);o=vec4(fog(look(k),distance(q.xy,c.xy)),1.);}'),
  tree:pg('uniform vec2 r;layout(location=0) in vec2 v;layout(location=1) in vec4 a;layout(location=2) in vec4 b;out vec2 u;out vec3 k;out vec3 q;out float n;void main(){vec3 p=vec3(a.xy+r*v.x*a.z*.5,v.y*a.w);n=distance(vec3(a.xy,a.w*.6),e);gl_Position=m*vec4(p,1.);float i=floor(b.x+.5);u=vec2((mod(i,3.)+.015+(v.x+1.)*.485)/3.,(floor(i/3.)+.01+(1.-v.y)*.98)/2.);k=b.yzw;q=vec3(a.xy,0.);}','in vec2 u;in vec3 k;in vec3 q;in float n;uniform sampler2D p;void main(){if(n<26.||block(q))discard;vec4 t=texture(p,u);if(t.a<.42)discard;o=vec4(fog(look(t.rgb/t.a*k*tint),distance(q.xy,c.xy)),1.);}'),
  dark:pg('layout(location=0) in vec2 v;layout(location=1) in vec4 a;out vec2 u;void main(){gl_Position=m*vec4(a.xy+vec2(1.,-1.)+v*a.z*.55,.05,1.);u=v;}','in vec2 u;void main(){o=vec4(0.,0.,0.,.45*smoothstep(1.,.25,length(u)));}')};
 const vb=a=>{const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(a),g.STATIC_DRAW);return b};G.card=vb([-1,0,1,0,1,1,-1,0,1,1,-1,1]);G.blot=vb([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]);G.af=g.getExtension('EXT_texture_filter_anisotropic');for(const c of cells.values())c.g=null;walls&&(walls.up=false)},
 onRemove(){G=null},
 render(g,x){if(!shown()||!G)return;const M=x.defaultProjectionData.mainMatrix,smooth=(t,rep)=>{g.generateMipmap(t);g.texParameteri(t,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(t,g.TEXTURE_MAG_FILTER,g.LINEAR);for(const q of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(t,q,rep?g.REPEAT:g.CLAMP_TO_EDGE);if(G.af)g.texParameterf(t,G.af.TEXTURE_MAX_ANISOTROPY_EXT,4)};
  g.activeTexture(g.TEXTURE0);g.bindVertexArray(null);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  if(!walls.up){walls.up=true;g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);if(G.w)g.deleteTexture(G.w);G.w=g.createTexture();g.bindTexture(g.TEXTURE_2D_ARRAY,G.w);g.texStorage3D(g.TEXTURE_2D_ARRAY,10,g.RGBA8,512,512,ST.length);walls.d.forEach((d,i)=>g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,i,512,512,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(d.buffer)));smooth(g.TEXTURE_2D_ARRAY,true);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)}
  const pic=i=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,i);smooth(g.TEXTURE_2D);return t};G.leaf??=pic(leaf);
  const buf=(a,f)=>{const v=g.createVertexArray(),b=g.createBuffer();g.bindVertexArray(v);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,a,g.STATIC_DRAW);f();g.bindVertexArray(null);return[v,b]},P=(i,n,s,o,d)=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,s,o);d&&g.vertexAttribDivisor(i,d)};
  const up=c=>{const q=c.g={};for(const k of['V','F'])if(c[k].length)q[k]=buf(c[k],()=>{P(0,3,28,0);P(1,4,28,12)});};
  const plant=c=>{const q=c.g;q.done=true;if(c.pic&&!c.nophoto)q.pic=pic(c.pic);if(c.T.length){const b=c.T;q.T=buf(b,()=>{P(1,4,32,0,1);P(2,4,32,16,1);g.bindBuffer(g.ARRAY_BUFFER,G.card);P(0,2,0,0)});q.S=buf(b,()=>{P(1,4,32,0,1);g.bindBuffer(g.ARRAY_BUFFER,G.blot);P(0,2,0,0)})}};
  const car=MC.fromLngLat(show),mid=MC.fromLngLat(map.getCenter()),pt=map.getPitch()*Math.PI/180,br=map.getBearing()*Math.PI/180,u0=car.meterInMercatorCoordinateUnits(),D=innerHeight/2/Math.tan(map.getVerticalFieldOfView()*Math.PI/360)/(512*2**map.getZoom()*u0),fx=Math.sin(br),fy=-Math.cos(br),ex=mid.x-fx*D*Math.sin(pt)*u0,ey=mid.y-fy*D*Math.sin(pt)*u0,ez=D*Math.cos(pt),far=lite?520:1000,nv=mode==='nv',night=mode==='night',list=[];
  for(const c of cells.values()){if(!c.V)continue;const X=(c.ox-ex)/u0+c.size/2,Y=(c.oy-ey)/u0+c.size/2,a=X*fx+Y*fy;if(a<-c.size*.75||Math.hypot(X,Y)>far+c.size||Math.abs(X*fy-Y*fx)>a*.75+c.size*1.1)continue;if(!c.g)up(c);if(c.T&&!c.g.done)plant(c);const m=c.m||=new Float32Array(16),k=c.k;for(let i=0;i<4;i++){m[i]=M[i]*k;m[4+i]=M[4+i]*k;m[8+i]=M[8+i]*k;m[12+i]=M[i]*c.ox+M[4+i]*c.oy+M[12+i]}list.push([c,a])}
  list.sort((a,b)=>a[1]-b[1]);
  const use=(p,t)=>{g.useProgram(p.p);g.uniform3fv(p.u.tint,t);g.uniform3fv(p.u.haze,nv?[.02,.09,.05]:night?[.08,.11,.18]:[.86,.91,.95])},put=(p,c)=>{const k=c.k;g.uniformMatrix4fv(p.u.m,false,c.m);g.uniform4f(p.u.c,(car.x-c.ox)/k,(car.y-c.oy)/k,0,nv?1:0);g.uniform3f(p.u.e,(ex-c.ox)/k,(ey-c.oy)/k,ez)},tr=lite?230:420,T=list.filter(([c,a])=>c.g.T&&a<tr+D);
  g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.disable(g.CULL_FACE);g.disable(g.STENCIL_TEST);g.depthMask(false);
  use(G.dark,[1,1,1]);for(const[c]of T){put(G.dark,c);g.bindVertexArray(c.g.S[0]);g.drawArraysInstanced(g.TRIANGLES,0,6,c.T.length/8)}
  g.disable(g.BLEND);g.depthMask(true);g.enable(g.CULL_FACE);g.cullFace(g.BACK);g.frontFace(g.CCW);const w=G.wall;use(w,night?[.3,.33,.42]:nv?[.55,.55,.55]:[1,1,1]);g.uniform1i(w.u.w,0);g.uniform1i(w.u.p,1);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,G.leaf);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D_ARRAY,G.w);
  for(const[c]of list){put(w,c);const q=c.g;if(q.V){g.uniform1f(w.u.has,0);g.bindVertexArray(q.V[0]);g.drawArrays(g.TRIANGLES,0,c.V.length/7)}if(q.F){const h=q.pic&&!S.plain;g.uniform1f(w.u.has,h?1:0);g.uniform1f(w.u.size,c.size);if(h){g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,q.pic);g.activeTexture(g.TEXTURE0)}g.disable(g.CULL_FACE);g.bindVertexArray(q.F[0]);g.drawArrays(g.TRIANGLES,0,c.F.length/7);g.enable(g.CULL_FACE)}}
  g.disable(g.CULL_FACE);use(G.tree,night?[.3,.36,.4]:nv?[.7,.7,.7]:[1,1,1]);g.uniform1i(G.tree.u.p,0);g.uniform2f(G.tree.u.r,Math.cos(br),Math.sin(br));g.bindTexture(g.TEXTURE_2D,G.leaf);for(const[c]of T){put(G.tree,c);g.bindVertexArray(c.g.T[0]);g.drawArraysInstanced(g.TRIANGLES,0,6,c.T.length/8)}
  g.bindVertexArray(null);g.bindTexture(g.TEXTURE_2D,null);g.bindTexture(g.TEXTURE_2D_ARRAY,null)}};
const drop=c=>{if(c.g&&G&&gl){for(const k of['V','F','T','S'])if(c.g[k]){gl.deleteVertexArray(c.g[k][0]);gl.deleteBuffer(c.g[k][1])}if(c.g.pic)gl.deleteTexture(c.g.pic)}c.g=null};
const want=()=>S.real!==false&&!dead&&lite<2,shown=()=>want()&&window.STREET?.on&&walls&&leaf&&fresh>0;
/* one piece of work at a time, nearest first */
async function work(h){if(busy||!want())return;busy=true;try{
 const md=S.nv?'nv':typeof DAY_LIGHT==='function'&&!DAY_LIGHT()?'night':'day';if(!leaf){const b=await fetch('trees.webp');if(!b.ok)throw Error('No tree picture');leaf=await createImageBitmap(await b.blob())}if(md!==mode){const d=await paint(md);mode=md;walls={d,up:false}}
 if(osmV!==idxKey&&performance.now()-sorted>(idx?.size?2500:300)){const v=osmV,m=sort();sorted=performance.now();
  /* map tiles come and go, and the ones further out hold less: keep the fullest answer for every square */
  if(m.size)idxKey=v;idx??=new Map;for(const[k,s]of m){const o=idx.get(k);if(!o||s.b.length>o.b.length||s.b.length===o.b.length&&s.r.length>o.r.length)idx.set(k,s)}if(idx.size>1500){const[x,y]=cell(show);for(const k of idx.keys()){const[a,b]=k.split(',');if(Math.abs(a-x)>12||Math.abs(b-y)>12)idx.delete(k)}}await wait()}if(!idx?.size)return;
 const f=move(show,h,130),[mx,my]=cell(f),R=lite?2:4,L=[];for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++)L.push([mx+x,my+y,Math.hypot(x,y)]);L.sort((a,b)=>a[2]-b[2]);
 for(const[k,c]of cells)if(Math.max(Math.abs(c.x-mx),Math.abs(c.y-my))>R+2){drop(c);cells.delete(k)}else if(c.T&&Math.max(Math.abs(c.x-mx),Math.abs(c.y-my))>3){if(c.g){const o=c.g;c.g=null;drop({g:o})}c.T=c.pic=null}
 let t0=performance.now();for(const[x,y,d]of L){const k=x+','+y,s=idx.get(k);let c=cells.get(k),old=null;if(c&&s&&(s.b.length!==c.src.b.length||s.r.length!==c.src.r.length)){old=c;c=null}
  if(!c){c={x,y,ox:x/CZ,oy:y/CZ,src:s||{b:[],r:[]}};c.k=new MC(c.ox,c.oy).meterInMercatorCoordinateUnits();c.size=1/CZ/c.k;houses(c);if(old){c.T=old.T;c.pic=old.pic;c.nophoto=old.nophoto;c.redo=!!old.T;drop(old)}cells.set(k,c);if(performance.now()-t0>10){await wait();t0=performance.now()}}}
 fresh++;map.triggerRepaint();
 for(const[x,y,d]of L){if(d>(lite?1.2:2))break;const c=cells.get(x+','+y);if(!c||c.T&&!c.redo||c.miss>Date.now()-20000)continue;const p=await photo(c);if(!p){c.miss=Date.now();continue}c.redo=false;grow(c,p);if(c.g){const o=c.g;c.g=null;drop({g:o})}const s=document.createElement('canvas');s.width=s.height=512;s.getContext('2d').drawImage(p,0,0,512,512);p.width=0;c.pic=s;map.triggerRepaint();break}
}catch(e){console.warn(e)}finally{busy=false}}
map.on('sourcedata',e=>{if(e.sourceId==='osm'&&e.tile)osmV++});
/* called while street view is on. true: this view is showing, the simple buildings can go */
function tick(h){const t=performance.now();if(t-lastTick>250){lastTick=t;if(want()&&!map.getLayer('real')&&map.getLayer('stRay'))map.addLayer(layer,'stRay');work(h)}return!!shown()}
/* the phone can't keep up: first fewer trees, then the simple view */
const slower=()=>{lite++;if(lite>=2){for(const c of cells.values())drop(c);cells.clear()}};
return{tick,slower,get on(){return!!shown()},get info(){return{mode,lite,dead,cells:cells.size,full:[...cells.values()].filter(c=>c.T).length,trees:[...cells.values()].reduce((n,c)=>n+(c.T?.length||0)/8,0),busy}}}})();
