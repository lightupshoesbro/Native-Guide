/* Area projects on the Field Map, and the quiet photo reading that feeds them (Dec 30 2026).
   Data and maths: ../projects.js (NGP). Map internals: window.__FMX (end of fieldmap.js). The projects' signs are their own markers;
   the map's marker system isn't touched. */
(function(){
"use strict";
const X=window.__FMX,P=window.NGP;if(!X||!P)return;
const {S,SP,esc,dist,sN,sS,sK,tnow,toast}=X;const $=s=>document.querySelector(s);
const N=()=>window.NGN||{};const DAY=864e5;
const day=t=>{const d=new Date(t);return d.toLocaleDateString([],{month:"short",day:"numeric",year:d.getFullYear()===new Date().getFullYear()?undefined:"numeric"})};
const tm=t=>new Date(t).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});
const cap=s=>s.replace(/^./,c=>c.toUpperCase());
const KIND=[["yard","General area"],["litter","Mulch, compost or leaf litter"],["rocks","Rocks, logs and cover"],["trees","Trees"],["bloom","Flowers"],["wall","Wall or building"],["lawn","Lawn or open turf"],["shore","Pond or creek"],["drain","Drain or ditch"],["lamp","Lights at night"],["bridge","Underpass"]];
const kName=k=>(KIND.find(x=>x[0]===k)||KIND[0])[1];const kImg=k=>{try{return window.FM3D.icon("mz_"+(X.MZT[k]?k:"yard"))}catch(e){return ""}};
const CNT=[[1,"1"],[2,"2–5"],[3,"6–20"],[4,"20+"]];
const nowCtx=()=>{const w=S.wx||{};const r7=w.rain7;let d=r7==null?null:r7>=5;if(w.rph)d=true;const h=new Date(tnow()).getHours();return {t:tnow(),damp:d,night:w.cur&&w.cur.is_day!=null?!w.cur.is_day:h<6||h>=19}};
const wxNow=()=>{const w=S.wx&&S.wx.cur;if(!w||tnow()-(S.wx.t||0)>3*36e5)return null;return {T:Math.round(w.temperature_2m),r7:Math.round(S.wx.rain7||0),d:w.is_day}};
const thumb=id=>{const c=X.thumbCss(id);return `<span class="th" style="${c||""}">${c?"":X.gEm(id)}</span>`};
const vctx=q=>({q,log:X.LOG});

/* ---------- odds: what a project knows feeds the map ---------- */
const GR={rock:"rocks",wood:"rocks",debris:"rocks",litter:"litter",mulch:"litter",soil:"litter",wall:"wall",crack:"wall",web:"wall",bark:"trees",leaf:"trees",live:"trees",flower:"bloom",lawn:"lawn",ground:"lawn",wet:"drain",light:"lamp"};
let C0=[];/* projects near the last recalc, with their visits worked out once */
function calc(C){C.pj=null;const la=S.la,lo=S.lo;const now=nowCtx();const L=[];const cand=new Set();const Z=X.UZ;
  for(const p of P.all()){const q=P.pos(p,Z);const d=dist(la,lo,q.la,q.lo);if(d>Math.max(C.R*1.3,500))continue;const V=P.visits(p,vctx(q));const st=P.stats(p,V);const r=new Map();
    for(const s of st){if(!SP[s.id]||!s.seen)continue;const v=P.rate(s.id,V,now);if(v>0){r.set(s.id,{v,s});cand.add(s.id)}}
    const o={p,q,d,V,st,r};L.push(o);if(d<=C.R)for(const [id,x] of r)if(x.v>=.4&&!C.zoneAt.has(id))C.zoneAt.set(id,{la:q.la,lo:q.lo,r:q.r,name:p.name,pj:p.id});
    if(d<=q.r+15){o.gr=new Set([q.z&&X.MZFIT[q.z.type]?q.z.type:p.kind,...P.ground(p,V).map(m=>GR[m])].filter(k=>k&&X.MZFIT[k]&&k!=="yard"))}}
  const cl=new Map();for(const c of P.clues(x=>x.la!=null&&dist(la,lo,x.la,x.lo)<=C.R)){const id=+c.sp[0][0];if(!SP[id])continue;const d=dist(la,lo,c.la,c.lo);const v=.25*c.sp[0][1]*Math.exp(-Math.pow(d/C.sig,2));if(!cl.has(id)||cl.get(id)<v){cl.set(id,v);cand.add(id)}}
  C0=L;if(L.length||cl.size)C.pj={L,cl,cand}}
/* bugs that wander off within hours lean on a past visit less than ones that live there */
const settled=id=>sK(id)!=="a"?1:Math.min(1,.35+X.stayMin(id)/4320);
function score(id,C,p,act,why){for(const o of C.pj.L){const x=o.r.get(id);if(x){const b=x.v*settled(id)*.85*Math.exp(-Math.pow(Math.max(0,o.d-o.q.r)/C.sig,2))*Math.max(.3,Math.min(1,act));p=1-(1-Math.min(.97,p))*(1-b);const s=x.s;why.push(["🚩",`Your project “${o.p.name}”: seen on ${s.seen} of ${s.chk} visit${s.chk>1?"s":""} where you looked for it`])}
    if(o.gr&&o.gr.size&&sK(id)!=="p"){let f=0;const k=sK(id)+SP[id][5];for(const g of o.gr){let v=X.MZFIT[g][k]||.15;if(X.MZFS[g]&&X.MZFS[g].has(SP[id][4]))v=Math.max(v,1)*1.6;if(v>f)f=v}p*=Math.max(.93,Math.min(1.15,.9+.12*f))}}
  const c=C.pj.cl.get(id);if(c){p=1-(1-Math.min(.97,p))*(1-c);why.push(["📷","One of your photos nearby may show it (not confirmed, so it only counts a little)"])}
  return p}
/* your own spot on the map (Micro mode): repeat sightings and "not today" from project visits count inside it */
function zone(z){for(const p of P.all()){if(!(p.z&&z.own.id===p.z))continue;for(const v of p.v||[]){for(const [id] of v.n||[])if(SP[id]&&!X.LOG.some(e=>e.pj===p.id&&e.t===v.t&&+e.id===+id))z.mine.set(+id,(z.mine.get(+id)||0)+1);for(const id of v.no||[])if(SP[id])z.miss.set(+id,(z.miss.get(+id)||0)+.6)}}}

