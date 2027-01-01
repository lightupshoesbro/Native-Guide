/* Field Journal, web edition: everything that the claude.ai page got from Claude's runtime, done on the phone instead.
   - photos: kept in this phone's Cache Storage and served by sw.js at ./_blob/<id>
   - weather: Open-Meteo (free, no key)
   - species assistant: answers from the app's own data, offline
   - Field Map: its own screen (map/ in an iframe, same origin, real GPS)
   - backup: export / import everything in one file */
(function(){
"use strict";
/* the app keeps its data inside its own closure; it hands these over in window.__FJ */
for(const k of ["D","AREA","AREA_LL","areaRecs","hLinks","isFound"])if(!(k in window))Object.defineProperty(window,k,{get(){return window.__FJ?window.__FJ[k]:undefined},configurable:true});
/* ---------- a tiny stand-in for claude.use(): only photo storage; everything else reports "not here" so the app uses its local paths */
const PHOTOS="fj-photos";
const assets={async upload(blob){const id=Date.now().toString(36)+Math.random().toString(36).slice(2,8);const c=await caches.open(PHOTOS);
    await c.put(new Request(new URL("_blob/"+id,location.href).href),new Response(blob,{headers:{"Content-Type":blob.type||"image/jpeg"}}));return {id,url:"_blob/"+id,sizeBytes:blob.size,contentType:blob.type}},
  async list(){const c=await caches.open(PHOTOS);const ks=await c.keys();return {assets:ks.map(r=>({id:r.url.split("/_blob/")[1]})),usage:{}}},
  async delete(id){const c=await caches.open(PHOTOS);await c.delete(new URL("_blob/"+id,location.href).href)}};
window.claude={use(name){return Promise.resolve(name==="assets"&&"caches" in window?assets:null)}};
/* ---------- weather from Open-Meteo, in the same shape the app's AccuWeather code made */
const LL={sep:[34.175,-118.49],aliso:[34.285,-118.548],wil:[34.1345,-118.3975],urb:[34.236,-118.532],pierce:[34.1838,-118.5797],van:[34.1795,-118.4235],csun:[34.24,-118.529]};
function wmoCat(c,t,w,day){let k=c===0||c===1?"clear":c===2?"partly":c===3?"cloudy":c===45||c===48?"fog":c>=51&&c<=57?"drizzle":(c>=61&&c<=67)||(c>=80&&c<=82)?"rain":c>=95?"storm":(c>=71&&c<=77)||c===85||c===86?"snow":"cloudy";
  if(t>=95&&(k==="clear"||k==="partly"))k="heat";if(w>=25&&(k==="clear"||k==="partly"||k==="cloudy"))k="wind";return k}
const PH={0:"Clear",1:"Mostly clear",2:"Partly cloudy",3:"Cloudy",45:"Fog",48:"Freezing fog",51:"Light drizzle",53:"Drizzle",55:"Heavy drizzle",61:"Light rain",63:"Rain",65:"Heavy rain",80:"Showers",81:"Showers",82:"Heavy showers",95:"Thunderstorms",96:"Thunderstorms",99:"Thunderstorms"};
window.omWeather=async function(a){const ll=(window.AREA_LL||{})[a]||LL[a]||LL.urb;
  const u=`https://api.open-meteo.com/v1/forecast?latitude=${ll[0]}&longitude=${ll[1]}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=1&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FLos_Angeles`;
  const r=await fetch(u);if(!r.ok)throw new Error("wx "+r.status);const j=await r.json();const c=j.current||{},d=j.daily||{};
  const t=Math.round(c.temperature_2m),w=Math.round(c.wind_speed_10m||0);
  const nw={at:Date.now(),a,src:(window.AREA&&AREA[a]&&AREA[a].short)||"",phrase:PH[c.weather_code]||"",code:c.weather_code,t,h:c.relative_humidity_2m,w,day:c.is_day?1:0,feel:Math.round(c.apparent_temperature),live:1,
    hi:d.temperature_2m_max?Math.round(d.temperature_2m_max[0]):null,lo:d.temperature_2m_min?Math.round(d.temperature_2m_min[0]):null,rain:d.precipitation_probability_max?d.precipitation_probability_max[0]:null};
  nw.c=wmoCat(c.weather_code,t,w,nw.day);return nw};
/* ---------- the species assistant ---------- */
const MONL=["January","February","March","April","May","June","July","August","September","October","November","December"];
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();
const L=(id)=>{const s=D.sp[id];return s?`[[${id}|${(s.n||s.s).replace(/[\[\]|]/g,"")}]]`:""};
const nm=id=>{const s=D.sp[id];return s?(s.n||s.s):""};
const kindW=s=>s.k==="a"?"bug":s.k==="p"?"plant":s.lich?"lichen":s.slime?"slime mold":"fungus";
function recs(id){try{return areaRecs(id)}catch(e){return []}}
function monthsOf(id){let m=0,pk=-1,best=0,dn="";for(const r of recs(id)){m|=r.m||0;if((r.n||0)>best){best=r.n||0;pk=r.pk;dn=r.dn||""}}return {m,pk,dn}}
function monRange(mask){if(!mask)return "";if(mask===4095)return "all year";const on=[...Array(12)].map((_,i)=>!!(mask>>i&1));let start=on.findIndex((v,i)=>v&&!on[(i+11)%12]);if(start<0)start=0;const runs=[];
  for(let k=0;k<12;k++){const i=(start+k)%12;if(on[i]&&!on[(i+11)%12]){let e=i;while(on[(e+1)%12]&&(e+1)%12!==i)e=(e+1)%12;runs.push(i===e?MONL[i]:MONL[i]+" to "+MONL[e])}}return runs.join(" and ")}
let _estUsed=null;function links(id){let r=[];try{r=hLinks(id)}catch(e){}if(!r.length&&window.__ilEst){try{const E=window.__ilEst(id);if(E.rows.length){_estUsed=E.basis;r=E.rows}}catch(e){}}return r}
function imp(id){try{return window.__ilImp?window.__ilImp(id):null}catch(e){return null}}
const REL={host:"feeds on",gall:"makes galls on",feed:"feeds on",nectar:"visits the flowers of",seed:"eats the seeds of",hunt:"hunts on",near:"is often found near",myco:"partners with the roots of",decay:"breaks down dead wood of",parasite:"is a parasite of",litter:"grows in the leaf litter under",bark:"grows on the bark of",eats:"is eaten by",breeds:"is a breeding spot for",spreads:"is spread by",grazes:"is grazed by",hunts:"hides",wood:"shelters wood-boring"};
function relList(id,kinds,lim){const s=D.sp[id];const out=links(id).filter(r=>!kinds||kinds.includes(D.sp[r.id]&&D.sp[r.id].k)).slice(0,lim||8);return out}
function sentences(id){const s=D.sp[id];return [s.tip,s.w,s.fd,s.ab,s.iv,s.x].filter(Boolean).join(" ").split(/(?<=[.!?])\s+/).filter(x=>x.length>12)}
function grab(id,words){const S=sentences(id);const w=words.map(norm);return S.filter(x=>{const n=norm(x);return w.some(k=>n.includes(k))})}
function mentioned(q,self){// another species named in the question
  const n=" "+norm(q)+" ";let best=null,bl=0;for(const s of Object.values(D.sp)){if(s.id===self)continue;for(const v of [s.n,s.s]){const t=norm(v);if(t.length<5||t.length<=bl)continue;if(n.includes(" "+t+" ")){best=s.id;bl=t.length}}}return best}
function relatives(id,lim){const s=D.sp[id];const g=[],f=[];for(const o of Object.values(D.sp)){if(o.id===id||o.k!==s.k)continue;if(o.g&&o.g===s.g)g.push(o.id);else if(o.f&&o.f===s.f)f.push(o.id)}
  const cnt=x=>recs(x).reduce((a,r)=>a+(r.n||0),0);g.sort((a,b)=>cnt(b)-cnt(a));f.sort((a,b)=>cnt(b)-cnt(a));return g.concat(f).slice(0,lim||6)}
function areasTxt(id){const R=recs(id).filter(r=>!r.inv);if(!R.length)return "";return R.sort((a,b)=>(b.n||0)-(a.n||0)).map(r=>`**${r.a.short}**${r.n?` (${r.n} record${r.n>1?"s":""}${r.unc?", unconfirmed":""})`:r.unc?" (unconfirmed)":""}`).join(", ")}
const PREL={host:"Feed on it",feed:"Feed on it",gall:"Make galls on it",nectar:"Visit its flowers",seed:"Eat its seeds",hunt:"Hunt on it",near:"Often found near it",myco:"Partner with its roots",decay:"Break down its dead wood",parasite:"Parasites of it",litter:"Grow in its leaf litter",bark:"Grow on its bark",eats:"Eaten by",breeds:"Breed in it",spreads:"Spread it"};
const TIER={1:"common",2:"uncommon",3:"rare"};
const INTENTS=[
 ["eat",/\b(eat|eats|food|feed|feeds|diet|hunt|hunts|prey|nectar|consume|graze)\b/],
 ["hosts",/\b(host|plants? (does|do|it)|grow on|grows on|partner|mycorrh|uses|on what|lives on|found on|which plants|what plants|tree|shrub)\b/],
 ["bugs",/\b(bugs?|insects?|visit|visits|pollinat|caterpillar|what lives|eaten by)\b/],
 ["when",/\b(when|season|month|months|time of year|bloom|blooms|flower|flowers|active|peak|fruit|fruiting|night|nocturnal|day)\b/],
 ["where",/\b(where|find|look|spot|habitat|area|areas|places?|near me|nearby)\b/],
 ["alike",/\b(look ?alike|similar|tell (it )?apart|difference|differ|confus|mistake|compare|vs|versus|related|relatives?|same genus)\b/],
 ["sex",/\b(male|female|sex|sexes)\b/],
 ["impact",/\b(affect|affects|affected|impact|impacts|threat|threats|threaten|threatens|displace|displaces|crowd|crowds|outcompete|out compete|compete|competes|damage|damages|harm to|hurt|hurts)\b/],
 ["native",/\b(native|invasive|introduced|non native|alien|weed)\b/],
 ["rare",/\b(rare|common|rarity|tier|how many|records?)\b/],
 ["found",/\b(have i|did i|found|my notes|i saw|i found|logged)\b/],
 ["danger",/\b(bite|bites|sting|stings|venom|venomous|poison|poisonous|toxic|danger|dangerous|safe|edible|eat it|touch|harm|itch|rash)\b/],
 ["protect",/\b(protect|protected|endangered|threatened|status|conservation)\b/],
 ["name",/\b(name|scientific|latin|family|order|genus|class|taxonom|classif)\b/],
 ["about",/\b(what is|tell me|about|describe|info|overview|summary|facts?)\b/]];
function answer(id,q){_estUsed=null;const _r=answer0(id,q);return _estUsed&&!/^I can/.test(_r)?_r+"\n\nNote: no interaction records for this species yet, so these links are an estimate based on "+_estUsed+".":_r}
function answer0(id,q){const s=D.sp[id];if(!s)return "I can't find that species in the app.";const n=" "+norm(q)+" ";const out=[];const who=s.n||s.s;
  const hit=INTENTS.filter(([k,re])=>re.test(n)).map(x=>x[0]);const other=mentioned(q,id);
  const add=t=>{if(t)out.push(t)};
  if(other&&(hit.includes("alike")||!hit.length)){const o=D.sp[other];
    add(`Comparing ${who} with ${L(other)}:`);
    add(`- ${who}: ${s.l||""} · ${s.o||""} › ${s.f||""} › *${s.s}*`);add(`- ${o.n||o.s}: ${o.l||""} · ${o.o||""} › ${o.f||""} › *${o.s}*`);
    add(s.g===o.g?`- Same genus, so they can look very alike. Check the details on each card and compare photos.`:s.f===o.f?`- Same family, different genus.`:`- Not closely related.`);
    const a=monthsOf(id),b=monthsOf(other);if(a.m&&b.m)add(`- Active here: ${who} ${monRange(a.m)}; ${o.n||o.s} ${monRange(b.m)}.`);
    const ta=areasTxt(id),tb=areasTxt(other);if(ta||tb)add(`- Recorded: ${who} in ${ta||"none of your areas"}; ${o.n||o.s} in ${tb||"none of your areas"}.`);
    return out.join("\n")}
  const want=hit.length?hit:["about"];const done=new Set();
  for(const k of want){if(done.has(k)||out.length>=3&&done.size>=2)continue;done.add(k);
    if(k==="eat"){if(s.k==="a"){const r=relList(id,["p","f"],8);if(s.fd)add(s.fd);if(r.length)add(`In this app it ${[...new Set(r.map(x=>REL[x.rel]||"uses"))].slice(0,2).join(" / ")}: ${r.map(x=>L(x.id)).join(", ")}.`);if(!s.fd&&!r.length)add(`The app has no diet notes for ${who}.`)}
      else if(s.k==="p"){const r=relList(id,["a"],10);add(r.length?`Bugs in your areas that use ${who}: ${r.map(x=>L(x.id)).join(", ")}.`:`The app has no bugs linked to ${who} yet.`)}
      else{const g=grab(id,["feed","decay","wood","root","parasit","grow"]);add(g[0]||s.fd||`The app has no feeding notes for ${who}.`);const r=relList(id,["p"],6);if(r.length)add(`Linked plants: ${r.map(x=>L(x.id)).join(", ")}.`)}}
    else if(k==="hosts"){const r=relList(id,s.k==="p"?["a","f"]:["p"],10);if(!r.length)add(`The app has no plant links for ${who}.`);else{const by={};for(const x of r)(by[x.rel]=by[x.rel]||[]).push(L(x.id));
      add(s.k==="p"?`Linked to ${who}:`:`Plants to check for ${who}:`);for(const [rel,ls] of Object.entries(by)){const v=REL[rel]||rel;add(s.k==="p"?`• ${PREL[rel]||"Linked"}: ${ls.join(", ")}.`:`• It ${v} ${ls.join(", ")}.`)}}}
    else if(k==="bugs"){const r=relList(id,["a"],10);add(r.length?`Bugs linked to ${who}: ${r.map(x=>L(x.id)).join(", ")}.`:`The app has no bugs linked to ${who} yet.`)}
    else if(k==="when"){const m=monthsOf(id);if(!m.m){add(`There aren't enough dated records to say when ${who} shows up here.`);continue}
      add(`${s.k==="p"?"Recorded":s.k==="f"?"Fruiting records":"Active"} in your areas: **${monRange(m.m)}**${m.pk>=0?`, most records in **${MONL[m.pk]}**`:""}.`);
      if(m.dn==="n")add("Mostly recorded at night: try a flashlight or a porch light.");else if(m.dn==="b")add("Recorded both day and night.");
      const now=new Date().getMonth();add(m.m>>now&1?`It's in season now (${MONL[now]}).`:`${MONL[now]} is outside its usual months here.`)}
    else if(k==="where"){if(s.w)add(s.w);const t=areasTxt(id);add(t?`Recorded in ${t}.`:`Not recorded in your seven areas yet.`);if(s.tip&&s.tip!==s.w)add(s.tip);add("Open the Map for today's odds near you.")}
    else if(k==="alike"){const r=relatives(id,6);add(r.length?`Similar species in the app (same ${D.sp[r[0]].g===s.g?"genus":"family"} first): ${r.map(L).join(", ")}.`:`No close relatives of ${who} in the app's lists.`);const g=grab(id,["similar","distinguish","differ","told apart","unlike","resembl","mimic","confus"]);if(g[0])add(g[0])}
    else if(k==="sex"){const g=grab(id,["male","female"]);add(g.length?g.slice(0,2).join(" "):`The app doesn't have notes on telling males from females in ${who}. Check its iNaturalist page or a field guide.`)}
    else if(k==="native"){const inv=recs(id).some(r=>r.inv);add(s.i||inv?`${who} is **introduced** (not native) here.${s.iv?" "+s.iv:""}`:`${who} is treated as **native** in this app.`);if((s.i||inv)&&!want.includes("impact")){const I=imp(id);if(I&&I.text)add(I.text)}}
    else if(k==="impact"){const I=imp(id);if(!I){add(`The app has no impact notes for ${who}.`);continue}
      if(I.text)add(I.text+(I.src&&I.src.length?` (Source: ${I.src.map(([l,u])=>`[${l}](${u})`).join(", ")})`:""));
      if(I.aff.length){const by={};for(const x of I.aff.slice(0,14))(by[x.how]=by[x.how]||[]).push(L(x.id));add("Native species from your list it affects:\n"+Object.entries(by).map(([h,ls])=>`• ${h}: ${ls.join(", ")}.`).join("\n"))}
      if(I.threats.length){const by={};for(const x of I.threats.slice(0,12))(by[x.how]=by[x.how]||[]).push(L(x.id));add(`Invasive species that affect ${who}:\n`+Object.entries(by).map(([h,ls])=>`• ${h}: ${ls.join(", ")}.`).join("\n"))}
      if(!I.text&&!I.aff.length&&!I.threats.length)add(s.i?`The app has no impact notes for ${who} yet.`:`No invasive species in the app are recorded affecting ${who}.`)}
    else if(k==="rare"){const R=recs(id);if(!R.length){add(`${who} isn't recorded in your areas.`);continue}add(R.map(r=>`**${r.a.short}**: ${r.inv?"invasive watch":r.unc?"unconfirmed":(TIER[r.t]||"recorded")}${r.n?`, ${r.n} records`:""}`).join("; ")+".")}
    else if(k==="found"){let a=[];try{a=D.areas.filter(x=>isFound(id,x.key)).map(x=>x.short)}catch(e){}add(a.length?`You've marked ${who} found in ${a.join(", ")}.`:`You haven't marked ${who} found yet.`)}
    else if(k==="danger"){const g=grab(id,["bite","sting","venom","toxic","poison","edible","irritat","rash","harmless","painful","danger","itch"]);
      if(s.k==="f")add("Never eat a wild mushroom based on an app: many look-alikes are deadly. Looking and photographing is safe.");
      add(g.length?g.slice(0,2).join(" "):s.k==="a"?`The app has no notes on ${who} biting or stinging. Handle gently, or not at all if unsure.`:`The app has no toxicity notes for ${who}. Don't eat wild plants you can't identify for certain.`)}
    else if(k==="protect"){add(s.p?s.p:`The app has no protection status listed for ${who}.`)}
    else if(k==="name"){add(`**${who}** is *${s.s}*: ${[s.cl,s.o,s.f,s.g].filter(Boolean).join(" › ")}${s.l?` (${s.l})`:""}.`)}
    else if(k==="about"){add(`**${who}** (*${s.s}*): ${s.l||kindW(s)}.`);if(s.ab)add(s.ab.split(/(?<=[.!?])\s+/).slice(0,3).join(" "));if(s.tip)add(s.tip)}}
  if(!out.length){const words=norm(q).split(" ").filter(w=>w.length>3);const g=grab(id,words);add(g.length?g.slice(0,2).join(" "):`I couldn't find that in the app's notes for ${who}. Try one of the suggested questions, or open its iNaturalist page.`)}
  return out.join("\n\n")}
window.fjAnswer=answer;
window.fjSugg=function(id){const s=D.sp[id];if(!s)return [];
  const I=imp(id);const ia=I&&(I.text||I.aff.length)?["What does it affect?"]:I&&I.threats.length?["Which invasives affect it?"]:[];
  if(s.k==="a")return [...ia,"What does it eat?","Which plants should I check?","When is it active here?","Where should I look?","Look-alikes in the app?","Does it bite or sting?","Is it native?","How rare is it here?"];
  if(s.k==="p")return [...ia,"What bugs use it?","When does it bloom here?","Where does it grow here?","Look-alikes in the app?","Is it native?","Is it toxic?","How rare is it here?"];
  return [...ia,"What does it grow on?","Which bugs use it?","When does it come up here?","Where should I look?","Look-alikes in the app?","Is it safe to touch or eat?"]};
/* ---------- typing doesn't zoom the page (iPhones zoom in on text boxes under 16px), and the open map has no pull-to-refresh ---------- */
{const st=document.createElement("style");st.textContent="@media (pointer:coarse){input:not([type=range]):not([type=checkbox]):not([type=radio]),textarea,select{font-size:16px!important}}html:has(body.mapon),body.mapon{overscroll-behavior:none}";document.head.appendChild(st);
  if(/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)){const v=document.querySelector("meta[name=viewport]");if(v&&!/maximum-scale/.test(v.content))v.content+=",maximum-scale=1"}}
/* a find was in progress when the page reloaded: go straight back to the map, which reopens it */
function findBack(){try{const d=JSON.parse(localStorage.getItem("ng-fdraft")||"null");return !!d&&Date.now()-(d.u||0)<30*60e3&&(d.n||0)<4}catch(e){return false}}
/* ---------- Field Map as its own screen ---------- */
function mapScreen(bg){let ov=document.getElementById("mapOv");if(!ov){ov=document.createElement("div");ov.id="mapOv";
    ov.innerHTML=`<div class="mapbar"><button class="iconbtn" id="mapBack" aria-label="Back to the journal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 5l-7 7 7 7"/></svg></button><b>Field Map</b><button type="button" class="ngmpill" data-ngm aria-label="App mode"></button></div><iframe id="mapFr" title="Field Map" src="map/index.html" allow="geolocation; camera; microphone; web-share"></iframe>`;
    document.body.appendChild(ov);document.getElementById("mapBack").onclick=mapClose;if(window.NGM)NGM.paint()}
  if(bg===true)return;ov.classList.add("on");document.body.classList.add("mapon");fjAlertHide();chipUpd()}
function mapClose(){const ov=document.getElementById("mapOv");if(!ov)return;fjDrainMap();ov.classList.remove("on");document.body.classList.remove("mapon");try{history.replaceState(null,"",location.pathname)}catch(e){}chipUpd();try{const e=document.getElementById("pxPj");if(e)NGF.projects(e)}catch(e){}}
/* the map keeps running in the background once it has had a GPS fix, so its alerts can show on any screen */
setTimeout(()=>{try{if(localStorage.getItem("fm_gps")==="1"&&!document.getElementById("mapOv")&&!(window.NGM&&NGM.mode==="rec"))mapScreen(true)}catch(e){}},4000);
/* ---------- walk step chip on the map screen ---------- */
let chipRw=null,chipRwT=0;
function chipEl(){let c=document.getElementById("walkChip");if(!c){c=document.createElement("button");c.id="walkChip";c.className="walkchip";c.setAttribute("aria-label","Back to your walk");
    c.onclick=()=>{mapClose();try{window.__FJ.openWalk()}catch(e){}};document.body.appendChild(c)}return c}
function chipUpd(){let w=null;try{w=window.__FJ&&window.__FJ.walkNow()}catch(e){}const on=!!w&&document.body.classList.contains("mapon");const c=document.getElementById("walkChip");
  if(!on){if(c)c.classList.remove("show");return}const el=chipEl();el.classList.add("show");el.classList.toggle("paused",!!w.paused);
  if(chipRw&&Date.now()<chipRwT){el.classList.add("rw");el.innerHTML=`<span class="wci">${chipRw.ic}</span><small>${chipRw.t}</small>`}
  else{chipRw=null;el.classList.remove("rw");const n=w.n;const sg=n+"|"+!!w.paused;if(el.dataset.sg===sg&&el.querySelector(".wcn"))return;el.dataset.sg=sg;el.innerHTML=`<span class="wcn">${n>=10000?(n/1000).toFixed(1)+"k":n.toLocaleString()}</span><small>${w.paused?"paused":"steps"}</small>`}}
window.addEventListener("fjwalk",e=>{chipRw=e.detail;chipRwT=Date.now()+15000;chipUpd()});
setInterval(chipUpd,1000);
/* ---------- map alerts on every other screen ---------- */
let faT=null,faGo=null,faX=null;
window.fjMapHidden=()=>!document.body.classList.contains("mapon");
window.fjAlert=function(html,hunt,go,dismiss){let el=document.getElementById("fjAlert");if(!el){el=document.createElement("div");el.id="fjAlert";el.className="fjalert";document.body.appendChild(el);
    el.onclick=e=>{if(e.target.closest(".ax")){fjAlertHide();if(faX)faX();return}fjAlertHide();mapScreen();if(faGo)setTimeout(faGo,350)}}
  faGo=go;faX=dismiss;el.classList.toggle("hunt",!!hunt);el.innerHTML=html;el.classList.add("show");
  const tm=el.querySelector(".atime");if(tm){tm.style.transition="none";tm.style.transform="scaleX(1)";requestAnimationFrame(()=>requestAnimationFrame(()=>{tm.style.transition="transform 10s linear";tm.style.transform="scaleX(0)"}))}
  clearTimeout(faT);faT=setTimeout(fjAlertHide,10000)};
function fjAlertHide(){clearTimeout(faT);const el=document.getElementById("fjAlert");if(el)el.classList.remove("show")}
window.fjAlertHide=fjAlertHide;
window.fjMap=mapScreen;
/* ---------- backup ---------- */
async function exportAll(){const data={app:"field-journal",v:1,at:new Date().toISOString(),ls:{},photos:{}};
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^(fj|fm_)/.test(k))data.ls[k]=localStorage.getItem(k)}
  try{const c=await caches.open(PHOTOS);for(const r of await c.keys()){const b=await (await c.match(r)).blob();data.photos[r.url.split("/_blob/")[1]]=await new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result);f.readAsDataURL(b)})}}catch(e){}
  // the map's camera photos live in their own cache (fm-photos), keyed by their full address
  data.mphotos={};try{const c=await caches.open("fm-photos");for(const r of await c.keys()){const b=await (await c.match(r)).blob();data.mphotos[r.url]=await new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result);f.readAsDataURL(b)})}}catch(e){}
  const name=`field-journal-backup-${new Date().toLocaleDateString("en-CA")}.json`;const blob=new Blob([JSON.stringify(data)],{type:"application/json"});let via="download";
  /* the share sheet lets you "Save to Files" (iCloud Drive) straight from the phone; falls back to a download */
  let file=null;try{file=new File([blob],name,{type:"application/json"})}catch(e){}
  if(file&&navigator.canShare&&navigator.share&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:"Field Journal backup"});via="share"}catch(e){if(e&&e.name==="AbortError")throw e;via="download"}}
  if(via==="download"){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
  bkMark();return {n:Object.keys(data.ls).length,p:Object.keys(data.photos).length+Object.keys(data.mphotos).length,via,mb:(blob.size/1048576).toFixed(1)}}
