/* Food webs for area projects (Dec 30 2026). A popup diagram for each project that fills itself in from his finds, notes and photos there.
   - Nothing automatic is saved. The web is worked out again each time from visits (NGP), what notes say (NGN.facts), the app's own species links (SP[9]) and general diet by family (DIET).
   - Only his changes are saved, in the project itself: p.web={v,n:{key:{x,y,hide,as,nm,nt,cx,...}},e:{"a>b>type":{a,b,t,on,all,lb}}}. They're laid over the automatic part and always win.
   - An edge reads "a eats b". Arrows are drawn from food to eater. Evidence is always shown: seen, on record, likely, or his own.
   Keys: s<id> species, g:<taxon> a group nobody named yet, x:<name> something the app doesn't have, r:<code> food base. */
(function(){
"use strict";
const X=window.__FMX,P=window.NGP;if(!X||!P)return;
const {S,SP,esc,sN,sS,sK,sG,toast}=X;const N=()=>window.NGN||{};
const LSg=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const day=t=>new Date(t).toLocaleDateString([],{month:"short",day:"numeric"});
const cap=s=>String(s).replace(/^./,c=>c.toUpperCase());

/* ---------- food base ---------- */
const RES={w:["Dead wood and mulch","wood"],l:["Fallen leaves","leaf"],m:["Mold and bacteria","mold"],c:["Dead bugs and scraps","scrap"],p:["Living plants","plant"],n:["Nectar and pollen","bloom"]};
const RI={wood:'<rect x="5" y="17" width="33" height="15" rx="7.5" fill="#a9713f"/><ellipse cx="37" cy="24.500" rx="5.500" ry="7.500" fill="#e2b981"/><ellipse cx="37" cy="24.500" rx="2.600" ry="4" fill="none" stroke="#a9713f" stroke-width="1.500"/><path d="M12 22h11M15 27h13" stroke="#7d4f28" stroke-width="1.800" stroke-linecap="round"/><path d="M8 38l9-3M22 40l10-2" stroke="#c08a52" stroke-width="3.500" stroke-linecap="round"/>',
 leaf:'<path d="M9 36C7 20 18 9 38 9c0 20-11 31-27 29z" fill="#c98a3a"/><path d="M8 40C16 31 22 25 31 17M17 31l-1-8M23 25l8 1" fill="none" stroke="#8a5a22" stroke-width="2" stroke-linecap="round"/>',
 mold:'<circle cx="17" cy="18" r="8" fill="#8fae7a"/><circle cx="31" cy="25" r="9.500" fill="#b5c79b"/><circle cx="17" cy="33" r="6" fill="#74976a"/><circle cx="15" cy="16" r="2" fill="#4f7050"/><circle cx="29" cy="23" r="2" fill="#6f8b5c"/><circle cx="34" cy="28" r="1.700" fill="#6f8b5c"/><circle cx="17" cy="33" r="1.700" fill="#3f5f42"/>',
 scrap:'<ellipse cx="24" cy="25" rx="9" ry="12.500" fill="#8b7a63"/><path d="M24 14v23M16 19l-8-5M16 26H6M17 32l-7 6M32 19l8-5M32 26h10M31 32l7 6" stroke="#5d4f3c" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="24" cy="11" r="4.500" fill="#6e5f4a"/>',
 plant:'<path d="M24 41V20" stroke="#4c7a35" stroke-width="3" stroke-linecap="round"/><path d="M24 25C24 15 16 10 7 11c0 10 7 15 17 14z" fill="#7fae55"/><path d="M24 31c0-9 7-14 17-13 0 9-7 14-17 13z" fill="#5f9441"/>',
 bloom:'<g fill="#e59ab4"><circle cx="24" cy="13" r="7"/><circle cx="34" cy="21" r="7"/><circle cx="30" cy="33" r="7"/><circle cx="18" cy="33" r="7"/><circle cx="14" cy="21" r="7"/></g><circle cx="24" cy="24" r="6.500" fill="#f0c04a"/>',
 thing:'<rect x="9" y="11" width="30" height="27" rx="8" fill="#cfc2a0"/><path d="M19 21c0-7 11-6 10 0-.6 3.500-5 4-5 7.500" fill="none" stroke="#6b5636" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="33.500" r="1.900" fill="#6b5636"/>'};
const ico=k=>`<svg viewBox="0 0 48 48" aria-hidden="true">${RI[k]||RI.thing}</svg>`;

/* ---------- what each family generally eats ----------
   "families|class|size 1-4|food base|prey classes, best first|level 1 recycler or plant eater, 2 hunter or omnivore, 3 top hunter".
   Broad and cautious on purpose: anything from here is only ever drawn as "likely". */
const DIET=`Entomobryidae Neanuridae Brachystomellidae Katiannidae Dicyrtomidae Bourletiellidae|spring|1|ml||1
Armadillidiidae Porcellionidae Trichoniscidae|iso|2|wlm||1
Arcitalitridae|amph|2|lm||1
Julidae Blaniulidae Polyxenidae Paradoxosomatidae Andrognathidae Spirobolidae Macrosternodesmidae Polydesmidae|milli|3|lwm||1
Scutigerellidae|symph|1|lm||1
Kalotermitidae Heterotermitidae Archotermopsidae|term|2|w||1
Forficulidae|ear|3|lcp|aphid spring mite eggs|2
Anisolabididae Labiduridae Spongiphoridae|ear|3|c|spring iso term fly beetd cater|2
Lumbricidae|worm|4|lm||1
Geoplanidae|flat|4||worm snail iso|3
Helicidae Agriolimacidae Milacidae Limacidae Discidae Cochlicopidae Xanthonychidae|snail|3|plm||1
Achatinidae|snail|3||snail worm|2
Oxychilidae Gastrodontidae|snail|2|lm|snail|2
Blattidae Blaberidae Blattellidae|roach|3|lc||1
Lepismatidae Meinertellidae|silver|2|lm||1
Trogiidae Ectopsocidae Psocidae Stenopsocidae Trichopsocidae Caeciliusidae Elipsocidae|bark|1|m||1
Oligotomidae|webs|2|lm||1
Gryllidae Mogoplistidae|cricket|3|pl||1
Rhaphidophoridae|cricket|3|lcm||1
Stenopelmatidae|cricket|4|lp||1
Tettigoniidae Oecanthidae|cricket|3|p|aphid|1
Romaleidae Acrididae Eumastacidae|hopper|3|p||1
Tetrigidae|hopper|2|m||1
Mantidae Eremiaphilidae Miomantidae Amelidae|mantid|4||fly bee lep cricket hopper wasp cater roach|3
Heteronemiidae|stick|4|p||1
Zopheridae Silvanidae Latridiidae Ciidae Monotomidae|beetd|1|mw||1
Tenebrionidae|beetd|3|lcm||1
Dermestidae Ptinidae|beetd|2|c||1
Bostrichidae|beetw|2|w||1
Cerambycidae Buprestidae|beetw|3|w||1
Scarabaeidae Pleocomidae|beetp|3|p||1
Elateridae|beetp|2|pl||1
Chrysomelidae Curculionidae|beetp|2|p||1
Dascillidae Byturidae|beetp|2|p||1
Nitidulidae|beetd|1|m||1
Anthicidae|beetd|1|c||1
Meloidae Melyridae Oedemeridae Mordellidae Ripiphoridae|beetf|2|n||1
Pyrochroidae|beetd|2|w||1
Carabidae|beetg|3||spring cater mite worm snail beetd fly ant|2
Staphylinidae|beetg|2||mite spring fly gnat|2
Coccinellidae|lady|2||aphid mite|2
Cleridae|beetg|2||beetw beetp|2
Trogossitidae|beetg|2||beetw|2
Lampyridae|beetg|2||snail worm|2
Cantharidae|beetg|2|n|aphid|2
Dytiscidae|beetg|3||gnat|2
Formicidae|ant|2|cn|term cater fly|2
Theridiidae|spider|2||ant ear iso beetg beetd beetp cricket roach fly spider|3
Dysderidae|spider|3||iso|3
Lycosidae|spider|3||cricket fly spring beetg spider roach cater|3
Salticidae Oxyopidae|spider|2||fly gnat aphid bug spider hopper|3
Pholcidae|spider|2||spider gnat fly ant iso|3
Gnaphosidae|spider|2||ant spider spring silver cricket|3
Corinnidae Trachelidae Prodidomidae Zoropsidae|spider|2||spring fly silver cricket ant|3
Theraphosidae Euctenizidae Halonoproctidae Antrodiaetidae Megahexuridae|spider|4||cricket roach beetg beetd iso hopper|3
Thomisidae|spider|2||bee fly lep|3
Araneidae Tetragnathidae Uloboridae|spider|3||fly gnat lep bee hopper wasp|3
Desidae Agelenidae Dictynidae Oecobiidae Plectreuridae|spider|2||fly ant beetd bee cricket|3
Cheiracanthiidae Anyphaenidae Philodromidae|spider|2||aphid fly bug eggs cater|3
Scytodidae|spider|2||spider fly silver|3
Sparassidae|spider|4||roach cricket|3
Lithobiidae Henicopidae|centi|3||spring iso worm fly mite spider|3
Geophilidae Schendylidae|centi|3||worm spring|3
Scolopendridae Scolopocryptopidae Cryptopidae|centi|4||cricket roach worm beetd beetg spider iso|3
Scutigeridae|centi|3||roach silver fly spider term cricket|3
Vaejovidae Hadruridae Buthidae Chactidae Superstitioniidae|scorp|4||cricket roach spider iso beetd term|3
Protolophidae Sclerosomatidae Phalangodidae|harv|2|c|spring aphid mite|2
Hubbardiidae|harv|1||spring mite|2
Laelapidae|mite|1||spring mite|2
Penthaleidae Tetranychidae Eriophyidae|mitep|1|p||1
Aphididae Psyllidae Aphalaridae Triozidae Calophyidae Carsidaridae Coccidae Pseudococcidae Monophlebidae Diaspididae Dactylopiidae Steingeliidae Aleyrodidae Phylloxeridae|aphid|1|p||1
Cicadellidae Flatidae Membracidae Delphacidae Caliscelidae Dictyopharidae Tropiduchidae|bug|2|p||1
Cicadidae|bug|4|p||1
Pentatomidae Coreidae Rhopalidae Lygaeidae Largidae Pyrrhocoridae Miridae Berytidae Tingidae Scutelleridae Thaumastocoridae Heterogastridae Oxycarenidae Pachygronthidae|bug|2|p||1
Rhyparochromidae Cydnidae|bug|2|p||1
Aradidae|bug|2|m||1
Reduviidae|pbug|3||bee fly cater bug beetp|2
Nabidae Geocoridae Anthocoridae|pbug|2||aphid mitep cater eggs|2
Chrysopidae Hemerobiidae Raphidiidae|lace|2||aphid mitep eggs|2
Myrmeleontidae|lace|3||ant|2
Phlaeothripidae|bark|1|m||1
Thripidae Heterothripidae|bark|1|p||1
Aeolothripidae|bark|1||mitep|2
Tortricidae Gelechiidae Geometridae Noctuidae Saturniidae Sphingidae Erebidae Notodontidae Lasiocampidae Gracillariidae Plutellidae Pterophoridae Euteliidae Prodoxidae Bedelliidae Cosmopterigidae Ethmiidae Heliodinidae Scythrididae Ypsolophidae Adelidae Choreutidae Batrachedridae Bucculatricidae Nepticulidae Heliozelidae Tischeriidae Pterolonchidae Momphidae Crambidae|cater|3|p||1
Pyralidae Blastobasidae|cater|2|pl||1
Oecophoridae Autostichidae Dryadaulidae|cater|2|lm||1
Tineidae|cater|2|cm||1
Cossidae Sesiidae|cater|3|p||1
Papilionidae Nymphalidae Pieridae Hesperiidae Lycaenidae Riodinidae|lep|3|pn||1
Apidae Halictidae Megachilidae Andrenidae Colletidae Melittidae|bee|3|n||1
Vespidae|wasp|3|n|cater fly spider|2
Pompilidae|wasp|3|n|spider|3
Crabronidae Bembicidae Philanthidae|wasp|3|n|fly bug bee|2
Sphecidae|wasp|3|n|cricket cater spider|2
Ichneumonidae Braconidae|wasp|2|n|cater|2
Scoliidae|wasp|3|n|beetp|2
Evaniidae|wasp|2||roach|2
Mutillidae|wasp|3|n|bee|2
Tenthredinidae Argidae Cynipidae|saw|2|p||1
Sciaridae Psychodidae Scatopsidae|gnat|1|ml||1
Bibionidae Tipulidae Limoniidae|gnat|2|l||1
Chironomidae|gnat|1|m||1
Drosophilidae Lauxaniidae Heleomyzidae Periscelididae Platypezidae|gnat|1|m||1
Phoridae Calliphoridae Sarcophagidae Muscidae Fanniidae|fly|2|c||1
Stratiomyidae|fly|3|l||1
Neriidae Lonchaeidae Ulidiidae Xylomyidae|fly|2|w||1
Tephritidae Agromyzidae Cecidomyiidae Anthomyiidae Chloropidae|fly|1|p||1
Syrphidae|fly|2|n|aphid|2
Bombyliidae|fly|2|n||1
Asilidae|fly|3||fly bee hopper|3
Dolichopodidae|fly|1||gnat|2
Therevidae Rhagionidae|fly|2||beetd|2
Tachinidae|fly|2|n|cater|2
Libellulidae Aeshnidae Gomphidae Cordulegastridae|drag|4||gnat fly|3
Coenagrionidae Lestidae Calopterygidae|drag|3||gnat aphid|3`;
const FAM={};for(const l of DIET.split("\n")){const [f,c,z,r,e,v]=l.split("|");const o={c,z:+z,r:[...r],e:e?e.split(" "):[],v:+v};for(const x of f.split(" "))FAM[x]=o}
const GD={spi:["spider",2,"","fly gnat spring",3],lep:["cater",3,"p","",1],odo:["drag",3,"","gnat fly",3],dip:["fly",2,"","",1],hem:["bug",2,"p","",1],ort:["cricket",3,"p","",1]};
/* a group word from a note, and the classes in it */
const TAX={Collembola:["Springtails","Entomobryidae",["spring"]],Isopoda:["Isopods","Porcellionidae",["iso"]],Formicidae:["Ants","Formicidae",["ant"]],Dermaptera:["Earwigs","Forficulidae",["ear"]],Diplopoda:["Millipedes","Julidae",["milli"]],Chilopoda:["Centipedes","Lithobiidae",["centi"]],Araneae:["Spiders","Corinnidae",["spider"]],Aphididae:["Aphids","Aphididae",["aphid"]],Coleoptera:["Beetles","",["beetd","beetg","beetw","beetp","beetf","lady"]],Gastropoda:["Snails and slugs","Agriolimacidae",["snail"]],Clitellata:["Earthworms","Lumbricidae",["worm"]],Arachnida:["Mites","",["mite","mitep"]],Diptera:["Flies","",["fly","gnat"]],Orthoptera:["Crickets and grasshoppers","Gryllidae",["cricket","hopper"]],Scorpiones:["Scorpions","Vaejovidae",["scorp"]],Lepidoptera:["Caterpillars","Noctuidae",["cater","lep"]],Hemiptera:["True bugs","",["bug","pbug","aphid"]],Neuroptera:["Lacewings","Chrysopidae",["lace"]],Odonata:["Dragonflies","Libellulidae",["drag"]],termites:["Termites","Kalotermitidae",["term"]],cockroaches:["Cockroaches","Blattidae",["roach"]],bees:["Bees","Apidae",["bee"]],wasps:["Wasps","Vespidae",["wasp"]],Blattodea:["Cockroaches or termites","",["roach","term"]],Hymenoptera:["Bees or wasps","",["bee","wasp"]]};
/* some words share an order (termites and cockroaches, bees and wasps), so those go by the word itself */
const taxOf=g=>{const w=String(g.tx||"").toLowerCase();return TAX[w]||/^(moths|butterflies|scale insects)$/.test(w)?w:g.g};
/* any other group he can name ("stone centipedes", a family, a genus). Only what every family in it shares is used, so nothing is claimed that holds for just some of them */
const tax=t=>{if(!t)return null;if(TAX[t])return TAX[t];const g=N().grp&&N().grp(t);if(!g)return null;const D=(g.fams.length?g.fams:[t]).map(f=>FAM[f]);let d=null;if(g.kind==="a"&&D.length&&D.every(Boolean)){const a=D[0],same=f=>D.every(x=>f(x)===f(a));d={c:same(x=>x.c)?a.c:"",z:Math.max(...D.map(x=>x.z)),r:a.r.filter(c=>D.every(x=>x.r.includes(c))),e:a.e.filter(c=>D.every(x=>x.e.includes(c))),v:same(x=>x.v)?a.v:null};if(d.v==null&&!d.r.length&&!d.e.length)d=null}
  const x=TAX[t]=[g.name,"",d&&d.c?[d.c]:[]];x.g=g;x.d=d;return x};
const HONEY=new Set(["aphid"]);
const ARG=68165;const intro=id=>!!(SP[id]&&SP[id][7]&1);
const spDiet=id=>{const s=SP[id];if(!s||s[2]!=="a")return null;if(FAM[s[4]]){const d=FAM[s[4]];/* seed-harvesting ants */if(d.c==="ant"&&/^(Pogonomyrmex|Messor|Veromessor)/.test(s[1]))return Object.assign({},d,{r:["p"],e:[]});return d}const g=GD[s[3]];return g?{c:g[0],z:g[1],r:[...g[2]],e:g[3]?g[3].split(" "):[],v:g[4],loose:1}:null};
const inTax=(n,t)=>{if(!tax(t))return false;const g=TAX[t].g;if(g)return n.tax===t||(n.id?g.has(n.id):!!(n.tax&&N().grpIn(n.tax,t)));if(n.kind!=="a")return false;return n.tax===t||!!(n.d&&TAX[t][2].includes(n.d.c))};

/* ---------- what his notes say ---------- */
const NEG=/\b(no|not|never|without|didn'?t|don'?t|haven'?t|wasn'?t|weren'?t|zero|instead of)\b/i;
let _fc=null;
function facts(){if(N().facts)try{return N().facts()||[]}catch(e){}
  if(_fc&&Date.now()-_fc.at<1500)return _fc.v;const out=[];const push=(self,r,x)=>{const o=r.id?{id:+r.id}:{g:r.g,tx:r.tx},me={id:+self};const base={ts:x.ts,la:x.la,lo:x.lo,pj:x.pj,src:x.src,ref:x.ref,q:x.text||"",sure:.8};
    if(r.r==="eaten")out.push(Object.assign({s:o,r:"eat",o:Object.assign({},me,r.st?{st:r.st}:{})},base));else if(r.r==="host")out.push(Object.assign({s:o,r:"on",o:me},base));else if(r.r!=="with")out.push(Object.assign({s:me,r:r.r,o:Object.assign(o,r.st?{st:r.st}:{})},base))};
  if(N().collect)try{for(const x of N().collect()){if(!x.sid)continue;const p=N().parse(N().allText(x),x.sid);for(const r of ((x.ob||{}).rel||[]).concat(p.rel))push(x.sid,r,x)}
    for(const p of P.all()){const q=P.pos(p);for(const v of p.v||[])if(v.tx)for(const [id] of v.n||[])for(const r of N().parse(v.tx,+id).rel)push(id,r,{ts:v.t,la:q.la,lo:q.lo,pj:p.id,src:"pj",ref:v.t,text:v.tx})}}catch(e){}
  _fc={at:Date.now(),v:out};return out}
/* the sentence a fact came from, short */
const quote=(q,f)=>{q=String(q||"").trim();if(q.length<=170)return q;return q.slice(0,167).replace(/\s+\S*$/,"")+"…"};

/* ---------- the web itself ---------- */
const EV={you:5,seen:4,away:3,rec:2,likely:1};
const TY={eat:["eats","Eats","#1f4f12"],home:["lives in or on","Lives in or on","#1560a0"],help:["helps","Helps","#a02f80"],push:["pushes out","Pushes out","#b52a16"],poll:["pollinates","Pollinates","#8a5a00"],own:["","In my own words","#6b5636"]};
const ek=(a,b,t)=>a+">"+b+">"+t;
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const RL={host:["eat","its young eat"],feed:["eat",""],eats:["eat",""],seed:["eat","eats the seeds of"],nectar:["eat","drinks nectar from"],gall:["eat","makes galls on"],parasite:["eat","is a parasite of"],hunt:["home","hunts on"],hunts:["home","hunts on"],bark:["home","lives under the bark of"],wood:["eat","lives in the wood of"],litter:["home","lives in the fallen leaves of"],breeds:["home","breeds on"],decay:["eat","breaks down the dead wood of"],myco:["help","trades nutrients with the roots of"],spreads:["help","spreads"]};
function build(p,o){o=o||{};const q=P.pos(p,X.UZ);const V=P.visits(p,{q,log:X.LOG}),st=P.stats(p,V);const W=p.web||{};const WN=W.n||{},WE=W.e||{};
  const nodes=new Map(),edges=new Map();const soft={};const al=k=>{let i=0;while(WN[k]&&WN[k].as&&i++<4)k="s"+WN[k].as;return soft[k]||k};
  const mk=(k,o)=>{k=al(k);let n=nodes.get(k);if(!n){n=Object.assign({k,seen:0,chk:0,max:0,last:0},base(k));if(k[0]==="x"&&o&&o.kind){n.kind=o.kind;if(/[pf]/.test(o.kind))n.lv=o.kind==="p"?0:1}nodes.set(k,n)}if(o)for(const [a,b] of Object.entries(o))if(b!=null&&(n[a]==null||n[a]===0||n[a]===""))n[a]=b;return n};
  /* 1. what was found or counted here */
  for(const s of st)if(s.seen&&SP[s.id])mk("s"+s.id,{seen:s.seen,chk:s.chk,max:s.max,last:s.last,src:"find"});
  /* 2. groups he wrote about here that no logged species covers yet */
  const GS=P.gstats?P.gstats(p,V,st):[];const kept=new Set(GS.filter(g=>g.say&&!g.cov.length).map(g=>g.k));
  for(const g of GS){if(!tax(g.k)||g.cov.length)continue;if(Object.keys(WN).some(k=>k.startsWith("g:"+g.k+":")&&!WN[k].hide)||!g.say&&[...nodes.values()].some(n=>inTax(n,g.k)))continue;const q=g.q[g.q.length-1];mk("g:"+g.k,{seen:g.seen,chk:g.chk,max:g.max,last:g.last,src:g.say?"find":"note",q:q?quote(q[1]):""})}
  /* 3. links his notes describe: at this place, or the same pair somewhere else */
  const addE=(a,b,t,ev,x)=>{a=al(a);b=al(b);if(a===b||!nodes.has(a)||!nodes.has(b))return;const k=ek(a,b,t);const e=edges.get(k);if(!e||EV[ev]>EV[e.ev])edges.set(k,Object.assign({k,a,b,t,ev,n:1},x));else if(e.ev===ev&&(ev==="seen"||ev==="away"))e.n++};
  const inn=f=>f.pj?f.pj===p.id:f.la!=null&&P.dist(f.la,f.lo,q.la,q.lo)<=q.r+6;
  const side=(s,here,ts)=>{if(!s)return null;if(s.id&&SP[s.id]){const k=al("s"+s.id);if(nodes.has(k))return k;return here?mk(k,{seen:1,chk:1,last:ts,src:"note"}).k:null}
    if(s.g||s.tx&&TAX[norm(s.tx)]){const t=taxOf(s);const L=[...nodes.values()].filter(n=>inTax(n,t)).sort((a,b)=>(b.tax===t)-(a.tax===t)||b.seen-a.seen);if(L.length)return here||L.length===1&&s.g?L[0].k:null;return here&&tax(t)?mk("g:"+t,{seen:1,chk:1,last:ts,src:"note"}).k:null}
    const nm=s.cx?(s.tx||s.cx):s.tx;if(nm&&here)return mk("x:"+norm(nm),{nm:cap(nm),kind:s.k||"o",seen:1,chk:1,last:ts,src:"note"}).k;return null};
  const FC=facts().map(f=>[f,inn(f)]).sort((a,b)=>b[1]-a[1]);
  for(const [f,here] of FC){if(f.r==="with"||f.sure!=null&&f.sure<.35)continue;if(!here&&(!f.s.id||!f.o.id))continue;const a=side(f.s,here,f.ts),b=side(f.o,here,f.ts);if(!a||!b)continue;const t=f.r==="eat"||f.r==="web"?"eat":"home";const sw=f.r==="host";
    addE(sw?b:a,sw?a:b,t,here?"seen":"away",{q:quote(f.q),ts:f.ts,st:f.o.st||"",lb:f.r==="web"?"caught":f.r==="shelter"?"shelters in or under":f.r==="on"?"was on":f.o.st==="eggs"?"eats the eggs of":f.o.st==="young"?"eats the young of":""})}
  /* 4. photo readings nobody confirmed: shown as "maybe" */
  for(const c of P.cluesAt(p)){const id=+c.sp[0][0];if(!SP[id]||nodes.has("s"+id))continue;mk("s"+id,{maybe:c.k,pc:c.sp[0][1],last:c.t,src:"photo"})}
  /* a plain group ("Earwigs") gives way once he logs which one it is */
  /* or once a note names the species; what the group was linked to moves over */
  for(const t in TAX){const g="g:"+t;if(kept.has(t))continue;const L=[...nodes.values()].filter(n=>n.id&&!n.maybe&&inTax(n,t)).sort((a,b)=>b.seen-a.seen);if(!L.length)continue;soft[g]=L[0].k;if(!nodes.delete(g))continue;
    for(const [k,e] of [...edges])if(e.a===g||e.b===g){edges.delete(k);const {k:_k,a,b,t:ty,ev,...x}=e;addE(a,b,ty,ev,x)}}
  /* 5. things he added himself */
  for(const [k,x] of Object.entries(WN))if(x.cx&&!x.as&&!soft[k]){const n=mk(k,{nm:x.nm,kind:x.kd,max:x.n||0,src:"you"});if(x.q)n.unsure=1}
  for(const [k,x] of Object.entries(WN))if(x.as){const n=mk("s"+x.as,{src:"you"});if(!n.seen&&x.sn)n.seen=x.sn}
  for(const [k,x] of Object.entries(WN)){const n=nodes.get(k);if(!n)continue;if(x.nm)n.name=x.nm;if(x.nt)n.nt=x.nt;if(x.x!=null){n.x=x.x;n.y=x.y}}
  const hid=k=>WN[k]&&WN[k].hide;for(const k of [...nodes.keys()])if(hid(k))nodes.delete(k);
  /* a big place: the ones seen most stay, the rest are one tap away */
  const life=[...nodes.values()];let cut=0;const LIM=26;if(!o.all&&life.length>LIM){const imp=n=>(n.src==="you"?50:0)+([...edges.values()].some(e=>e.a===n.k||e.b===n.k)?30:0)+n.seen*3+n.max+(n.x!=null?20:0)-(n.maybe?5:0)+n.last/1e14;life.sort((a,b)=>imp(b)-imp(a));for(const n of life.slice(LIM)){nodes.delete(n.k);cut++}for(const [k,e] of edges)if(!nodes.has(e.a)||!nodes.has(e.b))edges.delete(k)}
  const A=[...nodes.values()];
  /* 6. links on record in the app: this species with that plant or fungus */
  for(const n of A)if(n.id)for(const [h,r] of SP[n.id][9]||[]){if(!nodes.has("s"+h)||!RL[r])continue;addE(n.k,"s"+h,RL[r][0],"rec",{lb:RL[r][1]})}
  /* 7. likely links by family */
  const has=(a,f)=>[...edges.values()].some(e=>e.a===a&&e.t==="eat"&&(!f||f(e)));const res=(n,c,ev,lb)=>{const k="r:"+c;if(hid(k))return;mk(k,{src:"base"});addE(n.k,k,"eat",ev||"likely",{lb:lb||""})};
  const woody=p.kind==="litter"||p.kind==="trees"||p.kind==="rocks"||P.ground(p,V).some(g=>g==="bark"||g==="wood"||g==="litter"||g==="mulch");
  for(const n of A){if(n.kind==="f"){if(n.id&&sG(n.id)==="lichen")continue;if(n.id&&sG(n.id)==="slime"){res(n,"m","rec");continue}if(!has(n.k)){const c=n.id?SP[n.id][5]:"W";if(c==="P")res(n,"p","rec","grows on");else if(c!=="M")res(n,c==="W"||woody?"w":"l","likely","breaks down")}continue}
    if(n.kind!=="a"||!n.d)continue;const plantKnown=has(n.k,e=>nodes.get(e.b)&&nodes.get(e.b).kind==="p");let k=0;
    for(const c of n.d.r){if((c==="p"||c==="n")&&plantKnown)continue;if(c==="w"&&!woody||c==="n"&&woody&&n.d.c==="ant")continue;if(k++>=2)break;res(n,c)}
    const C=[];n.d.e.forEach((c,i)=>{for(const m of A)if(m!==n&&m.kind==="a"&&m.d&&!m.maybe&&m.d.c===c&&m.d.z<=n.d.z+(n.d.c==="spider"&&/Theridiidae|Araneidae/.test(n.id?SP[n.id][4]:"")?1:0))C.push([i-m.seen*.1-m.max*.2,m])});
    C.sort((a,b)=>a[0]-b[0]).forEach(([,m],i)=>addE(n.k,m.k,"eat","likely",{more:i>=4?1:0}));
    if(n.d.c==="ant")for(const m of A)if(m.d&&HONEY.has(m.d.c)&&m.kind==="a")addE(n.k,m.k,"help","likely",{lb:"often guards, for its honeydew,"});
    if(n.id===ARG)for(const m of A)if(m.kind==="a"&&m.d&&m.d.c==="ant"&&m.id&&m.id!==ARG&&!intro(m.id))addE(n.k,m.k,"push","rec",{lb:"tends to push out"})}
  /* springtails graze slime molds: shown in the lab for some kinds, not all */
  for(const n of A)if(n.d&&n.d.c==="spring")for(const m of A)if(m.id&&sG(m.id)==="slime")addE(n.k,m.k,"eat","likely",{lb:"may graze on"});
  for(const n of A)if(n.d&&n.d.r.includes("m"))for(const m of A)if(m.kind==="f"&&m.id&&sG(m.id)==="fungus"&&n.d.c==="spring")addE(n.k,m.k,"eat","likely",{lb:"may graze on"});
  /* 8. what he taught it in his other webs, then his changes here, which beat everything */
  for(const o2 of P.all()){if(o2.id===p.id||!o2.web||!o2.web.e)continue;for(const e of Object.values(o2.web.e)){if(!e||!e.a)continue;if(e.on)addE(e.a,e.b,e.t,"away",{lb:e.lb||"",at:o2.name});else if(e.all){/* unless he has since noted it at this place himself */const k=ek(al(e.a),al(e.b),e.t),x=edges.get(k);if(x&&x.ev!=="seen")edges.delete(k)}}}
  for(const e of Object.values(WE)){if(!e||!e.a)continue;const a=al(e.a),b=al(e.b),k=ek(a,b,e.t);if(!e.on){edges.delete(k);continue}if(b.startsWith("r:")&&!hid(b))mk(b,{src:"base"});if(!nodes.has(a)||!nodes.has(b))continue;const old=edges.get(k);edges.set(k,Object.assign({n:1},old,{k,a,b,t:e.t,ev:"you",more:0,lb:e.lb!=null?e.lb:old&&old.lb||"",was:old&&old.ev}))}
  for(const [k,x] of Object.entries(WN)){const n=nodes.get(k);if(n){if(x.nm)n.name=x.nm;if(x.x!=null){n.x=x.x;n.y=x.y}}}
  /* a food base nothing uses any more goes away */
  for(const n of [...nodes.values()])if(n.kind==="r"&&!(WN[n.k]&&WN[n.k].cx)&&![...edges.values()].some(e=>e.a===n.k||e.b===n.k))nodes.delete(n.k);
  /* things with no known level sit just above what they eat */
  for(let i=0;i<3;i++)for(const n of nodes.values())if(n.lv==null||n.auto){n.auto=1;let m=-1;for(const e of edges.values())if(e.a===n.k&&e.t==="eat"&&nodes.get(e.b).lv!=null)m=Math.max(m,nodes.get(e.b).lv);n.lv=m<0?(n.kind==="p"||n.kind==="o"?0:1):Math.min(3,m+1)}
  const M={p,q,V,st,nodes,edges,cut};layout(M);return M}
/* what a key stands for on its own */
function base(k){if(k[0]==="s"&&SP[k.slice(1)]){const id=+k.slice(1);const kd=sK(id),d=spDiet(id);return {id,kind:kd,name:sN(id)||sS(id),d,lv:kd==="p"?0:kd==="f"?(sG(id)==="lichen"?0:1):d?d.v:null}}
  if(k.startsWith("g:")){const t=k.split(":")[1],x=tax(t);const d=x&&x.g?x.d:x&&x[1]?FAM[x[1]]:null;return {tax:t,kind:x&&x.g?x.g.kind:"a",name:x?x[0]:t,d,lv:x&&x.g&&x.g.kind!=="a"?(x.g.kind==="p"?0:1):d?d.v:t==="Coleoptera"||t==="Diptera"?1:null,grp:1}}
  if(k.startsWith("r:")){const r=RES[k.slice(2)]||["Food","thing"];return {kind:"r",name:r[0],ic:r[1],lv:0}}
  return {kind:"o",name:cap(k.slice(2)),lv:null}}

const CW=92,RH=122;
function layout(M){const rows=[[],[],[],[]];for(const n of M.nodes.values())rows[n.lv].push(n);const big=Math.max(...rows.map(r=>r.length));const cols=big>12?6:big>8?5:4;const Wd=cols*CW;
  /* same order every time, then pulled toward what they're linked to so lines cross less */
  rows.forEach(r=>r.sort((a,b)=>a.kind===b.kind?(a.k<b.k?-1:1):a.kind==="r"?-1:1));const px=new Map();const put=()=>rows.forEach(r=>{const L=Math.ceil(r.length/cols)||1;r.forEach((n,i)=>{const per=Math.ceil(r.length/L),l=Math.floor(i/per),c=i%per,cnt=Math.min(per,r.length-l*per);px.set(n.k,(c+.5)*(Wd/cnt))})});put();
  const nb=new Map();for(const e of M.edges.values()){if(e.more)continue;(nb.get(e.a)||nb.set(e.a,[]).get(e.a)).push(e.b);(nb.get(e.b)||nb.set(e.b,[]).get(e.b)).push(e.a)}
  for(let it=0;it<6;it++){for(const r of rows){if(r.length>cols)continue;const bc=n=>{const L=nb.get(n.k);return L?L.reduce((s,k)=>s+px.get(k),0)/L.length:px.get(n.k)};const v=new Map(r.map(n=>[n.k,bc(n)]));r.sort((a,b)=>v.get(a.k)-v.get(b.k))}put()}
  let y=16;M.bands=[];for(let lv=3;lv>=0;lv--){const r=rows[lv];if(!r.length)continue;const L=Math.ceil(r.length/cols),per=Math.ceil(r.length/L);M.bands.push({lv,y,h:L*RH+10});y+=10;for(let l=0;l<L;l++){const part=r.slice(l*per,(l+1)*per);part.forEach((n,c)=>{n.ax=(c+.5)*(Wd/part.length);/* a little stagger keeps straight-up lines from hiding behind the row */n.ay=y+34+(part.length>2&&c%2?12:0);if(n.x==null){n.x=n.ax;n.y=n.ay}else n.moved=1});y+=RH}y+=14}M.Wd=Wd;clear(M);
  let x0=-GUT-8,y0=0,x1=Wd,y1=y;for(const n of M.nodes.values()){x0=Math.min(x0,n.x-46);x1=Math.max(x1,n.x+46);y0=Math.min(y0,n.y-34);y1=Math.max(y1,n.y+70)}M.box=[x0,y0,x1,y1]}

/* ---------- drawing ---------- */
/* layer titles sit in their own strip on the left, where no line or bubble goes */
const BAND=[["Where the","food starts"],["Recyclers","and plant","eaters"],["Hunters","and mixed","eaters"],["Top","hunters"]],GUT=72;
/* the scene behind it: leafy light at the top, then moss and grass, fallen leaves, and soil with roots and stones. Flat and soft so the web stays easy to read */
const LAY=["#80502d","#e0a04c","#79b84c","#a3d68c"];
const LEAF=(x,y,a,s,c,v)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 -13C9 -7 9 6 0 13C-9 6 -9 -7 0 -13z" fill="${c}"/><path d="M0 -9V17M0 -2L4 -5M0 -2L-4 -5M0 5L4 2M0 5L-4 2" stroke="${v}" stroke-width="1.300" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
/* one smooth line per layer edge, so there are no kinks and nothing shows through */
const wave=(x,y,i)=>y+Math.sin(x/31+i*2.1)*3.600+Math.sin(x/73+i*4.3)*3.400;
function scene(M,x0,x1,mini){const pad=mini?260:760,X0=Math.round(x0-pad),X1=Math.round(x1+pad),FX=1600;const rnd=(s,n)=>X.h32(M.p.id+s)%n;const B=M.bands;const N0=[...M.nodes.values()];let h=`<rect x="${X0-FX}" y="${B.length?B[0].y-2000:-2000}" width="${X1-X0+2*FX}" height="4200" fill="${LAY[B.length?B[0].lv:0]}"/>`;const tops=B.map(b=>b.y-6);
  B.forEach((b,i)=>{if(i){let e=`M${X0-FX} ${wave(X0-FX,tops[i],i).toFixed(1)}`;for(let x=X0-FX+8;x<=X1+FX;x+=8)e+=`L${x} ${wave(x,tops[i],i).toFixed(1)}`;h+=`<path d="${e}V${tops[i]+2600}H${X0-FX}z" fill="${LAY[b.lv]}"/>`}});
  /* each drawing keeps whole: inside its own layer, clear of the bubbles, their names, the layer's title and each other */
  B.forEach((b,i)=>{const top=tops[i]+10,bot=i<B.length-1?tops[i+1]-10:tops[i]+b.h+150;const put=[];const free=(x,y,rx,up,dn)=>{if(y-up<top||y+dn>bot)return false;if(x+rx>-GUT-6&&x-rx<6&&y-up<b.y+20+BAND[b.lv].length*14)return false;for(const n of N0)if(Math.abs(n.x-x)<46+rx&&y+dn>n.y-36&&y-up<n.y+62)return false;for(const q of put)if(Math.abs(q[0]-x)<q[1]+rx+7&&y-up<q[3]+7&&y+dn>q[2]-7)return false;put.push([x,rx,y-up,y+dn]);return true};
    const each=(k,gap,rx,up,dn,f)=>{const cols=Math.floor((X1-X0)/gap),rows=Math.max(1,Math.round((bot-top)/gap));for(let c=0;c<cols;c++)for(let w=0;w<rows;w++)for(let tr=0;tr<3;tr++){const s=k+i+"_"+c+"_"+w+"_"+tr;const x=X0+c*gap+rnd(s+"x",gap),y=Math.round(top+up+rnd(s+"y",Math.max(1,Math.round(bot-top-up-dn))));if(free(x,y,rx,up,dn)){h+=f(x,y,s);break}}};
    if(b.lv===3){each("c",92,20,20,20,(x,y,s)=>{const q=11+rnd(s+"r",9);return `<circle cx="${x}" cy="${y}" r="${q}" fill="#c4e8ae"/>`});each("cl",74,17,17,17,(x,y,s)=>LEAF(x,y,rnd(s+"a",360),.9,"#6fb65a","#cdeeb8"))}
    if(b.lv===2){each("g",62,13,26,2,(x,y)=>`<path d="M${x} ${y}Q${x-3} ${y-12} ${x-10} ${y-17}M${x} ${y}Q${x-1} ${y-14} ${x+1} ${y-24}M${x} ${y}Q${x+3} ${y-11} ${x+11} ${y-16}" stroke="#4a8a28" stroke-width="2.600" fill="none" stroke-linecap="round"/>`);each("cv",120,12,12,14,(x,y)=>`<path d="M${x} ${y}V${y+13}" stroke="#4a8a28" stroke-width="2.200" stroke-linecap="round"/><g fill="#559a30"><circle cx="${x}" cy="${y-5}" r="5.500"/><circle cx="${x-5}" cy="${y+2}" r="5.500"/><circle cx="${x+5}" cy="${y+2}" r="5.500"/></g>`)}
    if(b.lv===1){each("l",66,18,18,18,(x,y,s)=>{const c=[["#c2702a","#f0bd72"],["#a95a22","#e5a761"],["#d28a2c","#f7d08c"]][rnd(s+"c",3)];return LEAF(x,y,rnd(s+"a",360),.95,c[0],c[1])});each("t",96,20,9,9,(x,y,s)=>{const k=rnd(s+"k",13)-6;return `<path d="M${x-16} ${y-k}L${x+16} ${y+k}M${x+2} ${y+k/8}L${x+9} ${y+k/2-7}" stroke="#9a5f28" stroke-width="3" fill="none" stroke-linecap="round"/>`})}
    if(b.lv===0){/* roots hang from the top edge of the soil and stay joined to it */
      for(let c=0;c<(X1-X0)/84;c++){const x=X0+c*84+rnd("rt"+c,40);const y=wave(x,tops[i],i);const L=64+rnd("rl"+c,44),k=rnd("rk"+c,18)-9;if(N0.some(n=>Math.abs(n.x-x)<64&&n.y-36<y+L&&n.y+62>y)||x+22>-GUT-6&&x-22<6)continue;put.push([x,22,y,y+L]);const at=u=>[(1-u)*(1-u)*x+2*u*(1-u)*(x+k)+u*u*(x+k/2),(1-u)*(1-u)*y+2*u*(1-u)*(y+L*.5)+u*u*(y+L)].map(v=>v.toFixed(1));const p1=at(.35),p2=at(.6);
        h+=`<path d="M${x} ${(y+1).toFixed(1)}Q${x+k} ${(y+L*.5).toFixed(1)} ${x+k/2} ${(y+L).toFixed(1)}M${p1[0]} ${p1[1]}q12 7 16 22M${p2[0]} ${p2[1]}q-11 6 -15 19" stroke="#c08d5c" stroke-width="3" fill="none" stroke-linecap="round"/>`}
      each("s",82,16,10,10,(x,y,s)=>`<ellipse cx="${x}" cy="${y}" rx="${9+rnd(s+"p",6)}" ry="${6+rnd(s+"q",3)}" fill="#a87a4f"/>`);each("d",44,4,4,4,(x,y,s)=>`<circle cx="${x}" cy="${y}" r="${2+rnd(s+"p",2)}" fill="#5f3819"/>`)}});
  return h}
const rep=t=>{const x=tax(t);if(!x)return null;if(x.g)return x.g.ids.find(i=>SP[i]&&SP[i][6]>=0)||null;let b=null;for(const i in SP)if(SP[i][2]==="a"&&SP[i][6]>=0&&(x[1]?SP[i][4]===x[1]:0)){b=+i;break}return b};
const pic=n=>{if(n.kind==="r")return `<span class="fwp r">${ico(n.ic)}</span>`;const id=n.id||n.tax&&rep(n.tax);if(id){const c=X.thumbCss(id);if(c)return `<span class="fwp${n.id?"":" un"}" style="${esc(c)}"></span>`}return `<span class="fwp r">${ico(n.kind==="p"?"plant":n.kind==="f"?"mold":"thing")}</span>`};
const R=27;
/* food flows to the eater; the other links point from who does it to who it's done to */
function path(M,e){const fl=e.t==="eat";const f=M.nodes.get(fl?e.b:e.a),t=M.nodes.get(fl?e.a:e.b);const dx=t.x-f.x,dy=t.y-f.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
  /* always straight. Two links between the same pair run side by side */
  const tw=[...M.edges.values()].filter(x=>(x.a===e.a&&x.b===e.b)||(x.a===e.b&&x.b===e.a));const s=f.k<t.k?1:-1;const of=tw.length>1?(tw.indexOf(e)-(tw.length-1)/2)*11*s:0;const ox=-uy*of,oy=ux*of;
  const r0=Math.min(out(f,ux,uy,ox,oy)+2,d*.45),r1=Math.max(0,Math.min(out(t,-ux,-uy,ox,oy)+(e.t==="home"?2:9),d-r0-14));
  return `M${(f.x+ux*r0+ox).toFixed(1)} ${(f.y+uy*r0+oy).toFixed(1)}L${(t.x-ux*r1+ox).toFixed(1)} ${(t.y-uy*r1+oy).toFixed(1)}`}
/* the name under a bubble: how wide and tall it is, so lines and arrowheads stop at its edge instead of disappearing under it */
let _cx=null;const LB=new Map();function lab(n){let b=LB.get(n.name);if(b)return b;if(!_cx){_cx=document.createElement("canvas").getContext("2d");_cx.font='650 11.5px '+(getComputedStyle(document.body).fontFamily||"system-ui")}const W=w=>_cx.measureText(w).width;let L=0,mx=0,cur="";for(const w of n.name.split(" ")){const x=cur?cur+" "+w:w;if(cur&&W(x)>79){mx=Math.max(mx,W(cur));L++;cur=w}else cur=x}mx=Math.max(mx,W(cur));L=Math.min(2,L+1);b=[L>1?44:Math.min(44,mx/2+5),L*13.300+3];LB.set(n.name,b);return b}
function out(n,ux,uy,ox,oy){const [w,h]=lab(n);let r=0;for(let i=2;i<110;i+=1){const x=ox+ux*i,y=oy+uy*i;if(x*x+y*y<(R+1)*(R+1)||Math.abs(x)<w+1&&y>28&&y<31+h||/* the count and ? badges */y>-34&&y<-12&&(n.max>=3&&x>5&&x<39||(n.maybe||n.unsure||n.grp)&&x>-36&&x<-10))r=i}return r}
/* straight lines shouldn't run behind a bubble they don't belong to: nudge the ones he hasn't placed himself */
const over=(x,y,n,ax,ay,bx,by)=>{if(sd(x,y,ax,ay,bx,by)<R+4)return 1;const w=lab(n)[0]-8;return sd(x,y+40,ax,ay,bx,by)<9||sd(x-w,y+40,ax,ay,bx,by)<9||sd(x+w,y+40,ax,ay,bx,by)<9?.6:0};
function clear(M){const E=[...M.edges.values()].filter(e=>!e.more).map(e=>[M.nodes.get(e.a),M.nodes.get(e.b)]);const N1=[...M.nodes.values()];if(E.length>90)return;
  const hit=(n,x,y)=>{let c=0;for(const [a,b] of E){if(a===n||b===n){const o=a===n?b:a;/* its own lines against the others */for(const m of N1)if(m!==n&&m!==o)c+=over(m.x,m.y,m,x,y,o.x,o.y)}else c+=over(x,y,n,a.x,a.y,b.x,b.y)}return c};
  const S1=[];for(const y of [0,-14,14])for(const x of [0,-12,12,-24,24,-36,36,-48,48])S1.push([x,y,Math.hypot(x,y)/200]);
  for(let it=0;it<5;it++){let ch=0;for(const n of N1){if(n.moved||!hit(n,n.x,n.y))continue;let b=null;for(const [dx,dy,w] of S1){const x=n.ax+dx,y=n.ay+dy;if(x<44||x>M.Wd-14||N1.some(m=>m!==n&&Math.abs(m.x-x)<80&&Math.abs(m.y-y)<72))continue;const v=hit(n,x,y)+w;if(!b||v<b[0])b=[v,x,y]}if(b&&(b[1]!==n.x||b[2]!==n.y)){n.x=b[1];n.y=b[2];ch=1}}if(!ch)break}}
const sd=(px,py,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1,u=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/l));return Math.hypot(px-ax-u*dx,py-ay-u*dy)};
const shown=(e,o)=>!(e.more&&!o.more)&&!(o.only&&e.ev==="likely");
function svg(M,o,uid){const [x0,y0,x1,y1]=M.box;const E=[...M.edges.values()].filter(e=>shown(e,o)).sort((a,b)=>EV[a.ev]-EV[b.ev]);
  const lk=e=>e.ev==="likely";const D=new Map(E.map(e=>[e.k,path(M,e)]));const mk=(id,c,s)=>`<marker id="${id}" viewBox="-1.500 -1.500 13 13" refX="5" refY="5" markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10L2.500 5z" fill="${c}" stroke="${s}" stroke-width="1.200" stroke-linejoin="round"/></marker>`;
  return `<svg class="fws" style="left:${x0}px;top:${y0}px" width="${x1-x0}" height="${y1-y0}" viewBox="${x0} ${y0} ${x1-x0} ${y1-y0}"><defs>${Object.entries(TY).map(([k,t])=>mk(uid+k,t[2],"#fff6dc")).join("")}${mk(uid+"lk","#fff6dc","#4a3413")}</defs>
  ${scene(M,x0,x1,o.mini)}${M.bands.map(b=>`<text class="fwbt${b.lv?"":" s"}">${BAND[b.lv].map((w,i)=>`<tspan x="${-GUT}" y="${b.y+22+i*14}">${w}</tspan>`).join("")}</text>`).join("")}
  ${E.map(e=>`<path class="fwu ${e.ev}" data-e="${esc(e.k)}" d="${D.get(e.k)}"/>`).join("")}
  ${E.map(e=>`<g class="fwe ${e.ev}" data-e="${esc(e.k)}"><path class="v" d="${D.get(e.k)}" stroke="${lk(e)?"#fff6dc":TY[e.t][2]}"${e.t==="home"?"":` marker-end="url(#${uid}${lk(e)?"lk":e.t})"`}/>${o.mini?"":`<path class="h" d="${D.get(e.k)}"/>`}</g>`).join("")}</svg>`}
function world(M,o,uid){const nw=o.mini?0:LSg("ng-fwseen",{})[M.p.id]||0;return svg(M,o,uid)+[...M.nodes.values()].map(n=>`<${o.mini?"span":"button type=\"button\""} class="fwn k${n.kind}${n.maybe||n.unsure?" mb":""}" data-n="${esc(n.k)}" style="left:${n.x}px;top:${n.y}px">${pic(n)}${n.max>=3?`<i class="fwc">${n.max>=4?"20+":"6+"}</i>`:""}${n.maybe||n.unsure||n.grp?`<i class="fwq">?</i>`:nw&&n.seen&&first(M,n)>nw?`<i class="fwq nw">new</i>`:""}<b>${esc(n.name)}</b></${o.mini?"span":"button"}>`).join("")}
function first(M,n){if(!n.id)return 0;let t=0;for(const v of M.V)if(v.sp.has(n.id))t=v.t;return t}

/* the small picture on the project's page */
function card(p){let M;try{M=build(p)}catch(e){return ""}const live=[...M.nodes.values()].filter(n=>n.kind!=="r").length;if(!live)return `<section class="pjc fwmini"><h3>Food web</h3><p class="pjt">Fills in by itself as you add what you see, write notes and take photos here.</p>${startNote(p,M)?`<button type="button" class="pjadd" data-fw="1">Open the food web</button>`:""}</section>`;
  const [x0,y0,x1,y1]=M.box;const w=Math.min(560,(window.innerWidth||390)-58);const s=Math.min(1,w/(x1-x0),400/(y1-y0));const ox=Math.max(0,(w-(x1-x0)*s)/2);const h=(y1-y0)*s;const L=tally(M);
  return `<section class="pjc fwmini"><h3>Food web <small>${L}</small></h3><button type="button" class="fwm" data-fw="1" aria-label="Open the food web" style="height:${Math.round(h)}px"><span class="fww" style="transform:translateX(${ox.toFixed(0)}px) scale(${s.toFixed(3)}) translate(${-x0}px,${-y0}px)">${world(M,{mini:1},"fm"+p.id)}</span><em>Open</em></button></section>`}
function tally(M){const live=[...M.nodes.values()].filter(n=>n.kind!=="r"&&!n.maybe).length;const e=[...M.edges.values()];const sn=e.filter(x=>x.ev==="seen"||x.ev==="you").length;return `${live} living thing${live===1?"":"s"}, ${e.length} link${e.length===1?"":"s"}${sn?`, ${sn} from you`:""}`}

/* ---------- the popup ---------- */
let F=null;/* {id,el,M,o,T:{x,y,s},sel,ed,link,undo:[]} */
function open(id){const p=P.get(id);if(!p)return;close();const el=document.createElement("div");el.id="fwv";el.innerHTML=`<div class="fwbg"></div><section class="fwcard" role="dialog" aria-label="Food web"><header><div><h2>Food web</h2><p></p></div><button type="button" class="fwed">Edit</button><button type="button" class="fwx" aria-label="Close">✕</button></header><div class="fwp0"><div class="fwo"></div><div class="fwz"><button type="button" data-z="0">Fit</button></div></div><div class="fwt"></div></section>`;document.body.appendChild(el);
  F={id,el,o:{},T:null,sel:null,ed:false,link:null,undo:[]};el.querySelector(".fwbg").onclick=close;el.querySelector(".fwx").onclick=close;el.querySelector(".fwed").onclick=()=>{F.ed=!F.ed;F.link=null;paint()};
  el.querySelectorAll("[data-z]").forEach(b=>b.onclick=()=>{const z=+b.dataset.z;fit();tf()});gestures(el.querySelector(".fwp0"));el.querySelector("header p").textContent=p.name;soft(el.querySelector(".fwt"));paint();fit();tf();
  const sn=LSg("ng-fwseen",{});F.was=sn[id]||0;sn[id]=Date.now();try{localStorage.setItem("ng-fwseen",JSON.stringify(sn))}catch(e){}}
/* the panel's text fades out at an edge only while there is more to scroll to that way */
function soft(t){const f=()=>{const up=t.scrollTop,dn=t.scrollHeight-t.clientHeight-up;t.style.setProperty("--ft",Math.max(0,Math.min(26,up))+"px");t.style.setProperty("--fb",Math.max(0,Math.min(44,dn))+"px")};t.addEventListener("scroll",f,{passive:true});new MutationObserver(f).observe(t,{childList:true,subtree:true});if(window.ResizeObserver)new ResizeObserver(f).observe(t);f()}
function close(){if(!F)return;const id=F.id;F.el.remove();F=null;const pg=document.querySelector("#pjv");if(pg&&pg.dataset.pg===id&&window.NGPM)NGPM.open(id);else if(window.NGPM)NGPM.draw()}
/* one change of his: kept with the project, can be undone */
function edit(fn){const p=P.get(F.id);if(!p)return false;F.undo.push(JSON.stringify(p.web||null));if(F.undo.length>40)F.undo.shift();const w=p.web||(p.web={v:1});w.n=w.n||{};w.e=w.e||{};fn(w,p);if(!P.save(p)){F.undo.pop();toast("Couldn't save: this phone's storage for the app is full. Make a backup in Help, then free some space");return false}return true}
function undo(){const s=F.undo.pop();if(s==null)return;if(s.un){NGPM.unidentify(F.id,s.un);F.sel=null;paint();return}const p=P.get(F.id);const w=JSON.parse(s);if(w)p.web=w;else delete p.web;P.save(p);F.sel=null;paint()}
function paint(){const p=P.get(F.id);if(!p){close();return}F.M=build(p,F.o);const M=F.M;F.el.classList.toggle("ed",F.ed);F.el.classList.toggle("lk",!!F.link);F.el.querySelector(".fwed").textContent=F.ed?"Done":"Edit";const o=F.el.querySelector(".fwo");o.innerHTML=world(M,F.o,"fx");
  if(F.sel&&!(F.sel[0]==="n"?M.nodes.has(F.sel.slice(1)):M.edges.has(F.sel.slice(1))))F.sel=null;
  o.querySelectorAll(".fwn").forEach(b=>b.addEventListener("click",()=>{if(F.mv)return;tapN(b.dataset.n)}));o.querySelectorAll(".fwe").forEach(g=>g.addEventListener("click",ev=>{if(F.mv)return;ev.stopPropagation();F.link=null;F.sel="e"+g.dataset.e;focus();tray()}));focus();tray()}
function focus(){const M=F.M,o=F.el.querySelector(".fwo");const s=F.sel;const on=new Set(),oe=new Set();if(s){if(s[0]==="n"){on.add(s.slice(1));for(const e of M.edges.values())if(shown(e,F.o)&&(e.a===s.slice(1)||e.b===s.slice(1))){oe.add(e.k);on.add(e.a);on.add(e.b)}}else{const e=M.edges.get(s.slice(1));oe.add(e.k);on.add(e.a);on.add(e.b)}}
  o.classList.toggle("fo",!!s&&!F.link);o.querySelectorAll(".fwn").forEach(b=>{b.classList.toggle("on",on.has(b.dataset.n));b.classList.toggle("fwme",s==="n"+b.dataset.n)});o.querySelectorAll(".fwe,.fwu").forEach(g=>g.classList.toggle("on",oe.has(g.dataset.e)))}
function tapN(k){if(F.link&&!F.link.to){if(k===F.link.a)return;F.link.to=k;tray();return}F.link=null;F.sel=F.sel==="n"+k?null:"n"+k;focus();tray()}

/* pan, pinch, and in edit mode drag things where he wants them */
function fit(){const v=F.el.querySelector(".fwp0"),[x0,y0,x1,y1]=F.M.box;const w=v.clientWidth,h=v.clientHeight;const s=Math.max(.52,Math.min(1.15,w/(x1-x0),h/(y1-y0)));const s2=Math.min(s,w/(x1-x0)>.62?w/(x1-x0):s);F.T={f:1,s:s2,x:(w-(x1-x0)*s2)/2-x0*s2,y:Math.max(0,(h-(y1-y0)*s2)/2)-y0*s2}}
function zoom(k,cx,cy){F.T.f=0;const v=F.el.querySelector(".fwp0");const t=F.T;if(cx==null){cx=v.clientWidth/2;cy=v.clientHeight/2}const s=Math.max(.4,Math.min(3,t.s*k));t.x=cx-(cx-t.x)*s/t.s;t.y=cy-(cy-t.y)*s/t.s;t.s=s}
function tf(){if(!F||!F.T)return;const v=F.el.querySelector(".fwp0"),t=F.T,[x0,y0,x1,y1]=F.M.box;F.el.querySelector(".fwz").hidden=!!t.f;/* never lose the web off the edge */t.x=Math.min(v.clientWidth-60-x0*t.s,Math.max(60-x1*t.s,t.x));t.y=Math.min(v.clientHeight-60-y0*t.s,Math.max(60-y1*t.s,t.y));F.el.querySelector(".fwo").style.transform=`translate(${t.x}px,${t.y}px) scale(${t.s})`}
function gestures(v){const pt=new Map();let d0=0,drag=null;const loc=e=>{const r=v.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  v.addEventListener("pointerdown",e=>{if(e.target.closest(".fwz"))return;pt.set(e.pointerId,loc(e));if(pt.size===1){F.mv=0;F.sum=0;const b=F.ed&&!F.link&&e.target.closest(".fwn");drag=b?{b,k:b.dataset.n}:null}else drag=null;d0=0});
  const mv=e=>{if(!F||!pt.has(e.pointerId))return;const a=pt.get(e.pointerId),b=loc(e);const dx=b[0]-a[0],dy=b[1]-a[1];F.sum+=Math.hypot(dx,dy);if(!F.mv&&F.sum<7&&pt.size===1)return;F.mv=1;
    if(pt.size>=2){pt.set(e.pointerId,b);const [p1,p2]=[...pt.values()];const d=Math.hypot(p1[0]-p2[0],p1[1]-p2[1]);if(d0)zoom(d/d0,(p1[0]+p2[0])/2,(p1[1]+p2[1])/2);d0=d;F.T.x+=dx/2;F.T.y+=dy/2;tf();return}
    pt.set(e.pointerId,b);if(drag){const n=F.M.nodes.get(drag.k);if(!n)return;n.x+=dx/F.T.s;n.y+=dy/F.T.s;drag.go=1;drag.b.style.left=n.x+"px";drag.b.style.top=n.y+"px";lines(n);return}F.T.x+=dx;F.T.y+=dy;F.T.f=0;tf()};
  const up=e=>{if(!pt.delete(e.pointerId)||!F)return;d0=0;if(drag&&drag.go){const n=F.M.nodes.get(drag.k);drag=null;edit(w=>{const o=w.n[n.k]=w.n[n.k]||{};o.x=Math.round(n.x);o.y=Math.round(n.y)});paint()}drag=null;if(!pt.size)setTimeout(()=>{if(F&&!pt.size)F.mv=0},60)};
  const on=(t,f)=>{const g=e=>{if(!F||!document.contains(v)){window.removeEventListener(t,g);return}f(e)};window.addEventListener(t,g)};on("pointermove",mv);on("pointerup",up);on("pointercancel",up);
  v.addEventListener("click",e=>{if(F.mv||e.target.closest(".fwn,.fwe,.fwz"))return;if(F.sel||F.link){F.sel=null;F.link=null;paint()}});
  v.addEventListener("wheel",e=>{e.preventDefault();const [x,y]=loc(e);zoom(Math.exp(-e.deltaY*.0015),x,y);tf()},{passive:false})}
function lines(n){const o=F.el.querySelector(".fwo");for(const e of F.M.edges.values())if(e.a===n.k||e.b===n.k){const d=path(F.M,e);o.querySelectorAll(`[data-e="${CSS.escape(e.k)}"]`).forEach(g=>(g.tagName==="path"?[g]:g.querySelectorAll("path")).forEach(x=>x.setAttribute("d",d)))}}

/* ---------- the panel under the web ---------- */
const nmOf=k=>{const n=F.M.nodes.get(k);return n?n.name:k};
const plu=(k,w)=>k.startsWith("g:")&&F.M.nodes.get(k)&&!F.M.nodes.get(k).nm&&!(TAX[k.slice(2)]&&TAX[k.slice(2)].g&&!TAX[k.slice(2)].g.sci)?w.replace(/^(eat|live|help|shelter|drink|hunt|pollinate)s\b/,"$1").replace(/^pushes/,"push"):w;
const say=e=>`${nmOf(e.a)} ${plu(e.a,e.lb||TY[e.t][0])} ${/^r:|^g:/.test(e.b)&&!(TAX[e.b.slice(2)]&&TAX[e.b.slice(2)].g&&!TAX[e.b.slice(2)].g.sci)?nmOf(e.b).toLowerCase():nmOf(e.b)}`;
const EVT={you:"You set this",seen:"You saw it here",away:"From another of your spots",rec:"On record",likely:"Likely"};
function evText(e){if(e.ev==="you")return e.was?"You confirmed this link.":"You added this link.";if(e.ev==="seen")return `From your note${e.ts?" on "+day(e.ts):""}${e.n>1?`, noted ${e.n} times`:""}.`;if(e.ev==="away")return e.at?`You set this in your “${e.at}” web.`:`From a note you made somewhere else${e.ts?" on "+day(e.ts):""}.`;if(e.ev==="rec")return "A known link from the app's species records. You haven't noted it here yet.";return "What this kind of animal generally eats or does. Nobody has seen it here, so watch for it."}
const btn=(a,l,c)=>`<button type="button" data-a="${a}" class="${c||""}">${l}</button>`;
function tray(){const t=F.el.querySelector(".fwt"),M=F.M;const D={};let h="";
  if(F.link)h=F.link.to?linkForm():`<h3>Link ${esc(nmOf(F.link.a))} to…</h3><p>Tap the other one in the web.</p><div class="fwa">${btn("cancel","Cancel")}</div>`;
  else if(F.add)h=addForm();else if(F.sel&&F.sel[0]==="n")h=nodeTray(M.nodes.get(F.sel.slice(1)));else if(F.sel)h=edgeTray(M.edges.get(F.sel.slice(1)));else h=F.ed?editTray():homeTray();
  const tk=F.link?"l":F.add?"a":F.sel||"";const keep=F.tk===tk?t.scrollTop:0;F.tk=tk;t.innerHTML=h;t.scrollTop=keep;t.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>act(b.dataset.a,b));t.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{F.sel=b.dataset.go;focus();tray()});if(F.add)wireAdd(t)}
function homeTray(){const M=F.M,L=reads(M);const env=[];for(const g of P.ground(M.p,M.V))env.push(cap((N().MHALL&&N().MHALL[g]||g).toLowerCase()));for(const a of P.place(M.p).at.slice(0,4))if(!env.includes(a))env.push(a);const v0=M.V[0];if(v0){const d=P.damp(v0);if(d!=null)env.push(d?"Damp on your last visit":"Dry on your last visit")}const T=M.V.map(v=>v.wx&&v.wx.T).filter(x=>x!=null);if(T.length){const a=Math.min(...T),b=Math.max(...T);env.push(a===b?a+"°F":a+" to "+b+"°F")}
  const mo=[...M.edges.values()].filter(e=>e.more).length;return startNote(M.p,M)+`<p class="fwtl">${tally(M)}. Tap anything to see its links.</p>${env.length?`<div class="fwch">${env.map(x=>`<span>${esc(x)}</span>`).join("")}</div>`:""}
  <div class="fwlg"><span><i class="a"></i>You saw or set it</span><span><i class="b"></i>On record</span><span><i class="c"></i>Likely, not seen here (thin and pale)</span></div><p class="fws1">Arrows point from food to whoever eats it. Blue lines show where something lives.</p>
  ${L.length?`<h3>What it suggests</h3>${L.map(x=>`<p class="fwr">${esc(x)}</p>`).join("")}`:""}
  <div class="fwa">${btn("only",F.o.only?"Show likely links":"Hide likely links")}${mo&&!F.o.only?btn("more",F.o.more?"Fewer likely links":`Show ${mo} more likely`):""}${M.cut?btn("all",`Show ${M.cut} more species`):F.o.all?btn("all","Show fewer species"):""}</div>`}
/* short readings of the place; careful to say what's only likely */
function reads(M){const out=[];const A=[...M.nodes.values()].filter(n=>n.kind!=="r"&&!n.maybe),E=[...M.edges.values()];if(!A.length)return ["Nothing here yet. Add a visit, a note or a photo and the web starts itself."];
  const arg=M.nodes.get("s"+ARG);if(arg)out.push(`Argentine ants${arg.max>=4?" in a big colony":""} tend to push out native ants and can change who else lives in a spot. Compare visits to see whether the others hold on${arg.unsure||arg.maybe?", and confirm the ID first":""}.`);
  const an=A.filter(n=>n.kind==="a");const hunt=an.filter(n=>n.lv>=2);const top=an.filter(n=>n.lv===3);
  if(an.length>=2&&!top.length)out.push("No spider, centipede or other top hunter here yet. With this much to eat there may be one: check under bark and the damp lower layer.");
  const deg=an.map(n=>[n,E.filter(e=>e.b===n.k&&e.t==="eat").map(e=>e.a)]).sort((a,b)=>b[1].length-a[1].length)[0];if(deg&&deg[1].length>=2)out.push(`${deg[0].name} may feed the most others here: ${deg[1].slice(0,3).map(k=>M.nodes.get(k).name).join(", ")}.`);
  const lone=an.filter(n=>!E.some(e=>e.a===n.k));if(lone.length)out.push(`No food link yet for ${lone.slice(0,2).map(n=>n.name).join(" or ")}. If you catch it eating, write it in a note.`);
  const mb=[...M.nodes.values()].filter(n=>n.maybe).length;if(mb)out.push(`${mb} from your photos still need${mb===1?"s":""} a yes or no. Tap the ones marked with a question mark.`);
  if(!E.some(e=>e.ev==="seen"||e.ev==="you")&&hunt.length)out.push("Every link so far is general knowledge. One note like “earwigs eating springtails” turns it into something you saw.");return out.slice(0,4)}
function nodeTray(n){const M=F.M;const E=[...M.edges.values()].filter(e=>e.a===n.k||e.b===n.k).sort((a,b)=>EV[b.ev]-EV[a.ev]);const bits=[];if(n.seen&&n.chk&&n.src==="find")bits.push(`Seen on ${n.seen} of ${n.chk} visit${n.chk>1?"s":""}`);if(n.max>=2&&N().COUNTW)bits.push(`up to ${N().COUNTW[n.max]}`);if(n.src==="note")bits.push("from your notes, not logged as a find");if(n.src==="you")bits.push("in the web only, not logged as a find");if(n.maybe)bits.push(`Maybe, from your photo on ${day(n.last)}`);if(n.unsure)bits.push("not a confirmed ID yet");
  const mh=n.id?here(M,n.id):[];if(mh.length)bits.push("found "+mh.map(m=>(N().mhL?N().mhL(n.id,m):m).toLowerCase()).join(", "));const nt=n.nt||n.q;
  return `<div class="fwhd">${pic(n)}<div><h3>${esc(n.name)}</h3>${n.id&&sN(n.id)&&sS(n.id)!==n.name?`<i>${esc(sS(n.id))}</i>`:n.grp?`<i>${TAX[n.tax]&&TAX[n.tax].g&&TAX[n.tax].g.sci?esc(TAX[n.tax].g.sci)+", kind":"Kind"} not known yet</i>`:""}</div></div>${bits.length?`<p>${esc(cap(bits.join(", ")))}.</p>`:n.kind==="r"?`<p>Part of the food base. It shows up because something here lives on it.</p>`:""}${nt?`<p class="fwqt">“${esc(nt)}”</p>`:""}
  ${n.grp&&n.seen?`<p class="fws1">Its links are only what holds for the whole group. They update when you find out which kind it is.</p>`:""}
  ${n.maybe?`<div class="fwa">${btn("yes","Yes, log it","go")}${btn("no","No, it isn't")}</div>`:""}
  ${E.length?`<div class="fwl">${E.map(e=>`<button type="button" data-go="${esc("e"+e.k)}"><span>${esc(cap(say(e)))}</span><em class="${e.ev}">${EVT[e.ev]}</em></button>`).join("")}</div>`:`<p>No links yet.</p>`}
  <div class="fwa">${n.id?btn("sp","Species card"):""}${n.grp&&n.seen&&window.NGPM&&NGPM.group&&P.gstats(M.p,M.V,M.st).some(g=>g.k===n.tax)?btn("gp","What we know, and naming it",F.ed?"":"go"):""}${F.ed?btn("link","＋ Link to…","go")+(n.kind!=="r"?btn("as",n.grp||n.kind==="o"?"Name the species":"Change what it is"):"")+btn("nt",n.nt?"Edit note":"Add a note")+btn("hide","Remove","rm"):btn("ed","Edit")}</div>`}
function here(M,id){const c={};for(const e of X.LOG)if(+e.id===id&&!e.miss&&P.dist(e.la,e.lo,M.q.la,M.q.lo)<=M.q.r+6)for(const m of (e.ob&&e.ob.mh||[]).concat(N().parse&&e.note?N().parse(e.note,id).mh:[]))c[m]=(c[m]||0)+1;return Object.keys(c).sort((a,b)=>c[b]-c[a]).slice(0,3)}
function edgeTray(e){return `<h3>${esc(cap(say(e)))}</h3><p>${esc(evText(e))}</p>${e.q?`<p class="fwqt">“${esc(e.q)}”</p>`:""}
  <div class="fwa">${e.ev!=="you"&&e.ev!=="seen"?btn("ok","That's right","go"):""}${btn("not","Not here")}${btn("never","Never true","rm")}</div>
  ${F.ed?`<p class="fws1">Change it to:</p><div class="fwa">${Object.entries(TY).filter(([k])=>k!==e.t&&k!=="own").map(([k,t])=>btn("ty:"+k,t[1])).join("")}${btn("swap","Swap direction")}${btn("word","My own words")}</div>`:`<div class="fwa">${btn("ed","Edit")}</div>`}
  <p class="fws1">“Not here” removes it from this web. “Never true” removes it from all your project webs.</p>`}
function editTray(){const w=P.get(F.id).web;return `<h3>Edit the web</h3><p>Drag things where you want them. Tap one to link, rename or remove it, or tap a line to change it. The app never undoes your changes.</p><div class="fwa">${btn("add","＋ Add something","go")}${F.undo.length?btn("undo","Undo"):""}${w&&Object.values(w.n||{}).some(x=>x.x!=null)?btn("tidy","Tidy up"):""}${w&&hiddenN(w)?btn("back",`Bring back ${hiddenN(w)} removed`):""}${w&&(Object.keys(w.n||{}).length||Object.keys(w.e||{}).length)?btn("reset","Undo all my changes","rm"):""}</div>`}
const hiddenN=w=>Object.values(w.n||{}).filter(x=>x.hide).length+Object.values(w.e||{}).filter(x=>x&&!x.on).length;
function linkForm(){const {a,to}=F.link;const A=esc(nmOf(a)),B=esc(nmOf(to));return `<h3>How are they linked?</h3><div class="fwa col">${btn("lk:eat:0",`${A} eats ${B}`)}${btn("lk:eat:1",`${B} eats ${A}`)}${btn("lk:home:0",`${A} lives in or on ${B}`)}${btn("lk:home:1",`${B} lives in or on ${A}`)}${btn("lk:help:0",`${A} helps ${B}`)}${btn("lk:push:0",`${A} pushes out ${B}`)}${btn("lk:poll:0",`${A} pollinates ${B}`)}</div><label class="fwf">Or in your own words<input id="fwW" type="text" maxlength="50" placeholder="e.g. steals food from"></label><div class="fwa">${btn("lkw","Add it","go")}${btn("cancel","Cancel")}</div>`}
/* adding, or naming, a species or thing */
function addForm(){const as=F.add.as;return `<h3>${as?`What is ${esc(nmOf(as))}?`:"Add to the web"}</h3><label class="fwf"><input id="fwQ" type="search" maxlength="60" autocomplete="off" placeholder="${as?"Search the app's species":"Species, group or anything else"}"></label><div class="fwsr" id="fwR"></div>${as?`<label class="fwf">Or just rename it<input id="fwNm" type="text" maxlength="40" value="${esc(nmOf(as))}"></label>`:""}<div class="fwa">${as?btn("ren","Save name","go"):""}${btn("cancel","Cancel")}</div>`}
function wireAdd(t){const q=t.querySelector("#fwQ"),r=t.querySelector("#fwR");const as=F.add.as;const row=(id)=>`<button type="button" data-k="s${id}"><span class="fwp" style="${esc(X.thumbCss(id)||"")}"></span><span><b>${esc(sN(id)||sS(id))}</b><i>${esc(sS(id))}</i></span></button>`;
  const run=()=>{const v=q.value.trim();const nx=!as?Object.entries(RES).filter(([c,x])=>!F.M.nodes.has("r:"+c)&&(!v||x[0].toLowerCase().includes(v.toLowerCase()))):[];let h="";if(v.length>=2){const T=as?[]:[...new Set(Object.keys(TAX).filter(k=>TAX[k][0].toLowerCase().startsWith(v.toLowerCase())).concat(N().grpSearch?N().grpSearch(v,4):[]))].filter(k=>tax(k)&&!F.M.nodes.has("g:"+k)).slice(0,6).map(k=>[k,TAX[k]]);h+=T.map(([k,x])=>`<button type="button" data-k="g:${k}"><span class="fwp r">${ico("thing")}</span><span><b>${esc(x[0])}</b><i>Kind not known yet</i></span></button>`).join("");
      const ids=X.taxSearch(v,{a:1,p:1,f:1},14).filter(x=>x.t==="sp").map(x=>+x.v);h+=ids.slice(0,8).map(row).join("");if(!as)h+=`<div class="fwnew">Add “${esc(v)}” as its own thing: ${[["a","Animal"],["p","Plant"],["f","Fungus"],["o","Other"]].map(([k,l])=>`<button type="button" data-o="${k}">${l}</button>`).join("")}</div>`}
    h+=v.length<2||nx.length&&v?nx.map(([c,x])=>`<button type="button" data-k="r:${c}"><span class="fwp r">${ico(x[1])}</span><span><b>${esc(x[0])}</b></span></button>`).join(""):"";r.innerHTML=h;
    r.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>addN(b.dataset.k,as));r.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>addN("x:"+norm(v),null,{nm:cap(v),kd:b.dataset.o}))};q.oninput=run;run()}
