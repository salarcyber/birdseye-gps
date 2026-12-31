"use strict";
/* Street view: while driving, the camera comes down behind the car and the buildings stand up beside the road, on the satellite map
   and on the normal map. Shapes and heights come from the open map; walls and windows are drawn here, so they are not photos of the
   real fronts. The cube button turns it off. Looking straight down (the tilt button) turns it off too, and so does a phone held sideways: there is too little room between the sign and the bottom bar. */
window.STREET=(()=>{
if(S.street===undefined)S.street=true;
const FOV=50,OLD=map.getVerticalFieldOfView(),H=['coalesce',['get','render_height'],6],HI=['max',5,H],R0=Math.PI/180,mixN=(a,b,k)=>a+(b-a)*Math.min(1,k);
/* ---------- walls ---------- */
const LOOK={
 day:{w:['#e3cda3','#cbb07c','#2c3f50','#8fb0c8'],r:['#b0573d','#e2cdb2','#27323c','#7d97ab'],g:['#6f9db8','#c2d8e4','#2f5570','#a9cbe0'],c:['#d8cdb8','#b9ab90','#24313c','#86a2b5'],h:['#e6d3b1','#fff6e4','#2f4658','#9cc3dc'],roof:['#c9b796','#9a6a55','#8fa6b3','#b5aa96','#a1735a'],lit:0,sky:['#5da2e0','#e6eff6','#dfe9f1']},
 night:{w:['#3b3833','#2d2a26','#141a22','#26313d'],r:['#3a2622','#2b211d','#12171d','#232d37'],g:['#22303b','#33434f','#101a24','#2b4152'],c:['#34353a','#282a2e','#12171d','#27323d'],h:['#33343a','#27282d','#14191f','#29323b'],roof:['#2a2824','#241f1c','#232a30','#26272a','#25221f'],lit:.42,sky:['#070b16','#1c2740','#141b2a']},
 nv:{w:['#0f3a20','#0b2c18','#03140a','#1c5c34'],r:['#0c3119','#0a2614','#03140a','#1a5530'],g:['#0e3b2a','#14523a','#04180f','#1f6a4a'],c:['#113f24','#0c2f1a','#03140a','#1c5c34'],h:['#0e361d','#0b2915','#03140a','#1a5530'],roof:['#0b2a17','#092312','#0b2d20','#0c2c19','#0a2614'],lit:.12,sky:['#010603','#0a2a16','#06180d']}};
const SIZE={w:[30,40],r:[26,40],g:[56,50],c:[50,36],h:[20,30]},KEY=['w','r','g','c'];
function wall(k,l){const[base,edge,win,shine]=l[k],[w,h]=SIZE[k],c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');let n=7;const rnd=()=>(n=n*16807%2147483647)/2147483647;
 x.fillStyle=base;x.fillRect(0,0,256,256);for(let i=0;i<700;i++){x.fillStyle=i%2?'#ffffff12':'#00000014';x.fillRect(rnd()*256,rnd()*256,6,3)}
 for(let j=0;j<4;j++){x.fillStyle=edge;x.fillRect(0,j*64,256,k==='h'?2:5)}
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){if(k==='h'&&(i+j)%2)continue;const X=i*64+(64-w)/2,Y=j*64+(64-h)/2+3,g=x.createLinearGradient(X,Y,X+w,Y+h),on=rnd()<l.lit;g.addColorStop(0,on?'#ffdf9a':shine);g.addColorStop(.5,on?'#f2b95e':win);g.addColorStop(1,on?'#e0a24a':win);x.fillStyle='#0004';x.fillRect(X-3,Y-3,w+6,h+6);x.fillStyle=g;x.fillRect(X,Y,w,h);x.fillStyle=edge;x.fillRect(X+w/2-1.5,Y,3,h)}
 return x.getImageData(0,0,256,256)}
const PICK=['%',['round',['*',H,3]],4],TALL=['>=',H,9];
let world=false,shows=false;/* the drawn world also stands there when you are parked, pulling out or arriving: same camera as always, only the plain boxes go */
const bare=()=>{if(world&&shows)map.getLayer('b3d')&&map.setLayoutProperty('b3d','visibility','none')};
function stage(){const v=S.street&&!on&&!S.flat&&ready&&map.isStyleLoaded()!==undefined&&map.getZoom()>15.6;if(v)build();const r=v&&(world=true,!!window.REAL?.tick(map.getBearing()));if(v!==world||r!==shows){world=v;shows=r;map.setLayoutProperty('b3d','visibility',S.b3d&&!on&&!r?'visible':'none');if(on)hold();map.triggerRepaint()}world=v}
setInterval(stage,400);
let still='',worn='',built=false,on=false,alt=38,back=40,city=0,cityAt=null,slow=0,fps=0,tick=0,seat=0,seatAt=0;const hold=()=>{for(const l of[...NAMES,'b3d'])map.getLayer(l)&&map.getLayoutProperty(l,'visibility')!=='none'&&map.setLayoutProperty(l,'visibility','none')};
/* cars are drawn from above. Lying on the road they would be a thin line from down here, so they stand up a little */
const stand=()=>{const n=carNow();me.setPitchAlignment(on||n==='arrow'?'viewport':'map')},oldPaint=paintCar;paintCar=()=>{oldPaint();stand()};
const oldFocus=focusMap,oldApply=applyMap;focusMap=()=>{oldFocus();if(on)hold();else bare()};applyMap=()=>{oldApply();if(on)hold();else bare();$('b3d').classList.toggle('on',driving?S.street:S.b3d)};
function build(){if(built)return;built=true;const before=map.getStyle().layers.find(l=>l.source==='haz'||/^(houseG|copGlow)$/.test(l.id))?.id,b={type:'fill-extrusion',source:'osm','source-layer':'building',minzoom:14,filter:['!=',['get','hide_3d'],true],layout:{visibility:'none'}};
 dressUp();const lay=(id,paint)=>map.addLayer({...b,id,paint},before);
 lay('stWall',{'fill-extrusion-pattern':['case',TALL,['match',PICK,0,'st-w',1,'st-r',2,'st-g','st-c'],'st-h'],'fill-extrusion-height':HI,'fill-extrusion-base':['coalesce',['get','render_min_height'],0]});
 lay('stRoof',{'fill-extrusion-color':'#999','fill-extrusion-height':['+',HI,.7],'fill-extrusion-base':HI});/* shows nothing: it keeps the open map loading while the realistic view (real.js) draws the buildings */map.addLayer({id:'stKeep',type:'fill',source:'osm','source-layer':'building',filter:['==',['get','render_height'],-1],paint:{'fill-opacity':0}},before);worn='';dressUp();map.addLayer(XRAY,before)}
/* buildings are always solid. Where one stands in front of the route, the hidden piece of the line shows through it, softly */
const XRAY={id:'stRay',type:'custom',renderingMode:'3d',onAdd(m,gl){const sh=(t,c)=>{const h=gl.createShader(t);gl.shaderSource(h,c);gl.compileShader(h);return h},p=this.p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec3 a;uniform mat4 m;void main(){gl_Position=m*vec4(a,1.);}'));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,'precision mediump float;uniform vec4 c;void main(){gl_FragColor=c;}'));gl.linkProgram(p);this.b=gl.createBuffer();this.key=''},
 render(gl,x){if(!on||!route||!driving)return;/* while the car moves every picture is drawn: the map skipped one now and then, which showed as a tiny stutter */if(vNow()>.3)map.triggerRepaint();const up=p=>window.REAL?.up?.(p)||0,key=route.len+'|'+(pn/8|0)+'|'+(window.REAL?.on?REAL.heights?.p:'');if(key!==this.key){this.key=key;const O=this.o=maplibregl.MercatorCoordinate.fromLngLat(show),k=O.meterInMercatorCoordinateUnits(),end=Math.min(route.len,pn+260),v=[];for(let d=pn;d<end;d+=4){const q=glide(d),c=maplibregl.MercatorCoordinate.fromLngLat(q.q),h=q.h*R0,w=1.3;const X=(c.x-O.x)/k,Y=(c.y-O.y)/k;const z=up(d);v.push(X-Math.cos(h)*w,Y-Math.sin(h)*w,z+(z>0?1:0),X+Math.cos(h)*w,Y+Math.sin(h)*w,z+(z>0?1:0))}this.n=v.length/3;this.k=k;gl.bindBuffer(gl.ARRAY_BUFFER,this.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);const e=document.createElement('canvas').getContext('2d');e.fillStyle=getComputedStyle(document.body).getPropertyValue('--route').trim()||'#2f7bff';e.fillRect(0,0,1,1);this.c=[...e.getImageData(0,0,1,1).data].map(z=>z/255)}
  const M=x.defaultProjectionData.mainMatrix,k=this.k,O=this.o,m=new Float32Array(16);for(let i=0;i<4;i++){m[i]=M[i]*k;m[4+i]=M[4+i]*k;m[8+i]=M[8+i]*k;m[12+i]=M[i]*O.x+M[4+i]*O.y+M[12+i]-M[8+i]*k*(window.REAL?.el||0)}
  gl.useProgram(this.p);gl.uniformMatrix4fv(gl.getUniformLocation(this.p,'m'),false,m);const c=this.c,a=.34;gl.uniform4f(gl.getUniformLocation(this.p,'c'),c[0]*a,c[1]*a,c[2]*a,a);gl.bindBuffer(gl.ARRAY_BUFFER,this.b);const l=gl.getAttribLocation(this.p,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0);
  gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.GREATER);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLE_STRIP,0,this.n);gl.depthFunc(gl.LEQUAL)}};
