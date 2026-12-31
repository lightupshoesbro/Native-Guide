/* Native-Guide sound: original music, sound effects and haptics, all made live with Web Audio (no audio files, works offline).
   Shared by the guide (index.html) and the Field Map (map/index.html). Settings in LS ng-snd. Exposed as window.NGS. */
(function(){
"use strict";
const KEY="ng-snd";
const DEF={music:true,sfx:true,hap:true,mv:.45,sv:.7,menu:"auto"};
let S=Object.assign({},DEF);try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const IS_MAP=/\/map\//.test(location.pathname);
// The map inside the guide (iframe) hands its sounds to the guide, which plays the map music while the map is open.
const UP=(()=>{try{return IS_MAP&&window.parent!==window&&window.parent.NGS?window.parent.NGS:null}catch(e){return null}})();
let A=null,MASTER,MUS,FX,NOISE,REV;
const mtof=m=>440*Math.pow(2,(m-69)/12);

/* ---------- audio graph */
function init(){if(A)return A;const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
  A=new C({latencyHint:"balanced"});MASTER=A.createGain();MASTER.gain.value=1;
  const comp=A.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=3;MASTER.connect(comp);comp.connect(A.destination);
  MUS=A.createGain();MUS.gain.value=S.music?S.mv*1.5:0;FX=A.createGain();FX.gain.value=S.sfx?S.sv*1.6:0;
  // small room reverb shared by music and effects
  REV=A.createConvolver();const len=A.sampleRate*1.6,ir=A.createBuffer(2,len,A.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)}REV.buffer=ir;
  const rg=A.createGain();rg.gain.value=.22;REV.connect(rg);rg.connect(MASTER);
  MUS.connect(MASTER);FX.connect(MASTER);
  const nb=A.createBuffer(1,A.sampleRate*2,A.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;NOISE=nb;
  return A}
function unlock(){if(UP||window.__ngSafe)return;if(!init())return;if(A.state==="suspended")A.resume();if(!SEQ.timer)SEQ.start()}
["pointerdown","keydown","touchstart"].forEach(e=>addEventListener(e,unlock,{capture:true,passive:true}));

/* ---------- instruments: each schedules one note at time t into a destination */
function env(g,t,a,peak,d,sus,r,end){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.setTargetAtTime(peak*sus,t+a,d/3);g.gain.setTargetAtTime(0,end,r/3)}
function out(dst,rev){const g=A.createGain();g.connect(dst);if(rev){const s=A.createGain();s.gain.value=rev;g.connect(s);s.connect(REV)}return g}
const I={
 pluck(dst,m,t,dur,v=.18,rev=.3){const o=A.createOscillator(),f=A.createBiquadFilter(),g=out(dst,rev);o.type="triangle";o.frequency.value=mtof(m);f.type="lowpass";f.frequency.setValueAtTime(4200,t);f.frequency.exponentialRampToValueAtTime(700,t+.35);o.connect(f);f.connect(g);env(g,t,.005,v,.25,.15,.25,t+dur);o.start(t);o.stop(t+dur+.4)},
 kalimba(dst,m,t,v=.16){const o=A.createOscillator(),o2=A.createOscillator(),g=out(dst,.45),g2=A.createGain();o.type="sine";o2.type="sine";o.frequency.value=mtof(m);o2.frequency.value=mtof(m)*5.4;g2.gain.value=.12;o2.connect(g2);g2.connect(g);o.connect(g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0005,t+1.4);o.start(t);o2.start(t);o.stop(t+1.5);o2.stop(t+1.5)},
 marimba(dst,m,t,v=.16){const o=A.createOscillator(),o2=A.createOscillator(),g=out(dst,.2),g2=A.createGain();o.type="sine";o2.type="sine";o.frequency.value=mtof(m);o2.frequency.value=mtof(m)*4;g2.gain.value=.25;o2.connect(g2);g2.connect(g);o.connect(g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0005,t+.5);o.start(t);o2.start(t);o.stop(t+.55);o2.stop(t+.55)},
 bell(dst,m,t,v=.1,len=1.8,rev=.5){const c=A.createOscillator(),mo=A.createOscillator(),mg=A.createGain(),g=out(dst,rev);c.frequency.value=mtof(m);mo.frequency.value=mtof(m)*3.5;mg.gain.setValueAtTime(mtof(m)*2,t);mg.gain.exponentialRampToValueAtTime(1,t+len);mo.connect(mg);mg.connect(c.frequency);c.connect(g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0005,t+len);c.start(t);mo.start(t);c.stop(t+len+.05);mo.stop(t+len+.05)},
 epiano(dst,m,t,dur,v=.07){const c=A.createOscillator(),mo=A.createOscillator(),mg=A.createGain(),g=out(dst,.4);c.type="sine";c.frequency.value=mtof(m);mo.frequency.value=mtof(m);mg.gain.setValueAtTime(mtof(m)*1.2,t);mg.gain.exponentialRampToValueAtTime(mtof(m)*.15,t+1);mo.connect(mg);mg.connect(c.frequency);c.connect(g);env(g,t,.01,v,1.2,.35,.6,t+dur);c.start(t);mo.start(t);c.stop(t+dur+.8);mo.stop(t+dur+.8)},
 pad(dst,ms,t,dur,v=.035,cut=1100,type="sawtooth"){const f=A.createBiquadFilter(),g=out(dst,.6);f.type="lowpass";f.frequency.value=cut;f.Q.value=.4;f.connect(g);env(g,t,Math.min(1.2,dur*.3),v,.5,.85,Math.min(1.4,dur*.4),t+dur);for(const m of ms)for(const dt of [-7,6]){const o=A.createOscillator();o.type=type;o.frequency.value=mtof(m);o.detune.value=dt;o.connect(f);o.start(t);o.stop(t+dur+1.6)}},
 bass(dst,m,t,dur,v=.16,cut=600){const o=A.createOscillator(),o2=A.createOscillator(),f=A.createBiquadFilter(),g=out(dst,0);o.type="triangle";o2.type="square";o.frequency.value=o2.frequency.value=mtof(m);const g2=A.createGain();g2.gain.value=.25;o2.connect(g2);g2.connect(f);o.connect(f);f.type="lowpass";f.frequency.value=cut;f.connect(g);env(g,t,.006,v,.2,.6,.08,t+dur);o.start(t);o2.start(t);o.stop(t+dur+.2);o2.stop(t+dur+.2)},
 lead(dst,m,t,dur,v=.06){const o=A.createOscillator(),o2=A.createOscillator(),f=A.createBiquadFilter(),g=out(dst,.35),lfo=A.createOscillator(),lg=A.createGain();o.type="sawtooth";o2.type="square";o.frequency.value=mtof(m);o2.frequency.value=mtof(m)*1.003;lfo.frequency.value=5.2;lg.gain.value=4;lfo.connect(lg);lg.connect(o.detune);f.type="lowpass";f.Q.value=2;f.frequency.setValueAtTime(800,t);f.frequency.linearRampToValueAtTime(2600,t+.06);f.frequency.setTargetAtTime(1500,t+.08,.15);const g2=A.createGain();g2.gain.value=.4;o2.connect(g2);g2.connect(f);o.connect(f);f.connect(g);env(g,t,.02,v,.3,.75,.12,t+dur);[o,o2,lfo].forEach(x=>{x.start(t);x.stop(t+dur+.3)})},
 noise(dst,t,dur,v,type="highpass",freq=7000,q=.7,rev=0){const s=A.createBufferSource(),f=A.createBiquadFilter(),g=out(dst,rev);s.buffer=NOISE;s.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;s.connect(f);f.connect(g);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+dur);s.start(t,Math.random()*1.5);s.stop(t+dur+.02)},
 kick(dst,t,v=.5){const o=A.createOscillator(),g=out(dst,0);o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(55,t+.14);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.32);o.connect(g);o.start(t);o.stop(t+.34)},
 tom(dst,t,m=50,v=.32){const o=A.createOscillator(),g=out(dst,.25);o.frequency.setValueAtTime(mtof(m)*1.6,t);o.frequency.exponentialRampToValueAtTime(mtof(m),t+.09);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.4);o.connect(g);o.start(t);o.stop(t+.42)},
 hat(dst,t,v=.05,len=.05){I.noise(dst,t,len,v,"highpass",8000)},
 clap(dst,t,v=.12){for(const d of [0,.012,.024])I.noise(dst,t+d,.12,v,"bandpass",1500,1.2,.3)},
 tick(dst,t,v=.06,hi=false){const o=A.createOscillator(),g=out(dst,0);o.type="square";o.frequency.value=hi?2400:1800;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+.03);const f=A.createBiquadFilter();f.type="highpass";f.frequency.value=1200;o.connect(f);f.connect(g);o.start(t);o.stop(t+.04)},
 bird(dst,t,v=.035){const n=2+Math.floor(Math.random()*4),base=2400+Math.random()*1600;for(let i=0;i<n;i++){const o=A.createOscillator(),g=out(dst,.5),tt=t+i*(.09+Math.random()*.05);o.type="sine";o.frequency.setValueAtTime(base*(1+Math.random()*.2),tt);o.frequency.exponentialRampToValueAtTime(base*(1.35+Math.random()*.3),tt+.05);o.frequency.exponentialRampToValueAtTime(base*.9,tt+.08);g.gain.setValueAtTime(0,tt);g.gain.linearRampToValueAtTime(v,tt+.01);g.gain.exponentialRampToValueAtTime(.0005,tt+.09);o.connect(g);o.start(tt);o.stop(tt+.1)}},
 swell(dst,t,dur,v=.05){const s=A.createBufferSource(),f=A.createBiquadFilter(),g=out(dst,.4);s.buffer=NOISE;s.loop=true;f.type="bandpass";f.Q.value=1.2;f.frequency.setValueAtTime(400,t);f.frequency.exponentialRampToValueAtTime(5000,t+dur);s.connect(f);f.connect(g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+dur*.9);g.gain.linearRampToValueAtTime(0,t+dur);s.start(t);s.stop(t+dur+.05)}
};

