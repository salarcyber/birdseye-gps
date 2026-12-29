"use strict";
/* City driving, made for Washington DC: big traffic circles, tunnels under them, and roads that turn one-way at rush hour.
   After a route is found, its line is matched once to the map (Valhalla trace_attributes), which tells where it runs through a
   circle or a tunnel, whichever service made the route. If that fails, the signs stay as they were. */
window.CITY=(()=>{
const URL='https://valhalla1.openstreetmap.de/trace_attributes',MAX=150000,BIG=45;
/* polyline with 6 decimals */
function pack(C){let o='',a=0,b=0;const n=v=>{v=v<0?~(v<<1):v<<1;let s='';while(v>=32){s+=String.fromCharCode((32|v&31)+63);v>>=5}return s+String.fromCharCode(v+63)};for(const[x,y]of C){const p=Math.round(y*1e6),q=Math.round(x*1e6);o+=n(p-a)+n(q-b);a=p;b=q}return o}
const short=n=>(n||'').replace(/ (Northwest|Northeast|Southwest|Southeast)$/,'');
const goes=x=>/forward|both/.test(x.driveability||'')&&!/driveway|alley|parking|service|drive_through|foot|cycle/.test(x.use||'');

/* edges of the matched line, placed on the route */
function place(r,j){const S=poly6(j.shape),E=[];let i=0,d=0;const spot=p=>{let b={d:1e9,p:d};for(let k=i;k<Math.min(r.coords.length-1,i+400);k++){const s=segNear(p,r.coords[k],r.coords[k+1]);if(s.d<b.d-.01)b={d:s.d,k,p:r.cum[k]+s.t*(r.cum[k+1]-r.cum[k])};if(b.d<3&&s.d>60)break}if(b.d<25){i=b.k;d=Math.max(d,b.p)}return d};
 for(const e of j.edges){const a=spot(S[e.begin_shape_index]),z=spot(S[e.end_shape_index]);E.push({a,z,name:(e.names||[]).find(n=>!/^(US|I|VA|MD|DC|SR)[ -]?\d/.test(n))||(e.names||[])[0]||'',tun:!!e.tunnel,round:!!e.roundabout,fast:/motorway|trunk/.test(e.road_class||''),h0:e.begin_heading,h1:e.end_heading,n:e.lane_count||0,sign:e.sign&&Object.keys(e.sign).length?e.sign:null,out:(e.end_node?.intersecting_edges||[]).filter(goes).map(x=>({h:x.begin_heading,use:x.use||''})),side:(e.end_node?.intersecting_edges||[]).filter(goes).map(x=>x.begin_heading)})}
 return E}
/* stretches of neighbouring edges that share a flag */
function runs(E,k,gap){const o=[];E.forEach((e,i)=>{if(!e[k])return;const l=o.at(-1);if(l&&e.a-l.z<=gap){l.z=e.z;l.j=i}else o.push({a:e.a,z:e.z,i,j:i})});return o}
/* the last place before p where another road leaves in nearly the same direction, and the side to keep */
function split(E,i,p){for(let k=i-1;k>=0&&p-E[k].z<320;k--){if(E[k].round||E[k].tun)return null;const me=E[k+1]?.h0;for(const h of E[k].side){const x=adiff(me,h);if(Math.abs(x)>1&&Math.abs(x)<22&&Math.abs(adiff(E[k].h1,h))<35)return{at:E[k].z,keep:x>0?'left':'right'}}}return null}

/* which way the exit lies, seen from the street the car comes from: both streets are aimed at the middle of the circle, because the
   lanes bend to the side just before it. 0 is straight across, negative is left */
function across(r,c,X){const A=at(c.a,r).q,M=at((c.a+c.z)/2,r).q,Z=at(c.z,r).q,kx=Math.cos(A[1]*Math.PI/180)*111195,ky=111195,P=[A,M,Z].map(q=>[(q[0]-A[0])*kx,(q[1]-A[1])*ky]),[,b,d]=P,D=2*(b[0]*d[1]-b[1]*d[0]);if(Math.abs(D)<1)return adiff(at(c.a-22,r).h,at(c.z+24,r).h);
 const B2=b[0]**2+b[1]**2,D2=d[0]**2+d[1]**2,C=[A[0]+(d[1]*B2-b[1]*D2)/D/kx,A[1]+(b[0]*D2-d[0]*B2)/D/ky];if(dist(C,A)>150)return adiff(at(c.a-22,r).h,at(c.z+24,r).h);
 const lo=Math.max(0,c.a-70,...X.filter(s=>s.at<c.a-5).map(s=>s.at+8)),hi=Math.min(r.len,c.z+70,...X.filter(s=>s.at>c.z+5).map(s=>s.at-4));return adiff(brg(at(Math.min(lo,c.a-10),r).q,C),brg(C,at(Math.max(hi,c.z+10),r).q))}

/* r.steps is changed in place. now: how far the car already is */
function apply(r,E,now=-1e9){const X=r.steps,put=s=>{let i=X.findIndex(x=>x.at>s.at||x.icon==='arrive');if(i<0)i=X.length;s.t??=(()=>{const a=X[i-1]||{at:0,t:0},b=X[i]||{at:r.len,t:r.dur};return a.t+(b.t-a.t)*Math.max(0,Math.min(1,(s.at-a.at)/((b.at-a.at)||1)))})();s.ang=adiff(at(s.at-22,r).h,at(s.at+22,r).h);s.done=false;X.splice(i,0,s)};
 r.tunnels=runs(E,'tun',45).filter(t=>t.z-t.a>=60);r.circles=[];
 for(const c of runs(E,'round',12)){if(c.a-now<60||c.z>r.len-25||c.a<8)continue;
  const old=X.filter(s=>s.icon!=='arrive'&&s.at>2&&s.at>c.a-32&&s.at<c.z+22),name=short(E.slice(c.i,c.j+1).map(e=>e.name).find(n=>/circle/i.test(n))||''),big=c.z-c.a>=BIG;
  if(!old.length&&!big)continue;
  const turn0=across(r,c,X.filter(s=>!old.includes(s)));let turn=turn0;/* nearly all the way round and hardly any of it can point the same way: the length tells which */
  let left=0;for(let d=c.a+4;d<c.z-4;d+=4)left-=adiff(at(d,r).h,at(d+4,r).h);if(turn>110&&left>150)turn-=360;
  const out=E.slice(c.j+1,c.j+6).map(e=>e.name).find(Boolean)||old.at(-1)?.name||'',first=old.find(s=>s.lanes)||old[0]||{};
  for(const s of old)X.splice(X.indexOf(s),1);const cc={a:c.a,z:c.z,turn,big,out,name};r.circles.push(cc);
  put({at:c.a,icon:'round',name:big?name||'Traffic circle':out||name,text:'Go around '+(name||'the traffic circle'),lanes:first.lanes,circ:cc});
  if(big)put({at:c.z,icon:'slight right',name:out,text:'Exit right'+(out?' onto '+out:''),leaves:cc})}
 const keep=(q,o)=>{const s=X.find(s=>s.icon!=='arrive'&&!s.circ&&!s.leaves&&Math.abs(s.at-q.at)<60);
  /* another turn sits here: only add the tunnel to one that already keeps to this side */
  if(s){if(o.tunnel&&/slight|straight/.test(s.icon)){s.tunnel=true;s.icon='slight '+q.keep;s.text=o.text}return}
  if(X.some(s=>Math.abs(s.at-q.at)<25)||q.at-now<60||q.at<30)return;put({at:q.at,icon:'slight '+q.keep,...o})};
 for(const t of r.tunnels){if(E[t.i].fast)continue;const q=split(E,t.i,t.a);if(q)keep(q,{text:`Keep ${q.keep} into the tunnel`,name:E[t.i].name,tunnel:true})}
 for(const c of runs(E,'round',12)){const k=r.circles.find(x=>x.a===c.a);if(!k?.big||!k.name)continue;const q=split(E,c.i,c.a);if(q&&c.a-q.at>45)keep(q,{text:`Keep ${q.keep} for ${k.name}`,name:k.name})}
 return r}

let busy=null;
/* asked once per route, never waited for */
async function look(r){if(!r||r.city||r.len<150)return;r.city='asked';let n=r.coords.length;if(r.len>MAX)n=r.cum.findIndex(c=>c>MAX);
 const q={encoded_polyline:pack(r.coords.slice(0,n)),costing:'auto',shape_match:'walk_or_snap',filters:{action:'include',attributes:['shape','edge.names','edge.tunnel','edge.roundabout','edge.road_class','edge.lane_count','edge.sign.exit_number','edge.sign.exit_branch','edge.sign.exit_toward','edge.sign.exit_name','edge.begin_heading','edge.end_heading','edge.begin_shape_index','edge.end_shape_index','node.intersecting_edge.begin_heading','node.intersecting_edge.driveability','node.intersecting_edge.use']}};
 try{const j=await get(URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q)},15000);if(!j.edges?.length)return;const live=route===r&&driving;const E=place(r,j);apply(r,E,live?pn:-1e9);try{window.EXITS?.apply(r,E)}catch(e){console.warn('exits',e)}r.city='done';if(live)$('arrow').dataset.k=''}catch(e){console.warn('city',e)}}