/* backup bookkeeping: when you last saved a copy, and how much you've logged since */
const BKK="ng-bk";/* not fj-: it shouldn't travel inside the backup itself */
function bkActivity(){let n=0;try{n+=(JSON.parse(localStorage.getItem("fj-meta")||"{}").ev||[]).length}catch(e){}try{n+=JSON.parse(localStorage.getItem("fm_log")||"[]").length}catch(e){}try{for(const v of Object.values(JSON.parse(localStorage.getItem("fj-state")||"{}")))n+=(v&&v.notes?v.notes.length:0)}catch(e){}return n}
function bkInfo(){let b={};try{b=JSON.parse(localStorage.getItem(BKK)||"{}")||{}}catch(e){}return b}
function bkMark(){const b=bkInfo();b.at=Date.now();b.n=bkActivity();b.snooze=0;try{localStorage.setItem(BKK,JSON.stringify(b))}catch(e){}bkBanner(false);bkStatus()}
function bkAgo(ts){if(!ts)return "never";const d=Math.floor((Date.now()-ts)/864e5);return d<1?"today":d===1?"yesterday":d+" days ago"}
function bkNeeds(){const b=bkInfo(),act=bkActivity(),since=act-(b.n||0);if(act<5)return null;if(b.snooze&&Date.now()<b.snooze)return null;
  if(!b.at)return {since:act,msg:`You've logged ${act} things and haven't saved a backup yet.`};
  const days=(Date.now()-b.at)/864e5;if((days>=7&&since>=1)||since>=30)return {since,msg:`${since} new log${since===1?"":"s"} since your last backup ${bkAgo(b.at)}.`};return null}