/* colors follow day, night and night vision */
function dressUp(){const k=S.nv?'nv':(S.real===false?!DAY_LIGHT():DARK())?'night':'day';if(k===worn)return;const l=LOOK[k];worn=k;
 for(const w of['w','r','g','c','h']){const i=wall(w,l);map.hasImage('st-'+w)?map.updateImage('st-'+w,i):map.addImage('st-'+w,i,{pixelRatio:4})}
 if(map.getLayer('stRoof'))map.setPaintProperty('stRoof','fill-extrusion-color',['case',TALL,['match',PICK,0,l.roof[0],1,l.roof[1],2,l.roof[2],l.roof[3]],l.roof[4]]);
 if(on){sky();night()}}
const sky=()=>{const c=LOOK[worn].sky;map.setSky({'sky-color':c[0],'horizon-color':c[1],'fog-color':c[2],'sky-horizon-blend':.7,'horizon-fog-blend':.4,'fog-ground-blend':.75,'atmosphere-blend':0})};
/* flat street names pile up into a smear this low. The street you are on and the next one have their own signs */
const NAMES=['streets','num','poi','places'];
let veil=false,veilAt=0;const bareGround=v=>{if(v===veil)return;veil=v;for(const l of['sat','satx'])map.getLayer(l)&&map.setLayoutProperty(l,'visibility',v||S.plain?'none':'visible')};
let real=false;const plainWalls=()=>{for(const l of['stWall','stRoof'])map.getLayer(l)&&map.setLayoutProperty(l,'visibility',on&&!real?'visible':'none')};
/* keeps the picture moving: when the phone falls behind, the map is drawn a little coarser, then with less in it. If that doesn't help
   (a phone saving its battery shows 30 pictures a second whatever we do), the sharp picture comes back */