/* ---------- the wooden signs on the map ---------- */
const MK=new Map();
const WEB=`<button type="button" class="pjw" aria-label="Food web"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18L12 6l6 12M6 18h12" fill="none" stroke="#6d8f3e" stroke-width="2"/><circle cx="12" cy="5.500" r="3.600" fill="#c2723a"/><circle cx="5.500" cy="18" r="3.600" fill="#6d8f3e"/><circle cx="18.500" cy="18" r="3.600" fill="#a9793f"/></svg></button>`;
const wireWeb=(el,p)=>{const b=el.querySelector(".pjw");if(b)b.addEventListener("click",e=>{e.stopPropagation();NGFW.open(p.id)})};
const nVis=(p,q)=>{const cl=C0.find(o=>o.p.id===p.id);return cl?cl.V.length:P.visits(p,vctx(q)).length};
/* One marker per project (Dec 31 2026). A project started on a marker that's already on the map stays on that marker, which gets a small flag with the visit count
   and the food web button. The project draws its own sign only where no such marker is showing. p.at={c,k,la,lo,..} remembers the marker (c: Z spot, P plants, H habitat, N nest, M your find). */
let LMK=null;
const elOf=(M,key)=>{if(M)for(const [k,m] of M)if(k.startsWith(key+"|")){const e=m.getElement();return e.style.display==="none"&&!e.dataset.pjh?null:e}return null};
function hostOf(M,p,q){const a=p.at,moved=a&&dist(a.la,a.lo,q.la,q.lo)>1.5;let c=[];
  if(!moved){/* older projects didn't save their marker: only one sitting exactly on the spot counts */
    const mine=a?a.c==="M":true,pl=a?a.c==="P"||a.c==="H":true,ne=a?a.c==="N":true;const old=!a&&q.z&&q.z.pj===p.id;
    const hit=(o,lim)=>{const d=dist(o.la,o.lo,q.la,q.lo);return a?(o.key===a.k&&d<30||d<=lim?d:-1):old&&d<=1?d:-1};
    if(a||old){if(pl)for(const o of S.plants||[]){const d=hit(o,8);if(d>=0&&!o.hide)c.push([d,o])}
      if(ne)for(const o of S.nests||[]){if(o.own)continue;const d=hit(o,8);if(d>=0&&!o.hide)c.push([d,o])}
      if(mine)for(const o of S.bub||[]){const e=o.mine;if(e&&e.la!=null&&(e.custom||o.pin)){const d=dist(e.la,e.lo,q.la,q.lo);if(a&&e.t===a.t&&(!a.id||+o.id===a.id)||d<=1)c.push([d,o]);continue}
        /* the normal map shows an older find as its species' bubble, still on the same spot */
        const d=dist(o.la,o.lo,q.la,q.lo);if(d<=3&&o.id&&X.LOG.some(x=>!x.miss&&x.custom&&+x.id===+o.id&&dist(x.la,x.lo,q.la,q.lo)<=1))c.push([d+5,o])}}}
  c.sort((x,y)=>x[0]-y[0]);for(const [,o] of c){const e=elOf(M,o.key);if(e)return {e,own:0}}
  if(q.z)for(const k of ["U"+q.z.id,"UN"+q.z.id]){const e=elOf(M,k);if(e)return {e,own:1}}return null}
function marks(M){if(M)LMK=M;M=LMK;const on=new Set(),hid=new Set();if(M)for(const p of P.all()){const q=P.pos(p,X.UZ);const h=hostOf(M,p,q);const sg=MK.get(p.id);
    if(h&&on.has(h.e))continue;if(sg)sg.m.getElement().style.display=h?"none":"";if(!h)continue;on.add(h.e);const n=nVis(p,q);const sig=[p.id,p.name,n,window.NGFW?1:0].join("|");
    if(!h.own&&q.z)for(const k of ["U"+q.z.id,"UN"+q.z.id]){const e=elOf(M,k);if(e&&e!==h.e){e.style.display="none";e.dataset.pjh=1;hid.add(e)}}
    /* a habitat marker is only a sample of the ground, so its place shifts as you walk: don't show a second one inside the circle */
    if(h.e.dataset.pj===sig)continue;strip(h.e);h.e.dataset.pj=sig;h.e.classList.add("pjon");const t=document.createElement("div");t.className="pjat";t.innerHTML=`<button type="button" class="pjtag" aria-label="Open project"><i></i>${n||""}</button>${n&&window.NGFW?WEB:""}`;
    t.addEventListener("click",e=>e.stopPropagation());t.querySelector(".pjtag").addEventListener("click",()=>open(p.id));wireWeb(t,p);h.e.appendChild(t);
    let lb=h.e.querySelector(".mlab");if(lb){lb.dataset.o=lb.textContent;lb.textContent=p.name}else{lb=document.createElement("span");lb.className="mlab pjl0";lb.textContent=p.name;h.e.appendChild(lb)}}
  if(M)for(const m of M.values()){const e=m.getElement();if(e.dataset.pj&&!on.has(e))strip(e);if(e.dataset.pjh&&!hid.has(e)){delete e.dataset.pjh;e.style.display=""}}
  for(const p of P.all()){const a=p.at;if(!a||a.c!=="H")continue;const q=P.pos(p,X.UZ);for(const o of S.plants||[])if(o.key[0]==="H"&&dist(o.la,o.lo,q.la,q.lo)<=q.r+8){const e=elOf(M,o.key);if(e&&!on.has(e))e.style.display="none"}}}
function strip(e){delete e.dataset.pj;e.classList.remove("pjon");const t=e.querySelector(".pjat");if(t)t.remove();const l=e.querySelector(".mlab");if(l){if(l.classList.contains("pjl0"))l.remove();else if(l.dataset.o!=null)l.textContent=l.dataset.o}}
function draw(){const map=X.map;if(!map)return;const Z=X.UZ;const want=new Set();for(const p of P.all()){const q=P.pos(p,Z);want.add(p.id);const n=nVis(p,q);/* started on a marker: keep that look in the map modes that don't show it */const area=!!(p.at||q.z&&q.z.pj!==p.id);const ty=q.z&&X.MZT[q.z.type]?q.z.type:p.kind;const sig=[p.name,ty,n,area?1:0].join("|");let m=MK.get(p.id);
    if(m&&m.sig!==sig){m.m.remove();MK.delete(p.id);m=null}
    if(!m){const el=document.createElement("div");el.className=area?"microm pjarea":"pjsign";el.innerHTML=area?`<img alt="" src="${kImg(ty)}"><span class="mlab"></span><div class="pjat"><span class="pjtag"><i></i>${n||""}</span>${n&&window.NGFW?WEB:""}</div>`:`<span class="pjpl"><img alt="" src="${kImg(ty)}"></span><i></i><b class="pjn"></b><em></em>${n&&window.NGFW?WEB:""}`;wireWeb(el,p);el.querySelector(".pjn,.mlab").textContent=p.name;const em=el.querySelector("em");if(em){em.textContent=n;em.title="Visits";if(!n)em.remove()}
      el.addEventListener("click",e=>{e.stopPropagation();open(p.id)});m={sig,m:new maplibregl.Marker({element:el,anchor:area?"center":"bottom",offset:area?X.mkOff({sp:1,ev:1,type:ty}):[0,0],pitchAlignment:"viewport",rotationAlignment:"viewport"}).setLngLat([q.lo,q.la]).addTo(map)};MK.set(p.id,m)}
    else m.m.setLngLat([q.lo,q.la])}
  for(const [k,m] of MK)if(!want.has(k)){m.m.remove();MK.delete(k)}
  try{marks()}catch(e){}
  try{if(!map.getSource("pjr")){map.addSource("pjr",{type:"geojson",data:{type:"FeatureCollection",features:[]}});map.addLayer({id:"pjr-f",type:"fill",source:"pjr",paint:{"fill-color":"#8a5a2b","fill-opacity":.07}});map.addLayer({id:"pjr-l",type:"line",source:"pjr",paint:{"line-color":"#8a5a2b","line-width":2,"line-opacity":.75,"line-dasharray":[2,1.6]}})}
    map.getSource("pjr").setData({type:"FeatureCollection",features:P.all().map(p=>{const q=P.pos(p,Z);return {type:"Feature",properties:{},geometry:{type:"Polygon",coordinates:[X.circ(q.la,q.lo,q.r,40)]}}})})}catch(e){}}