function bkBanner(show){let el=document.getElementById("bkBan");if(!show){if(el)el.classList.remove("on");return}const need=bkNeeds();if(!need)return;
  if(!el){el=document.createElement("div");el.id="bkBan";el.className="bkban";el.setAttribute("role","status");document.body.appendChild(el)}
  el.innerHTML=`<span class="bki">🛟</span><span class="bkt"><b>Back up your journal</b><small></small></span><button class="primary sm" id="bkNow">Back up</button><button class="bkx" id="bkLater" aria-label="Later">✕</button>`;el.querySelector("small").textContent=need.msg+" Your finds live only on this phone.";
  requestAnimationFrame(()=>el.classList.add("on"));clearTimeout(window.__bkT);window.__bkT=setTimeout(()=>bkBanner(false),15000);
  el.querySelector("#bkNow").onclick=async()=>{const b=el.querySelector("#bkNow");b.textContent="Preparing…";b.disabled=true;try{await exportAll()}catch(e){b.textContent="Back up";b.disabled=false}};
  el.querySelector("#bkLater").onclick=()=>{const b=bkInfo();b.snooze=Date.now()+3*864e5;try{localStorage.setItem(BKK,JSON.stringify(b))}catch(e){}bkBanner(false)}}
function bkStatus(){const s=document.getElementById("bkStat");if(!s)return;const b=bkInfo(),since=bkActivity()-(b.n||0);const days=b.at?(Date.now()-b.at)/864e5:99;const lvl=!b.at?"bad":days>14||since>=30?"bad":days>7||since>=10?"warn":"good";
  s.className="bkstat "+lvl;s.innerHTML=`<i></i><span><b>Last backup: ${bkAgo(b.at)}</b><small>${b.at?`${Math.max(0,since)} new log${since===1?"":"s"} since then`:"Save a copy to Files or iCloud Drive"}</small></span>`}
