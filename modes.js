/* App modes: Adventure (walking with the map), Discovery (back-to-back IDs) and Recreation (home, lists, games).
   Every screen works in every mode. A mode only changes how often things run in the background:
   how often the map recenters, redraws and recalculates, whether the camera model stays in memory, and whether the closed map keeps running.
   The map reads NGM.p (see MP() in map/fieldmap.js). A walk's own GPS and screen lock are never touched here. */
(function(){
"use strict";
const MIN=60e3,KEY="ng-mode";
/* ease/easeMs: meters before the map recenters on you, and how long that glide takes. move/calc: meters or time before new odds.
   hab: wait when only new map tiles came in. tick: refresh while standing still. live/wx: sightings and weather. head: compass redraw gap.
   dpr: sharpest drawing (0 = full). cam: how long the unused camera model stays loaded. */
const P={
 adv:{ease:4,easeMs:350,move:60,calc:120e3,hab:30e3,tick:180e3,live:600e3,wx:1800e3,head:250,dpr:2,cam:5*MIN},
 disc:{ease:1,easeMs:600,move:25,calc:45e3,hab:10e3,tick:60e3,live:180e3,wx:900e3,head:0,dpr:0,cam:Infinity},
 rec:{ease:1,easeMs:600,move:25,calc:60e3,hab:15e3,tick:120e3,live:300e3,wx:900e3,head:100,dpr:2,cam:20e3}};
const svg=b=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const M={
 adv:{n:"Adventure",ic:svg('<path d="M3 19l6-11 4 7 2.5-4L21 19z"/><circle cx="17" cy="5.5" r="1.8"/>'),d:"Walking with the map open. The map updates less often and saves battery. Steps and walks record as usual."},
 disc:{n:"Discovery",ic:svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M8 12.5c0-3 2-4.5 5-4.5 0 3-2 4.5-5 4.5z"/>'),d:"Logging and learning at a good spot. The map runs at full speed and the camera ID stays loaded between finds."},
 rec:{n:"Recreation",ic:svg('<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3v2.5M12.5 3v2.5"/>'),d:"Sitting down with lists, notes and games. When the map is closed it pauses, so rare species alerts wait until you open it."}};
let st={m:"disc",auto:true,hold:0};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&M[o.m])st={m:o.m,auto:o.auto!==false,hold:+o.hold||0}}catch(e){}
/* with automatic switching on, a new start begins at full speed unless you picked a mode in the last half hour */
if(st.auto&&Date.now()>st.hold)st.m="disc";
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
const mapOn=()=>document.body.classList.contains("mapon");
const win=()=>{try{const f=document.getElementById("mapFr");return f&&f.contentWindow&&f.contentWindow.__FMT?f.contentWindow:null}catch(e){return null}};
const walking=()=>{try{return !!(window.__FJ&&window.__FJ.walkNow())}catch(e){return false}};

/* ---------- switching ---------- */
let picked=Date.now()<st.hold||!st.auto;/* chosen by hand, not by the app */
function apply(){document.documentElement.dataset.ngmode=st.m;paint();const w=win();if(w){try{w.__FMT.mpApply()}catch(e){}}
  if(st.m!=="rec"){wake();try{if(!document.getElementById("mapOv")&&unloaded&&window.fjMap&&localStorage.getItem("fm_gps")==="1")window.fjMap(true)}catch(e){}unloaded=false}}
function set(m,byHand){if(!M[m])return;const was=st.m;st.m=m;picked=!!byHand;st.hold=byHand?Date.now()+30*MIN:0;reset();save();apply();if(!byHand&&was!==m)note(m,was)}
let unloaded=false;
function wake(){if(sf)return;const w=win();if(w&&w.__FMT.paused)try{w.__FMT.mapResume()}catch(e){}}

/* ---------- what you're doing, checked every 5 seconds ---------- */
let mapMs=0,offMs=0,last=Date.now(),lastN=null,finds=[],camT=0,liveWas=false,warmT=0;
function reset(){mapMs=0;offMs=0;finds=[];warmT=0}
function tick(){const now=Date.now(),dt=Math.min(now-last,10e3);last=now;if(document.hidden)return;if(sf){safeRest();return}
  const w=win(),T=w&&w.__FMT,on=mapOn();let busy=false,live=false;
  if(T){try{busy=T.modeBusy();live=T.liveOn;const n=T.LOG.length;if(lastN!=null&&n>lastN){finds.push(now);mapMs=0}lastN=n}catch(e){}}else lastN=null;
  if(live){camT=now;if(!liveWas)finds.push(now);mapMs=0}liveWas=live;
  finds=finds.filter(t=>now-t<10*MIN);
  if(on){offMs=0;if(!busy)mapMs+=dt}else{mapMs=0;offMs+=dt}
  if(st.auto&&now>st.hold){const wk=walking();
    if(on&&st.m!=="adv"&&mapMs>=4.5*MIN)return set("adv");
    if(st.m==="adv"&&on&&finds.length>=4)return set("disc");
    if(st.m==="rec"&&on)return set("disc");
    if(st.m==="rec"&&wk)return set("adv");
    if(st.m!=="rec"&&!on&&!wk&&!busy&&offMs>=3*MIN)return set("rec")}
  if(!T)return;
  /* reading saved photos in the background waits while you're in Adventure */
  try{if(w.NGPM&&w.NGPM.pause)w.NGPM.pause(st.m==="adv")}catch(e){}
  /* Recreation: a closed map pauses, then gives its memory back. Never during a walk, a survey, listening, or an unfinished find */
  if(st.m==="rec"&&!on&&!busy&&!walking()){if(offMs>=10e3&&!T.paused)try{T.mapPause()}catch(e){}
    if(offMs>=3*MIN){const ov=document.getElementById("mapOv");if(ov){ov.remove();unloaded=true;lastN=null}return}}
  else if(T.paused)wake();
  const C=w.FM_CAM;if(!C)return;
  if(C.loaded&&!busy&&now-camT>P[st.m].cam&&C.release)C.release();
  /* Discovery chosen by hand: load the camera ID ahead of time. If loading it ever closed the app, don't do it on its own again for a week */
  if(st.m==="disc"&&picked&&on&&!busy&&C.ready&&!C.loaded){warmT+=dt;if(warmT>=5e3){warmT=-1e12;let off=0;try{off=+localStorage.getItem("ng-warmoff")||0;off=Math.max(off,+JSON.parse(localStorage.getItem("fm_live_off")||"0")||0)}catch(e){}
    if(off===1||now-off<7*864e5)return;const clr=()=>{try{localStorage.removeItem("ng-warm")}catch(e){}};try{localStorage.setItem("ng-warm",String(now))}catch(e){}
    camT=now;C.warm().then(()=>setTimeout(clr,15e3),clr)}}}
try{const t=+localStorage.getItem("ng-warm")||0;if(t){localStorage.removeItem("ng-warm");if(Date.now()-t<15*MIN)localStorage.setItem("ng-warmoff",String(Date.now()))}}catch(e){}
addEventListener("pagehide",()=>{try{localStorage.removeItem("ng-warm")}catch(e){}});
document.addEventListener("visibilitychange",()=>{last=Date.now();if(document.hidden)try{localStorage.removeItem("ng-warm")}catch(e){}});

/* ---------- screen safety: a black screen for rain, heat or a pocket, only during a walk ----------
   The walk's own GPS, step count, saving and screen lock carry on. The map, its GPS and compass, the camera model, sounds and all drawing rest.
   Taps do nothing; only a full slide of the knob brings the map back. The page has to stay on screen, so this is as close to "off" as a web app gets. */
const SKEY="ng-safe";let sf=null;
const walkNow=()=>{try{return window.__FJ&&window.__FJ.walkNow()}catch(e){return null}};
function safeRest(){const w=win();if(!w)return;try{if(!w.__FMT.paused)w.__FMT.mapPause()}catch(e){}try{w.NGPM&&w.NGPM.pause(true)}catch(e){}try{const C=w.FM_CAM;if(C&&C.loaded&&C.release)C.release()}catch(e){}}
function safeOn(){if(sf||!walkNow())return;close();hideNote();window.__ngSafe=true;try{localStorage.setItem(SKEY,String(Date.now()))}catch(e){}
  try{const a=window.NGS&&NGS._ctx();if(a){NGS._seq.pick();a.suspend()}}catch(e){}
  const d=document.createElement("div");d.id="ngsafe";d.setAttribute("role","dialog");d.setAttribute("aria-label","Screen safety");
  d.innerHTML=`<div class="sfm"><b></b><span>steps</span><small></small></div><p class="sfh">Taps are off. Your walk is still recording.</p><div class="sft"><i>Slide to go back</i><button type="button" aria-label="Slide right to go back to the map">${svg('<path d="M9 5l7 7-7 7"/>')}</button></div>`;
  document.body.appendChild(d);document.body.classList.add("ngsafeon");
  const block=e=>{if(e.cancelable)e.preventDefault();e.stopPropagation()};for(const k of ["touchstart","touchmove","touchend","click","dblclick","contextmenu","wheel"])d.addEventListener(k,block,{passive:false});
  const tr=d.querySelector(".sft"),kn=tr.querySelector("button");let id=null,x0=0,x=0;const max=()=>tr.clientWidth-kn.offsetWidth-8;
  const put=(v,go)=>{x=v;kn.style.transition=go?"":"none";kn.style.transform=`translateX(${v}px)`;tr.firstElementChild.style.opacity=String(Math.max(0,1-2*v/max()))};
  kn.addEventListener("pointerdown",e=>{if(id!=null)return;id=e.pointerId;x0=e.clientX;try{kn.setPointerCapture(id)}catch(_){}});
  kn.addEventListener("pointermove",e=>{if(e.pointerId===id)put(Math.max(0,Math.min(max(),e.clientX-x0)))});
  const end=ok=>e=>{if(e.pointerId!==id)return;id=null;if(ok&&x>=max()*.92)safeOff(true);else put(0,1)};
  kn.addEventListener("pointerup",end(true));kn.addEventListener("pointercancel",end(false));
  kn.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){put(Math.min(max(),x+max()/4),1);if(x>=max()*.92)safeOff(true)}});
  sf={d,n:0,iv:setInterval(safePaint,5000)};safePaint();safeRest();setTimeout(()=>{const h=d.querySelector(".sfh");if(h)h.classList.add("off")},8000)}
