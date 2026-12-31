/* Map stops (Dec 30 2026): native plant patches (from the app's own iNaturalist records) and landmarks (OpenStreetMap), plus the ones Roman adds.
   Walk within RANGE of one, open it, and brush the 3D model to gather items for the bag, once a day each. Finds, notes and photos logged inside a
   stop's area show on its page and teach the odds at patches of the same plant and at stops whose areas touch it.
   Stops keep their own markers: the map's marker system isn't touched. Data: fm_stops.js. 3D: stops3d.js, loaded when a stop opens. window.NGST */
(function(){
"use strict";
const X=window.__FMX,DATA=window.FMST;if(!X||!DATA)return;
const {S,SP,LOG,LS,esc,dist,sN,sS,sK,tnow,toast}=X;const $=s=>document.querySelector(s);
const SPIN=15/* radians to gather: about two and a half turns */,RANGE=50,AREA=65,DAYFULL=12,MINE="fm_mystops",DONE="fm_stops";
const KINDS={library:["Library","Check walls and lights by the doors after dark for moths, and planters by day for bees."],little:["Little free library","Look under and behind the box, and around its post, for spiders, earwigs and pill bugs."],park:["Park","Lawn edges, tree trunks and leaf litter hold the most here. Mown grass holds the least."],museum:["Museum or theater","Outdoor walls and lights are good spots for jumping spiders by day and moths at night."],garden:["Garden","Watch one flower for a full minute. More visitors turn up than you'd expect."],center:["Community center","Planters and shaded walls are the first places to check."],station:["Train station","Weedy edges near tracks can be full of small bees, beetles and grasshoppers."],art:["Public art","Look in the cracks and under ledges for spiders and egg cases."],view:["Viewpoint","High, open spots are where some butterflies and dragonflies patrol."],sign:["Trail map board","Boards and posts are favorite places for spiders and paper wasps."],own:["Your stop","A place you added yourself."]};
/* places that cover more ground get a slightly bigger marker */const BIG={park:1,garden:1};
const UNN={art:"Public artwork",view:"Viewpoint",sign:"Trail map board"};
const PLURAL={little:1,art:1,garden:1,park:1,own:1};
const cap=s=>s.replace(/^./,c=>c.toUpperCase());
const today=()=>new Date(tnow()).toDateString();
const day=t=>new Date(t).toLocaleDateString([],{month:"short",day:"numeric"});
const PAR=()=>{try{return window.parent&&window.parent!==window?window.parent:null}catch(e){return null}};
const fx=k=>{try{const p=PAR();const n=p&&p.NGS||window.NGS;if(n)n.fx(k)}catch(e){}};
const calm=()=>{try{return matchMedia("(prefers-reduced-motion:reduce)").matches}catch(e){return false}};

/* ---------- the list ---------- */
let mine=LS.get(MINE,[]),got=LS.get(DONE,{});if(!Array.isArray(mine))mine=[];
const FIX=DATA.p.filter(p=>SP[p[0]]).map(([id,la,lo,n,v,ym])=>({key:"p"+id+"@"+la.toFixed(4)+","+lo.toFixed(4),pl:id,la,lo,n,v,ym,m:id,pn:sN(id),name:sN(id)+" Marker"/* so a stop isn't mistaken for the map's own plant markers */}))
  .concat(DATA.l.map(([k,n,la,lo])=>({key:"l"+k+"@"+la.toFixed(4)+","+lo.toFixed(4),k,la,lo,m:"L:"+k,name:n?cap(n):UNN[k]||KINDS[k][0]})));
let ALL=[];
function rebuild(){ALL=FIX.concat(mine.filter(o=>o&&KINDS[o.k]&&o.la!=null).map(o=>({key:o.id,k:o.k,la:o.la,lo:o.lo,m:"L:"+o.k,name:o.n||KINDS[o.k][0],own:o})));GR.clear();ALL.forEach(s=>{const k=Math.floor(s.la/.002)+"_"+Math.floor(s.lo/.002);if(!GR.has(k))GR.set(k,[]);GR.get(k).push(s)});lk.clear();memo=""}
const GR=new Map(),lk=new Map();
function around(la,lo,r){const out=[],a=Math.ceil(r/221)+0,b=Math.ceil(r/184);const i=Math.floor(la/.002),j=Math.floor(lo/.002);for(let x=i-a;x<=i+a;x++)for(let y=j-b;y<=j+b;y++)for(const s of GR.get(x+"_"+y)||[]){const d=dist(la,lo,s.la,s.lo);if(d<=r)out.push([s,d])}return out.sort((p,q)=>p[1]-q[1])}
/* stops whose areas touch */
const links=s=>{if(!lk.has(s.key))lk.set(s.key,around(s.la,s.lo,AREA*2).filter(x=>x[0]!==s).map(x=>x[0]));return lk.get(s.key)};
const img=s=>"stops/"+(s.pl||s.k)+".webp";
const WX=()=>window.NGWX;/* weather drops (wxdrops.js) use the same markers, page and spin */
const isDone=s=>{if(s.wx)return WX().done(s);const g=got[s.key];return !!(g&&g.t&&new Date(g.t).toDateString()===today())};
const reach=()=>RANGE+Math.min(15,Math.max(0,(S.acc||0)-8)*.5);
const far=s=>S.la==null?1e9:dist(S.la,S.lo,s.la,s.lo);
const inRange=s=>!S.demo&&!(s.wx&&WX().gone(s))&&S.la!=null&&(S.acc==null||S.acc<=60)&&far(s)<=reach();
const on=()=>S.f.stops!==0;

/* ---------- what gets logged around a stop ---------- */
const real=e=>e&&!e.miss&&!e.auto&&!e.dup&&e.la!=null&&SP[e.id];
const findsAt=s=>LOG.filter(e=>real(e)&&dist(e.la,e.lo,s.la,s.lo)<=AREA).sort((a,b)=>b.t-a.t);
/* which animals and fungi were found at which plant's patches, and at which stop */
let memo="",byPlant=new Map(),byStop=new Map();
function learn(){const l=LOG[LOG.length-1],k=LOG.length+"|"+(l?l.t+"|"+l.la:"")+"|"+ALL.length;if(k===memo)return;memo=k;byPlant=new Map();byStop=new Map();
  for(const e of LOG){if(!real(e)||sK(e.id)==="p")continue;for(const [s] of around(e.la,e.lo,AREA)){let m=byStop.get(s.key);if(!m)byStop.set(s.key,m=new Set());m.add(+e.id);if(s.pl){let q=byPlant.get(s.pl);if(!q)byPlant.set(s.pl,q=new Map());let w=q.get(+e.id);if(!w)q.set(+e.id,w=new Set());w.add(s.key)}}}}
function calc(C){C.st=null;learn();if(!byStop.size||S.la==null)return;const M=new Map();const put=(id,v,ic,tx)=>{const o=M.get(id);if(!o||v>o.v)M.set(id,{v,ic,tx})};
  for(const [s] of around(S.la,S.lo,C.R)){if(s.pl){const q=byPlant.get(s.pl);if(q)for(const [id,w] of q){const n=w.size-(w.has(s.key)?1:0);if(n>0)put(id,Math.min(.12,.04+.03*n),"🌿",`You've found it at ${n===1?"another":n+" other"} ${s.pn} patch${n===1?"":"es"}`)}}
    for(const t of links(s)){const m=byStop.get(t.key);if(m)for(const id of m)if(!(byStop.get(s.key)||new Set()).has(id))put(id,.07,"🌿",`You found it at ${t.name}, right next to this area`)}}
  if(M.size)C.st=M}
/* a nudge, never more than 12% */
function score(id,C,p,why){const o=C.st.get(+id);if(!o)return p;why.push([o.ic,o.tx]);return p*(1+o.v)}

/* ---------- markers ---------- */
const MK=new Map();let drawT=0;
function clearAll(){for(const m of MK.values())m.m.remove();MK.clear();ring(null)}
function draw(){const map=X.map;if(!map||!map.getSource)return;if(!on()||map.getZoom()<13.6||S.mode==="drive"||S.drive){clearAll();return}
  const z=map.getZoom(),b=map.getBounds(),c=map.getCenter(),pad=.0006;const max=z<15?26:40;
  const L=around(c.lat,c.lng,Math.min(3200,dist(b.getSouth(),b.getWest(),b.getNorth(),b.getEast())/2+80)).filter(([s])=>s.la>b.getSouth()-pad&&s.la<b.getNorth()+pad&&s.lo>b.getWest()-pad&&s.lo<b.getEast()+pad);
  /* zoomed out, stops that would pile up on each other wait until you zoom in; yours and landmarks go first */
  const gap=z<15?46:z<16?40:0,sh=[],want=new Map();
  /* weather drops always show, on their rainbow circle */let D=[];try{if(WX()){D=WX().list();WX().hello(D)}}catch(e){console.warn("weather drops",e)}for(const s of D)if(s.la>b.getSouth()-pad&&s.la<b.getNorth()+pad&&s.lo>b.getWest()-pad&&s.lo<b.getEast()+pad){want.set(s.key,s);sh.push(map.project([s.lo,s.la]))}for(const [s] of L.sort((p,q)=>(q[0].own?2:q[0].k?1:0)-(p[0].own?2:p[0].k?1:0)||p[1]-q[1])){if(want.size>=max+D.length)break;if(gap){const a=map.project([s.lo,s.la]);if(sh.some(o=>(o.x-a.x)**2+(o.y-a.y)**2<gap*gap))continue;sh.push(a)}want.set(s.key,s)}
  for(const [k,m] of MK)if(!want.has(k)||m.s!==want.get(k)){m.m.remove();MK.delete(k)}
  const box=map.getCanvasContainer();
  for(const [k,s] of want){let m=MK.get(k);if(!m){const el=document.createElement("div");el.className="stopm"+(BIG[s.k]?" big":s.wx?" wxm":"");el.setAttribute("role","button");el.tabIndex=0;el.innerHTML=`<i class="sg"></i><i class="sd"></i><img alt="" src="${img(s)}"><b class="sc"></b>${s.wx?`<b class="wt"></b>`:""}`;const go=e=>{e.stopPropagation();if(e.preventDefault)e.preventDefault();open(k)};el.addEventListener("click",go);el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")go(e)});
      /* a plant marker or a find on the same spot stays visible beside it */
      m={s,el,m:new maplibregl.Marker({element:el,anchor:"bottom",offset:s.pl?[-22,3]:[0,4],pitchAlignment:"viewport",rotationAlignment:"viewport"}).setLngLat([s.lo,s.la]).addTo(map)};
      const f=box.querySelector(".maplibregl-marker:not(.stopm)");if(f)box.insertBefore(el,f);MK.set(k,m)}
    const d=isDone(s),r=inRange(s);const cl=(d?"done":"")+(r?" near":"");if(m.cl!==cl){m.cl=cl;m.el.classList.toggle("done",d);m.el.classList.toggle("near",r);m.el.setAttribute("aria-label",`${s.name}, ${s.wx?"weather drop":"map stop"}${d?", gathered today":r?", in range":""}`)}
    if(s.wx&&d){if(m.tx!==""){m.tx="";m.el.querySelector(".wt").textContent="";m.el.setAttribute("aria-label",`${s.name}, weather drop, gathered`)}}else if(s.wx){const L=WX().left(s.wx),tx=L.badge+(L.soon?"!":"");if(m.tx!==tx){m.tx=tx;const w=m.el.querySelector(".wt");w.textContent=L.badge;w.classList.toggle("soon",L.soon);m.el.setAttribute("aria-label",`${s.name}, weather drop, ${L.big}${r?", in range":""}`)}}}
  const W=[...want.values()];ring(W.filter(s=>!s.wx&&(inRange(s)||V&&V.s===s))[0]||null,z>=16?W:[])}
/* area circles: the markers keep one size at every zoom, so the circle on the ground is what shows how far a stop reaches. Close up, every stop has a
   faint one; the stop you're at gets a stronger one, joined to the ones it touches */
let ringK="";
function ring(s,all){const map=X.map;if(!map)return;all=all||[];all=all.filter(t=>!(t.wx&&isDone(t)));const C=q=>isDone(q)?"#8b46dd":q.wx?"#a04fe0":"#1e88f0";const k=(s?s.key+C(s):"")+"|"+all.map(t=>t.key+C(t)).join();if(k===ringK)return;try{if(!map.getSource("stopr")){if(!s&&!all.length)return;map.addSource("stopr",{type:"geojson",data:{type:"FeatureCollection",features:[]}});map.addLayer({id:"stopr-f",type:"fill",source:"stopr",filter:["==",["geometry-type"],"Polygon"],paint:{"fill-color":["get","c"],"fill-opacity":["get","o"]}});map.addLayer({id:"stopr-l",type:"line",source:"stopr",paint:{"line-color":["get","c"],"line-width":2.5,"line-opacity":["get","l"],"line-dasharray":[.1,2]},layout:{"line-cap":"round"}})}
    const F=[],near=s?links(s):[],P=(q,o,l)=>F.push({type:"Feature",properties:{o,l,c:C(q)},geometry:{type:"Polygon",coordinates:[X.circ(q.la,q.lo,q.wx?RANGE:AREA,40)]}});
    for(const t of new Set([...all,...near]))if(t!==s)P(t,t.wx?.1:.05,t.wx?.7:.35);if(s){P(s,.13,.8);for(const t of near)F.push({type:"Feature",properties:{o:0,l:.8,c:"#1e88f0"},geometry:{type:"LineString",coordinates:[[s.lo,s.la],[t.lo,t.la]]}})}
    map.getSource("stopr").setData({type:"FeatureCollection",features:F});ringK=k}catch(e){}}
const later=()=>{clearTimeout(drawT);drawT=setTimeout(()=>{try{draw()}catch(e){console.warn("stops",e)}},120)};
let hooked=false,buzz=new Set();
function near(){hook();later();if(!on())return;const N=S.la==null?[]:around(S.la,S.lo,120);if(S.la!=null)for(const m of MK.values())if(m.s.wx&&far(m.s)<150)N.push([m.s]);for(const [s] of N){const r=inRange(s);if(r&&!buzz.has(s.key)){buzz.add(s.key);if(!isDone(s)&&!document.hidden)try{navigator.vibrate&&navigator.vibrate(18)}catch(e){}}else if(!r&&far(s)>reach()+25)buzz.delete(s.key)}if(V)V.range()}
function hook(){if(hooked||!X.map)return;hooked=true;X.map.on("moveend",later);if(X.map.loaded())later();else X.map.once("idle",later)}

/* ---------- the page of one stop ---------- */
let V=null;
const thumb=id=>{const c=X.thumbCss(id);return `<span class="th" style="${c||""}">${c?"":X.gEm(id)}</span>`};
const REL=Object.assign({},X.RELW,{host:"its caterpillars eat it",nectar:"visits the flowers"});
function guests(id){const out=[];const M=S.lastCalc&&S.lastCalc.by;for(const b in SP){if(SP[b][2]!=="a")continue;for(const h of SP[b][9]||[])if(+h[0]===id){const r=M&&M.get(+b);out.push([+b,h[1],r?r.p:0,h[1]==="host"||h[1]==="gall"?1:0]);break}}return out.sort((a,b)=>b[2]-a[2]||b[3]-a[3]).slice(0,5)}
const SKY=`<svg class="sthill" viewBox="0 0 390 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60c70-42 140-28 210-8s120 8 180-18v86H0z" class="h1"/><path d="M0 84c80-24 150-6 230-10s110-18 160-8v54H0z" class="h2"/></svg>`;
const PET=12;const petals=()=>`<svg class="stpet" viewBox="-60 -60 120 120" aria-hidden="true">${Array.from({length:PET},(_,i)=>`<g transform="rotate(${i*360/PET})"><path d="M0-34c7-6 7-17 0-22-7 5-7 16 0 22z"/></g>`).join("")}</svg>`;
function close(){if(!V)return;const v=V;V=null;try{sweep(v)}catch(e){console.warn("stop bubbles",e)}try{v.gl&&v.gl.dispose()}catch(e){}v.dead=true;v.el.remove();ringK="?";later()}
function open(key){const s=ALL.find(x=>x.key===key)||(WX()&&WX().find(key));if(!s)return;close();fx("tap");const el=document.createElement("div");el.id="stv";el.className=(document.body.dataset.light==="night"||s.wx==="night"?"night":"")+(s.wx?" wxp wx-"+s.wx:"");el.setAttribute("role","dialog");el.setAttribute("aria-label",s.name);
  el.innerHTML=`<div class="stsc">${SKY}<img class="stph" alt="" src="${img(s)}"><canvas></canvas><button type="button" class="stx" aria-label="Close">✕</button>${s.wx?`<div class="wtp" hidden><b></b><small></small></div>`:""}<div class="stt"><h2>${esc(s.name)}</h2><p>${s.pl?`<i>${esc(sS(s.pl))}</i> · native plant stop`:s.wx?esc(WX().KIND[s.wx].s):esc(KINDS[s.k][0])}</p></div><div class="stm"></div><div class="stfly" aria-live="polite"></div></div><div class="stb"></div>`;
  document.body.appendChild(el);const v=V={s,el,k:0,gl:null,busy:false};const cv=el.querySelector("canvas");el.querySelector(".stx").onclick=close;
  v.range=()=>{const st=v.bub&&v.bub.size?"pop":isDone(s)?"done":s.wx&&WX().gone(s)?"gone":inRange(s)?"in":"out";const d=Math.round(Math.max(0,far(s)-RANGE));const tx=st+(st==="out"?S.demo||S.la==null?"x":d:"")+(v.got?"g":"")+(v.plain?"p":"");if(v.tx===tx)return;v.tx=tx;meter(v,st,d)};
  if(isDone(s))el.classList.add("used");v.range();body(v);later();if(s.wx){const w=el.querySelector(".wtp"),tick=()=>{if(v.dead||V!==v){clearInterval(v.tk);return}v.range();const off=isDone(s)||WX().gone(s);w.hidden=off;if(off)return;const L=WX().left(s.wx);w.firstChild.textContent=L.big;w.lastChild.textContent=L.sub;w.classList.toggle("soon",L.soon)};tick();v.tk=setInterval(tick,1e3)}
  window.NGS3Load=window.NGS3Load||new Promise((ok,no)=>{const j=document.createElement("script");j.src="stops3d.js?v=4";j.onload=()=>ok();j.onerror=()=>{window.NGS3Load=null;j.remove();no()};document.head.appendChild(j)});
  window.NGS3Load.then(()=>v.dead?null:window.NGS3.view(cv,s.m,{lost(){flat(v)},spin(a){v.spin(a)},mote:{rain:"#8fd0ee",storm:"#ffe35a",night:"#d9ccff",frost:"#ffffff",fog:"#eef6f8",cloud:"#ffffff"}[s.wx]||(s.pl?"#ffe08a":"#f6b45a")})).then(g=>{if(!g)return;if(v.dead){g.dispose();return}v.gl=g;el.classList.add("live")}).catch(e=>{console.warn("stop 3D",e);flat(v)});
  /* spinning: swipe left or right, or flick it and let it run. Every turn shakes something loose; up and down only scrolls the page */
  let px=0,x0=0,y0=0,down=false,lock=false,told=false,trail=[],hum=0;const sc=el.querySelector(".stsc");
  v.spin=a=>{if(isDone(s)||!inRange(s)||v.busy)return;const n=Math.floor(v.k*PET);v.k=Math.min(1,v.k+a/SPIN);if(Math.floor(v.k*PET)>n){fill(v);if(v.gl)v.gl.motes(4);try{navigator.vibrate&&navigator.vibrate(6)}catch(_){}if(++hum%2)fx("bubble")}if(v.k>=1)gather(v)};
  sc.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;down=true;lock=isDone(s);told=false;px=x0=e.clientX;y0=e.clientY;trail=[[e.timeStamp,px]];if(v.gl)v.gl.hold();try{sc.setPointerCapture(e.pointerId)}catch(_){}});
  sc.addEventListener("pointermove",e=>{if(!down)return;/* gathered: it only leans a little to each side, then locks and says why */if(lock){const d=e.clientX-x0;if(v.gl)v.gl.lock(d);if(!told&&Math.abs(d)>45){told=true;locked(v)}return}const dx=e.clientX-px;px=e.clientX;trail.push([e.timeStamp,px]);while(trail.length>2&&e.timeStamp-trail[0][0]>90)trail.shift();if(v.gl)v.gl.drag(dx)});
  const up=e=>{if(!down)return;down=false;if(lock){if(v.gl){v.gl.lock(null);v.gl.fling(0)}return}const a=trail[0],dt=e.timeStamp-a[0];/* a finger that stopped before lifting doesn't throw it */const sp=dt>8&&e.timeStamp-trail[trail.length-1][0]<70?(px-a[1])/dt*1000:0;if(v.gl){v.gl.fling(sp);if(e.type==="pointerup"&&Math.hypot(px-x0,e.clientY-y0)<6){v.gl.act();v.gl.motes(3)}}};sc.addEventListener("pointerup",up);sc.addEventListener("pointercancel",up)}