/* automatic daily snapshots of your logs and settings (not photos), kept on this phone for 7 days.
   They guard against a bad import or an accidental reset; only a backup file guards against losing the phone. */
function snapDB(){return new Promise((res,rej)=>{if(!window.indexedDB)return rej(new Error("no idb"));const r=indexedDB.open("ng-snap",1);r.onupgradeneeded=()=>r.result.createObjectStore("s",{keyPath:"day"});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function snapTake(){try{const day=new Date().toLocaleDateString("en-CA");const db=await snapDB();const ls={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^(fj|fm_)/.test(k))ls[k]=localStorage.getItem(k)}
  if(!ls["fj-state"]&&!ls["fj-meta"])return;await new Promise((res,rej)=>{const t=db.transaction("s","readwrite");const st=t.objectStore("s");st.put({day,at:Date.now(),ls,n:bkActivity()});
    const all=st.getAllKeys();all.onsuccess=()=>{const ks=all.result.sort();for(const k of ks.slice(0,Math.max(0,ks.length-7)))st.delete(k)};t.oncomplete=res;t.onerror=()=>rej(t.error)})}catch(e){}}
async function snapList(){try{const db=await snapDB();return await new Promise(res=>{const r=db.transaction("s").objectStore("s").getAll();r.onsuccess=()=>res((r.result||[]).sort((a,b)=>b.at-a.at));r.onerror=()=>res([])})}catch(e){return []}}
async function snapRestore(day){const db=await snapDB();const x=await new Promise((res,rej)=>{const r=db.transaction("s").objectStore("s").get(day);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});if(!x)throw new Error("missing");
  for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(/^(fj|fm_)/.test(k)&&!(k in x.ls))localStorage.removeItem(k)}for(const [k,v] of Object.entries(x.ls))localStorage.setItem(k,v);return x}

/* keep this device's data: ask the browser not to clear it, and greet an empty device with an import offer */
function fjKeep(){try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(p=>{if(!p)navigator.storage.persist().catch(()=>{})})}catch(e){}
  let found=0;try{for(const v of Object.values(JSON.parse(localStorage.getItem("fj-state")||"{}")))if(v&&v.f&&Object.keys(v.f).length)found++}catch(e){}const empty=!found&&bkActivity()===0;
  const seen=localStorage.getItem("ng-fresh");if(!empty){try{localStorage.setItem("ng-fresh","1")}catch(e){}return}
  setTimeout(()=>{if(document.getElementById("fjNew"))return;const el=document.createElement("div");el.id="fjNew";el.className="bkban on";el.setAttribute("role","status");
    el.innerHTML=`<span class="bki">📲</span><span class="bkt"><b>${seen?"This browser's journal is empty":"New device?"}</b><small>${seen?"Your logs were here before, so this browser may have cleared its site data.":"Your journal saves on each device separately."} Bring your progress over with a backup file from your phone.</small></span><label class="primary sm bkim" style="cursor:pointer">Import<input type="file" accept="application/json,.json" hidden></label><button class="bkx" aria-label="Close">✕</button>`;
    document.body.appendChild(el);el.querySelector(".bkx").onclick=()=>el.remove();
    el.querySelector("input").onchange=async e=>{const f=e.target.files[0];if(!f)return;const sm=el.querySelector("small");sm.textContent="Importing…";try{const n=await importAll(f);sm.textContent=`Imported ${n} sections. Reloading…`;setTimeout(()=>location.reload(),900)}catch(err){sm.textContent="That file isn't a Field Journal backup."}}},3500)}
