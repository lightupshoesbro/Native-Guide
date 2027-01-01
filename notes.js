/* Field notes: structured observations on finds (how many, where exactly, what it was doing, who it was with or eating),
   a rule-based review that turns notes into facts per species, and what the rest of the app shows from them.
   Shared by the journal (index.html) and the Field Map (map/index.html loads ../notes.js). Works offline. */
(function(){
"use strict";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();
const FJ=()=>{try{return window.__FJ||(window.parent!==window&&window.parent.__FJ)||null}catch(e){return null}};
const DD=()=>{const f=FJ();return f&&f.D||window.D||null};
const sp=id=>{const D=DD();return D&&D.sp[id]||null};
const nm=id=>{const s=sp(id);return s?(s.n||s.s):(NGN.host&&NGN.host.name?NGN.host.name(id):"")};

/* ---------- vocabulary ---------- */
const COUNT=[[1,"Just one"],[2,"A few (2–5)"],[3,"A group (6–20)"],[4,"A big colony (20+)"]];
/* life stage of what you found (Dec 29, Roman: an egg case ID'd as brown widow should log as eggs, not a spider) */
const LSTG=[["adult","Adult"],["young","Young (nymph, larva, spiderlings)"],["eggs","Eggs, egg case or egg sac"],["pupa","Pupa, chrysalis or cocoon"],["molt","Shed skin"],["sign","Sign (web, nest, gall, damage)"]];
const LSW={adult:"adult",young:"young",eggs:"eggs or egg case",pupa:"pupa or cocoon",molt:"shed skin",sign:"sign"};
/* camera stage (bioclip) -> life stage chip, and back to the map's stage words (stayMin) */
function lsFromCam(st){st=String(st||"").replace("~","").toLowerCase();if(!st)return null;if(/egg|ootheca/.test(st))return "eggs";if(/larva|nymph|young|caterpillar|spiderling/.test(st))return "young";if(/pupa|chrysalis|cocoon/.test(st))return "pupa";if(/molt/.test(st))return "molt";if(/sign|gall|web|nest|tent|bag|case|frass/.test(st))return "sign";if(/male|female|alate|adult/.test(st))return "adult";return null}
const LS2CAM={eggs:"egg",young:"young",pupa:"pupa",molt:"molt",sign:"sign",adult:"adult"};
function lsStage(ls,old){if(!ls)return old||null;if(old&&lsFromCam(old)===ls)return old;return LS2CAM[ls]||old||null}
const COUNTW={1:"one",2:"a few",3:"a group of 6–20",4:"a big colony of 20+"};
const MH={
 a:[["rock","Under a rock"],["wood","In or under wood"],["debris","Under trash or debris"],["litter","In leaf litter"],["soil","In soil or a burrow"],["crack","In a crack or crevice"],["bark","On or under bark"],["leaf","On leaves"],["flower","On flowers"],["stem","On stems or twigs"],["web","In a web"],["wall","On a wall or building"],["indoor","Indoors"],["light","At a light"],["wet","In water or a wet spot"],["ground","On open ground"],["fly","Flying"]],
 p:[["sun","Full sun"],["shade","Shade"],["wet","Wet ground"],["dry","Dry slope"],["disturbed","Disturbed ground or lot"],["planted","Planted or landscaped"],["crack","Pavement crack"],["edge","Trail or path edge"]],
 f:[["wood","On dead wood"],["live","On a living tree or plant"],["lawn","In lawn or grass"],["mulch","In mulch or wood chips"],["litter","In leaf litter"],["soil","On bare soil"],["bark","On bark"],["rock","On rock or concrete"]]};
const BH={
 a:[["feed","Feeding"],["hunt","Hunting or ambushing"],["mate","Mating"],["eggs","Laying eggs"],["guard","Guarding eggs or young"],["young","With young"],["molt","Molting"],["build","Building a web, nest or burrow"],["hide","Hiding or resting"],["cluster","Clustered together"],["defend","Defensive display or fleeing"],["dead","Dead"],["parasit","Parasitized or sick"]],
 p:[["flower","Flowering"],["fruit","Fruiting or seeding"],["new","New growth"],["dormant","Dormant or dried back"],["eaten","Being eaten"],["galls","With galls"],["seedling","Seedlings"]],
 f:[["fruit","Fruiting"],["spore","Dropping spores"],["young","Young or just emerging"],["old","Old or decaying"],["eaten","Being eaten"]]};
const RELS=[["eat","It was eating"],["eaten","It was being eaten by"],["on","It was on (plant or fungus)"],["with","Sharing the spot with"],["host","Something was living on it"]];
const RELW={eat:"Seen eating",eaten:"Seen being eaten by",on:"Seen on",with:"Found with",host:"Seen with on it"};
const STAGE=[["","Any age"],["adult","Adults"],["young","Young"],["eggs","Eggs"]];
const lab=(arr,k)=>{const x=arr.find(a=>a[0]===k);return x?x[1]:k};
const MHALL=Object.assign({},...Object.values(MH).reverse().map(a=>Object.fromEntries(a)));
const BHALL=Object.assign({},...Object.values(BH).reverse().map(a=>Object.fromEntries(a)));
const kOf=id=>{const s=sp(id);return s&&(s.k==="p"||s.k==="f")?s.k:"a"};
const mhL=(id,c)=>{if(String(c).startsWith("x:"))return c.slice(2);const x=MH[kOf(id)].find(a=>a[0]===c);return x?x[1]:MHALL[c]||c};const bhL=(id,c)=>{if(String(c).startsWith("x:"))return c.slice(2);const x=BH[kOf(id)].find(a=>a[0]===c);return x?x[1]:BHALL[c]||c};

/* ---------- group words: "isopods", "ants", "aphids"... matched against the species' taxonomy ---------- */
const GROUPS=[
 [/\b(isopods?|woodlice|woodlouse|pill ?bugs?|sow ?bugs?|roly ?polys?|rolly ?pollies)\b/,"o","Isopoda","isopods"],
 [/\b(ants?)\b/,"f","Formicidae","ants"],[/\b(aphids?)\b/,"f","Aphididae","aphids"],[/\b(spiders?)\b/,"o","Araneae","spiders"],
 [/\b(caterpillars?)\b/,"o","Lepidoptera","caterpillars"],[/\b(moths?)\b/,"o","Lepidoptera","moths"],[/\b(butterfl(y|ies))\b/,"o","Lepidoptera","butterflies"],
 [/\b(beetles?|grubs?)\b/,"o","Coleoptera","beetles"],[/\b(flies|fly|maggots?|gnats?)\b/,"o","Diptera","flies"],[/\b(bees?)\b/,"o","Hymenoptera","bees"],[/\b(wasps?)\b/,"o","Hymenoptera","wasps"],
 [/\b(earwigs?)\b/,"o","Dermaptera","earwigs"],[/\b(termites?)\b/,"o","Blattodea","termites"],[/\b(roach(es)?|cockroach(es)?)\b/,"o","Blattodea","cockroaches"],
 [/\b(crickets?|grasshoppers?|katydids?)\b/,"o","Orthoptera","crickets and grasshoppers"],[/\b(mites?)\b/,"cl","Arachnida","mites"],[/\b(springtails?)\b/,"cl","Collembola","springtails"],
 [/\b(millipedes?)\b/,"cl","Diplopoda","millipedes"],[/\b(centipedes?)\b/,"cl","Chilopoda","centipedes"],[/\b(snails?|slugs?)\b/,"cl","Gastropoda","snails and slugs"],
 [/\b(earthworms?|worms?)\b/,"cl","Clitellata","earthworms"],[/\b(scales?|mealybugs?)\b/,"o","Hemiptera","scale insects"],[/\b(leafhoppers?|true bugs?|stink ?bugs?)\b/,"o","Hemiptera","true bugs"],
 [/\b(scorpions?)\b/,"o","Scorpiones","scorpions"],[/\b(dragonfl(y|ies)|damselfl(y|ies))\b/,"o","Odonata","dragonflies"],[/\b(lacewings?)\b/,"o","Neuroptera","lacewings"]];
/* narrower groups people name when they know the kind of animal but not the species (Jan 1 2027). Looked for before the broad words above. */
const FINE=[["stone centipedes?|lithobiomorph(a|s)?|lithobiids?","o","Lithobiomorpha","stone centipedes"],["soil centipedes?|geophilomorph(a|s)?","o","Geophilomorpha","soil centipedes"],["bark centipedes?|scolopendromorph(a|s)?|scolopendrids?","o","Scolopendromorpha","bark and tropical centipedes"],
 ["globular springtails?|symphypleona","o","Symphypleona","globular springtails"],["(slender|elongate) springtails?|entomobryomorpha","o","Entomobryomorpha","slender springtails"],["flat ?backed millipedes?|polydesmida","o","Polydesmida","flat-backed millipedes"],["(bristly|pincushion) millipedes?","o","Polyxenida","bristly millipedes"],["snake millipedes?|julida","o","Julida","snake millipedes"],
 ["ground beetles?|carabids?","f","Carabidae","ground beetles"],["rove beetles?|staphylinids?","f","Staphylinidae","rove beetles"],["darkling beetles?|tenebrionids?","f","Tenebrionidae","darkling beetles"],["lady ?(bugs?|beetles?|birds?)","f","Coccinellidae","lady beetles"],["weevils?","f","Curculionidae","weevils"],["leaf beetles?","f","Chrysomelidae","leaf beetles"],["long ?horn(ed)? beetles?","f","Cerambycidae","longhorn beetles"],["scarab beetles?|scarabs?|june (beetles?|bugs?)","f","Scarabaeidae","scarab beetles"],["click beetles?","f","Elateridae","click beetles"],["carpet beetles?","f","Dermestidae","carpet beetles"],["soldier beetles?","f","Cantharidae","soldier beetles"],["jewel beetles?","f","Buprestidae","jewel beetles"],["blister beetles?","f","Meloidae","blister beetles"],
 ["jumping spiders?|salticids?","f","Salticidae","jumping spiders"],["wolf spiders?|lycosids?","f","Lycosidae","wolf spiders"],["crab spiders?","f","Thomisidae","crab spiders"],["orb ?weavers?","f","Araneidae","orb weavers"],["cellar spiders?","f","Pholcidae","cellar spiders"],["lynx spiders?","f","Oxyopidae","lynx spiders"],["cobweb spiders?","f","Theridiidae","cobweb spiders"],["ground spiders?","f","Gnaphosidae","ground spiders"],["harvest ?m[ae]n","o","Opiliones","harvestmen"],["ticks?","o","Ixodida","ticks"],
 ["crane ?(fly|flies)","f","Tipulidae","crane flies"],["hover ?(fly|flies)","f","Syrphidae","hover flies"],["robber ?(fly|flies)","f","Asilidae","robber flies"],["bee ?(fly|flies)","f","Bombyliidae","bee flies"],["blow ?(fly|flies)","f","Calliphoridae","blow flies"],["soldier ?(fly|flies)","f","Stratiomyidae","soldier flies"],["mosquito(es|s)?","f","Culicidae","mosquitoes"],
 ["land planarians?|flatworms?","f","Geoplanidae","land flatworms"],["(praying )?mantis(es)?|mantids?","o","Mantodea","mantises"],["stick insects?|walking ?sticks?","o","Phasmida","stick insects"],["silverfish","o","Zygentoma","silverfish"],["bark ?(lice|louse)","o","Psocodea","barklice"],["thrips","o","Thysanoptera","thrips"],
 ["leafhoppers?","f","Cicadellidae","leafhoppers"],["stink ?bugs?","f","Pentatomidae","stink bugs"],["assassin bugs?","f","Reduviidae","assassin bugs"],["ant ?lions?","f","Myrmeleontidae","antlions"],["(potato bugs?|jerusalem crickets?)","f","Stenopelmatidae","Jerusalem crickets"],["(camel|cave) crickets?","f","Rhaphidophoridae","camel crickets"],["katydids?","f","Tettigoniidae","katydids"],
 ["sweat bees?","f","Halictidae","sweat bees"],["mining bees?","f","Andrenidae","mining bees"],["velvet ants?","f","Mutillidae","velvet ants"],["gall wasps?","f","Cynipidae","gall wasps"],["spider wasps?","f","Pompilidae","spider wasps"]].map(x=>[new RegExp("\\b("+x[0]+")\\b"),x[1],x[2],x[3]]);
const WIDE=GROUPS.slice();GROUPS.push(...FINE);
const inGroup=(id,g)=>{const s=sp(id)||(NGN.host&&NGN.host.sp?NGN.host.sp(id):null);if(!s)return false;const v=g[1]==="o"?s.o:g[1]==="f"?s.f:g[1]==="g"?s.g:s.cl;/* some springtails are filed under the older class name */if(g[2]==="Collembola")return v===g[2]||(v==="Entognatha"&&s.o!=="Diplura");if(g[3]==="mites")return v===g[2]&&!/^(Araneae|Scorpiones|Opiliones|Solifugae|Pseudoscorpiones|Amblypygi|Uropygi)$/.test(s.o||"");return v===g[2]};
/* ---------- finds known only to a group (Jan 1 2027) ----------
   Roman: a find he can't name to species should still count, with what's true of the whole group, until it's identified.
   A group's key is its taxon name ("Lithobiomorpha"), or the word where several groups share one order ("termites"). Any order, family or genus in the app works too. */
const SHARE=new Set(["termites","cockroaches","bees","wasps","moths","butterflies","scale insects"]);const gkey=g=>SHARE.has(g[3])?g[3]:g[2];
const BEEF=/^(Apidae|Halictidae|Megachilidae|Andrenidae|Colletidae|Melittidae)$/,BUTF=/^(Nymphalidae|Papilionidae|Pieridae|Lycaenidae|Hesperiidae|Riodinidae)$/,SCAF=/^(Coccidae|Diaspididae|Pseudococcidae|Monophlebidae|Dactylopiidae|Steingeliidae)$/;
const fitW=(f,l)=>l==="bees"?BEEF.test(f):l==="wasps"?!BEEF.test(f)&&f!=="Formicidae"&&!/^(Tenthredinidae|Argidae)$/.test(f):l==="butterflies"?BUTF.test(f):l==="moths"?!BUTF.test(f):l==="termites"?/termitidae|Hodotermit|Archotermops/i.test(f):l==="cockroaches"?!/termit|Archotermops/i.test(f):l==="scale insects"?SCAF.test(f):true;
const spx=id=>sp(id)||(NGN.host&&NGN.host.sp?NGN.host.sp(id):null);const hasG=(g,id)=>{const s=spx(id);return !!s&&inGroup(id,g)&&fitW(s.f||"",g[3])};
const allSp=()=>{const D=DD();return D?Object.values(D.sp):NGN.host&&NGN.host.all?NGN.host.all():[]};
let GC=new Map();const RK={cl:"class",o:"order",f:"family",g:"genus"};
function grp(k){if(!k)return null;if(GC.has(k))return GC.get(k);let g=GROUPS.find(x=>gkey(x)===k);if(!g)for(const r of ["g","f","o","cl"])if(allSp().some(s=>s[r]===k)){g=[null,r,k,k];break}
  let o=null;if(g){const ids=allSp().filter(s=>hasG(g,s.id)).map(s=>+s.id);const S=new Set(ids);const ks=ids.map(i=>spx(i).k);o={k,tx:g[3],name:g[3].replace(/^./,c=>c.toUpperCase()),sci:SHARE.has(k)||g[3]===k?"":g[2],rank:SHARE.has(k)?"":RK[g[1]],ids,has:i=>S.has(+i),fams:[...new Set(ids.map(i=>spx(i).f).filter(Boolean))],kind:ks[0]||"a"}}
  if(allSp().length)GC.set(k,o);return o}
/* a is the same as b or wholly inside it */const grpIn=(a,b)=>{if(a===b)return true;const x=grp(a),y=grp(b);return !!(x&&y&&x.ids.length&&x.ids.length<y.ids.length&&x.ids.every(y.has))};
const GNEG=/\b(no|not|never|without|didn'?t|don'?t|haven'?t|wasn'?t|weren'?t|zero|instead of)\b/i;
const UNIT="(?!\\s+(?:more\\s+)?(?:to|weeks?|days?|hours?|minutes?|months?|years?|times?|cm|mm|centimeters?|millimeters?|inch(?:es)?|feet|foot|species|kinds?|types?)\\b)";
const PLENTY=[[/\b(tons|hundreds|thousands|loads|swarm\w*|teeming|covered|dozens|everywhere|colony|twenty)\b/i,4],[/\b(plenty|lots|many|several|bunch|group|cluster\w*)\b/i,3],[new RegExp("\\b(six|seven|eight|nine|ten|a dozen)\\b"+UNIT,"i"),3],[/\b(few|couple|some|pair)\b/i,2],[new RegExp("\\b(two|three|four|five)\\b"+UNIT,"i"),2]];
const lotsOf=s=>{for(const [re,n] of PLENTY)if(re.test(s))return n;return 1};
/* groups a note says were there: [{k,n,q}], the narrowest word wins ("stone centipedes", not "centipedes") */
let GF=new Map();function grpFind(text){const t0=String(text||"");if(!t0)return [];if(GF.has(t0))return GF.get(t0);const out=[];
  for(const sen of t0.split(/(?<=[.!?;])\s+|\n+/)){if(GNEG.test(sen))continue;const s=sen.replace(/\bant ?hills?\b/gi,"ants").replace(/\b(?<!(crane|hover|robber|bee|blow|soldier) ?)(fly|flying|scales?)\b/gi," ").replace(/\b(termite|drywood termite) (droppings|pellets|frass)\b/gi,"termites");
    const L=mentions(s,0).filter(m=>m.g);for(const m of L){const k=gkey(m.g);const o=out.find(x=>x.k===k);const n=L.length===1?lotsOf(sen):1;if(o)o.n=Math.max(o.n,n);else out.push({k,n,q:sen.trim()})}}
  const R=out.filter(a=>!out.some(b=>b!==a&&grpIn(b.k,a.k)));if(GF.size>400)GF.clear();if(DD()||NGN.host)GF.set(t0,R);return R}
/* groups that fit a typed word, by common or scientific name */
function grpSearch(q,max){const t=norm(q);if(t.length<2)return [];const out=[];const add=k=>{if(!out.includes(k)&&grp(k))out.push(k)};for(const g of FINE.concat(WIDE))if(g[0].test(" "+t+" ")||norm(g[3]).split(" ").some((w,i,a)=>a.slice(i).join(" ").startsWith(t))||g[2].toLowerCase().startsWith(t))add(gkey(g));
  if(t.length>2)for(const r of ["o","f","g"])for(const v of new Set(allSp().map(s=>s[r])))if(v&&v.toLowerCase().startsWith(t))add(v);
  const w=k=>{const a=norm(grp(k).tx);return a.startsWith(t)?0:a.includes(" "+t)?1:2};return out.sort((a,b)=>w(a)-w(b)).slice(0,max||4)}
/* the groups the camera's guesses agree on, narrowest first: [[id,%,name]] -> keys */
function grpOf(gs){const L=(gs||[]).map(g=>+g[0]).filter(spx);if(!L.length)return [];const s=spx(L[0]);const c=[s.g,s.f,s.o,...WIDE.filter(g=>hasG(g,L[0])).map(gkey)].filter((k,i,a)=>k&&a.indexOf(k)===i&&grp(k));const all=c.filter(k=>L.every(i=>grp(k).has(i)));const out=all.length?all:c.slice(-1);if(!all.length&&L[1]){const g=WIDE.find(g=>hasG(g,L[1]));if(g&&!out.includes(gkey(g)))out.push(gkey(g))}
  return out.sort((a,b)=>grp(a).ids.length-grp(b).ids.length).filter((k,i,a)=>!a.slice(i+1).some(x=>grp(x).ids.length===grp(k).ids.length)).slice(0,3)}
const STAGEW=[[/\b(bab(y|ies)|young|juveniles?|nymphs?|larva[e]?|larvae|mancae|instars?|hatchlings?|spiderlings?|broods?)\b/,"young"],[/\b(eggs?|egg ?sacs?|ootheca[e]?)\b/,"eggs"]];
const BEHW=[[/\b(feed|feeding|fed|eat|eating|ate|eats|munching|chewing|scaveng\w*|grazing|sucking|drinking|nectaring)\b/,"feed"],[/\b(hunt\w*|ambush\w*|stalk\w*|prey(ing)?|attack\w*|caught|catching|killed|killing)\b/,"hunt"],
 [/\b(mating|mated|copulat\w*|courtship|courting|in cop)\b/,"mate"],[/\b(laying eggs|egg laying|ovipositing|oviposit\w*|laid eggs)\b/,"eggs"],[/\b(guard\w*|brooding|tending|protecting|protected by|caring for|cares for|caring mother)\b/,"guard"],[/\b(with (her |their |its )?(young|babies|brood|nymphs))\b/,"young"],
 [/\b(molt\w*|moult\w*|shed (its )?skin|exuvia\w*)\b/,"molt"],[/\b(building|spinning|digging|burrowing|nest\w*)\b/,"build"],[/\b(hiding|hidden|hid|resting|sheltering|sheltered|taking (shelter|cover))\b/,"hide"],
 [/\b(cluster\w*|aggregat\w*|huddl\w*|swarm\w*|colony|colonies|dense)\b/,"cluster"],[/\b(dead|died|carcass)\b/,"dead"],[/\b(parasit\w*|fungus infected|infected)\b/,"parasit"],[/\b(bask\w*|sunning)\b/,"hide"],[/\b(curled|rolled up|playing dead|fled|running|ran)\b/,"defend"],[/\b(pupa\w*|cocoon)\b/,"molt"]];
const MHW=[[/\bunder (?:a |the |some |same |loose |big |flat |old |these |those |my ){0,3}(rocks?|stones?|bricks?|pavers?)\b/,"rock"],[/\bunder (?:a |the |some |same |loose |big |flat |old |these |those |my ){0,3}(logs?|wood|boards?|planks?)\b/,"wood"],[/\b(rotting|rotted|rotten|decaying|dead|soft|damp|wet) (wood|logs?|stumps?|branch(es)?)\b/,"wood"],[/\b(leaf litter|dead leaves)\b/,"litter"],[/\b(in (the )?soil|in (the )?dirt|burrow)\b/,"soil"],[/\b(under ?bark|bark)\b/,"bark"],[/\b(porch light|at (a |the )?light|streetlight)\b/,"light"],[/\b(cracks?|crevices?)\b/,"crack"],[/\b(webs?)\b/,"web"],[/\b(on (a |the )?walls?|stucco)\b/,"wall"],[/\bunder (?:a |the |some |same |loose |big |flat |old |these |those |my ){0,3}(pots?|planters?|tarps?|cardboard|mats?|tiles?|plastic|trash|bins?|buckets?)\b/,"debris"],[/\b(sprinklers?|irrigation|puddles?|drains?|gutters?|pond|stream|creek)\b/,"wet"],[/\b(mulch|wood ?chips)\b/,"litter"],[/\b(indoors|inside (the )?(house|room|garage)|bathroom|kitchen)\b/,"indoor"],[/\b(on (the )?flowers?|in (the )?blooms?)\b/,"flower"],[/\b(on (the )?leaf|on (the )?leaves|underside)\b/,"leaf"]];
const EATV=/\b(feed\w*|fed|eat\w*|ate|preying|prey(ed)? (on|upon)|hunting|attacking|killed|killing|scaveng\w*|munching|chewing|sucking)\b/;

/* species names in a note: whole common names, scientific names and genus names from the app's list */
let NIDX=null;
function nameIdx(){if(NIDX)return NIDX;const D=DD();const out=[];if(D)for(const s of Object.values(D.sp)){for(const v of [s.n,s.s]){const t=norm(v);if(t.length>=5)out.push([t,s.id])}}
  out.sort((a,b)=>b[0].length-a[0].length);return NIDX=out}
function mentions(text,self,left){const n=" "+norm(text)+" ";const found=[];let rest=n;
  for(const [t,id] of nameIdx()){const pl=[t,t+"s",t+"es",t.replace(/y$/,"ies"),t.replace(/louse$/,"lice")];for(const v of pl){const i=rest.indexOf(" "+v+" ");if(i>=0){found.push({id,at:i+1,len:v.length});rest=rest.slice(0,i+1)+" ".repeat(v.length)+rest.slice(i+1+v.length);break}}}
  for(const g of FINE.concat(WIDE))for(let q=0,m;q<3&&(m=g[0].exec(rest));q++){/* up to three times: "pill bugs and earwigs under rocks, earwigs feeding on baby isopods" */{const at=m.index+(m[0][0]===" "?1:0);found.push({g,at,len:m[0].length});rest=rest.slice(0,at)+" ".repeat(m[0].length)+rest.slice(at+m[0].length)}}
  if(left)left.rest=rest;
  /* the note's own species, said in short ("earwigs" on an earwig's card) */
  return found.sort((a,b)=>a.at-b.at)}

/* ---------- reading a note ----------
   extract() goes through a note one clause at a time and works out who it's about, so "the spider was hiding under the bark of a soapberry tree,
   it had a dead earwig in its web" gives: spider shelters under the tree's bark; spider eats earwig. It covers species that aren't the note's own.
   A side is {id} (in the app), {g,tx} (a group word) or {cx,tx,k} (a name the app doesn't have; cx is its iNaturalist id when it's known, else 0). */
const PLG=[["oaks?","Quercus","oak"],["sycamores?","Platanus","sycamore"],["willows?","Salix","willow"],["cottonwoods?","Populus","cottonwood"],["eucalyptus|gum trees?","Eucalyptus","eucalyptus"],["pines?|pine trees?","Pinus","pine"],["pepper trees?","Schinus","pepper tree"],["elms?","Ulmus","elm"],["acacias?","Acacia","acacia"],["figs?|ficus|fig trees?","Ficus","fig"],["buckwheats?","Eriogonum","buckwheat"],["milkweeds?","Asclepias","milkweed"],["lupines?","Lupinus","lupine"],["mule ?fat|coyote ?(brush|bush)","Baccharis","Baccharis"],["prickly pears?","Opuntia","prickly pear"],["manzanitas?","Arctostaphylos","manzanita"],["ash trees?","Fraxinus","ash"],["walnuts?|walnut trees?","Juglans","walnut"]]
 .map(x=>[new RegExp("\\b("+x[0]+")\\b"),"g",x[1],x[2]]);
const TREEW=/\b((?:[a-z]+ ){0,5})(trees?|shrubs?|bush(?:es)?|vines?|palms?|cactus|cacti|hedges?)\b/;
const TSTOP=new Set("few many several lots multiple various numerous couple across along between among most both different a an the of this that these those some same next type types kind kinds species sort other another loose peeling bark trunk branch branches under underneath beneath behind below on in inside at to from by near around with off old older dead dying live living big small large tall little short young nearby huge tiny one two three each every all any my our its their and or but is was were are be planted imported introduced invasive native non ornamental street park seek said says called what which it i we found saw had has have as id ided app over up down fallen rotting rotten sick healthy fruit shade australian african asian chinese american european mexican californian foreign exotic unknown unidentified weird strange random".split(" "));
const DEADW="dead|drained|dried up|dried out|sucked dry|wrapped|wrapped up|half eaten|partly eaten|mummified|husks?|carcass(?:es)?|corpses?|remains|exoskeletons?|empty shells?";
const PRED=/^(Araneae|Scorpiones|Solifugae|Opiliones|Mantodea|Odonata|Scolopendromorpha|Lithobiomorpha|Geophilomorpha|Scutigeromorpha)$/;
const PASS=/\b(eaten|killed|attacked|caught|captured|preyed on|paraly[sz]ed|stung|consumed|snatched) by\b/;
const HOLDV=/\b(caught|captured|catching|carrying|carried|dragging|dragged|wrapping|grabb\w+|holding|snatch\w+|consum\w+|devour\w+|nibbl\w+|bit|biting)\b/;
const COVER=/\b(under ?bark|bark|hid|hidden|hiding|shelter\w*|taking cover|under|underneath|beneath|crevices?|cracks?|hollow|holes?|cavity|cavities|inside|rain|nest\w*|roost\w*|resting)\b/;
const RAINW=/\b(from the rain|in the rain|the rain|raining|rained|rainy|rainstorm|storm|drizzl\w+|showers?)\b/;
const DOUBT=/\b(maybe|might|possibly|probably|not sure|unsure|could be|looked like|i think|i guess)\b/;
const NOTW=/\b(no|not|never|without|zero|(?:did|do|does|was|were|is|are)n ?t(?: \w+){0,2}|didnt(?: \w+){0,2}|instead of|rather than|unlike)( any| a| an| the| more| other)?( \w+)? $/;
/* a Latin name typed out. Endings that are mostly English ("Under the", "Leaves inside") are left out */
const LATG=/^(?:[A-Z][a-z]{2,}(us|a|um|is|os|on|as|ops|yx|ax|ys|ium|termes|odes|ytes|stes|ides)|Ribes|Acer|Aster|Cotoneaster)$/,LATE=/^[a-z]{2,}(us|a|um|is|ii|i|ae|ale|ile|are|ense|eve|ensis|oides|ans|ens|or|ata|ica|ina)$/;
const ENG=new Set("species larva larvae pupa pupae area extra those these this was has his its plus various areas canvas also alone here there tree trees some one done none are were have gone same more like site late male female whole while large stale pale five leave this thus bus minus less moss across toss common person son moon soon upon gallon mission season version section portion population million cotton button salmon cousin horizon canyon lemon melon felon person ton gas pass mass grass glass class overseas whereas christmas always chaos photos videos tops drops crops shops stops tax wax relax guys days boys plays ways says fungus cactus citrus eucalyptus focus bonus virus campus status serious numerous obvious previous venomous poisonous album medium premium aquarium maximum minimum gum drum plum sum tarantula umbrella camera data saw idea media banana california camera antenna antennae algae sea tea pea flea phacelia acacia sequoia magnolia rare spare square care share scare bare aware compare software glare stare while mile pile smile file reptile juvenile fragile tile hostile sale scale eve sleeve believe or for nor color predator flavor door floor poor outdoor indoor another neighbor exterior interior major minor motor visitor humans means beans cans fans pans loans jeans lens happens opens gardens kitchens queens greens citizens maxi taxi ski wifi fungi cacti brownish reddish edible analysis basis iris mantis oasis crisis tennis".split(" "));
/* names of species seen in LA County that the app doesn't have (names_extra.js, loaded when it's needed): a word-by-word lookup */
let XIDX=null;
function xIdx(){const X=window.NGX;if(!X)return null;if(XIDX&&XIDX.n===X.length)return XIDX;const m=new Map();for(const x of X)for(const v of [x[2],...String(x[1]).split("|")]){const t=norm(v);if(t.length>=4&&!m.has(t))m.set(t,x)}XIDX=m;XIDX.n=X.length;return m}
function xFind(rest){const m=xIdx();if(!m)return [];const w=[];rest.replace(/[a-z0-9]+/g,(t,i)=>{w.push([t,i])});const out=[];
  for(let i=0;i<w.length;i++)for(let n=Math.min(5,w.length-i);n>0;n--){let ok=true;for(let q=1;q<n;q++)if(w[i+q][1]!==w[i+q-1][1]+w[i+q-1][0].length+1){ok=false;break}if(!ok)continue;
    const t=w.slice(i,i+n).map(x=>x[0]).join(" ");const x=m.get(t)||m.get(t.replace(/s$/,""))||m.get(t.replace(/ (tree|bush|shrub)s?$/,""))||null;if(x&&sp(x[0])==null&&!(n===1&&t.length<5)){const hit=String(x[1]).split("|").find(v=>{const q=norm(v);return q===t||q===t.replace(/s$/,"")||q===t.replace(/ (tree|bush|shrub)s?$/,"")});out.push({cx:x[0],tx:hit||String(x[1]).split("|")[0]||x[2],sci:x[2],k:x[3],at:w[i][1],len:t.length});i+=n-1;break}}
  return out}
const aliasOf=t=>{const A=(LSget("fj-myspecies",{})||{}).alias||{};const id=A[t];return id&&sp(id)?+id:0};
const aniM=m=>m.id?(sp(m.id)||{}).k!=="p"&&(sp(m.id)||{}).k!=="f":m.g?m.g[1]!=="g":m.k==="a";
const side=(m,st)=>{const o=m.id?{id:+m.id}:m.g?{g:m.g[2],tx:m.g[3]}:{cx:m.cx||0,tx:m.tx,k:m.k};if(st)o.st=st;return o};
const sideKey=o=>o.id?"i"+o.id:o.g?"g"+o.g:"x"+(o.cx||norm(o.tx));
/* every name in one clause, in order: app species, groups, plant words, names from the bigger list, and "some kind of tree" */
function ents(cl,self){const left={};const out=mentions(cl,self,left);let rest=left.rest||"";const cut=(at,len)=>{rest=rest.slice(0,at)+" ".repeat(len)+rest.slice(at+len)};
  for(const x of xFind(rest)){out.push(x);cut(x.at,x.len)}
  const bi=/\b([A-Z][a-z]{2,}) ([a-z]{3,})\b/g;let b;while((b=bi.exec(cl)))if(LATG.test(b[1])&&LATE.test(b[2])&&!ENG.has(b[1].toLowerCase())&&!ENG.has(b[2])){const t=norm(b[0]);const at=rest.indexOf(" "+t+" ");if(at>=0){out.push({cx:0,tx:b[0],sci:b[0],k:"",at:at+1,len:t.length});cut(at+1,t.length)}}
  let m;for(let i=0;i<4&&(m=TREEW.exec(rest));i++){const w=m[1].trim().split(/\s+/).filter(Boolean);const keep=[];for(let q=w.length-1;q>=0&&!TSTOP.has(w[q]);q--)keep.unshift(w[q]);const noun=m[2].replace(/^(tree|shrub|vine|palm|hedge)s$/,"$1").replace("bushes","bush");const tx=(keep.join(" ")+" "+noun).trim();const at=m.index+m[0].length-m[2].length-(keep.length?keep.join(" ").length+1:0);
    /* the plant right before it is what "tree" means: "valley oak tree" */const prev=out.find(x=>!aniM(x)&&x.at+x.len<=at&&!rest.slice(x.at+x.len,at).trim());
    if(!(prev&&!keep.length)){const id=aliasOf(tx);const g=id?null:PLG.find(p=>p[0].test(tx));const same=/\b(same|that|this|the|its) (?:(?:type|kind|species|sort) of )?$/.test(rest.slice(0,at));out.push(id?{id,at,len:tx.length}:g?{g,at,len:tx.length}:{cx:0,tx,k:"p",gen:keep.length?0:1,same:same||/\bsame\b/.test(m[1])?1:0,at,len:tx.length})}
    cut(m.index,m[0].length)}
  for(const g of PLG){const m=g[0].exec(rest);if(m)out.push({g,at:m.index,len:m[0].length})}
  const txt=" "+norm(cl)+" ";return out.filter(x=>!NOTW.test(txt.slice(0,x.at))).sort((a,b)=>a.at-b.at)}
/* "I thought it was eating isopods, but they were actually its babies": the first reading isn't counted */
const THOT=/\b(thought|mistook|mistaken|misread|assumed|misidentified)\b/,ACT=/\b(actually|turned out|turns out|in fact|really|reali[sz]ed|mistaken|mistook)\b/;
const EXC=new Map();
function clausesOf(text){return String(text).split(/(?<=[.!?;])\s+|\n+|,?\s+(?:but|and then|then)\s+|,\s+(?=(?:it|its|she|he|they|there|i|we|and|which|also|another|one)\b)|\s+and\s+(?=(?:in|on|under|near|next to|also|there|i|we|it|they|she|he)\s)/i).filter(x=>x&&x.trim())}
function extract(text,self){self=+self||0;const key=self+"|"+(window.NGX?1:0)+"|"+text;if(EXC.has(key))return EXC.get(key);const R={facts:[],obs:[],names:[],own:[],rain:false};if(!text)return R;
  const selfG=GROUPS.find(g=>inGroup(self,g));const isSelf=m=>!!self&&(m.id===self||!!(m.g&&(selfG===m.g||FINE.includes(m.g)&&inGroup(self,m.g))));const me=self?{id:self}:null;const selfAni=self&&kOf(self)==="a";
  const cls=clausesOf(text).map(c=>({c,s:" "+norm(c)+" ",M:ents(c,self)}));
  /* "soapberry tree bark, across a few trees": plain "trees" next to a named plant isn't a plant of its own */
  for(const x of cls)x.M=x.M.filter(m=>!(m.gen&&!m.same&&x.M.some(o=>!o.gen&&!aniM(o))));
  /* "soapberry tree ... it was a carrotwood": when the note names exactly one plant the app doesn't have, or says what the tree was, the loose words mean that plant */
  const loose=cls.flatMap(x=>x.M).filter(m=>m.k==="p"&&!m.cx&&!m.sci);const named=[];for(const x of cls)for(const m of x.M){if(aniM(m)||loose.includes(m)||m.g)continue;const b=x.s.slice(Math.max(0,m.at-48),m.at);
      if(m.cx||m.sci||(sp(m.id)||{}).my||/\b(is|was|are|were|called|as|be|species|actually|named|turned out|confirmed|update|edit)\b[a-z ]{0,20}$/.test(b))if(!named.some(y=>sideKey(side(y))===sideKey(side(m))))named.push(m)}
  /* the scientific name in brackets after the common name is the same plant */
  if(named.length===2){const q=named.find(x=>x.cx||x.id),r=named.find(x=>x!==q&&!x.cx&&!x.id);if(q&&r)named.splice(named.indexOf(r),1)}
  if(named.length===1){const n=named[0];for(const x of cls)x.M=x.M.map(m=>loose.includes(m)?Object.assign({},n,{at:m.at,len:m.len,co:1}):m)}
  let subj=me,plant=self&&!selfAni?me:null;
  const put=(s,r,o,q,sure,ex)=>{if(!s||!o||sideKey(s)===sideKey(o)&&!(s.st||o.st))return;if(r==="eat"&&THOT.test(norm(q))&&ACT.test(norm(text)))return;if(DOUBT.test(" "+norm(q)+" "))sure*=.6;const k=sideKey(s)+r+sideKey(o);const old=R.facts.find(f=>f.k===k);if(old){old.sure=Math.max(old.sure,sure);return}R.facts.push(Object.assign({k,s,r,o,q:q.trim().slice(0,240),sure:Math.round(sure*100)/100},ex||{}))};
  for(const {c,s,M} of cls){if(THOT.test(s)&&!ACT.test(s)&&ACT.test(norm(text)))continue;if(RAINW.test(s))R.rain=true;
    for(const m of M)if(m.gen&&m.same&&plant){const p=plant;Object.keys(m).forEach(k=>{if(k!=="at"&&k!=="len")delete m[k]});Object.assign(m,p.at==null?p:Object.assign({},p,{at:m.at,len:m.len}))}
    const A=M.filter(aniM),P=M.filter(m=>!aniM(m));const stC=s.replace(/\byoung (\w+ )?(trees?|plants?|oaks?|shrubs?|leaves|growth)\b/g," ");
    const st=(m)=>{if(m.id&&m.id===self&&!m.at)return "";const w=A.length<=1?stC:s.slice(Math.max(0,m.at-32),m.at+m.len+16);for(const [re,k] of STAGEW)if(re.test(w)&&!/laying eggs|egg laying|laid eggs/.test(w))return k;return ""};
    const objs=new Set();const dead=new Set();
    for(const m of A){const b=s.slice(0,m.at),a=s.slice(m.at+m.len);if(new RegExp("\\b("+DEADW+")(?: (?!on |in |under |next |near |with )\\w+){0,3} $").test(b)||new RegExp("^ (?:was |were |is |are |lying |all |already |found |that |there |looked |completely ){0,3}("+DEADW+")\\b").test(a))dead.add(m)}
    const pv=PASS.exec(s);const v=pv?null:EATV.exec(s)||HOLDV.exec(s);const byMe=v&&/\b(i|we)( \w+){0,2} $/.test(s.slice(0,v.index));
    let first=A.find(m=>!dead.has(m))||null;
    if(pv){const vic=A.filter(m=>m.at<pv.index).pop();const eat=A.find(m=>m.at>pv.index);const V=vic||subj||me;if(eat&&V){put(side(eat),"eat",side(V,st(V)),c,.9);objs.add(vic);objs.add(eat)}}
    else if(v&&!byMe){const bef=A.filter(m=>m.at<v.index&&!(dead.has(m)));const aft=M.filter(m=>m.at>v.index);const sb=bef[bef.length-1]||subj||me;const ob=aft.find(m=>aniM(m)?!(sb&&isSelf(m)&&isSelf(sb)):/\b(of|on|the|a|an|eating|ate|chewing|munching|some|this|its|at|from|\w+ing)( \w+)? $/.test(s.slice(0,m.at))&&!/\b(under|inside|beneath|near|by)( \w+){0,3} $/.test(s.slice(v.index,m.at)))||null;
      if(ob&&sb&&aniM(sb)&&sideKey(side(sb))!==sideKey(side(ob))){put(side(sb),"eat",side(ob,st(ob)),c,EATV.test(s)?.9:.7,dead.has(ob)?{dead:1}:null);objs.add(ob)}
      else if(!ob&&bef.length&&subj&&!isSelf(bef[bef.length-1])&&/\b(it|them|this|me)\b/.test(s.slice(v.index)))put(side(bef[bef.length-1]),"eat",side(subj),c,.7)}
    /* a dead insect in the web, or drained and held */
    const web=/\b(webs?|webbing|silk)\b/.test(s);
    for(const m of dead){if(objs.has(m)||isSelf(m)&&(!first||isSelf(first)))continue;const near1=first&&first!==m?first:subj&&sideKey(side(subj))!==sideKey(side(m))?subj:null;if(!near1||!aniM(near1))continue;const pr=near1.id&&PRED.test((sp(near1.id)||{}).o||"")||near1.g&&near1.g[2]==="Araneae";
      if(web){put(side(near1),"eat",side(m,st(m)),c,.85,{dead:1});put(side(near1),"web",side(m),c,.9,{dead:1})}else if(pr&&/\b(had|has|with|holding|on|eating|its)\b/.test(s))put(side(near1),"eat",side(m,st(m)),c,.6,{dead:1});else put(side(near1),"with",side(m),c,.5,{dead:1});objs.add(m)}
    if(web&&!dead.size)for(const m of A)if(!objs.has(m)&&first&&m!==first&&new RegExp("\\b(in|on) (its|her|the|their|a|that)( \\w+){0,2} web").test(s.slice(m.at)))put(side(first),"web",side(m),c,.7);
    const sb=first&&!objs.has(first)?first:!A.length||[...A].every(m=>objs.has(m)||dead.has(m))?subj:first;
    /* on, under or in a plant */
    for(const p of P){const b=s.slice(Math.max(0,p.at-70),p.at);const pre=/\b(on|under|underneath|in|inside|beneath|behind|at the base of|around|off|from|visiting|pollinating|nectaring|between|into|up|covering|of)\b[a-z ]{0,55}$/.test(b);const nr=/\b(near|next to|beside|by|close to)\b[a-z ]{0,20}$/.test(b);
      const who=(A.filter(m=>!objs.has(m)&&!dead.has(m)).length?A.filter(m=>!objs.has(m)&&!dead.has(m)):sb&&aniM(sb)?[sb]:[]);
      for(const w of who){if(R.facts.some(f=>f.r==="eat"&&sideKey(f.s)===sideKey(side(w))&&sideKey(f.o)===sideKey(side(p)))){continue}if(pre&&!nr)put(side(w,st(w)),COVER.test(s)?"shelter":"on",side(p),c,p.co?.8:.85,/bark/.test(s)?{at:"bark"}:null);else if(nr)put(side(w,st(w)),"with",side(p),c,.4)}
      plant=p}
    if(self&&!selfAni&&!P.length)for(const m of A)if(!objs.has(m)||!dead.has(m))if(R.facts.some(f=>f.r==="eat"&&f.o.id!==self&&sideKey(f.s)===sideKey(side(m))))put(side(m),"on",{id:self},c,.5);
    /* on a plant's own note: the bugs named in it were on it */
    if(self&&!selfAni&&!P.length)for(const m of A)if(!objs.has(m)&&!dead.has(m)&&/\b(on it|on this|on the|covered|crawling|with|had|has|visit\w*|full of|around|under|in it|living|lots of|feeding|eating)\b/.test(s))if(!R.facts.some(f=>f.r==="eat"&&sideKey(f.s)===sideKey(side(m))))put(side(m,st(m)),/\b(eating|feeding|chewing|munching)\b/.test(s)&&!/feeding on (?!it|this)/.test(s)?"eat":COVER.test(s)?"shelter":"on",{id:self},c,.6);
    if(/\b(parasiti[sz]ed|infected|infested) (by|with)\b/.test(s)&&A.length){const m=A.find(x=>x.at>s.search(/\b(parasiti|infected|infested)/));const h=A.find(x=>x!==m)||subj||me;if(m&&h)put(side(h),"host",side(m),c,.8)}
    /* named together with no other link */
    if(/\b(with|alongside|next to|near|together|and|beside|also|same)\b/.test(s)){const base=selfAni?me:A[0];for(const m of A){if(!base||m===base||isSelf(m)&&base===me)continue;const a=sideKey(side(base)),z=sideKey(side(m));if(a===z||R.facts.some(f=>{const x=sideKey(f.s),y=sideKey(f.o);return x===a&&y===z||x===z&&y===a}))continue;if(base===me&&first&&!isSelf(first)&&!A.some(isSelf)&&!/\b(with|alongside|next to|near|together|beside|also|same)\b/.test(s))continue;put(side(base),"with",side(m),c,.5)}}
    /* what this clause says about whoever it's about */
    const T=sb?side(sb,sb.at!=null?st(sb):""):null;const own=!T||!!self&&T.id===self||!!(sb&&sb.g&&isSelf(sb));if(own||M.some(isSelf))R.own.push(s);
    const mh=MHW.filter(x=>x[0].test(s)).map(x=>x[1]),bh=BEHW.filter(x=>x[0].test(s)).map(x=>x[1]).filter(k=>!(k==="dead"&&dead.size&&!(sb&&dead.has(sb))));
    if(T&&!own)R.obs.push({w:T,mh,bh,q:c.trim().slice(0,240),rain:RAINW.test(s)});
    for(const m of dead)if(!isSelf(m))R.obs.push({w:side(m),mh:web?["web"]:[],bh:["dead"],q:c.trim().slice(0,240)});
    if(dead.size)R.deadOther=[...dead].some(m=>!isSelf(m))&&![...dead].some(isSelf);
    for(const m of M)if(!m.id&&!m.g&&!m.gen&&!m.co)R.names.push({cx:m.cx||0,tx:m.tx,sci:m.sci||"",k:m.k,q:c.trim().slice(0,240)});
    if(byMe&&me){}else if(first&&!objs.has(first))subj=first;else if(!subj&&A[0]&&!dead.has(A[0]))subj=A[0]}
  if(EXC.size>600)EXC.clear();EXC.set(key,R);return R}

/* ---------- rule review of a note's text: what it says about the note's own species ---------- */
function parse(text,self){const out={bh:[],mh:[],rel:[]};if(!text)return out;const X=extract(text,self);const n=self&&X.own.length?X.own.join(" . "):self?"":" "+norm(text)+" ";
  for(const [re,k] of BEHW)if(re.test(n)&&!out.bh.includes(k)&&!(k==="dead"&&X.deadOther))out.bh.push(k);
  for(const [re,k] of MHW)if(re.test(n)&&!out.mh.includes(k))out.mh.push(k);
  const S={id:+self||0};const add=(o,r,st)=>{const x=o.id?{id:o.id}:o.g?{tx:o.tx,g:o.g}:{tx:o.tx,cx:o.cx||0};x.r=r;x.st=st||"";if(!out.rel.some(y=>y.r===r&&(y.id?y.id===x.id:y.tx===x.tx)))out.rel.push(x)};
  if(S.id)for(const f of X.facts){const a=f.s.id===S.id,b=f.o.id===S.id;const sg=!a&&f.s.g&&GROUPS.some(g=>g[2]===f.s.g&&inGroup(S.id,g)&&g[3]===f.s.tx),og=!b&&f.o.g&&GROUPS.some(g=>g[2]===f.o.g&&inGroup(S.id,g)&&g[3]===f.o.tx);
    if(a||sg){if(f.r==="eat"){add(f.o,"eat",f.o.st);if(f.dead&&!out.bh.includes("feed"))out.bh.push("feed")}else if(f.r==="on"||f.r==="shelter")add(f.o,"on","");else if(f.r==="with")add(f.o,"with","");else if(f.r==="host")add(f.o,"host","")}
    else if(b||og){if(f.r==="eat")add(f.s,"eaten",f.o.st);else if(f.r==="on"||f.r==="shelter")add(f.s,"host",f.s.st);else if(f.r==="with")add(f.s,"with","");else if(f.r==="host")add(f.s,"on","")}}
  out.rain=X.rain;out.also=X.facts.filter(f=>f.s.id!==S.id&&f.o.id!==S.id&&f.r!=="web");out.names=X.names;return out}

/* "Other…" text: words the app knows become the regular choices, anything else is kept as its own label */
function other(ob,field){const t=ob&&ob[field+"o"];if(!t)return {codes:[],label:""};const p=parse(t,0);const codes=field==="mh"?p.mh:p.bh;
  const label=codes.length?"":t.trim().replace(/^./,c=>c.toUpperCase());return {codes,label}}
const allText=x=>[x.text,x.ob&&x.ob.mho,x.ob&&x.ob.bho].filter(Boolean).join(". ");
const sideTxt=o=>(o.st==="eggs"?"eggs of ":o.st==="young"?"young ":"")+(o.id?nm(o.id):o.tx);
const FW={eat:"eating",on:"on",shelter:"sheltering in",with:"with",host:"host of",web:"with this in its web:"};
const factTxt=f=>`${sideTxt(f.s)} ${f.r==="shelter"?((f.at||f.atb)==="bark"?(f.s.st==="eggs"?"under the bark of":"sheltering under the bark of"):f.s.st==="eggs"?"under cover on":"sheltering under or in"):f.r==="eat"&&f.dead?"feeding on":FW[f.r]||f.r} ${sideTxt(f.o)}${f.r==="eat"&&f.dead?" (found dead)":""}`;
/* ---------- the form shown when logging a find or writing a note ---------- */
function form(kind,o){o=o||{};const k=kind==="p"||kind==="f"?kind:"a";const SHOW=6;
  const chipRow=(name,arr,multi,other)=>`<div class="obchips" data-ob="${name}" data-multi="${multi?1:0}">${arr.map(([v,l],i)=>`<button type="button" class="obc${i>=SHOW&&other?" obx":""}" data-v="${v}">${esc(l)}</button>`).join("")}${other&&arr.length>SHOW?`<button type="button" class="obc obmorec">More…</button>`:""}${other?`<button type="button" class="obc oboc" data-v="other">Other…</button>`:""}</div>${other?`<input class="obo" data-for="${name}" type="text" maxlength="80" placeholder="Describe it in a few words" hidden>`:""}`;
  return `<div class="obform" data-kind="${k}">
  <textarea class="obnote"${o.noteId?` id="${o.noteId}"`:""} maxlength="1200" rows="2" placeholder="${esc(o.ph||"What you noticed: behavior, how many, anything unusual…")}"></textarea>
  <p class="obauto cap"></p>
  <button type="button" class="obtog">+ Add details <small>optional</small></button>
  <div class="obmore" hidden>
  ${k==="a"?`<div class="oblab">How many were there?</div>${chipRow("n",COUNT,0,0)}<div class="oblab">What life stage?</div>${chipRow("ls",LSTG,0,0)}`:""}
  <div class="oblab">Where exactly?</div>${chipRow("mh",MH[k],1,1)}
  <div class="oblab">What was it doing?</div>${chipRow("bh",BH[k],1,1)}
  <div class="oblab">With or eating something?</div><div class="obrels"></div>
  <div class="obadd"><select class="obr" aria-label="How they relate">${RELS.filter(r=>k==="a"||r[0]!=="on").map(([v,l])=>`<option value="${v}">${esc(l)}</option>`).join("")}</select><select class="obst" aria-label="Life stage">${STAGE.map(([v,l])=>`<option value="${v}">${esc(l)}</option>`).join("")}</select>
   <div class="obq"><input class="obqi" type="search" placeholder="Species or group, e.g. pill woodlouse, ants" autocomplete="off"><div class="obsug"></div></div></div>
  </div></div>`}
function searchSp(q){const t=norm(q);if(t.length<2)return [];const D=DD();const out=[];
  for(const g of GROUPS)if(g[0].test(" "+t+" ")||g[3].startsWith(t))out.push({tx:g[3],g:g[2]});
  if(D){for(const s of Object.values(D.sp)){const a=norm(s.n),b=norm(s.s);if(a.includes(t)||b.includes(t))out.push({id:s.id,sc:a.startsWith(t)||b.startsWith(t)?0:1});if(out.length>60)break}}
  else if(NGN.host&&NGN.host.search)for(const id of NGN.host.search(q))out.push({id});
  return out.sort((x,y)=>(x.sc||0)-(y.sc||0)).slice(0,7)}
function wire(root,self){const F=root.querySelector(".obform");if(!F)return;const rels=[];F._rels=rels;
  const tg=F.querySelector(".obtog"),mo=F.querySelector(".obmore");if(tg)tg.onclick=()=>{mo.hidden=!mo.hidden;tg.innerHTML=mo.hidden?"+ Add details <small>optional</small>":"− Hide details"};
  F.querySelectorAll(".obchips").forEach(row=>row.querySelectorAll(".obc").forEach(b=>b.onclick=()=>{if(b.classList.contains("obmorec")){row.classList.add("all");b.remove();return}
    if(row.dataset.multi!=="1")row.querySelectorAll(".obc").forEach(x=>{if(x!==b)x.classList.remove("on")});b.classList.toggle("on");
    if(b.classList.contains("oboc")){const inp=F.querySelector(`.obo[data-for="${row.dataset.ob}"]`);if(inp){inp.hidden=!b.classList.contains("on");if(!inp.hidden)inp.focus()}}auto()}));
  F.querySelectorAll(".obo").forEach(x=>x.addEventListener("input",()=>auto()));
  const paint=()=>{F.querySelector(".obrels").innerHTML=rels.map((r,i)=>`<span class="obrel">${esc(lab(RELS,r.r))} <b>${esc(r.id?nm(r.id):r.tx)}</b>${r.st?` (${esc(lab(STAGE,r.st).toLowerCase())})`:""}<button type="button" data-i="${i}" aria-label="Remove">✕</button></span>`).join("");
    F.querySelectorAll(".obrel button").forEach(b=>b.onclick=()=>{rels.splice(+b.dataset.i,1);paint()})};
  F._paint=paint;const qi=F.querySelector(".obqi"),sg=F.querySelector(".obsug");
  qi.oninput=()=>{const r=searchSp(qi.value);sg.innerHTML=r.map((x,i)=>`<button type="button" data-i="${i}">${x.id?`<b>${esc(nm(x.id))}</b> <i>${esc((sp(x.id)||{}).s||"")}</i>`:`<b>${esc(x.tx)}</b> <i>any ${esc(x.g)}</i>`}</button>`).join("");
    sg.querySelectorAll("button").forEach(b=>b.onclick=()=>{const x=r[+b.dataset.i];rels.push(Object.assign({},x.id?{id:x.id}:{tx:x.tx,g:x.g},{r:F.querySelector(".obr").value,st:F.querySelector(".obst").value}));delete rels[rels.length-1].sc;qi.value="";sg.innerHTML="";paint()})};
  const ta=F.querySelector(".obnote");let tm=0;const auto=()=>{clearTimeout(tm);tm=setTimeout(()=>{const oth=[...F.querySelectorAll(".obo:not([hidden])")].map(x=>x.value).join(". ");const p=parse(ta.value+". "+oth,self);const bits=[];
    if(p.bh.length)bits.push(p.bh.map(k=>bhL(self,k)).join(", ").toLowerCase());if(p.mh.length)bits.push(p.mh.map(k=>mhL(self,k)).join(", ").toLowerCase());
    for(const r of p.rel)bits.push(`${RELW[r.r].toLowerCase()} ${r.id?nm(r.id):r.tx}${r.st?" ("+lab(STAGE,r.st).toLowerCase()+")":""}`);
    for(const f of p.also||[])bits.push(factTxt(f));for(const x of (p.names||[]).slice(0,2))bits.push(`a new name, ${x.tx} (the app will look for a match)`);if(p.rain)bits.push("in the rain");F.querySelector(".obauto").textContent=bits.length?"From your note, the app will also log: "+bits.join("; ")+".":""},350)};ta.addEventListener("input",auto)}
function read(root){const F=root.querySelector(".obform");if(!F)return null;const ob={};
  F.querySelectorAll(".obchips").forEach(row=>{const v=[...row.querySelectorAll(".obc.on")].map(b=>b.dataset.v).filter(x=>x!=="other");if(row.dataset.ob!=="n"&&row.dataset.ob!=="ls"&&row.querySelector(".oboc.on")){const t=(F.querySelector(`.obo[data-for="${row.dataset.ob}"]`)||{}).value;if(t&&t.trim())ob[row.dataset.ob+"o"]=t.trim().slice(0,80)}if(!v.length)return;if(row.dataset.ob==="n")ob.n=+v[0];else if(row.dataset.ob==="ls")ob.ls=v[0];else ob[row.dataset.ob]=v});
  if(F._rels&&F._rels.length)ob.rel=F._rels.map(r=>{const o={r:r.r};if(r.id)o.id=r.id;else{o.tx=r.tx;o.g=r.g}if(r.st)o.st=r.st;return o});
  const w=F._ed?F._wx:wxNow();if(w&&Object.keys(ob).length)ob.wx=w;
  return Object.keys(ob).length?ob:null}
function wxNow(){try{let w=JSON.parse(localStorage.getItem("fj-wx")||"null");if(typeof w==="string")w=JSON.parse(w);if(!w||!w.at||Date.now()-w.at>3*3600e3||w.t==null)return null;const o={t:w.t};if(w.h!=null)o.h=w.h;if(w.c)o.c=w.c;return o}catch(e){return null}}
function chips(ob,text,self){const p=parse([text,ob&&ob.mho,ob&&ob.bho].filter(Boolean).join(". "),self);const bits=[];if(!ob&&!p.bh.length&&!p.rel.length)return "";ob=ob||{};
  if(ob.ls&&ob.ls!=="adult")bits.push(`<span class="obt ls">${esc(LSW[ob.ls]||ob.ls).replace(/^./,c=>c.toUpperCase())}</span>`);
  if(ob.n)bits.push(`<span class="obt pop${ob.n>=3?" on":""}">${esc(lab(COUNT,ob.n))}</span>`);
  for(const k of new Set([...(ob.mh||[]),...p.mh]))bits.push(`<span class="obt">${esc(mhL(self,k))}</span>`);
  if(ob.mho&&!p.mh.length)bits.push(`<span class="obt">${esc(other(ob,"mh").label||ob.mho)}</span>`);
  for(const k of new Set([...(ob.bh||[]),...p.bh]))bits.push(`<span class="obt bh">${esc(bhL(self,k))}</span>`);if(ob.bho&&!other(ob,"bh").codes.length)bits.push(`<span class="obt bh">${esc(other(ob,"bh").label)}</span>`);
  for(const r of (ob.rel||[]).concat(p.rel.filter(x=>!(ob.rel||[]).some(y=>y.r===x.r&&(y.id?y.id===x.id||!x.id&&GROUPS.some(g=>g[2]===x.g&&g[3]===x.tx&&inGroup(y.id,g)):y.tx===x.tx)))))bits.push(`<span class="obt rel">${esc(RELW[r.r])} ${r.id?`<button class="obsp" data-sp="${r.id}">${esc(nm(r.id))}</button>`:esc(r.tx)}${r.st?" ("+esc(lab(STAGE,r.st).toLowerCase())+")":""}</span>`);
  if(ob.wx)bits.push(`<span class="obt obwx">${ob.wx.t}°F${ob.wx.h!=null?", "+ob.wx.h+"% humidity":""}</span>`);
  return bits.length?`<div class="obtags">${bits.join("")}</div>`:""}

/* ---------- gather every note and map find ---------- */
function LSget(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}}
const ALL_LL=()=>{const f=FJ();return f&&f.AREA_LL||{}};
function areaNear(la,lo){let best=null,bd=1e9;for(const [k,ll] of Object.entries(ALL_LL())){const d=Math.hypot((ll[0]-la)*111,(ll[1]-lo)*92);if(d<bd){bd=d;best=k}}return bd<6?best:null}
function collect(){const out=[];const f=FJ();
  if(f&&f.notesAll)for(const x of f.notesAll()){const n=x.n;out.push({sid:x.id,ts:n.ts,area:n.area,text:n.text||"",ob:n.ob||null,src:"note",ref:n.id})}
  for(const e of LSget("fm_log",[])){if(e.miss||e.auto||!e.id||!e.la)continue;out.push({sid:e.id,ts:e.t,la:e.la,lo:e.lo,area:areaNear(e.la,e.lo),text:e.note||"",ob:e.ob||null,src:"map",ref:e.t})}
  for(const n of fnAll()){const p=(n.pins||[])[0];for(const sid of n.sp||[])out.push({sid,ts:n.ts,la:p?p.la:null,lo:p?p.lo:null,area:p?areaNear(p.la,p.lo):n.area||null,text:n.text||"",ob:n.ob||null,src:"fn",ref:n.id})}
  /* counts from project visits (projects.js) */
  if(window.NGP)try{for(const x of NGP.obs()){x.area=areaNear(x.la,x.lo);out.push(x)}}catch(e){}
  return out}
/* field notes page entries (Journal › Field notes): {id,ts,text,ob,sp:[ids],pins:[{la,lo,t,l}],ph:[asset ids],area} */
function fnAll(){const a=LSget("fj-fnotes",[]);return Array.isArray(a)?a:[]}
function fnPut(list){try{localStorage.setItem("fj-fnotes",JSON.stringify(list))}catch(e){}}
/* every note in the app, once each: species cards, map finds, Field notes, project visits, marker notes, your spots, traps and session notes */
function allNotes(){const out=[];const f=FJ();const add=o=>{o.key=o.src+":"+o.ref;if(o.area===undefined)o.area=o.la!=null?areaNear(o.la,o.lo):null;out.push(o)};
  if(f&&f.notesAll)for(const x of f.notesAll()){const n=x.n;add({src:"note",ref:n.id,ts:n.ts,u:n.u,sid:x.id,sp:[x.id],area:n.area,la:null,lo:null,text:n.text||"",ob:n.ob||null,ph:[n.img,...(n.ph||[])].filter(Boolean)})}
  else for(const [k,v] of Object.entries(LSget("fj-state",{})||{}))if(k[0]==="s"&&v&&Array.isArray(v.notes))for(const n of v.notes)add({src:"note",ref:n.id,ts:n.ts,u:n.u,sid:+k.slice(1),sp:[+k.slice(1)],area:n.area,la:null,lo:null,text:n.text||"",ob:n.ob||null,ph:[n.img,...(n.ph||[])].filter(Boolean)});
  for(const e of LSget("fm_log",[])){if(!e||e.auto||!e.id||!(e.note||e.ob||e.ph||(e.xph||[]).length)||e.miss&&!e.note)continue;add({src:"map",ref:e.t+(e.miss?"m":""),ts:e.t,u:e.u,sid:e.miss?null:+e.id,sp:e.miss?[]:[+e.id],la:e.la,lo:e.lo,pj:e.pj,text:e.note||"",ob:e.ob||null,ph:[e.ph,...(e.xph||[])].filter(Boolean)})}
  for(const n of fnAll()){const p=(n.pins||[])[0];const S=(n.sp||[]).map(Number);add({src:"fn",ref:n.id,ts:n.ts,u:n.u,sid:S.length===1?S[0]:null,sp:S,la:p?p.la:null,lo:p?p.lo:null,area:p?areaNear(p.la,p.lo):n.area||null,text:n.text||"",ob:n.ob||null,ph:n.ph||[]})}
  if(window.NGP)try{for(const p of NGP.all()){const q=NGP.pos(p);for(const v of p.v||[])add({src:"pj",ref:p.id+"-"+v.t,ts:v.t,sid:null,sp:(v.n||[]).map(x=>+x[0]),la:q.la,lo:q.lo,pj:p.id,text:v.tx||"",ob:null,ph:v.ph||[]});for(const x of p.ph||[])if(x.tx)add({src:"pp",ref:p.id+"-"+x.k,ts:x.a||x.t,sid:null,sp:[],la:q.la,lo:q.lo,pj:p.id,text:x.tx,ob:null,ph:[x.k]})}}catch(e){}
  for(const [k,m] of Object.entries(LSget("fm_mnote",{})||{}))if(m&&m.note)add({src:"mark",ref:k,ts:m.t||0,sid:m.id||null,sp:m.id?[+m.id]:[],la:m.la!=null?m.la:null,lo:m.lo!=null?m.lo:null,text:m.note,ob:null,ph:[]});
  for(const u of LSget("fm_zones",[]))if(u&&u.note)add({src:"zone",ref:u.id||u.la+","+u.lo,ts:u.nt||u.t||0,sid:null,sp:[],la:u.la,lo:u.lo,pj:u.pj,text:u.note,ob:null,ph:[]});
  for(const u of LSget("fm_traps",[]))if(u&&u.note)add({src:"trap",ref:u.id,ts:u.nt||u.t||0,sid:null,sp:[],la:u.la,lo:u.lo,text:u.note,ob:null,ph:[]});
  let SS=LSget("fj-sess",{});if(typeof SS==="string")try{SS=JSON.parse(SS)}catch(e){SS={}}for(const s of Object.values(SS||{}))for(const l of s&&s.log||[])if(l.text)add({src:"sess",ref:l.ts,ts:l.ts,sid:null,sp:[],la:null,lo:null,area:s.area||s.a||null,text:l.text,ob:null,ph:[]});
  return out}
/* every link between species in any note: [{s,r,o,ts,la,lo,pj,src,ref,q,sure}]. r: eat (s eats o), on, shelter (s hides in or under o), with, host (o lives on s), web (o was in s's web).
   A group word becomes the species you logged right there, when there is one (via keeps the word). */
let FCT=null;
function facts(opt){if(!FCT||Date.now()-FCT.at>4000){const L=[];const all=collect();
    for(const n of allNotes()){const seen=new Set();const spot={la:n.la,lo:n.lo,area:n.area,ts:n.ts};
      const res=o=>{if(o.id||!o.g)return o;const G=GROUPS.concat(PLG).filter(g=>g[2]===o.g&&g[3]===o.tx);const fits=i=>G.some(g=>inGroup(i,g));const own=n.sp.find(fits);if(own)return Object.assign({},o,{id:own,via:o.tx});if(!n.ts)return o;const y=all.filter(y=>fits(y.sid)&&near(spot,y)).sort((a,b)=>Math.abs(a.ts-n.ts)-Math.abs(b.ts-n.ts))[0];return y?Object.assign({},o,{id:y.sid,via:o.tx}):o};
      const add=(s,r,o,sure,ex)=>{s=res(s);o=res(o);if(s.id&&s.id===o.id&&!s.st&&!o.st)return;const k=sideKey(s)+r+sideKey(o);if(seen.has(k))return;seen.add(k);L.push(Object.assign({s,r,o,ts:n.ts,la:n.la,lo:n.lo,area:n.area,pj:n.pj,src:n.src,ref:n.ref,q:"",sure},ex||{}))};
      const me=n.sid?{id:n.sid}:null;if(me&&n.ob)for(const r of n.ob.rel||[]){const o=r.id?{id:+r.id}:{g:r.g,tx:r.tx};if(r.r==="eaten"){const m=Object.assign({},me);if(r.st)m.st=r.st;add(o,"eat",m,1)}else{if(r.st)o.st=r.st;add(me,r.r,o,1)}}
      const X=extract([n.text,n.ob&&n.ob.mho,n.ob&&n.ob.bho].filter(Boolean).join(". "),n.sid);for(const f of X.facts){const s=Object.assign({},f.s);if(s.id&&s.id===n.sid&&n.ob&&n.ob.ls&&/eggs|young/.test(n.ob.ls)&&!s.st)s.st=n.ob.ls;add(s,f.r,f.o,f.sure,{q:f.q,dead:f.dead,atb:f.at})}}
    FCT={at:Date.now(),L}}
  let L=FCT.L;if(opt&&(opt.la!=null||opt.pj))L=L.filter(f=>opt.pj&&f.pj===opt.pj||opt.la!=null&&f.la!=null&&Math.hypot((f.la-opt.la)*111000,(f.lo-opt.lo)*92000)<=(opt.r||40));return L.slice()}
/* what notes on other species say about this one: "an egg sac under loose bark, a brown widow" in a false widow's note */
function aboutOther(id){const out=[];for(const n of allNotes()){if(n.sid===id||!n.text)continue;for(const o of extract(n.text,n.sid).obs)if(o.w.id===id)out.push(Object.assign({},o,{ts:n.ts,src:n.src,ref:n.ref,area:n.area,la:n.la,lo:n.lo}))}return out}
const near=(a,b)=>{if(a.la&&b.la)return Math.hypot((a.la-b.la)*111000,(a.lo-b.lo)*92000)<=40&&Math.abs(a.ts-b.ts)<36*3600e3;return a.area&&a.area===b.area&&Math.abs(a.ts-b.ts)<3*3600e3};
const hourW=h=>h<5?"night":h<11?"morning":h<15?"midday":h<18?"afternoon":h<21?"evening":"night";
const MON=["January","February","March","April","May","June","July","August","September","October","November","December"];
function relKnown(id,r){/* does the app's own sourced text or link rows already cover it? */
  const s=sp(id);if(!s)return true;const f=FJ();let L=[];try{L=f&&f.hLinks?f.hLinks(id):[]}catch(e){}
  if(r.id&&L.some(x=>x.id===r.id))return true;const txt=norm([s.fd,s.ab,s.tip,s.w].join(" "));
  const words=r.id?[norm((sp(r.id)||{}).g),norm((sp(r.id)||{}).n)].filter(w=>w&&w.length>3):[];const g=r.g?GROUPS.find(x=>x[2]===r.g):null;
  if(words.some(w=>txt.includes(w)))return true;if(g&&g[0].test(" "+txt+" "))return true;
  if(r.r==="eat"&&r.id&&/\b(predator|predatory|preys|hunts)\b/.test(txt)&&(sp(r.id)||{}).k==="a")return "maybe";
  return false}
function digest(id){const all=collect();const mine=all.filter(x=>x.sid===id);const s=sp(id);const G=GROUPS.find(g=>inGroup(id,g));
  const D={id,n:mine.length,notes:mine.filter(x=>x.text||x.ob).length,pops:[],mh:{},bh:{},temps:[],hours:{},months:{},out:[],inn:[],with:new Map(),last:0};
  const addRel=(arr,r,src)=>{const key=r.r+"|"+(r.id||r.tx)+"|"+(r.st||"");let x=arr.find(y=>y.key===key);if(!x)arr.push(x={key,r:r.r,id:r.id,tx:r.tx,g:r.g,st:r.st||"",n:0,ts:0});x.n++;x.ts=Math.max(x.ts,src.ts)};
  for(const x of mine){D.last=Math.max(D.last,x.ts);const ob=x.ob||{};const p=parse(allText(x),id);const d=new Date(x.ts);const om=other(ob,"mh"),obh=other(ob,"bh");if(om.label)D.mh["x:"+om.label]=(D.mh["x:"+om.label]||0)+1;if(obh.label)D.bh["x:"+obh.label]=(D.bh["x:"+obh.label]||0)+1;
    if(ob.n>=3)D.pops.push({n:ob.n,ts:x.ts,area:x.area,mh:ob.mh||p.mh,key:popKey(x)});
    for(const k of new Set([...(ob.mh||[]),...p.mh]))D.mh[k]=(D.mh[k]||0)+1;for(const k of new Set([...(ob.bh||[]),...p.bh]))D.bh[k]=(D.bh[k]||0)+1;
    if(ob.wx&&ob.wx.t!=null)D.temps.push(ob.wx.t);if(x.text||x.ob){const h=hourW(d.getHours());D.hours[h]=(D.hours[h]||0)+1;D.months[d.getMonth()]=(D.months[d.getMonth()]||0)+1}
    for(const y of all)if(y.sid!==id&&near(x,y)){const w=D.with.get(y.sid)||{n:0,ts:0};w.n++;w.ts=Math.max(w.ts,y.ts);D.with.set(y.sid,w)}}
  /* confirmed photos also show where it sits (leaf or flower), when the note didn't say */if(window.NGP&&NGP.plSpots)try{for(const m of NGP.plSpots(id)){D.mh[m]=(D.mh[m]||0)+1;D.mhp=(D.mhp||0)+1}}catch(e){}
  /* every link any note makes with this species, whoever's note it is */
  const lk=(arr,r,o,f,st)=>{const n0=arr.length;const cx=!o.id&&!o.g;addRel(arr,{r,id:o.id,tx:o.tx,g:o.g,st:st||""},f);const x=arr.find(y=>y.key===r+"|"+(o.id||o.tx)+"|"+(st||""));if(x){if(cx)x.cx=1;if(o.via&&arr.length>n0)x.via=o.via;if(f.r==="shelter")x.sh=1;if(f.dead)x.dead=1;x.sure=Math.max(x.sure||0,f.sure)}};
  for(const f of facts()){const a=f.s.id===id,b=f.o.id===id;if(f.r==="web"||!a&&!b)continue;if(a){lk(D.out,f.r==="shelter"?"on":f.r,f.o,f,f.r==="eat"||f.r==="host"?f.o.st:"")}
    if(b&&!a){if(f.r==="eat")lk(D.inn,"eats",f.s,f,f.o.st);else if(f.r==="on"||f.r==="shelter")lk(D.inn,"on",f.s,f,"");else if(f.r==="with")lk(D.out,"with",f.s,f,"");else if(f.r==="host")lk(D.out,"on",f.s,f,"")}}
  D.men=0;const seenN=new Set();for(const o of aboutOther(id)){if(!seenN.has(o.src+o.ref)){seenN.add(o.src+o.ref);D.men++}D.last=Math.max(D.last,o.ts||0);for(const k of o.mh)D.mh[k]=(D.mh[k]||0)+1;for(const k of o.bh)D.bh[k]=(D.bh[k]||0)+1;if(o.w.st==="eggs")D.eggs=(D.eggs||0)+1;if(o.rain)D.rain=(D.rain||0)+1}
  for(const f of facts())if((f.s.id===id||f.o.id===id)&&!seenN.has(f.src+f.ref)&&!mine.some(x=>x.src===f.src&&x.ref===f.ref)){seenN.add(f.src+f.ref);D.men++;D.last=Math.max(D.last,f.ts||0)}
  for(const x of mine){if(x.ob&&x.ob.ls==="eggs")D.eggs=(D.eggs||0)+1;if(x.text&&parse(allText(x),id).rain)D.rain=(D.rain||0)+1}
  for(const r of D.out)if(r.r==="eat"||r.r==="on")r.known=r.cx?true:relKnown(id,r);for(const r of D.inn)if(r.r==="eats")r.known=r.id?relKnown(r.id,{r:"eat",id,g:null}):true;
  return D}
function digestHTML(id){const D=digest(id);const s=sp(id)||{};const k=s.k||"a";const f=FJ();const aname=a=>{try{return a&&f.AREA[a]?f.AREA[a].short:""}catch(e){return ""}};
  const what=k==="a"?"species":k==="p"?"plant":s.slime?"slime mold":"fungus";
  if(!D.n&&!D.men)return `<div class="obsum obempty"><span class="obico">🔬</span><div><b>Start this ${what}'s field record</b><small>${k==="a"?"Log a find or add a note: how many, where exactly, what it was doing.":"Log a find or add a note: where it grows, what stage it's in, what was on it."} The app builds a picture of it from your own finds.</small></div></div>`;
  const top=(o,L,lim)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,lim||4).map(([k,n])=>`<span class="obpill">${esc(L(k))}${n>1?` <i>×${n}</i>`:""}</span>`).join("");
  const spB=(r)=>r.id?`<button class="obsp" data-sp="${r.id}">${esc(nm(r.id))}</button>`:`<span class="obpill">${esc(r.tx)}</span>`;const stW=(x,inn)=>x.st?(inn?` <small>(eating its ${x.st==="eggs"?"eggs":"young"})</small>`:` <small>(${esc(lab(STAGE,x.st).toLowerCase())})</small>`):"";
  const rows=[];const day=t=>new Date(t).toLocaleDateString([], {month:"short",day:"numeric"});
  if(D.pops.length)rows.push(["🪺","Populations",D.pops.sort((a,b)=>b.ts-a.ts).slice(0,4).map(p=>`<div class="obline"><b>${esc(COUNTW[p.n].replace(/^./,c=>c.toUpperCase()))}</b>${p.mh&&p.mh.length?", "+esc(p.mh.map(m=>mhL(id,m).toLowerCase()).join(", ")):""}<small>${aname(p.area)?esc(aname(p.area))+" · ":""}${day(p.ts)}</small>${trendHTML(p.key)}</div>`).join("")]);
  if(Object.keys(D.mh).length)rows.push(["📍","Where you find it",`<div class="obpills">${top(D.mh,c=>mhL(id,c),6)}</div>${D.mhp?`<small>${D.mhp===1?"One of these was":D.mhp+" of these were"} read from your photos</small>`:""}`]);
  const cond=[];if(D.temps.length){const a=Math.min(...D.temps),b=Math.max(...D.temps);cond.push(a===b?a+"°F":a+"–"+b+"°F")}
  if(Object.keys(D.hours).length)cond.push(Object.entries(D.hours).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]).join(" and "));
  if(Object.keys(D.months).length)cond.push(Object.keys(D.months).map(m=>MON[m]).join(", "));if(D.rain)cond.push("in the rain"+(D.rain>1?" ×"+D.rain:""));if(cond.length)rows.push(["🌡","Conditions",`<div class="obpills">${cond.map(c=>`<span class="obpill">${esc(c)}</span>`).join("")}</div>`]);
  if(Object.keys(D.bh).length)rows.push(["🔬","Seen doing",`<div class="obpills">${top(D.bh,c=>bhL(id,c),8)}</div>`]);
  if(D.eggs)rows.push(["🥚","Eggs",`<div class="obline">You've found its eggs or egg sacs${D.eggs>1?` ${D.eggs} times`:""}</div>`]);
  let anyNew=false;const relRow=(arr,r,ico,title)=>{const L=arr.filter(x=>x.r===r);if(!L.length)return;rows.push([ico,title,L.map(x=>{const nw=x.known===false;if(nw)anyNew=true;return `<div class="obline">${spB(x)}${stW(x,arr===D.inn&&r==="eats")}${nw?` <span class="obnew">New for the app</span>`:x.known==="maybe"?` <span class="obnew mb">Fits its diet, not listed</span>`:""}${x.cx?`<small>not a species in the app yet</small>`:""}${x.dead?`<small>${arr===D.inn?"found dead with it":"found dead, so likely a meal"}</small>`:""}${x.sh?`<small>${arr===D.inn?"sheltering on it":"sheltering there"}</small>`:""}${x.via?`<small>your note said “${esc(x.via)}”</small>`:""}</div>`}).join("")])};
  relRow(D.out,"eat","🕸","Seen eating");relRow(D.inn,"eats","🛡","Eaten by");relRow(D.out,"on","🌿","Seen on");relRow(D.inn,"on","🐜","Bugs seen on it");relRow(D.out,"host","🐜","Living on it");
  const w=[...D.out.filter(x=>x.r==="with").map(x=>x.id).filter(Boolean),...D.with.keys()];const wu=[...new Set(w)].filter(x=>sp(x)).slice(0,8);
  if(wu.length)rows.push(["🤝","Found with",`<div class="obpills">${wu.map(x=>`<button class="obsp obpill" data-sp="${x}">${esc(nm(x))}</button>`).join("")}</div>`]);
  return `<div class="obsum"><div class="obtiles"><div class="obtile"><b>${D.n}</b><small>find${D.n>1?"s":""}</small></div><div class="obtile"><b>${D.pops.length}</b><small>population${D.pops.length===1?"":"s"}</small></div><div class="obtile"><b>${D.notes+(D.men||0)}</b><small>with notes</small></div><div class="obtile"><b>${D.last?day(D.last):"–"}</b><small>last seen</small></div></div>
   ${rows.length?`<div class="obrows">${rows.map(([ic,t,v])=>`<div class="obrow r${({"🪺":"pop","📍":"where","🌡":"cond","🔬":"do","🤝":"with"})[ic]||"rel"}"><span class="obico">${ic}</span><div class="obrb"><div class="obrt">${esc(t)}</div>${v}</div></div>`).join("")}</div>`:`<p class="cap">Tap “Add details” next time (how many, where exactly, what it was doing) and this fills in.</p>`}
   ${anyNew?`<div class="obtip"><span class="obnew">New for the app</span> The app's sourced notes don't mention this. Behavior like it is rarely recorded, so add it to your iNaturalist observation with the “Eating” or “Interaction” field.</div>`:""}
   <p class="cap obfoot">Built from your own finds and notes, rechecked every night. Kept apart from the sourced facts above.</p></div>`}
