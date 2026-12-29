"use strict";
/* The car on the map as a real 3D model with paint, glass, lights and a shadow. Shapes are our own, in cars/<id>.bin and .webp.
   It has its own small canvas inside the marker, so the map can lose or rebuild its layers without touching the car.
   No WebGL, no connection or a model that is missing: the flat drawing stays. */
window.CAR3D=(()=>{
const V=2,Q=devicePixelRatio||1,cv=document.createElement('canvas'),host=me.getElement(),D=Math.PI/180;cv.className='c3';host.append(cv);
document.head.insertAdjacentHTML('beforeend','<style>.me .c3{display:none;position:absolute;left:50%;top:50%;pointer-events:none}.me.d3 .c3{display:block}.me.d3 .car{visibility:hidden}.me.d3.lost .c3{display:none}#cars svg.th{border-radius:0}#cars .th{display:block;width:64px;height:64px;background-image:url(cars/thumbs.webp?v='+V+');background-size:1344px 64px}</style>');
const VS=`attribute vec3 p;attribute vec2 t;attribute vec3 n;attribute float o;attribute vec3 c;attribute float g;uniform mat4 m;uniform mat3 b;uniform vec3 up;uniform float k;varying vec3 P,N,C,M;varying vec2 T;varying float O,G,F;
void main(){M=p/k;vec3 q=b*(p/k)+up;P=q;N=b*n;C=c;O=o;G=g;F=t.x>.99?1.:0.;T=t*(65535./60000.);gl_Position=m*vec4(q,1.);}`;
const FS=`precision highp float;varying vec3 P,N,C,M;varying vec2 T;varying float O,G,F;uniform sampler2D s;uniform vec2 art;uniform mat3 b;uniform vec3 e,tint;uniform vec4 l;uniform float s0,sig,wet;
/* l: night, brake, headlights, time */
/* art.x: this car's lamps, stripes and plate are drawn here, so they stay sharp at any size. art.y: size of a picture point in metres */
float bx(vec2 p,vec2 h,float r){vec2 d=abs(p)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float lamps(vec2 p){float y=abs(p.x)*1.07,z=p.y-.868-(y-.55)*.05;vec2 q=vec2(y-.525-z*.25,z);float a=abs(bx(q,vec2(.115,.046+(y-.52)*.06),.02)),b=abs(bx(vec2(y-.757-z*.10,z-.004),vec2(.095,.060),.022));return min(min(a,b),max(abs(z+.004)+.004,y-.41));}
float wing(vec2 p){float y=abs(p.x),d=9.;for(int i=0;i<3;i++){float k=float(i),L=.125-k*.028,t=y/L;d=min(d,max(abs(p.y+.030-(.075-k*.024)*pow(t,.8)+.022*t*t)-.0075*(1.15-t),(y-L)));}return d;}
vec3 sky(vec3 r,vec3 p){float u=max(r.z,0.);vec3 d=mix(vec3(.92,.95,1.),vec3(.25,.46,.85),pow(u,.5)),n=mix(vec3(.17,.17,.21),vec3(.035,.05,.1),pow(u,.45));vec3 c=mix(d,n,l.x);
 if(r.z<0.)c=mix(c,mix(vec3(.24,.24,.25),vec3(.035,.036,.042),l.x),smoothstep(0.,-.12,r.z));
 /* street lamps slide over the paint while the car moves */
 if(l.x>.5&&r.z>.02){vec2 h=p.xy+r.xy/r.z*8.;float x=mod(h.x+s0,34.)-17.;c+=vec3(1.,.72,.42)*2.6*exp(-x*x*.35-pow(abs(h.y)-5.5,2.)*.16)*smoothstep(.02,.2,r.z);}
 if(wet>.5){/* a dark wet street in the paint: warm lamps low in it, blue clouds above */float az=atan(r.y,r.x);c=c*.5+vec3(1.,.66,.34)*exp(-pow((r.z-.12)*8.,2.))*(.10+.85*pow(.5+.5*sin(az*9.+1.),6.))+vec3(.34,.45,.70)*exp(-pow((r.z-.86)*7.,2.))*.13;if(r.z<0.)c+=vec3(.9,.42,.14)*exp(r.z*7.)*.12;}
 return c;}
void main(){vec3 a,n;float gl,ao,w;
 if(F>.5){a=C;n=normalize(N);gl=mod(G*255.+.5,64.)/63.;w=step(128.,G*255.);ao=O;}
 else{vec2 u=vec2(T.x,T.y/3.);a=texture2D(s,u).rgb;vec3 q=texture2D(s,u+vec2(0.,1./3.)).rgb;gl=q.r;w=q.g;ao=q.b;n=normalize(b*(texture2D(s,u+vec2(0.,2./3.)).rgb*2.-1.));}
 float red0=smoothstep(.10,.60,a.r)*step(a.g,.14)*step(.45,gl)*step(w,.5),glow=0.,core=0.;
 if(art.x>.5){float px=art.y,y=abs(M.y);if(M.x<1.7)w=0.;if(y>.90&&M.z>.78&&M.x>-.1&&M.x<1.1){red0=1.;a=vec3(.68,.015,.035);n=normalize(N);gl=.97;}if(red0>.02){gl=mix(gl,.97,red0);n=normalize(mix(n,normalize(N),.8));float st=smoothstep(-px,px,.0875-abs(y-.1575));if(M.x<-2.2&&M.z<.70)st=0.;a=mix(vec3(.68,.015,.035),vec3(.97,.97,1.),st)*mix(.15,1.,red0);}
  if(M.x<-2.05){float d=lamps(M.yz);core=smoothstep(.0085+px*.7,.0085-px*.7,d);glow=exp(-d*34.)*.75+.05*exp(-d*7.);/* the lamps sit in one dark band */float bd=smoothstep(px,-px,bx(M.yz-vec2(0.,.868+max(y-.55,0.)*.03),vec2(.905,.088),.03));a=mix(a,vec3(.035,.03,.035),bd);red0*=1.-bd;
   vec2 q=M.yz-vec2(0.,.578);float pl=bx(q,vec2(.205,.066),.012);if(pl<.01){a=mix(vec3(.10,.10,.11),vec3(.35),smoothstep(px,-px,abs(pl+.004)-.003));a=mix(a,vec3(1.,.60,.16),smoothstep(px,-px,wing(q)));gl=.4;}}}
 a=pow(a,vec3(2.2));vec3 v=normalize(e-P),r=reflect(-v,n);float nv=max(dot(n,v),0.),f=.04+.96*pow(1.-nv,5.),nt=l.x;
 vec3 S=normalize(mix(vec3(-.45,.5,.8),vec3(-.5,.25,.9),nt));float d=max(dot(n,S),0.);
 vec3 amb=mix(mix(vec3(.3,.29,.28),vec3(.62,.72,.86),n.z*.5+.5),mix(vec3(.10,.10,.12),vec3(.27,.31,.42),n.z*.5+.5),nt);
 vec3 key=mix(vec3(2.1,2.,1.85),vec3(.95,.9,.86),nt);
 if(wet>.5){amb*=.42;key*=vec3(.40,.38,.38);}
 vec3 c=a*(amb*ao+key*d*mix(.4,1.,ao))*mix(1.,.72,gl*gl);
 float dark=smoothstep(.02,.0,dot(a,vec3(.33)))*step(.9,gl)*step(red0,.02);vec3 SK=sky(r,P);if(art.x>.5&&red0>.02)SK=mix(SK,vec3(dot(SK,vec3(.3,.5,.2)))*vec3(1.,.86,.80),.85)*.17;
 c+=SK*((f+wet*.05*gl)*gl+mix(.05,.11,nt)*gl*gl*(art.x>.5?.28:1.)+.12*dark)*ao;
 if(art.x>.5&&red0>.5)c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.18);
 c+=key*pow(max(dot(r,S),0.),20.+260.*gl)*gl*mix(1.6,1.1,nt)*ao;
 if(wet>.5){/* wet glass: near black, clouds and one long street light in it, and drops. Wet paint: a bright rim */if(dark>.3&&gl>.9){float k=P.y*.9+P.x*.35,q=fract(sin(dot(floor(P.xy*34.),vec2(12.9898,78.233)))*43758.5453);c=c*.42+vec3(1.,.72,.42)*(exp(-pow((k+.28)*9.,2.))*.30+exp(-pow((k+.12)*24.,2.))*.16)+vec3(.35,.42,.60)*.10*smoothstep(-1.4,.6,P.x)+vec3(.8,.85,1.)*step(.985,q)*.07*(1.-art.x);}else c+=vec3(1.,.55,.30)*pow(1.-nv,3.)*gl*(art.x>.5?.012:.12)*ao+vec3(.9,.80,.75)*pow(max(dot(r,normalize(vec3(-.55,.28,.62))),0.),46.)*gl*.55;}
 if(art.x>.5&&red0>.5&&nt>.5){/* long soft lights over both shoulders, and the glow of the route ahead on the nose and mirrors */vec2 h=r.xy/max(r.z,.05);c+=vec3(1.,.90,.84)*ao*smoothstep(.05,.35,r.z)*(exp(-pow((abs(h.y)-1.15)*2.6,2.))*.20+exp(-pow((abs(h.y)-2.6)*1.3,2.))*.12)+vec3(1.,.30,.10)*ao*max(r.x,0.)*exp(-pow((r.z-.10)*6.,2.))*.03;}
 if(art.x>.5)c+=(vec3(1.,.045,.02)*glow*(.55+.5*l.y)*(red0>.5?.5:1.)+vec3(4.2,.95,.62)*core*(1.+l.y))*mix(.35,1.,nt);
 float side=P.y>0.?1.:-1.;
 /* what glows is told apart by its color: red tail lamps, amber turn lights, everything else simply shines */
 if(w>.01){float red=step(.35,a.r)*step(a.g,.05)*step(a.b,.05),amb2=step(.6,a.r)*step(.08,a.g)*step(a.g,.3)*step(a.b,.02);
  vec3 y=a*mix(1.1,1.7,nt)+sky(r,P)*f*.3;
  y=mix(y,a*(.55+nt*.9+l.y*2.4)+vec3(.9,.05,.03)*l.y*.5+sky(r,P)*f*.5+wet*vec3(4.,.85,.5),red);
  y=mix(y,a*.5+vec3(1.,.42,.03)*step(.5,sig*side)*2.2*step(.5,fract(l.w*1.4)),amb2);c=mix(c,y,w);}
 c*=tint;c=1.-exp(-c*1.45);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`;
/* shadow on the road, and the red light the tail lamps throw behind the car */
const VG='attribute vec2 p;uniform mat4 m;uniform vec4 q,z;varying vec2 T,X;void main(){vec2 w=mix(q.xy,q.zw,p);X=w;T=mix(z.xy,z.zw,vec2(p.x,1.-p.y));gl_Position=m*vec4(w,.0,1.);}',FG='precision highp float;varying vec2 T,X;uniform sampler2D s;uniform vec4 r;uniform float a;void main(){float d=texture2D(s,vec2(T.x,T.y/3.)).r*a;vec2 h=(X-vec2(r.x-.45,0.))/vec2(.75,r.y*.95);float g=exp(-dot(h,h)*2.2)*r.z*step(X.x,r.x+.6);vec2 b=smoothstep(vec2(0.),vec2(.5),T);gl_FragColor=vec4(vec3(.9,.05,.02)*g*.55,d*(1.-g*.3)*step(0.,b.x)+g*.18);}';
let gl,A,B,quad,list=null,cur=null,want='',ok=true,h=0,on=false,lean=0,lastH=null,lastT=0,run=0,brake=0,lastV=0,vAt=0,sig=0,sigAt=0,key='';const have={},MADE=new Map;let HL=null;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,c]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(t);gl.shaderSource(x,c);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(x));gl.attachShader(p,x)}gl.linkProgram(p);const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;i<n;i++){const q=gl.getActiveUniform(p,i).name;u[q]=gl.getUniformLocation(p,q)}return{p,u,a:n=>gl.getAttribLocation(p,n)}};
function start(){if(gl)return true;gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return ok=false;ready();
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();show2(false)});cv.addEventListener('webglcontextrestored',()=>{MADE.clear();cur=null;ready();want='';pick()});return true}
function ready(){HL=null;A=prog(VS,FS);B=prog(VG,FG);quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW)}
/* one model stays on the graphics chip at a time; the files stay in memory for quick switching */
const file=id=>have[id]||=(async()=>{list||=fetch('cars/index.json?v='+V).then(r=>{if(!r.ok)throw 0;return r.json()});const m=(await list)[id];if(!m)throw 0;const[b,i]=await Promise.all([fetch(`cars/${id}.bin?v=${V}`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}),new Promise((y,n)=>{const i=new Image;i.onload=()=>y(i);i.onerror=n;i.src=`cars/${id}.webp?v=${V}`})]);return{m,b,i}})().catch(e=>{delete have[id];list=null;throw e});
function upload({m,b,i}){for(const o of MADE.values()){gl.deleteBuffer(o.v);gl.deleteBuffer(o.x);gl.deleteTexture(o.t)}MADE.clear();const o={m,v:gl.createBuffer(),x:gl.createBuffer(),t:gl.createTexture()};gl.bindBuffer(gl.ARRAY_BUFFER,o.v);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(b,0,m.n*20),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.x);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(b,m.n*20,m.i),gl.STATIC_DRAW);
 gl.bindTexture(gl.TEXTURE_2D,o.t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,i);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);MADE.set(1,o);return o}
