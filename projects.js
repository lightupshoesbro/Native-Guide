/* Area projects and photo learning (Dec 30 2026). Shared by the journal and the Field Map; no drawing here.
   - A project is a place Roman goes back to: {id,name,la,lo,r,kind,t,z,v:[visits],u}. Saved in fm_proj, so it syncs and is in backups.
     Finds, field notes and photos made inside its circle join it by themselves; visits added by hand also say what was NOT there.
   - What it learns: how often each species is there when he looks, in which conditions, and how well the place is known.
   - fm_pl keeps what the camera model read in his photos {r:{key:{t,la,lo,id,sp:[[id,score,stage]],mh:[[code,score]],ok,no}}}.
     A photo reading is only ever a clue until he confirms it. */
(function(){
"use strict";
const LSget=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const LSset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const dist=(a,b,c,d)=>{const x=(d-b)*111320*Math.cos((a+c)/2*Math.PI/180),y=(c-a)*110574;return Math.sqrt(x*x+y*y)};
const H2=2*36e5,DAY=864e5;
const all=()=>{const a=LSget("fm_proj",[]);return Array.isArray(a)?a.filter(p=>p&&p.id&&p.la!=null):[]};
const put=L=>LSset("fm_proj",L);
const get=id=>all().find(p=>p.id===id)||null;
function save(p){const L=all();const i=L.findIndex(x=>x.id===p.id);p.u=Date.now();if(i>=0)L[i]=p;else L.push(p);return put(L)}
function del(id){return put(all().filter(p=>p.id!==id))}
/* a project started on one of his own spots follows that spot when it's moved or resized */
function pos(p,Z){if(p.z){const z=(Z||LSget("fm_zones",[])).find(u=>u.id===p.z);if(z)return {la:z.la,lo:z.lo,r:Math.max(12,+z.r||p.r||25),z}}return {la:p.la,lo:p.lo,r:p.r||25,z:null}}
const at=(la,lo,pad)=>{const Z=LSget("fm_zones",[]);let b=null;for(const p of all()){const q=pos(p,Z);const d=dist(la,lo,q.la,q.lo);if(d<=q.r+(pad||0)&&(!b||d<b.d))b={p,d,q}}return b};

/* every visit: the ones added by hand, plus finds and field notes made inside the circle (grouped when they're within 2 hours) */
function visits(p,ctx){const q=ctx&&ctx.q||pos(p);const inn=(a,b)=>a!=null&&b!=null&&dist(a,b,q.la,q.lo)<=q.r+6;
  const V=(p.v||[]).map(v=>({t:v.t,own:v,sp:new Map((v.n||[]).map(x=>[+x[0],+x[1]])),no:new Set((v.no||[]).map(Number)),tx:v.tx?[v.tx]:[],ph:(v.ph||[]).map(k=>({k,src:"pj"})),g:v.g||"",wx:v.wx||null,mh:[],gr:new Map((v.gr||[]).filter(x=>x[1]>0).map(x=>[x[0],{n:+x[1],src:"you"}])),gno:new Set((v.gr||[]).filter(x=>!(x[1]>0)).map(x=>x[0])),un:[]}));
  const slot=t=>{let b=null;for(const v of V){const d=Math.abs(v.t-t);if(d<=H2&&(!b||d<Math.abs(b.t-t)))b=v}if(!b){b={t,own:null,sp:new Map(),no:new Set(),tx:[],ph:[],g:"",wx:null,mh:[],gr:new Map(),gno:new Set(),un:[]};V.push(b)}return b};
  const L=(ctx&&ctx.log||LSget("fm_log",[])).filter(e=>e&&e.id&&!e.auto&&!(e.st==="live"&&!e.miss)&&inn(e.la,e.lo)).sort((a,b)=>a.t-b.t);
  for(const e of L){const v=slot(e.t);if(e.miss){if(!v.sp.has(e.id))v.no.add(+e.id);continue}
    v.sp.set(+e.id,Math.max(v.sp.get(+e.id)||0,e.ob&&e.ob.n||1));v.no.delete(+e.id);if(e.note&&e.pj!==p.id)v.tx.push(e.note);if(e.ph)v.ph.push({k:e.ph,src:"map",id:e.id});for(const x of e.xph||[])v.ph.push({k:x,src:"pj",id:e.id});for(const m of e.ob&&e.ob.mh||[])v.mh.push(m);
    if(!v.wx&&e.wx)v.wx={T:e.wx.T,r7:e.wx.r7,d:e.wx.d}}
  for(const n of ctx&&ctx.fn||LSget("fj-fnotes",[])){if(!(n.pins||[]).some(x=>inn(x.la,x.lo)))continue;const v=slot(n.ts);for(const id of n.sp||[]){if(!v.sp.has(+id))v.sp.set(+id,n.ob&&n.ob.n||1);v.no.delete(+id)}if(n.text)v.tx.push(n.text);for(const k of n.ph||[])v.ph.push({k,src:"pj"});for(const m of n.ob&&n.ob.mh||[])v.mh.push(m)}
  /* camera finds he saved as "not sure" inside the circle; the group counts once he says which group it is for sure */
  for(const u of ctx&&ctx.uns||LSget("fm_unsure",[])){if(!u||u.done||!inn(u.la,u.lo))continue;const v=slot(u.t);v.un.push(u);if(u.ph)v.ph.push({k:u.ph,src:"map"});if(u.gk&&!v.gr.has(u.gk))v.gr.set(u.gk,{n:1,src:"photo"})}
  /* groups his notes name ("stone centipedes"), unless a species he logged on that visit already says which */
  const N=window.NGN;if(N&&N.grpFind)for(const v of V)for(const t of v.tx)for(const g of N.grpFind(t)){if(v.own&&(v.own.ng||[]).includes(g.k)||v.gr.has(g.k)){const o=v.gr.get(g.k);if(o&&!o.q){o.q=g.q;if(o.src==="photo")o.n=Math.max(o.n,g.n)}continue}if([...v.gr.keys()].some(k=>N.grpIn(k,g.k))||[...v.gno].some(k=>k===g.k))continue;const G=N.grp(g.k);if([...v.sp.keys()].some(i=>G.has(i)))continue;v.gr.set(g.k,{n:g.n,src:"note",q:g.q})}
  return V.sort((a,b)=>b.t-a.t)}
const night=v=>{if(v.wx&&v.wx.d!=null)return !v.wx.d;const h=new Date(v.t).getHours();return h<6||h>=19};
/* damp ground: said so on the visit, or enough rain that week */
const damp=v=>v.g?v.g!=="dry":v.wx&&v.wx.r7!=null?v.wx.r7>=5:null;

/* per species: visits where it was looked for (seen, or marked "not today") and what those visits were like */
function stats(p,V){V=V||visits(p);const S=new Map();const g=id=>{let s=S.get(id);if(!s)S.set(id,s={id,seen:0,chk:0,last:0,max:0,ser:[],dampS:0,dampN:0,dryS:0,dryN:0,nightS:0,nightN:0,dayS:0,dayN:0});return s};
  for(const v of V.slice().reverse()){for(const [id,n] of v.sp){const s=g(id);s.seen++;s.chk++;s.last=Math.max(s.last,v.t);s.max=Math.max(s.max,n);s.ser.push([v.t,n]);cond(s,v,1)}
    for(const id of v.no)if(!v.sp.has(id)){const s=g(id);s.chk++;s.ser.push([v.t,0]);cond(s,v,0)}}
  return [...S.values()].sort((a,b)=>b.seen-a.seen||b.last-a.last)}
/* the same for finds known only to a group: [{k,name,seen,chk,last,max,ser,say,q:[[t,words]],ph,un,cov}]. cov = species of that group logged here; one that only came from a note
   gives way to them, one he entered himself stays until he says whether it's the same animal (p.gk[k]: 1 = a different one) */
function gstats(p,V,st){const N=window.NGN;if(!N||!N.grp)return [];V=V||visits(p);st=st||stats(p,V);const S=new Map();const g=k=>{let s=S.get(k);if(!s){const G=N.grp(k);if(!G)return null;S.set(k,s={k,name:G.name,G,seen:0,chk:0,last:0,max:0,ser:[],say:0,q:[],ph:[],un:[],dampS:0,dampN:0,dryS:0,dryN:0,nightS:0,nightN:0,dayS:0,dayN:0})}return s};
  for(const v of V.slice().reverse()){for(const [k,x] of v.gr){const s=g(k);if(!s)continue;s.seen++;s.chk++;s.last=Math.max(s.last,v.t);s.max=Math.max(s.max,x.n);s.ser.push([v.t,x.n]);if(x.src!=="note")s.say=1;if(x.q)s.q.push([v.t,x.q]);for(const u of v.un)if(u.gk===k)s.un.push(u);for(const h of v.ph)if(!h.id&&!s.ph.some(y=>y.k===h.k))s.ph.push(h);cond(s,v,1)}
    for(const k of v.gno){const s=g(k);if(!s)continue;s.chk++;s.ser.push([v.t,0]);cond(s,v,0)}}
  const out=[];for(const s of S.values()){if(!s.seen)continue;s.cov=st.filter(x=>x.seen&&s.G.has(x.id)).map(x=>x.id);const sep=p.gk&&p.gk[s.k];if(s.cov.length&&!s.say&&!sep)continue;if(sep)s.cov=[];
    /* "centipedes" in one note and "stone centipedes" in another: the narrower one stands */if(!s.say&&[...S.values()].some(o=>o!==s&&o.seen&&N.grpIn(o.k,s.k)))continue;out.push(s)}
  return out.sort((a,b)=>b.seen-a.seen||b.last-a.last)}
/* he now knows what a group find was: a species id, or a narrower group. Every visit keeps its date, count, note and photos; what was there before is kept in v.gw so it can be undone */
function ident(pid,k,to){const p=get(pid);if(!p||k===to)return null;const V=visits(p);const sp=typeof to==="number";let n=0;for(const v of V){const x=v.gr.get(k);if(!v.own||!x||x.src==="photo"&&!x.q)continue;const o=p.v.find(y=>y.t===v.own.t);if(!o)continue;const was=(o.gr||[]).find(y=>y[0]===k);const w={k,n:x.n,to,e:was?1:0};
    if(was)o.gr=o.gr.filter(y=>y[0]!==k);if(sp){o.n=o.n||[];const h=o.n.find(y=>+y[0]===to);if(h)w.had=+h[1];if(h)h[1]=Math.max(h[1],x.n);else o.n.push([to,x.n])}else{o.gr=o.gr||[];const h=o.gr.find(y=>y[0]===to);if(h)w.had=+h[1];if(h)h[1]=Math.max(h[1],x.n);else o.gr.push([to,x.n]);/* the note's own broader word is settled by this */}
    if(o.gr&&!o.gr.length)delete o.gr;(o.gw=o.gw||[]).push(w);n++}
  /* "not today" answers go along too */for(const o of p.v||[]){const z=(o.gr||[]).find(y=>y[0]===k&&!(y[1]>0));if(!z)continue;o.gr=o.gr.filter(y=>y!==z);if(sp){if(!(o.n||[]).some(y=>+y[0]===to)&&!(o.no||[]).includes(to))(o.no=o.no||[]).push(to)}else if(!o.gr.some(y=>y[0]===to))o.gr.push([to,0]);if(!o.gr.length)delete o.gr;(o.gw=o.gw||[]).push({k,n:0,to,e:1})}
  const q=pos(p);const U=LSget("fm_unsure",[]);const us=U.filter(u=>u&&!u.done&&u.gk===k&&u.la!=null&&dist(u.la,u.lo,q.la,q.lo)<=q.r+6);if(!sp){for(const u of us)u.gk=to;if(us.length)LSset("fm_unsure",U)}
  p.gi=p.gi||{};p.gi[k]={to,at:Date.now(),us:us.map(u=>u.t)};/* changes he made to it in the food web move over */
  const W=p.web&&p.web.n,a="g:"+k;const tk=sp?"s"+to:"g:"+to;if(p.web){p.web.n=p.web.n||{};const o=p.web.n[a];if(o){p.gi[k].w=JSON.stringify(o)}if(sp)p.web.n[a]=Object.assign({},o||{},{as:to});else{if(o)p.web.n[tk]=Object.assign({},o,p.web.n[tk]);for(const [ek,e] of Object.entries(p.web.e||{}))if(e&&(e.a===a||e.b===a)){const e2=Object.assign({},e,{a:e.a===a?tk:e.a,b:e.b===a?tk:e.b});p.web.e[e2.a+">"+e2.b+">"+e2.t]=e2}delete p.web.n[a]}if(sp&&o&&o.x!=null&&!p.web.n[tk])p.web.n[tk]={x:o.x,y:o.y}}
  if(!save(p))return null;return {p,us,n}}
/* take an identification back: the visits say the group again */
function unident(pid,k){const p=get(pid);const I=p&&p.gi&&p.gi[k];if(!I)return null;const sp=typeof I.to==="number";for(const o of p.v||[])for(const w of (o.gw||[]).filter(w=>w.k===k&&w.to===I.to)){o.gw=o.gw.filter(x=>x!==w);if(!o.gw.length)delete o.gw;
    if(w.n>0){if(sp){if(w.had)o.n=o.n.map(y=>+y[0]===I.to?[I.to,w.had]:y);else o.n=(o.n||[]).filter(y=>+y[0]!==I.to)}else if(o.gr){if(w.had)o.gr=o.gr.map(y=>y[0]===I.to?[I.to,w.had]:y);else o.gr=o.gr.filter(y=>y[0]!==I.to)}}
    else if(sp)o.no=(o.no||[]).filter(i=>+i!==I.to);else if(o.gr)o.gr=o.gr.filter(y=>y[0]!==I.to);
    if(w.e)(o.gr=o.gr||[]).push([k,w.n]);if(o.gr&&!o.gr.length)delete o.gr;if(o.no&&!o.no.length)delete o.no}
  if(!sp&&I.us&&I.us.length){const U=LSget("fm_unsure",[]);for(const u of U)if(I.us.includes(u.t)&&u.gk===I.to)u.gk=k;LSset("fm_unsure",U)}
  if(p.web&&p.web.n){const a="g:"+k;if(I.w)p.web.n[a]=JSON.parse(I.w);else delete p.web.n[a]}delete p.gi[k];if(!Object.keys(p.gi).length)delete p.gi;save(p);return {p,to:I.to,us:I.us||[]}}
function cond(s,v,y){const d=damp(v);if(d===true){s.dampN++;s.dampS+=y}else if(d===false){s.dryN++;s.dryS+=y}if(night(v)){s.nightN++;s.nightS+=y}else{s.dayN++;s.dayS+=y}}

/* chance of finding a species there now: his own hit rate, counting visits in the same season and conditions the most and older ones less */
function rate(id,V,now){const mon=new Date(now.t).getMonth();let a=0,n=0,seen=0;for(const v of V){const y=v.sp.has(id)?1:v.no.has(id)?0:-1;if(y<0)continue;const m=new Date(v.t).getMonth();const dm=Math.min(Math.abs(m-mon),12-Math.abs(m-mon));
    let w=(dm<=1?1:dm<=2?.6:.3)*Math.exp(-Math.max(0,now.t-v.t)/(400*DAY));const d=damp(v);if(d!=null&&now.damp!=null&&d!==now.damp)w*=.6;if(now.night!=null&&night(v)!==now.night)w*=.7;a+=w*y;n+=w;seen+=y}
  if(!seen)return 0;return (a+.5)/(n+1)*(n/(n+.6))}

/* facts worth telling, only when there are enough visits on both sides to compare */
function patterns(st,name){const out=[];for(const s of st){const c=(aS,aN,bS,bN,A,B)=>{if(aN<2||bN<2)return;const x=aS/aN,y=bS/bN;if(Math.abs(x-y)<.4)return;const up=x>y;out.push({id:s.id,d:Math.abs(x-y),tx:`${name(s.id)}: seen on ${up?aS:bS} of ${up?aN:bN} ${up?A:B} visits, ${up?bS:aS} of ${up?bN:aN} ${up?B:A} ones`})};
    c(s.dampS,s.dampN,s.dryS,s.dryN,"damp","dry");c(s.nightS,s.nightN,s.dayS,s.dayN,"night","daytime")}
  return out.sort((a,b)=>b.d-a.d).slice(0,4)}

/* how well the place is known, and what would teach the app the most next */
function know(p,V,st,G){G=G||[];const n=V.length,pp=(p.ph||[]).length,ph=V.reduce((a,v)=>a+v.ph.length,0)+pp;const nt=V.some(night),dy=V.some(v=>!night(v)),dm=V.some(v=>damp(v)===true),dr=V.some(v=>damp(v)===false),mo=new Set(V.map(v=>new Date(v.t).getMonth())).size;const chk=st.filter(s=>s.chk>=3).length;
  const sc=Math.min(8,n)*5+Math.min(12,st.length+G.length)*1.5+Math.min(6,ph)*2+(nt?6:0)+(dy?4:0)+(dm?4:0)+(dr?4:0)+Math.min(3,mo)*2+Math.min(6,chk);
  const L=sc<20?["Just started",1]:sc<45?["Getting to know it",2]:sc<75?["Know it well",3]:["Know it by heart",4];const tips=[];
  if(n<3)tips.push("Come back a couple of times: from the third visit it can tell regulars from one-offs");
  if(!ph)tips.push("Add a photo of the place and one of what's living there");else if(!pp)tips.push("Add a few photos of the place itself and tap what they show");
  if(G.length)tips.push(`Get a sharp close photo of the ${G[0].G.tx} to work out which kind`);
  if(n>=2&&!st.some(s=>s.chk>s.seen))tips.push("Tap “Not today” for regulars you don't see: a miss teaches as much as a find");
  if(n>=2&&!nt)tips.push("Check it once after dark: the night crowd can be completely different");
  if(n>=2&&dm&&!dr)tips.push("Check it on a dry week too, to see who stays");if(n>=2&&dr&&!dm)tips.push("Check it the day after rain");
  if(n>=4&&mo<2)tips.push("Come back next month to see how the season changes it");
  return {sc:Math.min(100,Math.round(sc)),label:L[0],lv:L[1],tips:tips.slice(0,2),photos:ph}}

/* ---------- photo readings ---------- */
function pl(){const o=LSget("fm_pl",null);return o&&o.r?o:{v:1,r:{}}}
function plPut(o){const ks=Object.keys(o.r);if(ks.length>500){ks.sort((a,b)=>o.r[a].t-o.r[b].t);for(const k of ks.slice(0,ks.length-500))delete o.r[k]}return LSset("fm_pl",o)}
/* a photo that may show a species nobody confirmed yet: strong enough to be worth asking about */
const CLUE=.55;
function clues(f){const o=pl();const out=[];for(const [k,x] of Object.entries(o.r)){if(x.id||x.ok||x.no||!x.sp||!x.sp[0])continue;if(x.sp[0][1]<CLUE)continue;if(f&&!f(x))continue;out.push(Object.assign({k},x))}return out.sort((a,b)=>b.t-a.t)}
function cluesAt(p){const q=pos(p);return clues(x=>x.pj===p.id||x.la!=null&&dist(x.la,x.lo,q.la,q.lo)<=q.r+6)}
function settle(k,id){const o=pl();const x=o.r[k];if(!x)return null;if(id)x.ok=+id;else x.no=1;x.u=Date.now();plPut(o);return x}
const plSpots=id=>Object.values(pl().r).filter(x=>!x.nmh&&!x.bad&&x.mh&&+(x.ok||x.id||0)===+id).map(x=>x.mh[0][0]);
/* microhabitats: what notes, tags and photos say this place is made of */
/* general photos of the place (Jan 1 2027), p.ph=[{k,t,a,mh,at,tx}]: no species, no visit. What they show is what he tapped or wrote: the surface reader was only ever checked on pictures of animals, so it isn't used here */
const PLM=[["mulch","Wood chips"],["wood","Rotting wood"],["litter","Fallen leaves"],["soil","Bare soil"],["bark","Loose bark"],["rock","Rocks"],["debris","Trash or debris"],["crack","Cracks"],["leaf","Green plants"],["flower","Flowers"],["lawn","Grass"],["web","Webs"]];
const PLA=[["wet","Wet"],["damp","Damp"],["dry","Dry"],["shade","Shade"],["sun","Sun"],["mold","Mold or fungus"],["holes","Holes or tunnels"],["deep","Deep layers"]];
function place(p){const c={},L=p.ph||[];for(const x of L)for(const a of x.at||[])c[a]=(c[a]||0)+1;return {n:L.length,at:Object.keys(c).sort((a,b)=>c[b]-c[a]).map(a=>(PLA.find(x=>x[0]===a)||[a,a])[1])}}
function ground(p,V){const c={};const add=(k,w)=>{if(k)c[k]=(c[k]||0)+w};{const m0={};for(const x of p.ph||[]){const S=new Set(x.mh||[]);if(x.tx&&window.NGN&&NGN.parse)try{for(const m of NGN.parse(x.tx,0).mh)S.add(m)}catch(e){}for(const m of S)m0[m]=Math.min(4,(m0[m]||0)+1.5)}for(const m in m0)add(m,m0[m])}for(const v of V)for(const m of v.mh)if(!String(m).startsWith("x:"))add(m,1);const N=window.NGN;if(N&&N.parse)for(const v of V)for(const t of v.tx)try{for(const m of N.parse(t,0).mh)add(m,1)}catch(e){}
  const q=pos(p);for(const x of Object.values(pl().r))if(!x.nmh&&(x.pj===p.id||x.la!=null&&dist(x.la,x.lo,q.la,q.lo)<=q.r+6))for(const [m,s] of x.mh||[])add(m,.6*s);
  return Object.entries(c).filter(x=>x[1]>=.3).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0])}