function wireSum(root){root.querySelectorAll(".obsp").forEach(b=>b.onclick=e=>{e.preventDefault();const f=FJ();if(f&&f.openDetail)f.openDetail(+b.dataset.sp)})}

/* ---------- what the offline assistant adds from your notes ---------- */
function answerAdd(id,q){const D=digest(id);if(!D.n&&!D.men)return "";const n=" "+norm(q)+" ";const L=x=>x.id?`[[${x.id}|${nm(x.id).replace(/[\[\]|]/g,"")}]]`:x.tx;const st=x=>x.st?` (${lab(STAGE,x.st).toLowerCase()})`:"";const out=[];
  const want=k=>({eat:/\b(eat|eats|food|feed|diet|hunt|prey|eaten|predator|what eats)\b/,where:/\b(where|find|look|habitat|spot|under|live|lives)\b/,when:/\b(when|season|month|time|temperature|weather|night|day|active)\b/,beh:/\b(behavior|behaviour|doing|mate|mating|eggs|young|colony|population|group|social)\b/,mine:/\b(i|my|me|notes?|seen|saw|found|logged|observ)\b/}[k].test(n));
  const any=["eat","where","when","beh","mine"].some(want);if(!any)return "";
  if(want("eat")||want("mine")){const e=D.out.filter(x=>x.r==="eat"),b=D.inn.filter(x=>x.r==="eats");if(e.length)out.push(`You've seen it eating ${e.map(x=>L(x)+st(x)).join(", ")}.`+(e.some(x=>x.known===false)?" The app's sources don't mention that, so it's a notable record.":""));if(b.length)out.push(`You've seen ${b.map(L).join(", ")} eating it${b.some(x=>x.st==="young")?" (the young ones)":b.some(x=>x.st==="eggs")?" (its eggs)":""}.`)}
  if(want("where")||want("mine")||want("beh")){if(D.pops.length)out.push(`You've logged ${D.pops.length===1?"a population":D.pops.length+" populations"}: ${D.pops.map(p=>COUNTW[p.n]+(p.mh&&p.mh.length?" "+p.mh.map(m=>mhL(id,m).toLowerCase()).join(", "):"")).join("; ")}.`);
    const mh=Object.entries(D.mh).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>mhL(id,x[0]).toLowerCase());if(mh.length)out.push(`Where you find it: ${mh.join(", ")}.`)}
  if(want("beh")||want("mine")){const b=Object.keys(D.bh).map(k=>bhL(id,k).toLowerCase());if(b.length)out.push(`You've seen it ${b.join(", ")}.`)}
  if(want("when")||want("mine")){if(D.temps.length){const a=Math.min(...D.temps),z=Math.max(...D.temps);out.push(`Your finds were at ${a===z?a:a+"–"+z}°F, mostly in the ${Object.entries(D.hours).sort((a,b)=>b[1]-a[1])[0][0]}.`)}}
  const w=[...D.with.keys()].filter(x=>sp(x)).slice(0,5);if((want("mine")||want("where"))&&w.length)out.push(`Found with ${w.map(x=>L({id:x})).join(", ")}.`);
  return out.length?"**From your field notes:** "+out.join(" "):""}