/* ---------- tracks. All melodies and progressions are original. Steps are 16th notes, 16 per bar. */
const CH=(root,q)=>({maj:[0,4,7],min:[0,3,7],maj7:[0,4,7,11],m7:[0,3,7,10],dom7:[0,4,7,10],six:[0,4,7,9],sus:[0,5,7]}[q]).map(x=>root+x);
function rng(seed){let s=seed>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const TR={
 wood:{n:"Woodland",bpm:68,bars:8,chords:[CH(62,"maj7"),CH(59,"m7"),CH(55,"maj7"),CH(57,"six"),CH(62,"maj7"),CH(54,"m7"),CH(55,"maj7"),CH(57,"sus")],
  pent:[62,64,66,69,71,74,76,78,81],
  step(d,bar,s,t,sd){const c=this.chords[bar];if(s===0){I.pad(d,c.map(x=>x+12),t,sd*16,.022,1400,"triangle");I.bass(d,c[0]-12,t,sd*14,.05,500)}
   const r=rng(bar*97+s*13+7)();if(s%2===0&&r<.32){const p=this.pent;I.kalimba(d,p[Math.floor(rng(bar*31+s)()*p.length)]+12*(r<.08),t,.22)}
   if(s===6&&bar%2===1&&Math.random()<.7)I.bird(d,t+Math.random()*.4);if(s===13&&Math.random()<.35)I.bird(d,t)},
  amb(d,t,dur){I.noise(d,t,dur,.012,"bandpass",650,.5,.2)}},
 up:{n:"Upbeat",bpm:112,bars:8,chords:[CH(55,"maj"),CH(50,"maj"),CH(52,"min"),CH(48,"maj"),CH(55,"maj"),CH(50,"maj"),CH(48,"maj"),CH(50,"dom7")],
  arp:[0,1,2,1,0,2,1,2],mel:[[0,79,3],[4,76,2],[6,74,2],[8,76,4],[12,79,4]],
  step(d,bar,s,t,sd){const c=this.chords[bar];if(s%4===0)I.kick(d,t,.13);if(s%4===2)I.hat(d,t,.035);if(s%8===4)I.clap(d,t,.05);
   if(s%2===0)I.marimba(d,c[this.arp[(s/2)%8]%c.length]+12,t,.2);if(s===0||s===6||s===10)I.bass(d,c[0]-12,t,sd*3,.07,900);
   if(bar%2===1)for(const [st,m,l] of this.mel)if(st===s)I.bell(d,m+(bar===7?2:0)-(bar===3?2:0),t,.09,1.2,.35);
   if(s===0&&bar%4===0)I.pad(d,c.map(x=>x+12),t,sd*64,.012,1800)}},
 calm:{n:"Calm",bpm:64,bars:8,chords:[CH(53,"maj7"),CH(57,"m7"),CH(50,"m7"),CH(58,"maj7"),CH(53,"maj7"),CH(57,"m7"),CH(55,"m7"),CH(48,"sus")],
  step(d,bar,s,t,sd){const c=this.chords[bar];if(s===0){c.forEach((m,i)=>I.epiano(d,m+12,t+i*.025,sd*7,.08));I.bass(d,c[0]-12,t,sd*15,.04,400)}
   if(s===6)c.slice(1).forEach((m,i)=>I.epiano(d,m+12,t+i*.02,sd*5,.055));
   const r=rng(bar*53+s*7+3)();if(s%4===2&&r<.3)I.bell(d,c[Math.floor(r*10)%c.length]+24,t,.06,2.4,.7)}},
 quiz:{n:"Quiz",bpm:124,bars:8,chords:[CH(57,"min"),CH(53,"maj"),CH(48,"maj"),CH(55,"maj"),CH(57,"min"),CH(53,"maj"),CH(50,"min"),CH(52,"maj")],
  step(d,bar,s,t,sd){const c=this.chords[bar];I.tick(d,t,s%4===0?.035:.016,s%8===0);if(s%4===0)I.kick(d,t,.14);if(s%8===4)I.clap(d,t,.07);
   if(s%2===0)I.bass(d,(s%4===0?c[0]:c[0]+12)-12,t,sd*1.6,.06,1000);
   if(s%2===1||s%4===0)I.pluck(d,c[[0,1,2,1][(s>>1)%4]]+12+(s>=8?12:0),t,sd*.9,.09,.15);
   if(bar===7&&s===0)I.swell(d,t,sd*16,.05);if(s===0&&bar%2===0)I.pad(d,c,t,sd*32,.014,1400)}},
 flash:{n:"Study",bpm:80,bars:4,swing:.14,chords:[CH(63,"maj7"),CH(60,"m7"),CH(56,"maj7"),CH(58,"dom7")],
  step(d,bar,s,t,sd){const c=this.chords[bar];if(s===0||s===6)c.forEach((m,i)=>I.epiano(d,m,t+i*.03,sd*(s===0?5:9),.07));
   if(s===0||s===10)I.kick(d,t,.12);if(s===8)I.noise(d,t,.18,.06,"bandpass",1800,.8,.1);if(s%2===0)I.hat(d,t,s%4===2?.03:.016,.04);
   if(s===0)I.bass(d,c[0]-12,t,sd*12,.05,450);if(s===12&&bar%2===1)I.bell(d,c[2]+24,t,.05,2,.6)},
  amb(d,t,dur){for(let i=0;i<dur*3;i++)I.noise(d,t+Math.random()*dur,.012,.02,"highpass",3000)}},
 g_link:{n:"Pollen Drift",bpm:100,bars:8,chords:[CH(53,"maj7"),CH(50,"m7"),CH(58,"maj7"),CH(55,"six"),CH(53,"maj7"),CH(57,"m7"),CH(58,"maj7"),CH(48,"sus")],
  pent:[65,67,69,72,74,77,79,81],
  step(d,bar,s,t,sd){const c=this.chords[bar];if(s===0){I.pad(d,c.map(x=>x+12),t,sd*16,.016,1300,"triangle");I.bass(d,c[0]-12,t,sd*6,.06,500)}if(s===8)I.bass(d,c[2]-12,t,sd*5,.045,500);
   if(s%4===2)I.hat(d,t,.022,.04);if(s===4||s===12)I.noise(d,t,.08,.03,"bandpass",5200,1,.1);
   if(s%2===0){const p=this.pent,r=rng(bar*41+s*7+this.loop%2)();if(r<.55)I.kalimba(d,p[(s/2+bar*3)%p.length]+(r<.12?12:0),t,.13)}
   if(bar%4===3&&s===10)I.bell(d,c[1]+24,t,.05,2,.6)}},
 g_web:{n:"Undergrowth",bpm:88,bars:8,chords:[CH(50,"m7"),CH(55,"dom7"),CH(50,"m7"),CH(48,"maj"),CH(46,"maj7"),CH(48,"maj"),CH(50,"m7"),CH(57,"sus")],
  step(d,bar,s,t,sd){const c=this.chords[bar];if(s===0||s===10)I.kick(d,t,.11);if(s===14)I.tom(d,t,45,.1);if(s%4===2)I.noise(d,t,.06,.025,"highpass",6500);
   if(s%2===0)I.pluck(d,c[[0,2,1,3][(s>>1)%4]%c.length]+12,t,sd*1.4,.08,.25);if(s===0)I.bass(d,c[0]-12,t,sd*7,.07,450);if(s===8)I.bass(d,c[0]-5,t,sd*6,.05,450);
   if(s===0&&bar%2===0)I.pad(d,c,t,sd*32,.012,900,"triangle");if(s===6&&bar%2===1)I.marimba(d,c[2]+24,t,.08);if(s===12&&bar===7)I.bird(d,t,.025)}},
 g_season:{n:"Turning Year",bpm:76,bars:8,swing:.12,chords:[CH(51,"maj7"),CH(48,"m7"),CH(56,"maj7"),CH(58,"sus"),CH(51,"maj7"),CH(55,"m7"),CH(53,"m7"),CH(58,"dom7")],
  mel:[[0,75,4],[6,79,2],[8,77,6]],
  step(d,bar,s,t,sd){const c=this.chords[bar];if(s===0||s===8)c.forEach((m,i)=>I.epiano(d,m+12,t+i*.03,sd*(s?6:7),.06));if(s===0)I.bass(d,c[0]-12,t,sd*14,.05,420);
   if(s%4===2)I.hat(d,t,.018,.04);if(s===12)I.noise(d,t,.12,.03,"bandpass",2200,.8,.2);
   if(bar%2===0)for(const [st,m] of this.mel)if(st===s)I.bell(d,m+(bar===4?-2:bar===6?2:0),t,.07,1.8,.55)}},
 g_hab:{n:"Ridge Walk",bpm:108,bars:8,chords:[CH(55,"maj"),CH(52,"min"),CH(48,"maj"),CH(50,"maj"),CH(55,"maj"),CH(59,"min"),CH(48,"maj"),CH(50,"dom7")],
  step(d,bar,s,t,sd){const c=this.chords[bar];if(s%8===0)I.kick(d,t,.12);if(s%8===4)I.clap(d,t,.045);if(s%2===1)I.hat(d,t,.018,.035);
   if(s===0||s===3||s===8||s===11)I.bass(d,(s>=8?c[2]:c[0])-12,t,sd*2,.07,800);
   if(s%2===0&&s!==6&&s!==14)I.marimba(d,c[(s>>1)%3]+12,t,.1);if(s===6&&bar%2===1)I.bell(d,c[0]+24,t,.07,1.4,.45);if(s===0&&bar%4===0)I.pad(d,c.map(x=>x+12),t,sd*64,.01,1600)}},
 g_comp:{n:"Rival Ridge",bpm:128,bars:8,chords:[CH(50,"min"),CH(46,"maj"),CH(53,"maj"),CH(48,"maj"),CH(50,"min"),CH(46,"maj"),CH(43,"min"),CH(45,"dom7")],
  mel:[[[0,74,3],[3,77,3],[6,81,2],[8,79,4],[12,77,2],[14,76,2]],[[0,74,6],[6,72,2],[8,70,4],[12,72,4]],[[0,77,3],[3,81,3],[6,84,2],[8,82,4],[12,81,4]],[[0,79,6],[6,76,2],[8,72,8]],
       [[0,74,3],[3,77,3],[6,81,2],[8,86,4],[12,84,2],[14,82,2]],[[0,81,6],[6,79,2],[8,77,4],[12,74,4]],[[0,79,4],[4,77,2],[6,74,2],[8,70,4],[12,74,4]],[[0,73,4],[4,76,4],[8,79,4],[12,81,4]]],
  /* same melody and chords in every world, but each world has its own band (window.__cmpW is the world the player is in) */
  twang(d,m,t,dur,v){/* plucked steel string with a little bend: banjo/guitar flavour */const o=A.createOscillator(),f=A.createBiquadFilter(),g=out(d,.15);o.type="sawtooth";o.frequency.setValueAtTime(mtof(m)*1.035,t);o.frequency.exponentialRampToValueAtTime(mtof(m),t+.05);
   f.type="lowpass";f.Q.value=4;f.frequency.setValueAtTime(3200,t);f.frequency.exponentialRampToValueAtTime(500,t+Math.min(dur,.35));g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+Math.max(.12,dur));o.connect(f);f.connect(g);o.start(t);o.stop(t+Math.max(.12,dur)+.02)},
  V:[
   {/* 0 Backyard Brawl: bouncy marimba band, light drums */
    perc(d,b,s,t){if(s%8===0)I.kick(d,t,.13);if(s===4||s===12)I.clap(d,t,.05);if(s%2===1)I.hat(d,t,.014,.03);if(s===14&&b%2)I.tick(d,t,.05,true)},
    rhy(d,c,b,s,t,sd){if(s%2===0)I.marimba(d,c[(s>>1)%3]+12,t,.09)},
    ld(d,m,t,dur){I.marimba(d,m,t,.11);I.marimba(d,m+12,t,.04)},
    col(d,c,b,s,t){if(s===10&&b%2===0)I.kalimba(d,c[2]+24,t,.08)}},
   {/* 1 Trailside Tussle: western twang and clip-clop */
    perc(d,b,s,t){if(s===0||s===8)I.kick(d,t,.15);if(s%4===2)I.tick(d,t,.06,true);if(s%4===3)I.tick(d,t,.045,false);if(s===4||s===12)I.clap(d,t,.05)},
    rhy(d,c,b,s,t,sd){if(s%4===0)this.tw(d,c[0]+12,t,sd*2,.07);if(s%4===2)this.tw(d,c[2]+12,t,sd*1.5,.05)},
    ld(d,m,t,dur){this.tw(d,m-12,t,dur,.09);this.tw(d,m,t,dur*.6,.04)},
    col(d,c,b,s,t){if(s===15&&b%4===3)I.bell(d,c[0]+24,t,.04,1,.4)}},
   {/* 2 Creekbed Clash: watery electric piano, kalimba droplets, birds */
    perc(d,b,s,t){if(s===0||s===10)I.kick(d,t,.11);if(s%4===3)I.hat(d,t,.014,.04);if(s===12)I.clap(d,t,.035)},
    rhy(d,c,b,s,t,sd){if(s===0||s===8)c.forEach(x=>I.epiano(d,x+12,t,sd*7,.035));if(s%3===1)I.kalimba(d,c[(s+b)%3]+24,t,.06)},
    ld(d,m,t,dur){I.bell(d,m,t,.08,1.4,.5);I.epiano(d,m-12,t,dur,.03)},
    col(d,c,b,s,t){if(s===6&&b%2===0)I.bird(d,t,.03)}},
   {/* 3 Canyon Cup: desert toms, shaker, low twang */
    perc(d,b,s,t){if(s%4===0)I.kick(d,t,.15);if([0,3,6,10,13].includes(s))I.tom(d,t,36+(s%3)*4,.15);I.hat(d,t,s%2?.012:.02,.025);if(s===12)I.clap(d,t,.06)},
    rhy(d,c,b,s,t,sd){if(s%2===0)this.tw(d,(s%4===0?c[0]:c[2]),t,sd*1.2,.065)},
    ld(d,m,t,dur){I.lead(d,m,t,dur,.08);this.tw(d,m,t,dur*.4,.03)},
    col(d,c,b,s,t){if(s===8&&b%2)I.bell(d,c[1]+12,t,.05,2,.6)}},
   {/* 4 Grand Gathering: full taiko and orchestra */
    perc(d,b,s,t){if(s%4===0)I.kick(d,t,.16);if([0,3,6,10].includes(s))I.tom(d,t,38+(s===6?5:0),.16);if(s===4||s===12)I.clap(d,t,.07);if(s%2===1)I.hat(d,t,.02,.03);if(b%4===3&&b!==7&&s>=12)I.tom(d,t,45+(s-12)*3,.14)},
    rhy(d,c,b,s,t,sd){if(s%2===0)I.pluck(d,c[(s>>1)%3]+12,t,sd*.8,.075,.2)},
    ld(d,m,t,dur){I.lead(d,m,t,dur,.085)},
    col(d,c,b,s,t){if(s===8&&b%2===0)I.bell(d,c[2]+24,t,.06,1.6,.5)}},
   {/* 5 Fogbank Bluffs: misty half-time, bells and wide pads */
    perc(d,b,s,t){if(s===0)I.kick(d,t,.13);if(s===8)I.clap(d,t,.05);if(s===6||s===14)I.hat(d,t,.012,.08);if(s===0)I.noise(d,t,.9,.012,"bandpass",900,.6,.6)},
    rhy(d,c,b,s,t,sd){if(s%4===0)I.bell(d,c[(s>>2)%3]+24,t,.05,2.2,.7);if(s===0)I.pad(d,c.map(x=>x+24),t,sd*16,.012,2400,"triangle")},
    ld(d,m,t,dur){I.epiano(d,m,t,dur,.06);I.bell(d,m+12,t,.025,1.6,.7)},
    col(d,c,b,s,t){}},
   {/* 6 Moonlight Finals: night synthwave, 16th arps and pulsing bass */
    perc(d,b,s,t){if(s%4===0)I.kick(d,t,.17);if(s===4||s===12){I.clap(d,t,.07);I.noise(d,t,.1,.03,"bandpass",2400,.8,.3)}I.hat(d,t,s%2?.014:.022,.02)},
    rhy(d,c,b,s,t,sd){I.pluck(d,c[s%3]+24+(s%6>2?12:0),t,sd*.6,.04,.35)},
    ld(d,m,t,dur){I.lead(d,m,t,dur,.075);I.lead(d,m+12,t,dur,.025)},
    col(d,c,b,s,t,sd){if(s===6||s===14)c.forEach(x=>I.epiano(d,x+12,t,sd*1.5,.025))}}],
  /* every second pass is the DROP: a snare-roll build and a 2-step gap end the first pass, then a big hit, heavy four-on-the-floor and a deep, smooth sub bass (one soft swell per beat, no fast wobble: it sounded like a frog) under the world's lead */
  wub(d,m,t,dur,v){const o=A.createOscillator(),o2=A.createOscillator(),f=A.createBiquadFilter(),g=out(d,0);o.type="triangle";o2.type="sawtooth";o.frequency.value=mtof(m)*2;o2.frequency.value=mtof(m);f.type="lowpass";f.Q.value=.7;
   f.frequency.setValueAtTime(160,t);f.frequency.exponentialRampToValueAtTime(420,t+dur*.4);f.frequency.exponentialRampToValueAtTime(180,t+dur);
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.setValueAtTime(v,t+dur*.9);g.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(f);o2.connect(f);f.connect(g);o.start(t);o2.start(t);o.stop(t+dur+.02);o2.stop(t+dur+.02)},
  step(d,bar,s,t,sd){const c=this.chords[bar];const half=this.loop%2;const V=this.V[((window.__cmpW|0)%this.V.length+this.V.length)%this.V.length];V.tw=this.twang;
   const gap=!half&&bar===7&&s>=14;if(gap)return;
   if(!half&&bar===7&&s>=8){I.clap(d,t,.03+(s-8)*.012);if(s%2===0)I.tom(d,t,40+(s-8)*2,.12);I.hat(d,t,.03,.02)}
   if(half){/* the drop */
    if(bar===0&&s===0){I.kick(d,t,.32);I.tom(d,t,28,.2);I.noise(d,t,1.4,.07,"highpass",5000,.7,.6);I.swell(d,t,sd*2,.05)}
    if(s%4===0)I.kick(d,t,.24);if(s===4||s===12){I.clap(d,t,.11);I.noise(d,t,.12,.05,"bandpass",1800,.8,.2)}if(s%2===1)I.hat(d,t,.03,.03);if(s===10)I.tom(d,t,38,.12);
    if(s%4===0)this.wub(d,(s===12?c[2]:c[0])-24,t,sd*4,.07);
    if(s%4===2)V.rhy(d,c,bar,s,t,sd);
    if(s===0&&bar%2===0)I.pad(d,c.map(x=>x+12),t,sd*16,.014,2000);
    for(const [st,m,l] of this.mel[bar])if(st===s)V.ld(d,m,t,sd*l*.9);
    if(bar===7&&s===0)I.swell(d,t,sd*16,.05);return}
   /* first pass: the world's own band */
   if(!(bar===7&&s>=8))V.perc(d,bar,s,t,sd);
   V.rhy(d,c,bar,s,t,sd);if(s%2===0)I.bass(d,c[0]-12,t,sd*1.6,.07,900);
   if(s===0)I.pad(d,c.map(x=>x+12),t,sd*16,.018,1600);if(bar===7&&s===0)I.swell(d,t,sd*16,.07);
   if(bar>=4)for(const [st,m,l] of this.mel[bar])if(st===s)V.ld(d,m,t,sd*l*.9*.8);
   V.col(d,c,bar,s,t,sd)}},
 map:{n:"Explore",bpm:118,bars:8,chords:[CH(48,"maj"),CH(55,"maj"),CH(57,"min"),CH(53,"maj"),CH(48,"maj"),CH(55,"maj"),CH(53,"maj"),CH(55,"maj")],
  mel:[[[0,67,2],[2,72,2],[4,76,4],[8,74,2],[10,72,2],[12,74,4]],[[0,71,6],[6,67,2],[8,74,4],[12,79,4]],[[0,76,2],[2,74,2],[4,72,4],[8,69,2],[10,72,2],[12,76,4]],[[0,77,6],[6,76,2],[8,74,8]],
       [[0,79,2],[2,77,2],[4,76,4],[8,72,2],[10,76,2],[12,79,4]],[[0,83,4],[4,81,2],[6,79,2],[8,74,8]],[[0,77,2],[2,76,2],[4,77,4],[8,81,4],[12,79,4]],[[0,79,4],[4,77,2],[6,74,2],[8,74,4],[12,71,4]]],
  step(d,bar,s,t,sd){const c=this.chords[bar];const half=this.loop%2;
   if(s%4===0)I.kick(d,t,.15);if(s===4||s===12)I.clap(d,t,.05);if(s%2===1)I.hat(d,t,.022);if(s===14||s===15)I.tom(d,t,s===14?57:52,.12);
   if(s%2===0)I.bass(d,(s%8===6?c[2]:c[0])-12,t,sd*1.7,.07,1100);
   if(s===0)I.pad(d,c.map(x=>x+12),t,sd*16,.016,1500);
   if(half)for(const [st,m,l] of this.mel[bar])if(st===s)I.lead(d,m,t,sd*l*.92,.09);
   if(!half&&s%4===2)I.pluck(d,c[(s>>2)%3]+24,t,sd,.07,.3);if(!half&&s===0&&bar%2===0)I.bell(d,c[1]+24,t,.06,2,.5)}}
};