function show2(v){if(on===v)return;on=v;host.classList.toggle('d3',v);key='';if(v)me.setRotationAlignment('viewport');else me.setRotationAlignment('map');paintAlign()}
const old=me.setPitchAlignment.bind(me),oldR=me.setRotation.bind(me),oldG=me.getRotation.bind(me);let asked='map';
const paintAlign=()=>{old(on?'viewport':asked);oldR(on?0:h)};
me.setPitchAlignment=v=>{asked=v;old(on?'viewport':v);return me};me.setRotation=v=>{h=v;if(on){const t=performance.now();draw(t)}else oldR(v);return me};me.getRotation=()=>on?h:oldG();
async function pick(){const id=carNow();if(id===want)return;want=id;if(id==='photo'){show2(false);return}try{const f=await file(id);if(want!==id)return;if(!start()){return}cur=upload(f);cur.id=id;show2(true);key='';draw(performance.now())}catch(e){if(want===id){want='';show2(false);if(ok)setTimeout(pick,2e4)}}}
/* 4x4 matrix: a camera that looks at the car from the same side and height as the map's own camera */
const mul=(a,b)=>{const r=new Float32Array(16);for(let c=0;c<4;c++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)r[c*4+i]+=a[k*4+i]*b[c*4+k];return r};
function cam(yaw,el,pxm,size){const R=34,ce=Math.cos(el),se=Math.sin(el),f=[Math.cos(yaw)*ce,Math.sin(yaw)*ce,-se],r=[Math.sin(yaw),-Math.cos(yaw),0],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],e=f.map(v=>-v*R),d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],k=2*pxm*R/size,n=10,z=70;
 return{e,m:mul(new Float32Array([k,0,0,0,0,k,0,0,0,0,-(z+n)/(z-n),-1,0,0,-2*z*n/(z-n),0]),new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-d(r,e),-d(u,e),d(f,e),1]))}}
