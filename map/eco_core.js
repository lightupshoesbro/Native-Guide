/* Field Map ecology core, shared by the map and the Field Journal walk screen.
   Turns a base OpenStreetMap class into a finer habitat using native indicator plants logged on iNaturalist,
   the share of native vs introduced vs cultivated plant records, CAL FIRE burn perimeters and invasive patches. */
(function(){
"use strict";
const F=window.FM,E=window.FE;if(!F||!E)return;
const MLAT=110574,mlng=la=>111320*Math.cos(la*Math.PI/180);
const dist=(a,b,c,d)=>{const x=(d-b)*mlng((a+c)/2),y=(c-a)*MLAT;return Math.sqrt(x*x+y*y)};
function pipXY(x,y,ring){let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const xi=ring[i][0],yi=ring[i][1],xj=ring[j][0],yj=ring[j][1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c}return c}
/* habitats: key -> [label, map color, walk scene, native?] */
const HABS={
 css:["Coastal sage scrub","#b4b77e","css",1],chap:["Chaparral","#7f9466","chap",1],oak:["Oak woodland","#6f9a5a","oak",1],rip:["Riparian woodland","#5f9e7c","creek",1],
 grassN:["Native grassland","#d3cf86","grassN",1],grassA:["Annual grassland (mostly non-native)","#e2d394","grassA",0],wet:["Freshwater marsh","#82b8a3","pond",1],water:["Open water","#8dc5dd","pond",1],
 sand:["Sandy wash and bare ground","#e8d8ab","sand",1],rock:["Rock outcrop","#c9c2b4","rock",1],
 farm:["Farm fields and orchards","#e3d797","farm",0],nursery:["Plant nursery","#cfe0a6","nursery",0],garden:["Garden","#b8dc8e","garden",0],golf:["Golf course and turf","#a9d47e","golf",0],
 park:["Park lawns and sports fields","#bfd795","park",0],cemetery:["Cemetery","#c3d3a5","cemetery",0],campus:["Campus and school grounds","#ece2cc","campus",0],
 res:["Neighborhood yards","#f1eadf","yard",0],urban:["Streets, lots and industry","#e3ddd6","urban",0],channel:["Concrete flood channel","#c9cfd4","channel",0]};
/* OSM class -> base key (scrub, wood and grass get refined) */
function classOf(layer,p){const c=p.class,s=p.subclass;
  if(layer==="water")return "water";
  if(layer==="landcover"){if(c==="wood")return "wood";if(c==="wetland")return "wet";if(c==="sand")return "sand";if(c==="rock")return "rock";
    if(c==="farmland")return s==="plant_nursery"?"nursery":s==="allotments"?"garden":"farm";
    if(c==="grass"){if(["scrub","heath","shrubbery"].includes(s))return "scrub";if(["grassland","meadow","fell","tundra"].includes(s))return "grass";if(s==="garden"||s==="allotments")return "garden";if(s==="golf_course")return "golf";if(s==="plant_nursery")return "nursery";if(s==="orchard"||s==="vineyard"||s==="farmland")return "farm";return "park"}return null}
  if(layer==="landuse"){if(["residential","neighbourhood","suburb"].includes(c))return "res";if(["commercial","retail","industrial","railway","garages","military","dam","quarry"].includes(c))return "urban";
    if(["school","university","college","hospital","kindergarten","religious","library"].includes(c))return "campus";if(c==="cemetery")return "cemetery";if(["pitch","playground","stadium","grass","track","theme_park","zoo"].includes(c))return "park";return null}
  return null}
const PRI={water:20,wet:19,golf:18,wood:17,scrub:16,rock:15,sand:14,grass:13,garden:12,nursery:11,farm:10,cemetery:9,park:8,campus:7,urban:6,res:5};
/* indicator plant grid */
const IG=new Map(),IGS=.002;const IK={};for(const [k,ids] of Object.entries(E.ind))for(const id of ids)IK[id]=k;
(function(){const C=F.cell;for(const [id,k] of Object.entries(IK)){const a=F.obs[id];if(!a)continue;for(let q=0;q<a.length;q+=2){const c=a[q];const la=(Math.floor(c/C.w)+C.la0)/1e4,lo=(c%C.w+C.lo0)/1e4;const g=Math.floor(la/IGS)*100000+Math.floor(lo/IGS);let L=IG.get(g);if(!L)IG.set(g,L=[]);L.push([la,lo,k])}}})();
function ind(la,lo,sig){const out={css:0,chap:0,oak:0,rip:0,grass:0};const r=sig*2.2;const di=Math.ceil(r/(IGS*MLAT))+1,dj=Math.ceil(r/(IGS*mlng(la)))+1;const gi=Math.floor(la/IGS),gj=Math.floor(lo/IGS);
  for(let a=gi-di;a<=gi+di;a++)for(let b=gj-dj;b<=gj+dj;b++){const L=IG.get(a*100000+b);if(!L)continue;for(const [x,y,k] of L){const d=dist(la,lo,x,y);if(d<=r)out[k]+=Math.exp(-Math.pow(d/sig,2))}}return out}
/* native / introduced / cultivated plant records around a point */
function nc(la,lo){const g=E.ncg;const i0=Math.floor((la-g.la0)/g.dla),j0=Math.floor((lo-g.lo0)/g.dlo);let n=0,i=0,c=0;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const v=E.nc[(i0+a)+"_"+(j0+b)];if(!v)continue;const w=a===0&&b===0?2:1;n+=v[0]*w;i+=v[1]*w;c+=v[2]*w}
  const t=n+i;let cat="unknown";if(c>=4&&c>=t*.8)cat="cultivated";else if(t>=4){const s=n/t;cat=s>=.7?"native":s>=.4?"mixed":"disturbed"}return {n,i,c,cat,share:t?n/t:null}}
const NCL={native:"mostly native plants",mixed:"mix of native and introduced plants",disturbed:"mostly introduced plants",cultivated:"planted and cultivated",unknown:""};
/* refine a base class at a point. wd = distance to natural water (m), dd = distance to a drain or ditch (m) */
function refine(base,la,lo,wd,dd){const s=ind(la,lo,90);let k=base,inferred=false;
  if(dd!=null&&dd<18&&!["water","wet","wood","scrub","golf"].includes(base))return {k:"channel",inferred:false,s};
  if(base==="wood"){const rip=s.rip+(wd<40?1.6:wd<100?.7:0),oak=s.oak+.35;k=rip>oak?"rip":"oak"}
  else if(base==="scrub"){let a=s.css,b=s.chap;if(a+b<.6){const S=ind(la,lo,700);a=S.css;b=S.chap}k=b>a*1.1?"chap":"css"}
  else if(base==="grass"){const N=nc(la,lo);k=s.grass>=1.2&&N.cat!=="disturbed"?"grassN":"grassA"}
  else if(base==="sand"||base==="rock"){k=base}
  else if(base==null||["res","park","campus","cemetery","urban"].includes(base)){const nat=s.css+s.chap+s.oak+s.rip;const N=nc(la,lo);
    if(nat>=2.4&&N.cat!=="cultivated"&&(base==null||base==="park"||nat>=4)){const top=["css","chap","oak","rip"].sort((x,y)=>s[y]-s[x])[0];k=top==="rip"||top==="oak"?(s.rip+(wd<60?1:0)>s.oak?"rip":"oak"):top;inferred=true}
    else if(base==null){k=s.grass>=1.5?"grassA":"res"}}
  if(!HABS[k])k=base&&HABS[base]?base:"res";return {k,inferred,s}}
/* burns */
const FIRES=E.fires.map(f=>{let b=[180,90,-180,-90];for(const r of f[4])for(const [x,y] of r){if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}return {y:f[0],n:f[1],d:f[2],ac:f[3],rings:f[4],b}});
function ymdMs(d){return Date.UTC(Math.floor(d/10000),Math.floor(d/100)%100-1,d%100)}
function burnAt(la,lo,now){const out=[];for(const f of FIRES){if(lo<f.b[0]||lo>f.b[2]||la<f.b[1]||la>f.b[3])continue;let inside=false;for(const r of f.rings)if(pipXY(lo,la,r))inside=!inside;if(inside)out.push(f)}
  if(!out.length)return null;out.sort((a,b)=>b.d-a.d);const f=out[0];const age=((now||Date.now())-ymdMs(f.d))/(30.44*864e5);return {name:f.n,year:f.y,ymd:f.d,acres:f.ac,ageMo:Math.max(0,age),count:out.length,prev:out.slice(1,3).map(x=>x.n+" "+x.y)}}
function burnTxt(b){if(!b)return "";const y=b.ageMo<12?Math.round(b.ageMo)+" months ago":Math.round(b.ageMo/12)+" year"+(Math.round(b.ageMo/12)===1?"":"s")+" ago";return `Burned in the ${b.name} Fire (${b.year}), ${y}`}
function burnStage(b){if(!b)return null;const m=b.ageMo;return m<3?"smoke":m<30?"fresh":m<84?"regrow":m<240?"young":"mature"}
/* fire-response factor for a species at a burn */
const FG=E.fire||{};
function fireF(id,b,mon,rain7,kind,cat){if(!b)return [1,null];const g=FG[id];const m=b.ageMo;const spring=mon>=1&&mon<=5;// Feb-Jun
  const first=m>=2&&m<=20,second=m>20&&m<=32;
  if(g==="FA"){if(first&&spring)return [3,"Fire follower: comes up in the first spring after a burn"];if(second&&spring)return [1.8,"Fire follower: still blooming in the second spring after the burn"];if(m<=32)return [1.3,"Fire follower: waiting for spring rain on this burn"];if(m<=60)return [.9,null];return [.45,"Fire follower: mostly gone from long-unburned ground"]}
  if(g==="FG"){if(m<=40&&spring)return [1.7,"Bulbs flower heavily in the first years after fire"];if(m<=40)return [1.2,null];return [1,null]}
  if(g==="FP"){if(m<=72)return [m<=36?1.7:1.35,"Quick to fill in burned ground for the first few years"];return [1,null]}
  if(g==="FS"){if(m>=6&&m<=72)return [1.3,"Seedlings sprout by the thousands after fire"];return [1,null]}
  if(g==="FR"){if(m<=36)return [1,"Resprouting from its burned base right now"];return [1,null]}
  if(g==="FF"){if(m<=26&&(rain7>=4||(mon>=11||mon<=3)))return [m<=14?4:2,"Fire-loving fungus: fruits on burned soil after the first rains"];if(m<=26)return [1.4,"Fire-loving fungus: needs rain to fruit on this burn"];return [.35,null]}
  if(g==="FB"){if(m<3)return [5,"Fire insect: flies in to fresh, still-smoking burns"];if(m<12)return [1.6,"Fire insect: breeds in fire-killed wood for a few months"];return [.6,null]}
  if(g==="FW"){if(m<=26)return [1.6,"Bores into trees and shrubs killed by the fire"];return [1,null]}
  if(g==="FV"){if((first||second)&&spring)return [1.8,"Crowds onto fire-follower flowers in spring"];return [1,null]}
  // everyone else: open flowers after fire help flower visitors, deep shade and leaf litter take years to come back
  if(kind==="a"&&cat==="F"&&(first||second)&&spring)return [1.2,"Fire-follower bloom brings extra flowers"];
  if(kind==="f"&&(cat==="M"||cat==="L")&&m<60)return [.55,"Burned recently: tree roots, bark and litter fungi are scarce"];
  if(kind==="p"&&cat==="W"&&m<36)return [.8,null];
  return [1,null]}
/* invasive patches */
const INV=(E.inv||[]).map(p=>{let b=[180,90,-180,-90];for(const [x,y] of p.poly){if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}return Object.assign({b},p)});
function addInv(p){let b=[180,90,-180,-90];for(const [x,y] of p.poly){if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}p.b=b;INV.push(p);return p}
function invAt(la,lo){for(const p of INV){if(p.off)continue;if(lo<p.b[0]||lo>p.b[2]||la<p.b[1]||la>p.b[3])continue;if(pipXY(lo,la,p.poly))return p}return null}
function invName(tx,p){if(p&&p.gn)return p.gn;const s=F.sp[tx];if(s)return s[0]||s[1];const n=(E.invNames||{})[tx];return n?(n[0]||n[1]):"Introduced plant"}
/* label for a point */
function label(hk,opts){opts=opts||{};const h=HABS[hk]||HABS.res;let t=h[0];if(opts.inferred)t+=" (from plant records)";return t}
window.FMECO={HABS,classOf,PRI,ind,nc,NCL,refine,burnAt,burnTxt,burnStage,fireF,FG,FIRES,INV,invAt,invName,addInv,label,dist};
})();