/* no 3D on this phone right now: the picture stays, and a button gathers */
function flat(v){if(v.dead)return;v.gl=null;v.plain=true;v.el.classList.remove("live");v.tx="";v.range()}
function meter(v,st,d){const m=v.el.querySelector(".stm");m.className="stm "+st;
  if(st==="done")m.innerHTML=`<span class="stok">✓</span><b>${v.got||v.s.wx?"Gathered":"Gathered today"}</b><small>${v.s.wx?"New ones turn up at "+WX().until():"Fresh again tomorrow"}</small>`;
  else if(st==="pop")m.innerHTML=`<b>Pop the bubbles</b><small>Or close this to collect them all</small>`;
  else if(st==="gone")m.innerHTML=`<b>This one has faded</b><small>The weather moved on. More will turn up</small>`;
  else if(st==="in"){m.innerHTML=petals()+(v.plain||calm()?`<button type="button" class="stgo">Gather</button>`:`<b>Give it a spin</b><small>Flick left or right to gather</small>`);const b=m.querySelector(".stgo");if(b)b.onclick=()=>gather(v);fill(v)}
  else{const w=S.demo||S.la==null?"Turn on your location to gather here":S.acc>60?"Waiting for a better GPS signal":`Walk ${d>=1000?(d/1000).toFixed(1)+" km":Math.max(1,d)+" m"} closer to gather`;m.innerHTML=`<b>${w}</b><small>Flick to spin it, tap to see it move</small>`}}
