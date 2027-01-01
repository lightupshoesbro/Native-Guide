/* Journal › Field notes (Dec 29 2026): one page for every field note.
   - write a note with photos, several map pins and optional species tags (saved in fj-fnotes, synced)
   - "Not sure" finds saved quietly from the Field Map camera (fm_unsure) get sorted out here
   - revisit reminders for populations you logged (notes.js rvList)
   - every note in one timeline: these notes, species-card notes and map finds with notes */
(function(){"use strict";
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const FJ=()=>window.__FJ||null;const N=()=>window.NGN;
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const day=t=>new Date(t).toLocaleDateString([],{month:"short",day:"numeric",year:new Date(t).getFullYear()===new Date().getFullYear()?undefined:"numeric"});
const tm=t=>new Date(t).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});
const spName=id=>{const f=FJ();const s=f&&f.D&&f.D.sp[id];return s?(s.n||s.s):(N()&&N().nm(id))||"Species"};
const areaName=a=>{try{const f=FJ();return a&&a!=="other"&&f.AREA[a]?f.AREA[a].short:""}catch(e){return ""}};
const findSp=q=>{try{return N().searchSp(q).filter(x=>x.id).map(x=>+x.id)}catch(e){return []}};
const UID=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let ui={f:"all",q:"",lim:40};
/* area projects and what the day taught (projects.js, Dec 30 2026) */
if(!window.NGP){const sc=document.createElement("script");sc.src="projects.js?v=4";sc.onload=()=>{try{rerender()}catch(e){}try{projects($("pxPj"))}catch(e){}};document.head.appendChild(sc)}
{const st=document.createElement("style");st.textContent=`.fnpj{display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:1px solid #d9c79c;background:#fffaf0;color:#33291a;border-radius:14px;padding:10px 12px;margin:7px 0;font:inherit;cursor:pointer}.fnpj .fl{width:38px;height:38px;border-radius:11px;background:#e6eed4;display:grid;place-items:center;font-size:19px;flex:none}.fnpj b{display:block;font-size:15px}.fnpj small{display:block;font-size:12.5px;color:#6f5c3a;line-height:1.35}.fnln{display:flex;gap:9px;font-size:14px;line-height:1.45;margin:7px 0}.fnln i{font-style:normal;flex:none;width:20px;text-align:center}.fncl{display:flex;gap:11px;margin:11px 0}.fncl .fnunph{flex:none}`;document.head.appendChild(st)}
const mapT=()=>{try{const fr=$("mapFr");return fr&&fr.contentWindow||null}catch(e){return null}};
/* open the map with this project's page on it (the map may still be loading) */
function openPj(id){if(window.fjMap)window.fjMap();let n=0;const iv=setInterval(()=>{const w=mapT();if(w&&w.__FMT&&w.__FMT.openProject){clearInterval(iv);w.__FMT.openProject(id)}else if(++n>40)clearInterval(iv)},250)}
/* Journal › Surveys: his projects. A check means visited this month, like the survey routes above it */
function projects(el){const G=window.NGP;if(!el||!G)return;const m0=new Date();m0.setDate(1);m0.setHours(0,0,0,0);
  const L=G.all().map(p=>{const V=G.visits(p);return {p,V,n:G.stats(p,V).filter(s=>s.seen).length,g:G.gstats?G.gstats(p,V).length:0,t:V[0]?V[0].t:0}}).sort((a,b)=>(b.t||b.p.t)-(a.t||a.p.t));
  const ago=t=>{const d=Math.round((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5);return d<=0?"today":d===1?"yesterday":d<14?d+" days ago":day(t)};
  el.innerHTML=`<div class="card"><h3>Your projects</h3><p class="cap">Places on the map you keep coming back to. Tap one to see what it has learned or add a visit.</p>${L.length?`<div class="pxroutes">${L.map(x=>{const on=x.t>=+m0;return `<button class="pxroute" data-pj="${esc(x.p.id)}"><span class="pxrb ${on?"on":""}">${on?"✓":"○"}</span><span><b>${esc(x.p.name)}</b><small>${x.V.length} visit${x.V.length===1?"":"s"} · ${x.n} species${x.g?" + "+x.g+" not sure":""} · ${x.t?"last visit "+ago(x.t):"no visits yet"}</small></span><span aria-hidden="true" style="opacity:.5;font-size:20px">›</span></button>`}).join("")}</div>`:`<p class="cap">You don't have any yet. On the map, tap a marker or a spot, then “Start a project here”.</p><button class="pill" id="pxPjM">Open the map</button>`}</div>`;
  el.querySelectorAll("[data-pj]").forEach(b=>b.onclick=()=>openPj(b.dataset.pj));const m=$("pxPjM");if(m)m.onclick=()=>window.fjMap&&window.fjMap()}
function learnHTML(){const G=window.NGP;if(!G)return "";let h="";try{const PJ=G.all().map(p=>{const V=G.visits(p),st=G.stats(p,V).filter(s=>s.seen);const gs=G.gstats?G.gstats(p,V):[];return {p,V,st,gs,k:G.know(p,V,st,gs),c:G.cluesAt(p).length}}).sort((a,b)=>(b.V[0]?b.V[0].t:b.p.t)-(a.V[0]?a.V[0].t:a.p.t));
    if(PJ.length)h+=`<section class="fnsec pj"><h3>🚩 Projects <small>${PJ.length}</small></h3>${PJ.map(x=>`<button class="fnpj" data-pj="${esc(x.p.id)}"><span class="fl">🚩</span><span><b>${esc(x.p.name)}</b><small>${x.k.label} · ${x.V.length} visit${x.V.length===1?"":"s"} · ${x.st.length} species${x.gs.length?" + "+x.gs.length+" not sure":""}${x.V[0]?" · last "+day(x.V[0].t):""}${x.c?` · ${x.c} photo${x.c>1?"s":""} to confirm`:""}</small></span></button>`).join("")}</section>`;
    const L=LS.get("fj-learned",null);const cl=G.clues(x=>!x.pj).filter(c=>spRec(c.sp[0][0])).slice(0,4);
    if(cl.length)h+=`<section class="fnsec un"><h3>📷 In your photos? <small>${cl.length}</small></h3><p class="cap">The camera model's best reading of photos you added. Nothing is logged until you say so.</p>${cl.map(c=>`<div class="fncl" data-c="${esc(c.k)}"><div class="fnunph" ${c.k.startsWith("photo/")?`data-mph="${esc(c.k)}"`:`style="background-image:url('${esc(blobURL(c.k))}')"`}></div><div class="fnunb"><small>${day(c.t)}</small><div class="fnung">${c.sp.filter(s=>spRec(s[0])&&s[1]>=.08).slice(0,3).map(s=>`<button class="fnpick" data-id="${s[0]}">${esc(spName(s[0]))} <i>${Math.round(s[1]*100)}%</i></button>`).join("")}</div><button class="fnlink fnno">None of these</button></div></div>`).join("")}</section>`;
    if(L&&L.lines&&L.lines.length&&Date.now()-L.at<3*864e5)h+=`<details class="fnsoon"${new Date(L.day).toDateString()===new Date().toDateString()?" open":""}><summary>🧠 What the app learned on ${day(Date.parse(L.day))}</summary>${L.lines.map(l=>`<div class="fnln"><i>${l[0]}</i><span>${esc(l[1])}</span></div>`).join("")}</details>`}catch(e){}try{if(window.NGL)h=NGL.html()+h}catch(e){}return h}
/* yes or no to a photo reading: the map logs it if it's running, otherwise it's written straight to the saved log */
function photoAns(k,id){
  /* a photo with no place on it belongs to its note: the note gets the species */
  const x0=window.NGP.pl().r[k];if(x0&&x0.la==null&&!x0.pj){window.NGP.settle(k,id);if(id){const L=N().fnAll();const n=L.find(n=>(n.ph||[]).includes(k));if(n){n.sp=[...new Set((n.sp||[]).concat(+id))];n.u=Date.now();N().fnPut(L);toast("Tagged in your note: "+spName(id))}const f=FJ();if(f&&f.mapFind)f.mapFind(+id,"all")}N()._reset();rerender();return}
  const w=mapT();if(w&&w.NGPM){w.NGPM.answer(k,id);rerender();return}const x=window.NGP.settle(k,id);if(x&&id&&x.la!=null){const e={id,la:x.la,lo:x.lo,t:x.t,st:"custom",p:null,miss:0,custom:1,cam:1,later:1};if(k.startsWith("photo/"))e.ph=k;else e.xph=[k];const L=LS.get("fm_log",[]);if(!L.some(y=>y.t===e.t&&y.id===id)){L.push(e);LS.set("fm_log",L)}const f=FJ();if(f&&f.mapFind)f.mapFind(id,N().areaNear(x.la,x.lo)||"all");toast("Logged: "+spName(id))}N()._reset();rerender()}

/* ---------- photos ---------- */
function shrink(file){return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{const M=1600;let w=img.naturalWidth,h=img.naturalHeight;const sc=Math.min(1,M/Math.max(w,h));w=Math.round(w*sc);h=Math.round(h*sc);const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(img,0,0,w,h);c.toBlob(b=>b?res(b):rej(new Error("photo")),"image/jpeg",.84);URL.revokeObjectURL(img.src)};img.onerror=()=>rej(new Error("photo"));img.src=URL.createObjectURL(file)})}
async function upload(blob){const a=window.claude&&await window.claude.use("assets");if(!a)throw new Error("Photos can't be saved in this browser");const r=await a.upload(blob,{type:"image/jpeg"});return r.id}
const blobURL=id=>"_blob/"+encodeURIComponent(id);
/* map camera photos live in the map's own cache */
async function mapPhoto(key){try{const c=await caches.open("fm-photos");const r=await c.match(new URL("map/"+key,location.href).href);if(r)return URL.createObjectURL(await r.blob())}catch(e){}return null}
function fillMapPhotos(root){root.querySelectorAll("[data-mph]").forEach(async el=>{if(!el.dataset.mph)return;const u=await mapPhoto(el.dataset.mph);if(u){el._u=u;if(el.classList.contains("fnpol"))el.style.setProperty("--im",`url('${u}')`);else el.style.backgroundImage=`url('${u}')`;el.classList.add("ok")}})}

