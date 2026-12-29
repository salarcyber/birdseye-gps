/* Look past the turn: of the lanes that make this turn, which ones still work afterwards?
   Reads OpenStreetMap lane tags along the route. Anything unclear returns null, and the sign then shows what it always did:
   a wrong lane is worse than no lane. */
const LaneLook=(()=>{
const LOOK=500,STEP=8,SHORT=20;
const oneway=t=>/^(yes|1)$/.test(t.oneway||'')||t.highway==='motorway'||t.junction==='roundabout';
/* bus-only, reversible and part-time lanes change who may use them, so don't advise there */
const tricky=t=>Object.keys(t).some(k=>/^((bus|psv|hov|access|vehicle|motor_vehicle):lanes|lanes:(bus|psv|hov|reversible)|(turn:)?lanes.*:conditional)/.test(k))||t.oneway==='reversible';
function count(t,f){const n=k=>/^\d+$/.test(t[k]||'')?+t[k]:null,all=n('lanes');if(oneway(t))return all;const me=n('lanes:'+(f?'forward':'backward')),you=n('lanes:'+(f?'backward':'forward'));
 if(me!=null)return me;if(all==null)return null;const left=all-(n('lanes:both_ways')||0);return you!=null?left-you:left%2?null:left/2}
function marks(t,f){const v=t['turn:lanes:'+(f?'forward':'backward')]||(oneway(t)?t['turn:lanes']:'');return v?v.split('|').map(x=>x.split(';').map(y=>y.trim()).filter(Boolean)):null}
const goesOn=m=>!m.length||m.some(x=>/^(none|through|slight_left|slight_right)$/.test(x)),merges=m=>m.some(x=>/^merge_to_/.test(x));
/* the mapped road, and which way along it, under a point of the route */
function under(p,h,roads,G,last){let b=null,bs=1e9;for(const r of roads){if(!r.t||p[0]<r.box[0]||p[0]>r.box[2]||p[1]<r.box[1]||p[1]>r.box[3])continue;
  for(let i=0;i<r.g.length-1;i++){const d=G.segNear(p,r.g[i],r.g[i+1]).d;if(d>10)continue;const a=Math.abs(G.adiff(h,G.brg(r.g[i],r.g[i+1]))),f=a<=90,x=f?a:180-a;if(x>35||!f&&oneway(r.t))continue;const s=d+x*.2-(r===last?2:0);if(s<bs){bs=s;b={r,f}}}}return b}
/* stretches of road with the same lanes, from one distance along the route to another */
function stretches(a,z,roads,G){const o=[];let last=null;for(let d=a;d<=z;d+=STEP){const q=G.at(d),u=under(q.q,q.h,roads,G,last);last=u?.r;let n=null,m=null;if(u&&!tricky(u.r.t)){n=count(u.r.t,u.f);m=marks(u.r.t,u.f);if(m&&m.length!==n)m=null}
  const k=n+'/'+JSON.stringify(m),e=o.at(-1);if(e?.k===k)e.z=d+STEP;else o.push({k,n,m,a:d,z:d+STEP})}
 const l=o.filter(s=>s.z-s.a>=SHORT),j=[];for(const s of l)j.at(-1)?.k===s.k?j.at(-1).z=s.z:j.push(s);return j}
/* follow each lane along; lost[i]={at,why} for the ones that end or are forced off */
function follow(pos,S,turnsNext){const lost={};let here=new Map(pos);
 for(let i=0;i<S.length;i++){const{n,m,z}=S[i],nx=S[i+1];if(n==null)return{lost,here:null};const final=!nx&&turnsNext,off=new Set();
  if(m&&!final)m.forEach((x,j)=>{if(merges(x)||!goesOn(x))off.add(j)});
  if(z-S[i].a<45&&[...here.values()].some(p=>off.has(p)&&!merges(m[p])))return{lost,here:null};/* too short to trust: often arrows painted inside a wide junction */
  for(const[k,p]of[...here])if(off.has(p)){lost[k]={at:z,why:merges(m[p])?'ends':'turns'};here.delete(k)}
  if(!nx)break;if(nx.n==null)return{lost,here:null};
  const keep=[...Array(n).keys()].filter(j=>!off.has(j)),add=nx.n-keep.length;let L=0,R=0;
  if(nx.m){while(L<nx.n&&!goesOn(nx.m[L])&&!merges(nx.m[L]))L++;while(R<nx.n-L&&!goesOn(nx.m[nx.n-1-R])&&!merges(nx.m[nx.n-1-R]))R++}
  let sh;if(add===0)sh=0;else if(add<0)return{lost,here:null};/* a lane ends, but the map doesn't say which */
  else if(add===L+R)sh=L;else return{lost,here:null};/* new lanes, but not clear on which side */
  here=new Map([...here].map(([k,p])=>[k,keep.indexOf(p)+sh]))}
 return{lost,here}}
const SIDE=i=>/left/.test(i)?'left':/right/.test(i)?'right':'';
/* {best:[lane numbers from the left], why, at} or null. look.sure says whether null means "any of them is fine" */
function look(s,nx,roads,G,len){look.sure=false;const L=s.lanes,side=SIDE(s.icon);if(!L||!side)return null;const on=L.map((l,i)=>l.valid?i:-1).filter(i=>i>=0),k=on.length;
 if(k<2||on[k-1]-on[0]!==k-1)return null;
 const soon=nx&&nx.at-s.at<LOOK,end=Math.min(len,soon?nx.at-6:s.at+LOOK);if(end-s.at<60)return null;
 /* start once the car has straightened out, so painted arrows inside the junction are ignored */
 const h=G.at(s.at+Math.min(60,end-s.at)).h;let a=s.at+6;while(a<s.at+60&&Math.abs(G.adiff(G.at(a).h,h))>20)a+=4;
 let S=stretches(a,end,roads,G);while(S.length>1&&S[0].z-s.at<45)S.shift();
 if(!S.length||S[0].n==null||S[0].a-s.at>60)return null;const n=S[0].n;if(n<k)return null;
 if(Math.abs(G.adiff(G.at(s.at-25).h,h))<45&&n!==k)return null; /* a fork: only trust it when lanes match one to one */
 const pos=on.map((x,i)=>[x,side==='left'?i:n-k+i]),turn=soon&&!/arrive|straight|round/.test(nx.icon),{lost,here}=follow(pos,S,turn);
 look.sure=!!here;let best=on.filter(x=>!lost[x]),why=null,at=0;if(!best.length){look.sure=false;return null}
 if(best.length<k){const f=Object.values(lost).sort((x,y)=>x.at-y.at)[0];why=f.why;at=f.at-s.at}
 /* another turn right after this one: be in its lane already */
 if(turn&&here){const e=S.at(-1),want=nx.lanes?.length===e.n&&nx.lanes.some(l=>l.valid)?nx.lanes.map(l=>l.valid):e.m?.some(m=>m.some(x=>x.includes(SIDE(nx.icon))))?e.m.map(m=>m.some(x=>!x.startsWith('merge')&&x.includes(SIDE(nx.icon)))):null;
  if(want){const b=best.filter(x=>want[here.get(x)]);if(b.length&&b.length<best.length){best=b;why=why||'next';at=at||nx.at-s.at}}}
 return why&&best.at(-1)-best[0]===best.length-1?{best,why,at:Math.round(at),n:L.length,side}:null}
/* going straight: places on a..z where a lane you may already be in ends, or must turn or exit. Lanes that only appear
   for a turn (pockets) never count. Each: {best, lost, n, why, side, from, at}, lanes numbered as they are before anything changes */
function ahead(a,z,roads,G){const S=stretches(a,z,roads,G),o=[];let base=0,here=null,start=0;
 for(let i=0;i<S.length-1;i++){const s=S[i],{n,m}=s,nx=S[i+1];if(n==null||nx.n==null){here=null;continue}
  const slight=x=>x.length>0&&x.every(y=>/^slight_/.test(y));let off=m?m.map((x,j)=>merges(x)||!goesOn(x)?j:-1).filter(j=>j>=0):[];
  /* "slight right" alone is an exit-only lane when the road then has exactly that many lanes fewer */
  if(m){const x=m.map((q,j)=>slight(q)?j:-1).filter(j=>j>=0);if(x.length&&nx.n===n-off.length-x.length)off=[...off,...x].sort((p,q)=>p-q)}
  if(!here||here.size===n){if(!here&&(off.length||s.z-s.a<45)){continue}here=new Map([...Array(n).keys()].map(j=>[j,j]));base=n;start=s.a}
  const keep=[...Array(n).keys()].filter(j=>!off.includes(j)),add=nx.n-keep.length;let L=0,R=0;
  if(nx.m){while(L<nx.n&&!goesOn(nx.m[L])&&!merges(nx.m[L]))L++;while(R<nx.n-L&&!goesOn(nx.m[nx.n-1-R])&&!merges(nx.m[nx.n-1-R]))R++}
  if(add!==0&&add!==L+R){here=null;continue}
  const lost=[...here].filter(([,p])=>off.includes(p)).map(([k])=>k),left=[...here.keys()].filter(k=>!lost.includes(k));
  if(lost.length&&left.length&&left.at(-1)-left[0]===left.length-1&&here.size===base){const ends=lost.every(k=>merges(m[here.get(k)]));if(ends||s.z-s.a>=45)o.push({best:left,lost,n:base,why:ends?'ends':lost.every(k=>slight(m[here.get(k)]))?'exits':'turns',side:left[0]===0?'left':'right',from:start,at:s.z})}
  here=new Map([...here].filter(([k])=>!lost.includes(k)).map(([k,p])=>[k,keep.indexOf(p)+(add?L:0)]));
  if(lost.length){here=new Map([...here.values()].map((p,j)=>[j,p]));base=here.size}if(!here.size)here=null}
 return o}
const whyAhead=(x,fa)=>{const one=x.lost.length===1,s=x.lost[0]===0?'left':x.lost.at(-1)===x.n-1?'right':'';if(fa)return(one&&s?`خط سمت ${s==='left'?'چپ':'راست'}`:'خط‌های دیگر')+(x.why==='ends'?(one&&s?' تمام می‌شود':' تمام می‌شوند'):x.why==='exits'?(one&&s?' خارج می‌شود':' خارج می‌شوند'):one&&s?' باید بپیچد':' باید بپیچند');
 return one&&s?`${s==='left'?'Left':'Right'} lane ${x.why==='ends'?'ends':x.why==='exits'?'must exit':'must turn off'}`:`Other lanes ${x.why==='ends'?'end':x.why==='exits'?'must exit':'must turn off'}`};
/* where the lane is, in as few words as possible */
const ORD=['','','2nd','3rd','4th','5th'],FO=['','','دوم','سوم','چهارم','پنجم'],FN=['','یک','دو','سه','چهار'];
function words(x,fa){const{best:b,n,side}=x,k=b.length;if(k===1){if(b[0]===0)return fa?'خط سمت چپ':n===2?'Left lane':'Far left lane';if(b[0]===n-1)return fa?'خط سمت راست':n===2?'Right lane':'Far right lane';const c=side==='left'?b[0]+1:n-b[0];return fa?`خط ${FO[c]} از ${side==='left'?'چپ':'راست'}`:`${ORD[c]} lane from the ${side}`}
 if(b[0]===0)return fa?`${FN[k]} خط سمت چپ`:`${k} left lanes`;if(b[k-1]===n-1)return fa?`${FN[k]} خط سمت راست`:`${k} right lanes`;return fa?'خط‌های وسط':'Middle lanes'}
const WHY={ends:['Other lane ends after the turn','خط کناری بعد از پیچ تمام می‌شود'],turns:['Other lane must turn off','خط کناری مجبور به پیچیدن است'],next:['Next turn comes fast','پیچ بعدی نزدیک است']};
return{look,ahead,whyAhead,words,tricky,why:(x,fa)=>WHY[x.why][fa?1:0],count,marks,stretches,under}})();
if(typeof module!=='undefined')module.exports=LaneLook;
