"use strict";
/* "At the Wawa, turn left." A shop everybody knows, standing right at the corner of the next turn, on the sign, on the map and in the voice.
   Drivers told about a landmark take far fewer wrong turns than drivers who only get a distance and a street name.
   Shops come from OpenStreetMap. Only chains with a big sign, only when they really stand at the corner, and never when the same chain also
   stands at an earlier corner on the way: a wrong landmark is worse than none. The voice characters have every name on this list recorded
   (voices/<id>/shops.json). The Farsi voice has none of them, so there the name is only shown. */
const ShopLook=(()=>{
/* name to show and say : how it can be written in the map data */
const LIST=[["Wawa"],["Sheetz"],["7-Eleven","7-?(eleven|11)"],["McDonald's","mc ?donald'?s"],["Burger King"],["Wendy's","wendy'?s"],["Starbucks","starbucks( coffee)?"],["Dunkin'","dunkin'?( donuts)?"],["Chick-fil-A","chick-?fil-?a"],["Taco Bell"],["Subway"],["Chipotle","chipotle.*"],["KFC"],["Popeyes","popeye'?s.*"],["Five Guys","five guys.*"],["Panera","panera( bread)?"],["Domino's","domino'?s( pizza)?"],["Pizza Hut"],["Papa Johns","papa john'?s.*"],["Arby's","arby'?s"],["Dairy Queen","dairy queen.*"],["IHOP"],["Denny's","denny'?s"],["Waffle House"],["Cracker Barrel","cracker barrel.*"],["Applebee's","applebee'?s.*"],["Olive Garden"],["Panda Express"],["Jersey Mike's","jersey mike'?s.*"],["Shake Shack"],["Cava"],["Tim Hortons"],["Shell"],["Exxon"],["Mobil"],["BP"],["Sunoco"],["Chevron"],["Texaco"],["Citgo"],["Valero"],["Speedway"],["Circle K"],["Royal Farms"],["Costco","costco.*"],["Walmart","walmart.*"],["Target"],["CVS","cvs( pharmacy)?"],["Walgreens"],["Rite Aid"],["Safeway"],["Giant","giant( food)?"],["Harris Teeter"],["Food Lion"],["Aldi"],["Lidl"],["Trader Joe's","trader joe'?s"],["Whole Foods","whole foods.*"],["Wegmans"],["Kroger"],["Publix"],["Home Depot","(the )?home depot"],["Lowe's","lowe'?s.*"],["Best Buy"],["Dollar Tree"],["Dollar General"],["Family Dollar"],["PNC Bank","pnc( bank)?"],["Bank of America"],["Wells Fargo","wells fargo.*"],["Chase Bank","chase( bank)?"],["Truist","truist( bank)?"],["Capital One","capital one( bank)?"],["AutoZone"],["Jiffy Lube"]].map(([n,r])=>[n,new RegExp('^(?:'+(r||n)+')$','i')]);
/* a gas station or fast food place has a tall sign facing the road; a bank or grocery store is often set back */
const RANK=t=>t.amenity==='fuel'?0:t.amenity==='fast_food'||t.shop==='convenience'?6:t.amenity==='pharmacy'||t.shop==='chemist'||t.amenity==='cafe'?12:20;
const known=t=>{for(const v of[t.brand,t.name]){const k=(v||'').replace(/[’]/g,"'").trim();if(k)for(const[n,r]of LIST)if(r.test(k))return n}return''};
/* one map entry: its name, place, and how far its nearest edge is */
function read(e){const t=e.tags||{},n=known(t);if(!n||t.level&&!/(^|;)0/.test(t.level)||t.indoor==='yes'||t.amenity==='atm'||/disused|abandoned/.test(Object.keys(t).join()))return null;const c=e.center||(e.bounds?{lon:(e.bounds.minlon+e.bounds.maxlon)/2,lat:(e.bounds.minlat+e.bounds.maxlat)/2}:e);if(c.lon==null)return null;return{n,p:[c.lon,c.lat],b:e.bounds||null,r:RANK(t)}}
const off=(x,q,G)=>x.b?G.dist(q,[Math.max(x.b.minlon,Math.min(x.b.maxlon,q[0])),Math.max(x.b.minlat,Math.min(x.b.maxlat,q[1]))]):Math.max(0,G.dist(q,x.p)-10);
/* the shop at this corner, or null. before: points on the way, up to the corner before it */
function pick(L,q,before,G){let best=null;for(const x of L){const d=off(x,q,G);if(d>38)continue;const w=d+x.r;if(!best||w<best.w)best={x,w}}if(!best)return null;
 return L.some(y=>y!==best.x&&y.n===best.x.n&&G.dist(y.p,best.x.p)>40&&before.some(p=>off(y,p,G)<45))?null:best.x}
return{pick,read,known,LIST}})();
if(typeof module!=='undefined')module.exports=ShopLook;
else window.SHOPS=(()=>{
S.shops??=true;const G={dist},fa=()=>S.lang==='fa',TURN=/^(sharp )?(left|right)$/,FROM=450;
Object.assign(FA,{'Turns by shop':'پیچ‌ها با نام فروشگاه','“At the Wawa, turn left”. Only shops everybody knows, right at the corner':'«کنار مک‌دونالد به چپ بپیچید». فقط فروشگاه‌های معروف، درست سر پیچ'});
/* what was found around each corner, kept while the app is open so a new route doesn't ask again */
const got=new Map,key=q=>q[1].toFixed(4)+','+q[0].toFixed(4);let busy=false,rest=0,fails=0;
const corners=()=>route?route.steps.filter(s=>TURN.test(s.icon)&&s.at>2&&s.at>pn-20):[];
async function load2(){if(busy||!S.shops||!route||document.hidden||Date.now()<rest||roadBusy)return;const need=corners().slice(0,14).filter(s=>!got.has(key(at(s.at).q)));
 /* the next corners first; far ones are asked for together with them, not one by one */
 if(!need.length||driving&&need[0].at-pn>6000)return;busy=true;const Q=need.map(s=>at(s.at).q);
 try{const e=await overpass('[out:json][timeout:20];('+Q.map(q=>'nwr[brand](around:260,'+q[1].toFixed(5)+','+q[0].toFixed(5)+');').join('')+');out tags center bb;'),L=e.map(ShopLook.read).filter(Boolean);
  Q.forEach(q=>got.set(key(q),L.filter(x=>dist(x.p,q)<420)));fails=0}
 catch{rest=Date.now()+Math.min(300000,20000*2**fails++)}finally{busy=false}}
setInterval(load2,2500);
function find(s){const q=at(s.at).q,L=got.get(key(q));if(!L)return null;if(s.sk!==L||s.sr!==route){s.sk=L;s.sr=route;const b=[];for(let d=Math.max(0,s.at-FROM);d<s.at-55;d+=15)b.push(at(d).q);s.sh=ShopLook.pick(L,q,b,G)}return s.sh}
const cue=(s,d)=>S.shops&&route&&d<FROM&&s.icon&&TURN.test(s.icon)?find(s):null;
const say=x=>`at the ${x.n}, `;
document.head.insertAdjacentHTML('beforeend',`<style>#shop{display:inline-flex;order:3;align-items:center;gap:8px;padding:5px 12px 3px 8px;border-radius:10px;background:#fff;color:#111;font-weight:900;font-size:calc(25px*var(--k,1));line-height:1.1}#shop[hidden]{display:none}#shop svg{width:1.05em;height:1.05em;margin-top:-.1em;flex:none}
.lit.drive #shop{background:#17130a;color:#fff}.fa #shop{direction:rtl}@media(orientation:landscape) and (max-height:520px){#shop{font-size:18px;padding:3px 9px 1px 6px}}
.shopm{display:grid;justify-items:center;pointer-events:none}.shopm b{background:#fff;color:#111;border:3px solid #17130a;border-radius:12px;padding:6px 12px 2px;font:900 21px/1.1 Overpass,Arial,sans-serif;white-space:nowrap;box-shadow:0 3px 12px #000a}.shopm::after{content:"";width:5px;height:30px;background:#fff;border:1px solid #17130a}</style>`);
$('tname').insertAdjacentHTML('afterend','<div id="shop" hidden></div>');
const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linejoin="round" aria-hidden="true"><path d="M4 10v10h16V10M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-6h4v6"/></svg>';
let shown=null,pinned=null;
function sign(x){const k=x?x.n+x.p+S.lang:'';if(k!==shown){shown=k;const e=$('shop');e.hidden=!x;e.textContent='';if(x){e.innerHTML=ICON;const t=document.createElement('span');t.textContent=(fa()?'کنار ':'At the ')+x.n;e.append(t)}}
 if(x!==pinned){pinned=x;mark.remove();if(x){mark.getElement().firstElementChild.textContent=x.n;mark.setLngLat(x.p).addTo(map)}}}
const mark=new maplibregl.Marker({element:Object.assign(document.createElement('div'),{className:'shopm',innerHTML:'<b></b>'}),anchor:'bottom'});
setInterval(()=>{if(pinned&&(!driving||!route))sign(null)},500);
/* the recorded names, for the character that is picked */
let had=null;setInterval(async()=>{const v=window.VOICE?.v;if(!v||v===had||!S.shops)return;had=v;try{const j=await(await fetch(`voices/${v.id}/shops.json?v=1`)).json();for(const k in j)v.got.set(k,Uint8Array.from(atob(j[k]),c=>c.charCodeAt(0)).buffer)}catch(e){setTimeout(()=>had=null,30000);console.warn('shop names',e)}},900);
{const l=document.createElement('label');l.className='sw';l.innerHTML='<span>Turns by shop<small>“At the Wawa, turn left”. Only shops everybody knows, right at the corner</small></span><input type="checkbox" id="s_shops">';$('s_lights').closest('label').before(l);if(fa())trAll(l);const e=$('s_shops');e.checked=S.shops;e.onchange=()=>{S.shops=e.checked;save('set',S);if(!S.shops)sign(null)}}
return{cue,say,sign,get at(){return pinned?.p},load:load2,get got(){return got}}})();
