/* Weather drops (Dec 30 2026): rare stops that are only out while a certain kind of weather is going on around you. Each kind has its own 3D model
   (wx3d.js) and gives its own item (../bagwx.js), which nothing else gives. They turn up in new random places every 3 hours, always next to a street or
   trail you can walk and never closer than GAP to each other. Pages, spinning and gathering are shared with the map stops (stops.js). window.NGWX */
(function(){
"use strict";
const X=window.__FMX;if(!X)return;const {S,LS,dist,tnow,h32,toast}=X;
const STORE="fm_wxdrop",WIN=3*36e5,GAP=300,NEAR=5000,CELL=450,SNAP=170,GRACE=20*6e4,FRESH=2.5*36e5,FULL=3;
/* p: chance that a 450 m square has one. Everyday weather is thinner on the ground than the kinds that don't come often */
const KIND={
  storm:{n:"Thunderstorm Drop",item:"fulgurite",p:.7,stay:72e5,s:"Comes only with thunderstorms",when:"the storm lasts",d:"Lightning can melt sand into a glass tube called fulgurite. That's what you'll find here.",warn:"If you can hear thunder, stay indoors. This drop waits up to 2 hours after the storm, so go once it has passed."},
  frost:{n:"Frost Drop",item:"frostfern",p:.7,s:"Out only when it's near freezing",when:"it stays this cold",d:"Cold slows insects right down. Look for ones sitting still on stems and under bark until the sun reaches them."},
  fog:{n:"Fog Drop",item:"lantern",p:.7,s:"Out only in fog",when:"the fog lasts",d:"Fog leaves droplets on everything, which makes spider webs easy to see. Check fences and shrubs."},
  rain:{n:"Rain Drop",item:"firstrain",p:.6,s:"Out only in the rain",when:"the rain lasts",d:"Snails, slugs, earthworms and salamanders come out while it's wet. Mushrooms follow a few days later."},
  heat:{n:"Heat Wave Drop",item:"ember",p:.6,s:"Out only at 90° or hotter",when:"it stays this hot",d:"Many insects sit out the hottest hours in the shade. Look under leaves and on the shaded side of trunks.",warn:"It's very hot out. Bring water and keep to the shade."},
  wind:{n:"Wind Drop",item:"windpollen",p:.6,s:"Out only when it's windy",when:"it stays windy",d:"Wind carries pollen, seeds and even young spiders. Bugs hold on in sheltered spots, so check behind walls and low in shrubs."},
  sun:{n:"Sun Drop",item:"sunbeam",p:.3,s:"Out only in clear sunshine",when:"the sun is out",d:"Sunshine warms up bees, butterflies and lizards. Watch flowers and bare ground in full sun."},
  cloud:{n:"Cloud Drop",item:"silver",p:.3,s:"Out only under cloudy skies",when:"it stays cloudy",d:"Clouds make soft, even light with no harsh shadows, so it's a good time for close-up photos."},
  night:{n:"Night Drop",item:"dust",p:.3,s:"Out only on clear nights",when:"the night stays clear",d:"Moths visit pale flowers after dark. Check lit walls, and look along stems with a flashlight.",warn:"It's dark out. Bring a light, watch for cars and stay where you know the way."}};
const ORDER=Object.keys(KIND);

/* ---------- the weather right now ---------- */
function isDay(t){const w=S.wx||{};for(const s of [w.sun,w.sunT])if(s&&s.rise&&s.set&&t>=s.rise&&t<s.set)return true;return !(w.sun&&w.sun.rise)?!!(w.cur&&w.cur.is_day):false}
function now(){const w=S.wx,c=w&&w.cur;return !c||tnow()-(w.t||0)>FRESH?[]:kindsAt(c,tnow())}
function kindsAt(c,t){const o=[],k=c.weather_code,cc=c.cloud_cover==null?0:c.cloud_cover,T=c.temperature_2m,day=isDay(t);
  const storm=k>=95,snow=k>=71&&k<=77||k===85||k===86,fog=k===45||k===48,rain=!storm&&!snow&&(k>=51&&k<=67||k>=80&&k<=82||c.precipitation>0),wet=storm||snow||rain||fog,clear=!wet&&k<=2&&cc<=60;
  if(storm)o.push("storm");if(snow||T<=38)o.push("frost");if(fog)o.push("fog");if(rain)o.push("rain");if(T>=90&&day)o.push("heat");if(c.wind_speed_10m>=15||c.wind_gusts_10m>=28)o.push("wind");
  if(clear&&day)o.push("sun");if(clear&&!day)o.push("night");if(!wet&&!clear)o.push("cloud");return o}
/* a kind stays out for 15 to 20 minutes after its weather ends, so one that you're walking to doesn't vanish on a passing cloud.
   Thunderstorm drops stay 2 hours, so nobody has to go out in lightning to get one */
let st=LS.get(STORE,{});if(!st||typeof st!=="object")st={};
const save=()=>LS.set(STORE,st);
const win=()=>Math.floor(tnow()/WIN);
function fresh(){const w=win();if(st.w!==w){st={w,at:{},on:st.on||{},got:{},day:st.day,seen:{}};save()}for(const f of ["at","on","got","seen"])st[f]=st[f]||{};return st}
let lastOn=0;/* written to storage every 5 minutes at most */
function live(){fresh();const t=tnow(),n=now();let ch=0;for(const k of n){if(!(t-lastOn<3e5)||!st.on[k]){lastOn=t;ch=1}st.on[k]=t}for(const k in st.on)if(t<st.on[k]||t-st.on[k]>(KIND[k]&&KIND[k].stay||GRACE)){delete st.on[k];ch=1}if(ch)save();return ORDER.filter(k=>st.on[k])}
/* when a kind goes away. The 3-hour move, sunset, sunrise and the last minutes after the weather has changed are known; an end that comes from the
   hourly forecast is a guess (est) and shown with a ~ */
function ends(k){const t=tnow(),K=KIND[k],keep=K.stay||GRACE,w=S.wx||{};let e={t:(win()+1)*WIN,tx:"Moves at "};
  const cut=(at,tx,est)=>{if(at<e.t)e={t:at,tx,est}};
  if(!now().includes(k)){if(st.on[k])cut(st.on[k]+keep,"Gone at ");return e}
  if(k==="sun"||k==="heat"||k==="night"){const f=k==="night"?"rise":"set";for(const s of [w.sun,w.sunT])if(s&&s[f]>t){cut(s[f]+keep,"Fades at ");break}}
  for(const h of w.hours||[]){if(h.t<=t)continue;if(h.t+keep>=e.t)break;if(!kindsAt(h,h.t).includes(k)){cut(h.t+keep,"Fades about ",1);break}}
  return e}
const clock=t=>new Date(t).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});
/* short for the map marker, longer for the page */
function left(k){const e=ends(k),ms=Math.max(0,e.t-tnow()),m=Math.max(1,Math.ceil(ms/6e4)),h=Math.floor(m/60),r=m%60,s=Math.ceil(ms/1e3);
  const T=h?h+"h"+(r?" "+r+"m":""):m+"m";return {ms,est:!!e.est,soon:ms<10*6e4,badge:(e.est?"~":"")+T,big:(e.est?"~":"")+(!e.est&&ms<36e5?Math.floor(s/60)+":"+String(s%60).padStart(2,"0"):T)+" left",sub:e.tx+clock(e.t)}}