function locked(v){if(v.bub&&v.bub.size)return;fx("fail");try{navigator.vibrate&&navigator.vibrate([18,40,18])}catch(e){}const sc=v.el.querySelector(".stsc");let d=sc.querySelector(".sterr");if(d)d.remove();d=document.createElement("div");d.className="sterr";d.setAttribute("role","alert");
  d.innerHTML=`<b>Already gathered</b>${v.s.wx?`Try a new drop after ${WX().until()}.`:"Try again tomorrow."}`;sc.appendChild(d);clearTimeout(v.et);v.et=setTimeout(()=>d.remove(),2400)}
function fill(v){const n=Math.floor(v.k*PET+.001);v.el.querySelectorAll(".stpet g").forEach((g,i)=>g.classList.toggle("on",i<n))}
function gather(v){const s=v.s;if(v.busy||isDone(s)||!inRange(s))return;v.busy=true;const P=PAR();const B=P&&P.NGBag;if(!B||!B.grant){v.busy=false;v.k=0;fill(v);toast("Open the map from inside the app to gather items");return}
  let r={xp:0,got:[]},t=tnow();
  if(s.wx){try{r=WX().gather(s,B)||r}catch(e){console.error("weather drop",e)}}
  else{got=LS.get(DONE,{});const g=got[s.key]||{n:0};const n0=Object.values(got).filter(x=>x.t&&new Date(x.t).toDateString()===today()).length;g.n++;g.t=tnow();got[s.key]=g;t=g.t;LS.set(DONE,got);
  try{r=B.grant({src:s.pl?`a ${s.pn} patch`:s.name,why:"Map stop",xp:s.pl?8:5,items:n0<DAYFULL||Math.random()<.5?1:0,weights:s.pl?[82,17,1]:[85,15,0],seed:s.pl?.05:.03,plant:1})}catch(e){console.error("stop reward",e)}}
  try{const W=P.__FJ&&P.__FJ.WALK;if(W){W.stopL=W.stopL||[];W.stopL.push({t,la:s.la,lo:s.lo,n:s.name,i:s.pl||s.k,sub:r.got.map(x=>B.name(x)).join(", ")||`+${r.xp} XP`});W.xp=(W.xp||0)+r.xp}}catch(e){}
  try{if(P.fjWR)P.fjWR(s.wx?"🌈":"🌼",s.name)}catch(e){}
  v.got=true;if(v.gl){v.gl.act();v.gl.motes(26)}fx("open");shoot(v,r,B);v.el.classList.add("used");v.range();setTimeout(()=>{if(!v.dead)body(v)},500);later()}