/* ---------- a small map (MapLibre from map/lib, OpenFreeMap tiles) ---------- */
let mlP=null;
function loadML(){if(window.maplibregl)return Promise.resolve(true);if(mlP)return mlP;
  mlP=new Promise(res=>{if(!document.querySelector('link[href*="maplibre-gl.css"]')){const l=document.createElement("link");l.rel="stylesheet";l.href="map/lib/maplibre-gl.css";document.head.appendChild(l)}
    const sc=document.createElement("script");sc.src="map/lib/maplibre-gl.js";sc.onload=()=>res(!!window.maplibregl);sc.onerror=()=>{mlP=null;res(false)};document.head.appendChild(sc)});return mlP}
function homeLL(){try{const L=FJ().AREA_LL;const v=L.urb||Object.values(L)[0];if(v)return v}catch(e){}return [34.24,-118.53]}
function pinEl(i){const d=document.createElement("div");d.className="fnpin";d.textContent=i+1;return d}
async function miniMap(el,pins,opt){opt=opt||{};el.innerHTML='<p class="fnmmsg">Loading the map…</p>';
  if(!navigator.onLine||!(await loadML())){el.innerHTML='<p class="fnmmsg">The map needs a connection. You can still pin where you are.</p>';return null}
  el.innerHTML="";const c=pins.length?[pins[pins.length-1].lo,pins[pins.length-1].la]:opt.at?[opt.at[1],opt.at[0]]:[homeLL()[1],homeLL()[0]];
  let m;try{m=new maplibregl.Map({container:el,style:"https://tiles.openfreemap.org/styles/liberty",center:c,zoom:pins.length||opt.at?16:13,attributionControl:{compact:true}})}catch(e){el.innerHTML='<p class="fnmmsg">The map couldn’t start on this device.</p>';return null}
  let mk=[];const draw=()=>{mk.forEach(x=>x.remove());mk=pins.map((p,i)=>new maplibregl.Marker({element:pinEl(i)}).setLngLat([p.lo,p.la]).addTo(m))};
  m.on("load",()=>{draw();if(pins.length>1){const b=new maplibregl.LngLatBounds();pins.forEach(p=>b.extend([p.lo,p.la]));m.fitBounds(b,{padding:40,maxZoom:17,duration:0})}});
  if(opt.onTap)m.on("click",ev=>opt.onTap(ev.lngLat.lat,ev.lngLat.lng));
  return {map:m,draw}}
function where(){return new Promise((res,rej)=>{if(!navigator.geolocation)return rej(new Error("No GPS on this device"));navigator.geolocation.getCurrentPosition(p=>res(p.coords),e=>rej(new Error(e&&e.code===1?"Location is turned off for this app":"Couldn't get a GPS fix")),{enableHighAccuracy:true,timeout:15000,maximumAge:20000})})}

/* ---------- the timeline ---------- */
function items(){const out=[];const f=FJ();
  for(const n of N().fnAll())out.push({k:"fn",id:n.id,ts:n.ts,text:n.text||"",ob:n.ob||null,sp:n.sp||[],pins:n.pins||[],ph:n.ph||[],area:n.pins&&n.pins[0]?N().areaNear(n.pins[0].la,n.pins[0].lo):n.area||null,raw:n});
  if(f&&f.notesAll)for(const x of f.notesAll()){const n=x.n;out.push({k:"note",id:n.id,ts:n.ts,text:n.text||"",ob:n.ob||null,sp:[x.id],pins:[],ph:[n.img,...(n.ph||[])].filter(Boolean),area:n.area,sid:x.id,raw:n})}
  for(const e of LS.get("fm_log",[])){if(e.miss||e.auto||!e.id||!(e.note||e.ob)||(e.pj&&!e.note&&window.NGP))continue;out.push({k:"map",id:"m"+e.t,ts:e.t,text:e.note||"",ob:e.ob||null,sp:[e.id],pins:e.la?[{la:e.la,lo:e.lo}]:[],mph:e.ph||null,ph:(e.xph||[]).slice(),area:e.la?N().areaNear(e.la,e.lo):null,raw:e})}
  if(window.NGP)try{for(const p of NGP.all()){const q=NGP.pos(p);for(const v of p.v||[])if(v.tx||(v.ph||[]).length||(v.n||[]).length)out.push({k:"pj",id:p.id+"-"+v.t,ts:v.t,text:v.tx||"",ob:(v.n||[]).some(x=>x[1]>=3)?{n:Math.max(...v.n.map(x=>x[1]))}:null,sp:(v.n||[]).map(x=>+x[0]),pins:[{la:q.la,lo:q.lo,l:p.name}],ph:(v.ph||[]).slice(),area:N().areaNear(q.la,q.lo),raw:{pj:p.id}})}}catch(e){}
  return out.sort((a,b)=>b.ts-a.ts)}
const hasBh=x=>{const ob=x.ob||{};if((ob.bh||[]).length||(ob.rel||[]).length||ob.bho)return true;try{const p=N().parse(N().allText(x),x.sp[0]||null);return p.bh.length||p.rel.length}catch(e){return false}};
const FILT=[["all","All"],["ph","📷 Photos"],["pin","📍 Pinned"],["pop","🪺 Populations"],["bh","🔬 Behavior"],["map","🗺 Map finds"]];
function pass(x){const f=ui.f;if(f==="ph"&&!(x.ph.length||x.mph))return false;if(f==="pin"&&!x.pins.length)return false;if(f==="pop"&&!(x.ob&&x.ob.n>=3))return false;if(f==="bh"&&!hasBh(x))return false;if(f==="map"&&x.k!=="map")return false;
  if(ui.q){const q=ui.q.toLowerCase();const hay=[x.text,x.ob&&x.ob.mho,x.ob&&x.ob.bho,...x.sp.map(spName),areaName(x.area)].join(" ").toLowerCase();if(!hay.includes(q))return false}return true}
/* ---------- scrapbook pieces: stickers for the family and the spot, postage stamps for places ---------- */
const spRec=id=>{const f=FJ();return f&&f.D&&f.D.sp[id]||null};
function famSticker(id){const s=spRec(id);if(!s)return null;const o=s.o||"",fm=s.f||"";let e="🐞";
  if(s.k==="p")e=/Asteraceae|Rosaceae|Fabaceae|Lamiaceae|Onagraceae|Papaveraceae|Boraginaceae|Malvaceae|Polemoniaceae|Iridaceae|Liliaceae|Themidaceae/.test(fm)?"🌸":/Fagaceae|Pinaceae|Platanaceae|Salicaceae|Sapindaceae|Juglandaceae|Cupressaceae/.test(fm)?"🌳":/Poaceae|Cyperaceae|Juncaceae/.test(fm)?"🌾":/Cactaceae/.test(fm)?"🌵":"🌿";
  else if(s.k==="f")e="🍄";else if(fm==="Formicidae")e="🐜";else if(/Apidae|Halictidae|Megachilidae|Andrenidae|Colletidae|Melittidae/.test(fm))e="🐝";else if(o==="Hymenoptera")e="🐝";
  else if(o==="Coleoptera")e=/Coccinellidae/.test(fm)?"🐞":"🪲";else if(o==="Lepidoptera")e="🦋";else if(o==="Diptera")e="🪰";else if(o==="Orthoptera"||o==="Mantodea"||o==="Phasmida")e="🦗";
  else if(o==="Araneae"||o==="Opiliones"||s.cl==="Arachnida"&&!/Scorp/.test(o))e="🕷️";else if(/Scorp/.test(o))e="🦂";else if(o==="Isopoda"||s.cl==="Malacostraca")e="🐚";else if(s.cl==="Diplopoda"||s.cl==="Chilopoda")e="🐛";else if(o==="Odonata")e="🪰";
  const l=(s.l||s.f||o||"").replace(/\s*\(.*\)$/,"");return {e,l:l.length>22?(s.f||o):l}}
const MHE={rock:"🪨",wood:"🪵",debris:"📦",litter:"🍂",soil:"🕳️",crack:"🧱",bark:"🌳",leaf:"🍃",flower:"🌼",stem:"🌱",web:"🕸️",wall:"🧱",indoor:"🏠",light:"💡",wet:"💧",ground:"🟫",fly:"🌬️",sun:"☀️",shade:"⛱️",dry:"🏜️",disturbed:"🚧",planted:"🪴",edge:"🥾",live:"🌳",lawn:"🌱",mulch:"🪵"};
const BHE={feed:"🍽️",hunt:"🎯",mate:"💞",eggs:"🥚",guard:"🛡️",young:"🐣",molt:"✨",build:"🕸️",cluster:"👥",defend:"⚡",flower:"🌸",fruit:"🍒",new:"🌱",spore:"💨"};
function stickers(x){const out=[];const seen=new Set();const sid=x.sp[0]||null;
  for(const id of x.sp.slice(0,2)){const f=famSticker(id);if(f&&!seen.has(f.l)){seen.add(f.l);out.push(`<span class="fnstk fam"><i>${f.e}</i><b>${esc(f.l)}</b></span>`)}}
  let p={mh:[],bh:[]};try{p=N().parse(N().allText(x),sid)}catch(e){}const ob=x.ob||{};
  const mh=[...new Set([...(ob.mh||[]),...p.mh])][0];if(mh&&MHE[mh])out.push(`<span class="fnstk hab"><i>${MHE[mh]}</i><b>${esc(N().mhL(sid,mh))}</b></span>`);
  const bh=[...new Set([...(ob.bh||[]),...p.bh])].find(k=>BHE[k]);if(bh)out.push(`<span class="fnstk bh"><i>${BHE[bh]}</i><b>${esc(N().bhL(sid,bh))}</b></span>`);
  if(ob.n>=3)out.push(`<span class="fnstk pop"><i>🪺</i><b>${ob.n>=4?"Big colony!":"A group!"}</b></span>`);
  return out.slice(0,3).join("")}