function brief(id){const D=digest(id);if(!D.n)return null;return {finds:D.n,populations:D.pops.length,microhabitats:D.mh,behaviors:D.bh,eats:D.out.filter(x=>x.r==="eat").map(x=>x.id?nm(x.id):x.tx),eaten_by:D.inn.filter(x=>x.r==="eats").map(x=>x.id?nm(x.id):x.tx),found_with:[...D.with.keys()].map(nm)}}

/* ---------- once a day: review every note again, so links between species catch up ---------- */
function review(force){const day=new Date().toDateString();if(!force&&localStorage.getItem("ng-obs-rv")===day)return null;const all=collect();const ids=[...new Set(all.map(x=>x.sid))];
  const sum={at:Date.now(),sp:ids.length,pops:0,rel:0,newRel:0};for(const id of ids){const D=digest(id);sum.pops+=D.pops.length;sum.rel+=D.out.length;sum.newRel+=D.out.filter(x=>x.known===false).length}
  try{localStorage.setItem("ng-obs-rv",day);localStorage.setItem("ng-obs-sum",JSON.stringify(sum))}catch(e){}return sum}
/* species with a population logged near a point (for the map's odds) */
function popAt(id,la,lo,r){for(const x of collect())if(x.sid===id&&x.ob&&x.ob.n>=3&&x.la&&Math.hypot((x.la-la)*111000,(x.lo-lo)*92000)<=(r||80))return x.ob.n;return 0}