/* ---------- what you got: bubbles shoot out of the model, float and wait to be popped. Everything is already saved when they appear, so closing the
   page (or the app) never loses any; closing just pops the rest at once. Each one shows for a moment at the top right ---------- */
function icon(x,B){if(x.ty==="xp")return `<span class="stxp">+${x.n}<small>XP</small></span>`;if(x.ty==="item"){try{return `<img alt="" src="${esc(B.pic(x.k))}">`}catch(e){}}return x.ty==="seed"?'<span class="stseed"></span>':x.ty==="egg"?'<span class="stseed e"></span>':'<span class="stxp">★</span>'}
const label=(x,B)=>x.ty==="xp"?`+${x.n} XP`:B.name(x);
/* the XP comes in a few small bubbles that add up to the total */
function split(n){const k=n>=8?3:n>=4?2:n?1:0,o=[];for(let i=k;i>0;i--){const a=Math.ceil(n/i);o.push({ty:"xp",n:a});n-=a}return o}
function shoot(v,r,B){const f=v.el.querySelector(".stfly"),L=r.got.concat(split(r.xp)),n=L.length,still=calm()||!f.animate;v.bub=new Map();f.innerHTML="";const W=f.clientWidth,H=f.clientHeight;
  L.forEach((x,i)=>{const b=document.createElement("button"),big=x.ty!=="xp";b.type="button";b.className="stbub"+(big?" big":"");b.dataset.b="1";b.setAttribute("aria-label","Collect "+label(x,B));b.innerHTML=`<span class="fl" style="animation-delay:${-i*.7}s;animation-duration:${3+i%3*.5}s"><em>${icon(x,B)}</em>${big?`<b>${esc(label(x,B))}</b>`:""}</span>`;
    const a=(i/n)*2*Math.PI-Math.PI/2,x0=n===1?0:Math.cos(a)*.31,y0=n===1?-.12:Math.sin(a)*.2;b.style.left=(50+x0*100)+"%";b.style.top=(47+y0*100)+"%";f.appendChild(b);v.bub.set(b,x);
    if(!still){/* out of the middle of the model, up and over, a little too far, then back */const dx=-x0*W,dy=(.06-y0)*H,t=q=>`translate(-50%,-50%) translate(${q[0]}px,${q[1]}px) scale(${q[2]})`;
      b.animate([{transform:t([dx,dy,.1]),opacity:0,easing:"cubic-bezier(.15,.7,.4,1)"},{transform:t([dx*.35,dy*.3-70,.85]),opacity:1,offset:.45,easing:"ease-in-out"},{transform:t([-dx*.1,14,1.12]),offset:.76,easing:"ease-out"},{transform:t([0,0,1])}],{duration:760,delay:120+i*120,fill:"backwards"});setTimeout(()=>{if(!v.dead)fx("bubble")},140+i*120)}
    b.onclick=e=>{e.stopPropagation();pop(v,b,B)}})}
