/* Lets testers use the keys saved in Settings without typing one.
   A small server (the relay/ folder) keeps the TomTom key. A phone opened with the tester link (?t=code) sends its
   TomTom requests there instead. If that server is full or down, the app's free route and search services take over. */
{
/* Web address of the key server. Not a secret. Empty means sharing is off and nothing here changes the app. */
const RELAY='https://gps-key-relay.ygjs9h7vzp.workers.dev';
window.RELAY_URL=RELAY;
const TT_HOST='https://api.tomtom.com/',SHARED='shared',el=i=>document.getElementById(i);
const q=new URLSearchParams(location.search);
let pass=q.get('t')||load('pass','')||'',owner=load('owner',''),code=load('mycode',''),mbShared='';
if(q.get('t'))save('pass',pass);

Object.assign(FA,{
"Share with testers":"اشتراک با آزمایش‌کننده‌ها",
"Type your owner password once. After that, keys you save here also work for anyone who opens your link.":"رمز مالک را یک بار وارد کنید. بعد از آن، کلیدهایی که اینجا ذخیره می‌کنید برای هر کسی که لینک شما را باز کند هم کار می‌کند.",
"Turn on":"روشن کن",
"Keys you save here work for anyone who opens your link.":"کلیدهایی که اینجا ذخیره می‌کنید برای هر کسی که لینک شما را باز کند کار می‌کند.",
"English link":"لینک انگلیسی","Farsi link":"لینک فارسی","Make a new link":"لینک جدید بساز",
"This turns off the old link for everyone. Tap again to do it.":"لینک قبلی برای همه خاموش می‌شود. برای انجام، دوباره بزنید.",
"Done. Send people the new link.":"انجام شد. لینک جدید را برای بقیه بفرستید.",
"Link copied.":"لینک کپی شد.","Saving":"در حال ذخیره",
"Sharing is on.":"اشتراک روشن است.",
"Working, and shared with your testers.":"درست است و برای آزمایش‌کننده‌ها هم کار می‌کند.",
"Removed for you and your testers.":"برای شما و آزمایش‌کننده‌ها حذف شد.",
"Saved on this phone, but not shared. Tap Save again when you have signal.":"در این گوشی ذخیره شد، ولی به اشتراک گذاشته نشد. وقتی اینترنت دارید دوباره ذخیره را بزنید.",
"That password isn’t right.":"رمز درست نیست.",
"Too many wrong tries. Try again tomorrow.":"تلاش‌های اشتباه زیاد بود. فردا دوباره امتحان کنید.",
"The key server needs a password of at least 12 characters.":"سرور کلید به رمزی با حداقل ۱۲ حرف نیاز دارد.",
"Couldn’t reach the key server. Try again.":"سرور کلید در دسترس نبود. دوباره امتحان کنید.",
"Works on this phone. To share it, use a Mapbox token locked to this app’s web address.":"در این گوشی کار می‌کند. برای اشتراک، توکن نقشه باید به آدرس این برنامه محدود شده باشد.",
"Works on this phone, but Mapbox refused to share it. Check the token’s web address in Mapbox.":"در این گوشی کار می‌کند، ولی Mapbox اجازهٔ اشتراک نداد. آدرس وب توکن را در Mapbox بررسی کنید.",
"Live traffic is on. It was shared with you, so you don’t need a key.":"ترافیک زنده روشن است. با شما به اشتراک گذاشته شده و به کلید نیازی ندارید."});

/* ---------- testers: send TomTom requests to the key server ---------- */
const rest={},kindOf=p=>/traffic\/(flow|map)/.test(p)?'tiles':/routing/.test(p)?'route':'search';
const pause=(k,min)=>{rest[k]=Date.now()+min*6e4};
const resting=k=>Date.now()<Math.max(rest[k]||0,rest.all||0);
const relayUrl=u=>{const x=new URL(u);x.searchParams.delete('key');x.searchParams.set('t',pass);return RELAY+'/tt'+x.pathname+x.search};
const realFetch=window.fetch.bind(window);
async function viaRelay(u,opt={}){
 const k=kindOf(u);if(resting(k))throw Error('Shared traffic is resting');
 const headers=Object.fromEntries(Object.entries(opt.headers||{}).filter(([h])=>h!=='TomTom-Api-Key'));
 let t;const slow=new Promise((_,no)=>{t=setTimeout(()=>no(Error('Key server is slow')),9000)});
 try{const r=await Promise.race([realFetch(relayUrl(u),{...opt,headers}),slow]);
  if(r.status===429)pause(k,15);else if(r.status===401)await hello();else if(r.status===503)pause('all',15);
  return r}
 catch(e){if(!opt.signal?.aborted)pause('all',2);throw e}
 finally{clearTimeout(t)}}
/* Mapbox photos: the server hands out the token with a pack of 100 photo tiles. When packs run out, the standard photos show */
let left=0,asking=false;const today=()=>new Date().toISOString().slice(0,10);
const keepPack=()=>save('photos',{token:mbShared,left,day:today()});
function usePhotos(token,n){left=n;if(MBX===token)return;MBX=mbShared=token;resat()}
function noPhotos(){if(mbShared&&MBX===mbShared){MBX='';resat()}mbShared='';left=0;save('photos','')}
async function morePhotos(){
 if(asking||!pass)return;const p=load('photos','');if(p&&p.day===today()&&p.left>0&&!mbShared)return usePhotos(p.token,p.left);
 asking=true;try{const r=await realFetch(RELAY+'/photos?t='+encodeURIComponent(pass),{method:'POST'});if(!r.ok)return noPhotos();const j=await r.json();usePhotos(j.token,j.tiles);keepPack()}
 catch{noPhotos()}finally{asking=false}}
function countPhoto(u){if(!mbShared||MBX!==mbShared||!u.startsWith('https://api.mapbox.com/'))return;left--;if(left%10===0)keepPack();if(left<=0)morePhotos()}
function unshare(){pass='';save('pass','');if(KEY===SHARED){KEY='';traffic()}noPhotos();paint()}
/* asks what is shared; a switched-off link gets a plain "no" here and the phone goes back to the free services */
async function hello(){
 if(!pass)return;let r;try{r=await realFetch(RELAY+'/hello?t='+encodeURIComponent(pass))}catch{return}
 if(r.status===401)return unshare();if(!r.ok)return;
 const j=await r.json();
 if(j.tomtom&&!KEY){KEY=SHARED;traffic()}else if(!j.tomtom&&KEY===SHARED){KEY='';traffic()}
 if(j.mapbox&&!MBX)await morePhotos();else if(!j.mapbox&&mbShared)noPhotos();
 paint()}

/* ---------- owner: Save also shares ---------- */
const WHY={google:'Google refused that key. Check that billing is on and Street View Static API is turned on.',gopen:'That key works from any website. In Google, limit it to this app’s web address first.',key:'That doesn’t look like a key.',password:'That password isn’t right.',locked:'Too many wrong tries. Try again tomorrow.',setup:'The key server needs a password of at least 12 characters.',unlocked:'Works on this phone. To share it, use a Mapbox token locked to this app’s web address.',mapbox:'Works on this phone, but Mapbox refused to share it. Check the token’s web address in Mapbox.'};
const NOREACH='Couldn’t reach the key server. Try again.';
async function tell(body,pw=owner){
 let r;try{r=await realFetch(RELAY+'/owner',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+encodeURIComponent(pw)},body:JSON.stringify(body)})}catch{throw Error(NOREACH)}
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(WHY[j.error]||NOREACH);
 code=j.code;save('mycode',code);return j}