/* ---------- sequencer: lookahead scheduling, crossfades between tracks.
   Notes are written AHEAD seconds early, so the music plays on when the page is busy (building a 3D model takes up to 1.5 s). */
const AHEAD=1.8;
const SEQ={timer:null,cur:null,gains:{},state:{},want:null,menuIdx:0,menuSince:0,
 start(){if(this.timer||!A)return;this.timer=setInterval(()=>this.tick(),60);this.pick()},
 gainFor(k){if(!this.gains[k]){const g=A.createGain();g.gain.value=0;g.connect(MUS);this.gains[k]=g}return this.gains[k]},
 play(k){if(this.cur===k)return;const t=A.currentTime;if(this.cur){const og=this.gains[this.cur];og.gain.cancelScheduledValues(t);og.gain.setValueAtTime(og.gain.value,t);og.gain.linearRampToValueAtTime(0,t+1.4);const old=this.cur;setTimeout(()=>{if(this.cur!==old)delete this.state[old]},2200)}
  this.cur=k;if(!k)return;const g=this.gainFor(k);g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(1,t+1.6);
  if(!this.state[k])this.state[k]={next:t+.12,i:0,loop:0}},
 tick(){if(!A||A.state!=="running")return;this.pick();const t=A.currentTime;
  for(const k of Object.keys(this.state)){const st=this.state[k],tr=TR[k],d=this.gainFor(k);const sd=60/tr.bpm/4,N=tr.bars*16;
   const until=t+(k===this.cur?AHEAD:.25);while(st.next<until){const late=st.next<t-.03;const s=st.i%16,bar=Math.floor(st.i/16)%tr.bars;tr.loop=st.loop;let tt=st.next;if(tr.swing&&s%2===1)tt+=sd*tr.swing;
    if(!late&&(k===this.cur||this.gains[k].gain.value>.02)){try{tr.step(d,bar,s,tt,sd);if(tr.amb&&s===0&&bar%2===0)tr.amb(d,tt,sd*32)}catch(e){}}
    st.i++;if(st.i>=N){st.i=0;st.loop++;if(k===this.cur&&this.isMenu(k))this.menuLoops=(this.menuLoops||0)+1}st.next+=sd}}},
 isMenu:k=>k==="wood"||k==="up"||k==="calm",
 ctx(){if(IS_MAP)return "map";const vis=sel=>{const e=document.querySelector(sel);return e&&e.offsetParent!==null};if(document.body&&document.body.classList.contains("mapon"))return "map";
  {const g=document.querySelector(".gmstage[data-track]");if(g&&g.offsetParent!==null&&TR[g.dataset.track])return g.dataset.track}if(vis(".msfc")||vis(".pxtflash"))return "flash";if(vis(".qzopt,.pxopt,#qzF,.mspic,.pxdone .pxring,.qzres,.qzend"))return "quiz";return "menu"},
 pick(){if(!S.music||document.hidden||window.__ngSafe){if(this.cur)this.play(null);return}const c=this.ctx();let k=c;
  if(c==="menu"){const L=["wood","up","calm"];if(S.menu!=="auto")k=S.menu;else{if(this.menuLoops>=2){this.menuIdx=(this.menuIdx+1)%3;this.menuLoops=0}k=L[this.menuIdx]}}
  this.play(k)}
};
document.addEventListener("visibilitychange",()=>{if(!A)return;if(document.hidden){SEQ.play(null)}else{if(window.__ngSafe)return;if(A.state==="suspended")A.resume();SEQ.pick()}});

