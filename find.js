/* Finding places: nearest-to-me search for anything typed or spoken, and the microphone.
   In a result, p is where to drive, s the building itself (null when only the street or area is known).
   Loaded after the main script in index.html and uses its helpers (pos, dist, get, overpass, pick, showList, FA).
   Everything stays inside this function so names can't clash with other files; only search() is shared. */

(()=>{
/* ---------- what people ask for ----------
   words | label | OpenStreetMap tags | what to ask TomTom | cuisine (only for kinds of food) */
const EAT=['amenity:restaurant','amenity:fast_food'],KINDS=[
 ['ev charg(?:er|ers|ing)(?: stations?)?|charging stations?|superchargers?','Charging station',['amenity:charging_station'],'electric vehicle station'],
 ['gas(?: ?stations?)?|petrol(?: stations?)?|fuel|filling stations?','Gas station',['amenity:fuel'],'petrol station'],
 ['pizza(?: place| shop)?s?|pizzerias?','Pizza',EAT,'pizza','pizza'],
 ['sushi(?: place| restaurant| bar)?s?|japanese(?: food| restaurants?)?|ramen','Japanese food',EAT,'japanese restaurant','japanese|sushi|ramen'],
 ['chinese(?: food| restaurants?)?','Chinese food',EAT,'chinese restaurant','chinese'],
 ['mexican(?: food| restaurants?)?|tacos?|burritos?','Mexican food',EAT,'mexican restaurant','mexican|taco|burrito'],
 ['indian(?: food| restaurants?)?','Indian food',EAT,'indian restaurant','indian'],
 ['thai(?: food| restaurants?)?','Thai food',EAT,'thai restaurant','thai'],
 ['korean(?: food| restaurants?| bbq)?','Korean food',EAT,'korean restaurant','korean'],
 ['vietnamese(?: food| restaurants?)?|pho','Vietnamese food',EAT,'vietnamese restaurant','vietnamese|pho'],
 ['italian(?: food| restaurants?)?|pasta','Italian food',EAT,'italian restaurant','italian|pasta'],
 ['(?:persian|iranian)(?: food| restaurants?)?|kabobs?|kebabs?','Persian food',EAT,'iranian restaurant','persian|iranian|kebab|kabob'],
 ['afghan(?: food| restaurants?)?','Afghan food',EAT,'afghan restaurant','afghan'],
 ['(?:greek|mediterranean)(?: food| restaurants?)?|gyros?','Mediterranean food',EAT,'mediterranean restaurant','greek|mediterranean|gyro'],
 ['burgers?(?: place| joint)?s?|hamburgers?','Burgers',EAT,'hamburgers','burger'],
 ['(?:fried )?chicken(?: place)?|wings','Chicken',EAT,'chicken restaurant','chicken|wings'],
 ['bbq|barbe[cq]ue','Barbecue',EAT,'barbecue restaurant','barbecue|bbq'],
 ['seafood(?: restaurants?)?','Seafood',EAT,'seafood restaurant','seafood|fish'],
 ['sandwich(?:es)?(?: shop)?|subs|deli','Sandwiches',EAT,'sandwich restaurant','sandwich|deli'],
 ['ice cream(?: shop| place)?|frozen yogurt','Ice cream',['amenity:ice_cream','shop:ice_cream'],'ice cream parlor'],
 ['do(?:ugh)?nuts?(?: shop)?','Donuts',['shop:pastry','shop:bakery','amenity:cafe','amenity:fast_food'],'donuts','donut|doughnut'],
 ['fast food','Fast food',['amenity:fast_food'],'fast food'],
 ['food|restaurants?|places? to eat|something to eat|lunch|dinner|breakfast|hungry','Restaurant',EAT,'restaurant'],
 ['coffee(?: ?shops?| place)?|cafes?|tea','Coffee',['amenity:cafe'],'coffee shop'],
 ['baker(?:y|ies)|bread','Bakery',['shop:bakery','shop:pastry'],'bakery'],
 ['convenience stores?|corner stores?','Convenience store',['shop:convenience'],'convenience store'],
 ['grocer(?:y|ies)(?: ?stores?| shopping)?|supermarkets?|food store','Grocery store',['shop:supermarket','shop:grocery'],'supermarket'],
 ['pharmac(?:y|ies)|drug ?stores?|medicine','Pharmacy',['amenity:pharmacy','shop:chemist'],'pharmacy'],
 ['urgent care|walk.?in clinics?|clinics?|doctors?(?: office)?','Clinic',['amenity:clinic','amenity:doctors','healthcare:clinic'],'urgent care'],
 ['hospitals?|emergency(?: room)?|e\\.?r\\.?','Hospital',['amenity:hospital'],'hospital'],
 ['dentists?','Dentist',['amenity:dentist'],'dentist'],
 ['vets?|veterinar(?:y|ian)s?|animal hospitals?','Vet',['amenity:veterinary'],'veterinarian'],
 ['(?:public )?(?:bath|rest|wash)rooms?|toilets?|somewhere to pee','Restroom',['amenity:toilets'],'public toilet'],
 ['atms?|cash machines?','ATM',['amenity:atm','amenity:bank'],'cash dispenser'],
 ['banks?','Bank',['amenity:bank'],'bank'],
 ['car ?wash(?:es)?','Car wash',['amenity:car_wash'],'car wash'],
 ['tires?(?: ?(?:shops?|stores?|repair))?|flat tire','Tire shop',['shop:tyres','shop:car_repair'],'tire service'],
 ['mechanics?|(?:auto|car) ?(?:repair|shops?|service)(?: shops?)?|oil changes?|body shops?','Car repair',['shop:car_repair'],'car repair'],
 ['auto ?parts?(?: ?stores?)?|car parts?','Auto parts',['shop:car_parts'],'automotive parts'],
 ['parking(?: ?(?:lots?|garages?|spots?))?|places? to park|somewhere to park','Parking',['amenity:parking'],'parking garage'],
 ['rest (?:areas?|stops?)','Rest area',['highway:rest_area','highway:services'],'rest area'],
 ['hotels?|motels?|places? to (?:sleep|stay)|somewhere to (?:sleep|stay)','Hotel',['tourism:hotel','tourism:motel'],'hotel'],
 ['airports?','Airport',['aeroway:aerodrome'],'airport'],
 ['(?:metro|subway|train) ?stations?|metro|subway station','Train station',['railway:station'],'railway station'],
 ['bus (?:stops?|stations?)','Bus stop',['highway:bus_stop','amenity:bus_station'],'bus stop'],
 ['police(?: ?stations?| department)','Police station',['amenity:police'],'police station'],
 ['fire ?stations?|fire department','Fire station',['amenity:fire_station'],'fire station'],
 ['post ?offices?','Post office',['amenity:post_office'],'post office'],
 ['ups(?: store)?|fedex|ship(?:ping)?(?: store| center)?','Shipping store',['shop:copyshop','amenity:post_office','office:courier'],'courier drop box','ups|fedex'],
 ['mosques?|masjids?','Mosque',['amenity:place_of_worship'],'mosque','mosque|masjid|islamic'],
 ['church(?:es)?','Church',['amenity:place_of_worship'],'church','church|chapel|baptist|methodist|lutheran|catholic'],
 ['schools?','School',['amenity:school'],'school'],
 ['librar(?:y|ies)','Library',['amenity:library'],'library'],
 ['dog parks?','Dog park',['leisure:dog_park'],'dog park'],
 ['playgrounds?','Playground',['leisure:playground'],'playground'],
 ['parks?','Park',['leisure:park'],'park'],
 ['gyms?|fitness(?: center)?','Gym',['leisure:fitness_centre'],'fitness club'],
 ['movies?(?: theaters?)?|cinemas?|theaters?','Movie theater',['amenity:cinema'],'cinema'],
 ['malls?|shopping (?:malls?|centers?)','Mall',['shop:mall'],'shopping center'],
 ['hardware ?stores?|home improvement','Hardware store',['shop:hardware','shop:doityourself'],'hardware store'],
 ['(?:cell ?)?phone (?:stores?|shops?|repair)','Phone store',['shop:mobile_phone'],'mobile phone shop'],
 ['electronics?(?: ?stores?)?','Electronics store',['shop:electronics'],'electronics store'],
 ['cloth(?:es|ing)(?: ?stores?| shopping)?','Clothing store',['shop:clothes'],'clothing shop'],
 ['barbers?(?: ?shops?)?|hair ?cuts?|hair ?dressers?|(?:hair )?salons?','Barber',['shop:hairdresser'],'hairdresser'],
 ['laundr(?:y|omats?)|dry ?cleaners?','Laundry',['shop:laundry','shop:dry_cleaning'],'laundry'],
 ['pet ?(?:stores?|shops?)','Pet store',['shop:pet'],'pet store'],
 ['flowers?(?: ?shops?)?|florists?','Florist',['shop:florist'],'florist'],
 ['liquor ?stores?|wine shops?|abc store','Liquor store',['shop:alcohol','shop:wine'],'liquor store'],
 ['bars?|pubs?','Bar',['amenity:bar','amenity:pub'],'bar'],
 ['car rentals?|rental cars?','Car rental',['amenity:car_rental'],'car rental'],
 ['dmv','DMV',['amenity:public_building','office:government'],'DMV','dmv|motor vehicle'],
 ['courthouses?','Courthouse',['amenity:courthouse'],'courthouse'],
].map(([w,label,tags,tom,food])=>({re:RegExp('(?:^|\\s)(?:'+w+')(?=\\s|$)','i'),label,tags,tom,food:food&&RegExp(food,'i'),osm:food}));
FAQ.unshift([/ایستگاه پلیس|کلانتری/,'police station'],[/پیتزا/,'pizza'],[/کارواش/,'car wash'],[/پنچر|لاستیک/,'tire shop'],[/تعمیرگاه|مکانیک/,'car repair'],[/دستشویی|توالت/,'restroom'],[/دندان/,'dentist'],[/آرایشگاه|سلمانی/,'barber'],[/آتش.?نشانی/,'fire station'],[/شارژ/,'charging station'],[/کلیسا/,'church'],[/سینما/,'movie theater'],[/بستنی/,'ice cream'],[/مترو|ایستگاه قطار/,'train station'],[/باشگاه/,'gym']);

/* spoken requests come as sentences: keep only the place */
const LEAD=/^(?:(?:hey|hi|ok|okay|please|um|uh|so|can (?:you|i|we)|do (?:you|i|we)|could you|will you|i(?: would|['’]d)? (?:want|need|like|have)(?: to)?|i['’]?m|i am|we need|let['’]?s|lets|take me|bring me|get me|give me|show me|drive(?: me)?|navigate|directions?|route|go(?:ing)?|get|head(?:ing)?|find(?: me)?|search(?: for)?|look(?:ing)?(?: for)?|where(?:['’]s| is| are)?|what(?:['’]s| is)|to|for|a|an|the|some|any)\s+)+/i;
const NEAR=/\b(?:nearest|closest|nearby|near ?by|near me|near here|close to me|close by|around me|around here|(?:to|by) me|next)\b/gi;
function plain(q){let t=q.replace(/[.?!،؟,]+\s*$/,'').trim();const near=NEAR.test(t);NEAR.lastIndex=0;const bare=t.replace(NEAR,' ').replace(/\s+/g,' ').trim();const cut=(' '+bare+' ').trimStart().replace(LEAD,'').replace(/\s+(?:please|right now|now)\s*$/i,'').trim();return{q:cut.length>1?cut:bare||t,near}}
const key=t=>t.toLowerCase().normalize('NFKD').replace(/^the\s+/,'').replace(/[^a-z0-9\u0600-\u06ff ]/g,'').trim(),glue=t=>key(t).replace(/ /g,'');
function kindOf(q){if(/^\d+\s+\S+/.test(q)&&!/^\d+ (?:hour|hr)/i.test(q))return null;const s=q.toLowerCase();let best=null;for(const k of KINDS){const m=s.match(k.re);if(m&&(!best||m[0].trim().length>best.len))best={k,len:m[0].trim().length,rest:s.replace(m[0],' ').replace(/\b(?:24|hours?|hr|open|cheap|good|best|store|shop|place|station|a|an|the|some)\b/g,' ').replace(/\s+/g,' ').trim()}}return best&&{...best.k,rest:best.rest}}

/* ---------- looking things up ---------- */
const pho=f=>{const p=f.properties,s=[p.housenumber,p.street].filter(Boolean).join(' ');return{n:p.name||s||p.city||'Unnamed place',named:!!p.name,no:p.housenumber||'',zip:p.postcode||'',a:[p.name?s:'',p.city||p.county,p.state].filter(Boolean).join(', '),p:f.geometry.coordinates,s:p.type&&p.type!=='house'?null:f.geometry.coordinates}};
async function kindPho(k,c){const u=(r,l)=>`https://photon.komoot.io/reverse?lat=${c[1].toFixed(5)}&lon=${c[0].toFixed(5)}&radius=${r}&limit=${l}&lang=en`+k.tags.map(t=>'&osm_tag='+encodeURIComponent(t)).join('');
 const j=await get(u(50,k.food?50:15),{},9000);return(j.features||[]).map(f=>({...pho(f),kind:1})).map(x=>x.named?x:{...x,a:[x.n,x.a].filter(Boolean).join(', '),n:k.label}).filter(x=>!k.food||k.food.test(x.n))}
async function kindTom(k,c){const e=encodeURIComponent,tom=r=>TT==='orbis'?`https://api.tomtom.com/maps/orbis/places/search/${e(k.tom)}.json?apiVersion=1&key=${e(KEY)}&lat=${c[1]}&lon=${c[0]}&radius=${r}&idxSet=POI&limit=40&language=en-US`:`https://api.tomtom.com/search/2/categorySearch/${e(k.tom)}.json?key=${e(KEY)}&lat=${c[1]}&lon=${c[0]}&radius=${r}&limit=40&language=en-US`;
 let o=[];for(const r of[6000,45000]){o=(await get(tom(r),{},9000)).results||[];if(o.length>3)break}
 return o.filter(r=>r.poi).map(r=>({n:r.poi.name,a:r.address.freeformAddress,p:r.entryPoints?.[0]?[r.entryPoints[0].position.lon,r.entryPoints[0].position.lat]:[r.position.lon,r.position.lat],s:[r.position.lon,r.position.lat],kind:1}))}
async function kindOver(k,c){const by={};k.tags.forEach(t=>{const[a,b]=t.split(':');(by[a]=by[a]||[]).push(b)});let o=[];
 for(const r of[8000,40000]){const w=`(around:${r},${c[1].toFixed(5)},${c[0].toFixed(5)})`,q=Object.entries(by).flatMap(([a,b])=>{const t=`nwr${w}[${a}~"^(${b.join('|')})$"]`;return k.osm?[`${t}[cuisine~"${k.osm}",i];`,`${t}[name~"${k.osm}",i];`]:[t+';']}).join('');
  o=await overpass(`[out:json][timeout:15];(${q});out center tags 300;`);if(o.length>2)break}
 return o.map(x=>{const t=x.tags||{},z=x.center||x;return{n:t.name||t.brand||t.operator||k.label,a:[[t['addr:housenumber'],t['addr:street']].filter(Boolean).join(' '),t['addr:city']].filter(Boolean).join(', '),p:[z.lon,z.lat],kind:1}}).filter(x=>x.p[0]!=null)}
const some=async L=>{const r=await Promise.allSettled(L);if(L.length&&r.every(x=>x.status==='rejected'))throw r[0].reason;return r.flatMap(x=>x.status==='fulfilled'?x.value:[])};
/* TomTom searches are a small monthly allowance: spend one on a finished search, or when the free service has nothing, not on every pause in typing */
async function byKind(k,c,go){let o=[],bad=0;try{o=await some([kindPho(k,c),...(KEY&&go?[kindTom(k,c)]:[]),...(k.food&&!(KEY&&go)?[kindOver(k,c)]:[])])}catch{bad=1}
 if(!o.length&&KEY&&!go)try{o=await kindTom(k,c);bad=0}catch{}
 if(!o.length&&(!k.food||(KEY&&go))){try{o=await kindOver(k,c);bad=0}catch{bad=1}}if(bad)throw Error('Failed');return o}
/* results stay in the country the car is in, unless it has nothing */
async function country(c){const o=load('cc',null);if(o&&dist(o.p,c)<60000)return CC=o.c;
 try{const j=await get(`https://photon.komoot.io/reverse?lat=${c[1].toFixed(4)}&lon=${c[0].toFixed(4)}&lang=en`,{},4000),k=(j.features?.[0]?.properties.countrycode||'').toUpperCase();if(k)save('cc',{c:k,p:c});CC=k}catch{CC=''}
 if(!CC&&c[0]>-125&&c[0]<-66&&c[1]>24.5&&c[1]<49)CC='US';return CC}
/* only a number so far: houses with that number close by, then a ZIP code. Never a guess from far away */
async function byNumber(q,c,go){const w=.45,e=encodeURIComponent,b=[c[0]-w*1.3,c[1]-w,c[0]+w*1.3,c[1]+w].map(v=>v.toFixed(3)).join(),cc=CC?'&countrycode='+CC:'',U=`https://photon.komoot.io/api/?q=${q}&lat=${c[1].toFixed(4)}&lon=${c[0].toFixed(4)}&lang=en`,ask=async u=>((await get(u,{},9000)).features||[]).map(pho);
 const jobs=[ask(U+'&limit=20&bbox='+e(b)).then(L=>L.filter(x=>x.no===q)),overpass(`[out:json][timeout:10];nwr(around:16000,${c[1].toFixed(5)},${c[0].toFixed(5)})["addr:housenumber"="${q}"]["addr:street"];out center tags 60;`).then(L=>L.map(x=>{const t=x.tags,z=x.center||x,s=q+' '+t['addr:street'];return{n:s,a:[t.name,t['addr:city'],t['addr:state']].filter(Boolean).join(', '),p:[z.lon,z.lat]}}))];
 if(q.length===5)jobs.push(ask(U+'&limit=10'+cc).then(L=>{const z=L.find(x=>x.n===q)||L.filter(x=>x.zip===q&&!x.no)[0];return z?[{n:'ZIP '+q,a:z.a,p:z.p,s:null,post:1}]:[]}));
 if(KEY&&go)jobs.push(sTom(q).then(L=>L.filter(x=>dist(c,x.p)<8e4&&(x.n.startsWith(q+' ')||(x.a||'').startsWith(q+' ')))));
 const o=await some(jobs);return o.filter((x,i)=>x.post||o.findIndex(y=>!y.post&&y.n===x.n&&dist(x.p,y.p)<400)===i)}
async function byName(q,c,go){const e=encodeURIComponent,u=`https://photon.komoot.io/api/?q=${e(q)}&lat=${c[1].toFixed(4)}&lon=${c[0].toFixed(4)}&lang=en`,addr=/^\d+\s+\S+/.test(q);
 const p=async()=>{const v=u+(addr?'&limit=15&location_bias_scale=0.1':'&limit=20&location_bias_scale=0.2'),o=(await get(v+(CC?'&countrycode='+CC:''))).features;return(o.length||!CC?o:(await get(v)).features).map(pho)};
 const census=()=>addr&&(go||q.length>9)?[sCen(q)]:[];
 if(KEY&&(go||(addr&&q.length>9)))try{const o=await sTom(q);if(o.length)return o}catch{}
 const o=await some([p(),...census()]);if(!o.length&&KEY&&!go)return sTom(q).catch(()=>o);return o}
const same=(a,b)=>glue(a.n)===glue(b.n)&&dist(a.p,b.p)<150;

/* One search for everything. Kinds of places and chains come nearest first; addresses and one-off names keep the best match first. */
async function search(q,goNow,cat){const n=++sN,voice=heard;q=q.trim();if(q.length<3&&!/^(er|tv)$/i.test(q))return showList(q?[]:RECENT,'',!q);
 /* "take me home", "work", or a saved favorite (places.js) */
 const own=window.PLACES?.named(plain(q).q);if(own==='?')return;if(own)return found([own],voice);
 const P=plain(unFa(q));let t=P.q,where=null,k=kindOf(t);
 const m=!k||k.rest?t.match(/^(.+?)\s+(?:in|near|around|by|close to|next to|at)\s+(.{3,})$/i):null;if(m){const a=kindOf(m[1]);if(a){k=a;t=m[1];where=m[2]}}
 const wait=setTimeout(()=>n===sN&&hint(pos?'Looking near you':'Finding where you are first'),350);
 if(!pos)for(let i=0;i<30&&!pos&&n===sN;i++)await new Promise(r=>setTimeout(r,500));
 if(n!==sN)return clearTimeout(wait);
 let out=[],spare=[],bad=false,c=near(pos);const num=/^\d{1,6}$/.test(t),addr=/^\d+\s+\S+/.test(t);if(pos)await country(c);if(n!==sN)return clearTimeout(wait);
 try{if(where){const w=(await byName(where,c,goNow))[0];if(w)c=w.p}
  const pure=k&&!k.rest,jobs=[];
  if(k)jobs.push(byKind(k,c,goNow).then(L=>{if(!pure)spare=L;return pure?L:L.filter(x=>glue(x.n).includes(k.rest.replace(/[^a-z0-9]/g,'')))}));
  if(num)jobs.push(byNumber(t,c,goNow));else if(!pure)jobs.push(byName(t,c,goNow))
  out=await some(jobs);if(!out.length)out=spare}catch{bad=true}
 clearTimeout(wait);if(n!==sN)return;stat('find',!bad,bad?'Not loading':'Live');
 out=out.filter((x,i)=>out.findIndex(y=>same(x,y))===i);
 const g=glue(t),starts=out.filter(x=>glue(x.n).startsWith(g)),chain=starts.some((x,i)=>starts.findIndex(y=>glue(y.n)===glue(x.n))!==i),words=key(t).split(' ').filter(Boolean);
 const tier=x=>num?(x.post?1:0):addr?words.filter(w=>!glue(x.n+' '+(x.a||'')).includes(w)).length:k&&!k.rest?0:x.sure?0:chain&&glue(x.n).startsWith(g)?0:words.every(w=>glue(x.n).includes(w))?1:x.kind?2:3,far=x=>dist(where?c:near(pos),x.p);
 const byDist=num||addr||(k&&!k.rest)||cat||P.near;out=out.map((x,i)=>({x,i,t:tier(x),d:far(x)})).sort((a,b)=>a.t-b.t||(byDist||(chain&&a.t===0)||(a.t===2)?a.d-b.d:0)||a.i-b.i).map(o=>o.x).slice(0,voice?3:4);
 if(out.length)found(out,voice);else{hint(bad?'Search isn’t responding. Check your connection.':num?'Keep going: add the street name':'Nothing found. For an address, include the town and state.');if(voice)$('list').append(big('Say it again',listen))}
 return out}

/* few, large answers: name, how far, address */
const big=(t,fn)=>{const b=document.createElement('button');b.type='button';b.className='again';b.textContent=t;b.onclick=fn;return b};
function hint(t){const L=$('list');L.innerHTML='';const p=document.createElement('p');p.className='say';p.textContent=t;L.append(p);L.hidden=false}
function found(out,voice){const L=$('list');L.innerHTML='';
 if(voice){const h=document.createElement('p');h.className='say';h.textContent='Tap the right one to start';L.append(h)}
 out.forEach((o,i)=>{const b=row(o.n,o.a||'',()=>voice?goTo(o):pick(o));b.classList.add('hit');if(!i)b.classList.add('first');if(pos){const d=document.createElement('i');d.textContent=fmtD(dist(pos,o.p));b.prepend(d)}L.append(b)});
 if(voice)L.append(big('Say it again',listen));L.hidden=false;L.scrollTop=0}
/* a spoken trip starts as soon as its route is ready */
async function goTo(i){audio();heard=false;await pick(i);if(dest===i&&route&&!driving&&!$('go').disabled)$('go').click()}

/* ---------- microphone ----------
   iPhone notes (WebKit bugs 225298 and 321436): older iPhones refuse speech recognition in Home Screen apps; newer ones allow it, but a
   session can start and hear nothing after other sound has played or an earlier session was cut off. A short spoken cue right before
   listening wakes it up, a "playback" sound mode mutes it, and a watchdog never leaves the screen stuck. The keyboard's own microphone always works. */
let heard=false,ear=null,runs=0,noEar=false;
const iOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
{const e=document.createElement('div');e.id='ear';e.hidden=true;e.setAttribute('role','dialog');e.setAttribute('aria-live','polite');e.innerHTML='<div id="earDot">'+$('mic').innerHTML+'</div><p id="earBig"></p><p id="earMsg"></p><button type="button" id="earAgain" class="go">Try again</button><button type="button" id="earType">Type instead</button><button type="button" id="earX">Cancel</button>';document.body.append(e);
 const s=document.createElement('style');s.textContent=`#ear{position:fixed;inset:0;z-index:12;background:rgba(8,12,16,.94);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center}
#earDot{width:132px;height:132px;border-radius:50%;background:#16a34a;display:grid;place-items:center}#earDot svg{width:68px;height:68px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round}#ear.on #earDot{animation:ear 1.3s ease-in-out infinite}#ear.off #earDot{background:#4b5563}
@keyframes ear{50%{box-shadow:0 0 0 26px rgba(22,163,74,.28)}}@media(prefers-reduced-motion:reduce){#ear.on #earDot{animation:none;box-shadow:0 0 0 14px rgba(22,163,74,.3)}}
#ear p{margin:0;max-width:520px}#earBig{font-size:32px;font-weight:900;line-height:1.2;overflow-wrap:anywhere}#earMsg{font-size:20px;min-height:28px;color:#d5dbe3}#ear button{width:min(420px,100%);min-height:62px;border-radius:16px;font-size:21px;font-weight:800;background:#273241;color:#fff}#ear button.go{background:#16a34a}
.fa #ear{direction:rtl}#list .say{color:inherit;font-size:19px;font-weight:800}#list .hit{min-height:74px;padding:14px 16px}#list .hit b{font-size:21px;line-height:1.2}#list .hit small{font-size:16px}#list .hit i{float:right;font-style:normal;font-weight:900;font-size:20px;margin-left:12px}.fa #list .hit i{float:left;margin:0 12px 0 0}
#list .first{box-shadow:inset 0 0 0 3px #22c55e;border-radius:12px}#list .again{text-align:center;font-weight:800;font-size:18px;min-height:60px}`;document.head.append(s);ROOTS.push('ear')}
const quiet=s=>{for(const t of s.t)clearTimeout(t);s.t=[]};
function earShow(state,bigT,msg){const e=$('ear');e.hidden=false;e.className=state;$('earBig').textContent=bigT;$('earMsg').textContent=msg;$('earAgain').hidden=state!=='off'||noEar}
function earOff(){const s=ear;ear=null;$('ear').hidden=true;if(s){quiet(s);s.dead=true;return s}}
/* stops the recognizer only if it doesn't finish by itself: cutting it off can make the next session deaf */
function earFree(s,cut){loud();if(!s?.r||s.ended)return;if(cut)try{s.r.abort()}catch{}else setTimeout(()=>{if(!s.ended)try{s.r.stop()}catch{}},3000)}
function earFail(s,why){if(ear!==s)return;quiet(s);s.dead=true;ear=null;earFree(s,true);
 if(why==='service-not-allowed'||why==='language-not-supported')noEar=true;
 earShow('off','I couldn’t hear you',why==='not-allowed'?'The microphone is blocked. Close this app, open it again and tap Allow.':why==='network'?'No connection right now. Try again in a moment.':noEar?'This phone doesn’t let the app listen. Tap “Type instead”.':'Try again, a little louder.')}
function earDone(s,t){if(ear!==s)return;earOff();earFree(s);t=t.trim();
 if(/^\W*(cops?|police|speed trap)\W*$/i.test(t)||/^\W*پلیس(?: اینجاست)?\W*$/.test(t))return mark();
 heard=true;$('q').value=t.replace(/[.؟?!]+$/,'');search(t,true)}
/* opens the keyboard, whose microphone key works in every iPhone app */
function typeIt(){earFree(earOff(),true);$('q').value='';$('q').focus();heard=true;sN++;showList([], '',true);const p=document.createElement('p');p.className='say';p.textContent=iOS&&S.lang!=='fa'?'Tap the microphone on your keyboard and say the place':'Type a place, or tap one below';$('list').prepend(p)}
function listen(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;audio();if(!SR)noEar=true;if(noEar)return typeIt();
 earFree(earOff(),true);const s=ear={t:[],text:''};$('list').hidden=true;$('q').blur();const fa=S.lang==='fa';window.speechSynthesis?.cancel();
 try{if(navigator.audioSession)navigator.audioSession.type='auto'}catch{}
 earShow('wait','Getting ready','');
 const start=()=>{if(ear!==s||s.r)return;const r=s.r=new SR;r.lang=fa?'fa-IR':'en-US';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
  r.onstart=()=>{if(ear!==s)return;quiet(s);earShow('on','Say a place','Like “gas station” or an address');s.t.push(setTimeout(()=>earFail(s,'silent'),9000))};
  r.onresult=e=>{if(ear!==s)return;s.text=[...e.results].map(x=>x[0].transcript).join(' ').trim();if(!s.text)return;quiet(s);earShow('on',s.text,'');const last=e.results[e.results.length-1];if(last.isFinal)return earDone(s,s.text);s.t.push(setTimeout(()=>earDone(s,s.text),1800))};
  r.onerror=e=>{if(e.error==='aborted'&&s.text)return;if(ear===s)s.text?earDone(s,s.text):earFail(s,e.error)};
  r.onend=()=>{s.ended=true;if(ear===s)s.text?earDone(s,s.text):earFail(s,'silent')};
  s.t.push(setTimeout(()=>earFail(s,'silent'),20000));try{r.start()}catch{earFail(s,'silent')}};
 if(iOS&&runs++&&window.speechSynthesis){const v=fa?phoneFa():null,u=new SpeechSynthesisUtterance(fa&&v?'کجا می‌روید؟':'Where to?');if(v){u.voice=v;u.lang=v.lang}else u.lang='en-US';/* the character asks it, and the phone's own voice is only a silent start signal then */u.volume=S.mute||(fa&&!v)||!fa&&window.VOICE?.prompt('Where to?')?.02:1;u.onend=u.onerror=start;s.t.push(setTimeout(start,2500));speechSynthesis.speak(u)}else start()}
$('mic').onclick=listen;$('earAgain').onclick=listen;$('earType').onclick=typeIt;$('earX').onclick=()=>earFree(earOff(),true);

$('q').oninput=e=>{clearTimeout(sT);sT=setTimeout(()=>search(e.target.value),700)};
$('q').onfocus=()=>{if(!$('q').value){heard=false;showList(RECENT.slice(0,4),'',true)}};
$('find').onsubmit=e=>{e.preventDefault();clearTimeout(sT);search($('q').value,true);$('q').blur()};

Object.assign(FA,{"Getting ready":"یک لحظه","Say a place":"نام محل را بگویید","Like “gas station” or an address":"مثلاً «پمپ بنزین» یا یک آدرس","I couldn’t hear you":"صدایتان را نشنیدم","Try again":"دوباره","Type instead":"نوشتن","Try again, a little louder.":"دوباره و کمی بلندتر بگویید.","The microphone is blocked. Close this app, open it again and tap Allow.":"میکروفون بسته است. برنامه را ببندید، دوباره باز کنید و اجازه بدهید.","No connection right now. Try again in a moment.":"الان اینترنت وصل نیست. کمی بعد دوباره امتحان کنید.","This phone doesn’t let the app listen. Tap “Type instead”.":"این گوشی اجازهٔ شنیدن به برنامه نمی‌دهد. «نوشتن» را بزنید.","Tap the right one to start":"برای حرکت، محل درست را بزنید","Say it again":"دوباره بگویید","Type a place, or tap one below":"نام محل را بنویسید یا یکی را انتخاب کنید","Keep going: add the street name":"ادامه بدهید: نام خیابان را هم بنویسید","Looking near you":"در حال جستجوی اطراف شما","Finding where you are first":"اول در حال پیدا کردن موقعیت شما",
"Gas station":"پمپ بنزین","Charging station":"شارژ ماشین برقی","Restaurant":"رستوران","Fast food":"فست‌فود","Bakery":"نانوایی","Grocery store":"سوپرمارکت","Clinic":"درمانگاه","Dentist":"دندانپزشک","Restroom":"دستشویی","ATM":"خودپرداز","Bank":"بانک","Car wash":"کارواش","Tire shop":"تعمیر لاستیک","Car repair":"تعمیرگاه","Parking":"پارکینگ","Hotel":"هتل","Police station":"ایستگاه پلیس","Fire station":"آتش‌نشانی","Post office":"ادارهٔ پست","Mosque":"مسجد","Church":"کلیسا","School":"مدرسه","Library":"کتابخانه","Park":"پارک","Gym":"باشگاه","Barber":"آرایشگاه"});
if(S.lang==='fa')trAll($('ear'));
window.search=search})();