const scale=m=>25*Math.pow(4.8/(m.size[0]*2),.62);
/* o: yaw (0 = seen from behind), el, night, nv, brake, sig, size in pixels, pxm */
function paint(o){const c=cur,m=c.m,P=Math.round(o.size*o.q);if(cv.width!==P){cv.width=cv.height=P;cv.style.width=cv.style.height=o.size+'px';cv.style.margin=-o.size/2+'px 0 0 '+-o.size/2+'px'}
 gl.viewport(0,0,P,P);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const K=cam(o.yaw,o.el,o.pxm,o.size);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,c.t);
 for(let i=0;i<6;i++)gl.disableVertexAttribArray(i);
 gl.useProgram(B.p);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindBuffer(gl.ARRAY_BUFFER,quad);let a=B.a('p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.uniformMatrix4fv(B.u.m,false,K.m);const X=m.size[0]+.8,Y=m.size[1]+.8;gl.uniform4f(B.u.q,-X,-Y,X,Y);gl.uniform4f(B.u.z,...m.sh);gl.uniform4f(B.u.r,-m.size[0]+.25,m.size[1],m.fly?0:o.night?.55+o.brake*.6:o.brake*.35,0);gl.uniform1f(B.u.a,m.fly?.5:.82);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(a);
 gl.useProgram(A.p);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.bindBuffer(gl.ARRAY_BUFFER,c.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,c.x);
 for(const[n,s,t,z,f]of[['p',3,gl.SHORT,false,0],['t',2,gl.UNSIGNED_SHORT,true,8],['n',3,gl.BYTE,true,12],['o',1,gl.UNSIGNED_BYTE,true,15],['c',3,gl.UNSIGNED_BYTE,true,16],['g',1,gl.UNSIGNED_BYTE,true,19]]){a=A.a(n);if(a<0)continue;gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,s,t,z,20,f)}
 const cl=Math.cos(o.lean),sl=Math.sin(o.lean);gl.uniformMatrix4fv(A.u.m,false,K.m);gl.uniformMatrix3fv(A.u.b,false,[1,0,0,0,cl,sl,0,-sl,cl]);gl.uniform3f(A.u.up,0,0,m.fly?.12*Math.sin(o.t*1.7):0);gl.uniform1f(A.u.k,m.sc);gl.uniform3fv(A.u.e,K.e);gl.uniform3fv(A.u.tint,o.nv?[.35,1.15,.5]:[1,1,1]);gl.uniform4f(A.u.l,o.night?1:0,o.brake,o.night?1:.35,o.t);gl.uniform1f(A.u.s0,o.run%34);gl.uniform1f(A.u.wet,o.night&&window.GLOW?.on?1:0);gl.uniform1f(A.u.sig,o.sig);gl.uniform2f(A.u.art,m.art||0,.6/(o.pxm*o.q));gl.drawElements(gl.TRIANGLES,m.i,gl.UNSIGNED_SHORT,0)
 /* at night the tail lamps glow */
 if(o.night&&window.GLOW?.on&&!m.fly){HL||=prog('attribute vec2 p;uniform mat4 m;uniform vec4 q;varying vec2 u;void main(){u=vec2((p.x-.5)*q.y*3.6,(p.y-.5)*3.2);gl_Position=m*vec4(-q.x,u.x,q.z+u.y,1.);}','precision highp float;varying vec2 u;uniform vec4 q;uniform float bar;void main(){vec2 d=vec2(abs(u.x)-q.y*(bar>1.5?.53:.66),u.y);float r=length(d*vec2(.8,1.25)),g=exp(-r*r*20.)*.75+exp(-r*3.4)*.42;if(bar>1.5)g=exp(-r*r*14.)*.10+exp(-r*3.2)*.10;else if(bar>.5){vec2 b=vec2(max(abs(u.x)-q.y*.72,0.),u.y);float l=length(b),in2=smoothstep(q.y*.25,q.y*.7,abs(u.x));g=exp(-l*l*300.)*.75+exp(-l*l*24.)*(.12+.22*in2)+exp(-l*3.2)*.12;}float e=smoothstep(1.6,.9,abs(u.y))*smoothstep(q.y*1.8,q.y*1.2,abs(u.x));gl_FragColor=vec4(vec3(1.,.13,.06)*g*q.w*e,0.);}');gl.useProgram(HL.p);for(let i=0;i<6;i++)gl.disableVertexAttribArray(i);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.bindBuffer(gl.ARRAY_BUFFER,quad);const z=HL.a('p');gl.enableVertexAttribArray(z);gl.vertexAttribPointer(z,2,gl.FLOAT,false,0,0);gl.uniformMatrix4fv(HL.u.m,false,K.m);gl.uniform4f(HL.u.q,m.size[0]+.05,m.size[1],m.lamp||.72,1+o.brake*.8);gl.uniform1f(HL.u.bar,m.bar||0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(z)}}