function safePaint(){if(!sf)return;const w=walkNow();if(!w){safeOff(false);return}if(document.hidden)return;
  const W=window.__FJ.WALK||{},m=Math.max(0,Math.floor((Date.now()-(W.start||Date.now()))/MIN));const put=(q,t)=>{const e=sf.d.querySelector(q);if(e.textContent!==t)e.textContent=t};
  put(".sfm b",w.n.toLocaleString());put(".sfm small",`${((W.m||0)/1000).toFixed(2)} km · ${m<60?m+" min":Math.floor(m/60)+" h "+m%60+" min"}${w.paused?" · paused":""}`);
  /* the numbers move a little every minute so they don't sit on the same pixels for a whole walk */
  if(sf.n++%12===0){const k=sf.n/12|0;sf.d.querySelector(".sfm").style.transform=`translate(${[0,14,-10,8,-16][k%5]}px,${[0,-18,12,24,-8,16,-24][k%7]}px)`}}
function safeOff(toMap){if(!sf)return;clearInterval(sf.iv);sf.d.remove();sf=null;window.__ngSafe=false;try{localStorage.removeItem(SKEY)}catch(e){}document.body.classList.remove("ngsafeon");last=Date.now();
  try{const a=window.NGS&&NGS._ctx();if(a){a.resume();NGS._seq.pick()}}catch(e){}if(toMap&&window.fjMap)window.fjMap();wake();safeBtn()}