let endT=0;/* take a drop off the map the moment its time is up */
function plan(kinds){clearTimeout(endT);if(!kinds.length||document.hidden)return;const ms=Math.min(...kinds.map(k=>left(k).ms));endT=setTimeout(()=>{if(window.NGST)NGST.draw()},Math.max(1e3,Math.min(ms+500,WIN)))}
const today=()=>new Date(tnow()).toDateString();
const count=()=>st.day&&st.day.d===today()?st.day.n:0;

/* ---------- where they are ---------- */
const MLA=111320,MLO=()=>MLA*Math.cos((S.la||34.2)*Math.PI/180);
const rnd=s=>h32(s+"~"+s.length)/4294967296;
/* the closest point beside a street or trail, 8 m off the middle of a street so nobody stands in the road; never on freeways or big roads */
function ways(la,lo){const map=X.map,kx=MLO(),out=[];let fs=[];try{fs=map.querySourceFeatures("ofm",{sourceLayer:"transportation",filter:["in",["get","class"],["literal",["path","track","minor","tertiary"]]]})}catch(e){}return {fs,kx}}
function snap(la,lo,W,ok){const {fs,kx}=W,C=[];const R=SNAP/MLA*1.3;for(const f of fs){const p=f.properties||{};if(p.brunnel==="tunnel"||p.brunnel==="bridge"||p.access==="no")continue;const street=p.class==="minor"||p.class==="tertiary",g=f.geometry,ls=g.type==="LineString"?[g.coordinates]:g.type==="MultiLineString"?g.coordinates:[];
    for(const l of ls)for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i];if(Math.min(a[1],b[1])>la+R||Math.max(a[1],b[1])<la-R||Math.min(a[0],b[0])>lo+R*1.25||Math.max(a[0],b[0])<lo-R*1.25)continue;
      const ax=(a[0]-lo)*kx,ay=(a[1]-la)*MLA,bx=(b[0]-lo)*kx,by=(b[1]-la)*MLA,dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy;if(!L)continue;const t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/L));let x=ax+dx*t,y=ay+dy*t;const d=Math.hypot(x,y);if(d>SNAP)continue;if(street){const q=Math.sqrt(L);x+=-dy/q*8;y+=dx/q*8}C.push([d,la+y/MLA,lo+x/kx])}}
  C.sort((a,b)=>a[0]-b[0]);for(const c of C.slice(0,40))if(ok(c[1],c[2]))return [+c[1].toFixed(6),+c[2].toFixed(6)];return null}