const LEAN={moto:.62,jet:.9,plane:.55,heli:.5,drone:.5,rocket:.5,ufo:.4,carpet:.5,shark:.5};
function draw(t){if(!on||!cur||gl.isContextLost()||!me._map)return;const dt=Math.min(.1,Math.max(.001,(t-lastT)/1000));lastT=t;const q=map.project(me.getLngLat()),W=innerWidth,H=map.getCanvas().clientHeight,f=.5*H/Math.tan(map.getVerticalFieldOfView()*D/2);if(q.x<-150||q.y<-150||q.x>W+150||q.y>H+150)return;
 const c=map.transform.centerPoint||{x:W/2,y:H/2},el=Math.max(.12,Math.min(1.5707,(90-map.getPitch())*D+Math.atan((q.y-c.y)/f))),yaw=(h-map.getBearing())*D+Math.atan((W/2-q.x)/f)*.8;
 const v=driving?vNow():0;run+=v*dt;if(t-vAt>300){const a=(v-lastV)/((t-vAt)/1000);if(t-vAt<2e3)brake=driving&&!RPL&&(a<-.9||v<.4&&spd<.6&&route)?1:0;vAt=t;lastV=v}
 if(t-sigAt>250){sigAt=t;sig=0;if(driving&&route&&!RPL){const s=nextStep(),n=s&&s.at-pn<Math.max(60,spd*7)&&s.at-pn>0?String(s.icon):'';sig=/left|uturn/.test(n)?1:/right/.test(n)?-1:0}}
 let r=0;if(lastH!=null)r=adiff(lastH,h)/dt;lastH=h;const m=cur.m,L=LEAN[cur.id],to=Math.abs(r)>200?0:L?Math.max(-L,Math.min(L,r*D*Math.max(4,v)*.11*(L>.3?1:0))):Math.max(-.035,Math.min(.035,-r*D*Math.max(3,v)*.008));lean+=(to-lean)*Math.min(1,dt*4);
 const night=!DAY_LIGHT()||!!window.GLOW?.on,low=el<1.1,pxm=scale(m)*(low?S.low&&driving&&window.STREET?.on?1.75:1:.8),size=Math.max(110,Math.ceil((m.size[0]*2+2.2)*pxm*1.08)),mv=m.fly||sig?(t/50|0):0,k=[yaw.toFixed(3),el.toFixed(3),lean.toFixed(3),night,S.nv,brake,sig,mv,night&&v>.3?(run*8|0):0,pxm,cur.id].join();if(k===key)return;key=k;
 paint({yaw,el,lean,night,nv:S.nv,brake,sig,run,t:t/1000,size,pxm,q:Math.min(Q,2.5)})}
const oldP=paintCar;paintCar=()=>{oldP();thumbs();pick()};
function thumbs(){const K=Object.keys(CARS);if(!ok)return;for(const b of $('cars').children){const i=K.indexOf(b.dataset.c),s=b.querySelector('svg');if(i<0||!s||!THUMB)continue;const d=document.createElement('i');d.className='th';d.style.backgroundPosition=-i*64+'px 0';s.replaceWith(d)}}
let THUMB=false;{const i=new Image;i.onload=()=>{THUMB=true;thumbs()};i.src='cars/thumbs.webp?v='+V}
pick();addEventListener('online',()=>{want||pick()});
return{get on(){return on},cv,/* fresh picture for the video, right before it is copied */snap(){key='';draw(performance.now());return on?cv:null},async still(id,o){start();cur=upload(await file(id));cur.id=id;paint({yaw:0,el:.4,lean:0,night:false,nv:false,brake:0,sig:0,run:0,t:0,size:128,pxm:20,q:2,...o});return cv.toDataURL()},scale}})();
