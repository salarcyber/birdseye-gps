"use strict";
/* Cop spots shared between everyone who uses the app, and the police picture on the map, the button and the warning.
   "Cop here" also sends the place, direction and time to the key server (relay/). Nothing about who sent it.
   With no signal the spot still works on this phone and is sent when the signal is back. */
window.COPS=(()=>{
S.shareCops??=true;
SRC.cops='Cops marked by other drivers';
const URL0=window.RELAY_URL||'',LIFE=3600000,OWN=2700000,SAME=120,KEEP=600000;
Object.assign(FA,{'Cops marked by other drivers':'پلیس‌هایی که راننده‌های دیگر دیده‌اند','Cop marked for everyone':'برای همه ثبت شد','Share my cop spots':'اشتراک محل‌های پلیس',
'“Cop here” warns everyone using this app for about an hour. It sends the place and time, never who you are. Other drivers’ spots still show when this is off':'«پلیس اینجاست» حدود یک ساعت به همهٔ کاربران این برنامه هشدار می‌دهد. فقط محل و زمان فرستاده می‌شود، نه اینکه شما چه کسی هستید. اگر خاموش باشد، محل‌هایی که دیگران ثبت کرده‌اند باز هم نشان داده می‌شود','Police seen just now':'همین الان پلیس دیده شده'});
{const base=tr;tr=t=>{const m=t.trim().match(/^Police seen (\d+) min ago$/);return m?`${fd(m[1])} دقیقه پیش پلیس دیده شده`:base(t)}}

/* ---------- picture: an officer in cap and sunglasses, drawn for this app ---------- */
const FACE='<circle cx="32" cy="32" r="30" fill="#2f6bff" stroke="#fff" stroke-width="4"/><path d="M8.500 50.500C12 43 20 41 32 41s20 2 23.500 9.500A30 30 0 0 1 8.500 50.500z" fill="#13203f"/><path d="M26 38h12v6l-6 6-6-6z" fill="#d99a6c"/><path d="M24 42l8 8-4 5-8-11zM40 42l-8 8 4 5 8-11z" fill="#24386b"/><path d="M30.500 50h3l1.500 9.500-3 2-3-2z" fill="#0b132a"/><path d="M43 50l1.300 2.600 2.900.4-2.100 2 .5 2.900-2.600-1.400-2.600 1.400.5-2.900-2.100-2 2.900-.4z" fill="#ffd23f"/><ellipse cx="32" cy="31" rx="12" ry="13" fill="#eab183"/><g transform="translate(0 2)"><path d="M19.500 28h25v3.500c0 3.500-2.500 5.500-6 5.500-3.200 0-5-2-5.600-4.500h-1.800C30.500 35 28.700 37 25.500 37c-3.500 0-6-2-6-5.500z" fill="#0b0f1a"/><path d="M23 30.500l4-1M37 30.500l4-1" stroke="#8fb4ff" stroke-width="1.600" stroke-linecap="round"/></g><path d="M28 41.200q4 1.600 8 0" fill="none" stroke="#7a4326" stroke-width="1.800" stroke-linecap="round"/><path d="M13 17c2-7 11-10.500 19-10.500S49 10 51 17c.6 2.400-1.500 4-5 5.500H18c-3.500-1.500-5.600-3.100-5-5.500z" fill="#182a55"/><path d="M18 21.500h28v4H18z" fill="#0b132a"/><path d="M17 25.500q15-3.500 30 0-2 4-6 4-9-2.500-18 0-4 0-6-4z" fill="#0b132a"/><path d="M32 10l1.700 3.300 3.700.5-2.700 2.600.7 3.700-3.400-1.800-3.400 1.800.7-3.700-2.700-2.600 3.700-.5z" fill="#ffd23f"/>';
const pic=n=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${n}" height="${n}">${FACE}</svg>`;
document.head.insertAdjacentHTML('beforeend',`<style>#cop svg{width:50px;height:50px;margin-top:-2px}#cop{gap:2px}#alert.cop{align-items:center}#alert.cop span:first-child{flex:1}#alert.cop::before{content:"";flex:none;width:44px;height:44px;margin:-4px 0;background:center/contain no-repeat url("data:image/svg+xml,${encodeURIComponent(pic(88))}")}@media(max-width:374px){#cop svg{width:40px;height:40px}}</style>`);
$('cop').querySelector('svg').outerHTML=pic(50).replace('<svg ','<svg aria-hidden="true" ');
/* fresh spots get a slow red and blue glow, older ones of your own are faded */
const calm=matchMedia('(prefers-reduced-motion:reduce)');let drawn=false,blue=false;
async function layers(){if(drawn)return;drawn=true;const im=new Image;im.src='data:image/svg+xml,'+encodeURIComponent(pic(160));try{await im.decode()}catch(e){console.warn('police picture',e);drawn=false;return}
 const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d');x.drawImage(im,0,0,160,160);map.addImage('police',x.getImageData(0,0,160,160),{pixelRatio:2.5});
 const fresh=['all',['match',['get','k'],['log','cop'],true,false],['==',['get','f'],1]],z=(a,b)=>['interpolate',['linear'],['zoom'],9,a,17,b];
 map.addLayer({id:'copGlow',type:'circle',source:'haz',minzoom:9,filter:fresh,paint:{'circle-color':'#ff2b3d','circle-opacity':.75,'circle-blur':.55,'circle-radius':z(16,44),'circle-color-transition':{duration:350}}});
 map.addLayer({id:'copPic',type:'symbol',source:'haz',minzoom:9,filter:['match',['get','k'],['log','cop'],true,false],layout:{'icon-image':'police','icon-size':z(.4,.86),'icon-allow-overlap':true,'icon-ignore-placement':true,'symbol-sort-key':['get','f']},paint:{'icon-opacity':['case',['==',['get','f'],1],1,.6]}});drawHaz()}
setInterval(()=>{if(!drawn||calm.matches||document.hidden||!map.getLayer('copGlow')||!(live().length||LOG.some(m=>Date.now()-m.t<OWN)))return;blue=!blue;map.setPaintProperty('copGlow','circle-color',blue?'#2b6bff':'#ff2b3d')},800);

/* ---------- spots from other drivers ---------- */
let list=[],queue=[],busy=false,next=0,lastAt=null,movedOn=0,sending=false;const hidden=new Set;
const id=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('');
const fetchT=async(u,o={})=>{const c=new AbortController,t=setTimeout(()=>c.abort(),9000);try{return await fetch(URL0+u,{...o,signal:c.signal})}finally{clearTimeout(t)}};
/* plain text on purpose: the browser then sends it without asking the server first */
const post=(u,b)=>fetchT(u,{method:'POST',body:JSON.stringify(b),keepalive:true});
const ownNear=p=>LOG.some(m=>Date.now()-m.t<OWN&&dist(m.p,p)<SAME);
/* still current, not dismissed here, and not something this phone marked itself */
const live=()=>list.filter(c=>Date.now()-c.t<LIFE&&!hidden.has(c.id)&&!ownNear(c.p));
const words=c=>{const m=Math.round((Date.now()-c.t)/60000);return m<2?'Police seen just now':`Police seen ${m} min ago`};
const haz=()=>live().map(c=>({k:'cop',p:c.p,when:c.t,t:words(c)}));
const again=()=>{drawHaz();think()};
async function poll(){if(!URL0||busy||document.hidden||!pos)return;const p=sim?sim.back||pos:pos;busy=true;
 try{const r=await fetchT(`/cops?at=${p[0].toFixed(2)},${p[1].toFixed(2)}`);if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json(),old=new Map(list.map(c=>[c.id,c]));
  list=j.cops.map(c=>Object.assign(old.get(c.id)||{id:c.id,shared:true},{p:c.p,h:c.h,t:Date.now()-c.ago*1000}));stat('cops',true,live().length+' nearby');next=Date.now()+(Date.now()-movedOn<300000?45000:300000);again()}
 catch{stat('cops',false,'Not loading');next=Date.now()+60000}finally{busy=false}}
async function send(){if(sending||!queue.length||!navigator.onLine)return;sending=true;
 try{while(queue.length){const q=queue[0];if(Date.now()-q.at>KEEP){queue.shift();continue}
  const r=await post(q.u,q.b);queue.shift();if(!r.ok)continue;const j=await r.json();
  if(q.m){if(j.id!==q.b.id)q.m.sid=q.m.pass=undefined;save('log',LOG);const T=$('toast').firstElementChild;if(!$('toast').hidden&&(T.textContent==='Cop marked'||T.textContent===FA['Cop marked']))T.textContent=S.lang==='fa'?FA['Cop marked for everyone']:'Cop marked for everyone'}}
 }catch{}finally{sending=false}}
function add(m){if(!URL0||!S.shareCops)return;m.sid=id();m.pass=id();save('log',LOG);queue.push({u:'/cops',b:{id:m.sid,pass:m.pass,p:m.p,h:m.h??null},m,at:Date.now()});send()}
/* takes back a mark this phone just made */
function undo(m){if(!m.sid)return;const i=queue.findIndex(q=>q.m===m);if(i>0||i===0&&!sending)return void queue.splice(i,1);queue.push({u:'/cops/vote',b:{id:m.sid,pass:m.pass,yes:false},at:Date.now()});hidden.add(m.sid);send()}
function vote(c,yes){if(!URL0)return;yes?hidden.delete(c.id):hidden.add(c.id);if(yes)c.t=Date.now();if(S.shareCops){queue.push({u:'/cops/vote',b:{id:c.id,yes},at:Date.now()});send()}}
/* everything others marked at this place, even where this phone's own mark covers it */
const at=p=>list.filter(c=>Date.now()-c.t<LIFE&&dist(c.p,p)<SAME);
setInterval(()=>{if(!pos)return;if(!lastAt||dist(lastAt,pos)>60){lastAt=pos.slice();movedOn=Date.now();next=Math.min(next,Date.now()+45000)}send();if(Date.now()>=next)poll()},3000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)next=Math.min(next,Date.now()+500)});

{const l=document.createElement('label');l.className='sw';l.innerHTML='<span>Share my cop spots<small>“Cop here” warns everyone using this app for about an hour. It sends the place and time, never who you are. Other drivers’ spots still show when this is off</small></span><input type="checkbox" id="s_shareCops">';$('s_beep').closest('label').after(l);
 const e=$('s_shareCops');e.checked=S.shareCops;e.onchange=()=>{S.shareCops=e.checked;save('set',S)};if(!URL0)l.hidden=true;if(S.lang==='fa')trAll(l)}
if(ready)layers();else map.once('style.load',()=>setTimeout(layers));
return{haz,list:live,at,add,undo,vote,poll}})();
