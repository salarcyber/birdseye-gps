"use strict";
/* The big sign, made easier to read at a glance. Sizes, words and places follow the research listed in the project's science review:
   bigger words (S.size), three blocks that empty as the turn comes, the arrow on the side of the turn, a white sign by day,
   and everything but the road going dim just before a turn. guide() in index.html fills the sign and calls blocks(). */
window.CLEAR=(()=>{
S.quiet??=true;const B=document.body,fa=()=>S.lang==='fa';
Object.assign(FA,{'Word size on the sign':'اندازهٔ نوشته‌های تابلو','Normal':'معمولی','Big':'بزرگ','Biggest':'خیلی بزرگ','Dim the scenery before a turn':'کم‌نور شدن اطراف پیش از پیچ','The road and the turn stay bright, so they are easy to find':'جاده و پیچ روشن می‌مانند تا راحت پیدا شوند'});
const D='.drive:not(.easy) ',T=D+'#turn:not(.leave) ',W='.drive:not(.easy) #turn:not(.leave):not(.far)';
document.head.insertAdjacentHTML('beforeend',`<style>
/* ---------- words: about 17 arc minutes tall at arm's length on "Big", at least 16 is advised for a quick look ---------- */
body{--k:1}body.sz0{--k:.8}body.sz2{--k:1.17}
@media(max-width:374px){body{--k:.86}body.sz0{--k:.75}body.sz2{--k:.95}}
@media(min-height:521px){
${T}#tact{font-size:calc(30px*var(--k))}${T}#tdist{font-size:calc(42px*var(--k))!important}${D}#turn.far:not(.leave) #tdist{font-size:calc(32px*var(--k))!important}
${T}#tname{font-size:calc(30px*var(--k));line-height:1.05;font-weight:700}
.ember.drive:not(.easy) #turn:not(.leave) #tname{color:#fff;font-weight:700}
${W}>div{grid-template-columns:calc(66px*var(--k)) minmax(0,1fr)}${W} #arrow svg{width:calc(66px*var(--k));height:calc(66px*var(--k))}
${D}#turn #lanes p{font-size:calc(27px*var(--k));line-height:1.05}${D}#turn #lanes .why{font-size:calc(21px*var(--k))}
${D}#turn #lanes span{width:calc(46px*var(--k));height:calc(48px*var(--k))}${D}#turn #lanes span svg,${D}#turn #lanes span.on svg{width:calc(35px*var(--k));height:calc(35px*var(--k))}
/* many lanes: the pictures give way, never the words */
${D}#turn #lanes div:has(span:nth-child(5)) span{width:calc(36px*var(--k))}${D}#turn #lanes div:has(span:nth-child(5)) svg{width:calc(28px*var(--k))!important}
${T}#tcue{font-size:calc(24px*var(--k))}${T}#tcue svg{height:calc(30px*var(--k))}
${T}#then{font-size:calc(22px*var(--k))}
.drive #here{font-size:calc(27px*var(--k));padding:7px 18px 4px;max-width:calc(100vw - 132px)}
.fa.drive:not(.easy) #turn:not(.leave) #tact{font-size:calc(27px*var(--k));line-height:1.3}.fa.drive:not(.easy) #turn #lanes p{font-size:calc(24px*var(--k));line-height:1.3}
}
/* ---------- the arrow stands on the side of the turn: the hand is quicker when both agree ---------- */
body:not(.fa)${W.replace('#turn','#turn.aR')}>div{grid-template-columns:minmax(0,1fr) calc(66px*var(--k))}
.fa${W.replace('#turn','#turn.aL')}>div{grid-template-columns:minmax(0,1fr) calc(66px*var(--k))}
body:not(.fa)${W.replace('#turn','#turn.aR')} #arrow,.fa${W.replace('#turn','#turn.aL')} #arrow{order:2}
body:not(.fa)${W.replace('#turn','#turn.aR')}>div>div:nth-child(2),.fa${W.replace('#turn','#turn.aL')}>div>div:nth-child(2){order:1;justify-content:flex-end;text-align:end}
${W}:is(.aR,.aL)>div>:is(#skip,#lanes,#then,#tbar,#blk){order:3}
body:not(.fa)${W.replace('#turn','#turn.aR')} #tname{text-align:end}
/* ---------- three blocks ---------- */
#blk{display:none;grid-column:1/-1;gap:6px;margin-top:2px;grid-template-columns:repeat(3,1fr);direction:ltr}#turn:is(.near,.now):not(.leave) #blk{display:grid}
#blk i{height:13px;border-radius:5px;background:#ffffff2b;overflow:hidden}#blk i::after{content:"";display:block;height:100%;width:100%;background:rgb(var(--n));border-radius:5px;transform-origin:0 0;transform:scaleX(var(--f,0))}
#turn.aR #blk{direction:rtl}#turn.aR #blk i::after{transform-origin:100% 0}
.drive:not(.ember) #turn.now #blk i{background:#0003}.drive:not(.ember) #turn.now #blk i::after{background:var(--on)}
.easy.drive:not(.tools) #turn:is(.far,.mid) #blk{display:none}@media(orientation:landscape) and (max-height:520px){#blk i{height:8px}}
/* ---------- a white sign in daylight: dark on light is easier to read in the sun ---------- */
.lit.drive #turn{background:#fff;border:2px solid #17130a;box-shadow:0 4px 18px #0006}.lit.drive #turn>div{border-color:#0000;color:#111}
.lit.drive #turn :is(#tact,#tdist,#tname,#then){color:#111}.lit.drive #turn #arrow svg,.lit.drive #turn #then svg{stroke:#111}
.lit.drive #turn #lanes{background:#eee9df;color:#111}.lit.drive #turn #lanes p{color:#111}.lit.drive #turn #lanes .why{color:#7a3d00}.lit.drive #turn #lanes span{border-color:#0005}.lit.drive #turn #lanes span:not(.on) svg{stroke:#111}
.lit.drive #turn.brd #tname{color:inherit}.lit #blk i{background:#0002}.lit #here{background:#fff;color:#111;border-color:#17130a}
/* ---------- quiet scenery ---------- */
#quiet{position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;opacity:0;transition:opacity .7s}#quiet.y{opacity:1}
#wsize{grid-template-columns:repeat(3,1fr);margin:6px 0 12px}
</style>`);
$('tbar').insertAdjacentHTML('beforebegin','<div id="blk" aria-hidden="true"><i></i><i></i><i></i></div>');
const K=[...$('blk').children];let was='';
/* d: how far the turn is. Full when the "near" sign comes up, empty at the corner */
function blocks(d,mode,at){if(at!==spanAt){spanAt=at;span=0}if(mode!=='near'&&mode!=='now')return;span=Math.max(span,d,150);const f=Math.max(0,Math.min(1,d/span))*3,k=f.toFixed(2);if(k===was)return;was=k;K.forEach((e,i)=>e.style.setProperty('--f',Math.max(0,Math.min(1,f-i)).toFixed(2)))}
let span=0,spanAt=null;
function size(){B.classList.toggle('sz0',S.size==0);B.classList.toggle('sz2',S.size==2)}size();
/* ---------- quiet scenery: a tiny picture stretched over the map, dark with a soft hole along the road. Tiny means it costs next to nothing and its edges are soft by themselves ---------- */
const cv=document.createElement('canvas');cv.id='quiet';cv.width=44;cv.height=92;cv.setAttribute('aria-hidden','true');$('nvfx').after(cv);const cx=cv.getContext('2d');let on=false,drawn=0;
function dim(t){const s=S.quiet&&driving&&route&&follow&&!B.classList.contains('easy')&&!RPL&&!LEAVE.active?.()?nextStep():null,d=s?s.at-pn:1e9;
 const y=!!s&&s.icon!=='arrive'&&/right|left|uturn/.test(s.icon)&&d<Math.max(170,spd*11)&&!B.classList.contains('tools');if(y!==on){on=y;cv.classList.toggle('y',y)}
 if(!y||t-drawn<70)return;drawn=t;const w=cv.width,h=cv.height,kx=w/innerWidth,ky=h/innerHeight;cx.globalCompositeOperation='source-over';cx.clearRect(0,0,w,h);cx.fillStyle=B.classList.contains('lit')?'rgba(20,24,34,.5)':'rgba(5,6,10,.68)';cx.fillRect(0,0,w,h);
 cx.globalCompositeOperation='destination-out';cx.lineCap=cx.lineJoin='round';const P=[],end=Math.min(route.len,s.at+75);let a=null;
 for(let x=Math.max(0,pn-8);x<=end;x+=x<pn+60?6:10){const q=at(x),c=map.project(q.q),e=map.project(move(q.q,q.h+90,9)),W=Math.hypot(e.x-c.x,e.y-c.y);if(c.y<-innerHeight||c.y>innerHeight*2.5)continue;P.push([c.x*kx,c.y*ky,Math.max(26,Math.min(innerWidth*.9,W*2.6))*kx])}
 for(const[g,al]of[[1.5,.5],[1,1]]){cx.strokeStyle='rgba(0,0,0,'+al+')';for(let i=1;i<P.length;i++){cx.lineWidth=P[i][2]*g;cx.beginPath();cx.moveTo(P[i-1][0],P[i-1][1]);cx.lineTo(P[i][0],P[i][1]);cx.stroke()}}
 /* the shop's sign at the corner stays bright too */const m=window.SHOPS?.at;if(m){const c=map.project(m);cx.fillStyle='#000';cx.beginPath();cx.ellipse(c.x*kx,(c.y-50)*ky,62*kx,34*ky,0,0,7);cx.fill()}}
requestAnimationFrame(function go(t){requestAnimationFrame(go);if(driving||on)dim(t)});
/* the day sign goes with the day look. Colors someone picked for the sign are left alone */
const day=()=>B.classList.toggle('lit',S.dyn&&!DARK()&&!S.nv&&!S.cust.s);day();setInterval(day,2000);{const base=paintTheme;paintTheme=()=>{base();day()}}
/* ---------- Settings ---------- */
const box=document.createElement('div');box.id='sizes';box.innerHTML='<h3>Word size on the sign</h3><div class="seg" id="wsize" role="group" aria-label="Word size on the sign"><button type="button">Normal</button><button type="button">Big</button><button type="button">Biggest</button></div>';$('s_focus').closest('label').previousElementSibling.before(box);
const paint=()=>[...$('wsize').children].forEach((b,i)=>{b.classList.toggle('on',i==S.size);b.setAttribute('aria-pressed',i==S.size)});[...$('wsize').children].forEach((b,i)=>b.onclick=()=>{S.size=i;save('set',S);size();paint()});paint();
const l=document.createElement('label');l.className='sw';l.innerHTML='<span>Dim the scenery before a turn<small>The road and the turn stay bright, so they are easy to find</small></span><input type="checkbox" id="s_quiet">';$('s_dyn').closest('label').after(l);$('s_quiet').checked=S.quiet;$('s_quiet').onchange=e=>{S.quiet=e.target.checked;save('set',S)};if(fa()){trAll(l);trAll(box)}
return{blocks,day}})();