/* ---------- styles (journal and map) ---------- */
(function(){const st=document.createElement("style");st.textContent=`
.obform{margin:6px 0 4px}.oblab{font-weight:650;font-size:13px;margin:10px 0 5px}.oblab small{font-weight:400;opacity:.65}
.obchips{display:flex;flex-wrap:wrap;gap:5px}.obc{border:1px solid var(--line,rgba(0,0,0,.15));background:var(--surface,rgba(255,255,255,.7));color:inherit;border-radius:999px;padding:5px 10px;font:inherit;font-size:12.5px;line-height:1.2;cursor:pointer}
.obc.on{background:var(--accent,#2f7d4f);border-color:transparent;color:#fff;font-weight:600}
.obadd{display:grid;grid-template-columns:1fr 1fr;gap:6px}.obadd select,.obqi{width:100%;box-sizing:border-box;border:1px solid var(--line,rgba(0,0,0,.15));border-radius:10px;padding:7px 8px;font:inherit;font-size:13.5px;background:var(--surface,#fff);color:inherit}
.obq{grid-column:1/-1;position:relative}.obsug{display:flex;flex-direction:column;gap:2px;margin-top:4px}.obsug button{text-align:left;border:0;border-radius:8px;padding:7px 9px;background:var(--surface2,rgba(0,0,0,.05));color:inherit;font:inherit;font-size:13px;cursor:pointer}.obsug i{opacity:.65;font-size:12px}
.obrels{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}.obrel{display:inline-flex;align-items:center;gap:5px;background:rgba(214,140,40,.16);border-radius:999px;padding:5px 6px 5px 11px;font-size:13px}.obrel button{border:0;background:rgba(0,0,0,.1);border-radius:50%;width:22px;height:22px;color:inherit;cursor:pointer;font-size:11px}
.obnote{width:100%;box-sizing:border-box;margin-top:10px;border:1px solid var(--line,rgba(0,0,0,.15));border-radius:12px;padding:9px 10px;font:inherit;font-size:14px;background:var(--surface,#fff);color:inherit;resize:vertical;min-height:64px}
.obauto{margin:5px 0 0;font-size:12.5px;opacity:.8}.obauto:empty{display:none}
.obtags{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 6px}.obt{font-size:12px;border-radius:999px;padding:3px 9px;background:var(--surface2,rgba(0,0,0,.06))}.obt.pop.on{background:rgba(47,125,79,.18);font-weight:600}.obt.bh{background:rgba(70,110,200,.14)}.obt.rel{background:rgba(214,140,40,.16)}.obt.obwx{opacity:.75}
.obsp{border:0;background:none;padding:0;color:var(--accent,#2f7d4f);font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:2px;cursor:pointer}
.obsum{margin:2px 0 12px}.obtiles{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}.obtile{border-radius:14px;padding:8px 4px 7px;text-align:center;background:linear-gradient(160deg,rgba(47,125,79,.16),rgba(47,125,79,.05));border:1px solid rgba(47,125,79,.14)}.obtile b{display:block;font-size:17px;line-height:1.15}.obtile small{font-size:11px;opacity:.75}
.obrows{display:flex;flex-direction:column;gap:6px}.obrow{--rc:120,120,120;display:flex;gap:10px;align-items:flex-start;padding:9px 10px;border-radius:14px;background:linear-gradient(135deg,rgba(var(--rc),.15),rgba(var(--rc),.04) 70%);border:1px solid rgba(var(--rc),.18)}.obrow .obico{box-shadow:0 0 0 2px rgba(var(--rc),.35),0 2px 6px rgba(var(--rc),.25)}
.rpop{--rc:47,125,79}.rwhere{--rc:60,120,200}.rcond{--rc:214,90,60}.rdo{--rc:130,90,200}.rrel{--rc:217,130,43}.rwith{--rc:30,150,150}.obtile{box-shadow:inset 0 1px 0 rgba(255,255,255,.6)}.obico{flex:0 0 30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--surface,#fff);box-shadow:0 1px 3px rgba(0,0,0,.08);font-size:16px}.obico svg,.obico .ngiw{width:18px;height:18px}
.obrb{min-width:0;flex:1}.obrt{font-size:11.5px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;opacity:.6;margin:1px 0 4px}.obpills{display:flex;flex-wrap:wrap;gap:5px}.obpill{display:inline-block;font-size:13px;border-radius:999px;padding:3px 10px;background:var(--surface,#fff);border:1px solid var(--line,rgba(0,0,0,.08))}.obpill i{font-style:normal;opacity:.6;font-size:11.5px}button.obpill{color:var(--accent,#2f7d4f);font-weight:600;text-decoration:none;cursor:pointer}
.obline{font-size:13.5px;line-height:1.4;padding:2px 0}.obline small{display:block;font-size:12px;opacity:.65}.obline+.obline{border-top:1px dashed var(--line,rgba(0,0,0,.1));padding-top:5px;margin-top:3px}
.obempty{display:flex;gap:10px;align-items:flex-start;padding:11px 12px;border-radius:14px;background:linear-gradient(160deg,rgba(47,125,79,.12),rgba(47,125,79,.03))}.obempty b{display:block;font-size:14px}.obempty small{display:block;font-size:12.5px;opacity:.75;margin-top:2px}
.obtip{margin:8px 0 0;font-size:12.5px;line-height:1.45;padding:8px 10px;border-radius:12px;background:rgba(217,130,43,.1)}.obfoot{margin:8px 0 0;font-size:11.5px;opacity:.7}
.obmore{margin-top:4px;padding:4px 12px 12px;border-radius:14px;background:var(--surface2,rgba(0,0,0,.04))}.obstat{font-size:13.5px;margin-bottom:6px}.obdl{display:grid;grid-template-columns:auto 1fr;gap:5px 10px;margin:0 0 6px;font-size:13.5px}.obdl dt{font-weight:650;opacity:.85}.obdl dd{margin:0;min-width:0}
.obnew{display:inline-block;font-size:11px;font-weight:700;border-radius:999px;padding:1px 7px;background:#d9822b;color:#fff;vertical-align:1px}.obnew.mb{background:rgba(217,130,43,.25);color:inherit}
.obtog{border:0;background:none;color:var(--accent,#2f7d4f);font:inherit;font-weight:650;font-size:13.5px;padding:6px 0;cursor:pointer}.obtog small{font-weight:400;opacity:.7}.obchips:not(.all) .obx{display:none}.obmorec{border-style:dashed!important}.obo{width:100%;box-sizing:border-box;margin-top:6px;border:1px solid var(--line,rgba(0,0,0,.15));border-radius:10px;padding:7px 9px;font:inherit;font-size:13.5px;background:var(--surface,#fff);color:inherit}.obnote{margin-top:4px!important}.fnopen{margin:2px 0 4px}
.obtrend{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}.obtrend .tr{font-size:11.5px;border-radius:999px;padding:2px 8px;background:rgba(47,125,79,.12)}.obtrend .tr i{font-style:normal;opacity:.65}.obtrend .tr.more{background:rgba(47,125,79,.25)}.obtrend .tr.less{background:rgba(201,130,40,.2)}.obtrend .tr.gone{background:rgba(160,60,60,.18)}
.wrnotes{margin:10px 0 4px;border-radius:14px;padding:10px 12px;background:rgba(47,125,79,.07);border:1px solid rgba(47,125,79,.18)}.wrnh{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.wrnh small{opacity:.7}.wrnotes ul{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:8px}.wrnotes li small{display:block;opacity:.8;margin-top:2px}.obnew.pop{background:#2f7d4f;color:#fff}
@media (max-width:380px){.obdl{grid-template-columns:1fr}.obdl dt{margin-top:4px}}`;(document.head||document.documentElement).appendChild(st)})();