/* each step: how sharp, and how much light and mirror (glow.js). Settings can fix the step */
const STEPS=[[2,0],[2,1],[1.6,1],[1.6,2],[1.3,2]],FIXED={high:0,mid:2,low:4},ratio=()=>Math.min(devicePixelRatio,STEPS[level][0]),same=()=>ratio()+'|'+(window.GLOW?.on?STEPS[level][1]:0),put=()=>{map.setPixelRatio(ratio());if(window.GLOW)GLOW.q=STEPS[level][1]};
let level=FIXED[S.gfx]??Math.min(4,load('step',0)),was=0,capped=false,wait=60;const gfx=()=>{level=FIXED[S.gfx]??0;capped=false;was=slow=0;wait=60;if(!(S.gfx in FIXED))save('step',0);if(on)put()};
function keep(dt){if(S.gfx in FIXED)return;if(wait>0){wait--;fps=0;return}fps=mixN(fps||dt,dt,.03);if(++slow<100)return;const f=fps;if(was){const helped=f<was*.92;if(!helped&&was<.045){capped=true;level--;save('step',level);put();wait=60}was=0;slow=0;return}
 if(f<=(capped?.045:.024)){slow=60;return}slow=0;const r=same();while(level<4&&same()===r)level++;if(same()!==r){was=f;save('step',level);put();wait=30}else if(f>.045){window.REAL?.slower();wait=60}}
function turnOn(v){if(on===v)return;on=v;if(v)world=shows=false;if(v)build();real=false;bareGround(false);plainWalls();night();
 if(v)hold();else{labK='';oldFocus();map.setLayoutProperty('b3d','visibility',S.b3d?'visible':'none');stage()}
 map.setVerticalFieldOfView(v?FOV:OLD);map.setMaxPitch(v?85:75);/* behind the car, fingers don't move the map itself: see index.html */for(const k of['dragPan','touchZoomRotate','touchPitch','dragRotate','scrollZoom','doubleClickZoom'])map[k]?.[v?'disable':'enable']();document.body.classList.toggle('street',v);stand();wait=60;slow=was=0;if(v)put();else map.setPixelRatio(devicePixelRatio);if(v){sky();alt=spot().up[3];away=0;tick=performance.now()}else{map.setSky({'sky-color':'#05060a','horizon-color':'#05060a','fog-color':'#05060a','sky-horizon-blend':0,'horizon-fog-blend':0,'fog-ground-blend':1,'atmosphere-blend':0});camZ=Math.min(18,camZ)}}