/* walking up to a project: a small bar you can tap, once per visit */
const IN=new Set();
function near(){if(S.la==null)return;for(const p of P.all()){const q=P.pos(p,X.UZ);const d=dist(S.la,S.lo,q.la,q.lo);if(!IN.has(p.id)&&d<=q.r+4){IN.add(p.id);const seen=JSON.parse(sessionStorage.getItem("pjin")||"{}");if(Date.now()-(seen[p.id]||0)<H1)continue;seen[p.id]=Date.now();try{sessionStorage.setItem("pjin",JSON.stringify(seen))}catch(e){}bar(p)}else if(IN.has(p.id)&&d>q.r+15)IN.delete(p.id)}}
const H1=90*60e3;let bT=0;
function bar(p){let b=$("#pjBar");if(!b){b=document.createElement("button");b.id="pjBar";document.body.appendChild(b)}const n=P.visits(p,vctx(P.pos(p,X.UZ))).length;b.innerHTML=`<img alt="" src="${kImg(p.kind)}"><span><b></b><small>You're at your project. Tap to add what you see</small></span>`;b.querySelector("b").textContent=p.name+(n?` · visit ${n+1}`:"");b.classList.add("on");b.onclick=()=>{b.classList.remove("on");open(p.id);visit(p.id)};clearTimeout(bT);bT=setTimeout(()=>b.classList.remove("on"),14000)}

/* ---------- "Start a project" on marker cards ---------- */
function cardBtn(la,lo,o){const card=$("#card");if(!card||card.classList.contains("hidden")||card.querySelector(".pjb"))return;const has=o.z&&P.all().find(p=>p.z===o.z)||(P.at(la,lo,0)||{}).p;const b=document.createElement("button");b.type="button";b.className="btn ghost pjb"+(o.log?" zbtn":"");
  b.textContent=has?`🚩 Open project: ${has.name}`:"🚩 Start a project here";b.onclick=e=>{e.stopPropagation();X.pinOff();X.closeCard();if(has)open(has.id);else start(la,lo,o)};
  if(o.log){const z=[...card.querySelectorAll(".zbtn")].pop();if(z){z.after(b);return}}const ch=card.querySelector(".ch");if(ch)ch.after(b);else card.appendChild(b)}

/* ---------- sheets ---------- */
let VW=null;
function shell(cls){close();const v=document.createElement("div");v.id="pjv";v.className=cls||"";document.body.appendChild(v);VW=v;return v}
function close(){if(VW){VW.remove();VW=null}}
const head=(t,sub)=>`<div class="pjh"><button class="pjx" type="button" aria-label="Close">✕</button><h2>${esc(t)}</h2>${sub?`<p>${sub}</p>`:""}</div>`;
/* new project, or its details */
function start(la,lo,o,p){o=o||{};const v=shell("mid");let kind=p?p.kind:X.MZT[o.kind]?o.kind:"yard";const q=p?P.pos(p,X.UZ):null;const r0=Math.max(8,Math.min(80,Math.round(q?q.r:o.r||20)));
  v.innerHTML=head(p?"Project details":"Start a project",p?"":"A place you'll keep coming back to. Everything you add inside its circle (finds, notes, photos) teaches the app about this spot.")+`<div class="pjb0">
   <label class="pjl">Name<input id="pjN" type="text" maxlength="40" placeholder="e.g. Big mulch pile"></label>
   <div class="pjl">What kind of place?<div class="pjk">${KIND.map(([k,l])=>`<button type="button" data-k="${k}"><img alt="" src="${kImg(k)}"><span>${esc(l)}</span></button>`).join("")}</div></div>
   ${p?"":`<label class="pjl">Size <b id="pjRv"></b><input id="pjR" type="range" min="8" max="80" value="${r0}"></label>`}
   <label class="pjl">What do you want to find out? <small>optional</small><input id="pjQ" type="text" maxlength="120" placeholder="e.g. Do the earwigs stay when it dries out?"></label>
   <p class="pjm" id="pjM"></p><div class="pjact"><button type="button" class="pjgo" id="pjS">${p?"Save":"Start project"}</button></div></div>`;
  v.querySelector(".pjx").onclick=()=>p?open(p.id):close();$("#pjN").value=p?p.name:o.name||"";$("#pjQ").value=p&&p.ask||"";
  const kd=()=>v.querySelectorAll("[data-k]").forEach(b=>b.classList.toggle("on",b.dataset.k===kind));kd();v.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{kind=b.dataset.k;kd()});
  const rv=()=>{const r=+$("#pjR").value;$("#pjRv").textContent=`about ${r*2} m across`;const n=X.LOG.filter(e=>!e.miss&&!e.auto&&SP[e.id]&&dist(e.la,e.lo,la,lo)<=r+6).length;$("#pjM").textContent=n?`${n} find${n>1?"s":""} you already logged here will count.`:""};if(!p){$("#pjR").oninput=rv;rv()}
  $("#pjS").onclick=()=>{const name=$("#pjN").value.trim()||kName(kind),ask=$("#pjQ").value.trim();
    if(p){p.name=name;p.kind=kind;p.ask=ask;if(!P.save(p)){full();return}const z=q.z;if(z&&z.pj===p.id){z.name=name;z.type=kind;X.saveUZ()}X.recalc(true);draw();open(p.id);return}
    const r=+$("#pjR").value;const id="p"+Date.now().toString(36);let zid=o.z||null;const np={id,name,la:+la.toFixed(6),lo:+lo.toFixed(6),r,kind,t:tnow(),z:zid,ask,v:[]};
    if(zid){const z=X.UZ.find(u=>u.id===zid);if(z){np.la=z.la;np.lo=z.lo;z.r=r;X.saveUZ()}else np.z=null}else{np.z="z"+id;X.addUZ({id:np.z,la:np.la,lo:np.lo,t:tnow(),type:kind,r,name,note:"",sp:[],pj:id,...(o.h&&o.h.c==="Z"?{mt:o.h.t}:{})})}
    if(o.h)np.at=Object.assign({},o.h,{la:np.la,lo:np.lo});
    if(!P.save(np)){if(!zid)X.dropUZ(np.z);full();return}
    X.recalc(true);draw();IN.add(id);try{const s=JSON.parse(sessionStorage.getItem("pjin")||"{}");s[id]=Date.now();sessionStorage.setItem("pjin",JSON.stringify(s))}catch(e){}open(id);visit(id)}}