/* ---------- revisit reminders: a population you logged gets a gentle "go look again" about 3 weeks later ---------- */
const RV_DAYS=21,RVW={same:"Still there",more:"More than before",less:"Fewer than before",gone:"Gone",seen:"Seen again"};
const popKey=x=>x.src+":"+x.ref+":"+x.sid;
function rvAll(){const o=LSget("fj-revisit",{});return o&&typeof o==="object"?o:{}}
function rvPut(o){try{localStorage.setItem("fj-revisit",JSON.stringify(o))}catch(e){}}
const sameSpot=(a,b)=>a.la&&b.la?Math.hypot((a.la-b.la)*111000,(a.lo-b.lo)*92000)<=60:!a.la&&!b.la&&a.area&&a.area===b.area;
/* the newest population per species and spot; older ones at the same spot are covered by it */
function rvList(){const all=collect();const pops=all.filter(x=>x.ob&&x.ob.n>=3).sort((a,b)=>b.ts-a.ts);const R=rvAll();const out=[];
  for(const x of pops){if(out.some(y=>y.sid===x.sid&&sameSpot(y,x)))continue;const key=popKey(x);const r=R[key]||{};const checks=(r.c||[]).slice();
    /* a later find of the same species at the spot counts as seeing it again */
    for(const y of all)if(y.sid===x.sid&&y.ts>x.ts+36e5&&sameSpot(x,y)&&!checks.some(c=>Math.abs(c.t-y.ts)<36e5))checks.push({t:y.ts,r:"seen"});
    checks.sort((a,b)=>a.t-b.t);const last=checks.length?checks[checks.length-1].t:x.ts;const gone=checks.length&&checks[checks.length-1].r==="gone";
    const dueAt=Math.max(last+RV_DAYS*864e5,r.sn||0);out.push({key,sid:x.sid,n:x.ob.n,ts:x.ts,la:x.la,lo:x.lo,area:x.area,mh:x.ob.mh||[],checks,last,dueAt,off:!!r.off||gone,due:!r.off&&!gone&&Date.now()>=dueAt})}
  return out}
