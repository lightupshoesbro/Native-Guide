/* Notes and photos that teach the app (Dec 30 2026). Shared by the journal and the Field Map; loads after notes.js and projects.js.
   notes.js reads the notes (NGN.extract, NGN.facts); this file does three things with that:
   - species Roman adds himself: a name in a note that the app doesn't have is matched on iNaturalist, he confirms the match, and it becomes a normal species
     (list, card, map odds, links). Saved in fj-myspecies, so it syncs and is in backups. Put into the data before the pages draw.
   - the questions a note raises: "is this the tree you meant?", "log the brown widow too?"  Nothing is added or logged without a tap.
   - the look back: what each new or edited note taught, and links between species that also nudge the map's odds. */
(function(){
"use strict";
const KEY="fj-myspecies",DIS="fj-mydis",API="https://api.inaturalist.org/v1/";
const LSget=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const LSset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const N=()=>window.NGN;const FJ=()=>{try{return window.__FJ||(window.parent!==window&&window.parent.__FJ)||null}catch(e){return null}};
const MAP=!!window.FM;/* running inside the Field Map page */
const store=()=>{const o=LSget(KEY,null);return o&&o.sp?Object.assign({v:1,alias:{}},o):{v:1,sp:{},alias:{}}};
const okId=i=>/^\d+$/.test(String(i));
/* the field areas' box, as the map uses it */
const BOX=[34.10,-118.61,34.32,-118.36],CELL={la0:341200,lo0:-1186000,w:2400};
/* the scripts tell the camera and the odds which plants a bug was found on */
const base=location.pathname.replace(/[^/]*$/,"");const ROOT=/\/map\/$/.test(base)?"../":"";

/* ---------- putting added species into the data ---------- */
function toFJ(D){if(!D||!D.sp)return 0;let n=0;for(const [id,r] of Object.entries(store().sp)){if(!okId(id)||D.sp[id]&&!D.sp[id].my)continue;/* the app has it now, built in */
    const nw=!D.sp[id];D.sp[id]=Object.assign({n:r.n||"",s:r.s,k:r.k,cl:r.cl||"",o:r.o||"",f:r.f||"",g:r.g||"",l:r.l||"",fd:r.fd||"",w:r.w||"",ab:r.ab||"",wu:r.wu||"",tip:"",x:"",p:"",i:r.intro?1:0,gl:r.gl||0,my:1,id:+id},r.intro?{inz:0}:{},r.pu?{pu:r.pu,pa:r.pa||""}:{});
    for(const L of [D.rec,D.unc,D.intro||{}])for(const k in L)if(!nw||r.k===k.slice(-1)){const i=L[k].findIndex(x=>x[0]===+id);if(i>=0)L[k].splice(i,1)}
    for(const [a,v0] of Object.entries(r.ar||{})){const v=nums(v0);const key=a+r.k;if(r.intro){if(D.intro&&D.intro[key])D.intro[key].push([+id,v[0],r.c])}else if(v[0]>=3){if(D.rec[key])D.rec[key].push([+id,3,v[0],r.c,v[1],"",r.pk==null?-1:r.pk])}else if(D.unc[key])D.unc[key].push([+id,v[0],r.c])}n++}
  return n}
function toFM(F){if(!F||!F.sp)return 0;let n=0;for(const [id,r] of Object.entries(store().sp)){if(!okId(id)||F.sp[id]&&!F.my?.[id])continue;(F.my=F.my||{})[id]=1;
    F.sp[id]=[r.n||r.s,r.s,r.k,r.grp||(r.k==="p"?"plant":r.k==="f"?"fungus":"oth"),r.f||"",r.c||"",-1,r.intro?1:0,r.w||"",(r.hosts||[]).filter(h=>F.sp[h[0]]),r.l||""];if(r.pu)F.sp[id][11]=r.pu.replace(/\/medium\./,"/square.");
    if(r.pt)F.pt[id]=r.pt;if(nums(r.obs).length)F.obs[id]=nums(r.obs);if(nums(r.mh).some(x=>x))F.mh[id]=nums(r.mh);
    for(const [a,v0] of Object.entries(r.ar||{}))if(F.rec[a]){const v=nums(v0);F.rec[a][id]=[v[0],v[1],r.pk==null?0:Math.max(0,r.pk),3]}n++}
  return n}
/* what your notes say a bug lives on or shelters under becomes a gentle hint for the map: it's likelier near that plant. Never a "needs this plant" rule. */
function hostsFM(F){if(!F||!N()||!N().facts)return;let L=[];try{L=N().facts()}catch(e){return}
  for(const f of L){if(!/^(on|shelter|eat)$/.test(f.r)||!f.s.id||!f.o.id||f.sure<.5)continue;const s=F.sp[f.s.id],o=F.sp[f.o.id];if(!s||!o||s[2]!=="a"||o[2]!=="p")continue;if(!Array.isArray(s[9]))s[9]=[];if(!s[9].some(h=>+h[0]===f.o.id))s[9].push([f.o.id,"near"])}}

/* ---------- looking a name up ---------- */
async function getJ(u){const c=new AbortController();const t=setTimeout(()=>c.abort(),20000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw new Error("http "+r.status);return await r.json()}finally{clearTimeout(t)}}
const ICON={Plantae:"p",Fungi:"f",Insecta:"a",Arachnida:"a",Mollusca:"a",Animalia:"a",Protozoa:"f"};
const BUGS=/^(47120|47115|47491)$/;/* arthropods, molluscs, segmented worms */
const kindOf=t=>{const A=(t.ancestor_ids||[]).map(String);return t.iconic_taxon_name==="Plantae"?"p":t.iconic_taxon_name==="Fungi"||t.iconic_taxon_name==="Protozoa"?"f":A.some(a=>BUGS.test(a))?"a":""};
/* names people use here for it ("Carrotwood" for iNaturalist's "Tuckeroo") */const alt=id=>{const x=(window.NGX||[]).find(y=>y[0]===+id);return x?String(x[1]).split("|").filter(Boolean):[]};
const opt=(t,n,matched)=>({id:t.id,alt:alt(t.id),n:t.preferred_common_name||"",s:t.name,k:kindOf(t),ph:t.default_photo&&(t.default_photo.square_url||t.default_photo.url)||"",cnt:n||0,m:matched||"",have:!!(N()&&N().nm(t.id))});
/* species that fit a name. A family or genus word ("soapberry") lists its species seen in LA County, the most common first */
async function lookup(q,kind){q=String(q||"").replace(/\b(trees?|bush(es)?|shrubs?|plants?|vines?)\b/gi," ").replace(/\s+/g," ").trim()||q;const out=[];const seen=new Set();const add=(t,n,m)=>{const o=opt(t,n,m);if(!o.k||kind&&o.k!==kind||seen.has(o.id))return;seen.add(o.id);out.push(o)};
  const loc="&locale=en&preferred_place_id=14";const j=await getJ(API+"taxa/autocomplete?per_page=12&q="+encodeURIComponent(q)+loc);const R=(j.results||[]).filter(t=>t.is_active!==false);
  const exact=t=>[t.name,t.preferred_common_name,t.matched_term].some(x=>x&&x.toLowerCase()===q.toLowerCase());
  const best=t=>[t.name,t.preferred_common_name].some(x=>x&&x.toLowerCase()===q.toLowerCase());const oneName=!R.some(t=>t.rank!=="species"&&exact(t));for(const t of R)if(t.rank==="species"&&(best(t)||oneName&&exact(t)))add(t,0,t.matched_term);
  const up=R.filter(t=>/^(genus|family|subfamily|tribe)$/.test(t.rank)&&(!kind||kindOf(t)===kind)).sort((a,b)=>b.rank_level-a.rank_level).slice(0,2);
  for(const t of up){try{const c=await getJ(API+`observations/species_counts?taxon_id=${t.id}&place_id=962&per_page=8&hrank=species&lrank=species${loc}`);for(const x of c.results||[])add(x.taxon,x.count,t.preferred_common_name||t.name)}catch(e){}}
  for(const t of R)if(t.rank==="species")add(t,0,t.matched_term);
  return out.slice(0,10)}

/* ---------- adding a species: everything public records have on it ---------- */
const RANKS={class:"cl",order:"o",family:"f",genus:"g"};
/* the app's own species closest to it lend the parts that hold for the whole group: list category, family line, map group, plant shape */
function kin(r){const D=FJ()&&FJ().D;const F=window.FM||(()=>{try{const w=document.getElementById("mapFr");return w&&w.contentWindow&&w.contentWindow.FM}catch(e){return null}})();const out={};if(!D)return out;const S=Object.values(D.sp).filter(s=>s.k===r.k&&!s.my);
  const mode=(L,fn)=>{const c={};for(const s of L){const v=fn(s);if(v)c[v]=(c[v]||0)+1}return Object.entries(c).sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]||""};
  const cat={};for(const src of [D.rec,D.intro||{},D.unc])for(const k in src)if(k.slice(-1)===r.k)for(const x of src[k]){const c=src===D.rec?x[3]:x[2];if(c&&!cat[x[0]])cat[x[0]]=c}
  const G=S.filter(s=>s.g===r.g),Fa=S.filter(s=>s.f===r.f),O=S.filter(s=>s.o===r.o);
  const near=G.length?G:Fa;/* a garden or street plant has no wild habitat here */out.c=r.k==="p"&&r.em!=="native"&&r.em!=="endemic"?"":mode(near,s=>cat[s.id])||mode(O,s=>cat[s.id])||{a:"G",p:"O",f:"G"}[r.k];
  /* wording only from the same genus or family, never from a wider group */out.l=mode(r.k==="p"?G:near,s=>s.l)||"";out.fd=r.k==="a"?mode(near,s=>s.fd):"";out.w=r.k==="a"?mode(near,s=>s.w):"";
  if(F){const g=i=>F.sp[i]&&F.sp[i][3];out.grp=mode(near,s=>g(s.id))||mode(O,s=>g(s.id));out.pt=mode(G,s=>F.pt[s.id])||mode(Fa,s=>F.pt[s.id])}return out}
const GRPO={Lepidoptera:"lep",Coleoptera:"col",Hymenoptera:"hym",Diptera:"dip",Hemiptera:"hem",Odonata:"odo",Orthoptera:"ort",Mantodea:"ort",Araneae:"spi"};
const shape=t=>{t=" "+String(t||"").toLowerCase()+" ";const w=[["tree",/\b(tree|trees)\b/],["shrub",/\b(shrub|shrubs|bush)\b/],["cactus",/\b(cactus|succulent)\b/],["grass",/\b(grass|sedge)\b/],["aquatic",/\baquatic plant\b/]].map(x=>[x[0],t.search(x[1])]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]);return w.length?w[0][0]:""};
/* GloBI: published records of who eats, visits or lives on it, kept only for species the app has */
const GREL={eats:"eat",eatenBy:"eaten",preysOn:"eat",preyedUponBy:"eaten",pollinates:"nectar",pollinatedBy:"nectar",flowersVisitedBy:"nectar",visitsFlowersOf:"nectar",hostOf:"host",hasHost:"host",parasiteOf:"host",hasParasite:"host",visits:"visit",visitedBy:"visit"};
async function globi(sci){const D=FJ()&&FJ().D;if(!D)return [];const by=new Map(Object.values(D.sp).map(s=>[s.s,+s.id]));
  try{const j=await getJ("https://api.globalbioticinteractions.org/interaction?sourceTaxon="+encodeURIComponent(sci)+"&includeObservations=false&limit=1024&type=json.v2");const out=new Map();
    const rows=Array.isArray(j)?j.map(x=>[x.type||x.interaction_type,(x.target||{}).name||x.target_taxon_name]):(j.data||[]).map(r=>{const c=j.columns||[];return [r[c.indexOf("interaction_type")],r[c.indexOf("target_taxon_name")]]});
    for(const [ty,t] of rows){const id=by.get(String(t||"").split(" ").slice(0,2).join(" "));let r=GREL[ty];/* a plain "visit" only counts as a flower visit for bees; bees recorded as "eating" a plant were at its flowers */if(r==="eaten"||r==="visit"){if(/^(Apidae|Megachilidae|Halictidae|Andrenidae|Colletidae|Melittidae)$/.test((D.sp[id]||{}).f||""))r="nectar";else if(r==="visit")continue}if(id&&r&&!out.has(id+r))out.set(id+r,{id,r})}return [...out.values()].slice(0,80)}catch(e){return null}}