/* the toggle sits under the step count on the map while a walk is running */
let sb=null;function safeBtn(){const on=!sf&&mapOn()&&walking();if(!sb){if(!on)return;sb=document.createElement("button");sb.type="button";sb.id="ngsafeBtn";sb.setAttribute("aria-label","Turn on screen safety: black screen, taps off, walk keeps recording");
    sb.innerHTML=svg('<path d="M12 3v1.5M3.5 13a8.5 8.5 0 0 1 17 0zM12 13v5.5a2 2 0 0 0 4 0"/>')+"<small>Safety</small>";sb.onclick=safeOn;document.body.appendChild(sb)}
  if(sb.classList.contains("show")!==on)sb.classList.toggle("show",on)}
setInterval(safeBtn,1000);
/* the page reloaded with it on: once the walk is picked back up, so is the black screen */
{let t=0;try{t=+localStorage.getItem(SKEY)||0;if(t&&Date.now()-t>12*60*MIN){t=0;localStorage.removeItem(SKEY)}}catch(e){}if(t){let k=0;const iv=setInterval(()=>{if(walking()){clearInterval(iv);safeOn()}else if(++k>20){clearInterval(iv);try{localStorage.removeItem(SKEY)}catch(e){}}},400)}}

/* ---------- the mode button, the picker and the "switched" note ---------- */
function paint(){document.querySelectorAll("[data-ngm]").forEach(b=>{const x=M[st.m];b.innerHTML=x.ic+(b.classList.contains("ngmpill")?`<span>${x.n}</span>`:"");b.setAttribute("aria-label",`App mode: ${x.n}. Change mode`);b.dataset.on=st.m;b.onclick=open})}
let sh=null;
function open(){close();hideNote();sh=document.createElement("div");sh.className="ngmbg";const draw=()=>{sh.innerHTML=`<div class="ngmsh" role="dialog" aria-label="App mode"><div class="ngmh"><h3>App mode</h3><button type="button" class="ngmx" aria-label="Close">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>
    ${Object.entries(M).map(([k,x])=>`<button type="button" class="ngmo" data-m="${k}" aria-pressed="${st.m===k}"><i>${x.ic}</i><span><b>${x.n}</b><small>${x.d}</small></span></button>`).join("")}
    <button type="button" class="ngma" role="switch" aria-checked="${st.auto}"><span><b>Switch for me</b><small>Adventure after about 5 minutes on the map, Discovery when you log several finds, Recreation when the map is closed. A mode you pick stays for 30 minutes.</small></span><em></em></button>
    <p class="ngmf">Everything in the app works in every mode.</p></div>`;
    sh.querySelector(".ngmx").onclick=close;sh.querySelectorAll(".ngmo").forEach(b=>b.onclick=()=>{set(b.dataset.m,true);draw();setTimeout(close,260)});
    sh.querySelector(".ngma").onclick=()=>{st.auto=!st.auto;st.hold=0;reset();save();draw()}};
  draw();sh.onclick=e=>{if(e.target===sh)close()};document.body.appendChild(sh)}