const full=()=>toast("Couldn't save: this phone's storage for the app is full. Make a backup in Help, then free some space");

/* the project's page */
let CUR=null;
function open(id){const p=P.get(id);if(!p){close();return}const sy=CUR===id&&VW&&VW.dataset.pg===id?VW.scrollTop:0;CUR=id;const q=P.pos(p,X.UZ);const V=P.visits(p,vctx(q)),st=P.stats(p,V),k=P.know(p,V,st),now=nowCtx();const nm=i=>SP[i]?sN(i):N().nm&&N().nm(i)||"Species";
  const seen=st.filter(s=>s.seen);const pt=P.patterns(st,nm);const cl=P.cluesAt(p).filter(c=>SP[c.sp[0][0]]);const gr=P.ground(p,V);
  const exp=seen.map(s=>({s,v:P.rate(s.id,V,now)*(X.near(q.la,q.lo)&&X.near(q.la,q.lo).by.get(s.id)?Math.max(.4,Math.min(1,X.near(q.la,q.lo).by.get(s.id).act)):1)})).filter(x=>x.v>=.2&&SP[x.s.id]).sort((a,b)=>b.v-a.v).slice(0,5);
  const v=shell("full");v.dataset.pg=id;const spark=s=>{const L=s.ser.slice(-10);return `<span class="pjsp" aria-hidden="true">${L.map(x=>`<i class="n${x[1]}"></i>`).join("")}</span>`};
  const leaves=[1,2,3,4].map(i=>`<i class="${i<=k.lv?"on":""}"></i>`).join("");
  v.innerHTML=`<div class="pjtop"><button class="pjx" type="button" aria-label="Close">✕</button><button class="pjed" type="button">Edit</button><div class="pjname"><img alt="" src="${kImg(p.kind)}"><div><h2>${esc(p.name)}</h2><p>${esc(kName(p.kind))} · since ${day(p.t)}</p></div></div>${p.ask?`<p class="pjask">“${esc(p.ask)}”</p>`:""}</div>
   <div class="pjbody">
   <button type="button" class="pjgo big" id="pjAdd">＋ Add what you see today</button>
   <section class="pjc"><div class="pjkn"><div class="pjlv">${leaves}</div><b>${k.label}</b></div><div class="pjtiles"><div><b>${V.length}</b>visit${V.length===1?"":"s"}</div><div><b>${seen.length}</b>species</div><div><b>${k.photos}</b>photo${k.photos===1?"":"s"}</div></div>
    ${k.tips.length?`<p class="pjt"><b>To teach it more:</b> ${esc(k.tips.join(". "))}.</p>`:""}</section>
   ${cl.length?`<section class="pjc cl"><h3>In your photos? <small>tap to confirm</small></h3>${cl.slice(0,6).map(c=>`<div class="pjcl" data-c="${esc(c.k)}"><span class="pjph" data-k="${esc(c.k)}"></span><div><small>${day(c.t)} · the camera model's best reading</small><div class="pjch">${c.sp.filter(s=>SP[s[0]]&&s[1]>=.08).slice(0,3).map(s=>`<button type="button" data-id="${s[0]}">${esc(sN(s[0]))}${s[2]?" ("+esc(X.stageTxt(+s[0],s[2]))+")":""} <i>${Math.round(s[1]*100)}%</i></button>`).join("")}<button type="button" class="no" data-id="0">None of these</button></div></div></div>`).join("")}</section>`:""}
   ${window.NGFW?NGFW.card(p):""}
   ${exp.length&&V.length>=2?`<section class="pjc"><h3>Likely here right now <small>${now.night?"night":"day"}${now.damp==null?"":now.damp?", damp":", dry"}</small></h3>${exp.map(x=>`<button type="button" class="pjr" data-sp="${x.s.id}">${thumb(x.s.id)}<span><b>${esc(sN(x.s.id))}</b><small>seen ${x.s.seen} of ${x.s.chk} time${x.s.chk>1?"s":""} you looked</small></span><em style="--v:${Math.round(x.v*100)}%"></em></button>`).join("")}</section>`:""}
   ${pt.length?`<section class="pjc"><h3>What it's noticing</h3>${pt.map(x=>`<p class="pjp">${esc(x.tx)}</p>`).join("")}<p class="pjf">From few visits so far, so treat these as things to check, not conclusions.</p></section>`:""}
   ${seen.length?`<section class="pjc"><h3>Who lives here</h3>${seen.map(s=>`<button type="button" class="pjr" data-sp="${s.id}">${thumb(s.id)}<span><b>${esc(nm(s.id))}</b><small>${s.max>=2?"up to "+esc(N().COUNTW?N().COUNTW[s.max]:s.max)+" · ":""}last ${day(s.last)}</small></span>${spark(s)}</button>`).join("")}${gr.length&&N().MHALL?`<p class="pjf">Ground, from your notes and photos: ${esc(gr.map(g=>(N().MHALL[g]||g).toLowerCase()).join(", "))}.</p>`:""}</section>`:""}
   <section class="pjc"><h3>Visits</h3>${V.length?V.slice(0,30).map((x,i)=>vis(x,V.length-i)).join(""):`<p class="pjt">No visits yet. Your first one sets the baseline.</p>`}</section></div>`;
  v.querySelector(".pjx").onclick=close;v.querySelector(".pjed").onclick=()=>menu(p);$("#pjAdd").onclick=()=>visit(id);
  v.querySelectorAll("[data-fw]").forEach(b=>b.onclick=()=>NGFW.open(id));v.querySelectorAll("[data-sp]").forEach(b=>b.onclick=()=>X.openInfo(+b.dataset.sp));v.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>visit(id,+b.dataset.v));fill(v);
  v.querySelectorAll(".pjcl").forEach(el=>el.querySelectorAll(".pjch button").forEach(b=>b.onclick=()=>{answer(el.dataset.c,+b.dataset.id);open(id)}));if(sy)v.scrollTop=sy}
function vis(x,n){const sp=[...x.sp.entries()].filter(e=>SP[e[0]]);const no=[...x.no].filter(i=>SP[i]&&!x.sp.has(i));const w=x.wx;const bits=[P.night(x)?"night":"day",x.g?{dry:"dry ground",damp:"damp ground",wet:"wet ground"}[x.g]:"",w&&w.T!=null?w.T+"°F":""].filter(Boolean);
  return `<div class="pjv1"><div class="pjvh"><b>${day(x.t)}, ${tm(x.t)}</b><small>visit ${n} · ${esc(bits.join(", "))}</small>${x.own?`<button type="button" data-v="${x.t}">Edit</button>`:`<small class="au">from the map</small>`}</div>
   ${sp.length?`<div class="pjtg">${sp.map(([i,c])=>`<span>${esc(sN(i))}${c>=2?` <i>${esc(CNT[c-1][1])}</i>`:""}</span>`).join("")}${no.map(i=>`<span class="no">no ${esc(sN(i))}</span>`).join("")}</div>`:no.length?`<div class="pjtg">${no.map(i=>`<span class="no">no ${esc(sN(i))}</span>`).join("")}</div>`:""}
   ${x.tx.map(t=>`<p>${esc(t)}</p>`).join("")}${x.ph.length?`<div class="pjphs">${x.ph.slice(0,8).map(h=>`<button type="button" class="pjph" data-k="${esc(h.k)}" aria-label="Photo"></button>`).join("")}</div>`:""}</div>`}
const phURL=k=>k.startsWith("photo/")?X.photoURL(new URL(k,location.href).href):X.xphURL(k);
function fill(root){root.querySelectorAll(".pjph[data-k]").forEach(el=>phURL(el.dataset.k).then(u=>{if(!u){el.classList.add("gone");return}el.style.backgroundImage=`url('${u}')`;if(!el.closest(".ed"))el.onclick=()=>X.viewPhoto(u,"Your photo")}).catch(()=>{}))}
function menu(p){const q=P.pos(p,X.UZ);const v=shell("mid");v.innerHTML=head(p.name)+`<div class="pjb0 pjmn"><button type="button" data-a="d">Name, kind and question</button>${q.z?`<button type="button" data-a="s">Change its size on the map</button><button type="button" data-a="p">Move it on the map</button>`:`<button type="button" data-a="h">Move it to where I am</button>`}<button type="button" class="rm" data-a="x">Delete project</button><p class="pjf">Deleting keeps the finds and photos you logged there. Only the project page and its visit counts go.</p></div>`;
  v.querySelector(".pjx").onclick=()=>open(p.id);v.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{const a=b.dataset.a;if(a==="d")start(q.la,q.lo,{},p);else if(a==="s"){close();X.radiusEdit(q.z)}else if(a==="p"){close();X.posEdit(q.z,"zone")}else if(a==="h"){if(S.la==null){toast("Turn on your location first");return}p.la=+S.la.toFixed(6);p.lo=+S.lo.toFixed(6);P.save(p);X.recalc(true);draw();open(p.id)}
    else if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to delete it"}else{P.del(p.id);if(q.z&&q.z.pj===p.id)X.dropUZ(q.z.id);dropDraft();close();X.recalc(true);draw();toast("Project deleted")}})}

/* ---------- one visit: quick taps, everything optional ---------- */
const DK="ng-pjdraft";const dropDraft=()=>{try{localStorage.removeItem(DK)}catch(e){}};let D=null;
const PLENTY=[[/\b(tons|hundreds|thousands|loads|swarm\w*|teeming|covered|dozens|everywhere|colony)\b/i,4],[/\b(plenty|lots|many|several|bunch|group|cluster\w*)\b/i,3],[/\b(few|couple|some)\b/i,2]];
function expected(p,q,have){const M=X.near(q.la,q.lo);if(!M)return [];let L=[];if(q.z)try{const z=X.microZones(M.C,M.res,true).find(z=>z.own&&z.own.id===q.z.id);if(z)L=z.sp.filter(o=>!o.weak).map(o=>o.r.id)}catch(e){}return L.filter(i=>!have.has(i)&&sK(i)!=="p").slice(0,6)}
function visit(id,vt){const p=P.get(id);if(!p)return;const q=P.pos(p,X.UZ);const old=vt?(p.v||[]).find(x=>x.t===vt):null;const dr=X.LS.get(DK,null);
  D=dr&&dr.p===id&&(dr.vt||0)===(vt||0)&&Date.now()-dr.u<2*DAY?dr:old?{p:id,vt,t:old.t,n:Object.fromEntries((old.n||[]).concat((old.no||[]).map(i=>[i,0]))),g:old.g||"",tx:old.tx||"",ph:(old.ph||[]).slice()}:{p:id,vt:0,t:tnow(),n:{},g:"",tx:"",ph:[]};
  const st=P.stats(p,P.visits(p,vctx(q)));const rows=st.filter(s=>s.seen&&SP[s.id]).slice(0,12).map(s=>s.id);for(const i of Object.keys(D.n))if(!rows.includes(+i)&&SP[i])rows.push(+i);const exp=expected(p,q,new Set(rows));
  const v=shell("full vis");v.innerHTML=`<div class="pjtop sm"><button class="pjx" type="button" aria-label="Back">✕</button><div class="pjname"><div><h2>${old?"Edit visit":"What's here today?"}</h2><p id="pjWhen"></p></div></div></div><div class="pjbody">
   <section class="pjc"><div id="pjRows"></div><div class="pjsrch"><input id="pjSq" type="search" placeholder="Add a species or group, e.g. springtails" autocomplete="off"><div id="pjSr"></div></div><div id="pjEx" class="pjch"></div></section>
   <section class="pjc"><textarea id="pjTx" rows="3" maxlength="1200" placeholder="Note: what changed, what they were doing, anything odd…"></textarea><div id="pjSug" class="pjch"></div>
    <div class="pjg"><span>Ground</span>${[["dry","Dry"],["damp","Damp"],["wet","Wet"]].map(([k,l])=>`<button type="button" data-g="${k}">${l}</button>`).join("")}</div></section>
   <section class="pjc"><div class="pjphs ed" id="pjPh"></div><label class="pjadd">＋ Add photos<input type="file" id="pjF" accept="image/*" multiple hidden></label> <button type="button" class="pjadd" id="pjCam">📷 ID something</button><p class="pjf" id="pjPm">Photos of the place count too. The app reads them later and asks before it logs anything from them.</p><div id="pjEx2"></div></section>
   <div class="pjact"><button type="button" class="pjgo" id="pjS">Save visit</button>${old?`<button type="button" class="pjdel" id="pjD">Delete visit</button>`:""}</div><p class="pjm" id="pjM"></p></div>`;
  const keep=()=>{D.u=Date.now();X.LS.set(DK,D)};const when=()=>{$("#pjWhen").textContent=`${p.name} · ${day(D.t)}, ${tm(D.t)}`};when();
  const draw1=()=>{$("#pjRows").innerHTML=rows.length?rows.map(i=>`<div class="pjrow" data-i="${i}">${thumb(i)}<b>${esc(sN(i))}</b><div class="pjseg"><button type="button" data-n="0">Not today</button>${CNT.map(([n,l])=>`<button type="button" data-n="${n}">${l}</button>`).join("")}</div></div>`).join(""):`<p class="pjt">Add the first species you see. Next time they'll be listed here, one tap each.</p>`;
    $("#pjRows").querySelectorAll(".pjrow").forEach(r=>{const i=r.dataset.i;r.querySelectorAll("[data-n]").forEach(b=>{b.classList.toggle("on",D.n[i]===+b.dataset.n);b.onclick=()=>{if(D.n[i]===+b.dataset.n)delete D.n[i];else D.n[i]=+b.dataset.n;keep();draw1()}})});
    const ex=exp.filter(i=>!rows.includes(i));$("#pjEx").innerHTML=ex.length?`<small>Could be here too:</small>`+ex.map(i=>`<button type="button" data-a="${i}">＋ ${esc(sN(i))}</button>`).join(""):"";$("#pjEx").querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>add(+b.dataset.a,1))};
  const add=(i,n)=>{if(!rows.includes(i))rows.push(i);if(!D.n[i])D.n[i]=n||1;keep();draw1();sug()};draw1();
  const BF=/^(Apidae|Halictidae|Megachilidae|Andrenidae|Colletidae|Melittidae)$/,BU=/^(Nymphalidae|Papilionidae|Pieridae|Lycaenidae|Hesperiidae|Riodinidae)$/;const fits=(i,l)=>{const f=SP[i][4]||"";return l==="bees"?BF.test(f):l==="wasps"?!BF.test(f)&&f!=="Formicidae":l==="butterflies"?BU.test(f):l==="moths"?!BU.test(f):l==="termites"?/termitidae|Hodotermit|Archotermops/i.test(f):l==="cockroaches"?!/termit/i.test(f):true};
  /* a group word ("springtails") lists that group's species, the likeliest here first */
  const M=X.near(q.la,q.lo);const inG=g=>Object.keys(SP).map(Number).filter(i=>N().inGroup&&N().inGroup(i,g)&&fits(i,g[3])).sort((a,b)=>{const f=i=>{const r=M&&M.by.get(i);return r?r.p:0};return f(b)-f(a)});
  const sq=$("#pjSq");sq.oninput=()=>{const t=sq.value.trim();if(t.length<2){$("#pjSr").innerHTML="";return}let ids=[];for(const g of N().groupsIn?N().groupsIn(t):[])ids.push(...inG(g).slice(0,8));ids=[...new Set(ids.concat(X.taxSearch(t,{a:1,p:1,f:1},12).filter(x=>x.t==="sp").map(x=>+x.v)))].slice(0,10);
    $("#pjSr").innerHTML=ids.map(i=>`<button type="button" data-a="${i}">${thumb(i)}<span><b>${esc(sN(i))}</b><small>${esc(sS(i))}</small></span></button>`).join("")||`<p class="pjf">Nothing in your list by that name. Name it in the note, and Journal › Field notes will offer to add it to the app.</p>`;$("#pjSr").querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{add(+b.dataset.a,1);sq.value="";$("#pjSr").innerHTML=""})};
  /* the note can name them: "plenty of earwigs and springtails" offers the species to pick from */
  const ta=$("#pjTx");ta.value=D.tx;let sT=0;const sug=()=>{const t=ta.value;const out=[];const lev=s=>{for(const [re,n] of PLENTY)if(re.test(s))return n;return 1};
    for(const sen of t.split(/(?<=[.!?;])\s+|\n+/))for(const g of N().groupsIn?N().groupsIn(sen):[]){const ids=inG(g);if(!ids.length||ids.some(i=>D.n[i]!=null))continue;out.push([g[3],ids.slice(0,4),lev(sen)])}
    if(!$("#pjSug"))return;$("#pjSug").innerHTML=out.slice(0,3).map(([l,ids,n])=>`<small>Which ${esc(l)}?</small>`+ids.map(i=>`<button type="button" data-a="${i}" data-n="${n}">${esc(sN(i))}</button>`).join("")).join("");$("#pjSug").querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>add(+b.dataset.a,+b.dataset.n))};
  ta.oninput=()=>{D.tx=ta.value;keep();clearTimeout(sT);sT=setTimeout(sug,400)};sug();
  const gd=()=>v.querySelectorAll("[data-g]").forEach(b=>b.classList.toggle("on",b.dataset.g===D.g));gd();v.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>{D.g=D.g===b.dataset.g?"":b.dataset.g;keep();gd()});
  const phs=()=>{$("#pjPh").innerHTML=D.ph.map((k,i)=>`<span class="pjph" data-k="${esc(k)}"><button type="button" data-x="${i}" aria-label="Remove photo">✕</button></span>`).join("");fill($("#pjPh"));$("#pjPh").querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>{D.ph.splice(+b.dataset.x,1);keep();phs()})};phs();
  $("#pjF").onchange=async ev=>{const fs=[...ev.target.files];ev.target.value="";let ex=0;for(const f of fs){$("#pjPm").textContent="Adding photo…";try{const r=await X.shrink(f);const k=await X.xphPut(r.blob);const e=await exif(f);if(e&&e.t)ex=ex?Math.min(ex,e.t):e.t;D.ph.push(k);keep();if(VW===v)phs()}catch(err){if(VW===v)$("#pjPm").textContent="That photo couldn't be added.";return}}if(VW!==v)return;$("#pjPm").textContent="";
    if(ex&&Math.abs(ex-D.t)>2*36e5&&ex<Date.now()){const b=document.createElement("button");b.type="button";b.className="pjadd";b.textContent=`These were taken ${day(ex)}, ${tm(ex)}. Use that time`;b.onclick=()=>{D.t=ex;keep();when();b.remove()};$("#pjEx2").replaceChildren(b)}};
  $("#pjCam").onclick=()=>{keep();close();X.openLive();toast("Finds you save inside the circle join this project. Your visit is kept as a draft",5000)};
  v.querySelector(".pjx").onclick=()=>{const any=Object.keys(D.n).length||D.tx.trim()||D.ph.length;if(any&&!old)toast("Kept as a draft for this project");else dropDraft();open(id)};
  if($("#pjD"))$("#pjD").onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to delete it";return}const p2=P.get(id);p2.v=p2.v.filter(x=>x.t!==vt);P.save(p2);dropDraft();X.recalc(true);open(id)};
  $("#pjS").onclick=()=>{const n=Object.entries(D.n).filter(x=>x[1]>0).map(x=>[+x[0],x[1]]),no=Object.entries(D.n).filter(x=>x[1]===0).map(x=>+x[0]);D.tx=ta.value;if(!n.length&&!no.length&&!D.tx.trim()&&!D.ph.length){$("#pjM").textContent="Tap at least one thing you saw, or add a note or photo.";return}
    const p2=P.get(id);if(!p2)return;p2.v=p2.v||[];const live=Math.abs(tnow()-D.t)<3*36e5;const o=old?p2.v.find(x=>x.t===vt)||{t:D.t}:{t:D.t};if(!p2.v.includes(o)){while(p2.v.some(x=>x.t===o.t))o.t++;p2.v.push(o)}if(old&&D.t!==vt)o.t=D.t;
    o.n=n;if(no.length)o.no=no;else delete o.no;if(D.g)o.g=D.g;else delete o.g;if(D.tx.trim())o.tx=D.tx.trim();else delete o.tx;if(D.ph.length)o.ph=D.ph.slice();else delete o.ph;if(!old&&live){const w=wxNow();if(w)o.wx=w}
    if(!P.save(p2)){full();return}const nw=firsts(p2,q,o);dropDraft();D=null;X.saveLog();draw();toast(nw.length?`Visit saved. New here: ${nw.slice(0,2).map(sN).join(", ")}${nw.length>2?` and ${nw.length-2} more`:""}`:"Visit saved");if(N()._reset)N()._reset();open(id);URG=1;setTimeout(tick,2500)}}
