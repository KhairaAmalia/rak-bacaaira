'use strict';
/* Suara dibuat langsung di HP lewat Web Audio, jadi tidak ada file audio yang perlu diunduh. */
const Snd=(()=>{
let ctx,ambOut,fxOut;const bufs={},live={};
const C=()=>{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();ambOut=ctx.createGain();ambOut.connect(ctx.destination);fxOut=ctx.createGain();fxOut.connect(ctx.destination)}if(ctx.state==='suspended')ctx.resume();return ctx};
function noise(kind){C();if(bufs[kind])return bufs[kind];const n=ctx.sampleRate*3,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);let l=0;
for(let i=0;i<n;i++){const w=Math.random()*2-1;if(kind==='brown'){l=(l+.02*w)/1.02;d[i]=l*3.5}else if(kind==='pink'){l=.97*l+.03*w;d[i]=(w*.5+l*2)*.7}else d[i]=w}return bufs[kind]=b}
const flt=(t,f,q=.7)=>{const x=ctx.createBiquadFilter();x.type=t;x.frequency.value=f;x.Q.value=q;return x};
const gn=v=>{const g=ctx.createGain();g.gain.value=v;return g};
function link(...n){for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[n.length-1]}
function bed(kind,filters,vol,lfoOn,rate,depth,dest){const s=ctx.createBufferSource();s.buffer=noise(kind);s.loop=true;const g=gn(vol),fs=filters.map(([t,f,q])=>flt(t,f,q));link(s,...fs,g,dest||ambOut);s.start();const stops=[()=>s.stop()];
if(lfoOn){const o=ctx.createOscillator(),d=gn(depth);o.frequency.value=rate;o.connect(d);d.connect(lfoOn==='gain'?g.gain:fs[0].frequency);o.start();stops.push(()=>o.stop())}return()=>stops.forEach(f=>{try{f()}catch(e){}})}
function ticks(fn,a,b){let t,on=true;const go=()=>{if(!on)return;fn();t=setTimeout(go,a+Math.random()*(b-a))};t=setTimeout(go,a);return()=>{on=false;clearTimeout(t)}}
function burst(freqType,freq,dur,vol,kind='white',dest){const s=ctx.createBufferSource();s.buffer=noise(kind);const f=flt(freqType,freq,.8),g=gn(0),t=ctx.currentTime;link(s,f,g,dest||ambOut);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+dur*.2);g.gain.exponentialRampToValueAtTime(.0005,t+dur);s.start(t,Math.random()*2);s.stop(t+dur+.05)}
function ping(f,dur,vol,sweep){const o=ctx.createOscillator(),g=gn(0),t=ctx.currentTime;o.frequency.setValueAtTime(f,t);if(sweep)o.frequency.linearRampToValueAtTime(f+sweep,t+dur);link(o,g,ambOut);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0005,t+dur);o.start(t);o.stop(t+dur+.05)}
function thunder(){const s=ctx.createBufferSource();s.buffer=noise('brown');const f=flt('lowpass',170),g=gn(0),t=ctx.currentTime;link(s,f,g,ambOut);g.gain.linearRampToValueAtTime(1.6,t+.4);g.gain.exponentialRampToValueAtTime(.001,t+4);s.start(t,Math.random()*2);s.stop(t+4.2)}
const both=(...f)=>()=>f.forEach(x=>x());
const AMB={
'Hujan rintik':()=>bed('white',[['highpass',3500]],.04),
'Hujan deras':()=>bed('white',[['highpass',900],['lowpass',9000]],.11),
'Badai petir':()=>both(bed('white',[['highpass',900],['lowpass',9000]],.12),ticks(thunder,7000,20000)),
'Angin':()=>bed('brown',[['bandpass',500,.5]],.5,'freq',.13,260),
'Kafe':()=>both(bed('pink',[['bandpass',800,.4]],.1,'gain',.2,.03),ticks(()=>ping(2400+Math.random()*900,.12,.025),2000,6000)),
'Perapian':()=>both(bed('brown',[['lowpass',700]],.35),ticks(()=>burst('highpass',2200,.04,.18),90,420)),
'Ombak':()=>bed('brown',[['lowpass',900]],.45,'gain',.1,.35),
'Malam hari':()=>{const o=ctx.createOscillator(),o2=ctx.createOscillator(),g=gn(.01),am=ctx.createOscillator(),ad=gn(.01);o.frequency.value=4400;o2.frequency.value=4650;am.frequency.value=15;am.connect(ad);ad.connect(g.gain);link(o,g,ambOut);o2.connect(g);o.start();o2.start();am.start();return()=>{[o,o2,am].forEach(x=>{try{x.stop()}catch(e){}})}},
'Hutan pagi':()=>both(bed('brown',[['lowpass',500]],.22),ticks(()=>{const f=2400+Math.random()*1200;ping(f,.1,.03,500);setTimeout(()=>ping(f+200,.09,.025,400),140)},1500,5000)),
'Perpustakaan':()=>both(bed('brown',[['lowpass',260]],.22),ticks(()=>burst('bandpass',2500,.2,.05),8000,20000)),
'Kipas angin':()=>{const o=ctx.createOscillator(),g=gn(.015);o.frequency.value=110;link(o,g,ambOut);o.start();return both(bed('brown',[['lowpass',520]],.4),()=>o.stop())},
'Noise cokelat':()=>bed('brown',[['lowpass',1500]],.5)};
const FLIP={'Halaman novel':['bandpass',2600,.18,.16],'Kertas tipis':['highpass',4500,.11,.1],'Buku tebal':['lowpass',1300,.26,.22]};
return{names:Object.keys(AMB),
flip(type,vol){try{C();const p=FLIP[type]||FLIP['Halaman novel'];fxOut.gain.value=vol;burst(p[0],p[1],p[2],p[3]*1.6,'white',fxOut)}catch(e){}},
star(vol){try{C();fxOut.gain.value=vol;[660,880,1320].forEach((f,i)=>setTimeout(()=>{const o=ctx.createOscillator(),g=gn(0),t=ctx.currentTime;o.frequency.value=f;link(o,g,fxOut);g.gain.linearRampToValueAtTime(.18,t+.01);g.gain.exponentialRampToValueAtTime(.0005,t+.3);o.start(t);o.stop(t+.35)},i*90))}catch(e){}},
amb(name,on,vol){try{C();ambOut.gain.value=vol;if(on&&!live[name]&&AMB[name])live[name]=AMB[name]();if(!on&&live[name]){live[name]();delete live[name]}}catch(e){}},
vol(v){if(ambOut)ambOut.gain.value=v},
active(){return Object.keys(live)},
stopAll(){Object.keys(live).forEach(k=>{live[k]();delete live[k]})}}})();