/* places whose weather is on, leaving out any that would sit closer than GAP to one already picked */
const wait=new Map();
/* gathered ones keep their place until the 3 hours are up, whatever the weather does */
function out(kinds){const L=[];for(const key in st.got){const p=st.at[key];if(p)L.push([key,key.slice(0,key.indexOf(":")),p])}for(const k of kinds)for(const key in st.at){const p=st.at[key];if(!p||st.got[key]||key.slice(0,key.indexOf(":"))!==k)continue;if(L.every(q=>dist(p[0],p[1],q[2][0],q[2][1])>=GAP))L.push([key,k,p])}return L}
/* a place is settled the first time its square is on screen with the streets loaded, then kept until the 3 hours are up */
function settle(kinds){const map=X.map;if(!map||map.getZoom()<14||S.la==null)return;try{if(!map.isSourceLoaded("ofm"))return}catch(e){return}
  const w=st.w,b=map.getBounds(),dla=CELL/MLA,dlo=CELL/(MLA*.8276);const i0=Math.floor(b.getSouth()/dla),i1=Math.floor(b.getNorth()/dla),j0=Math.floor(b.getWest()/dlo),j1=Math.floor(b.getEast()/dlo);if((i1-i0)*(j1-j0)>400)return;let W=null,ch=0;const all=out(kinds).map(x=>x[2]);
  for(const k of kinds)for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const key=k+":"+i+"_"+j;if(key in st.at)continue;const s=w+"|"+key;if(rnd(s)>=KIND[k].p)continue;const la=(i+rnd(s+"a"))*dla,lo=(j+rnd(s+"b"))*dlo;
    if(la<b.getSouth()||la>b.getNorth()||lo<b.getWest()||lo>b.getEast()||dist(la,lo,S.la,S.lo)>NEAR)continue;W=W||ways();if(!W.fs.length)return;
    const sig=all.length+kinds.join();if(wait.get(s)===sig)continue;let full=0;
    const p=snap(la,lo,W,(y,x)=>{if(!all.every(q=>dist(y,x,q[0],q[1])>=GAP)){full=1;return false}return !(window.NGST&&NGST.around(y,x,45).length)});
    /* no room beside another drop that's out now: ask again when that changes. No street or trail nearby: never */
    if(!p&&full){wait.set(s,sig);continue}st.at[key]=p||0;if(p)all.push(p);ch=1}
  if(ch)save()}
