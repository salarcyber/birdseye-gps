"use strict";
/* Voice characters. Each one is a set of recorded lines in voices/<id>/: core.bin holds the driving phrases and is loaded when
   the character is picked; more.bin holds street names, routes, exits and minutes, and only the ones on the route are fetched.
   The app hands over the same English sentence it gives the phone's voice. This file cuts it into recorded pieces.
   A street name that wasn't recorded is read by the phone's voice after the character has finished, and a sentence it doesn't
   know at all goes to the phone's voice, so no direction is ever lost. */
const VoiceTalk=(()=>{
const FULL={rd:'road',st:'street',dr:'drive',blvd:'boulevard',pkwy:'parkway',hwy:'highway',ave:'avenue',av:'avenue',ct:'court',ln:'lane',cir:'circle',pl:'place',ter:'terrace',sq:'square',trl:'trail',plz:'plaza',tpke:'turnpike',nw:'northwest',ne:'northeast',sw:'southwest',se:'southeast'},COMP={n:'north',s:'south',e:'east',w:'west'};
const street=t=>{const w=t.toLowerCase().replace(/[’]/g,"'").replace(/\./g,'').trim().split(/\s+/);return w.map((x,i)=>i&&FULL[x]||(w.length>1&&(i===0||i===w.length-1)&&COMP[x])||x).join(' ')};
/* one road name into recorded pieces, or null */
function name(t,has){const out=[];let m=t.match(/^\s*exit (\d+)\s*([a-f])?\b[\s,:-]*/i);if(m){/* 7A and 7B are different exits, and a single recorded letter is too easy to mishear */const k='~exit '+m[1];if(m[2]||!has(k))return null;out.push(k);t=t.slice(m[0].length);if(!t.trim())return out}
 let road=null;const RT=/^(I|Interstate|VA|US|MD|DC|SR|CR|State Route|Route|US Highway|US Route)[ -]?(\d+)\s*(north|south|east|west|n|s|e|w)?\b/i;for(const p of t.split(/[\/;,]/)){const s=street(p);if(!s||RT.test(p.trim()))continue;
  for(const k of[s,s.replace(/ (north|south|east|west|northwest|northeast|southwest|southeast)$/,''),s.replace(/^(north|south|east|west) /,'')])if(has('~'+k)){road=road||['~'+k];break}
  if(road)break}
 if(!road)for(const p of t.split(/[\/;,]/)){const r=p.trim().match(RT);if(!r)continue;const k=(/^i/i.test(r[1])?'~i ':'~route ')+r[2],d=r[3]&&(COMP[r[3].toLowerCase()]||r[3].toLowerCase());if(has(k)){road=[k,...(d?['~'+d]:[])];break}}
 return road?[...out,...road]:out.length?out:null}
/* sentence -> {ids, tail}: recorded pieces, and a street name left for the phone's voice. null when any part isn't recorded */
function plan(t,steps,kind,has,o={}){const used=[];t=' '+t.replace(/[’]/g,"'").trim();
 for(let g=0;g<3;g++){let best=null;for(const s of steps){if(s.icon==='arrive')continue;const x=(s.text||'').replace(/[’]/g,"'").trim();if(x.length<4)continue;const i=t.toLowerCase().indexOf(x.toLowerCase());if(i>=0&&/[\s,]/.test(t[i-1]||' ')&&(!best||x.length>best.x.length))best={s,x,i}}if(!best)break;used.push(best.s);t=t.slice(0,best.i)+'\u0001'+(used.length-1)+'\u0001'+t.slice(best.i+best.x.length)}
 const ids=[],tails=[],many=used.length>1;let start=false,plain=true,turn=0;
 for(let c of t.split(/[.,?!]+(?=\s|$)|\s+(?=\u0001)|(?<=\u0001)\s+/)){c=c.trim().toLowerCase();if(!c)continue;
  const m=c.match(/^\u0001(\d)\u0001$/);
  if(m){const s=used[+m[1]],k='@'+kind(s);if(s.at<=2){ids.push('*start');start=true;continue}turn++;
   const nm=s.name&&s.name!==s.text&&!/^(destination|turn|keep|take|go|head|continue|make|bear|merge)\b/i.test(s.name)?s.name:'',p=nm?name(nm,has):null;
   if(!has(k))return null;
   if(p){ids.push(!/^~exit/.test(p[0])&&has(k+'>')?k+'>':k,...p);continue}
   ids.push(k);if(nm)tails.push(nm);continue}
  if(c==='starting route'){ids.push('*start');start=true;continue}
  if(c==='new route'){ids.push(o.again?'new route':'*missed');continue}
  if(c==='switching to a faster route'){ids.push('*faster');continue}
  if(c==='are the police still there'){ids.push('*still');continue}
  if(c==='you have arrived'){ids.push('*arrive');continue}
  if(/^(you marked a )?cop ahead$/.test(c)){ids.push('*cop');continue}
  if(/ camera ahead$/.test(c)&&c!=='plate camera ahead'){ids.push('*camera');continue}
  let e=c.match(/^(?:(\d+) hours )?(\d+) minutes to your destination$/);
  if(e){const k=eta((e[1]||0)*60+ +e[2]);if(k.every(has))ids.push(...k,'to your destination');continue}
  e=c.match(/^head toward (.+)$/);if(e&&!has(c)){const p=name(e[1],has);if(!p)return null;ids.push('head toward>',...p);continue}
  if(!has(c))return null;
  if(/lane|destination/.test(c))plain=false;ids.push(c)}
 /* two turns in one sentence: a name read at the end would sound like it belongs to the second one, so leave it to that turn's own announcement */
 if(!ids.length)return null;if(many)tails.length=0;
 /* which side it is on comes before the arrival line, which may run long */
 const a=ids.indexOf('*arrive');if(a>=0&&a<ids.length-1)ids.push(...ids.splice(a,1));
 if(o.tag&&!tails.length&&turn===1&&plain&&/^in /.test(ids[0]))ids.push('*tag');
 return{ids,tail:tails[0]||''}}
/* time to say: exact up to 20 minutes, then to the nearest 5 */
const eta=m=>{if(m>20)m=Math.round(m/5)*5;const h=Math.floor(m/60);m%=60;return[...(h?[h+' hours']:[]),...(m?[m+' minutes']:[])]};
/* everything on a route worth fetching ahead of time */
function need(r,has){const o=new Set;for(const s of r.steps){if(s.name)(name(s.name,has)||[]).forEach(k=>o.add(k))}eta(Math.max(1,Math.round(r.dur/60))).forEach(k=>o.add(k));return[...o].filter(has)}
return{plan,name,need,street}})();
if(typeof module!=='undefined')module.exports=VoiceTalk;
else(()=>{
const CAST=[
{"id": "roxy", "name": "Roxy", "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><rect width=\"100\" height=\"100\" fill=\"#d8674a\"/><path d=\"M14 70Q6 14 50 12 94 14 86 70 84 90 70 88H30Q16 90 14 70z\" fill=\"#7a1f4f\"/><path d=\"M34 100V80h32v20z\" fill=\"#b87848\"/><path d=\"M34 82q16 12 32 0v6q-16 10-32 0z\" fill=\"#0002\"/><ellipse cx=\"50\" cy=\"56\" rx=\"27\" ry=\"30\" fill=\"#b87848\"/><circle cx=\"38\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><circle cx=\"62\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><path d=\"M42 74q8 6 16 0\" fill=\"none\" stroke=\"#6b2a22\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M24 46Q26 24 50 24 74 24 76 46 58 40 50 32 42 42 24 46z\" fill=\"#7a1f4f\"/><g fill=\"none\" stroke=\"#e8b93c\" stroke-width=\"3\"><circle cx=\"20\" cy=\"72\" r=\"6\"/><circle cx=\"80\" cy=\"72\" r=\"6\"/></g></svg>"},
{"id": "willow", "name": "Willow", "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><rect width=\"100\" height=\"100\" fill=\"#5aa6b8\"/><path d=\"M18 92Q12 20 50 19 88 20 82 92L72 92Q80 50 66 36 44 40 31 37 21 54 28 92z\" fill=\"#b98246\"/><path d=\"M34 100V80h32v20z\" fill=\"#f6d9c0\"/><path d=\"M34 82q16 12 32 0v6q-16 10-32 0z\" fill=\"#0002\"/><ellipse cx=\"50\" cy=\"56\" rx=\"27\" ry=\"30\" fill=\"#f6d9c0\"/><circle cx=\"38\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><circle cx=\"62\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><path d=\"M42 74q8 6 16 0\" fill=\"none\" stroke=\"#6b2a22\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M24 46Q26 24 50 24 74 24 76 46 66 34 50 28 34 34 24 46z\" fill=\"#b98246\"/><path d=\"M24 40q26-10 52 0\" stroke=\"#7fc6b2\" stroke-width=\"5\" fill=\"none\"/></svg>"},
{"id": "skip", "name": "Captain Skip", "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><rect width=\"100\" height=\"100\" fill=\"#d8674a\"/><path d=\"M34 100V80h32v20z\" fill=\"#f2c9a5\"/><path d=\"M34 82q16 12 32 0v6q-16 10-32 0z\" fill=\"#0002\"/><ellipse cx=\"50\" cy=\"56\" rx=\"27\" ry=\"30\" fill=\"#f2c9a5\"/><circle cx=\"38\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><circle cx=\"62\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><path d=\"M42 74q8 6 16 0\" fill=\"none\" stroke=\"#6b2a22\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M18 36Q20 12 50 12 80 12 82 36z\" fill=\"#1d3a63\"/><path d=\"M22 36h56q2 8-4 8-24-6-48 0-6 0-4-8z\" fill=\"#0e2038\"/><path d=\"M38 26h24\" stroke=\"#e8b93c\" stroke-width=\"4\"/><path d=\"M26 48h48v6q-2 10-12 10-9 0-11-10h-2q-2 10-11 10-10 0-12-10z\" fill=\"#14181a\"/></svg>"},
{"id": "jojo", "name": "Jojo", "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><rect width=\"100\" height=\"100\" fill=\"#e8b93c\"/><path d=\"M10 40a16 16 0 0 1 26-14h28a16 16 0 0 1 26 14 14 14 0 0 1-18 12H28a14 14 0 0 1-18-12z\" fill=\"#e2702d\"/><path d=\"M34 100V80h32v20z\" fill=\"#f2c9a5\"/><path d=\"M34 82q16 12 32 0v6q-16 10-32 0z\" fill=\"#0002\"/><ellipse cx=\"50\" cy=\"56\" rx=\"27\" ry=\"30\" fill=\"#f2c9a5\"/><circle cx=\"38\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><circle cx=\"62\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><path d=\"M42 74q8 6 16 0\" fill=\"none\" stroke=\"#6b2a22\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M23 46Q24 22 50 22 76 22 77 46 60 36 50 36 40 36 23 46z\" fill=\"#e2702d\"/></svg>"},
{"id": "kai", "name": "Kai", "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><rect width=\"100\" height=\"100\" fill=\"#5aa6b8\"/><path d=\"M16 82Q8 18 50 16 92 18 84 82L74 84Q80 50 66 38H34Q20 50 26 84z\" fill=\"#e3bd62\"/><path d=\"M34 100V80h32v20z\" fill=\"#b87848\"/><path d=\"M34 82q16 12 32 0v6q-16 10-32 0z\" fill=\"#0002\"/><ellipse cx=\"50\" cy=\"56\" rx=\"27\" ry=\"30\" fill=\"#b87848\"/><circle cx=\"38\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><circle cx=\"62\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><path d=\"M42 74q8 6 16 0\" fill=\"none\" stroke=\"#6b2a22\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M23 48Q24 24 54 24 78 26 77 48 66 34 46 34 36 44 23 48z\" fill=\"#e3bd62\"/><path d=\"M30 86q20 12 40 0\" stroke=\"#fff\" stroke-width=\"4\" stroke-dasharray=\"1 7\" stroke-linecap=\"round\" fill=\"none\"/></svg>"}];
const VER='2',LINES={start:3,missed:3,arrive:3,cop:2,camera:2,tag:5,faster:1,still:1},last={};
let V=null,src=[],turnNo=0,tailT=0,lastMiss=0,seen=null,seenV=null;
const on=()=>S.vlang!=='fa'&&V&&V.id===S.char;
const box=async()=>{try{return await caches.open('voices'+VER)}catch{return null}};
/* saved on the phone after the first download, so the voice works without signal */
async function file(u,range){const key=u+(range?'&r='+range[0]:''),c=await box();try{const h=await c?.match(key);if(h)return await h.arrayBuffer()}catch{}
 const r=await fetch(u,range?{headers:{Range:`bytes=${range[0]}-${range[0]+range[1]-1}`}}:{});if(!r.ok)throw new Error('voice '+r.status);let b=await r.arrayBuffer();if(range&&r.status===200)b=b.slice(range[0],range[0]+range[1]);
 try{await c?.put(key,new Response(b.slice(0)))}catch{}return b}
let loading='',retry=0;
async function loadVoice(id){if(V?.id===id)return V;if(loading===id)return null;loading=id;const at=f=>`voices/${id}/${f}?v=${VER}`;
 try{const[ix,bin]=await Promise.all([file(at('index.json')),file(at('core.bin'))]);const v={id,...JSON.parse(new TextDecoder().decode(ix)),bin,got:new Map,snd:new Map,url:at('more.bin')};if(S.char===id)V=v;return v}finally{loading=''}}
const has=k=>k in V.core||k in V.more,ready1=k=>k in V.core||V.got.has(k);
const FETCH=new Set;
async function bring(k){const v=V;if(!v||v.got.has(k)||!(k in v.more)||FETCH.has(v.id+k))return;FETCH.add(v.id+k);try{v.got.set(k,await file(v.url,v.more[k]))}catch{}FETCH.delete(v.id+k)}
/* mp3 pieces carry a little silence at both ends: find where the sound really starts and stops */
async function sound(v,k){let b=v.snd.get(k);if(b)return b;const raw=k in v.core?v.bin.slice(v.core[k][0],v.core[k][0]+v.core[k][1]):v.got.get(k).slice(0);
 const a=await new Promise((o,n)=>AC.decodeAudioData(raw,o,n)),d=a.getChannelData(0);let i=0,j=d.length-1;while(i<j&&Math.abs(d[i])<.008)i++;while(j>i&&Math.abs(d[j])<.006)j--;b={a,o:Math.max(0,i/a.sampleRate-.008),l:0};b.l=Math.min(a.duration-b.o,j/a.sampleRate-b.o+.03);
 v.snd.set(k,b);if(v.snd.size>70)v.snd.delete(v.snd.keys().next().value);return b}
function hush(){turnNo++;clearTimeout(tailT);src.forEach(x=>{try{x.stop()}catch{}});if(src.length)faEnd=0;src=[]}
window.hushVoice=hush;
const vary=k=>{const g=k.slice(1),n=LINES[g];if(!n)return k;let i=Math.floor(Math.random()*n);if(n>1&&i===last[g])i=(i+1)%n;last[g]=i;return k+i};
/* a short breath between sentences, none inside "turn right onto Church Road" */
const gap=(a,b)=>a.endsWith('>')?.01:/^~/.test(a)&&/^~/.test(b)?.02:/^in \d|^in [aht]|^then$|minutes$|hours$/.test(a)?.05:.16;
async function speakIds(ids,tail,plainText){hush();const me=turnNo,v=V;window.speechSynthesis?.cancel();audio();
 if(AC?.state!=='running'){await Promise.race([AC?.resume?.(),new Promise(r=>setTimeout(r,250))]).catch(()=>{});if(me!==turnNo)return;if(AC?.state!=='running')return phone(plainText)}
 faEnd=AC.currentTime+.6;let B;try{B=await Promise.all(ids.map(k=>sound(v,k)))}catch(e){console.warn(e);faEnd=0;return me===turnNo&&phone(plainText)}
 if(me!==turnNo)return;let t=AC.currentTime+.04;ids.forEach((k,i)=>{const s=AC.createBufferSource(),g=AC.createGain();const z=t+B[i].l;g.gain.setValueAtTime(1.4,t);g.gain.setValueAtTime(1.4,Math.max(t,z-.02));g.gain.linearRampToValueAtTime(0,z);s.buffer=B[i].a;s.connect(g).connect(AC.destination);s.start(t,B[i].o,B[i].l);src.push(s);t+=B[i].l+(ids[i+1]?gap(k,ids[i+1]):0)});
 faEnd=t+(tail?.25:0);if(tail)tailT=setTimeout(()=>me===turnNo&&!S.mute&&enName(tail,true),Math.max(0,t-AC.currentTime)*1000)}
const phone=say;
say=t=>{hush();if(S.vlang==='fa'||!S.voice||S.mute)return;if(!on())return phone(t);
 const again=Date.now()-lastMiss<60000;let p=null;try{p=VoiceTalk.plan(t,route?.steps||[],faStep,k=>ready1(k),{again,tag:Math.random()<.3})}catch(e){console.warn(e)}
 if(!p)return phone(t);if(p.ids.includes('*missed'))lastMiss=Date.now();
 speakIds(p.ids.map(vary),p.tail,t)};
const stopFa=sayFa;sayFa=(...a)=>{hush();stopFa(...a)};
$('snd').addEventListener('click',()=>S.mute&&hush());for(const id of['mic','earAgain','lang0','lang1'])$(id)?.addEventListener('click',hush);
/* fetch the names on the route as soon as there is one, and load a character that failed to load before */
setInterval(()=>{if(S.vlang==='fa')return;if(S.char&&V?.id!==S.char){if(Date.now()>retry){retry=Date.now()+15000;loadVoice(S.char).catch(()=>{})}return}
 if(!on()||!route||route===seen&&V===seenV)return;seen=route;seenV=V;VoiceTalk.need(route,has).slice(0,90).reduce((p,k)=>p.then(()=>bring(k)),Promise.resolve())},400);

/* ---------- picker in Settings ---------- */
document.head.insertAdjacentHTML('beforeend','<style>#cast{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#cast button{background:var(--road2);border:3px solid #0000;border-radius:14px;padding:8px 4px;font-size:16px;font-weight:700;line-height:1.15;display:grid;justify-items:center;align-content:start;gap:6px}#cast .on{border-color:rgb(var(--n));background:var(--line)}#cast svg{width:72px;height:72px;border-radius:50%}.fa .enonly{display:none}</style>');
$('lang1').insertAdjacentHTML('afterend','<div class="enonly"><h3>Who gives directions</h3><div id="cast" role="group" aria-label="Who gives directions"></div></div>');
const paint=()=>$('cast').querySelectorAll('button').forEach(b=>{const y=b.dataset.c===(S.char||'');b.classList.toggle('on',y);b.setAttribute('aria-pressed',y)});
$('cast').innerHTML=[{id:'',name:'Phone voice',svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#5b6b70"/><rect x="32" y="18" width="36" height="64" rx="7" fill="#fff"/><rect x="37" y="26" width="26" height="42" fill="#5b6b70"/><circle cx="50" cy="75" r="3" fill="#5b6b70"/></svg>'},...CAST].map(c=>`<button type="button" data-c="${c.id}">${c.svg}<span>${c.name}</span></button>`).join('');
$('cast').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const id=b.dataset.c;audio();hush();window.speechSynthesis?.cancel();S.char=id;save('set',S);paint();loud();
 if(!id){V=null;if(S.mute)return toast('Sound is off');return phone('In 500 feet, turn right onto Church Road')}
 const n=CAST.find(c=>c.id===id).name;if(V?.id!==id)toast('Getting '+n+' ready');
 try{await loadVoice(id)}catch{return S.char===id&&toast('Couldn’t load '+n+'. The phone voice will talk until it does.')}
 if(S.char!==id||V?.id!==id)return;if(S.mute)return toast('Sound is off');speakIds(['*hello'],'','In 500 feet, turn right onto Church Road')};
paint();
window.VOICE={get v(){return V},plan:t=>VoiceTalk.plan(t,route?.steps||[],faStep,ready1,{})};
})();