window.SHARE={tell,get owner(){return !!owner}};
/* keys typed on this phone, leaving out shared ones */
const mine=()=>({tomtom:KEY===SHARED?'':KEY,mapbox:mbShared&&MBX===mbShared?'':MBX});
async function pushSaved(name,stored,value,msg){
 if(!owner||load(stored,'')!==value)return; /* not the owner, or the app itself rejected the key */
 msg.textContent='Saving';
 try{await tell({[name]:value});msg.textContent=value?'Working, and shared with your testers.':'Removed for you and your testers.'}
 catch(e){msg.textContent=e.message===NOREACH?'Saved on this phone, but not shared. Tap Save again when you have signal.':e.message}}
async function give(l){
 const u=location.origin+location.pathname+'?'+'lang='+(l==='fa'?'fa':'en')+'&t='+code;el('shlink').value=u;
 if(navigator.share)try{await navigator.share({url:u});return}catch(e){if(e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(u);el('shmsg').textContent='Link copied.'}catch{el('shlink').hidden=false;el('shlink').select()}}

/* ---------- Settings ---------- */
function build(){
 const g=document.createElement('p');g.id='shguest';g.style.margin='0';g.hidden=true;g.textContent='Live traffic is on. It was shared with you, so you don’t need a key.';
 const d=document.createElement('div');d.id='share';d.hidden=true;
 d.innerHTML=`<h3>Share with testers</h3><p style="margin:0" id="shp"></p>
 <form id="shin" style="gap:8px;margin-top:8px"><input id="shpw" type="password" autocomplete="current-password" aria-label="Owner password" style="direction:ltr;flex:1;min-width:0"><button class="btn go">Turn on</button></form>
 <div id="shon"><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><button class="btn go" id="shen">English link</button><button class="btn go" id="shfa">Farsi link</button></div>
 <input id="shlink" readonly hidden aria-label="Link" style="direction:ltr;width:100%;margin-top:8px;font-size:16px;padding:10px;border-radius:10px"><button class="btn" id="shnew" style="width:100%;margin-top:8px">Make a new link</button></div>
 <small id="shmsg" style="display:block;margin-top:6px"></small>`;
 el('keyrow').before(g);el('kmsg').after(d);
 const m=el('shmsg');
 el('shin').onsubmit=async e=>{e.preventDefault();const pw=el('shpw').value.trim();if(!pw)return;m.textContent='Saving';
  try{const have=mine();await tell(have.tomtom?{tomtom:have.tomtom}:{},pw);owner=pw;save('owner',pw);el('shpw').value='';m.textContent='Sharing is on.';paint();
   if(have.mapbox)await tell({mapbox:have.mapbox})}
  catch(x){m.textContent=x.message}};
 el('shen').onclick=()=>give('en');el('shfa').onclick=()=>give('fa');
 let sure=0;
 el('shnew').onclick=async()=>{if(Date.now()-sure>6000){sure=Date.now();m.textContent='This turns off the old link for everyone. Tap again to do it.';return}
  sure=0;try{await tell({newLink:true});el('shlink').hidden=true;m.textContent='Done. Send people the new link.'}catch(x){m.textContent=x.message}};
 const saveKey=el('ksave').onclick,saveMap=el('msave').onclick,open=el('gear').onclick;
 el('ksave').onclick=async e=>{const v=el('key').value.trim();await saveKey(e);await pushSaved('tomtom','key',v,el('kmsg'));if(!KEY)hello();paint()};
 el('msave').onclick=async e=>{const v=el('mbx').value.replace(/\s+/g,'');await saveMap(e);if(load('mbx','')===v)mbShared='';await pushSaved('mapbox','mbx',v,el('mmsg'));if(!MBX)hello();paint()};
 el('gear').onclick=e=>{open(e);el('key').value=mine().tomtom;el('mbx').value=mine().mapbox;paint()}}
function paint(){
 if(!el('share'))return;const guest=KEY===SHARED&&!owner,about=el('shguest').previousElementSibling;
 about.hidden=el('keyrow').hidden=el('kmsg').hidden=guest;el('keyrow').style.display=guest?'none':'';el('shguest').hidden=!guest;
 el('share').hidden=!(owner||mine().tomtom||mine().mapbox||q.has('owner'));el('shin').style.display=owner?'none':'flex';el('shon').hidden=!owner;
 const t=owner?'Keys you save here work for anyone who opens your link.':'Type your owner password once. After that, keys you save here also work for anyone who opens your link.';
 if(el('shp').dataset.t!==t){el('shp').dataset.t=t;el('shp').textContent=t}}

if(RELAY){
 window.fetch=(u,o)=>{if(typeof u==='string')countPhoto(u);return pass&&typeof u==='string'&&u.startsWith(TT_HOST)&&(new URL(u).searchParams.get('key')===SHARED||o?.headers?.['TomTom-Api-Key']===SHARED)?viaRelay(u,o):realFetch(u,o)};
 map.setTransformRequest(u=>{countPhoto(u);return u.startsWith(TT_HOST)&&u.includes('key='+SHARED)?{url:relayUrl(u)}:undefined});
 if(pass&&!KEY){KEY=SHARED;traffic()}
 build();paint();hello()}
}
