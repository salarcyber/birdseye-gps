"use strict";
/* Highway exits. Three things that make people miss one:
   1. the app's words differ from the board: the exit number and the words of the board come from the map's own sign data
   2. two exits close together: count the ones on the same side that come first, and say to skip them
   3. the lane is told too late: say and show it about a mile ahead
   Uses the edges city.js already fetched for the route. Where the map has no sign data, the sign stays as it was. */
window.EXITS=(()=>{
const FAR=1700;
const SHORT=[[/\bUnited States\b/g,'US'],[/\bAir Force Base\b/g,'AFB'],[/\bNorth ?west\b/gi,'NW'],[/\bNorth ?east\b/gi,'NE'],[/\bSouth ?west\b/gi,'SW'],[/\bSouth ?east\b/gi,'SE'],[/\bStreet\b/g,'St'],[/\bAvenue\b/g,'Ave'],[/\bRoad\b/g,'Rd'],[/\bBoulevard\b/g,'Blvd'],[/\bParkway\b/g,'Pkwy'],[/\bExpressway\b/g,'Expwy'],[/\bDrive\b/g,'Dr'],[/\bHighway\b/g,'Hwy'],[/\bMemorial\b/g,'Mem'],[/\bTurnpike\b/g,'Tpke'],[/\b(?:I|Interstate) (\d+)/g,'I-$1']];
/* parts that belong together stay on one line */
const brief=t=>SHORT.reduce((t,[a,b])=>t.replace(a,b),t).replace(/\b(US|DC|VA|MD|SR) (\d)/g,'$1\u00a0$2').replace(/ (St|Ave|Rd|Blvd|Pkwy|Dr) (NW|NE|SW|SE)\b/g,' $1\u00a0$2');
const num=t=>(t||'').replace(/\s+/g,'').toUpperCase(),sideOf=s=>/left/.test(s.icon)?'left':/right/.test(s.icon)?'right':'';
const uniq=l=>{const o=[];for(const x of l)if(x&&!o.some(y=>brief(y).toLowerCase()===brief(x).toLowerCase()))o.push(x);return o};

/* r.steps is changed in place */
function apply(r,E){const X=r.steps;X.forEach((s,i)=>{const side=sideOf(s);if(!side||s.circ||s.leaves||s.tunnel||s.at<20)return;
  let k=-1,b=45;E.forEach((e,j)=>{const x=Math.abs(e.a-s.at);if(x<b&&j){b=x;k=j}});if(k<0)return;const e=E[k],before=E[k-1],g=e.sign;
  s.fast=before.fast&&/slight/.test(s.icon);
  const mine=num((/\bexit (\d+ ?-?[A-Z]?(?:-[A-Z]\b)?)\b/.exec(s.name+' '+s.text)||[])[1]);
  if(g){let no=num(g.exit_number?.[0]);/* two sources, two numbers: a wrong number is worse than none */if(no&&mine&&no!==mine&&!no.startsWith(mine+'-'))no='';const to=uniq([...(g.exit_branch||[]),...(g.exit_toward||[]),...(no?[]:g.exit_name||[])]);
   if(no||to.length){s.board={no,to:to.slice(0,2).map(brief),...parts(uniq(g.exit_branch||[]),uniq(g.exit_toward||[]),no?[]:g.exit_name||[])};s.name=(no?'Exit '+no+' ':'')+(s.board.to.join(', ')||'');s.name=s.name.trim();
    const t=to[0]?' toward '+to[0]:'';if(no)s.text=`Take exit ${no} on the ${side}${t}`;else if(s.fast&&t)s.text=(/\bexit\b/i.test(s.text)?`Take the exit on the ${side}`:`Keep ${side}`)+t;s.svg=null}}
  else if(mine){const to=uniq(s.name.replace(/^exit \S+\s*/i,'').split(/\s*[\/;,]\s*/));s.board={no:mine,to:to.slice(0,2).map(brief),...parts(to,[],[])}}
  if(!s.fast)return;
  /* exits on the same side that come first */
  s.skip=[];/* all of them, so the count is right from wherever the car is */const from=Math.max(s.at-FAR,(X[i-1]?.at||0)+30);
  for(let j=k-2;j>=0&&E[j].z>from;j--){const q=E[j],go=E[j+1];if(!q.fast||!go.fast)break;if(s.at-q.z<70)continue;
   if(q.out.some(o=>{const x=adiff(go.h0,o.h);return(side==='right'?x>2:x<-2)&&Math.abs(x)<(/ramp/.test(o.use)?70:35)&&Math.abs(adiff(q.h1,o.h))<75}))s.skip.unshift(q.z)}
  s.road=[];for(let j=k-1;j>=0&&E[j].z>s.at-FAR&&E[j].fast;j--)s.road.unshift([E[j].a,E[j].z,E[j].n])});
 return r}

/* what to show and say about the next step, d metres ahead. null when it isn't an exit from a fast road */
function view(s,d,p,ls){if(!s?.fast||d>FAR||s.icon==='arrive')return null;const side=sideOf(s),skip=s.skip.filter(x=>x>p-5),n=(s.road.find(([a,z])=>p>=a-5&&p<z)||[])[2]||0,exit=/\bexit\b/i.test(s.text);
 let on=null,use='';
 if(skip.length){/* one lane over: the outer lane may be forced off at the exit before */if(n>=3){on=[side==='right'?n-2:1];use=`2nd lane from the ${side}`}}
 else if(ls&&ls.k!=='M'&&s.lanes.length===n)return{side,skip:0,next:exit&&s.skip.length>0,on:s.lanes.map((l,i)=>l.valid?i:-1).filter(i=>i>=0),n,use:`${ls.n>1?ls.n+' ':''}${ls.k==='R'?'right':'left'} lane${ls.n>1?'s':''}`,exit,at:0};
 else if(exit){if(n>=2)on=[side==='right'?n-1:0];use=side+' lane'}
 return{side,skip:skip.length,next:exit&&!skip.length&&s.skip.length>0,on,n,use,exit,at:skip[0]||0}}
const FAS={right:'راست',left:'چپ'},FN=['','','دو','سه','چهار'];
const strip=(v,fa)=>v.skip>3?'':v.skip?(fa?(v.skip>1?`از ${FN[v.skip]||v.skip} خروجی اول رد شوید`:'از خروجی اول رد شوید'):v.skip>1?`Skip the next ${v.skip} exits`:'Skip the next exit'):v.next?(fa?'خروجی بعدی مال شماست':'Your exit is next'):'';
const useFa=v=>/^2nd/.test(v.use)?`خط دوم از ${FAS[v.side]}`:`${/^\d/.test(v.use)?(FN[+v.use[0]]||v.use[0])+' ':''}خط سمت ${/left/.test(v.use)?FAS.left:FAS.right}`;
const words=(v,fa)=>v.use?fa?useFa(v):v.use[0].toUpperCase()+v.use.slice(1):'';
const useFaId=v=>/^2nd/.test(v.use)?['lane2'+(v.side==='right'?'R':'L')]:v.use?['lane'+(/left/.test(v.use)?'L':'R')+Math.min(3,parseInt(v.use)||1)]:[];
const key=v=>v?['x',v.skip,v.next,v.on,v.n,v.use].join():'';

/* ---------- the board, drawn like the real one over the road ---------- */
/* "US 50 East" is a shield and a direction, everything else is a name. Only what the map's sign data says: nothing is made up */
const REF=/^(I|US|VA|MD|DC|WV|PA|DE|NC|SR|CR|NJ|NY|[A-Z]{2}) ?-?(\d{1,4}[A-Z]?)(?: (North|South|East|West|Business|Alternate|Bypass))?(?: (North|South|East|West))?$/i;
const ref=t=>{const m=REF.exec(t.trim());return m&&{k:m[1].toUpperCase(),n:m[2],d:[m[3],m[4]].filter(Boolean).join(' ')}};
function parts(br,tw,nm){const R=[],T=[],N=[];for(const t of br){const q=ref(t);q?R.push(q):N.push(t)}for(const t of tw){const q=ref(t);q?R.some(x=>x.k===q.k&&x.n===q.n)||T.push(q):N.push(t)}if(!R.length&&!N.length)N.push(...nm);return{R:R.slice(0,3),T:T.slice(0,2),N:uniq(N.map(t=>brief(t.trim()))).slice(0,2)}}
/* Virginia puts its small roads, 600 and up, on a white circle, and its bigger ones on a shield */
const TX=(n,y,s,c)=>`<text x="${n[1]}" y="${y}" font-size="${s}" fill="${c}" text-anchor="middle" font-family="Overpass,Arial,sans-serif" font-weight="900">${n[0]}</text>`;
function shield({k,n}){const L=n.length,w=k==='I'||k==='US'?(L>2?50:42):L>2?46:40,c=w/2,z=L>3?16:L>2?19:23,svg=x=>`<svg class="shd" viewBox="0 0 ${w} 42" style="width:${(w/42).toFixed(3)}em" aria-label="${k} ${n}">${x}</svg>`,X=v=>(v*w/42).toFixed(1);
 if(k==='I')return svg(`<path d="M${X(6)} 2q${X(7.5)} 4 ${X(15)} 0q${X(7.500)} 4 ${X(15)} 0q${X(9)} 13 ${X(1)} 24q${X(-5)} 9 ${X(-16)} 14q${X(-11)} -5 ${X(-16)} -14q${X(-8)} -11 ${X(1)} -24z" fill="#1d4f9f" stroke="#fff" stroke-width="2"/><path d="M${X(6.600)} 3.400q${X(7.200)} 3.500 ${X(14.400)} 0q${X(7.200)} 3.500 ${X(14.400)} 0q${X(3)} 4 ${X(3.600)} 8.600H${X(3)}q${X(.6)} -4.600 ${X(3.600)} -8.600z" fill="#c1272d"/>`+TX([n,c],31.500,z-2,'#fff'));
 if(k==='US')return svg(`<path d="M${X(8)} 2q${X(6)} 4 ${X(13)} .5q${X(7)} 3.500 ${X(13)} -.5l${X(5)} 6q${X(-4)} 6 ${X(-.5)} 13q${X(3)} 9 ${X(-5)} 13q${X(-8)} 2 ${X(-12.500)} 6q${X(-4.500)} -4 ${X(-12.500)} -6q${X(-8)} -4 ${X(-5)} -13q${X(3.500)} -7 ${X(-.5)} -13z" fill="#fff"/>`+TX([n,c],28.500,z,'#111'));
 const va=k==='VA'||k==='SR'&&pos&&pos[0]>-83.7&&pos[0]<-75.2&&pos[1]>36.5&&pos[1]<39.5;
 if(va&&parseInt(n)>=600)return svg(`<ellipse cx="${c}" cy="21" rx="${c-1}" ry="20" fill="#fff"/>`+TX([n,c],27.500,z,'#111'));
 if(va)return svg(`<path d="M${X(5)} 2h${X(32)}q0 4 ${X(3.500)} 6q${X(2)} 21 ${X(-19.500)} 32q${X(-21.500)} -11 ${X(-19.500)} -32q${X(3.500)} -2 ${X(3.500)} -6z" fill="#fff"/>`+TX([n,c],26,z-1,'#111'));
 const top=k==='MD'?'MARYLAND':k==='SR'||k==='CR'?'':k;return svg(`<rect x="1" y="1" width="${w-2}" height="40" rx="5" fill="#fff"/>`+(top?TX([top,c],11.500,k==='MD'?7:10,'#111'):'')+TX([n,c],top?33:29,z,'#111'))}
const way=d=>d?`<i>${d.split(' ').map(w=>`<u>${w[0]}</u>${w.slice(1).toUpperCase()}`).join(' ')}</i>`:'',esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const row=l=>{/* one direction for several shields is written once */const same=l.length>1&&l.every(q=>q.d===l[0].d);return l.map((q,i)=>shield(q)+(same&&i<l.length-1?'':way(q.d))).join('')};
const tab=(b,side)=>b.no?`<b class="xtab${side==='left'?' l':''}">${side==='left'?'<em>LEFT</em>':''}EXIT${/-/.test(b.no)?'S':''} ${b.no}</b>`:'';
const DIAG='<svg class="xar" viewBox="0 0 24 24"><path d="M5 19 18 6M8.500 5.500H18.500V15.500" fill="none" stroke="#fff" stroke-width="3.800" stroke-linejoin="miter"/></svg>';
function board(el,s){const b=s.board;if(!b)return false;const side=sideOf(s),{R,T,N}=b,pair=R.length>1&&R.length===N.length&&!T.length&&R.every(q=>+q.n>=600&&!q.d);
 el.innerHTML=tab(b,side)+`<div class="xbd ${side}"><div>${pair?R.map((q,i)=>`<p class="pr">${shield(q)}<span>${esc(N[i])}</span></p>`).join(''):(R.length||T.length?`<p>${row(R)}${T.length?'<i>TO</i>'+row(T):''}</p>`:'')+N.map(t=>`<p><span>${esc(t)}</span></p>`).join('')}</div>${/slight/.test(s.icon)?DIAG:turnIcon(s)}</div>`;return true}
/* a short one for the sign that stands on the map */
const mini=s=>{const b=s.board,q=b?.R[0];return b?(b.no?`<span>EXIT ${b.no}</span>`:'')+(q?shield(q)+(q.d?way(q.d):''):b.no?'':`<span>${esc(b.N[0]||s.name)}</span>`):''};

/* spoken lines. true: this step was handled here */
function speak(v,s,d,spd,go,said,o){const pre=(t,...f)=>go(t,...f),{A,sayD,faD,low}=o,near=Math.max(180,spd*18),now=Math.max(35,spd*5),k0=s.at+s.icon,use=v.use?'. Use the '+v.use:'',fu=useFaId(v);
 if(v.skip){if(v.skip<4&&v.at-(s.at-d)<Math.max(260,spd*15)){pre('s'+v.skip,strip(v)+use,[v.skip>1?'skip'+Math.min(3,v.skip):'skip1',...fu]);return true}}
 else if(v.next&&d>=now&&!said.has(k0+'y')){if(d<near*1.6)said.add(k0+'m');said.add(k0+'f');if(d<1000)said.add(k0+'h');pre('y',use?'Your exit is next. '+bare(s.text)+use:'Your exit is next. In '+sayD(d)+', '+low(bare(s.text)),use?['mine',A,...fu]:['mine',faD(),A]);return true}
 if(d<now)return false;if(v.skip&&d<near)return true;
 if(d<near)return false;
 if(d>1100){pre('f','In '+sayD(d)+', '+low(v.skip||!v.exit?s.text:bare(s.text))+(v.skip||!v.exit?'':'. Move over to the '+v.side),[faD(),A,...(v.skip||!v.exit?[]:['over'+(v.side==='right'?'R':'L')])]);return true}
 if(d<870&&d>Math.max(480,near*1.25)&&!o.best){pre('h','In '+sayD(d)+', '+low(use?bare(s.text):s.text)+use,[faD(),A,...fu]);return true}
 return!o.best}

/* a few recorded lines of its own, added to the character and to the Farsi voice once those are loaded */
let had=null,faHad=false,busy=false;const b64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer;
async function clips(){if(busy)return;busy=true;try{const v=window.VOICE?.v;if(v&&v!==had){had=v;const j=await(await fetch(`voices/${v.id}/exits.json?v=3`)).json();for(const k in j)v.got.set(k,b64(j[k]))}
 if(!faHad&&FB&&FB!=='wait'&&AC){faHad=true;const j=await(await fetch('fa-exits.json?v=2')).json(),L=[];for(const k in j)L.push([k,j[k][0],await new Promise((o,n)=>AC.decodeAudioData(b64(j[k][1]),o,n))]);
  const old=FB,R=old.sampleRate,gap=Math.round(R*.3),B=AC.createBuffer(old.numberOfChannels,old.length+L.reduce((n,x)=>n+x[2].length+gap,gap),R);for(let c=0;c<old.numberOfChannels;c++)B.getChannelData(c).set(old.getChannelData(c));
  let p=old.length+gap;for(const[k,t,b]of L){for(let c=0;c<B.numberOfChannels;c++)B.getChannelData(c).set(b.getChannelData(0),p);PH[k]=t;PX[k]=[p/R,b.duration];p+=b.length+gap}FB=B}}catch(e){console.warn('exit clips',e)}finally{busy=false}}
setInterval(clips,700);
return{apply,view,strip,words,key,board,mini,speak,tabLeft:s=>!!s.board?.no&&sideOf(s)==='left'}})();
document.head.insertAdjacentHTML('beforeend',`<style>
.shd{height:1em;flex:none;display:inline-block}#turn .shd text{stroke:none}
#turn.brd #tname{display:block!important;position:relative;overflow:visible;font-size:20px;direction:ltr;text-align:center;margin:0;-webkit-line-clamp:none}
.xtab{position:absolute;right:10px;bottom:calc(100% - 2px);background:#00663b;color:#fff;border:2px solid #fff;border-bottom:0;border-radius:7px 7px 0 0;padding:5px 11px 1px;font-weight:900;font-size:20px;line-height:1.1;white-space:nowrap;z-index:1}.xtab.l{right:auto;left:10px}.xtab em{font-style:normal;background:#ffd23f;color:#1a1500;border-radius:4px;padding:2px 6px 0;margin-right:7px}
.xbd{display:flex;align-items:center;gap:8px;background:#00663b;color:#fff;border:2px solid #fff;border-radius:9px;padding:6px 10px 5px}.xbd.left{flex-direction:row-reverse}.xbd>div{flex:1;min-width:0;display:grid;gap:3px}.xbd p{margin:0;display:flex;justify-content:center;align-items:center;gap:8px;font-weight:700;font-size:22px;line-height:1.08}.xbd p.pr{justify-content:flex-start}.xbd .shd{font-size:36px}.xbd i,.blade i{font-style:normal;font-weight:900;font-size:17px;letter-spacing:.03em}.xbd u,.blade u{text-decoration:none;font-size:1.28em}
#turn .xbd>svg{width:38px;height:38px;flex:none;stroke:#fff}#turn.now .xbd>svg{stroke:#fff}.nv #turn.brd .xbd,.nv .xtab{background:var(--road2)}
/* the board takes the whole width: its own arrow is on it, so the one beside it goes */
@media(min-height:521px){.drive:not(.easy) #turn.brd:not(.leave):not(.now){background:#1b1916}.drive:not(.easy) #turn.brd:not(.leave):not(.now)>div{color:#fffaf1;border-color:#0000}.drive:not(.easy) #turn.brd:not(.leave)>div{grid-template-columns:minmax(0,1fr);padding:5px 7px 6px}.drive:not(.easy) #turn.brd #arrow{display:none}.drive:not(.easy) #turn.brd:not(.leave) #tname{flex:1 0 100%}.drive:not(.easy) #turn.brd:not(.leave)>div>div:nth-child(2){gap:5px 9px;padding-left:3px;direction:ltr}.drive:not(.easy) #turn.brd.tl>div>div:nth-child(2){justify-content:flex-end}.drive:not(.easy) #turn.brd #tact{font-size:21px;order:1}.drive:not(.easy) #turn.brd #tdist{font-size:29px}.drive:not(.easy) #turn.brd #tcue{display:none}.fa.drive:not(.easy) #turn.brd #tact{font-size:17px}.fa.drive:not(.easy) #turn.brd #tdist{font-size:22px}}
@media(min-height:521px) and (max-width:400px){.fa.drive:not(.easy) #turn.brd #tact{display:none}}
@media(min-height:521px) and (max-width:380px){.drive:not(.easy) #turn.brd #tact{font-size:18px}.drive:not(.easy) #turn.brd #tdist{font-size:25px}.xtab{font-size:18px}}
.easy #turn.brd #tname,#turn.brd:not(.leave) #tname{overflow:visible}.easy #turn.brd #tname{margin-top:34px!important;width:min(100%,420px)}.easy #turn.brd .xbd>svg{display:none}.easy.drive:not(.tools) #turn.brd:is(.far,.mid) #arrow svg{width:19vh;height:19vh}.xbd.left .xar{transform:scaleX(-1)}
@media(max-height:520px){#turn.brd #tname{margin-top:0}#turn.brd #tact{display:none}#turn.brd .xbd{padding:3px 8px}.xbd .shd{font-size:27px}.xbd p{font-size:18px}.easy #turn.brd #tname{margin-top:4px!important}}
.blade .shd{font-size:26px;width:auto!important}.blade b .shd{width:auto;height:26px;margin:0}
#skip{grid-column:1/-1;border-radius:10px;padding:9px 10px;text-align:center;font-weight:900;font-size:25px;line-height:1.1;background:#ffd23f;color:#1a1500}#skip.go{background:#fff;color:#0a5a34}
#turn.exit #then,#turn.exit #tbar{display:none!important}
.easy #skip{font-size:30px}.easy #turn #skip{width:min(100%,420px)}
@media(orientation:landscape) and (max-height:520px){#skip,.easy #skip{font-size:19px;padding:4px 8px}}
</style>`);
