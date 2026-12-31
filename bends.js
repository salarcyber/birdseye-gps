"use strict";
/* "Slow down, 50 → 35" before a sharp ramp or curve on the route, only while the car is going too fast for it.
   Bends.find works out from the shape of the road how fast each curve can be driven calmly. A yellow speed sign that is on the open map wins over that.
   The corners where the route turns are not curves: the sign at the top already shows those. */
const Bends=(()=>{
const G=9.81,MS=.44704,R=Math.PI/180,STEP=5,W=20;
/* sideways pull that still feels calm, tilt of the road included. About what the yellow signs in the US are set by: more in slow curves, less in fast ones */
const pull=v=>{const m=v/MS;return G*(m<=20?.3:m>=50?.21:.3-(m-20)*.003)};
const calm=r=>{let v=12;for(let i=0;i<12;i++)v=(v+Math.sqrt(r*pull(v)))/2;return v/MS};
/* a corner of the route, or a circle: skipped from a little before it to a little after it */
const corner=s=>s.icon==='arrive'||/^(round|uturn)/.test(s.icon)||s.circ||/^(sharp )?(left|right)$/.test(s.icon)&&!/\b(exit|ramp|merge)\b/i.test(s.text||'');
/* r: {len,steps}. g: {at,adiff,brg}. tag(p): posted speed there in mph, or null. Returns [{at, end, mph, side, posted}] */
function find(r,g,tag=()=>null,a=0,z=r.len){const o=[],K=[],n0=Math.max(0,Math.floor(a/STEP)),n1=Math.floor(Math.min(z,r.len)/STEP),q=p=>g.at(p).q,C=r.steps.filter(corner);
 const off=p=>p<W||p>r.len-W||C.some(s=>p>(s.in??s.at)-45&&p<Math.max(s.at,s.circ?.z||0)+45);
 for(let i=n0;i<=n1;i++){const p=i*STEP;K.push(off(p)?0:g.adiff(g.brg(q(p-W),q(p)),g.brg(q(p),q(p+W)))*R/W)}
 for(let i=0;i<K.length;){const s=Math.sign(K[i]);if(!s||Math.abs(K[i])<1/320){i++;continue}let j=i,turn=0;while(j<K.length&&K[j]*s>1/320){turn+=Math.abs(K[j])*STEP/R;j++}
  /* a kink where a road splits in two, or a bend that hardly turns, is no curve */
  /* most of it within a few steps at one point: two roads meeting at an angle, driven as a crossing. A real right-angle bend still counts */
  let most=0;if(turn<55)for(let k=i;k<j;k++){const p=(n0+k)*STEP;most=Math.max(most,Math.abs(g.adiff(g.at(p-6).h,g.at(p+6).h)))}
  if(turn>=32&&j-i>=5&&most<turn*.7){const S=[];for(let k=i;k<j;k++){let t=0,n=0;for(let m=Math.max(i,k-3);m<=Math.min(j-1,k+3);m++){t+=Math.abs(K[m]);n++}S.push(calm(n/t))}
   let low=Math.min(...S),post=null;for(let k=i;k<j;k+=2){const t=tag((n0+k)*STEP);if(t&&(!post||t<post))post=t}
   const f=S.findIndex(v=>v<=low+6),l=S.findLastIndex(v=>v<=low+6);o.push({at:(n0+i+f)*STEP,end:(n0+i+l)*STEP,mph:post||Math.max(10,Math.floor(low/5)*5),raw:low,turn,side:s>0?'right':'left',posted:!!post})}
  i=j}
 return o}
/* how hard the car has to brake (m/s²) to be at the right speed where the curve begins, after `lag` seconds in which nothing happens yet */
const brake=(v,to,d,lag)=>{const x=d-v*lag;return v<=to?0:x<=1?99:(v*v-to*to)/2/x};
return{find,brake,calm}})();
if(typeof module!=='undefined')module.exports=Bends;
else window.BENDS=(()=>{
let L=[],key='',seen=null,cur=null,since=0,spoke=new WeakSet,shown=new WeakMap,L0=null;
const near=(p,m=60)=>{const q=at(p);return LaneLook.under(q.q,q.h,ROADS,{segNear,adiff,brg})?.r};
const tag=p=>{const r=ROADS.length&&near(p),v=r&&mph(r.t?.['maxspeed:advisory']);return v>=10&&v<=65?Math.round(v/5)*5:null};
/* the curves of the next kilometer, worked out again every 300 m and when more roads are read. A curve keeps its identity, so it is said once */
function list(){const k=roadC+'/'+ROADS.length+'/'+Math.floor(pn/300);if(seen===route&&key===k)return L;const old=seen===route?L:[];seen=route;key=k;try{L=Bends.find(route,{at,adiff,brg},tag,pn-400,pn+1400)}catch(e){console.warn('bends',e);L=[]}
 for(const b of L){b.p=at(b.at).q;const o=[...old,...(L0||[])].find(o=>o.side===b.side&&dist(o.p,b.p)<70);if(o&&spoke.has(o))spoke.add(b);if(o&&shown.has(o))shown.set(b,shown.get(o));if(o&&o===cur)cur=b}L0=L;return L}
/* a posted sign is careful, and most cars take the curve a little faster without trouble: only clearly too fast counts */
const over=(b,v)=>v>(b.posted?b.mph+7:Math.max(b.raw+3,b.mph+5));
const E=document.createElement('div');E.id='slow';E.hidden=true;E.setAttribute('role','alert');
E.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="12" y="12" width="40" height="40" rx="5" transform="rotate(45 32 32)" fill="#ffc400" stroke="#111" stroke-width="3"/><path d="M27 47V37q0-7 6-9l5-3M31 19l10 4-5 10" fill="none" stroke="#111" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><div aria-hidden="true"><b></b><p><i></i><svg viewBox="0 0 40 24"><path d="M3 12h32M25 3l10 9-10 9" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><strong></strong></p></div>';
$('turn').after(E);const T=E.querySelector('b'),A=E.querySelector('i'),B=E.querySelector('strong');
function paint(){const fa=S.lang==='fa';E.dir='ltr';E.dataset.s=cur.side;T.textContent=fa?'آرام‌تر بروید':'SLOW DOWN';E.setAttribute('aria-label',fa?'آرام‌تر بروید، '+cur.mph:'Slow down to '+cur.mph);B.textContent=cur.mph;speed()}
function speed(){const t=$('mph').textContent;if(A.textContent!==t)A.textContent=t}
function hide(){if(!cur)return;shown.set(cur,performance.now());cur=null;E.hidden=true;document.body.classList.remove('slowing')}
const off$=()=>S.bends===false||!driving||!route||off>0||LEAVE.active?.()||!sim&&(acc>45||performance.now()-fixAt>4000);
function tick(){if(off$())return hide();const v=vNow(),m=v*MPH,n=performance.now(),X=list();
 if(cur){/* the number is still there for a moment once it is right, so that it doesn't blink away */if(!X.includes(cur)||pn>cur.end||m<=cur.mph+2||n-since>1500&&!over(cur,m)&&(accL<-.3||pn>cur.at))hide()}
 let b=null,most=0;if(v>4)for(const x of X){if(pn>x.end-10||!over(x,m))continue;/* the same curve again only when the car has clearly sped up: no blinking */if(x!==cur&&n-shown.get(x)<6000&&!over(x,m-6))continue;const to=x.mph*.44704,d=x.at-pn,a=Bends.brake(v,to,d,2.5);if(a<1.5||a<=most)continue;
  /* the foot is on the brake already and that is enough: say nothing */
  if(x!==cur&&d>5&&accL<-1.2&&v*v+2*accL*d*.9<=(to+2)**2)continue;b=x;most=a}
 if(b&&b!==cur){if(cur)shown.set(cur,n);cur=b;since=n;shown.set(b,n);E.hidden=false;document.body.classList.add('slowing');paint()}
 if(!cur)return;speed();
 /* the sign comes first. The voice follows only if the car isn't slowing down by then */
 if(!spoke.has(cur)&&over(cur,m)&&(n-since>700&&accL>-1||Bends.brake(v,cur.mph*.44704,cur.at-pn,2.5)>2.4)){spoke.add(cur);const inside=pn>cur.at-15;talk('Slow down to '+cur.mph+(inside?'':'. Sharp curve ahead'),[inside?'slowin':'slow'])}}
setInterval(tick,200);
document.head.insertAdjacentHTML('beforeend',`<style>
#slow{position:relative;z-index:1;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:14px;background:#ffd400;color:#111;border:3px solid #111;outline:3px solid #ffd400;margin:3px;border-radius:14px;padding:8px 14px}#slow[hidden]{display:none}#slow>svg{width:78px;height:78px}#slow[data-s=left]>svg{transform:scaleX(-1)}
#slow b{display:block;font-weight:900;font-size:25px;line-height:1.1;letter-spacing:.02em}#slow p{margin:0;display:flex;align-items:center;gap:12px;font-weight:900;font-size:52px;line-height:1;font-variant-numeric:tabular-nums}#slow i{font-style:normal;opacity:.62}#slow p svg{width:36px;height:24px;flex:none}
/* one warning at a time */
.slowing #alert,.slowing #wx,.slowing #then{display:none!important}
@media(orientation:landscape) and (max-height:520px){#slow{padding:3px 12px}#slow>svg{width:50px;height:50px}#slow b{font-size:17px}#slow p{font-size:34px}#slow p svg{width:26px}}
@media(prefers-reduced-motion:no-preference){#slow:not([hidden]){animation:slowin .3s ease-out}@keyframes slowin{from{opacity:0;transform:translateY(-14px)}}}
</style>`);
/* the switch in Settings */
Object.assign(FA,{'Slow down before curves':'هشدار پیش از پیچ تند','Only when you are going too fast for a sharp ramp or curve on your route':'فقط وقتی برای پیچ یا رمپ تند مسیرتان تند می‌روید'});
{const l=document.createElement('label');l.className='sw';l.innerHTML='<span>Slow down before curves<small>Only when you are going too fast for a sharp ramp or curve on your route</small></span><input type="checkbox" id="s_bends">';$('s_beep').closest('label').after(l);if(S.lang==='fa')trAll(l);const e=l.lastElementChild;e.checked=S.bends!==false;e.onchange=()=>{S.bends=e.checked;save('set',S);if(!e.checked)hide()}}
return{get list(){return L},get cur(){return cur},live:()=>!!cur,
 /* the preview car brakes the way a driver would after the warning */
 want(p,v){if(S.bends===false||!route)return 1e9;let w=1e9;for(const b of L){if(p>b.end)continue;const to=b.mph*.44704,d=b.at-p;if(d<=0)w=Math.min(w,to);else if(shown.has(b)||v>to&&Bends.brake(v,to,d,.5)>2)w=Math.min(w,Math.sqrt(to*to+2*1.3*Math.max(0,d-v*.5)))}return w}}})();
