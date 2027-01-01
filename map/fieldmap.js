/* Field Map: live odds map for the Field Journal areas.
   Data: window.FM (fm_data.js) = Field Journal species, area records, host links and iNat research-grade records inside the region.
   Live: GPS, OpenFreeMap vector tiles (habitat floor), iNaturalist (last 12 h and last 30 days), Open-Meteo weather. */
(function(){
"use strict";
const F=window.FM;const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const NOW=()=>Date.now();
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const TEST=window.__FM_TEST||null;// test hooks: {now, offline}
let TOV=0;// time override while working out the odds for a later hour
const tnow=()=>TOV||(TEST&&TEST.now?TEST.now:NOW());
/* ---------- geometry ---------- */
const MLAT=110574,mlng=la=>111320*Math.cos(la*Math.PI/180);
function dist(a,b,c,d){const x=(d-b)*mlng((a+c)/2),y=(c-a)*MLAT;return Math.sqrt(x*x+y*y)}
function offset(la,lo,m,ang){return [la+m*Math.sin(ang)/MLAT,lo+m*Math.cos(ang)/mlng(la)]}
function h32(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function pip(la,lo,ring){let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const yi=ring[i][1],xi=ring[i][0],yj=ring[j][1],xj=ring[j][0];if(((yi>la)!==(yj>la))&&(lo<(xj-xi)*(la-yi)/(yj-yi)+xi))c=!c}return c}
const HULL=F.hull;const inRegion=(la,lo)=>{let c=false;for(let i=0,j=HULL.length-1;i<HULL.length;j=i++){const [yi,xi]=HULL[i],[yj,xj]=HULL[j];if(((yi>la)!==(yj>la))&&(lo<(xj-xi)*(la-yi)/(yj-yi)+xi))c=!c}return c};
const HB=HULL.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[90,180,-90,-180]);
/* ---------- species ---------- */
const SP=F.sp;// id -> [name, sci, kind, group, family, cat, thumb, flags, tip, hosts, label]
const sN=id=>SP[id]?(SP[id][0]||SP[id][1]):"",sS=id=>SP[id]?SP[id][1]:"",sK=id=>SP[id]?SP[id][2]:"a",sG=id=>SP[id]?SP[id][3]:"oth";
const isIntro=id=>SP[id]&&(SP[id][7]&1);
// Dec 9: natives that iNat place lists had marked introduced; and the bugs the journal treats as invasive (the rest of the red bugs are "Introduced")
for(const i of [48987,55698,1389508,207615,47340,209624,81579,121716,230519])if(SP[i])SP[i][7]&=~1;
// Dec 10: introduced per iNat California records (Roman: go with iNat where the app wasn't sure)
for(const i of [201452,382843,446915,343592,953566,55667,200054,56535,129323,143563,343586,500043])if(SP[i])SP[i][7]|=1;
const INVZ=new Set([67598,199404,155453,62984,199388,64221,82290,119608,68165,84640,48484,51702,152131,81923,199381,155373,257156,366894,47383,480298,202861,125669,366887,124432,326609,541678,367947,356419,229899,207583,1463107]);
const invLbl=id=>INVZ.has(+id)?"Invasive":"Introduced";
const GROUPS={lep:["Butterflies and moths","🦋"],col:["Beetles","🪲"],hym:["Bees, wasps and ants","🐝"],dip:["Flies","🪰"],hem:["True bugs","🐞"],odo:["Dragonflies","🪷"],ort:["Grasshoppers and mantids","🦗"],spi:["Spiders","🕷️"],crawl:["Isopods, centipedes and kin","🐛"],mol:["Snails, slugs and worms","🐌"],oth:["Other bugs","🐜"],plant:["Plants","🌿"],fungus:["Mushrooms and fungi","🍄"],lichen:["Lichens","🪨"],slime:["Slime molds","🍄"]};
/* entries that stand for a group, because a photo can't go further: slime mold plasmodium, short snake millipedes, tachyine ground beetles */
const GRPX=new Set([47684,121482,373910]);
const gEm=id=>(GROUPS[sG(id)]||GROUPS.oth)[1];
/* photos: every sprite sheet and photo URL is loaded once up front; a failed one (offline, or GitHub's rate limit) is retried with a fresh address, and bubbles show their emoji until it arrives instead of a blank white circle */
const IMG=new Map();
function imgWait(u,cb){let o=IMG.get(u);if(!o){o={st:0,cbs:[],tries:0,url:u};IMG.set(u,o);imgTry(o)}if(o.st===1){if(cb)cb(true);return}if(cb)o.cbs.push(cb)}
function imgTry(o){const im=new Image();if(/^https:/.test(o.url))im.referrerPolicy="no-referrer";im.onload=()=>{o.st=1;const c=o.cbs;o.cbs=[];c.forEach(f=>{try{f(true)}catch(e){}})};
  im.onerror=()=>{o.tries++;if(o.tries>6){o.st=2;return}o.st=0;setTimeout(()=>{if(!/^https:/.test(o.url))o.url=o.base+"?r="+Date.now();imgTry(o)},[1500,4000,9000,20000,45000,90000][o.tries-1])};o.base=o.base||o.url;im.src=o.url}
const imgU=u=>{const o=IMG.get(u);return o&&o.st===1?o.url:u};
const imgOK=u=>{const o=IMG.get(u);return !!(o&&o.st===1)};
function thumbCss(id){const t=SP[id]?SP[id][6]:-1;if(t==null||t<0){const u=SP[id]&&SP[id][11];return u&&/^https:\/\//.test(u)?`background-image:url("${u.replace(/["\\]/g,"")}");background-size:cover`:""}const j=t%100;return `background-image:url(${imgU("img/t"+Math.floor(t/100)+".jpg")});background-size:1000% 1000%;background-position:${(j%10)*100/9}% ${Math.floor(j/10)*100/9}%`}
const PTN={tree:"Trees",shrub:"Bushes and shrubs",flower:"Wildflowers",grass:"Grasses, sedges and bunchgrasses",brome:"Wild barley, brome and oats",reed:"Reeds, cattails and rushes",aquatic:"Water plants",cactus:"Cacti and succulents",mushroom:"Mushrooms",lichen:"Lichens"};
const ptype=id=>sK(id)==="f"?(SP[id][7]&2?"lichen":"mushroom"):(F.pt[id]||"flower");
/* ---------- iNat records: decode into a grid ---------- */
const GLA=.002,GLO=.0024;const GRID=new Map();
/* monthly refresh: research-grade records posted after the built-in data, fetched on the phone (LS fm_ref) and merged here */
const REF=LS.get("fm_ref",null);
if(REF&&REF.obs){for(const [id,a] of Object.entries(REF.obs)){if(!SP[id])continue;(F.obs[id]||(F.obs[id]=[])).push(...a);const h=F.mh&&(F.mh[id]||(F.mh[id]=new Array(12).fill(0)));if(h)for(let i=1;i<a.length;i+=2){const m=a[i]%100;if(m>=1&&m<=12)h[m-1]++}}}
let ON=0;for(const a of Object.values(F.obs))ON+=a.length/2;
const OID=new Int32Array(ON),OLA=new Float64Array(ON),OLO=new Float64Array(ON),OYM=new Int16Array(ON);
(function(){let i=0;const C=F.cell;for(const [id,a] of Object.entries(F.obs)){for(let q=0;q<a.length;q+=2){const c=a[q];OID[i]=+id;OLA[i]=(Math.floor(c/C.w)+C.la0)/1e4;OLO[i]=(c%C.w+C.lo0)/1e4;OYM[i]=a[q+1];
  const k=Math.floor(OLA[i]/GLA)*100000+Math.floor(OLO[i]/GLO);let g=GRID.get(k);if(!g)GRID.set(k,g=[]);g.push(i);i++}}})();
function obsNear(la,lo,r){const out=[];const di=Math.ceil(r/(GLA*MLAT))+1,dj=Math.ceil(r/(GLO*mlng(la)))+1;const gi=Math.floor(la/GLA),gj=Math.floor(lo/GLO);
  for(let a=gi-di;a<=gi+di;a++)for(let b=gj-dj;b<=gj+dj;b++){const g=GRID.get(a*100000+b);if(!g)continue;for(const i of g){const d=dist(la,lo,OLA[i],OLO[i]);if(d<=r)out.push([i,d])}}return out}
const ymTxt=ym=>ym?MON[(ym%100)-1]+" "+(2000+Math.floor(ym/100)):"";
/* ---------- state ---------- */
const S={la:null,lo:null,acc:null,spd:0,demo:false,mode:LS.get("fm_mode","auto"),drive:false,pitch:LS.get("fm_pitch",true),
  f:Object.assign({col:{blue:1,green:1,grey:1,red:1},kind:{a:1,p:1,f:1},grp:{},rad:400,native:false,plants:true},LS.get("fm_f",{})),
  wx:null,live:[],near:[],nearAt:null,liveAt:0,nearT:0,wxT:0,offline:false,lastCalc:null,bub:[],plants:[]};
const LOG=LS.get("fm_log",[]);
/* Dec 10: each find also stores the conditions it was made in (habitat, weather, shade, terrain, your own spots), so the journal's mastery ladders can ask for finds under specific conditions. Fields only get added; nothing else in the entry changes. */
LOG.push=function(...a){for(const e of a)try{if(e&&!e.miss)fmCtx(e,true)}catch(x){}return Array.prototype.push.apply(this,a)};
function fmCtx(e,live){if(!e||e.la==null)return e;
  if(e.hab==null){try{const h=habAt(e.la,e.lo);if(h)e.hab=h}catch(x){}}
  if(live){try{const w=S.wx&&S.wx.cur;if(w&&tnow()-(S.wx.t||0)<3*36e5)e.wx={T:Math.round(w.temperature_2m),c:w.weather_code,ws:Math.round(w.wind_speed_10m||0),cc:w.cloud_cover==null?null:Math.round(w.cloud_cover),r7:Math.round(S.wx.rain7||0),d:w.is_day}}catch(x){}
    try{e.sh=inShade(e.la,e.lo)?1:0}catch(x){}}
  if(e.tr==null){try{const t=terrAt(e.la,e.lo);if(t&&t.e===t.e)e.tr={el:Math.round(t.e),sl:Math.round(t.sl||0),as:Math.round(t.asp||0)}}catch(x){}}
  try{const z=[];for(const u of UZ){if(u.la==null||(u.t||0)>e.t+6e5)continue;const d=dist(e.la,e.lo,u.la,u.lo);if(d<=(u.r||25))z.push(u.type||"spot")}if(z.length)e.zt=[...new Set(z)]}catch(x){}
  return e}
/* fill in habitat and terrain for older finds and for finds checked off in the journal with GPS (once, a few seconds after the map opens) */
setTimeout(()=>{try{let n=0;for(const e of LOG)if(!e.miss&&e.la!=null&&(e.hab==null||e.tr==null)){fmCtx(e,false);n++}if(n)LS.set("fm_log",LOG);
  let G=[];try{G=JSON.parse(localStorage.getItem("fj-geo-finds")||"[]")}catch(x){}let m=0;for(const e of G)if(e.la!=null&&(e.hab==null||e.tr==null)){fmCtx(e,false);m++}if(m)localStorage.setItem("fj-geo-finds",JSON.stringify(G))}catch(x){}},9000);
/* a camera save can add a "found it" twin (auto:1, same species, a moment later) next to your pin: keep it on the pin, also after the pin is moved */
function syncTwins(e){let n=0;if(!e||!e.custom)return 0;for(const x of LOG)if(x!==e&&x.auto&&x.id===e.id&&x.t>=e.t&&x.t-e.t<=5&&(x.la!==e.la||x.lo!==e.lo)){x.la=e.la;x.lo=e.lo;n++}return n}
{let n=0;for(const e of LOG){if(typeof e.id==="string"&&e.id.trim()!==""&&!isNaN(+e.id)){e.id=+e.id;n++}if(typeof e.la==="string"){e.la=+e.la;e.lo=+e.lo;n++}}for(const e of LOG)if(e.custom)n+=syncTwins(e);if(n)LS.set("fm_log",LOG)}const saveF=()=>LS.set("fm_f",S.f);
const CACHE=LS.get("fm_cache",{});const saveCache=()=>LS.set("fm_cache",CACHE);
/* ---------- map ---------- */
const ECO=window.FMECO;const HAB={};for(const [k,v] of Object.entries(ECO.HABS))HAB[k]=[v[0],v[1]];HAB.wood=["Woodland","#6f9a5a"];HAB.scrub=["Scrub","#a7b277"];HAB.grass=["Grassland","#dccf8f"];
const OFM="https://tiles.openfreemap.org/planet";
function style(){const st=style0();st.layers=addPat(st.layers);return st}
function style0(){const lc=(cls,sub)=>["all",["==",["get","class"],cls]].concat(sub?[["in",["get","subclass"],["literal",sub]]]:[]);
  const SCRUB=["scrub","heath","shrubbery"],GRASS=["grassland","meadow","fell","tundra"];
  return {version:8,glyphs:"https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources:{ofm:{type:"vector",url:(TEST&&TEST.tilejson)||OFM,maxzoom:14},region:{type:"geojson",data:{type:"FeatureCollection",features:[]}},mig:{type:"geojson",data:{type:"FeatureCollection",features:[]}},route:{type:"geojson",data:{type:"FeatureCollection",features:[]}},shade:{type:"geojson",data:{type:"FeatureCollection",features:[]}},trapz:{type:"geojson",data:{type:"FeatureCollection",features:[]}},surv:{type:"geojson",data:{type:"FeatureCollection",features:[]}},trk:{type:"geojson",data:{type:"FeatureCollection",features:[]}},uz:{type:"geojson",data:{type:"FeatureCollection",features:[]}},seeds:{type:"geojson",data:{type:"FeatureCollection",features:[]}},rad:{type:"geojson",data:{type:"FeatureCollection",features:[]}},spots:{type:"geojson",data:{type:"FeatureCollection",features:[]}},refined:{type:"geojson",data:{type:"FeatureCollection",features:[]}},burns:{type:"geojson",data:{type:"FeatureCollection",features:[]}},inv:{type:"geojson",data:{type:"FeatureCollection",features:[]}},burnpts:{type:"geojson",data:{type:"FeatureCollection",features:[]}},nightsrc:{type:"geojson",data:{type:"Feature",properties:{},geometry:{type:"Polygon",coordinates:[[[-119.5,33.5],[-117.5,33.5],[-117.5,35],[-119.5,35],[-119.5,33.5]]]}}}},
  layers:[{id:"bg",type:"background",paint:{"background-color":"#efe8da"}},
   {id:"lu-res",type:"fill",source:"ofm","source-layer":"landuse",filter:["in",["get","class"],["literal",["residential","neighbourhood","suburb"]]],paint:{"fill-color":HAB.res[1]}},
   {id:"lu-urban",type:"fill",source:"ofm","source-layer":"landuse",filter:["in",["get","class"],["literal",["commercial","retail","industrial","railway","garages","military","dam"]]],paint:{"fill-color":HAB.urban[1]}},
   {id:"lu-campus",type:"fill",source:"ofm","source-layer":"landuse",filter:["in",["get","class"],["literal",["school","university","college","hospital","kindergarten","religious"]]],paint:{"fill-color":HAB.campus[1]}},
   {id:"lu-park",type:"fill",source:"ofm","source-layer":"landuse",filter:["in",["get","class"],["literal",["pitch","playground","stadium","cemetery","grass","track"]]],paint:{"fill-color":HAB.park[1]}},
   {id:"lc-farm",type:"fill",source:"ofm","source-layer":"landcover",filter:lc("farmland"),paint:{"fill-color":HAB.farm[1]}},
   {id:"lu-cem",type:"fill",source:"ofm","source-layer":"landuse",filter:["==",["get","class"],"cemetery"],paint:{"fill-color":HAB.cemetery[1]}},
   {id:"lc-park",type:"fill",source:"ofm","source-layer":"landcover",filter:["all",["==",["get","class"],"grass"],["!",["in",["get","subclass"],["literal",SCRUB.concat(GRASS,["garden","golf_course","allotments","plant_nursery"])]]]],paint:{"fill-color":HAB.park[1]}},
   {id:"lc-garden",type:"fill",source:"ofm","source-layer":"landcover",filter:["in",["get","subclass"],["literal",["garden","allotments"]]],paint:{"fill-color":HAB.garden[1]}},
   {id:"lc-golf",type:"fill",source:"ofm","source-layer":"landcover",filter:["==",["get","subclass"],"golf_course"],paint:{"fill-color":HAB.golf[1]}},
   {id:"lc-nursery",type:"fill",source:"ofm","source-layer":"landcover",filter:["==",["get","subclass"],"plant_nursery"],paint:{"fill-color":HAB.nursery[1]}},
   {id:"lc-grass",type:"fill",source:"ofm","source-layer":"landcover",filter:lc("grass",GRASS),paint:{"fill-color":HAB.grass[1]}},
   {id:"lc-sand",type:"fill",source:"ofm","source-layer":"landcover",filter:lc("sand"),paint:{"fill-color":HAB.sand[1]}},
   {id:"lc-rock",type:"fill",source:"ofm","source-layer":"landcover",filter:lc("rock"),paint:{"fill-color":HAB.rock[1]}},
   {id:"lc-scrub",type:"fill",source:"ofm","source-layer":"landcover",filter:lc("grass",SCRUB),paint:{"fill-color":HAB.scrub[1]}},
   {id:"lc-wet",type:"fill",source:"ofm","source-layer":"landcover",filter:lc("wetland"),paint:{"fill-color":HAB.wet[1]}},
   {id:"lc-wood",type:"fill",source:"ofm","source-layer":"landcover",filter:lc("wood"),paint:{"fill-color":HAB.wood[1]}},
   {id:"refined",type:"fill",source:"refined",paint:{"fill-color":["match",["get","k"],"css",HAB.css[1],"chap",HAB.chap[1],"oak",HAB.oak[1],"rip",HAB.rip[1],"grassN",HAB.grassN[1],"grassA",HAB.grassA[1],HAB.res[1]],"fill-opacity":["case",["==",["get","inf"],1],.55,.92]}},
   {id:"lc-wood-tex",type:"line",source:"ofm","source-layer":"landcover",filter:lc("wood"),paint:{"line-color":"#5b8648","line-width":1.2,"line-opacity":.7}},
   {id:"ripar",type:"line",source:"ofm","source-layer":"waterway",filter:["in",["get","class"],["literal",["river","stream","canal"]]],layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#7fbf98","line-opacity":.35,"line-width":["interpolate",["linear"],["zoom"],12,6,16,34,18,90],"line-blur":["interpolate",["linear"],["zoom"],12,3,16,14]}},
   {id:"channel",type:"line",source:"ofm","source-layer":"waterway",filter:["in",["get","class"],["literal",["drain","ditch"]]],layout:{"line-cap":"butt"},paint:{"line-color":"#b9c1c7","line-width":["interpolate",["linear"],["zoom"],12,2,16,10,18,24]}},
   {id:"water",type:"fill",source:"ofm","source-layer":"water",paint:{"fill-color":HAB.water[1],"fill-outline-color":"#6aa8c4"}},
   {id:"waterway",type:"line",source:"ofm","source-layer":"waterway",filter:["!=",["get","intermittent"],1],layout:{"line-cap":"round"},paint:{"line-color":"#69aac8","line-width":["match",["get","class"],"river",3,"canal",2.2,"stream",1.6,1]}},
   {id:"waterway-int",type:"line",source:"ofm","source-layer":"waterway",filter:["==",["get","intermittent"],1],paint:{"line-color":"#69aac8","line-width":1.4,"line-dasharray":[2,2]}},
   {id:"burn-fill",type:"fill",source:"burns",paint:{"fill-color":["step",["get","age"],"#6e3420",30,"#a8572e",84,"#c08a5a",240,"#c9a57e"],"fill-opacity":["step",["get","age"],.34,30,.22,84,.12,240,.04]}},
   {id:"burn-line",type:"line",source:"burns",paint:{"line-color":["step",["get","age"],"#7a2e12",84,"#a0623a",240,"#b89a7a"],"line-width":1.4,"line-dasharray":[1.5,1.5],"line-opacity":["step",["get","age"],.9,240,.35]}},
   {id:"inv-fill",type:"fill",source:"inv",paint:{"fill-color":"#d9480f","fill-opacity":.2}},
   {id:"inv-line",type:"line",source:"inv",paint:{"line-color":"#c92a2a","line-width":2,"line-dasharray":[2,1.4]}},
   {id:"reserve",type:"line",source:"ofm","source-layer":"park",paint:{"line-color":"#3f7a3a","line-width":1.6,"line-dasharray":[3,2],"line-opacity":.7}},
   {id:"paths",type:"line",source:"ofm","source-layer":"transportation",filter:["in",["get","class"],["literal",["path","track"]]],paint:{"line-color":"#9c7a52","line-width":1.4,"line-dasharray":[2,1.5]}},
   {id:"roads-case",type:"line",source:"ofm","source-layer":"transportation",filter:["in",["get","class"],["literal",["motorway","trunk","primary","secondary","tertiary","minor","service"]]],layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#cdbfa8","line-width":["interpolate",["linear"],["zoom"],12,["match",["get","class"],["motorway","trunk","primary"],3,1],17,["match",["get","class"],["motorway","trunk"],22,["primary","secondary"],16,"tertiary",13,"minor",10,6]]}},
   {id:"roads",type:"line",source:"ofm","source-layer":"transportation",filter:["in",["get","class"],["literal",["motorway","trunk","primary","secondary","tertiary","minor","service"]]],layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":["match",["get","class"],["motorway","trunk"],"#f6d89a","#fffdf7"],"line-width":["interpolate",["linear"],["zoom"],12,["match",["get","class"],["motorway","trunk","primary"],2,.5],17,["match",["get","class"],["motorway","trunk"],18,["primary","secondary"],13,"tertiary",10,"minor",8,4]]}},
   {id:"shade",type:"fill",source:"shade",paint:{"fill-color":"#24324d","fill-opacity":.16}},
   {id:"bld",type:"fill-extrusion",source:"ofm","source-layer":"building",minzoom:14.5,paint:{"fill-extrusion-color":"#ddd5c8","fill-extrusion-height":["coalesce",["get","render_height"],5],"fill-extrusion-opacity":.75}},
   {id:"night",type:"fill",source:"nightsrc",paint:{"fill-color":"#0d1a3a","fill-opacity":0}},
   {id:"outside",type:"fill",source:"region",filter:["==",["get","k"],"mask"],paint:{"fill-color":"#3b3b33","fill-opacity":.28}},
   {id:"region-line",type:"line",source:"region",filter:["==",["get","k"],"edge"],paint:{"line-color":"#1f3a2b","line-width":2,"line-dasharray":[4,3],"line-opacity":.6}},
   {id:"rad-fill",type:"fill",source:"rad",paint:{"fill-color":"#2f9e44","fill-opacity":.06}},
   {id:"rad-line",type:"line",source:"rad",paint:{"line-color":"#2f9e44","line-width":1.6,"line-dasharray":[2,2],"line-opacity":.8}},
   {id:"seed-plume",type:"fill",source:"seeds",filter:["==",["get","t"],"plume"],paint:{"fill-color":"#e0b000","fill-opacity":.16}},
   {id:"seed-plume-l",type:"line",source:"seeds",filter:["==",["get","t"],"plume"],paint:{"line-color":"#b08900","line-width":1.2,"line-dasharray":[3,3],"line-opacity":.55}},
   {id:"seed-zone",type:"fill",source:"seeds",filter:["==",["get","t"],"zone"],paint:{"fill-color":["match",["get","st"],"sprout","#40c057","#c8782a"],"fill-opacity":.28}},
   {id:"seed-zone-l",type:"line",source:"seeds",filter:["==",["get","t"],"zone"],paint:{"line-color":["match",["get","st"],"sprout","#2b8a3e","#8a4b12"],"line-width":2,"line-dasharray":[1,1.2],"line-opacity":.9}},
   {id:"seed-route",type:"line",source:"seeds",filter:["==",["get","t"],"route"],layout:{"line-cap":"round"},paint:{"line-color":"#1c7ed6","line-width":["interpolate",["linear"],["zoom"],11,1.5,16,3.5],"line-dasharray":[2,1.5],"line-opacity":.75}},
   {id:"seed-route-a",type:"symbol",source:"seeds",filter:["==",["get","t"],"route"],layout:{"symbol-placement":"line","symbol-spacing":110,"icon-image":"seedarrow","icon-size":.6,"icon-allow-overlap":true,"icon-rotation-alignment":"map"}},
   {id:"seed-hop",type:"line",source:"seeds",filter:["==",["get","t"],"hop"],layout:{"line-cap":"round"},paint:{"line-color":["match",["get","m"],"fur","#7c5e3c","cache","#8d5524","#c2410c"],"line-width":["interpolate",["linear"],["zoom"],11,1.2,16,2.6],"line-dasharray":[.4,2],"line-opacity":.7}},
   {id:"seed-hit",type:"line",source:"seeds",filter:["in",["get","t"],["literal",["route","hop"]]],paint:{"line-color":"#000","line-width":16,"line-opacity":0}},
   {id:"uz-fill",type:"fill",source:"uz",paint:{"fill-color":"#5c7f3a","fill-opacity":.10}},{id:"uz-line",type:"line",source:"uz",paint:{"line-color":"#5c7f3a","line-width":2,"line-dasharray":[2,1.5],"line-opacity":.8}},
   {id:"trapz-fill",type:"fill",source:"trapz",filter:["in",["get","t"],["literal",["reach","plume","area"]]],paint:{"fill-color":["get","col"],"fill-opacity":["match",["get","t"],"plume",.16,"area",.3,.12]}},
   {id:"trapz-edge",type:"line",source:"trapz",filter:["in",["get","t"],["literal",["reach","plume"]]],paint:{"line-color":["get","col"],"line-width":1.6,"line-dasharray":[2,2],"line-opacity":.7}},
   {id:"trapz-lane",type:"line",source:"trapz",filter:["==",["get","t"],"lane"],layout:{"line-cap":"round"},paint:{"line-color":"#8d5524","line-width":5,"line-opacity":.45}},
   {id:"trapz-path",type:"line",source:"trapz",filter:["==",["get","t"],"path"],layout:{"line-cap":"round"},paint:{"line-color":["get","col"],"line-width":2.4,"line-dasharray":[2,1.4],"line-opacity":.85}},
   {id:"trapz-head",type:"fill",source:"trapz",filter:["==",["get","t"],"head"],paint:{"fill-color":["get","col"],"fill-opacity":.9}},
   {id:"surv-line",type:"line",source:"surv",paint:{"line-color":"#1864ab","line-width":2.2,"line-dasharray":[1,1],"line-opacity":.9}},
   {id:"route-line",type:"line",source:"route",layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#2b8a3e","line-width":["interpolate",["linear"],["zoom"],12,2,17,5],"line-dasharray":[2,1.2],"line-opacity":.85}},
   {id:"trk-line",type:"line",source:"trk",layout:{"line-cap":"round"},paint:{"line-color":"#f76707","line-width":3,"line-dasharray":[1.5,1.5],"line-opacity":.85}},
   {id:"mig-line",type:"line",source:"mig",layout:{"line-cap":"round"},paint:{"line-color":"#7b3fe4","line-width":["interpolate",["linear"],["zoom"],11,2,16,4],"line-dasharray":[.1,1.8],"line-opacity":.85}},
   {id:"mig-hit",type:"line",source:"mig",paint:{"line-color":"#7b3fe4","line-width":18,"line-opacity":0}},
   {id:"mig-arrow",type:"symbol",source:"mig",layout:{"symbol-placement":"line","symbol-spacing":140,"icon-image":"migarrow","icon-size":.8,"icon-allow-overlap":true,"icon-rotation-alignment":"map"}},
   {id:"road-names",type:"symbol",source:"ofm","source-layer":"transportation_name",minzoom:14,layout:{"symbol-placement":"line","text-field":["get","name"],"text-font":["Noto Sans Regular"],"text-size":11},paint:{"text-color":"#6a5a48","text-halo-color":"#fffdf7","text-halo-width":1.4}},
   {id:"water-names",type:"symbol",source:"ofm","source-layer":"water_name",layout:{"text-field":["get","name"],"text-font":["Noto Sans Italic"],"text-size":11},paint:{"text-color":"#3a7a9a","text-halo-color":"#fff","text-halo-width":1}},
   {id:"burn-names",type:"symbol",source:"burnpts",minzoom:12,layout:{"text-field":["get","n"],"text-font":["Noto Sans Italic"],"text-size":11,"text-optional":true},paint:{"text-color":"#7a2e12","text-halo-color":"#fff8f0","text-halo-width":1.4}},
   {id:"spot-names",type:"symbol",source:"spots",layout:{"text-field":["get","n"],"text-font":["Noto Sans Bold"],"text-size":12,"text-offset":[0,1.2],"text-anchor":"top","text-optional":true},paint:{"text-color":"#1f3a2b","text-halo-color":"#fffdf7","text-halo-width":1.6}}]}}

/* ---------- habitat textures: a small repeating pattern per habitat so zones read apart at a glance */
const LHAB={"lu-res":"res","lu-urban":"urban","lu-campus":"campus","lu-park":"park","lc-farm":"farm","lu-cem":"cemetery","lc-park":"park","lc-garden":"garden","lc-golf":"golf","lc-nursery":"nursery","lc-grass":"grassA","lc-sand":"sand","lc-rock":"rock","lc-scrub":"css","lc-wet":"wet","lc-wood":"oak","water":"water"};
function addPat(L){const out=[];for(const l of L){out.push(l);const k=LHAB[l.id];
  if(k){const pl={id:"pt-"+l.id,type:"fill",source:l.source,"source-layer":l["source-layer"],minzoom:13,paint:{"fill-pattern":"pat-"+k,"fill-opacity":["interpolate",["linear"],["zoom"],13,0,14.5,.9]}};if(l.filter)pl.filter=l.filter;out.push(pl)}
  else if(l.id==="refined")out.push({id:"pt-refined",type:"fill",source:"refined",minzoom:13,paint:{"fill-pattern":["concat","pat-",["get","k"]],"fill-opacity":["interpolate",["linear"],["zoom"],13,0,14.5,.9]}})}
  return out}
function shadeHex(h,f){const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const m=x=>Math.max(0,Math.min(255,Math.round(f<0?x*(1+f):x+(255-x)*f)));return `rgb(${m(r)},${m(g)},${m(b)})`}
function makePat(k){const S2=2,W=40;const c=document.createElement("canvas");c.width=c.height=W*S2;const g=c.getContext("2d");g.scale(S2,S2);
  const col=(HAB[k]||HAB.res)[1];const dk=shadeHex(col,-.32),dk2=shadeHex(col,-.5),lt=shadeHex(col,.45);g.lineCap="round";
  const dot=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,7);g.fill()};const line=(a,b,c2,d,w,f)=>{g.strokeStyle=f;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(c2,d);g.stroke()};
  const tuft=(x,y,h,f)=>{for(const t of [-.5,0,.5])line(x,y,x+t*h*.6,y-h,1.1,f)};
  const R=[[6,8],[26,5],[16,20],[34,24],[8,32],[24,35]];
  switch(k){
   case "css":for(const [x,y] of R){dot(x,y,3.2,dk);dot(x-1,y-1,1.4,lt)}break;
   case "chap":for(const [x,y] of R.concat([[15,9],[33,13],[2,20],[16,30]])){dot(x,y,3.4,dk2)}break;
   case "oak":for(const [x,y] of [[10,10],[30,18],[14,31]]){dot(x+1.5,y+1.5,6,dk2);dot(x,y,6,dk);dot(x-2,y-2,2.4,lt)}break;
   case "rip":for(const [x,y] of [[10,10],[30,22]]){dot(x,y,5.5,dk);dot(x-2,y-2,2,lt)}g.strokeStyle="#4f8fb0";g.lineWidth=1.3;g.beginPath();g.moveTo(0,34);g.bezierCurveTo(10,30,20,38,40,33);g.stroke();break;
   case "grassN":for(const [x,y] of R)tuft(x,y+3,6,dk);break;
   case "grassA":for(const [x,y] of R){line(x-3,y,x+3,y-3,1.3,dk);line(x,y+3,x+4,y+1,1,dk)}break;
   case "wet":for(const [x,y] of R){line(x,y+4,x,y-4,1.2,dk2);line(x+2,y+4,x+3,y-2,1.1,dk)}break;
   case "water":g.strokeStyle=lt;g.lineWidth=1.3;for(const y of [10,28]){g.beginPath();g.moveTo(4,y);g.quadraticCurveTo(10,y-4,16,y);g.quadraticCurveTo(22,y+4,28,y);g.stroke()}break;
   case "sand":for(let i=0;i<22;i++)dot((i*17)%40,(i*29)%40,.9,dk);break;
   case "rock":for(const [x,y] of [[8,12],[28,8],[20,30]]){g.fillStyle=dk;g.beginPath();g.moveTo(x-5,y+4);g.lineTo(x,y-4);g.lineTo(x+5,y+4);g.fill()}break;
   case "farm":for(const y of [6,16,26,36])line(0,y,40,y,1.4,dk);break;
   case "nursery":for(let x=5;x<40;x+=10)for(let y=5;y<40;y+=10)dot(x,y,2,dk);break;
   case "garden":for(const [x,y] of [[8,8],[28,14],[14,28],[34,34]]){for(let a=0;a<5;a++)dot(x+Math.cos(a*1.26)*2.4,y+Math.sin(a*1.26)*2.4,1.6,a%2?"#e8a0b8":"#f2c94c");dot(x,y,1.2,"#fff")}break;
   case "golf":g.fillStyle=lt;g.fillRect(0,0,40,10);g.fillRect(0,20,40,10);break;
   case "park":for(const [x,y] of [[10,10],[30,30]]){dot(x,y,1.6,dk)}line(0,20,40,20,.8,lt);break;
   case "cemetery":for(const [x,y] of [[8,10],[24,10],[16,26],[32,26]]){g.fillStyle=lt;g.fillRect(x-2,y-3,4,6);g.strokeStyle=dk;g.lineWidth=.6;g.strokeRect(x-2,y-3,4,6)}break;
   case "campus":g.strokeStyle=dk;g.lineWidth=.7;for(let y=0;y<40;y+=10){g.beginPath();g.moveTo(0,y);g.lineTo(40,y);g.stroke();for(let x=(y/10%2)*10;x<40;x+=20){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+10);g.stroke()}}break;
   case "res":for(const [x,y] of [[10,12],[30,30]]){g.fillStyle=dk;g.fillRect(x-4,y-1,8,6);g.beginPath();g.moveTo(x-5,y-1);g.lineTo(x,y-5);g.lineTo(x+5,y-1);g.fill()}break;
   case "urban":for(let i=-40;i<40;i+=10)line(i,40,i+40,0,1,dk);break;
   case "channel":for(const y of [8,20,32])line(0,y,40,y,1.6,dk);break;
   default:dot(20,20,1.5,dk)}
  return g.getImageData(0,0,W*S2,W*S2)}
const PURL={};function patURL(k){if(PURL[k])return PURL[k];try{const d=makePat(k);const c=document.createElement('canvas');c.width=d.width;c.height=d.height;c.getContext('2d').putImageData(d,0,0);PURL[k]=c.toDataURL()}catch(e){PURL[k]=''}return PURL[k]}
/* ---------- tap empty ground: which habitat is this? */
const HDESC={css:"Soft gray-green shrubs like California sagebrush, black sage and buckwheat on sunny slopes.",chap:"Dense, stiff evergreen shrubs like chamise, ceanothus and scrub oak.",oak:"Coast live oak and walnut woods with shade and leaf litter.",rip:"Willows, sycamores and cottonwoods along creeks and the river.",grassN:"Grassland with native bunchgrasses and wildflowers logged nearby.",grassA:"Open grassland, mostly non-native annual grasses, mustard and filaree.",wet:"Cattails, rushes and sedges in wet ground.",water:"Lakes, ponds and the river.",sand:"Sandy washes and bare ground.",rock:"Exposed rock and outcrops.",farm:"Fields, orchards and farmland.",nursery:"Plant nursery: rows of potted and planted stock.",garden:"Gardens and allotments, mostly planted flowers and vegetables.",golf:"Golf course turf, with scattered planted trees.",park:"Mowed lawns and sports fields.",cemetery:"Cemetery lawns and planted trees.",campus:"School and campus grounds with planted landscaping.",res:"Neighborhood houses and yards.",urban:"Streets, parking lots, shops and industry.",channel:"Concrete flood channel."};
let habPop=null;
let habPopT=0;
function tapHab(e){// a tap while the habitat popup is open just closes it
  if((habPop&&habPop.isOpen())||Date.now()-habPopT<400){if(habPop)habPop.remove();habPopT=0;return}
  const fs=map.queryRenderedFeatures(e.point);let k=null;
  for(const f of fs){const id=f.layer.id;if(id==="refined"&&f.properties.k){k=f.properties.k;break}if(LHAB[id]){k=LHAB[id];if(id==="lc-scrub"||id==="lc-wood"||id==="lc-grass"){const la=e.lngLat.lat,lo=e.lngLat.lng;k=ECO.refine(id==="lc-scrub"?"scrub":id==="lc-wood"?"wood":"grass",la,lo,waterDist(la,lo),drainDist(la,lo)).k}break}}
  if(!k){const h=habAt(e.lngLat.lat,e.lngLat.lng);k=h||"res"}
  const N=ECO.nc(e.lngLat.lat,e.lngLat.lng);const b=ECO.burnAt(e.lngLat.lat,e.lngLat.lng,tnow());
  const html=`<div class="hpop"><b><span class="d" style="background:${HAB[k][1]}"></span>${esc(HAB[k][0])}</b><p>${esc(HDESC[k]||"")}</p>${N.cat!=="unknown"?`<p class="fine">Plants logged here: ${esc(ECO.NCL[N.cat])}</p>`:""}${b?`<p class="fine">🔥 ${esc(ECO.burnTxt(b))}</p>`:""}${(()=>{const tp=tPtAt(e.lngLat.lat,e.lngLat.lng);return tp?`<p class="fine">⛰️ ${esc(terrTxt(tp.t))}</p>`:""})()}<button class="ft" id="popLog" style="margin-top:6px">📌 Log a find here</button></div>`;
  if(habPop)habPop.remove();habPop=new maplibregl.Popup({closeButton:false,maxWidth:"240px",offset:6}).setLngLat(e.lngLat).setHTML(html).addTo(map);habPop.on("close",()=>{habPopT=Date.now()});const pb=document.getElementById("popLog");if(pb)pb.onclick=()=>{habPop.remove();openLogSheet(e.lngLat.lat,e.lngLat.lng)}}
/* ---------- taxonomy helpers: order names come from the Field Journal when the map runs inside it */
const ORD=(()=>{try{const P=window.parent&&window.parent.__FJ;if(P&&P.D&&P.D.sp){const o={};for(const [id,v] of Object.entries(P.D.sp))if(v.o)o[id]=v.o;return o}}catch(e){}return {}})();
const sGen=id=>(sS(id)||"").split(" ")[0],sFam=id=>SP[id]?SP[id][4]||"":"",sOrd=id=>ORD[id]||"";
/* ---------- track filter: only show chosen species, genera, families, orders or groups */
const trackOn=()=>(S.f.track||[]).length>0;
function trackOK(id){const T=S.f.track||[];if(!T.length)return true;for(const t of T){if(t.t==="sp"&&+t.v===+id)return true;if(t.t==="genus"&&sGen(id)===t.v)return true;if(t.t==="family"&&sFam(id)===t.v)return true;if(t.t==="order"&&sOrd(id)===t.v)return true;if(t.t==="group"&&sG(id)===t.v)return true}return false}
const TLAB={sp:"Species",genus:"Genus",family:"Family",order:"Order",group:"Group"};
function taxSearch(q,kinds,max){q=(q||"").trim().toLowerCase();const out=[];if(!q)return out;const seen=new Set();const add=(t,v,label,n,thumb)=>{const k=t+":"+v;if(seen.has(k))return;seen.add(k);out.push({t,v,label,n,thumb})};
  const cnt={genus:{},family:{},order:{}};const ok=id=>!kinds||kinds[sK(id)==="a"?"a":sK(id)];
  for(const id of Object.keys(SP)){if(!ok(id))continue;const g=sGen(id),f=sFam(id),o=sOrd(id);if(g)cnt.genus[g]=(cnt.genus[g]||0)+1;if(f)cnt.family[f]=(cnt.family[f]||0)+1;if(o)cnt.order[o]=(cnt.order[o]||0)+1}
  for(const [k,v] of Object.entries(GROUPS))if(v[0].toLowerCase().includes(q))add("group",k,v[1]+" "+v[0],0);
  for(const t of ["order","family","genus"])for(const [v,n] of Object.entries(cnt[t]))if(v.toLowerCase().startsWith(q))add(t,v,v,n);
  const sp=[];for(const id of Object.keys(SP)){if(!ok(id))continue;const a=(SP[id][0]||"").toLowerCase(),b=(SP[id][1]||"").toLowerCase();const i=Math.min(...[a.indexOf(q),b.indexOf(q)].map(x=>x<0?99:x));if(i<99)sp.push([id,i,(a.split(" ").some(w=>w.startsWith(q))||b.startsWith(q))?0:1])}
  sp.sort((x,y)=>x[2]-y[2]||x[1]-y[1]||sN(x[0]).localeCompare(sN(y[0])));for(const [id] of sp.slice(0,max||30))add("sp",id,sN(id),0,id);return out.slice(0,(max||30)+8)}
function renderTrack(){const el=$("#fTrack");if(!el)return;const T=S.f.track||[];
  el.innerHTML=`<div class="trkh">Track species or groups</div><div class="trkin"><input id="trkQ" type="search" placeholder="Name, genus, family or order" autocomplete="off"></div><div id="trkRes" class="trkres"></div>
   <div class="ftabs wrap">${T.map((t,i)=>`<button class="ft on" data-i="${i}">${esc(TLAB[t.t])}: ${esc(t.label)} ✕</button>`).join("")}${T.length>1?`<button class="ft" id="trkClr">Clear all</button>`:""}</div>`;
  const q=$("#trkQ"),res=$("#trkRes");q.oninput=()=>{const r=taxSearch(q.value,null,14);res.innerHTML=r.map((x,i)=>`<button class="trow2" data-i="${i}">${x.thumb?`<span class="th" style="${thumbCss(x.thumb)}"></span>`:`<span class="tt">${esc(TLAB[x.t])}</span>`}<b>${esc(x.label)}</b><small>${x.t==="sp"?esc(sS(x.v)):x.n?x.n+" species":""}</small></button>`).join("");
    res.querySelectorAll(".trow2").forEach(b=>b.onclick=()=>{const x=r[+b.dataset.i];S.f.track=(S.f.track||[]).concat([{t:x.t,v:x.v,label:x.label}]);saveF();renderTrack();recalc(true);trackBar()})};
  el.querySelectorAll(".ft[data-i]").forEach(b=>b.onclick=()=>{S.f.track.splice(+b.dataset.i,1);saveF();renderTrack();recalc(true);trackBar()});const c=$("#trkClr");if(c)c.onclick=()=>{S.f.track=[];saveF();renderTrack();recalc(true);trackBar()};trackBar()}
/* hunt targets: today's Daily Hunt for the spot you're nearest, plus species that count toward open challenges */
let TGT={hunt:new Set(),chal:new Map(),area:null,spot:null,t:0};
function loadTargets(la,lo){try{const P=window.parent&&window.parent!==window&&window.parent.__FJ;if(!P||!P.mapTargets)return;const r=P.mapTargets(la,lo);TGT={hunt:new Set(r.hunt||[]),chal:new Map(Object.entries(r.chal||{}).map(([k,v])=>[+k,v])),area:r.area,spot:r.spot,t:tnow()}}catch(e){}}
const isTgt=id=>TGT.hunt.has(id)||TGT.chal.has(id);
function huntBar(){const el=$("#huntBar");if(!el)return;if(S.mode!=="hunt"){el.classList.add("hidden");return}const inR=S.bub.filter(b=>b.id&&isTgt(b.id));const h=inR.filter(b=>TGT.hunt.has(b.id)).length;
  el.innerHTML=TGT.area?`🎯 ${h}/${TGT.hunt.size} hunt targets${TGT.chal.size?` · 🏆 ${inR.length-h}`:""}`:"🎯 Open the map from the journal for targets";el.classList.remove("hidden")}
function trackBar(){const el=$("#trackBar");if(!el)return;const T=S.f.track||[];if(!T.length||S.custom){el.classList.add("hidden");return}
  el.innerHTML=`🔎 Tracking ${esc(T.length===1?T[0].label:T.length+" picks")} <button id="trkX">✕</button>`;el.classList.remove("hidden");$("#trkX").onclick=e=>{e.stopPropagation();S.f.track=[];saveF();renderTrack();recalc(true)};el.onclick=()=>openPanel()}
/* ---------- My finds: your own pins */
const AREAK=(F.areas||[]).map(a=>[a.k,a.spots.map(s=>[s[2],s[3]])]);
function areaFor(la,lo){let best=null,bd=2600;for(const [k,pts] of AREAK)for(const [a,b] of pts){const d=dist(la,lo,a,b);if(d<bd){bd=d;best=k}}return best}
function placeMine(){const out=[];const taken=[];for(const e of LOG){if(!e.custom||e.miss||!SP[e.id]||e.trap)continue;const p=freeSpot(taken,e.la,e.lo,h32(e.id+""+e.t));out.push({key:"M"+e.id+"_"+e.t,id:e.id,r:null,la:p[0],lo:p[1],col:"blue",mine:e,pin:1,d:S.la!=null?dist(S.la,S.lo,e.la,e.lo):0})}
  S.bub=out;S.plants=[];drawMarkers();renderList()}
let LSK={a:1,p:1,f:1};
function openLogSheet(la,lo){drBegin("log",la,lo);const card=$("#card");const near=S.lastCalc&&dist(la,lo,S.lastCalc.at[0],S.lastCalc.at[1])<=S.lastCalc.C.R*1.2?S.lastCalc:null;
  if(pinM)pinM.remove();const pe=document.createElement("div");pe.className="newpin";pinM=new maplibregl.Marker({element:pe,anchor:"bottom"}).setLngLat([lo,la]).addTo(map);
  card.innerHTML=`<button class="x cx" id="cX">✕</button><h3 style="margin:0 0 2px">Log a find here</h3><p class="fine">${esc((HAB[habAt(la,lo)]||HAB.res)[0])} · ${la.toFixed(5)}, ${lo.toFixed(5)}</p>
   <div class="trkin"><input id="lgQ" type="search" placeholder="Search your species list" autocomplete="off"></div><div class="ftabs" id="lgK"></div>
   <div id="lgRes" class="lgres"></div>`;
  card.classList.remove("hidden");$("#cX").onclick=()=>{closeCard();if(pinM){pinM.remove();pinM=null}};
  const kch=()=>{$("#lgK").innerHTML=[["a","Bugs"],["p","Plants"],["f","Fungi"]].map(([k,l])=>`<button class="ft${LSK[k]?" on":""}" data-k="${k}">${l}</button>`).join("");$("#lgK").querySelectorAll(".ft").forEach(b=>b.onclick=()=>{LSK[b.dataset.k]=LSK[b.dataset.k]?0:1;kch();run()})};
  const run=()=>{const q=$("#lgQ").value;let ids;if(q.trim())ids=taxSearch(q,LSK,40).filter(x=>x.t==="sp").map(x=>+x.v);
      else ids=near?near.res.filter(r=>LSK[sK(r.id)==="a"?"a":sK(r.id)]).slice(0,25).map(r=>r.id):[];
    $("#lgRes").innerHTML=(q.trim()?"":near?`<p class="fine" style="margin:6px 0">Most likely right here, or search above:</p>`:`<p class="fine">Type a name to search your species list.</p>`)+ids.map(id=>{const r=near&&near.by.get(id);return `<button class="trow2" data-id="${id}"><span class="th" style="${thumbCss(id)||""}">${thumbCss(id)?"":gEm(id)}</span><b>${esc(sN(id))}</b><small>${esc(sS(id))}${r?" · "+Math.round(r.p*100)+"%":""}</small></button>`}).join("");
    $("#lgRes").querySelectorAll(".trow2").forEach(b=>b.onclick=()=>confirmLog(+b.dataset.id,la,lo,near))};
  $("#lgQ").oninput=run;kch();run();setTimeout(()=>{try{$("#lgQ").focus()}catch(e){}},50)}
let pinM=null;
function confirmLog(id,la,lo,near){const lgq=($("#lgQ")||{}).value||"";drBegin("log",la,lo,{id});const card=$("#card");const r=near&&near.by.get(id);const ak=areaFor(la,lo);const inJ=(()=>{try{const P=window.parent&&window.parent.__FJ;return !!(P&&P.D&&P.D.sp[id])}catch(e){return false}})()||!(SP[id][7]&16);
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch" data-id="${id}"><div class="ph" style="${thumbCss(id)||""}">${thumbCss(id)?"":gEm(id)}</div><div class="nm"><h3>${esc(sN(id))}</h3><i>${esc(sS(id))}</i><div>${r?`<span class="pill blue">Map odds here: ${Math.round(r.p*100)}%</span>`:""}</div></div></div>
   <label class="trow"><input type="checkbox" id="lgJ" ${inJ?"checked":"disabled"}> Also check it off in my species list${ak?` (${esc((F.areas.find(a=>a.k===ak)||{}).name||"")})`:" (as found, outside your areas)"}</label>
   ${sK(id)==="p"||sK(id)==="f"&&sG(id)!=="slime"?`<label class="trow"><input type="checkbox" id="lgPatch"> A patch or population here, several ${sK(id)==="f"?"of them":"plants"}, not just one (adds a 3D ${sK(id)==="f"?"fungus":"plant"} marker)</label>`:""}
   ${obF(id,"lgN",`<label class="rrow" style="margin:6px 0">Note <input id="lgN" type="text" maxlength="140" placeholder="optional: doorway web, under a log..."></label>`)}
   <div class="cact"><button class="btn" id="lgSave">📌 Save find</button><button class="btn ghost" id="lgBack">Back</button></div>`;
  if(window.NGN)NGN.wire(card,id);$("#cX").onclick=()=>{closeCard();if(pinM){pinM.remove();pinM=null}};$("#lgBack").onclick=()=>{openLogSheet(la,lo);if(lgq){$("#lgQ").value=lgq;$("#lgQ").dispatchEvent(new Event("input",{bubbles:true}))}};
  $("#lgSave").onclick=()=>{const e={id,la:+la.toFixed(6),lo:+lo.toFixed(6),t:drTime(),st:"custom",p:r?Math.round(r.p*100)/100:null,miss:0,custom:1};if($("#lgPatch")&&$("#lgPatch").checked)e.patch=1;const n=$("#lgN").value.trim();if(n)e.note=n;const ob=window.NGN&&NGN.read(card);if(ob){e.ob=ob;if(ob.ls&&NGN.lsStage){const st=NGN.lsStage(ob.ls,e.stage);if(st)e.stage=st}}LOG.push(e);LS.set("fm_log",LOG);
    if($("#lgJ").checked)queueJ({id,area:ak||"all",t:e.t});
    if(pinM){pinM.remove();pinM=null}closeCard();toast("Saved: "+sN(id));habDirty=true;recalc(true);renderAcc();if(e.patch)setTimeout(()=>patchInfo(e),700)}}
function openMine(b){const e=b.mine;const card=$("#card");const id=b.id;
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch" data-id="${id}"><div class="ph" style="${thumbCss(id)||""}">${thumbCss(id)?"":gEm(id)}</div><div class="nm"><h3>${esc(sN(id))}</h3><i>${esc(sS(id))}</i><div><span class="pill blue">📌 Your find · ${new Date(e.t).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}</span></div></div></div>
   ${e.ph?`<div class="camph sm" id="mPh"></div>`:""}${(e.xph||[]).length?`<div class="mxph">${e.xph.map((p,i)=>`<button class="mxp" data-i="${i}" aria-label="Photo"></button>`).join("")}</div>`:""}${e.note?`<p>${esc(e.note)}</p>`:""}${window.NGN?NGN.chips(e.ob,e.note,id):""}<p class="fine">${esc((HAB[habAt(e.la,e.lo)]||HAB.res)[0])}${e.p!=null?` · the map gave it ${Math.round(e.p*100)}% here`:""}</p>
   <div class="cact">${sK(id)==="p"||sK(id)==="f"?`<button class="btn ghost" id="mPatch">${e.patch?"Just one, no marker":"A patch: add marker"}</button>`:""}<button class="btn ghost" id="mEd">✏️ Edit note & photos</button><button class="btn ghost" id="mDel">Delete pin</button></div>`;$("#mEd").onclick=()=>mineEdit(b);xphFill(card,e,id);if($("#mPatch"))$("#mPatch").onclick=()=>{if(e.patch)delete e.patch;else e.patch=1;LS.set("fm_log",LOG);closeCard();toast(e.patch?"Marked as a patch":"Marker removed");recalc(true)};
  card.classList.remove("hidden");if(e.ph)photoURL(new URL(e.ph,location.href).href).then(u=>{const el=$("#mPh");if(u&&el){el.style.backgroundImage=`url('${u}')`;el.onclick=()=>viewPhoto(u,sN(id)+" · "+new Date(e.t).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}))}else if(el)el.remove()});$("#cX").onclick=closeCard;$("#mDel").onclick=()=>{const i=LOG.indexOf(e);if(i>=0)LOG.splice(i,1);LS.set("fm_log",LOG);closeCard();toast("Pin deleted");recalc(true);renderAcc()}}
/* edit a find's note and add more photos from the camera or camera roll (Dec 29). Added photos are kept in the journal's
   photo store (Cache "fj-photos", served at ../_blob/<id>), so they also show on Journal › Field notes; ids go in e.xph. */
const XPH="fj-photos";const xphKey=pid=>new URL("../_blob/"+pid,location.href).href;
async function xphURL(pid){try{const c=await caches.open(XPH);const r=await c.match(new Request(xphKey(pid)));if(r)return URL.createObjectURL(await r.blob())}catch(e){}return null}
async function xphPut(blob){const pid="m"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);const c=await caches.open(XPH);await c.put(new Request(xphKey(pid)),new Response(blob,{headers:{"Content-Type":"image/jpeg"}}));return pid}
function xphFill(root,e,id){root.querySelectorAll(".mxp").forEach(el=>{const pid=(e.xph||[])[+el.dataset.i];xphURL(pid).then(u=>{if(!u){el.remove();return}el.style.backgroundImage=`url('${u}')`;el.onclick=()=>viewPhoto(u,sN(id))})})}
function mineEdit(b){const e=b.mine;const id=b.id;const card=$("#card");const ph=(e.xph||[]).slice();
  card.innerHTML=`<button class="x cx" id="cX">✕</button><h3 style="margin:2px 0 6px">Edit · ${esc(sN(id))}</h3>${obF(id,"meN",`<textarea id="meN" rows="3" placeholder="Note"></textarea>`)}
   <div class="oblab" style="margin-top:10px">📷 Photos <small>optional</small></div><div class="mxph ed" id="meP"></div>
   <label class="btn ghost" style="display:inline-block;margin-top:6px">+ Add photos<input type="file" id="meF" accept="image/*" multiple hidden></label><div class="fine">Take one or pick from your camera roll.</div><p class="fine" id="meM"></p>
   <div class="cact"><button class="btn" id="meS">Save</button><button class="btn ghost" id="meC">Cancel</button></div>`;
  card.classList.remove("hidden");card.scrollTop=0;const ta=$("#meN");if(ta)ta.value=e.note||"";if(window.NGN){NGN.wire(card,id);const ob0=Object.assign({},e.ob||{});if(!ob0.ls&&NGN.lsFromCam){const l=NGN.lsFromCam(e.stage);if(l&&l!=="adult")ob0.ls=l}if(NGN.prefill&&Object.keys(ob0).length)NGN.prefill(card,ob0)}
  const draw=()=>{const P=$("#meP");P.innerHTML=(e.ph?`<span class="mxp fix" id="meCam"></span>`:"")+ph.map((p,i)=>`<span class="mxp" data-i="${i}"><button data-x="${i}" aria-label="Remove photo">✕</button></span>`).join("");
    if(e.ph)photoURL(new URL(e.ph,location.href).href).then(u=>{const el=$("#meCam");if(el){if(u)el.style.backgroundImage=`url('${u}')`;else el.remove()}});
    P.querySelectorAll(".mxp[data-i]").forEach(el=>xphURL(ph[+el.dataset.i]).then(u=>{if(u)el.style.backgroundImage=`url('${u}')`}));P.querySelectorAll("[data-x]").forEach(x=>x.onclick=()=>{ph.splice(+x.dataset.x,1);draw()})};draw();
  $("#meF").onchange=async ev=>{const fs=[...ev.target.files];ev.target.value="";for(const f of fs){$("#meM").textContent="Adding photo…";try{const r=await shrink(f);ph.push(await xphPut(r.blob));draw();$("#meM").textContent=""}catch(err){$("#meM").textContent="That photo couldn't be added."}}};
  $("#cX").onclick=closeCard;$("#meC").onclick=()=>openMine(b);
  $("#meS").onclick=()=>{const n=(ta&&ta.value||"").trim();if(n)e.note=n;else delete e.note;let ob=null;try{ob=window.NGN&&NGN.read(card)}catch(_){}if(ob)e.ob=ob;else delete e.ob;if(ob&&ob.ls&&NGN.lsStage){const st=NGN.lsStage(ob.ls,e.stage);if(st)e.stage=st}if(ph.length)e.xph=ph;else delete e.xph;e.u=Date.now();LS.set("fm_log",LOG);habDirty=true;try{recalc(true)}catch(_){}toast("Find updated");openMine(b)}}
/* open the Field Journal's species card on top of the map (the map runs inside the journal) */
function hasInfo(){try{return !!(window.parent&&window.parent!==window&&window.parent.fjCard)}catch(e){return false}}
function inJ(id){try{const P=window.parent&&window.parent.__FJ;return !!(P&&P.D&&P.D.sp[id])}catch(e){return false}}
function openInfo(id){if(hasInfo()&&inJ(id)){const cp=DR&&DR.P&&document.querySelector("#card .camph");const m=cp&&/url\(["']?(.*?)["']?\)/.exec(cp.style.backgroundImage||"");window.parent.fjCard(+id,m?{photo:m[1]}:null);return}window.open("https://www.inaturalist.org/taxa/"+id,"_blank","noopener")}
/* camera roll: phones only allow saving through the share sheet ("Save Image") */
function canRoll(){try{return !!(navigator.canShare&&navigator.canShare({files:[new File([new Blob(["x"],{type:"image/jpeg"})],"t.jpg",{type:"image/jpeg"})]}))}catch(e){return false}}
function toRoll(blob,id,t){try{const f=new File([blob],(sS(id)||"find").replace(/[^A-Za-z]+/g,"_")+"_"+new Date(t).toISOString().slice(0,16).replace(/[:T]/g,"-")+".jpg",{type:"image/jpeg"});navigator.share({files:[f],title:sN(id)}).catch(()=>{})}catch(e){}}
/* full-screen photo viewer (pinch to zoom) */
function viewPhoto(src,cap){const ov=document.createElement("div");ov.className="phview";ov.innerHTML=`<img alt="" src="${esc(src)}"><div class="pvcap">${esc(cap||"")}</div><button class="pvx" aria-label="Close">✕</button>`;document.body.appendChild(ov);
  const close=()=>{ov.remove();document.removeEventListener("keydown",k)};const k=e=>{if(e.key==="Escape")close()};document.addEventListener("keydown",k);ov.querySelector(".pvx").onclick=close;ov.onclick=e=>{if(e.target===ov)close()}}
/* finds go to the Field Journal (check-offs, XP, goals and challenges); queued so they also work when the map is opened on its own */
function queueJ(x){try{const q=JSON.parse(localStorage.getItem("fj-map-queue")||"[]");q.push(x);localStorage.setItem("fj-map-queue",JSON.stringify(q.slice(-500)))}catch(e){}try{const P=window.parent;if(P&&P!==window&&P.fjDrainMap)P.fjDrainMap()}catch(e){}}
let map=null,mapReady=false,mapT0=0;
/* app mode (modes.js in the app around the map): how often the map redraws, recenters and recalculates. Opened on its own, it runs at the Discovery pace. */
const MP0={ease:1,easeMs:600,move:25,calc:45e3,hab:10e3,tick:60e3,live:180e3,wx:900e3,head:0,dpr:0};
function MP(){try{const P=window.parent;if(P!==window&&P.NGM&&P.NGM.p)return P.NGM.p}catch(e){}return MP0}
function mpApply(){if(!map||!map.setPixelRatio)return;const d=window.devicePixelRatio||1,w=MP().dpr?Math.min(d,MP().dpr):d;if(Math.abs(map.getPixelRatio()-w)>.01)map.setPixelRatio(w)}
function initMap(la,lo){
  map=new maplibregl.Map({container:"map",style:style(),center:[lo,la],zoom:16,pitch:S.pitch?50:0,bearing:0,maxPitch:65,attributionControl:false,
    maxBounds:[[HB[1]-.05,HB[0]-.04],[HB[3]+.05,HB[2]+.04]],minZoom:11,fadeDuration:0});
  map.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:"© OpenStreetMap contributors · OpenFreeMap · iNaturalist · Open-Meteo"}),"top-right");
  map.on("load",()=>{setTimeout(()=>{try{if(RT)drawRoute(false)}catch(e){}},800);const at=document.querySelector(".maplibregl-ctrl-attrib");if(at)at.classList.remove("maplibregl-compact-show");const ring=HULL.map(p=>[p[1],p[0]]);ring.push(ring[0]);
    map.getSource("region").setData({type:"FeatureCollection",features:[{type:"Feature",properties:{k:"mask"},geometry:{type:"Polygon",coordinates:[[[-119.5,33.5],[-117.5,33.5],[-117.5,35],[-119.5,35],[-119.5,33.5]],ring.slice().reverse()]}},{type:"Feature",properties:{k:"edge"},geometry:{type:"LineString",coordinates:ring}}]});
    map.getSource("spots").setData({type:"FeatureCollection",features:F.areas.flatMap(a=>a.spots.map(s=>({type:"Feature",properties:{n:s[1]},geometry:{type:"Point",coordinates:[s[3],s[2]]}})))});
    loadEcoLayers();try{commLayers()}catch(e){}mapReady=true;mapT0=tnow();mpApply();setTimeout(()=>{try{if(window.SPST&&!S.offline)window.SPST.ensure(Object.keys(SP))}catch(e){}},90000);try{terrPaint()}catch(e){}{const t=LS.get("fm_trk",null);if(t)setTimeout(()=>trackSet(t),500)}habDirty=true;recalc(true)});
  map.on("sourcedata",e=>{if(e.sourceId==="ofm"&&e.isSourceLoaded){habDirty=true;clearTimeout(habT);habT=setTimeout(()=>{if(S.la!=null)recalc()},700)}});
  map.on("styleimagemissing",e=>{const id=e.id||"";if(id==="seedarrow"&&!map.hasImage(id)){try{const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");g.fillStyle="#1c7ed6";g.strokeStyle="#fff";g.lineWidth=3;g.beginPath();g.moveTo(26,16);g.lineTo(8,6);g.lineTo(12,16);g.lineTo(8,26);g.closePath();g.stroke();g.fill();map.addImage(id,g.getImageData(0,0,32,32),{pixelRatio:2})}catch(x){}return}if(id==="migarrow"&&!map.hasImage(id)){try{const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");g.fillStyle="#7b3fe4";g.strokeStyle="#fff";g.lineWidth=3;g.beginPath();g.moveTo(26,16);g.lineTo(8,6);g.lineTo(12,16);g.lineTo(8,26);g.closePath();g.stroke();g.fill();map.addImage(id,g.getImageData(0,0,32,32),{pixelRatio:2})}catch(x){}return}if(id.startsWith("pat-")&&!map.hasImage(id)){try{map.addImage(id,makePat(id.slice(4)),{pixelRatio:2})}catch(x){}}});
  map.on("click",e=>{const oe=e.originalEvent;if(oe&&oe.target&&oe.target.closest&&oe.target.closest(".bub,.plant,.maplibregl-marker"))return;setTimeout(()=>{if(oe.__fm)return;if(S.custom){openLogSheet(e.lngLat.lat,e.lngLat.lng);return}if(S.mode==="traps"){trapHere(e.lngLat.lat,e.lngLat.lng);return}if(S.demo){setPos(e.lngLat.lat,e.lngLat.lng,10,0);toast("Moved here")}tapHab(e)},0)});
  map.on("zoomend",()=>{if(S.bub.length)drawMarkers()});map.on("pitchend",()=>{if(S.bub.length)drawMarkers()});
  map.on("dragstart",()=>{S.follow=false;$("#btnMe").classList.remove("on")});map.on("moveend",()=>{if(S.scout&&S.lastCalc){const c=map.getCenter();if(dist(c.lat,c.lng,S.scout[0],S.scout[1])>S.lastCalc.C.R*.9){S.scout=[c.lat,c.lng];recalc(true)}}scoutBtn()});
}
const invKey=p=>p.c[0].toFixed(4)+","+p.c[1].toFixed(4);
function setInvData(){const src=map.getSource("inv");if(src)src.setData({type:"FeatureCollection",features:ECO.INV.map((p,i)=>p.off?null:{type:"Feature",properties:{i,mine:p.mine?1:0},geometry:{type:"Polygon",coordinates:[p.poly]}}).filter(Boolean)})}
const INVPICK=[1555489,53097,55411,56739,58334,53052,54605,52990,52586,57922,430581,64017,524183,78955,47687,52998,53326,53169];
function markInv(tx){const la=S.la,lo=S.lo;if(la==null)return;const r=55,poly=[];for(let a=0;a<=24;a++){const t=a/24*2*Math.PI;poly.push([+(lo+Math.cos(t)*r/(111320*Math.cos(la*Math.PI/180))).toFixed(6),+(la+Math.sin(t)*r/110574).toFixed(6)])}
  const p={c:[la,lo],r,poly,n:1,nat:0,top:[[tx,1]],mine:1,t:tnow()};const L=LS.get("fm_invmine",[]);L.push({c:p.c,r,poly,n:1,nat:0,top:p.top,t:p.t});LS.set("fm_invmine",L);ECO.addInv(p);setInvData();toast("Marked: "+ECO.invName(tx)+" patch");closeCard();habDirty=true;recalc(true)}
function fixInv(p,ok){const IFX=LS.get("fm_invfix",{});const k=invKey(p);if(p.mine&&!ok){const L=LS.get("fm_invmine",[]).filter(q=>invKey(q)!==k);LS.set("fm_invmine",L)}IFX[k]=ok?1:0;LS.set("fm_invfix",IFX);if(!ok)p.off=1;setInvData();toast(ok?"Thanks, patch confirmed":"Patch removed");closeCard();habDirty=true;recalc(true);renderAcc()}
function loadEcoLayers(){const now=tnow();const ymdMs=d=>Date.UTC(Math.floor(d/10000),Math.floor(d/100)%100-1,d%100);
  const feats=ECO.FIRES.slice().reverse().map(f=>({type:"Feature",properties:{n:f.n,y:f.y,age:Math.max(0,(now-ymdMs(f.d))/(30.44*864e5))},geometry:{type:"Polygon",coordinates:f.rings}}));
  map.getSource("burns").setData({type:"FeatureCollection",features:feats});
  map.getSource("burnpts").setData({type:"FeatureCollection",features:ECO.FIRES.filter(f=>f.ac>=20).map(f=>{const r=f.rings[0];let x=0,y=0;for(const p of r){x+=p[0];y+=p[1]}return {type:"Feature",properties:{n:f.n+" Fire "+f.y},geometry:{type:"Point",coordinates:[x/r.length,y/r.length]}}})});
  for(const p of LS.get("fm_invmine",[]))ECO.addInv(Object.assign(p,{mine:1}));const IFX=LS.get("fm_invfix",{});ECO.INV.forEach(p=>{const k=invKey(p);if(IFX[k]===0)p.off=1});setInvData();
  map.on("click","seed-zone",e=>{const f=e.features&&e.features[0];if(!f||e.originalEvent.__fm||!SEEDS)return;e.originalEvent.__fm=1;const z=SEEDS.zones[f.properties.i];if(z)openSeedZone(z)});
  map.on("click","seed-plume",e=>{const f=e.features&&e.features[0];if(!f||e.originalEvent.__fm||!SEEDS)return;e.originalEvent.__fm=1;const c=SEEDS.src[f.properties.ci];if(c)openSeedSrc(c)});
  map.on("click","seed-hit",e=>{const f=e.features&&e.features[0];if(!f||e.originalEvent.__fm||!SEEDS)return;e.originalEvent.__fm=1;const c=SEEDS.src[f.properties.ci];if(c)openSeedSrc(c)});
  map.on("click","mig-hit",e=>{const f=e.features&&e.features[0];if(!f)return;e.originalEvent.__fm=1;const m=MIGS.find(x=>x.id===f.properties.id);if(m)openMig(m)});
  map.on("click","inv-fill",e=>{const f=e.features&&e.features[0];if(!f)return;e.originalEvent.__fm=1;openInv(ECO.INV[f.properties.i])});
  map.on("click","burn-fill",e=>{if(e.originalEvent.__fm)return;const b=ECO.burnAt(e.lngLat.lat,e.lngLat.lng,tnow());if(b&&!S.demo){e.originalEvent.__fm=1;openBurn(b,e.lngLat.lat,e.lngLat.lng)}})}
/* ---------- habitat index from loaded vector tiles ---------- */
let HABX=[],WATERL=[],habDirty=true,habT=0;
const classOf=ECO.classOf,PRI=ECO.PRI;let DRAINL=[],WLINES=[],PATHL=[];
function buildHab(){MZRAW=null;HABX=[];WATERL=[];DRAINL=[];WLINES=[];PATHL=[];if(!map||!map.getSource("ofm"))return;
  for(const L of ["landcover","landuse","water"]){let fs=[];try{fs=map.querySourceFeatures("ofm",{sourceLayer:L})}catch(e){}
    for(const f of fs){const cl=classOf(L,f.properties||{});if(!cl)continue;const g=f.geometry;const polys=g.type==="Polygon"?[g.coordinates]:g.type==="MultiPolygon"?g.coordinates:[];
      for(const P of polys){const o=P[0];if(!o||o.length<4)continue;let b=[180,90,-180,-90];for(const q of o){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1]}
        HABX.push({cl,b,o,h:P.slice(1)})}}}
  let ws=[];try{ws=map.querySourceFeatures("ofm",{sourceLayer:"waterway"})}catch(e){}
  for(const f of ws){const g=f.geometry;const ls=g.type==="LineString"?[g.coordinates]:g.type==="MultiLineString"?g.coordinates:[];const cl=(f.properties||{}).class;const L=cl==="drain"||cl==="ditch"?DRAINL:WATERL;if((f.properties||{}).brunnel==="tunnel")continue;for(const l of ls)if(l.length>1)WLINES.push({c:l,n:(f.properties||{}).name||"",cl});for(const l of ls)for(let i=0;i<l.length;i++){L.push(l[i]);if(i){const a=l[i-1],b=l[i];const n=Math.floor(Math.hypot((b[0]-a[0])*92000,(b[1]-a[1])*111000)/15);for(let t=1;t<n;t++)L.push([a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n])}}}
  for(const h of HABX)if(h.cl==="water"||h.cl==="wet")for(let i=0;i<h.o.length;i+=2)WATERL.push(h.o[i]);
  let ts=[];try{ts=map.querySourceFeatures("ofm",{sourceLayer:"transportation",filter:["in",["get","class"],["literal",["path","track"]]]})}catch(e){}for(const f of ts){const g=f.geometry;const ls=g.type==="LineString"?[g.coordinates]:g.type==="MultiLineString"?g.coordinates:[];for(const l of ls)if(l.length>1)PATHL.push(l)}
  habDirty=false}
function baseAt(la,lo){let best=null,bp=-1;for(const h of HABX){if(lo<h.b[0]||lo>h.b[2]||la<h.b[1]||la>h.b[3])continue;if(PRI[h.cl]<=bp)continue;if(pip(la,lo,h.o)&&!h.h.some(r=>pip(la,lo,r))){best=h.cl;bp=PRI[h.cl]}}return best}
const HFIX=LS.get("fm_habfix",[]);
function fixAt(la,lo){let best=null,bd=40;for(const f of HFIX){const d=dist(la,lo,f.la,f.lo);if(d<bd){bd=d;best=f}}
  for(const u of COMMS){if(!u.k)continue;const d=dist(la,lo,u.la,u.lo);if(d>u.r)continue;if(best&&(best.t||0)>(u.t||0))continue;
    // an edge (ecotone): the two habitats share the circle, split along a line through its middle
    let k=u.k;if(u.k2&&d>2){const b=Math.atan2((lo-u.lo)*Math.cos(la*Math.PI/180),la-u.la);if(Math.sin(b-(u.ang||0))<0)k=u.k2}
    best={k,t:u.t,comm:u};bd=d}return best}
function habAt(la,lo){const fx=fixAt(la,lo);if(fx)return fx.k;const b=baseAt(la,lo);return ECO.refine(b,la,lo,waterDist(la,lo),drainDist(la,lo)).k}
function habAtX(la,lo){const b=baseAt(la,lo);const wd=waterDist(la,lo);const fx=fixAt(la,lo);if(fx)return {k:fx.k,inferred:false,fixed:true,s:ECO.ind(la,lo,90),base:b,wd};return Object.assign(ECO.refine(b,la,lo,wd,drainDist(la,lo)),{base:b,wd})}
/* your own finds: map Found it taps plus species-list check-offs that saved a GPS fix (Field Journal web edition) */
function myFinds(){const out=[];for(const e of LOG)if(!e.miss)out.push({id:e.id,la:e.la,lo:e.lo,t:e.t,src:"map",patch:e.patch,pop:e.ob&&e.ob.n>=3?e.ob.n:0});
  for(const u of UZ)for(const id of u.sp||[])if(SP[id])out.push({id,la:u.la,lo:u.lo,t:tnow(),src:"zone",zone:u});
  try{const g=JSON.parse(localStorage.getItem("fj-geo-finds")||"[]");for(const e of g)if(SP[e.id]&&e.la)out.push({id:e.id,la:e.la,lo:e.lo,t:e.t,src:"list"})}catch(e){}return out}
function learnMine(){const done=HL.mine||(HL.mine={});let n=0;for(const e of myFinds()){const k=e.id+"@"+e.la.toFixed(4)+","+e.lo.toFixed(4);if(done[k])continue;if(!HABX.length)break;done[k]=1;if(!(e.zone&&e.zone.type==="comm"))hlAdd(e.id,habAt(e.la,e.lo),e.src==="zone"?1.5:3);n++}if(n)LS.set("fm_hl",HL)}
function drainDist(la,lo){let m=1e9;const k=mlng(la);for(const q of DRAINL){const x=(q[0]-lo)*k,y=(q[1]-la)*MLAT;const d=x*x+y*y;if(d<m)m=d}return Math.sqrt(m)}
function waterDist(la,lo){let m=1e9;const k=mlng(la);for(const q of WATERL){const x=(q[0]-lo)*k,y=(q[1]-la)*MLAT;const d=x*x+y*y;if(d<m)m=d}return Math.sqrt(m)}
function habMix(la,lo,R){const mix={};let tw=0;const samp=[];const add=(a,b,w)=>{const c=habAt(a,b)||"res";mix[c]=(mix[c]||0)+w;tw+=w;samp.push([a,b,c])};
  add(la,lo,3);for(const [fr,n] of [[.2,6],[.45,10],[.7,14],[1,18]])for(let i=0;i<n;i++){const p=offset(la,lo,R*fr,i/n*2*Math.PI+fr);add(p[0],p[1],1/(1+fr*2))}
  for(const k in mix)mix[k]/=tw;const X=habAtX(la,lo);
  // edge (ecotone): two habitats each covering 30%+ within about 60 m
  const em={};let et=0;for(let i=0;i<16;i++){const r=i<8?30:60;const p=offset(la,lo,r,i/8*Math.PI+(i<8?0:.4));const c=habAt(p[0],p[1]);em[c]=(em[c]||0)+1;et++}em[X.k]=(em[X.k]||0)+4;et+=4;
  const top=Object.entries(em).sort((a,b)=>b[1]-a[1]);const edge=top.length>1&&top[1][1]/et>=.3?[top[0][0],top[1][0]]:null;
  return {mix,here:X.k,X,samp,wd:X.wd,edge,nc:ECO.nc(la,lo),burn:ECO.burnAt(la,lo,tnow()),inv:ECO.invAt(la,lo)}}
/* fit of a species' Field Journal category to a habitat class */
const FIT={
 a:{F:{scrub:1.25,grass:1.1,park:1,res:.9,campus:1,wood:.6,wet:.9,urban:.55,sand:.8,farm:.9,rock:.7,water:.4},P:{wood:1.2,scrub:1.15,wet:1.1,park:.9,res:.8,campus:.85,grass:.85,urban:.45,sand:.6,farm:.8,rock:.6,water:.4},
  W:{water:1.6,wet:1.5},G:{wood:1.3,scrub:1.15,grass:1,sand:1,park:.8,res:.7,campus:.7,urban:.45,rock:1.2,farm:.9,wet:.9,water:.3},S:{wood:1.1,scrub:1.15,grass:.95,park:.95,res:.95,campus:.9,urban:.75,wet:1,sand:.8,farm:.8,rock:.9,water:.5},
  A:{sand:1.35,grass:1.2,scrub:1.1,park:.9,res:.8,campus:.85,wood:.7,urban:.6,farm:1,rock:1,wet:.8,water:.4},N:{res:1.2,urban:1.1,campus:1.15,park:1,grass:.85,scrub:.85,wood:.85,wet:.9,sand:.8,farm:.8,rock:.8,water:.5},
  O:{grass:1.4,park:1.2,farm:1.25,sand:1,scrub:.8,res:.7,campus:.9,wood:.5,urban:.5,rock:.7,wet:.7,water:.3},H:{res:1.4,urban:1.25,campus:1.2,park:.9,grass:.5,scrub:.4,wood:.4,farm:.6,sand:.4,rock:.4,wet:.4,water:.2}},
 p:{R:{wet:1.5,water:1.3},S:{scrub:1.45,rock:1,grass:.7,park:.55,res:.45,campus:.6,wood:.6,sand:.8,farm:.4,urban:.3,wet:.4,water:.1},W:{wood:1.45,park:.8,scrub:.7,wet:.95,res:.6,campus:.7,grass:.4,sand:.3,farm:.3,urban:.4,rock:.5,water:.1},
  O:{grass:1.3,sand:1.1,farm:1.2,park:1,res:.95,campus:.95,urban:.85,scrub:.7,wood:.5,rock:.7,wet:.6,water:.1}},
 f:{G:{park:1.3,res:1.1,campus:1.2,grass:1,wood:.7,scrub:.6,farm:.9,urban:.6,sand:.5,wet:.8,rock:.4,water:.1},M:{wood:1.45,park:1,campus:.9,res:.7,wet:.9,scrub:.6,grass:.4,urban:.4,sand:.2,farm:.3,rock:.3,water:.1},
  W:{wood:1.45,wet:1.1,park:.9,res:.7,campus:.8,scrub:.8,grass:.4,urban:.4,sand:.3,farm:.4,rock:.4,water:.2},L:{wood:1.2,rock:1.3,scrub:1.1,park:1,res:.95,campus:1,urban:.9,grass:.8,sand:.8,farm:.7,wet:.9,water:.2},
  P:{wood:1.1,scrub:1.1,park:1,res:.9,campus:.95,grass:.9,wet:1,urban:.7,sand:.6,farm:.9,rock:.5,water:.2}}};
const ALIAS={css:"scrub",chap:"scrub",oak:"wood",rip:"wood",grassN:"grass",grassA:"grass",garden:"park",golf:"park",nursery:"farm",cemetery:"park",channel:"urban"};
const TWEAK={a:{W:{rip:1.35,channel:.9},G:{chap:1.2,css:1.1,rip:1.2},F:{css:1.3,chap:1.05,grassN:1.2,grassA:1,garden:1.2,golf:.6},O:{grassA:1.4,grassN:1.3,golf:.8},H:{garden:1.1,golf:.6,channel:.6},P:{oak:1.25,rip:1.25,garden:1}},
  p:{S:{css:1.45,chap:1.35,rip:.4,oak:.65},W:{oak:1.5,rip:1.15},R:{rip:1.5,channel:.5},O:{grassA:1.35,grassN:1.2,garden:.9,golf:.6,nursery:.9,channel:.7}},
  f:{M:{oak:1.55,rip:1.15,chap:1,css:.45,golf:.8},W:{oak:1.45,rip:1.4,chap:.9},G:{golf:1.2,garden:1.2,nursery:1.1},L:{chap:1.15,css:1.05,oak:1.2,rip:1.05}}};
const INDK={};for(const [k,ids] of Object.entries(window.FE.ind))for(const id of ids)INDK[id]=k==="grass"?"grassN":k;
function fitVal(id,k,c,T,h){const tw=((TWEAK[k]||{})[c]||{})[h];let v=tw!=null?tw:T[h]!=null?T[h]:T[ALIAS[h]]!=null?T[ALIAS[h]]:(c==="W"||c==="R"?.15:.7);
  const ik=INDK[id];if(ik){v=ik===h?1.7:(ik==="css"&&h==="chap")||(ik==="chap"&&h==="css")?.85:(ik==="oak"&&h==="rip")||(ik==="rip"&&h==="oak")?.9:v}return v}
/* learned habitat preference from where each species' records fall (filled as map tiles load) and from your own finds */
const HL=LS.get("fm_hl",{v:1,sp:{},tot:{}});let HLdone=null;try{const b=localStorage.getItem("fm_hl_done");HLdone=b?Uint8Array.from(atob(b),c=>c.charCodeAt(0)):null}catch(e){}if(!HLdone||HLdone.length!==Math.ceil(ON/8))HLdone=new Uint8Array(Math.ceil(ON/8));
function hlAdd(id,h,w){const e=HL.sp[id]||(HL.sp[id]={});e[h]=(e[h]||0)+w;HL.tot[h]=(HL.tot[h]||0)+w}
function learnFromView(){if(!map)return 0;const b=map.getBounds();let n=0;const t0=performance.now();
  for(let i=0;i<ON;i++){if(HLdone[i>>3]&(1<<(i&7)))continue;const la=OLA[i],lo=OLO[i];if(la<b.getSouth()||la>b.getNorth()||lo<b.getWest()||lo>b.getEast())continue;
    const h=habAt(la,lo);hlAdd(OID[i],h,1);HLdone[i>>3]|=1<<(i&7);n++;if(performance.now()-t0>60)break}
  if(n){LS.set("fm_hl",HL);try{let s="";for(let i=0;i<HLdone.length;i+=8192)s+=String.fromCharCode.apply(null,HLdone.subarray(i,i+8192));localStorage.setItem("fm_hl_done",btoa(s))}catch(e){}}return n}
function learned(id,h){const e=HL.sp[id];if(!e)return null;let N=0;for(const v of Object.values(e))N+=v;if(N<5)return null;let T=0;for(const v of Object.values(HL.tot))T+=v;
  const avail=(HL.tot[h]||0)/T;if(avail<.002)return null;const pr=((e[h]||0)+.5)/(N+2)/avail;return {f:Math.max(.25,Math.min(2.2,pr)),N}}
/* where each species gets logged: built-up ground (homes, lawns, streets) vs wild ground, from every record in the region.
   Cells with no plant records at all are mostly houses and pavement, so they count as built-up. */
const BUILTW={disturbed:1,cultivated:1,unknown:.8,mixed:.45,native:0};let BPROF=null,BU0=.5;
function builtProf(){if(BPROF)return BPROF;BPROF=new Map();let T=0,N=0;const acc=new Map();
  for(let i=0;i<ON;i++){const w=BUILTW[ECO.nc(OLA[i],OLO[i]).cat];T+=w;N++;const a=acc.get(OID[i])||[0,0];a[0]+=w;a[1]++;acc.set(OID[i],a)}
  BU0=N?T/N:.5;for(const [id,a] of acc)BPROF.set(id,{u:(a[0]+BU0*4)/(a[1]+4),n:a[1]});return BPROF}
function hereBuilt(H){const nb=H.nc?BUILTW[H.nc.cat]:.5;const hb={res:.9,urban:1,campus:.85,garden:.8,nursery:.8,golf:.7,park:.6,cemetery:.7,farm:.5,channel:.6}[H.here];return hb==null?Math.min(nb,.5):Math.max(nb,hb)}
function builtF(id,hB){const P=builtProf().get(id);if(!P||P.n<4)return 1;const f=hB*(P.u/BU0)+(1-hB)*((1-P.u)/(1-BU0));return Math.pow(Math.max(.35,Math.min(1.8,f)),.8)}
function habFit(id,H){const k=sK(id),c=SP[id][5]||"",T=(FIT[k]||{})[c];if(!T)return 0.9;let v=0;for(const [h,w] of Object.entries(H.mix)){let f=fitVal(id,k,c,T,h);const L=learned(id,h);if(L){const a=Math.min(.7,L.N/30);f=f*(1-a)+L.f*a}v+=w*f}
  if(c==="W"||c==="R"){const wd=H.wd;v=Math.max(v,wd<60?1.4:wd<150?1.1:wd<300?.6:v)}return v}
/* ---------- areas ---------- */
function areaW(la,lo){const out=[];for(const a of F.areas){let m=1e9;for(const s of a.spots)m=Math.min(m,dist(la,lo,s[2],s[3]));out.push([a,m])}out.sort((x,y)=>x[1]-y[1]);
  const inR=inRegion(la,lo);const W=out.map(([a,m],i)=>[a,Math.max(Math.exp(-Math.pow(Math.max(0,m-500)/2500,2)),inR&&i<2?.3:0),m]);return W}
function areaLabel(W){const [a,w,m]=W[0];if(m<1300)return a.name;const b=W[1];if(m<3500)return "Near "+a.short+(b&&b[2]<6000?" · toward "+b[0].short:"");return "Between "+a.short+" and "+(b?b[0].short:"")}
/* ---------- seasons ---------- */
function seasonW(id,mon){const h=F.mh[id];if(h){const tot=h.reduce((a,b)=>a+b,0);if(tot>=4){const mx=Math.max(...h);const v=(h[mon]+.5*(h[(mon+11)%12]+h[(mon+1)%12])+.4)/(mx+.4);return Math.min(1,Math.max(.04,v))}}
  let mask=0;for(const a of F.areas){const r=F.rec[a.k][id];if(r)mask|=r[1]}if(!mask)return .6;return (mask>>mon)&1?1:((mask>>((mon+1)%12))&1||(mask>>((mon+11)%12))&1)?.45:.12}
/* month share: this month's share of a species' records x12 (1 = average month), smoothed; tested on held-out 2025-26 iNat records */
function mshare(id,mon,ns){const h=F.mh[id];if(!h)return 1;const sm=i=>h[(i+12)%12]+.5*(h[(i+11)%12]+h[(i+13)%12]);let tot=0;for(let i=0;i<12;i++)tot+=sm(i);const v=m=>12*(sm(m)+1/6)/(tot+2);
  const sh=ns||sK(id)==="f"?0:phenShift();if(!sh)return v(mon);const a=Math.abs(sh);return v(mon)*(1-a)+v(mon+(sh>0?1:-1))*a}
function peakTxt(id){const h=F.mh[id];if(!h)return "";const tot=h.reduce((a,b)=>a+b,0);if(tot<4)return "";const idx=h.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>x[1]).sort((a,b)=>a-b);return idx.map(i=>MON[i]).join(", ")}
/* ---------- behavior and weather ---------- */
const BUTTER=new Set(["Nymphalidae","Papilionidae","Pieridae","Lycaenidae","Hesperiidae","Riodinidae"]);
function sunTimes(){const w=S.wx;if(w&&w.sun&&w.sun.rise&&!TEST){return w.sun}const d=new Date(tnow());const m=d.getMonth();const b=new Date(d);b.setHours(0,0,0,0);const rise=[7,6.7,7,6.6,6,5.7,5.9,6.2,6.6,7,6.3,6.8][m],set=[17.2,17.7,19,19.4,19.8,20.1,20.1,19.7,19.1,18.4,17,16.8][m];return {rise:b.getTime()+rise*36e5,set:b.getTime()+set*36e5}}
/* light: day, dusk (45 min either side of sunset), dawn, night */
/* best time to go: re-run the weather and daylight part of the odds for each of the next 36 hours (Open-Meteo hourly) */
function hourAct(id){const W=S.wx;if(!W||!W.hours||W.hours.length<6||!SP[id]||sK(id)==="p")return null;if(sK(id)==="f"&&sG(id)!=="lichen")return null;
  const cur=W.cur,sun=W.sun;const mid=new Date(tnow());mid.setHours(24,0,0,0);const a0=activity(id,[]);if(!(a0>0))return null;const out=[];
  try{for(const h of W.hours){TOV=h.t;W.cur=h;W.sun=W.sunT&&W.sunT.rise&&h.t>=+mid?W.sunT:sun;out.push({t:h.t,f:activity(id,[])/a0,pp:h.pp})}}finally{TOV=0;W.cur=cur;W.sun=sun}return out}
function bestHTML(H,p,label){if(!H||!H.length)return "";const P=H.map(h=>{const q=Math.max(.001,Math.min(.97,p)),o=q/(1-q)*h.f;return Math.min(.97,o/(1+o))});/* scale on the odds, so a slow hour can't jump a low chance to near-certain */const mx=Math.max(...P),mn=Math.min(...P);
  const hr=t=>new Date(t).toLocaleTimeString([], {hour:"numeric"}).replace(":00","");const day=t=>{const d=new Date(t),n=new Date(tnow());const dd=Math.round((new Date(d).setHours(0,0,0,0)-new Date(n).setHours(0,0,0,0))/864e5);return dd===0?"today":dd===1?"tomorrow":d.toLocaleDateString([], {weekday:"long"})};
  let txt;if(mx-mn<.04||mx<.02)txt=`${label} stay about the same over the next day and a half (${Math.round(P[0]*100)}%).`;
  else{let i0=P.indexOf(mx);let a=i0,b=i0;while(a>0&&P[a-1]>=mx*.9)a--;while(b<P.length-1&&P[b+1]>=mx*.9)b++;
    txt=a===0?`Now is a good time: ${Math.round(P[0]*100)}%, best until about ${hr(H[b].t+36e5)}.`:`Best ${day(H[a].t)} ${hr(H[a].t)} to ${hr(H[b].t+36e5)} (about ${Math.round(mx*100)}%, ${Math.round(P[0]*100)}% now).`;
    const rain=H.slice(a,b+1).some(h=>h.pp>=50);if(rain)txt+=" Rain is likely then.";}
  const W=360/P.length;return `<div class="best"><b>🕒 Best time to go</b><span>${esc(txt)}</span><svg viewBox="0 0 360 50" aria-hidden="true">${P.map((v,i)=>{const h=Math.max(2,v/Math.max(.01,mx)*34);return `<rect x="${(i*W+.6).toFixed(1)}" y="${(36-h).toFixed(1)}" width="${(W-1.2).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" class="${v>=mx*.9?"hi":""}${H[i].pp>=50?" wet":""}"/>`}).join("")}${H.map((h,i)=>new Date(h.t).getHours()%6===0?`<text x="${(i*W).toFixed(1)}" y="48">${hr(h.t).replace(/ /g,"")}</text>`:"").join("")}</svg></div>`}
function lightNow(){const t=tnow(),s=sunTimes();const set=s.set,rise=s.rise;if(Math.abs(t-set)<45*6e4)return "dusk";if(Math.abs(t-rise)<45*6e4)return "dawn";return t>rise&&t<set?"day":"night"}
function nightNow(){const l=lightNow();return l==="night"}
function activity(id,why){const k=sK(id),g=sG(id),fl=SP[id][7],fam=SP[id][4];const w=S.wx&&S.wx.cur;const night=nightNow();let f=1;
  if(k==="p")return 1;
  const wet7=S.wx?S.wx.rain7:0;
  const soil=S.wx&&S.wx.soil;
  const MW=g==="slime"?"slime molds":"mushrooms";
  if(k==="f"&&g!=="lichen"&&soil!=null){if(soil>=.25){f=1.6;why.push(["💧",`Wet ground (soil moisture ${Math.round(soil*100)}%): ${MW} are ${g==="slime"?"out":"fruiting"}`])}else if(soil>=.15){f=1.15;why.push(["💧",`Damp ground (soil moisture ${Math.round(soil*100)}%)`])}else if(soil>=.08){f=.8;why.push(["🌤️",`Drying ground (soil moisture ${Math.round(soil*100)}%)`])}else{f=.45;why.push(["☀️",`Dry ground (soil moisture ${Math.round(soil*100)}%): few ${MW} above ground`])}
    if(wet7>=15&&f<1.6){f=Math.max(f,1.3);why.push(["🌧️",`${Math.round(wet7)} mm of rain this past week`])}return f}
  if(k==="f"){if(g==="lichen")return 1;if(wet7>=15){f=1.6;why.push(["💧",`${Math.round(wet7)} mm of rain this past week: mushrooms are fruiting`])}else if(wet7>=4){f=1.15;why.push(["💧","A little rain this week helps mushrooms come up"])}else{f=.45;why.push(["☀️","Dry week: fewer mushrooms above ground right now"])}return f}
  if(soil!=null&&(g==="mol"||/Porcellionidae|Armadillidiidae|Trichoniscidae|Philosciidae|Julidae|Polydesmidae|Paradoxosomatidae|Spirostreptidae|Geophilidae|Lumbricidae|Megascolecidae|Entomobryidae|Isotomidae|Sminthuridae|Bourletiellidae|Geoplanidae|Agriolimacidae|Limacidae|Helicidae|Oxychilidae/.test(fam||""))){
    const m=soil>=.25?1.35:soil>=.15?1.1:soil>=.08?.85:.6;f*=m;if(m!==1)why.push([m>1?"💧":"☀️",m>1?`Moist ground (soil ${Math.round(soil*100)}%): ${g==="mol"?"snails and slugs":"moisture lovers"} are out`:`Dry ground (soil ${Math.round(soil*100)}%): ${g==="mol"?"snails and slugs":"moisture lovers"} stay hidden`])}
  {const a=S.wx&&S.wx.anom;const mo=new Date(tnow()).getMonth();if(a!=null&&Math.abs(a)>=2.5&&F.mh[id]&&Math.abs(mshare(id,mo)/Math.max(1e-6,mshare(id,mo,1))-1)>=.15)why.push(["🌡️",`The last month ran ${a>0?"warmer":"cooler"} than normal (${a>0?"+":""}${a.toFixed(1)}°F), so the season is running ${a>0?"early":"late"}`])}
  const isNight=!!(fl&4),both=!!(fl&8);const fly=["lep","hym","dip","odo"].includes(g);
  const light=lightNow(),cat=SP[id][5],H=S.lastCalc&&S.lastCalc.C?S.lastCalc.C.H:null;
  if(light==="dusk"||light==="dawn"){if(g==="lep"&&!BUTTER.has(fam)||isNight||both||g==="odo"||fam==="Culicidae"||fam==="Tipulidae"||fam==="Sphingidae"){f*=1.25;why.push(["🌆",light==="dusk"?"Dusk: moths, mosquitoes and night hunters are coming out":"Dawn: night bugs are still around"])}else if(fly&&!isNight){f*=.7;why.push(["🌆","Low light: most day flyers are settling down"])}}
  else if(night){if(isNight||both){f*=1.3;why.push(["🌙","Night-active, and it's dark now: check lights and use a flashlight"]);if(cat==="N"&&H&&["res","campus","urban","park"].includes(H.here)){f*=1.2;why.push(["💡","Porch and street lights nearby pull it in"])}}else if(g==="spi"||g==="crawl"||g==="mol"){f*=1}else if(g==="lep"&&!BUTTER.has(fam)){f*=1.1}else{f*=.25;why.push(["🌙","Mostly active by day, so it's hiding now"])}}
  else if(isNight){f*=.4;why.push(["🌙","Mostly comes out at night; by day look under bark and leaves"])}
  if(w){const ws=w.wind_speed_10m||0,gu=w.wind_gusts_10m||ws;const T=w.temperature_2m;// °F
    const RH=w.relative_humidity_2m;
    if(g==="mol"||g==="crawl"){if(w.precipitation>0||wet7>=5){f*=1.5;why.push(["💧","Damp ground brings snails, slugs and isopods out"])}else if(RH>=85){f*=1.25;why.push(["💧",`Humid (${Math.round(RH)}%): good for snails and isopods`])}else if(T>85||RH<25){f*=.5;why.push(["🌡️","Hot and dry: they're hiding under logs and mulch"])}}
    else if(T>92&&!night&&(g==="spi"||cat==="G")){f*=.7;why.push(["🌡️",`Hot (${Math.round(T)}°F): ground bugs shelter under rocks and bark at midday`])}
    else{if(T<50){f*=.3;why.push(["🌡️",`Cold (${Math.round(T)}°F): most insects are sluggish`])}else if(T<58){f*=.6;why.push(["🌡️",`Cool (${Math.round(T)}°F): fewer insects moving`])}else if(T>98){f*=.7}
      if(fly&&!night){if(w.precipitation>0.2){f*=.3;why.push(["🌧️","Raining: flyers are sheltering"])}else if(ws>18){f*=g==="lep"?.5:g==="odo"?.85:.6;why.push(["💨",`Windy (${Math.round(ws)} mph${gu>ws*1.4?", gusts "+Math.round(gu):""}): ${g==="lep"?"butterflies":"small flyers"} hide low in the lee of shrubs`])}else if(ws>=10){f*=g==="lep"?.78:g==="odo"?.95:.85;why.push(["💨",`Breezy (${Math.round(ws)} mph): flyers stick to sheltered spots`])}else if(ws<4&&T>=60&&!(w.cloud_cover<40&&T>=65)){f*=1.08;why.push(["🍃","Calm air: easy flying for small insects"])}else if(w.cloud_cover<40&&T>=65){f*=1.15;why.push(["☀️","Warm and sunny: good flying weather"])}}}}
  if(w){const ws=w.wind_speed_10m||0,RH=w.relative_humidity_2m,wd=w.wind_direction_10m;
    if(night&&g==="lep"&&!BUTTER.has(fam)&&ws>12){f*=.75;why.push(["💨",`Breezy night (${Math.round(ws)} mph): fewer moths come to lights`])}
    if(["Araneidae","Tetragnathidae","Uloboridae"].includes(fam)&&ws>16){f*=.8;why.push(["💨","Strong wind tears orb webs; the spiders hide until it calms"])}
    if(wd!=null&&wd>=10&&wd<=110&&ws>=12&&RH<30&&(g==="mol"||g==="crawl")){f*=.6;why.push(["🔥","Santa Ana winds: hot, dry north-east air sends snails and isopods deep into cover"])}}
  /* the moon: a bright moon high in the sky draws night flyers away from lights; a dark sky helps */
  if(night&&((g==="lep"&&!BUTTER.has(fam))||(cat==="N"&&(isNight||both)))){const mo=moonNow();if(mo.up&&mo.ill>=.6){f*=1-.18*(mo.ill-.6)/.4;why.push(["🌕",`Bright moon up (${Math.round(mo.ill*100)}% lit): fewer come to lights; darker spots do better`])}else if(!mo.up||mo.ill<.12){f*=1.06;why.push(["🌑","No moon in the sky: lights pull in more night flyers"])}}
  else if(night&&/Vaejovidae|Lycosidae|Scolopendridae/.test(fam||"")){const mo=moonNow();if(mo.up&&mo.ill>=.8){f*=.9;why.push(["🌕","Bright moonlight: scorpions and wolf spiders stay closer to cover"])}}
  /* after-rain timing (rain.js): a break between storms, just after rain, or the day after */
  if(k==="a"&&window.NGR&&S.wx&&S.wx.rph){try{const b=NGR.boost(S.wx.rph,NGR.cat(fam,g),{T:w&&w.temperature_2m,day:!night,cloud:w&&w.cloud_cover,map:1});if(b){f*=b.f;why.push([b.ic,b.t])}}catch(e){}}
  return f}
/* ---------- iNat live data ---------- */
const ICON="Insecta,Arachnida,Plantae,Fungi,Mollusca,Chilopoda,Diplopoda,Malacostraca";
function fjId(t){if(!t)return 0;if(SP[t.id])return t.id;const an=t.ancestor_ids||[];for(let i=an.length-1;i>=Math.max(0,an.length-3);i--)if(SP[an[i]])return an[i];return 0}
function parseObs(o){if(!o.taxon||!o.geojson)return null;const t=Date.parse(o.time_observed_at||"")||0,c=Date.parse(o.created_at||"")||0;
  const cn=o.taxon.preferred_common_name;return {oid:o.id,tx:o.taxon.id,fid:fjId(o.taxon),n:cn?cn.charAt(0).toUpperCase()+cn.slice(1):o.taxon.name,s:o.taxon.name,ic:o.taxon.iconic_taxon_name||"",la:o.geojson.coordinates[1],lo:o.geojson.coordinates[0],t:t||Date.parse((o.observed_on||"")+"T12:00:00")||c,c,q:o.quality_grade,ph:o.photos&&o.photos[0]&&o.photos[0].url?o.photos[0].url:null,u:"https://www.inaturalist.org/observations/"+o.id}}
/* pull new research-grade records for the whole region since the last pull (fungi and snails also "needs ID", like the built-in data).
   Runs by itself once a month when online, or from the panel. Pages by id so a stopped pull picks up where it left off. */
let refBusy=false;
async function refreshRecords(manual){if(refBusy||S.offline)return;refBusy=true;const R=LS.get("fm_ref",null)||{since:F.made,obs:{},n:0,t:0,cur:{}};R.cur=R.cur||{};const seen=new Set(R.ids||[]);
  /* a new pass looks back 45 days from the last finished one, so records that became research grade late still get in (the seen list skips repeats) */
  if(R.done){R.done=0;R.cur={};const lb=new Date(Math.max(Date.parse(F.made+"T00:00:00Z"),R.t-45*864e5));R.from=lb.toISOString().slice(0,10)}
  const qs=[["research",ICON],["needs_id","Fungi,Mollusca"]];let add=0,pages=0;const el=$("#refSt");if(el)el.textContent="Checking iNaturalist…";
  try{for(const [q,ic] of qs){let above=R.cur[q]||0;for(let p=0;p<25;p++){
      const j=await getJSON(`https://api.inaturalist.org/v1/observations?swlat=${HB[0]}&swlng=${HB[1]}&nelat=${HB[2]}&nelng=${HB[3]}&created_d1=${R.from||R.since}&quality_grade=${q}&iconic_taxa=${ic}&geoprivacy=open&per_page=200&order_by=id&order=asc&id_above=${above}`);pages++;
      const rs=j.results||[];for(const o of rs){above=Math.max(above,o.id);if(!o.geojson||!o.taxon||seen.has(o.id))continue;const id=fjId(o.taxon);if(!id)continue;const la=o.geojson.coordinates[1],lo=o.geojson.coordinates[0];if(!inRegion(la,lo))continue;
        const d=o.observed_on||(o.time_observed_at||"").slice(0,10);const y=+d.slice(2,4),m=+d.slice(5,7);if(!y||!m)continue;
        const c=(Math.round(la*1e4)-F.cell.la0)*F.cell.w+(Math.round(lo*1e4)-F.cell.lo0);(R.obs[id]||(R.obs[id]=[])).push(c,y*100+m);seen.add(o.id);R.n++;add++}
      R.cur[q]=above;if(el)el.textContent=`Checking iNaturalist… ${add} new so far`;if(rs.length<200){R.cur[q+"_end"]=1;break}}}
    R.done=qs.every(([q])=>R.cur[q+"_end"])?1:0;R.t=tnow();R.ids=[...seen].slice(-40000);LS.set("fm_ref",R);
    const msg=add?`Added ${add} new iNaturalist record${add>1?"s":""}. They are used the next time the map opens.`:"No new research-grade records since the last check.";if(el)el.textContent=msg;if(manual||add)toast(msg)}
  catch(e){R.ids=[...seen].slice(-40000);LS.set("fm_ref",R);if(el)el.textContent=`Stopped after ${add} new records (${S.offline?"offline":"no connection"}). It will carry on next time.`;if(manual)toast("Couldn't reach iNaturalist. Try again with a signal.")}
  refBusy=false;renderOffline()}
function refDue(){const R=LS.get("fm_ref",null);if(R&&!R.done&&R.t&&tnow()-R.t>36e5)return true;const last=R?R.t:Date.parse(F.made+"T12:00:00-08:00");return tnow()-last>30*864e5}
async function getJSON(u){if(S.offline)throw new Error("offline");const r=await fetch(u);if(!r.ok)throw new Error("http "+r.status);return r.json()}
const ymd=t=>{const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
async function fetchLive(){const d1=ymd(tnow()-36*3600e3);
  try{const j=await getJSON(`https://api.inaturalist.org/v1/observations?swlat=${HB[0]}&swlng=${HB[1]}&nelat=${HB[2]}&nelng=${HB[3]}&d1=${d1}&per_page=200&order_by=created_at&order=desc&verifiable=true&iconic_taxa=${ICON}`);
    S.live=(j.results||[]).map(parseObs).filter(o=>o&&inRegion(o.la,o.lo));S.liveAt=tnow();wkNote("live",S.live);CACHE.live={t:S.liveAt,d:S.live};saveCache();setStatus()}
  catch(e){if(CACHE.live){S.live=CACHE.live.d;S.liveAt=CACHE.live.t}setStatus(true)}}
async function fetchNear(){const la=S.la,lo=S.lo;const d1=ymd(tnow()-30*864e5);const rk=Math.max(2,Math.min(4,S.f.rad/1000*1.5));
  try{let all=[];for(let p=1;p<=2;p++){const j=await getJSON(`https://api.inaturalist.org/v1/observations?lat=${la.toFixed(4)}&lng=${lo.toFixed(4)}&radius=${rk}&d1=${d1}&per_page=200&page=${p}&order_by=observed_on&order=desc&verifiable=true&iconic_taxa=${ICON}`);all=all.concat(j.results||[]);if((j.results||[]).length<200)break}
    S.near=all.map(parseObs).filter(Boolean);S.nearAt=[la,lo,rk];wkNote("near",S.near);S.nearT=tnow();CACHE.near={t:S.nearT,at:S.nearAt,d:S.near};saveCache();setStatus()}
  catch(e){if(CACHE.near){S.near=CACHE.near.d;S.nearAt=CACHE.near.at;S.nearT=CACHE.near.t}setStatus(true)}}
async function fetchWx(){const la=S.la,lo=S.lo;
  try{const j=await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${la.toFixed(3)}&longitude=${lo.toFixed(3)}&current=temperature_2m,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day,weather_code,relative_humidity_2m&hourly=temperature_2m,precipitation_probability,precipitation,cloud_cover,wind_speed_10m,wind_gusts_10m,wind_direction_10m,relative_humidity_2m,is_day,weather_code,soil_moisture_0_to_1cm,soil_moisture_1_to_3cm&daily=precipitation_sum,sunrise,sunset,temperature_2m_max,temperature_2m_min&past_days=31&forecast_days=7&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FLos_Angeles&timeformat=unixtime`);
    const ps=(j.daily&&j.daily.precipitation_sum)||[];const sr=(j.daily&&j.daily.sunrise)||[],ss=(j.daily&&j.daily.sunset)||[];const tz=v=>typeof v==="number"?v*1000:v?Date.parse(v):0;let ti=Math.max(0,ps.length-2);{const dt=(j.daily&&j.daily.time)||[];if(dt.length===ps.length){const nw=tnow();for(let i=0;i<dt.length;i++){const v=typeof dt[i]==="number"?dt[i]*1000:Date.parse(dt[i]);if(v<=nw)ti=i}}}S.wx={cur:j.current,rain7:ps.slice(Math.max(0,ti-7),ti).reduce((a,b)=>a+(b||0),0),t:tnow(),sun:{rise:tz(sr[ti]),set:tz(ss[ti])},sunT:{rise:tz(sr[ti+1]),set:tz(ss[ti+1])}};
    try{const H=j.hourly;const now=tnow()/1000;let hi=0;for(let i=0;i<H.time.length;i++)if(H.time[i]<=now)hi=i;
      const sm=(H.soil_moisture_0_to_1cm||[])[hi],sm2=(H.soil_moisture_1_to_3cm||[])[hi];if(sm!=null)S.wx.soil=sm2!=null?(sm+sm2)/2:sm;
      try{if(window.NGR)S.wx.rph=NGR.phase({t:H.time.map(x=>x*1000),p:H.precipitation,pp:H.precipitation_probability},tnow(),j.current&&j.current.precipitation)}catch(e){}
      S.wx.hours=[];for(let i=hi;i<Math.min(H.time.length,hi+37);i++)S.wx.hours.push({t:H.time[i]*1000,temperature_2m:H.temperature_2m[i],precipitation:H.precipitation[i],pp:H.precipitation_probability[i],cloud_cover:H.cloud_cover[i],wind_speed_10m:H.wind_speed_10m[i],wind_gusts_10m:H.wind_gusts_10m[i],wind_direction_10m:H.wind_direction_10m[i],relative_humidity_2m:H.relative_humidity_2m[i],is_day:H.is_day[i],weather_code:H.weather_code[i]});
      S.wx.hx=[];for(let i=hi;i<H.time.length;i++)S.wx.hx.push({t:H.time[i]*1000,T:H.temperature_2m[i],pp:H.precipitation_probability[i],ws:H.wind_speed_10m[i],cc:H.cloud_cover[i],rh:H.relative_humidity_2m[i]})}catch(e){}
    try{const mx=j.daily.temperature_2m_max,mn=j.daily.temperature_2m_min,td=j.daily.time;let a=0,n=0;for(let i=Math.max(0,ti-30);i<ti;i++){if(mx[i]==null||mn[i]==null)continue;const d=new Date((typeof td[i]==="number"?td[i]*1000:Date.parse(td[i])));a+=(mx[i]+mn[i])/2-normalF(d);n++}if(n>=14)S.wx.anom=a/n}catch(e){}CACHE.wx=S.wx;saveCache()}
  catch(e){if(CACHE.wx)S.wx=CACHE.wx}showWx()}
/* normal daily mean temperature (F) for the west San Fernando Valley, by day of year (from monthly normals) */
const NORMF=[56,57,60,63,67,72,78,79,76,69,61,55];function normalF(d){const m=d.getMonth(),f=(d.getDate()-15)/30;const j=f<0?(m+11)%12:(m+1)%12;return NORMF[m]+(NORMF[j]-NORMF[m])*Math.abs(f)}
/* a warmer than normal month runs the insect and flower calendar early, a cooler one late (up to half a month either way) */
function phenShift(){const a=S.wx&&S.wx.anom;if(a==null)return 0;return Math.max(-.5,Math.min(.5,a/6))}
function wxIcon(c,day){if(c==null)return "·";if(c>=95)return "⛈️";if(c>=61||(c>=51&&c<=57)||c>=80)return "🌧️";if(c===45||c===48)return "🌫️";if(c>=2)return day?"⛅":"☁️";return day?"☀️":"🌙"}
function showWx(){const w=S.wx&&S.wx.cur;if(!w){$("#wxT").textContent="";return}$("#wxIc").textContent=wxIcon(w.weather_code,w.is_day);$("#wxT").textContent=Math.round(w.temperature_2m)+"°";showWind()}
const ago=t=>{const m=Math.round((tnow()-t)/60000);if(m<1)return "just now";if(m<60)return m+" min ago";const h=Math.round(m/60);if(h<48)return h+" h ago";return Math.round(h/24)+" days ago"};
function setStatus(failed){const el=$("#stText"),dot=$("#stDot");if(S.offline||failed){dot.className="off";el.textContent=S.liveAt?"Offline · using data saved "+ago(S.liveAt):"Offline · showing saved records only"}
  else{dot.className="live";el.textContent="Live · iNaturalist updated "+(S.liveAt?ago(S.liveAt):"…")+(S.drive?" · driving":"")}}
/* ---------- the model ---------- */
/* a find you just logged counts like a brand-new iNaturalist post: 100% at that spot for a while (longer for things that stay put,
   shorter for fast fliers), then it fades back into the normal odds. The find itself keeps teaching the map after that. */
function holdMin(id){const s=SP[id];const k=s[2],g=s[3],fam=s[4]||"";
  if(k==="p")return 24*60;if(k==="f")return fam&&/lichen/i.test(g)?24*60:6*60;
  if(/Araneidae|Theridiidae|Pholcidae|Agelenidae|Filistatidae|Oecobiidae|Uloboridae|Linyphiidae/.test(fam))return 90;
  if(g==="mol"||/Porcellionidae|Armadillidiidae|Julidae|Polydesmidae|Aphididae|Coccidae|Diaspididae|Psyllidae|Membracidae|Cynipidae|Pseudococcidae/.test(fam))return 60;
  if(g==="odo"||/Sphingidae|Apidae|Syrphidae|Bombyliidae|Tabanidae|Vespidae|Pieridae|Papilionidae|Nymphalidae|Hesperiidae|Lycaenidae|Hirundinidae/.test(fam))return 20;
  if(g==="lep"||g==="hym"||g==="dip")return 25;return 30}
/* how long a logged bug usually stays at that spot (minutes): webs and colonies for weeks, ground bugs for hours, flyers for minutes */
function stayMin(id,stage){const s=SP[id];if(!s)return 60;const k=s[2],g=s[3],fam=s[4]||"";const st=String(stage||"").toLowerCase();const D=1440;
  if(k==="p")return 3650*D;if(k==="f")return /lichen/i.test(g)?3650*D:4*D;
  if(/gall/.test(st)||fam==="Cynipidae")return 120*D;if(/chrysalis|pupa|cocoon/.test(st))return 10*D;if(/egg|ootheca/.test(st))return 14*D;if(/tent|bag|case|web/.test(st))return 30*D;
  if(/caterpillar|larva/.test(st))return 3*D;
  if(fam==="Formicidae")return 180*D;
  if(/Pholcidae|Filistatidae|Oecobiidae|Theridiidae|Agelenidae|Sicariidae|Segestriidae|Dictynidae/.test(fam))return 60*D;
  if(/Araneidae|Uloboridae|Linyphiidae|Tetragnathidae/.test(fam))return 21*D;
  if(/Coccidae|Diaspididae|Pseudococcidae|Monophlebidae|Aphididae|Psyllidae|Membracidae|Aleyrodidae|Eriococcidae/.test(fam))return 14*D;
  if(/Mantidae|Phasmatidae|Timematidae|Mantoididae/.test(fam))return 7*D;
  if(g==="mol"||/Porcellionidae|Armadillidiidae|Oniscidae|Trichoniscidae|Julidae|Polydesmidae|Xystodesmidae|Paradoxosomatidae|Spirostreptidae/.test(fam))return 3*D;
  if(/Salticidae|Thomisidae|Lycosidae|Oxyopidae|Gnaphosidae|Dysderidae|Cheiracanthiidae|Philodromidae|Sparassidae|Vaejovidae|Buthidae|Rhaphidophoridae|Stenopelmatidae/.test(fam))return 2*D;
  if(/Gryllidae|Forficulidae|Anisolabididae|Tenebrionidae|Carabidae|Blattidae|Ectobiidae|Blaberidae|Scarabaeidae/.test(fam))return 12*60;
  if(/Acrididae|Tettigoniidae|Coccinellidae|Chrysomelidae|Cicadellidae|Pentatomidae|Coreidae|Lygaeidae|Reduviidae|Rhopalidae|Miridae/.test(fam))return 6*60;
  return holdMin(id)*2}
const stayOn=e=>tnow()-e.t<=stayMin(e.id,e.stage)*6e4;
/* how likely your logged bug is still at that spot now (0-1): wanderers leave sooner when they're active and warm, settled ones (webs, colonies, scale insects) stay put;
   out of season they don't last; and a bug that isn't out at this hour or in this weather isn't shown */
function pinStay(e,r){const S0=stayMin(e.id,e.stage);const age=(tnow()-e.t)/6e4;if(age<0)return 1;const settled=S0>=3*1440;
  const act=r&&r.act!=null?Math.min(1,r.act):.7,sw=r&&r.sw!=null?Math.min(1,r.sw*1.5):.7,hf=r&&r.hf!=null?r.hf:1;
  const eff=S0*(settled?1:Math.max(.6,Math.min(1.3,1.5-.8*act)))*(sw<.15?.5:1)*(hf<.35?.6:1);
  const P=Math.exp(-age/eff);const q=(settled?1:act)*(.3+.7*sw);return P*(.35+.65*q)}
function freshBoost(id,C){const arr=C.mine.get(id);if(!arr)return null;const now=tnow();const H=holdMin(id);let best=null;
  for(const e of arr){if(e.src!=="map"&&e.src!=="list")continue;const age=(now-e.t)/60e3;const SM=Math.min(90*1440,stayMin(id,e.stage));const FD=Math.max(H*1.2,SM*.35);if(age<0||age>Math.max(H*8,SM))continue;
    const loc=Math.exp(-Math.pow(Math.max(0,e.d-(sK(id)==="p"?20:60))/(sK(id)==="p"?60:180),2));if(loc<.05)continue;
    const tv=age<=H?1:Math.exp(-(age-H)/FD);const v=Math.min(1,tv*loc);if(!best||v>best.v)best={v,age,d:e.d}}
  if(!best||best.v<.2)return null;const ag=best.age<60?Math.round(best.age)+" min":(best.age/60).toFixed(1)+" h";
  return {v:best.v,txt:best.age<=H?`You logged it ${Math.round(best.d)} m from here ${ag} ago: treated as certain for about ${H>=120?Math.round(H/60)+" h":H+" min"} (how long this kind usually stays put)`:`You logged it ${Math.round(best.d)} m from here ${ag} ago: fading back to the usual odds`}}
/* a "Not here" counts by how long you had been looking around that spot: 30 s counts a quarter, 6 min or more counts fully */
const missW=e=>e.eff==null?1:Math.min(1,.25+e.eff/8);
const cal=id=>{let c=1;for(const e of LOG)if(e.id===id)c+=e.miss?-.12*missW(e):.15;return Math.max(.5,Math.min(1.6,c))};
/* honest percentages: compare what the map said (before this correction) with what you found, in 5 bands, and bend the odds to match.
   Each band is pulled toward its own prediction until it has enough checks, and the whole correction fades in over your first 60 checks. */
let CALB=null,CALN=-1;
function calCurve(){if(CALB&&CALN===LOG.length)return CALB;CALN=LOG.length;const E=[0,.2,.4,.6,.8,1.01];const B=E.slice(0,5).map(()=>({n:0,h:0,ps:0}));let N=0;
  for(const e of LOG){const p0=e.p0!=null?e.p0:e.p;if(p0==null||e.custom||e.dup||e.st==="live"||e.st==="custom")continue;const i=Math.min(4,Math.floor(p0/.2));const w=e.miss?missW(e):1;B[i].n+=w;B[i].ps+=p0*w;if(!e.miss)B[i].h+=1;N+=w}
  const k=5;CALB={N,bins:B.map((b,i)=>{const mid=b.n?b.ps/b.n:(E[i]+E[i+1])/2;return {mid,obs:(b.h+k*mid)/(b.n+k),n:b.n,raw:b.n?b.h/b.n:null,lo:E[i],hi:Math.min(1,E[i+1])}})};return CALB}
function calP(p){const C=calCurve();if(C.N<12)return p;const b=C.bins;let v=p;if(p<=b[0].mid)v=p*(b[0].obs/Math.max(.01,b[0].mid));else if(p>=b[4].mid)v=b[4].obs+(p-b[4].mid)*(1-b[4].obs)/Math.max(.01,1-b[4].mid);
  else{for(let i=0;i<4;i++)if(p>=b[i].mid&&p<=b[i+1].mid){const t=(p-b[i].mid)/Math.max(1e-6,b[i+1].mid-b[i].mid);v=b[i].obs+t*(b[i+1].obs-b[i].obs);break}}
  const w=Math.min(1,C.N/60);return Math.max(0,Math.min(.97,p*(1-w)+v*w))}
function score(id,C){const why=[];const s=SP[id];const k=s[2];
  // 1. records right here
  const recs=C.byS.get(id)||[];let ker=0,best=null,nR=0,last=0;const pi=BANCH.get(id);let pv=null;
  for(const [i,d] of recs){const m=(OYM[i]%100)-1;const dm=Math.min(Math.abs(m-C.mon),12-Math.abs(m-C.mon));const sw=m<0?.5:dm<=1?1:dm<=2?.55:.25;const yrs=(C.yy-Math.floor(OYM[i]/100));const rw=yrs<=4?1:.7;const sig=k==="p"?60:C.sig;
    const v=Math.exp(-Math.pow(d/sig,2))*sw*rw;ker+=v;if(d<=C.R){nR++;if(OYM[i]>last)last=OYM[i]}if(!best||v>best[1])best=[i,v,d];if(i===pi)pv=[i,v,d]}
  /* the bubble stays on the record it used last time while that record is still a good one, so small GPS shifts don't make it jump to another record */
  if(pv&&best&&pv!==best&&pv[2]<=C.R&&pv[1]>=best[1]*.35)best=pv;if(best)BANCH.set(id,best[0]);
  const mine=C.mine.get(id)||[];let nMine=0,nZone=null,nPop=0;for(const e of mine){if(e.src==="zone"){const v=1.5*Math.exp(-Math.pow(Math.max(0,e.d-e.zone.r)/(k==="p"?60:C.sig),2));ker+=v;if(e.d<=C.R&&!nZone)nZone=e.zone;continue}const m=new Date(e.t).getMonth();const dm=Math.min(Math.abs(m-C.mon),12-Math.abs(m-C.mon));const v=2*Math.exp(-Math.pow(e.d/(k==="p"?60:C.sig),2))*(dm<=1?1:dm<=2?.6:.35);ker+=v*(e.pop?1.6:1);if(e.d<=C.R){nMine++;if(e.pop)nPop++}}
  if(nZone)why.push(["📌",`You added it to your spot${nZone.name?" “"+nZone.name+"”":""}`]);
  if(nPop)why.push(["👥",`You logged ${nPop===1?"a population":nPop+" populations"} of it here`]);if(nMine)why.push(["⭐",`You found it ${nMine===1?"once":nMine+" times"} within ${C.R>=1000?(C.R/1000).toFixed(1)+" km":C.R+" m"}`]);
  const loc=1-Math.exp(-ker*.9);
  if(nR){why.push(["📍",`Logged ${nR===1?"once":nR+" times"} within ${C.R>=1000?(C.R/1000).toFixed(1)+" km":C.R+" m"} on iNaturalist${last?", most recently "+ymTxt(last):""}`])}
  // 2. area records
  const ms=mshare(id,C.mon);let ar=0,bestA=null;for(const [a,w] of C.W){const r=F.rec[a.k][id];if(!r||!w)continue;const v=w*Math.min(1,Math.log1p(r[0]*(k==="p"?Math.max(.5,ms):ms))/Math.log1p(k==="p"?60:120));if(v>ar){ar=v;bestA=[a,r]}}
  if(bestA)why.push(["🗺️",`${bestA[1][0]} iNaturalist records in ${bestA[0].name}`]);
  // 3. habitat
  const hf=habFit(id,C.H);const bF=builtF(id,C.hB);const tParts=[];const tF=C.T?terrFac(id,C.T.M,tParts):1;{const tw=C.T?terrWhy(id,C,tF,tParts):null;if(tw)why.push(tw)}if(bF>=1.25)why.push(["🏠",C.hB>=.6?"Usually logged around homes, yards and buildings like this":"Usually logged in wild spots like this"]);else if(bF<=.7)why.push(["🏠",C.hB>=.6?"Mostly logged in wilder places, not yards like this":"Mostly logged around homes and yards, not wild spots like this"]);const cat=s[5];const catN=(F.cats[k]||{})[cat];
  if(catN&&hf>=1.1)why.push(["🌿",`${catN}: a good match for the habitat here`]);else if(catN&&hf<.6)why.push(["🌿",`${catN}: not much of that habitat right here`]);
  // 4. hosts
  let hostF=1;const hosts=s[9]||[];
  if(hosts.length&&k!=="p"){let hb=null;for(const [hid,rel] of hosts){const h=C.plantNear.get(hid);if(h&&(!hb||h.d<hb.d))hb={id:hid,rel,d:h.d,la:h.la,lo:h.lo}}
    const spec=hosts.filter(h=>h[1]==="host"||h[1]==="gall").length>0&&hosts.length<=6;
    if(hb){hostF=hb.d<80?1.25:hb.d<250?1.15:1.05;const verb={host:"Feeds on",gall:"Makes galls on",nectar:"Visits",seed:"Eats seeds of",hunt:"Hunts on",near:"Lives near",myco:"Grows with",decay:"Breaks down",parasite:"Parasite of",litter:"Lives in leaf litter of",bark:"Grows on bark of"}[hb.rel]||"Uses";
      why.push(["🌱",`${verb} ${sN(hb.id)}, logged ${Math.round(hb.d)} m from here`]);C.hostAt.set(id,hb)}
    else if(spec){hostF=.7;why.push(["🌱",`Needs ${hosts.slice(0,2).map(h=>sN(h[0])).join(" or ")}, not logged near here`])}}
  // 5. season and behavior
  const sw=Math.min(1,ms);const pk=peakTxt(id);const ht=F.mh[id]?F.mh[id].reduce((a,b)=>a+b,0):0;
  if(ht>=6&&ms<.35)why.push(["📅",`Off season: ${pk?"most records in "+pk:"rarely seen in "+MON[C.mon]}`]);else if(ht>=6&&ms>=1.2)why.push(["📅",`In season now${pk?" (peaks "+pk+")":""}`]);else if(ht>=6)why.push(["📅",`Some records in ${MON[C.mon]}${pk?"; peaks "+pk:""}`]);
  const act=activity(id,why)*shadeF(id,why)*terrMicroF(id,C,why);
  // native vs introduced ground, and fire history
  let natF=1;const N=C.H.nc;if(N&&N.cat!=="unknown"){if(isIntro(id))natF=N.cat==="disturbed"?1.3:N.cat==="cultivated"?1.15:N.cat==="native"?.7:1;else if(k==="p")natF=N.cat==="native"?1.12:N.cat==="disturbed"?.75:N.cat==="cultivated"?.85:1}
  if(isIntro(id)&&natF>1.1)why.push(["🧭",`Introduced, and the plants logged here are ${ECO.NCL[N.cat]}`]);
  const [fF,fWhy]=ECO.fireF(id,C.H.burn,C.mon,S.wx?S.wx.rain7:0,k,s[5]);if(fWhy)why.push(["🔥",fWhy]);
  // seeds: seed eaters gather where native seeds land; seedling eaters where they sprout
  let seedF=1;const sd=seedFor(id,C);if(sd){seedF=sd.role===1?1.12+Math.min(.3,sd.v/60):1.25;C.seedAt.set(id,sd.z);const how=[...sd.z.modes].map(m=>SEEDM[m][1].toLowerCase()).join(" and ");
    why.push([sd.role===1?"🌰":"🌱",sd.role===1?`Native seeds are landing ${Math.round(sd.z.d)} m away (carried by ${how}): seed eaters gather there`:`Native seedlings sprouting ${Math.round(sd.z.d)} m away after the rain: a feast for seedling eaters`])}
  // 6. last 30 days nearby
  const tr=C.trend.get(id)||0;const trF=1+.12*Math.min(4,tr);if(tr)why.push(["📈",`${tr} sighting${tr>1?"s":""} within ${C.trK} km in the last 30 days`]);
  // combine
  const z=(1.5*loc*Math.sqrt(bF*tF)+1.0*ar*Math.min(1.5,hf)*bF*tF*hostF*natF*Math.min(2.5,fF)+.05*Math.min(3,fF))*trF*seedF;
  let p=(1-Math.exp(-z))*(ht>=15&&ms<.15?.5:1)*Math.min(1.25,act)*cal(id)*(fF<1?fF:1);
  if(cal(id)!==1){const n=LOG.filter(e=>e.id===id);why.push(["✅",`Your log: found ${n.filter(e=>!e.miss).length}, missed ${n.filter(e=>e.miss).length}`])}
  if(C.pj)try{p=NGPM.score(id,C,p,act,why)}catch(e){}
  if(C.st)try{p=NGST.score(id,C,p,why)}catch(e){}
  p=Math.max(0,Math.min(.97,p));const p0=p;p=calP(p);
  const fb=freshBoost(id,C);if(fb&&fb.v>p){p=fb.v;why.unshift(["📸",fb.txt])}
  return {id,p,p0,loc,ar,hf,bF,tF,hostF,sw,act,tr,why,best,nR,last,fF,nMine,seedF}}
/* ---------- recalculation ---------- */
let lastAt=null,calcT=0;
/* scouting: pan somewhere else and see the odds there, without moving your GPS dot */
function recalc(force){if(S.scout&&S.la!=null){const a=S.la,b=S.lo;S.la=S.scout[0];S.lo=S.scout[1];try{recalc0(force)}finally{S.la=a;S.lo=b}}else recalc0(force)}
function scoutBtn(){const el=$("#scoutBtn");if(!el||!map||S.la==null)return;const c=map.getCenter();const R=S.lastCalc?S.lastCalc.C.R:S.f.rad;
  if(S.scout){el.innerHTML="🔭 Showing odds here · <b>📍 Back to me</b>";el.classList.remove("hidden");el.onclick=()=>{S.scout=null;S.follow=true;$("#btnMe").classList.add("on");map.easeTo({center:[S.lo,S.la]});recalc(true);scoutBtn()};return}
  const far=dist(c.lat,c.lng,S.la,S.lo)>R*1.2&&inRegion(c.lat,c.lng);el.classList.toggle("hidden",!far);if(far){el.innerHTML="🔭 <b>Show what's likely here</b>";el.onclick=()=>{const c2=map.getCenter();S.scout=[c2.lat,c2.lng];recalc(true);scoutBtn()}}}
function recalc0(force){if(S.la==null||!map||!mapReady)return;const la=S.la,lo=S.lo;
  if(!force&&lastAt){if(LV&&dist(la,lo,lastAt[0],lastAt[1])<60)return;const M=MP(),moved=dist(la,lo,lastAt[0],lastAt[1])>=M.move,age=tnow()-calcT;if(!moved&&age<M.calc&&!habDirty)return;
    /* following you, the map pulls in tiles with every step; that alone doesn't need a new calculation each time */
    if(!moved&&age<M.hab&&S.follow!==false&&tnow()-mapT0>30e3){clearTimeout(habT);habT=setTimeout(()=>{if(S.la!=null)recalc()},M.hab-age+50);return}}
  if(habDirty)buildHab();lastAt=[la,lo];calcT=tnow();
  const R=S.drive?Math.max(S.f.rad,1200):S.f.rad;const d=new Date(tnow());
  learnMine();if(HABX.length)learnFromView();loadTargets(la,lo);try{shadeCalc(la,lo,R)}catch(e){}
  const C={R,mon:d.getMonth(),yy:d.getFullYear()-2000,sig:S.drive?300:Math.max(120,R*.35),W:areaW(la,lo),H:habMix(la,lo,R),byS:new Map(),plantNear:new Map(),hostAt:new Map(),trend:new Map(),trK:S.nearAt?S.nearAt[2]:2,mine:new Map()};C.hB=hereBuilt(C.H);try{terrLoad(la,lo,R);C.T=terrMix(la,lo,R)}catch(e){C.T=null}
  for(const e of myFinds()){const dd=dist(la,lo,e.la,e.lo);if(dd>Math.max(R*1.6,500))continue;let a=C.mine.get(e.id);if(!a)C.mine.set(e.id,a=[]);a.push(Object.assign({d:dd},e))}
  C.zoneAt=new Map();for(const u of UZ){if(dist(la,lo,u.la,u.lo)>R)continue;for(const id of u.sp||[])if(SP[id]&&!C.zoneAt.has(id))C.zoneAt.set(id,u)}
  /* area projects and photo clues (projects.js, projects-map.js) */try{if(window.NGPM)NGPM.calc(C)}catch(e){C.pj=null}
  /* map stops (stops.js) */try{if(window.NGST)NGST.calc(C)}catch(e){C.st=null}
  const plantMine=[];for(const [id,a] of C.mine)if(sK(id)==="p"||sK(id)==="f")for(const e of a)if(e.d<=R*1.2)plantMine.push([id,e]);
  const near=obsNear(la,lo,Math.max(R*1.6,500));for(const [i,dd] of near){const id=OID[i];let a=C.byS.get(id);if(!a)C.byS.set(id,a=[]);a.push([i,dd]);
    if(dd<=R*1.2&&(sK(id)==="p"||sK(id)==="f")){const h=C.plantNear.get(id);if(!h||dd<h.d)C.plantNear.set(id,{d:dd,la:OLA[i],lo:OLO[i]})}}
  for(const o of S.near){if(!o.fid)continue;if(S.nearAt&&dist(o.la,o.lo,S.nearAt[0],S.nearAt[1])>C.trK*1000)continue;C.trend.set(o.fid,(C.trend.get(o.fid)||0)+1);
    if((sK(o.fid)==="p"||sK(o.fid)==="f")){const dd=dist(la,lo,o.la,o.lo);if(dd<=R*1.2){const h=C.plantNear.get(o.fid);if(!h||dd<h.d)C.plantNear.set(o.fid,{d:dd,la:o.la,lo:o.lo})}}}
  {const cut=tnow()-12*3600e3;for(const e of LOG){if(e.miss||e.t<cut||!SP[e.id])continue;if(dist(la,lo,e.la,e.lo)>C.trK*1000)continue;C.trend.set(e.id,(C.trend.get(e.id)||0)+2)}}
  for(const [id,e] of plantMine){const h=C.plantNear.get(id);if(!h||e.d<h.d)C.plantNear.set(id,{d:e.d,la:e.la,lo:e.lo})}
  try{C.seed=SEEDS=computeSeeds(C,la,lo)}catch(e){C.seed=SEEDS=null}C.seedAt=new Map();
  // candidates: species with records nearby or in the weighted areas
  const cand=new Set(C.byS.keys());for(const [a,w] of C.W)if(w>.05)for(const id of Object.keys(F.rec[a.k]))cand.add(+id);for(const id of C.mine.keys())cand.add(id);if(C.pj)for(const id of C.pj.cand)if(SP[id])cand.add(id);
  if(C.H.burn&&C.H.burn.ageMo<84)for(const id of Object.keys(ECO.FG))cand.add(+id);
  const res=[];for(const id of cand){if(!SP[id])continue;res.push(score(id,C))}
  res.sort((a,b)=>b.p-a.p);S.lastCalc={C,res,by:new Map(res.map(r=>[r.id,r])),at:[la,lo]};
  $("#whereArea").textContent=inRegion(la,lo)?areaLabel(C.W):"Outside your Field Journal areas";
  whereBar(C.H);drawRefined(la,lo,R);
  place(C,res);try{if(window.NGPM)NGPM.draw()}catch(e){}try{if(window.NGST)NGST.draw()}catch(e){}drawRadius(la,lo,R);renderList();try{checkAlerts(C)}catch(e){}if(!S.wkN){S.wkN=1;setTimeout(()=>{if(!alertOn)weekNudge()},12000)}}
function whereBar(H){const hh=H.here;const X=H.X||{};let t=(HAB[hh]||HAB.res)[0];if(X.inferred)t+=" (from plant records)";if(X.fixed)t+=" (your fix)";
  const bits=[];if(H.edge)bits.push("Edge: "+H.edge.map(k=>(HAB[k]||[k])[0].replace(/ \(.*\)/,"")).join(" / "));if(H.nc&&H.nc.cat!=="unknown")bits.push(ECO.NCL[H.nc.cat]);if(H.wd<120)bits.push("water "+Math.round(H.wd)+" m");{const T=S.lastCalc&&S.lastCalc.C&&S.lastCalc.C.T;if(T&&T.c)bits.push("⛰️ "+ftT(T.c.e))}
  const el=$("#whereHab");el.innerHTML=`<button class="hb" id="habBtn">${esc(t)} ✎</button>${bits.length?" · "+esc(bits.join(" · ")):""}${H.burn?` <button class="burnchip" id="burnBtn">🔥 ${esc(H.burn.name)} ${H.burn.year}</button>`:""}${H.inv?` <button class="invchip" id="invBtn">⚠️ ${esc(ECO.invName(H.inv.top[0][0],H.inv))} patch</button>`:""}`;
  $("#habBtn").onclick=()=>openHabFix(H);if(H.burn)$("#burnBtn").onclick=()=>openBurn(H.burn,S.la,S.lo);if(H.inv)$("#invBtn").onclick=()=>openInv(H.inv);
  const lt=lightNow();document.body.dataset.light=lt;const ni=$("#nightTag");if(ni){ni.textContent=lt==="night"?"🌙 Night":lt==="dusk"?"🌆 Sundown":lt==="dawn"?"🌅 Dawn":"";ni.classList.toggle("hidden",lt==="day")}
  if(map&&map.getLayer("night"))map.setPaintProperty("night","fill-opacity",lt==="night"?.22:lt==="day"?0:.12)}
/* refined habitat floor: OSM scrub/wood/grass polygons recolored from indicator plants, plus native patches inferred from plant records */
let refT=0;function drawRefined(la,lo,R){const src=map&&map.getSource("refined");if(!src)return;const feats=[];const seen=new Set();
  for(const h of HABX){if(!["wood","scrub","grass"].includes(h.cl))continue;const cx=(h.b[0]+h.b[2])/2,cy=(h.b[1]+h.b[3])/2;if(dist(la,lo,cy,cx)>Math.max(2500,R*4))continue;const key=h.b.join(",");if(seen.has(key))continue;seen.add(key);
    let p=[cx,cy];if(!pip(cy,cx,h.o)){p=h.o[Math.floor(h.o.length/2)]}const k=habAt(p[1],p[0]);if(!["css","chap","oak","rip","grassN","grassA"].includes(k))continue;feats.push({type:"Feature",properties:{k,inf:0},geometry:{type:"Polygon",coordinates:[h.o].concat(h.h)}})}
  const step=45,n=Math.ceil(Math.max(R*1.6,700)/step);const dla=step/MLAT,dlo=step/mlng(la);const la0=Math.round(la/dla)*dla,lo0=Math.round(lo/dlo)*dlo;
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const a=la0+i*dla,b=lo0+j*dlo;const base=baseAt(a,b);if(base&&!["res","park","campus","cemetery","urban"].includes(base))continue;const X=ECO.refine(base,a,b,1e9,1e9);if(!X.inferred)continue;
    feats.push({type:"Feature",properties:{k:X.k,inf:1},geometry:{type:"Polygon",coordinates:[[[b-dlo/2,a-dla/2],[b+dlo/2,a-dla/2],[b+dlo/2,a+dla/2],[b-dlo/2,a+dla/2],[b-dlo/2,a-dla/2]]]}})}
  src.setData({type:"FeatureCollection",features:feats})}
/* ---------- placing bubbles ---------- */
function freeSpot(taken,la,lo){return [la,lo]}
/* screen-space declutter: bubbles keep their real anchor but spread on a spiral so none overlap */
const LPOS=new Map(),BANCH=new Map(),PANCH=new Map();
/* a bubble placed by habitat, host plant or seed zone keeps its spot between recalcs while it is still inside your radius (the habitat samples come from the map tiles on screen, which change with zoom) */
function keepPos(id,k,la,lo,R){const o=PANCH.get(id);return o&&o.k===k&&dist(la,lo,o.p[0],o.p[1])<=R?o.p:null}
function layout(){if(!map)return;const placed=[];const pp=[];const ps=S.drive?60:44;const np=[];for(const z of (S.micro||[]).slice().sort((x,y)=>(y.own?1:0)-(x.own?1:0))){const a=map.project([z.lo,z.la]);z.hide=!z.own&&np.some(o=>(o.x-a.x)**2+(o.y-a.y)**2<ps*ps*.6);if(!z.hide){np.push(a);pp.push(a);placed.push({x:a.x,y:a.y-20})}}for(const q of (S.nests||[]).slice().sort((x,y)=>(y.own?1:0)-(x.own?1:0))){const a=map.project([q.lo,q.la]);q.hide=!q.own&&np.some(o=>(o.x-a.x)**2+(o.y-a.y)**2<ps*ps*.5);if(!q.hide){np.push(a);pp.push(a);placed.push({x:a.x,y:a.y-14})}}for(const q of S.plants.slice().sort((x,y)=>(y.mine?1:0)-(x.mine?1:0)||y.sp.size-x.sp.size||x.d-y.d)){const a=map.project([q.lo,q.la]);q.hide=!q.mine&&pp.some(o=>(o.x-a.x)**2+(o.y-a.y)**2<ps*ps);if(!q.hide){pp.push(a);placed.push({x:a.x,y:a.y-18})}}const ord={blue:0,green:1,grey:2};const tk=TRK&&TRK.key;const fixedB=b=>b.key===tk||!!b.pin||!!(b.mine&&b.mine.la===b.la&&b.mine.lo===b.lo);/* your finds sit exactly where you logged them, in every mode */const L=S.bub.slice().sort((a,b)=>(fixedB(b)?1:0)-(fixedB(a)?1:0)||(b.live?1:0)-(a.live?1:0)||(ord[a.col]||1)-(ord[b.col]||1)||(b.r?b.r.p:0)-(a.r?a.r.p:0));
  /* bubbles are spread out once, on the ground, as if the map were at zoom 17 (about 1 m per pixel), so each one keeps the same spot at every zoom.
     Zoomed out, a bubble that would sit almost on top of a higher-ranked one is hidden until you zoom in, instead of being pushed aside. */
  const sp=S.drive?50:42,ZR=18.5,SC=512*Math.pow(2,ZR);const wp=(la,lo)=>{const m=maplibregl.MercatorCoordinate.fromLngLat([lo,la]);return {x:m.x*SC,y:m.y*SC}};
  /* each bubble keeps its spot from one recalc to the next (LPOS); only bubbles that are new, or whose record moved, look for a free spot */
  const fresh=new Set(L.map(b=>b.key));for(const k of [...LPOS.keys()])if(!fresh.has(k))LPOS.delete(k);
  const vp=[];for(const z of S.micro||[]){const a=wp(z.la,z.lo);vp.push({x:a.x,y:a.y-20,m:1})}for(const q of S.nests||[]){const a=wp(q.la,q.lo);vp.push({x:a.x,y:a.y-14,m:1})}for(const q of S.plants){const a=wp(q.la,q.lo);vp.push({x:a.x,y:a.y-18,m:1})}
  const todo=[];for(const b of L){const c=LPOS.get(b.key);if(fixedB(b)){const a=wp(b.la,b.lo);vp.push(a);LPOS.set(b.key,{sla:b.la,slo:b.lo,dr:S.drive,x:a.x,y:a.y,la:b.la,lo:b.lo})}else if(c&&c.sla===b.la&&c.slo===b.lo&&c.dr===S.drive)vp.push(c);else{LPOS.delete(b.key);todo.push(b)}}
  for(const b of todo){const a=wp(b.la,b.lo);let p=a;for(let t=0;t<60;t++){const r=t?sp*.55*Math.sqrt(t):0,ang=t*2.4+(h32(b.key)%7);const q={x:a.x+r*Math.cos(ang),y:a.y+r*Math.sin(ang)};if(!vp.some(o=>(o.x-q.x)**2+(o.y-q.y)**2<(o.m?sp*sp*.36:sp*sp))){p=q;break}}
    const ll=p===a?{lat:b.la,lng:b.lo}:new maplibregl.MercatorCoordinate(p.x/SC,p.y/SC).toLngLat();const c={sla:b.la,slo:b.lo,dr:S.drive,x:p.x,y:p.y,la:ll.lat,lo:ll.lng};vp.push(c);LPOS.set(b.key,c)}
  for(const b of L){const c=LPOS.get(b.key);b.dla=c.la;b.dlo=c.lo}
  const shown=[];const near=sp*.2;for(const b of L){const a=map.project([b.dlo,b.dla]);b.zhide=!fixedB(b)&&shown.some(o=>(o.x-a.x)**2+(o.y-a.y)**2<near*near);if(!b.zhide)shown.push(a)}}
/* keep the best bubbles in each ~150 m block: seen in the last 12 h first, then near-certain, then by odds */
function plantSure(id,r,C,R){const h=C.plantNear.get(id);if(!h||h.d>R)return null;const la=S.la,lo=S.lo;
  let mine=null;for(const e of LOG)if(!e.miss&&e.id===id&&dist(la,lo,e.la,e.lo)<=R&&(!mine||e.t>mine.t))mine=e;
  if(mine)return {la:h.la,lo:h.lo,mine,txt:"You found it here: plants stay put"};
  const lf=(F.pt&&F.pt[id])||"flower";const per=/tree|shrub|cactus|reed|aquatic/.test(lf);const lfN={tree:"tree",shrub:"shrub",cactus:"cactus or succulent",reed:"reed or rush",aquatic:"water plant"}[lf]||"plant";const vis=new Set();let newest=0;
  for(const [i] of C.byS.get(id)||[]){if(dist(h.la,h.lo,OLA[i],OLO[i])>30)continue;vis.add(OYM[i]);if(OYM[i]>newest)newest=OYM[i]}
  const age=C.yy-Math.floor(newest/100);const n=vis.size;
  if(per){if((n>=2&&age<=8)||(n>=1&&age<=5&&r.p>=.6))return {la:h.la,lo:h.lo,mine:null,txt:n>=2?`Logged on ${n} visits within 30 m of this spot${age<=1?", most recently this past year":""}: a ${lfN} that stays put`:`Logged at this spot ${age<=0?"this year":age===1?"last year":age+" years ago"}, and a ${lfN} stays put`};return null}
  if(n>=2&&age<=4&&r.p>=.5&&mshare(id,C.mon)>=.9)return {la:h.la,lo:h.lo,mine:null,txt:`Logged on ${n} visits at this spot, and it's in season now`};return null}
function blockCap(arr,cap){const rank=b=>(b.live?3:0)+(b.blue?1.5:0)+(b.col==="blue"?1:0)+(b.r?b.r.p:0)+(b.mine?.5:0);
  const blk=new Map();for(const b of arr.slice().sort((x,y)=>rank(y)-rank(x))){const k=Math.floor(b.la/.0014)+"_"+Math.floor(b.lo/.0017);const L=blk.get(k)||[];if(L.length<cap){b.small=L.length>=8;L.push(b);blk.set(k,L)}}
  /* your own pins are never cut to make room */
  const keep=new Set();for(const L of blk.values())for(const b of L)keep.add(b);return arr.filter(b=>keep.has(b)||(b.mine&&b.mine.custom))}
function place(C,res){const la=S.la,lo=S.lo,R=C.R;const out=[];const taken=[];const f=S.f;const drive=S.drive;
  if(S.custom){try{S.nests=ownNests(C)}catch(e){S.nests=[]}try{S.micro=microZones(C,res,true)}catch(e){S.micro=[]}drawUZ();MIGS=[];const ms=map&&map.getSource("mig");if(ms)ms.setData({type:"FeatureCollection",features:[]});const ss=map&&map.getSource("seeds");if(ss)ss.setData({type:"FeatureCollection",features:[]});placeMine();return}
  const okF=id=>{const k=sK(id);if(!f.kind[k==="a"?"a":k])return false;if(f.native&&isIntro(id))return false;const g=sG(id);if(f.grp[g]===0)return false;if(!trackOK(id))return false;if(S.mode==="hunt"&&!isTgt(id))return false;if(S.mode==="seeds"&&!(k==="p"&&!isIntro(id))&&!seedRole(id))return false;return true};
  const micro=S.mode==="micro"&&!drive;if(micro){S.micro=microZones(C,res);drawUZ();const mAt=new Map();for(const z of S.micro)for(const o of z.sp){const b0=mAt.get(o.r.id);if(!b0||o.v>b0.v)mAt.set(o.r.id,{z,v:o.v})}C.microAt=mAt}else{S.micro=[];C.microAt=new Map();drawUZ()}
  // live (last 12 h): blue anywhere in the region
  const cut=tnow()-12*3600e3;const liveIds=new Map();
  for(const o of S.live){if(o.t<cut&&!(o.c>=cut&&ymd(o.t)===ymd(tnow())))continue;const id=o.fid;if(id&&!okF(id))continue;if(!id&&(trackOn()||S.mode==="hunt"||S.mode==="seeds"))continue;if(!id&&!f.kind[o.ic==="Plantae"?"p":o.ic==="Fungi"?"f":"a"])continue;
    const red=id&&isIntro(id)&&sK(id)==="a";if(red?!f.col.red:!f.col.blue)continue;const p=freeSpot(taken,o.la,o.lo,o.oid);out.push({key:"L"+o.oid,id,o,la:p[0],lo:p[1],col:red?"red":"blue",live:1,d:dist(la,lo,o.la,o.lo)});if(id)liveIds.set(id,o)}
  const greens=[],greys=[];const nG=drive?14:160,nGrey=drive?0:90;
  const plB=[];const nPl=drive?2:Math.round(2+8*C.hB);const nPlX=drive?0:6;let plX=0;const plXB=new Map();let nFu=0;const capFu=drive?1:Math.max(3,Math.round(nPl*.8));
  for(const r of res){const id=r.id;const kk=sK(id);if(!okF(id))continue;if(liveIds.has(id))continue;if(micro&&!C.microAt.has(id)&&!LOG.some(e=>!e.miss&&e.id===id&&dist(la,lo,e.la,e.lo)<=R))continue;
    if(kk==="p"){// plant bubbles: likely plants with a real record (or your find) close by
      const pl0=plB.length;
      if(plB.length<nPl&&r.p>=.3-.12*C.hB){const h=C.plantNear.get(id);if(h&&h.d<=R){let mine=null;for(const e of LOG)if(!e.miss&&e.id===id&&dist(la,lo,e.la,e.lo)<=R&&(!mine||(e.custom?1:0)>(mine.custom?1:0)||((e.custom?1:0)===(mine.custom?1:0)&&e.t>mine.t)))mine=e;if(!f.col[r.p>=.78?"blue":"green"]&&!mine)continue;
        plB.push({key:"S"+id,id,r,la:h.la,lo:h.lo,col:mine&&mine.custom?"blue":"grey",ring:r.p>=.78?"blue":"green",mine,d:dist(la,lo,h.la,h.lo),blue:r.p>=.78})}}
      /* a few more, only where the plant is all but certain to be standing: your own find, or a perennial logged on 2+ visits at the same spot (or recently, with high odds), or an annual logged there on 2+ visits and in season now. At most 6 extra, 2 per block. */
      if(plB.length===pl0&&plX<nPlX){const sx=plantSure(id,r,C,R);if(sx&&f.col[r.p>=.78?"blue":"green"]){const bk=Math.floor(sx.la/.0014)+"_"+Math.floor(sx.lo/.0017);const nb=plXB.get(bk)||0;
        if(nb<2){plXB.set(bk,nb+1);plX++;r.why.push(["📍",sx.txt]);plB.push({key:"S"+id,id,r,la:sx.la,lo:sx.lo,col:sx.mine&&sx.mine.custom?"blue":"grey",ring:r.p>=.78?"blue":"green",mine:sx.mine,d:dist(la,lo,sx.la,sx.lo),blue:r.p>=.78,sure:1})}}}
      continue}
    if(kk==="f"){const mine0=LOG.some(e=>!e.miss&&e.id===id&&dist(la,lo,e.la,e.lo)<=R);if(!mine0&&(r.p<.5||nFu>=capFu))continue;if(!mine0)nFu++}
    const hb=C.hostAt.get(id);const spec=(SP[id][9]||[]).some(h=>h[1]==="host"||h[1]==="gall");
    const blue=r.p>=.78&&(r.loc>=.5||(spec&&hb&&hb.d<=60&&r.sw>=.8));
    const green=r.p>=(drive?.45:.2);
    const rec=r.best&&r.best[2]<=R?r.best:null;
    let mine=null;for(const e of LOG)if(!e.miss&&!e.custom&&!e.dup&&e.id===id&&stayOn(e)&&dist(la,lo,e.la,e.lo)<=R&&(!mine||e.t>mine.t))mine=e;
    if(blue||green){if(greens.length>=nG&&!blue&&!mine)continue;let pos,logged=false;
      if(mine){pos=[mine.la,mine.lo];logged=true}
      else if(micro&&C.microAt.has(id)){const z=C.microAt.get(id).z;pos=offset(z.la,z.lo,h32(id)%Math.max(5,Math.round(z.r*.8)),h32(id+"m")%628/100)}
      else if(C.zoneAt&&C.zoneAt.has(id)){const u=C.zoneAt.get(id);pos=offset(u.la,u.lo,h32(id)%Math.max(4,Math.round(u.r*.7)),h32(id+"u")%628/100)}
      else if(rec){pos=[OLA[rec[0]],OLO[rec[0]]];logged=true}
      else if(C.seedAt.has(id)){const z=C.seedAt.get(id);pos=keepPos(id,"s",la,lo,R)||offset(z.la,z.lo,h32(id)%Math.max(6,Math.round(z.r*.7)),h32(id+"s")%628/100)}
      else if(hb&&hb.d<=R){pos=keepPos(id,"h",la,lo,R)||offset(hb.la,hb.lo,8+h32(id)%10,h32(id+"a")%628/100)}
      else if(keepPos(id,"f",la,lo,R))pos=keepPos(id,"f",la,lo,R);
      else{const FT=(FIT[sK(id)]||{})[SP[id][5]]||{};const sm=C.H.samp.map(s0=>[s0,(FT[s0[2]]||.7)*Math.sqrt(terrPtFac(id,s0[0],s0[1]))]).sort((a,b)=>b[1]-a[1]||((h32(id+""+a[0][0])%7)-(h32(id+""+b[0][0])%7)));const s0=sm[h32(id)%Math.min(4,sm.length)][0];pos=offset(s0[0],s0[1],h32(id+"j")%25,h32(id+"k")%628/100)}
      if(dist(la,lo,pos[0],pos[1])>R)continue;
      PANCH.set(id,{k:mine?"m":logged?"r":micro&&C.microAt.has(id)?"z":C.zoneAt&&C.zoneAt.has(id)?"u":C.seedAt.has(id)?"s":hb&&hb.d<=R?"h":"f",p:pos});
      const p=freeSpot(taken,pos[0],pos[1],h32(id));const inv=isIntro(id)&&sK(id)==="a";const col=mine&&mine.custom?"blue":logged?"grey":inv?"red":blue?"blue":"green";
      const own=!!(mine&&mine.custom);/* your own pins ignore the color filters */
      if(inv&&!f.col.red&&!own)continue;
      if(!own&&col==="grey"&&!f.col.grey&&!(blue?f.col.blue:f.col.green))continue;if(!own&&col!=="grey"&&col!=="red"&&!f.col[col])continue;
      greens.push({key:"S"+id,id,r,la:p[0],lo:p[1],col,ring:logged?(inv?"red":blue?"blue":"green"):null,mine,d:dist(la,lo,p[0],p[1]),blue})}
    else if(rec&&f.col.grey&&greys.length<nGrey&&!micro){const p=freeSpot(taken,OLA[rec[0]],OLO[rec[0]],h32(id));greys.push({key:"S"+id,id,r,la:p[0],lo:p[1],col:"grey",ring:null,d:dist(la,lo,p[0],p[1])})}}
  // your own finds
  /* your own pins show in the normal modes even when a filter (natives only, a group or color switched off) would hide the species */
  const okPin=id=>okF(id)||(S.mode!=="hunt"&&S.mode!=="seeds"&&trackOK(id));
  for(const e of LOG){if(e.miss||!SP[e.id])continue;if(e.custom?!(sK(e.id)==="p"&&okPin(e.id)):(e.dup||!okF(e.id)||!f.col.grey||!stayOn(e)))continue;/* plants you pinned stay; bug pins are placed below */if(dist(la,lo,e.la,e.lo)>R)continue;if(greens.some(b=>b.id===e.id)||greys.some(b=>b.id===e.id))continue;
    const r=S.lastCalc.by.get(e.id);const p=freeSpot(taken,e.la,e.lo,h32(e.id));greys.push({key:"Y"+e.id,id:e.id,r,la:p[0],lo:p[1],col:e.custom?"blue":"grey",ring:e.custom?null:r&&r.p>=.28?"green":null,mine:e,d:dist(la,lo,p[0],p[1])})}
  /* your bug pins act like spawns: each stays while that bug would still be there (its habits, the season, today's conditions), right where you logged it.
     Other bubbles of the same species stay too, unless one sits on top of your pin (then the pin stands for it). */
  if(S.mode!=="hunt"&&S.mode!=="seeds"){const by=new Map(res.map(r=>[r.id,r]));const pins=[];
    for(const e of LOG){if(!e.custom||e.miss||e.trap||!SP[e.id]||sK(e.id)==="p")continue;if(dist(la,lo,e.la,e.lo)>R||!okPin(e.id))continue;const v=pinStay(e,by.get(e.id));if(v<.22)continue;pins.push(e)}
    if(pins.length){const SEP=30;for(const A of [greens,greys])for(let i=A.length-1;i>=0;i--){const b=A[i];if(pins.some(e=>e.id===b.id&&dist(e.la,e.lo,b.la,b.lo)<SEP))A.splice(i,1)}
      for(const e of pins){const r=by.get(e.id)||null;greys.push({key:"F"+e.id+"_"+e.t,id:e.id,r,la:e.la,lo:e.lo,col:"blue",ring:r&&r.p>=.28?(r.p>=.78?"blue":"green"):null,mine:e,d:dist(la,lo,e.la,e.lo),blue:!!(r&&r.p>=.78)})}}}
  {const _all=out.concat(greens,plB,greys);S.bub=trkPin(blockCap(_all,drive?6:20),_all);}huntBar();
  S.plants=f.plants&&!micro?plantMarkers(C):[];S.nests=f.nests!==0&&!micro?nestMarkers(C):[];drawMig(C);drawSeeds();
  drawMarkers()}
/* plant and fungus markers: one per real-life patch, from research-grade records, plus habitat patches with no records */
function plantMarkers(C){const la=S.la,lo=S.lo,R=C.R;const cell=S.drive?.0012:.0004;const cl=new Map();
  const addP=(id,k,pla,plo,ym,mine)=>{const key=Math.round(pla/cell)+"_"+Math.round(plo/cell)+(k==="f"?"f":"");let c=cl.get(key);if(!c)cl.set(key,c={la:0,lo:0,n:0,sp:new Map(),f:k==="f"});c.la+=pla;c.lo+=plo;c.n++;if(mine)c.mine=1;const e=c.sp.get(id)||{n:0,last:0};e.n++;if(mine)e.mine=1;if(ym>e.last)e.last=ym;c.sp.set(id,e)};
  for(const [id,arr] of C.byS){const k=sK(id);if(k!=="p"&&k!=="f")continue;if(!trackOK(id))continue;if(S.f.native&&isIntro(id))continue;if(!S.f.kind[k])continue;
    for(const [i,d] of arr){if(d>R)continue;addP(id,k,OLA[i],OLO[i],OYM[i])}}
  // your own plant and fungus finds (pins, camera, Found it) become markers too
  for(const [id,arr] of C.mine){const k=sK(id);if(k!=="p"&&k!=="f")continue;if(!trackOK(id)||!S.f.kind[k])continue;for(const e of arr){if(e.d>R||!e.patch)continue;const d0=new Date(e.t);addP(id,k,e.la,e.lo,(d0.getFullYear()-2000)*100+d0.getMonth()+1,1)}}
  const out=[];for(const [key,c] of cl){c.la/=c.n;c.lo/=c.n;const tw={};for(const [id,e] of c.sp){const t=ptype(id);tw[t]=(tw[t]||0)+e.n*(t==="tree"?2:t==="shrub"?1.4:1)}
    const type=Object.entries(tw).sort((a,b)=>b[1]-a[1])[0][0];out.push({key:"P"+key,la:c.la,lo:c.lo,type,sp:c.sp,n:c.n,f:c.f,mine:c.mine,d:dist(la,lo,c.la,c.lo)})}
  // habitat patches without records
  const HT={css:"shrub",chap:"shrub",oak:"tree",rip:"tree",grassN:"grass",grassA:"brome",wet:"reed",water:"aquatic",sand:"flower",rock:"lichen",park:"grass",golf:"grass",farm:"brome",garden:"flower",nursery:"shrub",cemetery:"grass"};const seen=new Set();
  if(S.f.kind.p&&!trackOn())for(const s0 of C.H.samp){const t=HT[s0[2]];if(!t)continue;if(out.some(o=>dist(o.la,o.lo,s0[0],s0[1])<70))continue;const k2=s0[2]+Math.round(s0[0]/.0015)+"_"+Math.round(s0[1]/.0015);if(seen.has(k2))continue;seen.add(k2);
    out.push({key:"H"+k2,la:s0[0],lo:s0[1],type:t,hab:s0[2],sp:new Map(),n:0,d:dist(la,lo,s0[0],s0[1])})}
  for(const o of out){const pl=PLOG.filter(e=>dist(o.la,o.lo,e.la,e.lo)<35);if(pl.length){const miss=pl.filter(e=>e.miss).length,ok=pl.length-miss;o.conf=ok-miss}}
  for(let i=out.length-1;i>=0;i--)if(out[i].conf<0)out.splice(i,1);
  const rc=out.filter(o=>o.n).sort((a,b)=>(b.mine?1:0)-(a.mine?1:0)||b.sp.size-a.sp.size||a.d-b.d).slice(0,S.drive?10:26),hb=out.filter(o=>!o.n).sort((a,b)=>a.d-b.d).slice(0,S.drive?4:10);return rc.concat(hb)}

/* ---------- nests and gathering spots: places where nesting or clustering bugs keep getting logged ---------- */
const NEST=[
 {k:"ant",hab:"grassN grassA sand css chap park res rock",n:"Ant nest",e:"🐜",m:id=>sFam(id)==="Formicidae",tip:"Look for a ring of excavated soil or a trail. Harvester ant nests clear a bare disk. Don't block the entrance."},
 {k:"bumble",hab:"grassN grassA park garden res css rip",n:"Bumble bee nest area",e:"🐝",m:id=>sGen(id)==="Bombus",tip:"Bumble bees nest in old rodent holes, thick grass and under sheds. Watch for bees flying low and repeatedly into one spot."},
 {k:"hive",hab:"oak rip park res campus cemetery",n:"Honey bee hive area",e:"🍯",m:id=>sS(id)==="Apis mellifera",tip:"Feral hives sit in tree hollows, walls and utility boxes. Keep your distance from a busy entrance."},
 {k:"ground",hab:"sand grassN grassA css park farm rock",n:"Ground-nesting bee patch",e:"🕳️",m:id=>["Andrenidae","Halictidae","Colletidae"].includes(sFam(id))||["Anthophora","Diadasia","Melissodes","Svastra","Habropoda","Centris","Eucera"].includes(sGen(id)),tip:"Look for many small holes with soil mounds in bare, sunny, packed or sandy ground, busiest on warm spring mornings."},
 {k:"wood",hab:"oak rip garden res park",n:"Wood-nesting bee spot",e:"🪵",m:id=>["Xylocopa","Ceratina","Megachile","Osmia","Lithurgopsis","Anthidium"].includes(sGen(id)),tip:"Check dead branches, old fence posts, pithy stems and beetle holes in wood for round entrances."},
 {k:"wasp",hab:"res park garden rip oak campus",n:"Wasp nest area",e:"🐝",m:id=>["Polistes","Vespula","Mischocyttarus","Dolichovespula"].includes(sGen(id)),tip:"Paper nests hang under eaves, in shrubs and in walls; yellowjackets also nest in the ground. Look from a distance."},
 {k:"dauber",hab:"res urban campus park channel",n:"Mud dauber nests",e:"🏺",m:id=>["Sceliphron","Chalybion","Trypoxylon","Eumenes"].includes(sGen(id)),tip:"Mud tubes and pots on sheltered walls, under bridges and eaves, often near a puddle where they collect mud."},
 {k:"termite",hab:"oak rip res park",n:"Termite colony area",e:"🪵",m:id=>["Kalotermitidae","Archotermopsidae","Rhinotermitidae","Termitidae"].includes(sFam(id))||/termes\b/.test(sGen(id)),tip:"Swarmers fly out after the first fall rains. Check damp logs (dampwood) or dry wood with pellet piles (drywood)."},
 {k:"burrow",hab:"css chap grassN oak rock",n:"Spider burrows",e:"🕳️",m:id=>["Theraphosidae","Halonoproctidae","Euctenizidae","Antrodiaetidae","Nemesiidae"].includes(sFam(id)),tip:"Look for silk-lined holes or trapdoors on banks and slopes. Males wander in fall after rain."},
 {k:"antlion",hab:"sand css res rock",n:"Antlion pits",e:"🕳️",m:id=>sFam(id)==="Myrmeleontidae",tip:"Small cone-shaped pits in dry, fine soil under overhangs and next to walls."},
 {k:"lady",hab:"rip grassA grassN farm park",n:"Lady beetle gathering spot",e:"🐞",m:id=>sS(id)==="Hippodamia convergens"||sS(id)==="Coccinella septempunctata",tip:"Lady beetles bunch up on plants full of aphids, and overwinter in big clusters in sheltered spots."},
 {k:"bugclump",hab:"res park urban campus",n:"Bug cluster spot",e:"🔴",m:id=>sFam(id)==="Rhopalidae"||sFam(id)==="Lygaeidae"||sFam(id)==="Pyrrhocoridae",tip:"Red-shouldered, boxelder and milkweed bugs gather in groups on and under their seed plants."},
 {k:"tent",hab:"oak rip",n:"Caterpillar tents",e:"🐛",m:id=>sGen(id)==="Malacosoma"||sFam(id)==="Lasiocampidae",tip:"Silk tents in branch forks of oaks, willows and fruit trees in spring."}];
function nestOf(id){if(sK(id)!=="a")return null;for(const n of NEST)if(n.m(id))return n;return null}
function nestMarkers(C){const la=S.la,lo=S.lo,R=C.R;const cell=.0008;const cl=new Map();
  for(const [id,arr] of C.byS){const N=nestOf(id);if(!N||!trackOK(id)||!S.f.kind.a)continue;if(S.f.native&&isIntro(id))continue;
    for(const [i,d] of arr){if(d>R*1.1)continue;const key=N.k+Math.round(OLA[i]/cell)+"_"+Math.round(OLO[i]/cell);let c=cl.get(key);if(!c)cl.set(key,c={N,la:0,lo:0,n:0,sp:new Map(),ym:new Set(),yr:new Set()});
      c.la+=OLA[i];c.lo+=OLO[i];c.n++;c.ym.add(OYM[i]);c.yr.add(Math.floor(OYM[i]/100));const e=c.sp.get(id)||{n:0,last:0};e.n++;if(OYM[i]>e.last)e.last=OYM[i];c.sp.set(id,e)}}
  for(const e of myFinds()){if(e.src==="zone")continue;const N=nestOf(e.id);if(!N)continue;const dd=dist(la,lo,e.la,e.lo);if(dd>R*1.1)continue;const key=N.k+Math.round(e.la/cell)+"_"+Math.round(e.lo/cell);const c=cl.get(key);if(c){c.mine=(c.mine||0)+1;c.ym.add("m"+e.t)}}
  const out=[];for(const [key,c] of cl){// a nest spot = the same kind of nester logged here on at least 2 different visits (3+ records)
    // likely: logged once, on ground that suits that kind of nest
    c.la/=c.n;c.lo/=c.n;const sure=c.n>=2&&c.ym.size>=2;const hk=habAt(c.la,c.lo);const fits=(" "+c.N.hab+" ").includes(" "+hk+" ");if(!sure&&!fits)continue;
    out.push({key:"N"+key,nest:1,sure,hab:hk,la:c.la,lo:c.lo,N:c.N,sp:c.sp,n:c.n,visits:c.ym.size,years:c.yr.size,mine:c.mine||0,d:dist(la,lo,c.la,c.lo)})}
  return out.sort((a,b)=>(b.sure?1:0)-(a.sure?1:0)||b.visits-a.visits||a.d-b.d).slice(0,S.drive?4:12).concat(ownNests(C))}
function ownNests(C){const la=S.la,lo=S.lo;const out=[];for(const u of UZ){if(u.type!=="nest"||!(u.sp&&u.sp.length))continue;const d=dist(la,lo,u.la,u.lo);if(d>Math.max(C.R*1.2,400))continue;const id=u.sp[0];if(!SP[id])continue;
  const N=nestOf(id)||{k:"own",n:"Nest or gathering spot",e:"🪺",tip:"Check it at the same time of day you found it, and look for comings and goings.",hab:""};const sp=new Map();let mine=0;
  for(const x of u.sp)if(SP[x])sp.set(x,{n:1,last:0});for(const e of LOG){if(e.miss||!sp.has(e.id))continue;if(dist(u.la,u.lo,e.la,e.lo)<=u.r+12){mine++;sp.get(e.id).n++}}
  out.push({key:"UN"+u.id,nest:1,sure:true,own:u,hab:habAt(u.la,u.lo),la:u.la,lo:u.lo,N,sp,n:sp.size,visits:1+mine,years:1,mine,d})}return out}
const NESTSVG=(e)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 40" width="100%" height="100%"><ellipse cx="24" cy="30" rx="20" ry="8" fill="#7a5532"/><path d="M5 27c5 6 33 6 38 0" stroke="#a87a4a" stroke-width="3" fill="none"/><path d="M7 25c6-3 10 3 17 0s11 3 17 0M9 31c6-2 9 2 15 0s10 2 15 0" stroke="#c49a63" stroke-width="2" fill="none"/><ellipse cx="24" cy="25" rx="13" ry="4" fill="#4a3220"/><text x="24" y="21" font-size="16" text-anchor="middle">${e}</text></svg>`;
function nestEl(q){const el=document.createElement("div");el.className="nestm"+(q.sure?"":" dim");el.innerHTML=NESTSVG(q.N.e);if(q.visits>2){const n=document.createElement("span");n.className="n";n.textContent=q.visits;el.appendChild(n)}el.addEventListener("click",e=>{e.stopPropagation();openNest(q)});return el}
function openNest(q){const card=$("#card");const rows=[...q.sp.entries()].sort((a,b)=>b[1].n-a[1].n);const M=S.lastCalc;
  const hn=(HAB[q.hab]||HAB.res)[0];const why=[["📍",`${q.n} iNaturalist record${q.n>1?"s":""} of nesting or gathering species within about 80 m`]];
  if(q.sure)why.push(["🔁",`Logged here on ${q.visits} different visits${q.years>1?`, across ${q.years} years`:""}, so it's likely a lasting spot, not a one-off`]);
  else why.push(["🌿",`Logged here once, and ${hn.toLowerCase()} is the kind of ground they nest or gather in`]);
  if(q.mine)why.push(["✅",`You've logged ${q.mine===1?"one":q.mine} here too`]);
  const inS=rows.filter(([id])=>mshare(id,new Date(tnow()).getMonth())>=.8).length;why.push(["📅",inS?`${inS} of these are in season now`:"Most of these are quiet this month"]);
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph nestph">${NESTSVG(q.N.e)}</div><div class="nm"><h3>${esc(q.N.n)}</h3><i>${q.sure?"Nesting or gathering spot, seen repeatedly":"Possible nesting or gathering spot"}</i><div><span class="pill" style="background:#7a5532;color:#fff">${q.sure?q.visits+" visits":"Possible"}</span></div></div></div>
   <ul class="why">${why.map(w=>`<li><span>${w[0]}</span><span>${esc(w[1])}</span></li>`).join("")}</ul><div class="tip">💡 ${esc(q.N.tip)}</div>
   <h4 style="margin:12px 0 4px">Species here</h4><ul class="plist">${rows.slice(0,10).map(([id,e])=>{const r=M&&M.by.get(id);return `<li data-id="${id}"><span class="th" style="${thumbCss(id)}"></span><b>${esc(sN(id))}</b>${isIntro(id)?" <span class='pill intro'>Intro</span>":""}<small>${e.n}× · ${ymTxt(e.last)}${r?" · "+oddsTxt(r.p).toLowerCase():""}</small></li>`}).join("")}</ul>`;
  card.classList.remove("hidden");$("#cX").onclick=closeCard}
/* ---------- migration: known migrants of this region, drawn as purple dotted lines in the direction they travel this season ---------- */
// headings in degrees (0 = north, 90 = east); months are 0-11
const MIG=[
 {id:"pl-spring",sp:[48548],name:"Painted Lady spring flight",mo:[1,2,3,4],hd:320,why:"In wet springs, millions of painted ladies fly north-west from the deserts toward the Central Valley and Oregon, crossing LA in a steady stream.",tip:"Watch on sunny mornings from February to April: they fly low, fast and all the same direction."},
 {id:"pl-fall",sp:[48548],name:"Painted Lady fall return",mo:[8,9,10],hd:140,why:"Their offspring head back south-east toward the deserts and Mexico in fall, higher and less noticeable.",tip:"Look on flowering buckwheat and rabbitbrush in fall."},
 {id:"mon-fall",sp:[48662],name:"Monarch fall flight to the coast",mo:[8,9,10,11],hd:225,why:"Western monarchs move south-west in fall to overwinter in coastal groves of eucalyptus, pine and cypress.",tip:"Single monarchs drift through on warm fall afternoons, stopping to sip nectar."},
 {id:"mon-spring",sp:[48662],name:"Monarch spring spread inland",mo:[1,2,3,4],hd:45,why:"In late winter and spring, monarchs leave the coastal groves and spread inland to breed on milkweed.",tip:"Check narrowleaf milkweed for eggs and small caterpillars from March on."},
 {id:"darner-s",sp:[67731],name:"Green Darner fall movement",mo:[8,9,10],hd:170,why:"Common green darners from farther north pass south in fall, often in loose swarms along rivers and basins.",tip:"Watch the LA River and Sepulveda Basin on late-summer evenings."},
 {id:"darner-n",sp:[67731],name:"Green Darner spring arrival",mo:[2,3,4],hd:350,why:"The spring generation arrives from the south and spreads north along waterways.",tip:"Look over ponds in early spring before the local darners emerge."},
 {id:"glider",sp:[108344,52584],name:"Gliders riding the weather",mo:[6,7,8,9,10],hd:200,why:"Wandering and spot-winged gliders fly thousands of km on winds and fronts, gathering in feeding swarms over open fields.",tip:"Swarms often appear before storms or on warm evenings over grass and parking lots."},
 {id:"meadowhawk",sp:[68138],name:"Variegated Meadowhawk movement",mo:[2,3,4,8,9,10],hd:null,why:"Variegated meadowhawks drift north in spring and south in fall, resting on stems and twigs in open areas.",tip:"Check perches near ponds and in open fields."},
 {id:"ladybug",sp:[48987],name:"Lady beetle mountain flight",mo:[4,5,6],hd:20,why:"After feeding on valley aphids in spring, convergent lady beetles fly up into the San Gabriel and Santa Susana mountains to spend summer and winter in huge clusters.",tip:"Late spring days with light winds; clusters return to the valleys around February and March."},
 {id:"ladybug-back",sp:[48987],name:"Lady beetle return to the valley",mo:[1,2],hd:200,why:"Convergent lady beetles fly down from the mountains to the valleys as aphids build up on new growth.",tip:"Look on aphid-covered mustard, sow-thistle and milkweed."},
 {id:"saddle",sp:[52865],name:"Black Saddlebags movement",mo:[3,4,5,8,9],hd:null,why:"Black saddlebags are strong fliers that move north in spring and south in fall, sometimes with green darners.",tip:"Watch high over open water and fields."}];
let MIGS=[];
function drawMig(C){const src=map&&map.getSource("mig");if(!src)return;MIGS=[];const feats=[];const mon=C.mon;if(S.mode==="micro"){src.setData({type:"FeatureCollection",features:feats});return}
  if(S.f.mig!==0&&S.f.kind.a)for(const m of MIG){if(!m.mo.includes(mon))continue;const ids=m.sp.filter(id=>SP[id]&&trackOK(id));if(!ids.length)continue;
    let hd=m.hd;if(hd==null)hd=[1,2,3,4,5,6].includes(mon)?345:165;
    const la=S.la,lo=S.lo;const L=Math.max(C.R*3,1800);const pr=(90-hd)*Math.PI/180;const perp=pr+Math.PI/2;
    // record counts this month give a strength (how many lines)
    let n=0;for(const id of ids){const r=C.byS.get(id)||[];for(const [i] of r)if((OYM[i]%100)-1===mon)n++}
    const lines=n>=8?3:n>=2?2:1;
    for(let j=0;j<lines;j++){const off=(j-(lines-1)/2)*Math.max(C.R*.9,450)+((h32(m.id)%200)-100);const c=offset(la,lo,Math.abs(off),off<0?perp+Math.PI:perp);
      const a=offset(c[0],c[1],L,pr+Math.PI),b=offset(c[0],c[1],L,pr);const pts=[];for(let t=0;t<=12;t++){const f=t/12;const w=Math.sin(f*Math.PI*2+h32(m.id+j)%6)*Math.min(160,C.R*.25);const q=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];const qq=offset(q[0],q[1],Math.abs(w),w<0?perp+Math.PI:perp);pts.push([qq[1],qq[0]])}
      feats.push({type:"Feature",properties:{id:m.id},geometry:{type:"LineString",coordinates:pts}})}
    MIGS.push(Object.assign({ids,n,hd},m))}
  src.setData({type:"FeatureCollection",features:feats})}
function openMig(m){const card=$("#card");const dir=["north","north-east","east","south-east","south","south-west","west","north-west"][Math.round(((m.hd%360)+360)%360/45)%8];const M=S.lastCalc;const mon=new Date(tnow()).getMonth();
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph migph"><span style="display:inline-block;transform:rotate(${m.hd-90}deg)">➤</span></div><div class="nm"><h3>${esc(m.name)}</h3><i>Heading ${dir} · ${m.mo.map(i=>MON[i]).join(", ")}</i><div><span class="pill" style="background:#7b3fe4;color:#fff">Migration</span></div></div></div>
   <ul class="why"><li><span>🧭</span><span>${esc(m.why)}</span></li><li><span>📍</span><span>${m.n?`${m.n} iNaturalist record${m.n>1?"s":""} near here in ${MON[mon]} over the years`:`No ${MON[mon]} records right here yet, but they cross the whole region`}</span></li><li><span>〰️</span><span>The lines show the general direction, not exact routes. Migrants cross on a broad front.</span></li></ul>
   <div class="tip">💡 ${esc(m.tip)}</div>
   <h4 style="margin:12px 0 4px">Species</h4><ul class="plist">${m.ids.map(id=>{const r=M&&M.by.get(id);return `<li data-id="${id}"><span class="th" style="${thumbCss(id)}"></span><b>${esc(sN(id))}</b><small>${esc(sS(id))}${r?" · "+oddsTxt(r.p).toLowerCase():""}</small></li>`}).join("")}</ul>`;
  card.classList.remove("hidden");$("#cX").onclick=closeCard}


/* ---------- native seed flow: where native plant seeds travel (wind, water, animals), where they land, and where they sprout ---------- */
const SEEDM={wind:["💨","Wind","#c79100"],water:["💧","Water","#1c7ed6"],bird:["🐦","Berry eaters","#c2410c"],cache:["🐿️","Jays and squirrels","#8d5524"],fur:["🐾","Fur and shoes","#7c5e3c"],ant:["🐜","Ants","#5f3dc4"],pop:["💥","Popping pods","#2b8a3e"],drop:["⬇️","Falls nearby","#6c757d"]};
const SG=(list,m)=>Object.fromEntries(list.split(",").map(g=>[g,m]));
const SEEDG=Object.assign({},
 SG("Baccharis,Ericameria,Isocoma,Lepidospartum,Hazardia,Pluchea,Solidago,Euthamia,Erigeron,Laennecia,Pseudognaphalium,Gnaphalium,Senecio,Brickellia,Corethrogyne,Lessingia,Heterotheca,Cirsium,Malacothrix,Rafinesquia,Stephanomeria,Uropappus,Acourtia,Typha,Salix,Populus,Platanus,Asclepias,Epilobium,Clematis,Imperata,Cercocarpus","wind2"),
 SG("Artemisia,Eriogonum,Chaenactis,Layia,Fraxinus,Acer,Alnus,Hesperoyucca,Yucca,Dasylirion,Muhlenbergia,Calocedrus,Hesperocyparis,Pentagramma,Adiantum,Pellaea,Dryopteris,Pteridium,Polypodium,Selaginella,Equisetum,Bryum,Ptychostomum,Hyophila,Syntrichia,Targionia,Gutierrezia,Romneya,Epipactis","wind"),
 SG("Schoenoplectus,Eleocharis,Bolboschoenus,Cyperus,Scirpus,Carex,Juncus,Persicaria,Rumex,Lemna,Azolla,Marsilea,Anemopsis,Ammannia,Lythrum,Rorippa,Nasturtium,Erythranthe,Eclipta,Datisca,Distichlis,Diplachne","water"),
 SG("Heteromeles,Rhus,Malosma,Toxicodendron,Rubus,Rosa,Prunus,Frangula,Rhamnus,Ribes,Sambucus,Symphoricarpos,Lonicera,Vitis,Berberis,Phoradendron,Umbellularia,Juniperus,Solanum,Opuntia,Bergerocactus,Arctostaphylos,Washingtonia,Cestrum,Lantana,Malvaviscus,Helianthus,Setaria,Marah,Cucurbita","bird"),
 SG("Quercus,Juglans,Pinus,Aesculus","cache"),
 SG("Galium,Xanthium,Ambrosia,Nassella,Eriocoma,Cryptantha,Plagiobothrys,Sanicula,Bowlesia,Elymus,Leymus,Amsinckia","fur"),
 SG("Dendromecon,Ehrendorferia,Claytonia,Calandrinia","ant"),
 SG("Lupinus,Eschscholzia,Acmispon,Lathyrus,Ceanothus,Geranium,Oxalis,Euphorbia,Croton","pop"));
const SEEDLAG={wind:2,water:2,bird:3,fur:2,ant:1,pop:1,drop:2};
const SEEDDEF={wind:[7,8,9,10,11],water:[5,6,7,8,9,10],bird:[8,9,10,11,0,1],cache:[8,9,10,11],fur:[4,5,6,7],ant:[4,5],pop:[4,5,6],drop:[5,6,7,8,9]};
function seedInfo(id){const s=SP[id];if(!s||s[2]!=="p"||isIntro(id))return null;const g=(s[1]||"").split(" ")[0];let m=SEEDG[g]||"drop",fine=0;if(m==="wind2"){m="wind";fine=1}
  const modes=[m];if(s[5]==="R"&&m!=="water")modes.push("water");
  const lag=(g==="Salix"||g==="Populus")?1:SEEDLAG[m]||2;return {m,modes,fine,lag,g}}
/* when each native actually holds ripe seed here (months 0 = Jan), from local flora timing; species entries beat genus entries */
const R_=(a,b)=>{const o=[];for(let m=a;;m=(m+1)%12){o.push(m);if(m===b)break}return o};
const SEEDMO={"Baccharis":R_(9,0),"Baccharis salicifolia":R_(4,9),"Ericameria":R_(9,11),"Isocoma":R_(9,11),"Lepidospartum":R_(9,11),"Hazardia":R_(9,11),"Solidago":R_(9,10),"Euthamia":R_(9,10),"Erigeron":R_(5,9),"Laennecia":R_(7,10),"Pseudognaphalium":R_(5,9),"Gnaphalium":R_(5,9),"Senecio":R_(4,8),"Brickellia":R_(9,10),"Corethrogyne":R_(9,11),"Lessingia":R_(9,11),"Heterotheca":R_(8,10),"Cirsium":R_(6,8),"Stephanomeria":R_(8,10),"Malacothrix":R_(3,5),"Rafinesquia":R_(3,5),"Uropappus":R_(3,5),"Acourtia":R_(9,10),"Encelia":R_(4,7),"Encelia farinosa":R_(3,5),"Artemisia":R_(9,11),"Artemisia californica":R_(10,0),"Eriogonum":R_(8,11),"Chaenactis":R_(4,6),"Layia":R_(3,5),"Lasthenia":R_(2,4),"Madia":R_(5,7),"Deinandra":R_(7,10),"Grindelia":R_(7,10),"Gutierrezia":R_(8,10),"Ambrosia":R_(8,11),"Xanthium":R_(8,11),"Helianthus":R_(7,10),"Achillea":R_(5,8),"Eriophyllum":R_(5,7),
 "Typha":R_(8,11),"Salix":R_(2,4),"Populus":R_(2,4),"Platanus":R_(10,1),"Asclepias":R_(7,10),"Epilobium":R_(9,11),"Clematis":R_(5,8),"Cercocarpus":R_(6,8),"Fraxinus":R_(8,10),"Acer":R_(5,7),"Alnus":R_(8,10),"Hesperoyucca":R_(6,8),"Yucca":R_(7,9),"Imperata":R_(8,10),"Muhlenbergia":R_(9,11),
 "Quercus":R_(8,11),"Juglans":R_(8,10),"Pinus":R_(8,10),"Aesculus":R_(8,10),
 "Heteromeles":R_(10,1),"Rhus":R_(4,6),"Malosma":R_(6,8),"Toxicodendron":R_(7,10),"Sambucus":R_(6,9),"Rubus":R_(4,6),"Rosa":R_(8,11),"Prunus":R_(8,11),"Frangula":R_(7,10),"Rhamnus":R_(6,8),"Ribes":R_(3,6),"Symphoricarpos":R_(8,11),"Lonicera":R_(6,9),"Vitis":R_(7,9),"Berberis":R_(5,7),"Phoradendron":R_(10,2),"Umbellularia":R_(9,11),"Juniperus":R_(8,11),"Solanum":R_(5,10),"Opuntia":R_(7,10),"Bergerocactus":R_(5,8),"Arctostaphylos":R_(4,7),"Washingtonia":R_(8,0),"Marah":R_(5,7),"Cucurbita":R_(8,10),"Datura":R_(7,10),
 "Lupinus":R_(3,6),"Eschscholzia":R_(3,6),"Acmispon":R_(4,7),"Lathyrus":R_(4,6),"Ceanothus":R_(4,6),"Geranium":R_(3,5),"Oxalis":R_(3,5),"Euphorbia":R_(5,9),"Croton":R_(6,9),"Dendromecon":R_(4,6),"Ehrendorferia":R_(5,7),"Claytonia":R_(2,4),"Calandrinia":R_(3,5),
 "Galium":R_(3,5),"Nassella":R_(4,6),"Eriocoma":R_(4,6),"Elymus":R_(5,8),"Leymus":R_(5,8),"Cryptantha":R_(3,5),"Plagiobothrys":R_(3,5),"Amsinckia":R_(3,5),"Sanicula":R_(3,5),"Bowlesia":R_(2,4),
 "Salvia":R_(5,8),"Phacelia":R_(4,6),"Clarkia":R_(5,7),"Adenostoma":R_(7,10),"Eriodictyon":R_(6,8),"Diplacus":R_(6,9),"Sphaeralcea":R_(4,7),"Malacothamnus":R_(6,9),"Penstemon":R_(6,8),"Keckiella":R_(6,8),"Trichostema":R_(8,10),"Stachys":R_(5,8),"Atriplex":R_(8,11),"Distichlis":R_(7,9),
 "Juncus":R_(6,9),"Schoenoplectus":R_(6,9),"Carex":R_(5,8),"Cyperus":R_(7,10),"Eleocharis":R_(5,8),"Bolboschoenus":R_(6,9),"Scirpus":R_(6,9),"Persicaria":R_(7,10),"Rumex":R_(5,8),"Anemopsis":R_(6,9),
 "Pentagramma":R_(1,4),"Adiantum":R_(1,4),"Pellaea":R_(1,4),"Dryopteris":R_(5,8),"Polypodium":R_(1,4),"Pteridium":R_(5,8),"Selaginella":R_(1,4),"Bryum":R_(0,3),"Ptychostomum":R_(0,3),"Syntrichia":R_(0,3),"Hyophila":R_(0,3),"Targionia":R_(0,3),"Equisetum":R_(3,6)};
/* how much of what's logged is a mature, seeding plant: trees take years to bear and many records are saplings; annuals that made it set seed but don't persist in the same spot */
const TREES=new Set("Quercus,Platanus,Salix,Populus,Juglans,Fraxinus,Acer,Alnus,Umbellularia,Pinus,Calocedrus,Hesperocyparis,Washingtonia,Aesculus,Sambucus,Prunus,Cercis,Parkinsonia,Chilopsis,Juniperus".split(","));
const ANNUAL=new Set("Uropappus,Layia,Lasthenia,Matricaria,Madia,Rafinesquia,Deinandra,Malacothrix,Chaenactis,Nemophila,Amsinckia,Pholistoma,Plagiobothrys,Eucrypta,Cryptantha,Emmenanthe,Clarkia,Camissoniopsis,Collinsia,Gilia,Linanthus,Claytonia,Calandrinia,Cordylanthus,Lepidium,Descurainia,Amaranthus,Chenopodium,Trifolium,Xanthium,Phacelia,Lupinus,Helianthus,Bowlesia,Apiastrum,Uropappus,Eriastrum,Lasthenia,Pectocarya,Malacothrix,Ambrosia".split(","));
function lifeOf(g){return TREES.has(g)?"tree":ANNUAL.has(g)?"annual":"perennial"}
const MATURE={tree:.55,perennial:.7,annual:.85};
function seedOn(id,info,mon){const s=SP[id];const sp=(s[1]||"").split(" ").slice(0,2).join(" ");const W=SEEDMO[sp]||SEEDMO[info.g];if(W)return W.includes(mon);
  const h=F.mh[id];const tot=h?h.reduce((a,b)=>a+b,0):0;if(info.m==="cache")return SEEDDEF.cache.includes(mon);
  // no local timing: use the record calendar only when it's clearly seasonal (flowers), otherwise the usual season for that seed type
  if(tot>=8){const mx=Math.max(...h);if(mx/(tot/12)>=2){const a=h[(mon-info.lag+12)%12],b=h[(mon-info.lag+11)%12];return Math.max(a,b)/mx>=.5}}
  return SEEDDEF[info.m].includes(mon)}
function seedMonTxt(id){const s=SP[id];const sp=(s[1]||"").split(" ").slice(0,2).join(" ");const info=seedInfo(id);const W=SEEDMO[sp]||(info&&SEEDMO[info.g]);return W?MON[W[0]]+"–"+MON[W[W.length-1]]:""}
// bugs that follow seeds: granivores to landing zones, seedling eaters to sprouting zones
const GRANG=new Set("Pogonomyrmex,Veromessor,Messor,Pheidole,Solenopsis,Harpalus,Amara,Notiobia,Dicheirus,Anisodactylus,Stenolophus,Curculio,Penthobruchus,Acanthoscelides,Gryllus".split(","));
const GRANF=new Set("Lygaeidae,Rhyparochromidae,Oxycarenidae,Rhopalidae,Largidae,Pyrrhocoridae,Cydnidae".split(","));
const SEEDLG=new Set("Epitrix,Feltia,Euxoa,Peridroma,Agrotis,Spodoptera,Listroderes,Diabrotica,Acalymma".split(","));
const SEEDLF=new Set("Acrididae,Agriolimacidae,Limacidae,Helicidae,Milacidae,Porcellionidae,Armadillidiidae,Tipulidae".split(","));
function seedRole(id){const s=SP[id];if(!s||s[2]!=="a")return 0;const g=(s[1]||"").split(" ")[0];if((s[9]||[]).some(h=>h[1]==="seed")||GRANG.has(g)||GRANF.has(s[4]))return 1;if(SEEDLG.has(g)||SEEDLF.has(s[4]))return 2;return 0}
const CMP=["north","north-east","east","south-east","south","south-west","west","north-west"];const cmp=d=>CMP[Math.round((((d%360)+360)%360)/45)%8];
function circ(la,lo,r,n){const o=[];n=n||20;for(let i=0;i<=n;i++){const a=i/n*2*Math.PI;const q=offset(la,lo,r,a);o.push([q[1],q[0]])}return o}
function nearOutline(la,lo,cls,dmin,dmax){const out=[];for(const h of HABX){if(!cls.includes(h.cl))continue;const cy=(h.b[1]+h.b[3])/2,cx=(h.b[0]+h.b[2])/2;if(dist(la,lo,cy,cx)>dmax+600)continue;
    let best=null;for(let i=0;i<h.o.length;i+=2){const q=h.o[i];const d=dist(la,lo,q[1],q[0]);if(d>=dmin&&d<=dmax&&(!best||d<best.d))best={la:q[1],lo:q[0],d,cl:h.cl}}if(best)out.push(best)}
  out.sort((a,b)=>a.d-b.d);const pick=[];for(const p of out){if(pick.every(q=>dist(q.la,q.lo,p.la,p.lo)>60))pick.push(p);if(pick.length>=2)break}return pick}
function downstream(la,lo,maxM){let best=null;for(let li=0;li<WLINES.length;li++){const c=WLINES[li].c;for(let i=0;i<c.length;i++){const d=dist(la,lo,c[i][1],c[i][0]);if(!best||d<best.d)best={li,i,d}}}
  if(!best||best.d>90)return null;let li=best.li,i=best.i,len=0,name=WLINES[li].n||"";const pts=[[lo,la],WLINES[li].c[i]];const used=new Set([li]);
  while(len<maxM){const c=WLINES[li].c;if(i+1<c.length){const a=c[i],b=c[i+1];len+=dist(a[1],a[0],b[1],b[0]);pts.push(b);i++;continue}
    const e=c[c.length-1];let nx=-1;for(let k=0;k<WLINES.length;k++){if(used.has(k))continue;const s0=WLINES[k].c[0];if(dist(e[1],e[0],s0[1],s0[0])<25){nx=k;break}}if(nx<0)break;used.add(nx);li=nx;i=0;if(!name)name=WLINES[nx].n||""}
  return {pts,len,name}}
function nearPath(la,lo,dmax){let best=null;for(let li=0;li<PATHL.length;li++){const c=PATHL[li];for(let i=0;i<c.length;i++){const d=dist(la,lo,c[i][1],c[i][0]);if(d<=dmax&&(!best||d<best.d))best={li,i,d}}}return best}
let SEEDS=null;
function computeSeeds(C,la,lo){const mon=C.mon;const W=Math.max(C.R*1.6,600);const w=S.wx&&S.wx.cur||{};const def=w.wind_direction_10m==null;
  const ws=w.wind_speed_10m!=null?w.wind_speed_10m:6,wdir=def?160:w.wind_direction_10m,gust=w.wind_gusts_10m||ws;const rain=S.wx?S.wx.rain7:0;
  const wF=Math.max(.35,Math.min(3.2,ws/8))*(gust>ws*1.5&&gust>15?1.3:1);
  // 1. sources: in-season native plant records, grouped into ~130 m cells per travel mode
  const cl=new Map();const spotSeen=new Set();const ncC=new Map();const planted=(a,b)=>{const k=Math.round(a/.002)+"|"+Math.round(b/.002);if(!ncC.has(k)){let c="unknown";try{c=ECO.nc(a,b).cat}catch(e){}ncC.set(k,c)}return ncC.get(k)};
  const add=(id,a,b,yrs,own)=>{const info=seedInfo(id);if(!info||!seedOn(id,info,mon))return;
    // one plant logged many times counts once (records within ~15 m)
    const sk=id+"|"+Math.round(a/.00014)+"|"+Math.round(b/.00014);if(spotSeen.has(sk))return;spotSeen.add(sk);
    const life=lifeOf(info.g);let wt=own?1:MATURE[life];
    // annuals have to come back from seed each year, so old records say less; shrubs and trees stay put
    if(!own)wt*=life==="annual"?Math.max(.2,Math.pow(.6,yrs)):Math.max(.45,Math.pow(.92,yrs));
    // yard and street plantings are pruned, mowed and deadheaded, so fewer seeds get out
    const nc=planted(a,b);if(nc==="cultivated")wt*=.55;else if(nc==="disturbed")wt*=.75;
    for(const m of info.modes){const k=m+"|"+Math.round(a/.0012)+"|"+Math.round(b/.0012);let c=cl.get(k);if(!c)cl.set(k,c={m,fine:0,la:0,lo:0,n:0,pl:0,ids:new Map()});c.la+=a*wt;c.lo+=b*wt;c.n+=wt;c.pl++;c.fine=Math.max(c.fine,info.fine);c.ids.set(id,(c.ids.get(id)||0)+wt)}};
  for(const [id,arr] of C.byS){if(sK(id)!=="p")continue;for(const [i,d] of arr)if(d<=W)add(id,OLA[i],OLO[i],Math.max(0,C.yy-Math.floor(OYM[i]/100)),false)}
  for(const [id,a] of C.mine)if(sK(id)==="p")for(const e of a)if(e.d<=W)add(id,e.la,e.lo,0,true);
  let src=[...cl.values()].filter(c=>c.n>=.5).map(c=>Object.assign(c,{la:c.la/c.n,lo:c.lo/c.n}));src.sort((a,b)=>b.n-a.n);src=src.slice(0,36);
  const zones=[],feats=[];const zone=(a,b,r,m,c,extra)=>{for(const z of zones)if(dist(z.la,z.lo,a,b)<Math.max(35,(z.r+r)*.5)){z.amt+=c.n;z.modes.add(m);for(const [id,v] of c.ids)z.ids.set(id,(z.ids.get(id)||0)+v);z.r=Math.max(z.r,r);if(extra)Object.assign(z,extra);return}
    zones.push(Object.assign({la:a,lo:b,r,amt:c.n,modes:new Set([m]),ids:new Map(c.ids)},extra||{}))};
  src.forEach((c,ci)=>{c.ci=ci;const m=c.m;
    if(m==="wind"){const L=(c.fine?260:70)*wF*Math.min(1.6,.8+c.n/10);const hd=(wdir+180)%360;const pr=(90-hd)*Math.PI/180;const sp=.25;const poly=[[c.lo,c.la]];for(let t=0;t<=8;t++){const q=offset(c.la,c.lo,L,pr-sp+2*sp*t/8);poly.push([q[1],q[0]])}poly.push([c.lo,c.la]);
      feats.push({type:"Feature",properties:{t:"plume",ci,m},geometry:{type:"Polygon",coordinates:[poly]}});const z=offset(c.la,c.lo,L*.72,pr);zone(z[0],z[1],Math.max(30,L*.22),m,c);c.to={d:L,hd}}
    else if(m==="water"){const Lw=1200*(rain>=15?2.2:rain>=5?1.5:1);const ds=downstream(c.la,c.lo,Lw);if(!ds){zone(c.la,c.lo,22,"drop",c);return}
      feats.push({type:"Feature",properties:{t:"route",ci,m},geometry:{type:"LineString",coordinates:ds.pts}});let acc=0;
      for(let i=1;i<ds.pts.length;i++){const a=ds.pts[i-1],b=ds.pts[i];acc+=dist(a[1],a[0],b[1],b[0]);if(acc>=450||i===ds.pts.length-1){acc=0;const basin=baseAt(b[1],b[0]);zone(b[1],b[0],basin==="water"||basin==="wet"?70:40,m,c,basin==="water"||basin==="wet"?{basin:1}:null)}}
      c.to={d:Math.round(ds.len),name:ds.name}}
    else if(m==="bird"||m==="cache"||m==="fur"){let tg=[];
      if(m==="fur"){const p=nearPath(c.la,c.lo,220);if(p){const L=PATHL[p.li];for(const dirn of [-1,1]){let j=p.i,acc=0;const seg=[L[j]];while(acc<160&&j+dirn>=0&&j+dirn<L.length){const a=L[j],b=L[j+dirn];acc+=dist(a[1],a[0],b[1],b[0]);j+=dirn;seg.push(L[j])}if(acc>30){tg.push({la:L[j][1],lo:L[j][0],d:acc});feats.push({type:"Feature",properties:{t:"hop",ci,m},geometry:{type:"LineString",coordinates:[[c.lo,c.la]].concat(seg)}})}}}}
      else tg=nearOutline(c.la,c.lo,m==="bird"?["wood","park","cemetery","golf","garden"]:["grass","park","scrub"],m==="bird"?40:20,m==="bird"?450:220);
      if(!tg.length){const k=h32(c.la.toFixed(4)+m);tg=[0,1].map(j=>{const q=offset(c.la,c.lo,m==="bird"?120+j*140:50+j*60,(k%628)/100+j*2.4);return {la:q[0],lo:q[1],d:0,pseudo:1}})}
      for(const t of tg){zone(t.la,t.lo,m==="cache"?28:34,m,c);if(m!=="fur"){const mid=[(c.la+t.la)/2,(c.lo+t.lo)/2];const L=dist(c.la,c.lo,t.la,t.lo);const ang=Math.atan2((t.la-c.la)*MLAT,(t.lo-c.lo)*mlng(c.la))+Math.PI/2;const q=offset(mid[0],mid[1],L*.22,ang);
        const pts=[];for(let s=0;s<=10;s++){const u=s/10;const a=(1-u)*(1-u),b=2*u*(1-u),d=u*u;pts.push([a*c.lo+b*q[1]+d*t.lo,a*c.la+b*q[0]+d*t.la])}feats.push({type:"Feature",properties:{t:"hop",ci,m},geometry:{type:"LineString",coordinates:pts}})}}
      c.to={n:tg.length}}
    else zone(c.la,c.lo,m==="pop"?18:m==="ant"?14:12,m,c,{bank:1})});
  // 2. sprouting: native seeds germinate with the winter rains (Nov to Mar); burns re-sprout from the soil seed bank
  const germ=[10,11,0,1,2].includes(mon);const now=tnow();
  zones.forEach((z,i)=>{z.i=i;z.d=dist(la,lo,z.la,z.lo);const b=ECO.burnAt(z.la,z.lo,now);if(b&&b.ageMo<60)z.burn=b;z.st=germ&&(rain>=8||(z.burn&&rain>=3))?"sprout":germ?"wait":"rest";
    feats.push({type:"Feature",properties:{t:"zone",i,st:z.st},geometry:{type:"Polygon",coordinates:[circ(z.la,z.lo,Math.max(25,z.r))]}})});
  return {src,zones,feats,wind:{ws,wdir,gust,def},rain,germ}}
function seedFor(id,C){const role=seedRole(id);const Z=C.seed;if(!role||!Z)return null;let best=null;
  for(const z of Z.zones){if(z.d>C.R)continue;if(role===2&&z.st!=="sprout")continue;const v=z.amt/(1+z.d/150);if(!best||v>best.v)best={z,v}}return best?Object.assign(best,{role}):null}
function drawSeeds(){const src=map&&map.getSource("seeds");if(!src)return;src.setData({type:"FeatureCollection",features:((S.f.seeds!==0||S.mode==="seeds")&&!S.custom&&S.mode!=="micro"&&SEEDS)?SEEDS.feats:[]});const sm=S.mode==="seeds";document.body.classList.toggle("seedmode",sm);try{map.setPaintProperty("seed-zone","fill-opacity",sm?.45:.28);map.setPaintProperty("seed-plume","fill-opacity",sm?.28:.16);map.setPaintProperty("seed-route","line-opacity",sm?.95:.75);map.setPaintProperty("seed-hop","line-opacity",sm?.95:.7)}catch(e){}}
function seedWhy(m,c,Z){const W=Z.wind;
  if(m==="wind")return `Fluffy or winged seeds ride the wind${W.def?" (typical afternoon breeze from the south-east)":`: ${Math.round(W.ws)} mph from the ${cmp(W.wdir)} right now${W.gust>W.ws*1.5&&W.gust>15?`, gusting ${Math.round(W.gust)}`:""}`}${c&&c.to?`, so they drift about ${Math.round(c.to.d)} m ${cmp(c.to.hd)}`:""}. Windier days carry them farther.`;
  if(m==="water")return `Seeds fall into the water${c&&c.to&&c.to.name?` of ${c.to.name}`:""} and float downstream${c&&c.to?` about ${(c.to.d/1000).toFixed(1)} km`:""}, settling where the current slows${Z.rain>=5?`. This week's ${Math.round(Z.rain)} mm of rain is carrying them farther`:""}.`;
  if(m==="bird")return "Birds and coyotes eat the berries and drop the seeds under perches: trees, fences and shrub edges.";
  if(m==="cache")return "Scrub jays and squirrels carry acorns and nuts away and bury them. Forgotten ones sprout in open ground and edges.";
  if(m==="fur")return "Hooked and bristly seeds hitch rides on fur, socks and dogs, and drop along trails.";
  if(m==="ant")return "Ants carry these seeds home for their oily tips and leave them in rich nest soil.";
  if(m==="pop")return "Dry pods snap open and fling seeds a few meters from the plant.";
  return "Seeds fall close to the plant and build up a seed bank in the soil."}
function seedSpList(ids){return `<ul class="plist">${[...ids.entries()].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([id,n])=>`<li data-id="${id}"><span class="th" style="${thumbCss(id)}"></span><b>${esc(sN(id))}</b><small>${esc(sS(id))} · ${n>=1.5?"about "+Math.round(n)+" seeding plants":"a seeding plant or two"}${seedMonTxt(id)?" · in seed "+seedMonTxt(id):""}</small></li>`).join("")}</ul>`}
function seedBugs(z,C){const M=S.lastCalc;if(!M)return "";const L=[];for(const r of M.res){const role=seedRole(r.id);if(!role||(role===2&&z.st!=="sprout"))continue;if(r.p<.12)continue;L.push(r);if(L.length>=8)break}
  return L.length?`<h4 style="margin:12px 0 4px">Bugs drawn here</h4><ul class="plist">${L.map(r=>`<li data-id="${r.id}"><span class="th" style="${thumbCss(r.id)}"></span><b>${esc(sN(r.id))}</b><small>${seedRole(r.id)===1?"Eats seeds":"Eats seedlings"} · ${oddsTxt(r.p).toLowerCase()}</small></li>`).join("")}</ul>`:""}
function openSeedZone(z){const Z=SEEDS;if(!Z)return;const card=$("#card");const mods=[...z.modes];
  const t=z.st==="sprout"?"Native seedlings sprouting":[...z.modes].every(m=>["drop","ant","pop"].includes(m))?"Native seed bank":z.basin?"Seeds settling in the basin":"Native seeds landing here";
  const st=z.st==="sprout"?`${Math.round(Z.rain)} mm of rain this week: native seeds are germinating now. Look for tiny paired seed leaves.`:z.st==="wait"?"It's germination season (November to March), but dry: they'll sprout after the next good rain.":"The seeds rest in the soil until the winter rains.";
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph migph" style="background:${z.st==="sprout"?"#e6f4e6":"#f6ecd9"}">${z.st==="sprout"?"🌱":"🌰"}</div><div class="nm"><h3>${esc(t)}</h3><i>${mods.map(m=>SEEDM[m][0]+" "+SEEDM[m][1]).join(" · ")} · ${Math.round(z.d)} m away</i><div><span class="pill" style="background:${z.st==="sprout"?"#2f9e44":"#b07d2b"};color:#fff">Seed flow</span></div></div></div>
   <ul class="why">${mods.map(m=>`<li><span>${SEEDM[m][0]}</span><span>${esc(seedWhy(m,null,Z))}</span></li>`).join("")}<li><span>${z.st==="sprout"?"💧":"📅"}</span><span>${esc(st)}</span></li>${z.burn?`<li><span>🔥</span><span>${esc(`Inside the ${z.burn.name} Fire (${z.burn.year}) burn: native seed banks and fire-followers are coming back here`)}</span></li>`:""}<li><span>〰️</span><span>A best guess from where native plants in seed this month are logged, how many are likely mature, today's wind, creek flow and nearby trees. Not measured seed counts.</span></li></ul>
   <div class="tip">💡 ${z.st==="sprout"?"Check bare soil and the drip line under shrubs for seedlings, and watch for snails, slugs and cutworms eating them at night.":"Look for harvester ant trails, seed bugs and ground beetles picking through the seeds on the ground."}</div>
   <h4 style="margin:12px 0 4px">Seeds coming from</h4>${seedSpList(z.ids)}${seedBugs(z)}`;
  card.classList.remove("hidden");$("#cX").onclick=closeCard}
function openSeedSrc(c){const Z=SEEDS;if(!Z)return;const card=$("#card");const m=c.m;
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph migph">${SEEDM[m][0]}</div><div class="nm"><h3>${esc(SEEDM[m][1])}: native seeds on the move</h3><i>About ${Math.max(1,Math.round(c.n))} seeding plant${c.n>=1.5?"s":""} (from ${c.pl} logged spot${c.pl>1?"s":""}) · ${MON[new Date(tnow()).getMonth()]}</i><div><span class="pill" style="background:${SEEDM[m][2]};color:#fff">Seed flow</span></div></div></div>
   <ul class="why"><li><span>${SEEDM[m][0]}</span><span>${esc(seedWhy(m,c,Z))}</span></li><li><span>📅</span><span>These plants hold ripe seed this month in our area. Saplings, young plants and pruned yard plantings count for less, and one plant logged many times counts once.</span></li></ul>
   <h4 style="margin:12px 0 4px">Plants</h4>${seedSpList(c.ids)}`;
  card.classList.remove("hidden");$("#cX").onclick=closeCard}


/* ---------- wind: a small chip with the level (calm, breezy, windy, extreme), and a card with what it's doing to bugs and seeds right now */
function windLvl(w){const ws=w.wind_speed_10m||0,gu=w.wind_gusts_10m||ws;if(ws>=20||gu>=35)return 3;if(ws>=12||gu>=22)return 2;if(ws>=5)return 1;return 0}
const WLV=[["Calm","🍃","#2f9e44"],["Breezy","🌬️","#1c7ed6"],["Windy","💨","#e67700"],["Extreme","💨","#c92a2a"]];
function isSantaAna(w){const wd=w.wind_direction_10m;return wd!=null&&wd>=10&&wd<=110&&(w.wind_speed_10m||0)>=12&&(w.relative_humidity_2m||100)<30}
function showWind(){const el=$("#btnWind");if(!el)return;const w=S.wx&&S.wx.cur;if(!w||w.wind_speed_10m==null){el.classList.add("hidden");return}const L=windLvl(w);
  el.classList.remove("hidden");el.style.setProperty("--wc",WLV[L][2]);el.innerHTML=`<span>${WLV[L][1]}</span><span class="wbars">${[0,1,2,3].map(i=>`<i class="${i<=L?"on":""}" style="height:${5+i*3}px"></i>`).join("")}</span><b>${Math.round(w.wind_speed_10m)}</b>`}
function openWind(){const w=S.wx&&S.wx.cur;if(!w)return;const L=windLvl(w);const ws=w.wind_speed_10m||0,gu=w.wind_gusts_10m||ws,wd=w.wind_direction_10m;const sa=isSantaAna(w);const M=S.lastCalc;const card=$("#card");
  const up=[],down=[];if(M)for(const r of M.res){if(!r.why)continue;for(const [ic,t] of r.why){if(ic==="🍃"){up.push([r,t]);break}if(ic==="💨"||(ic==="🔥"&&/Santa Ana/.test(t))){down.push([r,t]);break}}}
  const Z=M&&M.C.seed;const wsrc=Z?Z.src.filter(c=>c.m==="wind"):[];const wsp=new Map();for(const c of wsrc)for(const [id,n] of c.ids)wsp.set(id,(wsp.get(id)||0)+n);
  const eaters=M?M.res.filter(r=>r.seedF>1&&M.C.seedAt.has(r.id)&&M.C.seedAt.get(r.id).modes.has("wind")):[];
  const PH=[["Small flies, gnats and midges swarm, and mosquitoes are out at dusk","Butterflies, bees and hoverflies fly freely","Young spiders balloon away on silk on warm, still mornings"],
    ["Fluffy seeds start to drift downwind","Butterflies stay low and stick to the sheltered side of shrubs","Dragonflies hunt along hedges and windbreaks"],
    ["Seeds travel far: coyote brush, mugwort and willow fluff can cross whole fields","Small flyers are grounded: look on the sheltered side of hedges, walls and buildings","Gusts tear orb webs; the spiders hide and rebuild in the evening"],
    ["Most flying insects are grounded: check under bark, rocks, leaf litter and lee walls","Seeds and small insects get carried long distances","Branches drop and webs are wrecked"]][L].slice();
  if(sa)PH.push("Santa Ana: hot, dry air from the north-east. Snails, slugs and isopods go deep into cover, and it's fire weather");
  const li=(arr)=>arr.slice(0,8).map(([r,t])=>`<li data-id="${r.id}"><span class="th" style="${thumbCss(r.id)}"></span><b>${esc(sN(r.id))}</b><small>${esc(t)}</small></li>`).join("");
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph migph" style="background:${WLV[L][2]}22">${WLV[L][1]}</div><div class="nm"><h3>${WLV[L][0]} · ${Math.round(ws)} mph</h3><i>${gu>ws+3?`Gusts ${Math.round(gu)} mph · `:""}${wd!=null?`From the ${cmp(wd)} (${Math.round(wd)}°)`:"Direction unknown"}${sa?" · Santa Ana":""}</i>
   <div class="wscale">${WLV.map((v,i)=>`<span class="${i===L?"on":""}" style="--wc:${v[2]}">${v[0]}</span>`).join("")}</div></div></div>
   <ul class="why">${PH.map(t=>`<li><span>${WLV[L][1]}</span><span>${esc(t)}</span></li>`).join("")}<li><span>📏</span><span>Calm under 5 mph · Breezy 5–12 · Windy 12–20 (or gusts over 22) · Extreme over 20 (or gusts over 35). Weather from Open-Meteo, updated every 15 minutes.</span></li></ul>
   ${wsp.size?`<h4 style="margin:12px 0 4px">💨 Seeds riding the wind now</h4><ul class="plist">${[...wsp.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,n])=>`<li data-id="${id}"><span class="th" style="${thumbCss(id)}"></span><b>${esc(sN(id))}</b><small>${esc(sS(id))} · drifting ${cmp(Z.wind.wdir+180)}, about ${Math.round(Math.max(...wsrc.filter(c=>c.ids.has(id)).map(c=>c.to?c.to.d:0)))} m</small></li>`).join("")}</ul>`:""}
   ${eaters.length?`<h4 style="margin:12px 0 4px">🌰 Boosted: seed eaters where wind drops seeds</h4><ul class="plist">${li(eaters.slice(0,6).map(r=>[r,"More likely at the landing zone downwind · "+oddsTxt(r.p).toLowerCase()]))}</ul>`:""}
   ${up.length?`<h4 style="margin:12px 0 4px">⬆️ Boosted by the calm</h4><ul class="plist">${li(up)}</ul>`:""}
   ${down.length?`<h4 style="margin:12px 0 4px">⬇️ Held back by the wind</h4><ul class="plist">${li(down)}</ul>${down.length>8?`<p class="fine">…and ${down.length-8} more.</p>`:""}`:""}
   ${!up.length&&!down.length&&!eaters.length?`<p class="fine">The wind isn't changing any odds around you right now.</p>`:""}`;
  card.classList.remove("hidden");$("#cX").onclick=closeCard}

/* ---------- Micro ecosystem mode: close-up spots around you (rocks, walls, underpasses, tree groups, lights, drains, shores, lawns, flower beds, leaf litter) and what lives in each ---------- */
const MZT={
 rocks:["Rocks and ground cover","Flip rocks, boards and logs slowly, look, then set them back the same way. Check early morning while it's still damp underneath."],
 wall:["Wall, eaves and crevices","Use a flashlight on cracks, gaps under eaves, vents, window frames and the base of the wall where litter piles up."],
 bridge:["Underpass, crevices and shade","Look along the underside, joints and drainage holes: webs, mud nests, roosting moths and crickets."],
 trees:["Group of trees","Check the bark, the undersides of low leaves, galls, and the leaf litter and roots at the base."],
 lamp:["Lights after dark","Come back after dusk: check the light, the wall or pole under it, and the ground below for moths, beetles and the spiders hunting them."],
 drain:["Drain, culvert or ditch","Damp all year: look at the mouth, wet edges and algae for larvae, snails, isopods and flies. Don't go inside pipes."],
 shore:["Pond or creek edge","Scan the reeds and the water surface, then the wet mud and stones along the edge."],
 lawn:["Lawn and open turf","Walk slowly and watch what hops or flies up. Check the edges where the grass meets beds and paths."],
 bloom:["Flowers in bloom","Watch the flowers for a few minutes in sun: visitors come and go. Check under petals for crab spiders."],
 yard:["Your yard or territory","Your own patch: check the same spots often (porch light, wall base, beds, under pots, flowers). Every find here teaches the map what lives in your spot."],
 litter:["Leaf litter and mulch","Scrape the top layer of mulch or leaves aside and look into the damp layer underneath."]};
const MZFIT={rocks:{aG:1.7,aS:1.1,aH:.6,fL:1.5,fG:.6},wall:{aH:1.8,aS:1.5,aN:.8,fL:1.1},bridge:{aH:1.3,aS:1.6,aN:1,aW:.6,fL:.8},trees:{aP:1.5,aS:1.1,aF:.5,aA:.7,fM:1.7,fW:1.3,fL:1.2,fP:1.1},
 lamp:{aN:2.2,aS:.9,aH:.8},drain:{aW:1.6,aG:.9,aH:.5},shore:{aW:2,aF:.7,pR:1.6},lawn:{aO:1.6,aG:.7,aA:.6,fG:1.6},bloom:{aF:2,aA:1.3,aS:.6},litter:{aG:1.6,aP:.4,fG:1.3,fW:1.4},yard:{aH:1.4,aG:1.2,aF:1.4,aP:1.2,aS:1.1,aA:1,aO:1,aN:1,aW:.5,fL:1.2,fG:1.3,fW:1,fM:.8}};
const MZFAM={rocks:"Vaejovidae,Lycosidae,Gnaphosidae,Tenebrionidae,Carabidae,Porcellionidae,Armadillidiidae,Julidae,Geophilidae,Scolopendridae,Formicidae,Rhaphidophoridae,Dysderidae,Zopheridae,Geoplanidae,Antrodiaetidae,Euctenizidae,Theraphosidae",
 wall:"Salticidae,Pholcidae,Theridiidae,Agelenidae,Oecobiidae,Scytodidae,Lepismatidae,Blattidae,Scutigeridae,Sphecidae,Vespidae,Dermestidae,Tineidae,Oecophoridae,Desidae",
 bridge:"Pholcidae,Theridiidae,Araneidae,Sphecidae,Vespidae,Rhaphidophoridae,Gryllidae,Noctuidae,Erebidae,Scutigeridae,Tetragnathidae",
 trees:"Cynipidae,Cerambycidae,Buprestidae,Curculionidae,Aphididae,Cicadellidae,Psyllidae,Membracidae,Coccinellidae,Chrysopidae,Hemerobiidae,Salticidae,Araneidae,Tortricidae,Gracillariidae,Geometridae,Formicidae",
 lamp:"Noctuidae,Erebidae,Geometridae,Crambidae,Pyralidae,Sphingidae,Scarabaeidae,Gryllidae,Theridiidae,Pholcidae,Salticidae,Chironomidae,Culicidae,Tipulidae,Hydropsychidae,Carabidae",
 drain:"Culicidae,Psychodidae,Chironomidae,Ephydridae,Porcellionidae,Armadillidiidae,Helicidae,Agriolimacidae,Limacidae,Milacidae,Oxychilidae,Lumbricidae,Tetragnathidae,Gerridae",
 shore:"Libellulidae,Coenagrionidae,Aeshnidae,Lestidae,Gerridae,Notonectidae,Belostomatidae,Gelastocoridae,Tetragnathidae,Lycosidae,Ephydridae,Chironomidae,Baetidae,Dolichopodidae",
 lawn:"Acrididae,Lycosidae,Formicidae,Gryllidae,Cicadellidae,Bourletiellidae,Hesperiidae,Lycaenidae,Pieridae,Crambidae,Halictidae,Agriolimacidae",
 bloom:"Apidae,Halictidae,Megachilidae,Andrenidae,Colletidae,Syrphidae,Bombyliidae,Nymphalidae,Lycaenidae,Hesperiidae,Pieridae,Thomisidae,Melyridae,Mordellidae,Coccinellidae,Scoliidae,Pompilidae,Sphecidae",
 litter:"Porcellionidae,Armadillidiidae,Trichoniscidae,Julidae,Polydesmidae,Paradoxosomatidae,Forficulidae,Anisolabididae,Staphylinidae,Carabidae,Geophilidae,Lithobiidae,Helicidae,Agriolimacidae,Entomobryidae,Formicidae,Dysderidae"};
MZFAM.yard=[...new Set([MZFAM.wall,MZFAM.litter,MZFAM.bloom,MZFAM.lawn].join(",").split(","))].join(",");
/* your own marked spots (fm_zones) and what the map has learned about each kind of spot from your finds (fm_zl) */
let UZ=LS.get("fm_zones",[]);let COMMS=UZ.filter(u=>u.type==="comm");const ZL=LS.get("fm_zl",{_s:{}});if(!ZL._s)ZL._s={};
const MZFS={};for(const k in MZFAM)MZFS[k]=new Set(MZFAM[k].split(","));
let MZRAW=null;const ZSTICK=[];
function mzRaw(){if(MZRAW)return MZRAW;const R={poly:[],line:[]};if(!map||!map.getSource("ofm"))return R;
  const ring=g=>g.type==="Polygon"?[g.coordinates[0]]:g.type==="MultiPolygon"?g.coordinates.map(p=>p[0]):[];const lines=g=>g.type==="LineString"?[g.coordinates]:g.type==="MultiLineString"?g.coordinates:[];
  const q=L=>{try{return map.querySourceFeatures("ofm",{sourceLayer:L})}catch(e){return []}};const seen=new Set();
  for(const [L,pick] of [["building",()=>"bld"],["landuse",p=>({pitch:"pitch",stadium:"pitch",playground:"play",dam:"dam",commercial:"lot",retail:"lot",school:"lot",parking:"lot",grass:"lawn",cemetery:"lawn"})[p.class]],
    ["landcover",p=>p.class==="rock"?"rock":p.class==="wood"?"wood":p.class==="wetland"?"wet":p.class==="grass"&&["grass","park","recreation_ground","golf_course"].includes(p.subclass)?"lawn":p.class==="grass"&&["garden","allotments"].includes(p.subclass)?"garden":p.class==="grass"&&p.subclass==="scrub"?"scrub":null],
    ["water",p=>["pond","lake","river","reservoir"].includes(p.class)?"water":null],["poi",p=>({playground:"play",parking:"lot",garden:"garden",park:"lawn"})[p.class]]]){
    for(const f of q(L)){const t=pick(f.properties||{});if(!t)continue;for(const o of ring(f.geometry)){if(!o||o.length<4)continue;const k=t+o[0][0].toFixed(5)+o[0][1].toFixed(5)+o.length;if(seen.has(k))continue;seen.add(k);let x=0,y=0;for(const p of o){x+=p[0];y+=p[1]}R.poly.push({t,o,c:[y/o.length,x/o.length]})}}}
  for(const f of q("transportation")){const p=f.properties||{};const t=p.brunnel==="bridge"?"bridge":p.class==="service"&&p.subclass==="parking_aisle"?"lot":null;if(!t)continue;for(const l of lines(f.geometry)){const m=l[Math.floor(l.length/2)];R.line.push({t,l,c:[m[1],m[0]]})}}
  for(const f of q("waterway")){const p=f.properties||{};for(const l of lines(f.geometry)){if(p.brunnel==="tunnel"){for(const e of [l[0],l[l.length-1]])R.line.push({t:"culvert",l:[e],c:[e[1],e[0]],n:p.name||""})}else if(p.class==="drain"||p.class==="ditch")R.line.push({t:"drain",l,c:[l[0][1],l[0][0]],n:p.name||""})}}
  MZRAW=R;return R}
function nearPt(la,lo,pts){let b=null;for(const p of pts){const d=dist(la,lo,p[1],p[0]);if(!b||d<b.d)b={la:p[1],lo:p[0],d}}return b}
function microZones(C,res,ownOnly){const la=S.la,lo=S.lo,R=Math.min(C.R,600);const raw=ownOnly?{poly:[],line:[]}:mzRaw();const Z=[];const mon=C.mon;const lt=lightNow();
  /* a spot found from the map (nearest corner of a wall, middle of a lot...) keeps the place it first appeared at, so it doesn't hop as the map tiles or your position change */
  const add=(type,a,b,r,ev,extra)=>{{const st=ZSTICK.find(s=>s.type===type&&dist(s.la,s.lo,a,b)<Math.max(40,r*2));if(st){a=st.la;b=st.lo}else{ZSTICK.push({type,la:a,lo:b});if(ZSTICK.length>400)ZSTICK.shift()}}if(dist(la,lo,a,b)>R)return;for(const z of Z)if(z.type===type&&dist(z.la,z.lo,a,b)<Math.max(30,r)){z.ev.push(...ev);return}Z.push(Object.assign({type,la:a,lo:b,r,ev:ev.slice(),plants:new Map(),key:"Z"+type+a.toFixed(5)+b.toFixed(5)},extra||{}))};
  // 1. from the map itself: buildings, bridges, culverts, drains, ponds, lots, lawns, gardens, small groves
  const bl=raw.poly.filter(p=>p.t==="bld").map(p=>Object.assign({},p,{n:nearPt(la,lo,p.o)})).filter(p=>p.n.d<=R).sort((a,b)=>a.n.d-b.n.d);
  for(const p of bl.slice(0,4))add("wall",p.n.la,p.n.lo,14,["Building wall on the map"]);
  for(const p of raw.poly){const n=()=>nearPt(la,lo,p.o);
    if(p.t==="dam"||p.t==="rock"){const q=n();if(q.d<=R)add("rocks",q.la,q.lo,25,[p.t==="dam"?"Rock riprap on the dam":"Bare rock on the map"])}
    else if(p.t==="water"||p.t==="wet"){const q=n();if(q.d<=R)add("shore",q.la,q.lo,25,[p.t==="wet"?"Wetland edge on the map":"Open water on the map"])}
    else if(p.t==="lot"||p.t==="pitch"){if(dist(la,lo,p.c[0],p.c[1])<=R)add("lamp",p.c[0],p.c[1],30,[p.t==="pitch"?"Sports field (often lit at night)":"Parking lot or shops with lights"])}
    else if(p.t==="play"||p.t==="garden"){const q=n();if(q.d<=R)add("litter",q.la,q.lo,18,[p.t==="play"?"Playground with wood chips":"Garden beds and mulch"])}
    else if(p.t==="wood"){const q=n();if(q.d<=R)add("litter",q.la,q.lo,22,["Edge of a wooded patch: leaf litter"])}
    else if(p.t==="lawn"){if(dist(la,lo,p.c[0],p.c[1])<=R)add("lawn",p.c[0],p.c[1],30,["Lawn or turf on the map"])}}
  for(const l of raw.line){const q=nearPt(la,lo,l.l);if(!q||q.d>R)continue;
    if(l.t==="bridge")add("bridge",q.la,q.lo,20,["Bridge or overpass on the map"]);else if(l.t==="culvert")add("drain",q.la,q.lo,15,[`Culvert mouth${l.n?" on "+l.n:""}`]);else if(l.t==="drain")add("drain",q.la,q.lo,15,[`Drainage ditch${l.n?" ("+l.n+")":""}`]);else if(l.t==="lot")add("lamp",q.la,q.lo,25,["Parking lot aisle (lit at night)"])}
  const near=obsNear(la,lo,Math.max(R,400));
  if(!ownOnly){
  // 2. from records: tree groups, flowers in bloom, and spots where ground bugs keep turning up under cover
const cells=new Map();const cl=(k,a,b)=>{const key=k+"|"+Math.round(a/.00025)+"|"+Math.round(b/.00025);let c=cells.get(key);if(!c)cells.set(key,c={k,la:0,lo:0,n:0,ids:new Map()});return c};
  for(const [i] of near){const id=OID[i];if(!SP[id])continue;const s=SP[id];const a=OLA[i],b=OLO[i];
    if(s[2]==="p"&&!isIntro(id)){const g=(s[1]||"").split(" ")[0];if(TREES.has(g)){const c=cl("trees",a,b);c.la+=a;c.lo+=b;c.n++;c.ids.set(id,(c.ids.get(id)||0)+1)}
      else if(mshare(id,mon)>=1.1&&s[5]!=="R"){const c=cl("bloom",a,b);c.la+=a;c.lo+=b;c.n++;c.ids.set(id,(c.ids.get(id)||0)+1)}}
    else if(s[2]==="a"&&s[5]==="G"){const c=cl("rocks",a,b);c.la+=a;c.lo+=b;c.n++;c.ids.set(id,(c.ids.get(id)||0)+1)}}
  for(const c of cells.values()){if(c.n<2||(c.k!=="trees"&&c.ids.size<2))continue;const a=c.la/c.n,b=c.lo/c.n;
    const names=[...c.ids.entries()].sort((x,y)=>y[1]-x[1]).slice(0,3).map(([id])=>sN(id));
    const ev=c.k==="trees"?[`${c.n} records of ${names.join(", ")} within about 25 m`]:c.k==="bloom"?[`Flowering now: ${names.join(", ")} (${c.n} records here)`]:[`${c.n} records of ground and under-cover bugs here (${names.join(", ")})`];
    add(c.k,a,b,c.k==="trees"?22:18,ev);const z=Z.find(z=>z.type===c.k&&dist(z.la,z.lo,a,b)<30);if(z&&c.k!=="rocks")for(const [id,n] of c.ids)z.plants.set(id,(z.plants.get(id)||0)+n)}
  }
  // your own plant finds join the tree or flower spots
  for(const [id,arr] of C.mine)if(sK(id)==="p")for(const e of arr){const z=Z.find(z=>(z.type==="trees"||z.type==="bloom")&&dist(z.la,z.lo,e.la,e.lo)<30);if(z)z.plants.set(id,(z.plants.get(id)||0)+2)}
  // 3. keep the closest dozen and a half, no more than 4 of a kind
  for(const z of Z)z.d=dist(la,lo,z.la,z.lo);Z.sort((a,b)=>a.d-b.d);const per={};const out=[];for(const z of Z){per[z.type]=(per[z.type]||0)+1;if(per[z.type]>4)continue;out.push(z);if(out.length>=18)break}
  // 3b. spots you marked yourself: always shown nearby, they replace an automatic spot of the same kind on top of them, and pick up the plants inside
  const near0=near;for(const u of UZ){if(!MZT[u.type])continue;const d=dist(la,lo,u.la,u.lo);if(d>Math.max(R*1.5,400))continue;for(let i=out.length-1;i>=0;i--)if(out[i].type===u.type&&dist(out[i].la,out[i].lo,u.la,u.lo)<Math.max(30,u.r)||u.mt&&out[i].type===u.mt&&dist(out[i].la,out[i].lo,u.la,u.lo)<5)out.splice(i,1);
    const z={type:u.type,la:u.la,lo:u.lo,r:u.r,ev:[u.name?"Your spot: "+u.name:"A spot you marked"],plants:new Map(),key:"U"+u.id,own:u,d};
    for(const [i] of near0){const id=OID[i];if(sK(id)!=="p"||isIntro(id))continue;if(dist(u.la,u.lo,OLA[i],OLO[i])<=u.r+8)z.plants.set(id,(z.plants.get(id)||0)+1)}
    for(const [id,arr] of C.mine)if(sK(id)==="p"||sK(id)==="f")for(const e of arr)if(dist(u.la,u.lo,e.la,e.lo)<=u.r+8)z.plants.set(id,(z.plants.get(id)||0)+2);out.push(z)}
  // 3c. learning: your finds and "not here" taps inside a spot count for that spot, and teach the map about every spot of that kind
  let zlCh=false;for(const z of out){z.mine=new Map();z.miss=new Map();z.added=new Set(z.own&&z.own.sp?z.own.sp.filter(x=>SP[x]):[]);for(const e of LOG){if(!SP[e.id])continue;if(dist(z.la,z.lo,e.la,e.lo)>z.r+12)continue;const m=e.miss?z.miss:z.mine;m.set(e.id,(m.get(e.id)||0)+(e.miss?missW(e):1));
    if(!e.miss){const k=e.t+"|"+e.id+"|"+z.type;if(!ZL._s[k]){ZL._s[k]=1;zlAdd(z,e.id);zlCh=true}}}
    if(z.own&&window.NGPM)try{NGPM.zone(z)}catch(e){}
    if(z.own)for(const id of z.added){const k="add|"+z.own.id+"|"+id+"|"+z.type;if(!ZL._s[k]){ZL._s[k]=1;zlAdd(z,id);zlCh=true}}}
  if(zlCh)LS.set("fm_zl",ZL);
  // 4. what lives in each: habitat group fit, families known for that spot, hosts among its plants, records inside it, and time of day for lights
  const top=res.filter(r=>r.p>=.04).slice(0,500);const night=lt!=="day";const inZ=new Map();
  const loc=new Map();for(const z of out){const rr=z.r+12;const ids=new Map(),k60=new Map();for(const [i] of near){const d=dist(z.la,z.lo,OLA[i],OLO[i]);if(d>90)continue;const id=OID[i];if(d<=rr)ids.set(id,(ids.get(id)||0)+1);k60.set(id,(k60.get(id)||0)+Math.exp(-Math.pow(d/55,2)))}inZ.set(z,ids);loc.set(z,k60)}
  const used=new Map();
  const byId=new Map(res.map(r=>[r.id,r]));
  for(const z of out){const ids=inZ.get(z),k60=loc.get(z);const fit=MZFIT[z.type];const L=[];const zl=ZL[z.type]||{};
    const pool=top.slice();for(const id of [...z.mine.keys(),...z.added]){const r=byId.get(id);if(r&&!pool.includes(r))pool.push(r)}
    for(const r of pool){const id=r.id;const s=SP[id];const k=s[2];let f=fit[k+s[5]]||(k==="p"?0:.15);if(MZFS[z.type].has(s[4]))f=Math.max(f,1)*1.6;
      let host=null;if(z.plants.size)for(const [hid,rel] of (s[9]||[]))if(z.plants.has(hid)){host=[hid,rel];break}if(host)f=Math.max(f,.8)*2.2;
      if(z.own&&(z.own.no||[]).includes(+id))continue;const added=z.added.has(id);const mineN=(z.mine.get(id)||0)+(added?1:0),missN=z.miss.get(id)||0;const here=(ids.get(id)||0)+2*mineN;if(here)f=Math.max(f,.6)*(1+.6*Math.min(4,here));
      if(r.tF){const tz=terrPtFac(id,z.la,z.lo)/r.tF;if(Math.abs(tz-1)>.03)f*=Math.max(.75,Math.min(1.33,tz))}const lz=zlCarry(z,id,r,f);if(lz)f*=1+.3*Math.min(4,lz);if(missN)f*=Math.pow(.6,Math.min(4,missN));if(z.own&&mineN)f=Math.max(f,1.2);
      if(z.type==="lamp"){const nf=s[7]&12;f*=nf?(night?1.6:.9):(night?.5:.8)}
      if(k==="p"&&z.type!=="shore"&&!(z.own&&mineN))continue;const weak=f<.45&&!here;if(weak&&!z.own)continue;const lk=k60.get(id)||0;const rep0=used.get(z.type+"|"+id)||0;const v=f*(.55*r.p+.6*(1-Math.exp(-.8*lk)))*(rep0?Math.pow(.6,rep0):1);if(v<.06&&!z.own)continue;L.push({r,v,host,here,mineN,lz,added,weak:weak||v<.06})}
    if(z.own){z.addL=[...z.added].map(id=>({id,r:byId.get(id)||null,mineN:z.mine.get(id)||0}));{let H=null;try{H=window.NGPM&&NGPM.zoneP?NGPM.zoneP(z.own.id):null}catch(e){}if(H){for(const o of z.addL)o.hp=H[o.id];for(const o of L)o.hp=H[o.r.id]}}for(let i=L.length-1;i>=0;i--)if(z.added.has(L[i].r.id))L.splice(i,1)}
    L.sort((a,b)=>(a.weak?1:0)-(b.weak?1:0)||b.v-a.v);z.sp=z.own?L.filter(o=>!o.weak).slice(0,10):L.slice(0,10);if(z.own&&z.sp.length<5)z.sp=z.sp.concat(L.filter(o=>o.weak).slice(0,5-z.sp.length));for(const o of z.sp){const k2=z.type+"|"+o.r.id;used.set(k2,(used.get(k2)||0)+1)}z.rich=L.slice(0,10).reduce((a,o)=>a+o.v,0)}
  return out.filter(z=>z.sp.length||z.own)}
/* what one kind of spot has learned: per species, how often, on which ground, and from which spot */
function zlAdd(z,id){const T=ZL[z.type]||(ZL[z.type]={});let o=T[id];if(typeof o!=="object"||!o)o=T[id]={n:+o||0,h:{},z:{}};const hk=habAt(z.la,z.lo);o.n++;o.h[hk]=(o.h[hk]||0)+1;o.z[z.key]=(o.z[z.key]||0)+1}
const ZBUILT=new Set(["res","urban","garden","park","campus","cemetery","golf","nursery","farm","channel"]);
/* learning carries over to another spot of the same kind only when that spot passes the same checks as any other prediction:
   the species fits this ground (habitat fit, with what the map has learned), fits how built-up it is, and is active now
   (season, time of day, weather and the rest are already in r.p). Learning from the same ground counts fully, other ground much less. */
function zlCarry(z,id,r,f0){const o=(ZL[z.type]||{})[id];if(!o)return 0;let n=0,nh=0;
  if(typeof o==="number"){n=o*.5}else{const own=o.z[z.key]||0;n=o.n-own;const hk=habAt(z.la,z.lo);nh=Math.max(0,(o.h[hk]||0)-own)}
  if(n<=0)return 0;if(f0<.45)return 0;if(!r||r.p<.04)return 0;
  const hk=habAt(z.la,z.lo);const hf=habFit(id,{mix:{[hk]:1}});if(hf<.75)return 0;const bf=builtF(id,ZBUILT.has(hk)?1:0);if(bf<.8)return 0;
  return nh+.3*(n-nh)}
const grRow=k=>{const g=window.NGN&&NGN.grp&&NGN.grp(k);if(!g)return "";const i=g.ids.find(i=>SP[i]&&thumbCss(i));return `<li class="xg"><span class="th" style="${i?thumbCss(i):""};filter:saturate(.7);outline:2px dashed #b88a45;outline-offset:-2px"></span><b>${esc(g.name)}</b><small>Kind not known yet</small><button type="button" class="xsp" data-k="${esc(k)}" aria-label="Take ${esc(g.name)} off this spot">✕</button></li>`};
function addedListHTML(L,id0,gr){L=L||[];gr=gr||[];if(!L.length&&!gr.length)return "";return `<h4 style="margin:12px 0 4px">Species you added</h4><ul class="plist">${L.map(o=>{const id=o.id;return `<li data-id="${id}"><span class="th" style="${thumbCss(id)}"></span><b>${esc(sN(id))}</b><small>${o.hp?esc(seeTxt(o.hp.p))+" · "+Math.round(o.hp.p*100)+"%":o.r?esc(seeTxt(o.r.p))+" · "+Math.round(o.r.p*100)+"%":"Out of season or not active now"}${o.hp?` · seen ${o.hp.s.seen} of ${o.hp.s.chk} time${o.hp.s.chk>1?"s":""} you looked`:o.mineN?` · found here ${o.mineN===1?"once":o.mineN+" times"}`:""}</small>${gr.own?`<button type="button" class="xsp" data-i="${id}" aria-label="Take ${esc(sN(id))} off this spot">✕</button>`:""}</li>`}).join("")}${gr.map(grRow).join("")}</ul>`}
function microEl(z){const el=document.createElement("div");el.className="microm";const img=document.createElement("img");img.alt=MZT[z.type][0];img.src=window.FM3D.icon("mz_"+z.type);el.appendChild(img);
  const n=document.createElement("span");n.className="n";n.textContent=z.sp.length;el.appendChild(n);el.addEventListener("click",e=>{e.stopPropagation();openMicro(z)});return el}
function spotBest(z){const L=(z.sp||[]).slice(0,8).map(o=>[hourAct(o.r.id),o.r.p]).filter(x=>x[0]);if(L.length<2)return "";
  const H=L[0][0].map((h,i)=>({t:h.t,pp:h.pp,f:L.reduce((a,x)=>a+(x[0][i]?x[0][i].f*x[1]:0),0)/L.reduce((a,x)=>a+x[1],0)}));const p=L.reduce((a,x)=>a+x[1],0)/L.length;return bestHTML(H,p,"Odds for this spot's species")}
function openMicro(z){const card=$("#card");const T=MZT[z.type];const night=lightNow()!=="day";
  const ev=[...new Set(z.ev)].slice(0,4);
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph migph" style="background:#eef3e8"><img src="${window.FM3D.icon("mz_"+z.type)}" style="width:62px;height:62px"></div><div class="nm"><h3>${esc(T[0])}</h3><i>${Math.round(z.d)} m away · about ${Math.round(z.r*2)} m across</i><div><span class="pill" style="background:#5c7f3a;color:#fff">Micro spot</span></div></div></div>
   <ul class="why">${ev.map(t=>`<li><span>📍</span><span>${esc(t)}</span></li>`).join("")}${z.plants.size&&z.type!=="rocks"?`<li><span>🌱</span><span>${esc("Plants here: "+[...z.plants.keys()].slice(0,5).map(sN).join(", "))}</span></li>`:""}${z.type==="lamp"&&!night?`<li><span>🌙</span><span>Best after dark: the list leans on night-active species.</span></li>`:""}</ul>
   <div class="tip">🔎 ${esc(T[1])}</div>${spotBest(z)}
   <h4 style="margin:12px 0 4px">Likely in this spot</h4><ul class="plist">${z.sp.map(o=>{const id=o.r.id;const why=o.added&&!(o.mineN>1)?"you added it to this spot":o.here?`logged ${o.here===1?"once":o.here+" times"} right here`:o.host?`${({host:"feeds on",gall:"galls on",nectar:"visits",seed:"eats seeds of",hunt:"hunts on",near:"lives near",myco:"grows with",decay:"breaks down"})[o.host[1]]||"uses"} ${sN(o.host[0])} here`:MZFS[z.type].has(SP[id][4])?"typical of spots like this":"fits this kind of spot";
     return `<li data-id="${id}"><span class="th" style="${thumbCss(id)}"></span><b>${esc(sN(id))}</b><small>${esc(why)} · ${esc((o.here||o.added||o.r.p<.28?seeTxt:oddsTxt)(o.hp?o.hp.p:o.r.p).toLowerCase())}</small></li>`}).join("")}</ul>
   <p class="fine">Spots come from the map (buildings, bridges, culverts, lots, water, lawns, gardens) and from where iNaturalist records cluster (tree groups, flowers in bloom, under-cover bugs). Species lists use the same odds as the bubbles, weighted for this kind of spot.</p>`;
  card.classList.remove("hidden");$("#cX").onclick=closeCard}

/* ---------- alerts: a rare species you've never logged is active or near-certain inside your radius ---------- */
const ALERTED=LS.get("fm_alerted",{});const ARROW=new Set(LS.get("fm_arrow",[]));let alertQ=[],alertOn=null,alertT=0;
function regionN(id){let n=0;for(const a of F.areas){const r=F.rec[a.k][id];if(r)n+=r[0]}return n}
function everFound(id){if(LOG.some(e=>e.id===id&&!e.miss))return true;try{const P=window.parent&&window.parent.__FJ;if(P&&P.isFound)return P.isFound(id,"all")}catch(e){}try{return JSON.parse(localStorage.getItem("fj-geo-finds")||"[]").some(g=>g.id===id)}catch(e){return false}}
function checkAlerts(C){if(S.custom||S.scout||S.f.alerts===0)return;const now=tnow();const R=C.R;
  for(const b of S.bub){const id=b.id;if(!id||b.d>R||b.mine)continue;if(!(b.live||b.col==="blue"||(b.r&&b.r.p>=.6)))continue;
    const n=regionN(id);if(n>25&&!(b.live&&n<=60))continue;if(ALERTED[id]&&now-ALERTED[id]<20*3600e3)continue;if(everFound(id))continue;
    ALERTED[id]=now;ARROW.add(id);alertQ.push({b,n});if(alertQ.length>=3)break}
  const day=new Date(now).toDateString();const HA=LS.get("fm_huntal",{});if(HA.d!==day){HA.d=day;HA.ids=[]}
  // just seen: a fresh iNaturalist sighting (blue, last 12 h) inside your radius, once per sighting
  for(const b of S.bub.filter(x=>x.live&&x.d<=R).sort((x,y)=>y.o.t-x.o.t)){const k=b.key;if(HA.ids.includes(k)||(b.id&&alertQ.some(q=>q.b.id===b.id)))continue;HA.ids.push(k);if(b.id)ARROW.add(b.id);alertQ.push({b,live:1});if(alertQ.length>=3)break}LS.set("fm_huntal",HA);
  LS.set("fm_alerted",ALERTED);LS.set("fm_arrow",[...ARROW]);if(alertQ.length){drawMarkers();if(!alertOn)nextAlert()}}
function nextAlert(){const a=alertQ.shift();const el=$("#alertBar");if(!a){alertOn=null;el.classList.remove("show");return}alertOn=a;const b=a.b,id=b.id;const nm=id?sN(id):(b.o&&b.o.n)||"Something";const thumb=id?(thumbCss(id)||""):b.o&&b.o.ph?`background-image:url('${b.o.ph.replace(/'/g,"")}')`:"";
  const sub=b.live?`Seen ${ago(b.o.t)}, ${Math.round(b.d)} m away`:`${b.r?Math.round(b.r.p*100)+"% likely":"Likely"} here now, ${Math.round(b.d)} m away`;
  el.classList.toggle("hunt",!!a.live);el.innerHTML=`<span class="ath" style="${thumb}"></span><div class="atx"><small>${a.live?"🔵 Just seen nearby":(a.n<=8?"Rare":"Uncommon")+" nearby · new for you"}</small><b>${esc(nm)}</b><i>${esc(sub)}</i></div><button class="ax" aria-label="Dismiss">✕</button><div class="atime"></div>`;
  el.classList.add("show");const tm=el.querySelector(".atime");tm.style.transition="none";tm.style.transform="scaleX(1)";requestAnimationFrame(()=>requestAnimationFrame(()=>{tm.style.transition="transform 10s linear";tm.style.transform="scaleX(0)"}));
  const dismiss=()=>{clearTimeout(alertT);el.classList.remove("show");setTimeout(nextAlert,400)};
  const go=()=>{clearTimeout(alertT);el.classList.remove("show");S.follow=false;map.resize();map.easeTo({center:[b.dlo!=null?b.dlo:b.lo,b.dla!=null?b.dla:b.la],zoom:Math.max(map.getZoom(),16.5)});setTimeout(()=>{alertOn=null;alertQ=[]},300)};
  el.onclick=e=>{if(e.target.closest(".ax"))dismiss();else go()};
  // map running in the background of the journal: show the same alert on whatever screen is open
  try{const P=window.parent;if(P!==window&&P.fjMapHidden&&P.fjMapHidden())P.fjAlert(el.innerHTML,!!a.live,go,dismiss)}catch(e){}
  clearTimeout(alertT);alertT=setTimeout(()=>{el.classList.remove("show");setTimeout(nextAlert,500)},10000)}
function arrowOff(id){if(ARROW.delete(id)){LS.set("fm_arrow",[...ARROW]);const m=[...MK.entries()].find(([k])=>k.startsWith("S"+id+"|"));if(m)m[1].getElement().classList.remove("alerted")}}
/* ---------- weekly recap ---------- */
// per-week record of what fed the map from outside (fresh sightings, 30-day records) and how much habitat learning it had at the start
function wkSrc(w0){const A=LS.get("fm_wksrc",{});const k=String(w0||weekStart(tnow()));if(!A[k]){A[k]={live:[],near:[],hl0:hlCount(),pulls:0};const ks=Object.keys(A).sort();while(ks.length>6)delete A[ks.shift()];LS.set("fm_wksrc",A)}return [A,k]}
function hlCount(){let n=0;for(const v of Object.values(HL.sp))if(Object.values(v).reduce((a,b)=>a+b,0)>=5)n++;return n}
function wkNote(kind,list){try{const [A,k]=wkSrc();const W=A[k];const set=new Set(W[kind]);for(const o of list)if(o&&o.oid)set.add(o.oid);W[kind]=[...set].slice(-3000);W.pulls++;LS.set("fm_wksrc",A)}catch(e){}}
function weekStats(t0,t1){const L=LOG.filter(e=>e.t>=t0&&e.t<t1);const found=L.filter(e=>!e.miss&&!e.dup);const pred=L.filter(e=>!e.custom);const ok=pred.filter(e=>!e.miss).length;
  const before=new Set(LOG.filter(e=>e.t<t0&&!e.miss).map(e=>e.id));const newS=[...new Set(found.map(e=>e.id))].filter(id=>!before.has(id));
  const byA={};for(const e of found){const a=areaFor(e.la,e.lo);const k=a?(F.areas.find(x=>x.k===a)||{}).name:"Between your areas";byA[k]=(byA[k]||0)+1}
  const byD={};for(const e of found){const d=new Date(e.t).toLocaleDateString([], {weekday:"long"});byD[d]=(byD[d]||0)+1}
  const kinds={a:0,p:0,f:0};for(const e of found)kinds[sK(e.id)==="a"?"a":sK(e.id)]++;
  return {found,newS,acc:pred.length?Math.round(ok/pred.length*100):null,pred:pred.length,top:Object.entries(byA).sort((a,b)=>b[1]-a[1])[0],day:Object.entries(byD).sort((a,b)=>b[1]-a[1])[0],kinds,photos:found.filter(e=>e.ph).length}}
function weekStart(t){const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()}
function openWeek(prev){const card=$("#card");const w0=weekStart(tnow())-(prev?7*864e5:0);const W=weekStats(w0,w0+7*864e5);const P=weekStats(w0-7*864e5,w0);
  const rng=`${new Date(w0).toLocaleDateString([], {month:"short",day:"numeric"})} to ${new Date(w0+6*864e5).toLocaleDateString([], {month:"short",day:"numeric"})}`;
  const dlt=(a,b)=>a>b?` <small class="up">▲${a-b}</small>`:a<b?` <small class="dn">▼${b-a}</small>`:"";
  card.innerHTML=`<button class="x cx" id="cX">✕</button><h3 style="margin:0 0 2px">📅 ${prev?"Last week":"Your week"}</h3><p class="fine" style="margin:0 0 8px">${rng}</p>
   <div class="accg"><div><b>${W.found.length}${dlt(W.found.length,P.found.length)}</b><span>finds</span></div><div><b>${W.newS.length}</b><span>new species for you</span></div><div><b>${W.acc==null?"–":W.acc+"%"}</b><span>of map bubbles you checked were there (${W.pred})</span></div></div>
   <div class="accg"><div><b>${W.kinds.a}</b><span>bugs</span></div><div><b>${W.kinds.p}</b><span>plants</span></div><div><b>${W.kinds.f}</b><span>fungi</span></div></div>
   <ul class="why">${W.top?`<li><span>📍</span><span>Best spot: ${esc(W.top[0])} (${W.top[1]} finds)</span></li>`:""}${W.day?`<li><span>🗓️</span><span>Best day: ${esc(W.day[0])} (${W.day[1]})</span></li>`:""}${W.photos?`<li><span>📷</span><span>${W.photos} camera ID${W.photos>1?"s":""} saved</span></li>`:""}${!W.found.length?`<li><span>🌱</span><span>No map finds yet${prev?" that week":" this week"}. Tap Found it on a bubble or log a pin to start.</span></li>`:""}</ul>
   ${W.newS.length?`<h4 style="margin:10px 0 4px">New for you</h4><ul class="plist">${W.newS.slice(0,12).map(id=>`<li data-id="${id}"><span class="th" style="${thumbCss(id)}"></span><b>${esc(sN(id))}</b><small>${esc(sS(id))}</small></li>`).join("")}</ul>`:""}
   ${learnHTML(w0,W,P)}${calHTML()}
   <div class="cact"><button class="btn ghost" id="wkSw">${prev?"This week":"Last week"}</button></div>`;
  card.classList.remove("hidden");$("#cX").onclick=closeCard;$("#wkSw").onclick=()=>openWeek(!prev)}
function calHTML(){const C=calCurve();const rows=C.bins.filter(b=>b.n>=1);if(!rows.length)return "";
  const st=C.N<12?`Needs ${Math.ceil(12-C.N)} more Found it / Not here checks before it starts adjusting the odds.`:`Adjusting the odds at ${Math.round(Math.min(1,C.N/60)*100)}% strength (full strength after 60 checks).`;
  return `<h4 style="margin:12px 0 4px">⚖️ Are the percentages honest?</h4><p class="fine" style="margin:0 0 6px">When the map said a range, how often the species was really there. ${st}</p><div class="calg">${rows.map(b=>{const r=Math.round(b.raw*100),lo=Math.round(b.lo*100),hi=Math.round(b.hi*100);const n=Math.round(b.n*10)/10;
   return `<div class="calr"><span>Said ${lo}–${hi}%</span><span class="calb"><i style="left:${lo}%;width:${hi-lo}%"></i><b style="left:${Math.min(98,r)}%"></b></span><span>${r}% <small>(${n})</small></span></div>`}).join("")}</div>`}
function learnHTML(w0,W,P){const t1=w0+7*864e5;const inW=e=>e.t>=w0&&e.t<t1;const rows=[];
  // accuracy trend
  const allPred=LOG.filter(e=>!e.custom&&e.t<t1);const allAcc=allPred.length?Math.round(allPred.filter(e=>!e.miss).length/allPred.length*100):null;
  if(W.acc!=null){const d=P.acc!=null?W.acc-P.acc:null;rows.push(["🎯",`Bubble accuracy: ${W.acc}% of the bubbles you checked were there${d==null?"":d===0?", same as last week":`, ${d>0?"up":"down"} ${Math.abs(d)} points from ${P.acc}% last week`}${allAcc!=null?`. All-time: ${allAcc}% over ${allPred.length} checks`:""}`])}
  const pins=LOG.filter(e=>e.custom&&e.p!=null&&inW(e));if(pins.length)rows.push(["📌",`The map already expected ${Math.round(pins.filter(e=>e.p>=.28).length/pins.length*100)}% of your own finds this week (${pins.length} pin${pins.length>1?"s":""})`]);
  // your input
  const fb=LOG.filter(e=>!e.custom&&inW(e));const sp=new Set(fb.map(e=>e.id));if(fb.length)rows.push(["✅",`${fb.filter(e=>!e.miss).length} Found it and ${fb.filter(e=>e.miss).length} Not here taps re-weighted the odds for ${sp.size} species at those spots`]);
  const pf=LOG.filter(e=>!e.miss&&inW(e)&&(sK(e.id)==="p"||sK(e.id)==="f"));if(pf.length){const ids=new Set(pf.map(e=>e.id));let n=0;for(const [id,s] of Object.entries(SP))if(sK(+id)==="a"&&(s[9]||[]).some(h=>ids.has(h[0])))n++;rows.push(["🌱",`${pf.length} plant or fungus find${pf.length>1?"s":""} now boost ${n} bugs that feed on, visit or live with them nearby`])}
  const hf=HFIX.filter(inW);if(hf.length)rows.push(["🗺️",`${hf.length} habitat check${hf.length>1?"s":""} (${hf.filter(e=>e.ok).length} confirmed, ${hf.filter(e=>!e.ok).length} corrected) fixed the ground under those spots`]);
  const pl=PLOG.filter(inW);if(pl.length)rows.push(["🌿",`${pl.length} plant patch${pl.length>1?"es":""} confirmed or removed`]);
  const iv=LS.get("fm_invmine",[]).filter(inW);if(iv.length)rows.push(["⚠️",`${iv.length} invasive patch${iv.length>1?"es":""} you marked`]);
  let gj=0;try{gj=JSON.parse(localStorage.getItem("fj-geo-finds")||"[]").filter(g=>g.t>=w0&&g.t<t1).length}catch(e){}if(gj)rows.push(["📓",`${gj} species-list check-off${gj>1?"s":""} with GPS taught the map where those species live`]);
  // other sources
  const A=LS.get("fm_wksrc",{})[String(w0)];if(A){if(A.live.length)rows.push(["🔵",`${A.live.length} fresh iNaturalist sightings (last 12 h) pulled in this week`]);if(A.near.length)rows.push(["📈",`${A.near.length} recent records near you fed the 30-day trend boost`]);
    const hl=hlCount();if(hl>A.hl0)rows.push(["🧠",`Habitat learning now covers ${hl} species (up ${hl-A.hl0} this week), from your finds and the records in view`])}
  if(!rows.length)return "";return `<h4 style="margin:12px 0 4px">🧠 How the map improved</h4><ul class="why">${rows.map(r=>`<li><span>${r[0]}</span><span>${esc(r[1])}</span></li>`).join("")}</ul>`}
function weekNudge(){const w0=weekStart(tnow());if(LS.get("fm_wk",0)>=w0)return;LS.set("fm_wk",w0);const W=weekStats(w0-7*864e5,w0);if(!W.found.length)return;
  const el=$("#alertBar");if(alertOn)return;el.innerHTML=`<span class="ath wk">📅</span><div class="atx"><small>Last week on the map</small><b>${W.found.length} finds, ${W.newS.length} new for you</b><i>Tap to see your recap</i></div><button class="ax" aria-label="Dismiss">✕</button><div class="atime"></div>`;
  el.classList.add("show");const tm=el.querySelector(".atime");requestAnimationFrame(()=>requestAnimationFrame(()=>{tm.style.transition="transform 10s linear";tm.style.transform="scaleX(0)"}));
  el.onclick=e=>{clearTimeout(alertT);el.classList.remove("show");if(!e.target.closest(".ax"))openWeek(true)};alertT=setTimeout(()=>el.classList.remove("show"),10000)}
/* ---------- drawing ---------- */
const MK=new Map();let meM=null;
function bubEl(b){const el=document.createElement("div");const id=b.id;
  const cls=["bub",b.col];if(b.ring)cls.push(b.ring==="blue"?"rb":b.ring==="red"?"rr":"rg");if(b.live)cls.push("live");if(b.mine&&b.mine.custom)cls.push("mypin");if(id&&ARROW.has(id))cls.push("alerted");if(id&&S.mode==="hunt"&&isTgt(id))cls.push(TGT.hunt.has(id)?"tgt":"tgc");if(S.drive)cls.push("lg");else if(b.small||(b.col==="grey"&&!b.ring))cls.push("sm");el.className=cls.join(" ");
  const css=id&&thumbCss(id);const src=css?((css.match(/url\("?([^")]+)"?\)/)||[])[1]||"").replace(/\?r=\d+$/,""):b.o&&b.o.ph?b.o.ph:null;const em=`<span class="em">${id?gEm(id):"❔"}</span>`;
  const put=()=>{if(css)el.style.cssText+=";"+thumbCss(id);else el.style.backgroundImage=`url("${b.o.ph.replace(/"/g,"")}")`;const e=el.querySelector(".em");if(e)e.remove()};
  if(!src)el.innerHTML=em;else if(imgOK(src))put();else{el.innerHTML=em;imgWait(src,ok=>{if(ok)put()})}
  el.title=id?sN(id):(b.o?b.o.n:"");el.addEventListener("click",e=>{e.stopPropagation();if(id)arrowOff(id);if(b.pin||(b.mine&&b.mine.custom))openMine(b);else openBubble(b)});return el}
/* the 3D icons stand on a little ground disc; put the middle of that disc (not the image's edge) on the marker's spot, so the icon doesn't drift over the ground as you zoom.
   Rows of the disc's widest line out of 128, measured from fm3d.js v9 icons. */
const GROUNDY={tree:100,shrub:83,flower:79,grass:83,brome:83,reed:95,aquatic:70,cactus:92,mushroom:77,lichen:76,mz_yard:73,mz_lamp:95,mz_lawn:70,mz_tree:79,mz_water:79,mz_garden:79,mz_rocks:74,mz_wall:86};
function mkOff(o){if(o.type&&!o.nest&&!(o.sp&&o.ev)){const g=GROUNDY[o.type]||82;return [0,Math.round((128-g)/128*56)]}if(o.sp&&o.ev){const g=GROUNDY["mz_"+o.type]||80;return [0,Math.round((128-g)/128*58)]}return [0,0]}
function plantEl(p){const el=document.createElement("div");el.className="plantm"+(p.n?"":" dim");const img=document.createElement("img");img.alt=PTN[p.type]||"";img.src=window.FM3D.icon(p.type);el.appendChild(img);
  if(p.sp.size>1){const n=document.createElement("span");n.className="n";n.textContent=p.sp.size;el.appendChild(n)}
  const sz=p.n?Math.min(64,40+p.sp.size*3):36;el.style.width=el.style.height=sz+"px";el.addEventListener("click",e=>{e.stopPropagation();openPlant(p)});return el}
function drawMarkers(){layout();const want=new Map();for(const b of S.bub)want.set(b.key+"|"+b.col+"|"+(b.ring||"")+"|"+(S.drive?1:0)+(b.small?"s":"")+(S.mode==="hunt"?"h":"")+(ARROW.has(b.id)?"a":""),b);for(const p of S.plants)if(!p.hide)want.set(p.key+"|"+p.type+"|"+p.sp.size,p);for(const q of S.nests||[])if(!q.hide)want.set(q.key+"|"+q.visits,q);for(const z of S.micro||[])if(!z.hide)want.set(z.key+"|"+z.sp.length,z);for(const t of S.traps||[])want.set(t.key+"|"+t.trap.type+"|"+(t.due?1:0),t);
  for(const [k,m] of MK)if(!want.has(k)){m.remove();MK.delete(k)}
  for(const [k,o] of want){const ll=[o.dlo!=null?o.dlo:o.lo,o.dla!=null?o.dla:o.la];const old=MK.get(k);if(old){if(!old._drag)old.setLngLat(ll);old.getElement().style.display=o.zhide?"none":"";continue}
    const el=o.trap?trapEl(o):o.sp&&o.ev?microEl(o):o.nest?nestEl(o):o.type?plantEl(o):bubEl(o);if(o.own||(o.type&&o.mine&&!(o.sp&&o.ev)))el.classList.add("ownm");{const nm=(o.type||o.nest||o.sp&&o.ev||o.pin)?mnOf(o):null;if(nm&&nm.name){const lb=document.createElement("span");lb.className="mlab";lb.textContent=nm.name;el.appendChild(lb)}}const m=new maplibregl.Marker({element:el,anchor:o.type||o.nest?"bottom":"center",offset:mkOff(o),pitchAlignment:"viewport",rotationAlignment:"viewport"}).setLngLat(ll).addTo(map);if(o.zhide)el.style.display="none";MK.set(k,m)}trkSync(want);/* a project started on one of these markers lives on it */try{if(window.NGPM)NGPM.marks(MK)}catch(e){}}
function drawMe(){if(!map)return;if(!meM){const el=document.createElement("div");el.className="mew";el.innerHTML=`<div class="cone" style="display:none"></div><div class="me${S.demo?" demo":""}"></div>`;meM=new maplibregl.Marker({element:el,rotationAlignment:"map",pitchAlignment:"map"}).setLngLat([S.lo,S.la]).addTo(map);paintHead()}else meM.setLngLat([S.lo,S.la]);trackPaint()}
function drawRadius(la,lo,R){const ring=[];for(let i=0;i<=64;i++){const p=offset(la,lo,R,i/64*2*Math.PI);ring.push([p[1],p[0]])}const src=map.getSource("rad");if(src)src.setData({type:"Feature",properties:{},geometry:{type:"Polygon",coordinates:[ring]}})}
/* ---------- cards ---------- */
/* for a species already known to live at a spot: only says how likely you are to see it right now, never that it is "unlikely" there */
function seeTxt(p){return p>=.75?"Very likely to see now":p>=.5?"Likely to see now":p>=.28?"You might see it now":"You may not see it right now"}
function oddsTxt(p){return p>=.75?"Very likely":p>=.5?"Likely":p>=.28?"Possible":"Unlikely now"}
function closeCard(){const pb=$("#pidbg");if(pb)pb.remove();drEnd();$("#card").classList.add("hidden");$("#card").innerHTML=""}
/* ---------- a find in progress survives a reload: the open sheet (place, photo, species, note, ticks) is kept on the phone until you save it or close it.
   The details sit in localStorage under ng-fdraft (not synced, not in backups) and the photo in its own cache. ---------- */
const DRK="ng-fdraft",DRC="fm-draft";let DR=null,camPend=0;
const drKey=()=>new URL("draft.jpg",location.href).href;
function drSave(){if(DR){DR.u=Date.now();LS.set(DRK,DR)}}
function drBegin(k,la,lo,o,P){const p=DR&&DR.la===la&&DR.lo===lo?DR:null;if(P&&!P.t)P.t=tnow();
  DR=Object.assign({k,la,lo,t:P?P.t:p?p.t:tnow(),late:p&&p.late?1:0,n:p&&p.n||0,f:{}},o);
  if(P){DR.P={t:P.t,ft:P.ft||0,old:!!P.old,stage:P.stage||null,lk:P.lk||null,camTop:P.camTop||null,rk:P.rk||null};if(P.roll)Object.assign(DR.P,{roll:1,nd:P.nd,src:P.src,wset:P.wset||0});
    if(!P.kept&&P.blob){P.kept=1;caches.open(DRC).then(c=>c.put(new Request(drKey()),new Response(P.blob,{headers:{"content-type":"image/jpeg"}}))).catch(()=>{})}}
  drSave()}
function drEnd(){if(!DR)return;const ph=!!DR.P;DR=null;try{localStorage.removeItem(DRK)}catch(e){}if(ph)caches.open(DRC).then(c=>c.delete(new Request(drKey()))).catch(()=>{})}
/* a find brought back later keeps the time you started it */
function drTime(){return DR&&DR.late?DR.t:tnow()}
function drField(e){const el=e.target;if(!DR||!el.id||!/^(INPUT|TEXTAREA)$/.test(el.tagName)||el.type==="file")return;DR.f[el.id]=el.type==="checkbox"?el.checked:el.value;if(e.isTrusted)DR.n=0;drSave()}
/* something in the sheet would be lost: a photo, typed text or chosen species */
function drDirty(){return !!DR&&(!!DR.P||!!(DR.sp&&DR.sp.length)||Object.entries(DR.f).some(([k,v])=>typeof v==="string"&&v.trim()&&!/^(lgQ|zQ|zR|camQ)$/.test(k)))}
function drFill(f){for(const [k,v] of Object.entries(f||{})){const el=document.getElementById(k);if(!el||el.disabled||!$("#card").contains(el))continue;if(el.type==="checkbox")el.checked=!!v;else el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}))}}
async function drPhoto(m){const c=await caches.open(DRC);const r=await c.match(new Request(drKey()));if(!r)return null;const b=await r.blob();const P=await shrink(b);return Object.assign(P,m,{blob:b,kept:1})}
async function drRestore(d){const near=S.lastCalc&&d.la!=null&&dist(d.la,d.lo,S.lastCalc.at[0],S.lastCalc.at[1])<=S.lastCalc.C.R*1.2?S.lastCalc:null;const f=d.f||{};let P=null;
  if(d.P){try{P=await drPhoto(d.P)}catch(e){}if(!P){try{localStorage.removeItem(DRK)}catch(e){}return}}
  if(d.id&&!SP[d.id])return;
  DR=Object.assign({},d,{late:1,n:(d.n||0)+1});drSave();
  if(d.k==="cam")camConfirm(P,d.id,d.la,d.lo,near,d.engine);
  /* two reloads in a row on this step: the camera model may be what the phone can't hold, so don't run it again by itself */
  else if(d.k==="camres"){P.noid=DR.n>=2;camResult(P,d.la,d.lo)}
  else if(d.k==="log"){openLogSheet(d.la,d.lo);if(d.id)confirmLog(d.id,d.la,d.lo,near)}
  else if(d.k==="zone"){openLogSheet(d.la,d.lo);ZPRE={type:d.ty||"yard",sp:(d.sp||[]).filter(i=>SP[i])};zoneSheet(d.la,d.lo,null)}
  else if(d.k==="heard")heardSave(d.id,[d.la,d.lo]);
  drFill(f);toast("Your unfinished find is back. Save it, or tap ✕ to discard it",5000)}
function drResume(){const d=LS.get(DRK,null);if(!d)return;if(!d.k||Date.now()-(d.u||0)>3*864e5){try{localStorage.removeItem(DRK)}catch(e){}return}
  let w=0;const iv=setInterval(()=>{if(DR){clearInterval(iv);return}if(S.la==null||!map||LV||!$("#card").classList.contains("hidden")||!$("#start").classList.contains("hidden"))return;if(!S.lastCalc&&w++<15)return;clearInterval(iv);drRestore(d).catch(()=>{})},400)}
/* the journal asks this before a device sync reloads the page */
window.__fmBusy=()=>!!(DR||LV||Date.now()-camPend<180e3);
/* tap anywhere outside an open card to close it */
(function(){const c=document.getElementById("card"),bg=document.getElementById("cardBg");if(!c||!bg)return;const sync=()=>bg.classList.toggle("hidden",c.classList.contains("hidden"));new MutationObserver(sync).observe(c,{attributes:true,attributeFilter:["class"]});sync();
  const shut=e=>{e.preventDefault();e.stopPropagation();const a=document.activeElement,ty=a&&c.contains(a)&&/^(INPUT|TEXTAREA)$/.test(a.tagName);if(drDirty()){if(ty)a.blur();else toast("Save this find, or tap ✕ to discard it");return}closeCard()};bg.addEventListener("click",shut);bg.addEventListener("touchstart",e=>{e.stopPropagation()},{passive:true})})();
function openBubble(b){const id=b.id;const r=b.r||(id&&S.lastCalc?S.lastCalc.by.get(id):null);const card=$("#card");
  let pill="";if(b.live)pill=`<span class="pill ${b.col==="red"?"red":"blue"}">● ${b.col==="red"?invLbl(id)+" · ":""}Active now · seen ${ago(b.o.t)}</span>`;
  else if(b.col==="red")pill=`<span class="pill red">● ${invLbl(id)} · ${oddsTxt(r.p)} · ${Math.round(r.p*100)}%</span>`;
  else if(b.col==="blue")pill=`<span class="pill blue">● Very likely here now · ${Math.round(r.p*100)}%</span>`;
  else if(b.col==="green")pill=`<span class="pill green">● ${oddsTxt(r.p)} · ${Math.round(r.p*100)}%</span>`;
  else pill=`<span class="pill grey">● Logged here${b.mine?" by you":""}${b.ring?" · "+(b.ring==="blue"?"very likely now":"likely now"):(r?" · "+seeTxt(r.p).toLowerCase():"")}</span>`;
  const why=[];if(b.live)why.push(["🔵",`Seen ${ago(b.o.t)}, ${Math.round(b.d)} m from you${b.o.q==="research"?" (research grade)":b.o.q==="needs_id"?" (still needs an ID)":""}`]);
  if(b.mine)why.push(["✅",`You found it here on ${new Date(b.mine.t).toLocaleDateString()}`]);
  if(id&&TGT.hunt.has(id))why.push(["🎯",`On today’s Daily Hunt${TGT.spot?" for this spot":""}`]);if(id&&TGT.chal.has(id))for(const t of TGT.chal.get(id).slice(0,2))why.push(["🏆",`Counts toward: ${t.replace(/^\S+ /,"")}`]);
  if(r)for(const w of r.why)why.push(w);
  const name=id?sN(id):b.o.n,sci=id?sS(id):b.o.s;const intro=(id&&isIntro(id)?`<span class="pill intro">Introduced</span> `:"")+(id&&window.SPST?window.SPST.tags(id,"pill",!!isIntro(id)):"");
  const ph=id&&thumbCss(id)?`<div class="ph" style="${thumbCss(id)}"></div>`:b.o&&b.o.ph?`<div class="ph" style="background-image:url('${esc(b.o.ph)}')"></div>`:`<div class="ph">${id?gEm(id):"❔"}</div>`;
  const tip=id&&SP[id][8]?`<div class="tip">💡 ${esc(SP[id][8])}</div>`:"";
  const link=b.o?b.o.u:`https://www.inaturalist.org/taxa/${id}`;
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"${id?` data-id="${id}"`:""}>${ph}<div class="nm"><h3>${esc(name)}</h3><i>${esc(sci)}</i><div>${intro}${pill}</div></div></div>
   <ul class="why">${why.slice(0,6).map(w=>`<li><span>${w[0]}</span><span>${esc(w[1])}</span></li>`).join("")}</ul>${tip}${id&&r?bestHTML(hourAct(id),b.live?Math.max(r.p,.5):r.p,"The odds"):""}
   <div class="cact">${id?`<button class="btn" id="cFound">✓ Found it</button><button class="btn ghost" id="cMiss">Not here</button>`:""}<a class="btn ghost" href="${esc(link)}" target="_blank" rel="noopener">iNaturalist ↗</a></div>`;
  card.classList.remove("hidden");$("#cX").onclick=closeCard;
  if(id){$("#cFound").onclick=()=>logIt(id,b,false);$("#cMiss").onclick=()=>logIt(id,b,true)}}
function logIt(id,b,miss){const st=b.live?"live":b.ring||b.col;const t0=tnow();const e={id,la:S.la,lo:S.lo,t:t0,st,p:b.r?Math.round(b.r.p*100)/100:null,miss:miss?1:0};if(b.r&&b.r.p0!=null)e.p0=Math.round(b.r.p0*100)/100;if(miss){e.eff=Math.round(dwellMin(S.la,S.lo)*10)/10;if(e.eff<2)setTimeout(()=>toast(`Counted lightly: you had only been here ${e.eff<1?"under a minute":Math.round(e.eff)+" min"}. Look a bit longer for a stronger signal`),1800)}LOG.push(e);LS.set("fm_log",LOG);if(!miss)queueJ({id,area:(S.la!=null&&areaFor(S.la,S.lo))||"all",t:t0});
  toast(miss?"Noted. Odds for "+sN(id)+" will drop a little here.":"Logged "+sN(id)+". It's grey on your map now.");closeCard();recalc(true);renderAcc()}
function openPlant(p){const card=$("#card");const rows=[...p.sp.entries()].sort((a,b)=>b[1].n-a[1].n);
  let html=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph"><img src="${window.FM3D.icon(p.type)}" alt=""></div><div class="nm"><h3>${esc(PTN[p.type]||"Plants")}</h3><i>${p.n?`${p.n} research-grade record${p.n>1?"s":""} in this patch`:esc((HAB[p.hab]||["Habitat"])[0])+" patch (no records yet)"}</i></div></div>`;
  if(rows.length)html+=`<ul class="plist">${rows.slice(0,12).map(([id,e])=>`<li data-id="${id}"><span class="th" style="${thumbCss(id)}"></span><b>${esc(sN(id))}</b>${isIntro(id)?" <span class='pill intro'>Intro</span>":""}<small>${e.mine?"📌 your find · ":""}${e.n}× · ${ymTxt(e.last)}</small></li>`).join("")}</ul>`;
  else{// likely plants for this habitat in the nearest area
    const pc={oak:"W",rip:"R",css:"S",chap:"S",grassN:"O",grassA:"O",wet:"R",water:"R",sand:"O",park:"O",golf:"O",farm:"O",garden:"O",nursery:"O",cemetery:"O",rock:"S"}[p.hab]||"O";const a=areaW(p.la,p.lo)[0][0];
    const L=Object.entries(F.rec[a.k]).filter(([id,r])=>sK(+id)==="p"&&SP[id]&&SP[id][5]===pc&&(!S.f.native||!isIntro(+id))).map(([id,r])=>[id,r,r[0]*(INDK[id]===p.hab?4:INDK[id]?.4:1)]).sort((x,y)=>y[2]-x[2]).slice(0,8);
    html+=`<p class="tip">Nobody has logged plants on this exact patch yet. Common ${esc((F.cats.p||{})[pc]||"")} plants in ${esc(a.name)}:</p><ul class="plist">${L.map(([id,r])=>`<li data-id="${id}"><span class="th" style="${thumbCss(+id)}"></span><b>${esc(sN(+id))}</b><small>${r[0]} records</small></li>`).join("")}</ul>`}
  // bugs that use these plants
  if(S.lastCalc&&rows.length){const ids=new Set(rows.map(r=>r[0]));const bugs=S.lastCalc.res.filter(r=>sK(r.id)!=="p"&&(SP[r.id][9]||[]).some(h=>ids.has(h[0]))).slice(0,6);
    if(bugs.length)html+=`<h4 style="margin:12px 0 4px">Look on these for</h4><ul class="plist">${bugs.map(r=>`<li data-id="${r.id}"><span class="th" style="${thumbCss(r.id)}"></span><b>${esc(sN(r.id))}</b><small>${oddsTxt(r.p)}</small></li>`).join("")}</ul>`}
  html+=`<div class="cact"><button class="btn" id="pYes">✓ Plants are here</button><button class="btn ghost" id="pNo">Not here</button></div>`;
  card.innerHTML=html;card.classList.remove("hidden");$("#cX").onclick=closeCard;
  const plog=miss=>{const ids=rows.length?rows.slice(0,3).map(r=>r[0]):[];PLOG.push({la:p.la,lo:p.lo,t:tnow(),type:p.type,hab:p.hab||null,ids,miss:miss?1:0});LS.set("fm_plog",PLOG);toast(miss?"Noted: this patch will show less.":"Thanks: this patch is confirmed.");closeCard();recalc(true);renderAcc()};
  $("#pYes").onclick=()=>plog(false);$("#pNo").onclick=()=>plog(true)}
const PLOG=LS.get("fm_plog",[]);
/* invasive plant patch */
function openInv(p){if(!p)return;const card=$("#card");const tot=p.top.reduce((a,b)=>a+b[1],0);const main=p.top[0];
  const nat=[];for(const [i,d] of obsNear(p.c[0],p.c[1],Math.max(60,p.r))){const id=OID[i];if(sK(id)==="p"&&!isIntro(id)&&!nat.includes(id))nat.push(id)}
  const bugs=S.lastCalc?S.lastCalc.res.filter(r=>sK(r.id)==="a"&&r.p>=.2).slice(0,8):[];
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph" style="${thumbCss(main[0])||""}">${thumbCss(main[0])?"":"⚠️"}</div><div class="nm"><h3>${esc(ECO.invName(main[0],p))} patch</h3><i>${p.mine?"Marked by you":`Invasive growth · ${p.n} introduced-plant records${p.nat?`, ${p.nat} native`:""}`}</i><div><span class="pill red">Mostly ${esc(ECO.invName(main[0]))} (${Math.round(main[1]/tot*100)}%)</span></div></div></div>
   <ul class="plist">${p.top.map(([tx,n])=>`<li data-id="${tx}"><span class="th" style="${thumbCss(tx)}"></span><b>${esc(ECO.invName(tx))}</b><small>${n} records</small></li>`).join("")}</ul>
   ${nat.length?`<h4 style="margin:12px 0 4px">Native plants still holding on here</h4><ul class="plist">${nat.slice(0,6).map(id=>`<li data-id="${id}"><span class="th" style="${thumbCss(id)}"></span><b>${esc(sN(id))}</b></li>`).join("")}</ul>`:""}
   ${bugs.length?`<h4 style="margin:12px 0 4px">Bugs still likely here</h4><ul class="plist">${bugs.map(r=>`<li data-id="${r.id}"><span class="th" style="${thumbCss(r.id)}"></span><b>${esc(sN(r.id))}</b>${isIntro(r.id)?" <span class='pill red'>"+invLbl(r.id)+"</span>":""}<small>${oddsTxt(r.p)}</small></li>`).join("")}</ul>`:""}
   <p class="fine">${p.mine?"You marked this patch. ":"Drawn from research-grade iNaturalist records of introduced plants clustered in one spot. "}Bubbles inside the patch stay on, because many bugs still use these plants.</p>
   <div class="cact"><button class="btn" id="ivYes">✓ Still invasive here</button><button class="btn ghost" id="ivNo">✗ ${p.mine?"Remove my patch":"Not here"}</button></div>`;
  card.classList.remove("hidden");$("#cX").onclick=closeCard;$("#ivYes").onclick=()=>fixInv(p,true);$("#ivNo").onclick=()=>fixInv(p,false)}
/* burn card: what is sprouting and what is drawn to it right now */
function openBurn(b,la,lo){const card=$("#card");const mon=new Date(tnow()).getMonth();const rows=[];
  for(const [id,g] of Object.entries(ECO.FG)){if(!SP[id])continue;const [f,why]=ECO.fireF(+id,b,mon,S.wx?S.wx.rain7:0,sK(+id),SP[id][5]);if(f>1.05&&why)rows.push([+id,f,why])}
  rows.sort((a,b)=>b[1]-a[1]);const st=ECO.burnStage(b);
  const stTxt={smoke:"Freshly burned: smoke and ash. Fire beetles and smoke flies arrive within days.",fresh:"Recently burned: bare ground, resprouting shrubs, and fire-follower wildflowers each spring.",regrow:"Regrowing: shrubs are filling back in and fire followers are fading.",young:"Young regrowth: shrubs are back but the canopy is still open.",mature:"Long recovered: this fire is mostly history now."}[st];
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph">🔥</div><div class="nm"><h3>${esc(b.name)} Fire (${b.year})</h3><i>${esc(ECO.burnTxt(b))}${b.acres?` · ${b.acres.toLocaleString()} acres`:""}</i></div></div>
   <p class="tip">${esc(stTxt)}${b.prev.length?` Earlier fires here: ${esc(b.prev.join(", "))}.`:""}</p>
   ${rows.length?`<h4 style="margin:12px 0 4px">Sprouting or drawn to the burn now</h4><ul class="plist">${rows.slice(0,12).map(([id,f,why])=>`<li data-id="${id}"><span class="th" style="${thumbCss(id)}">${thumbCss(id)?"":gEm(id)}</span><b>${esc(sN(id))}</b><small>${esc(why)}</small></li>`).join("")}</ul>`:`<p class="fine">No fire followers are expected this month at this burn age.</p>`}
   <p class="fine">Fire line from CAL FIRE's official perimeters. Small fires under about 10 acres may be missing, and unburned islands inside the line aren't mapped.</p>`;
  card.classList.remove("hidden");$("#cX").onclick=closeCard}
/* habitat check: confirm or correct the habitat here */
function openHabFix(H){const card=$("#card");const cur=H.here;const keys=Object.keys(ECO.HABS);
  card.innerHTML=`<button class="x cx" id="cX">✕</button><h3 style="margin:0 0 4px">Is this habitat right?</h3><p class="fine">The map says <b>${esc(HAB[cur][0])}</b>. Tap the right one; your answer covers about 40 m around you and teaches the map.</p>
   <div class="habgrid">${keys.map(k=>`<button class="ft${k===cur?" on":""}" data-k="${k}"><span class="d" style="background:${HAB[k][1]}"></span>${esc(HAB[k][0])}</button>`).join("")}</div>
   <div class="cact"><button class="btn" id="hfYes">✓ It's right</button></div>
   <h4 style="margin:14px 0 4px">Invasive patch here?</h4><p class="fine">Tap the plant that makes up most of it. This marks about 55 m around you in red.</p>
   <div class="habgrid">${INVPICK.filter(id=>SP[id]).map(id=>`<button class="ft" data-iv="${id}"><span class="th" style="${thumbCss(id)||""}"></span>${esc(sN(id))}</button>`).join("")}</div>`;
  card.classList.remove("hidden");$("#cX").onclick=closeCard;
  const save=(k,ok)=>{HFIX.push({la:S.la,lo:S.lo,k,t:tnow(),was:cur,ok:ok?1:0});LS.set("fm_habfix",HFIX);toast(ok?"Thanks, habitat confirmed":"Saved: "+HAB[k][0]+" here");closeCard();habDirty=true;recalc(true);renderAcc()};
  $("#hfYes").onclick=()=>save(cur,true);card.querySelectorAll(".habgrid .ft[data-k]").forEach(b=>b.onclick=()=>save(b.dataset.k,b.dataset.k===cur));card.querySelectorAll(".habgrid .ft[data-iv]").forEach(b=>b.onclick=()=>markInv(+b.dataset.iv))}
/* ---------- panel ---------- */
function chips(el,items,get,set){el.innerHTML=items.map(([k,l,dot])=>`<button class="ft${get(k)?" on":""}" data-k="${k}">${dot?`<span class="d" style="background:${dot}"></span>`:""}${esc(l)}</button>`).join("");
  el.querySelectorAll(".ft").forEach(b=>b.onclick=()=>{set(b.dataset.k,!get(b.dataset.k));saveF();buildPanel();recalc(true)})}
function buildPanel(){const f=S.f;
  if(f.col.red==null)f.col.red=1;chips($("#fColors"),[["blue","Active now","#1c7ed6"],["green","Likely","#2f9e44"],["red","Introduced bugs","#e03131"],["grey","Logged","#a5abb0"]],k=>f.col[k],(k,v)=>f.col[k]=v?1:0);
  renderTrack();chips($("#fKinds"),[["a","Bugs"],["p","Plants"],["f","Fungi"]],k=>f.kind[k],(k,v)=>f.kind[k]=v?1:0);
  chips($("#fGroups"),Object.entries(GROUPS).filter(([k])=>!["plant","fungus","lichen","slime"].includes(k)).map(([k,v])=>[k,v[1]+" "+v[0]]),k=>f.grp[k]!==0,(k,v)=>f.grp[k]=v?1:0);
  $("#fRad").value=f.rad;$("#fRadV").textContent=f.rad>=1000?(f.rad/1000).toFixed(1)+" km":f.rad+" m";$("#fNative").checked=!!f.native;$("#fPlants").checked=!!f.plants;$("#fNests").checked=f.nests!==0;$("#fMig").checked=f.mig!==0;$("#fSeeds").checked=f.seeds!==0;$("#fAlerts").checked=f.alerts!==0;{const c=$("#fShade");if(c)c.checked=f.shade!==0}}
let listN=30;
function renderList(){const el=$("#nlist");if(!el)return;const RR=(S.drive?Math.max(S.f.rad,1200):S.f.rad);const OR={blue:0,red:1,green:1,grey:2};const items=S.bub.filter(b=>!b.live||b.d<=Math.max(3000,RR*2)).sort((a,b)=>a.live&&b.live?a.d-b.d:0).sort((a,b)=>(OR[a.col]-OR[b.col])||((b.r?b.r.p:1)-(a.r?a.r.p:1)));
  if(!items.length){el.innerHTML=`<p class="fine">Nothing matches your filters within this radius yet.</p>`;return}
  el.innerHTML=items.slice(0,listN).map((b,i)=>{const id=b.id;const nm=id?sN(id):b.o.n;const sub=b.live?"Seen "+ago(b.o.t):b.mine&&b.mine.custom?"📌 Your find "+ago(b.mine.t):b.col==="grey"?(b.mine?"You found it here":"Logged "+(b.r&&b.r.last?ymTxt(b.r.last):"here before")):oddsTxt(b.r.p);
    return `<button class="nrow" data-i="${i}"><span class="th" style="${id?thumbCss(id):b.o&&b.o.ph?`background-image:url('${esc(b.o.ph)}')`:""}">${id&&thumbCss(id)?"":id?gEm(id):"❔"}</span><span class="tx"><b>${esc(nm)}</b><span>${esc(sub)} · ${Math.round(b.d)} m</span></span><span class="od"><span class="dot ${b.col==="grey"&&b.ring?b.ring:b.col}"></span>${b.r&&!b.live?Math.round(b.r.p*100)+"%":""}</span></button>`}).join("")+(items.length>listN?`<button class="more" id="lMore">Show ${items.length-listN} more</button>`:"");
  el.querySelectorAll(".nrow").forEach(r=>r.onclick=()=>{const b=items[+r.dataset.i];closePanel();map.easeTo({center:[b.lo,b.la],zoom:Math.max(map.getZoom(),16.5)});if(b.pin||(b.mine&&b.mine.custom))openMine(b);else openBubble(b)});
  const m=$("#lMore");if(m)m.onclick=()=>{listN+=40;renderList()}}
function renderAcc(){const el=$("#acc");const by=c=>LOG.filter(e=>e.st===c);const pct=a=>{const f=a.filter(e=>!e.miss).length;return a.length?Math.round(f/a.length*100)+"%":"–"};
  el.innerHTML=`<button class="btn ghost" id="wkBtn" style="width:100%;margin-bottom:8px">📅 Your week on the map</button><div class="accg"><div><b>${pct(by("blue").concat(by("live")))}</b><span>blue found (${by("blue").length+by("live").length})</span></div><div><b>${pct(by("green").concat(by("red")))}</b><span>green/red found (${by("green").length+by("red").length})</span></div><div><b>${LOG.filter(e=>!e.miss).length}</b><span>finds logged</span></div></div>
   ${(()=>{const c=LOG.filter(e=>e.custom&&e.p!=null);return c.length?`<div class="accg"><div><b>${Math.round(c.filter(e=>e.p>=.28).length/c.length*100)}%</b><span>of your own pins the map already expected (${c.length})</span></div><div><b>${LOG.filter(e=>e.custom).length}</b><span>pins in My finds</span></div></div>`:""})()}
   <div class="accg"><div><b>${HFIX.length?Math.round(HFIX.filter(e=>e.ok).length/HFIX.length*100)+"%":"–"}</b><span>habitats right (${HFIX.length})</span></div><div><b>${PLOG.length?Math.round(PLOG.filter(e=>!e.miss).length/PLOG.length*100)+"%":"–"}</b><span>plant patches right (${PLOG.length})</span></div><div><b>${(()=>{try{return JSON.parse(localStorage.getItem("fj-geo-finds")||"[]").length}catch(e){return 0}})()}</b><span>species-list finds with GPS</span></div></div>
   <p class="fine">Every Found it and Not here nudges that species' odds at that spot, and each find (here or checked off in your species list) teaches the map which habitats that species uses.${LOG.length?` <button class="ft" id="exLog" style="display:inline-flex;margin-top:6px">Copy log as CSV</button>`:""}</p>`;
  $("#wkBtn").onclick=()=>openWeek(false);const ex=$("#exLog");if(ex)ex.onclick=()=>{const csv="species,scientific,lat,lng,time,shown_as,odds,result\n"+LOG.map(e=>[`"${sN(e.id)}"`,`"${sS(e.id)}"`,e.la.toFixed(5),e.lo.toFixed(5),new Date(e.t).toISOString(),e.st,e.p==null?"":e.p,e.miss?"not here":"found"].join(",")).join("\n");
    (navigator.clipboard?navigator.clipboard.writeText(csv):Promise.reject()).then(()=>toast("Copied your log")).catch(()=>toast("Couldn't copy on this browser"))}}
function renderOffline(){const el=$("#offl");const saved=LS.get("fm_tiles_saved",null);
  el.innerHTML=`<label class="trow"><input type="checkbox" id="offT"${S.offline?" checked":""}> Offline mode (use saved data, no network)</label>
  <p class="fine" style="margin-top:4px">${saved?`Region map saved ${new Date(saved.t).toLocaleDateString()} (${saved.n} tiles).`:"Save the whole region's map so it works with no signal."} Live sightings and weather are kept from your last connection.</p>
  <button class="btn ghost" id="offSave">${saved?"Update saved map":"Save region map for offline"}</button><div class="bar hidden" id="offBar"><i></i></div>`;
  const R=LS.get("fm_ref",null);el.insertAdjacentHTML("beforeend",`<p class="fine" style="margin-top:10px">📚 Built-in records run to ${esc(F.made)}${R&&R.n?`, plus ${R.n} newer ones you pulled (last check ${new Date(R.t).toLocaleDateString()})`:""}. The map checks for new research-grade records once a month.</p><button class="btn ghost" id="refBtn">Check for new records now</button> <span class="fine" id="refSt"></span>`);
  $("#refBtn").onclick=()=>refreshRecords(true);
  $("#offT").onchange=e=>{S.offline=e.target.checked;setStatus();if(!S.offline)refreshData(true)};$("#offSave").onclick=saveRegion}
async function saveRegion(){if(!("caches" in window)){toast("This browser can't save maps");return}const bar=$("#offBar");bar.classList.remove("hidden");
  try{const tj=await (await fetch((TEST&&TEST.tilejson)||OFM)).json();const tpl=tj.tiles[0];const urls=[];
    const lx=(lo,z)=>Math.floor((lo+180)/360*2**z),ly=(la,z)=>{const r=la*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z)};
    for(let z=10;z<=14;z++)for(let x=lx(HB[1],z);x<=lx(HB[3],z);x++)for(let y=ly(HB[2],z);y<=ly(HB[0],z);y++)urls.push(tpl.replace("{z}",z).replace("{x}",x).replace("{y}",y));for(const k of TLIST){const [x,y]=k.split("_");urls.push(demBase()+`13/${x}/${y}.png`)}
    const c=await caches.open("fm-tiles");let done=0;const q=urls.slice();
    await Promise.all([0,1,2,3].map(async()=>{while(q.length){const u=q.shift();try{if(!(await c.match(u))){const r=await fetch(u);if(r.ok)await c.put(u,r)}}catch(e){}done++;bar.firstChild.style.width=(done/urls.length*100)+"%"}}));
    LS.set("fm_tiles_saved",{t:tnow(),n:urls.length});toast("Region map saved for offline");renderOffline()}
  catch(e){toast("Couldn't save the map right now");bar.classList.add("hidden")}}
function openPanel(){$("#panel").classList.add("open");$("#scrim").classList.remove("hidden");renderList();renderAcc();renderOffline()}
function closePanel(){$("#panel").classList.remove("open");$("#scrim").classList.add("hidden")}
function legend(){const el=$("#legend");el.innerHTML=`<h4>Bubbles</h4><div class="bl"><span class="dot blue"></span>Active now: seen in the last 12 h, or near-certain here</div><div class="bl"><span class="dot green"></span>Likely around you now</div><div class="bl"><span class="dot red"></span>Introduced or invasive bug, likely or seen here</div><div class="bl"><span class="dot grey"></span>Logged here before (ring = also likely now)</div>
  <h4>Habitat floor</h4><p class="fine" style="margin:0 0 4px">Tap any open ground on the map to see its habitat.</p>${Object.entries(ECO.HABS).map(([k,v])=>`<div class="lr"><i style="background:${v[1]} url(${patURL(k)}) 0 0/20px 20px"></i>${v[0]}</div>`).join("")}<div class="lr"><i style="background:${HAB.chap[1]};opacity:.55"></i>Lighter patch = habitat read from plant records</div>
  <h4>Overlays</h4><div class="lr"><i style="background:#6e3420;opacity:.5"></i>Burned in the last 2½ years</div><div class="lr"><i style="background:#a8572e;opacity:.35"></i>Burned 2½ to 7 years ago</div><div class="lr"><i style="background:#c08a5a;opacity:.25"></i>Burned 7 to 20 years ago</div><div class="lr"><i style="background:rgba(217,72,15,.25);border:2px dashed #c92a2a"></i>Invasive plant patch (tap it)</div><div class="lr"><i style="background:#b9c1c7"></i>Concrete flood channel</div><div class="lr"><i style="background:#0d1a3a;opacity:.3"></i>Blue tint = sundown or night</div><div class="lr"><i style="background:#7fbf98;opacity:.6"></i>Riparian corridor along creeks</div><div class="lr"><i style="background:transparent;border:2px dashed #3f7a3a"></i>Nature reserve or park edge</div>
  <h4>Nests and migration</h4><div class="lr"><span class="nestm" style="position:static;display:inline-block;width:30px;height:26px">${NESTSVG("🐜")}</span>Nest or gathering spot: the same nesting bugs logged here on 2+ visits</div><div class="lr"><svg width="30" height="10"><line x1="2" y1="5" x2="28" y2="5" stroke="#7b3fe4" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/></svg>Migration in season now, pointing the way they travel</div><h4>Native seed flow</h4><div class="lr"><i style="background:#e0b000;opacity:.35"></i>Wind carrying fluffy seeds downwind (longer on windy days)</div><div class="lr"><svg width="30" height="10"><line x1="2" y1="5" x2="28" y2="5" stroke="#1c7ed6" stroke-width="3" stroke-dasharray="6 4"/></svg>Seeds floating down a creek or channel</div><div class="lr"><svg width="30" height="10"><line x1="2" y1="5" x2="28" y2="5" stroke="#c2410c" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/></svg>Carried by birds, jays, squirrels or fur</div><div class="lr"><i style="background:#c8782a;opacity:.6;border-radius:50%"></i>Seeds landing (seed eaters gather)</div><div class="lr"><i style="background:#40c057;opacity:.6;border-radius:50%"></i>Seedlings sprouting after rain</div><h4>Plant markers</h4>${Object.entries(PTN).map(([k,v])=>`<div class="lr"><img src="${window.FM3D.icon(k)}" style="width:26px;height:26px">${v}</div>`).join("")}`}
let toastT=0;function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("show");clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove("show"),2600)}
/* ---------- position ---------- */
/* where you have been over the last 40 minutes, for "how long have I been looking here" */
const TRAIL=[];function dwellMin(la,lo){const now=tnow();let t0=now;for(let i=TRAIL.length-1;i>=0;i--){const q=TRAIL[i];if(dist(la,lo,q[1],q[2])>40)break;t0=q[0]}return (now-t0)/60e3}
function setPos(la,lo,acc,spd){const first=S.la==null;S.la=la;S.lo=lo;S.acc=acc;S.spd=spd||0;{const now=tnow();TRAIL.push([now,la,lo]);while(TRAIL.length&&now-TRAIL[0][0]>40*60e3)TRAIL.shift()}
  S.custom=S.mode==="custom";S.drive=!S.custom&&(S.mode==="drive"||((S.mode==="auto"||S.mode==="hunt"||S.mode==="seeds"||S.mode==="micro")&&S.spd>6.5));$("#btnMode").textContent=S.custom?"📌":S.mode==="hunt"?"🎯":S.mode==="seeds"?"🌰":S.mode==="micro"?"🔍":S.mode==="traps"?"🪤":S.drive?"🚗":"🚶";document.body.classList.toggle("custom",!!S.custom);$("#btnMode").classList.toggle("on",S.mode!=="auto");
  if(!map){initMap(la,lo)}drawMe();if(S.follow!==false&&!first&&!LV){const M=MP(),c=map.getCenter();if(dist(la,lo,c.lat,c.lng)>=M.ease)map.easeTo({center:[lo,la],duration:M.easeMs})}
  refreshData();recalc()}
let dataT=0;
function refreshData(force){if(S.la==null)return;const t=tnow();
  const M=MP();/* no signal: try again every 30 s, not with every GPS fix */const tr=S.tries=S.tries||{},due=k=>{if(!force&&t-(tr[k]||0)<30e3)return false;tr[k]=t;return true};if((force||t-S.liveAt>M.live)&&due("live"))fetchLive().then(()=>recalc(true));
  if((force||!S.nearAt||t-S.nearT>600e3||dist(S.la,S.lo,S.nearAt[0],S.nearAt[1])>800)&&due("near"))fetchNear().then(()=>recalc(true));
  if((force||!S.wx||t-(S.wx.t||0)>M.wx)&&due("wx"))fetchWx().then(()=>recalc(true));
  if(!refBusy&&!S.refAsked&&refDue()){S.refAsked=1;setTimeout(()=>refreshRecords(false),20000)}}
function startGps(auto){if(!navigator.geolocation){if(auto===true)return;toast("No GPS here, so starting in explore mode");return startDemo()}
  let got=false;const watch=()=>navigator.geolocation.watchPosition(p=>{if(GPSW.off)return;if(!got)try{localStorage.setItem("fm_gps","1")}catch(e){}got=true;try{const P=window.parent;if(P&&P!==window&&P.fjGpsFeed)P.fjGpsFeed(p.coords.latitude,p.coords.longitude,p.coords.accuracy)}catch(e){}$("#start").classList.add("hidden");const f=smoothFix(p.coords.latitude,p.coords.longitude,p.coords.accuracy,p.coords.speed,p.timestamp);if(p.coords.heading!=null&&!isNaN(p.coords.heading)&&(p.coords.speed||0)>.8)headTo(p.coords.heading,"gps");if(!f)return;setPos(f[0],f[1],f[2],p.coords.speed)},
    e=>{if(!got){if(auto===true){try{localStorage.removeItem("fm_gps")}catch(e){}return}toast("Location is off, so starting in explore mode. Tap the map to move.");startDemo()}},{enableHighAccuracy:true,maximumAge:1000,timeout:20000});GPSW.watch=watch;if(!GPSW.off)GPSW.id=watch()}
/* Recreation mode pauses the hidden map: no GPS, compass or odds until it's opened again (a walk keeps its own GPS) */
const GPSW={id:null,watch:null,off:false};
function mapPause(){if(GPSW.off)return;GPSW.off=true;if(GPSW.id!=null){navigator.geolocation.clearWatch(GPSW.id);GPSW.id=null}if(oriOn){oriOn=false;window.removeEventListener("deviceorientationabsolute",onOri);window.removeEventListener("deviceorientation",onOri);GPSW.ori=true}}
function mapResume(){if(!GPSW.off)return;GPSW.off=false;if(GPSW.watch)GPSW.id=GPSW.watch();if(GPSW.ori){GPSW.ori=false;oriOn=true;if("ondeviceorientationabsolute" in window)window.addEventListener("deviceorientationabsolute",onOri);window.addEventListener("deviceorientation",onOri)}if(S.la!=null){refreshData();recalc(true)}}
function startDemo(){S.demo=true;$("#start").classList.add("hidden");const s=F.areas[0].spots[1]||F.areas[0].spots[0];setPos(s[2],s[3],10,0);toast("Explore mode: tap the map to move your dot")}
/* ---------- wiring ---------- */
/* if the page reloaded while the live camera was open, the phone ran out of memory: switch the camera button to photo mode */
(function(){try{const t=+localStorage.getItem("fm_live_open")||0;localStorage.removeItem("fm_live_open");if(t&&Date.now()-t<15*60e3){LS.set("fm_live_off",Date.now());/* after a crash, the next try runs the model the old way, on the page */localStorage.setItem("fm_cam_main",String(Date.now()))}}catch(e){}})();
window.addEventListener("pagehide",()=>{try{localStorage.removeItem("fm_live_open")}catch(e){}});
document.addEventListener("visibilitychange",()=>{if(!LV)return;try{if(document.hidden)localStorage.removeItem("fm_live_open");else localStorage.setItem("fm_live_open",String(Date.now()))}catch(e){}});
/* v20 fixed the double model load behind the live-camera crashes: give live view another chance once */
try{if(localStorage.getItem("fm_live_fix")!=="2"){localStorage.setItem("fm_live_fix","2");LS.set("fm_live_off",0)}}catch(e){}
function wire(){$("#card").addEventListener("input",drField);$("#card").addEventListener("change",drField);setTimeout(drResume,0);$("#card").addEventListener("click",ev=>{const t=ev.target;const cp=t.closest(".camph");if(cp&&cp.id!=="mPh"){const m=/url\(["']?(.*?)["']?\)/.exec(cp.style.backgroundImage||"");if(m)viewPhoto(m[1],"Your photo");return}if(t.closest("button,a,input,label"))return;const ch=t.closest(".ch[data-id] .ph,.ch[data-id] h3,.ch[data-id] i,li[data-id]");if(!ch)return;const el=ch.closest("[data-id]");if(el&&+el.dataset.id)openInfo(+el.dataset.id)});$("#goGps").onclick=()=>{startCompass(true);startGps()};startCompass(false);try{if(localStorage.getItem("fm_gps")==="1")setTimeout(()=>{if(S.la==null&&!S.demo)startGps(true)},300)}catch(e){}$("#goDemo").onclick=startDemo;
  $("#btnPanel").onclick=openPanel;$("#panelX").onclick=closePanel;$("#scrim").onclick=closePanel;
  $("#btnCam").onclick=openLive;$("#btnMe").onclick=()=>{startCompass(true);if(S.scout){S.scout=null;recalc(true);scoutBtn()}S.follow=true;$("#btnMe").classList.add("on");if(S.la!=null)map.easeTo({center:[S.lo,S.la],zoom:Math.max(map.getZoom(),15.5)})};
  $("#btn3d").onclick=()=>{S.pitch=!S.pitch;LS.set("fm_pitch",S.pitch);set3D()};$("#btn3d").textContent=S.pitch?"3D":"2D";
  const MODES=[["auto","🔄","Auto","Walking, switches to driving above 15 mph"],["walk","🚶","Walking","Everything within your radius"],["drive","🚗","Driving","Wider radius, fewer, bigger bubbles"],["hunt","🎯","Hunt","Only today’s Daily Hunt targets and species your challenges need"],["seeds","🌰","Seed flow","Native seeds on the move, where they land and sprout, and the bugs that follow them"],["micro","🔍","Micro ecosystems","Close-up spots around you (rocks, walls, trees, lights, drains, lawns, flowers) and what lives in each"],["custom","📌","My finds","Only your own pins. Tap the map to log a find, mark a spot or set a trap"],["traps","🪤","Traps","Only your baits and traps, with light reach, scent plumes and the paths bugs take to them"]];
  const mm=$("#modeMenu");const drawMM=()=>{mm.innerHTML=MODES.map(([k,e,t,d])=>`<button data-m="${k}" class="${S.mode===k?"on":""}"><span>${e}</span><b>${t}</b><small>${d}</small></button>`).join("")+`<div class="mmtools"><button type="button" data-tool="listen">🎧<b>Listen</b></button><button type="button" data-tool="survey">📋<b>${SV?"Survey on":"Survey"}</b></button><button type="button" data-tool="shade" class="${S.f.shade!==0?"on":""}">🌗<b>Shade map ${S.f.shade!==0?"on":"off"}</b></button><button type="button" data-tool="terr" class="${LS.get("fm_terr",0)===1?"on":""}">⛰️<b>Terrain ${LS.get("fm_terr",0)===1?"on":"off"}</b></button></div>`;
    mm.querySelectorAll("[data-tool]").forEach(b=>b.onclick=ev=>{ev.stopPropagation();mm.classList.add("hidden");const t=b.dataset.tool;if(t==="listen")openListen();else if(t==="survey")surveySetup();else if(t==="terr")terrToggle(!TVIS.on);else shadeToggle(S.f.shade===0)});mm.querySelectorAll("button[data-m]").forEach(b=>b.onclick=ev=>{ev.stopPropagation();mm.classList.add("hidden");setMode(b.dataset.m)})};
  document.addEventListener("click",e=>{if(!mm.classList.contains("hidden")&&!e.target.closest("#modeMenu,#btnMode"))mm.classList.add("hidden")});
  $("#btnMode").onclick=()=>{drawMM();mm.classList.toggle("hidden")};
  window.__fmSetMode=m=>setMode(m);
  function setMode(m){if(m===S.mode)return;S.mode=m;LS.set("fm_mode",S.mode);toast((MODES.find(x=>x[0]===m)||[])[2]+" view");if(S.mode!=="custom"&&S.la==null)recalc(true);trackBar();if(S.la!=null)setPos(S.la,S.lo,S.acc,S.spd);recalc(true)};
  $("#btnLegend").onclick=()=>{const l=$("#legend");if(l.classList.contains("hidden")){legend();l.classList.remove("hidden")}else l.classList.add("hidden")};
  $("#btnWind").onclick=openWind;$("#btnWx").onclick=()=>{const w=S.wx&&S.wx.cur;toast(w?`${Math.round(w.temperature_2m)}°F, wind ${Math.round(w.wind_speed_10m)} mph, ${Math.round(S.wx.rain7)} mm rain this week`:"Weather unavailable")};
  $("#fRad").oninput=e=>{S.f.rad=+e.target.value;$("#fRadV").textContent=S.f.rad>=1000?(S.f.rad/1000).toFixed(1)+" km":S.f.rad+" m"};$("#fRad").onchange=()=>{saveF();recalc(true)};
  $("#fNative").onchange=e=>{S.f.native=e.target.checked;saveF();recalc(true)};$("#fPlants").onchange=e=>{S.f.plants=e.target.checked;saveF();recalc(true)};$("#fNests").onchange=e=>{S.f.nests=e.target.checked?1:0;saveF();recalc(true)};$("#fMig").onchange=e=>{S.f.mig=e.target.checked?1:0;saveF();recalc(true)};$("#fSeeds").onchange=e=>{S.f.seeds=e.target.checked?1:0;saveF();drawSeeds()};$("#fAlerts").onchange=e=>{S.f.alerts=e.target.checked?1:0;saveF()};{const c=$("#fShade");if(c)c.onchange=e=>{S.f.shade=e.target.checked?1:0;saveF();SHD.key="";recalc(true)}}
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!GPSW.off)refreshData()});
  setInterval(()=>{if(!document.hidden&&S.la!=null&&!LV&&!GPSW.off&&tnow()-calcT>=MP().tick-5e3){refreshData();recalc(true)}},60000);
  setInterval(()=>{if(S.liveAt)setStatus(S.offline)},30000);
  buildPanel();$("#logo").innerHTML=["tree","flower","mushroom"].map(t=>`<img src="${window.FM3D.icon(t)}" alt="">`).join("");
  if("serviceWorker" in navigator&&!TEST)navigator.serviceWorker.register("sw.js").catch(()=>{})}
/* ---------- camera ID: photo -> ID ladder -> iNaturalist-style confirm page -> pin and/or species-list check-off.
   The ID engine plugs in as window.FM_ID(canvas, candidateIds) -> Promise<[{id,score}]>. Without one, the map's own odds for this spot rank the choices. */
const PHC="fm-photos";
async function savePhoto(key,blob){try{const c=await caches.open(PHC);await c.put(new Request(key),new Response(blob,{headers:{"content-type":"image/jpeg"}}))}catch(e){}}
async function photoURL(key){try{const c=await caches.open(PHC);const r=await c.match(new Request(key));if(r)return URL.createObjectURL(await r.blob())}catch(e){}return null}
function shrink(file,big){return new Promise((ok,no)=>{const u=URL.createObjectURL(file);const im=new Image();im.onload=()=>{const m=1024,sc=Math.min(1,m/Math.max(im.width,im.height));const c=document.createElement("canvas");c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext("2d").drawImage(im,0,0,c.width,c.height);let B=null;/* a camera roll photo also keeps a sharper copy for the ID, so a small bug still shows */if(big&&Math.max(im.width,im.height)>m){const k=Math.min(1,2048/Math.max(im.width,im.height));B=document.createElement("canvas");B.width=Math.round(im.width*k);B.height=Math.round(im.height*k);const g=B.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(im,0,0,B.width,B.height)}URL.revokeObjectURL(u);c.toBlob(b=>ok({canvas:c,big:B,blob:b,url:c.toDataURL("image/jpeg",.8)}),"image/jpeg",.85)};im.onerror=no;im.src=u})}
function openCam(H){let inp=$("#camIn");if(!inp){inp=document.createElement("input");inp.type="file";inp.accept="image/*";inp.setAttribute("capture","environment");inp.id="camIn";inp.style.display="none";document.body.appendChild(inp)}
  inp.value="";camPend=Date.now();inp.oncancel=()=>{camPend=0;if(H)H.cancel()};inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f||H&&H.gone()){camPend=0;return}if(H)H.busy();let P;try{P=await shrink(f)}catch(e){camPend=0;toast("Couldn't read that photo");if(H)H.cancel();return}P.back=H?1:0;if(H&&H.gone()){camPend=0;return}
    P.ft=f.lastModified||0;P.old=!!(P.ft&&P.ft<tnow()-30*60e3);const bf=bestFix();const la=bf[0],lo=bf[1];camResult(P,la,lo);if(H)H.done();camPend=0};inp.click()}
/* ---------- photos from the camera roll (Dec 31 2026): any photo, any day. The date and place come from the photo itself; when it doesn't carry them, the card asks
   and never assumes "here and now". */
/* date and GPS from the picture's EXIF block (JPEG or HEIC): finds the TIFF header after "Exif\0\0" and reads the few tags it needs */
async function exifOf(f){const o={t:0,la:null,lo:null};try{const u=new Uint8Array(await f.slice(0,24e6).arrayBuffer()),d=new DataView(u.buffer);let b=-1;
    for(let i=0;i<u.length-14;i++)if(u[i]===0x45&&u[i+1]===0x78&&u[i+2]===0x69&&u[i+3]===0x66&&!u[i+4]&&!u[i+5]&&(u[i+6]===0x49&&u[i+7]===0x49||u[i+6]===0x4d&&u[i+7]===0x4d)){b=i+6;break}
    if(b<0)return o;const le=u[b]===0x49,W=a=>d.getUint16(b+a,le),L=a=>d.getUint32(b+a,le),SZ=[0,1,1,2,4,8,1,1,2,4,8];
    const dir=a=>{const m={};const n=W(a);for(let i=0;i<n&&i<200;i++){const e=a+2+i*12,ty=W(e+2),c=L(e+4),z=(SZ[ty]||1)*c;m[W(e)]={ty,c,at:z>4?L(e+8):e+8}}return m};
    const str=x=>{let r="";for(let i=0;i<x.c&&i<64;i++){const q=u[b+x.at+i];if(!q)break;r+=String.fromCharCode(q)}return r},rat=(x,i)=>L(x.at+i*8)/(L(x.at+i*8+4)||1);
    const r=dir(L(4)),e=r[0x8769]?dir(L(r[0x8769].at)):{},g=r[0x8825]?dir(L(r[0x8825].at)):{};
    const ds=e[0x9003]||e[0x9004];if(ds){const m=/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(str(ds)),z=e[0x9011]?/^([+-])(\d\d):(\d\d)$/.exec(str(e[0x9011])):null;
      if(m&&+m[1]>1990){const q=m.slice(1).map(Number);o.t=z?Date.UTC(q[0],q[1]-1,q[2],q[3],q[4],q[5])-(z[1]==="-"?-1:1)*(+z[2]*60+ +z[3])*6e4:new Date(q[0],q[1]-1,q[2],q[3],q[4],q[5]).getTime()}}
    if(g[2]&&g[4]&&g[2].c===3&&g[4].c===3){const dg=x=>rat(x,0)+rat(x,1)/60+rat(x,2)/3600;let la=dg(g[2]),lo=dg(g[4]);if(g[1]&&/^S/i.test(str(g[1])))la=-la;if(g[3]&&/^W/i.test(str(g[3])))lo=-lo;if(isFinite(la)&&isFinite(lo)&&Math.abs(la)<=90&&Math.abs(lo)<=180&&(la||lo)){o.la=la;o.lo=lo}}}catch(e){}return o}
/* finds are keyed by their time, so two photos from the same second each get their own */
const freeT=t=>{const U=LS.get("fm_unsure",[]);while(LOG.some(x=>x.t===t)||U.some(x=>x.t===t))t++;return t};
function openRoll(H){let inp=$("#rollIn");if(!inp){inp=document.createElement("input");inp.type="file";inp.accept="image/*";inp.id="rollIn";inp.style.display="none";document.body.appendChild(inp)}
  inp.value="";camPend=Date.now();inp.oncancel=()=>{camPend=0;if(H)H.cancel()};inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f||H&&H.gone()){camPend=0;return}if(H)H.busy();try{await rollPhoto(f,H)}catch(e){toast("Couldn't read that photo");if(H)H.cancel()}camPend=0};inp.click()}
async function rollPhoto(f,H){const x=await exifOf(f),P=await shrink(f,1),now=tnow();if(x.t>now+864e5)x.t=0;P.roll=1;
  /* taken within the last half hour: it counts as here and now, like the camera */
  const fresh=!!x.t&&now-x.t<30*60e3;
  P.nd=x.t?0:1;P.old=!fresh;P.ft=x.t||0;P.t=freeT(x.t||now);let la=x.la,lo=x.lo;P.src=la!=null?"photo":null;if(la==null&&fresh){const b=bestFix();la=b[0];lo=b[1];if(la!=null)P.src="here"}
  P.back=H?1:0;if(H&&H.gone())return;camResult(P,la,lo);if(H)H.done()}
/* point at a spot on the map: the map moves under a fixed pin, and nothing on the map reacts to taps meanwhile */
function spotPick(la,lo,cb){const card=$("#card"),fol=S.follow,pit=map.getPitch();card.classList.add("hidden");S.follow=false;document.body.classList.add("spicking");const o=document.createElement("div");o.id="spick";
  o.innerHTML=`<div class="sptx">Move the map until the pin sits where you took the photo</div><div class="sppin"></div><div class="spbt"><button type="button" class="btn ghost" id="spNo">Cancel</button><button type="button" class="btn" id="spOk">Use this spot</button></div>`;document.body.appendChild(o);
  map.easeTo({center:la!=null?[lo,la]:map.getCenter(),pitch:0,zoom:Math.max(map.getZoom(),15),duration:400});
  const end=c=>{o.remove();document.body.classList.remove("spicking");S.follow=fol;map.easeTo({pitch:pit,duration:300});card.classList.remove("hidden");cb(c)};$("#spNo").onclick=()=>end(null);$("#spOk").onclick=()=>{const c=map.getCenter();end([c.lat,c.lng])}}
document.addEventListener("click",e=>{if(document.body.classList.contains("spicking")&&!e.target.closest("#spick")){e.stopPropagation();e.preventDefault()}},true);
/* point at the animal or plant in the photo: the ID runs again on just that part */
function camPoint(P,la,lo){const o=document.createElement("div");o.id="cpt";o.innerHTML=`<div class="cptx">Tap the animal or plant you mean</div><img alt="Your photo"><button type="button" class="btn ghost" id="cptNo">Cancel</button>`;const im=o.querySelector("img");im.src=P.url;document.body.appendChild(o);$("#cptNo").onclick=()=>o.remove();
  im.onclick=e=>{const r=im.getBoundingClientRect(),c=P.big||P.canvas,fx=(e.clientX-r.left)/r.width,fy=(e.clientY-r.top)/r.height,m=Math.min(c.width,c.height);
    P.vws=[.35,.6].map(k=>{const q=m*k,z=document.createElement("canvas");z.width=z.height=Math.round(Math.min(q,448));const g=z.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(c,Math.max(0,Math.min(c.width-q,fx*c.width-q/2)),Math.max(0,Math.min(c.height-q,fy*c.height-q/2)),q,q,0,0,z.width,z.height);return z});
    P.idc=P.lv=P.sl=P.res=null;P.pt=1;o.remove();camResult(P,la,lo)}}
const dtLoc=t=>{const d=new Date(t-new Date(t).getTimezoneOffset()*6e4);return d.toISOString().slice(0,16)};
function ladderHTML(raw,ranked,doubt){// Seek-style ladder: how sure the picture is at each rank, summed over every species in the list
  const lv=[["Group",id=>{const g=GROUPS[sG(id)];return g?g[1]+" "+g[0]:""}],["Order",sOrd],["Family",sFam],["Genus",sGen],["Species",sN]];const top=ranked[0];const rows=[];let deep=-1;
  lv.forEach(([k,f],i)=>{const want=f(top.id);if(!want)return;let p=0;for(const x of raw)if(f(x.id)===want)p+=x.score;rows.push([k,want,p]);if(p>=.5)deep=rows.length-1});
  const tr=raw.find(x=>+x.id===top.id);const cap=tr&&stageCapped(top.id,tr.stage);if(cap&&deep>=rows.length-1&&rows[rows.length-1][0]==="Species")deep=rows.length-2;const bl=sizeBlind(top.id)&&deep>=0&&rows[rows.length-1][0]==="Species"&&rows[rows.length-1][2]<.85&&deep>=rows.length-2;if(bl){deep=rows.length-2;if(rows[deep][2]<.85)deep--}if(cap&&tr.stage==="frass~")deep=Math.min(deep,rows.findIndex(x=>x[0]==="Family"));const dbt=!cap&&doubt&&doubt.id===top.id&&deep>=rows.length-1&&rows[rows.length-1][0]==="Species";if(dbt)deep=rows.length-2;
  const lab=deep<0?"Not sure yet: try a closer, sharper photo":(GRPX.has(top.id)&&rows[deep][0]==="Species"?"Confident about the group. It’s listed as a group because photos rarely settle the exact species":`Confident down to ${rows[deep][0].toLowerCase()}`)+(dbt?` (the picture says ${sN(top.id)}, but it doesn’t fit here right now)`:"")+(cap?` (it looks like the ${stageTxt(top.id,tr.stage)}, which can't confirm the species alone)`:bl?" (a young one and a smaller species can look the same in a photo)":"");
  return `<div class="ladder"><div class="lhead">${esc(lab)}</div>${rows.map(([k,v,p],i)=>`<div class="lstep${i<=deep?" ok":""}"><span>${k==="Species"&&GRPX.has(top.id)?"Listed as":k}</span><b>${esc(v)}</b><em>${Math.round(Math.min(1,p)*100)}%</em></div>`).join("")}</div>`}
const LADDER=id=>{const g=GROUPS[sG(id)];return [["Group",g?g[1]+" "+g[0]:""],["Order",sOrd(id)],["Family",sFam(id)],["Genus",sGen(id)],["Species",sN(id)]].filter(x=>x[1])};
/* Centipedes, millipedes, woodlice, worms, slugs and snails grow without changing shape, and a photo doesn't show size, so a young one of a big species passes for a small species.
   On held-out centipede photos a match under 85% was right 6 times in 10, over 85% 98 in 100, so under 85% the species isn't claimed (Jan 1 2027). */
const sizeBlind=id=>{const g=SP[id]&&SP[id][3];return sK(id)==="a"&&(g==="crawl"||g==="mol")&&!/Vaejovidae|Hadruridae|Buthidae|Chactidae|Superstitioniidae/.test(SP[id][4]||"")};
const AGETIP=[[/Lithobiidae|Henicopidae/,"Count the legs if you can. Stone centipedes hatch with few legs, so fewer than 15 pairs means it's young. With all 15 pairs it can be either one, so note its length."],
  [/Scutigeridae/,"House centipedes hatch with only 4 pairs of legs, so fewer than 15 pairs means it's young."],
  [/Scolopendridae|Scolopocryptopidae|Cryptopidae|Schendylidae|Geophilidae/,"This kind hatches with all its legs, so counting them won't show its age. Note its length."],
  [/Julidae|Blaniulidae|Paradoxosomatidae|Andrognathidae|Spirobolidae|Macrosternodesmidae|Polydesmidae|Polyxenidae/,"Millipedes add rings and legs as they grow, so a short one with few rings may be young. Note its length."],
  [/Armadillidiidae|Porcellionidae|Trichoniscidae/,"Newborn woodlice have 6 pairs of legs and older ones have 7. Past that, size is the best clue, so note its length."],
  [/Helicidae|Xanthonychidae|Achatinidae/,"Check the shell opening. A thick or turned-out lip usually means a full-grown snail, and a thin, sharp edge often means it's still growing."],
  [/Agriolimacidae|Limacidae|Milacidae/,"Young slugs look like small adults and are often paler. Note its length when stretched out."],
  [/Forficulidae|Anisolabididae|Labiduridae|Spongiphoridae/,"Young earwigs are paler, with thin, nearly straight pincers."]];
function ageTip(id){const f=SP[id]&&SP[id][4]||"";const t=AGETIP.find(x=>x[0].test(f));if(t)return t[1];const g=SP[id]&&SP[id][3];
  return g==="spi"?"Young spiders can look different from adults. Grown males have swollen tips on the two short feelers by the face.":g==="hem"||g==="ort"?"Young ones have no wings or only short wing pads. A few kinds stay wingless as adults.":sizeBlind(id)?"Note its length, which a photo doesn't show.":""}
function ageHTML(raw,ranked){const id=ranked[0].id,tr=raw.find(x=>+x.id===id);if(!tr||sK(id)!=="a")return "";const st=(tr.stage||"").replace("~",""),yg=/^(nymph|young)$/.test(st);
  if(!(sizeBlind(id)?tr.score<.85:yg&&(stageCapped(id,tr.stage)||tr.score<.7)))return "";const t=ageTip(id);return t?`<div class="agen"><b>Young one or a smaller species?</b> The photo alone can't settle it. ${esc(t)}</div>`:""}
/* which life stage or sign the camera matched (see bioclip.js) */
/* a "~" stage (eggs, nymphs, seeds, leaves, mushroom buttons...) only narrows it to the genus, unless the species is the only one of its genus in your list */
let GCNT=null;function stageCapped(id,st){if(!st||!st.endsWith("~"))return false;if(st==="frass~")return true;/* hornworm droppings: many sphinx moths make the same ones */if(!GCNT){GCNT=new Map();for(const k in SP){const g=(SP[k][1]||"").split(" ")[0];GCNT.set(g,(GCNT.get(g)||0)+1)}}return (GCNT.get((SP[id][1]||"").split(" ")[0])||0)>1}
function stageTxt(id,st){if(!st)return "";st=st.replace("~","");const k=sK(id),g=SP[id]&&SP[id][3],fam=SP[id]&&SP[id][4]||"";
  const B={larva:g==="lep"?"caterpillar":"larva",pupa:/Nymphalidae|Papilionidae|Pieridae|Lycaenidae|Hesperiidae|Riodinidae/.test(fam)?"chrysalis":g==="lep"?"cocoon":"pupa",
    egg:/Mantidae|Blattidae|Ectobiidae|Blaberidae|Mantoididae/.test(fam)||g==="ort"&&/Mant/.test(fam)?"egg case":g==="spi"?"egg sac":"eggs",nymph:"nymph",molt:"shed skin",male:"male",female:"female",alate:"winged queen",
    young:k==="p"?"young plant":k==="f"?"young":g==="spi"?"spiderlings":"young",fruit:"fruit or seeds",leaf:"leaves only",under:"underside",frass:"droppings",sign:"sign it leaves (web, nest, gall or damage)"};return B[st]||st}
/* the camera learns from your corrections: when you save a different species than its top pick, that pair is remembered.
   Next time both show up together, the one it wrongly picked is nudged down and the one you chose nudged up. Saving its top pick as-is counts against old corrections. */
let CFX=LS.get("fm_camfix",{pairs:{},ok:{}});
function camLearn(top,id){if(!top)return;CFX=LS.get("fm_camfix",CFX);if(top===id)CFX.ok[id]=(CFX.ok[id]||0)+1;else{const k=top+">"+id;CFX.pairs[k]=(CFX.pairs[k]||0)+1}LS.set("fm_camfix",CFX)}
function camAdj(get,set,ids){const has=new Set(ids.map(Number));const used=[];for(const [k,n0] of Object.entries(CFX.pairs||{})){const [a,b]=k.split(">").map(Number);if(!has.has(a)||!has.has(b))continue;
    const n=Math.max(0,n0-(CFX.pairs[b+">"+a]||0)-.5*((CFX.ok||{})[a]||0));if(n<=0)continue;set(a,get(a)*Math.max(.4,Math.pow(.78,n)));set(b,get(b)*Math.min(1.6,Math.pow(1.15,n)));used.push([a,b,n0])}return used}
/* photo ID screens (Dec 30): big bubble rows, a guard against taps that land just as the screen changes, and a way back to the photo's result.
   P.res keeps the camera's answer, so going back is instant and never runs the model twice. */
let CGT=0;const camGuard=(ms)=>{CGT=Date.now()+(ms||400)};
$("#card").addEventListener("click",e=>{if(e.isTrusted&&Date.now()<CGT){e.preventDefault();e.stopPropagation()}},true);
/* ✕ on a photo asks once, so one stray tap can't throw the photo away */
/* photos picked from inside photo ID stay there: a dark photo backdrop covers the map, and ✕ goes back to the live camera */
function pidBg(P){let b=$("#pidbg");if(!P||!P.back){if(b)b.remove();return}if(!b){b=document.createElement("div");b.id="pidbg";document.body.appendChild(b)}b.style.backgroundImage=`linear-gradient(rgba(8,18,12,.72),rgba(8,18,12,.88)),url("${P.url}")`}
function camX(P){pidBg(P);const b=$("#cX");if(!b)return;let tm=0;b.onclick=()=>{if(b.dataset.sure){clearTimeout(tm);closeCard();if(P&&P.back)openLive();return}b.dataset.sure=1;b.classList.add("sure");b.textContent="Discard photo?";tm=setTimeout(()=>{delete b.dataset.sure;b.classList.remove("sure");b.textContent="✕"},3200)}}
/* note, details and ticks move along when you switch species for the same photo */
function camStash(P){const c=$("#card"),F=c.querySelector(".obform");if(!F||c._P!==P||!$("#cmSave"))return;const o={k:c._k,el:F,ck:{}};for(const i of ["cmPatch","cmPin","cmRoll"]){const e=$("#"+i);if(e&&!e.disabled)o.ck[i]=e.checked}P.fm=o}
function camUnstash(P,id){const c=$("#card"),o=P.fm,k=sK(id);c._P=P;c._k=k;const F=c.querySelector(".obform");if(!o||!F)return false;let kept=false;const lsOf=x=>[...x.querySelectorAll('.obchips[data-ob="ls"] .obc.on')];
  if(o.k===k){F.replaceWith(o.el);kept=true;/* a life stage the camera filled in belongs to the old species */for(const b of lsOf(o.el))if(b.dataset.v===P.lsA)b.classList.remove("on")}
  else{const a=o.el.querySelector(".obnote"),b=F.querySelector(".obnote");if(a&&b)b.value=a.value}
  for(const [i,v] of Object.entries(o.ck)){const e=$("#"+i);if(e&&!e.disabled&&(i!=="cmPatch"||o.k===k))e.checked=v}
  if(DR){const n=$("#cmN");if(n&&n.value)DR.f.cmN=n.value;for(const i in o.ck){const e=$("#"+i);if(e)DR.f[i]=e.checked}drSave()}return kept}
function camPick(P,id,la,lo,near,engine,info){const L=(P.res&&P.res.ranked)||P.rk||[];const r=L.find(x=>x.id===id);P.stage=r&&r.stage||null;P.lk=info||null;camConfirm(P,id,la,lo,near,engine)}
/* the species' own photo next to yours: the built-in one first, a bigger one from iNaturalist when online */
async function camTaxPh(id){const set=()=>{const w=LAWEB.get(id),el=document.querySelector(`#card .cvs[data-id="${id}"]`);if(!w||!w.ph||!el||!/^https:\/\//.test(w.ph))return;const im=new Image();im.onload=()=>{el.textContent="";el.style.backgroundImage=`url("${w.ph.replace(/["\\]/g,"")}")`;el.style.backgroundSize="cover";el.style.backgroundPosition="center";el.dataset.ph=w.ph};im.src=w.ph};
  if(!LAWEB.has(id)){if(S.offline)return;try{const j=await getJSON("https://api.inaturalist.org/v1/taxa/"+id);for(const t of j.results||[])if(t&&t.id)LAWEB.set(t.id,{ph:t.default_photo&&t.default_photo.medium_url,s:String(t.wikipedia_summary||"").replace(/<[^>]+>/g,"").replace(/\s+/g," ").trim()})}catch(e){return}}set()}
const camVs=(P,id)=>`<div class="cvsw"><figure><div class="camph" style="background-image:url('${P.url}')"></div><figcaption>Your photo</figcaption></figure><figure><button type="button" class="cvs" data-id="${id}" aria-label="Photo of ${esc(sN(id))}" style="${esc(thumbCss(id)||"")}">${thumbCss(id)?"":gEm(id)}</button><figcaption>${esc(sN(id))}</figcaption></figure></div>`;
function camVsWire(id){const b=$("#card .cvs");if(b)b.onclick=()=>{if(b.dataset.ph)viewPhoto(b.dataset.ph,sN(id)+" · "+sS(id));else openInfo(id)};camTaxPh(id)}
/* several looks at one subject, close and wide: each counts by how sure it is, so a close look at an empty spot or a wide one where the bug is tiny barely matters */
function camMix(L){L=L.filter(r=>r&&r.length);if(L.length<2)return L[0]||null;const M=new Map();let z=0;for(const r of L){let mx=0;for(const x of r)if(x.score>mx)mx=x.score;const w=Math.pow(mx,1.5)||1e-6;z+=w;
    for(const x of r){let o=M.get(x.id);if(!o)M.set(x.id,o={id:x.id,score:0,stage:null,b:-1,y:0});o.score+=w*x.score;o.y+=w*x.score*(x.young||0);if(x.score>o.b){o.b=x.score;o.stage=x.stage||null}}}
  const out=[...M.values()].map(o=>({id:o.id,score:o.score/z,stage:o.stage,young:o.score?o.y/o.score:0}));out.sort((a,b)=>b.score-a.score);return out}
/* the middle of a photo, closer up */
function camMid(c,k){const q=Math.min(c.width,c.height)*k,o=document.createElement("canvas");o.width=o.height=Math.round(Math.min(q,448));const g=o.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(c,(c.width-q)/2,(c.height-q)/2,q,q,0,0,o.width,o.height);return o}
async function camResult(P,la,lo){camStash(P);drBegin("camres",la,lo,null,P);camGuard();const card=$("#card");const near=!(P.roll&&P.old)&&S.lastCalc&&la!=null&&dist(la,lo,S.lastCalc.at[0],S.lastCalc.at[1])<=S.lastCalc.C.R*1.5?S.lastCalc:null;/* the map's odds are for right now, so an older photo goes by the picture and its own season */
  card.innerHTML=`<div class="cid"><div class="cnav"><b>Photo ID</b><button class="x" id="cX" aria-label="Close">✕</button></div><div id="camTop"><div class="camph" style="background-image:url('${P.url}')"></div></div><p class="fine" id="camSt">Identifying…</p><div id="camBody"></div></div>`;card.classList.remove("hidden");card.scrollTop=0;camX(P);
  let ranked=null,engine=false,raw=null,camErr=null;const body=$("#camBody");
  if(P.res){engine=true;raw=P.res.raw;ranked=P.res.ranked}
  else if(!P.noid&&window.FM_CAM&&window.FM_CAM.ready){$("#camSt").textContent="Identifying on your phone…";try{let r;if(P.idc)r=await window.FM_ID(P.idc);else{const R=[];for(const c of P.vws||[P.big||P.canvas,camMid(P.big||P.canvas,.6)])R.push(await window.FM_ID(c));if(P.sl)R.push(...P.sl);r=camMix(R)}if(P.lv&&r)for(const x of r)x.score=.4*x.score+.6*(P.lv.m.get(+x.id)||0);if(r&&r.length){engine=true;raw=r.filter(x=>SP[x.id]).sort((a,b)=>b.score-a.score);
      // weigh the picture by what is likely at this spot (and season), the way Seek leans on location
      ranked=raw.slice(0,80).map(x=>{const o=near&&near.by.get(+x.id);/* a match that doesn’t fit the season, time of day or habitat ranks lower */const pm=P.nd?1:Math.pow(plaus(+x.id,null,P.old?P.ft:null).mx*(near&&o&&o.hf<.45?.75:1),.6);return {id:+x.id,s:x.score*(o?(.55+.9*o.p):.6)*(stageCapped(+x.id,x.stage)&&!(x.young>.5)?.5:1)*pm,v:x.score,stage:x.stage||null}});const byI=new Map(ranked.map(x=>[x.id,x]));P.camFix=camAdj(i=>byI.get(i).s,(i,v)=>{byI.get(i).s=v},ranked.map(x=>x.id));const z=ranked.reduce((a,b)=>a+b.s,0)||1;ranked.forEach(x=>x.s/=z);ranked.sort((a,b)=>b.s-a.s);/* the spread-out crawling stage of a slime mold looks alike across species, so when it can't settle on one, that entry comes up right under the top guess (its own percentage stays as is) */const pi=ranked.findIndex(x=>x.id===47684);if(pi>1&&sG(ranked[0].id)==="slime"&&ranked[0].s<.7)ranked.splice(1,0,ranked.splice(pi,1)[0]);ranked=ranked.slice(0,12);P.camTop=ranked[0]&&ranked[0].id;P.rk=ranked.slice(0,8);P.res={raw,ranked}}}catch(e){camErr=e;if(!ranked)engine=false}
    /* closed or moved on while it was thinking */if($("#camBody")!==body)return}
  if(!ranked)ranked=near?near.res.slice(0,60).map(r=>({id:r.id,s:r.p})):[];
  if(LS.get("fm_live_off",0)&&engine){const nb=document.createElement("p");nb.className="fine";nb.innerHTML='Live view is off on this phone because it ran out of memory last time, so the camera uses photos. <button class="ft" id="liveRetry" style="display:inline-flex">Try live view again</button>';$("#camSt").before(nb);$("#liveRetry").onclick=()=>{LS.set("fm_live_off",0);closeCard();openLive()}}
  if(engine&&P.camFix&&P.camFix.length){const u=P.camFix[0];const nb=document.createElement("p");nb.className="fine";nb.textContent=`🧠 Adjusted from your past corrections: you said ${sN(u[0])} was really ${sN(u[1])}${u[2]>1?" "+u[2]+" times":""}.`;$("#camSt").after(nb)}
  $("#camSt").textContent=engine?(P.lv?`From ${P.lv.n+1} looks while you followed it.`:P.pt?"From the part you tapped.":""):P.noid?"The page kept reloading during the camera ID, so here are the map's best guesses. Your photo is safe:":camErr?"The camera model couldn't run on this phone, so here are the map's best guesses:":near?"Camera ID isn't set up yet, so these are the map's best guesses for this spot. Tap a group, then what you see:":"Search for what you found:";
  if(!engine&&window.FM_CAM&&!window.FM_CAM.ready){const sb=document.createElement("div");sb.className="camsetup";sb.innerHTML=`<b>Turn on camera ID</b><p class="fine">One-time download of about 170 MB (use Wi-Fi). Your phone then learns all your species and identifies photos offline, like Seek.</p><button class="btn" id="camGo">Set up now</button><div class="camprog hidden" id="camPr"><div></div></div><p class="fine" id="camPt"></p>`;$("#camSt").after(sb);
    $("#camGo").onclick=async()=>{$("#camGo").disabled=true;$("#camPr").classList.remove("hidden");try{await window.FM_CAM.setup((l,f)=>{$("#camPt").textContent=l+" · "+Math.round(f*100)+"%";$("#camPr").firstChild.style.width=Math.round(f*100)+"%"});toast("Camera ID is ready");camResult(P,la,lo)}catch(e){$("#camPt").textContent="Setup stopped: "+(e&&e.message||"error")+". Try again on Wi-Fi.";$("#camGo").disabled=false}}}
  const LA=engine?lookAlike(raw,ranked,P.old?null:near,P):null;
  let grp=null;const go=(id,info)=>{P.sc=card.scrollTop;camPick(P,id,la,lo,near,engine,info)};
  const draw=()=>{camGuard(300);const groups={};for(const r of ranked){const g=sG(r.id);groups[g]=(groups[g]||0)+1}
    const hero=engine&&!LA&&ranked[0];if(hero)$("#camTop").innerHTML=camVs(P,hero.id);
    body.innerHTML=(hero?`<div class="chero"><h3>${esc(sN(hero.id))}</h3><i>${esc(sS(hero.id))}${hero.stage?" · "+esc(stageTxt(hero.id,hero.stage)):""} · ${Math.round(Math.min(1,hero.s)*100)}% match</i><button type="button" class="btn cbig" id="camYes">✓ Yes, log this one</button></div>`:"")+(engine?ladderHTML(raw,ranked,LA&&LA.doubt):"")+(engine?ageHTML(raw,ranked):"")+(LA?LA.html:"")+
      (!engine&&ranked.length?`<div class="ftabs wrap">${Object.entries(groups).sort((a,b)=>b[1]-a[1]).map(([g,n])=>`<button class="ft${grp===g?" on":""}" data-g="${g}">${(GROUPS[g]||GROUPS.oth)[1]} ${esc((GROUPS[g]||GROUPS.oth)[0])} (${n})</button>`).join("")}</div>`:"")+
      `<h4 class="clab" id="camLab"></h4><div class="lgres cbub" id="camRes"></div><div class="trkin" style="margin:12px 0 6px"><input id="camQ" type="search" placeholder="Not listed? Search all species" autocomplete="off"></div><div class="lgres cbub" id="camSr"></div><button class="unsure" id="camUns">🤔 Not sure? Save it to sort out later</button>`;
    if(LA)LA.wire(body,go);if(hero){$("#camYes").onclick=()=>go(hero.id);camVsWire(hero.id)}
    body.querySelectorAll(".ft[data-g]").forEach(b=>b.onclick=()=>{grp=grp===b.dataset.g?null:b.dataset.g;draw()});if($("#camUns"))$("#camUns").onclick=()=>saveUnsure(P,la,lo,ranked);
    const list=(box,ids)=>{box.innerHTML=ids.map(id=>{const r=ranked.find(x=>x.id===id);return `<button type="button" class="trow2" data-id="${id}"><span class="th" style="${esc(thumbCss(id)||"")}">${thumbCss(id)?"":gEm(id)}</span><span class="nm2"><b>${esc(sN(id))}</b><small>${esc(sS(id))}${r&&r.stage?" · "+esc(stageTxt(id,r.stage))+(stageCapped(id,r.stage)?` (${r.stage==="frass~"?"family":"genus"} only, check the species)`:""):""}</small></span>${r?`<em>${Math.round(Math.min(1,r.s)*100)}%</em>`:""}</button>`}).join("");
      box.querySelectorAll(".trow2").forEach(b=>b.onclick=()=>go(+b.dataset.id))};
    const ids=ranked.filter(r=>!grp||sG(r.id)===grp).slice(hero?1:0,engine?8:30).map(r=>r.id);$("#camLab").textContent=!ids.length?"":engine?(hero?"Or is it one of these?":"All the camera's matches"):"Likely at this spot";list($("#camRes"),ids);
    $("#camQ").oninput=e=>{const q=e.target.value;$("#camRes").classList.toggle("hidden",!!q.trim());$("#camLab").classList.toggle("hidden",!!q.trim());list($("#camSr"),q.trim()?taxSearch(q,null,30).filter(x=>x.t==="sp").map(x=>+x.v):[]);if(q.trim().length>2&&!$("#camSr").children.length)$("#camSr").innerHTML=`<p class="fine">Not in the app yet. Save the photo with the button below, then write a note that names it. Journal › Field notes will offer to add it.</p>`}};
  if(engine){const b=document.createElement("button");b.type="button";b.className="btn ghost cwide";b.id="camPt2";b.textContent=P.pt?"Tap a different spot in the photo":"Wrong thing? Tap it in the photo";b.onclick=()=>camPoint(P,la,lo);$("#camSt").after(b)}
  draw();if(P.res&&P.sc)card.scrollTop=P.sc}
function camConfirm(P,id,la,lo,near,engine){camStash(P);camGuard();drBegin("cam",la,lo,{id,engine:!!engine},P);const card=$("#card");const r=near&&near.by.get(id);const ak=la!=null?areaFor(la,lo):null;let t=P.t;const hab=la!=null?(HAB[habAt(la,lo)]||HAB.res)[0]:"";
  const alt=[];for(const x of ((P.res&&P.res.ranked)||P.rk||[]).slice(0,6))if(SP[x.id])alt.push(x);if(alt.length&&!alt.some(x=>x.id===id))alt.unshift({id,s:null});
  card.innerHTML=`<div class="cnav"><button type="button" class="cback" id="cmBack">‹ Photo results</button><button class="x" id="cX" aria-label="Close">✕</button></div>${camVs(P,id)}
   ${alt.length>1?`<div class="calt" id="cmAlt">${alt.map(x=>`<button type="button" data-id="${x.id}" class="${x.id===id?"on":""}"${x.id===id?' aria-current="true"':""}><span class="th" style="${esc(thumbCss(x.id)||"")}">${thumbCss(x.id)?"":gEm(x.id)}</span><b>${esc(sN(x.id))}</b>${x.s!=null?`<em>${Math.round(Math.min(1,x.s)*100)}%</em>`:""}</button>`).join("")}</div>`:""}
   <div class="ch"><div class="nm"><h3>${esc(sN(id))}</h3><i>${esc(sS(id))}</i>${P.stage?`<div><span class="pill" style="background:#7a5532;color:#fff">Matched by its ${esc(stageTxt(id,P.stage))}${stageCapped(id,P.stage)?`: ${P.stage==="frass~"?"family":"genus"} only, you picked the species`:""}</span></div>`:""}${P.lk?`<div><span class="pill" style="background:#364fc7;color:#fff">🔒 Locked in after a look-alike check</span></div>`:""}${r?`<div><span class="pill blue">Map odds here: ${Math.round(r.p*100)}%</span></div>`:""}</div></div>
   <p class="fine">${LADDER(id).map(x=>esc(x[1])).join(" › ")}</p>${hasInfo()&&inJ(id)?`<button class="btn ghost" style="width:100%;margin:4px 0" id="cmInfo">📖 Read its info card</button>`:""}
   <dl class="obs"><dt>When</dt><dd>${P.roll?`<input type="datetime-local" id="cmWhen" class="cmwhen${P.nd?" need":""}" value="${P.nd?"":dtLoc(t)}" max="${dtLoc(tnow())}" aria-label="When the photo was taken"><small id="cmWn">${P.nd?"This photo has no date. When did you take it?":P.wset?"":"From the photo"}</small>`:new Date(t).toLocaleString([], {weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}</dd><dt>Where</dt><dd>${la!=null?`${la.toFixed(5)}, ${lo.toFixed(5)}${S.acc&&(!P.roll||P.src==="here")?` (±${Math.round(S.acc)} m)`:""}<br>${esc(hab)}${P.roll?`<small>${P.src==="photo"?"From the photo":P.src==="here"?"Where you are now":"You picked it"}</small>`:""}`:P.roll?"This photo has no place. Add one to pin it on the map.":"No GPS fix: the pin can't be placed"}${P.roll?`<div class="cmwb"><button type="button" class="ft" id="cmWmap">${la!=null?"Change on map":"Pick on map"}</button>${P.src==="here"?"":`<button type="button" class="ft" id="cmWhere">I’m there now</button>`}</div>`:""}</dd><dt>ID by</dt><dd>${engine?(P.lk?"You, after comparing the camera’s look-alikes":"Camera model, confirmed by you"):"You"}</dd></dl>
   ${obF(id,"cmN",`<label class="rrow" style="margin:6px 0">Note <input id="cmN" type="text" maxlength="200" placeholder="behavior, host plant, how many..."></label>`)}
   ${sK(id)==="p"||sK(id)==="f"&&sG(id)!=="slime"?`<label class="trow"><input type="checkbox" id="cmPatch"> A patch or population here, several ${sK(id)==="f"?"of them":"plants"}, not just one (adds a 3D ${sK(id)==="f"?"fungus":"plant"} marker)</label>`:""}
   <label class="trow"><input type="checkbox" id="cmPin" ${la!=null?"checked":"disabled"}> Pin it on the map (My finds)</label>
   <label class="trow"><input type="checkbox" id="cmJ" ${inJ(id)?"checked":"disabled"}> Check it off in my species list${ak?` (${esc((F.areas.find(a=>a.k===ak)||{}).name||"")})`:inJ(id)?" (as found)":" (not in your list)"}</label>
   ${canRoll()&&!P.roll?`<label class="trow"><input type="checkbox" id="cmRoll" ${LS.get("fm_roll",1)?"checked":""}> Save the photo to my camera roll</label>`:""}
   <button type="button" class="btn ghost cwide" id="cmNat">Copy for iNaturalist</button><button class="unsure" id="cmLater">🤔 Not sure about it? Save it to sort out later</button><div class="csave"><button class="btn cbig" id="cmSave">Save observation</button></div>`;
  card.classList.remove("hidden");card.scrollTop=0;{const kept=camUnstash(P,id);if(window.NGN){if(!kept)NGN.wire(card,id);P.lsA=null;try{const ls=NGN.lsFromCam&&NGN.lsFromCam(P.stage);if(ls&&ls!=="adult"&&!card.querySelector('.obchips[data-ob="ls"] .obc.on')){NGN.prefill(card,{ls});P.lsA=ls}}catch(_){}}}
  camX(P);camVsWire(id);$("#cmBack").onclick=()=>camResult(P,la,lo);if($("#cmAlt")){const sel=$("#cmAlt .on");if(sel)$("#cmAlt").scrollLeft=Math.max(0,sel.offsetLeft-120);$("#cmAlt").querySelectorAll("button").forEach(b=>b.onclick=()=>{if(+b.dataset.id!==id)camPick(P,+b.dataset.id,la,lo,near,engine)})}if($("#cmInfo"))$("#cmInfo").onclick=()=>openInfo(id);$("#cmLater").onclick=()=>saveUnsure(P,la,lo,P.rk&&P.rk.some(x=>x.id===id)?P.rk:[{id,s:null}].concat(P.rk||[]));
  if(P.roll){const go=(c,src)=>{if(!c||c[0]==null){if(src==="here")toast("No GPS fix yet");return}P.src=src;const st=card.scrollTop;camConfirm(P,id,c[0],c[1],null,engine);if($("#cmPin")){$("#cmPin").checked=true;if(DR){DR.f.cmPin=true;drSave()}}card.scrollTop=st};
    $("#cmWmap").onclick=()=>spotPick(la,lo,c=>c&&go(c,"map"));if($("#cmWhere"))$("#cmWhere").onclick=()=>go(bestFix(),"here");
    $("#cmWhen").oninput=e=>{const v=e.target.value,q=v?new Date(v).getTime():0;if(!q){P.nd=1;return}P.nd=0;P.wset=1;P.t=freeT(Math.min(q,tnow()));P.ft=P.t;P.old=tnow()-P.t>30*60e3;$("#cmWhen").classList.remove("need");$("#cmWn").textContent="";if(DR){DR.t=P.t;Object.assign(DR.P,{t:P.t,ft:P.ft,old:P.old,nd:0,wset:1});drSave()}}}
  $("#cmNat").onclick=()=>{const txt=sS(id);(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast("Copied “"+txt+"”. Paste it as the species in iNaturalist")).catch(()=>toast(txt));window.open("https://www.inaturalist.org/observations/upload","_blank","noopener")};
  $("#cmSave").onclick=async()=>{if(P.roll&&P.nd){$("#cmWhen").scrollIntoView({block:"center",behavior:"smooth"});$("#cmWhen").classList.add("need");toast("Add when you took this photo first");return}t=P.t;if(engine)camLearn(P.camTop,id);if($("#cmRoll")){LS.set("fm_roll",$("#cmRoll").checked?1:0);if($("#cmRoll").checked)toRoll(P.blob,id,t)}const key="photo/"+t+".jpg";await savePhoto(new URL(key,location.href).href,P.blob);
    if($("#cmPin").checked&&la!=null){const e={id,la:+la.toFixed(6),lo:+lo.toFixed(6),t,st:"custom",p:r?Math.round(r.p*100)/100:null,miss:0,custom:1,cam:engine?1:0,ph:key};if(P.stage)e.stage=P.stage;if(P.lk)e.lk=1;if($("#cmPatch")&&$("#cmPatch").checked)e.patch=1;const n=$("#cmN").value.trim();if(n)e.note=n;const ob=window.NGN&&NGN.read(card);if(ob){e.ob=ob;if(ob.ls&&NGN.lsStage){const st=NGN.lsStage(ob.ls,e.stage);if(st)e.stage=st}}LOG.push(e);LS.set("fm_log",LOG);if(e.patch)setTimeout(()=>patchInfo(e),900)}
    // the same species already has a bubble within half your radius: count it as "Found it here" for that bubble
    let hit=null;if(la!=null&&S.lastCalc&&!(P.roll&&P.old)){const R2=S.lastCalc.C.R/2;for(const b of S.bub||[]){if(b.id!==id||(b.mine&&b.mine.custom)||b.pin)continue;const d=dist(la,lo,b.la,b.lo);if(d<=R2&&(!hit||d<hit.d))hit={b,d}}}
    if(hit){const b=hit.b;const pinned=$("#cmPin").checked;LOG.push({id,la:+la.toFixed(6),lo:+lo.toFixed(6),t:t+1,st:b.live?"live":b.ring||b.col,p:b.r?Math.round(b.r.p*100)/100:null,miss:0,cam:1,auto:1,dup:pinned?1:0});LS.set("fm_log",LOG)}
    if($("#cmJ").checked)queueJ(P.roll&&P.old?{id,area:ak||"all",t,old:1}:{id,area:ak||"all",t});closeCard();toast(P.roll&&la==null?`Saved: ${sN(id)}, without a map pin because it has no place`:hit?`Saved: ${sN(id)}. Its bubble ${Math.round(hit.d)} m away is marked found`:"Saved: "+sN(id));habDirty=true;recalc(true);renderAcc()}}

/* ---------- live camera: Seek-style ladder that climbs while the camera is open ---------- */
let LIN=null;async function linLoad(){if(LIN)return LIN;try{const j=await (await fetch("cam/lin.json?v=3")).json();LIN=j}catch(e){LIN={n:[],r:{}}}return LIN}
const LRANK=["Kingdom","Phylum","Class","Order","Family","Genus","Species"];
function linOf(id){const r=LIN&&LIN.r[id];const a=r?r.map(i=>LIN.n[i]):[];while(a.length<6)a.push("");return [...a,sN(id)]}
let LV=null;
/* after live view closed unexpectedly, ask instead of jumping straight to the phone's own camera */
function liveChoice(){const card=$("#card");card.innerHTML=`<button class="x cx" id="cX">✕</button><h3 style="margin:0 0 6px">📷 Camera ID</h3><p class="fine" style="margin:0 0 10px">Live view closed unexpectedly last time (the phone most likely ran low on memory). You can try it again, or take a normal photo and the camera ID will still identify it on your phone.</p>
   <div class="cact"><button class="btn" id="lcLive">Try live view again</button><button class="btn ghost" id="lcPhoto">Take a photo instead</button><button class="btn ghost" id="lcRoll">Choose from camera roll</button></div><p class="fine" style="margin-top:8px">Tip: closing other apps first helps. Live view turns itself back on tomorrow.</p>`;
  card.classList.remove("hidden");$("#cX").onclick=closeCard;$("#lcLive").onclick=()=>{LS.set("fm_live_off",0);closeCard();openLive()};$("#lcPhoto").onclick=()=>{closeCard();openCam()};$("#lcRoll").onclick=()=>{closeCard();openRoll()}}
async function openLive(){
  if(!(window.FM_CAM&&window.FM_CAM.ready)||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){openCam();return}
  {const off=LS.get("fm_live_off",0);if(off&&(off===1||Date.now()-off<24*36e5)){liveChoice();return}if(off)LS.set("fm_live_off",0)}
  await linLoad();
  const ov=document.createElement("div");ov.id="live";ov.innerHTML=`<video id="lvV" playsinline muted autoplay></video><div class="lvframe"><button type="button" class="lvzl" id="lvZ" aria-label="Zoom, tap to reset">1×</button></div>
   <div class="lvtrk" id="lvTrk"></div><div class="lvtop"><button class="lvb" id="lvX">✕</button><div class="lvst" id="lvSt">Starting camera…</div><button class="lvb hidden" id="lvTorch" title="Flashlight" aria-label="Flashlight">🔦</button><button class="lvb" id="lvPick" title="Gallery or regular camera" aria-label="Gallery or regular camera" aria-haspopup="true">🖼️</button></div>
   <div class="lvlad" id="lvLad">${LRANK.map((k,i)=>`<i data-i="${i}"></i>`).join("")}</div>
   <div class="lvname" id="lvNm"><b>Point at a living thing</b><small>Hold steady, about a hand's length away</small></div><div class="lvcand" id="lvCand"></div>
   <button class="lvshut" id="lvShut" aria-label="Take photo"></button><button class="lvupd hidden" id="lvUpd"></button>`;
  document.body.appendChild(ov);
  const st={on:true,n:0,ema:new Map(),top:null,steady:0,busy:false,best:null,stream:null};LV=st;
  const mapEl=$("#map");if(mapEl)mapEl.style.visibility="hidden";
  const close=()=>{st.on=false;if(st.stream)st.stream.getTracks().forEach(t=>t.stop());ov.remove();LV=null;if(mapEl)mapEl.style.visibility="";try{localStorage.removeItem("fm_live_open")}catch(e){}};
  try{localStorage.setItem("fm_live_open",String(Date.now()))}catch(e){}
  $("#lvX").onclick=close;/* gallery or the phone's own camera. The photo ID screen stays up (a still of the last view) while you pick and while the photo loads, and comes back to life if you cancel */
  const hold=()=>{let c=null;try{c=v0()?grab(640):null}catch(e){}st.on=false;if(st.stream)st.stream.getTracks().forEach(t=>t.stop());try{localStorage.removeItem("fm_live_open")}catch(e){}ov.classList.add("held");if(c){c.className="lvstill";ov.prepend(c)}
      const b=document.createElement("button");b.type="button";b.className="btn lvback";b.textContent="Back to the live camera";b.onclick=()=>{close();openLive()};ov.appendChild(b);$("#lvSt").textContent="Pick a photo";
      return {busy:()=>{b.remove();$("#lvSt").textContent="Opening your photo…"},done:()=>{if(ov.isConnected)close()},cancel:()=>{if(ov.isConnected){close();openLive()}},gone:()=>!ov.isConnected}};
  const v0=()=>{const q=$("#lvV");return q&&q.videoWidth};
  $("#lvPick").onclick=e=>{e.stopPropagation();const o=$("#lvMenu");if(o){o.remove();return}const m=document.createElement("div");m.id="lvMenu";m.innerHTML='<button type="button" id="lvGal">🖼️<span>Choose from gallery</span></button><button type="button" id="lvReg">📷<span>Use the regular camera</span></button>';ov.appendChild(m);
    $("#lvGal").onclick=()=>{m.remove();openRoll(hold())};$("#lvReg").onclick=()=>{m.remove();openCam(hold())}};
  ov.addEventListener("click",e=>{const m=$("#lvMenu");if(m&&!e.target.closest("#lvMenu,#lvPick"))m.remove()});
  // load the camera model first, then start the video, so the two big memory users never start at the same moment
  if(window.FM_CAM.warm&&!window.FM_CAM.loaded){$("#lvSt").textContent="Loading the camera model…";$("#lvNm").innerHTML="<b>Getting the camera model ready</b><small>Only the first time after the app opens</small>";
    try{await window.FM_CAM.warm()}catch(e){close();toast("Camera model didn't load, so take a photo instead");openCam();return}
    if(!st.on)return}
  try{st.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:640},height:{ideal:480}},audio:false})}
  catch(e){close();toast("Camera blocked, so pick or take a photo instead");openCam();return}
  if(!st.on){st.stream.getTracks().forEach(t=>t.stop());return}/* closed, or off to the gallery, while the camera was starting */
  const v=$("#lvV");v.srcObject=st.stream;try{await v.play()}catch(e){}
  $("#lvSt").textContent="Scanning…";
  const checkNew=()=>window.FM_CAM.missing&&window.FM_CAM.missing().then(m=>{const b=$("#lvUpd");if(!b||!m.length)return;const nS=m.filter(x=>typeof x[0]!=="string").length,nT=m.length-nS;b.textContent=`📥 Teach the camera ${[nS?nS+" new species":"",nT?nT+" life stages and signs":""].filter(Boolean).join(" and ")} (128 MB, Wi-Fi, a few minutes)`;b.classList.remove("hidden");
    b.onclick=async()=>{b.disabled=true;st.paused=true;try{const m0=await window.FM_CAM.missing();const nS=m0.filter(x=>typeof x[0]!=="string").length,nT=m0.length-nS;await window.FM_CAM.update((l,f)=>{b.textContent=l+" · "+Math.round(f*100)+"%"});b.textContent=`✓ Learned ${[nS?nS+" new species":"",nT?nT+" life stages and signs":""].filter(Boolean).join(" and ")||"everything"}`;setTimeout(()=>b.classList.add("hidden"),2500)}catch(e){b.textContent="Update stopped: "+(e&&e.message||"error")+". Tap to retry";b.disabled=false}st.paused=false}});
  /* zoom: the camera's own zoom where the browser allows it, otherwise a center crop (the model and the photo both see exactly what's on screen) */
  const zt={z:1,min:1,max:4,hw:false,track:null};st.zt=zt;
  try{const tr=st.stream.getVideoTracks()[0];zt.track=tr;const cp=tr&&tr.getCapabilities?tr.getCapabilities():{};if(cp&&cp.zoom&&cp.zoom.max>cp.zoom.min){zt.hw=true;zt.min=cp.zoom.min;zt.max=Math.min(cp.zoom.max,Math.max(4,cp.zoom.min*4));const s0=tr.getSettings?tr.getSettings():{};zt.z=s0.zoom||cp.zoom.min}}catch(e){}
  const zEl=$("#lvZ");const zb=()=>zt.hw?zt.min||1:1;const zLab=()=>{const rel=zt.z/zb();zEl.textContent=(rel<1.05?"1":rel>=9.95?Math.round(rel):(Math.round(rel*10)/10).toString())+"×";zEl.classList.toggle("on",rel>=1.05)};
  const setZ=z=>{z=Math.max(zt.min,Math.min(zt.max,z));zt.z=z;if(zt.hw){if(!zt.pend){zt.pend=1;requestAnimationFrame(()=>{zt.pend=0;zt.track.applyConstraints({advanced:[{zoom:zt.z}]}).catch(()=>{zt.hw=false;zt.min=1;zt.max=4;zt.z=1;v.style.transform="";zLab()})})}}else v.style.transform=z>1.01?`scale(${z})`:"";zLab()};
  /* pinch to zoom; the small label at the top of the frame shows the level, and a tap on it goes back to 1× */
  zEl.onclick=e=>{e.stopPropagation();setZ(zb())};zLab();
  /* flashlight: where the browser lets a page switch on the phone's light (most Android phones), a 🔦 button; it pulses when it's dark out */
  {const tb=$("#lvTorch");let on=false;try{const tr=st.stream.getVideoTracks()[0];const cp=tr&&tr.getCapabilities?tr.getCapabilities():{};
    if(cp&&cp.torch){tb.classList.remove("hidden");let lit=null;try{lit=litNow()}catch(e){}if(lit&&lit.L<=1)tb.classList.add("pulse");
      tb.onclick=e=>{e.stopPropagation();on=!on;tr.applyConstraints({advanced:[{torch:on}]}).then(()=>{tb.classList.toggle("on",on);tb.classList.remove("pulse")}).catch(()=>{on=false;tb.classList.add("hidden");toast("This phone wouldn't switch the light on from the browser")})}}
    else{let lit=null;try{lit=litNow()}catch(e){}if(lit&&lit.L<=1)toast("It’s dark: this browser can’t switch on the flashlight from a web page, so use another light (a headlamp or a second phone)",6000)}}catch(e){}}
  {let d0=0,z0=1;const dd=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);ov.addEventListener("touchstart",e=>{if(e.touches.length===2){d0=dd(e.touches);z0=zt.z}},{passive:true});ov.addEventListener("touchmove",e=>{if(e.touches.length===2&&d0){e.preventDefault();setZ(z0*dd(e.touches)/d0)}},{passive:false});ov.addEventListener("touchend",e=>{if(e.touches.length<2)d0=0},{passive:true})}
  const grab=(m)=>{const w=v.videoWidth,h=v.videoHeight;if(!w)return null;const dz=!zt.hw&&zt.z>1.01?zt.z:1;const sw=w/dz,sh=h/dz;const sc=m/Math.min(sw,sh);const c=document.createElement("canvas");c.width=Math.round(sw*sc);c.height=Math.round(sh*sc);const g=c.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(v,(w-sw)/2,(h-sh)/2,sw,sh,0,0,c.width,c.height);return c};
  /* following a running bug (chase.js): about 10 small pictures a second, even while the model is thinking. When something moves by itself, the sharpest frame since
     the last look is kept, cropped to the bug, and used for the next look. When nothing does, looks work exactly like before. */
  const CH={k:0,t:null,w:0,h:0,sm:null,sp:null,best:null,box:null,n:0,last:null};st.ch=CH;
  const sample=()=>{if(!st.on||st.shot||document.hidden||!v.videoWidth||!window.FMChase||!window.FM_CAM.background)return;const w=v.videoWidth,h=v.videoHeight,z=!zt.hw&&zt.z>1.01?zt.z:1;
    const m=96/Math.min(w,h),W=Math.round(w*m)&~1,H=Math.round(h*m)&~1;if(!CH.t||CH.w!==W||CH.h!==H||CH.z!==zt.z){CH.t=FMChase.make(W,H);CH.w=W;CH.h=H;CH.z=zt.z;CH.sm=document.createElement("canvas");CH.sm.width=W;CH.sm.height=H;CH.g=CH.sm.getContext("2d",{willReadFrequently:true});CH.best=CH.box=CH.last=null}
    let c=CH.sp;if(!c||c.width!==w||c.height!==h){c=document.createElement("canvas");c.width=w;c.height=h}CH.sp=c;const g=c.getContext("2d");g.drawImage(v,(w-w/z)/2,(h-h/z)/2,w/z,h/z,0,0,w,h);
    CH.g.imageSmoothingQuality="high";CH.g.drawImage(c,0,0,W,H);const d=CH.g.getImageData(0,0,W,H).data,a=new Float32Array(W*H);for(let i=0;i<a.length;i++)a[i]=.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2];
    const r=CH.t.add(a);CH.box=r.box;const T=$("#lvTrk");if(r.box){if(!CH.best||r.sharp>CH.best.q){const old=CH.best&&CH.best.c;CH.best={c,q:r.sharp,b:r.box,t:Date.now()};CH.sp=old||null}
      const k=Math.max(ov.clientWidth/w,ov.clientHeight/h),s=r.box.s*Math.min(w,h)*k;T.style.cssText=`width:${s}px;height:${s}px;transform:translate(${ov.clientWidth/2+(r.box.x-.5)*w*k-s/2}px,${ov.clientHeight/2+(r.box.y-.5)*h*k-s/2}px)`;T.classList.add("on")}else T.classList.remove("on")};
  const sIv=setInterval(()=>{if(!st.on){clearInterval(sIv);return}try{sample()}catch(e){clearInterval(sIv)}},100);
  const cutTo=(f,k,out,min)=>{const [x,y,q]=FMChase.crop({x:f.b.x,y:f.b.y,s:Math.max(min||0,f.b.s*k)},f.c.width,f.c.height);const c=document.createElement("canvas");c.width=c.height=out;const g=c.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(f.c,x,y,q,q,0,0,out,out);return c};
  /* still subjects: the white box covers only about half the width of the camera picture on a tall phone, so a bug that fills the box used to reach the model tiny.
     Looks now take turns: the box itself, a bit around it, and the whole picture; the last look of each kind counts by how sure it is (camMix). */
  const VW=[1,1.4,0],SL=new Map();let vi=0;
  const boxAt=k=>{const w=v.videoWidth,h=v.videoHeight,fr=ov.querySelector(".lvframe");if(!w||!k)return null;const W=ov.clientWidth,H=ov.clientHeight,f=Math.max(W/w,H/h)*(!zt.hw&&zt.z>1.01?zt.z:1),q=fr.offsetWidth/f*k,m=Math.min(w,h);if(q>m*.85)return null;
    return [Math.max(0,Math.min(w-q,w/2+(fr.offsetLeft-W/2)/f-q/2)),Math.max(0,Math.min(h-q,h/2+(fr.offsetTop-H/2)/f-q/2)),q]};
  const grabBox=(k,out)=>{const b=boxAt(k);if(!b)return null;const c=document.createElement("canvas");c.width=c.height=out;const g=c.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(v,b[0],b[1],b[2],b[2],0,0,out,out);return c};
  const near=()=>S.lastCalc&&S.la!=null&&dist(S.la,S.lo,S.lastCalc.at[0],S.lastCalc.at[1])<=S.lastCalc.C.R*1.5?S.lastCalc:null;
  const lvCands=(deep,L)=>{const box=$("#lvCand");if(!box)return;/* after a few looks without a family, it offers its best three guesses from everything it sees, so a hard subject never leaves you waiting */const wide=deep<3&&st.n>=4;if((deep<3&&!wide)||deep>=6){if(box.dataset.k){box.innerHTML="";box.dataset.k=""}return}
    const c=[];let tot=0;for(const [k,p] of st.ema){const l=linOf(k);if(wide||l[deep]===L[deep]){c.push([k,p]);tot+=p}}c.sort((x,y)=>y[1]-x[1]);const top3=c.slice(0,3).filter(x=>x[1]/tot>=(wide?.05:.12));
    const key=top3.map(x=>x[0]+":"+Math.round(20*x[1]/tot)).join(",");if(box.dataset.k===key)return;
    /* the buttons hold still: same species keep their places and only the % changes, and a new set waits a moment so it can't swap under your finger */
    const ids3=top3.map(x=>x[0]),had=[...box.querySelectorAll("button")];if(had.length&&had.length===ids3.length&&had.every(b=>ids3.includes(+b.dataset.id))){box.dataset.k=key;had.forEach(b=>{const x=top3.find(y=>y[0]===+b.dataset.id);b.querySelector("i").textContent=Math.round(100*x[1]/tot)+"%"});return}
    if(had.length&&Date.now()-(+box.dataset.t||0)<1500)return;box.dataset.t=Date.now();box.dataset.k=key;
    box.innerHTML=top3.length?top3.map(([k,p])=>`<button type="button" data-id="${k}"><b>${esc(sN(k))}</b><i>${Math.round(100*p/tot)}%</i></button>`).join(""):"";
    box.querySelectorAll("button").forEach(b=>b.onclick=e=>{e.stopPropagation();shoot(+b.dataset.id)})};
  const tick=async()=>{if(!st.on)return;if(st.busy||st.paused||!v.videoWidth||document.hidden){setTimeout(tick,250);return}
    st.busy=true;try{const t0=performance.now();let f=CH.box&&CH.best&&Date.now()-CH.best.t<2500?CH.best:null;/* every third look of a chase still checks the box */if(f&&CH.n>1&&++CH.k%3===0)f=null;const chk=!f&&!!CH.box&&CH.n>1;
      let k=0,c=null;if(f)c=cutTo(f,1,224);else{k=chk?1:VW[vi++%VW.length];c=grabBox(k,224);if(!c){k=0;c=grab(224)}}if(f){CH.last=f;CH.best=null}
      const r=c&&await window.FM_ID(c);
      /* looks at one running bug count together: each angle adds to the rest instead of pushing the last one out */
      if(r){if(f){CH.n++;const k=1/Math.min(CH.n,6);if(CH.n===1||!CH.sum)CH.sum=new Map(r.map(x=>[+x.id,x.score]));else for(const x of r)CH.sum.set(+x.id,(CH.sum.get(+x.id)||0)*(1-k)+x.score*k);CH.miss=0}else if(CH.n&&!chk&&++CH.miss>1){CH.n=0;CH.sum=null}}st.follow=!!f||chk;st.ms=st.ms?st.ms*.7+(performance.now()-t0)*.3:performance.now()-t0;if(r&&st.on){if(!f)SL.set(k,{r,t:Date.now()});const now=Date.now(),ms=Math.max(6000,st.ms*4.5);for(const [q,x] of SL)if(now-x.t>ms)SL.delete(q);const L=[...SL.values()].map(x=>x.r);if(CH.sum&&CH.n){const cs=[];for(const [id,sc] of CH.sum)cs.push({id,score:sc,stage:st.stg&&st.stg.get(id)||null});L.push(cs)}step(camMix(L)||r);if(++st.n===5)checkNew()}}catch(e){$("#lvSt").textContent="The model stopped: "+(e&&e.message||"error")}
    st.busy=false;if(st.on)setTimeout(tick,60)};
  const step=(r)=>{const N=near();const now=new Map();let z=0;st.stg=st.stg||new Map();for(const x of r)st.stg.set(+x.id,x.stage||null);
    // picture odds, leaned on what's likely at this spot (like the photo flow)
    for(const x of r){if(!SP[x.id])continue;const o=N&&N.by.get(+x.id);const s=x.score*(o?(.7+.6*o.p):.65);now.set(+x.id,s)}
    camAdj(i=>now.get(i),(i,v)=>now.set(i,v),[...now.keys()]);for(const v of now.values())z+=v;
    const a=!st.ema.size?1:st.follow&&CH.n>1?Math.max(.25,1/CH.n):.6;const keys=new Set([...now.keys(),...st.ema.keys()]);
    for(const k of keys){const nv=(now.get(k)||0)/(z||1);const ov2=st.ema.get(k)||0;const m=ov2*(1-a)+nv*a;if(m<1e-4)st.ema.delete(k);else st.ema.set(k,m)}
    let top=null,tp=0,p2=0;for(const [k,p] of st.ema)if(p>tp){p2=tp;tp=p;top=k}else if(p>p2)p2=p;let fTop=null,fp=0;for(const [k,v] of now)if(v>fp){fp=v;fTop=k}fp/=(z||1);
    if(top===st.top)st.steady++;else{st.top=top;st.steady=0}
    if(!top)return;const L=linOf(top);const sums=L.map(()=>0);
    for(const [k,p] of st.ema){const l=linOf(k);for(let i=0;i<7;i++){if(l[i]&&l[i]===L[i])sums[i]+=p;else break}}
    // a rank lights once it holds at least 60% and the frames agree
    const spOK=(sums[6]>=.7&&st.steady>=1)||(tp>=.5&&tp>=2.5*p2&&st.steady>=1)||(fTop===top&&fp>=.8&&tp>=.45);
    const pL=st.prevL;st.prevL=L;
    /* best rival branch at each rank (e.g. the next most likely genus): a rank also lights when it leads its rivals 3 to 1, even if the long tail of unlikely species keeps it under 60% */
    const riv=[0,0,0,0,0,0,0];{const G=[new Map(),new Map(),new Map(),new Map(),new Map(),new Map()];for(const [k,p] of st.ema){const l=linOf(k);for(let i=0;i<6;i++){if(!l[i])break;G[i].set(l[i],(G[i].get(l[i])||0)+p)}}for(let i=0;i<6;i++)for(const [nm,p] of G[i])if(nm!==L[i]&&p>riv[i])riv[i]=p;riv[6]=p2}
    const lead=i=>sums[i]>=.6||(sums[i]>=.3&&sums[i]>=3*riv[i]);
    let deep=-1;for(let i=0;i<7;i++){if(L[i]&&(i===6?spOK:lead(i)&&(i<3||(pL&&pL[i]===L[i]))))deep=i;else if(L[i])break}
    const capS=st.stg&&stageCapped(top,st.stg.get(top));if(capS&&deep>5)deep=5;if(capS&&deep>4&&st.stg.get(top)==="frass~")deep=4;const bl=deep>=5&&sizeBlind(top)&&sums[6]<.85;if(bl)deep=sums[5]>=.85?5:4;let dbt=null;if(deep===6){const q=plaus(top,N);if(q.m<.45){deep=5;dbt=q}}
    if(deep===6)st.lock={id:top,t:Date.now(),stage:st.stg&&st.stg.get(top)||null,L};
    else if(st.lock&&Date.now()-st.lock.t<4000&&st.lock.L[5]&&st.lock.L[5]===L[5]&&deep>=3){top=st.lock.id;deep=6;dbt=null}
    st.best={id:top,deep,L:deep===6&&st.lock&&st.lock.id===top?st.lock.L:L,sums,stage:st.stg&&st.stg.get(top)||null};
    lvCands(deep,L);
    $("#lvLad").querySelectorAll("i").forEach((d,i)=>{d.className=i<=deep?"on":"";d.title=LRANK[i]});
    const nm=$("#lvNm");
    if(deep===6){const sg=st.stg&&st.stg.get(top);nm.innerHTML=`<b>${esc(sN(top))}${sg?" · "+esc(stageTxt(top,sg)):""}</b><small>${esc(sS(top))} · ${GRPX.has(+top)?"Group found!":"Species found!"} Take the photo</small>`;$("#lvShut").classList.add("pulse");$("#lvSt").textContent=GRPX.has(+top)?"Group found":"Species found"}
    else{$("#lvShut").classList.remove("pulse");
      if(deep<0){nm.innerHTML=`<b>Scanning…</b><small>Get closer and hold steady</small>`;$("#lvSt").textContent="Scanning…"}
      else{const k=LRANK[deep];const val=L[deep];nm.innerHTML=`<b>${esc(k)}: ${esc(val)}</b><small>${dbt&&deep===5?`Looks like ${esc(sN(top))}, but ${esc(dbt.flags.length?dbt.flags[0][1].toLowerCase():"it doesn’t fit here")}. Take the photo to compare look-alikes`:capS&&(deep===5||deep===4&&st.stg.get(top)==="frass~")?`Looks like the ${esc(stageTxt(top,st.stg.get(top)))}: that alone can't confirm the species. Take the photo to pick it`:bl?"Could be a young one or a smaller species. Take the photo to compare":deep>=3?"Keep steady for a closer ID":"Move closer to see more"}</small>`;$("#lvSt").textContent=k+" found"}
      if(st.follow){$("#lvSt").textContent=`Following it · ${CH.n} look${CH.n>1?"s":""}`;const sm=nm.querySelector("small");if(sm&&/steady|Move closer/.test(sm.textContent))sm.textContent="Keep it in view, every angle adds up"}
      {const sm=nm.querySelector("small");if(sm&&$("#lvCand button")&&/steady|Move closer|Keep it in view/.test(sm.textContent))sm.textContent="Is it one of these? Tap it to take the photo"}}};
  const shoot=async(force)=>{if(st.shot)return;st.shot=true;st.paused=true;
    /* a running bug: use the sharpest frame from the last moment instead of whatever the tap happened to catch, a little wider than the crop the model saw */
    const sf=CH.box&&[CH.best,CH.last].filter(f=>f&&Date.now()-f.t<1600).sort((a,b)=>b.q-a.q)[0]||null;const c=sf?cutTo(sf,1.7,1024,.6):grab(1024);if(!c){st.shot=false;st.paused=false;return}const best=force?{id:force,deep:6,stage:st.stg&&st.stg.get(force)||null}:st.best;const bf=bestFix();const la=bf[0],lo=bf[1];
    /* stop the video first so the photo isn't encoded while the camera and model are both busy */
    if(st.stream)st.stream.getTracks().forEach(t=>t.stop());
    const vb=sf?null:[grabBox(1,336),grabBox(1.4,448)].filter(Boolean),lk=sf?[]:[...SL.values()].filter(x=>Date.now()-x.t<7000).map(x=>x.r);const P={canvas:c,idc:sf?cutTo(sf,1,448):null,vws:vb&&vb.length?(vb.length>1?vb:[...vb,c]):null,/* the live looks of the last few seconds count too, in case the bug slipped to the edge as the photo was taken */sl:lk.length?lk:null,lv:CH.sum&&CH.n>1?{n:CH.n,m:CH.sum}:null,url:c.toDataURL("image/jpeg",.8),blob:await new Promise(ok=>c.toBlob(ok,"image/jpeg",.85)),stage:best&&best.deep>=6?best.stage:null,camTop:best&&best.deep>=6?best.id:null,rk:[...st.ema].filter(x=>SP[x[0]]).sort((a,b)=>b[1]-a[1]).slice(0,6).filter(x=>x[1]>=.02).map(([id,s])=>({id:+id,s,v:s,stage:st.stg&&st.stg.get(id)||null}))};
    close();
    if(best&&best.deep>=6)camConfirm(P,best.id,la,lo,near(),true);else camResult(P,la,lo)};
  $("#lvShut").onclick=()=>shoot();
  tick()}

/* ---------- steadier GPS: drop poor fixes and blend each new fix by its accuracy (a small Kalman filter), so the dot stops jumping ---------- */
const KF={la:null,lo:null,v:0,t:0};
/* recent raw GPS fixes; a find is saved at the accuracy-weighted middle of the last minute's fixes near you, not just the latest one */
const RAWFIX=[];function bestFix(){const now=Date.now();const L=RAWFIX.filter(f=>now-f[0]<60e3&&S.la!=null&&dist(f[1],f[2],S.la,S.lo)<60);if(L.length<2)return [S.la,S.lo];let w=0,a=0,b=0;for(const f of L){const k=1/(f[3]*f[3]);w+=k;a+=f[1]*k;b+=f[2]*k}return [a/w,b/w]}
function smoothFix(la,lo,acc,spd,t){acc=Math.max(3,acc||30);t=t||Date.now();RAWFIX.push([t,la,lo,acc]);while(RAWFIX.length>40)RAWFIX.shift();
  if(KF.la==null||t-KF.t>60e3){Object.assign(KF,{la,lo,v:acc*acc,t});return [la,lo,acc]}
  const dt=Math.max(0,(t-KF.t)/1000);const sp=spd!=null&&spd>=0?Math.max(1.2,spd):1.5;
  // drop a fix much worse than what we have, unless the last good one is getting old
  if(acc>Math.max(40,3*Math.sqrt(KF.v))&&dt<20)return null;
  // a jump far faster than walking or driving with a weak fix is a glitch
  const d=dist(KF.la,KF.lo,la,lo);if(dt>0&&d/dt>45&&acc>15)return null;
  const v=KF.v+dt*sp*sp;const k=v/(v+acc*acc);KF.la+=k*(la-KF.la);KF.lo+=k*(lo-KF.lo);KF.v=(1-k)*v;KF.t=t;return [KF.la,KF.lo,Math.sqrt(KF.v)]}
/* ---------- which way you're facing: compass when the phone allows it, else your walking direction ---------- */
const HD={h:null,src:null,t:0,ask:false};
function headTo(h,src){if(h==null||isNaN(h))return;h=((h%360)+360)%360;if(src==="gps"&&HD.src==="compass"&&Date.now()-HD.t<5000)return;
  if(HD.h==null)HD.h=h;else{let d=((h-HD.h+540)%360)-180;HD.h=((HD.h+d*(src==="compass"?.25:.6))+360)%360}HD.src=src;HD.t=Date.now();paintHead()}
let headRAF=0,headT=0;function paintHead(){if(headRAF)return;const hw=MP().head;if(hw&&Date.now()-headT<hw){headRAF=1;setTimeout(()=>{headRAF=0;paintHead()},hw);return}headRAF=requestAnimationFrame(()=>{headRAF=0;headT=Date.now();if(!meM)return;const c=meM.getElement().querySelector(".cone");if(!c)return;
  if(HD.h==null||Date.now()-HD.t>30000){c.style.display="none";return}c.style.display="";meM.setRotation(HD.h);trackPaint()})}
function onOri(e){let h=null;if(e.webkitCompassHeading!=null)h=e.webkitCompassHeading;else if(e.absolute&&e.alpha!=null)h=360-e.alpha;if(h==null)return;
  const so=(screen.orientation&&screen.orientation.angle)||window.orientation||0;headTo(h+so,"compass")}
let oriOn=false;function startCompass(fromTap){if(oriOn)return;const go=()=>{oriOn=true;if("ondeviceorientationabsolute" in window)window.addEventListener("deviceorientationabsolute",onOri);window.addEventListener("deviceorientation",onOri)};
  const D=window.DeviceOrientationEvent;if(D&&typeof D.requestPermission==="function"){if(!fromTap)return;D.requestPermission().then(r=>{if(r==="granted")go();else toast("Compass is off, so the cone follows your walking direction")}).catch(()=>{})}else go()}
/* ---------- your own marked spots (My finds mode: tap the map, then "Mark a spot") and names/notes on any marker ---------- */
function saveUZ(){LS.set("fm_zones",UZ);COMMS=UZ.filter(u=>u.type==="comm");habDirty=true;try{drawComm()}catch(e){}}
function drawUZ(){const src=map&&map.getSource("uz");if(!src)return;const show=S.custom||S.mode==="micro";
  src.setData({type:"FeatureCollection",features:show?UZ.filter(u=>u.type!=="comm").map(u=>({type:"Feature",properties:{},geometry:{type:"Polygon",coordinates:[circ(u.la,u.lo,u.r,36)]}})):[]})}
const MN=LS.get("fm_mnote",{});
function mnOf(o){if(!o)return null;if(o.own)return {name:o.own.name||"",note:o.own.note||""};if(o.pin&&o.mine)return {name:o.mine.name||"",note:o.mine.note||""};if(o.key&&MN[o.key])return MN[o.key];if(o.type&&o.mine){for(const e of LOG)if(e.patch&&!e.miss&&(e.name||e.note)&&dist(o.la,o.lo,e.la,e.lo)<25)return {name:e.name||"",note:e.note||""}}return o.key?MN[o.key]||null:null}
function mkName(o,def){const m=mnOf(o);return m&&m.name?m.name:def}
function remark(o){for(const k of [...MK.keys()])if(k.startsWith(o.key+"|")){MK.get(k).remove();MK.delete(k)}drawMarkers()}
function addNoteBtn(o,def){const card=$("#card");if(!card||!o||!o.key||card.querySelector(".mnbox"))return;const ch=card.querySelector(".ch");if(!ch)return;const m=mnOf(o)||{};
  const box=document.createElement("div");box.className="mnbox";
  const show=()=>{box.innerHTML=`${m.name?`<div class="mnname">🏷️ <b></b> <small></small></div>`:""}${m.note?`<div class="mnnote">📝 <span></span></div>`:""}<div class="cact mnacts"><button class="btn ghost mnbtn" type="button" data-f="name">🏷️ ${m.name?"Rename":"Add a name"}</button><button class="btn ghost mnbtn" type="button" data-f="note">📝 ${m.note?"Edit note":"Add a note"}</button></div>`;
    if(m.name){box.querySelector(".mnname b").textContent=m.name;box.querySelector(".mnname small").textContent="("+def+")"}if(m.note)box.querySelector(".mnnote span").textContent=m.note;
    box.querySelectorAll(".mnbtn").forEach(b=>b.onclick=e=>{e.stopPropagation();edit(b.dataset.f)});
    const tn=box.querySelector(".mnname"),tt=box.querySelector(".mnnote");if(tn)tn.onclick=e=>{e.stopPropagation();edit("name")};if(tt)tt.onclick=e=>{e.stopPropagation();edit("note")}};
  /* one field at a time: tap the name or the note to change just that */
  const edit=f=>{const nm=f==="name";box.innerHTML=`<label class="rrow">${nm?"Name":"Note"} <input class="mnI ${nm?"mnN":"mnT"}" type="text" maxlength="${nm?40:200}" placeholder="${nm?esc(def):"what's here, when to check..."}"></label><div class="cact"><button class="btn mnS" type="button">Save</button><button class="btn ghost mnC" type="button">Cancel</button></div>`;
    const inp=box.querySelector(".mnI");inp.value=m[f]||"";inp.focus();
    box.querySelector(".mnC").onclick=e=>{e.stopPropagation();show()};
    box.querySelector(".mnS").onclick=e=>{e.stopPropagation();m[f]=inp.value.trim();m.name=m.name||"";m.note=m.note||"";
      if(o.own){o.own.name=m.name;if(o.own.note!==m.note)o.own.nt=tnow();o.own.note=m.note;saveUZ()}else if(o.pin&&o.mine){o.mine.name=m.name;o.mine.note=m.note;LS.set("fm_log",LOG)}else{if(m.name||m.note)MN[o.key]=Object.assign({name:m.name,note:m.note,t:tnow()},o.la!=null?{la:+(+o.la).toFixed(6),lo:+(+o.lo).toFixed(6)}:{},o.id&&SP[o.id]?{id:+o.id}:{});else delete MN[o.key];LS.set("fm_mnote",MN)}if(window.NGN)NGN._reset();
      if(TRK&&TRK.key===o.key){TRK.n=m.name||def;LS.set("fm_trk",TRK);trackPaint(true)}remark(o);show();toast(nm?"Name saved":"Note saved")}};
  show();ch.after(box)}
const ZMAP=[["comm","Plant community","Pick 3 or more plants and the map works out the habitat","p"],["plant","Plant or fungus patch","Shows as a 3D plant marker in the normal map modes","p"],["nest","Nest or gathering spot","Shows as a nest marker in the normal map modes","a"]];
function zoneSheet(la,lo,u,only){const card=$("#card");const micro=["yard",...Object.keys(MZT).filter(k=>k!=="yard")];const pre=!u&&ZPRE;ZPRE=null;let ty=u?u.type:pre?pre.type:"yard";let sp=u&&u.sp?u.sp.slice():pre?pre.sp.slice():[];let gr=u&&u.gr?u.gr.slice():[];const gOk=()=>!need()&&ty!=="comm"&&window.NGN&&NGN.grpSearch;
  if(!u)drBegin("zone",la,lo,{ty,sp:sp.slice()});const drz=()=>{if(!u&&DR&&DR.k==="zone"){DR.ty=ty;DR.sp=sp.slice();drSave()}};
  const icon=t=>t==="comm"?window.FM3D.icon("shrub"):t==="plant"?window.FM3D.icon("flower"):t==="nest"?"data:image/svg+xml,"+encodeURIComponent(NESTSVG("🪺")):window.FM3D.icon("mz_"+t);
  const btn=(t,l)=>`<button type="button" class="zt${t===ty?" on":""}" data-t="${t}"><img src="${icon(t)}" alt=""><span>${esc(l)}</span></button>`;
  card.innerHTML=`<button class="x cx" id="cX">✕</button><h3 style="margin:0 0 2px">${u?"Edit your spot":"Mark a spot here"}</h3><p class="fine">Pick what kind of spot it is. It uses the same odds as the map's own markers, and every find or "Not here" inside it teaches the map.</p>
   <h4 class="zh">Map markers <small>(normal modes)</small></h4><div class="zgrid">${ZMAP.map(z=>btn(z[0],z[1])).join("")}</div>
   <h4 class="zh">Micro spots <small>(Micro mode)</small></h4><div class="zgrid">${micro.map(t=>btn(t,MZT[t][0])).join("")}</div>
   <div id="zSpW"><h4 class="zh" id="zSpH"></h4><div class="ftabs wrap" id="zSp"></div><div id="zHab" class="zhab"></div><div class="trkin"><input id="zQ" type="search" placeholder="Search your species list" autocomplete="off"></div><div class="lgres" id="zRes"></div></div>
   <label class="rrow">Name <input id="zN" type="text" maxlength="40" placeholder="e.g. Backyard, Porch light, Big oak"></label>
   <label class="rrow">Note <input id="zT" type="text" maxlength="200" placeholder="optional"></label>
   <label class="rrow" id="zRw">Size <input id="zR" type="range" min="6" max="80" step="1"> <b id="zRv"></b></label>
   <p class="fine" id="zErr" style="color:#b42318"></p>
   <div class="cact"><button class="btn" id="zS">${u?(only?"Save":"Save changes"):"📍 Save spot"}</button>${u?(only?`<button class="btn ghost" id="zBk">Back</button>`:`<button class="btn ghost" id="zD">🗑 Remove</button>`):`<button class="btn ghost" id="zB">Back</button>`}</div>`;
  card.classList.remove("hidden");card.scrollTop=0;
  if(u&&only){const hs=[...card.querySelectorAll("h4.zh")].filter(h=>h.id!=="zSpH");const sec={kind:[...hs,...card.querySelectorAll(".zgrid")],sp:[$("#zSpW")],name:[$("#zN").parentNode],note:[$("#zT").parentNode],size:[$("#zRw")]};
    for(const k in sec)if(k!==only&&!(only==="kind"&&k==="sp"))sec[k].forEach(e=>e.classList.add("edhide"));card.querySelector("p.fine").classList.add("edhide");
    $("#card h3").textContent={kind:"Change the kind",sp:"Change the species",name:"Rename",note:"Edit the note",size:"Change the size"}[only]||"Edit";$("#zBk").onclick=()=>zoneMenu(u);if(only==="name")$("#zN").focus();if(only==="note")$("#zT").focus()}
  const kinds=()=>ty==="comm"?{p:1}:ty==="plant"?{p:1,f:1}:ty==="nest"?{a:1}:{a:1,p:1,f:1};const need=()=>ty==="plant"||ty==="nest";
  const spDraw=()=>{drz();$("#zSpH").innerHTML=ty==="comm"?"Plants it's mostly made of <small>(3 or more, up to 12)</small>":ty==="plant"?"Which plant or fungus? <small>(required)</small>":ty==="nest"?"Which bug nests or gathers here? <small>(required)</small>":"Main species here <small>(optional, up to 10)</small>";
    $("#zSp").innerHTML=sp.map((id,i)=>`<button type="button" class="ft on" data-i="${i}">${esc(sN(id))} ✕</button>`).join("")+(gOk()?gr.map(k=>NGN.grp(k)).filter(Boolean).map(g=>`<button type="button" class="ft on" data-k="${esc(g.k)}">${esc(g.name)}, not sure which ✕</button>`).join(""):"");$("#zSp").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{gr=gr.filter(k=>k!==b.dataset.k);spDraw()});$("#zSp").querySelectorAll(".ft[data-i]").forEach(b=>b.onclick=()=>{sp.splice(+b.dataset.i,1);spDraw()});$("#zRw").style.display=ty==="plant"?"none":"";commPrev($("#zHab"),ty==="comm"?sp:null)};
  const run=()=>{const q=$("#zQ").value;const K=kinds();const ids=q.trim()?taxSearch(q,K,20).filter(x=>x.t==="sp").map(x=>+x.v).filter(id=>SP[id]&&K[sK(id)==="a"?"a":sK(id)]):[];
    $("#zRes").innerHTML=(gOk()&&q.trim().length>2?NGN.grpSearch(q,2).map(k=>NGN.grp(k)).map(g=>`<button type="button" class="trow2" data-k="${esc(g.k)}"><span class="th">${gEm(g.ids[0])}</span><b>${esc(g.name)}, not sure which</b><small>${esc(g.sci||"group")}</small></button>`).join(""):"")+ids.map(id=>`<button type="button" class="trow2" data-id="${id}"><span class="th" style="${thumbCss(id)||""}">${thumbCss(id)?"":gEm(id)}</span><b>${esc(sN(id))}</b><small>${esc(sS(id))}</small></button>`).join("");
    $("#zRes").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{if(!gr.includes(b.dataset.k))gr.push(b.dataset.k);$("#zQ").value="";run();spDraw()});
    $("#zRes").querySelectorAll(".trow2[data-id]").forEach(b=>b.onclick=()=>{const id=+b.dataset.id;if(need())sp=[id];else if(!sp.includes(id)&&sp.length<(ty==="comm"?12:10))sp.push(id);$("#zQ").value="";run();spDraw()})};
  $("#zQ").oninput=run;
  const r=$("#zR");r.value=u?u.r:25;const rv=()=>{$("#zRv").textContent=`about ${Math.round(r.value*2)} m across`};r.oninput=()=>{r.dataset.set=1;rv()};rv();$("#zN").value=u&&u.name||"";$("#zT").value=u&&u.note||"";
  card.querySelectorAll(".zt").forEach(b=>b.onclick=()=>{const was=need();ty=b.dataset.t;card.querySelectorAll(".zt").forEach(x=>x.classList.toggle("on",x===b));
    if(need())sp=sp.filter(id=>kinds()[sK(id)==="a"?"a":sK(id)]).slice(0,1);if(!u&&!r.dataset.set){r.value=ty==="comm"?30:ty==="yard"?25:ty==="nest"?6:ty==="lawn"||ty==="lamp"?20:12;rv()}spDraw();run()});spDraw();
  $("#cX").onclick=()=>{closeCard();if(pinM){pinM.remove();pinM=null}};if($("#zB"))$("#zB").onclick=()=>openLogSheet(la,lo);
  const drop=()=>{if(!u)return;if(u._log){const i=LOG.indexOf(u._log);if(i>=0)LOG.splice(i,1);LS.set("fm_log",LOG);habDirty=true}else{UZ=UZ.filter(x=>x!==u);saveUZ()}};
  if($("#zD"))$("#zD").onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to remove";return}drop();closeCard();toast("Removed");recalc(true)};
  $("#zS").onclick=()=>{if(ty==="comm"&&sp.length<3){$("#zErr").textContent="Add at least 3 plants so the habitat can be worked out.";return}if(need()&&!sp.length){$("#zErr").textContent=ty==="plant"?"Pick the plant or fungus first.":"Pick the bug first.";return}const name=$("#zN").value.trim(),note=$("#zT").value.trim();
    if(ty==="plant"){// a plant or fungus patch is your own find with a 3D marker, so it feeds hosts, odds and learning like any find
      if(u&&u._log){const e=u._log;e.id=sp[0];if(name)e.name=name;else delete e.name;if(note)e.note=note;else delete e.note;LS.set("fm_log",LOG);
        for(const q of S.plants||[])if(MN[q.key]&&dist(q.la,q.lo,e.la,e.lo)<25){delete MN[q.key];LS.set("fm_mnote",MN)}closeCard();toast("Patch updated");habDirty=true;recalc(true);setTimeout(()=>{for(const q of S.plants||[])if(dist(q.la,q.lo,e.la,e.lo)<30)remark(q)},900);return}
      drop();const e={id:sp[0],la:+la.toFixed(6),lo:+lo.toFixed(6),t:tnow(),st:"custom",p:null,miss:0,custom:1,patch:1,zone:1};if(name)e.name=name;if(note)e.note=note;LOG.push(e);LS.set("fm_log",LOG);
      if(pinM){pinM.remove();pinM=null}closeCard();toast("Patch saved: "+sN(sp[0]));habDirty=true;recalc(true);if(name||note)setTimeout(()=>{let b=null;for(const q of S.plants||[]){const d=dist(q.la,q.lo,e.la,e.lo);if(d<25&&(!b||d<b.d))b={q,d}}if(b){MN[b.q.key]={name,note};LS.set("fm_mnote",MN);remark(b.q)}},900);return}
    if(u&&u._log){drop();u=null}const v={type:ty,r:+r.value,name,note,sp};if(gOk()&&gr.length||u&&u.gr)v.gr=gOk()?gr:[];if(u&&u.no)v.no=u.no.filter(i=>!sp.includes(i));if(ty==="comm"){const c=commHab(sp);Object.assign(v,{k:c.k,k2:c.k2||null,conf:c.conf,fit:c.fit,t:tnow(),ang:null})}else if(u&&u.type==="comm"){delete u.k;delete u.k2;delete u.conf}if(u)Object.assign(u,v);else UZ.push(Object.assign({id:Date.now().toString(36),la:+la.toFixed(6),lo:+lo.toFixed(6),t:tnow()},v));saveUZ();
    if(pinM){pinM.remove();pinM=null}closeCard();if(ty==="comm"){toast((u?"Community updated: ":"Community saved: ")+commName(v));recalc(true);return}toast(u?"Spot updated":ty==="nest"?"Nest spot saved. It shows with the nest markers":"Spot saved. It shows in Micro mode and My finds");recalc(true)}}
const _oNE=openNest;openNest=function(q){_oNE(q);if(!q.own)return;const card=$("#card");{const h=[...card.querySelectorAll("h4")].find(x=>/Species here/.test(x.textContent));if(h)h.textContent="Species you added"}const pill=card.querySelector(".nm .pill");if(pill){pill.textContent="Your spot";pill.style.background="#2f6f9f"}
  const i=card.querySelector(".nm i");if(i)i.textContent="Marked by you"+(q.mine?` · ${q.mine} find${q.mine>1?"s":""} here since`:"");const h=card.querySelector(".nm h3");if(h&&q.own.name)h.textContent=q.own.name;
  if(q.own.note){const ul=card.querySelector("ul.why");if(ul){const n=document.createElement("li");n.innerHTML=`<span>📝</span><span></span>`;n.lastChild.textContent=q.own.note;ul.appendChild(n)}}
  const b=document.createElement("button");b.type="button";b.className="btn ghost";b.style.width="100%";b.textContent="✎ Edit or remove this spot";b.onclick=e=>{e.stopPropagation();zoneMenu(q.own)};const ch=card.querySelector(".ch");if(ch)ch.after(b);else card.appendChild(b)};
const _oPL=openPlant;openPlant=function(p){_oPL(p);if(!p.mine)return;const card=$("#card");const ch=card.querySelector(".ch");if(!ch)return;
  const mine=LOG.filter(e=>e.patch&&!e.miss&&SP[e.id]&&dist(p.la,p.lo,e.la,e.lo)<30&&(!p.sp||p.sp.has(e.id)));
  for(const e of mine.slice(0,3).reverse()){const b=document.createElement("button");b.type="button";b.className="btn ghost";b.style.width="100%";b.style.margin="4px 0";b.textContent="✎ Edit or remove your patch: "+(e.name||sN(e.id));
    b.onclick=ev=>{ev.stopPropagation();zoneMenu({type:"plant",la:e.la,lo:e.lo,sp:[e.id],name:e.name||"",note:e.note||"",r:10,_log:e})};ch.after(b)}};
const _oLS=openLogSheet;openLogSheet=function(la,lo){_oLS(la,lo);const h=$("#card h3");if(!h)return;const b=document.createElement("button");b.type="button";b.className="btn ghost zbtn";b.textContent="🔍 Mark a micro spot or your own territory here";b.onclick=e=>{e.stopPropagation();zoneSheet(la,lo,null)};const pf=$("#card .fine");(pf||h).after(b)};
const _oMZ=openMicro;openMicro=function(z){_oMZ(z);if(!z.own)return;const card=$("#card");
  if(z.addL&&z.addL.length||(z.own.gr||[]).length){const h=[...card.querySelectorAll("h4")].find(x=>/Likely in this spot/.test(x.textContent));const w=document.createElement("div");w.innerHTML=addedListHTML(z.addL,0,Object.assign((z.own.gr||[]).slice(),{own:1}));w.querySelectorAll(".xsp").forEach(b=>b.onclick=ev=>{ev.stopPropagation();const u=z.own,li=b.closest("li"),id=+b.dataset.i,k=b.dataset.k;const go=on=>{if(k){u.gr=(u.gr||[]).filter(x=>x!==k);if(on)u.gr.push(k)}else{u.sp=(u.sp||[]).filter(x=>+x!==id);if(on)u.sp.push(id)}if(z.addL&&id&&!on)z.addL=z.addL.filter(o=>o.id!==id);saveUZ();recalc(true)};go(0);const ks=[...li.children];ks.forEach(x=>x.style.display="none");const d=document.createElement("div");d.className="xspu";d.innerHTML=`<span></span><button type="button">Undo</button>`;d.firstChild.textContent=(k?NGN.grp(k).name:sN(id))+" taken off. Finds you logged stay";d.lastChild.onclick=e=>{e.stopPropagation();go(1);d.remove();ks.forEach(x=>x.style.display="")};d.onclick=e=>e.stopPropagation();li.appendChild(d)});if(h)h.before(...w.childNodes);else card.appendChild(w)}const pill=card.querySelector(".nm .pill");if(pill){pill.textContent="Your spot";pill.style.background="#2f6f9f"}
  const h=card.querySelector(".nm h3");if(h&&z.own.name){h.textContent=z.own.name;const i=card.querySelector(".nm i");if(i)i.textContent=MZT[z.type][0]+" · "+i.textContent}
  const mine=[...z.mine.entries()],miss=[...z.miss.entries()];const ul=card.querySelector("ul.why");
  if(ul){const li=document.createElement("li");li.innerHTML=`<span>🧠</span><span></span>`;li.lastChild.textContent=mine.length||miss.length?`Learned here: ${mine.reduce((a,x)=>a+x[1],0)} finds of ${mine.length} species${miss.length?`, ${miss.reduce((a,x)=>a+x[1],0)} "not here"`:""}. Those species rank higher here, and in other spots of this kind where the ground and conditions suit them.`:"No finds logged inside it yet. Each find or Not here inside the circle teaches it.";ul.appendChild(li);
    if(z.own.note){const n=document.createElement("li");n.innerHTML=`<span>📝</span><span></span>`;n.lastChild.textContent=z.own.note;ul.appendChild(n)}}
  if(!z.sp.length){const p=document.createElement("p");p.className="fine";p.textContent="Nothing scores well here right now. Check back at another time of day, or log what you find.";card.appendChild(p)}
  const b=document.createElement("button");b.type="button";b.className="btn ghost";b.style.width="100%";b.textContent="✎ Edit or remove this spot";b.onclick=e=>{e.stopPropagation();zoneMenu(z.own)};const ch=card.querySelector(".ch");if(ch)ch.after(b);else card.appendChild(b)};
/* ---------- tracking: a pointer over a bubble or marker, a line to it, and a guide chip with distance and which way to turn ---------- */
let TRK=null,trkM=null;
function trkKey(o,la,lo){return o&&o.key?o.key:"pt:"+(+la).toFixed(5)+","+(+lo).toFixed(5)}
function trackChipInit(){const el=$("#trackChip");if(el.dataset.ok)return el;el.dataset.ok=1;
  el.innerHTML=`<span class="tca">➤</span><span class="tct"><b></b><small></small></span><button class="tcx" type="button" aria-label="Stop tracking">✕</button>`;
  const stop=e=>{e.preventDefault();e.stopPropagation();trackSet(null);toast("Stopped tracking")};
  el.querySelector(".tcx").addEventListener("pointerup",stop);el.querySelector(".tcx").addEventListener("click",stop);
  el.addEventListener("click",e=>{if(e.target.closest(".tcx")||!TRK)return;map.easeTo({center:[TRK.lo,TRK.la],zoom:Math.max(map.getZoom(),17)})});return el}
function trackSet(t){TRK=t;trkLast="";LS.set("fm_trk",t);if(!t){if(trkM){trkM.remove();trkM=null}const s=map&&map.getSource("trk");if(s)s.setData({type:"FeatureCollection",features:[]});$("#trackChip").classList.add("hidden");if(map&&S.bub)drawMarkers();return}
  if(!TRK.key)TRK.key=trkKey(null,t.la,t.lo);
  if(!trkM){const el=document.createElement("div");el.className="trkm";el.innerHTML="<i></i>";trkM=new maplibregl.Marker({element:el,anchor:"bottom",offset:[0,-26]}).setLngLat([t.lo,t.la]).addTo(map)}else trkM.setLngLat([t.lo,t.la]);TRK.arrived=false;trackPaint(true);if(map&&S.bub)drawMarkers()}
/* keep a tracked bubble where it was when you picked it, so the pointer and the bubble stay together while you walk */
function trkPin(capped,all){if(!TRK||!TRK.key||TRK.key.startsWith("pt:"))return capped;let b=capped.find(x=>x.key===TRK.key);
  if(!b){b=(all||[]).find(x=>x.key===TRK.key);if(b)capped=capped.concat([b])}
  /* a bubble that now sits on your own find stays on the find: the tracker moves to it instead of dragging the bubble back to where you started tracking */
  if(b&&b.mine&&b.mine.custom){if(TRK.la!==b.la||TRK.lo!==b.lo){TRK.la=b.la;TRK.lo=b.lo;LS.set("fm_trk",TRK);trkLast="";if(trkM)trkM.setLngLat([b.lo,b.la])}}
  else if(b){b.la=TRK.la;b.lo=TRK.lo;b.d=S.la!=null?dist(S.la,S.lo,b.la,b.lo):b.d}TRK.gone=!b;return capped}
function trkSync(want){if(!TRK||!trkM)return;let o=null;for(const v of want.values())if(v.key===TRK.key){o=v;break}
  const ll=o?[o.dlo!=null?o.dlo:o.lo,o.dla!=null?o.dla:o.la]:[TRK.lo,TRK.la];trkM.setLngLat(ll)}
function bearing(la1,lo1,la2,lo2){const y=(lo2-lo1)*mlng(la1),x=(la2-la1)*MLAT;return (Math.atan2(y,x)*180/Math.PI+360)%360}
/* the compass fires many times a second: redraw the line only when you or the target moved, and the chip at most 5 times a second */
let trkLast="",trkT=0,trkQ=0;
function trackPaint(force){if(!TRK||S.la==null||!map)return;const sig=[S.la,S.lo,TRK.la,TRK.lo].join();if(sig!==trkLast){trkLast=sig;const s=map.getSource("trk");if(s)s.setData({type:"FeatureCollection",features:[{type:"Feature",properties:{},geometry:{type:"LineString",coordinates:[[S.lo,S.la],[TRK.lo,TRK.la]]}}]});force=true}
  const now=Date.now();if(!force&&now-trkT<200){if(!trkQ)trkQ=setTimeout(()=>{trkQ=0;trackPaint(true)},200);return}trkT=now;
  const d=dist(S.la,S.lo,TRK.la,TRK.lo);const br=bearing(S.la,S.lo,TRK.la,TRK.lo);const rel=HD.h!=null&&Date.now()-HD.t<30000?((br-HD.h+540)%360)-180:null;
  const turn=rel==null?`to the ${cmp(br)}`:Math.abs(rel)<25?"straight ahead":Math.abs(rel)>155?"behind you":rel<0?(rel<-70?"to your left":"ahead, a bit left"):(rel>70?"to your right":"ahead, a bit right");
  const el=trackChipInit();el.classList.remove("hidden");el.querySelector(".tct b").textContent=TRK.n;
  el.querySelector(".tct small").textContent=(d<1000?Math.round(d)+" m":(d/1000).toFixed(2)+" km")+" · "+turn+(TRK.gone?" · bubble hidden, spot kept":"");
  el.querySelector(".tca").style.transform=`rotate(${(rel==null?br-(map.getBearing()||0):rel)-90}deg)`;
  if(d<=Math.max(10,(S.acc||10)*.8)&&!TRK.arrived){TRK.arrived=true;try{navigator.vibrate&&navigator.vibrate([80,60,80])}catch(e){}toast("You're there: "+TRK.n+". Look around closely")}}
function addTrackBtn(o,la,lo,n){const card=$("#card");if(!card||la==null)return;const ch=card.querySelector(".ch");if(!ch||card.querySelector(".trackbtn"))return;const key=trkKey(o,la,lo);const on=!!(TRK&&TRK.key===key);
  const b=document.createElement("button");b.type="button";b.className="btn ghost trackbtn";b.textContent=on?"⏹ Stop tracking":TRK?"🎯 Track this instead":"🎯 Track this on the map";b.onclick=e=>{e.stopPropagation();if(on){trackSet(null);toast("Stopped tracking")}else{trackSet({la,lo,n,key});toast("Tracking "+n);S.follow=true}closeCard()};ch.after(b)}
const _oB=openBubble;openBubble=function(b){_oB(b);addTrackBtn(b,b.la,b.lo,b.id?sN(b.id):(b.o&&b.o.n)||"Sighting")};
const _oM=openMine;openMine=function(b){_oM(b);const d=b.id?sN(b.id):"Your find";addTrackBtn(b,b.la,b.lo,mkName(b,d));addNoteBtn(b,d);addMoveBtn(b)};
/* GPS can be off by tens of meters indoors or by buildings: drag your pin to where you really found it */
function addMoveBtn(b){const card=$("#card");if(!b||!b.pin||!b.mine||!card||card.querySelector(".mvbtn"))return;const anc=card.querySelector(".trackbtn")||card.querySelector(".ch");if(!anc)return;
  const e=document.createElement("button");e.type="button";e.className="btn ghost mvbtn";e.textContent="📍 Move this pin";e.onclick=ev=>{ev.stopPropagation();closeCard();
    let m=null;for(const [k,v] of MK)if(k.startsWith(b.key+"|"))m=v;if(!m){toast("Couldn't find the pin on the map");return}
    m._drag=1;m.setDraggable(true);m.getElement().classList.add("dragging");map.easeTo({center:m.getLngLat(),zoom:Math.max(map.getZoom(),18)});S.follow=false;toast("Drag the pin to where you found it, then let go");
    m.once("dragend",()=>{const ll=m.getLngLat();m.setDraggable(false);m._drag=0;m.getElement().classList.remove("dragging");const moved=Math.round(dist(b.mine.la,b.mine.lo,ll.lat,ll.lng));b.mine.la=+ll.lat.toFixed(6);b.mine.lo=+ll.lng.toFixed(6);b.mine.moved=1;syncTwins(b.mine);LS.set("fm_log",LOG);toast(`Pin moved ${moved} m`);recalc(true)})};anc.after(e)}
const _oP=openPlant;openPlant=function(p){_oP(p);const d=PTN[p.type]||"Plants";addTrackBtn(p,p.la,p.lo,mkName(p,d));if(!p.mine)addNoteBtn(p,d)};
const _oN=openNest;openNest=function(q){_oN(q);const d="Nest or gathering spot";addTrackBtn(q,q.la,q.lo,mkName(q,d));if(!q.own)addNoteBtn(q,d)};
const _oZ=openMicro;openMicro=function(z){_oZ(z);const d=MZT[z.type][0];addTrackBtn(z,z.la,z.lo,mkName(z,d));if(!z.own)addNoteBtn(z,d)};
const _oS=openSeedZone;openSeedZone=function(z){_oS(z);addTrackBtn(null,z.la,z.lo,"Seed spot")};

wire();
/* ---------- walk planner: a loop from you through the best spots for species you haven't found ---------- */
let RT=LS.get("fm_route",null),rtM=[];
const rtLen=st=>{if(S.la==null||!st.length)return 0;let d=0,a=[S.la,S.lo];for(const s of st){d+=dist(a[0],a[1],s.la,s.lo);a=[s.la,s.lo]}return d+dist(a[0],a[1],RT&&RT.home?RT.home[0]:S.la,RT&&RT.home?RT.home[1]:S.lo)};
function rtOrder(home,st){if(st.length<3)return st;const P=[home,...st.map(s=>[s.la,s.lo])];const D=(i,j)=>dist(P[i][0],P[i][1],P[j][0],P[j][1]);
  let o=[0],left=new Set(st.map((_,i)=>i+1));while(left.size){const l=o[o.length-1];let bj=0,bd=1e12;for(const j of left){const d=D(l,j);if(d<bd){bd=d;bj=j}}o.push(bj);left.delete(bj)}
  o.push(0);let imp=true;for(let it=0;imp&&it<60;it++){imp=false;for(let i=1;i<o.length-2;i++)for(let k=i+1;k<o.length-1;k++){if(D(o[i-1],o[k])+D(o[i],o[k+1])+.01<D(o[i-1],o[i])+D(o[k],o[k+1])){o=o.slice(0,i).concat(o.slice(i,k+1).reverse(),o.slice(k+1));imp=true}}}
  return o.slice(1,-1).map(i=>st[i-1])}
function planWalk(){if(S.la==null){toast("Turn on your location first");return}const R=S.f.rad;const found=new Set(LOG.filter(e=>!e.miss).map(e=>e.id));
  const c=S.bub.filter(b=>b.id&&(b.col==="blue"||b.col==="green"||b.ring)&&!b.mine&&!found.has(b.id)&&b.d<=R&&b.d>=15).sort((a,b)=>((b.r?b.r.p:.5)+(b.live?.3:0)+(TGT.hunt.has(b.id)?.25:0))-((a.r?a.r.p:.5)+(a.live?.3:0)+(TGT.hunt.has(a.id)?.25:0)));
  const st=[];const ids=new Set();for(const b of c){if(st.length>=6)break;if(ids.has(b.id)||st.some(s=>dist(s.la,s.lo,b.la,b.lo)<40))continue;st.push({id:b.id,la:b.la,lo:b.lo,n:sN(b.id)});ids.add(b.id)}
  if(st.length<2){toast("Not enough likely species in your radius for a loop. Widen the radius or add stops from bubble cards");return}
  RT={home:[S.la,S.lo],stops:rtOrder([S.la,S.lo],st),t:tnow()};LS.set("fm_route",RT);closePanel();drawRoute(true);toast(`Walk planned: ${RT.stops.length} stops`)}
function addStop(b){if(S.la==null)return;if(!RT)RT={home:[S.la,S.lo],stops:[],t:tnow()};if(RT.stops.some(s=>s.id===b.id&&dist(s.la,s.lo,b.la,b.lo)<40)){toast("Already on your walk");return}
  if(RT.stops.length>=10){toast("Your walk has 10 stops already");return}RT.stops.push({id:b.id,la:b.la,lo:b.lo,n:b.id?sN(b.id):"Stop"});const done=RT.stops.filter(s=>s.done),todo=RT.stops.filter(s=>!s.done);RT.stops=done.concat(rtOrder([S.la,S.lo],todo));LS.set("fm_route",RT);drawRoute(true);toast(`Added to your walk (${RT.stops.length} stop${RT.stops.length>1?"s":""})`)}
function clearRoute(){RT=null;LS.set("fm_route",null);drawRoute(true)}
function drawRoute(fit){if(!map)return;const src=map.getSource("route");rtM.forEach(m=>m.remove());rtM=[];const bar=$("#routeBar");
  if(!RT||!RT.stops.length){if(src)src.setData({type:"FeatureCollection",features:[]});if(bar)bar.classList.add("hidden");return}
  const h=RT.home;const co=[[h[1],h[0]],...RT.stops.map(s=>[s.lo,s.la]),[h[1],h[0]]];if(src)src.setData({type:"FeatureCollection",features:[{type:"Feature",properties:{},geometry:{type:"LineString",coordinates:co}}]});
  RT.stops.forEach((s,i)=>{const el=document.createElement("div");el.className="rtpin"+(s.done?" done":"");el.textContent=s.done?"✓":String(i+1);el.title=s.n;el.onclick=e=>{e.stopPropagation();const b=S.bub.find(x=>x.id===s.id&&dist(x.la,x.lo,s.la,s.lo)<60);if(b)openBubble(b);else toast(`Stop ${i+1}: ${s.n}`)};{const mk=new maplibregl.Marker({element:el}).setLngLat([s.lo,s.la]).addTo(map);mk.getElement().style.zIndex=7;rtM.push(mk)}});
  routeBar();if(fit){const b=new maplibregl.LngLatBounds();co.forEach(c=>b.extend(c));map.fitBounds(b,{padding:70,maxZoom:17,duration:600});S.follow=false}}
function routeBar(){const bar=$("#routeBar");if(!bar)return;if(!RT||!RT.stops.length){bar.classList.add("hidden");return}const nx=RT.stops.findIndex(s=>!s.done);
  const left=RT.stops.slice(Math.max(0,nx));let d=0,a=[S.la,S.lo];if(nx>=0)for(const s of left){d+=dist(a[0],a[1],s.la,s.lo);a=[s.la,s.lo]}d+=dist(a[0],a[1],RT.home[0],RT.home[1]);
  const min=Math.round(d/1.25/60+Math.max(0,left.length)*4);
  bar.innerHTML=`<span>🧭 ${nx<0?"All stops done. Head back to the start":`Stop ${nx+1}/${RT.stops.length}: ${esc(RT.stops[nx].n)} · ${Math.round(dist(S.la,S.lo,RT.stops[nx].la,RT.stops[nx].lo))} m`}<small>${(d/1000).toFixed(1)} km left, about ${min} min</small></span><button id="rtSkip" aria-label="Skip stop">${nx<0?"":"⏭"}</button><button id="rtX" aria-label="End walk">✕</button>`;
  bar.classList.remove("hidden");$("#rtX").onclick=e=>{e.stopPropagation();clearRoute();toast("Walk ended")};const sk=$("#rtSkip");if(nx<0)sk.remove();else sk.onclick=e=>{e.stopPropagation();RT.stops[nx].done=1;RT.stops[nx].skip=1;LS.set("fm_route",RT);drawRoute(false)}}
function routeTick(){if(!RT||!RT.stops.length||S.la==null)return;const nx=RT.stops.findIndex(s=>!s.done);
  if(nx>=0){const s=RT.stops[nx];if(dist(S.la,S.lo,s.la,s.lo)<=Math.max(25,(S.acc||10)*.8)){s.done=1;LS.set("fm_route",RT);try{navigator.vibrate&&navigator.vibrate([60,40,60])}catch(e){}toast(`Stop ${nx+1}: look for ${s.n} around here`);drawRoute(false);return}}
  else if(dist(S.la,S.lo,RT.home[0],RT.home[1])<=30&&tnow()-RT.t>5*60e3){toast("Loop done. Nice walk!");clearRoute();return}
  routeBar()}
{const _sp=setPos;setPos=function(...a){_sp(...a);try{routeTick()}catch(e){}}}
function addRouteBtn(b){const card=$("#card");if(!b||!b.id||b.la==null||!card)return;const tb=card.querySelector(".trackbtn");if(!tb||card.querySelector(".rtbtn"))return;
  const on=RT&&RT.stops.some(s=>s.id===b.id&&dist(s.la,s.lo,b.la,b.lo)<40);const e=document.createElement("button");e.type="button";e.className="btn ghost rtbtn";e.textContent=on?"🧭 On your walk":"🧭 Add to my walk";if(on)e.disabled=true;e.onclick=ev=>{ev.stopPropagation();addStop(b);closeCard()};tb.after(e)}
{const _ob=openBubble;openBubble=function(b){_ob(b);addRouteBtn(b)}}
{const _rl=renderList;renderList=function(){_rl();const el=$("#nlist");if(!el||el.querySelector("#planW"))return;el.insertAdjacentHTML("afterbegin",`<button class="btn ghost" id="planW" style="width:100%;margin:0 0 8px">🧭 ${RT&&RT.stops.length?"Re-plan my walk loop":"Plan a walk loop through the best spots"}</button>`);$("#planW").onclick=planWalk}}
/* ---------- sun and moon: where they are in the sky (low-precision formulas, good to about a degree) ---------- */
const D2R=Math.PI/180;
function skyBase(t,lo){const d=t/864e5-10957.5;const gmst=(280.46061837+360.98564736629*d)%360;return {d,lst:(gmst+lo)*D2R}}
function altAz(ra,dec,la,lst){const H=lst-ra,p=la*D2R;const alt=Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(H));const az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(p)-Math.tan(dec)*Math.cos(p))+Math.PI;return {alt,az}}
function eclToEq(l,b,d){const e=(23.439-3.6e-7*d)*D2R;return {ra:Math.atan2(Math.sin(l)*Math.cos(e)-Math.tan(b)*Math.sin(e),Math.cos(l)),dec:Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(l))}}
/* azimuth in radians clockwise from north, altitude in radians */
function sunPos(t,la,lo){const {d,lst}=skyBase(t,lo);const g=(357.529+.98560028*d)*D2R;const L=(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g))*D2R;const q=eclToEq(L,0,d);return altAz(q.ra,q.dec,la,lst)}
function moonPos(t,la,lo){const {d,lst}=skyBase(t,lo);const L=(218.316+13.176396*d)*D2R,M=(134.963+13.064993*d)*D2R,Fm=(93.272+13.22935*d)*D2R;const l=L+6.289*D2R*Math.sin(M),b=5.128*D2R*Math.sin(Fm);const q=eclToEq(l,b,d);return altAz(q.ra,q.dec,la,lst)}
/* phase 0 = new, .5 = full; ill = lit fraction */
function moonPhase(t){const ph=(((t-947182440000)/864e5/29.530588853)%1+1)%1;return {ph,ill:(1-Math.cos(2*Math.PI*ph))/2}}
function moonNow(t){t=t||tnow();const la=S.la!=null?S.la:34.2,lo=S.lo!=null?S.lo:-118.5;const p=moonPhase(t);const m=moonPos(t,la,lo);return {ill:p.ill,ph:p.ph,up:m.alt>0,alt:m.alt}}
function moonName(ph){return ph<.03||ph>.97?"New moon":ph<.22?"Waxing crescent":ph<.28?"First quarter":ph<.47?"Waxing gibbous":ph<.53?"Full moon":ph<.72?"Waning gibbous":ph<.78?"Last quarter":"Waning crescent"}
function moonEm(ph){return ["🌑","🌒","🌓","🌔","🌕","🌖","🌗","🌘"][Math.round(ph*8)%8]}
/* share of a time window (ms) with the moon above the horizon, sampled every 30 min */
function moonUpFrac(t0,t1,la,lo){let n=0,u=0;for(let t=t0;t<=t1;t+=18e5){n++;if(moonPos(t,la,lo).alt>0)u++}return n?u/n:0}
/* save a file: the share sheet where the phone has one (iPhone home-screen apps), else a normal download */
async function saveFile(name,text,type){const blob=new Blob([text],{type});try{const f=new File([blob],name,{type});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});return true}}catch(e){if(e&&e.name==="AbortError")return false}
  try{const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);return true}catch(e){toast("Couldn't save the file on this phone");return false}}
const csvQ=v=>{const s=v==null?"":String(v);return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
const hhmm=t=>new Date(t).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});
/* ---------- look-alike check: when the picture only settles the genus, or its top species doesn't fit the place, season or time,
   show the 3 most likely species side by side with what tells them apart, and let you lock one in ---------- */
/* field marks for common look-alikes here, by scientific name */
const LA_NOTE={
"Danaus plexippus":"Bright orange with heavy black veins and a black border dotted white. Big, glides with wings held in a shallow V.",
"Danaus gilippus":"Richer chestnut brown with only faint black veins on top and white dots scattered over the forewing.",
"Latrodectus hesperus":"Glossy jet black, round abdomen, red hourglass underneath. Egg sacs are smooth, round and cream.",
"Latrodectus geometricus":"Tan to brown and mottled, with an orange hourglass underneath. Egg sacs are spiky, like little sea mines.",
"Steatoda grossa":"Purplish brown to black, no hourglass (sometimes a faint pale band at the front of the abdomen). Thinner legs than a widow.",
"Steatoda nobilis":"Brown abdomen with a cream, skull-like pattern on top and a pale front edge. Bigger than other false widows.",
"Steatoda triangulosa":"Small. Cream abdomen with rows of brown triangles and a zig-zag look; reddish legs.",
"Phidippus audax":"Jet black with a white (orange in young ones) triangle and spots on the abdomen; fangs shine metallic green-blue.",
"Phidippus adumbratus":"Gray-brown and furry with pale bands and chevrons on the abdomen; less contrast than the Bold Jumper.",
"Phidippus johnsoni":"Bright red abdomen (females have a black stripe down the middle) on a black body; teal fangs.",
"Vanessa cardui":"Forewing tip black with white spots; underside of the hindwing has a row of 4 to 5 small eyespots. Front edge bar is white.",
"Vanessa virginiensis":"Like a Painted Lady, but the hindwing underside has just 2 big eyespots, and a small white spot in the orange of the forewing.",
"Vanessa atalanta":"Black with a red-orange band across the forewing and along the hindwing edge; white spots near the tip.",
"Vanessa annabella":"Like a Painted Lady, but the bar on the front edge of the forewing is orange, not white, and the hindwing spots on top have blue centers.",
"Neoscona oaxacensis":"Big orbweaver with a scalloped, white-edged band down the abdomen and black-and-white spots on the sides.",
"Neoscona crucifera":"Orange to reddish brown, hairy, with banded legs and a plain abdomen pattern.",
"Neoscona arabesca":"Smaller, with paired black dashes down the abdomen.",
"Argiope aurantia":"Large, with a black abdomen boldly marked yellow; zig-zag silk band in the web.",
"Argiope trifasciata":"Silvery white abdomen crossed by many thin yellow and black bands.",
"Argiope argentata":"Silver abdomen with a lobed, scalloped back edge; web decoration often an X.",
"Halictus ligatus":"Medium sweat bee (8 to 10 mm), black, pale hair bands at the base of each abdominal segment.",
"Halictus tripartitus":"Small sweat bee (about 6 mm), black with thin pale bands at the segment bases.",
"Halictus farinosus":"Larger, with wide whitish hair bands across the abdomen.",
"Xylocopa sonorina":"Females all black with dark wings; males fuzzy golden with green eyes (the teddy bear bee).",
"Xylocopa californica":"Big and blue-black with a metallic sheen; males are black too (pale face), never golden.",
"Xylocopa tabaniformis":"Smaller carpenter bee; males have yellow hair on the thorax and face but a black abdomen.",
"Coccinella septempunctata":"Seven black spots (3 on each wing cover plus 1 across the middle at the front) and a white patch on each side of the head.",
"Coccinella novemnotata":"Nine spots (4 on each wing cover plus a shared one), paler orange.",
"Bombus vosnesenskii":"Yellow face and front of thorax; abdomen black with a single yellow band near the tip.",
"Bombus californicus":"Long black face; yellow band at the back of the thorax and a yellow band on the abdomen.",
"Bombus melanopygus":"Here usually with red-orange bands in the middle of the abdomen and a black tail.",
"Bombus crotchii":"Black and yellow with a red-orange band near the end of the abdomen. Protected in California: photograph only.",
"Bombus sonorus":"Mostly yellow abdomen with a black band across the thorax between the wings.",
"Papilio rutulus":"Yellow with black tiger stripes and tails.",
"Papilio eurymedon":"Same tiger stripe pattern, but the pale color is white to cream, not yellow.",
"Papilio zelicaon":"Mostly yellow with a black band, blue spots and an orange eyespot with a centered black pupil near the tail.",
"Polistes dominula":"Black and yellow with bright orange antennae; looks like a yellowjacket but with a slimmer waist and dangling legs in flight.",
"Polistes exclamans":"Reddish brown with yellow bands and marks.",
"Polistes aurifer":"Mostly yellow with reddish or brown markings.",
"Polistes apachus":"Large and mostly yellow with rusty-red markings.",
"Nymphalis antiopa":"Dark maroon wings with a cream-yellow border and a row of blue spots inside it.",
"Nymphalis californica":"Orange with black spots and a dark border.",
"Oncopeltus fasciatus":"Orange with a broad black band across the middle and black wing tips.",
"Libellula saturata":"Body and the inner half of every wing glow orange-red.",
"Libellula croceipennis":"Hot pink-red body; amber only along the front edge of the wings.",
"Leptoglossus zonatus":"Two yellow spots on the shoulders and a zig-zag white band across the wings; leaf-shaped flares on the hind legs.",
"Leptoglossus clypealis":"A thin spine sticks forward from the front of the head.",
"Leptoglossus occidentalis":"Faint zig-zag band and no shoulder spots; on pines and other conifers.",
"Trimerotropis pallidipennis":"Hindwing pale yellowish white with a dark band, flashes in flight.",
"Trimerotropis pseudofasciata":"Hindwing sky blue with a dark band.",
"Deroceras reticulatum":"Cream to gray with dark flecks; makes milky white slime when bothered.",
"Deroceras laeve":"Small (about 2 cm) and dark brown, with clear watery slime.",
"Deroceras invadens":"Slim and chestnut brown with a translucent edge to the mantle; very active.",
"Periplaneta americana":"Reddish brown with a pale yellow ring around the shield behind the head; both sexes have full wings.",
"Periplaneta lateralis":"Males tan with long wings; females dark with short wing pads and cream stripes at the edges.",
"Homalodisca vitripennis":"Dark brown speckled with ivory dots on the head and back; wings often show a red tint.",
"Homalodisca liturata":"Paler, with wavy yellow lines on the head.",
"Burnsius albezens":"White and Common Checkered-Skippers can't be told apart in photos; the White is by far the common one here.",
"Burnsius communis":"White and Common Checkered-Skippers can't be told apart in photos; the White is by far the common one here.",
"Ischnura cervula":"Male has a blue tail tip and 4 small pale spots on top of the thorax.",
"Ischnura denticollis":"Very small, thorax mostly black on top, blue tail tip.",
"Sympetrum corruptum":"Two pale yellow spots on each side of the thorax; colors vary from gray to red.",
"Sympetrum illotum":"Deep red all over with red wing bases.",
"Pantala flavescens":"Golden yellow body and clear wings; glides for long stretches.",
"Pantala hymenaea":"Like the Wandering Glider, but with a dark spot at the base of each hindwing.",
"Phoebis sennae":"Plain lemon yellow.",
"Phoebis agarithe":"Bright orange.",
"Aedes albopictus":"Black with a single white stripe down the middle of the thorax and white-banded legs.",
"Aedes aegypti":"White lyre-shaped lines on the thorax and white-banded legs.",
"Culex pipiens":"Plain brown with pale bands at the base of the abdominal segments; no white stripes.",
"Culex quinquefasciatus":"Plain brown, like the Common House Mosquito (they hybridize here).",
"Porcellio laevis":"Smooth and shiny gray with long tail spikes; runs fast and can't roll up.",
"Porcellio scaber":"Rough, bumpy gray back; can't roll up.",
"Porcellio dilatatus":"Broad and flat, mottled gray; can't roll up.",
"Chlorochroa ligata":"Dark olive to black with an orange-red edge all around.",
"Chlorochroa sayi":"Green with three small white spots across the front and pale specks.",
"Chlorochroa uhleri":"Green with pale yellow edges.",
"Eristalis stipator":"Drone fly with yellow sides on the first abdominal segments.",
"Eristalis hirta":"Drone fly with black, hairy legs and a dark banded abdomen.",
"Argia vivida":"Bright blue with narrow black marks.",
"Argia agrioides":"Blue with a broad black stripe on the thorax.",
"Agaricus xanthodermus":"Poisonous. Stains bright chrome yellow at the stem base when cut or scratched, and smells of ink or phenol.",
"Agaricus campestris":"Pink gills that turn chocolate brown, no yellow staining, in grass.",
"Agaricus bitorquis":"Thick and squat, pushes up through hard soil and pavement; a double ring on the stem.",
"Amanita phalloides":"Deadly. Greenish yellow to olive cap, white gills, a skirt-like ring and a cup (volva) at the base, under oaks.",
"Amanita ocreata":"Deadly. All white, with a sack-like cup at the base; spring, under oaks.",
"Amanita velosa":"Orange-buff cap often with a white patch on top, no ring, white cup at the base; spring.",
"Chlorophyllum molybdites":"Poisonous. Gills turn gray-green as it ages and the spore print is green. Common on lawns.",
"Chlorophyllum brunneum":"Shaggy cap, white spore print, abruptly bulbous stem base; flesh turns red-brown when cut.",
"Chlorophyllum rhacodes":"Shaggy cap, white spore print, flesh reddens when cut; stem base less bulbous than the Shaggy Parasol (brunneum).",
"Coprinus comatus":"Tall white cylinder with shaggy scales that turns to black ink from the bottom up."};
/* look-alikes in other genera */
const LA_X={"Latrodectus hesperus":["Steatoda grossa"],"Steatoda grossa":["Latrodectus hesperus"],"Latrodectus geometricus":["Steatoda nobilis","Steatoda triangulosa"],"Steatoda nobilis":["Latrodectus geometricus"],
  "Eristalis stipator":["Apis mellifera"],"Eristalis hirta":["Apis mellifera"],"Apis mellifera":["Eristalis stipator","Eristalis hirta"],"Danaus plexippus":["Danaus gilippus"],"Xylocopa sonorina":["Bombus vosnesenskii"],"Bombus vosnesenskii":["Xylocopa sonorina"],
  "Polistes dominula":["Vespula pensylvanica"],"Agaricus campestris":["Agaricus xanthodermus","Amanita ocreata"],"Chlorophyllum brunneum":["Chlorophyllum molybdites"],"Chlorophyllum rhacodes":["Chlorophyllum molybdites"],"Chlorophyllum molybdites":["Chlorophyllum brunneum","Chlorophyllum rhacodes"]};
const SCI=new Map();for(const id in SP)SCI.set(SP[id][1],+id);
/* how well a species fits where and when the photo was taken. Returns a multiplier (1 = fits) and the reasons it doesn't.
   mx leaves out the "odds here" part, because the camera ranking already leans on the map odds. */
function plaus(id,N,when){const flags=[];let mx=1,ml=1;const t=when||tnow();const mon=new Date(t).getMonth();const h=F.mh[id];const ht=h?h.reduce((a,b)=>a+b,0):0;
  if(ht>=12){const ms=mshare(id,mon);if(ms<.12){mx*=.35;flags.push(["📅",`Almost never seen here in ${MON[mon]}${peakTxt(id)?" (most records "+peakTxt(id)+")":""}`])}else if(ms<.3){mx*=.7;flags.push(["📅",`Rare here in ${MON[mon]}${peakTxt(id)?" (peaks "+peakTxt(id)+")":""}`])}}
  const r=N&&N.by.get(id);
  if(N){const rare=ht<5;if(!r||(r.p<.03&&r.loc<.08&&!r.nMine)){ml*=!r?.55:.6;if(rare)ml*=.6;flags.push(["📍",!r?`No records anywhere near here${rare?`, and only ${ht} in all your areas`:""}`:`Map odds here are only ${Math.max(1,Math.round(r.p*100))}%${rare?` (${ht} records in all your areas)`:""}`])}else if(rare&&r.loc<.05&&!r.nMine){ml*=.4;flags.push(["📍",`A rare one here: only ${ht} record${ht===1?"":"s"} in all your areas, none close by`])}if(r&&r.hf<.45){mx*=.75;flags.push(["🌿","The habitat here doesn't suit it"])}}
  if(!when&&sK(id)==="a"){const fl=SP[id][7]||0,lt=lightNow(),g=sG(id);if((fl&4)&&!(fl&8)&&lt==="day"&&g!=="spi"){mx*=.8;flags.push(["🌙","Mostly out at night, and it's daytime"])}else if(!(fl&4)&&!(fl&8)&&lt==="night"&&(g==="odo"||g==="hym"&&sFam(id)!=="Formicidae"||g==="lep"&&BUTTER.has(sFam(id)))){mx*=.75;flags.push(["☀️","A day flyer, and it's dark now (possible if it's resting)"])}}
  return {m:Math.max(.08,mx*ml),mx:Math.max(.1,mx),flags}}
function laPool(top,ranked){const gen=sGen(top),k=sK(top);let pool=[],lvl="genus",label=gen;
  for(const id in SP)if(sGen(+id)===gen&&sK(+id)===k)pool.push(+id);
  if(pool.length<2){const fam=sFam(top);lvl="family";label=fam;pool=ranked.map(x=>x.id).filter(i=>sFam(i)===fam);if(pool.length<2){lvl="close";label="";pool=ranked.slice(0,6).map(x=>x.id)}}
  const add=s=>{const i=SCI.get(s);if(i&&!pool.includes(i))pool.push(i)};for(const s of LA_X[sS(top)]||[])add(s);for(const id of pool.slice())for(const s of LA_X[sS(id)]||[])if(pool.length<14)add(s);
  for(const x of ranked)if(x.s>=.06&&!pool.includes(x.id)&&(lvl==="close"||sFam(x.id)===sFam(top)))pool.push(x.id);return {pool,lvl,label}}
/* what sets each of the three apart, from the data the app has offline */
function laDiff(id,ids,N,when){const out=[];const t=when||tnow();const mon=new Date(t).getMonth();const others=ids.filter(x=>x!==id);
  const h=F.mh[id];const ht=h?h.reduce((a,b)=>a+b,0):0;if(ht>=6){const ms=mshare(id,mon);if(!(ht>=12&&ms<.3))out.push(["📅",(ms>=1.1?"In season now":ms<.35?"Off season now":"Some records around now")+(peakTxt(id)?` (peaks ${peakTxt(id)})`:"")])}
  if(sK(id)==="a"){const fl=SP[id][7]||0;const tx=fl&8?"Out by day and night":fl&4?"Night-active":"Day-active";const ot=others.map(o=>{const f=SP[o][7]||0;return f&8?"Out by day and night":f&4?"Night-active":"Day-active"});if(ot.some(x=>x!==tx))out.push(["🕒",tx])}
  {const intro=isIntro(id);if(others.some(o=>!!isIntro(o)!==!!intro))out.push(["🧭",intro?"Introduced (not native here)":"Native here"])}
  {const cn=(F.cats[sK(id)]||{})[SP[id][5]];if(cn&&others.some(o=>SP[o][5]!==SP[id][5]))out.push(["🌿",cn])}
  const hb=N&&N.C&&N.C.hostAt&&N.C.hostAt.get(id);if(hb)out.push(["🌱",`Uses ${sN(hb.id)}, logged ${Math.round(hb.d)} m from here`]);else{const hs=(SP[id][9]||[]).filter(x=>x[1]==="host"||x[1]==="gall");if(hs.length&&hs.length<=4)out.push(["🌱","Lives on "+hs.slice(0,3).map(x=>sN(x[0])).join(", ")])}
  const tot=ids.map(o=>{const q=F.mh[o];return q?q.reduce((a,b)=>a+b,0):0});const mx=Math.max(...tot);if(mx>=8){if(ht>=mx*.6&&ht===mx)out.push(["📈",`The common one here (${ht} records in your areas)`]);else if(ht<mx*.2)out.push(["📉",`Uncommon here (${ht} record${ht===1?"":"s"} in your areas)`])}
  return out}
function lookAlike(raw,ranked,N,P){if(!ranked.length||!raw)return null;const when=P&&P.old?P.ft:null;const top=ranked[0].id;const tr=raw.find(x=>+x.id===top);const sp=tr?tr.score:0;
  const cap=tr&&stageCapped(top,tr.stage);const pl=plaus(top,N,when);const r2=ranked[1];const close=r2&&sGen(r2.id)===sGen(top)&&r2.s>=ranked[0].s*.55;
  const doubt=pl.m<.45&&!cap&&sp>=.5?{id:top,flags:pl.flags}:null;
  if(!(sp<.5||cap||close||doubt||sizeBlind(top)&&sp<.85))return null;
  const {pool,lvl,label}=laPool(top,ranked);const rs=id=>{let s=0;for(const x of raw)if(+x.id===id)s+=x.score;return s};
  const sc=pool.map(id=>{const r=N&&N.by.get(id);const q=plaus(id,N,when);return {id,pic:rs(id),loc:N?(r?r.p:.01):.12,pl:q,v:(rs(id)+.02)*(.25+(N?(r?r.p:.01):.12))*q.m}}).sort((a,b)=>b.v-a.v).slice(0,3);
  if(sc.length<2)return null;const z=sc.reduce((a,b)=>a+b.v,0)||1;const ids=sc.map(x=>x.id);
  const gsum=(f,w)=>{let q=0;for(const x of raw)if(f(x.id)===w)q+=x.score;return q};const sure=(lvl==="genus"?gsum(sGen,label):lvl==="family"?gsum(sFam,label):0)>=.5?"Sure of":"Most likely";const head=doubt?`<div class="lahead warn">⚠️ The photo looks most like <b>${esc(sN(top))}</b>, but it doesn't fit here right now: ${esc(pl.flags.map(f=>f[1].toLowerCase()).join("; "))}. Compare it with the look-alikes before you save it.</div>`
    :`<div class="lahead">🔍 ${lvl==="genus"?`${sure} the genus <i>${esc(label)}</i>`:lvl==="family"?`${sure} the family ${esc(label)}`:"Close call"}${cap?` (it matched the ${esc(stageTxt(top,tr.stage))}, which can't show the species)`:close?", but the photo fits more than one species":sure==="Most likely"?", though it isn't settled":", but not the species"}. Here are the ${sc.length} most likely, with how to tell them apart:</div>`;
  const tipU=id=>{const t=SP[id][8]||"";return t&&ids.filter(o=>(SP[o][8]||"")===t).length===1?t:""};
  const html=`<div class="lacheck" id="laBox"><h4>Look-alike check</h4>${head}${sc.map((x,i)=>{const id=x.id;const fm=LA_NOTE[sS(id)]||tipU(id);const d=laDiff(id,ids,N,when);const pct=Math.round(x.v/z*100);
    return `<div class="lacard${i===0?" best":""}" data-id="${id}"><div class="latop"><div class="laph" style="${thumbCss(id)||""}">${thumbCss(id)?"":gEm(id)}</div><div class="lanm"><b>${esc(sN(id))}</b><i>${esc(sS(id))}</i><div class="labar"><span style="width:${pct}%"></span></div><small>${pct}% of these ${sc.length===3?"three":"two"}${x.pic>=.02?` · photo match ${Math.round(Math.min(1,x.pic)*100)}%`:""}${N&&N.by.get(id)?` · map odds ${Math.round(N.by.get(id).p*100)}%`:""}</small></div></div>
     ${fm?`<p class="lafm"><b>Field marks:</b> ${esc(fm)}</p>`:""}<ul class="ladiff">${d.map(([e,t])=>`<li><span>${e}</span><span>${esc(t)}</span></li>`).join("")}${x.pl.flags.map(([e,t])=>`<li class="bad"><span>⚠️</span><span>${esc(t)}</span></li>`).join("")}</ul><details class="lamore"><summary>More about it</summary><p class="laweb fine">Needs a connection.</p></details>
     <div class="laact"><button class="btn lalock" type="button" data-id="${id}">🔒 Lock in ${esc(sN(id))}</button>${hasInfo()&&inJ(id)?`<button class="btn ghost lainfo" type="button" data-id="${id}">📖</button>`:`<a class="btn ghost" href="https://www.inaturalist.org/taxa/${id}" target="_blank" rel="noopener">iNat</a>`}</div></div>`}).join("")}
   <p class="fine">Not one of these? Pick from all the camera's matches below, or search.</p></div>`;
  const wire=(body,lock)=>{body.querySelectorAll(".lalock").forEach(b=>b.onclick=e=>{e.stopPropagation();lock(+b.dataset.id,{lvl,label,c:ids})});body.querySelectorAll(".lainfo").forEach(b=>b.onclick=e=>{e.stopPropagation();openInfo(+b.dataset.id)});laWeb(body,ids)};
  return {html,wire,doubt,ids}}
/* online: iNaturalist's photo and a short summary for each, to compare against your photo */
const LAWEB=new Map();
async function laWeb(body,ids){if(S.offline)return;const need=ids.filter(i=>!LAWEB.has(i));try{if(need.length){const j=await getJSON("https://api.inaturalist.org/v1/taxa/"+need.join(","));for(const t of j.results||[])if(t&&t.id)LAWEB.set(t.id,{ph:t.default_photo&&t.default_photo.medium_url,s:String(t.wikipedia_summary||"").replace(/<[^>]+>/g,"").replace(/\s+/g," ").trim()})}}catch(e){return}
  for(const id of ids){const w=LAWEB.get(id);const c=body.querySelector(`.lacard[data-id="${id}"]`);if(!w||!c)continue;if(w.ph&&/^https:\/\//.test(w.ph)){const ph=c.querySelector(".laph");ph.textContent="";ph.style.backgroundImage=`url("${w.ph.replace(/["\\]/g,"")}")`;ph.style.backgroundSize="cover";ph.style.backgroundPosition="center"}
    if(w.s){const p=c.querySelector(".laweb");const s=w.s.length>240?w.s.slice(0,w.s.lastIndexOf(" ",236))+"…":w.s;p.textContent=s}}}
/* ---------- sun and shade: building (and big tree) shadows from the real sun angle.
   It is one gentle condition among the others: how much it counts depends on how strong the contrast is right now
   (clear sky, sun well up, real shadows close by), and a bubble only moves a few meters, and only when that contrast is strong. */
const SHD={t:0,key:"",polys:[],grid:new Map(),sun:null,k:0,fr:null};
const SHG=.0003;
function hull(pts){pts=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(pts.length<3)return pts;const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];
  for(const p of pts){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}up.pop();lo.pop();return lo.concat(up)}
/* how strong sun-and-shade contrast is now, 0 (none: night, low sun, overcast) to 1 (clear sky, sun well up) */
function shadeK(sun){const w=S.wx&&S.wx.cur;const cc=w&&w.cloud_cover!=null?w.cloud_cover:30;const alt=sun.alt/D2R;if(alt<4)return 0;return Math.max(0,Math.min(1,(alt-4)/16))*Math.max(0,Math.min(1,(85-cc)/55))}
function shadeCalc(la,lo,R){if(!map)return;const t=tnow();const sun=sunPos(t,la,lo);SHD.sun=sun;const k=shadeK(sun);SHD.k=k;const src=map.getSource("shade");
  const key=la.toFixed(3)+","+lo.toFixed(3)+","+R;if(SHD.key===key&&t-SHD.t<120e3&&!habDirty){if(S.f.shade!==0&&map.getSource("shade")&&!map.getLayer("shadeimg"))shadePaint();return}SHD.key=key;SHD.t=t;SHD.polys=[];SHD.grid=new Map();SHD.fr=null;try{tShadeCalc(la,lo,R,sun)}catch(e){TSH.on=false;TSH.n=0}
  if(sun.alt<2*D2R){if(src)src.setData({type:"FeatureCollection",features:[]});shadePaint();return}
  const tanA=Math.tan(sun.alt),dir=sun.az+Math.PI;const ux=Math.sin(dir),uy=Math.cos(dir);const kx=1/mlng(la),ky=1/MLAT;const RR=R+120;const seen=new Set();
  const addP=(ring,h)=>{const L=Math.min(120,h/tanA);const pts=ring.map(p=>[p[0],p[1]]);for(const p of ring)pts.push([p[0]+ux*L*kx,p[1]+uy*L*ky]);const H=hull(pts);if(H.length<3)return;H.push(H[0]);
    let b=[180,90,-180,-90];for(const q of H){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1]}const P={o:H,b};SHD.polys.push(P);
    for(let i=Math.floor(b[1]/SHG);i<=Math.floor(b[3]/SHG);i++)for(let j=Math.floor(b[0]/SHG);j<=Math.floor(b[2]/SHG);j++){const g=i*1e6+j;let a=SHD.grid.get(g);if(!a)SHD.grid.set(g,a=[]);a.push(P)}};
  let fs=[];try{fs=map.querySourceFeatures("ofm",{sourceLayer:"building"})}catch(e){}
  for(const f of fs){const g=f.geometry;const rings=g.type==="Polygon"?[g.coordinates[0]]:g.type==="MultiPolygon"?g.coordinates.map(p=>p[0]):[];const pr=f.properties||{};const h=Math.max(3,(+pr.render_height||5)-(+pr.render_min_height||0)*0);
    for(const o of rings){if(!o||o.length<4)continue;const c=o[0];if(dist(la,lo,c[1],c[0])>RR)continue;const kk=c[0].toFixed(6)+c[1].toFixed(6)+o.length;if(seen.has(kk))continue;seen.add(kk);if(SHD.polys.length<2500)addP(o,h)}}
  /* big trees from plant records (oaks, sycamores, walnuts...): a 9 m tree with a 4 m crown */
  for(const [i,d] of obsNear(la,lo,Math.min(RR,500))){if(SHD.polys.length>=3000)break;const id=OID[i];if(sK(id)!=="p"||!TREES.has(sGen(id)))continue;const a=OLA[i],b=OLO[i];const kk="t"+a.toFixed(5)+b.toFixed(5);if(seen.has(kk))continue;seen.add(kk);
    const ring=[];for(let q=0;q<8;q++){const an=q/8*2*Math.PI;ring.push([b+4*Math.cos(an)*kx,a+4*Math.sin(an)*ky])}addP(ring,9)}
  if(src)src.setData({type:"FeatureCollection",features:[]});shadePaint();if(typeof showLight==="function")showLight()}
function inShade(la,lo){return polyShade(la,lo)||tShade(la,lo)}
function polyShade(la,lo){if(!SHD.polys.length)return false;const a=SHD.grid.get(Math.floor(la/SHG)*1e6+Math.floor(lo/SHG));if(!a)return false;for(const P of a){if(lo<P.b[0]||lo>P.b[2]||la<P.b[1]||la>P.b[3])continue;if(pip(la,lo,P.o))return true}return false}
/* share of the ground in shade within r m of a point (a ring sample) */
function shadeFrac(la,lo,r){let n=0,s=0;for(const fr of [0,.5,1])for(let i=0;i<(fr?12:1);i++){const p=fr?offset(la,lo,r*fr,i/12*2*Math.PI):[la,lo];n++;if(inShade(p[0],p[1]))s++}return s/n}
/* does this species seek sun or shade right now? +1 sun, -1 shade, 0 doesn't care. Warm-blooded flyers bask when it's cool, everything hides from real heat */
function sunPref(id){const g=sG(id),f=sFam(id),k=sK(id);const w=S.wx&&S.wx.cur;const T=w?w.temperature_2m:70;
  if(k==="p")return 0;if(k==="f")return g==="lichen"?0:-1;if(g==="mol"||g==="crawl")return -1;
  if(/Culicidae|Blattidae|Blattellidae|Blaberidae|Pholcidae|Dysderidae|Agelenidae|Rhaphidophoridae|Forficulidae|Anisolabididae|Lepismatidae|Entomobryidae|Psychodidae|Trichoniscidae/.test(f))return -1;
  const sunny=(g==="lep"&&BUTTER.has(f))||g==="odo"||/Acrididae|Cicadidae|Apidae|Halictidae|Megachilidae|Andrenidae|Colletidae|Bombyliidae|Sphecidae|Crabronidae|Pompilidae|Vespidae|Salticidae|Oxyopidae|Asilidae|Coccinellidae|Buprestidae|Mutillidae/.test(f);
  if(sunny)return T>=93?-1:T<86?1:0;return T>=96?-1:0}
/* the condition: how well the light around you suits it, scaled by how strong the contrast is. Small, like the wind and humidity factors (about ±12% at most). */
function shadeF(id,why){if((!SHD.polys.length&&!TSH.n)||!(SHD.k>0)||S.la==null||nightNow())return 1;const pref=sunPref(id);if(!pref)return 1;
  if(SHD.fr==null)SHD.fr=shadeFrac(S.la,S.lo,Math.min(60,(S.lastCalc&&S.lastCalc.C?S.lastCalc.C.R:60)));const fr=SHD.fr;/* only buildings and mapped trees cast shadows here, so an all-sun or all-shade reading only counts where buildings are mapped all around */if((fr<.05||fr>.95)&&SHD.polys.length<40&&!TSH.near)return 1;const want=pref<0?fr:1-fr;/* share of ground in the light it wants */
  const f=1+.24*SHD.k*(want-.5);if(Math.abs(f-1)<.03)return 1;if(Math.abs(f-1)<.05)why=null;
  if(why)why.push([pref<0?"🌳":"☀️",pref<0?(want>=.5?`Plenty of shade around you (${Math.round(fr*100)}%), which it seeks out`:`Little shade around you (${Math.round(fr*100)}%), and it hides from the sun`):(want>=.5?`Sunny ground around you (${Math.round((1-fr)*100)}% in sun): good for basking`:`Mostly shaded around you (${Math.round(fr*100)}%): it prefers sunny patches`)]);return f}
/* placing: a modeled bubble moves at most 12 m, and only when the contrast is strong and a better patch is right there. Records, live sightings, your finds, pins, tracked bubbles and micro or seed spots never move. */
const SHA=new Map();
function shadeShift(){if(!(SHD.k>=.55)||(!SHD.polys.length&&!TSH.n)||S.custom||S.drive||!["auto","walk","hunt"].includes(S.mode)||nightNow())return;const tk=TRK&&TRK.key;
  for(const b of S.bub||[]){if(b._sh0||b.live||b.pin||b.mine||!b.id||!b.r||b.key===tk||b.col==="grey"||b.ring)continue;const pa=PANCH.get(b.id);if(!pa||pa.k!=="f")continue;/* only bubbles placed by habitat fit; records, hosts, seeds, spots and finds stay put */
    const pref=sunPref(b.id);if(!pref)continue;b._sh0=[b.la,b.lo];const want=pref<0;const c=SHA.get(b.key);
    if(c&&c.a[0]===b.la&&c.a[1]===b.lo&&(c.p?inShade(c.p[0],c.p[1])===want:inShade(b.la,b.lo)===want)){if(c.p){b.la=c.p[0];b.lo=c.p[1];b.shz={want,d:c.d}}continue}
    if(inShade(b.la,b.lo)===want){SHA.set(b.key,{a:[b.la,b.lo],p:null});continue}
    let best=null;for(const r of [4,8,12])for(let i=0;i<12&&!best;i++){const p=offset(b.la,b.lo,r,i/12*2*Math.PI+(h32(b.key)%6)*.1);if(inShade(p[0],p[1])===want&&shadeFrac(p[0],p[1],3)>=(want?.6:0)&&(want||shadeFrac(p[0],p[1],3)<=.4))best={p,d:r}}
    SHA.set(b.key,{a:[b.la,b.lo],p:best?best.p:null,d:best?best.d:0});if(best){b.la=best.p[0];b.lo=best.p[1];b.shz={want,d:best.d}}}}
/* ---------- listening: the microphone picks out a singing, chirping, buzzing or stridulating animal, reads its pitch and rhythm,
   and matches it to sound types, weighted by what the map says is likely here now. Nothing is recorded or sent anywhere. ---------- */
const SND=[
 {k:"fcr",n:"Field or house cricket",e:"🦗",f:[3300,5600],pat:"chirp",alt:["trill"],rate:[.8,5],tonal:1,when:"night",m:id=>sFam(id)==="Gryllidae",how:"Clear, musical chirps of a few quick pulses, repeated a few times a second, from grass, cracks and debris.",dol:1},
 {k:"tcr",n:"Tree cricket",e:"🦗",f:[1700,3600],pat:"trill",alt:["chirp"],rate:[.8,4],tonal:1,when:"night",m:id=>sFam(id)==="Oecanthidae",how:"A soft, pure, steady trill (or slow even chirps) from shrubs and tall weeds; it seems to come from everywhere.",dol:1},
 {k:"scl",n:"Scaly cricket",e:"🦗",f:[4500,8500],pat:"trill",alt:["chirp"],tonal:1,when:"night",m:id=>sFam(id)==="Mogoplistidae",how:"A faint, high, buzzy trill from shrubs and leaf litter."},
 {k:"kat",n:"Katydid",e:"🦗",f:[6000,18000],pat:"tick",alt:["chirp","buzz","crackle"],rate:[.3,8],tonal:0,when:"night",m:id=>sFam(id)==="Tettigoniidae"&&sGen(id)!=="Neoconocephalus",how:"Dry, high ticks, lisps or zips from trees and shrubs. Bush katydids tick slowly; anglewings tick in a speeding series."},
 {k:"con",n:"Conehead katydid",e:"🦗",f:[8000,16000],pat:"buzz",tonal:0,when:"night",m:id=>sGen(id)==="Neoconocephalus",how:"A loud, continuous high buzz, like an electric wire."},
 {k:"cic",n:"Cicada",e:"🔊",f:[3000,10000],pat:"buzz",alt:["trill","tick"],tonal:0,when:"day",m:id=>sFam(id)==="Cicadidae",how:"A loud buzz, rattle or click series from shrubs and trees on warm days."},
 {k:"crp",n:"Band-winged grasshopper in flight",e:"🦗",f:[1500,9000],pat:"crackle",alt:["tick"],tonal:0,when:"day",m:id=>sFam(id)==="Acrididae"&&/^(Trimerotropis|Dissosteira|Arphia|Conozoa|Leprus|Spharagemon|Circotettix|Derotmema|Xanthippus)$/.test(sGen(id)),how:"A dry crackle or snapping in flight (crepitation) over warm, open ground."},
 {k:"mos",n:"Mosquito",e:"🦟",f:[300,900],pat:"whine",alt:["hum"],tonal:1,when:"any",m:id=>sFam(id)==="Culicidae",how:"A thin, high whine near your ear: females about 400 to 600 beats a second, males higher."},
 {k:"bmb",n:"Bumble or carpenter bee",e:"🐝",f:[95,215],pat:"hum",alt:["whine"],tonal:1,when:"day",m:id=>/^(Bombus|Xylocopa)$/.test(sGen(id)),how:"A deep, loud drone; carpenter bee males hover and patrol, bumble bees work the flowers."},
 {k:"bee",n:"Honey bee or other bee",e:"🐝",f:[190,320],pat:"hum",alt:["whine"],tonal:1,when:"day",m:id=>/Apidae|Halictidae|Megachilidae|Andrenidae|Colletidae/.test(sFam(id))&&!/^(Bombus|Xylocopa)$/.test(sGen(id)),how:"A mid-pitched hum around flowers, water or a hive."},
 {k:"son",n:"Buzz-pollinating bee",e:"🐝",f:[280,450],pat:"burst",alt:["hum","whine"],tonal:1,when:"day",m:id=>/^(Bombus|Xylocopa|Anthophora|Diadasia|Svastra|Melissodes)$/.test(sGen(id)),how:"Short, loud buzz bursts as a bee shakes pollen out of a flower (nightshade, manzanita, tomato)."},
 {k:"fly",n:"Fly or hover fly",e:"🪰",f:[130,270],pat:"hum",alt:["burst"],tonal:1,when:"day",m:id=>sG(id)==="dip"&&/Syrphidae|Calliphoridae|Muscidae|Sarcophagidae|Bombyliidae|Tabanidae|Stratiomyidae|Asilidae/.test(sFam(id)),how:"A buzzing hum with stops; hover flies hang in one spot, bee flies whine low over bare ground."},
 {k:"wsp",n:"Wasp",e:"🐝",f:[120,260],pat:"hum",alt:["burst"],tonal:1,when:"day",m:id=>/Vespidae|Sphecidae|Crabronidae|Pompilidae|Scoliidae/.test(sFam(id)),how:"A hum; tarantula hawks and mud daubers make a loud, low drone."},
 {k:"sqk",n:"Squeak when disturbed",e:"🐜",f:[1800,9500],pat:"squeak",alt:["chirp","burst"],tonal:1,when:"any",m:id=>/Mutillidae|Cerambycidae|Pleocomidae/.test(sFam(id))||sGen(id)==="Polyphylla",how:"Velvet ants, longhorn beetles and ten-lined June beetles squeak or hiss when held or poked."},
 {k:"hss",n:"Hiss or rasp",e:"🐞",f:[3000,12000],pat:"burst",alt:["crackle"],tonal:0,when:"any",m:id=>/Reduviidae|Belostomatidae|Pleocomidae/.test(sFam(id))||sGen(id)==="Polyphylla",how:"A short rasp: assassin bugs and giant water bugs scrape their beak, June beetles hiss when picked up."},
 {k:"frg",n:"Pacific chorus frog",e:"🐸",f:[900,2700],pat:"chirp",alt:["trill","burst"],rate:[.6,3],tonal:0,when:"night",nb:1,how:"A two-part “rib-bit”, often a whole chorus near water after rain. Not a bug."},
 {k:"brd",n:"Bird song",e:"🐦",f:[1200,8500],pat:"varied",alt:["chirp","squeak"],tonal:1,when:"any",nb:1,how:"A song that keeps changing pitch. Mockingbirds sing all night here in spring and summer. Not a bug."},
 {k:"mch",n:"Machine hum",e:"🔌",f:[100,400],pat:"steady",alt:["hum"],tonal:1,when:"any",nb:1,how:"A perfectly steady hum (fridge, air conditioner, transformer, pool pump). Move away from it."}];
const PAT={chirp:"chirps in a steady rhythm",trill:"a steady trill",buzz:"a continuous buzz",tick:"ticks or lisps",crackle:"crackling",whine:"a thin whine",hum:"a hum",burst:"short buzz bursts",squeak:"squeaks",varied:"a song that changes pitch",steady:"a perfectly steady tone"};
/* read the last 3 s of sound: main pitch, how much of the time it's on, its rhythm, and whether it's a pure tone or a hiss */
function sndFeat(B,fps,binHz){const N=B.length;if(N<fps)return null;const act=B.filter(x=>x.c>=11);const duty=act.length/N;if(act.length<Math.max(3,N*.06))return {quiet:1,duty};
  const lg=act.map(x=>Math.log2(x.f)).sort((a,b)=>a-b);const hist=new Map();for(const v of lg){const k=Math.round(v*6);hist.set(k,(hist.get(k)||0)+1)}let mk=0,mn=-1;for(const [k,n] of hist)if(n>mn){mn=n;mk=k}
  const near=act.filter(x=>Math.abs(Math.log2(x.f)-mk/6)<.2);const fs=near.map(x=>x.f).sort((a,b)=>a-b);const fd=fs[Math.floor(fs.length/2)];const ff=near.length/act.length;
  const mean=lg.reduce((a,b)=>a+b,0)/lg.length;const sd=Math.sqrt(lg.reduce((a,b)=>a+(b-mean)*(b-mean),0)/lg.length);
  const bw=near.reduce((a,b)=>a+b.bw,0)/Math.max(1,near.length);const tonal=bw<.2;
  const e=B.map(x=>Math.abs(Math.log2(x.f)-Math.log2(fd))<.2?Math.max(0,x.c):0);const dutyF=e.filter(v=>v>=11).length/N;const m=e.reduce((a,b)=>a+b,0)/N;const v=e.map(x=>x-m);const v0=v.reduce((a,b)=>a+b*b,0)||1;
  let bl=0,br=0;for(let L=2;L<=Math.min(N/2,fps*1.6);L++){let s=0;for(let i=L;i<N;i++)s+=v[i]*v[i-L];s/=v0;if(s>br+.02){br=s;bl=L}}let rate=br>=.3?fps/bl:0;
  let ev=0;for(let i=1;i<N;i++)if(e[i]>=11&&e[i-1]<11)ev++;const evs=ev/(N/fps);
  const fsd=Math.sqrt(near.reduce((a,b)=>a+(Math.log2(b.f)-Math.log2(fd))**2,0)/Math.max(1,near.length));
  const steady=dutyF>=.9&&fsd<.004&&fd<500&&near.every(x=>Math.abs(x.c-near[0].c)<6);
  let pat;if(steady)pat="steady";else if(sd>.35&&tonal&&ff<.75)pat="varied";else if(dutyF>=.7)pat=fd<330?"hum":fd<1000&&tonal?"whine":tonal?"trill":"buzz";
  else if(rate&&dutyF>=.1&&(tonal||fd<3000))pat=fd<1000?"burst":"chirp";else if(fd<1000)pat="burst";else if(!tonal&&fd>=5000&&(rate||evs>=.25))pat="tick";else if(!tonal)pat="crackle";else pat=rate&&dutyF>=.1?"chirp":"squeak";
  return {fd,duty:dutyF,rate,tonal,bw,pat,sd,evs,steady}}
/* score each sound type against what was heard, then lean on what the map says is around */
function sndMatch(X){const lt=lightNow();const N=S.lastCalc;const out=[];
  for(const P of SND){let s=P.pat===X.pat?1:(P.alt||[]).includes(X.pat)?.5:.06;const lf=Math.log2(X.fd);const lo=Math.log2(P.f[0]),hi=Math.log2(P.f[1]);const o=lf<lo?lo-lf:lf>hi?lf-hi:0;s*=Math.exp(-Math.pow(o/.3,2));
    if(P.rate&&X.rate&&(X.pat==="chirp"||X.pat==="tick"))s*=X.rate>=P.rate[0]&&X.rate<=P.rate[1]?1:.55;if(P.tonal!=null&&!!P.tonal!==!!X.tonal)s*=.6;
    if(P.when==="night"&&lt==="day")s*=.3;if(P.when==="day"&&lt==="night")s*=.3;
    let sp=[];if(!P.nb){for(const id in SP){if(sK(+id)!=="a"||!P.m(+id))continue;const r=N&&N.by.get(+id);const mo=mshare(+id,new Date(tnow()).getMonth());sp.push({id:+id,p:r?r.p:Math.min(.08,.02*mo)})}if(!sp.length)continue;sp.sort((a,b)=>b.p-a.p);const tot=sp.reduce((a,b)=>a+b.p,0);s*=.35+Math.min(1,tot*1.4)}else s*=P.k==="frg"&&N&&N.C&&N.C.H&&N.C.H.wd>400?.25:.55;if(P.k==="sqk"||P.k==="hss")s*=.5;/* only when handled */
    if(s>.02)out.push({P,s,sp:sp.slice(0,4)})}
  return out.sort((a,b)=>b.s-a.s)}
let LSN=null;
async function openListen(){if(LSN)return;if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!(window.AudioContext||window.webkitAudioContext)){toast("This phone's browser can't listen with the microphone here");return}
  const ov=document.createElement("div");ov.id="listen";ov.innerHTML=`<div class="lstop"><button class="lvb" id="lsX" aria-label="Stop listening">✕</button><div class="lvst" id="lsSt">Starting the microphone…</div><span></span></div>
   <canvas id="lsSpec" width="360" height="150"></canvas><div class="lsax"><span>100 Hz</span><span>1 kHz</span><span>10 kHz</span></div>
   <div class="lsnow" id="lsNow"><b>Listening…</b><small>Hold the phone toward the sound and stay still. Nothing is recorded.</small></div><div id="lsRes" class="lsres"></div>
   <p class="fine lsnote">Works best outside, away from cars, fans and air conditioners. Very high katydid calls can be beyond a phone's microphone.</p>`;
  document.body.appendChild(ov);const st={on:true,B:[],ema:new Map(),stream:null,ctx:null,iv:0,wl:null,lastA:0};LSN=st;
  const close=()=>{st.on=false;clearInterval(st.iv);try{st.stream&&st.stream.getTracks().forEach(t=>t.stop())}catch(e){}try{st.ctx&&st.ctx.close()}catch(e){}try{st.wl&&st.wl.release()}catch(e){}ov.remove();LSN=null};st.close=close;$("#lsX").onclick=close;
  try{st.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false})}catch(e){close();toast("Microphone is blocked. Allow it for this site in your phone's settings");return}
  if(!st.on){st.stream.getTracks().forEach(t=>t.stop());return}
  try{if(navigator.wakeLock)st.wl=await navigator.wakeLock.request("screen")}catch(e){}
  const AC=window.AudioContext||window.webkitAudioContext;const ctx=new AC();st.ctx=ctx;try{await ctx.resume()}catch(e){}const src=ctx.createMediaStreamSource(st.stream);const an=ctx.createAnalyser();an.fftSize=2048;an.smoothingTimeConstant=0;src.connect(an);
  const sr=ctx.sampleRate,binHz=sr/an.fftSize,nb=an.frequencyBinCount;const spec=new Float32Array(nb);const fps=40;const b0=Math.max(2,Math.round(90/binHz)),b1=Math.min(nb-2,Math.round(Math.min(19000,sr/2-200)/binHz));
  const cv=$("#lsSpec"),g=cv.getContext("2d");g.fillStyle="#0b1220";g.fillRect(0,0,cv.width,cv.height);const yOf=f=>cv.height-cv.height*Math.log(f/100)/Math.log(200);
  const CM=[[11,18,32],[88,28,135],[230,70,90],[255,214,110]];const col=v=>{const t=Math.max(0,Math.min(1,(v-4)/34))*3;const i=Math.min(2,Math.floor(t)),f=t-i;const a=CM[i],b=CM[i+1];return `rgb(${Math.round(a[0]+(b[0]-a[0])*f)},${Math.round(a[1]+(b[1]-a[1])*f)},${Math.round(a[2]+(b[2]-a[2])*f)})`};
  $("#lsSt").textContent="Listening";const sc=[];
  st.iv=setInterval(()=>{if(!st.on)return;an.getFloatFrequencyData(spec);
    /* each bin against its neighborhood (about a third of an octave around it), so a song stands out from steady background noise */
    let pk=-1,pc=-1e9,bw=1;sc.length=0;const W=8;const sorted=Array.from(spec.subarray(b0,b1)).sort((a,b)=>a-b);const med=sorted[Math.floor(sorted.length/2)];
    for(let i=b0;i<b1;i++){const w=Math.max(W,Math.round(i*.12));let s=0,n=0;for(let j=Math.max(b0,i-w);j<=Math.min(b1-1,i+w);j+=2){if(Math.abs(j-i)<3)continue;s+=spec[j];n++}const loc=n?s/n:med;const c=Math.min(spec[i]-loc,spec[i]-med);sc[i]=c;if(c>pc&&spec[i]>-95){pc=c;pk=i}}
    let f=pk*binHz;if(pk>b0&&pk<b1-1){const a=spec[pk-1],b=spec[pk],c=spec[pk+1];const d=(a-c)/(2*(a-2*b+c)||1);f=(pk+Math.max(-.5,Math.min(.5,d)))*binHz;/* how spread out the sound is around its peak: share of bins within 10 dB of it across a band ±25% wide (a pure tone fills almost none, a hiss or click most) */const w2=Math.max(14,Math.round(pk*.25)),lo2=Math.max(b0,pk-w2),hi2=Math.min(b1-1,pk+w2);let nn=0;for(let q=lo2;q<=hi2;q++)if(spec[q]>b-10)nn++;bw=nn/Math.max(1,hi2-lo2+1)}
    st.B.push({f:Math.max(60,f),c:pc,bw});if(st.B.length>fps*3)st.B.shift();
    g.drawImage(cv,-1,0);for(let y=0;y<cv.height;y++){const fq=100*Math.pow(200,(cv.height-y)/cv.height);const i=Math.round(fq/binHz);g.fillStyle=col(i>=b0&&i<b1?sc[i]||0:0);g.fillRect(cv.width-1,y,1,1)}
    const now=Date.now();if(now-st.lastA>500){st.lastA=now;lsUpdate(st,fps,binHz)}},1000/fps)}
function lsUpdate(st,fps,binHz){const X=sndFeat(st.B,fps,binHz);const nowEl=$("#lsNow"),res=$("#lsRes");if(!nowEl)return;
  const M=X&&!X.quiet?sndMatch(X):[];const z=M.reduce((a,b)=>a+b.s,0)+.25;const cur=new Map(M.map(m=>[m.P.k,m.s/z]));
  for(const k of new Set([...cur.keys(),...st.ema.keys()])){const v=(st.ema.get(k)||0)*.65+(cur.get(k)||0)*.35;if(v<.01)st.ema.delete(k);else st.ema.set(k,v)}
  const top=[...st.ema.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>({P:SND.find(p=>p.k===k),v,m:M.find(m=>m.P.k===k)}));
  if(!X||X.quiet){nowEl.innerHTML=`<b>Listening…</b><small>${top.length?"Quiet right now":"Nothing singing that I can pick out yet"}</small>`}
  else{const tm=X.pat==="chirp"&&X.rate?` · ${X.rate.toFixed(1)} chirps/s`:"";nowEl.innerHTML=`<b>Hearing ${esc(PAT[X.pat]||X.pat)}</b><small>Main pitch ${X.fd>=1000?(X.fd/1000).toFixed(1)+" kHz":Math.round(X.fd)+" Hz"}${tm}${X.tonal?" · pure tone":" · hissy"}</small>`}
  if(!top.length){res.innerHTML="";return}
  const T=S.wx&&S.wx.cur?Math.round(S.wx.cur.temperature_2m):null;
  res.innerHTML=top.map(({P,v,m},i)=>{const sp=(m&&m.sp)||sndMatch({fd:Math.sqrt(P.f[0]*P.f[1]),pat:P.pat,tonal:P.tonal,rate:0}).find(q=>q.P.k===P.k)?.sp||[];const pct=Math.round(v*100);
    const dol=P.dol&&X&&X.pat==="chirp"&&X.rate&&m?`<p class="fine">🌡️ Cricket thermometer: about ${Math.round(X.rate*14+40)}°F (chirps in 14 s + 40, a rough rule)${T!=null?`; the weather says ${T}°F`:""}.</p>`:"";
    return `<div class="lscard${i===0?" best":""}"><div class="lsh"><span class="lse">${P.e}</span><b>${esc(P.n)}</b><em>${pct}%</em></div><p class="fine">${esc(P.how)}</p>${dol}
     ${P.nb?"":sp.length?`<div class="lssp">${sp.map(q=>`<button type="button" class="trow2" data-id="${q.id}"><span class="th" style="${thumbCss(q.id)||""}">${thumbCss(q.id)?"":gEm(q.id)}</span><b>${esc(sN(q.id))}</b><small>${esc(sS(q.id))} · ${Math.max(1,Math.round(q.p*100))}% here · tap to log as heard</small></button>`).join("")}</div>`:""}</div>`}).join("");
  res.querySelectorAll(".trow2").forEach(b=>b.onclick=()=>heardSave(+b.dataset.id))}
function heardSave(id,at){const card=$("#card");const bf=at||bestFix();const la=bf[0],lo=bf[1];drBegin("heard",la,lo,{id});const t=drTime();const r=S.lastCalc&&S.lastCalc.by.get(id);const ak=la!=null?areaFor(la,lo):null;
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch" data-id="${id}"><div class="ph" style="${thumbCss(id)||""}">${thumbCss(id)?"":gEm(id)}</div><div class="nm"><h3>${esc(sN(id))}</h3><i>${esc(sS(id))}</i><div><span class="pill" style="background:#5f3dc4;color:#fff">👂 Heard, not seen</span></div></div></div>
   <p class="fine">A sound alone is a good clue, not a sure ID. Save it as heard, and try to see or photograph it to confirm.</p>
   <label class="rrow" style="margin:6px 0">Note <input id="hdN" type="text" maxlength="200" placeholder="how many calling, from where..."></label>
   <label class="trow"><input type="checkbox" id="hdPin" ${la!=null?"checked":"disabled"}> Pin it on the map (My finds)</label>
   <label class="trow"><input type="checkbox" id="hdJ" ${inJ(id)?"":"disabled"}> Check it off in my species list${inJ(id)?"":" (not in your list)"}</label>
   <div class="cact"><button class="btn" id="hdS">Save as heard</button><button class="btn ghost" id="hdC">Keep listening</button></div>`;
  card.classList.remove("hidden");card.scrollTop=0;$("#cX").onclick=closeCard;$("#hdC").onclick=closeCard;
  $("#hdS").onclick=()=>{if($("#hdPin").checked&&la!=null){const e={id,la:+la.toFixed(6),lo:+lo.toFixed(6),t,st:"custom",p:r?Math.round(r.p*100)/100:null,miss:0,custom:1,heard:1};const n=$("#hdN").value.trim();if(n)e.note=n;LOG.push(e);LS.set("fm_log",LOG)}
    if($("#hdJ").checked)queueJ({id,area:ak||"all",t});closeCard();toast("Saved as heard: "+sN(id));habDirty=true;recalc(true)}}
/* ---------- survey mode: a timed point count. Stand in one spot, count everything you see or hear for 5 to 20 minutes,
   and the species the map expected but you didn't find are logged as absent. Exports a field data sheet (CSV). ---------- */
const SURV=LS.get("fm_surv",[]);let SV=LS.get("fm_sv",null),svT=0;
const DET={s:"👁 seen",h:"👂 heard",p:"📷 photo"};
function svSave(){LS.set("fm_sv",SV)}
function surveySetup(){if(SV){openSurvey();return}if(S.la==null){toast("Turn on your location first");return}const card=$("#card");let dur=10,R=25,kinds={a:1,p:0,f:0};
  card.innerHTML=`<button class="x cx" id="cX">✕</button><h3 style="margin:0 0 4px">📋 Point count survey</h3><p class="fine">Stand in one spot and count every individual you see or hear until the timer ends. The map lists what it expects here, so you can tap as you go; species it expected that you don't find are saved as absent, which teaches the odds. You get a field data sheet (CSV) at the end.</p>
   <h4 class="zh">How long</h4><div class="ftabs" id="svD">${[5,10,15,20].map(m=>`<button class="ft${m===dur?" on":""}" data-v="${m}">${m} min</button>`).join("")}</div>
   <h4 class="zh">Count within</h4><div class="ftabs" id="svR">${[10,25,50,100].map(m=>`<button class="ft${m===R?" on":""}" data-v="${m}">${m} m</button>`).join("")}</div>
   <h4 class="zh">What to count</h4><div class="ftabs" id="svK">${[["a","🐞 Bugs"],["p","🌿 Plants"],["f","🍄 Fungi"]].map(([k,l])=>`<button class="ft${kinds[k]?" on":""}" data-k="${k}">${l}</button>`).join("")}</div>
   <label class="rrow">Note <input id="svN" type="text" maxlength="200" placeholder="site, sky, who's with you..."></label>
   <div class="cact"><button class="btn" id="svGo">▶ Start the count</button></div><p class="fine">${esc((HAB[habAt(S.la,S.lo)]||HAB.res)[0])} · ±${Math.round(S.acc||0)} m GPS</p>`;
  card.classList.remove("hidden");card.scrollTop=0;$("#cX").onclick=closeCard;
  const sel=(id,fn)=>$(id).querySelectorAll(".ft").forEach(b=>b.onclick=()=>{fn(b);$(id).querySelectorAll(".ft").forEach(x=>x.classList.toggle("on",x===b))});
  sel("#svD",b=>dur=+b.dataset.v);sel("#svR",b=>R=+b.dataset.v);$("#svK").querySelectorAll(".ft").forEach(b=>b.onclick=()=>{kinds[b.dataset.k]=kinds[b.dataset.k]?0:1;if(!kinds.a&&!kinds.p&&!kinds.f)kinds[b.dataset.k]=1;b.classList.toggle("on",!!kinds[b.dataset.k])});
  $("#svGo").onclick=()=>{const bf=bestFix();const w=S.wx&&S.wx.cur;const exp=(S.lastCalc?S.lastCalc.res:[]).filter(r=>kinds[sK(r.id)]&&r.p>=.08).slice(0,30).map(r=>({id:r.id,p:Math.round(r.p*100)/100,p0:r.p0!=null?Math.round(r.p0*100)/100:null}));
    SV={id:"S"+Date.now().toString(36),t0:tnow(),dur,R,la:+bf[0].toFixed(6),lo:+bf[1].toFixed(6),acc:Math.round(S.acc||0),hab:(HAB[habAt(bf[0],bf[1])]||HAB.res)[0],area:((F.areas.find(a=>a.k===areaFor(bf[0],bf[1]))||{}).name)||"",
      wx:w?{T:Math.round(w.temperature_2m),ws:Math.round(w.wind_speed_10m),cc:w.cloud_cover,rh:w.relative_humidity_2m,code:w.weather_code}:null,light:lightNow(),kinds,note:$("#svN").value.trim(),exp,cnt:{},det:{}};svSave();closeCard();survTick();openSurvey();toast("Survey started: "+dur+" minutes")}}
function survLeft(){return SV?SV.t0+SV.dur*60e3-tnow():0}
function survTick(){clearInterval(svT);const el=$("#survBar");if(!SV){if(el)el.classList.add("hidden");drawSurvRing();return}drawSurvRing();
  const upd=()=>{if(!SV){clearInterval(svT);return}const ms=survLeft();const n=Object.values(SV.cnt).filter(v=>v>0).length;if(el){el.innerHTML=ms>0?`📋 Survey ${Math.floor(ms/60e3)}:${String(Math.floor(ms/1e3)%60).padStart(2,"0")} · ${n} species`:"📋 Time's up · tap to finish";el.classList.remove("hidden");el.onclick=openSurvey}
    if(ms<=0&&!SV.done){SV.done=1;svSave();try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}toast("Time's up! Finish your count");openSurvey()}};upd();svT=setInterval(upd,1000)}
function drawSurvRing(){const src=map&&map.getSource("surv");if(!src)return;if(!SV){src.setData({type:"FeatureCollection",features:[]});return}const ring=[];for(let i=0;i<=48;i++){const p=offset(SV.la,SV.lo,SV.R,i/48*2*Math.PI);ring.push([p[1],p[0]])}src.setData({type:"Feature",properties:{},geometry:{type:"LineString",coordinates:ring}})}
function openSurvey(){if(!SV)return;const card=$("#card");const ids=()=>{const a=SV.exp.map(x=>x.id);for(const k of Object.keys(SV.cnt))if(!a.includes(+k))a.unshift(+k);return a};
  const row=id=>{const n=SV.cnt[id]||0;const e=SV.exp.find(x=>x.id===id);return `<div class="svrow${n?" on":""}" data-id="${id}"><span class="th" style="${thumbCss(id)||""}">${thumbCss(id)?"":gEm(id)}</span><span class="svn"><b>${esc(sN(id))}</b><small>${e?Math.round(e.p*100)+"% expected":"added by you"}${n?` · <button type="button" class="svdet">${DET[SV.det[id]||"s"]}</button>`:""}</small></span><button type="button" class="svm" aria-label="One less">−</button><b class="svc">${n}</b><button type="button" class="svp" aria-label="One more">+</button></div>`};
  const draw=()=>{const ms=survLeft();card.innerHTML=`<button class="x cx" id="cX">✕</button><h3 style="margin:0 0 2px">📋 Point count · ${ms>0?Math.ceil(ms/60e3)+" min left":"time's up"}</h3><p class="fine">${SV.R} m around your spot · ${esc(SV.hab)}. Tap + for each one you see or hear; tap 👁 to switch to heard or photo.</p>
     <div class="trkin"><input id="svQ" type="search" placeholder="Add something not on the list" autocomplete="off"></div><div class="lgres" id="svRes"></div><div id="svL">${ids().map(row).join("")}</div>
     <div class="cact"><button class="btn" id="svF">✓ Finish and save</button><button class="btn ghost" id="svX">Cancel survey</button></div>`;
    card.classList.remove("hidden");$("#cX").onclick=closeCard;
    card.querySelectorAll(".svrow").forEach(r=>{const id=+r.dataset.id;r.querySelector(".svp").onclick=e=>{e.stopPropagation();SV.cnt[id]=(SV.cnt[id]||0)+1;svSave();draw()};r.querySelector(".svm").onclick=e=>{e.stopPropagation();SV.cnt[id]=Math.max(0,(SV.cnt[id]||0)-1);svSave();draw()};const d=r.querySelector(".svdet");if(d)d.onclick=e=>{e.stopPropagation();const o=["s","h","p"];SV.det[id]=o[(o.indexOf(SV.det[id]||"s")+1)%3];svSave();draw()}});
    $("#svQ").oninput=e=>{const q=e.target.value;const L=q.trim()?taxSearch(q,SV.kinds,12).filter(x=>x.t==="sp").map(x=>+x.v):[];$("#svRes").innerHTML=L.map(id=>`<button type="button" class="trow2" data-id="${id}"><span class="th" style="${thumbCss(id)||""}">${thumbCss(id)?"":gEm(id)}</span><b>${esc(sN(id))}</b><small>${esc(sS(id))}</small></button>`).join("");$("#svRes").querySelectorAll(".trow2").forEach(b=>b.onclick=()=>{const id=+b.dataset.id;SV.cnt[id]=(SV.cnt[id]||0)+1;svSave();draw()})};
    $("#svF").onclick=survFinish;$("#svX").onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to discard it";return}SV=null;svSave();survTick();closeCard();toast("Survey discarded")}};draw()}
function survFinish(){if(!SV)return;const t1=tnow();const mins=Math.max(1,Math.round(Math.min(t1-SV.t0,SV.dur*60e3+5*60e3)/60e3*10)/10);const rec=Object.assign({},SV,{t1,mins});delete rec.done;
  rec.sp=Object.entries(SV.cnt).filter(([,n])=>n>0).map(([id,n])=>{const e=SV.exp.find(x=>x.id===+id);return {id:+id,n,det:SV.det[id]||"s",p:e?e.p:null}});
  rec.abs=SV.exp.filter(x=>!(SV.cnt[x.id]>0)).map(x=>({id:x.id,p:x.p}));delete rec.cnt;delete rec.det;delete rec.exp;rec.exp=SV.exp.length;
  /* presence counts as a find; absence of a species the map gave 30%+ counts as a "Not here", weighted by how long and how wide you looked */
  const eff=Math.min(8,mins*Math.min(1,SV.R/100));for(const s of rec.sp){const e=SV.exp.find(x=>x.id===s.id);LOG.push({id:s.id,la:SV.la,lo:SV.lo,t:t1,st:"survey",p:e?e.p:null,p0:e?e.p0:null,miss:0,surv:rec.id,n:s.n,heard:s.det==="h"?1:undefined})}
  for(const a of SV.exp)if(!(SV.cnt[a.id]>0)&&a.p>=.3)LOG.push({id:a.id,la:SV.la,lo:SV.lo,t:t1,st:"survey",p:a.p,p0:a.p0,miss:1,eff,surv:rec.id});LS.set("fm_log",LOG);
  SURV.unshift(rec);if(SURV.length>300)SURV.length=300;LS.set("fm_surv",SURV);SV=null;svSave();survTick();habDirty=true;recalc(true);survSummary(rec)}
function survSummary(rec){const card=$("#card");const ind=rec.sp.reduce((a,b)=>a+b.n,0);
  card.innerHTML=`<button class="x cx" id="cX">✕</button><h3 style="margin:0 0 2px">📋 Survey saved</h3><p class="fine">${new Date(rec.t0).toLocaleString([], {weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})} · ${rec.mins} min · ${rec.R} m · ${esc(rec.hab)}${rec.wx?` · ${rec.wx.T}°F, wind ${rec.wx.ws} mph`:""}</p>
   <div class="svsum"><div><b>${rec.sp.length}</b><small>species</small></div><div><b>${ind}</b><small>individuals</small></div><div><b>${rec.abs.length}</b><small>expected, not found</small></div></div>
   ${rec.sp.length?`<h4 class="zh">Present</h4><ul class="why">${rec.sp.sort((a,b)=>b.n-a.n).map(s=>`<li data-id="${s.id}"><span>${s.n}×</span><span>${esc(sN(s.id))} <small>${DET[s.det]}</small></span></li>`).join("")}</ul>`:""}
   ${rec.abs.length?`<h4 class="zh">Expected but not found</h4><p class="fine">${rec.abs.slice(0,15).map(a=>esc(sN(a.id))+" ("+Math.round(a.p*100)+"%)").join(", ")}${rec.abs.length>15?"…":""}</p>`:""}
   <div class="cact"><button class="btn" id="svCsv">⬇ Field sheet (CSV)</button><button class="btn ghost" id="svAll">All surveys</button></div>`;
  card.classList.remove("hidden");card.scrollTop=0;$("#cX").onclick=closeCard;$("#svCsv").onclick=()=>survCSV([rec]);$("#svAll").onclick=()=>survCSV(SURV)}
function survCSV(L){if(!L.length){toast("No surveys yet");return}const H=["survey_id","date","start","end","minutes","latitude","longitude","gps_accuracy_m","radius_m","area","habitat","light","temp_F","wind_mph","cloud_pct","humidity_pct","note","status","common_name","scientific_name","inat_taxon_id","group","count","detection","map_odds_pct"];
  const rows=[H.join(",")];for(const r of L){const d=new Date(r.t0);const base=[r.id,ymd(r.t0),hhmm(r.t0),hhmm(r.t1),r.mins,r.la,r.lo,r.acc,r.R,r.area,r.hab,r.light,r.wx?r.wx.T:"",r.wx?r.wx.ws:"",r.wx?r.wx.cc:"",r.wx?r.wx.rh:"",r.note];void d;
    for(const s of r.sp)rows.push(base.concat(["present",sN(s.id),sS(s.id),s.id,(GROUPS[sG(s.id)]||GROUPS.oth)[0],s.n,{s:"seen",h:"heard",p:"photo"}[s.det],s.p!=null?Math.round(s.p*100):""]).map(csvQ).join(","));
    for(const a of r.abs)rows.push(base.concat(["absent",sN(a.id),sS(a.id),a.id,(GROUPS[sG(a.id)]||GROUPS.oth)[0],0,"",Math.round(a.p*100)]).map(csvQ).join(","));
    if(!r.sp.length&&!r.abs.length)rows.push(base.concat(["none","","","","",0,"",""]).map(csvQ).join(","))}
  saveFile(`field-survey-${L.length===1?L[0].id+"-":""}${ymd(tnow())}.csv`,rows.join("\r\n")+"\r\n","text/csv")}
/* ---------- bait and trap planner: traps are your own markers (set from My finds), each with targets or the 10 most likely catches for its type,
   the best night or day to run it from the forecast and the moon, check-back reminders, and catches that feed the odds.
   The Traps overlay shows only traps, with light reach, scent plumes, the paths bugs take to them, and travel lanes. ---------- */
const TRAPT={
 light:{n:"Black-light sheet",e:"💡",when:"night",win:[20,24],chk:[30,"min"],col:"#7048e8",desc:"A white sheet lit with a UV or bright LED light after dark. Moths, beetles, lacewings, caddisflies, true bugs and the spiders that hunt them come in. Check it every half hour."},
 sugar:{n:"Sugar bait (moth sugaring)",e:"🍯",when:"night",win:[21,25],chk:[60,"min"],col:"#d9480f",desc:"Paint a fermenting mix (brown sugar, very ripe banana, a splash of beer) on tree trunks or posts at dusk, then check with a red-filtered flashlight. Owlet and underwing moths, sap beetles, roaches and ants come to feed."},
 fruit:{n:"Fermented fruit bait",e:"🍌",when:"day",win:[10,17],chk:[24,"h"],col:"#e67700",desc:"Rotting banana or other fruit on a plate or in a hanging cup, in a sunny, sheltered spot. Draws admirals, ladies and other brush-foots, figeater and sap beetles, fruit flies and wasps."},
 pitfall:{n:"Pitfall trap (live)",e:"🥤",when:"night",win:[19,31],chk:[12,"h"],col:"#8d5524",desc:"A cup sunk level with the ground with a small roof over it and a stick so tiny animals can climb out. Ground beetles, wolf spiders, isopods, millipedes, crickets and scorpions. Check it every morning and never leave it unchecked."},
 board:{n:"Cover board",e:"🪵",when:"any",win:null,chk:[3,"d"],col:"#5c3d1e",desc:"A flat board or tile on bare, damp soil. After a week or two, lift it in the cool of the morning to find isopods, millipedes, centipedes, snails, slugs, ground beetles and earwigs, then put it back exactly the same way."},
 pan:{n:"Pan traps (colored bowls)",e:"🥣",when:"day",win:[9,16],chk:[6,"h"],col:"#f08c00",desc:"Yellow, blue and white bowls of water with a drop of soap, at flower height near blooms, on a sunny, calm day. Small bees, hover flies, bee flies and wasps. Collect them the same afternoon."},
 berlese:{n:"Leaf-litter funnel (Berlese)",e:"🍂",when:"any",win:null,chk:[2,"d"],col:"#2b8a3e",desc:"Collect damp leaf litter (oak is best) into a funnel with mesh, under a lamp; small animals move down away from the heat into a cup. Springtails, mites, pseudoscorpions, tiny beetles and isopods."}};
let TRP=LS.get("fm_traps",[]);const saveTRP=()=>LS.set("fm_traps",TRP);
const TL=LS.get("fm_tl",{});
const chkMs=ty=>{const c=TRAPT[ty].chk;return c[0]*(c[1]==="min"?6e4:c[1]==="h"?36e5:864e5)};
/* when the next check is due: ground traps the next morning (a new cover board after a week), lights and baits during their working hours */
function nextChk(ty,t,first){const D=TRAPT[ty];const at=(d,h)=>{const x=new Date(t);x.setHours(0,0,0,0);return +x+d*864e5+h*36e5};
  if(ty==="pitfall"){let n=at(0,7);while(n<t+2*36e5)n+=864e5;return n}if(ty==="board"){let n=at(first?7:3,7);return n}
  if(D.win&&D.when==="night"){const h=new Date(t).getHours();const inWin=h>=D.win[0]||h<D.win[1]-24;if(inWin)return t+chkMs(ty);let n=at(0,D.win[0])+chkMs(ty);if(n<t)n+=864e5;return n}
  if(D.win&&D.when==="day"&&ty==="pan"){const h=new Date(t).getHours();if(h>=D.win[0]&&h<D.win[1])return Math.min(t+chkMs(ty),at(0,D.win[1]));let n=at(0,D.win[1]);if(n<t)n+=864e5;return n}
  return t+chkMs(ty)}
function trapFit0(id,ty){const g=sG(id),f=sFam(id)||"",k=sK(id),fl=SP[id][7]||0,ge=sGen(id),cat=SP[id][5];if(k!=="a")return 0;const nt=!!(fl&4)||!!(fl&8)||cat==="N";const T=(re,v,e)=>re.test(f)?v:e;
  switch(ty){
  case "light":if(g==="lep")return BUTTER.has(f)?0:nt?1.5:.7;if(g==="col")return T(/Scarabaeidae|Carabidae|Cerambycidae|Elateridae|Pleocomidae|Dytiscidae|Hydrophilidae|Bostrichidae|Lampyridae|Staphylinidae|Dermestidae|Ptinidae|Tenebrionidae/,nt?1.3:.6,.12);
    if(g==="hem")return T(/Cicadellidae|Miridae|Corixidae|Belostomatidae|Notonectidae|Lygaeidae|Rhyparochromidae|Delphacidae|Pentatomidae|Reduviidae|Psyllidae|Aphalaridae|Flatidae|Oxycarenidae/,nt?1.1:.55,.08);
    if(g==="oth")return T(/Chrysopidae|Hemerobiidae|Myrmeleontidae|Raphidiidae|Baetidae|Oligotomidae|Heterotermitidae|Kalotermitidae|Archotermopsidae|Blattidae|Caeciliusidae|Trichopsocidae/,1.1,.06);
    if(g==="dip")return T(/Culicidae|Chironomidae|Tipulidae|Limoniidae|Psychodidae|Bibionidae|Scatopsidae/,1,.15);if(g==="hym")return T(/Ichneumonidae|Braconidae|Evaniidae|Formicidae|Mutillidae/,.7,.04);
    if(g==="ort")return T(/Gryllidae|Oecanthidae|Tettigoniidae|Mogoplistidae/,.6,.04);if(g==="spi")return T(/Theridiidae|Araneidae|Pholcidae|Oecobiidae|Uloboridae|Scytodidae|Sparassidae/,.45,.06);return nt?.25:.04;
  case "sugar":if(g==="lep")return BUTTER.has(f)?.12:T(/Noctuidae|Erebidae|Geometridae|Sphingidae|Notodontidae/,1.5,.35);if(g==="col")return T(/Nitidulidae|Scarabaeidae|Carabidae|Staphylinidae|Tenebrionidae/,.9,.08);
    if(g==="hym")return f==="Formicidae"?1.1:f==="Vespidae"?.45:.04;if(g==="oth")return T(/Blattidae|Blaberidae|Blattellidae|Forficulidae|Anisolabididae/,1,.06);if(g==="crawl")return T(/Scolopendridae|Lithobiidae|Scutigeridae|Vaejovidae/,.5,.12);
    if(g==="spi")return T(/Lycosidae|Gnaphosidae|Sparassidae|Corinnidae|Cheiracanthiidae|Anyphaenidae/,.4,.04);if(g==="dip")return T(/Drosophilidae|Muscidae|Calliphoridae|Anthomyiidae|Lonchaeidae|Ulidiidae/,.4,.04);return .04;
  case "fruit":if(g==="lep")return /^(Vanessa|Nymphalis|Adelpha|Limenitis|Polygonia|Aglais)$/.test(ge)?1.4:f==="Nymphalidae"&&ge!=="Danaus"?.5:T(/Noctuidae|Erebidae/,.3,.06);
    if(g==="col")return /^(Cotinis|Euphoria|Cremastocheilus)$/.test(ge)?1.5:T(/Nitidulidae/,1.3,T(/Scarabaeidae|Staphylinidae/,.35,.06));
    if(g==="dip")return T(/Drosophilidae|Ulidiidae|Lonchaeidae|Muscidae|Calliphoridae|Sarcophagidae/,.9,f==="Syrphidae"?.3:.06);if(g==="hym")return f==="Vespidae"?(/^(Vespula|Dolichovespula|Polistes)$/.test(ge)?1.1:.4):f==="Formicidae"?.9:ge==="Apis"?.4:.04;return .04;
  case "pitfall":if(g==="col")return T(/Carabidae|Tenebrionidae|Staphylinidae|Zopheridae|Scarabaeidae/,1.3,f==="Curculionidae"?.3:.08);
    if(g==="spi")return T(/Lycosidae|Gnaphosidae|Dysderidae|Corinnidae|Theraphosidae|Euctenizidae|Antrodiaetidae|Halonoproctidae|Trachelidae|Scytodidae/,1.2,f==="Salticidae"?.3:.08);if(g==="crawl")return 1.1;
    if(g==="ort")return T(/Gryllidae|Rhaphidophoridae|Stenopelmatidae|Tetrigidae/,1.2,f==="Acrididae"?.3:.04);if(g==="oth")return T(/Blattidae|Blaberidae|Blattellidae|Forficulidae|Anisolabididae|Lepismatidae|Entomobryidae|Bourletiellidae|Katiannidae|Dicyrtomidae|Ixodidae/,.9,.08);
    if(g==="hym")return T(/Formicidae|Mutillidae|Myrmosidae/,1,.04);if(g==="mol")return .4;return .04;
  case "board":if(g==="crawl")return 1.4;if(g==="mol")return 1.3;if(g==="col")return T(/Carabidae|Tenebrionidae|Staphylinidae|Zopheridae/,1,.08);if(g==="spi")return T(/Gnaphosidae|Dysderidae|Lycosidae|Theridiidae|Trachelidae|Corinnidae|Scytodidae|Pholcidae/,.9,.12);
    if(g==="oth")return T(/Forficulidae|Anisolabididae|Heterotermitidae|Kalotermitidae|Archotermopsidae|Blattidae|Blattellidae|Blaberidae|Lepismatidae|Scutigerellidae|Entomobryidae|Oligotomidae/,1,.08);if(g==="ort")return T(/Rhaphidophoridae|Gryllidae|Stenopelmatidae/,1,.04);if(g==="hym")return f==="Formicidae"?.8:.04;return .04;
  case "pan":if(g==="hym")return T(/Halictidae|Andrenidae|Colletidae|Megachilidae|Apidae/,/^(Bombus|Xylocopa)$/.test(ge)?.2:1.3,T(/Crabronidae|Sphecidae|Pompilidae|Chalcididae|Eulophidae|Braconidae|Ichneumonidae|Vespidae/,.6,.12));
    if(g==="dip")return T(/Syrphidae|Bombyliidae|Tachinidae|Muscidae|Anthomyiidae|Calliphoridae|Dolichopodidae|Stratiomyidae|Tephritidae|Chloropidae|Conopidae|Therevidae/,1,.15);if(g==="hem")return T(/Cicadellidae|Miridae|Lygaeidae|Aphididae|Psyllidae/,.6,.08);
    if(g==="col")return T(/Melyridae|Mordellidae|Chrysomelidae|Coccinellidae|Cantharidae|Buprestidae|Oedemeridae/,.7,.08);if(g==="oth")return f==="Heterothripidae"?.6:.04;return .04;
  case "berlese":if(g==="oth")return T(/Entomobryidae|Bourletiellidae|Katiannidae|Dicyrtomidae|Scutigerellidae|Trichopsocidae|Elipsocidae|Caeciliusidae|Heterothripidae|Lepismatidae|Ixodidae/,1.3,.08);
    if(g==="crawl")return T(/Trichoniscidae|Porcellionidae|Armadillidiidae|Geophilidae|Henicopidae|Lithobiidae|Blaniulidae|Julidae|Paradoxosomatidae|Cryptopidae|Protolophidae/,1.1,.4);if(g==="col")return T(/Staphylinidae|Curculionidae|Carabidae|Ptinidae|Zopheridae/,.8,.08);
    if(g==="hym")return f==="Formicidae"?.9:.04;if(g==="spi")return T(/Dictynidae|Linyphiidae|Oecobiidae|Dysderidae|Gnaphosidae|Theridiidae/,.6,.08);if(g==="mol")return T(/Discidae|Oxychilidae|Gastrodontidae|Cochlicopidae|Agriolimacidae/,.6,.2);return .04}
  return 0}
/* your catches teach each trap type: families you've caught in it rank higher next time */
function trapFit(id,ty){const v=trapFit0(id,ty);if(!v)return 0;const n=((TL[ty]||{})[sFam(id)]||0);return v*Math.min(1.6,1+.15*n)}
/* hourly forecast for the next days (Open-Meteo), falling back to the 36-hour one */
function wxHours(){const W=S.wx;if(!W)return [];if(W.hx&&W.hx.length)return W.hx;return (W.hours||[]).map(h=>({t:h.t,T:h.temperature_2m,pp:h.pp,ws:h.wind_speed_10m,cc:h.cloud_cover,rh:h.relative_humidity_2m}))}
/* score the next few windows for a trap type: weather in its working hours, plus the moon for lights and baits */
function trapWindows(ty,la,lo){const D=TRAPT[ty];const H=wxHours().filter(h=>h.t>=tnow()-36e5);const out=[];const soil=S.wx&&S.wx.soil;const rain7=S.wx?S.wx.rain7:0;
  if(!D.win){/* boards and litter funnels: best after rain, in damp ground; check in the cool morning */let f=1;const why=[];if(soil!=null){f*=soil>=.25?1.3:soil>=.15?1.1:soil>=.08?.8:.55;why.push(`soil moisture ${Math.round(soil*100)}%`)}if(rain7>=5){f*=1.15;why.push(`${Math.round(rain7)} mm rain this week`)}
    const nx=new Date(tnow());nx.setHours(nx.getHours()<8?7:31,0,0,0);return [{t0:+nx,t1:+nx+2*36e5,s:Math.min(1,.6*f),why,label:"Next morning check"}]}
  const base=new Date(tnow());base.setHours(0,0,0,0);
  for(let d=0;d<7;d++){const t0=+base+d*864e5+D.win[0]*36e5,t1=+base+d*864e5+D.win[1]*36e5;if(t1<tnow())continue;const hs=H.filter(h=>h.t>=t0&&h.t<t1);if(!hs.length)break;
    const av=k=>hs.reduce((a,b)=>a+(b[k]||0),0)/hs.length;const T=av("T"),ws=av("ws"),cc=av("cc"),rh=av("rh"),pp=Math.max(...hs.map(h=>h.pp||0));let s=1;const why=[];
    if(D.when==="night"){s*=T<45?.15:T<50?.35:T<55?.6:T<60?.85:1;why.push(`${Math.round(T)}°F`)}else{s*=T<58?.3:T<65?.65:T>98?.6:1;why.push(`${Math.round(T)}°F`)}
    s*=ws>15?.35:ws>10?.65:ws>6?.88:1;why.push(ws<4?"calm":`wind ${Math.round(ws)} mph`);if(pp>=60){s*=.35;why.push(`rain ${pp}%`)}else if(pp>=30){s*=.75;why.push(`rain ${pp}%`)}
    if(D.when==="day"){s*=cc>75?.6:cc>45?.85:1;why.push(cc>60?"cloudy":"sunny")}
    if(ty==="light"||ty==="sugar"){const mp=moonPhase((t0+t1)/2);const up=moonUpFrac(t0,t1,la,lo);const br=mp.ill*up;s*=ty==="light"?1-.55*br:1-.2*br;if(cc>70&&ty==="light"){s*=1.08;why.push("clouds keep it dark and warm")}if(rh>=60&&ty==="sugar"){s*=1.1;why.push("humid")}
      why.push(`${moonEm(mp.ph)} moon ${Math.round(mp.ill*100)}%${up<.15?" (down)":up>.85?" (up all night)":` (up ${Math.round(up*100)}% of it)`}`)}
    if(ty==="pitfall"){if(soil!=null&&soil>=.15){s*=1.15;why.push("damp ground")}const mp=moonPhase((t0+t1)/2);if(mp.ill>.85){s*=.9;why.push("bright full moon keeps some hunters in")}}
    const dd=new Date(t0);const day=d===0?(D.when==="night"?"Tonight":"Today"):d===1?(D.when==="night"?"Tomorrow night":"Tomorrow"):dd.toLocaleDateString([], {weekday:"long"})+(D.when==="night"?" night":"");
    out.push({t0,t1,s:Math.max(0,Math.min(1,s)),why,label:`${day} ${hhmm(t0).replace(":00","")} to ${hhmm(t1).replace(":00","")}`})}
  return out}
function trapBestHTML(ty,la,lo){const W=trapWindows(ty,la,lo);if(!W.length)return `<p class="fine">Weather forecast not loaded yet, so no best time.</p>`;const b=W.reduce((a,x)=>x.s>a.s?x:a,W[0]);
  const q=s=>s>=.75?"great":s>=.5?"good":s>=.3?"fair":"poor";
  return `<div class="best"><b>🗓️ Best time to run it</b><span>${esc(b.label)}: ${q(b.s)} (${esc(b.why.join(", "))})</span>${W.length>1?`<div class="twin">${W.map(w=>`<span class="${w===b?"on":""}" title="${esc(w.why.join(", "))}"><i style="height:${Math.round(6+w.s*30)}px"></i><small>${esc(w.label.split(" ")[0].slice(0,3))}</small></span>`).join("")}</div>`:""}</div>`}
/* odds of each species in this trap during its next good window: the map's odds at the trap, re-run for that hour's weather and light, times how well the trap catches it */
function trapRank(u,n){const N=S.lastCalc;if(!N||dist(u.la,u.lo,N.at[0],N.at[1])>N.C.R*1.5)return null;const W=trapWindows(u.type,u.la,u.lo);const best=W.length?W.reduce((a,x)=>x.s>a.s?x:a,W[0]):null;const mid=best?(best.t0+best.t1)/2:0;
  const fac=id=>{if(!best||!TRAPT[u.type].win)return 1;const H=hourAct(id);if(!H)return 1;let c=null;for(const h of H)if(!c||Math.abs(h.t-mid)<Math.abs(c.t-mid))c=h;return c&&Math.abs(c.t-mid)<2*36e5?c.f:1};
  const out=[];for(const r of N.res){if(sK(r.id)!=="a")continue;const tf=trapFit(r.id,u.type);if(tf<.3)continue;const q=Math.max(.001,Math.min(.97,r.p)),o=q/(1-q)*fac(r.id)*tf;const p=Math.min(.97,o/(1+o));if(p>=.02)out.push({id:r.id,p,tf})}
  out.sort((a,b)=>b.p-a.p);return n?out.slice(0,n):out}
const tgtOK=(t,id)=>t.t==="sp"?+t.v===+id:t.t==="genus"?sGen(id)===t.v:t.t==="family"?sFam(id)===t.v:t.t==="order"?sOrd(id)===t.v:t.t==="group"?sG(id)===t.v:false;
/* which trap types suit a set of targets best */
function trapForTargets(tg){if(!tg.length)return [];const ids=Object.keys(SP).map(Number).filter(id=>sK(id)==="a"&&tg.some(t=>tgtOK(t,id)));if(!ids.length)return [];
  return Object.keys(TRAPT).map(ty=>[ty,ids.reduce((a,id)=>a+Math.min(1.5,trapFit0(id,ty)),0)/ids.length]).filter(x=>x[1]>=.3).sort((a,b)=>b[1]-a[1])}
function trapSheet(la,lo,u,only){const card=$("#card");let ty=u?u.type:"light";let tg=u?u.tg.slice():[];
  card.innerHTML=`<button class="x cx" id="cX">✕</button><h3 style="margin:0 0 2px">${u?"Edit your trap":"🪤 Set a bait or trap here"}</h3><p class="fine">${esc((HAB[habAt(la,lo)]||HAB.res)[0])} · ${la.toFixed(5)}, ${lo.toFixed(5)}</p>
   <div class="zgrid">${Object.entries(TRAPT).map(([k,d])=>`<button type="button" class="zt tt${k===ty?" on":""}" data-t="${k}"><span class="tte" style="border-color:${d.col}">${d.e}</span><span>${esc(d.n)}</span></button>`).join("")}</div>
   <p class="fine" id="tpD"></p><div id="tpB"></div>
   <h4 class="zh">What are you after? <small>(optional: species, genus, family or order)</small></h4><div class="ftabs wrap" id="tpT"></div><div class="trkin"><input id="tpQ" type="search" placeholder="e.g. Sphingidae, Gryllus, Western Black Widow" autocomplete="off"></div><div class="lgres" id="tpR"></div><p class="fine" id="tpFit"></p>
   <h4 class="zh">Most likely in this trap <small>(tap to target)</small></h4><div id="tpTop" class="lgres"></div>
   <label class="rrow">Name <input id="tpN" type="text" maxlength="40" placeholder="e.g. Porch sheet, Oak bait"></label><label class="rrow">Note <input id="tpNo" type="text" maxlength="200" placeholder="optional"></label>
   <div class="cact"><button class="btn" id="tpS">${u?(only?"Save":"Save changes"):"🪤 Set it here"}</button>${u?(only?`<button class="btn ghost" id="tpBk2">Back</button>`:`<button class="btn ghost" id="tpX">🗑 Take it down</button>`):`<button class="btn ghost" id="tpBk">Back</button>`}</div>`;
  card.classList.remove("hidden");card.scrollTop=0;
  if(u&&only){const hs=[...card.querySelectorAll("h4.zh")];const sec={type:[card.querySelector(".zgrid"),$("#tpD"),$("#tpB")],tg:[hs[0],$("#tpT"),$("#tpQ").parentNode,$("#tpR"),$("#tpFit")],top:[hs[1],$("#tpTop")],name:[$("#tpN").parentNode],note:[$("#tpNo").parentNode]};
    for(const k in sec)if(k!==only&&!(k==="top"&&(only==="type"||only==="tg")))sec[k].forEach(e=>e.classList.add("edhide"));card.querySelector("p.fine").classList.add("edhide");
    $("#card h3").textContent={type:"Change the trap type",tg:"Change the targets",name:"Rename",note:"Edit the note"}[only]||"Edit";$("#tpBk2").onclick=()=>trapMenu(u);if(only==="name")$("#tpN").focus();if(only==="note")$("#tpNo").focus()}$("#tpN").value=u&&u.name||"";$("#tpNo").value=u&&u.note||"";
  const tmp={type:ty,la,lo};
  const drawT=()=>{$("#tpT").innerHTML=tg.map((t,i)=>`<button type="button" class="ft on" data-i="${i}">${esc(TLAB[t.t])}: ${esc(t.label)} ✕</button>`).join("")||`<span class="fine">None yet: the trap ranks the 10 most likely below.</span>`;$("#tpT").querySelectorAll(".ft").forEach(b=>b.onclick=()=>{tg.splice(+b.dataset.i,1);drawT()});
    const fit=trapForTargets(tg);$("#tpFit").textContent=tg.length?(fit.length?`Best traps for these: ${fit.slice(0,3).map(([k])=>TRAPT[k].e+" "+TRAPT[k].n).join(", ")}${fit[0][0]!==ty?". The one you picked works less well for them.":"."}`:"None of the traps here catch these well."):""};
  const drawTy=()=>{tmp.type=ty;$("#tpD").textContent=TRAPT[ty].desc;$("#tpB").innerHTML=trapBestHTML(ty,la,lo);const L=trapRank(tmp,10);
    $("#tpTop").innerHTML=L?L.map(x=>`<button type="button" class="trow2" data-id="${x.id}"><span class="th" style="${thumbCss(x.id)||""}">${thumbCss(x.id)?"":gEm(x.id)}</span><b>${esc(sN(x.id))}</b><small>${esc(sS(x.id))} · ${Math.max(1,Math.round(x.p*100))}% in its best window</small></button>`).join("")||`<p class="fine">Nothing likely for this trap here right now.</p>`:`<p class="fine">Walk within ${S.lastCalc?Math.round(S.lastCalc.C.R*1.5):400} m of this spot to rank what it will catch.</p>`;
    $("#tpTop").querySelectorAll(".trow2").forEach(b=>b.onclick=()=>{const id=+b.dataset.id;if(!tg.some(t=>t.t==="sp"&&+t.v===id)&&tg.length<10){tg.push({t:"sp",v:id,label:sN(id)});drawT()}});drawT()};
  card.querySelectorAll(".tt").forEach(b=>b.onclick=()=>{ty=b.dataset.t;card.querySelectorAll(".tt").forEach(x=>x.classList.toggle("on",x===b));drawTy()});
  $("#tpQ").oninput=()=>{const r=taxSearch($("#tpQ").value,{a:1},12);$("#tpR").innerHTML=r.map((x,i)=>`<button type="button" class="trow2" data-i="${i}">${x.thumb?`<span class="th" style="${thumbCss(x.thumb)}"></span>`:`<span class="tt">${esc(TLAB[x.t])}</span>`}<b>${esc(x.label)}</b><small>${x.t==="sp"?esc(sS(x.v)):x.n?x.n+" species":""}</small></button>`).join("");
    $("#tpR").querySelectorAll(".trow2").forEach(b=>b.onclick=()=>{const x=r[+b.dataset.i];if(tg.length<10&&!tg.some(t=>t.t===x.t&&String(t.v)===String(x.v)))tg.push({t:x.t,v:x.v,label:x.label});$("#tpQ").value="";$("#tpR").innerHTML="";drawT()})};
  drawTy();
  $("#cX").onclick=()=>{closeCard();if(pinM){pinM.remove();pinM=null}};if($("#tpBk"))$("#tpBk").onclick=()=>openLogSheet(la,lo);
  if($("#tpX"))$("#tpX").onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to remove it";return}TRP=TRP.filter(x=>x!==u);saveTRP();closeCard();toast("Trap taken down");recalc(true)};
  $("#tpS").onclick=()=>{const name=$("#tpN").value.trim(),note=$("#tpNo").value.trim();if(u){const was=u.type;if((u.note||"")!==note)u.nt=tnow();Object.assign(u,{type:ty,tg,name,note});if(was!==ty)u.next=nextChk(ty,tnow(),true)}else TRP.push({id:Date.now().toString(36),type:ty,la:+la.toFixed(6),lo:+lo.toFixed(6),t:tnow(),next:nextChk(ty,tnow(),true),tg,name,note,checks:[]});
    saveTRP();if(pinM){pinM.remove();pinM=null}closeCard();toast(u?"Trap updated":S.mode==="traps"?`${TRAPT[ty].n} set`:`${TRAPT[ty].n} set. Open the Traps view to see its reach`);recalc(true)}}
function trapObjs(){return TRP.map(u=>({key:"T"+u.id,trap:u,la:u.la,lo:u.lo,due:u.next&&tnow()>=u.next}))}
function trapEl(o){const u=o.trap,d=TRAPT[u.type]||TRAPT.light;const el=document.createElement("div");el.className="trapm"+(o.due?" due":"");el.innerHTML=`<span class="tte" style="border-color:${d.col}">${d.e}</span>`;el.title=u.name||d.n;el.addEventListener("click",e=>{e.stopPropagation();openTrap(u)});return el}
function openTrap(u){const card=$("#card");const d=TRAPT[u.type];const L=trapRank(u,10);const now=tnow();const due=u.next&&now>=u.next;
  const allR=u.tg.length?trapRank(u)||[]:[];const tgL=u.tg.length&&S.lastCalc?u.tg.map(t=>{const all=allR;const m=all.filter(x=>tgtOK(t,x.id));const p=m.length?1-m.reduce((a,x)=>a*(1-x.p),1):0;return {t,p,n:m.length}}):[];
  const caught=new Map();for(const c of u.checks||[])for(const [id,n] of c.n||[])caught.set(id,(caught.get(id)||0)+n);
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph trph" style="border-color:${d.col}">${d.e}</div><div class="nm"><h3>${esc(u.name||d.n)}</h3><i>${esc(d.n)} · set ${ago(u.t)}</i><div><span class="pill ${due?"red":"blue"}">${due?"⏰ Due for a check":"Next check "+(u.next-now<864e5?hhmm(u.next):new Date(u.next).toLocaleDateString([], {weekday:"short"})+" "+hhmm(u.next))}</span></div></div></div>
   ${u.note?`<p class="fine">📝 ${esc(u.note)}</p>`:""}${trapBestHTML(u.type,u.la,u.lo)}
   ${tgL.length?`<h4 class="zh">Your targets</h4><ul class="why">${tgL.map(x=>`<li><span>🎯</span><span>${esc(TLAB[x.t.t])}: ${esc(x.t.label)} · ${x.n?Math.max(1,Math.round(x.p*100))+"% chance in its best window":"not likely in this trap here"}</span></li>`).join("")}</ul>`:""}
   <h4 class="zh">10 most likely catches</h4><div class="lgres" id="trTop">${L?L.map(x=>`<button type="button" class="trow2" data-id="${x.id}"><span class="th" style="${thumbCss(x.id)||""}">${thumbCss(x.id)?"":gEm(x.id)}</span><b>${esc(sN(x.id))}</b><small>${esc(sS(x.id))} · ${Math.max(1,Math.round(x.p*100))}%</small></button>`).join("")||`<p class="fine">Nothing likely right now.</p>`:`<p class="fine">Get within ${S.lastCalc?Math.round(S.lastCalc.C.R*1.5):400} m to rank the likely catches.</p>`}</div>
   ${caught.size?`<h4 class="zh">Caught here so far (${(u.checks||[]).length} check${(u.checks||[]).length===1?"":"s"})</h4><p class="fine">${[...caught.entries()].sort((a,b)=>b[1]-a[1]).map(([id,n])=>esc(sN(id))+(n>1?" ×"+n:"")).join(", ")}</p>`:""}
   <div class="cact"><button class="btn" id="trC">✅ Log a check</button><button class="btn ghost" id="trI">📅 Reminder</button></div><div class="cact"><button class="btn ghost" id="trE">✎ Edit or take down</button></div>`;
  card.classList.remove("hidden");card.scrollTop=0;$("#cX").onclick=closeCard;$("#trC").onclick=()=>trapCheck(u);$("#trE").onclick=()=>trapMenu(u);$("#trI").onclick=()=>trapICS(u);
  card.querySelectorAll("#trTop .trow2").forEach(b=>b.onclick=()=>openInfo(+b.dataset.id))}
function trapCheck(u){const card=$("#card");const cnt=new Map();const L=(trapRank(u,10)||[]).map(x=>x.id);for(const t of u.tg)if(t.t==="sp"&&!L.includes(+t.v))L.unshift(+t.v);
  const draw=()=>{const ids=[...new Set([...cnt.keys(),...L])];card.innerHTML=`<button class="x cx" id="cX">✕</button><h3 style="margin:0 0 2px">✅ Check: ${esc(u.name||TRAPT[u.type].n)}</h3><p class="fine">Tap + for each one you find. Catches teach the map and this trap type; release them where you found them.</p>
     <div class="trkin"><input id="tcQ" type="search" placeholder="Add something else" autocomplete="off"></div><div class="lgres" id="tcR"></div>
     <div>${ids.map(id=>`<div class="svrow${cnt.get(id)?" on":""}" data-id="${id}"><span class="th" style="${thumbCss(id)||""}">${thumbCss(id)?"":gEm(id)}</span><span class="svn"><b>${esc(sN(id))}</b><small>${esc(sS(id))}</small></span><button type="button" class="svm">−</button><b class="svc">${cnt.get(id)||0}</b><button type="button" class="svp">+</button></div>`).join("")}</div>
     <label class="rrow">Note <input id="tcN" type="text" maxlength="200" placeholder="weather, how many moths overall..."></label>
     <div class="cact"><button class="btn" id="tcS">Save check</button><button class="btn ghost" id="tcB">Back</button></div>`;
    $("#cX").onclick=closeCard;$("#tcB").onclick=()=>openTrap(u);card.querySelectorAll(".svrow").forEach(r=>{const id=+r.dataset.id;r.querySelector(".svp").onclick=()=>{cnt.set(id,(cnt.get(id)||0)+1);draw()};r.querySelector(".svm").onclick=()=>{const v=(cnt.get(id)||0)-1;if(v>0)cnt.set(id,v);else cnt.delete(id);draw()}});
    $("#tcQ").oninput=e=>{const r=e.target.value.trim()?taxSearch(e.target.value,{a:1},12).filter(x=>x.t==="sp").map(x=>+x.v):[];$("#tcR").innerHTML=r.map(id=>`<button type="button" class="trow2" data-id="${id}"><span class="th" style="${thumbCss(id)||""}">${thumbCss(id)?"":gEm(id)}</span><b>${esc(sN(id))}</b><small>${esc(sS(id))}</small></button>`).join("");$("#tcR").querySelectorAll(".trow2").forEach(b=>b.onclick=()=>{cnt.set(+b.dataset.id,(cnt.get(+b.dataset.id)||0)+1);draw()})};
    $("#tcS").onclick=()=>{const t=tnow();const n=[...cnt.entries()];const c={t,n};const no=$("#tcN").value.trim();if(no)c.note=no;(u.checks||(u.checks=[])).push(c);
      const by=S.lastCalc&&S.lastCalc.by;for(const [id,k] of n){const r=by&&by.get(id);LOG.push({id,la:u.la,lo:u.lo,t,st:"trap",p:r?Math.round(r.p*100)/100:null,miss:0,custom:1,trap:u.type,n:k});const f=sFam(id);if(f){(TL[u.type]||(TL[u.type]={}))[f]=((TL[u.type]||{})[f]||0)+1}}
      /* a species you targeted and didn't catch counts as a light "Not here" */
      for(const tq of u.tg)if(tq.t==="sp"&&!cnt.has(+tq.v)&&SP[tq.v])LOG.push({id:+tq.v,la:u.la,lo:u.lo,t:t+1,st:"trap",p:null,miss:1,custom:1,trap:u.type,eff:2});
      LS.set("fm_log",LOG);LS.set("fm_tl",TL);u.next=nextChk(u.type,t,false);saveTRP();closeCard();toast(n.length?`Check saved: ${n.reduce((a,x)=>a+x[1],0)} caught`:"Check saved: nothing this time");habDirty=true;recalc(true)}};draw()}
/* a calendar reminder for the next check (opens in the phone's calendar) */
function trapICS(u){const d=TRAPT[u.type];const t=Math.max(u.next||0,tnow()+5*6e4);const z=x=>new Date(x).toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");const nm=(u.name||d.n).replace(/[,;\\\n]/g," ");
  const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Field Map//Traps//EN","BEGIN:VEVENT","UID:trap-"+u.id+"-"+t+"@fieldmap","DTSTAMP:"+z(Date.now()),"DTSTART:"+z(t),"DTEND:"+z(t+15*6e4),"SUMMARY:Check "+nm,"DESCRIPTION:"+d.n+" set "+new Date(u.t).toLocaleDateString()+". Log what you find in Field Map.","GEO:"+u.la+";"+u.lo,"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Check "+nm,"TRIGGER:PT0M","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
  saveFile("check-"+(u.name||u.type).replace(/[^A-Za-z0-9]+/g,"-").toLowerCase()+".ics",ics,"text/calendar")}
/* the Traps overlay: reach, plumes and the routes bugs take, for each trap */
function lineArrow(a,b,col,t){const ang=Math.atan2((b[0]-a[0])*MLAT,(b[1]-a[1])*mlng(a[0]));const L=6;const p1=offset(b[0],b[1],L,ang+Math.PI-0.45),p2=offset(b[0],b[1],L,ang+Math.PI+0.45);
  return [{type:"Feature",properties:{t:t||"path",col},geometry:{type:"LineString",coordinates:[[a[1],a[0]],[b[1],b[0]]]}},{type:"Feature",properties:{t:"head",col},geometry:{type:"Polygon",coordinates:[[[b[1],b[0]],[p1[1],p1[0]],[p2[1],p2[0]],[b[1],b[0]]]]}}]}
function circF(la,lo,r,col,t){return {type:"Feature",properties:{t,col},geometry:{type:"Polygon",coordinates:[circ(la,lo,r,40)]}}}
function trapGeo(u){const d=TRAPT[u.type];const F2=[];const C=S.lastCalc&&S.lastCalc.C;const w=S.wx&&S.wx.cur;const info=[];
  const pt=(la,lo)=>[la,lo];const toward=(p,q,stop)=>{const dd=dist(p[0],p[1],q[0],q[1]);if(dd<=stop+2)return null;const f=(dd-stop)/dd;return [p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]};
  const wild=["wood","scrub","grass","wet","water"];const patches=()=>{const a=[];for(const h of HABX){if(!wild.includes(h.cl))continue;const cx=(h.b[0]+h.b[2])/2,cy=(h.b[1]+h.b[3])/2;const dd=dist(u.la,u.lo,cy,cx);if(dd<40||dd>450)continue;a.push({la:cy,lo:cx,d:dd,cl:h.cl})}a.sort((x,y)=>x.d-y.d);const out=[];for(const p of a){if(out.some(o=>dist(o.la,o.lo,p.la,p.lo)<120))continue;out.push(p);if(out.length>=3)break}return out};
  if(u.type==="light"){const mo=moonNow();const hB=C?C.hB:.5;const r=Math.round(Math.max(20,Math.min(90,30+50*(1-mo.ill*(mo.up?1:.3))-25*hB)));F2.push(circF(u.la,u.lo,r,d.col,"reach"));info.push(`light reach about ${r} m`);
    for(const p of patches()){const e=toward(pt(p.la,p.lo),pt(u.la,u.lo),r);if(e)F2.push(...lineArrow(pt(p.la,p.lo),e,d.col))}}
  else if(u.type==="sugar"||u.type==="fruit"){const ws=w?w.wind_speed_10m||0:0,wd=w?w.wind_direction_10m:null;F2.push(circF(u.la,u.lo,4,d.col,"area"));
    if(wd!=null&&ws>=1){const L=Math.min(160,25+7*ws);const ang=(90-((wd+180)%360))*D2R;const ring=[[u.lo,u.la]];for(let i=-6;i<=6;i++){const p=offset(u.la,u.lo,L,ang+i/6*22*D2R);ring.push([p[1],p[0]])}ring.push([u.lo,u.la]);
      F2.push({type:"Feature",properties:{t:"plume",col:d.col},geometry:{type:"Polygon",coordinates:[ring]}});for(const k of [-12,0,12]){const a=offset(u.la,u.lo,L*.92,ang+k*D2R);const e=offset(u.la,u.lo,7,ang+k*D2R);F2.push(...lineArrow(a,e,d.col))}info.push(`scent drifts about ${Math.round(L)} m downwind; bugs fly up the plume to it`)}
    else{F2.push(circF(u.la,u.lo,20,d.col,"plume"));info.push("no wind: scent spreads only about 20 m")}}
  else if(u.type==="pitfall"||u.type==="board"){F2.push(circF(u.la,u.lo,u.type==="board"?5:3,d.col,"area"));for(const l of PATHL){let best=null;for(let i=0;i<l.length;i++){const dd=dist(u.la,u.lo,l[i][1],l[i][0]);if(dd<45&&(!best||dd<best.d))best={i,d:dd}}if(best){const s=l.slice(Math.max(0,best.i-3),best.i+4);if(s.length>1)F2.push({type:"Feature",properties:{t:"lane",col:"#8d5524"},geometry:{type:"LineString",coordinates:s}})}}
    let wB=null;for(const p of WATERL){const dd=dist(u.la,u.lo,p[1],p[0]);if(dd<150&&(!wB||dd<wB.d))wB={p,d:dd}}if(wB&&wB.d>8){const e=toward([wB.p[1],wB.p[0]],[u.la,u.lo],6);if(e)F2.push(...lineArrow([wB.p[1],wB.p[0]],e,"#1c7ed6"));info.push(`damp ground toward water ${Math.round(wB.d)} m away`)}info.push("ground bugs follow edges and paths: lanes in brown")}
  else if(u.type==="pan"){F2.push(circF(u.la,u.lo,12,d.col,"reach"));const mon=new Date(tnow()).getMonth();const fl=[];if(C)for(const [id,h] of C.plantNear){if(sK(id)!=="p"||mshare(id,mon)<1)continue;const dd=dist(u.la,u.lo,h.la,h.lo);if(dd>15&&dd<90)fl.push({id,la:h.la,lo:h.lo,d:dd})}
    fl.sort((a,b)=>a.d-b.d);for(const p of fl.slice(0,4)){const e=toward([p.la,p.lo],[u.la,u.lo],12);if(e)F2.push(...lineArrow([p.la,p.lo],e,d.col))}if(fl.length)info.push(`${Math.min(4,fl.length)} blooming plants nearby send bees its way`)}
  else if(u.type==="berlese"){F2.push(circF(u.la,u.lo,5,d.col,"area"));let tb=null;for(const [i,dd] of obsNear(u.la,u.lo,150)){const id=OID[i];if(sK(id)==="p"&&/^(Quercus|Juglans|Platanus|Umbellularia)$/.test(sGen(id))&&(!tb||dd<tb.d))tb={la:OLA[i],lo:OLO[i],d:dd,id}}
    if(tb&&tb.d>6){F2.push(circF(tb.la,tb.lo,6,d.col,"area"));const e=toward([tb.la,tb.lo],[u.la,u.lo],5);if(e)F2.push(...lineArrow([tb.la,tb.lo],e,d.col));info.push(`collect litter under the ${sN(tb.id)} ${Math.round(tb.d)} m away`)}}
  return {F:F2,info}}
function drawTrapZones(){const src=map&&map.getSource("trapz");if(!src)return;const on=S.mode==="traps";const feats=[];if(on)for(const u of TRP){if(S.la!=null&&dist(S.la,S.lo,u.la,u.lo)>3000)continue;try{feats.push(...trapGeo(u).F)}catch(e){}}src.setData({type:"FeatureCollection",features:feats})}
function trapDueBar(){const el=$("#trapBar");if(!el)return;const due=TRP.filter(u=>u.next&&tnow()>=u.next);if(!due.length){el.classList.add("hidden");return}
  el.innerHTML=`🪤 ${due.length===1?esc(due[0].name||TRAPT[due[0].type].n)+" is":due.length+" traps are"} due for a check`;el.classList.remove("hidden");el.onclick=()=>{const u=due[0];if(map)map.easeTo({center:[u.lo,u.la],zoom:Math.max(map.getZoom(),17)});openTrap(u)}}
/* ---------- wiring for listening, surveys, sun and shade, and traps ---------- */
{const EMPTY={type:"FeatureCollection",features:[]};const _pl=place;place=function(C,res){
  if(S.mode==="traps"){S.bub=[];S.plants=[];S.nests=[];S.micro=[];drawUZ();MIGS=[];const ms=map&&map.getSource("mig");if(ms)ms.setData(EMPTY);const ss=map&&map.getSource("seeds");if(ss)ss.setData(EMPTY);S.traps=trapObjs();drawTrapZones();drawMarkers();renderList();huntBar();trapDueBar();return}
  S.traps=S.custom?trapObjs():[];drawTrapZones();_pl(C,res);trapDueBar()}}
{const _dm=drawMarkers;drawMarkers=function(){try{shadeShift()}catch(e){}_dm()}}
{const _ob=openBubble;openBubble=function(b){_ob(b);if(!b||!b.shz)return;const ul=$("#card ul.why");if(!ul)return;const li=document.createElement("li");li.innerHTML="<span></span><span></span>";li.firstChild.textContent=b.shz.want?"🌳":"☀️";
  li.lastChild.textContent=b.shz.want?`Shown in the shade ${b.shz.d} m from its usual spot: it's hiding from the sun now`:`Shown in the sun ${b.shz.d} m from its usual spot: it warms up in sunny patches now`;ul.appendChild(li)}}
{const _oLS2=openLogSheet;openLogSheet=function(la,lo){_oLS2(la,lo);const zb=$("#card .zbtn");if(!zb)return;const b=document.createElement("button");b.type="button";b.className="btn ghost zbtn";b.textContent="🪤 Set a bait or trap here";b.onclick=e=>{e.stopPropagation();trapSheet(la,lo,null)};zb.after(b)}}
function trapHere(la,lo){if(pinM)pinM.remove();const pe=document.createElement("div");pe.className="newpin";pinM=new maplibregl.Marker({element:pe,anchor:"bottom"}).setLngLat([lo,la]).addTo(map);trapSheet(la,lo,null)}
{const _rl2=renderList;renderList=function(){if(S.mode!=="traps"){_rl2();return}const el=$("#nlist");if(!el)return;const L=TRP.slice().sort((a,b)=>(a.next||0)-(b.next||0));
  el.innerHTML=`<p class="fine">Tap the map to set a new trap.</p>`+(L.length?L.map((u,i)=>{const d=TRAPT[u.type];const due=u.next&&tnow()>=u.next;return `<button class="nrow" data-i="${i}"><span class="th trph" style="border-color:${d.col}">${d.e}</span><span class="tx"><b>${esc(u.name||d.n)}</b><span>${due?"⏰ due for a check":"next check "+hhmm(u.next)} · ${(u.checks||[]).length} checks${S.la!=null?" · "+Math.round(dist(S.la,S.lo,u.la,u.lo))+" m":""}</span></span></button>`}).join(""):`<p class="fine">No traps yet.</p>`);
  el.querySelectorAll(".nrow").forEach(r=>r.onclick=()=>{const u=L[+r.dataset.i];closePanel();map.easeTo({center:[u.lo,u.la],zoom:Math.max(map.getZoom(),17)});openTrap(u)})}}
{const _ra=renderAcc;renderAcc=function(){_ra();const el=$("#acc");if(!el)return;const d=document.createElement("div");d.className="svpanel";d.innerHTML=`<button class="btn ghost" type="button" id="svStart" style="width:100%;margin:8px 0 4px">📋 ${SV?"Back to your survey":"Start a point count survey"}</button>${SURV.length?`<p class="fine">${SURV.length} survey${SURV.length>1?"s":""} saved · <button class="ft" type="button" id="svExp" style="display:inline-flex">⬇ Export all (CSV)</button></p>`:""}`;el.appendChild(d);
  $("#svStart").onclick=()=>{closePanel();surveySetup()};if($("#svExp"))$("#svExp").onclick=()=>survCSV(SURV)}}
setInterval(()=>{try{trapDueBar()}catch(e){}},60e3);setTimeout(()=>{try{survTick();trapDueBar()}catch(e){}},800);
/* ---------- editing your own markers one setting at a time: a menu of settings, plus map-view editors for size and position ---------- */
let ED=null;
function edBar(){let b=$("#edBar");if(!b){b=document.createElement("div");b.id="edBar";b.className="edbar hidden";document.body.appendChild(b)}return b}
function edLayers(){if(!map||map.getSource("edr"))return;map.addSource("edr",{type:"geojson",data:{type:"FeatureCollection",features:[]}});
  map.addLayer({id:"edr-fill",type:"fill",source:"edr",paint:{"fill-color":"#1c7ed6","fill-opacity":.18}});map.addLayer({id:"edr-line",type:"line",source:"edr",paint:{"line-color":"#1c7ed6","line-width":2.5}})}
function edRing(la,lo,r){const s=map&&map.getSource("edr");if(s)s.setData({type:"FeatureCollection",features:r?[{type:"Feature",properties:{},geometry:{type:"Polygon",coordinates:[circ(la,lo,r,64)]}}]:[]})}
function closeEd(){if(!ED)return;const e=ED;ED=null;if(e.m)e.m.remove();edRing(0,0,0);edBar().classList.add("hidden");document.body.classList.remove("editing")}
function editMenu(title,sub,rows,onRemove,removeTxt){const card=$("#card");closeEd();
  card.innerHTML=`<button class="x cx" id="cX">✕</button><h3 style="margin:0 0 2px"></h3><p class="fine"></p><div class="edlist">${rows.map((r,i)=>`<button type="button" class="edrow" data-i="${i}"><span class="edi">${r.ic}</span><span class="edt"><small>${esc(r.l)}</small><b></b></span><span class="edgo">›</span></button>`).join("")}</div>${onRemove?`<div class="cact"><button class="btn ghost" id="edDel">🗑 ${esc(removeTxt||"Remove")}</button></div>`:""}`;
  card.querySelector("h3").textContent=title;card.querySelector("p.fine").textContent=sub;
  card.querySelectorAll(".edrow").forEach(b=>{const r=rows[+b.dataset.i];b.querySelector("b").textContent=r.v||"None";b.onclick=e=>{e.stopPropagation();r.go()}});
  card.classList.remove("hidden");card.scrollTop=0;$("#cX").onclick=closeCard;
  if(onRemove)$("#edDel").onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to remove";return}onRemove()}}
function zKind(u){return u.type==="comm"?"Plant community":u.type==="plant"?"Plant or fungus patch":u.type==="nest"?"Nest or gathering spot":(MZT[u.type]||["Spot"])[0]}
function zoneMenu(u){if(!u)return;const plant=u.type==="plant",nest=u.type==="nest";const go=k=>()=>zoneSheet(u.la,u.lo,u,k);
  const rows=[{ic:"🧩",l:"Kind",v:zKind(u),go:go("kind")},{ic:plant?"🌿":nest?"🐜":"🔎",l:plant?"Plant or fungus":nest?"Bug that nests or gathers here":"Main species",v:(u.sp||[]).filter(id=>SP[id]).map(sN).concat((u.gr||[]).map(k=>window.NGN&&NGN.grp&&NGN.grp(k)).filter(Boolean).map(g=>g.name)).join(", ")||"None picked",go:go("sp")},...(u.type==="comm"?[{ic:"🗺️",l:"Habitat it set",v:commName(u),go:()=>commCard(u)}]:[]),
    {ic:"🏷️",l:"Name",v:u.name,go:go("name")},{ic:"📝",l:"Note",v:u.note,go:go("note")}];
  if(!plant)rows.push({ic:"⭕",l:"Size",v:`about ${Math.round(u.r*2)} m across`,go:()=>radiusEdit(u)});
  rows.push({ic:"📍",l:"Position",v:"Drag it on the map",go:()=>posEdit(u,plant?"patch":"zone")});
  editMenu(u.name||zKind(u),"Tap the one thing you want to change.",rows,()=>{if(u._log){const i=LOG.indexOf(u._log);if(i>=0)LOG.splice(i,1);LS.set("fm_log",LOG);habDirty=true}else{UZ=UZ.filter(x=>x!==u);saveUZ()}closeCard();toast("Removed");recalc(true)})}
function trapMenu(u){if(!u)return;const d=TRAPT[u.type]||TRAPT.light;const go=k=>()=>trapSheet(u.la,u.lo,u,k);
  editMenu(u.name||d.n,"Tap the one thing you want to change.",[{ic:d.e,l:"Trap type",v:d.n,go:go("type")},{ic:"🎯",l:"Targets",v:u.tg.map(t=>t.label).join(", ")||"None: it ranks the 10 most likely",go:go("tg")},
    {ic:"🏷️",l:"Name",v:u.name,go:go("name")},{ic:"📝",l:"Note",v:u.note,go:go("note")},{ic:"📍",l:"Position",v:"Drag it on the map",go:()=>posEdit(u,"trap")}],
    ()=>{TRP=TRP.filter(x=>x!==u);saveTRP();closeCard();toast("Trap taken down");recalc(true)},"Take it down")}
/* size: the map with a slider near the bottom; the circle grows and shrinks as you slide, and nothing changes until you lock it in */
function radiusEdit(u){closeCard();closeEd();edLayers();S.follow=false;let r=+u.r||25;const bar=edBar();
  bar.innerHTML=`<div class="edh"><b></b><span id="edV"></span></div><input id="edR" type="range" min="6" max="80" step="1" aria-label="Size"><div class="edlim"><span>Small</span><span>Large</span></div><div class="cact"><button class="btn" id="edOk">🔒 Lock in</button><button class="btn ghost" id="edNo">Cancel</button></div>`;
  bar.querySelector(".edh b").textContent="⭕ Size of "+(u.name||zKind(u));ED={u};document.body.classList.add("editing");bar.classList.remove("hidden");
  const draw=()=>{edRing(u.la,u.lo,r);$("#edV").textContent=`about ${Math.round(r*2)} m across${r!==+u.r?` (was ${Math.round(u.r*2)} m)`:""}`};
  const fit=()=>{const q=Math.max(r*1.35,18);const dla=q/MLAT,dlo=q/mlng(u.la);map.fitBounds([[u.lo-dlo,u.la-dla],[u.lo+dlo,u.la+dla]],{padding:{top:90,bottom:Math.min(260,bar.offsetHeight+40),left:24,right:24},maxZoom:20.5,duration:450})};
  const sl=$("#edR");sl.value=r;sl.oninput=()=>{r=+sl.value;draw()};
  sl.onchange=()=>{const b=map.getBounds();const q=r*1.1;if(!b.contains([u.lo+q/mlng(u.la),u.la])||!b.contains([u.lo,u.la+q/MLAT])||r*2<(b.getNorth()-b.getSouth())*MLAT*.2)fit()};
  $("#edOk").onclick=()=>{u.r=r;saveUZ();closeEd();toast(`Size locked in: about ${Math.round(r*2)} m across`);recalc(true)};
  $("#edNo").onclick=()=>{closeEd();zoneMenu(u)};draw();fit()}
/* position: a pin you drag, with the spot's circle following it, then lock it in */
function posEdit(u,kind){closeCard();closeEd();edLayers();S.follow=false;const o=kind==="patch"?u._log:u;const la0=o.la,lo0=o.lo;let la=la0,lo=lo0;const bar=edBar();
  const el=document.createElement("div");el.className="edpin";el.innerHTML='<div class="newpin"></div>';
  const m=new maplibregl.Marker({element:el,anchor:"bottom",draggable:true}).setLngLat([lo0,la0]).addTo(map);ED={u,m};document.body.classList.add("editing");
  const nm=kind==="trap"?(u.name||(TRAPT[u.type]||TRAPT.light).n):(u.name||zKind(u));
  bar.innerHTML=`<div class="edh"><b></b><span id="edV">Drag the blue pin to the right spot</span></div><div class="cact"><button class="btn" id="edOk">🔒 Lock in</button><button class="btn ghost" id="edNo">Cancel</button></div>`;
  bar.querySelector(".edh b").textContent="📍 Move "+nm;bar.classList.remove("hidden");
  const ring=()=>{if(kind==="zone")edRing(la,lo,+u.r||25)};ring();
  m.on("drag",()=>{const ll=m.getLngLat();la=ll.lat;lo=ll.lng;ring();$("#edV").textContent=`Moved ${Math.round(dist(la0,lo0,la,lo))} m · let go, then lock it in`});
  map.easeTo({center:[lo0,la0],zoom:Math.max(map.getZoom(),18.5),offset:[0,-Math.min(90,bar.offsetHeight/2)]});
  $("#edOk").onclick=()=>{const mv=Math.round(dist(la0,lo0,la,lo));o.la=+la.toFixed(6);o.lo=+lo.toFixed(6);
    if(kind==="patch"){u.la=o.la;u.lo=o.lo;syncTwins(o);LS.set("fm_log",LOG);habDirty=true}else if(kind==="trap")saveTRP();else saveUZ();
    /* a tracked marker keeps pointing at it */if(TRK&&dist(TRK.la,TRK.lo,la0,lo0)<3){TRK.la=o.la;TRK.lo=o.lo;LS.set("fm_trk",TRK);if(trkM)trkM.setLngLat([o.lo,o.la]);trkLast="";trackPaint(true)}
    const far=S.lastCalc&&S.la!=null&&dist(S.la,S.lo,o.la,o.lo)>S.lastCalc.C.R;closeEd();toast(mv?`Moved ${mv} m`+(far?`. It’s outside your ${Math.round(S.lastCalc.C.R)} m radius now, so its bubbles show when you get closer`:""):"Position kept");recalc(true)};
  $("#edNo").onclick=()=>{closeEd();if(kind==="trap")trapMenu(u);else zoneMenu(u)}}

/* ---------- plant communities (Dec 9): pick 3+ plants an area is mostly made of, and the map works out the habitat or the edge between two ---------- */
let ZPRE=null;
const COMMX=new Set(["water","channel"]);
function rawHab(la,lo){const b=baseAt(la,lo);return ECO.refine(b,la,lo,waterDist(la,lo),drainDist(la,lo)).k}
/* each plant's lean toward each habitat: its learned habitat share from every record in the region, blended with the field-guide fit (indicator plants count most) */
function plantLean(id){const cat=SP[id][5];const T=FIT.p[cat]||FIT.p.O;const out={};let m=0;const ks=Object.keys(ECO.HABS).filter(k=>!COMMX.has(k));
  for(const h of ks){const f=fitVal(id,"p",cat,T,h);const L=learned(id,h);const v=L?Math.exp(.6*Math.log(L.f)+.4*Math.log(f)):f;out[h]=Math.max(.05,v);m+=out[h]}
  // introduced weeds lean toward disturbed, non-native ground; natives a little toward wild ground
  const intro=isIntro(id);for(const h of ks){const nat=ECO.HABS[h][3];out[h]*=intro?(nat?.7:1.3):(nat?1.1:.9)}m=0;for(const h of ks)m+=out[h];
  m/=ks.length;for(const h of ks)out[h]/=m;return out}
function commHab(ids){ids=(ids||[]).filter(id=>SP[id]&&sK(id)==="p");if(ids.length<3)return {k:null,n:ids.length};
  const sc={},best={};for(const id of ids){const L=plantLean(id);let bk=null;for(const h in L){sc[h]=(sc[h]||0)+Math.log(L[h]);if(!bk||L[h]>L[bk])bk=h}best[id]=bk}
  const ks=Object.keys(sc);const mx=Math.max(...ks.map(h=>sc[h]));let tot=0;const pr={};for(const h of ks){pr[h]=Math.exp((sc[h]-mx)*.8);tot+=pr[h]}for(const h of ks)pr[h]/=tot;
  const top=ks.sort((a,b)=>pr[b]-pr[a]);
  // an edge (ecotone): the plants split into two groups, each pointing at its own habitat (a third or more of the plants on the smaller side),
  // and each group fits the other habitat poorly. Near-twins such as black sage in chaparral don't count, because black sage also fits chaparral well.
  const Ls={};for(const id of ids)Ls[id]=plantLean(id);const votes={};for(const id of ids)votes[best[id]]=(votes[best[id]]||0)+1;
  const vt=Object.keys(votes).sort((a,b)=>votes[b]-votes[a]||pr[b]-pr[a]);const top3=top.slice(0,3).map(h=>[h,pr[h]]);
  if(vt.length>1&&votes[vt[1]]>=Math.max(1,ids.length/3)){const A=vt[0],B=vt[1];const cross=(side,other)=>{const L=ids.filter(id=>best[id]===side);return L.reduce((s,id)=>s+Ls[id][other]/Ls[id][side],0)/L.length};
    const x=Math.max(cross(A,B),cross(B,A));if(x<.6)return {k:A,k2:B,fit:x<.3?"strong":"good",conf:Math.round(Math.min(.95,(.6-x)/.6*.4+.55)*100)/100,top:top3,best,n:ids.length}}
  // otherwise the best overall fit among the habitats at least one plant points at
  const k=top.find(h=>votes[h])||top[0];const nx=top.find(h=>h!==k);const rr=pr[k]/pr[nx];return {k,k2:null,fit:rr>=2?"strong":rr>=1.3?"good":"loose",conf:Math.round(pr[k]*100)/100,top:top3,best,n:ids.length}}
function commName(u){if(!u||!u.k)return "Not set yet";return u.k2?`${HAB[u.k][0]} / ${HAB[u.k2][0]} edge`:HAB[u.k][0]}
/* which way the edge runs: the split line that best matches the ground the map already sees */
function commAngle(u){if(!u.k2)return 0;let bA=0,bS=-1;for(let a=0;a<8;a++){const ang=a*Math.PI/8;let s=0;for(let i=0;i<12;i++){const b=i/12*2*Math.PI;const q=[u.la+u.r*.6*Math.cos(b)/MLAT,u.lo+u.r*.6*Math.sin(b)/mlng(u.la)];let h;try{h=rawHab(q[0],q[1])}catch(e){h=null}
    const side=Math.sin(b-ang)<0?u.k2:u.k;const al=x=>ALIAS[x]||x;if(h===side)s+=2;else if(h&&al(h)===al(side))s+=1}if(s>bS){bS=s;bA=ang}}return bA}
function commPrev(el,sp){if(!el)return;if(!sp){el.innerHTML="";return}const n=sp.filter(id=>SP[id]).length;
  if(n<3){el.innerHTML=`<p class="fine">🗺️ Add ${3-n} more plant${3-n>1?"s":""} and the map will work out the habitat.</p>`;return}
  const c=commHab(sp);const dot=k=>`<span class="d" style="background:${HAB[k][1]}"></span>`;
  el.innerHTML=`<div class="zhr">${dot(c.k)}${c.k2?dot(c.k2):""}<b>${esc(commName(c))}</b> <small>${c.fit} match</small></div>
   <p class="fine">${c.k2?"These plants split between two habitats, so it counts as an edge (ecotone): both habitats count for odds inside the circle.":`Next closest: ${esc(HAB[(c.top.find(t=>t[0]!==c.k)||c.top[1])[0]][0])}.`} It replaces the map's habitat inside the circle, the same way a habitat check does.</p>`}
function linkedBugs(ids,n){const S0=new Set(ids.map(Number));const odds=new Map();if(S.lastCalc)for(const r of S.lastCalc.res)odds.set(r.id,r.p);const out=[];
  for(const id in SP){if(sK(+id)!=="a")continue;const h=SP[id][9]||[];const hit=h.find(x=>S0.has(+x[0]));if(hit)out.push({id:+id,p:odds.get(+id)||0,on:+hit[0],rel:hit[1]})}
  out.sort((a,b)=>b.p-a.p);return out.slice(0,n||8)}
const RELW={host:"larval host",feed:"feeds on it",eats:"eats it",gall:"makes galls on it",nectar:"nectar",seed:"eats the seeds",hunt:"hunts on it",hunts:"hunts on it",near:"lives nearby",decay:"in the dead wood",bark:"under the bark",wood:"in the wood",litter:"in the leaf litter",myco:"with its fungi",parasite:"parasite",spreads:"spreads it",breeds:"breeds on it"};
function seedLine(id){if(sK(id)!=="p")return "";if(isIntro(id))return "Introduced, so it isn't part of the native seed flow";const i=seedInfo(id);if(!i)return "";const M=SEEDM[i.m]||["🌱",i.m];const mo=seedMonTxt(id);return `${M[0]} Seeds spread by ${M[1].toLowerCase()}${mo?`, ripe ${mo}`:""}`}
function commCard(u){const card=$("#card");const ids=(u.sp||[]).filter(id=>SP[id]);const c=commHab(ids);const bugs=linkedBugs(ids,8);
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph"><img src="${window.FM3D.icon("shrub")}" alt=""></div><div class="nm"><h3></h3><i>${esc(commName(u))}${u.fit?` · ${u.fit} match`:""}</i><div><span class="pill" style="background:#2f6f9f;color:#fff">Your plant community</span></div></div></div>
   <p class="tip">${u.k2?`An edge between ${esc(HAB[u.k][0].toLowerCase())} and ${esc(HAB[u.k2][0].toLowerCase())}. Both count for odds`:`Counts as ${esc(HAB[u.k][0].toLowerCase())} for odds`} within about ${Math.round(u.r)} m, and every plant here counts as your own find, so the bugs that use them and their seeds show up too.</p>
   <h4 style="margin:12px 0 4px">Plants here</h4><ul class="plist">${ids.map(id=>`<li data-id="${id}"><span class="th" style="${thumbCss(id)||""}"></span><b>${esc(sN(id))}</b>${isIntro(id)?" <span class='pill intro'>Intro</span>":""}<small>${c.best&&c.best[id]?"leans "+esc(HAB[c.best[id]][0].toLowerCase()):""}${seedLine(id)?" · "+esc(seedLine(id)):""}</small></li>`).join("")}</ul>
   ${bugs.length?`<h4 style="margin:12px 0 4px">Bugs that use these plants</h4><ul class="plist">${bugs.map(r=>`<li data-id="${r.id}"><span class="th" style="${thumbCss(r.id)||""}"></span><b>${esc(sN(r.id))}</b><small>${esc(RELW[r.rel]||"uses")} · ${esc(sN(r.on))}${r.p?" · "+oddsTxt(r.p).toLowerCase():""}</small></li>`).join("")}</ul>`:""}
   ${u.note?`<p class="fine">📝 <span id="cmNt"></span></p>`:""}
   <div class="cact"><button class="btn" id="cmE">✎ Edit</button><button class="btn ghost" id="cmL">Log a find here</button></div>`;
  card.querySelector(".nm h3").textContent=u.name||"Plant community";if(u.note)$("#cmNt").textContent=u.note;
  card.classList.remove("hidden");card.scrollTop=0;$("#cX").onclick=closeCard;$("#cmE").onclick=()=>zoneMenu(u);$("#cmL").onclick=()=>openLogSheet(u.la,u.lo)}
function commFeats(){const F0=[];COMMS.forEach((u,i)=>{if(!u.k)return;const col=k=>(HAB[k]||["","#5c7f3a"])[1];
  if(!u.k2){F0.push({type:"Feature",properties:{i,col:col(u.k)},geometry:{type:"Polygon",coordinates:[circ(u.la,u.lo,u.r,40)]}});return}
  const half=(a0,k)=>{const ring=[[u.lo,u.la]];for(let j=0;j<=20;j++){const b=a0+j/20*Math.PI;ring.push([u.lo+u.r*Math.sin(b)/mlng(u.la),u.la+u.r*Math.cos(b)/MLAT])}ring.push([u.lo,u.la]);F0.push({type:"Feature",properties:{i,col:col(k)},geometry:{type:"Polygon",coordinates:[ring]}})};
  const a=u.ang||0;half(a,u.k);half(a+Math.PI,u.k2)});return F0}
function commLayers(){if(!map||map.getSource("comm"))return;map.addSource("comm",{type:"geojson",data:{type:"FeatureCollection",features:[]}});const bf=map.getLayer("uz-fill")?"uz-fill":undefined;
  map.addLayer({id:"comm-fill",type:"fill",source:"comm",paint:{"fill-color":["get","col"],"fill-opacity":.32}},bf);
  map.addLayer({id:"comm-line",type:"line",source:"comm",paint:{"line-color":"#2f6f9f","line-width":2,"line-dasharray":[1.5,1],"line-opacity":.85}},bf);
  map.on("click","comm-fill",e=>{const f=e.features&&e.features[0];if(!f||e.originalEvent.__fm||S.mode==="traps")return;e.originalEvent.__fm=1;const u=COMMS[f.properties.i];if(u)commCard(u)});drawComm()}
function drawComm(){const s=map&&map.getSource("comm");if(!s)return;for(const u of COMMS)if(u.k2&&u.ang==null){u.ang=commAngle(u);LS.set("fm_zones",UZ)}s.setData({type:"FeatureCollection",features:S.mode==="traps"?[]:commFeats()})}
/* after logging a patch or population: what it now feeds */
function patchInfo(e){if(!e||!SP[e.id])return;const card=$("#card");if(!card.classList.contains("hidden"))return;const bugs=linkedBugs([e.id],6);const sl=seedLine(e.id);const here=(()=>{try{return habAt(e.la,e.lo)}catch(x){return null}})();
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph" style="${thumbCss(e.id)||""}"></div><div class="nm"><h3>Population marked</h3><i>${esc(sN(e.id))}, with a 3D marker on the map</i></div></div>
   <ul class="why">${bugs.length?`<li><span>🐛</span><span>${bugs.length>=6?"6 or more":bugs.length} bug${bugs.length>1?"s":""} use it (food, nectar, galls or shelter), so their odds go up around it</span></li>`:`<li><span>🐛</span><span>No bugs in the app are tied to this ${sK(e.id)==="f"?"fungus":"plant"} yet</span></li>`}
   ${sl?`<li><span>🌱</span><span>${esc(sl)}${isIntro(e.id)?"":". It now feeds the seed flow in season"}</span></li>`:""}
   ${here&&HAB[here]?`<li><span>🗺️</span><span>Habitat here: ${esc(HAB[here][0])}</span></li>`:""}</ul>
   ${bugs.length?`<ul class="plist">${bugs.map(r=>`<li data-id="${r.id}"><span class="th" style="${thumbCss(r.id)||""}"></span><b>${esc(sN(r.id))}</b><small>${esc(RELW[r.rel]||"uses it")}${r.p?" · "+oddsTxt(r.p).toLowerCase():""}</small></li>`).join("")}</ul>`:""}
   <div class="cact">${sK(e.id)==="p"?`<button class="btn" id="piC">🗺️ Add 2 more plants to set the habitat</button>`:""}<button class="btn ghost" id="piX">Done</button></div>`;
  card.classList.remove("hidden");card.scrollTop=0;$("#cX").onclick=closeCard;$("#piX").onclick=closeCard;if($("#piC"))$("#piC").onclick=()=>{ZPRE={type:"comm",sp:[e.id]};zoneSheet(e.la,e.lo,null)}}

/* entering or leaving one of your named plant communities: a small bar under the top of the map (Dec 9) */
const ZIN=new Set();let zbT=0;
function zoneBar(txt,col){let el=document.getElementById("zoneBar");if(!el){el=document.createElement("div");el.id="zoneBar";el.className="zonebar hidden";el.innerHTML=`<span class="zd"></span><span class="zt2"></span><button type="button" aria-label="Close">✕</button>`;document.body.appendChild(el);el.querySelector("button").onclick=()=>el.classList.add("hidden")}
  el.querySelector(".zt2").textContent=txt;el.querySelector(".zd").style.background=col||"#5c7f3a";el.classList.remove("hidden");clearTimeout(zbT);zbT=setTimeout(()=>el.classList.add("hidden"),7000)}
function zoneCheck(){if(S.la==null)return;const msgs=[];for(const u of COMMS){if(!u.name||!u.k)continue;const d=dist(S.la,S.lo,u.la,u.lo);const key=u.id||u.la+","+u.lo;const was=ZIN.has(key);
    // a few meters of slack so GPS jitter at the edge doesn't flip it back and forth
    if(!was&&d<=u.r){ZIN.add(key);msgs.push([`Entering ${u.name} · ${commName(u)}`,HAB[u.k][1]])}else if(was&&d>u.r+8){ZIN.delete(key);msgs.push([`Leaving ${u.name}`,"#7a857c"])}}
  for(const k of [...ZIN])if(!COMMS.some(u=>(u.id||u.la+","+u.lo)===k&&u.name))ZIN.delete(k);
  if(msgs.length){const m=msgs[msgs.length-1];zoneBar(msgs.length>1?msgs.map(x=>x[0]).join(" · "):m[0],m[1]);try{if(navigator.vibrate)navigator.vibrate(40)}catch(e){}}}
{const _sp=setPos;setPos=function(){const r=_sp.apply(this,arguments);try{zoneCheck()}catch(e){}return r}}
{const _su=saveUZ;saveUZ=function(){_su();try{zoneCheck()}catch(e){}}}

window.__FMT={mpApply,mapPause,mapResume,get paused(){return GPSW.off},calcAge:()=>tnow()-calcT,modeBusy:()=>!!(window.__fmBusy()||SV||LSN||!$("#card").classList.contains("hidden")),get liveOn(){return !!LV},zoneCheck:()=>zoneCheck(),commHab:ids=>commHab(ids),get COMMS(){return COMMS},patchInfo:e=>patchInfo(e),fixAt:(a,b)=>fixAt(a,b),saveUZ:()=>saveUZ(),commCard:u=>commCard(u),get trkM(){return trkM},PANCH:()=>PANCH,camAdj:(g,st,ids)=>camAdj(g,st,ids),camLearn:(a,b)=>camLearn(a,b),get CFX(){return CFX},confirmLog:(...x)=>confirmLog(...x),openMine:b=>openMine(b),get LOG(){return LOG},camResult:(P,a,b)=>camResult(P,a,b),planWalk,get RT(){return RT},addStop,routeTick,refreshRecords:m=>refreshRecords(m),calCurve:()=>calCurve(),calP:p=>calP(p),missW:e=>missW(e),phenShift:()=>phenShift(),zlCarry:(z,id,r,f)=>zlCarry(z,id,r,f),habAtF:(a,b)=>habAt(a,b),setMode:m=>window.__fmSetMode(m),openLogSheet:(a,b)=>openLogSheet(a,b),get UZ(){return UZ},ZL,get tnowF(){return tnow},trackSet,recalc:(...a)=>recalc(...a),openBubble:(b)=>openBubble(b),headTo,smoothFix,get TRK(){return TRK},camConfirm,get LOGX(){return LOG},openMicro,openSeedZone,testAlert(){const b=S.bub.find(x=>x.id&&!x.mine);if(b){alertQ.push({b,n:5});if(!alertOn)nextAlert()}return !!b},S,openWeek,MIGS:()=>MIGS,openNest,openMig,sK,SP,OID,OLA,OLO,score:id=>S.lastCalc&&S.lastCalc.by.get(+id),setPos,startDemo,openPlant,get map(){return map},habAt,buildHab,LOG,HABX:()=>HABX};

/* the shade layer: every shadow painted once onto one picture, so overlaps don't stack into dark blotches; how dark it is follows how much shade counts right now */
function shadeShow(){return S.f.shade!==0&&(SHD.polys.length>0||TSH.n>0)&&SHD.sun&&SHD.sun.alt>=2*D2R}
function shadePaint(){if(!map||!map.getSource("shade"))return;const show=shadeShow();const L=map.getLayer("shadeimg");
  if(!show){if(L)map.setLayoutProperty("shadeimg","visibility","none");legendShade();return}
  let b=[180,90,-180,-90];for(const P of SHD.polys){if(P.b[0]<b[0])b[0]=P.b[0];if(P.b[1]<b[1])b[1]=P.b[1];if(P.b[2]>b[2])b[2]=P.b[2];if(P.b[3]>b[3])b[3]=P.b[3]}
  const TE=TSH.on&&TSH.n&&TSH.ext?TSH.ext:null;const tdla=TSG/MLAT,tdlo=TSG/mlng(34.2);if(TE){b[0]=Math.min(b[0],(TE[2]-.5)*tdlo);b[2]=Math.max(b[2],(TE[3]+.5)*tdlo);b[1]=Math.min(b[1],(TE[0]-.5)*tdla);b[3]=Math.max(b[3],(TE[1]+.5)*tdla)}
  const mla=(b[1]+b[3])/2;const wm=(b[2]-b[0])*mlng(mla),hm=(b[3]-b[1])*MLAT;const sc=Math.min(1.4,2048/Math.max(wm,hm,1));const W=Math.max(2,Math.ceil(wm*sc)),Hh=Math.max(2,Math.ceil(hm*sc));
  const cv=document.createElement("canvas");cv.width=W;cv.height=Hh;const g=cv.getContext("2d");g.fillStyle="#26389a";g.beginPath();
  for(const P of SHD.polys){P.o.forEach((q,i)=>{const x=(q[0]-b[0])/(b[2]-b[0])*W,y=(b[3]-q[1])/(b[3]-b[1])*Hh;if(i)g.lineTo(x,y);else g.moveTo(x,y)});g.closePath()}g.fill("nonzero");
  /* hill shadows, row by row */
  /* one pixel per 16 m cell, then scaled up smoothly so the edges follow the ground instead of stair steps */
  if(TE){const nw=TE[3]-TE[2]+1,nh=TE[1]-TE[0]+1;const tc=document.createElement("canvas");tc.width=nw;tc.height=nh;const tg=tc.getContext("2d");const im=tg.createImageData(nw,nh);
    for(let i=TE[0];i<=TE[1];i++)for(let j=TE[2];j<=TE[3];j++)if(tShade(i*tdla,j*tdlo)){const q=((TE[1]-i)*nw+(j-TE[2]))*4;im.data[q]=0x26;im.data[q+1]=0x38;im.data[q+2]=0x9a;im.data[q+3]=255}tg.putImageData(im,0,0);
    const sx=W/(b[2]-b[0]),sy=Hh/(b[3]-b[1]);g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(tc,((TE[2]-.5)*tdlo-b[0])*sx,(b[3]-(TE[1]+.5)*tdla)*sy,nw*tdlo*sx,nh*tdla*sy)}
  const url=cv.toDataURL("image/png");const co=[[b[0],b[3]],[b[2],b[3]],[b[2],b[1]],[b[0],b[1]]];const op=+(.2+.25*Math.min(1,SHD.k||0)).toFixed(2);
  const src=map.getSource("shadeimg");/* one image update at a time: a new one while the last is still loading makes MapLibre abort it */if(src&&src.updateImage){clearTimeout(SHD.upT);const go=()=>{SHD.upAt=Date.now();try{src.updateImage({url,coordinates:co})}catch(e){}};if(Date.now()-(SHD.upAt||0)<400)SHD.upT=setTimeout(go,400);else go()}else{map.addSource("shadeimg",{type:"image",url,coordinates:co})}
  if(!map.getLayer("shadeimg"))map.addLayer({id:"shadeimg",type:"raster",source:"shadeimg",paint:{"raster-opacity":op,"raster-fade-duration":0,"raster-resampling":"linear"}},map.getLayer("bld")?"bld":undefined);
  else{map.setPaintProperty("shadeimg","raster-opacity",op);map.setLayoutProperty("shadeimg","visibility","visible")}legendShade()}
function shadeTxt(){const s=SHD.sun;if(!s||s.alt<2*D2R)return "The sun is down, so shade doesn’t count right now.";const k=SHD.k||0;
  return `Sun ${Math.round(s.alt/D2R)}° up in the ${cmp((s.az/D2R+360)%360)}. ${k>=.55?"Strong contrast: sun lovers rank a little higher in the light, shade lovers in the shadows (at most about 12%).":k>=.2?"Mild contrast, so it only nudges the odds slightly.":"Little contrast right now (low sun or clouds), so it barely counts."}`}
function shadeToggle(on){S.f.shade=on?1:0;saveF();const c=$("#fShade");if(c)c.checked=on;shadePaint();toast(on?"Shade map on. "+shadeTxt():"Shade map hidden. Shade still counts toward the odds")}
function legendShade(f){const l=$("#legend");if(!l||(!f&&l.classList.contains("hidden")))return;let d=l.querySelector(".lshade");if(!d){d=document.createElement("div");d.className="lshade";l.appendChild(d)}
  d.innerHTML=`<h4>Sun and shade</h4><div class="bl"><span class="shsw"></span><span></span></div><p class="fine"></p>`;d.querySelector(".bl span:last-child").textContent=S.f.shade!==0?"Shadow right now (buildings, big trees and hills). Unshaded ground is in sun.":"Shade map hidden (tap 🌗 in the mode menu to show it).";d.querySelector("p").textContent=shadeTxt()+" It counts whether the map shows it or not."}
{const _lg=legend;legend=function(){_lg();legendShade(1);legendTerr(1)}}
{const c=$("#fShade");if(c){c.checked=S.f.shade!==0;c.onchange=e=>shadeToggle(e.target.checked)}}
/* ---------- terrain core: elevation, slope, aspect and landform from USGS 3DEP elevation (AWS Terrain Tiles, zoom 13, about 16 m a pixel).
   The same code builds the species profiles (build_terr.js) and reads the ground on the phone, so both sides measure terrain the same way. ---------- */
const TZ=13,TN=1<<TZ,TT=new Map();
const TEB=[205,225,260,320,400];/* elevation bands in m (about 670, 740, 850, 1,050 and 1,310 ft): the valley floor, its edges, the foothills and the canyons above */
const TSB=[3,10,20];/* slope bands in degrees: flat, gentle, moderate, steep */
const TAN=["flat","north","east","south","west"];const TTN=["hollow","mid","rise"];
function tPix(la,lo){const r=la*Math.PI/180;return [(lo+180)/360*TN*256,(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*TN*256]}
function tVal(ix,iy){const a=TT.get((ix>>8)+"_"+(iy>>8));if(!a||!a.length)return NaN;return a[(iy&255)*256+(ix&255)]}
/* bilinear between pixel centers; NaN where no tile is loaded */
function elevAt(la,lo){const [x,y]=tPix(la,lo);const fx=x-.5,fy=y-.5;const ix=Math.floor(fx),iy=Math.floor(fy);const dx=fx-ix,dy=fy-iy;
  const a=tVal(ix,iy),b=tVal(ix+1,iy),c=tVal(ix,iy+1),d=tVal(ix+1,iy+1);return (a*(1-dx)+b*dx)*(1-dy)+(c*(1-dx)+d*dx)*dy}
/* slope (degrees), the way the slope faces (compass degrees, downhill), and landform: height above the ground 150 m around (negative = a hollow, wash or canyon floor) */
function terrAt(la,lo){const e=elevAt(la,lo);if(!(e===e))return null;const h=24;const kx=mlng(la);
  const eE=elevAt(la,lo+h/kx),eW=elevAt(la,lo-h/kx),eN=elevAt(la+h/MLAT,lo),eS=elevAt(la-h/MLAT,lo);if(!(eE===eE&&eW===eW&&eN===eN&&eS===eS))return null;
  const gx=(eE-eW)/(2*h),gy=(eN-eS)/(2*h);const sl=Math.atan(Math.hypot(gx,gy))*180/Math.PI;const asp=(Math.atan2(-gx,-gy)*180/Math.PI+360)%360;
  let s=0,n=0;for(let i=0;i<12;i++){const an=i/12*2*Math.PI;const v=elevAt(la+150*Math.sin(an)/MLAT,lo+150*Math.cos(an)/kx);if(v===v){s+=v;n++}}const tpi=n>=8?e-s/n:0;
  return {e,sl,asp,tpi}}
function tBins(t){let eb=0;while(eb<TEB.length&&t.e>=TEB[eb])eb++;let sb=0;while(sb<TSB.length&&t.sl>=TSB[sb])sb++;
  const ab=t.sl<5?0:1+Math.floor(((t.asp+45)%360)/90);const tb=t.tpi<-4?0:t.tpi>4?2:1;return [eb,sb,ab,tb]}
const TDIMS=[TEB.length+1,TSB.length+1,5,3];
/* ---------- terrain on the phone: loads the elevation tiles around you (cached for offline), reads elevation, slope, aspect and landform,
   and turns them into gentle conditions: each species' terrain profile from its own records, sun-facing or shaded slopes, cold-air pooling,
   and hill shadows. All of it counts whether the Terrain map style is shown or not. ---------- */
const FMT=window.FMT||null;const TLIST=new Set(((FMT&&FMT.tiles)||[]).map(a=>a[0]+"_"+a[1]));const TPEND=new Map();let terrGen=0;
const demBase=()=>location.href.replace(/[?#].*$/,"").replace(/[^/]*$/,"")+"dem/";
function tKeysAround(la,lo,m){const [x0,y0]=tPix(la+m/MLAT,lo-m/mlng(la)),[x1,y1]=tPix(la-m/MLAT,lo+m/mlng(la));const out=[];
  for(let x=Math.floor(x0/256);x<=Math.floor(x1/256);x++)for(let y=Math.floor(y0/256);y<=Math.floor(y1/256);y++)out.push(x+"_"+y);return out}
async function tFetch(k){const [x,y]=k.split("_");const r=await fetch(demBase()+`13/${x}/${y}.png`);if(!r.ok)throw new Error("dem "+r.status);const bl=await r.blob();
  let src=null;try{src=await createImageBitmap(bl,{colorSpaceConversion:"none",premultiplyAlpha:"none"})}catch(e){src=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=URL.createObjectURL(bl)})}
  const cv=document.createElement("canvas");cv.width=cv.height=256;const g=cv.getContext("2d",{willReadFrequently:true});g.drawImage(src,0,0);const d=g.getImageData(0,0,256,256).data;
  const a=new Float32Array(65536);for(let i=0;i<65536;i++)a[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;if(src.close)src.close();return a}
/* starts loading the tiles within m meters; returns a promise only when something new is loading */
function tEnsure(la,lo,m){const ps=[];for(const k of tKeysAround(la,lo,m)){if(TT.has(k)||!TLIST.has(k))continue;
    if(!TPEND.has(k))TPEND.set(k,tFetch(k).then(a=>{TT.set(k,a)},()=>{TT.set(k,new Float32Array(0))}).finally(()=>TPEND.delete(k)));ps.push(TPEND.get(k))}
  return ps.length?Promise.all(ps):null}
let terrRe=null;function terrLoad(la,lo,R){const p=tEnsure(la,lo,Math.max(R,400)+2800);if(!p||terrRe)return;terrRe=p.then(()=>{terrRe=null;terrGen++;TPT.clear();TSH.m.clear();SHD.key="";if(TVIS.on)terrPaint();recalc(true)})}
/* ground around you: the same sample points as the habitat mix (center counts 3x, rings out to your radius) */
const TPT=new Map();
function tPtAt(la,lo){const k=Math.round(la*7000)+"_"+Math.round(lo*7000);let v=TPT.get(k);if(v===undefined){const t=terrAt(la,lo);v=t?{t,b:tBins(t)}:null;if(TPT.size>20000)TPT.clear();TPT.set(k,v)}return v}
function terrMix(la,lo,R){const M=TDIMS.map(n=>new Array(n).fill(0));let tw=0,miss=0;const add=(a,b,w)=>{const p=tPtAt(a,b);if(!p){miss+=w;return}p.b.forEach((v,d)=>{M[d][v]+=w});tw+=w};
  add(la,lo,3);for(const [fr,n] of [[.2,6],[.45,10],[.7,14],[1,18]])for(let i=0;i<n;i++){const p=offset(la,lo,R*fr,i/n*2*Math.PI+fr);add(p[0],p[1],1/(1+fr*2))}
  if(!tw||tw<miss)return null;for(const m of M)for(let i=0;i<m.length;i++)m[i]/=tw;const c=tPtAt(la,lo);return {M,c:c?c.t:null}}
/* a species' terrain fit: how much more (or less) often it's logged on ground like this than other species of its kind, shrunk toward 1 for species with few records */
const TA=8,TW=[.45,.35,.35,.35];
function tProf(id){const a=FMT&&FMT.sp[id];if(!a)return null;const k=sK(id);const g=FMT.bg[k];if(!g)return null;const s=[];let o=0;for(const n of TDIMS){s.push(a.slice(o,o+n));o+=n}return {s,g}}
function terrFac(id,M,parts){const P=tProf(id);if(!P||!M)return 1;let L=0;for(let d=0;d<4;d++){const s=P.s[d],g=P.g[d];const n=s.reduce((x,y)=>x+y,0);if(n<5)return 1;const G=g.reduce((x,y)=>x+y,0);let f=0;
    for(let b=0;b<TDIMS[d];b++){if(!M[d][b])continue;const p=(g[b]+1)/(G+TDIMS[d]);f+=M[d][b]*((s[b]+TA*p)/(n+TA))/p}const l=TW[d]*Math.log(f);L+=l;if(parts)parts.push([d,l])}
  return Math.max(.7,Math.min(1.45,Math.exp(L)))}
function terrPtFac(id,la,lo){const p=tPtAt(la,lo);if(!p)return 1;return terrFac(id,TDIMS.map((n,d)=>{const v=new Array(n).fill(0);v[p.b[d]]=1;return v}))}
const ft=m=>Math.round(m*3.2808);const ftT=m=>ft(m).toLocaleString()+" ft";
function tBandTxt(d,b){if(d===0){const E=TEB;return b===0?`ground below ${ftT(E[0])}`:b===E.length?`ground above ${ftT(E[E.length-1])}`:`ground at ${ftT(E[b-1])}–${ftT(E[b])}`}
  if(d===1)return ["flat ground","gentle slopes","moderate slopes","steep slopes"][b];if(d===2)return b?TAN[b]+"-facing slopes":"level ground";return ["low ground (washes, hollows and canyon floors)","mid-slope or level ground","ridges and rises"][b]}
function terrWhy(id,C,f,parts){if(!C.T||Math.abs(f-1)<.15||!parts.length)return;const top=parts.slice().sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0];const d=top[0];const M=C.T.M[d];let b=0;for(let i=1;i<M.length;i++)if(M[i]>M[b])b=i;
  return ["⛰️",f>1?`Often logged on ${tBandTxt(d,b)} like here`:`Seldom logged on ${tBandTxt(d,b)} like here`]}
/* the slope you stand on vs the sun: share of direct sun compared with flat ground */
function slopeSun(t,sun){if(!t||!sun||sun.alt<=0)return 1;const sl=t.sl*D2R,as=t.asp*D2R;const ci=Math.sin(sun.alt)*Math.cos(sl)+Math.cos(sun.alt)*Math.sin(sl)*Math.cos(sun.az-as);return Math.max(0,Math.min(2.5,ci/Math.sin(sun.alt)))}
/* microclimate: sun-facing slopes warm up early on cool days and bake in the heat; slopes facing away stay cool; cold air pools in low spots on clear, still nights. Small, about ±8% at most. */
function terrMicroF(id,C,why){const t=C.T&&C.T.c;if(!t||sK(id)!=="a")return 1;const w=S.wx&&S.wx.cur;if(!w)return 1;const T=w.temperature_2m,cc=w.cloud_cover!=null?w.cloud_cover:30;const s=SP[id];const nightOnly=(s[7]&12)&&!(s[7]&3);
  const sun=sunPos(tnow(),S.la,S.lo);if(sun.alt>5*D2R&&cc<70&&t.sl>=6&&!nightOnly&&sunPref(id)!==-1){const r=slopeSun(t,sun);const k=(70-cc)/70;
    if(T<70&&r>1.15){const f=1+Math.min(.08,(r-1)*.12)*k;if(f>1.03)why.push(["⛰️",`This slope faces the sun (${Math.round((r-1)*100)}% more direct sun than flat ground), so it warms up early on a cool day`]);return f}
    if(T>=88&&r>1.15){const f=1-.07*k;why.push(["⛰️","A sun-baked slope in this heat: most bugs hide or move to the shady side"]);return f}
    if(T<62&&r<.75){const f=1-.06*k;why.push(["⛰️","This slope faces away from the sun and stays cool, so bugs warm up slowly here"]);return f}return 1}
  if(sun.alt<-3*D2R&&t.tpi<-5&&cc<35&&(w.wind_speed_10m||0)<6&&(s[7]&12)){why.push(["⛰️","Cold air pools in this low spot on clear, still nights, so night bugs are a little slower here"]);return .95}return 1}
/* hill shadows: a point is in shadow when the slope faces away from the sun or higher ground blocks it (marching toward the sun up to 2.7 km) */
const TSH={m:new Map(),on:false,sun:null,n:0,ext:null};const TSD=[24,40,60,85,120,170,240,340,480,680,960,1350,1900,2700];
function tShadowPt(la,lo,sun){const e0=elevAt(la,lo);if(!(e0===e0))return false;const kx=mlng(la);const h=16;const eE=elevAt(la,lo+h/kx),eW=elevAt(la,lo-h/kx),eN=elevAt(la+h/MLAT,lo),eS=elevAt(la-h/MLAT,lo);
  if(eE===eE&&eW===eW&&eN===eN&&eS===eS){const gx=(eE-eW)/(2*h),gy=(eN-eS)/(2*h);const sl=Math.atan(Math.hypot(gx,gy)),as=Math.atan2(-gx,-gy);if(Math.sin(sun.alt)*Math.cos(sl)+Math.cos(sun.alt)*Math.sin(sl)*Math.cos(sun.az-as)<=.02)return true}
  const tanA=Math.tan(sun.alt),ca=Math.cos(sun.az),sa=Math.sin(sun.az);for(const d of TSD){const e=elevAt(la+d*ca/MLAT,lo+d*sa/kx);if(e===e&&(e-e0-1)/d>tanA)return true}return false}
const TSG=16;function tsKey(la,lo){const dla=TSG/MLAT,dlo=TSG/mlng(34.2);return [Math.round(la/dla),Math.round(lo/dlo)]}
function tShade(la,lo){if(!TSH.on)return false;const [i,j]=tsKey(la,lo);const k=i*1e6+j;let v=TSH.m.get(k);if(v===undefined){const dla=TSG/MLAT,dlo=TSG/mlng(34.2);v=tShadowPt(i*dla,j*dlo,TSH.sun);if(TSH.m.size>60000)TSH.m.clear();TSH.m.set(k,v)}return v}
function tShadeCalc(la,lo,R,sun){TSH.m.clear();TSH.n=0;TSH.ext=null;TSH.near=false;TSH.on=!!(sun&&sun.alt>=2*D2R&&sun.alt<=60*D2R&&elevAt(la,lo)===elevAt(la,lo));TSH.sun=sun;if(!TSH.on)return;
  const ext=Math.min(R+120,650);const dla=TSG/MLAT,dlo=TSG/mlng(34.2);const [ci,cj]=tsKey(la,lo);const ni=Math.ceil(ext/TSG),nj=Math.ceil(ext/TSG);let n=0,nr=0;
  for(let i=ci-ni;i<=ci+ni;i++)for(let j=cj-nj;j<=cj+nj;j++){if(tShade(i*dla,j*dlo)){n++;if(dist(la,lo,i*dla,j*dlo)<=60)nr++}}TSH.n=n;TSH.near=nr>0;TSH.ext=[ci-ni,ci+ni,cj-nj,cj+nj]}
/* ---------- Terrain map style: hillshade lit from the real sun, contour lines every 25 ft (labels every 100 ft), and raised ground in 3D ---------- */
const TVIS={on:LS.get("fm_terr",0)===1,cgen:-1};
function terrBounds(){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const k of TLIST){const [x,y]=k.split("_").map(Number);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  const lo=x=>x/TN*360-180,la=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/TN)))*180/Math.PI;return [lo(x0),la(y1+1),lo(x1+1),la(y0)]}
function terrSrc(){if(!map||!TLIST.size)return false;if(!map.getSource("dem")){const o={type:"raster-dem",tiles:[demBase()+"{z}/{x}/{y}.png"],tileSize:256,encoding:"terrarium",minzoom:13,maxzoom:13,bounds:terrBounds()};map.addSource("dem",o);map.addSource("demT",Object.assign({},o))}
  if(!map.getSource("contours"))map.addSource("contours",{type:"geojson",data:{type:"FeatureCollection",features:[]}});return true}
function terrBefore(){const L=map.getStyle().layers;const i=L.findIndex(l=>l.type==="line"||l.type==="symbol"||l.type==="fill-extrusion");return i>=0?L[i].id:undefined}
function terrPaint(){if(!map||!mapReady)return;if(!TVIS.on){for(const id of ["hills","contour","contourlab"])if(map.getLayer(id))map.setLayoutProperty(id,"visibility","none");if(map.getTerrain&&map.getTerrain())map.setTerrain(null);legendTerr();return}
  if(!terrSrc())return;const sun=sunPos(tnow(),S.la!=null?S.la:34.2,S.lo!=null?S.lo:-118.5);const dir=sun.alt>2*D2R?((sun.az/D2R)+360)%360:315;
  if(!map.getLayer("hills"))map.addLayer({id:"hills",type:"hillshade",source:"dem",paint:{"hillshade-exaggeration":.6,"hillshade-shadow-color":"#3b3a52","hillshade-highlight-color":"#fffdf5","hillshade-accent-color":"#5c5a70","hillshade-illumination-anchor":"map","hillshade-illumination-direction":dir}},terrBefore());
  else{map.setLayoutProperty("hills","visibility","visible");map.setPaintProperty("hills","hillshade-illumination-direction",dir)}
  if(!map.getLayer("contour")){const b=map.getLayer("bld")?"bld":undefined;map.addLayer({id:"contour",type:"line",source:"contours",paint:{"line-color":"#7a5a2b","line-opacity":["case",["==",["get","maj"],1],.55,.28],"line-width":["case",["==",["get","maj"],1],1.2,.6]}},b);
    map.addLayer({id:"contourlab",type:"symbol",source:"contours",filter:["==",["get","maj"],1],minzoom:14.5,layout:{"symbol-placement":"line","text-field":["get","lab"],"text-font":["Noto Sans Regular"],"text-size":10,"symbol-spacing":320},paint:{"text-color":"#6b4c20","text-halo-color":"rgba(255,255,255,.8)","text-halo-width":1.2}},b)}
  else for(const id of ["contour","contourlab"])map.setLayoutProperty(id,"visibility","visible");
  terrContours();terr3D();legendTerr()}
/* 2D/3D: raised ground comes off before tilting down and goes on after tilting up (changing the ground mid-tilt cancels the tilt), and the tilt is checked once it should have finished */
let p3T=0;function set3D(){if(!map)return;$("#btn3d").textContent=S.pitch?"3D":"2D";const want=S.pitch?50:0;clearTimeout(p3T);
  if(!S.pitch&&map.getTerrain&&map.getTerrain())map.setTerrain(null);map.stop();map.easeTo({pitch:want,duration:600});
  p3T=setTimeout(()=>{if(Math.abs(map.getPitch()-want)>1)map.jumpTo({pitch:want});try{terr3D()}catch(e){}},750)}
function terr3D(){if(!map||!map.setTerrain)return;const want=TVIS.on&&S.pitch&&terrSrc();const cur=map.getTerrain&&map.getTerrain();if(want&&!cur)map.setTerrain({source:"demT",exaggeration:1.5});else if(!want&&cur)map.setTerrain(null)}
/* contour lines from the loaded tiles (marching squares between pixel centers, joined into lines) */
function terrContours(){const src=map&&map.getSource("contours");if(!src||TVIS.cgen===terrGen+"|"+TT.size)return;TVIS.cgen=terrGen+"|"+TT.size;const IV=25/3.2808;const segs=new Map();const add=(lv,a,b)=>{let s=segs.get(lv);if(!s)segs.set(lv,s=[]);s.push([a,b])};
  for(const [k,arr] of TT){if(!arr.length)continue;const [tx,ty]=k.split("_").map(Number);for(let py=0;py<256;py++)for(let px=0;px<256;px++){const ix=tx*256+px,iy=ty*256+py;
    const v0=arr[py*256+px],v1=px<255?arr[py*256+px+1]:tVal(ix+1,iy),v2=py<255?(px<255?arr[(py+1)*256+px+1]:tVal(ix+1,iy+1)):tVal(ix+1,iy+1),v3=py<255?arr[(py+1)*256+px]:tVal(ix,iy+1);
    if(!(v1===v1&&v2===v2&&v3===v3))continue;const mn=Math.min(v0,v1,v2,v3),mx=Math.max(v0,v1,v2,v3);let l=Math.ceil(mn/IV);
    for(;l*IV<mx;l++){const L=l*IV;const c=(v0>=L?8:0)|(v1>=L?4:0)|(v2>=L?2:0)|(v3>=L?1:0);if(c===0||c===15)continue;
      const T=["t",ix,iy,(L-v0)/(v1-v0)],Rr=["r",ix+1,iy,(L-v1)/(v2-v1)],B=["t",ix,iy+1,(L-v3)/(v2-v3)],Le=["r",ix,iy,(L-v0)/(v3-v0)];
      const P={1:[[Le,B]],2:[[B,Rr]],3:[[Le,Rr]],4:[[T,Rr]],5:[[Le,T],[B,Rr]],6:[[T,B]],7:[[Le,T]],8:[[Le,T]],9:[[T,B]],10:[[T,Rr],[Le,B]],11:[[T,Rr]],12:[[Le,Rr]],13:[[B,Rr]],14:[[Le,B]]}[c];for(const [a,b] of P)add(l,a,b)}}}
  const ll=e=>{const x=(e[0]==="t"?e[1]+e[3]:e[1])+.5,y=(e[0]==="t"?e[2]:e[2]+e[3])+.5;const lo=x/(TN*256)*360-180;const la=Math.atan(Math.sinh(Math.PI*(1-2*y/(TN*256))))*180/Math.PI;return [+lo.toFixed(6),+la.toFixed(6)]};
  const ek=e=>e[0]+e[1]+"_"+e[2];const feats=[];
  for(const [lv,ss] of segs){const by=new Map();ss.forEach((s,i)=>{for(const e of s){const k=ek(e);let a=by.get(k);if(!a)by.set(k,a=[]);a.push(i)}});const used=new Uint8Array(ss.length);
    for(let i=0;i<ss.length;i++){if(used[i])continue;used[i]=1;const line=[ss[i][0],ss[i][1]];for(const dir of [1,0]){for(;;){const end=dir?line[line.length-1]:line[0];const nx=(by.get(ek(end))||[]).find(j=>!used[j]);if(nx==null)break;used[nx]=1;const s=ss[nx];const o=ek(s[0])===ek(end)?s[1]:s[0];if(dir)line.push(o);else line.unshift(o)}}
      if(line.length<4)continue;const fv=Math.round(lv*25);feats.push({type:"Feature",properties:{maj:fv%100===0?1:0,lab:fv.toLocaleString()+" ft"},geometry:{type:"LineString",coordinates:line.map(ll)}})}}
  src.setData({type:"FeatureCollection",features:feats})}
function terrToggle(on){TVIS.on=!!on;LS.set("fm_terr",on?1:0);const c=$("#fTerr");if(c)c.checked=TVIS.on;if(S.la!=null)terrLoad(S.la,S.lo,S.f.rad);terrPaint();
  toast(on?`Terrain on: hill shading lit from the real sun and contour lines every 25 ft${S.pitch?", with the ground raised in 3D":". Switch to 3D to raise the ground"}.`:"Terrain hidden. Elevation, slopes and hill shadows still count toward the odds")}
function terrTxt(t){if(!t)return "";const f=t.sl<3?"flat ground":`a ${Math.round(t.sl)}° slope facing ${TAN[1+Math.floor(((t.asp+45)%360)/90)]}`;return `${ftT(t.e)} · ${f}${t.tpi<-4?" · low ground":t.tpi>4?" · on a rise":""}`}
function legendTerr(f){const l=$("#legend");if(!l||(!f&&l.classList.contains("hidden")))return;let d=l.querySelector(".lterr");if(!d){d=document.createElement("div");d.className="lterr";l.appendChild(d)}
  d.innerHTML=`<h4>Terrain</h4><p class="fine"></p>`;d.querySelector("p").textContent=(TVIS.on?"Hill shading is lit from where the sun is now. Thin brown lines every 25 ft, labeled every 100 ft. In 3D the ground is raised 1.5×.":"Terrain hidden (⛰️ in the mode menu shows it).")+" Elevation, slope, the way a slope faces, low ground vs rises and hill shadows count toward the odds either way. Elevation: USGS 3DEP via AWS Terrain Tiles, about 16 m detail."}
{const c=$("#fTerr");if(c){c.checked=TVIS.on;c.onchange=e=>terrToggle(e.target.checked)}}
/* ---------- light where you stand: sun height, clouds, and the building and tree shadows around you, in tiers like the wind chip ---------- */
const LLV=[["Dark","🌑","#495057"],["Dim","🌆","#7048e8"],["Shade","🌳","#26389a"],["Soft light","⛅","#1c7ed6"],["Sunny","☀️","#e67700"],["Harsh sun","🔆","#c92a2a"]];
function litNow(){if(S.la==null)return null;const t=tnow();const sun=sunPos(t,S.la,S.lo);const alt=sun.alt/D2R;const w=S.wx&&S.wx.cur;const cc=w&&w.cloud_cover!=null?w.cloud_cover:null;const c=(cc==null?20:cc)/100;const T=w&&w.temperature_2m!=null?w.temperature_2m:70;
  const o={sun,alt,cc,T,wm2:0,lux:0,where:"sun",hab:habAt(S.la,S.lo)};
  if(alt<-6){o.L=0;o.name=LLV[0][0];o.ic=LLV[0][1];o.where="night";return o}
  if(alt<2){o.L=1;o.name=LLV[1][0];o.ic=LLV[1][1];o.where="twilight";o.lux=Math.round(Math.max(1,400*Math.pow(10,(alt+6)/2.2)/10));return o}
  /* clear sky (Haurwitz), then clouds (Kasten-Czeplak); about a sixth of clear-sky light is diffuse sky light, more under clouds */
  const sa=Math.sin(sun.alt);const clear=1098*sa*Math.exp(-.057/sa);const ghi=clear*(1-.75*Math.pow(c,3.4));const dif=Math.min(ghi,clear*(.16+.3*c));const beam=Math.max(0,ghi-dif);
  const sh=o.alt>=2&&inShade(S.la,S.lo);let g=ghi;
  if(sh){g=dif;o.where="shadow";o.hill=!polyShade(S.la,S.lo)}else{const tp=tPtAt(S.la,S.lo);if(tp&&tp.t.sl>=3){o.slope=tp.t;o.sr=slopeSun(tp.t,sun);g=dif+beam*o.sr}}
  o.wm2=Math.round(g);o.lux=Math.round(g*110);o.ghi=Math.round(ghi);
  o.L=g<60?1:g<250?2:g<550?3:(g>=900||(g>=650&&T>=88))?5:4;o.name=o.L===2&&!sh?"Low light":LLV[o.L][0];o.ic=o.L===2&&!sh?"🌥️":LLV[o.L][1];return o}
function showLight(){const el=$("#btnLight");if(!el)return;const o=litNow();if(!o){el.classList.add("hidden");return}el.classList.remove("hidden");const L=o.L;
  el.style.setProperty("--wc",LLV[L][2]);el.innerHTML=`<span>${o.ic}</span><span class="wbars">${[1,2,3,4,5].map(i=>`<i class="${i<=L?"on":""}" style="height:${4+i*2}px"></i>`).join("")}</span><b>${o.lux>=1000?Math.round(o.lux/1000)+"k":L===0?"0":o.lux}</b>`;el.setAttribute("aria-label","Light here: "+LLV[L][0])}
function openLight(){const o=litNow();if(!o)return;const L=o.L;const M=S.lastCalc;const card=$("#card");
  const PH=[["Night shift: moths, crickets, katydids, scorpions, wolf spiders, roaches, slugs and snails are out","Porch lights and black lights pull in moths and beetles","Use 🎧 Listen for calling crickets and katydids, and a headlamp for spider eyeshine"],
    ["Change-over time: mosquitoes, crane flies and the first moths take off while day flyers settle in","Crickets start calling as it cools","Butterflies and bees go to roost on stems and flower heads, easy to find and photograph"],
    ["Cool, moist ground: snails, slugs, isopods, millipedes, springtails and fungi are easiest here","Cellar, funnel and cobweb spiders sit in shaded corners and under eaves","Even light for photos: no glare or hard shadows"],
    ["Balanced light: most insects are active without overheating","Bees, hoverflies and beetles work flowers steadily","The best light for sharp, true-color photos"],
    ["Peak for sun lovers: butterflies, bees, grasshoppers, dragonflies, robber flies and jumping spiders","Butterflies bask with open wings on sunny ground, rocks and walls","Shade lovers move under cover: check under rocks, bark and leaf litter"],
    ["Glare and heat: many insects rest in shade, and above 93°F even sun lovers hide","Check the shady side of shrubs, walls and trees; flowers are busiest in the morning","For photos, step into open shade: direct sun blows out highlights"]][L].slice();
  const sub=[o.alt>=-6?`Sun ${Math.max(-6,Math.round(o.alt))}° ${o.alt<0?"below the horizon":"up"} in the ${cmp((o.sun.az/D2R+360)%360)}`:"Sun is down",
    {night:"",twilight:"",shadow:o.hill?"You're in a hill's shadow (the sun is behind higher ground)":"You're inside a shaded zone on the map (building or tree shadow)",sun:o.alt>=2?(o.L===2?"Open ground, but the sun is low or clouded":"You're in direct sun, outside the shaded zones"):""}[o.where],o.cc!=null?Math.round(o.cc)+"% cloud":""].filter(Boolean).join(" · ");
  const fr=(SHD.polys.length||TSH.n)&&o.alt>=2?(SHD.fr!=null?SHD.fr:shadeFrac(S.la,S.lo,60)):null;
  const up=[],down=[];if(M)for(const r of M.res){if(!r.why)continue;for(const [ic,t] of r.why){if(ic!=="☀️"&&ic!=="🌳")continue;if(/^(Plenty of shade|Sunny ground)/.test(t)){up.push([r,t]);break}if(/^(Little shade|Mostly shaded)/.test(t)){down.push([r,t]);break}}}
  const li=arr=>arr.slice(0,8).map(([r,t])=>`<li data-id="${r.id}"><span class="th" style="${thumbCss(r.id)}"></span><b>${esc(sN(r.id))}</b><small>${esc(t)}</small></li>`).join("");
  const lvl=o.lux>=1000?`about ${(Math.round(o.lux/1000)*1000).toLocaleString()} lux`:L===0?"dark":`about ${o.lux} lux`;
  card.innerHTML=`<button class="x cx" id="cX">✕</button><div class="ch"><div class="ph migph" style="background:${LLV[L][2]}22">${o.ic}</div><div class="nm"><h3>${esc(o.name||LLV[L][0])} · ${lvl}</h3><i>${esc(sub)}</i>
   <div class="wscale">${LLV.map((v,i)=>`<span class="${i===L?"on":""}" style="--wc:${v[2]}">${v[0].replace(" sun","").replace(" light","")}</span>`).join("")}</div></div></div>
   <ul class="why">${(L===2&&o.where!=="shadow"?["Low sun or thick clouds: the light is soft everywhere, so shaded zones barely differ from open ground","Sun lovers slow down and bask on the brightest surfaces they can find","Cool, moist ground stays good for snails, isopods and fungi"]:PH).map(t=>`<li><span>${o.ic}</span><span>${esc(t)}</span></li>`).join("")}
   ${fr!=null?`<li><span>🗺️</span><span>${Math.round(fr*100)}% of the ground within 60 m of you is in shadow right now. ${SHD.k>=.55?"Strong contrast, so sun and shade lovers sort themselves out.":SHD.k>=.2?"Mild contrast, so it only nudges the odds.":"Low contrast, so it barely matters right now."}</span></li>`:""}
   <li><span>📏</span><span>Dark: sun down · Dim: twilight, or under 60 W/m² · Shade: inside a shaded zone on the map, or under 250 W/m² (about 27,000 lux) on open ground (“Low light”) · Soft: 250–550 · Sunny: 550–900 · Harsh: over 900, or over 650 when it’s 88°F or hotter. Worked out from the sun’s height, cloud cover, the slope you’re on, and the building, tree and hill shadows mapped around you; unmapped trees and awnings aren’t known.</span></li>${o.slope&&o.sr!=null&&Math.abs(o.sr-1)>=.05?`<li><span>⛰️</span><span>You’re on ${esc(terrTxt(o.slope))}: it gets ${Math.round(Math.abs(o.sr-1)*100)}% ${o.sr>1?"more":"less"} direct sun than flat ground right now.</span></li>`:""}</ul>
   ${up.length?`<h4 style="margin:12px 0 4px">⬆️ Helped by the light around you</h4><ul class="plist">${li(up)}</ul>`:""}
   ${down.length?`<h4 style="margin:12px 0 4px">⬇️ Held back by the light around you</h4><ul class="plist">${li(down)}</ul>${down.length>8?`<p class="fine">…and ${down.length-8} more.</p>`:""}`:""}
   ${!up.length&&!down.length?`<p class="fine">${L<=1?"Shade doesn’t count at night or dusk; the night factors take over.":"The light around you isn’t changing any odds right now."}</p>`:""}
   <p class="fine">The odds use the share of shade around you, not just the spot you’re standing on, so stepping in and out of one shadow doesn’t swing them.</p>`;
  card.classList.remove("hidden");card.scrollTop=0;$("#cX").onclick=closeCard}
{const _sw=showWind;showWind=function(){_sw();showLight()}}
{const b=$("#btnLight");if(b)b.onclick=openLight;setInterval(()=>{if(!document.hidden)showLight()},15000)}
Object.defineProperty(window.__FMT,"ED",{get:()=>ED});Object.assign(window.__FMT,{MK,tapHab,IMG,thumbCss,terrAt,elevAt,terrMix,terrFac,terrPtFac,tPtAt,tShade,tShadeCalc,TSH,TT,TVIS,terrToggle,terrPaint,terrContours,slopeSun,terrMicroF,polyShade,terrTxt,stayMin,pinStay,litNow,showLight,openLight,shadePaint,shadeToggle,shadeTxt,zoneMenu,trapMenu,radiusEdit,posEdit,closeEd,plaus,lookAlike,laPool,sunPos,moonPos,moonPhase,moonNow,shadeCalc,SHD,inShade,shadeF,sunPref,shadeShift,sndFeat,sndMatch,SND,openListen,heardSave,surveySetup,openSurvey,survFinish,SURV,survCSV,trapSheet,openTrap,trapCheck,trapRank,trapWindows,trapFit,TL,trapGeo,drawTrapZones,trapICS,trapObjs,trapForTargets,saveFile});Object.defineProperties(window.__FMT,{SV:{get:()=>SV},TRP:{get:()=>TRP},LSN:{get:()=>LSN},LV:{get:()=>LV}});
/* field notes (../notes.js): the log sheets use its "how many / where exactly / doing / with" form */
function obF(id,nid,fallback){if(!window.NGN)return fallback;const k=sK(id);return `<div class="oblab" style="margin-top:8px">Note <small>optional</small></div>`+NGN.form(k==="p"||k==="f"?k:"a",{noteId:nid})}
if(window.NGN&&!NGN.host)NGN.host={sp:id=>SP[id]?{id:+id,n:sN(id),s:sS(id),k:sK(id),f:sFam(id),g:sGen(id),o:sOrd(id),cl:""}:null,all:()=>Object.keys(SP).map(i=>NGN.host.sp(i)),name:id=>sN(id),search:q=>{try{return taxSearch(q,{a:1,p:1,f:1},10).filter(x=>x.t==="sp").map(x=>+x.v)}catch(e){return []}}};
/* "not sure" finds (Dec 29): saved quietly with the photo and the camera's best guesses, sorted out later in Journal › Field notes */
async function saveUnsure(P,la,lo,rk){const t=P.t||Date.now();const key="photo/"+t+".jpg";try{if(P.blob)await savePhoto(new URL(key,location.href).href,P.blob)}catch(e){}
  const g=(rk||[]).filter(x=>SP[x.id]).slice(0,4).map(x=>[x.id,x.s!=null?Math.round(Math.min(1,x.s)*100):null,sN(x.id)]);
  const L=LS.get("fm_unsure",[]);if(!L.some(x=>x.t===t))L.push({t,la:la!=null?+la.toFixed(6):null,lo:lo!=null?+lo.toFixed(6):null,ph:P.blob?key:null,g,hab:la!=null?(HAB[habAt(la,lo)]||HAB.res)[0]:""});LS.set("fm_unsure",L.slice(-200));
  closeCard();toast(P.nd?"Saved for later under today, because the photo has no date":(()=>{const a=window.NGP&&la!=null&&NGP.at(la,lo,6);return a?`Saved for later. Open “${a.p.name}” to say what group it is, so it counts there`:"Saved for later. Sort it out in Journal › Field notes"})())}
window.__FMT.saveUnsure=saveUnsure;window.__FMT.rollPhoto=rollPhoto;window.__FMT.exifOf=exifOf;window.__FMT.camResult=camResult;window.__FMT.camConfirm=camConfirm;window.__FMT.zoneSheet=zoneSheet;
window.__FMT.saveLog=()=>{LS.set("fm_log",LOG);habDirty=true;try{recalc(true)}catch(_){}};window.__FMT.mineEdit=b=>mineEdit(b);
window.__FMT.addFind=e=>{if(LOG.some(x=>x.t===e.t&&x.id===e.id))return;LOG.push(e);LS.set("fm_log",LOG);habDirty=true;try{recalc(true)}catch(_){}};
/* revisit reminders: a gentle note when you walk near a population that is due for a look */
setInterval(()=>{try{if(document.hidden||S.la==null||!window.NGN||!NGN.rvNear)return;const d=new Date().toDateString();const seen=LS.get("fm_rvn",{});const x=NGN.rvNear(S.la,S.lo,80).find(y=>seen[y.key]!==d);if(!x)return;seen[x.key]=d;LS.set("fm_rvn",seen);
  const el=$("#toast");el.textContent=`🔁 You logged ${NGN.COUNTW[x.n]} ${sN(x.sid)} near here on ${new Date(x.ts).toLocaleDateString([],{month:"short",day:"numeric"})}. Still there? Mark it in Journal › Field notes`;el.classList.add("show");clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove("show"),7000)}catch(e){}},30000);
/* ---------- area projects (Dec 30 2026): the page, sheets and photo reading are in projects-map.js; this hands it what it needs and adds "Start a project" to marker cards ---------- */
window.__FMX={mkOff:o=>mkOff(o),S,LOG,SP,F,LS,esc,dist,sN,sS,sK,sG,gEm,thumbCss,HAB,habAt,tnow,toast,closeCard,recalc:f=>recalc(f),queueJ,areaFor,shrink,xphPut,xphURL,photoURL,viewPhoto,taxSearch,MZT,MZFIT,MZFS,microZones,radiusEdit:u=>radiusEdit(u),posEdit:(u,k)=>posEdit(u,k),openLive:()=>openLive(),saveUZ:()=>saveUZ(),addUZ:u=>{UZ.push(u);saveUZ()},dropUZ:id=>{UZ=UZ.filter(u=>u.id!==id);saveUZ()},openInfo:id=>openInfo(id),plaus,stayMin,circ,oddsTxt,bestFix,offset,h32,stageTxt,near:(la,lo)=>S.lastCalc&&dist(la,lo,S.lastCalc.at[0],S.lastCalc.at[1])<=S.lastCalc.C.R*1.5?S.lastCalc:null,saveLog(){LS.set("fm_log",LOG);habDirty=true;try{recalc(true)}catch(_){}},busy:()=>!!(DR||LV)||!$("#card").classList.contains("hidden"),pinOff(){if(pinM){pinM.remove();pinM=null}},saveF:()=>saveF(),trackSet:t=>trackSet(t),confirmLog:(...x)=>confirmLog(...x),openLogSheet:(a,b)=>openLogSheet(a,b),peakTxt,RELW};
Object.defineProperties(window.__FMX,{UZ:{get:()=>UZ},map:{get:()=>map},LV:{get:()=>LV}});
{const btn=(la,lo,o)=>{try{if(window.NGPM&&la!=null)NGPM.cardBtn(la,lo,o||{})}catch(e){}};
  const _m=openMicro;openMicro=function(z){_m(z);btn(z.la,z.lo,{z:z.own&&z.own.id,name:z.own&&z.own.name,kind:z.type,r:z.r,h:z.own?null:{c:"Z",k:z.key,t:z.type}})};
  const _n=openNest;openNest=function(q){_n(q);btn(q.la,q.lo,{z:q.own&&q.own.id,name:q.own&&q.own.name||(mnOf(q)||{}).name,kind:"yard",r:15,h:q.own?null:{c:"N",k:q.key}})};
  const _p=openPlant;openPlant=function(p){_p(p);btn(p.la,p.lo,{name:(mnOf(p)||{}).name,kind:p.type==="tree"?"trees":"yard",r:15,h:{c:p.key[0],k:p.key}})};
  const _e=openMine;openMine=function(b){_e(b);if(b.mine)btn(b.mine.la,b.mine.lo,{name:b.mine.name,kind:"yard",r:15,h:{c:"M",t:b.mine.t,id:+b.id||0}})};
  const _l=openLogSheet;openLogSheet=function(la,lo){_l(la,lo);btn(la,lo,{kind:"yard",r:20,log:1});try{if(window.NGST&&la!=null)NGST.cardBtn(la,lo)}catch(e){}};
  const _s=setPos;setPos=function(){const r=_s.apply(this,arguments);try{if(window.NGPM)NGPM.near()}catch(e){}try{if(window.NGST)NGST.near()}catch(e){}return r};
  const _b=window.__fmBusy;window.__fmBusy=()=>_b()||!!(window.NGPM&&NGPM.busy())||!!(window.NGST&&NGST.busy())}
/* photo ID on screen (live camera, results, confirm page): the app around the map hides the step count and Safety button. The walk itself isn't touched */
{const P=window.parent;if(P!==window){let t=0;const up=()=>!!(LV||document.getElementById("live")||(DR&&/^cam/.test(DR.k)&&!$("#card").classList.contains("hidden")));
  const put=()=>{try{clearTimeout(t);const c=P.document.body.classList;if(up())c.add("ngphid");else if(c.contains("ngphid"))t=setTimeout(()=>{if(!up())c.remove("ngphid")},300)}catch(e){}};
  const o=new MutationObserver(put);o.observe(document.body,{childList:true});o.observe($("#card"),{attributes:true,attributeFilter:["class"],childList:true});put()}}
})();
