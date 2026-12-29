"use strict";
/* Only does something inside the iPhone and Android app (app/ folder). It swaps in the phone's own location, voice and speech recognition,
   which keep working when another app, such as DoorDash, is on screen. In a browser this file changes nothing. Loaded before everything else. */
(()=>{
const C=window.Capacitor;if(!C?.isNativePlatform?.())return;
const plug=n=>C.registerPlugin?C.registerPlugin(n):C.Plugins[n],Geo=plug('BackgroundGeolocation'),Tts=plug('TextToSpeech'),Ear=plug('SpeechRecognition'),android=C.getPlatform()==='android';

/* ---------- voice ---------- */
let turn=0,speaking=false;
class Say{constructor(t){this.text=t;this.lang='en-US';this.rate=1;this.volume=1;this.voice=null}}
const synth={get speaking(){return speaking},pending:false,paused:false,getVoices:()=>[],addEventListener(){},removeEventListener(){},resume(){},pause(){},
 cancel(){turn++;speaking=false;Tts.stop().catch(()=>{})},
 speak(u){const me=++turn;if(!String(u.text||'').trim())return void setTimeout(()=>u.onend?.({}));speaking=true;const end=()=>{if(me===turn)speaking=false;u.onend?.({})};
  Tts.speak({text:u.text,lang:u.lang||'en-US',rate:Math.min(1.2,u.rate||1),pitch:1,volume:u.volume??1,category:'playback',queueStrategy:0}).then(end,end)}};
Object.defineProperty(window,'speechSynthesis',{value:synth,configurable:true});window.SpeechSynthesisUtterance=Say;

/* ---------- hearing ---------- */
/* Android's web view has no speech recognition, so this looks like the browser's and uses the phone's */
class Recognition{constructor(){this.lang='en-US';this.L=[];this.done=false}
 async start(){try{const a=await Ear.available();if(!a.available)return this.fail('service-not-allowed');let p=await Ear.checkPermissions();if(p.speechRecognition!=='granted')p=await Ear.requestPermissions();if(p.speechRecognition!=='granted')return this.fail('not-allowed');
   this.L.push(await Ear.addListener('partialResults',e=>{const t=e.matches?.[0];if(t&&!this.done){this.t=t;this.onresult?.({resultIndex:0,results:[Object.assign([{transcript:t}],{isFinal:false})]})}}));
   this.L.push(await Ear.addListener('listeningState',e=>{if(e.status==='stopped')setTimeout(()=>this.end(),250)}));
   if(this.done)return this.off();await Ear.start({language:this.lang,maxResults:1,partialResults:true,popup:false});this.onstart?.({})}catch(e){this.fail(/permission/i.test(e?.message||'')?'not-allowed':'no-speech')}}
 fail(error){this.onerror?.({error});this.end()}
 off(){this.L.forEach(l=>l.remove());this.L=[]}
 end(){if(this.done)return;this.done=true;this.off();this.onend?.({})}
 stop(){Ear.stop().catch(()=>{});setTimeout(()=>this.end(),400)}abort(){this.stop()}}
if(android)window.SpeechRecognition=window.webkitSpeechRecognition=Recognition;

/* ---------- location ----------
   In the background only while driving to a place. Otherwise location stops when the app is not on screen. */
let id=null,mode='',swap=0,told=false;
const words=()=>S.lang==='fa'?['ناوبری روشن است','مسیر در حال اجراست. برای خاموش کردن، در برنامه پایان را بزنید']:['Navigation is on','Following your route. Tap End in the app to stop'];
async function watchGps(m){if(mode===m)return;mode=m;const me=++swap,old=id;id=null;if(old)await Geo.removeWatcher({id:old}).catch(()=>{});if(me!==swap)return;
 const[t,b]=words(),n=await Geo.addWatcher({requestPermissions:true,stale:false,distanceFilter:0,...(m==='drive'?{backgroundTitle:t,backgroundMessage:b}:{})},(l,e)=>{if(me!==swap)return;
  if(e){if(e.code==='NOT_AUTHORIZED'&&!told){told=true;$('road').textContent='Location blocked';toast('Location is blocked. Allow it for this app in your phone’s settings.')}return}
  if(l)gps({timestamp:l.time||Date.now(),coords:{longitude:l.longitude,latitude:l.latitude,accuracy:l.accuracy,speed:l.speed,heading:l.bearing}})});
 if(me!==swap)Geo.removeWatcher({id:n}).catch(()=>{});else id=n}
window.NATIVE={android,Recognition:android?Recognition:window.webkitSpeechRecognition,talking:()=>speaking,start:()=>watchGps('look'),mode:()=>mode};
addEventListener('load',()=>{Object.assign(FA,{'Location is blocked. Allow it for this app in your phone’s settings.':'موقعیت مکانی بسته است. در تنظیمات گوشی برای این برنامه اجازه بدهید.'});
 {const base=begin;begin=x=>{base(x);if(!x)watchGps('drive')}}
 {const base=stop;stop=k=>{base(k);watchGps('look')}}
 /* the recorded voices play through the web page, which the phone may silence in the background. The phone's own voice doesn't stop */
 {const base=say;say=t=>{if(!document.hidden||window.VOICE?.alive())return base(t);if(S.vlang==='fa'||!S.voice||S.mute)return;window.hushVoice?.();EXP.forEach(([a,b])=>t=t.replace(a,b));const u=new Say(t);u.rate=1.03;synth.speak(u)}}
 /* Android's back button closes what is open before it leaves the app */
 plug('App')?.addListener?.('backButton',()=>{if(!$('sheet').hidden)return $('shut').click();if(PLACES?.asking)return PLACES.done();if(!$('list').hidden)return void($('list').hidden=true);if(dest&&!driving)return stop();plug('App').minimizeApp()})});
})();