/* the first time a species is seen at a project it's also a normal find: pinned, checked off, and counted everywhere finds count */
function firsts(p,q,o){const nw=[];for(const [id,c] of o.n||[]){if(!SP[id]||X.LOG.some(e=>+e.id===+id&&!e.miss&&!e.auto&&dist(e.la,e.lo,q.la,q.lo)<=q.r+6))continue;const a=X.h32(id+p.id)%628/100;const s=X.offset(q.la,q.lo,(X.h32(id+"r"+p.id)%60)/100*Math.max(3,q.r),a);const M=X.near(q.la,q.lo),r=M&&M.by.get(+id);
    const e={id:+id,la:+s[0].toFixed(6),lo:+s[1].toFixed(6),t:o.t,st:"custom",p:r?Math.round(r.p*100)/100:null,miss:0,custom:1,pj:p.id};if(c>1)e.ob={n:c};X.LOG.push(e);if(Math.abs(tnow()-o.t)>3*36e5){delete e.wx;delete e.sh}nw.push(+id);X.queueJ({id:+id,area:X.areaFor(q.la,q.lo)||"all",t:o.t})}return nw}
/* yes or no to what the camera model read in a photo */
function answer(k,id){const x=P.settle(k,id);if(!x||!id)return;const p=x.pj&&P.get(x.pj);
  /* other photos from the same visit with the same best reading don't need asking again */
  if(p){const v0=(p.v||[]).find(v=>(v.ph||[]).includes(k));if(v0){const o=P.pl();for(const h of v0.ph)if(h!==k&&o.r[h]&&!o.r[h].id&&!o.r[h].ok&&!o.r[h].no&&o.r[h].sp&&o.r[h].sp[0]&&+o.r[h].sp[0][0]===+id)o.r[h].id=+id;P.plPut(o)}}
  if(p){const q=P.pos(p,X.UZ);const v=(p.v||[]).find(v=>(v.ph||[]).includes(k));if(v){v.n=v.n||[];if(!v.n.some(e=>+e[0]===+id))v.n.push([+id,1]);v.no=(v.no||[]).filter(i=>+i!==+id);P.save(p);firsts(p,q,v);X.saveLog();toast(`Logged: ${sN(id)}`);return}}
  if(x.la==null)return;const e={id:+id,la:x.la,lo:x.lo,t:x.t,st:"custom",p:null,miss:0,custom:1,cam:1,later:1};if(k.startsWith("photo/"))e.ph=k;else e.xph=[k];if(x.sp[0]&&+x.sp[0][0]===+id&&x.sp[0][2])e.stage=x.sp[0][2];if(!X.LOG.some(y=>y.t===e.t&&+y.id===+id)){X.LOG.push(e);if(Math.abs(tnow()-x.t)>3*36e5){delete e.wx;delete e.sh}X.queueJ({id:+id,area:X.areaFor(x.la,x.lo)||"all",t:x.t})}X.saveLog();toast(`Logged: ${sN(id)}`)}