window.__ngBackup={exportAll,bkNeeds,bkInfo,bkActivity,snapTake,snapList,bkBanner};
async function importAll(file){const data=JSON.parse(await file.text());if(!data||data.app!=="field-journal"||!data.ls)throw new Error("Not a Field Journal backup");
  for(const [k,v] of Object.entries(data.ls))if(/^(fj|fm_)/.test(k))localStorage.setItem(k,v);
  const c=await caches.open(PHOTOS);for(const [id,url] of Object.entries(data.photos||{})){const b=await (await fetch(url)).blob();await c.put(new Request(new URL("_blob/"+id,location.href).href),new Response(b,{headers:{"Content-Type":b.type}}))}
  if(data.mphotos){const m=await caches.open("fm-photos");for(const [u,url] of Object.entries(data.mphotos)){let key=u;try{const x=new URL(u);key=new URL(x.pathname.replace(/^.*\/map\//,"map/"),location.href).href}catch(e){}const b=await (await fetch(url)).blob();await m.put(new Request(key),new Response(b,{headers:{"content-type":b.type||"image/jpeg"}}))}}
  bkMark();return Object.keys(data.ls).length}
function backupUI(){const h=document.getElementById("help");if(!h||document.getElementById("bkBox"))return;const d=document.createElement("div");d.id="bkBox";d.className="bkbox";
  d.innerHTML=`<h3>Backup</h3><div id="bkStat" class="bkstat"></div><p class="cap">Everything is saved on this phone only. Back up now and then: on iPhone, pick <b>Save to Files</b> and choose iCloud Drive so the copy is safe off the phone. The file includes your photos. Import it on a new phone or after clearing Safari data.</p><div class="bkrow"><button class="primary sm" id="bkEx">Back up now</button><label class="ghost sm bkim">Import backup<input type="file" id="bkIn" accept="application/json,.json" hidden></label></div><p class="cap" id="bkMsg"></p>
   <details class="bksnap"><summary>Automatic snapshots (last 7 days)</summary><p class="cap">Each day the app keeps a copy of your logs and settings (not photos) on this phone. Use one to undo a bad import or an accidental reset.</p><div id="bkSnaps" class="cap">Loading…</div></details>`;
  const close=h.querySelector("button.primary,button:last-child");h.insertBefore(d,close&&close.parentNode===h?close:null);
  document.getElementById("bkEx").onclick=async()=>{const m=document.getElementById("bkMsg");m.textContent="Preparing…";try{const r=await exportAll();m.textContent=`${r.via==="share"?"Backup shared":"Backup downloaded"}: ${r.n} sections, ${r.p} photos, ${r.mb} MB.`;try{window.__aero&&window.__aero.burst(innerWidth/2,innerHeight/2,"Backed up",14)}catch(e){}}catch(e){m.textContent=e&&e.name==="AbortError"?"Cancelled. Nothing was saved.":"Couldn't make the backup file."}};
  bkStatus();snapList().then(L=>{const box=document.getElementById("bkSnaps");if(!box)return;if(!L.length){box.textContent="No snapshots yet. The first one is taken today.";return}
    box.innerHTML="";for(const x of L){const r=document.createElement("div");r.className="bksrow";r.innerHTML=`<span><b>${new Date(x.at).toLocaleDateString([], {weekday:"short",month:"short",day:"numeric"})}</b><small>${x.n} logs</small></span><button class="ghost sm">Restore</button>`;
      const b=r.querySelector("button");b.onclick=async()=>{if(!b.dataset.arm){b.dataset.arm=1;b.textContent="Tap again: replaces today's logs";return}b.textContent="Restoring…";try{await snapRestore(x.day);location.reload()}catch(e){b.textContent="Couldn't restore"}};box.appendChild(r)}});
  document.getElementById("bkIn").onchange=async e=>{const f=e.target.files[0];if(!f)return;const m=document.getElementById("bkMsg");m.textContent="Importing…";try{const n=await importAll(f);m.textContent=`Imported ${n} sections. Reloading…`;setTimeout(()=>location.reload(),900)}catch(err){m.textContent="That file isn't a Field Journal backup."}}}
/* ---------- online lookup: Wikipedia + iNaturalist, used when the app's own notes don't cover a question */
const STOP=new Set("what which where when does doesn have with that this they them their there about from into your look like kind much many will would could should tell know here more most some other than then also it's its".split(" "));
const SYN={eat:["eat","feed","food","diet","prey","nectar","larva","larvae","caterpillar","host","plant"],bite:["bite","sting","venom","toxic","poison","harmless","painful","danger"],toxic:["toxic","poison","edible","danger"],
  male:["male","female","sex","dimorph"],bloom:["bloom","flower","flowering"],when:["season","month","spring","summer","fall","autumn","winter","active","adult"],where:["habitat","found","range","native","distribution","grows","lives"],
  life:["life","egg","larva","pupa","nymph","instar","lifespan","live","cycle"],size:["size","length","long","wingspan","tall","height","cm","mm"],look:["color","colour","marking","pattern","distinguish","similar","resemble"]};
window.fjWeak=(t,q,id)=>{if(/The app has no|I couldn't find|has no .* notes/i.test(t||""))return true;if(!q)return false;const s=D.sp[id]||{};const nameW=new Set(norm((s.n||"")+" "+(s.s||"")).split(" "));
  const kw=norm(q).split(" ").filter(w=>w.length>3&&!STOP.has(w)&&!nameW.has(w)&&!/^(this|species|plant|bug|insect|fungus|mushroom)s?$/.test(w));if(!kw.length)return false;
  const a=" "+norm(t)+" ";return !kw.some(w=>a.includes(" "+w.slice(0,Math.max(4,w.length-2))))};
const getJ=async(u,ms)=>{const c=new AbortController();const t=setTimeout(()=>c.abort(),ms||8000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}};
async function wikiText(s){const key="fjw:"+s.s;try{const c=sessionStorage.getItem(key);if(c)return JSON.parse(c)}catch(e){}
  const title=(s.wu&&decodeURIComponent(s.wu.split("/wiki/")[1]||""))||s.s;
  const j=await getJ(`https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&format=json&origin=*&titles=${encodeURIComponent(title)}`);
  const pg=Object.values((j.query||{}).pages||{})[0]||{};if(!pg.extract)return null;
  const out={t:pg.title,x:pg.extract.slice(0,60000),u:"https://en.wikipedia.org/wiki/"+encodeURIComponent(pg.title.replace(/ /g,"_"))};try{sessionStorage.setItem(key,JSON.stringify(out))}catch(e){}return out}
async function inatTaxon(id){try{const j=await getJ(`https://api.inaturalist.org/v1/taxa/${Number(id)}`);return (j.results||[])[0]||null}catch(e){return null}}
function bestSentences(text,q,lim){const qw=norm(q).split(" ").filter(w=>w.length>3&&!STOP.has(w));let keys=new Set(qw);
  for(const [k,v] of Object.entries(SYN))if(qw.some(w=>w.startsWith(k)||v.some(x=>w.startsWith(x))))v.forEach(x=>keys.add(x));
  const secs=text.split(/\n(?===)/);const S=[];for(const sec of secs){const head=(sec.match(/^==+\s*(.+?)\s*==+/)||[])[1]||"";const body=sec.replace(/^==+.+?==+\s*/,"");
    if(/references|external links|see also|further reading|notes/i.test(head))continue;
    for(const sen of body.split(/(?<=[.!?])\s+(?=[A-Z])/))if(sen.length>30&&sen.length<420)S.push([sen.replace(/\s+/g," ").trim(),norm(head)])}
  const sc=S.map(([x,h],i)=>{const n=" "+norm(x)+" ";let v=0;for(const k of keys){if(n.includes(" "+k))v+=k.length>5?2:1;if(h.includes(k))v+=1.5}return [v-i*0.0005,x,i]}).filter(a=>a[0]>=1.5).sort((a,b)=>b[0]-a[0]).slice(0,lim||3);
  return sc.sort((a,b)=>a[2]-b[2]).map(a=>a[1])}
window.fjOnline=async function(id,q){const s=D.sp[id];if(!s)return null;if(!navigator.onLine)return "You're offline right now, so I can't check Wikipedia or iNaturalist. Try again when you have signal.";
  const [w,tx]=await Promise.all([wikiText(s).catch(()=>null),inatTaxon(id)]);const parts=[];
  if(w){const b=bestSentences(w.x,q,3);if(b.length)parts.push("**From Wikipedia:** "+b.join(" "))}
  if(!parts.length&&tx&&tx.wikipedia_summary){const t=tx.wikipedia_summary.replace(/<[^>]+>/g,"").replace(/\s+/g," ").trim();const b=bestSentences(t,q,2);if(b.length)parts.push("**From iNaturalist:** "+b.join(" "))}
  if(!parts.length)parts.push("Wikipedia and iNaturalist don't say much about that for this species.");
  const ln=[];if(w)ln.push(`[Wikipedia: ${w.t}](${w.u})`);ln.push(`[iNaturalist page](https://www.inaturalist.org/taxa/${Number(id)})`);
  if(tx&&tx.observations_count)ln.push(`${tx.observations_count.toLocaleString()} observations worldwide`);
  parts.push(ln.join(" · "));return parts.join("\n\n")};

/* ---------- trail walks: real steps from the motion sensor */
let ped={on:false,lp:9.8,g:9.8,armed:true,last:0,times:[],pend:0,walking:false};
function onMotion(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;const F=window.__FJ;const W=F&&F.WALK;if(!W)return;
  if(!W.ped){W.ped=true;try{F.renderHunt()}catch(err){}}
  const m=Math.sqrt(a.x*a.x+a.y*a.y+a.z*a.z);ped.lp=ped.lp*.75+m*.25;ped.g=ped.g*.985+m*.015;const d=ped.lp-ped.g,now=e.timeStamp||performance.now();
  if(ped.armed&&d>1.1&&now-ped.last>280){ped.armed=false;ped.last=now;ped.times.push(now);ped.times=ped.times.filter(t=>now-t<3000);
    if(ped.walking)F.step(1);else{ped.pend++;if(ped.times.length>=4){ped.walking=true;F.step(ped.pend);ped.pend=0}}}
  else if(d<.3)ped.armed=true;
  if(now-ped.last>2000){ped.walking=false;ped.pend=0}}
function startMotion(){if(ped.on)return;const go=()=>{if(ped.on)return;ped.on=true;window.addEventListener("devicemotion",onMotion)};
  if(!window.DeviceMotionEvent)return;go();try{if(typeof DeviceMotionEvent.requestPermission==="function")DeviceMotionEvent.requestPermission().catch(()=>{})}catch(e){}}
document.addEventListener("click",e=>{if(e.target&&e.target.closest&&e.target.closest("#wGo"))startMotion()},true);
/* a walk picked up after a reload: motion needs a tap on iPhones, so ask again on the next one */
window.fjMotion=()=>document.addEventListener("click",()=>startMotion(),{once:true,capture:true});

/* ---------- which habitat you're walking in, from the same OpenStreetMap tiles the Field Map uses */
const OFM="https://tiles.openfreemap.org/planet";let TPL=null;const TCACHE=new Map();
const HABN={wood:["oak","Oak woodland"],scrub:["scrub","Sage scrub and chaparral"],grass:["meadow","Grassland"],farm:["meadow","Fields"],sand:["meadow","Sandy wash"],rock:["scrub","Rock outcrop"],
  wet:["creek","Wetland"],water:["pond","Open water"],park:["yard","Park and lawns"],campus:["yard","Campus grounds"],urban:["yard","Streets and lots"],res:["yard","Neighborhood"]};
const PRI={water:12,wet:11,wood:10,scrub:9,rock:8,sand:7,grass:6,farm:5,park:4,campus:3,urban:2,res:1};
function classOf(layer,p){const c=p.class,s=p.subclass;if(layer==="water")return "water";
  if(layer==="landcover"){if(c==="wood")return "wood";if(c==="wetland")return "wet";if(c==="sand")return "sand";if(c==="rock")return "rock";if(c==="farmland")return "farm";
    if(c==="grass")return ["scrub","heath","shrubbery"].includes(s)?"scrub":["grassland","meadow","fell","tundra"].includes(s)?"grass":"park";return null}
  if(layer==="landuse"){if(["residential","neighbourhood","suburb"].includes(c))return "res";if(["commercial","retail","industrial","railway","garages","military","dam"].includes(c))return "urban";
    if(["school","university","college","hospital","kindergarten","religious"].includes(c))return "campus";if(["pitch","playground","stadium","cemetery","grass","track"].includes(c))return "park";return null}
  return null}
/* minimal Mapbox Vector Tile reader (protobuf) */
function pbf(buf){let p=0;const b=buf;const varint=()=>{let r=0,s=0,x;do{x=b[p++];r+=(x&127)*2**s;s+=7}while(x&128);return r};
  const skip=t=>{if(t===0)varint();else if(t===1)p+=8;else if(t===2){const l=varint();p+=l}else if(t===5)p+=4};
  return {get pos(){return p},set pos(v){p=v},varint,skip,len(){return b.length},bytes(){const l=varint();const s=p;p+=l;return [s,p]},
    str(){const [s,e]=this.bytes();return new TextDecoder().decode(b.subarray(s,e))},
    f32(){const v=new DataView(b.buffer,b.byteOffset+p,4).getFloat32(0,true);p+=4;return v},f64(){const v=new DataView(b.buffer,b.byteOffset+p,8).getFloat64(0,true);p+=8;return v}}}
function readTile(u8,want){const P=pbf(u8);const layers={};
  while(P.pos<P.len()){const k=P.varint(),f=k>>3,t=k&7;if(f===3&&t===2){const [s,e]=P.bytes();const L=readLayer(u8.subarray(s,e));if(want.includes(L.name))layers[L.name]=L}else P.skip(t)}return layers}
function readLayer(u8){const P=pbf(u8);const L={name:"",keys:[],vals:[],feats:[],ext:4096};
  while(P.pos<P.len()){const k=P.varint(),f=k>>3,t=k&7;
    if(f===1)L.name=P.str();else if(f===3)L.keys.push(P.str());else if(f===5)L.ext=P.varint();
    else if(f===4){const [s,e]=P.bytes();const V=pbf(u8.subarray(s,e));let v=null;while(V.pos<V.len()){const kk=V.varint(),ff=kk>>3,tt=kk&7;if(ff===1)v=V.str();else if(ff===2)v=V.f32();else if(ff===3)v=V.f64();else if(ff===4||ff===5)v=V.varint();else if(ff===6){const z=V.varint();v=(z>>>1)^-(z&1)}else if(ff===7)v=!!V.varint();else V.skip(tt)}L.vals.push(v)}
    else if(f===2){const [s,e]=P.bytes();L.feats.push([s,e])}else P.skip(t)}
  L.u8=u8;return L}
function feat(L,se){const sub=L.u8.subarray(se[0],se[1]);const P=pbf(sub);const F={tags:[],type:0,geom:[]};
  while(P.pos<P.len()){const k=P.varint(),f=k>>3,t=k&7;if((f===2||f===4)&&t===2){const [s,e]=P.bytes();const Q=pbf(sub.subarray(s,e));const arr=[];while(Q.pos<Q.len())arr.push(Q.varint());if(f===2)F.tags=arr;else F.geom=arr}else if(f===3)F.type=P.varint();else P.skip(t)}
  const props={};for(let i=0;i<F.tags.length;i+=2)props[L.keys[F.tags[i]]]=L.vals[F.tags[i+1]];
  const rings=[];let cur=null,x=0,y=0,i=0;const zz=n=>(n>>>1)^-(n&1);
  while(i<F.geom.length){const c=F.geom[i++],id=c&7,n=c>>3;if(id===1||id===2){for(let j=0;j<n;j++){x+=zz(F.geom[i++]);y+=zz(F.geom[i++]);if(id===1){cur=[];rings.push(cur)}cur.push([x,y])}}else if(id===7&&cur)cur.push(cur[0])}
  return {props,type:F.type,rings}}
function inRings(px,py,rings){let c=false;for(const r of rings)for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi))c=!c}return c}
function segD(px,py,r){let m=1e12;for(let i=1;i<r.length;i++){const [ax,ay]=r[i-1],[bx,by]=r[i];const dx=bx-ax,dy=by-ay;const L2=dx*dx+dy*dy||1;let t=((px-ax)*dx+(py-ay)*dy)/L2;t=Math.max(0,Math.min(1,t));const ex=ax+t*dx-px,ey=ay+t*dy-py;const d=ex*ex+ey*ey;if(d<m)m=d}return Math.sqrt(m)}
async function tileFor(z,x,y){const k=z+"/"+x+"/"+y;if(TCACHE.has(k))return TCACHE.get(k);
  if(!TPL){try{TPL=localStorage.getItem("fj-ofm-tpl")}catch(e){}if(!TPL){const j=await getJ(OFM);TPL=(j.tiles||[])[0];try{localStorage.setItem("fj-ofm-tpl",TPL)}catch(e){}}}
  const u=TPL.replace("{z}",z).replace("{x}",x).replace("{y}",y);let r=null;try{r=await caches.match(u)}catch(e){}
  if(!r){r=await fetch(u);if(!r.ok)throw new Error("tile "+r.status);try{const c=await caches.open("fm-tiles");c.put(u,r.clone())}catch(e){}}
  const L=readTile(new Uint8Array(await r.arrayBuffer()),["landcover","landuse","water","waterway","park"]);TCACHE.set(k,L);if(TCACHE.size>12)TCACHE.delete(TCACHE.keys().next().value);return L}
/* the map's ecology core (habitat split, burns, invasive patches), loaded on first use */
let ECOP=null;function ecoLoad(){if(window.FMECO)return Promise.resolve(window.FMECO);if(ECOP)return ECOP;
  const add=src=>new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
  ECOP=(window.FM?Promise.resolve():add("map/fm_data.js?v=4")).then(()=>window.FE?0:add("map/fm_eco.js?v=4")).then(()=>add("map/eco_core.js?v=4")).then(()=>window.FMECO||null).catch(()=>{ECOP=null;return null});return ECOP}
function baseAtTile(T,xf,yf,x,y,E){let best=null,bp=0;const P=E?E.PRI:PRI,C=E?E.classOf:classOf;
  for(const name of ["landcover","landuse","water","park"]){const L=T[name];if(!L)continue;const px=(xf-x)*L.ext,py=(yf-y)*L.ext;
    for(const se of L.feats){const f=feat(L,se);if(f.type!==3)continue;const cl=name==="park"?"park":C(name,f.props);if(!cl||(P[cl]||0)<=bp)continue;if(inRings(px,py,f.rings)){best=cl;bp=P[cl]}}}return best}
async function habitatAt(la,lo){const z=14,n=2**z;const xf=(lo+180)/360*n,yr=la*Math.PI/180,yf=(1-Math.log(Math.tan(yr)+1/Math.cos(yr))/Math.PI)/2*n;const x=Math.floor(xf),y=Math.floor(yf);
  const T=await tileFor(z,x,y);let E=null;try{E=await ecoLoad()}catch(e){}
  const best=baseAtTile(T,xf,yf,x,y,E);
  let wd=1e9,dd=1e9;const W=T.waterway;if(W){const mPer=40075016*Math.cos(yr)/n/W.ext;const px=(xf-x)*W.ext,py=(yf-y)*W.ext;for(const se of W.feats){const f=feat(W,se);if(f.type!==2||f.props.brunnel==="tunnel")continue;const d=Math.min(...f.rings.map(r=>segD(px,py,r)))*mPer;if(["drain","ditch","canal"].includes(f.props.class))dd=Math.min(dd,d);else wd=Math.min(wd,d)}}
  if(best==="water"||best==="wet")wd=0;
  if(!E){const cl=best&&HABN[best]?best:"res";let [bg,lab]=HABN[cl];const creek=wd<30;if(creek&&!["res","urban","campus"].includes(cl)){bg="creek";lab=cl==="wood"?"Creekside woodland":"Creekside"}else if(creek)lab+=" near a channel";return {cl,bg,lab}}
  const R=E.refine(best,la,lo,wd,dd);const k=R.k,H=E.HABS[k]||E.HABS.res;let bg=H[2],lab=H[0];if(R.inferred)lab+=" (from plant records)";
  // edge: a different native/non-native habitat within about 40 m
  const off=40/(40075016*Math.cos(yr)/n);let edge=null;
  for(const [ax,ay] of [[off,0],[-off,0],[0,off],[0,-off]]){const xx=xf+ax,yy=yf+ay;if(Math.floor(xx)!==x||Math.floor(yy)!==y)continue;const b2=baseAtTile(T,xx,yy,x,y,E);if(b2&&b2!==best){const r2=E.HABS[b2]?b2:null;const nk=b2==="wood"?"oak":b2==="scrub"?"css":b2==="grass"?"grassA":r2;if(nk&&E.HABS[nk]&&E.HABS[nk][3]!==H[3]){edge=E.HABS[nk][0];break}}}
  if(edge)lab+=" · edge with "+edge.toLowerCase().replace(/ \(.*\)/,"");
  const b=E.burnAt(la,lo);const st=E.burnStage(b);if(st==="smoke"||st==="fresh"){bg="burn";lab="Burned ground ("+b.name+" Fire, "+b.year+")"}else if(st==="regrow"){bg="regrow";lab=H[0]+", regrowing after the "+b.name+" Fire"}
  const iv=E.invAt(la,lo);if(iv&&!(st==="smoke"||st==="fresh")){bg="weedy";lab="Invasive patch: mostly "+E.invName(iv.top&&iv.top[0]&&iv.top[0][0],iv)}
  return {cl:k,bg,lab,edge,burn:b,inv:iv?1:0}}
window.fjHabitatAt=habitatAt;
let habQ={at:0,ll:null,busy:false};
window.fjWalkPos=function(c){const F=window.__FJ,W=F&&F.WALK;if(!W||habQ.busy)return;const now=Date.now();
  if(habQ.ll&&now-habQ.at<20000){const dy=(c[0]-habQ.ll[0])*111000,dx=(c[1]-habQ.ll[1])*92000;if(dx*dx+dy*dy<35*35)return}
  habQ.busy=true;habQ.at=now;habQ.ll=c;habitatAt(c[0],c[1]).then(h=>{const W2=F.WALK;if(!W2)return;W2.hcl=h.cl;if(W2.hab!==h.bg||W2.habL!==h.lab){W2.hab=h.bg;W2.habL=h.lab;W2.habs=W2.habs||{};W2.habs[h.lab]=(W2.habs[h.lab]||0)+1;try{F.renderHunt()}catch(e){}}}).catch(()=>{}).finally(()=>{habQ.busy=false})};

/* ---------- wiring after the app has built its page ---------- */
function wire(){if(!document.getElementById("vMap")){const b=document.createElement("button");b.id="vMap";b.className="mapfab";b.setAttribute("aria-label","Open the Field Map");b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg><span>Map</span>';b.onclick=mapScreen;document.body.appendChild(b)}
  backupUI();fjKeep();setTimeout(snapTake,8000);setTimeout(()=>bkBanner(true),5000);if(location.hash==="#map"||findBack())mapScreen();
  if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{})}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",wire);else wire();
})();

/* ---------- species-list finds remember where you were, and the Field Map learns from them */
window.fjGeoFind=function(id){if(!navigator.geolocation||id==null)return;
  const save=p=>{try{const k="fj-geo-finds";let a=[];try{a=JSON.parse(localStorage.getItem(k)||"[]")}catch(e){}
    a.push({id:String(id),la:+p.coords.latitude.toFixed(6),lo:+p.coords.longitude.toFixed(6),acc:Math.round(p.coords.accuracy||0),t:Date.now()});if(a.length>3000)a=a.slice(-3000);localStorage.setItem(k,JSON.stringify(a))}catch(e){}};
  try{navigator.geolocation.getCurrentPosition(p=>{if((p.coords.accuracy||0)<=150)save(p)},()=>{},{enableHighAccuracy:true,maximumAge:60000,timeout:15000})}catch(e){}};

/* finds logged on the Field Map: check them off here so they count for XP, badges, goals and challenges */

/* species info card on top of the map (from a map bubble or the camera's confirm page) */
window.fjCard=function(id,o){const F=window.__FJ;if(!F||!F.D.sp[id])return;F.openDetail(id,false);document.body.classList.add("fjcard");const d=document.getElementById("detail");if(d)d.scrollTop=0;
  /* opened from a photo ID on the map: a big button goes straight back to it, however many species you opened on the way */
  let bk=document.getElementById("fjPhBack");if(bk)bk.remove();if(o&&o.photo&&d){bk=document.createElement("button");bk.type="button";bk.id="fjPhBack";const im=document.createElement("span");im.style.backgroundImage=`url("${String(o.photo).replace(/["\\]/g,"")}")`;bk.append(im,"Back to your photo ID");
    bk.onclick=()=>{d.classList.remove("on");document.body.style.overflow="";bk.remove()};document.body.appendChild(bk)}
  if(!window.__fjCardObs&&d){window.__fjCardObs=new MutationObserver(()=>{if(!d.classList.contains("on")){document.body.classList.remove("fjcard");const b=document.getElementById("fjPhBack");if(b)b.remove()}});window.__fjCardObs.observe(d,{attributes:true,attributeFilter:["class"]})}};
(function(){const st=document.createElement("style");st.textContent="body.fjcard .detail{z-index:9600}body.fjcard #dBody{padding-bottom:96px}#fjPhBack{position:fixed;z-index:9650;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 16px);display:flex;align-items:center;gap:10px;min-height:56px;padding:6px 22px 6px 8px;border:1px solid rgba(255,255,255,.35);border-radius:999px;background:linear-gradient(180deg,#2f6a4b,#1b3a29);color:#fff;font:inherit;font-weight:700;font-size:16px;white-space:nowrap;box-shadow:0 8px 24px rgba(5,20,10,.45),inset 0 1px 0 rgba(255,255,255,.3)}#fjPhBack span{width:44px;height:44px;border-radius:50%;background:#333 center/cover;border:2px solid #fff}";document.head.appendChild(st)})();
window.fjDrainMap=function(){const F=window.__FJ;if(!F||!F.mapFind)return;let q=[];try{q=JSON.parse(localStorage.getItem("fj-map-queue")||"[]")}catch(e){}if(!q.length)return;
  try{localStorage.setItem("fj-map-queue","[]")}catch(e){}let n=0;for(const x of q){try{n+=F.mapFind(x.id,x.area,x.old?x.t:0)||0}catch(e){}}
  if(n){try{F.renderAll()}catch(e){}}};
document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(()=>window.fjDrainMap(),300)});
setTimeout(()=>window.fjDrainMap(),1500);
/* ---------- endemic and threatened tags on species cards (status.js, shared with the map) ---------- */
(function(){const css=document.createElement("style");css.textContent=".tag.st-end{background:#d3f0ec;color:#0b5d55}.tag.st-thr{background:#fde2e1;color:#a61e1e}.tag.st-risk{background:#fff0cc;color:#7a4f00}";document.head.appendChild(css);
  const sc=document.createElement("script");sc.src="status.js";document.head.appendChild(sc);let bySci=null;
  const idOf=sci=>{const F=window.__FJ;if(!F||!F.D)return null;if(!bySci){bySci=new Map();for(const [id,s] of Object.entries(F.D.sp))if(s.s)bySci.set(s.s,id)}return bySci.get(sci)||null};
  function paint(){if(!window.SPST)return;for(const h of document.querySelectorAll(".dhead")){const t=h.querySelector(".tags"),sci=h.querySelector(".sci");if(!t||!sci)continue;const id=idOf(sci.textContent.trim());if(!id)continue;
      const _s=window.__FJ&&window.__FJ.D.sp[id];const html=window.SPST.tags(id,"tag",!!(_s&&+_s.i===1));if(t.dataset.st===html)continue;t.querySelectorAll(".st-end,.st-thr,.st-risk").forEach(e=>e.remove());if(html)t.insertAdjacentHTML("beforeend",html);t.dataset.st=html}}
  let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;paint()})}).observe(document.body,{childList:true,subtree:true});
  sc.onload=()=>{paint();setTimeout(()=>{const F=window.__FJ;if(F&&F.D)window.SPST.ensure(Object.keys(F.D.sp),paint)},6000)}})();
