"use strict";
/* How fast you are going, on screen only while it is too fast. The bottom bar with the speed is hidden during a drive (bar.js), so a driver over
   the limit saw nothing. This shows the speed and the limit in the corner, from the same limit and the same "Warn me when I'm over by" as the bar,
   and goes away again. The two short beeps come from think() in index.html as before. It makes room for the sharp ramp warning (body.slowing). */
(()=>{S.fast??=true;
document.head.insertAdjacentHTML('beforeend',`<style>
#fast{display:none;position:fixed;z-index:4;left:10px;bottom:calc(var(--dash,150px) + var(--gap,10px));align-items:center;gap:9px;padding:6px 7px 6px 13px;border-radius:16px;background:#a3170a;color:#fff;border:2px solid #fff;box-shadow:0 3px 14px #000a;pointer-events:none;font-family:Overpass,Arial,sans-serif;direction:ltr}
.bartap.drive.toofast:not(.easy):not(.tools):not(.asking):not(.slowing):not(.replaying) #fast{display:flex}
#fast b{font-weight:900;font-size:46px;line-height:1;padding-top:7px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
#fast span{background:#fff;color:#111;border:2px solid #111;outline:2px solid #fff;border-radius:7px;min-width:42px;padding:5px 4px 1px;text-align:center;font-weight:700;font-size:9px;line-height:1}
#fast i{display:block;font-style:normal;font-weight:900;font-size:25px;line-height:1;padding-top:3px}
</style>`);
const e=document.createElement('div');e.id='fast';e.setAttribute('aria-hidden','true');e.innerHTML='<b></b><span>LIMIT<i></i></span>';$('side').after(e);
const V=e.firstElementChild,L=e.querySelector('i');let on=false,since=0;
/* two seconds over to show it, two seconds back under to hide it, so one odd reading or passing somebody doesn't make it blink */
function look(){const v=+$('mph').textContent,want=S.fast&&driving&&!!limitHere&&v>=limitHere+(on?Math.max(1,S.over-2):+S.over),t=performance.now();
 if(!driving||!limitHere||!S.fast){on=false;since=0}else if(want===on)since=0;else if(!since)since=t;else if(t-since>=2000){on=want;since=0}
 if(on){if(V.textContent!==''+v)V.textContent=v;if(L.textContent!==''+limitHere)L.textContent=limitHere}
 document.body.classList.toggle('toofast',on)}
setInterval(look,250);
Object.assign(FA,{'Show my speed when I go too fast':'وقتی تند می‌روم سرعت را نشان بده','In the corner, only while you are over the limit':'گوشهٔ صفحه، فقط وقتی از سرعت مجاز بیشتر است'});
const l=document.createElement('label');l.className='sw';l.innerHTML='<span>Show my speed when I go too fast<small>In the corner, only while you are over the limit</small></span><input type="checkbox" id="s_fast">';
$('s_over').closest('label').after(l);if(S.lang==='fa')trAll(l);const s=$('s_fast');s.checked=S.fast;s.onchange=()=>{S.fast=s.checked;save('set',S);look()}})();
