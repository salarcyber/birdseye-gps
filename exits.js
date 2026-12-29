"use strict";
/* Highway exits. Three things that make people miss one:
   1. the app's words differ from the board: the exit number and the words of the board come from the map's own sign data
   2. two exits close together: count the ones on the same side that come first, and say to skip them
   3. the lane is told too late: say and show it about a mile ahead
   Uses the edges city.js already fetched for the route. Where the map has no sign data, the sign stays as it was. */
window.EXITS=(()=>{
const FAR=1700;
const SHORT=[[/\bUnited States\b/g,'US'],[/\bAir Force Base\b/g,'AFB'],[/\bNorth ?west\b/gi,'NW'],[/\bNorth ?east\b/gi,'NE'],[/\bSouth ?west\b/gi,'SW'],[/\bSouth ?east\b/gi,'SE'],[/\bStreet\b/g,'St'],[/\bAvenue\b/g,'Ave'],[/\bRoad\b/g,'Rd'],[/\bBoulevard\b/g,'Blvd'],[/\bParkway\b/g,'Pkwy'],[/\bExpressway\b/g,'Expwy'],[/\bDrive\b/g,'Dr'],[/\b(?:I|Interstate) (\d+)/g,'I-$1']];
/* parts that belong together stay on one line */
const brief=t=>SHORT.reduce((t,[a,b])=>t.replace(a,b),t).replace(/\b(US|DC|VA|MD|SR) (\d)/g,'$1\u00a0$2').replace(/ (St|Ave|Rd|Blvd|Pkwy|Dr) (NW|NE|SW|SE)\b/g,' $1\u00a0$2');
const num=t=>(t||'').replace(/\s+/g,'').toUpperCase(),sideOf=s=>/left/.test(s.icon)?'left':/right/.test(s.icon)?'right':'';
const uniq=l=>{const o=[];for(const x of l)if(x&&!o.some(y=>brief(y).toLowerCase()===brief(x).toLowerCase()))o.push(x);return o};

/* r.steps is changed in place */
function apply(r,E){const X=r.steps;X.forEach((s,i)=>{const side=sideOf(s);if(!side||s.circ||s.leaves||s.tunnel||s.at<20)return;
  let k=-1,b=45;E.forEach((e,j)=>{const x=Math.abs(e.a-s.at);if(x<b&&j){b=x;k=j}});if(k<0)return;const e=E[k],before=E[k-1],g=e.sign;
  s.fast=before.fast&&/slight/.test(s.icon);
  const mine=num((/\bexit (\d+ ?-?[A-Z]?)\b/.exec(s.name+' '+s.text)||[])[1]);
  if(g){let no=num(g.exit_number?.[0]);/* two sources, two numbers: a wrong number is worse than none */if(no&&mine&&no!==mine)no='';const to=uniq([...(g.exit_branch||[]),...(g.exit_toward||[]),...(no?[]:g.exit_name||[])]);
   if(no||to.length){s.board={no,to:to.slice(0,2).map(brief)};s.name=(no?'Exit '+no+' ':'')+(s.board.to.join(', ')||'');s.name=s.name.trim();
    const t=to[0]?' toward '+to[0]:'';if(no)s.text=`Take exit ${no} on the ${side}${t}`;else if(s.fast&&t)s.text=(/\bexit\b/i.test(s.text)?`Take the exit on the ${side}`:`Keep ${side}`)+t;s.svg=null}}
  else if(mine)s.board={no:mine,to:uniq(s.name.replace(/^exit \S+\s*/i,'').split(/\s*[\/;,]\s*/)).slice(0,2).map(brief)};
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

/* the board on the sign: a tab with the exit number, then the words on the board */
function board(el,s,fa){if(!s.board)return false;el.textContent='';if(s.board.no){const b=document.createElement('b');b.className='xno';b.textContent=(fa?'خروجی ':'EXIT ')+s.board.no;el.append(b)}
 for(const t of s.board.to){const x=document.createElement('span');x.className='xto';x.textContent=t;el.append(x)}return true}

/* spoken lines. true: this step was handled here */
function speak(v,s,d,spd,go,said,o){const pre=(t,...f)=>go(t,...f),{A,sayD,faD,low}=o,near=Math.max(180,spd*18),now=Math.max(35,spd*5),k0=s.at+s.icon,use=v.use?'. Use the '+v.use:'',fu=useFaId(v);
 if(v.skip){if(v.skip<4&&v.at-(s.at-d)<Math.max(260,spd*15)){pre('s'+v.skip,strip(v)+use,[v.skip>1?'skip'+Math.min(3,v.skip):'skip1',...fu]);return true}}
 else if(v.next&&d>=now&&!said.has(k0+'y')){if(d<near*1.6)said.add(k0+'m');said.add(k0+'f');if(d<1000)said.add(k0+'h');pre('y','Your exit is next. In '+sayD(d)+', '+low(s.text)+use,['mine',faD(),A,...fu]);return true}
 if(d<now)return false;if(v.skip&&d<near)return true;
 if(d<near)return false;
 if(d>1100){pre('f','In '+sayD(d)+', '+low(s.text)+(v.skip||!v.exit?'':'. Move over to the '+v.side),[faD(),A,...(v.skip||!v.exit?[]:['over'+(v.side==='right'?'R':'L')])]);return true}
 if(d<870&&d>Math.max(480,near*1.25)&&!o.best){pre('h','In '+sayD(d)+', '+low(s.text)+use,[faD(),A,...fu]);return true}
 return!o.best}

/* a few recorded lines of its own, added to the character and to the Farsi voice once those are loaded */
let had=null,faHad=false,busy=false;const b64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer;
async function clips(){if(busy)return;busy=true;try{const v=window.VOICE?.v;if(v&&v!==had){had=v;const j=await(await fetch(`voices/${v.id}/exits.json?v=1`)).json();for(const k in j)v.got.set(k,b64(j[k]))}
 if(!faHad&&FB&&FB!=='wait'&&AC){faHad=true;const j=await(await fetch('fa-exits.json?v=1')).json(),L=[];for(const k in j)L.push([k,j[k][0],await new Promise((o,n)=>AC.decodeAudioData(b64(j[k][1]),o,n))]);
  const old=FB,R=old.sampleRate,gap=Math.round(R*.3),B=AC.createBuffer(old.numberOfChannels,old.length+L.reduce((n,x)=>n+x[2].length+gap,gap),R);for(let c=0;c<old.numberOfChannels;c++)B.getChannelData(c).set(old.getChannelData(c));
  let p=old.length+gap;for(const[k,t,b]of L){for(let c=0;c<B.numberOfChannels;c++)B.getChannelData(c).set(b.getChannelData(0),p);PH[k]=t;PX[k]=[p/R,b.duration];p+=b.length+gap}FB=B}}catch(e){console.warn('exit clips',e)}finally{busy=false}}
setInterval(clips,700);
return{apply,view,strip,words,key,board,speak}})();
document.head.insertAdjacentHTML('beforeend',`<style>
.xno{display:inline-block;background:#0a6b3d;color:#fff;border:2px solid #fff;border-radius:7px;padding:1px 9px 2px;margin:0 9px 0 0;font-weight:900;white-space:nowrap}.fa .xno{margin:0 0 0 9px}
.xto:not(:last-child)::after{content:', '}
#skip{grid-column:1/-1;border-radius:10px;padding:9px 10px;text-align:center;font-weight:900;font-size:25px;line-height:1.1;background:#ffd23f;color:#1a1500}#skip.go{background:#fff;color:#0a5a34}
#turn.exit #then,#turn.exit #tbar{display:none!important}
.easy #skip{font-size:30px}.easy #turn #skip{width:min(100%,420px)}
@media(orientation:landscape) and (max-height:520px){#skip,.easy #skip{font-size:19px;padding:4px 8px}}
</style>`);
