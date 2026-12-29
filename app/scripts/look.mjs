/* Asks the running Android app a few questions, then presses Start and checks that the phone's own location reaches the map. */
const [page] = (await (await fetch('http://127.0.0.1:9333/json')).json()).filter(p => p.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n = 0; const wait = {}; ws.onmessage = e => { const m = JSON.parse(e.data); wait[m.id]?.(m.result); };
const ask = expression => new Promise(r => { wait[++n] = m => r(m.exceptionDetails ? 'ERROR ' + m.exceptionDetails.exception?.description : m.result.value); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } })); });
const out = {
  native: await ask('!!window.NATIVE&&NATIVE.android'), parts: await ask('!!(window.TRIP&&window.PLACES&&window.ROADSIDE&&window.HEY&&window.SIGNAL)'),
  plugins: await ask("Capacitor.PluginHeaders.map(p=>p.name).join(' ')"), start: await ask("!document.getElementById('start').disabled"),
};
await ask("document.getElementById('start').click()"); await new Promise(r => setTimeout(r, 8000));
out.location = await ask('JSON.stringify(pos)');
out.voice = await ask("new Promise(r=>{const u=new SpeechSynthesisUtterance('Turn left');u.onend=()=>r('spoke');speechSynthesis.speak(u);setTimeout(()=>r('no answer'),6000)})");
console.log(`::notice title=App check::${JSON.stringify(out)}`);
ws.close();
if (out.native !== true || out.parts !== true || out.start !== true || !/-77\.4/.test(out.location)) { console.log('::error::The app opened but something is missing'); process.exit(1); }