/* when a photo was really taken: JPEG EXIF DateTimeOriginal (the phone keeps it; nothing leaves the device) */
async function exif(f){try{const d=new DataView(await f.slice(0,262144).arrayBuffer());if(d.getUint16(0)!==0xFFD8)return null;let o=2;while(o<d.byteLength-10){const m=d.getUint16(o),l=d.getUint16(o+2);if(m===0xFFE1&&d.getUint32(o+4)===0x45786966){const b=o+10,le=d.getUint16(b)===0x4949;const u2=x=>d.getUint16(b+x,le),u4=x=>d.getUint32(b+x,le);
      const dir=(x,tag)=>{const n=u2(x);for(let i=0;i<n;i++)if(u2(x+2+i*12)===tag)return x+2+i*12;return 0};const e=dir(u4(4),0x8769);if(!e)return null;const t=dir(u4(e+8),0x9003);if(!t)return null;let s="";for(let i=0;i<19;i++)s+=String.fromCharCode(d.getUint8(b+u4(t+8)+i));const r=/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/.exec(s);if(!r)return null;const v=new Date(+r[1],r[2]-1,+r[3],+r[4],+r[5],+r[6]).getTime();return isNaN(v)?null:{t:v}}
    if((m&0xFF00)!==0xFF00||m===0xFFDA)return null;o+=2+l}}catch(e){}return null}

