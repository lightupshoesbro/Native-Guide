/* Species status tags shared by the Field Journal and the Field Map: endemic to California, and threatened or at-risk status
   (US Endangered Species Act, California Endangered Species Act and Species of Special Concern, IUCN Red List, NatureServe, CNPS rare plant ranks).
   The phone reads them from iNaturalist once (30 species per request, about one request a second), keeps them on the device,
   and refreshes them every 60 days. Nothing here changes the odds; it's labels only. */
(function(){
  if(window.SPST)return;
  const KEY="ng-spst",TTL=60*864e5,API="https://api.inaturalist.org/v1/taxa/";
  const CA_PLACES=/California|Los Angeles|Ventura|Orange County|Santa Barbara|San Diego|Riverside|San Bernardino|Kern/i;
  let db=null;
  function load(){if(db)return db;try{db=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){db=null}if(!db||db.v!==1)db={v:1,m:{}};return db}
  /* the journal and the map can both be writing: merge with what is saved before writing */
  function save(){try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1){for(const k in o.m)if(!(k in db.m))db.m[k]=o.m[k];if(o.t&&(!db.t||o.t>db.t))db.t=o.t}localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}}
  const AUTH=[[/Fish (&|and) Wildlife Service|USFWS|Endangered Species Act/i,"US ESA"],[/California Department of Fish|CDFW|California Fish/i,"California"],[/IUCN/i,"IUCN"],[/NatureServe/i,"NatureServe"],[/Native Plant Society|CNPS/i,"CNPS"],[/Xerces/i,"Xerces Society"]];
  const authName=a=>{for(const [r,n] of AUTH)if(r.test(a||""))return n;return a||""};
  const cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
  /* level: 2 = threatened (vulnerable or worse, or legally listed), 1 = at risk (near threatened, special concern, watch list); returns [level,label] */
  function rate(c){const st=String(c.status||"").trim(),nm=String(c.status_name||"").trim(),au=authName(c.authority),iu=+c.iucn||0;let L=0,lab=nm||st;
    if(au==="CNPS"){const m=st.match(/^(1A|1B|2A|2B|3|4)/i);if(m){const r=m[1].toUpperCase();L=/^[12]/.test(r)?2:1;lab=L===2?`Rare plant, rank ${st}`:`Rare plant watch list, rank ${st}`}}
    else if(au==="NatureServe"){const m=st.match(/^([GSNT])(\d)/i);if(m){const n=+m[2];const g=m[1].toUpperCase();L=n<=2?2:n===3?1:0;lab=`${n===1?"Critically imperiled":n===2?"Imperiled":"Vulnerable"}, ${st}`;if(g==="S"&&n===3)L=1}}
    else{const T=[nm.toLowerCase(),st.toLowerCase()];const any=re=>T.some(x=>re.test(x));
      if(iu>=30&&iu<70||any(/endangered|threatened|vulnerable|^en$|^cr$|^vu$/))L=2;else if(iu===20||any(/near threatened|special concern|^nt$|^ssc$|watch|fully protected|sensitive|candidate|proposed/))L=1;
      if(/^ssc$/i.test(st))lab="Species of special concern";if(/^(en|cr|vu|nt)$/i.test(lab))lab={en:"Endangered",cr:"Critically endangered",vu:"Vulnerable",nt:"Near threatened"}[lab.toLowerCase()]}
    if(/extinct/i.test(nm+" "+st)||iu>=70)L=0;return [L,cap(lab)+(au?` (${au})`:"")]}
  function parse(t){const pl=x=>!x||x.id===1||x.id===14||CA_PLACES.test(x.name||x.display_name||"")||/United States/i.test(x.name||x.display_name||"");
    let end=0;const em=t.establishment_means;if(em&&/endemic/i.test(em.establishment_means||"")&&em.place&&(em.place.id===14||CA_PLACES.test(em.place.name||em.place.display_name||"")))end=1;
    for(const l of t.listed_taxa||[])if(/endemic/i.test(l.establishment_means||"")&&l.place&&(l.place.id===14||CA_PLACES.test(l.place.name||l.place.display_name||"")))end=1;
    let best=[0,""];const cs=(t.conservation_statuses||[]).concat(t.conservation_status?[t.conservation_status]:[]);
    for(const c of cs){if(!pl(c.place))continue;const r=rate(c);if(r[0]>best[0]||(r[0]===best[0]&&r[0]&&c.place&&c.place.id===14))best=r}
    return best[0]||end?[end,best[0],best[1]]:0}
  function get(id){const e=load().m[id];return e&&e.length?{endemic:!!e[0],level:e[1],label:e[2]}:null}
  let busy=false;const waiters=[];
  /* fetch whatever isn't saved yet (or is older than 60 days); cb runs after each batch so open cards can refresh */
  async function ensure(ids,cb){if(cb)waiters.push(cb);if(busy||!navigator.onLine)return;db=null;load();const now=Date.now();
    const need=[...new Set(ids.map(Number).filter(x=>x>0))].filter(id=>{const e=db.m[id];return e===undefined||(db.t&&now-db.t>TTL)});if(!need.length)return;
    busy=true;try{for(let i=0;i<need.length;i+=30){const b=need.slice(i,i+30);let ok=false;
        for(let a=0;a<3&&!ok;a++){try{const r=await fetch(API+b.join(",")+"?preferred_place_id=14&locale=en",{headers:{Accept:"application/json"}});
            if(r.status===429){await new Promise(z=>setTimeout(z,8000*(a+1)));continue}if(!r.ok)break;const j=await r.json();const seen=new Set();
            for(const t of j.results||[]){seen.add(t.id);db.m[t.id]=parse(t)}for(const id of b)if(!seen.has(id))db.m[id]=0;ok=true}catch(e){await new Promise(z=>setTimeout(z,3000))}}
        if(!ok)break;if(i+30>=need.length)db.t=now;else if(!db.t)db.t=now;save();for(const f of waiters)try{f()}catch(e){}await new Promise(z=>setTimeout(z,1100))}}
    finally{busy=false}}
  function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
  /* tag HTML; cls is the class each app uses for its tags ("tag" in the journal, "pill" on the map) */
  /* intro: the app counts it as introduced here, so a native-range threatened status or an endemic flag would mislead (Roman, Dec 10) */
  function tags(id,cls,intro){const s=get(id);if(!s||intro)return "";let h="";if(s.endemic)h+=`<span class="${cls} st-end" title="Found naturally only in California">Endemic to California</span> `;
    if(s.level)h+=`<span class="${cls} ${s.level===2?"st-thr":"st-risk"}" title="${esc(s.label)}">${s.level===2?"Threatened":"At risk"}: ${esc(s.label)}</span> `;return h}
  window.SPST={get,ensure,tags,parse,rate};
})();
