/* ---------- Deep facts for the mastery quiz (Dec 10, 2026, Roman's ask): species-level facts from the species' own Wikipedia
   article and from iNaturalist (what it's mixed up with, when adults or flowers peak in California, which life stage is seen,
   subfamily or tribe). Fetched on the phone when a quiz starts, cached on the phone. Every fact is shown as the source states it;
   wrong answers come from other species and are thrown out if they could also be true of this one. */
const MSD_KEY="ng-deep";let _msD=null;
function msDdb(){if(_msD)return _msD;try{_msD=JSON.parse(localStorage.getItem(MSD_KEY)||"null")}catch(e){_msD=null}if(!_msD||_msD.v!==1)_msD={v:1,m:{},w:{}};return _msD}
function msDsave(){const d=msDdb();for(const k of ["m","w"]){const ks=Object.keys(d[k]);if(ks.length>(k==="m"?120:260)){ks.sort((a,b)=>(d[k][a].t||0)-(d[k][b].t||0));for(const x of ks.slice(0,ks.length-(k==="m"?100:220)))delete d[k][x]}}
  try{localStorage.setItem(MSD_KEY,JSON.stringify(d))}catch(e){try{d.w={};localStorage.setItem(MSD_KEY,JSON.stringify(d))}catch(e2){}}}
const msRx=t=>t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
async function msJ(u,ms){const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),ms||6000);try{const r=await fetch(u,{signal:ctl.signal,headers:{Accept:"application/json"}});if(!r.ok)return r.status===404?0:null;return await r.json()}catch(e){return null}finally{clearTimeout(tm)}}
const MS_STOP=new Set("this that with from have been were which their they them these those also into than more most other some such only about after before during when where while over under between being both each many much very well known found species genus family common usually often generally typically mostly called named described include includes including several around along within upon among there here what will would could should may might can".split(" "));
const msWords=t=>(String(t).toLowerCase().match(/[a-z][a-z-]{3,}/g)||[]).filter(w=>!MS_STOP.has(w));
/* hide every name of the species that a sentence could give away */
function msMask(t,s,ti){const sn=String(s.s||"").split(" ");const gen=sn[0]||"",ep=sn[1]||"";const names=[s.s,s.n,ti,gen&&ep?gen[0]+". "+ep:""].filter(x=>x&&x.length>2).sort((a,b)=>b.length-a.length);
  for(const n of names)t=t.replace(new RegExp("\\b"+msRx(n)+"s?\\b","gi"),"⟨X⟩");for(const n of [ep,gen].filter(x=>x&&x.length>2))t=t.replace(new RegExp("\\b"+msRx(n)+"\\b","gi"),"…");
  t=t.replace(/\(\s*(also\s+)?(called|known as)?[^()]*⟨X⟩[^()]*\)/gi,"").replace(/⟨X⟩(\s*,?\s*(or|and|also called|also known as)?\s*(the\s+)?⟨X⟩)+/gi,"⟨X⟩").replace(/(^|[.!?]\s+)(the\s+|a\s+)?⟨X⟩/gi,(m,a)=>a+"This species").replace(/(the\s+|a\s+)?⟨X⟩/gi,"this species").replace(/\s+([,.;:])/g,"$1").replace(/\s{2,}/g," ").replace(/^This species,\s+(?:the|a|an|or|also)\s[^,]{1,70},\s+(is|are|was)\b/i,"This species $1");return t.trim()}