function pop(v,b,B){const x=v.bub.get(b);if(!x)return;v.bub.delete(b);fx(x.ty==="xp"?"pop":"xp");try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}
  b.disabled=true;b.classList.add("pop");if(!calm()&&b.animate){const r=b.getBoundingClientRect(),e=b.querySelector("em");e.animate([{transform:"none",opacity:1},{transform:`translate(${innerWidth-44-r.left-r.width/2}px,${90-r.top-r.height/2}px) scale(.35)`,opacity:.2}],{duration:380,easing:"cubic-bezier(.5,0,.8,.6)",fill:"forwards"})}
  setTimeout(()=>b.remove(),400);tell(x,B,calm()?0:260);v.range()}
/* the list at the top right. It sits outside the page, so it stays up when the page closes */
function tell(x,B,wait){let box=$("#stgets");if(!box){box=document.createElement("div");box.id="stgets";box.setAttribute("role","status");document.body.appendChild(box)}
  setTimeout(()=>{const d=document.createElement("div");d.innerHTML=`<i>${x.ty==="xp"?'<span class="stxp">★</span>':icon(x,B)}</i><b>${esc(label(x,B))}</b>`;box.appendChild(d);setTimeout(()=>{d.classList.add("bye");setTimeout(()=>{d.remove();if(!box.childElementCount)box.remove()},300)},2400)},wait||0)}