const STC=["#dfe9cf","#efe0c4","#d5e3dc","#e9dcc8","#e3e6c8"];
function stamp(x,p,i,a){const hab=(()=>{try{const f=FJ();const ar=a&&f.AREA[a];return ar&&ar.short}catch(e){return ""}})();const c=STC[(Math.abs(Math.round((p?p.la*1000+p.lo*1000:x.ts/864e5)))+i)%STC.length];
  const ic=x.sp[0]?(famSticker(x.sp[0])||{}).e||"📍":"📍";
  return `<button class="fnstamp" style="--sc:${c}" data-pin="${i}" aria-label="Show this place on a map"><span class="in"><i>${ic}</i><b>${esc(p&&p.l||hab||"Field spot")}</b><small>${p?p.la.toFixed(3)+", "+p.lo.toFixed(3):esc(hab||"")}</small><em>No. ${i+1}</em></span><span class="pm"><span>${new Date(x.ts).toLocaleDateString([],{month:"short",day:"numeric"}).toUpperCase()}</span></span></button>`}
/* little decorations in the margins beside each note (never over its text) */
/* little cut-out drawings in the margins beside each note (never over its text): flat native leaves, seeds, flowers and bugs */
/* [width, height, svg body in a 0 0 w h box]: tall, narrow shapes so they fit the margin */
const DECO=[
 [34,70,'<g fill="#d9844a"><circle cx="17" cy="6" r="4"/><ellipse cx="17" cy="31" rx="8" ry="26"/><circle cx="24" cy="11" r="5"/><circle cx="27" cy="22" r="6"/><circle cx="27.5" cy="34" r="6"/><circle cx="24.5" cy="45" r="5"/><circle cx="10.5" cy="15" r="5"/><circle cx="7.5" cy="27" r="6"/><circle cx="8" cy="39" r="5.5"/><circle cx="11.5" cy="49" r="4.5"/></g><path d="M17 5v64M17 15l6-3M17 26l9-3M17 37l9-2M17 47l6-1M17 19l-6-3M17 30l-8-2M17 41l-8-1M17 51l-5-1" stroke="#a5532a" stroke-width="1.3" stroke-linecap="round" fill="none"/>'],
 [26,74,'<path d="M13 4c9 14 10 38 0 60C3 42 4 18 13 4z" fill="#a9b95a"/><path d="M13 7v65" stroke="#7c8c3a" stroke-width="1.3" stroke-linecap="round"/>'],
 [36,66,'<path d="M18 65V6" stroke="#93c0b6" stroke-width="3" stroke-linecap="round"/><g fill="#93c0b6"><ellipse cx="18" cy="7" rx="4" ry="7"/><ellipse cx="10" cy="20" rx="9" ry="3.6" transform="rotate(-30 10 20)"/><ellipse cx="26" cy="20" rx="9" ry="3.6" transform="rotate(30 26 20)"/><ellipse cx="10" cy="34" rx="9" ry="3.6" transform="rotate(-30 10 34)"/><ellipse cx="26" cy="34" rx="9" ry="3.6" transform="rotate(30 26 34)"/><ellipse cx="10" cy="48" rx="9" ry="3.6" transform="rotate(-30 10 48)"/><ellipse cx="26" cy="48" rx="9" ry="3.6" transform="rotate(30 26 48)"/></g>'],
 [30,40,'<path d="M15 39c-8 0-12-7-11-15h22c1 8-3 15-11 15z" fill="#c98a42"/><path d="M3 25c0-8 5-12 12-12s12 4 12 12z" fill="#8c6a3c"/><path d="M15 13V6" stroke="#6b4f2a" stroke-width="2.2" stroke-linecap="round"/>'],
 [36,58,'<path d="M8 56C12 44 16 30 19 18M17 31c4-5 8-8 13-8" stroke="#8a5a2b" stroke-width="2.4" fill="none" stroke-linecap="round"/><g fill="#c0392b"><circle cx="19" cy="13" r="5"/><circle cx="27" cy="9" r="4.5"/><circle cx="11" cy="9" r="4"/><circle cx="31" cy="20" r="4"/></g>'],
 [36,66,'<path d="M18 65V30" stroke="#3f7a3a" stroke-width="2"/><path d="M18 30L4 4h28z" fill="#e2702b"/><path d="M18 30L9 9c6-3 12-3 18 0z" fill="#f29a3c"/><path d="M18 52c-6-1-10-5-11-10 4 0 8 3 11 8M18 46c6-1 10-5 11-10-4 0-8 3-11 8" fill="#5f9a4c"/>'],
 [30,72,'<path d="M15 71V8" stroke="#3f6f5a" stroke-width="1.8"/><g fill="#5b86c2"><path d="M15 12c-5 0-8-3-8-6h16c0 3-3 6-8 6z"/><path d="M15 22c-6 0-9-3-9-7h18c0 4-3 7-9 7z"/><path d="M15 33c-7 0-10-4-10-8h20c0 4-3 8-10 8z"/><path d="M15 44c-7 0-11-4-11-8h22c0 4-4 8-11 8z"/><path d="M15 55c-7 0-11-4-11-8h22c0 4-4 8-11 8z"/></g><path d="M15 70c-6-2-11-6-11-12 4 1 8 4 11 9 3-5 7-8 11-9 0 6-5 10-11 12z" fill="#4f8a5a"/>'],
 [34,56,'<path d="M17 55V8M17 32l-8-9M17 26l8-9" stroke="#6d8a3c" stroke-width="1.8" fill="none" stroke-linecap="round"/><g fill="#e8cfc2"><circle cx="17" cy="8" r="3.6"/><circle cx="11" cy="11" r="3.2"/><circle cx="23" cy="11" r="3.2"/><circle cx="14" cy="4.5" r="2.8"/><circle cx="20" cy="4.5" r="2.8"/><circle cx="8" cy="21" r="3"/><circle cx="5.5" cy="16.5" r="2.5"/><circle cx="26" cy="15" r="3"/><circle cx="28.5" cy="10" r="2.5"/></g>'],
 [30,34,'<ellipse cx="15" cy="19" rx="12" ry="13" fill="#c8402f"/><path d="M15 7v25" stroke="#5a1c12" stroke-width="1.4"/><path d="M8 7c2-5 12-5 14 0z" fill="#2b2420"/><g fill="#2b2420"><circle cx="9" cy="16" r="2.4"/><circle cx="21" cy="16" r="2.4"/><circle cx="9" cy="25" r="2.1"/><circle cx="21" cy="25" r="2.1"/></g><path d="M12 3l-2-2M18 3l2-2" stroke="#2b2420" stroke-width="1.2" stroke-linecap="round"/>'],
 [34,40,'<g fill="#efe6c8"><ellipse cx="9" cy="13" rx="8" ry="5" transform="rotate(-30 9 13)"/><ellipse cx="25" cy="13" rx="8" ry="5" transform="rotate(30 25 13)"/></g><ellipse cx="17" cy="24" rx="7" ry="11" fill="#e2a72e"/><path d="M10.5 21h13M10.5 27h13" stroke="#3a2a10" stroke-width="2.6"/><circle cx="17" cy="12" r="4" fill="#3a2a10"/>'],
 [44,34,'<path d="M22 17C14 3 2 2 3 10c1 6 9 9 19 7zM22 17C30 3 42 2 41 10c-1 6-9 9-19 7z" fill="#e58a3a"/><path d="M22 18C15 22 9 30 13 32c4 1 7-6 9-14zM22 18c7 4 13 12 9 14-4 1-7-6-9-14z" fill="#d06d2a"/><path d="M22 8v24" stroke="#3a2418" stroke-width="2.4" stroke-linecap="round"/>'],
 [26,40,'<ellipse cx="13" cy="21" rx="10" ry="16" fill="#8f8f98"/><path d="M4 13h18M3 18h20M3 23h20M3 28h20M5 33h16" stroke="#6d6d76" stroke-width="1.4"/><path d="M9 6C7 3 5 3 3 4M17 6c2-3 4-3 6-2" stroke="#6d6d76" stroke-width="1.3" fill="none" stroke-linecap="round"/>'],
 [32,30,'<path d="M3 28c1-12 8-20 15-20s12 6 12 20z" fill="#b8ad97"/><path d="M18 9c0-5 4-8 9-8-1 5-4 8-9 8z" fill="#7f9a4a"/>'],
 [28,58,'<path d="M14 57V6M14 44c-5-2-8-6-8-10M14 44c5-2 8-6 8-10" stroke="#8c7a3a" stroke-width="1.4" fill="none" stroke-linecap="round"/><g fill="#c9a24a"><ellipse cx="14" cy="6" rx="3" ry="6"/><ellipse cx="9" cy="16" rx="2.6" ry="6" transform="rotate(-25 9 16)"/><ellipse cx="19" cy="16" rx="2.6" ry="6" transform="rotate(25 19 16)"/><ellipse cx="9" cy="28" rx="2.6" ry="6" transform="rotate(-25 9 28)"/><ellipse cx="19" cy="28" rx="2.6" ry="6" transform="rotate(25 19 28)"/></g>']];