/* ---------- sound effects (original), each with a haptic pattern */
let lastFx={};
const FXD={
 tap(t){const o=A.createOscillator(),g=out(FX,0);o.type="sine";o.frequency.setValueAtTime(900,t);o.frequency.exponentialRampToValueAtTime(1500,t+.035);g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.0005,t+.07);o.connect(g);o.start(t);o.stop(t+.08)},
 nav(t){[0,.055].forEach((d,i)=>{const o=A.createOscillator(),g=out(FX,.2);o.type="sine";o.frequency.value=i?1320:990;g.gain.setValueAtTime(.08,t+d);g.gain.exponentialRampToValueAtTime(.0005,t+d+.12);o.connect(g);o.start(t+d);o.stop(t+d+.13)})},
 open(t){I.swell(FX,t,.18,.05);FXD.tap(t+.12)},
 back(t){const o=A.createOscillator(),g=out(FX,0);o.type="sine";o.frequency.setValueAtTime(1200,t);o.frequency.exponentialRampToValueAtTime(700,t+.08);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.0005,t+.1);o.connect(g);o.start(t);o.stop(t+.11)},
 flip(t){I.noise(FX,t,.14,.09,"bandpass",2600,.9,.1);I.noise(FX,t+.05,.1,.05,"bandpass",4200,.9,0)},
 bubble(t){const o=A.createOscillator(),g=out(FX,.3);o.type="sine";o.frequency.setValueAtTime(380,t);o.frequency.exponentialRampToValueAtTime(1100,t+.07);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.0005,t+.12);o.connect(g);o.start(t);o.stop(t+.13)},
 right(t){I.bell(FX,88,t,.11,.9,.4);I.bell(FX,95,t+.08,.12,1.2,.45);FXD.bubble(t)},
 wrong(t){/* soft "uh-oh": two mellow descending notes, the second sagging a little. Warm triangle + sine, low-passed, audible on laptop and phone speakers */
  const note=(f0,f1,st,dur,v)=>{const o=A.createOscillator(),o2=A.createOscillator(),lp=A.createBiquadFilter(),g=out(FX,.12);o.type="triangle";o2.type="sine";lp.type="lowpass";lp.frequency.value=1600;lp.Q.value=.7;
    o.frequency.setValueAtTime(f0,st);o.frequency.exponentialRampToValueAtTime(f1,st+dur);o2.frequency.setValueAtTime(f0*2,st);o2.frequency.exponentialRampToValueAtTime(f1*2,st+dur);
    const g2=A.createGain();g2.gain.value=.25;g.gain.setValueAtTime(.0001,st);g.gain.linearRampToValueAtTime(v,st+.025);g.gain.setTargetAtTime(v*.7,st+.05,.06);g.gain.exponentialRampToValueAtTime(.0005,st+dur+.06);
    o.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(g);o.start(st);o2.start(st);o.stop(st+dur+.08);o2.stop(st+dur+.08)};
  note(392,388,t,.16,.2);note(311,277,t+.19,.3,.2)},
 xp(t){I.bell(FX,96,t,.08,.6,.3);I.bell(FX,100,t+.07,.08,.9,.4)},
 find(t){[84,88,91,96,100].forEach((m,i)=>I.bell(FX,m,t+i*.055,.075,1.1,.5));I.noise(FX,t+.2,.5,.03,"highpass",9000,.7,.5);FXD.bubble(t)},
 levelup(t){[72,76,79,84].forEach((m,i)=>I.lead(FX,m,t+i*.09,.16,.07));I.lead(FX,88,t+.36,.6,.07);[84,88,91,96].forEach(m=>I.bell(FX,m,t+.36,.05,2,.6));I.swell(FX,t,.36,.05)},
 win(t){[79,84,88,91,96].forEach((m,i)=>I.bell(FX,m,t+i*.08,.09,1.5,.5));[60,64,67].forEach(m=>I.pad(FX,[m+12],t+.4,.9,.04,2200));I.noise(FX,t+.4,.9,.025,"highpass",9000,.7,.5)},
 done(t){[84,91,96].forEach((m,i)=>I.bell(FX,m,t+i*.07,.07,1.2,.5))},
 fail(t){[76,72,69].forEach((m,i)=>I.pluck(FX,m,t+i*.14,.2,.09,.3))},
 ping(t){I.bell(FX,93,t,.06,1,.6)},
 pop(t){/* map bubble: a water-drop plip and a soft wooden note */const o=A.createOscillator(),g=out(FX,.35);o.type="sine";o.frequency.setValueAtTime(700,t);o.frequency.exponentialRampToValueAtTime(1500,t+.05);g.gain.setValueAtTime(.13,t);g.gain.exponentialRampToValueAtTime(.0005,t+.09);o.connect(g);o.start(t);o.stop(t+.1);I.marimba(FX,88,t+.03,.1)},
 add(t){/* a find goes in the journal: a rising wooden three-note figure that lands on a small chime */[76,81,88].forEach((m,i)=>I.marimba(FX,m,t+i*.065,.13));I.bell(FX,93,t+.2,.07,1.3,.5);I.kick(FX,t,.08)},
 slam(t){/* a card lands: soft wooden thud with a short scuff */I.kick(FX,t,.13);I.tom(FX,t+.005,43,.07);I.noise(FX,t,.07,.04,"lowpass",1400,.7,0)},
 slamH(t){/* a strong card lands: deeper boom, low tom and a gravel rattle */I.kick(FX,t,.2);I.tom(FX,t,36,.14);I.tom(FX,t+.06,31,.08);I.noise(FX,t,.3,.06,"lowpass",700,.7,.2);I.noise(FX,t+.05,.18,.025,"bandpass",2200,.8,.1)},
 capture(t){/* cards flip over: a quick whoosh and a crisp snap */I.noise(FX,t,.16,.06,"bandpass",1800,1.2,.12);I.noise(FX,t+.13,.05,.07,"highpass",4000,.7,0);I.marimba(FX,84,t+.14,.1)},
 remove(t){/* taking something out: a soft two-note step down with a muffled swish, no buzz */[81,74].forEach((m,i)=>I.marimba(FX,m,t+i*.09,.11));I.noise(FX,t,.16,.03,"lowpass",900,.7,.1)}
};
const HAP={tap:8,nav:10,open:10,back:8,flip:12,bubble:6,right:[14,30,14],wrong:[40,40,40],xp:14,find:[20,30,20,30,50],levelup:[30,40,30,40,90],win:[25,35,25,35,25,35,90],done:[15,30,15],fail:[60],ping:10,pop:6,add:[15,25,30],remove:18,slam:[22],slamH:[45,25,30],capture:[18,20,28]};
// iPhone Safari has no vibrate(); a hidden switch toggle gives a light tap there on newer iOS versions.
let hsw=null;function iosTick(){try{if(!hsw){const l=document.createElement("label");l.style.cssText="position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none";const i=document.createElement("input");i.type="checkbox";i.setAttribute("switch","");l.appendChild(i);document.body.appendChild(l);hsw=l}hsw.click()}catch(e){}}
function haptic(k){if(!S.hap)return;const p=HAP[k];if(p==null)return;if(navigator.vibrate){try{navigator.vibrate(p)}catch(e){}}else if(/iP(hone|ad|od)/.test(navigator.userAgent)&&(k!=="tap"&&k!=="bubble"))iosTick()}
function fx(k){fx.last=k;(fx.log=fx.log||[]).push(k);if(fx.log.length>20)fx.log.shift();if(window.__ngSafe)return;if(UP)return UP.fx(k);haptic(k);if(!S.sfx||!init()||!FXD[k])return;if(A.state==="suspended")A.resume();const now=performance.now();if(lastFx[k]&&now-lastFx[k]<120)return;lastFx[k]=now;
  // big moments win over the small sounds they trigger
  if(k==="find"&&now-(lastFx.add||0)<700)return;if((k==="tap"||k==="bubble"||k==="xp"||k==="open")&&now-(lastFx.add||0)<400)return;if((k==="tap"||k==="bubble"||k==="xp")&&(now-(lastFx.find||0)<500||now-(lastFx.levelup||0)<800||now-(lastFx.win||0)<800))return;
  try{FXD[k](A.currentTime+.01)}catch(e){}}