const MS_TOP=[["id","Identification",/descri|identif|morpholog|appearance|characteristic|anatomy|similar/i,/\b(mm|cm|wingspan|colou?red|colou?r|spots?|stripes?|bands?|markings?|antennae|forewings?|hindwings?|elytra|abdomen|thorax|pronotum|petals?|leaflets?|leaves are|sepals|corolla|calyx|cap is|gills|spores?|stipe|bracts?|hairs|setae)\b/i],
  ["diet","Diet and hosts",/diet|feed|food|host|prey|pollinat/i,/\b(feeds?|feeding|diet|prey|preys|host plants?|hosts?|nectar|pollen|pollinat\w*|parasit\w*|sap|seeds of)\b/i],
  ["life","Life cycle",/life|reproduc|development|breeding|mating|phenology|larva|nest/i,/\b(eggs?|larva|larvae|larval|pupa|pupae|pupat\w*|instars?|nymphs?|generations?|overwinter\w*|mating|mates|lifespan|flight period|on the wing|blooms?|flowering|germinat\w*|nests?|colon(y|ies))\b/i],
  ["beh","Behavior",/behav|venom|defen|sound|song|communica/i,/\b(nocturnal|diurnal|attracted to (?:light|lights)|sings?|song|calls?|stridulat\w*|defen[sc]\w*|venom\w*|bites?|stings?|aggregat\w*|swarm\w*|territor\w*)\b/i],
  ["hab","Habitat",/habitat/i,/\b(habitats?|grows? (?:in|on)|woodlands?|chaparral|scrub|grasslands?|riparian|meadows?|slopes|elevations?|canyons|marsh\w*|dunes)\b/i],
  ["range","Range",/distribut|range|geograph/i,/\b(native to|found (?:in|from|throughout)|occurs? (?:in|from)|distributed|range (?:extends|includes)|introduced (?:to|into))\b/i],
  ["eco","Ecology",/ecolog|interaction|predat|parasit|symbio|conservation|threat/i,/\b(predators?|eaten by|parasitoids?|symbio\w*|mutualis\w*|threat\w*|declin\w*)\b/i],
  ["tax","Taxonomy and naming",/taxonom|etymolog|classification|systematic|nomencl/i,/\b(first described|described by|named (?:after|for)|epithet|synonyms?|formerly (?:placed|classified|known)|reclassified)\b/i],
  ["use","People and uses",/uses|cultivat|toxic|medicin|edib|pest|economic|control|culture/i,/\b(toxic|poisonous|edible|medicinal|cultivated|ornamental|pest|crops?|damage)\b/i]];