const hsh=t=>{let h=0;for(const c of String(t))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};
const PLACES=[[18,-14],[42,9],[66,-8],[30,16],[78,6]];
let DLAST=new Set();
function decos(x,k){let h=hsh(x.id+"|"+x.ts);const n=1+h%3;const used=new Set();const prev=k===0?new Set():DLAST;let out="";const left0=k%2===0;
  for(let i=0;i<n;i++){h=(h*1103515245+12345)&0x7fffffff;let d=h%DECO.length;while(used.has(d)||prev.has(d))d=(d+1)%DECO.length;used.add(d);
    const [w,ht,body]=DECO[d];const sc=Math.min(.8+((h>>5)%40)/100,38/w);const W=Math.round(w*sc);const side=i%2?!left0:left0;const pl=PLACES[(h>>9)%PLACES.length];const top=Math.min(80,pl[0]+i*28)%86;const rot=pl[1]+((h>>12)%16)-8;
    out+=`<span class="fndeco ${side?"fdl":"fdr"}" aria-hidden="true" style="top:${top}%;${side?"left":"right"}:${9-W}px;width:${W}px;height:${Math.round(ht*sc)}px;transform:rotate(${side?rot:-rot}deg)"><svg viewBox="0 0 ${w} ${ht}">${body}</svg></span>`}
  DLAST=used;return out}
function card(x,k){const sid=x.sp[0]||null;const chips=N().chips(x.ob,x.text,sid);const a=x.area;
  const pol=(attr,j)=>`<button class="fnpol ${j%2?"tp":"pn"}" ${attr} aria-label="Photo"><span class="im"></span></button>`;
  const phs=x.ph.map((id,j)=>pol(`data-big="${esc(blobURL(id))}" style="--im:url('${esc(blobURL(id))}')"`,j+k)).join("")+(x.mph?pol(`data-mph="${esc(x.mph)}" data-bigm="1"`,k):"");
  const stamps=x.pins.length?x.pins.slice(0,6).map((p,i)=>stamp(x,p,i,i?N().areaNear(p.la,p.lo):a)).join(""):a&&a!=="other"?stamp(x,null,0,a).replace('data-pin="0"','data-pin="-1"'):"";
  const tag=x.k==="map"?'<span class="fnsrc">from the map</span>':x.k==="note"?'<span class="fnsrc">species card</span>':x.k==="pj"?'<span class="fnsrc">project visit</span>':"";
  return `<article class="fncard r${k%4}${x.ob&&x.ob.n>=3?" pop":""}" data-k="${x.k}" data-id="${esc(x.id)}"><span class="tape t${k%3}"></span>${decos(x,k)}<div class="fnstks">${stickers(x)}</div>
    <div class="fnhd"><span class="hand">${tm(x.ts)}${areaName(a)?" · "+esc(areaName(a)):""}</span>${tag}</div>
    ${x.sp.length?`<div class="fnspl">${x.sp.map(i=>`<button class="fnspc" data-sp="${i}">${esc(spName(i))}</button>`).join("")}</div>`:""}
    ${x.text?`<p class="fntx">${esc(x.text)}</p>`:""}${chips}${phs?`<div class="fnphs">${phs}</div>`:""}${stamps?`<div class="fnstamps">${stamps}</div>`:""}
    <div class="fnft"><button class="fnlink fned">${x.k==="pj"?"Open project":"Edit"+(x.k==="fn"?"":" note & photos")}</button></div></article>`}
function book(L){let html="",last="",k=0;for(const x of L){const d=new Date(x.ts).toDateString();if(d!==last){last=d;html+=`<h4 class="fnday"><span>${new Date(x.ts).toLocaleDateString([],{weekday:"long",month:"long",day:"numeric",year:new Date(x.ts).getFullYear()===new Date().getFullYear()?undefined:"numeric"})}</span></h4>`}html+=card(x,k++)}return html}
/* sure of the group at least: inside a project it counts there (food web, daily learning) until the species is settled */
function unGrp(u){const n=N();if(!n.grpOf)return "";let at=null;try{at=u.la!=null&&window.NGP?NGP.at(u.la,u.lo,6):null}catch(e){}const L=n.grpOf(u.g);if(u.gk&&!L.includes(u.gk)&&n.grp(u.gk))L.unshift(u.gk);if(!L.length||!at&&!u.gk)return "";return `<p class="cap" style="margin:8px 0 4px">${u.gk?`Kept as ${esc(n.grp(u.gk)?n.grp(u.gk).tx:u.gk)} for now${at?` and counted at ${esc(at.p.name)}`:""}.`:`Only sure of the group? It then counts at ${esc(at.p.name)} until you know the species.`}</p><div class="fnung">${L.map(k=>`<button class="fnpick" data-gk="${esc(k)}" aria-pressed="${u.gk===k}">${u.gk===k?"✓ ":""}${esc(n.grp(k).name)}</button>`).join("")}</div>`}
function unsureHTML(U){return U.map(u=>`<div class="fnun" data-t="${u.t}"><div class="fnunph" data-mph="${esc(u.ph||"")}"></div><div class="fnunb"><small>${day(u.t)} · ${tm(u.t)}${u.la!=null&&N().areaNear(u.la,u.lo)?" · "+esc(areaName(N().areaNear(u.la,u.lo))):u.hab?" · "+esc(u.hab):""}</small>
    <div class="fnung">${(u.g||[]).map(g=>`<button class="fnpick" data-id="${g[0]}">${esc(g[2]||spName(g[0]))}${g[1]!=null?` <i>${g[1]}%</i>`:""}</button>`).join("")}</div>
    ${unGrp(u)}<div class="fnunq"><input type="search" placeholder="Something else? Search species" autocomplete="off"><div class="fnunr"></div></div>
    <button class="fnlink fndrop">Not worth keeping</button></div></div>`).join("")}
function revisitHTML(L){const C=N().COUNTW;return L.map(x=>`<div class="fnrv" data-key="${esc(x.key)}"><div class="fnrvh"><b>${esc(spName(x.sid))}</b><small>${esc(C[x.n].replace(/^./,c=>c.toUpperCase()))} on ${day(x.ts)}${areaName(x.area)?" · "+esc(areaName(x.area)):""}${x.checks.length?` · last checked ${day(x.last)}`:""}</small></div>
    <p class="fnrvq">Go back and look again. How is it doing?</p><div class="fnrvb">${["same","more","less","gone"].map(r=>`<button class="fnrvo ${r}" data-r="${r}">${esc({same:"Still there",more:"More",less:"Fewer",gone:"Gone"}[r])}</button>`).join("")}</div>
    <div class="fnrvl"><button class="fnlink" data-sn="7">Remind me in a week</button>${x.la?'<button class="fnlink fnrvmap">Show the spot</button>':""}<button class="fnlink" data-stop="1">Stop reminders</button></div></div>`).join("")}