function rvMark(key,res){const R=rvAll();const r=R[key]=R[key]||{};r.c=(r.c||[]).concat([{t:Date.now(),r:res}]);delete r.sn;rvPut(R)}
function rvSnooze(key,days){const R=rvAll();const r=R[key]=R[key]||{};r.sn=Date.now()+days*864e5;rvPut(R)}
function rvStop(key){const R=rvAll();const r=R[key]=R[key]||{};r.off=1;rvPut(R)}
/* due revisits within r meters (the map's nudge) */
function rvNear(la,lo,r){return rvList().filter(x=>x.due&&x.la&&Math.hypot((x.la-la)*111000,(x.lo-lo)*92000)<=(r||80))}
function trendHTML(key){if(!key)return "";const x=rvList().find(y=>y.key===key);if(!x||!x.checks.length)return "";const day=t=>new Date(t).toLocaleDateString([], {month:"short",day:"numeric"});
  return `<div class="obtrend">${x.checks.slice(-4).map(c=>`<span class="tr ${c.r}">${esc(RVW[c.r]||c.r)} <i>${day(c.t)}</i></span>`).join("")}</div>`}

/* ---------- behavior goals: which behaviors you have recorded (for badges) ---------- */
let BHC=null;
function bhCounts(){if(BHC&&Date.now()-BHC.at<15000)return BHC;const c={at:Date.now(),k:{},pop:0,rel:0,kinds:0};const seen=new Set();
  const ents=collect().concat(fnAll().filter(n=>!(n.sp||[]).length).map(n=>({sid:null,ts:n.ts,text:n.text||"",ob:n.ob||null,src:"fn",ref:n.id})));
  for(const x of ents){const ob=x.ob||{};const id=src=>x.src+":"+x.ref;let p={bh:[],rel:[]};try{p=parse(allText(x),x.sid);if(x.sid){const q=" "+norm(allText(x))+" ";for(const [re,k] of BEHW)if(re.test(q)&&!p.bh.includes(k))p.bh.push(k)}}catch(e){}
    const bh=new Set([...(ob.bh||[]),...p.bh]);const one=id(x);if(seen.has(one+"|"))continue;seen.add(one+"|");
    for(const k of bh)c.k[k]=(c.k[k]||0)+1;if(ob.n>=3)c.pop++;if((ob.rel||[]).concat(p.rel).some(r=>r.r==="eat"||r.r==="eaten"))c.rel++}
  c.kinds=Object.keys(c.k).filter(k=>!/^(dead|hide)$/.test(k)).length;BHC=c;return c}