/* ---------- reading photos ----------
   Uses the camera model already on the phone. Runs one photo at a time, only while the app is open and you're standing still with nothing open:
   right after a project visit with photos, whenever the model happens to be loaded, and once in the evening (or the next time you open the app). */
let URG=0,run=false,paused=0;const SKIP=new Set();const RK="ng-plrun",OFF="ng-ploff",DB="ng-plday";
(function(){try{const r=JSON.parse(localStorage.getItem(RK)||"null");if(r){localStorage.removeItem(RK);const n=(+localStorage.getItem("ng-plfail")||0)+1;localStorage.setItem("ng-plfail",n);if(r.k){const o=P.pl();o.r[r.k]={t:r.t||Date.now(),at:Date.now(),bad:1};P.plPut(o)}if(n>=2){localStorage.setItem(OFF,Date.now()+3*DAY);localStorage.setItem("ng-plfail",0)}}}catch(e){}})();
function queue(){const have=P.pl().r;const mem=new Set(window.FM_CAM&&FM_CAM.memory?FM_CAM.memory.keys:[]);const out=[];const cut=Date.now()-400*DAY;const seen=new Set();const add=(k,o)=>{if(!k||seen.has(k)||SKIP.has(k)||(o.t||0)<cut)return;seen.add(k);/* read already, unless you've confirmed it since and the camera hasn't kept it yet */if(have[k]&&!((o.id&&o.cam||have[k].ok&&!have[k].rm)&&!have[k].bad&&!mem.has(k)))return;out.push(Object.assign({k},o))};
  for(const e of X.LOG){if(e.miss||e.auto||!e.id)continue;add(e.ph,{t:e.t,la:e.la,lo:e.lo,id:+e.id,cam:1,nmh:e.ob&&(e.ob.mh||[]).length?1:0});for(const x of e.xph||[])add(x,{t:e.t,la:e.la,lo:e.lo,id:+e.id,nmh:e.ob&&(e.ob.mh||[]).length?1:0})}
  for(const p of P.all()){const q=P.pos(p,X.UZ);for(const v of p.v||[])for(const x of v.ph||[])add(x,{t:v.t,la:q.la,lo:q.lo,pj:p.id})}
  try{for(const n of N().fnAll?N().fnAll():[]){const a=(n.pins||[])[0];for(const x of n.ph||[])add(x,{t:n.ts,la:a?a.la:null,lo:a?a.lo:null,id:(n.sp||[]).length===1?+n.sp[0]:0,any:(n.sp||[]).length>1?n.sp.map(Number):null})}}catch(e){}
  try{const J=window.parent!==window&&window.parent.__FJ;if(J&&J.notesAll)for(const x of J.notesAll())for(const k of [x.n.img,...(x.n.ph||[])])add(k,{t:x.n.ts,id:+x.id})}catch(e){}
  return out.sort((a,b)=>(b.pj?1:0)-(a.pj?1:0)||b.t-a.t)}