function addN(k,as,x){const n=as&&F.M.nodes.get(as);/* a group counted on visits becomes the species there too, not just in this web */if(as&&n&&n.tax&&as==="g:"+n.tax&&k[0]==="s"&&n.seen&&window.NGPM&&NGPM.identify){if(NGPM.identify(F.id,n.tax,+k.slice(1))){F.undo=[{un:n.tax}];F.add=null;F.sel="n"+k;paint();return}}
  const ok=edit(w=>{if(as){if(as===k){return}const o=w.n[as]=w.n[as]||{};o.as=+k.slice(1);delete o.hide;if(n.seen)o.sn=n.seen;const t=w.n[k];if(t){delete t.hide;delete t.as}if(o.x!=null){w.n[k]=Object.assign(w.n[k]||{},{x:o.x,y:o.y})}}
    else{const o=w.n[k]=Object.assign(w.n[k]||{},x||{},{cx:1});delete o.hide;delete o.as}});if(!ok)return;F.add=null;F.sel="n"+k;paint();if(!as)toast(`Added. Tap “＋ Link to…” to connect it`)}
function setE(w,a,b,t,on,x){w.e[ek(a,b,t)]=Object.assign({a,b,t,on,at:Date.now()},x||{})}
function act(a,b){const M=F.M,s=F.sel;const n=s&&s[0]==="n"?M.nodes.get(s.slice(1)):null,e=s&&s[0]==="e"?M.edges.get(s.slice(1)):null;
  if(a==="cancel"){F.link=null;F.add=null;focus();tray()}
  else if(a==="only"){F.o.only=!F.o.only;paint()}else if(a==="more"){F.o.more=!F.o.more;paint()}else if(a==="all"){F.o.all=!F.o.all;F.sel=null;paint();fit();tf()}
  else if(a==="ed"){F.ed=true;paint()}
  else if(a==="sp"){X.openInfo(n.id)}
  else if(a==="gp"){const id=F.id;F.el.remove();F=null;NGPM.group(id,n.tax)}
  else if(a==="yes"||a==="no"){NGPM.answer(n.maybe,a==="yes"?n.id:0);F.sel=null;paint()}
  else if(a==="link"){F.link={a:n.k};focus();tray()}
  else if(a==="as"){F.add={as:n.k};tray()}
  else if(a==="add"){F.sel=null;F.add={};focus();tray()}
  else if(a==="ren"){const v=F.el.querySelector("#fwNm").value.trim();const k=F.add.as;if(v&&edit(w=>{(w.n[k]=w.n[k]||{}).nm=v})){F.add=null;paint()}}
  else if(a==="nt"){const t=F.el.querySelector(".fwt");t.innerHTML=`<h3>${esc(n.name)}</h3><label class="fwf">Your note<textarea id="fwN" rows="3" maxlength="400"></textarea></label><div class="fwa"><button type="button" class="go" id="fwNs">Save</button></div>`;const x=t.querySelector("#fwN");x.value=n.nt||"";t.querySelector("#fwNs").onclick=()=>{const v=x.value.trim();if(edit(w=>{const o=w.n[n.k]=w.n[n.k]||{};if(v)o.nt=v;else delete o.nt}))paint()}}
  else if(a==="hide"){if(edit(w=>{const o=w.n[n.k]=w.n[n.k]||{};if(o.cx&&n.src==="you"){delete w.n[n.k]}else o.hide=1;/* a species that stands in for a group goes with it */for(const x of Object.values(w.n))if("s"+x.as===n.k)x.hide=1})){F.sel=null;paint();toast(`Removed from the web. Your finds are untouched`)}}
  else if(a==="ok"){if(edit(w=>setE(w,e.a,e.b,e.t,1,{lb:e.lb||""})))paint()}
  else if(a==="not"||a==="never"){if(edit(w=>setE(w,e.a,e.b,e.t,0,a==="never"?{all:1}:{}))){F.sel=null;paint();toast(a==="never"?"Removed from all your webs":"Removed from this web")}}
  else if(a.startsWith("ty:")){const t=a.slice(3);if(edit(w=>{setE(w,e.a,e.b,e.t,0);setE(w,e.a,e.b,t,1,{lb:""})})){F.sel="e"+ek(e.a,e.b,t);paint()}}
  else if(a==="swap"){if(edit(w=>{setE(w,e.a,e.b,e.t,0);setE(w,e.b,e.a,e.t,1,{lb:""})})){F.sel="e"+ek(e.b,e.a,e.t);paint()}}
  else if(a==="word"){const t=F.el.querySelector(".fwt");t.innerHTML=`<h3>${esc(nmOf(e.a))} … ${esc(nmOf(e.b))}</h3><label class="fwf">Say it your way<input id="fwL" type="text" maxlength="50" placeholder="e.g. steals food from"></label><div class="fwa"><button type="button" class="go" id="fwLs">Save</button></div>`;const x=t.querySelector("#fwL");x.value=e.lb||TY[e.t][0];t.querySelector("#fwLs").onclick=()=>{const v=x.value.trim();if(v&&edit(w=>setE(w,e.a,e.b,e.t,1,{lb:v})))paint()}}
  else if(a.startsWith("lk:")){const [,t,r]=a.split(":");const {a:x,to}=F.link;const A=r==="1"?to:x,B=r==="1"?x:to;if(edit(w=>setE(w,A,B,t,1,{lb:""}))){F.link=null;F.sel="e"+ek(A,B,t);paint()}}
  else if(a==="lkw"){const v=F.el.querySelector("#fwW").value.trim();if(!v){toast("Write how they're linked first");return}const {a:x,to}=F.link;if(edit(w=>setE(w,x,to,"own",1,{lb:v}))){F.link=null;F.sel="e"+ek(x,to,"own");paint()}}
  else if(a==="undo")undo();
  else if(a==="tidy"){if(edit(w=>{for(const k in w.n){delete w.n[k].x;delete w.n[k].y}})){paint();fit();tf()}}
  else if(a==="back"){if(edit(w=>{for(const k in w.n)delete w.n[k].hide;for(const k in w.e)if(!w.e[k].on)delete w.e[k]}))paint()}
  else if(a==="reset"){if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to undo them all";return}if(edit(w=>{w.n={};w.e={}})){paint();fit();tf()}}
  else if(a==="st1"||a==="st0"){if(edit(w=>{w.st=1;if(a==="st1")for(const x of starter(M)){const o=w.n[x.k]=Object.assign(w.n[x.k]||{},{cx:1,nt:x.nt},x.nm?{nm:x.nm}:{},x.n?{n:x.n}:{},x.q?{q:1}:{});delete o.hide}})){paint();fit();tf()}}}

/* ---------- the first web: the mulch pile, from what Roman told Claude on Dec 29 ----------
   Offered once, on a mulch project, and only what isn't in its web already. They join the web, not his finds. */
const MULCH=[{k:"s68165",t:"Formicidae",n:4,q:1,nt:"A whole colony in about a quarter of the pile, with an open entrance near the top of one mound. Likely this species, going by one photo."},{k:"g:Dermaptera",t:"Dermaptera",nt:"Plenty of them in the pile."},{k:"g:Collembola:pale",t:"Collembola",nm:"Pale springtails",nt:"Off-white ones. Hopped off before a clear photo."},{k:"g:Collembola:orange",t:"Collembola",nm:"Orange springtail",nt:"One orange one. May be a second kind."},{k:"s47684",id:47684,l:"a crawling slime mold",nt:"On the underside of a piece of bark that used to sit in the pile."}];
const starter=M=>MULCH.filter(x=>x.nm?![...M.nodes.values()].some(n=>n.id&&inTax(n,x.t)&&!n.maybe):x.id?!M.nodes.has(x.k):![...M.nodes.values()].some(n=>inTax(n,x.t)&&!n.maybe));
function startNote(p,M){if(p.web&&p.web.st||!/mulch/i.test(p.name+" "+(p.ask||""))||!starter(M).length)return "";const L=starter(M).map(x=>x.l||(x.k==="s68165"?"Argentine ants":(x.nm||TAX[x.t][0]).toLowerCase()));return `<div class="fwst"><b>Is this the mulch pile you told me about?</b><p>I can start its web with what you described on December 29: ${esc(L.join(", "))}. They're only added to the web, so your finds stay as they are.</p><div class="fwa">${btn("st1","Add them","go")}${btn("st0","No thanks")}</div></div>`}
/* one sentence on what a whole group eats, or "" when its families differ too much to say */
const CN={spring:"springtails",iso:"isopods",amph:"landhoppers",milli:"millipedes",term:"termites",ear:"earwigs",worm:"worms",snail:"snails and slugs",roach:"cockroaches",silver:"silverfish",bark:"barklice",cricket:"crickets",hopper:"grasshoppers",beetd:"beetles",beetw:"wood-boring beetles",beetp:"plant-eating beetles",beetg:"ground beetles",ant:"ants",spider:"spiders",mite:"mites",mitep:"plant mites",aphid:"aphids",bug:"plant bugs",cater:"caterpillars",lep:"butterflies",bee:"bees",wasp:"wasps",gnat:"gnats",fly:"flies",eggs:"insect eggs"};
function diet(k){const x=tax(k);const d=x&&(x.g?x.d:x[1]?FAM[x[1]]:null);if(!d)return "";const L=[...new Set(d.e.map(c=>CN[c]).filter(Boolean))].slice(0,5).concat(d.r.slice(0,3).map(c=>RES[c][0].toLowerCase()));return L.length?L.length>1?L.slice(0,-1).join(", ")+" and "+L[L.length-1]:L[0]:""}
window.NGFW={build,diet,open,close,card,facts,isOpen:()=>!!F,refresh(){if(F)paint()},get F(){return F}};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&F){e.stopImmediatePropagation();close()}},true);
})();