function bhSeen(codes){const c=bhCounts();let n=0;for(const k of codes)n+=k==="pop"?c.pop:k==="rel"?c.rel:k==="kinds"?c.kinds:(c.k[k]||0);return n}

/* ---------- notes made during a walk (walk recap) ---------- */
function walkNotes(t0,t1){const L=collect().filter(x=>x.ts>=t0&&x.ts<=t1+6e4&&(x.text||x.ob));const pg=fnAll().filter(n=>n.ts>=t0&&n.ts<=t1+6e4&&!(n.sp||[]).length);
  const seen=new Set();const rows=[];
  for(const x of L.sort((a,b)=>a.ts-b.ts)){const k=x.src+x.ref+x.sid;if(seen.has(k))continue;seen.add(k);const c=chips(x.ob,x.text,x.sid);
    rows.push(`<li><b>${esc(nm(x.sid))}</b>${x.ob&&x.ob.n>=3?` <span class="obnew pop">Population</span>`:""}${x.text?`<small>“${esc(x.text.length>140?x.text.slice(0,140)+"…":x.text)}”</small>`:""}${c}</li>`)}
  for(const n of pg)rows.push(`<li><b>Field note</b>${n.text?`<small>“${esc(n.text.length>140?n.text.slice(0,140)+"…":n.text)}”</small>`:""}${chips(n.ob,n.text,null)}</li>`);
  const pops=L.filter(x=>x.ob&&x.ob.n>=3).length;
  return rows.length?`<div class="wrnotes"><div class="wrnh"><b>📝 Field notes</b><small>${rows.length} note${rows.length>1?"s":""}${pops?` · ${pops} population${pops>1?"s":""}`:""}</small></div><ul>${rows.join("")}</ul></div>`:""}
