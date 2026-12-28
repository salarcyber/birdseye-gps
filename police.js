"use strict";
/* "Police still there?" Asked once as the car reaches a spot marked with "Cop here" on this phone or another one, and answered with one tap.
   Yes keeps the warning fresh, No removes the mark, and no answer changes nothing. Both answers are passed on to other drivers (cops.js).
   The question takes the place of the dial and the trip row, so the map, the next turn and the speed all stay in view. */
(()=>{
document.head.insertAdjacentHTML('beforeend',`<style>
#still,#stillq{display:none}
.asking #scopeBox,.asking #cop,.asking #trip{display:none!important}
.asking #stillq{display:block;grid-column:3/-1;font-weight:900;font-size:27px;line-height:1.08;text-wrap:balance}
.asking #still{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}
#still button{min-height:84px;border-radius:18px;font-weight:900;font-size:36px;line-height:1;display:flex;align-items:center;justify-content:center;gap:12px;padding-top:4px}
#still svg{width:38px;height:38px;fill:none;stroke:currentColor;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;margin-top:-4px}
#stilly{background:var(--route);color:var(--on)}#stilln{background:var(--ink);color:var(--road)}
#still button:active{opacity:.7}
.easy.drive.asking:not(.tools) #gauges{grid-template-columns:minmax(76px,1fr) 64px minmax(0,1.9fr)}.easy.drive.asking:not(.tools) #mph{font-size:56px}.easy.drive.asking:not(.tools) #limit{height:72px}.easy.drive.asking:not(.tools) #limit b{font-size:29px}
.fa #stillq{direction:rtl;text-align:right;font-size:24px;line-height:1.35}.fa #still{direction:rtl}
@media(max-width:374px){.asking #stillq{font-size:22px}#still button{min-height:76px;font-size:32px}.fa.asking #stillq{font-size:20px}}
@media(orientation:landscape) and (max-height:520px){#still button{min-height:62px;font-size:30px}.asking #still{margin-top:6px}}
</style>`);
$('gauges').insertAdjacentHTML('beforeend','<div id="stillq" role="status"></div>');
$('gauges').insertAdjacentHTML('afterend','<div id="still"><button type="button" id="stilly"><svg viewBox="0 0 36 36"><path d="M6 19l8 8L30 9"/></svg><span>Yes</span></button><button type="button" id="stilln"><svg viewBox="0 0 36 36"><path d="M8 8l20 20M28 8L8 28"/></svg><span>No</span></button></div>');

/* REACH: close enough to see the spot. SAME: marks this close together are one spot. AWAY: past this, the next visit asks again. */
const REACH=45,SAME=120,AWAY=400,SHOW=10000,WAIT=20000,FRESH=120000;
let asking=null,timer=0,waiting=null,before=null,done=[];
const marks=()=>[...LOG,...window.COPS?.list()||[]];
const turning=()=>driving&&$('turn').classList.contains('now');
function close(){clearTimeout(timer);asking=null;document.body.classList.remove('asking');$('stillq').textContent=''}
function ask(m){asking=m;waiting=null;done.push(m.p);$('stillq').textContent='Police still there?';document.body.classList.add('asking');timer=setTimeout(close,SHOW);
 /* directions always win over the spoken question */
 if(!window.speechSynthesis?.speaking&&!faTalking())talk('Are the police still there?',['still'])}
function answer(yes){const m=asking;if(!m)return;close();beep(yes?900:620,60);
 const others=window.COPS?.at(m.p)||[];
 if(yes){m.t=Date.now();if(m.shared)COPS.vote(m,true);else{window.COPS?.add(m);save('log',LOG)}drawHaz();think();return toast('Warning kept')}
 const gone=LOG.filter(x=>dist(x.p,m.p)<SAME);LOG=LOG.filter(x=>!gone.includes(x));gone.forEach(x=>window.COPS?.undo(x));others.filter(c=>!gone.some(x=>x.sid===c.id)).forEach(c=>COPS.vote(c,false));save('log',LOG);drawHaz();think();
 toast('Warning removed',()=>{LOG=[...LOG,...gone].sort((a,b)=>a.t-b.t);others.forEach(c=>COPS.vote(c,true));gone.filter(x=>x.sid&&Date.now()-x.t<3600000).forEach(x=>COPS.add(x));save('log',LOG);drawHaz();think();toast('Warning kept')})}
$('stilly').onclick=()=>answer(true);$('stilln').onclick=()=>answer(false);

/* runs on every GPS fix, before the warnings are worked out */
function check(){if(sim)return void(asking&&close());
 const from=before&&dist(before,pos)<150?before:pos;before=pos.slice();
 done=done.filter(p=>dist(p,pos)<AWAY);
 if(asking&&(!marks().includes(asking)||dist(asking.p,pos)>AWAY))close();
 if(asking)return;
 if(!waiting&&spd>2.5){let best=REACH;for(const m of marks()){if(Date.now()-m.t<FRESH||done.some(p=>dist(p,m.p)<SAME))continue;const d=segNear(m.p,from,pos).d;if(d<best){best=d;waiting={m,t:Date.now()}}}}
 if(!waiting)return;
 if(Date.now()-waiting.t>WAIT||!marks().includes(waiting.m)){done.push(waiting.m.p);waiting=null}
 else if(!turning())ask(waiting.m)}
/* asks: is this the marked spot on screen now? A new mark made there is the same as a Yes. */
window.STILL={check,answer,on:()=>!!asking,about:p=>!!asking&&dist(p,asking.p)<SAME};
})();