/* ---------- wiring: taps, answers, results, toasts, finds */
const isField=e=>e.closest("input,textarea,select,[contenteditable]");
addEventListener("pointerdown",ev=>{const el=ev.target.closest("button,a,[role=button],.pxchip,label,summary,li.sp,ul.list li,.bub");if(!el||isField(ev.target))return;
  if(el.matches(".bub"))return fx("pop");
  if(el.matches(".gmb,[data-b]"))return;// games handle their own sounds
  {const lab=((el.getAttribute("aria-label")||"")+" "+(el.textContent||"")).trim();if(/^(✕\s*)?(remove|delete|discard|clear all|forget|untrack|unlog)\b|^−$|^🗑/i.test(lab)||el.matches("[data-del],[data-rm],.del,.rm,.ax-del"))return fx("remove")}
  if(el.matches(".qzopt,.pxopt,.mspic"))return;// answers get right/wrong instead
  if(el.closest("#aeroTabs,.aerotabs,.seg,#hSeg"))return fx("nav");
  if(el.matches("#pxhCard,#pxtCard,.msfc,#pxhFlip,#pxtFlip"))return fx("flip");
  if(/^‹|Back|Close|Done/.test((el.textContent||"").trim())||el.matches(".clear[id$=Back],#pxBack,#pxHB,#helpClose"))return fx("back");
  if(el.matches("ul.list li,li.sp,.pxhrow,.pxtile,[data-h],[data-d],[data-sp]"))return fx("open");
  fx("tap")},{capture:true,passive:true});