const MS_SKIP=/^(references|external links|see also|further reading|gallery|notes|bibliography|sources|cited|footnotes|literature)/i;
function msSplit(t){const raw=t.split(/(?<=[.!?])\s+(?=[A-Z"“(])/),out=[];for(const x of raw){if(out.length&&/(\b(e\.g|i\.e|c|ca|approx|Mt|St|sp|spp|var|subsp|cf|al|vs|Dr|U\.S|no)\.|\b[A-Z]\.)$/.test(out[out.length-1]))out[out.length-1]+=" "+x;else out.push(x)}return out}
function msGood(x){if(x.length<55||x.length>240)return false;if(/^(This|These|That|Those|Such|Both|However|Also|In addition|Other|Some of these|It also|Another|The latter|The former|Here)\b/.test(x)&&!/^This species\b/.test(x))return false;
  if(/[\[\]{}]|citation|this article|\bsee\b|\bFigure\b|:\s*$/.test(x))return false;if((x.match(/\(/g)||[]).length!==(x.match(/\)/g)||[]).length)return false;
  const W=msWords(x);if(W.length<5)return false;return /\d/.test(x)||/\s[A-Z][a-z]{3,}/.test(x)||W.some(w=>w.length>=9)}
function msScore(x,body){return (/\d/.test(x)?2:0)+Math.min(3,(x.match(/\s[A-Z][a-z]{3,}/g)||[]).length)+(x.length>=80&&x.length<=200?1:0)+(body?1:0)}
/* the species' own Wikipedia article, split into checked sentences by topic */
async function msWiki(s,title){const db=msDdb();const key=String(s.id);const c=db.w[key];if(c&&Date.now()-c.t<60*864e5)return c.d;
  const u="https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=wiki&redirects=1&format=json&formatversion=2&origin=*&titles="+encodeURIComponent(title||s.s);
  const j=await msJ(u,7000);if(j===null)return null;const pg=j&&j.query&&j.query.pages&&j.query.pages[0];let d=0;
  if(pg&&!pg.missing&&pg.extract){const ti=String(pg.title||""),ex=String(pg.extract);const sn=String(s.s).split(" ");const low=ex.slice(0,800).toLowerCase();
    const ok=sn[1]&&ti.toLowerCase()!==sn[0].toLowerCase()&&!/may (also )?refer to/i.test(ex.slice(0,300))&&(low.includes(String(s.s).toLowerCase())||low.includes(sn[1].toLowerCase())||(s.n&&low.includes(String(s.n).toLowerCase())));
    if(ok){const T={};let sec="";for(const blk of ex.split(/\n+/)){const h=blk.match(/^=+\s*(.*?)\s*=+$/);if(h){sec=h[1];continue}if(MS_SKIP.test(sec))continue;
        for(let x of msSplit(blk.trim())){x=msMask(x,s,ti);if(!msGood(x))continue;let top=null;if(sec)for(const t of MS_TOP)if(t[2].test(sec)){top=t[0];break}
          if(!top||!MS_TOP.find(t=>t[0]===top)[3].test(x)){const m=MS_TOP.find(t=>t[3].test(x));if(m)top=m[0]}if(!top)continue;(T[top]=T[top]||[]).push([x,msScore(x,!!sec)])}}
      for(const k in T)T[k]=T[k].sort((a,b)=>b[1]-a[1]).slice(0,4).map(a=>a[0]);d={ti,T,W:[...new Set(msWords(ex))].join(" ")}}}
  db.w[key]={t:Date.now(),d};msDsave();return d}
/* could this sentence (about another species) also be true of ours? then it can't be a wrong answer */
function msMaybeTrue(x,W){const set=new Set(W.split(" "));const K=msWords(x);if(!K.length)return true;const hit=K.filter(w=>set.has(w)).length/K.length;if(hit>=.6)return true;
  const key=(x.match(/\d+(?:[.,]\d+)?|\s[A-Z][a-z]{3,}/g)||[]).map(v=>v.trim().toLowerCase());return key.length>0&&key.every(k=>set.has(k)||W.includes(k))}
async function msNat(id){const db=msDdb();const c=db.m[id];if(c&&Date.now()-c.t<30*864e5)return c.d;const s=D.sp[id];const B="https://api.inaturalist.org/v1/";const d={};
  const tx=await msJ(B+"taxa/"+id+"?locale=en");if(tx===null)return null;const t=tx&&tx.results&&tx.results[0];if(t){const A={};for(const a of t.ancestors||[])A[a.rank]=a;d.wiki=t.wikipedia_url?decodeURIComponent(String(t.wikipedia_url).split("/wiki/")[1]||"").replace(/_/g," "):"";
    for(const r of ["tribe","subfamily"]){const a=A[r],par=r==="tribe"?(A.subfamily||A.family):A.family;if(!a||!par)continue;const kids=await msJ(B+"taxa?parent_id="+par.id+"&rank="+r+"&per_page=30&locale=en");const nm=((kids&&kids.results)||[]).map(k=>k.name).filter(n=>n&&n!==a.name);
      if(nm.length>=3){d.rank={r,name:a.name,par:par.name,dis:nm.slice(0,12)};break}}}
  const sim=await msJ(B+"identifications/similar_species?taxon_id="+id+"&locale=en");const ss=((sim&&sim.results)||[]).filter(x=>x.taxon&&x.taxon.rank==="species"&&x.count>=3);if(ss.length)d.conf=ss.slice(0,5).map(x=>[x.taxon.id,x.taxon.preferred_common_name||x.taxon.name,x.taxon.name,x.count]);
  if(s.k==="a"){const pf=await msJ(B+"observations/popular_field_values?taxon_id="+id+"&place_id=14&quality_grade=research");const st={};for(const r of (pf&&pf.results)||[])if(r.controlled_attribute&&r.controlled_attribute.label==="Life Stage")st[r.controlled_value.label]=r.count;d.stage=st}
  const term=s.k==="a"?"&term_id=1&term_value_id=2":s.k==="p"?"&term_id=12&term_value_id=13":"";const h=await msJ(B+"observations/histogram?taxon_id="+id+"&place_id=14&quality_grade=research&interval=month_of_year&date_field=observed"+term);
  const mo=h&&h.results&&h.results.month_of_year;if(mo){const arr=[];for(let m=1;m<=12;m++)arr.push(mo[m]||0);d.mon=arr}
  db.m[id]={t:Date.now(),d};msDsave();return d}
/* everything the quiz needs, with wrong answers for each Wikipedia topic from other species' articles */
async function msDeep(id){const s=D.sp[id];const nat=await msNat(id).catch(()=>null);const wk=await msWiki(s,nat&&nat.wiki).catch(()=>null);const out={nat,wk,dis:{}};
  if(wk&&wk.T){const tops=Object.keys(wk.T);const need=new Set(tops);const all=Object.values(D.sp).filter(x=>x.k===s.k&&x.g!==s.g&&x.id!==s.id);
    const tiers=[all.filter(x=>x.o===s.o&&x.f!==s.f),all.filter(x=>x.f===s.f),all.filter(x=>x.o!==s.o)];let tries=0;
    for(const L of tiers){for(const x of qzShuf(L)){if(!need.size||tries>=9)break;tries++;const w=await msWiki(x).catch(()=>null);if(!w||!w.T)continue;
        for(const k of [...need]){for(const y of (w.T[k]||[])){if(msMaybeTrue(y,wk.W))continue;(out.dis[k]=out.dis[k]||[]).push(y);break}if((out.dis[k]||[]).length>=3)need.delete(k)}}if(!need.size||tries>=9)break}}
  return out}