/* ---------- where in a tunnel: GPS is gone, so the car keeps its last speed until the far end ---------- */
const tunnelAt=p=>route?.tunnels?.find(t=>p>t.a-40&&p<t.z+5)||null;

/* ---------- the circle sign: a ring with the way through it in bold, seen from the driver's side ---------- */
function icon(c){const R=Math.PI/180,turn=Math.max(-178,Math.min(150,c.turn)),go=180-turn,r=15,X=32,Y=29,P=f=>{const a=(90-f)*R;return[X+r*Math.cos(a),Y+r*Math.sin(a)]},f=v=>v.map(x=>x.toFixed(1)).join(' '),e=P(go),u=[Math.sin(turn*R),-Math.cos(turn*R)],t=[e[0]+u[0]*14,e[1]+u[1]*14],w=s=>{const a=(turn+s)*R;return[t[0]-Math.sin(a)*10,t[1]+Math.cos(a)*10]};
 return`<svg viewBox="4 -4 56 68" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><circle cx="${X}" cy="${Y}" r="${r}" stroke-width="5" style="fill:none" opacity=".45"/><path stroke-width="8" d="M${X} 60V${Y+r}A${r} ${r} 0 ${go>180?1:0} 0 ${f(e)}L${f(t)}M${f(w(-42))}L${f(t)}L${f(w(42))}"/></svg>`}