document.addEventListener("click",ev=>{const el=ev.target.closest(".qzopt,.pxopt,.mspic");if(!el||el.disabled)return;
  setTimeout(()=>{if(document.querySelector(".qzopt.no,.pxopt.wrong,.mspic.no"))fx("wrong");else if(document.querySelector(".qzopt.ok,.pxopt.right,.mspic.ok"))fx("right")},40)},true);
document.addEventListener("submit",ev=>{if(ev.target.id==="qzF")setTimeout(()=>{if(document.querySelector(".qzopt.no"))fx("wrong");else if(document.querySelector(".qzopt.ok"))fx("right")},40)},true);
const classify=txt=>/tier|level|rank|badge|mastered|promot|unlock/i.test(txt)?"levelup":/found|logged|caught|first find|new species/i.test(txt)?"find":/XP/.test(txt)?"xp":"bubble";
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;
  if(n.classList.contains("toast")){fx(classify(n.textContent||""));continue}
  const r=n.matches(".pxdone,.qzres,.qzend")?n:n.querySelector&&n.querySelector(".pxdone,.qzres,.qzend");
  if(r){const t=r.textContent||"";fx(/Not this time|need \d|try again/i.test(t)?"fail":/Deck done|cards\. Practice/i.test(t)?"done":"win")}}}).observe(document.documentElement,{childList:true,subtree:true});
