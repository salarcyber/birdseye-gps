"use strict";
/* The bottom bar stays out of the way while driving. A tap on the screen brings it up with the mute button and the rest, and a few seconds later it is gone again.
   A small settings button is always there. S.bar: 'tap' or 'on'. The Farsi side keeps its bar unless someone changes it in Settings. */
(()=>{const B=document.body,HIDE='body.bartap.drive:not(.easy):not(.tools):not(.asking):not(.arrived)';
document.head.insertAdjacentHTML('beforeend',`<style>
/* --dash: from the bottom of the screen to the top of the bar. The glowing look lifts the bar off the edge, and that lift counts too.
   --gap: keeps the settings button a finger's width away from Cop here while the bar is up */
body{--dash:calc(var(--bar,150px) + var(--lift,0px));--gap:32px}
.ember.drive{--lift:calc(8px + var(--b,0px)*.55)}
#dash{transition:transform .28s ease-out,visibility 0s}
${HIDE}{--dash:calc(var(--b,0px)*.55 + 2px);--gap:10px}
${HIDE} #dash{transform:translateY(calc(100% + 40px));visibility:hidden;transition:transform .28s ease-in,visibility 0s .28s}
/* the finger that brought them up must not press one of them */
.fresh #dash,.fresh #side,.fresh #gear2{pointer-events:none}
#gear2{display:none;position:fixed;z-index:4;right:10px;bottom:calc(var(--dash,150px) + var(--gap));width:44px;height:44px;border-radius:14px;padding:0;background:#100d11e6;color:#fff;border:1.4px solid #fff5}.ember #gear2{border-color:rgb(var(--n)/.8)}
#gear2 svg{width:24px;height:24px;stroke:currentColor}
.drive #gear2,.arrived #gear2{display:grid;place-items:center}.replaying #gear2{visibility:hidden}
.drive #side,.arrived #side{bottom:calc(var(--dash,150px) + var(--gap) + 54px)}
@media(max-height:700px) and (min-height:521px){.drive #side .ic{height:44px}}
:is(.drive,.arrived) .maplibregl-ctrl-bottom-right{right:62px;bottom:calc(var(--dash,150px) + var(--gap) - 8px)}
@media(prefers-reduced-motion:reduce){#dash{transition:none!important}}
</style>`);
const g=document.createElement('button');g.type='button';g.id='gear2';g.className='ic';g.setAttribute('aria-label',S.lang==='fa'?'تنظیمات':'Settings');g.innerHTML=$('gear').innerHTML;g.onclick=()=>$('gear').onclick();$('side').after(g);
const paint=()=>B.classList.toggle('bartap',S.bar==='tap');if(S.bar===undefined){S.bar=S.lang==='fa'?'on':'tap';save('set',S)}paint();
/* a quick tap anywhere on the map, also low down where the bar will be */
{const box=map.getCanvasContainer();let x=0,y=0,t=0,ok=false;const o={passive:true,capture:true};
 box.addEventListener('touchstart',e=>{ok=e.touches.length===1;x=e.touches[0].clientX;y=e.touches[0].clientY;t=performance.now()},o);
 box.addEventListener('touchmove',e=>{if(Math.hypot(e.touches[0].clientX-x,e.touches[0].clientY-y)>12)ok=false},o);
 addEventListener('touchcancel',()=>ok=false,o);box.addEventListener('touchend',()=>{if(ok&&driving&&performance.now()-t<600)tools();ok=false},o)}
Object.assign(FA,{'Bottom bar while driving':'نوار پایین هنگام رانندگی','Speed, arrival time, mute and Cop here':'سرعت، زمان رسیدن، قطع صدا و پلیس اینجاست','When I tap the screen':'وقتی صفحه را لمس کنم','Always':'همیشه'});
const l=document.createElement('label');l.className='sw';l.innerHTML='<span>Bottom bar while driving<small>Speed, arrival time, mute and Cop here</small></span><select id="s_bar"><option value="tap">When I tap the screen</option><option value="on">Always</option></select>';
$('s_dyn').closest('label').before(l);if(S.lang==='fa')trAll(l);const s=$('s_bar');s.value=S.bar;s.onchange=()=>{S.bar=s.value;save('set',S);paint()}})();