function sweep(v){if(!v.bub||!v.bub.size)return;const L=[...v.bub.values()],B=PAR()&&PAR().NGBag;v.bub.clear();if(!B)return;const xp=L.reduce((a,x)=>a+(x.ty==="xp"?x.n:0),0),O=L.filter(x=>x.ty!=="xp");if(xp)O.push({ty:"xp",n:xp});O.forEach((x,i)=>tell(x,B,i*160));fx("xp")}

function body(v){const s=v.s,b=v.el.querySelector(".stb"),y=v.el.scrollTop;if(s.wx){b.innerHTML=`<div class="stact"><button type="button" data-a="trk">Track it</button></div>`+WX().body(s,esc);b.querySelector("[data-a]").onclick=()=>{close();X.trackSet({la:s.la,lo:s.lo,n:s.name,key:"T"+s.key});S.follow=true;toast("Tracking "+s.name)};v.el.scrollTop=y;return}const F=findsAt(s),seen=new Map();for(const e of F)if(!seen.has(e.id))seen.set(e.id,e);const L=links(s),g=got[s.key];const G=s.pl?guests(s.pl):[];
  const ob=s.pl?(X.peakTxt(s.pl)||""):"";const near=!s.pl&&around(s.la,s.lo,400).filter(x=>x[0].pl).slice(0,3)||[];
  const notes=F.filter(e=>e.note).slice(0,3),ph=F.filter(e=>e.ph||(e.xph&&e.xph.length)).slice(0,8);
  b.innerHTML=`<div class="stact"><button type="button" data-a="log">Log a find here</button>${s.pl?`<button type="button" data-a="see">I can see it</button>`:""}<button type="button" data-a="trk">Track it</button></div>
   <section><h3>${s.pl?"About this patch":"About this place"}</h3><p>${s.pl?`${esc(s.pn)} was logged ${s.n===1?"once":s.n+" times"} within about 45 m of here on iNaturalist, most recently in ${ymT(s.ym)}. ${s.v>1?"It keeps being seen, so it's a good bet it's still here.":"Is it still here? Tell the map if you see it."}`:esc(KINDS[s.k][1])}</p>${ob?`<p class="sts">Most often logged in ${esc(ob)}.</p>`:""}${s.pl===51080?`<p class="stw"><b>Poison oak causes a rash.</b> Look, but don't touch any part of it.</p>`:s.pl===58331?`<p class="stw"><b>Every part of sacred datura is poisonous.</b> Look, but don't touch your eyes or mouth after handling it.</p>`:""}</section>
   <section><h3>Found around here <small>${seen.size?`${seen.size} species`:""}</small></h3>${seen.size?`<div class="stfs">${[...seen.values()].slice(0,12).map(e=>`<button type="button" data-sp="${e.id}">${thumb(e.id)}<b>${esc(sN(e.id))}</b><small>${day(e.t)}</small></button>`).join("")}</div>`:`<p class="sts">Nothing yet. Finds, notes and photos you log within ${AREA} m show up here and help the map learn this spot.</p>`}
    ${ph.length?`<div class="stphs">${ph.map((e,i)=>`<button type="button" data-ph="${i}" aria-label="Your photo of ${esc(sN(e.id))}"></button>`).join("")}</div>`:""}${notes.map(e=>`<p class="stn">“${esc(e.note)}” <small>${esc(sN(e.id))}, ${day(e.t)}</small></p>`).join("")}</section>
   ${G.length?`<section><h3>Check it for</h3><div class="stl">${G.map(x=>`<button type="button" data-sp="${x[0]}">${thumb(x[0])}<span><b>${esc(sN(x[0]))}</b><small>${esc(REL[x[1]]||"uses it")}${x[2]>=.28?" · "+esc(X.oddsTxt(x[2]).toLowerCase()):""}</small></span></button>`).join("")}</div></section>`:""}
   ${L.length?`<section><h3>Touches ${L.length===1?"another stop":L.length+" other stops"}</h3><p class="sts">Their areas meet, so what you find at one also raises the odds a little at the next.</p>${rows(L.slice(0,4))}</section>`:""}
   ${near.length&&!L.length?`<section><h3>Native patches nearby</h3>${rows(near.map(x=>x[0]))}</section>`:""}
   <div class="stft">${s.pl?`<button type="button" data-a="card">Open the ${esc(s.pn)} card</button>`:""}${s.own?`<button type="button" data-a="edit">Rename or move</button><button type="button" class="rm" data-a="del">Remove this stop</button>`:""}${g&&g.n?`<p>You've gathered here ${g.n===1?"once":g.n+" times"}.</p>`:""}${!s.pl&&!s.own?`<p>Place from © OpenStreetMap contributors</p>`:""}</div>`;
  b.querySelectorAll("[data-sp]").forEach(x=>x.onclick=()=>X.openInfo(+x.dataset.sp));b.querySelectorAll("[data-st]").forEach(x=>x.onclick=()=>open(x.dataset.st));
  b.querySelectorAll("[data-ph]").forEach(x=>{const e=ph[+x.dataset.ph];Promise.resolve(e.ph?X.photoURL(e.ph):X.xphURL(e.xph[0])).then(u=>{if(!u){x.remove();return}x.style.backgroundImage=`url("${u}")`;x.onclick=()=>X.viewPhoto(u,sN(e.id))}).catch(()=>x.remove())});
  b.querySelectorAll("[data-a]").forEach(x=>x.onclick=()=>{const a=x.dataset.a;const la=S.la!=null&&far(s)<=AREA*1.5&&!S.demo?S.la:s.la,lo=la===s.la?s.lo:S.lo;
    if(a==="log"){close();X.openLogSheet(la,lo);$("#card").classList.remove("hidden")}else if(a==="see"){close();X.confirmLog(s.pl,la,lo,X.near(la,lo));$("#card").classList.remove("hidden")}
    else if(a==="trk"){close();X.trackSet({la:s.la,lo:s.lo,n:s.name,key:"T"+s.key});S.follow=true;toast("Tracking "+s.name)}else if(a==="card")X.openInfo(s.pl);
    else if(a==="edit"){close();placer(s.own)}else if(a==="del"){if(!x.dataset.sure){x.dataset.sure=1;x.textContent="Tap again to remove it";return}mine=mine.filter(o=>o.id!==s.own.id);LS.set(MINE,mine);rebuild();close();toast("Stop removed. Your finds there are kept")}});v.el.scrollTop=y}