const WAY=[['Straight across','مستقیم آن طرف میدان'],['To the right','سمت راست'],['Around to the left','دور میدان، سمت چپ'],['All the way around','دور کامل میدان']];
const way=(c,fa)=>WAY[Math.abs(c.turn)<=32?0:c.turn>0?1:c.turn>-150?2:3][fa?1:0];
const act=(s,fa)=>s.circ?way(s.circ,fa):s.tunnel?(fa?'وارد تونل شوید':`Keep ${/left/.test(s.icon)?'left':'right'}, tunnel`):null;

/* ---------- roads that are one-way at rush hour, Monday to Friday, Washington time ----------
   The free route service doesn't know these hours. Times are a little wider than the posted ones, because the roads close early
   for the switch. no: the direction that is closed then. Source: National Park Service and DDOT schedules as listed by WTOP. */
const NOWAY=[{n:/^rock creek (and potomac )?parkway/i,box:[-77.062,38.893,-77.048,38.927],h:[[6.25,9.6,'north'],[15.5,18.6,'south']]},
 {n:/^canal road/i,box:[-77.104,38.903,-77.083,38.925],h:[[5.9,10.3,'west'],[14.7,19.3,'east']]},
 {n:/^clara barton parkway/i,box:[-77.142,38.928,-77.115,38.973],h:[[5.9,10.3,'west'],[14.7,19.3,'east']]}];
function clockDC(ms){const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms)).map(x=>[x.type,x.value]));return{work:!/Sat|Sun/.test(p.weekday),h:+p.hour+p.minute/60}}
/* stretches the route would drive against the closed direction */
function wrong(r,ms=Date.now()){const o=[],N=r.names||[];N.forEach(([a,n],i)=>{const L=NOWAY.find(l=>l.n.test(n||''));if(!L)return;const z=N[i+1]?.[0]??r.len;let s=null;const P=[];for(let d=a;d<=z;d+=25){const q=at(d,r).q;if(q[0]>L.box[0]&&q[0]<L.box[2]&&q[1]>L.box[1]&&q[1]<L.box[3])P.push([d,q])}if(P.length<6)return;
  const A=P[0][1],B=P.at(-1)[1],c=clockDC(ms+r.dur*1000*P[0][0]/r.len),dir=L.h[0][2]==='north'?(B[1]>A[1]?'north':'south'):(B[0]<A[0]?'west':'east');if(c.work&&L.h.some(([f,t,no])=>c.h>=f&&c.h<=t&&no===dir))o.push({name:n,dir,P})});return o}
/* small boxes across those stretches, for the route service to stay out of */
const boxes=W=>W.flatMap(w=>{const n=Math.min(6,Math.ceil(w.P.length/14));return[...Array(n).keys()].map(i=>{const q=w.P[Math.min(w.P.length-1,Math.floor((i+.5)*w.P.length/n))][1],x=.00016,y=.00013;return[[q[0]-x,q[1]-y],[q[0]+x,q[1]-y],[q[0]+x,q[1]+y],[q[0]-x,q[1]+y],[q[0]-x,q[1]-y]]})});
/* a route that doesn't go against rush hour one-way roads, or the one it was given */
async function safe(r,a,b,h){let w=wrong(r);if(!w.length)return r;const keep=AVOID;let all=[...keep],best=r;try{for(let i=0;i<3&&w.length;i++){all=[...all,...boxes(w)];AVOID=all;const x=await valhalla(a,b,h);if(noToll&&x.toll!==false)break;w=wrong(x);if(!w.length){squareUp(x);x.rush=true;best=x}}}catch(e){console.warn('rush hour',e)}finally{AVOID=keep}return best}
return{look,apply,place,tunnelAt,icon,act,way,wrong,safe,clockDC,pack}})();
{const base=fastest;fastest=async(a,b,h)=>{const r=await base(a,b,h);return CITY.safe(r,a,b,h)}}
setInterval(()=>{if(route&&!route.city)CITY.look(route)},300);
