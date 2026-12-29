"use strict";
/* Home, Work and favorites: big buttons under the search bar, so a regular trip is one tap. Saved only on this phone.
   ASK is also used by stops.js: the next place picked in the search goes to whoever asked for it instead of starting a trip. */
window.PLACES=(()=>{
const T={'Home':'خانه','Work':'محل کار','Favorites':'محل‌های من','Tap to set':'برای ثبت بزنید','Type your home address, then tap it':'آدرس خانه را بنویسید و روی آن بزنید','Type your work address, then tap it':'آدرس محل کار را بنویسید و روی آن بزنید','I’m there now':'همین‌جاست','Home saved':'خانه ثبت شد','Work saved':'محل کار ثبت شد','Saved to favorites':'به محل‌های من اضافه شد','Removed from favorites':'از محل‌های من حذف شد','My places':'محل‌های من','Saved only on this phone. Tap the star on a place to add it here.':'فقط روی همین گوشی می‌ماند. برای اضافه کردن، روی ستارهٔ یک محل بزنید.','Change':'تغییر','Set':'ثبت','Not set':'ثبت نشده','Home, Work and favorites buttons':'دکمه‌های خانه، محل کار و محل‌های من','Type a place, then tap it':'یک محل بنویسید و روی آن بزنید','12 favorites is the most. Remove one in Settings first.':'حداکثر ۱۲ محل. اول یکی را در تنظیمات حذف کنید.'};
Object.assign(FA,Object.fromEntries(Object.entries(T).filter(([k])=>!(k in FA))));
S.quick??=true;
let P={home:null,work:null,fav:[],...load('places',{})};const keep=()=>{save('places',P);paint()},fa=()=>S.lang==='fa',t1=t=>fa()?tr(t):t;
const ICON={home:'<path d="M3 11l9-8 9 8M5.500 9.500V21h13V9.500M10 21v-6h4v6"/>',work:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>',star:'<path d="M12 3l2.800 5.800 6.200.9-4.500 4.400 1.100 6.300L12 17.400l-5.600 3 1.100-6.300L3 9.700l6.200-.9z"/>'},svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
document.head.insertAdjacentHTML('beforeend',`<style>#quick{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px}#quick button{background:var(--road);border-radius:14px;min-height:66px;padding:6px 8px 4px;display:flex;align-items:center;justify-content:center;gap:9px;font-weight:900;font-size:20px;line-height:1.1;text-align:start}#quick svg{width:28px;height:28px;flex:none;fill:none;stroke:rgb(var(--n));stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}
#quick small{display:block;font-weight:500;font-size:14px;color:var(--dim)}.glow #quick button{border:1.5px solid rgb(var(--n)/.7)}#list:not([hidden])~#quick,#askbar:not([hidden])~#quick{display:none}.fa #quick{direction:rtl}
@media(max-width:374px){#quick button{font-size:17px;gap:6px}#quick svg{width:23px;height:23px}}
#askbar{background:var(--sign);color:var(--si);border-radius:14px;padding:12px 14px}#askbar p{margin:0;font-weight:900;font-size:20px;line-height:1.2}#askbar div{display:flex;gap:8px;margin-top:10px}#askbar button{flex:1;min-height:50px;border-radius:12px;background:var(--si);color:var(--sign);font-weight:900;font-size:17px;padding:3px 10px 0}.fa #askbar{direction:rtl}
#star svg{width:28px;height:28px}#star.on svg{fill:#ffc21a;stroke:#ffc21a}
#mine .src{grid-template-columns:1fr auto auto;align-items:center;gap:8px}#mine input{width:100%;height:44px;background:var(--road2);border:1px solid var(--line);border-radius:10px;padding:0 10px;font-weight:700;user-select:text;-webkit-user-select:text}#mine .btn{min-height:44px;font-size:16px;padding-inline:12px}#mine small{grid-column:1/-1}</style>`);
$('list').insertAdjacentHTML('afterend','<div id="askbar" hidden role="status"><p></p><div><button type="button" id="askhere">I’m there now</button><button type="button" id="askx">Cancel</button></div></div><div id="quick" hidden></div>');

/* ---------- "the next place goes here" ---------- */
let want=null;
function ask(text,cb,here){want=cb;$('askbar').firstElementChild.textContent=text;$('askhere').hidden=!here;$('askbar').hidden=false;$('sheet').hidden=true;$('q').value='';$('q').focus();chrome()}
function done(){want=null;$('askbar').hidden=true;$('list').hidden=true;$('q').value='';$('q').blur();chrome()}
$('askx').onclick=done;$('askhere').onclick=()=>{if(!pos)return toast('Waiting for GPS');const f=want,p=pos.map(v=>+v.toFixed(6));done();f?.({n:p[1].toFixed(4)+', '+p[0].toFixed(4),a:'',p,s:p})};
{const base=pick;pick=i=>{if(want){const f=want;sN++;done();f(i);return}const r=base(i);if(i.own){RECENT=RECENT.filter(x=>x.n!==i.n);save('recent',RECENT)}return r}}
{const base=chrome;chrome=()=>{base();$('quick').hidden=!S.quick||driving||!!dest||!!window.TRIP?.waiting()}}

/* ---------- the places ---------- */
const trim=i=>({n:i.n,a:i.a||'',p:i.p,s:i.s??null}),full=i=>i.a?i.n+', '+i.a:i.n;
/* what to drive to. The address stays with it, so the house number still finds the right side of the road */
const spot=k=>{const i=P[k];return i&&{n:t1(k==='home'?'Home':'Work'),a:full(i),p:i.p,s:i.s??undefined,addr:i.n,own:1}};
function set(k){ask(k==='home'?'Type your home address, then tap it':'Type your work address, then tap it',i=>{P[k]=trim(i);keep();toast(k==='home'?'Home saved':'Work saved')},true)}
function go(k){audio();const s=spot(k);s?pick(s):set(k)}
function faves(){showList(P.fav);$('q').blur()}
const at1=i=>P.fav.findIndex(x=>dist(x.p,i.p)<40&&x.n===i.n);
function star(){if(!dest)return;const k=at1(dest);if(k>=0){P.fav.splice(k,1);keep();return toast('Removed from favorites')}if(P.fav.length>11)return toast('12 favorites is the most. Remove one in Settings first.');P.fav.unshift(trim(dest));keep();toast('Saved to favorites')}
$('cx').insertAdjacentHTML('beforebegin',`<button type="button" class="ic" id="star" aria-label="Save to favorites" style="margin-inline-start:auto">${svg('star')}</button>`);$('star').onclick=star;
{const base=calc;calc=()=>{paint();return base()}}
function paint(){const Q=$('quick');Q.textContent='';for(const[k,n]of[['home','Home'],['work','Work'],...(P.fav.length?[['star','Favorites']]:[])]){const b=document.createElement('button');b.type='button';b.innerHTML=svg(k);const s=document.createElement('span');s.textContent=n;b.append(s);if(k!=='star'&&!P[k]){const m=document.createElement('small');m.textContent='Tap to set';s.append(m)}b.onclick=()=>k==='star'?faves():go(k);Q.append(b)}
 const o=!!dest&&at1(dest)>=0;$('star').hidden=!!dest?.own;$('star').classList.toggle('on',o);$('star').setAttribute('aria-pressed',o);list()}
/* "take me home", "work", or the name of a favorite. '?' when it is known what is meant but nothing is saved */
const norm=t=>t.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff ]/g,'').trim();
function named(q){const t=norm(q);if(/^(my )?(home|house|خانه|خونه)$/.test(t))return spot('home')||(set('home'),'?');if(/^(my )?(work|job|office|محل کار|سر کار|کار)$/.test(t))return spot('work')||(set('work'),'?');return t.length>2&&P.fav.find(x=>norm(x.n)===t)||null}

/* ---------- Settings ---------- */
{const d=document.createElement('div');d.innerHTML='<h3>My places</h3><div id="mine"></div><label class="sw"><span>Home, Work and favorites buttons</span><input type="checkbox" id="s_quick"></label>';const h=[...$('sheet').querySelectorAll('h3')].find(x=>/^(My car on the map|ماشین من)/.test(x.textContent))||$('cars').previousElementSibling;h.before(d);const e=$('s_quick');e.checked=S.quick;e.onchange=()=>{S.quick=e.checked;save('set',S);chrome()}}
function list(){const M=$('mine');M.textContent='';const line=(main,small,...btns)=>{const d=document.createElement('div');d.className='src';d.append(main,...btns);if(small){const s=document.createElement('small');s.textContent=small;d.append(s)}M.append(d)},btn=(t,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=t;b.onclick=fn;return b};
 for(const[k,n]of[['home','Home'],['work','Work']]){const b=document.createElement('b');b.textContent=n;line(b,P[k]?full(P[k]):'Not set',btn(P[k]?'Change':'Set',()=>set(k)),...(P[k]?[btn('Delete',()=>{P[k]=null;keep()})]:[]))}
 for(const f of P.fav){const i=document.createElement('input');i.value=f.n;i.maxLength=40;i.setAttribute('aria-label','Name');i.onchange=()=>{const v=i.value.trim();if(v&&v!==f.n){if(!f.a||!f.a.includes(f.n))f.a=full(f);f.n=v}keep()};line(i,f.a,btn('Delete',()=>{P.fav=P.fav.filter(x=>x!==f);keep()}))}
 const p=document.createElement('small');p.textContent='Saved only on this phone. Tap the star on a place to add it here.';M.append(p)}
{const base=setLang;setLang=async l=>{const r=base(l);paint();chrome();return r}}
paint();if(S.lang==='fa')ROOTS.forEach(i=>trAll($(i)));
return{named,go,ask,done,get asking(){return!!want},get all(){return P}}})();