const rows=L=>`<div class="stl">${L.map(t=>`<button type="button" data-st="${esc(t.key)}"><img alt="" src="${img(t)}"><span><b>${esc(t.name)}</b><small>${t.pl?"native plant stop":esc(KINDS[t.k][0].toLowerCase())}${isDone(t)?" · gathered today":""}</small></span></button>`).join("")}</div>`;
const MO=["January","February","March","April","May","June","July","August","September","October","November","December"];const ymT=ym=>MO[ym%100-1]+" "+(2000+Math.floor(ym/100));

/* ---------- adding your own: slide the map under the pin, choose a kind, place ---------- */
let PL=null;
function placer(o,la,lo){if(!X.map)return;done();const map=X.map;let k=o?o.k:"little";const pin=document.createElement("div");pin.id="stpin";const bar=document.createElement("div");bar.id="stbar";document.body.append(pin,bar);PL={pin,bar};S.follow=false;const b=$("#btnMe");if(b)b.classList.remove("on");
  const c=o?[o.lo,o.la]:la!=null?[lo,la]:S.la!=null?[S.lo,S.la]:null;/* the spot goes under the pin, not mid-screen, so saving without sliding leaves it exactly there */if(c){const r=pin.getBoundingClientRect(),q=map.getContainer().getBoundingClientRect();map.easeTo({center:c,offset:[0,r.bottom-q.top-q.height/2],zoom:Math.max(17.5,map.getZoom()),duration:500})}
  bar.innerHTML=`<h3>${o?"Rename or move your stop":"Add a stop"}</h3><p>Slide the map until the pin is on the real spot.</p><div class="stk">${Object.keys(PLURAL).map(x=>`<button type="button" data-k="${x}"><img alt="" src="stops/${x}.webp"><span>${x==="own"?"Other":esc(KINDS[x][0])}</span></button>`).join("")}</div><input type="text" maxlength="40" placeholder="Name (optional)" aria-label="Name"><div class="stba"><button type="button" class="no">Cancel</button><button type="button" class="ok">${o?"Save":"Place stop"}</button></div>`;
  const paint=()=>{bar.querySelectorAll("[data-k]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.k===k));pin.innerHTML=`<i class="sd"></i><img alt="" src="stops/${k}.webp"><i class="tip"></i>`};paint();bar.querySelectorAll("[data-k]").forEach(x=>x.onclick=()=>{k=x.dataset.k;paint()});const inp=bar.querySelector("input");inp.value=o&&o.n||"";
  bar.querySelector(".no").onclick=done;bar.querySelector(".ok").onclick=()=>{const r=pin.getBoundingClientRect(),q=map.getContainer().getBoundingClientRect(),ll=map.unproject([r.left+r.width/2-q.left,r.bottom-q.top]);const hit=around(ll.lat,ll.lng,35).filter(x=>!o||x[0].key!==o.id)[0];if(hit&&!hit[0].pl){toast(`${hit[0].name} is already a stop here`);return}
    const n=inp.value.trim();mine=LS.get(MINE,[]);if(o){const t=mine.find(x=>x.id===o.id);if(t)Object.assign(t,{k,n,la:+ll.lat.toFixed(6),lo:+ll.lng.toFixed(6)})}else mine.push({id:"m"+Date.now().toString(36),k,n,la:+ll.lat.toFixed(6),lo:+ll.lng.toFixed(6),t:tnow()});
    LS.set(MINE,mine);rebuild();done();if(!on()){S.f.stops=1;saveF()}draw();fx("tap");toast(o?"Stop saved":"Stop added. It's yours to gather from every day")}}
function done(){if(!PL)return;PL.pin.remove();PL.bar.remove();PL=null}
const saveF=()=>{try{X.saveF()}catch(e){}};

/* ---------- panel switch and add buttons ---------- */
(function(){const c=$("#fStops");if(c){c.checked=on();c.onchange=e=>{S.f.stops=e.target.checked?1:0;saveF();draw()}}const a=$("#addStop");if(a)a.onclick=()=>{const x=$("#panelX");if(x)x.click();placer()}})();
function cardBtn(la,lo){const card=$("#card");if(!card||card.querySelector(".stab"))return;const b=document.createElement("button");b.type="button";b.className="btn ghost zbtn stab";b.textContent="🌼 Add a map stop here";b.onclick=e=>{e.stopPropagation();X.pinOff();X.closeCard();placer(null,la,lo)};const z=[...card.querySelectorAll(".zbtn")].pop();if(z)z.after(b)}
window.addEventListener("storage",e=>{if(e.key===DONE)got=LS.get(DONE,{});else if(e.key===MINE){mine=LS.get(MINE,[]);rebuild()}else return;later()});
rebuild();hook();
window.NGST={calc,score,draw:later,near,open,close,placer,cardBtn,busy:()=>!!(V||PL),get ALL(){return ALL},around,links,findsAt,RANGE,AREA,_v:()=>V,_draw:draw};
})();
