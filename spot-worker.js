"use strict";
/* Finds vehicles in one picture. Runs beside the page so the map never freezes. */
const N=416,KIND={2:'car',3:'bike',5:'bus',7:'truck'},CLS=[2,3,5,7];
/* looks at part of the picture: scaled to fit, rest filled with gray, blue-green-red order as the model was trained */
function fill(buf,px,W,x0,y0,w,h){const r=Math.min(N/w,N/h),nw=Math.round(w*r),nh=Math.round(h*r),P=N*N;buf.fill(114);
 for(let y=0;y<nh;y++){const fy=Math.min(h-1.001,Math.max(0,(y+.5)/r-.5)),iy=fy|0,ty=fy-iy;for(let x=0;x<nw;x++){const fx=Math.min(w-1.001,Math.max(0,(x+.5)/r-.5)),ix=fx|0,tx=fx-ix,a=((y0+iy)*W+x0+ix)*4,b=a+W*4,o=y*N+x,A=(1-tx)*(1-ty),B=tx*(1-ty),C=(1-tx)*ty,D=tx*ty;
  for(let c=0;c<3;c++)buf[(2-c)*P+o]=px[a+c]*A+px[a+4+c]*B+px[b+c]*C+px[b+4+c]*D}}return r}
function decode(o,r,x0,y0,min){const out=[];let k=0;for(const s of[8,16,32]){const n=N/s;for(let gy=0;gy<n;gy++)for(let gx=0;gx<n;gx++,k+=85){const ob=o[k+4];if(ob<min)continue;let best=0,c=0;for(const i of CLS)if(o[k+5+i]>best){best=o[k+5+i];c=i}const p=ob*best;if(p<min)continue;
  const w=Math.exp(o[k+2])*s/r,h=Math.exp(o[k+3])*s/r;out.push({k:c===5&&p<.68?'truck':KIND[c],p,b:[(o[k]+gx)*s/r-w/2+x0,(o[k+1]+gy)*s/r-h/2+y0,w,h]})}}return out}
/* overlap as a share of the smaller box, so half a truck found in one tile doesn't become a second truck */
const over=(a,b)=>{const w=Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]),h=Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]);return w<=0||h<=0?0:w*h/Math.min(a[2]*a[3],b[2]*b[3])};
function keep(L){L.sort((a,b)=>b.p*Math.sqrt(b.b[2]*b.b[3])-a.p*Math.sqrt(a.b[2]*a.b[3]));const o=[];for(const d of L)if(!o.some(q=>over(q.b,d.b)>.6))o.push(d);return o}
/* the whole picture, then four overlapping parts up close for the far away cars */
const parts=(W,H)=>{const w=Math.round(W*.6),h=Math.round(H*.6);return[[0,0,W,H],[0,0,w,h],[W-w,0,w,h],[0,H-h,w,h],[W-w,H-h,w,h]]};
async function find(run,px,W,H,fast,min=.32){const buf=new Float32Array(3*N*N);let L=[];for(const[x,y,w,h]of parts(W,H).slice(0,fast?1:5)){const r=fill(buf,px,W,x,y,w,h);
  L.push(...decode(await run(buf),r,x,y,min).filter(d=>{const[a,b,c,e]=d.b;/* cut off at the inside edge of a part: the whole view or its neighbour has it better */return!(w<W&&(x>0&&a<x+2||x+w<W&&a+c>x+w-2)||h<H&&(y>0&&b<y+2||y+h<H&&b+e>y+h-2))&&c<W*.6&&e<H*.7}))}return keep(L)}
if(typeof module!=='undefined')module.exports={find,keep,over,N};
else{const CDN='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';let run=null;
 const boot=(async()=>{importScripts(CDN+'ort.wasm.min.js');ort.env.wasm.wasmPaths=CDN;ort.env.wasm.numThreads=1;const s=await ort.InferenceSession.create('models/yolox_nano.onnx',{executionProviders:['wasm']}),i=s.inputNames[0],o=s.outputNames[0];run=async b=>(await s.run({[i]:new ort.Tensor('float32',b,[1,3,N,N])}))[o].data})();
 boot.then(()=>postMessage({ready:true}),e=>postMessage({dead:String(e)}));
 onmessage=async({data:m})=>{try{await boot;const t=performance.now(),L=await find(run,new Uint8ClampedArray(m.px),m.W,m.H,m.fast);postMessage({n:m.n,L,ms:performance.now()-t})}catch(e){postMessage({n:m.n,err:String(e)})}}}
