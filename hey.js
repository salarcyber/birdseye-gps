"use strict";
/* Say "cop here" while driving, without touching the phone. Off until it is turned on in Settings.
   The phone's own speech recognition listens only during a drive. It also takes a spoken Yes or No when the app asks if police are still there. */
window.HEY=(()=>{
S.hey??=false;
Object.assign(FA,{'Say “cop here” to mark one':'بگویید «پلیس اینجاست» تا ثبت شود','The microphone listens only while you drive. Your phone’s speech service hears it, this app doesn’t record. May quiet your music and use more battery':'میکروفون فقط هنگام رانندگی گوش می‌دهد. سرویس گفتار گوشی آن را می‌شنود و این برنامه چیزی ضبط نمی‌کند. شاید صدای موسیقی کم شود و باتری بیشتری مصرف کند','This phone can’t keep listening. Tap “Cop here” instead.':'این گوشی نمی‌تواند مدام گوش بدهد. دکمهٔ «پلیس اینجاست» را بزنید.','The microphone is blocked. Allow it in your phone’s settings.':'میکروفون بسته است. در تنظیمات گوشی اجازه بدهید.','This phone doesn’t let the app listen.':'این گوشی اجازهٔ شنیدن به برنامه نمی‌دهد.'});
/* "here" is needed: the app itself says "Cop ahead" and "Are the police still there" out loud */
const COP=/\b(cops?|police|speed ?trap|trooper|sheriff)(?:'s| is| are| right| over| sitting)*\s+(here|right here|over here)\b|\b(mark|report|add)\s+(a |the |that )?(cop|police|speed ?trap)\b|پلیس\s*(این ?جا|هست)/i,YES=/^\W*(yes|yeah|yep|yup|still there|بله|آره|هنوز هست)\b|^\W*(بله|آره|هنوز هست)/i,NO=/^\W*(no|nope|gone|not anymore|he'?s gone|they'?re gone)\b|^\W*(نه|نیست|رفته)/i;
const hears=(t,asked)=>asked&&YES.test(t)?'yes':asked&&NO.test(t)?'no':COP.test(t)?'cop':null;
const Rec=()=>window.NATIVE?.Recognition||window.SpeechRecognition||window.webkitSpeechRecognition;
let r=null,from=0,quick=0,rest=0,last=0,off=false,talked=0;
const busy=()=>{if(window.speechSynthesis?.speaking||faTalking()||window.NATIVE?.talking?.())talked=performance.now();return performance.now()-talked<700};
function act(k){if(performance.now()-last<4000)return;last=performance.now();if(k==='yes'||k==='no')return STILL.answer(k==='yes');mark();$('cop').classList.add('heard');setTimeout(()=>$('cop').classList.remove('heard'),900)}
function start(){const R=Rec();if(!R)return;const s=r=new R,t0=Date.now();from=0;s.lang=S.lang==='fa'?'fa-IR':'en-US';s.continuous=true;s.interimResults=true;s.maxAlternatives=1;
 try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch{}
 s.onresult=e=>{if(r!==s)return;quick=0;
  /* whatever is heard while the app talks is the app */
  if(busy()){from=e.results.length;return}
  for(let i=Math.max(from,e.resultIndex||0);i<e.results.length;i++){const k=hears(e.results[i][0].transcript.trim(),!!window.STILL?.on());if(k){from=i+1;act(k);break}}};
 s.onerror=e=>{if(r!==s)return;if(e.error==='not-allowed'||e.error==='service-not-allowed'){off=true;toast(e.error==='not-allowed'?'The microphone is blocked. Allow it in your phone’s settings.':'This phone doesn’t let the app listen.')}};
 s.onend=()=>{if(r!==s)return;r=null;quick=Date.now()-t0<1500?quick+1:0;rest=Date.now()+(quick?Math.min(8000,600*2**quick):250);if(quick>5){off=true;toast('This phone can’t keep listening. Tap “Cop here” instead.')}paint()};
 try{s.start()}catch{r=null;rest=Date.now()+3000}paint()}
function end(){const s=r;r=null;if(s)try{s.stop()}catch{}loud();paint()}
const should=()=>S.hey&&driving&&!sim&&!off&&!S.mute&&(!document.hidden||!!window.NATIVE);
const paint=()=>$('cop').classList.toggle('ears',!!r);
setInterval(()=>{busy();if(!driving){off=false;quick=0}if(should()){if(!r&&Date.now()>rest&&$('ear').hidden)start()}else if(r)end()},400);
document.head.insertAdjacentHTML('beforeend','<style>#cop{position:relative}#cop.ears::after{content:"";position:absolute;right:8px;top:8px;width:14px;height:14px;border-radius:50%;background:#16a34a;box-shadow:0 0 0 3px #fff}#cop.heard{background:#16a34a;color:#fff}</style>');
{const l=document.createElement('label');l.className='sw';l.innerHTML='<span>Say “cop here” to mark one<small>The microphone listens only while you drive. Your phone’s speech service hears it, this app doesn’t record. May quiet your music and use more battery</small></span><input type="checkbox" id="s_hey">';$('s_shareCops').closest('label').before(l);const e=$('s_hey');e.checked=S.hey;
 /* the first start is from this tap, so the phone asks for the microphone while parked and not on the road */
 e.onchange=()=>{S.hey=e.checked;off=false;quick=0;save('set',S);if(!S.hey)return end();if(!Rec()){S.hey=e.checked=false;save('set',S);return toast('This phone doesn’t let the app listen.')}start();setTimeout(()=>{if(r&&!should())end()},4000)};if(S.lang==='fa')trAll(l)}
return{hears,get on(){return!!r}}})();