/* are there tall buildings around? Looked at again every 150 m */
function around(){if(cityAt&&dist(cityAt,show)<150)return;const r=window.REAL?.tall(show);if(r!=null){cityAt=show.slice();city=r?1:0;return}const f=map.querySourceFeatures('osm',{sourceLayer:'building',filter:['>=',['coalesce',['get','render_height'],0],12]});if(!f.length&&!map.areTilesLoaded())return;cityAt=show.slice();let n=0;for(const x of f.slice(0,600)){let g=x.geometry.coordinates;while(Array.isArray(g[0]))g=g[0];if(dist(g,show)<260&&++n>=5)break}city=n>=5?1:0}
/* camera angles, picked in Settings (S.view). d: meters from the car. up: how high in meters: before a turn, fast, among tall buildings, else. seat: how far the car sits above the bottom edge. S.low is true for the two that stay down on the road */
const VIEWS={close:{d:46,up:[9,10,6.8,6.8],seat:150},mid:{d:105,up:[28,31,21,23],seat:135},high:{d:170,up:[60,72,46,54],seat:105},sky:{d:235,up:[150,165,165,150],seat:120}},spot=()=>VIEWS[S.view]||VIEWS.mid;let away=0;
/* the camera, once a frame while driving. true: done here */
function cam(dt,leaving){const s=driving?nextStep():null,arr=s?.icon==='arrive'&&s.at-pn<170,want=S.street&&innerHeight>=520&&!S.flat&&driving&&!leaving&&!arr;turnOn(want);if(!want)return false;
 const t=performance.now();dt=Math.min(.6,(t-tick)/1000);tick=t;around();{const r=!!window.REAL?.tick(showH);if(r!==real){real=r;plainWalls();night()}}const d=s?s.at-pn:1e9,turn=d<Math.max(75,spd*5)||route.steps.some(x=>x.at>2&&pn-x.at>=0&&pn-x.at<35),fast=spd>22,W=spot(),A=W.up[turn?0:fast?1:city?2:3];away=away?mixN(away,W.d,dt*2.5):W.d;if(Math.abs(away-W.d)<.3)away=W.d;
 if(t-veilAt>300){veilAt=t;bareGround(real&&follow&&REAL.covered(show,veil))}
 alt=mixN(alt,A,dt*1.1);
 /* zoom stays the same, because the windows on the walls change size with it: only height and distance move */
 const px=innerHeight/2/Math.tan(FOV/2*R0),mp=78271.5*Math.cos(show[1]*R0),Z=Math.max(17.6,Math.min(S.low?20.8:19.45,Math.log2(mp*px/away)+S.zoom*.6)),z=Math.abs(Z-Math.round(Z))<.06?Math.round(Z)+.06:Z,D=px*mp/2**z,c=Math.min(.8,Math.max(.12,alt*(W===VIEWS.close?1:Math.min(1,D/away*1.15))/D)),p=Math.acos(c);
 /* how far behind: so that the car sits just above the bottom bar */
 /* always the same place, whether the bar is showing or not. It used to follow the bar in steps, and the car jumped an inch each time */const w=innerHeight/2-(document.body.classList.contains('easy')?$('dash').offsetHeight||150:92)-W.seat;seat=seat?mixN(seat,w,dt*2.5):w;
 back=D*c/Math.tan(Math.max(.05,Math.PI/2-p+Math.atan(seat/px)));
 camZ=z;/* standing still: nothing to draw again, which saves battery */
 const key=[show[0]*1e6|0,show[1]*1e6|0,camH*20|0,z*200|0,p*4e3|0,back*5|0].join();if(key!==still||!on){still=key;map.jumpTo({center:move(show,camH,D*Math.sin(p)-back),zoom:z,pitch:p/R0,bearing:camH,padding:{top:0,bottom:0,left:0,right:0}})}
 keep(dt);
 return true}
setInterval(()=>{if(ready&&built)dressUp();if(on&&!driving)turnOn(false);if(veil&&!follow)bareGround(false);/* a phone that threw the drawing away in the background brings back all but this */if(built&&map.style&&map.getLayer('stWall')&&!map.getLayer('stRay'))map.addLayer(XRAY,map.getStyle().layers.find(l=>l.source==='haz'||/^(houseG|copGlow)$/.test(l.id))?.id);$('b3d').classList.toggle('on',driving?S.street:S.b3d)},1000);
document.head.insertAdjacentHTML('beforeend','<style>.street .me.big .car{transform:scale(.95,.62)}.street .me:not(.big) .car{transform:scale(.82)}</style>');
const flat3d=$('b3d').onclick;
$('b3d').onclick=()=>{if(!driving)return flat3d();mapLook(S.look==='world'?'map':'world')};
if(ready)applyMap();
return{cam,gfx,VIEWS,/* the car is drawn smaller from farther away */get car(){return Math.min(1.75,1.75*Math.pow(46/(away||spot().d),.47))},leave(){turnOn(false)},lowest(){level=4;save('step',4);if(on)put();else GLOW.q=2},get step(){return level},look(){worn='';if(built)dressUp();if(!S.street)turnOn(false);stage()},get on(){return on},get world(){return world},get veiled(){return veil}}})();