function list(){if(S.f.stops===0)return [];const kinds=live();if(kinds.length)settle(kinds);plan(kinds);return out(kinds).filter(([,,p])=>(S.la==null||dist(p[0],p[1],S.la,S.lo)<=NEAR)).map(x=>mk(...x))}
const cache=new Map();
function mk(key,k,p){const id=st.w+"|"+key;let s=cache.get(id);if(!s){if(cache.size>300)cache.clear();s={key:"wx:"+id,id:key,w:st.w,wx:k,la:p[0],lo:p[1],k:"wx-"+k,m:"L:wx-"+k,name:KIND[k].n};cache.set(id,s)}return s}
const find=key=>[...cache.values()].find(s=>s.key===key)||null;
const done=s=>!!(s.w===st.w&&st.got[s.id]);
const gone=s=>!done(s)&&(s.w!==win()||!live().includes(s.wx));
const until=()=>clock((win()+1)*WIN);

/* ---------- gathering ---------- */
function gather(s,B){fresh();if(s.w!==st.w||done(s))return null;const n=count();st.got[s.id]=tnow();st.day={d:today(),n:n+1};save();const o={src:`a ${KIND[s.wx].n}`,why:"Weather drop",xp:25};
  /* the first 3 a day give the weather's own item. After that it's an uncommon or rare one from the usual bag */
  if(n<FULL)o.key=KIND[s.wx].item;else{o.items=1;o.weights=[0,65,35]}return B.grant(o)}
function body(s,esc){const K=KIND[s.wx],B=(()=>{try{return window.parent.NGBag}catch(e){return null}})(),it=B&&B.ITEMS[K.item],left=Math.max(0,FULL-count());
  return `${K.warn?`<section><p class="stw"><b>${esc(K.warn)}</b></p></section>`:""}<section><h3>${it?esc(it.n):"What's inside"}</h3>${it?`<div class="wxit"><img alt="" src="${esc(B.pic(K.item))}"><p>${esc(it.d)}<small>Found only at ${esc(K.n)}s.</small></p></div>`:""}<p class="sts">${left?`You can still get ${left} weather item${left>1?"s":""} today. After that, drops give an uncommon or rare item instead.`:"You've had your 3 weather items for today. Until tomorrow, drops give an uncommon or rare item instead."}</p></section>
   <section><h3>While you're out here</h3><p>${esc(K.d)}</p></section>
   <section><h3>How weather drops work</h3><p>${esc(K.s)}. This one stays until ${until()}, ${K.stay?"or 2 hours after the storm if that comes first":"as long as "+esc(K.when)}. You can open it once, and new ones turn up in other places after that. A ~ on the timer means the end is a guess from the forecast, so it can change.</p></section>`}
/* a short note the first time a kind shows up */
function hello(L){if(S.demo||S.la==null)return;for(const s of L){if(st.seen[s.wx]||st.got[s.id])continue;const d=dist(S.la,S.lo,s.la,s.lo);if(d>1500)continue;st.seen[s.wx]=1;save();const m=Math.round(d/10)*10;toast(`${s.name} nearby, about ${m>=1000?(m/1000).toFixed(1)+" km":m+" m"} away`);return}}
setInterval(()=>{if(!document.hidden&&window.NGST)NGST.draw()},60e3);
window.addEventListener("storage",e=>{if(e.key===STORE){st=LS.get(STORE,{})||{};if(window.NGST)NGST.draw()}});
window.NGWX={until,list,find,done,gone,gather,body,hello,KIND,now,live,ends,left,_st:()=>st,_set:v=>{st=v;save()},GAP};
})();
