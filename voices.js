"use strict";
/* Voice characters. Each one is a set of recorded lines in voices/<id>/: core.bin holds the driving phrases and is loaded when
   the character is picked; more.bin holds street names, routes, exits and minutes, and only the ones on the route are fetched.
   The app hands over the same English sentence it gives the phone's voice. This file cuts it into recorded pieces.
   While a character is picked nobody else speaks: a street name that wasn't recorded is left out (the sign shows it) and the
   direction is still given. Every spoken line, in both languages, goes through one queue here, so lines don't cut into each
   other and a direction isn't said twice when the route is worked out again. */
const VoiceTalk=(()=>{
const FULL={rd:'road',st:'street',dr:'drive',blvd:'boulevard',pkwy:'parkway',hwy:'highway',ave:'avenue',av:'avenue',ct:'court',ln:'lane',cir:'circle',pl:'place',ter:'terrace',sq:'square',cres:'crescent',xing:'crossing',pt:'point',expy:'expressway',fwy:'freeway',byp:'bypass',trl:'trail',plz:'plaza',tpke:'turnpike',nw:'northwest',ne:'northeast',sw:'southwest',se:'southeast'},COMP={n:'north',s:'south',e:'east',w:'west'};
const street=t=>{const w=t.toLowerCase().replace(/[’]/g,"'").replace(/\./g,'').trim().split(/\s+/);return w.map((x,i)=>i&&FULL[x]||(w.length>1&&(i===0||i===w.length-1)&&COMP[x])||x).join(' ')};
/* one road name into recorded pieces, or null */
function name(t,has){const out=[];let m=t.match(/^\s*exit (\d+)\s*([a-f])?\b[\s,:-]*/i);if(m){/* 7A and 7B are different exits: without a recording of the whole thing the number is left out */const k='~exit '+m[1]+(m[2]||'').toLowerCase();if(has(k))out.push(k);t=t.slice(m[0].length);if(!t.trim())return out.length?out:null}
 let road=null;const RT=/^(I|Interstate|VA|US|MD|DC|SR|CR|State Route|Route|US Highway|US Route)[ -]?(\d+)\s*(north|south|east|west|n|s|e|w)?\b/i;for(const p of t.split(/[\/;,]/)){const s=street(p);if(!s||RT.test(p.trim()))continue;
  for(const k of[s,s.replace(/ (north|south|east|west|northwest|northeast|southwest|southeast)$/,''),s.replace(/^(north|south|east|west) /,'')])if(has('~'+k)){road=road||['~'+k];break}
  if(road)break}
 if(!road)for(const p of t.split(/[\/;,]/)){const r=p.trim().match(RT);if(!r)continue;const k=(/^i/i.test(r[1])?'~i ':'~route ')+r[2],d=r[3]&&(COMP[r[3].toLowerCase()]||r[3].toLowerCase());if(has(k)){road=[k,...(d?['~'+d]:[])];break}}
 return road?[...out,...road]:out.length?out:null}
/* "in 2.3 miles" -> the nearest recorded distance, or null */
const DIST=/^in (\d[\d.]*|a|half|three)\b.*(mile|miles|feet|meters|kilometers)$/;
function far(c,has){if(has(c))return c;const m=c.match(/^in ([\d.]+) (miles?|feet|meters|kilometers)$/);if(!m)return null;const u=m[2].replace(/^mile$/,'miles');let best=null,b=1e9;
 for(const n of u==='feet'||u==='meters'?[50,100,200,300,400,500,600,700,800,900]:[1,1.5,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,25,30,35,40,45,50,60,70,80]){const k=u==='miles'&&n===1?'in 1 mile':`in ${n} ${u}`,x=Math.abs(n-m[1]);if(x<b&&has(k)){b=x;best=k}}return best}
const short=t=>t.replace(/\s+(?:onto|toward|to stay on)\b.*$/i,'').replace(/\.$/,'');/* the same as bare() in index.html */
/* sentence -> {ids, lost}: recorded pieces, and the parts that have no recording. null when nothing useful is left */
function plan(t,steps,kind,has,o={}){const used=[],lost=[];t=' '+t.replace(/[’]/g,"'").trim();
 for(let g=0;g<3;g++){let best=null;for(const s of steps){if(s.icon==='arrive')continue;const y=(s.text||'').replace(/[’]/g,"'").trim();/* a line that already holds three facts leaves the street out: "turn left" */for(const x of s.at>2?[y,short(y)]:[y]){if(x.length<4)continue;const i=t.toLowerCase().indexOf(x.toLowerCase());if(i>=0&&/[\s,]/.test(t[i-1]||' ')&&(!best||x.length>best.x.length))best={s,x,i,cut:x!==y}}}if(!best)break;used.push(best);t=t.slice(0,best.i)+'\u0001'+(used.length-1)+'\u0001'+t.slice(best.i+best.x.length)}
 const ids=[];let start=false,plain=true,turn=0;
 for(let c of t.split(/[.,?!]+(?=\s|$)|\s+(?=\u0001)|(?<=\u0001)\s+/)){c=c.trim().toLowerCase();if(!c)continue;
  const m=c.match(/^\u0001(\d)\u0001$/);
  if(m){const{s,cut}=used[+m[1]],k='@'+kind(s);if(s.at<=2){ids.push('*start');start=true;continue}turn++;
   const nm=s.name&&s.name!==s.text&&!/^(destination|turn|keep|take|go|head|continue|make|bear|merge)\b/i.test(s.name)?s.name:'',p0=nm?name(cut?(nm.match(/^\s*exit \d+\s*[a-f]?\b/i)||[''])[0]:nm,has):null,p=p0;
   if(nm&&!p&&!cut)lost.push(nm);if(!has(k)){lost.push(s.text);continue}
   if(p){ids.push(!/^~exit/.test(p[0])&&has(k+'>')?k+'>':k,...p);continue}
   ids.push(k);continue}
  if(c==='starting route'){ids.push('*start');start=true;continue}
  if(c==='new route'){ids.push(o.again||!has('*missed0')?'new route':'*missed');continue}
  if(c==='switching to a faster route'){ids.push('*faster');continue}
  if(c==='are the police still there'){ids.push('*still');continue}
  if(c==='you have arrived'){ids.push('*arrive');continue}
  if(/^(you marked a )?cop ahead$/.test(c)){ids.push('*cop');continue}
  if(/ camera ahead$/.test(c)&&c!=='plate camera ahead'){ids.push('*camera');continue}
  let e=c.match(/^(?:(\d+) hours )?(\d+) minutes to your destination$/);
  if(e){const k=eta((e[1]||0)*60+ +e[2]);if(k.every(has))ids.push(...k,'to your destination');continue}
  e=c.match(/^head toward (.+)$/);if(e&&!has(c)){const p=name(e[1],has);if(p)ids.push('head toward>',...p);else{ids.push('head toward the road');lost.push(e[1])}continue}
  /* "your destination is in 300 meters", "crash in 2 miles", "exit 45 closed" */
  if(!has(c)){const q=far(c,has);if(q){ids.push(q);continue}
   if((e=c.match(/^(your destination is|.+?) (in (?:\d|a |half|three).+)$/))){const d=far(e[2],has),h=has(e[1])?e[1]:e[1]+' ahead';if(d&&has(h)){ids.push(h,d);continue}}
   if((e=c.match(/^exit (\d+) ?([a-f])? (closed|is narrow)$/))){const k='~exit '+e[1]+(e[2]||''),z=e[3]==='closed'?'is closed':e[3];if(has(k)&&has(z)){ids.push(k,z);continue}}
   /* a direction that isn't on the route list any more: at least which way */
   if((e=c.match(/^(turn|bear|keep|take|exit|continue|go|head|drive|merge)\b(?:.*?\b(left|right)\b)?(?:.*?\b(?:onto|on|toward) (?!the )(.+))?/))){const k='@'+(e[1]==='merge'?'merge':e[2]?({bear:'s',keep:'k',take:'e',exit:'e'}[e[1]]||'')+e[2]:'straight'),p=e[3]?name(e[3],has):null;if(has(k)&&(e[2]||!/^(take|exit|turn)$/.test(e[1]))){turn++;ids.push(p&&has(k+'>')?k+'>':k,...(p||[]));if(!p)lost.push(c);continue}}
   lost.push(c);continue}
  if(/lane|destination|moving/.test(c))plain=false;ids.push(c)}
 /* a distance or an opening word on its own says nothing */
 if(!ids.some(k=>!DIST.test(k)&&k!=='then'))return null;
 /* which side it is on comes before the arrival line, which may run long */
 const a=ids.indexOf('*arrive');if(a>=0&&a<ids.length-1)ids.push(...ids.splice(a,1));
 if(o.tag&&turn===1&&plain&&/^in /.test(ids[0]))ids.push('*tag');
 return{ids,lost}}
/* time to say: exact up to 20 minutes, then to the nearest 5 */
const eta=m=>{if(m>20)m=Math.round(m/5)*5;const h=Math.floor(m/60);m%=60;return[...(h?[h+' hours']:[]),...(m?[m+' minutes']:[])]};
/* everything on a route worth fetching ahead of time */
function need(r,has){const o=new Set;for(const s of r.steps){if(s.name)(name(s.name,has)||[]).forEach(k=>o.add(k))}eta(Math.max(1,Math.round(r.dur/60))).forEach(k=>o.add(k));return[...o].filter(has)}
return{plan,name,need,street,far,DIST}})();
if(typeof module!=='undefined')module.exports=VoiceTalk;
else(()=>{
const CAST=[
{"id": "roxy", "name": "Roxy", "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><rect width=\"100\" height=\"100\" fill=\"#d8674a\"/><path d=\"M14 70Q6 14 50 12 94 14 86 70 84 90 70 88H30Q16 90 14 70z\" fill=\"#7a1f4f\"/><path d=\"M34 100V80h32v20z\" fill=\"#b87848\"/><path d=\"M34 82q16 12 32 0v6q-16 10-32 0z\" fill=\"#0002\"/><ellipse cx=\"50\" cy=\"56\" rx=\"27\" ry=\"30\" fill=\"#b87848\"/><circle cx=\"38\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><circle cx=\"62\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><path d=\"M42 74q8 6 16 0\" fill=\"none\" stroke=\"#6b2a22\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M24 46Q26 24 50 24 74 24 76 46 58 40 50 32 42 42 24 46z\" fill=\"#7a1f4f\"/><g fill=\"none\" stroke=\"#e8b93c\" stroke-width=\"3\"><circle cx=\"20\" cy=\"72\" r=\"6\"/><circle cx=\"80\" cy=\"72\" r=\"6\"/></g></svg>"},
{"id": "willow", "name": "Willow", "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><rect width=\"100\" height=\"100\" fill=\"#5aa6b8\"/><path d=\"M18 92Q12 20 50 19 88 20 82 92L72 92Q80 50 66 36 44 40 31 37 21 54 28 92z\" fill=\"#b98246\"/><path d=\"M34 100V80h32v20z\" fill=\"#f6d9c0\"/><path d=\"M34 82q16 12 32 0v6q-16 10-32 0z\" fill=\"#0002\"/><ellipse cx=\"50\" cy=\"56\" rx=\"27\" ry=\"30\" fill=\"#f6d9c0\"/><circle cx=\"38\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><circle cx=\"62\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><path d=\"M42 74q8 6 16 0\" fill=\"none\" stroke=\"#6b2a22\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M24 46Q26 24 50 24 74 24 76 46 66 34 50 28 34 34 24 46z\" fill=\"#b98246\"/><path d=\"M24 40q26-10 52 0\" stroke=\"#7fc6b2\" stroke-width=\"5\" fill=\"none\"/></svg>"},
{"id": "skip", "name": "Captain Skip", "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><rect width=\"100\" height=\"100\" fill=\"#d8674a\"/><path d=\"M34 100V80h32v20z\" fill=\"#f2c9a5\"/><path d=\"M34 82q16 12 32 0v6q-16 10-32 0z\" fill=\"#0002\"/><ellipse cx=\"50\" cy=\"56\" rx=\"27\" ry=\"30\" fill=\"#f2c9a5\"/><circle cx=\"38\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><circle cx=\"62\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><path d=\"M42 74q8 6 16 0\" fill=\"none\" stroke=\"#6b2a22\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M18 36Q20 12 50 12 80 12 82 36z\" fill=\"#1d3a63\"/><path d=\"M22 36h56q2 8-4 8-24-6-48 0-6 0-4-8z\" fill=\"#0e2038\"/><path d=\"M38 26h24\" stroke=\"#e8b93c\" stroke-width=\"4\"/><path d=\"M26 48h48v6q-2 10-12 10-9 0-11-10h-2q-2 10-11 10-10 0-12-10z\" fill=\"#14181a\"/></svg>"},
{"id": "jojo", "name": "Jojo", "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><rect width=\"100\" height=\"100\" fill=\"#e8b93c\"/><path d=\"M10 40a16 16 0 0 1 26-14h28a16 16 0 0 1 26 14 14 14 0 0 1-18 12H28a14 14 0 0 1-18-12z\" fill=\"#e2702d\"/><path d=\"M34 100V80h32v20z\" fill=\"#f2c9a5\"/><path d=\"M34 82q16 12 32 0v6q-16 10-32 0z\" fill=\"#0002\"/><ellipse cx=\"50\" cy=\"56\" rx=\"27\" ry=\"30\" fill=\"#f2c9a5\"/><circle cx=\"38\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><circle cx=\"62\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><path d=\"M42 74q8 6 16 0\" fill=\"none\" stroke=\"#6b2a22\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M23 46Q24 22 50 22 76 22 77 46 60 36 50 36 40 36 23 46z\" fill=\"#e2702d\"/></svg>"},
{"id": "kai", "name": "Kai", "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><rect width=\"100\" height=\"100\" fill=\"#5aa6b8\"/><path d=\"M16 82Q8 18 50 16 92 18 84 82L74 84Q80 50 66 38H34Q20 50 26 84z\" fill=\"#e3bd62\"/><path d=\"M34 100V80h32v20z\" fill=\"#b87848\"/><path d=\"M34 82q16 12 32 0v6q-16 10-32 0z\" fill=\"#0002\"/><ellipse cx=\"50\" cy=\"56\" rx=\"27\" ry=\"30\" fill=\"#b87848\"/><circle cx=\"38\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><circle cx=\"62\" cy=\"54\" r=\"3.500\" fill=\"#1c1714\"/><path d=\"M42 74q8 6 16 0\" fill=\"none\" stroke=\"#6b2a22\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M23 48Q24 24 54 24 78 26 77 48 66 34 46 34 36 44 23 48z\" fill=\"#e3bd62\"/><path d=\"M30 86q20 12 40 0\" stroke=\"#fff\" stroke-width=\"4\" stroke-dasharray=\"1 7\" stroke-linecap=\"round\" fill=\"none\"/></svg>"}];
const VER='3',OLD=['2'],LINES={start:3,missed:3,arrive:3,cop:2,camera:2,tag:5,faster:1,still:1},last={};
let V=null,src=[],turnNo=0,lastMiss=0,seen=null,seenV=null;
const on=()=>S.vlang!=='fa'&&V&&V.id===S.char;
const box=async(v=VER)=>{try{return await caches.open('voices'+v)}catch{return null}};
/* saved on the phone after the first download, so the voice works without signal */
async function file(u,range,ver=VER){const key=u+(range?'&r='+range[0]:''),c=await box(ver);try{const h=await c?.match(key);if(h)return await h.arrayBuffer()}catch{}
 const r=await fetch(u,range?{headers:{Range:`bytes=${range[0]}-${range[0]+range[1]-1}`}}:{});if(!r.ok)throw new Error('voice '+r.status);let b=await r.arrayBuffer();if(range&&r.status===200)b=b.slice(range[0],range[0]+range[1]);
 try{await c?.put(key,new Response(b.slice(0)))}catch{}return b}
let loading='',retry=0;
async function loadVoice(id){if(V?.id===id)return V;if(loading===id)return null;loading=id;const at=(f,n)=>`voices/${id}/${f}?v=${n}`,get=async n=>{const[ix,bin]=await Promise.all([file(at('index.json',n),null,n),file(at('core.bin',n),null,n)]);return{id,...JSON.parse(new TextDecoder().decode(ix)),bin,got:new Map,snd:new Map,url:at('more.bin',n),ver:n}};
 try{let v=null;try{v=await get(VER)}catch(e){/* no signal right after an update: the copy from before still works */for(const n of OLD)if(!v&&await caches?.has('voices'+n).catch(()=>false)&&await(await box(n))?.match(at('core.bin',n)))v=await get(n).catch(()=>null);if(!v)throw e}
  if(v.ver===VER)for(const n of OLD)caches?.delete('voices'+n).catch(()=>{});if(S.char===id)V=v;return v}finally{loading=''}}
const has=k=>k in V.core||k in V.more,ready1=k=>k in V.core||V.got.has(k);
const FETCH=new Set;
async function bring(k){const v=V;if(!v||v.got.has(k)||!(k in v.more)||FETCH.has(v.id+k))return;FETCH.add(v.id+k);try{v.got.set(k,await file(v.url,v.more[k],v.ver))}catch{}FETCH.delete(v.id+k)}
/* mp3 pieces carry a little silence at both ends: find where the sound really starts and stops */
async function sound(v,k){let b=v.snd.get(k);if(b)return b;const raw=k in v.core?v.bin.slice(v.core[k][0],v.core[k][0]+v.core[k][1]):v.got.get(k).slice(0);
 const a=await new Promise((o,n)=>AC.decodeAudioData(raw,o,n)),d=a.getChannelData(0);let i=0,j=d.length-1;while(i<j&&Math.abs(d[i])<.008)i++;while(j>i&&Math.abs(d[j])<.006)j--;b={a,o:Math.max(0,i/a.sampleRate-.008),l:0};b.l=Math.min(a.duration-b.o,j/a.sampleRate-b.o+.03);
 v.snd.set(k,b);if(v.snd.size>70)v.snd.delete(v.snd.keys().next().value);return b}
const vary=k=>{const g=k.slice(1),n=LINES[g];if(!n)return k;let i=Math.floor(Math.random()*n);if(n>1&&i===last[g])i=(i+1)%n;last[g]=i;return k+i};
/* a short breath between sentences, none inside "turn right onto Church Road" */
const gap=(a,b)=>a.endsWith('>')?.01:/^~/.test(a)&&/^~/.test(b)?.02:/^in \d|^in [aht]|^then$|minutes$|hours$/.test(a)?.05:.16;
/* ---------- one line at a time ---------- */
const phone=say,farsi=sayFa,clockMs=()=>Date.now();
let Q=[],cur=null,timer=0,said4=[],told5=0;
/* stops everything. ms: how fast the sound goes down, so that it never clicks */
function quiet(ms=0){turnNo++;const x=src;src=[];if(x.length){faEnd=0;x.forEach(({s,g})=>{try{if(ms&&AC.state==='running'){const t=AC.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(1.4,t);g.gain.linearRampToValueAtTime(0,t+ms/1000);s.stop(t+ms/1000+.01)}else s.stop()}catch{}})}
 if(cur&&cur.how!=='char')window.speechSynthesis?.cancel();if(cur?.how==='fa')farsi([]);cur=null}
function hush(){Q=[];quiet(60)}
window.hushVoice=hush;
/* what kind of line it is, and which spot on the road it is about */
const FAR=/^(?:Your exit is next\. )?In (?:\d|a |half|three)/i,FD=/^(f|m|mi|km)\d+$/,ALERT=/^(police|cam|trap|turn|drop|seen|still|rail|school|bump)$/;
function look(x){const n=driving&&route?nextStep():null,own=n&&(x.fa?x.ids.includes(faStep(n))||n.icon==='arrive'&&x.ids.includes('near'):n.icon==='arrive'?/^(You are arriving|Your destination is in)/.test(x.t):n.text&&(x.t.toLowerCase().includes(n.text.toLowerCase())||x.early!==undefined&&x.t.toLowerCase().includes(bare(n.text).toLowerCase())));
 if(x.fa?x.ids[0]==='arrive':/^You have arrived/.test(x.t))x.k='end';
 else if(x.fa?/^(reroute|faster)$/.test(x.ids[0]):/^(New route|Switching to)/.test(x.t))x.k='route';
 else if(x.fa?x.ids.some(i=>/^(min|h)\d|^go$/.test(i))&&!own||x.ids[0]==='go':/ to your destination\.$/.test(x.t))x.k='start';
 else if(own){x.k='turn';x.far=x.early??(x.fa?x.ids.some(i=>FD.test(i)):FAR.test(x.t)||/^Your destination is in/.test(x.t));x.p=at(n.at).q;x.kind=faStep(n);x.d=n.at-pn;x.n=n}
 else if(x.fa?/^slow/.test(x.ids[0]):/^Slow down to /.test(x.t))x.k='slow';
 else x.k=driving&&(x.fa?!ALERT.test(x.ids[0]):/\bUse the |^Skip the next/.test(x.t))?'lane':'note';
 return x}
const WAIT={slow:4000,note:9000,lane:5000,route:9000,start:12000,end:15000,turn:12000},RANK={slow:4.5,end:6,start:4,route:3,lane:1,turn:2,note:0},rank=x=>x.k==='turn'&&!x.far?5:RANK[x.k];
/* the same line again: the route was worked out again, in silence, and everything on it counts as new. The driver has heard it */
function heard(x){const n=clockMs();said4=said4.filter(h=>n-h.at<120000);
 if(x.k==='turn')return said4.some(h=>h.k==='turn'&&h.kind===x.kind&&dist(h.p,x.p)<45&&(h.far?x.far&&n-h.at<45000&&x.d>h.d*(h.r!==route&&h.d<1000?.3:.6):n-h.at<20000));
 const w=x.k==='start'?3000:x.k==='route'?20000:x.k==='lane'?30000:15000,same=h=>x.k==='lane'?core(h)===core(x):x.k==='route'||txt(h)===txt(x);return said4.some(h=>h.k===x.k&&n-h.at<w&&same(h))}
const txt=x=>x.t||x.ids.join(),core=x=>x.fa?x.ids.filter(i=>!FD.test(i)).join():x.t.replace(/\bin (\d[\d.]*|a|half|three)\b[^,.]*(mile|miles|feet|meters|kilometers)\b/ig,'');
function add(x){x.early=window.EARLY;look(x);if(heard(x))return;if(x.k==='start')said4=[];x.at=clockMs();
 if(x.k==='end')Q=[];else if(x.k==='turn')Q=Q.filter(q=>q.k!=='turn'&&q.k!=='lane');else Q=Q.filter(q=>q.k!==x.k||x.k==='note'&&txt(q)!==txt(x)).slice(-3);
 Q.push(x);if(!timer)timer=setTimeout(pump,20)}
/* a line that waited is checked against where the car is now. false: too late for it */
function still(x){if(x.k==='end'||x.k==='show')return clockMs()-x.at<WAIT.end;if(clockMs()-x.at>WAIT[x.k])return false;if(x.k==='note')return true;/* the car has slowed down by now */if(x.k==='slow')return!!window.BENDS?.live();if(!driving||!route)return false;
 if(x.k!=='turn')return true;const n=nextStep();if(!n||faStep(n)!==x.kind||dist(at(n.at).q,x.p)>45)return false;const d=n.at-pn;
 if(x.far){if(d<Math.max(35,spd*5))return false;/* it is closer by now: say the distance that is left */
  if(Math.abs(d-x.d)>25){if(x.fa)x.ids=x.ids.map(i=>FD.test(i)?faDist(d):i);else x.t=x.t.replace(/\bin (\d[\d.]*|a|half|three)\b[^,.]*(mile|miles|feet|meters|kilometers)\b/i,m=>m.slice(0,3)+sayD(d))}}
 x.d=d;return true}
const soon=()=>{const n=driving&&route&&spd>3?nextStep():null,d=n?n.at-pn:1e9,near=Math.max(35,spd*5);return d<near+spd*3&&!said4.some(h=>h.k==='turn'&&!h.far&&dist(h.p,at(n.at).q)<45&&clockMs()-h.at<60000)};
/* seconds of talking left */
function left(){if(!cur)return 0;const n=clockMs();if(n>cur.max)return 0;
 if(cur.how==='char')return cur.end==null?.5:AC.state==='running'?Math.max(0,cur.end-AC.currentTime):.3;
 const on=window.speechSynthesis?.speaking||window.speechSynthesis?.pending||cur.how==='fa'&&AC?.currentTime<cur.fe;if(on)cur.on=n;return on||n-Math.max(cur.at,cur.on||0)<(cur.on?200:450)?Math.max(.2,(cur.est-n)/1000):0}
function pump(){timer=0;let l=left();if(cur&&!l)cur=null;Q=Q.filter(still);Q.sort((a,b)=>rank(b)-rank(a)||a.at-b.at);
 let x=Q[0];if(x&&rank(x)===5&&Q.some(q=>q.k==='route'))Q=Q.filter(q=>q.k!=='route');
 /* a turn that is here now can't wait for a joke or a warning to end. It waits for as long as there is time before the corner */
 if(x&&cur&&(rank(x)>=5||x.k==='slow'&&cur.k!=='turn')&&cur.k!=='show'){const time=x.k==='slow'?.6:x.k==='end'?1.5:spd<1.5?8:Math.max(.3,Math.min(4,x.d/spd-1.8));if(l>time){quiet(90);l=0;x.at=clockMs();timer=setTimeout(pump,110);return}}
 /* a warning doesn't start right before a turn is due to be said */
 if(x&&!cur&&(x.k==='note'||x.k==='lane')&&soon())x=null;
 if(x&&!cur&&(x.fa||!S.char||ready())){Q.shift();play(x)}
 if(Q.length&&AC?.state==='running')faEnd=Math.max(faEnd,AC.currentTime+.25);
 if(cur||Q.length)timer=setTimeout(pump,60)}
/* the character is still loading, or the phone has paused the sound: wait a moment. Nobody else takes over */
function ready(){if(!on()){if(V?.id!==S.char&&!loading&&clockMs()>retry){retry=clockMs()+5000;loadVoice(S.char).catch(()=>warn('isn’t loaded yet. Check your signal'))}return false}
 if(AC?.state==='running')return true;audio();if(clockMs()-Q[0].at>1500)warn('is paused. Tap the screen');return false}
function warn(t){if(clockMs()-told5<60000)return;told5=clockMs();const n=CAST.find(c=>c.id===S.char)?.name;if(n)toast(n+' '+t)}
function play(x){if(x.k==='show')hush();const n=clockMs(),len=x.fa?x.ids.length*1100:(x.t||'').length*75;cur={k:x.k,x,at:n,est:n+len+500,max:n+len*2+6000,how:x.fa?'fa':x.ids||S.char?'char':'phone'};if(x.k!=='show'){said4.push({...x,at:n,r:route});window.DREC?.voice(x)}if(!timer)timer=setTimeout(pump,60);
 if(cur.how==='fa'){farsi(x.ids,x.name);if(cur)cur.fe=faEnd;return}if(cur.how==='phone')return phone(x.t);
 let ids=x.ids;if(!ids){/* "new route" with a joke, unless a turn comes right after it */const again=n-lastMiss<60000||x.k==='route'&&Q.some(q=>q.k==='turn'&&q.d<Math.max(120,spd*12));let p=null;
  try{p=VoiceTalk.plan(x.t,[...(route?.steps||[]),...(x.n?[x.n]:[])],faStep,ready1,{again,tag:!Q.length&&Math.random()<.3})}catch(e){console.warn(e)}
  if(p?.lost.length)console.info('not recorded:',p.lost.join(' | '));if(!p){if(x.k!=='turn')return void(cur=null);p={ids:['look at the map']}}
  if(p.ids.includes('*missed'))lastMiss=n;ids=p.ids.map(vary)}
 return speakIds(ids.filter(ready1))}
async function speakIds(ids){const me=++turnNo,v=V,c=cur;audio();if(!v||!ids.length)return void(cur=null);
 if(AC.state!=='running'){await Promise.race([AC.resume(),new Promise(r=>setTimeout(r,2000))]).catch(()=>{});if(me!==turnNo)return;if(AC.state!=='running'){warn('is paused. Tap the screen');cur=null;return}}
 faEnd=AC.currentTime+.6;let B=await Promise.all(ids.map(k=>sound(v,k).catch(e=>(console.warn(k,e),null))));if(me!==turnNo)return;
 ids=ids.filter((_,i)=>B[i]);B=B.filter(Boolean);let t=AC.currentTime+.04;
 ids.forEach((k,i)=>{const s=AC.createBufferSource(),g=AC.createGain();const z=t+B[i].l;g.gain.setValueAtTime(1.4,t);g.gain.setValueAtTime(1.4,Math.max(t,z-.02));g.gain.linearRampToValueAtTime(0,z);s.buffer=B[i].a;s.connect(g).connect(AC.destination);s.start(t,B[i].o,B[i].l);src.push({s,g});t+=B[i].l+(ids[i+1]?gap(k,ids[i+1]):0)});
 faEnd=c.end=t;c.max=clockMs()+(t-AC.currentTime)*1000+3000}
/* a call or Siri pauses the sound. What was planned must not start again in the middle when it comes back */
setInterval(()=>{if(!AC||!S.char||S.vlang==='fa')return;if(src.length&&cur?.how==='char'&&AC.state!=='running'&&cur.end!=null){const x=cur.x;quiet();/* a turn is said again from its start, with the distance that is left then */if(x.k==='turn'){said4.pop();Q.unshift(x);if(!timer)timer=setTimeout(pump,60)}}if(AC.state!=='running'&&!document.hidden&&driving)AC.resume().catch(()=>{})},400);
document.addEventListener('pointerdown',()=>{if(AC&&AC.state!=='running')audio()},{passive:true});
say=t=>{if(S.vlang==='fa'||!S.voice||S.mute)return;add({t})};
sayFa=(ids,name)=>{if(!S.voice||S.mute)return;add({fa:true,ids,name})};
$('snd').addEventListener('click',()=>S.mute&&hush());for(const id of['mic','earAgain','lang0','lang1'])$(id)?.addEventListener('click',()=>hush());
/* fetch the names on the route as soon as there is one, and load a character that failed to load before */
setInterval(()=>{if(S.vlang==='fa')return;if(S.char&&V?.id!==S.char){if(Date.now()>retry){retry=Date.now()+5000;loadVoice(S.char).catch(()=>{})}return}
 if(!on()||!route||route===seen&&V===seenV)return;seen=route;seenV=V;VoiceTalk.need(route,has).slice(0,120).reduce((p,k)=>p.then(()=>bring(k)),Promise.resolve())},400);

/* ---------- picker in Settings ---------- */
document.head.insertAdjacentHTML('beforeend','<style>#cast{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#cast button{background:var(--road2);border:3px solid #0000;border-radius:14px;padding:8px 4px;font-size:16px;font-weight:700;line-height:1.15;display:grid;justify-items:center;align-content:start;gap:6px}#cast .on{border-color:rgb(var(--n));background:var(--line)}#cast svg{width:72px;height:72px;border-radius:50%}.fa .enonly{display:none}</style>');
$('lang1').insertAdjacentHTML('afterend','<div class="enonly"><h3>Who gives directions</h3><div id="cast" role="group" aria-label="Who gives directions"></div></div>');
const paint=()=>$('cast').querySelectorAll('button').forEach(b=>{const y=b.dataset.c===(S.char||'');b.classList.toggle('on',y);b.setAttribute('aria-pressed',y)});
$('cast').innerHTML=[{id:'',name:'Phone voice',svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#5b6b70"/><rect x="32" y="18" width="36" height="64" rx="7" fill="#fff"/><rect x="37" y="26" width="26" height="42" fill="#5b6b70"/><circle cx="50" cy="75" r="3" fill="#5b6b70"/></svg>'},...CAST].map(c=>`<button type="button" data-c="${c.id}">${c.svg}<span>${c.name}</span></button>`).join('');
$('cast').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const id=b.dataset.c;audio();hush();window.speechSynthesis?.cancel();S.char=id;save('set',S);paint();loud();
 if(!id){V=null;if(S.mute)return toast('Sound is off');return play({k:'show',t:'In 500 feet, turn right onto Church Road'})}
 const n=CAST.find(c=>c.id===id).name;if(V?.id!==id)toast('Getting '+n+' ready');
 try{await loadVoice(id)}catch{return S.char===id&&toast('Couldn’t load '+n+'. Check your signal.')}
 if(S.char!==id||V?.id!==id)return;if(S.mute)return toast('Sound is off');play({k:'show',ids:['*hello']})};
paint();
window.VOICE={get v(){return V},plan:t=>VoiceTalk.plan(t,route?.steps||[],faStep,ready1,{}),
 /* a short line on its own, such as "Where to?" before the microphone opens. false when the phone's voice is the one picked */
 prompt(t){if(!on()||S.mute)return false;const p=VoiceTalk.plan(t,[],faStep,ready1,{});if(p){hush();play({k:'show',ids:p.ids})}return true},
 /* the phone app asks this when it is off the screen */
 alive:()=>!!on()&&AC?.state==='running',get queue(){return Q.map(x=>x.t||x.ids)}};
})();