/* put a saved note's details back into the form's chips (Field notes editor and the map's edit card) */
function prefill(root,ob){if(!root||!ob)return;const tog=root.querySelector(".obtog"),more=root.querySelector(".obmore");if(more&&(ob.n||(ob.mh||[]).length||(ob.bh||[]).length||(ob.rel||[]).length||ob.mho||ob.bho)){more.hidden=false;if(tog)tog.hidden=true}
  const set=(name,vals)=>{const row=root.querySelector(`.obchips[data-ob="${name}"]`);if(!row)return;for(const v of [].concat(vals)){const b=row.querySelector(`.obc[data-v="${v}"]`);if(b){b.classList.add("on");b.classList.remove("obx")}}};
  if(ob.ls)set("ls",[ob.ls]);if(ob.ls&&more){more.hidden=false;if(tog)tog.hidden=true}
  if(ob.n)set("n",[ob.n]);set("mh",ob.mh||[]);set("bh",ob.bh||[]);
  const o=(f,v)=>{if(!v)return;const i=root.querySelector(`.obo[data-for="${f}"]`);if(i){i.value=v;i.hidden=false;const c=root.querySelector(`.obchips[data-ob="${f}"] .oboc`);if(c)c.classList.add("on")}};o("mh",ob.mho);o("bh",ob.bho);
  const F=root.querySelector(".obform");if(F&&F._rels&&(ob.rel||[]).length&&!F._rels.length){for(const r of ob.rel)F._rels.push(Object.assign({},r));if(F._paint)F._paint()}if(F){F._ed=1;F._wx=ob.wx||null}}
const NGN=window.NGN={inGroup,groupsIn:t=>{const L=mentions(t,0).filter(m=>m.g).map(m=>m.g);return L.filter((g,i)=>L.indexOf(g)===i)},grp,grpIn,grpFind,grpSearch,grpOf,lotsOf,taxo:spx,LSTG,LSW,lsFromCam,lsStage,prefill,form,wire,read,parse,chips,digest,digestHTML,wireSum,answerAdd,brief,review,popAt,collect,COUNT,COUNTW,MHALL,BHALL,host:null,extract,facts,factTxt,sideTxt,allNotes,aboutOther,norm,_reset(){NIDX=null;GC.clear();GF.clear();BHC=null;FCT=null;EXC.clear();window.dispatchEvent(new Event("ng-notes"))},fnAll,fnPut,rvList,rvMark,rvSnooze,rvStop,rvNear,RVW,bhSeen,bhCounts,walkNotes,searchSp,areaNear,nm,mhL,bhL,allText};
/* the offline assistant on species cards also reads your notes */
function hookAnswer(){if(!window.fjAnswer||window.fjAnswer._ngn)return false;const orig=window.fjAnswer;const f=function(id,q){if(/what have i noted/i.test(q)){let b="";try{b=answerAdd(id,"my notes")}catch(e){}if(b)return b}const a=orig(id,q);let b="";try{b=answerAdd(id,q)}catch(e){}return b?(/^I couldn't find/.test(a)?b:a+"\n\n"+b):a};f._ngn=1;window.fjAnswer=f;
  const os=window.fjSugg;if(os)window.fjSugg=function(id){const r=os(id);try{if(digest(id).n)r.unshift("What have I noted about it?")}catch(e){}return r};return true}
if(!hookAnswer())document.addEventListener("DOMContentLoaded",hookAnswer);
setTimeout(()=>{try{review()}catch(e){}},5000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)try{review()}catch(e){}});window.addEventListener("online",()=>{try{review()}catch(e){}});
})();