function render(J){if(!N()){J.innerHTML='<p class="empty">Field notes are still loading.</p>';return}
  const U=LS.get("fm_unsure",[]).filter(u=>!u.done);let RV=[];try{RV=N().rvList()}catch(e){}const due=RV.filter(x=>x.due),soon=RV.filter(x=>!x.due&&!x.off).sort((a,b)=>a.dueAt-b.dueAt);
  const all=items();const L=all.filter(pass);const nph=all.reduce((n,x)=>n+x.ph.length+(x.mph?1:0),0);
  const sub=$("jsub");if(sub)sub.textContent=`${all.length} note${all.length===1?"":"s"} · ${nph} photo${nph===1?"":"s"}`;
  J.innerHTML=`<div class="fnpage"><button class="primary fnnew" id="fnNew">📝 New field note</button>
    ${learnHTML()}
    ${U.length?`<section class="fnsec un"><h3>🤔 Not sure yet <small>${U.length}</small></h3><p class="cap">Finds you saved from the camera to sort out later. Pick what it was, and it's logged on the map and in your list.</p>${unsureHTML(U)}</section>`:""}
    ${due.length?`<section class="fnsec rv"><h3>🔁 Time to revisit <small>${due.length}</small></h3>${revisitHTML(due)}</section>`:""}
    ${soon.length?`<details class="fnsoon"><summary>Coming up: ${soon.length} revisit${soon.length>1?"s":""}</summary>${soon.slice(0,8).map(x=>`<div><b>${esc(spName(x.sid))}</b> <small>${day(x.dueAt)}</small></div>`).join("")}</details>`:""}
    <div class="fnfil"><input type="search" id="fnQ" placeholder="Search notes, species, places" value="${esc(ui.q)}" autocomplete="off"><div class="scroller fnchips">${FILT.map(([k,l])=>`<button class="pill" data-f="${k}" aria-pressed="${ui.f===k}">${l}</button>`).join("")}</div></div>
    <div id="fnList">${L.length?book(L.slice(0,ui.lim))+(L.length>ui.lim?`<button class="ghost fnmore" id="fnMore">Show ${Math.min(40,L.length-ui.lim)} more</button>`:""):`<p class="empty">${all.length?"Nothing matches.":"No field notes yet. Write one here, or add notes when you log a find."}</p>`}</div></div>`;
  wire(J,U,due)}
function rerender(){const J=$("jlist");if(J&&J.querySelector(".fnpage"))render(J)}
function wire(J,U,due){try{if(window.NGL)NGL.wire(J)}catch(e){}J.querySelectorAll("[data-pj]").forEach(b=>b.onclick=()=>openPj(b.dataset.pj));J.querySelectorAll(".fncl").forEach(el=>{el.querySelectorAll(".fnpick").forEach(b=>b.onclick=()=>photoAns(el.dataset.c,+b.dataset.id));el.querySelector(".fnno").onclick=()=>photoAns(el.dataset.c,0);el.querySelector(".fnunph").onclick=e=>{const bg=e.currentTarget.style.backgroundImage;if(bg)viewPhoto(bg.slice(5,-2))}});$("fnNew").onclick=()=>editor(null);
  const q=$("fnQ");let qt=null;q.oninput=()=>{clearTimeout(qt);qt=setTimeout(()=>{ui.q=q.value.trim();ui.lim=40;const pos=q.selectionStart;rerender();const q2=$("fnQ");if(q2){q2.focus();try{q2.setSelectionRange(pos,pos)}catch(e){}}},250)};
  J.querySelectorAll(".fnchips [data-f]").forEach(b=>b.onclick=()=>{ui.f=b.dataset.f;ui.lim=40;rerender()});
  if($("fnMore"))$("fnMore").onclick=()=>{ui.lim+=40;rerender()};
  J.querySelectorAll(".fnspc,.obsp").forEach(b=>b.onclick=()=>{const f=FJ();if(f&&f.openDetail&&f.D.sp[+b.dataset.sp])f.openDetail(+b.dataset.sp)});
  J.querySelectorAll(".fnpol").forEach(b=>b.onclick=()=>viewPhoto(b.dataset.bigm?b._u:b.dataset.big));
  const IT=items();J.querySelectorAll(".fncard").forEach(c=>{const x=IT.find(y=>y.id===c.dataset.id&&y.k===c.dataset.k);if(!x)return;const t=x.sp.length?x.sp.map(spName).join(", "):"Field note";
    c.querySelectorAll(".fnstamp").forEach(b=>b.onclick=()=>{const i=+b.dataset.pin;if(i<0){const ll=(FJ().AREA_LL||{})[x.area];if(ll)viewPins([{la:ll[0],lo:ll[1],l:areaName(x.area)}],t);return}viewPins(x.pins,t)});const eb=c.querySelector(".fned");if(eb)eb.onclick=()=>x.k==="pj"?openPj(x.raw.pj):x.k==="fn"?editor(x.raw):x.k==="note"?editNote(x.sid,x.id):editMap(x.raw.t,x.raw.id)});
  fillMapPhotos(J);
  /* not sure yet */
  J.querySelectorAll(".fnun").forEach(el=>{const u=U.find(y=>String(y.t)===el.dataset.t);if(!u)return;
    el.querySelector(".fnunph").onclick=()=>{const bg=el.querySelector(".fnunph").style.backgroundImage;if(bg)viewPhoto(bg.slice(5,-2))};
    el.querySelectorAll(".fnpick[data-id]").forEach(b=>b.onclick=()=>settle(u,+b.dataset.id));el.querySelectorAll("[data-gk]").forEach(b=>b.onclick=()=>{saveU(L=>{const x=L.find(y=>y.t===u.t);if(x){if(x.gk===b.dataset.gk)delete x.gk;else x.gk=b.dataset.gk}});rerender()});
    const qi=el.querySelector(".fnunq input"),qr=el.querySelector(".fnunr");qi.oninput=()=>{const ids=qi.value.trim().length<2?[]:findSp(qi.value).slice(0,6);qr.innerHTML=ids.map(i=>`<button class="fnpick" data-id="${i}">${esc(spName(i))}</button>`).join("");qr.querySelectorAll(".fnpick").forEach(b=>b.onclick=()=>settle(u,+b.dataset.id))};
    el.querySelector(".fndrop").onclick=()=>{if(el.dataset.sure){drop(u);return}el.dataset.sure=1;el.querySelector(".fndrop").textContent="Tap again to remove it and its photo"}});
  /* revisits */
  J.querySelectorAll(".fnrv").forEach(el=>{const k=el.dataset.key;const x=due.find(y=>y.key===k);
    el.querySelectorAll(".fnrvo").forEach(b=>b.onclick=()=>{N().rvMark(k,b.dataset.r);N()._reset();const f=FJ();if(f&&f.scheduleCheck)f.scheduleCheck();toast(b.dataset.r==="gone"?"Noted: gone. No more reminders for this spot.":"Noted. Next check in 3 weeks.");rerender()});
    const sn=el.querySelector("[data-sn]");if(sn)sn.onclick=()=>{N().rvSnooze(k,7);rerender()};
    const st=el.querySelector("[data-stop]");if(st)st.onclick=()=>{N().rvStop(k);rerender()};
    const mp=el.querySelector(".fnrvmap");if(mp&&x)mp.onclick=()=>viewPins([{la:x.la,lo:x.lo}],spName(x.sid))})}
function toast(t){const T=$("toasts");if(!T){return}const d=document.createElement("div");d.className="toast";d.setAttribute("role","status");d.innerHTML=`<span class="ti">📝</span><span><b>${esc(t)}</b></span>`;T.appendChild(d);setTimeout(()=>d.classList.add("on"),20);setTimeout(()=>{d.classList.remove("on");setTimeout(()=>d.remove(),400)},3200)}

/* ---------- settling a "not sure" find ---------- */
function saveU(fn){const L=LS.get("fm_unsure",[]);fn(L);LS.set("fm_unsure",L)}
function settle(u,id){const f=FJ();let pinned=false;
  if(u.la!=null){const e={id,la:u.la,lo:u.lo,t:u.t,st:"custom",p:null,miss:0,custom:1,cam:1,later:1};if(u.ph)e.ph=u.ph;
    let done=false;try{const fr=$("mapFr");const T=fr&&fr.contentWindow&&fr.contentWindow.__FMT;if(T&&T.addFind){T.addFind(e);done=true}}catch(_){}
    if(!done){const L=LS.get("fm_log",[]);if(!L.some(x=>x.t===e.t&&x.id===e.id))L.push(e);LS.set("fm_log",L)}pinned=true}
  if(f&&f.mapFind&&f.D.sp[id]){const a=u.la!=null?N().areaNear(u.la,u.lo):null;f.mapFind(id,a||"all")}
  saveU(L=>{const x=L.find(y=>y.t===u.t);if(x)x.done={id,at:Date.now()}});N()._reset();
  toast(`Logged: ${spName(id)}${pinned?" · pinned on the map":""}`);rerender()}
async function drop(u){saveU(L=>{const i=L.findIndex(y=>y.t===u.t);if(i>=0)L.splice(i,1)});try{if(u.ph){const c=await caches.open("fm-photos");await c.delete(new URL("map/"+u.ph,location.href).href)}}catch(e){}rerender()}

/* ---------- overlays ---------- */
function sheet(html,cls){close();const bg=document.createElement("div");bg.id="fnBg";bg.className="fnbg";bg.innerHTML=`<div class="fnsheet ${cls||""}" role="dialog">${html}</div>`;document.body.appendChild(bg);bg.addEventListener("click",ev=>{if(ev.target===bg)close()});return bg.firstChild}
function close(){const b=$("fnBg");if(b){if(b._m)try{b._m.remove()}catch(e){}b.remove()}}
function viewPhoto(src){if(!src)return;const s=sheet(`<button class="ghost sm fnx" aria-label="Close">✕</button><img class="fnbig" alt="" src="${esc(src)}">`,"ph");s.querySelector(".fnx").onclick=close}
async function viewPins(pins,title){const s=sheet(`<div class="fnsh"><h3>${esc(title)}</h3><button class="ghost sm fnx" aria-label="Close">✕</button></div><div class="fnmap big"></div><div class="fnpl">${pins.map((p,i)=>`<span><i class="fnpin s">${i+1}</i>${p.l?esc(p.l)+" · ":""}${p.la.toFixed(5)}, ${p.lo.toFixed(5)}</span>`).join("")}</div>`);
  s.querySelector(".fnx").onclick=close;const m=await miniMap(s.querySelector(".fnmap"),pins);if(m&&$("fnBg"))$("fnBg")._m=m.map}

/* ---------- write or edit a field note ---------- */
/* edit a note saved on a species card: the same editor, saved back to that card (its first photo stays n.img, more go in n.ph) */
function editNote(sid,nid){const f=FJ();const x=f&&f.notesAll&&f.notesAll().find(o=>o.id===+sid&&o.n.id===nid);if(!x){toast("That note couldn't be found.");return}const n=x.n;
  editor({id:n.id,ts:n.ts,text:n.text||"",ob:n.ob||null,sp:[+sid],pins:[],ph:[n.img,...(n.ph||[])].filter(Boolean)},{kind:"note",title:`Edit note · ${spName(+sid)}`,
    save(e){const o=Object.assign({},n,{text:e.text,ob:e.ob||undefined,img:e.ph[0]||undefined,ph:e.ph.slice(1),u:Date.now()});if(!o.ob)delete o.ob;if(!o.img)delete o.img;if(!o.ph.length)delete o.ph;return f.saveNote(+sid,o)},
    del(){return f.delNote(+sid,nid)}})}
/* edit the note and add photos on a find logged on the map (the camera photo stays; added photos go in e.xph) */
function mapLog(){try{const fr=document.getElementById("mapFr");const T=fr&&fr.contentWindow&&fr.contentWindow.__FMT;if(T&&T.LOG)return {L:T.LOG,save:()=>T.saveLog?T.saveLog():LS.set("fm_log",T.LOG)}}catch(e){}const L=LS.get("fm_log",[]);return {L,save:()=>LS.set("fm_log",L)}}
function editMap(t,sid){const M=mapLog();const e=M.L.find(x=>x.t===t&&x.id===sid);if(!e){toast("That find couldn't be found.");return}
  const ob0=e.ob?Object.assign({},e.ob):null;const l0=!(ob0&&ob0.ls)&&N().lsFromCam?N().lsFromCam(e.stage):null;
  editor({id:"m"+t,ts:t,text:e.note||"",ob:l0&&l0!=="adult"?Object.assign(ob0||{},{ls:l0}):ob0,sp:[sid],pins:[],ph:(e.xph||[]).slice()},{kind:"map",title:`Edit find · ${spName(sid)}`,mph:e.ph||null,
    save(x){const M2=mapLog();const e2=M2.L.find(y=>y.t===t&&y.id===sid);if(!e2)return false;if(x.text)e2.note=x.text;else delete e2.note;if(x.ob)e2.ob=x.ob;else delete e2.ob;if(x.ob&&x.ob.ls&&N().lsStage){const st=N().lsStage(x.ob.ls,e2.stage);if(st)e2.stage=st}if(x.ph.length)e2.xph=x.ph.slice();else delete e2.xph;e2.u=Date.now();M2.save();return true}})}
function editor(n,mode){mode=mode||{kind:"fn"};const fn=mode.kind==="fn";const isNew=!n;n=n?JSON.parse(JSON.stringify(n)):{id:UID(),ts:Date.now(),text:"",ob:null,sp:[],pins:[],ph:[]};
  const sk=(()=>{const r=!fn&&spRec(n.sp[0]);return r&&(r.k==="p"||r.k==="f")?r.k:"a"})();
  const s=sheet(`<div class="fnsh"><h3>${mode.title?esc(mode.title):isNew?"New field note":"Edit field note"}</h3><button class="ghost sm fnx" aria-label="Close">✕</button></div>
    <div class="fned">${N().form(sk,{noteId:"fnText"})}
    <div class="fnblk"><div class="oblab">📷 Photos <small>optional</small></div><div class="fnphs ed" id="fnPh"></div><label class="ghost sm fnaddph">+ Add photos<input type="file" id="fnFile" accept="image/*" multiple hidden></label><span class="cap fnrollcap">Take one or pick from your camera roll.</span><span class="cap" id="fnPhMsg"></span></div>
    ${fn?"":"<!--"}<div class="fnblk"><div class="oblab">📍 Places <small>optional, as many as you like</small></div><div id="fnPins" class="fnpl ed"></div><div class="fnrow"><button class="ghost sm" id="fnHere">📍 Pin where I am</button><button class="ghost sm" id="fnPick">🗺 Pick on the map</button></div><div class="fnmap" id="fnMap" hidden></div><p class="cap" id="fnPinMsg"></p></div>
    <div class="fnblk"><div class="oblab">🏷 Species <small>optional</small></div><div class="fnspl" id="fnSp"></div><input type="search" id="fnSpQ" placeholder="Tag a species it's about" autocomplete="off"><div class="fnspr" id="fnSpR"></div></div>${fn?"":"-->"}
    <div class="fnact"><button class="primary" id="fnSave">Save note</button>${isNew||(!fn&&!mode.del)?"":`<button class="ghost" id="fnDel">Delete</button>`}<button class="ghost" id="fnCancel">Cancel</button></div><p class="cap" id="fnMsg"></p></div>`,"ed");
  s.querySelector(".fnx").onclick=close;$("fnCancel").onclick=close;
  const ta=$("fnText");if(ta){ta.value=n.text||"";ta.placeholder="What did you see? Behavior, how many, where exactly, the weather…"}
  N().wire(s,n.sp[0]||null);if(n.ob)prefill(s,n.ob);
  /* photos */
  const drawPh=()=>{$("fnPh").innerHTML=(mode.mph?`<span class="fnth fnfix" data-mph="${esc(mode.mph)}" title="Camera photo from the map"></span>`:"")+n.ph.map((id,i)=>`<span class="fnth" style="background-image:url('${esc(blobURL(id))}')"><button data-i="${i}" aria-label="Remove photo">✕</button></span>`).join("");$("fnPh").querySelectorAll("button").forEach(b=>b.onclick=()=>{n.ph.splice(+b.dataset.i,1);drawPh()});if(mode.mph)fillMapPhotos($("fnPh"))};drawPh();
  $("fnFile").onchange=async ev=>{const fs=[...ev.target.files];ev.target.value="";for(const f of fs){$("fnPhMsg").textContent="Adding photo…";try{n.ph.push(await upload(await shrink(f)));drawPh();$("fnPhMsg").textContent=""}catch(e){$("fnPhMsg").textContent=(e&&e.message)||"That photo couldn't be added."}}};
  /* pins */
  let mm=null;const drawPins=()=>{if(!$("fnPins"))return;$("fnPins").innerHTML=n.pins.map((p,i)=>`<span><i class="fnpin s">${i+1}</i><input value="${esc(p.l||"")}" data-i="${i}" maxlength="40" placeholder="${p.la.toFixed(4)}, ${p.lo.toFixed(4)}" aria-label="Name this spot"><button data-x="${i}" aria-label="Remove pin">✕</button></span>`).join("");
    $("fnPins").querySelectorAll("input").forEach(x=>x.oninput=()=>{n.pins[+x.dataset.i].l=x.value.trim()});$("fnPins").querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>{n.pins.splice(+b.dataset.x,1);drawPins()});if(mm)mm.draw()};drawPins();
  const addPin=(la,lo,acc)=>{if(n.pins.length>=20){$("fnPinMsg").textContent="That's the most pins for one note (20).";return}n.pins.push({la:+la.toFixed(6),lo:+lo.toFixed(6),t:Date.now()});drawPins();$("fnPinMsg").textContent=acc?`Pinned (±${Math.round(acc)} m).`:""};
  if(fn){$("fnHere").onclick=async()=>{$("fnPinMsg").textContent="Finding you…";try{const c=await where();addPin(c.latitude,c.longitude,c.accuracy)}catch(e){$("fnPinMsg").textContent=e.message}};
  $("fnPick").onclick=async()=>{const el=$("fnMap");if(!el.hidden&&mm){return}el.hidden=false;$("fnPinMsg").textContent="Tap the map to drop a pin.";let at=null;try{if(!n.pins.length){const c=await Promise.race([where(),new Promise((_,r)=>setTimeout(()=>r(0),4000))]);at=[c.latitude,c.longitude]}}catch(e){}
    mm=await miniMap(el,n.pins,{at,onTap:(la,lo)=>addPin(la,lo)});if(mm&&$("fnBg"))$("fnBg")._m=mm.map};
  }/* species tags */
  if(fn){const drawSp=()=>{$("fnSp").innerHTML=n.sp.map((id,i)=>`<span class="fnspc">${esc(spName(id))}<button data-i="${i}" aria-label="Remove">✕</button></span>`).join("");$("fnSp").querySelectorAll("button").forEach(b=>b.onclick=()=>{n.sp.splice(+b.dataset.i,1);drawSp()})};drawSp();
  $("fnSpQ").oninput=()=>{const v=$("fnSpQ").value.trim();const ids=v.length<2?[]:findSp(v).filter(i=>!n.sp.includes(i)).slice(0,6);$("fnSpR").innerHTML=ids.map(i=>`<button class="fnpick" data-id="${i}">${esc(spName(i))}</button>`).join("");
    $("fnSpR").querySelectorAll("button").forEach(b=>b.onclick=()=>{n.sp.push(+b.dataset.id);$("fnSpQ").value="";$("fnSpR").innerHTML="";drawSp()})}}
  if($("fnDel"))$("fnDel").onclick=()=>{const b=$("fnDel");if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to delete";return}if(!fn){mode.del();N()._reset();close();rerender();if(mode.after)mode.after();return}N().fnPut(N().fnAll().filter(x=>x.id!==n.id));N()._reset();close();rerender()};
  $("fnSave").onclick=()=>{n.text=(ta&&ta.value||"").trim();let ob=null;try{ob=N().read(s)}catch(e){}n.ob=ob||null;
    if(fn&&!n.text&&!n.ob&&!n.ph.length&&!n.pins.length){$("fnMsg").textContent="Write something, or add a photo or a pin.";return}
    if(!fn){let ok=false;try{ok=mode.save(n)}catch(e){console.error(e)}if(ok===false){$("fnMsg").textContent="That couldn't be saved. Try again.";return}N()._reset();const f=FJ();if(f&&f.scheduleCheck)f.scheduleCheck();close();toast(mode.kind==="map"?"Find updated":"Note updated");rerender();if(mode.after)mode.after();return}
    if(!n.pins.length&&!n.area){try{const w=FJ().WALK;}catch(e){}}
    const L=N().fnAll();const i=L.findIndex(x=>x.id===n.id);n.u=Date.now();if(i>=0)L[i]=n;else L.push(n);N().fnPut(L);N()._reset();
    const f=FJ();if(isNew&&f&&f.fnXP)try{f.fnXP(n.ob,n.text)}catch(e){}if(f&&f.scheduleCheck)f.scheduleCheck();close();toast(isNew?"Field note saved":"Field note updated");rerender()}}
/* put a saved note's details back into the form's chips */
function prefill(root,ob){if(N().prefill)return N().prefill(root,ob);const tog=root.querySelector(".obtog"),more=root.querySelector(".obmore");if(more&&(ob.n||(ob.mh||[]).length||(ob.bh||[]).length||(ob.rel||[]).length||ob.mho||ob.bho)){more.hidden=false;if(tog)tog.hidden=true}
  const set=(name,vals)=>{const row=root.querySelector(`.obchips[data-ob="${name}"]`);if(!row)return;for(const v of [].concat(vals)){const b=row.querySelector(`.obc[data-v="${v}"]`);if(b){b.classList.add("on");b.classList.remove("obx")}}};
  if(ob.n)set("n",[ob.n]);set("mh",ob.mh||[]);set("bh",ob.bh||[]);
  const o=(f,v)=>{if(!v)return;const i=root.querySelector(`.obo[data-for="${f}"]`);if(i){i.value=v;i.hidden=false;const c=root.querySelector(`.obchips[data-ob="${f}"] .oboc`);if(c)c.classList.add("on")}};o("mh",ob.mho);o("bh",ob.bho);
  if((ob.rel||[]).length){root._obrel=ob.rel.slice();const list=root.querySelector(".obrl");if(list)list.innerHTML=ob.rel.map(r=>`<span class="obt rel">${esc(r.r)} ${esc(r.id?spName(r.id):r.tx)}</span>`).join("")}}

/* ---------- styles ---------- */
(function(){const st=document.createElement("style");st.textContent=`
.fnpage{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}.fnpage>*{min-width:0}.fnpage .fntx,.fnpage .nlt{overflow-wrap:anywhere}.fnnew{width:100%;padding:12px!important;font-size:15px!important}
.fnsec{border-radius:16px;padding:12px;background:var(--card,rgba(255,255,255,.75));border:1px solid var(--line,rgba(0,0,0,.08));position:relative;overflow:hidden}
.fnsec::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:#c98228}.fnsec.rv::before{background:#2f7d4f}
.fnsec h3{margin:0 0 4px;font-size:16px}.fnsec h3 small{font-size:12px;background:rgba(0,0,0,.08);border-radius:999px;padding:1px 8px;margin-left:4px;vertical-align:2px}.fnsec .cap{margin:0 0 8px}
.fnun{display:grid;grid-template-columns:84px 1fr;gap:10px;padding:10px 0;border-top:1px solid var(--line,rgba(0,0,0,.08))}.fnun:first-of-type{border-top:0}
.fnunph{width:84px;height:84px;border-radius:12px;background:#ddd center/cover no-repeat;cursor:zoom-in}.fnunb small{opacity:.7}
.fnung,.fnunr,.fnspr{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}
.fnpick{border:1px solid rgba(47,125,79,.35);background:rgba(47,125,79,.08);color:inherit;border-radius:999px;padding:5px 10px;font:inherit;font-size:13px;cursor:pointer}.fnpick i{font-style:normal;opacity:.6;font-size:11.5px}
.fnunq input,.fnfil input,#fnSpQ{width:100%;box-sizing:border-box;border:1px solid var(--line,rgba(0,0,0,.15));border-radius:10px;padding:8px 10px;font:inherit;font-size:14px;background:var(--surface,#fff);color:inherit}
.fnlink{background:none;border:0;padding:4px 0;margin-right:14px;color:inherit;opacity:.7;font:inherit;font-size:12.5px;text-decoration:underline;cursor:pointer}
.fnrv{padding:10px 0;border-top:1px solid var(--line,rgba(0,0,0,.08))}.fnrv:first-of-type{border-top:0}.fnrvh small{display:block;opacity:.7}.fnrvq{margin:6px 0;font-size:13.5px}
.fnrvb{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.fnrvo{border:1px solid var(--line,rgba(0,0,0,.15));background:var(--surface,#fff);color:inherit;border-radius:10px;padding:8px 4px;font:inherit;font-size:12.5px;cursor:pointer}
.fnrvo.more{border-color:#2f7d4f}.fnrvo.less{border-color:#c98228}.fnrvo.gone{border-color:#a04040}
@media (max-width:360px){.fnrvb{grid-template-columns:1fr 1fr}}
.fnsoon{font-size:13.5px;padding:2px 4px}.fnsoon summary{cursor:pointer;opacity:.8}.fnsoon div{display:flex;justify-content:space-between;padding:3px 0}.fnsoon small{opacity:.7}
.fnfil{display:grid;gap:6px}.fnchips{display:flex;gap:6px;overflow-x:auto}
.fncard{border-radius:16px;padding:11px 12px;background:var(--card,rgba(255,255,255,.8));border:1px solid var(--line,rgba(0,0,0,.08));margin-bottom:10px;position:relative;overflow:hidden}
.fncard::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:#7aa889}.fncard.pop::before{background:#2f7d4f}.fncard[data-k="map"]::before{background:#3b6fb6}
.fnhd{display:flex;justify-content:space-between;gap:8px;font-size:12px;opacity:.75}.fnsrc{font-size:11px;border-radius:999px;padding:1px 7px;background:rgba(0,0,0,.06);white-space:nowrap}
.fnspl{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0 2px}.fnspc{border:0;border-radius:999px;padding:3px 10px;background:rgba(47,125,79,.14);color:inherit;font:inherit;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
.fnspc button{border:0;background:none;color:inherit;opacity:.6;font-size:12px;cursor:pointer;padding:0 0 0 2px}
.fntx{margin:6px 0 4px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14.5px;line-height:1.4}
.fnphs{display:flex;gap:6px;overflow-x:auto;margin:8px 0 2px}.fnphs:empty{display:none}.fnth{flex:0 0 auto;width:76px;height:76px;border-radius:10px;border:0;background:#ddd center/cover no-repeat;cursor:zoom-in;position:relative;padding:0}
.fnphs.ed .fnth{cursor:default}.fnth button{position:absolute;top:3px;right:3px;width:22px;height:22px;border-radius:50%;border:0;background:rgba(0,0,0,.6);color:#fff;font-size:11px;cursor:pointer}
.fnft{display:flex;gap:6px;margin-top:6px}.fnft:empty{display:none}.fnmore{width:100%}
.fnbg{position:fixed;inset:0;background:rgba(10,20,14,.55);z-index:9000;display:flex;align-items:flex-end;justify-content:center}
.fnsheet{background:var(--bg,#f6f8f4);color:var(--ink,#1d2a22);width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box}
.fnsheet.ph{background:#111;padding:8px;text-align:center}.fnsheet.ph .fnx{color:#fff;float:right}.fnbig{max-width:100%;max-height:80vh;border-radius:10px}
.fnsh{display:flex;justify-content:space-between;align-items:center;gap:8px}.fnsh h3{margin:0;font-size:18px}
.fnblk{margin-top:12px}.fnaddph{display:inline-block;cursor:pointer;margin-right:8px}.fnrow{display:flex;gap:6px;flex-wrap:wrap}
.fnmap{height:260px;border-radius:14px;overflow:hidden;margin-top:8px;background:#e8eee6;position:relative}.fnmap.big{height:min(60vh,420px)}.fnmap .maplibregl-ctrl-attrib{font-size:9px}.fnmmsg{padding:20px;text-align:center;opacity:.7;font-size:13.5px}
.fnpin{width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#d9480f;color:#fff;font:700 12px/26px system-ui,sans-serif;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.35);border:2px solid #fff}
.fnpin.s{display:inline-block;width:18px;height:18px;line-height:18px;font-size:10.5px;font-style:normal;border-width:1.5px;transform:none;border-radius:50%;margin-right:6px;vertical-align:-3px}
.fnpl{display:grid;gap:4px;margin-top:8px;font-size:13px}.fnpl.ed span{display:flex;align-items:center;gap:6px}.fnpl.ed input{flex:1;min-width:0;border:1px solid var(--line,rgba(0,0,0,.15));border-radius:8px;padding:5px 8px;font:inherit;font-size:13px;background:var(--surface,#fff);color:inherit}
.fnpl.ed button{border:0;background:none;color:inherit;opacity:.6;cursor:pointer}
.fnact{display:flex;gap:8px;margin-top:16px;flex-wrap:wrap}.fnact .primary{flex:1}

/* scrapbook look */
.fnpage{--paper:#fbf7ee;--ink2:#4a3b2a;background:radial-gradient(rgba(120,90,50,.08) 1px,transparent 1.4px) 0 0/14px 14px,linear-gradient(#f3ead6,#efe3c9);border-radius:18px;padding:12px 10px 18px;color:#2d241a}
.fnpage .cap,.fnpage .empty{color:#6b5a45}.hand,.fnday span,.fnsec h3{font-family:"Bradley Hand","Segoe Print","Chalkboard SE","Marker Felt","Comic Sans MS",cursive}
.fnday{margin:18px 0 8px;text-align:center}.fnday span{display:inline-block;background:repeating-linear-gradient(45deg,rgba(231,160,140,.75) 0 8px,rgba(240,190,170,.75) 8px 16px);padding:4px 18px;font-size:16px;font-weight:700;color:#5a2f22;transform:rotate(-1.5deg);box-shadow:0 1px 2px rgba(0,0,0,.12)}
.fnpage .fncard{background:var(--paper);border:0;border-radius:4px;box-shadow:0 2px 0 rgba(0,0,0,.04),0 6px 14px rgba(80,60,30,.16);padding:18px 14px 12px;margin:14px 4px 16px;overflow:visible;
  background-image:repeating-linear-gradient(transparent 0 25px,rgba(90,130,170,.13) 25px 26px)}
.fnpage .fncard::before{display:none}.fncard.r0{transform:rotate(-.7deg)}.fncard.r1{transform:rotate(.6deg)}.fncard.r2{transform:rotate(-.3deg)}.fncard.r3{transform:rotate(.9deg)}
.tape{position:absolute;top:-9px;left:50%;width:92px;height:22px;margin-left:-46px;transform:rotate(-3deg);opacity:.85;box-shadow:0 1px 2px rgba(0,0,0,.1)}
.tape.t0{background:repeating-linear-gradient(90deg,#a8d5ba 0 6px,#c4e3cf 6px 12px)}.tape.t1{background:repeating-linear-gradient(90deg,#f7d58b 0 6px,#fbe5b3 6px 12px);transform:rotate(4deg)}.tape.t2{background:radial-gradient(#fff 2px,transparent 2.5px) 0 0/10px 10px,#9cc3e6;transform:rotate(-5deg)}
.fncard.pop .tape{background:repeating-linear-gradient(90deg,#7fbf8f 0 6px,#5fa673 6px 12px)}
.fnstks{float:right;display:flex;gap:0;flex-direction:row-reverse;margin:-30px -14px 2px 6px;max-width:66%}.fnstks:empty{display:none}
.fnstk{display:flex;flex-direction:column;align-items:center;justify-content:center;width:58px;min-height:58px;padding:4px;box-sizing:border-box;border-radius:50%;background:#fff;box-shadow:0 0 0 3px #fff,0 3px 8px rgba(0,0,0,.25);text-align:center;transform:rotate(8deg)}
.fnstk:nth-child(2){transform:rotate(-7deg);margin-top:10px}.fnstk:nth-child(3){transform:rotate(4deg);margin-top:4px}
.fnstk i{font-style:normal;font-size:22px;line-height:1}.fnstk i .ngiw,.fnstk i svg{width:24px;height:24px}.fnstk b{font-size:8.5px;line-height:1.05;font-weight:800;text-transform:uppercase;letter-spacing:.02em;margin-top:2px;color:#4a3b2a;overflow:hidden;max-height:2.2em}
.fnstk.fam{background:#fff4d6}.fnstk.hab{background:#e3f1dc;border-radius:14px}.fnstk.bh{background:#fde3ea;border-radius:46% 54% 50% 50%}.fnstk.pop{background:#2f7d4f}.fnstk.pop b{color:#fff}
.fnpage .fnhd{opacity:1;color:#7b6650;font-size:14px;justify-content:flex-start;flex-wrap:wrap}.fnpage .fnsrc{background:rgba(120,90,50,.12);color:#6b5a45}
.fnpage .fntx{font-size:15px;line-height:26px;margin:4px 0;color:#2d241a}
.fnpage .fnspc{background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.15);color:#2f5d3c}
.fnpage .obtags{margin:6px 0}.fnphs{gap:14px;padding:12px 4px 6px;overflow-x:auto}
.fnpol{flex:0 0 auto;position:relative;width:118px;border:0;padding:7px 7px 22px;background:#fff;box-shadow:0 3px 10px rgba(0,0,0,.25);cursor:zoom-in;transform:rotate(-3deg)}
.fnpol:nth-child(even){transform:rotate(2.5deg)}.fnpol .im{display:block;width:104px;height:104px;background:#ddd var(--im) center/cover no-repeat}
.fnpol.pn::after{content:"";position:absolute;top:-6px;left:50%;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ff8a80,#c62828 60%,#7f1010);box-shadow:0 2px 3px rgba(0,0,0,.4)}
.fnpol.tp::before,.fnpol.tp::after{content:"";position:absolute;width:34px;height:14px;background:rgba(250,240,200,.85);box-shadow:0 1px 1px rgba(0,0,0,.08)}.fnpol.tp::before{top:-5px;left:-10px;transform:rotate(-35deg)}.fnpol.tp::after{top:-5px;right:-10px;transform:rotate(35deg)}
.fnstamps{display:flex;flex-wrap:wrap;gap:12px;padding:10px 2px 2px}
.fnstamp{position:relative;border:0;padding:6px;background:none;cursor:pointer;width:96px;height:112px;box-sizing:border-box;transform:rotate(-2deg);filter:drop-shadow(0 2px 2px rgba(0,0,0,.22));isolation:isolate}
.fnstamp::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(circle at 5px 5px,transparent 2.6px,#fff 3px) -5px -5px/10px 10px}
.fnstamp:nth-child(even){transform:rotate(2.5deg)}
.fnstamp .in{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;background:var(--sc);border:1.5px solid rgba(0,0,0,.18);box-sizing:border-box;padding:4px;text-align:center;color:#3b3024;position:relative}
.fnstamp .in i{font-style:normal;font-size:28px;line-height:1.1}.fnstamp .in i .ngiw,.fnstamp .in i svg{width:30px;height:30px}
.fnstamp .in b{font-size:10.5px;line-height:1.1;margin-top:3px;max-height:2.3em;overflow:hidden}.fnstamp .in small{font-size:8px;opacity:.7;margin-top:2px}.fnstamp .in em{position:absolute;top:3px;left:5px;font-size:8px;font-style:normal;font-weight:700;opacity:.55}
.fnstamp .pm{position:absolute;right:-8px;bottom:6px;width:52px;height:52px;border-radius:50%;border:2px solid rgba(70,60,120,.55);display:flex;align-items:center;justify-content:center;transform:rotate(-18deg);pointer-events:none}
.fnstamp .pm span{font:800 9px/1 system-ui,sans-serif;color:rgba(70,60,120,.7);letter-spacing:.03em}
.fnstamp .pm::before,.fnstamp .pm::after{content:"";position:absolute;left:-26px;width:30px;border-top:2px solid rgba(70,60,120,.4)}.fnstamp .pm::before{top:18px}.fnstamp .pm::after{top:28px}
.fnpage .fnsec{background:#fff7b8;border:0;border-radius:3px;box-shadow:0 6px 14px rgba(80,60,30,.18);transform:rotate(-.5deg)}.fnpage .fnsec::before{display:none}
.fnpage .fnsec.rv{background:#d9f0e0;transform:rotate(.5deg)}.fnpage .fnsec h3{font-size:19px;color:#4a3b2a}
.fnpage .fnunph{border:5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.25);border-radius:2px;transform:rotate(-3deg)}
.fnpage .fnfil{background:rgba(255,255,255,.55);border-radius:12px;padding:8px}
.fnpage .fnnew{border-radius:14px!important}
/* the paper stays cream in dark mode, so everything on it keeps the light colors too */
.fnpage{color-scheme:light;--bg:#f5f4ee;--surface:#fff;--surface2:#e3e9d6;--ink:#1d2823;--muted:#5c6a62;--line:#d3d9c4;--accent:#1f6b58;--accent-ink:#fff;--ph:#d9ddd4;--t1:#3d7a4f;--t2:#a26d14;--t3:#a5462e;--flag:#fbf1e2;--found:#e6f0e8;--shadow:0 1px 2px rgba(0,0,0,.08),0 2px 8px rgba(0,0,0,.05);--glass:rgba(255,255,255,.74);--glass2:rgba(255,255,255,.55);--glassline:rgba(255,255,255,.95);--edge:rgba(40,110,140,.16);--gloss:linear-gradient(180deg,rgba(255,255,255,.55) 0%,rgba(255,255,255,.12) 48%,rgba(255,255,255,0) 52%);--lift:0 1px 0 rgba(255,255,255,.9) inset,0 4px 14px rgba(20,80,110,.10),0 1px 3px rgba(20,60,80,.08)}
html.dark .fnpage,[data-theme="dark"] .fnpage{filter:brightness(.9)}


/* nature palette (Roman, Dec 29) */
.fnpage{--paper:#fbf8ee;background:radial-gradient(rgba(70,90,40,.09) 1px,transparent 1.4px) 0 0/14px 14px,linear-gradient(170deg,#e3e8cf,#d3dcb8 60%,#cfd6b0);color:#28301f;padding:12px 26px 18px}
.fnpage .cap,.fnpage .empty{color:#5d6a4a}
.fnday span{background:repeating-linear-gradient(45deg,#7f9a5a 0 8px,#8aa564 8px 16px);color:#f8f4e3;text-shadow:0 1px 0 rgba(0,0,0,.25)}
.fnpage .fncard{background-image:repeating-linear-gradient(transparent 0 25px,rgba(110,140,80,.16) 25px 26px);box-shadow:0 2px 0 rgba(0,0,0,.03),0 6px 14px rgba(50,60,30,.18)}
.tape.t0{background:repeating-linear-gradient(90deg,#b9cf95 0 6px,#cfdcb2 6px 12px)}.tape.t1{background:repeating-linear-gradient(90deg,#d9b98a 0 6px,#e8d2ad 6px 12px)}.tape.t2{background:radial-gradient(#f3efe0 2px,transparent 2.5px) 0 0/10px 10px,#9fb7a2}
.fncard.pop .tape{background:repeating-linear-gradient(90deg,#6f8f4e 0 6px,#5c7c3e 6px 12px)}
.fnstk.fam{background:#f4ead0}.fnstk.hab{background:#dfe9cf}.fnstk.bh{background:#efe0cf}.fnstk.pop{background:#5c7c3e}
.fnpage .fnhd{color:#6a7353}.fnpage .fnsrc{background:rgba(90,110,60,.14);color:#4f5a3c}.fnpage .fntx{color:#28301f}.fnpage .fnspc{color:#3e5a2a}
.fnpage .fnsec{background:#efe4c2}.fnpage .fnsec.rv{background:#d8e4c6}.fnpage .fnsec h3{color:#3e4a2c}
.fnpage .fnpick{border-color:rgba(92,124,62,.45);background:rgba(92,124,62,.1)}
.fnpage .fnfil{background:rgba(251,248,238,.6)}
.fnpage .fnchips .pill[aria-pressed="true"]{background:#5c7c3e!important;color:#fff!important;border-color:#5c7c3e!important}
.fnpage .fnnew{background:linear-gradient(#7f9a5a,#5c7c3e)!important;border-color:#4f6b33!important;color:#fff!important}
.fnstamp .pm{border-color:rgba(70,80,50,.55)}.fnstamp .pm span{color:rgba(70,80,50,.75)}.fnstamp .pm::before,.fnstamp .pm::after{border-color:rgba(70,80,50,.4)}
.fndeco{position:absolute;pointer-events:none;z-index:2;filter:drop-shadow(1.5px 0 0 #fff) drop-shadow(-1.5px 0 0 #fff) drop-shadow(0 1.5px 0 #fff) drop-shadow(0 -1.5px 0 #fff) drop-shadow(0 2px 2px rgba(40,50,20,.3))}
.fndeco svg{width:100%;height:100%;display:block;overflow:visible}

`;document.head.appendChild(st)})();
window.NGF={projects,editNote,editMap,render,editor,settle,viewPins,rerender,toast};
})();

(function(){const st=document.createElement("style");st.textContent=`.fnth.fnfix{cursor:default;outline:2px solid rgba(59,111,182,.55);outline-offset:-2px}.fnrollcap{display:block;margin-top:4px;font-size:12px;opacity:.7}`;document.head.appendChild(st)})();
