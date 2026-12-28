/* Live public safety radio that follows the car.
   The county comes from the FCC's free area lookup, which covers the whole US.
   A county's own public webcast plays inside the app. Everywhere else the button opens Broadcastify,
   which allows links to its player but not its audio inside other apps without a license.
   To add another official webcast, add its county code to WEBCASTS. */
const WEBCASTS={'51107':{what:'fire and rescue',url:'https://lin12.isilive.ca/live/loudouncty/radio/index.m3u8'}};
const BCFY='https://www.broadcastify.com/listen/',COUNTY_PAGE={'51107':'ctid/2872','51059':'ctid/2848'};
const HLS_LIB='https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.light.min.js',HLS_SUM='sha384-GMRZjjumhWPywgLYrubnh5qVhHY0BpD+pxIL57uwAenrOEYDLZ/z+8s/rFIjS+yO';
const radio={on:false,at:null,area:null,busy:false,wait:0,tries:0,hls:null,run:0,el:new Audio};
radio.el.setAttribute('playsinline','');
Object.assign(FA,{'Finding radio for your area':'در حال پیدا کردن رادیوی این منطقه','Radio off':'رادیو خاموش شد','Listen':'گوش بده','Waiting for GPS':'در انتظار GPS','Couldn’t find your area. Trying again':'منطقه پیدا نشد. دوباره تلاش می‌شود'});
{const base=tr;tr=t=>{const k=t.trim();let m;
 if(m=k.match(/^Listening to (.+) fire and rescue$/))return`رادیوی آتش‌نشانی و امداد ${m[1]}`;
 if(m=k.match(/^Radio for (.+) is on Broadcastify$/))return`رادیوی ${m[1]==='this area'?'این منطقه':m[1]} در سایت Broadcastify است`;
 return base(t)}}
/* the shared toast button says Undo everywhere else */
{const base=toast;toast=(m,act,label='Undo',ms)=>{$('toast').lastElementChild.textContent=label;base(m,act);if(ms){clearTimeout(tT);tT=setTimeout(()=>$('toast').hidden=true,ms)}}}

/* an iPhone only lets sound start from a tap, so the tap plays a moment of silence and later areas reuse the same player */
const HUSH='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
const appleHls=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||/^Apple/.test(navigator.vendor||'');
let hlsLib;const loadHls=()=>hlsLib||(hlsLib=new Promise((ok,no)=>{const s=document.createElement('script');s.src=HLS_LIB;s.integrity=HLS_SUM;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{hlsLib=null;s.remove();no(Error('Player did not load'))};document.head.append(s)}));

function hushRadio(){radio.run++;radio.hls?.destroy();radio.hls=null;radio.el.onerror=null;radio.el.pause();radio.el.removeAttribute('src');radio.el.load()}
async function playRadio(a){hushRadio();const run=radio.run,w=WEBCASTS[a.id],el=radio.el;let failed=false;
 const fail=e=>{if(run!==radio.run||failed)return;failed=true;console.warn('radio',e);hushRadio();
  if(++radio.tries<3)setTimeout(()=>{if(radio.on&&radio.area===a&&radio.run===run+1)playRadio(a)},4000);else offerRadio(a)};
 try{if(appleHls()){el.onerror=()=>fail(el.error);el.src=w.url}
  else{await loadHls();if(run!==radio.run)return;const h=radio.hls=new Hls({liveSyncDurationCount:3});h.on(Hls.Events.ERROR,(_,d)=>{if(d.fatal)fail(d.details)});h.loadSource(w.url);h.attachMedia(el)}
  await el.play();if(run!==radio.run)return;radio.tries=0;toast(`Listening to ${a.name} ${w.what}`)}catch(e){fail(e)}}
function offerRadio(a){const page=BCFY+(a&&COUNTY_PAGE[a.id]||'near/');toast(`Radio for ${a?a.name:'this area'} is on Broadcastify`,()=>{$('toast').hidden=true;window.open(page,'_blank','noopener')},'Listen',15000)}

async function findArea(){if(!radio.on||radio.busy||Date.now()<radio.wait)return;if(!pos){if(!radio.at)toast('Waiting for GPS');radio.wait=Date.now()+5000;return}
 if(radio.at&&dist(radio.at,pos)<500)return;radio.busy=true;const p=pos.slice();
 try{const j=await get(`https://geo.fcc.gov/api/census/area?lat=${p[1].toFixed(3)}&lon=${p[0].toFixed(3)}&censusYear=2020&format=json`,{},8000),r=j.results?.[0],a=r?{id:r.county_fips,name:r.county_name}:null;
  if(!radio.on)return;const first=!radio.at,same=!first&&radio.area?.id===a?.id;radio.at=p;if(same)return;
  radio.area=a;radio.tries=0;if(a&&WEBCASTS[a.id])playRadio(a);else{hushRadio();offerRadio(a)}}
 catch{radio.wait=Date.now()+15000;if(radio.on&&!radio.at)toast('Couldn’t find your area. Trying again')}finally{radio.busy=false}}

const paintRadio=()=>{$('radio').classList.toggle('on',radio.on);$('radio').setAttribute('aria-pressed',radio.on)};
$('snd').insertAdjacentHTML('beforebegin','<button class="ic" id="radio" aria-label="Local radio" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M7 8h10v13H7zM9 8V2M10 12h4M10 15h4M10 18h4"/></svg></button>');
$('radio').onclick=()=>{radio.on=!radio.on;radio.at=radio.area=null;radio.wait=0;paintRadio();if(!radio.on){hushRadio();return toast('Radio off')}
 radio.el.src=HUSH;radio.el.play().catch(()=>{});toast('Finding radio for your area');findArea()};
setInterval(findArea,3000);
/* iPhone ignores volume changes from a page, so the radio goes silent while a direction is spoken */
setInterval(()=>{if(radio.on)radio.el.muted=!!(S.mute||window.speechSynthesis?.speaking||faTalking())},150);