function close(){if(sh){sh.remove();sh=null}}
let nt=null,ntT=0;
function hideNote(){clearTimeout(ntT);if(nt){nt.remove();nt=null}}
function note(m,was){hideNote();nt=document.createElement("div");nt.className="ngmnote";nt.setAttribute("role","status");nt.innerHTML=`${M[m].ic}<span>${M[m].n} mode</span><button type="button">Undo</button>`;
  nt.querySelector("button").onclick=()=>{hideNote();set(was,true)};document.body.appendChild(nt);ntT=setTimeout(hideNote,7000)}
const css=document.createElement("style");css.textContent=`
.ngmpill{margin-left:auto;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 13px 0 10px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink,inherit);font:600 13px/1 inherit;font-family:inherit;cursor:pointer}
.ngmpill svg{width:18px;height:18px}[data-ngm] svg{color:#2f7d4f}[data-ngm][data-on=disc] svg{color:#1c74b8}[data-ngm][data-on=rec] svg{color:#a8641c}
.ngmbg{position:fixed;inset:0;z-index:9600;background:rgba(12,24,18,.45);display:flex;align-items:flex-end;justify-content:center}
.ngmsh{width:100%;max-width:480px;max-height:90vh;overflow:auto;background:var(--surface);color:var(--ink,inherit);border-radius:22px 22px 0 0;padding:16px 16px calc(env(safe-area-inset-bottom) + 16px);animation:ngmup .22s ease-out}@keyframes ngmup{from{transform:translateY(30px);opacity:0}}
.ngmh{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.ngmh h3{margin:0;font-size:19px}.ngmx{width:40px;height:40px;border:0;background:none;color:inherit;cursor:pointer}.ngmx svg{width:20px;height:20px}
.ngmo,.ngma{width:100%;display:flex;gap:12px;align-items:center;text-align:left;font:inherit;color:inherit;cursor:pointer;border-radius:16px;padding:12px;margin:0 0 8px;border:2px solid var(--line);background:none}
.ngmo i{flex:0 0 42px;height:42px;border-radius:13px;display:grid;place-items:center;color:#fff;background:#3f9160}.ngmo[data-m=disc] i{background:#2b83c6}.ngmo[data-m=rec] i{background:#c07a2c}.ngmo i svg{width:24px;height:24px}
.ngmo[aria-pressed=true]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent)}
.ngmo span,.ngma span{flex:1;min-width:0}.ngmo b,.ngma b{display:block;font-size:15.5px}.ngmo small,.ngma small{display:block;font-size:13px;line-height:1.35;color:var(--muted);margin-top:2px}
.ngma{border-color:transparent;padding:8px 4px}.ngma em{flex:0 0 46px;height:28px;border-radius:14px;background:var(--line);position:relative;transition:background .15s}.ngma em::after{content:"";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.35);transition:transform .15s}.ngma[aria-checked=true] em{background:var(--accent)}.ngma[aria-checked=true] em::after{transform:translateX(18px)}
.ngmf{margin:2px 4px 0;font-size:13px;color:var(--muted)}
.ngmnote{position:fixed;z-index:9500;top:calc(env(safe-area-inset-top) + 64px);left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:9px;padding:7px 8px 7px 14px;border-radius:999px;background:#1f3a2b;color:#fff;font-weight:600;font-size:14px;box-shadow:0 6px 20px rgba(0,0,0,.3);white-space:nowrap}.ngmnote svg{width:20px;height:20px}.ngmnote button{border:0;border-radius:999px;background:rgba(255,255,255,.18);color:#fff;font:600 13px inherit;font-family:inherit;min-height:34px;padding:0 13px;cursor:pointer}
/* the journal behind the open map holds its animations until you come back */
body.mapon #app *,body.mapon #app *::before,body.mapon #app *::after,body.mapon #aeroSky,body.mapon #aeroSky *,body.mapon .aerosun,body.mapon .mapfab{animation-play-state:paused!important}
/* screen safety */
#ngsafeBtn{position:fixed;left:10px;top:calc(env(safe-area-inset-top) + 224px);z-index:9100;width:56px;height:50px;border-radius:14px;border:2px solid #44545e;background:#fffdf7;color:#26343d;box-shadow:0 4px 14px rgba(0,0,0,.25);display:none;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:0;font-family:inherit;cursor:pointer}#ngsafeBtn.show{display:flex}body.ngphid #ngsafeBtn,body.ngphid #walkChip{display:none!important}#ngsafeBtn svg{width:23px;height:23px}#ngsafeBtn small{font-size:9.5px;text-transform:uppercase;letter-spacing:.03em;opacity:.8}
body.ngsafeon>*:not(#ngsafe){visibility:hidden!important}body.ngsafeon{overflow:hidden}
#ngsafe{position:fixed;inset:0;z-index:2147483000;background:#000;color:#aab4ae;display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overscroll-behavior:none;font-family:inherit}
.sfm{display:grid;justify-items:center;margin-bottom:120px}.sfm b{font-size:72px;line-height:1;font-weight:700;font-variant-numeric:tabular-nums}.sfm span{font-size:18px;margin-top:4px}.sfm small{font-size:16px;margin-top:14px;color:#8d9791}
.sfh{position:absolute;left:24px;right:24px;bottom:calc(env(safe-area-inset-bottom) + 168px);margin:0;text-align:center;font-size:15px;color:#8d9791;transition:opacity 1s}.sfh.off{opacity:0}
.sft{position:absolute;left:28px;right:28px;bottom:calc(env(safe-area-inset-bottom) + 72px);max-width:380px;margin:0 auto;height:72px;border-radius:36px;border:1.5px solid #39423d;touch-action:none}.sft i{position:absolute;inset:0 0 0 68px;display:grid;place-items:center;font-style:normal;font-size:16px;color:#8d9791;pointer-events:none}
.sft button{position:absolute;left:4px;top:3px;width:64px;height:64px;border-radius:50%;border:0;background:#2b332f;color:#c5cec9;display:grid;place-items:center;padding:0;touch-action:none;transition:transform .2s}.sft button svg{width:26px;height:26px}
/* Adventure: no drifting background */
:root[data-ngmode=adv] #aeroSky,:root[data-ngmode=adv] .aerosun{display:none}
@media (prefers-reduced-motion:reduce){.ngmsh{animation:none}}`;
document.head.appendChild(css);
{const h=document.getElementById("helpBtn");if(h&&!document.getElementById("ngmBtn")){const b=document.createElement("button");b.type="button";b.className="iconbtn";b.id="ngmBtn";b.dataset.ngm="";h.before(b)}}
window.NGM={safe:v=>v===undefined?!!sf:v?safeOn():safeOff(true),get p(){return P[st.m]},get mode(){return st.m},get auto(){return st.auto},set:m=>set(m,true),open,paint,_t:{tick,add:(a,b)=>{mapMs+=a||0;offMs+=b||0},get s(){return {mapMs,offMs,finds:finds.length,picked}}}};
apply();setInterval(tick,5000);
})();