async function build(id,hint){const j=await getJ(API+"taxa/"+Number(id)+"?locale=en&preferred_place_id=14");const t=(j.results||[])[0];if(!t)throw new Error("not found");const k=kindOf(t);if(!k)throw new Error("kind");
  const strip=h=>{const d=document.createElement("div");d.innerHTML=String(h||"").replace(/<[^>]*>/g," ");return d.textContent.replace(/\s+/g," ").replace(/ ([.,;)])/g,"$1").replace(/\( /g,"(").trim()};
  const r={id:+t.id,n:hint&&hint.n||t.preferred_common_name||"",s:t.name,k,cl:"",o:"",f:"",g:t.name.split(" ")[0],ts:Date.now(),ab:strip(t.wikipedia_summary).slice(0,900),wu:/^https?:\/\//.test(t.wikipedia_url||"")?t.wikipedia_url.replace(/^http:/,"https:"):""};
  for(const a of t.ancestors||[])if(RANKS[a.rank])r[RANKS[a.rank]]=a.name;
  const em=(t.preferred_establishment_means||t.establishment_means&&t.establishment_means.establishment_means||"").toLowerCase();r.em=em;r.intro=/introduced|naturali[sz]ed|invasive/.test(em)?1:0;
  /* only photos with an open licence are shown */const ph=[t.default_photo,...(t.taxon_photos||[]).map(x=>x.photo)].find(p=>p&&/^cc/.test(p.license_code||"")&&(p.medium_url||p.url));if(ph){r.pu=(ph.medium_url||ph.url).replace(/\/square\./,"/medium.");r.pa=ph.attribution||""}
  /* records inside the field areas: where, when and in which area */
  const obs=[],mh=new Array(12).fill(0),ar={};let tot=0;const AL=FJ()&&FJ().AREA_LL||{};let wild=0;
  for(let p=1;p<=2;p++){const o=await getJ(API+`observations?taxon_id=${r.id}&swlat=${BOX[0]}&swlng=${BOX[1]}&nelat=${BOX[2]}&nelng=${BOX[3]}&quality_grade=research,needs_id,casual&geo=true&per_page=200&page=${p}&order_by=observed_on`);tot=o.total_results||0;
    for(const x of o.results||[]){if(x.taxon&&x.taxon.id!==r.id&&!(x.taxon.ancestor_ids||[]).includes(r.id)||x.obscured||x.geoprivacy==="obscured"||x.positional_accuracy>400)continue;const g=x.geojson&&x.geojson.coordinates;if(!g||!x.observed_on_details)continue;const m=x.observed_on_details.month,y=x.observed_on_details.year;mh[m-1]++;if(!x.captive)wild++;
      const la=+g[1],lo=+g[0];const cy=Math.floor(la*1e4)-CELL.la0,cx=Math.floor(lo*1e4)-CELL.lo0;if(cy>=0&&cx>=0&&cx<CELL.w&&y>=2000&&y<2100)obs.push(cy*CELL.w+cx,(y-2000)*100+m);
      let b=null,bd=6;for(const [a,ll] of Object.entries(AL)){const d=Math.hypot((ll[0]-la)*111,(ll[1]-lo)*92);if(d<bd){bd=d;b=a}}if(b){const v=ar[b]||(ar[b]=[0,0]);v[0]++;v[1]|=1<<(m-1)}}
    if((o.results||[]).length<200)break}
  r.tot=tot;r.obs=obs;r.ar=ar;
  /* too few local records for a season: the county's months */
  if(mh.reduce((a,b)=>a+b,0)<12)try{const h=await getJ(API+`observations/histogram?taxon_id=${r.id}&place_id=962&interval=month_of_year&date_field=observed`);const M=h.results&&h.results.month_of_year||{};for(let i=0;i<12;i++)mh[i]=M[i+1]||0;r.mhc=1}catch(e){}
  r.mh=mh;const mx=Math.max(...mh);r.pk=mx>0?mh.indexOf(mx):-1;
  if(!r.em&&k==="p"){/* no status given for California: ask where it's native instead of guessing */r.unk=1;if(wild===0&&tot>0)r.cult=1}
  Object.assign(r,Object.fromEntries(Object.entries(kin(r)).filter(x=>x[1])));if(!r.grp)r.grp=k==="p"?"plant":k==="f"?"fungus":GRPO[r.o]||(r.cl==="Gastropoda"?"mol":"oth");
  if(k==="p"){const s=/\btree\b/i.test(hint&&hint.tx||"")?"tree":shape(r.ab);if(s)r.pt=s;else if(!r.pt)r.pt="flower";if(!r.l)r.l=r.pt.replace(/^./,c=>c.toUpperCase())}
  if(r.c==null)r.c="";
  const gl=await globi(r.s);if(gl){r.links=gl;r.gb=1}else r.gb=0;
  if(k==="a")r.hosts=(r.links||[]).filter(x=>{const D=FJ().D;return D.sp[x.id]&&D.sp[x.id].k==="p"}).slice(0,12).map(x=>[x.id,x.r==="host"?"host":x.r==="nectar"?"nectar":"feed"]);
  return r}
/* number lists are kept as text: the sync merges lists item by item, which would scramble them */
const nums=x=>Array.isArray(x)?x:String(x||"").split(",").filter(Boolean).map(Number);
function put(r,phrase){const o=store();r.n=String(r.n||"").replace(/^./,c=>c.toUpperCase());r.obs=nums(r.obs).join();r.mh=nums(r.mh).join();for(const a in r.ar)r.ar[a]=nums(r.ar[a]).join();o.sp[r.id]=r;if(phrase){const p=N().norm(phrase);if(p&&/\s/.test(p))o.alias[p]=+r.id}
  if(!LSset(KEY,o))throw new Error("full");refresh();return r}
function refresh(){const f=FJ();try{if(f&&f.D){toFJ(f.D);if(f.myRefresh)f.myRefresh()}}catch(e){}if(N())N()._reset();
  /* the map works its lists out when it opens, so it reopens with the new species in (never while something is being written there) */
  try{const w=document.getElementById("mapFr");const cw=w&&w.contentWindow;if(cw&&cw.__FMT){let n=0;const go=()=>{if(cw.__fmBusy&&cw.__fmBusy()&&++n<200){setTimeout(go,5000);return}cw.location.reload()};go()}}catch(e){}}
async function add(id,hint){const r=await build(id,hint);return put(r,hint&&hint.alias)}
function remove(id){const o=store();delete o.sp[id];for(const k in o.alias)if(+o.alias[k]===+id)delete o.alias[k];LSset(KEY,o);const f=FJ();if(f&&f.D&&f.D.sp[id]&&f.D.sp[id].my){for(const L of [f.D.rec,f.D.unc,f.D.intro||{}])for(const k in L){const i=L[k].findIndex(x=>x[0]===+id);if(i>=0)L[k].splice(i,1)}delete f.D.sp[id]}refresh()}
/* records GloBI couldn't give at the time (no signal) are asked for again later */
async function fillLater(){if(!navigator.onLine)return;const o=store();for(const r of Object.values(o.sp)){if(r.gb||Date.now()-(r.gt||0)<864e5)continue;const gl=await globi(r.s);const o2=store();const q=o2.sp[r.id];if(!q)continue;if(gl){q.links=gl;q.gb=1}q.gt=Date.now();LSset(KEY,o2)}}

/* ---------- what the notes ask ---------- */
const disAll=()=>LSget(DIS,{})||{};function dismiss(k){const d=disAll();d[k]=Date.now();LSset(DIS,d)}
const dkm=(a,b)=>a.la!=null&&b.la!=null?Math.hypot((a.la-b.la)*111000,(a.lo-b.lo)*92000):null;
function asks(){const n=N();if(!n)return [];const D=disAll();const out=new Map();const notes=n.allNotes().filter(x=>x.text);const C=n.collect();const cut=Date.now()-400*864e5;
  for(const x of notes){if(x.ts&&x.ts<cut)continue;const X=n.extract(x.text,x.sid);
    /* a name the app doesn't have. A nickname like "soapberry tree" isn't asked about when the same note also gives the real name */
    for(const m of X.names){if(m.cx&&n.nm(m.cx)||!m.cx&&!m.sci&&store().alias[n.norm(m.tx)])continue;const k="add:"+(m.cx||n.norm(m.sci||m.tx));if(D[k])continue;const o=out.get(k)||{kind:"add",key:k,cx:m.cx,tx:m.tx,sci:m.sci,k:m.k,q:m.q,ts:x.ts,n:0,notes:[]};o.n++;o.notes.push(x.key);if(x.ts>o.ts)o.ts=x.ts;out.set(k,o)}
    /* a species in the app that this note mentions, but that isn't logged around there */
    const S=new Map();for(const f of X.facts)for(const [w,dead] of [[f.s,0],[f.o,f.dead]])if(w.id&&w.id!==x.sid&&f.sure>=.5&&!x.sp.includes(w.id)){const p=S.get(w.id)||{};S.set(w.id,{st:p.st||w.st||"",dead:p.dead||dead||0,q:p.q||f.q})}
    for(const o of X.obs)if(o.w.id&&o.w.id!==x.sid&&!x.sp.includes(o.w.id)&&!S.has(o.w.id))S.set(o.w.id,{st:o.w.st||"",q:o.q,dead:o.bh.includes("dead")?1:0});
    for(const [id,v] of S){const k="log:"+x.key+":"+id;if(D[k]||!x.ts)continue;if(C.some(c=>c.sid===id&&(dkm(c,x)!=null?dkm(c,x)<=60&&Math.abs(c.ts-x.ts)<10*864e5:Math.abs(c.ts-x.ts)<864e5)))continue;out.set(k,{kind:"log",key:k,id,st:v.st,dead:v.dead,q:v.q,ts:x.ts,la:x.la,lo:x.lo,area:x.area,note:x.key})}}
  return [...out.values()].sort((a,b)=>(a.kind==="add"?0:1)-(b.kind==="add"?0:1)||b.ts-a.ts)}
/* the note's other species, logged where and when the note was written */
function logIt(a){const f=FJ();const e={id:+a.id,la:a.la,lo:a.lo,t:a.ts+1+(+a.id%997),st:"custom",p:null,miss:0,custom:1,later:1,fn:a.note};if(a.st==="eggs"||a.st==="young"){e.ob={ls:a.st};e.stage=N().lsStage(a.st)}if(a.dead)e.ob=Object.assign(e.ob||{},{bh:["dead"]});
  if(a.la!=null){let done=false;try{const w=document.getElementById("mapFr");const T=w&&w.contentWindow&&w.contentWindow.__FMT;if(T&&T.addFind){T.addFind(e);done=true}}catch(x){}if(!done){const L=LSget("fm_log",[]);L.push(e);LSset("fm_log",L)}}
  if(f&&f.mapFind&&f.D.sp[a.id])f.mapFind(+a.id,a.area&&a.area!=="other"?a.area:"all");dismiss(a.key);N()._reset()}

/* ---------- corrections Roman gave outside the app ----------
   Dec 31 2026: the "baby isopods" an earwig was eating were her own young. Notes from before then that say an earwig ate young isopods are that one
   sighting, so they're reworded, the old wording is kept, and it can be undone. Sightings logged after that count as written. */
const FIX_AT=Date.UTC(2026,11,31,6,1),FIX_TX="mother earwig guarding her young";
const ordOf=o=>o&&(o.id?((FJ().D.sp[o.id]||{}).o||""):o.g||"");const isE=o=>ordOf(o)==="Dermaptera",isI=o=>ordOf(o)==="Isopoda";const YNG=/\b(bab(y|ies)|young|juveniles?|nymphs?|tiny|mancae|little ones)\b/i;
const FIXRE=/(?:\b(?:the|some|an?|these|those)\s+)?(?:\b(?:western|european)\s+)?(?:\bearwigs?\s+)?(?:\b(?:was|were|is|are|seemed to be|appeared to be|seem to be)\s+)?\b(?:(?:feed|prey|feast|munch|snack)\w*\s+on|fed on|eat\w*|ate|hunting|munching)\s+(?:[a-z']+\s+){0,4}?(?:isopods?|woodlice|woodlouse|(?:pill|sow)\s?bugs?|rol(?:y|ly|lie)\s?pol\w+)(?:\s+(?:clusters?|babies|young))?/i;
const badF=f=>f.r==="eat"&&isE(f.s)&&isI(f.o);
function fixText(t,sid){for(let i=0;i<6;i++){const f=N().extract(t,sid).facts.find(badF);if(!f)break;const at=t.indexOf(f.q);if(at<0)return "A "+FIX_TX+".";
    const cap=s=>s.replace(/^./,c=>c.toUpperCase());const m=i<3?FIXRE.exec(f.q):null;const end=(/[.!?]$/.exec(f.q)||[""])[0];const pre=m?f.q.slice(0,m.index):"";/* its own sentence, so it isn't read as being about whatever came before the comma */let q=m?(/[,;:]\s*$/.test(pre)?pre.replace(/[,;:]\s*$/,". A "):pre+"a ")+FIX_TX+f.q.slice(m.index+m[0].length):"a "+FIX_TX+end;if(!m||!m.index)q=at&&!/[.!?\n]\s*$/.test(t.slice(0,at))?q:cap(q);t=t.slice(0,at)+q+t.slice(at+f.q.length)}return t}
/* a note with the misread meal in it, reworded: {x,text,ob,sure}, or null */
function misread(x){if(!/^(fn|note|map|pj)$/.test(x.src)||!x.ts||x.ts>=FIX_AT)return null;const sid=x.sid||x.sp.find(id=>isE({id}))||0;const ob=x.ob?JSON.parse(JSON.stringify(x.ob)):null;let hit=0,yng=YNG.test(N().allText(x));
  let text=fixText(x.text||"",sid);if(text!==(x.text||""))hit=1;
  if(ob){for(const k of ["mho","bho"])if(ob[k]&&N().extract(ob[k],sid).facts.some(badF)){delete ob[k];hit=1}
    const has=x.sp.some(id=>isE({id})),hasI=x.sp.some(id=>isI({id}));if(ob.rel){const n0=ob.rel.length;ob.rel=ob.rel.filter(r=>{const bad=has&&r.r==="eat"&&isI(r)||hasI&&r.r==="eaten"&&isE(r);if(bad&&r.st==="young")yng=true;return !bad});if(ob.rel.length!==n0)hit=1;if(!ob.rel.length)delete ob.rel}}
  if(!hit)return null;if(!text.toLowerCase().includes(FIX_TX))text=(text.trim()?text.trim().replace(/([^.!?])$/,"$1.")+" ":"")+"A "+FIX_TX+".";
  if(ob&&ob.bh&&!N().extract(text,sid).facts.some(f=>f.r==="eat")&&!(ob.rel||[]).some(r=>r.r==="eat")){ob.bh=ob.bh.filter(k=>k!=="feed"&&k!=="hunt");if(!ob.bh.length)delete ob.bh}
  return {x,text,ob:ob&&Object.keys(ob).length?ob:null,sure:yng}}
/* the saved record behind a note, and how to save it. key "tx" is where its words are */
function rec(x){const f=FJ();
  if(x.src==="fn"){const L=N().fnAll();const n=L.find(o=>o.id===x.ref);return n&&{n,k:"text",save(){N().fnPut(L)}}}
  if(x.src==="note"){const o=f.notesAll().find(o=>o.n.id===x.ref&&o.id===x.sid);if(!o)return null;const n=Object.assign({},o.n);return {n,k:"text",save(){f.saveNote(x.sid,n)}}}
  if(x.src==="map"){let T=null;try{const w=document.getElementById("mapFr");T=w&&w.contentWindow&&w.contentWindow.__FMT}catch(e){}const L=T&&T.LOG||LSget("fm_log",[]);const n=L.find(e=>e.t===x.ts&&!e.miss&&+e.id===x.sid);return n&&{n,k:"note",save(){if(T&&T.LOG&&T.saveLog)T.saveLog();else LSset("fm_log",L)}}}
  const p=window.NGP&&NGP.get(x.pj);const n=p&&(p.v||[]).find(v=>v.t===x.ts);return n?{n,k:"tx",save(){NGP.save(p)}}:null}
function setRec(x,ch){const r=rec(x);if(!r)return false;ch(r.n,r.k);r.n.u=Date.now();r.save();return true}
const wr=(n,k,text,ob)=>{if(text)n[k]=text;else delete n[k];if(ob)n.ob=ob;else delete n.ob};
const applyFix=m=>setRec(m.x,(n,k)=>{const was=JSON.stringify({text:n[k]||"",ob:n.ob||null});wr(n,k,m.text,m.ob);n.fix={at:Date.now(),was}});
function fixes(){const out={done:[],ask:[]};if(MAP||!N()||!FJ()||!FJ().D)return out;for(const x of N().allNotes()){if(!/^(fn|note|map|pj)$/.test(x.src)||!x.ts||x.ts>=FIX_AT)continue;const r=rec(x);if(!r)continue;const fx=r.n.fix;if(fx){if(!fx.ok&&!fx.undo)out.done.push({x,was:fx.was,text:x.text});continue}const m=misread(x);if(m)out.ask.push(m)}return out}
/* clear matches are corrected by themselves; one that never says the isopods were young is asked about first */
function runFixes(){if(MAP||!FJ()||!FJ().D)return 0;let n=0;try{for(const m of fixes().ask)if(m.sure&&applyFix(m))n++}catch(e){console.error(e)}if(n){N()._reset();if(window.NGF&&NGF.rerender)NGF.rerender()}return n}
function fixHTML(){const F=fixes();const L=F.done.map(d=>{let w="";try{w=JSON.parse(d.was).text}catch(e){}return {key:d.x.key,ts:d.x.ts,a:w,b:d.text,done:1}}).concat(F.ask.map(m=>({key:m.x.key,ts:m.x.ts,a:m.x.text,b:m.text})));if(!L.length)return "";
  return `<section class="fnsec nl"><h3>✏️ Earwig note corrected</h3><p class="cap">The pale babies were her own young, not isopods. This only changes what you logged before Dec 31. If you see earwigs eating isopods later, log it and it counts.</p>${L.map(o=>`<div class="nlfx" data-fx="${esc(o.key)}"><b>${esc(day(o.ts))}</b><p class="nlt">${o.done?"Now":"Would say"}: “${esc(o.b)}”</p>${o.a?`<p class="nlt"><small>Before: “${esc(o.a)}”</small></p>`:""}<div class="nla">${o.done?`<button class="fnpick fxok">Looks right</button><button class="fnlink fxun">Undo</button>`:`<button class="fnpick fxdo">Correct this one</button><button class="fnlink fxun">Leave it</button>`}</div></div>`).join("")}</section>`}
function fixWire(J){J.querySelectorAll(".nlfx").forEach(el=>{const x=N().allNotes().find(n=>n.key===el.dataset.fx);if(!x)return;const re=()=>{N()._reset();if(window.NGF&&NGF.rerender)NGF.rerender()};const on=(c,fn)=>{const b=el.querySelector(c);if(b)b.onclick=()=>{fn();re()}};
    on(".fxok",()=>setRec(x,n=>{n.fix=Object.assign({},n.fix,{ok:1})}));on(".fxdo",()=>{const m=misread(x);if(m)applyFix(m)});
    on(".fxun",()=>setRec(x,(n,k)=>{if(n.fix&&n.fix.was){const w=JSON.parse(n.fix.was);wr(n,k,w.text,w.ob)}n.fix={undo:1,at:Date.now()}}))})}

/* ---------- the look back ---------- */
const RD="ng-nread";const hash=t=>{let h=5381;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))|0;return h>>>0};
const sig=x=>hash([x.text,JSON.stringify(x.ob||0),x.sp.join(),(x.ph||[]).join()].join("|"));
/* notes that are new or were changed since they were last looked at (kept per device; the first run only counts the last 3 days) */
function fresh(mark){const n=N();if(!n)return [];const old=LSget(RD,null);const m=old||{};const out=[];const now={};for(const x of n.allNotes()){const h=sig(x);now[x.key]=h;if(old?m[x.key]!==h:Date.now()-Math.max(x.ts||0,x.u||0)<3*864e5)out.push(Object.assign({chg:old&&m[x.key]!=null?1:0},x))}if(mark)LSset(RD,now);return out}
function pending(){const n=N();if(!n)return false;const m=LSget(RD,null);if(!m)return n.allNotes().length>0;return n.allNotes().some(x=>m[x.key]!==sig(x))}
/* lines for "What the app learned": called by NGP.daily with the day it looks at */
function lines(t0,t1){const n=N();if(!n)return [];const fr=fresh(true);const prev=LSget("fj-learned",null);const chgK=new Set(((prev&&prev.day===new Date(t0).toDateString()&&prev.chg)||[]).concat(fr.filter(x=>x.chg).map(x=>x.key)));
  const all=n.allNotes();const T=all.filter(x=>x.ts>=t0&&x.ts<t1||chgK.has(x.key));const wr=T.filter(x=>x.text);const L=[];if(!T.length)return {L,chg:[...chgK]};
  const ch=T.filter(x=>chgK.has(x.key)).length;const ph=new Set(T.flatMap(x=>x.ph)).size;if(wr.length)L.push(["📝",`Read ${wr.length} note${wr.length>1?"s":""}${ch?`, ${ch} of them edited since`:""}${ph?`, with ${ph} photo${ph>1?"s":""}`:""}`]);
  const K=new Set(T.map(x=>x.src+":"+x.ref));const F=n.facts().filter(f=>K.has(f.src+":"+f.ref));const cap=s=>s.replace(/^./,c=>c.toUpperCase());
  const old=n.facts().filter(f=>!K.has(f.src+":"+f.ref));const nk=o=>o.id?"i"+o.id:"t"+o.tx;const had=f=>old.some(g=>g.r===f.r&&nk(g.s)===nk(f.s)&&nk(g.o)===nk(f.o));
  const say=F.filter(f=>f.r!=="web"&&!(f.r==="with"&&f.sure<1)&&f.sure>=.5).sort((a,b)=>b.sure-a.sure);const seen=new Set();for(const f of say){const t=n.factTxt(f);if(seen.has(t)||seen.size>=5)continue;seen.add(t);L.push([f.r==="eat"?"🕸":"🔗",cap(t)+(had(f)?" (seen before)":"")])}
  for(const id of new Set(F.flatMap(f=>[f.s,f.o]).filter(o=>o.id&&o.st==="eggs").map(o=>o.id)))L.push(["🥚",`Eggs or an egg sac: ${n.nm(id)}`]);
  const rain=wr.filter(x=>n.extract(x.text,x.sid).rain);if(rain.length){const w=[...new Set(rain.map(x=>x.sid).filter(Boolean))].map(n.nm);L.push(["🌧️",w.length?`How rain changes where they go: ${w.slice(0,3).join(", ")}`:"A note about what happens in the rain"])}
  const A=asks().filter(a=>T.some(x=>a.kind==="add"?a.notes.includes(x.key):a.note===x.key));const ad=A.filter(a=>a.kind==="add");if(ad.length)L.push(["🌱",`Not in the app yet: ${ad.slice(0,3).map(a=>a.tx).join(", ")}. Pick the match in Journal › Field notes`]);
  return {L,chg:[...chgK]}}
/* reads everything again right after a note is written or edited, wherever that happened */
let tmr=0;function check(){try{if(document.hidden||!N()||!window.NGP||!NGP.daily)return;if(!pending())return;const D=FJ()&&FJ().D;if(!D)return;N()._quiet=1;NGP.daily(N().nm);N()._quiet=0;if(window.NGF&&NGF.rerender)NGF.rerender()}catch(e){}}
function soon(){clearTimeout(tmr);tmr=setTimeout(check,1500)}

/* ---------- the questions, as cards on Journal › Field notes ---------- */
const day=t=>t?new Date(t).toLocaleDateString([],{month:"short",day:"numeric"}):"";const OP=new Map();const BUSY=new Set();
function html(){const A=asks();const ad=A.filter(a=>a.kind==="add").slice(0,6),lg=A.filter(a=>a.kind==="log").slice(0,6);let h=fixHTML();
  if(ad.length)h+=`<section class="fnsec nl"><h3>🌱 Not in your app yet <small>${ad.length}</small></h3><p class="cap">Names from your notes. Pick the match and it's added with its photo, facts, records and map odds.</p>${ad.map(a=>`<div class="nlq" data-nl="${esc(a.key)}"><b>${esc(a.tx.replace(/^./,c=>c.toUpperCase()))}</b>${a.sci&&a.sci!==a.tx?` <i>${esc(a.sci)}</i>`:""}<p class="nlt">${esc(day(a.ts))}: “${esc(a.q)}”</p><div class="nlo"></div><div class="nla"><button class="fnpick nlf">${a.cx||a.sci?"Look it up":"Which one is it?"}</button><button class="fnlink nlx">Not a species</button></div></div>`).join("")}</section>`;
  if(lg.length)h+=`<section class="fnsec nl"><h3>📝 Also in your notes <small>${lg.length}</small></h3><p class="cap">Your notes mention these, but they aren't logged for that spot. What you wrote already counts either way.</p>${lg.map(a=>`<div class="nlq" data-nl="${esc(a.key)}"><b>${esc(N().nm(a.id))}</b>${a.st==="eggs"?" <i>eggs</i>":a.st==="young"?" <i>young</i>":a.dead?" <i>found dead</i>":""}<p class="nlt">${esc(day(a.ts))}: “${esc(a.q)}”</p><div class="nla"><button class="fnpick nll">Log it too</button><button class="fnlink nlx">No</button></div></div>`).join("")}</section>`;
  return h}
function optsHTML(o){return `${o.list.length?o.list.map(x=>`<button class="nlp" data-id="${x.id}">${x.ph?`<span class="nlph" style="background-image:url('${esc(String(x.ph).replace(/['"\\()]/g,""))}')"></span>`:`<span class="nlph"></span>`}<span><b>${esc(x.n||x.s)}</b><small>${esc(x.s)}${x.alt.filter(v=>v.toLowerCase()!==(x.n||"").toLowerCase()).length?`, also called ${esc(x.alt.filter(v=>v.toLowerCase()!==(x.n||"").toLowerCase()).slice(0,2).join(" or "))}`:""}${x.cnt?` · ${x.cnt} in LA County`:""}${x.have?" · already in the app":""}</small></span></button>`).join(""):`<p class="cap">Nothing found by that name.</p>`}<input type="search" class="nlin" placeholder="Search another name" value="${esc(o.q||"")}">`}
function wire(J){fixWire(J);const A=asks();const re=()=>{if(window.NGF&&NGF.rerender)NGF.rerender()};
  J.querySelectorAll(".nlq").forEach(el=>{const a=A.find(x=>x.key===el.dataset.nl);if(!a)return;const box=el.querySelector(".nlo");
    el.querySelector(".nlx").onclick=()=>{dismiss(a.key);re()};const l=el.querySelector(".nll");if(l)l.onclick=()=>{logIt(a);tst("Logged: "+N().nm(a.id));re()};
    const go=async q=>{if(!navigator.onLine){box.innerHTML=`<p class="cap">This needs a connection. Your note is kept, so come back to it later.</p>`;return}box.innerHTML=`<p class="cap">Looking on iNaturalist…</p>`;try{const list=await lookup(q,a.k||"");OP.set(a.key,{q,list})}catch(e){box.innerHTML=`<p class="cap">iNaturalist couldn't be reached. Try again in a bit.</p>`;return}draw()};
    const draw=()=>{const o=OP.get(a.key);if(!o)return;const b=el.querySelector(".nlf");if(b)b.remove();box.innerHTML=optsHTML(o);let t=0;const i=box.querySelector(".nlin");i.onchange=()=>{if(i.value.trim().length>2)go(i.value.trim())};i.onkeydown=ev=>{if(ev.key==="Enter")i.blur()};
      box.querySelectorAll(".nlp").forEach(b=>b.onclick=async()=>{if(BUSY.has(a.key))return;const x=o.list.find(y=>y.id===+b.dataset.id);BUSY.add(a.key);b.classList.add("wait");b.querySelector("small").textContent="Adding: photo, facts, local records, links…";
        /* a loose name like "soapberry tree" is remembered as this species, so earlier and later notes that say it count too */const loose=!a.cx&&!a.sci;
        try{if(x.have){const s=store();if(loose){s.alias[N().norm(a.tx)]=x.id;LSset(KEY,s)}dismiss(a.key);N()._reset()}else await add(x.id,{n:x.alt.concat(x.m&&x.m!==x.s?[x.m]:[]).filter(v=>(" "+N().norm(a.q)+" ").includes(" "+N().norm(v)+" ")).sort((p,q)=>q.length-p.length)[0]||x.n,tx:a.tx,alias:loose?a.tx:""});OP.delete(a.key);tst(`${x.n||x.s} is in your app now`)}catch(e){b.classList.remove("wait");b.querySelector("small").textContent=e&&e.message==="full"?"The phone's storage for the app is full, so it couldn't be added.":"That didn't work. Check your connection and try again.";BUSY.delete(a.key);return}BUSY.delete(a.key);soon();re()})};
    const f=el.querySelector(".nlf");if(f)f.onclick=()=>go(a.sci||a.tx);if(OP.has(a.key))draw()})}
function tst(t){try{if(window.NGF&&NGF.toast)NGF.toast(t)}catch(e){}}
const stl=document.createElement("style");stl.textContent=`.nlq{padding:10px 0;border-top:1px solid var(--line,rgba(0,0,0,.08))}.nlq:first-of-type{border-top:0}.nlq>i{opacity:.7;font-size:13px}.nlt{margin:4px 0 6px;font-size:13.5px;line-height:1.4;opacity:.8}.nla{display:flex;gap:14px;align-items:center}.nlo{display:grid;gap:6px;margin:4px 0}
.nlp{display:flex;gap:10px;align-items:center;text-align:left;border:1px solid rgba(47,125,79,.3);background:rgba(47,125,79,.06);color:inherit;border-radius:12px;padding:7px 9px;font:inherit;cursor:pointer}.nlp b{display:block;font-size:14px}.nlp small{display:block;font-size:12px;opacity:.75}.nlp.wait{opacity:.7}.nlph{flex:none;width:46px;height:46px;border-radius:9px;background:#d9dfc9 center/cover no-repeat}
.nlmy{margin:10px 0 0;padding:9px 11px;border-radius:12px;background:rgba(47,125,79,.08);font-size:13px}.nlmy small{display:block;margin:3px 0;line-height:1.4;opacity:.8}
.nlin{width:100%;box-sizing:border-box;border:1px solid var(--line,rgba(0,0,0,.15));border-radius:10px;padding:8px 10px;font:inherit;font-size:16px;background:var(--surface,#fff);color:inherit}`;(document.head||document.documentElement).appendChild(stl);

/* the bigger name list is only fetched when there are notes to read */
let xp=null;function names(){if(window.NGX||xp)return;try{if(!MAP&&!(N()&&N().allNotes().some(x=>x.text)))return}catch(e){}xp=1;const s=document.createElement("script");s.src=ROOT+"names_extra.js?v=1";s.onload=()=>{if(N())N()._reset();soon();if(window.NGF&&NGF.rerender)NGF.rerender()};s.onerror=()=>{xp=null};document.head.appendChild(s)}
/* the card of a species you added says so, and can take it out again */
function hookCard(){const n=N();if(!n||n._my)return;n._my=1;const dh=n.digestHTML,ws=n.wireSum;n.digestHTML=id=>{const r=store().sp[id];const h=dh(id);if(!r)return h;const st=r.intro?"Not native to California.":r.em==="native"||r.em==="endemic"?"Native to California.":"iNaturalist doesn't say if it's native to California.";return h+`<div class="nlmy" data-my="${+id}"><b>You added this one on ${esc(new Date(r.ts).toLocaleDateString([],{month:"short",day:"numeric",year:"numeric"}))}</b><small>${st} ${r.tot?`${r.tot} iNaturalist record${r.tot===1?"":"s"} in your field areas.`:"No iNaturalist records in your field areas yet."}${r.mhc?" Its months come from all of LA County.":""} The camera can't recognize it yet, and it has no hand-written quiz set.</small><button class="fnlink nlrm" type="button">Remove it from the app</button></div>`};
  n.wireSum=root=>{ws(root);const b=root.querySelector&&root.querySelector(".nlrm");if(b)b.onclick=()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to remove it. Your notes and finds stay";return}const id=+b.closest(".nlmy").dataset.my;const f=FJ();if(f&&f.closeDetail)f.closeDetail();remove(id)}}}
if(!MAP)hookCard();
window.NGL={toFJ,toFM,hostsFM,lookup,build,add,put,remove,fixes,runFixes,misread,asks,logIt,dismiss,lines,pending,check,html,wire,store,names,sp:id=>{const D=FJ()&&FJ().D;return D&&D.sp[id]||null},links:id=>((store().sp[id]||{}).links||[])};
if(MAP){toFM(window.FM);hostsFM(window.FM)}
let fwT=0,fxT=setTimeout(runFixes,2500);window.addEventListener("ng-notes",()=>{if(N()&&!N()._quiet){soon();clearTimeout(fxT);fxT=setTimeout(runFixes,600)}if(window.NGFW&&NGFW.refresh){clearTimeout(fwT);fwT=setTimeout(()=>{try{NGFW.refresh()}catch(e){}},150)}});document.addEventListener("visibilitychange",()=>{if(!document.hidden)soon()});
setTimeout(()=>{names();soon();fillLater().catch(()=>{})},4000);window.addEventListener("online",()=>{fillLater().catch(()=>{})});
})();