/* ---------- the end-of-day look back: what today's finds, notes and photos taught it ---------- */
function daily(name,force){const now=Date.now();let lt=0;for(const e of LSget("fm_log",[]))if(!e.auto&&e.t>lt&&e.t<=now)lt=e.t;for(const p of all()){for(const v of p.v||[])if(v.t>lt&&v.t<=now)lt=v.t;for(const x of p.ph||[])if(x.a>lt&&x.a<=now)lt=x.a}let AN=[];try{AN=window.NGN&&NGN.allNotes?NGN.allNotes():[]}catch(e){}for(const n of AN)if(n.ts>lt&&n.ts<=now)lt=n.ts;
  /* the last day you were out (a day runs from 4 am, so a late night walk stays with its evening) */const d0=new Date(lt||now);if(d0.getHours()<4)d0.setDate(d0.getDate()-1);d0.setHours(4,0,0,0);const t0=+d0,t1=t0+DAY;const lines=[];
  const R=Object.values(pl().r).filter(x=>x.t>=t0&&x.t<t1&&!x.bad);if(R.length){const conf=R.filter(x=>x.id&&x.sp&&x.sp.some(s=>+s[0]===+x.id)).length,cl=R.filter(x=>!x.id&&!x.no&&x.sp&&x.sp[0]&&x.sp[0][1]>=CLUE).length;
    lines.push(["📷",`Looked through ${R.length} of your photos`+(conf?`: ${conf} matched what you logged`:"")+(cl?`${conf?", and":":"} ${cl} may show something you haven't logged`:"")])}
  for(const p of all()){const np=(p.ph||[]).filter(x=>(x.a||x.t)>=t0&&(x.a||x.t)<t1);if(np.length){const w=[...new Set(np.flatMap(x=>(x.mh||[]).map(m=>(PLM.find(y=>y[0]===m)||[0,m])[1]).concat((x.at||[]).map(a=>(PLA.find(y=>y[0]===a)||[0,a])[1]))))];lines.push(["🪵",`${p.name}: ${np.length} photo${np.length>1?"s":""} of the place added${w.length?", showing "+w.slice(0,5).join(", ").toLowerCase():""}`,p.id])}const V=visits(p);const T=V.filter(v=>v.t>=t0&&v.t<t1);if(!T.length)continue;const st=stats(p,V);const old=new Set();for(const v of V)if(v.t<t0)for(const id of v.sp.keys())old.add(id);const nw=[...new Set(T.flatMap(v=>[...v.sp.keys()]))].filter(id=>!old.has(id));
    let s=`${p.name}: ${V.length} visit${V.length>1?"s":""} and ${st.filter(x=>x.seen).length} species so far`;if(nw.length)s+=`, new that day: ${nw.slice(0,3).map(name).join(", ")}${nw.length>3?` and ${nw.length-3} more`:""}`;const gs=gstats(p,V,st);if(gs.length)s+=`. Not known to species yet: ${gs.slice(0,3).map(x=>x.G.tx).join(", ")}${gs.length>3?` and ${gs.length-3} more`:""}, counted as a group for now`;lines.push(["🚩",s,p.id]);const pt=patterns(st,name)[0];if(pt)lines.push(["🔎",pt.tx,p.id])}
  const L=LSget("fm_log",[]).filter(e=>e.t>=t0&&e.t<t1&&!e.miss&&!e.auto);const pop=L.filter(e=>e.ob&&e.ob.n>=3).length;if(L.length)lines.push(["🗺️",`${L.length} find${L.length>1?"s":""} now shape${L.length>1?"":"s"} the odds where you were${pop?`, ${pop} of them a population`:""}`]);
  /* what the notes themselves say (learn.js), new and edited ones */let chg;try{if(window.NGL){const x=NGL.lines(t0,t1);lines.push(...x.L);if(x.chg.length)chg=x.chg.slice(-60)}}catch(e){}
  const o={day:d0.toDateString(),at:now,lines};if(chg)o.chg=chg;if(lines.length||force)LSset("fj-learned",o);return o}
/* visits as observations for the species cards (notes.js collect). The first sighting is also a map find, so it isn't counted twice. */
function obs(){const out=[];const L=LSget("fm_log",[]);for(const p of all()){const q=pos(p);for(const v of p.v||[])for(const x of v.n||[]){if(L.some(e=>e.pj===p.id&&e.t===v.t&&+e.id===+x[0]))continue;out.push({sid:+x[0],ts:v.t,la:q.la,lo:q.lo,text:"",ob:{n:+x[1]},src:"pj",ref:p.id+"-"+v.t})}}return out}
window.NGP={all,get,save,del,pos,at,visits,stats,gstats,ident,unident,rate,patterns,know,night,damp,pl,plPut,clues,cluesAt,plSpots,settle,place,PLM,PLA,ground,daily,obs,dist,CLUE};
})();