// Field Map: its toast is one element whose text changes; new finds are written to fm_log.
if(IS_MAP){const hook=()=>{const t=document.getElementById("toast");if(!t)return setTimeout(hook,800);let last="";new MutationObserver(()=>{const s=(t.textContent||"").trim();if(s&&s!==last){last=s;fx(classify(s))}}).observe(t,{childList:true,characterData:true,subtree:true})};hook();
  const set=Storage.prototype.setItem;let n0=null;Storage.prototype.setItem=function(k,v){if(this===localStorage&&k==="fm_log"){try{const n=JSON.parse(v).length;if(n0!=null&&n>n0)fx("add");else if(n0!=null&&n<n0)fx("remove");n0=n}catch(e){}}return set.apply(this,arguments)}}

/* ---------- settings (Help › Sound, music and haptics) */
function apply(){if(!A)return;const t=A.currentTime;MUS.gain.setTargetAtTime(S.music?S.mv*1.5:0,t,.1);FX.gain.setTargetAtTime(S.sfx?S.sv*1.6:0,t,.05);SEQ.pick()}
function ui(){const h=document.getElementById("help");if(!h||document.getElementById("sndBox"))return;const d=document.createElement("div");d.id="sndBox";d.className="bkbox";
  const tg=(id,lab,on)=>`<label class="sndrow"><span>${lab}</span><input type="checkbox" id="${id}" ${on?"checked":""}></label>`;
  d.innerHTML=`<h3>Sound, music and haptics</h3><p class="cap">Original music made live by the app (no downloads, works offline). Menus rotate between three tracks; quizzes, flashcards and the map each have their own.</p>
   ${tg("sndMus","Music",S.music)}<label class="sndrow"><span>Music volume</span><input type="range" id="sndMv" min="0" max="1" step=".05" value="${S.mv}"></label>
   <label class="sndrow"><span>Menu music</span><select id="sndMenu">${[["auto","Rotate all three"],["wood","Woodland"],["up","Upbeat"],["calm","Calm"]].map(([v,l])=>`<option value="${v}" ${S.menu===v?"selected":""}>${l}</option>`).join("")}</select></label>
   ${tg("sndFx","Sound effects",S.sfx)}<label class="sndrow"><span>Effects volume</span><input type="range" id="sndSv" min="0" max="1" step=".05" value="${S.sv}"></label>
   ${tg("sndHap","Haptics (vibration)",S.hap)}<p class="cap">Vibration works on Android. iPhones block it for web apps; newer iPhones may give a light tap on big moments.</p>`;
  const sy=document.getElementById("syBox")||document.getElementById("bkBox");h.insertBefore(d,sy?sy.nextSibling:h.firstChild?h.firstChild.nextSibling:null);
  const $=i=>document.getElementById(i);
  $("sndMus").onchange=e=>{S.music=e.target.checked;save();unlock();apply()};$("sndFx").onchange=e=>{S.sfx=e.target.checked;save();apply();fx("tap")};$("sndHap").onchange=e=>{S.hap=e.target.checked;save();haptic("right")};
  $("sndMv").oninput=e=>{S.mv=+e.target.value;save();apply()};$("sndSv").oninput=e=>{S.sv=+e.target.value;save();apply();fx("tap")};$("sndMenu").onchange=e=>{S.menu=e.target.value;save();SEQ.menuLoops=0;apply()}}