async function canvasOf(k){const u=await phURL(k);if(!u)return null;try{const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});const m=512,sc=Math.min(1,m/Math.min(im.width,im.height));const c=document.createElement("canvas");c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext("2d").drawImage(im,0,0,c.width,c.height);return c}finally{URL.revokeObjectURL(u)}}
async function readOne(o){const c=await canvasOf(o.k);if(!c){SKIP.add(o.k);return false}const raw=await window.FM_ID(c);if(!raw)return false;const M=o.la!=null?X.near(o.la,o.lo):null;
  /* the picture, leaned on what's likely there, the same way as the camera's own photo ID */
  let L=raw.filter(x=>SP[x.id]).slice(0,80).map(x=>{const r=M&&M.by.get(+x.id);let pm=1;try{pm=Math.pow(X.plaus(+x.id,null,o.t).mx,.6)}catch(e){}return [+x.id,x.score*(r?.55+.9*r.p:.6)*pm,x.stage||null]});const z=L.reduce((a,b)=>a+b[1],0)||1;L=L.map(x=>[x[0],Math.round(x[1]/z*100)/100,x[2]]).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const rec={t:o.t,at:Date.now(),sp:L};if(o.la!=null){rec.la=o.la;rec.lo=o.lo}if(o.id)rec.id=o.id;if(o.pj){rec.pj=o.pj;/* the best reading is something already counted on that visit: a match, nothing to ask */const pv=((P.get(o.pj)||{}).v||[]).find(v=>(v.ph||[]).includes(o.k));if(pv&&L[0]&&(pv.n||[]).some(e=>+e[0]===L[0][0]))rec.id=L[0][0]}if(!rec.id&&o.any&&L[0]&&o.any.includes(L[0][0]))rec.id=L[0][0];if(o.nmh)rec.nmh=1;
  const old=P.pl().r[o.k];if(old&&(old.ok||old.no)){if(old.ok)rec.ok=old.ok;if(old.no)rec.no=1}
  /* where it sits, only when the picture is of an animal */const sub=rec.id||(L[0]&&L[0][1]>=.3?L[0][0]:0);if(window.FM_CAM.scene&&sub&&SP[sub]&&SP[sub][2]==="a")try{const s=await window.FM_CAM.scene(c);if(s&&s.length)rec.mh=s}catch(e){}
  /* remember what this confirmed species looks like in your own photos. An added photo has to look at least a little like it (it may be of the spot) */
  const yes=rec.ok||rec.id;if(rec.ok)rec.rm=1;if(yes&&window.FM_CAM.remember&&(o.cam||raw.slice(0,12).some(x=>+x.id===yes)))await window.FM_CAM.remember(yes,o.k,c);
  const all=P.pl();all.r[o.k]=rec;P.plPut(all);return true}
const okNow=()=>!document.hidden&&!X.LV&&!paused&&!window.__ngPhotoPause&&(S.spd||0)<.7&&Date.now()>(+localStorage.getItem(OFF)||0);
async function tick(){if(run||!window.FM_CAM||!window.FM_CAM.ready||!okNow())return;if(X.busy()&&!URG)return;const was=window.FM_CAM.loaded;const dk=new Date(Date.now()-4*36e5).toDateString();const eve=new Date().getHours()>=19||new Date().getHours()<4;
  if(window.FM_CAM.memLoad)await window.FM_CAM.memLoad();const Q=queue();if(!Q.length){URG=0;evening(dk,eve);return}
  const old=Q.some(o=>Date.now()-o.t>12*36e5);const daily=localStorage.getItem(DB)!==dk&&(eve||old);if(!was&&!URG&&!daily)return;if(!URG&&daily)localStorage.setItem(DB,dk);const urg=URG;URG=0;run=true;let n=0;
  try{for(const o of Q.slice(0,urg?12:30)){if(!okNow()||X.busy())break;localStorage.setItem(RK,JSON.stringify({k:o.k,t:o.t}));if(await readOne(o))n++;localStorage.removeItem(RK);await new Promise(r=>setTimeout(r,700))}localStorage.setItem("ng-plfail",0)}catch(e){}
  localStorage.removeItem(RK);run=false;
  if(n){const keep=new Map();for(const e of X.LOG)if(!e.miss){if(e.ph)keep.set(e.ph,+e.id);for(const x of e.xph||[])keep.set(x,+e.id)}for(const [k,r] of Object.entries(P.pl().r))if(!keep.has(k)&&(r.id||r.ok))keep.set(k,+(r.ok||r.id));try{await window.FM_CAM.memPrune(keep)}catch(e){}
    P.daily(sN);X.recalc(true);if(CUR&&VW&&VW.classList.contains("full")&&!VW.classList.contains("vis"))open(CUR);try{const j=window.parent!==window&&window.parent.NGF;if(j&&j.rerender)j.rerender()}catch(e){}}
  if(!was&&!X.LV&&window.FM_CAM.release)window.FM_CAM.release();evening(dk,eve)}
function evening(dk,eve){try{if(eve&&localStorage.getItem("ng-dlday")!==dk){localStorage.setItem("ng-dlday",dk);P.daily(sN)}}catch(e){}}
setInterval(()=>{tick().catch(()=>{run=false})},45000);setTimeout(()=>{tick().catch(()=>{run=false})},20000);
/* the drawing waits for the map's first recalc; projects also show before the first GPS fix has settled */
window.NGPM={calc,score,zone,draw,marks,near,cardBtn,open,start,visit,answer,close,tick,queue,readOne,exif,urgent(){URG=1},busy:()=>!!(window.NGFW&&NGFW.isOpen())||!!VW&&(VW.classList.contains("vis")||VW.classList.contains("mid"))||run,pause(b){paused=b?1:0}};
window.__FMT.openProject=id=>open(id);
/* a draft from before a reload is offered again on its project's page */
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&VW)close()});
})();