if(!IS_MAP){const st=document.createElement("style");st.textContent=".sndrow{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:8px 0}.sndrow input[type=range]{flex:1;max-width:220px}.sndrow select{padding:6px 8px;border-radius:10px;border:1px solid var(--line,#ccc);background:var(--surface,#fff);color:inherit;font:inherit}";document.head.appendChild(st);
  const tryUI=()=>{ui();if(!document.getElementById("sndBox"))setTimeout(tryUI,1500)};setTimeout(tryUI,1300)}

/* offline render of one track or effect (for previews and level checks) */
async function render(k,secs){const keep=[A,MASTER,MUS,FX,NOISE,REV];const sr=44100;const O=new OfflineAudioContext(2,Math.ceil(sr*secs),sr);
  A=O;MASTER=O.createGain();const comp=O.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=3;MASTER.connect(comp);comp.connect(O.destination);MUS=O.createGain();MUS.gain.value=.45*1.5;FX=O.createGain();FX.gain.value=.7*1.6;
  REV=O.createConvolver();const len=sr*1.6,ir=O.createBuffer(2,len,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)}REV.buffer=ir;const rg=O.createGain();rg.gain.value=.22;REV.connect(rg);rg.connect(MASTER);MUS.connect(MASTER);FX.connect(MASTER);
  const nb=O.createBuffer(1,sr*2,sr),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;NOISE=nb;
  try{if(TR[k]){const tr=TR[k],sd=60/tr.bpm/4,N=tr.bars*16;let t=.05,i=0,loop=0;while(t<secs-.5){const s=i%16,bar=Math.floor(i/16)%tr.bars;tr.loop=loop;let tt=t;if(tr.swing&&s%2===1)tt+=sd*tr.swing;tr.step(MUS,bar,s,tt,sd);if(tr.amb&&s===0&&bar%2===0)tr.amb(MUS,tt,sd*32);i++;if(i>=N){i=0;loop++}t+=sd}}
   else FXD[k](.05)}finally{}
  const buf=await O.startRendering();[A,MASTER,MUS,FX,NOISE,REV]=keep;return buf}
/* a capture's own sound turns the music down while it plays */
function duck(on){if(A)MUS.gain.setTargetAtTime(S.music?S.mv*1.5*(on?.5:1):0,A.currentTime,on?.25:.5)}
window.NGS={fx,duck,get _fxlog(){return fx.log||[]},_render:render,haptic,get settings(){return Object.assign({},S)},set(o){Object.assign(S,o);save();apply()},tracks:Object.keys(TR),_seq:SEQ,_ctx:()=>A};
})();
