/* After-rain timing (Dec 29 2026), shared by the Field Map's odds and the Journal's "Out now".
   phase(): from hourly rain, is it raining, a break between storms, just after rain, or the day after?
   boost(): an extra factor for the bugs that come out at those times. It is added on top of the existing
   weather factors and returns nothing when there was no recent rain, so dry days score exactly as before. */
(function(){"use strict";
const RE={term:/^(Rhinotermitidae|Kalotermitidae|Archotermopsidae|Termopsidae|Termitidae|Hodotermitidae)$/,ant:/^Formicidae$/,crane:/^(Tipulidae|Limoniidae)$/,mosq:/^Culicidae$/,
  gnat:/^(Psychodidae|Sciaridae|Mycetophilidae)$/,gb:/^(Carabidae|Tenebrionidae|Staphylinidae)$/,wolf:/^(Lycosidae|Gnaphosidae)$/,orb:/^(Araneidae|Tetragnathidae|Uloboridae)$/,
  moist:/^(Porcellionidae|Armadillidiidae|Trichoniscidae|Philosciidae|Ligiidae|Oniscidae|Platyarthridae|Julidae|Blaniulidae|Polydesmidae|Paradoxosomatidae|Spirostreptidae|Xystodesmidae|Parajulidae|Polyxenidae|Geophilidae|Lithobiidae|Henicopidae|Scolopendridae|Schendylidae|Entomobryidae|Isotomidae|Sminthuridae|Bourletiellidae|Hypogastruridae|Tomoceridae|Neanuridae|Dicyrtomidae)$/};
const ORD={Lepidoptera:"lep",Hymenoptera:"hym",Diptera:"dip",Odonata:"odo",Isopoda:"crawl",Collembola:"crawl"};
/* fam: family name; grp: the map's group code, or an order/class name from the journal */
function cat(fam,grp,cls){for(const k in RE)if(RE[k].test(fam||""))return k;const g=ORD[grp]||grp;
  if(g==="crawl"||/^(Diplopoda|Chilopoda|Collembola|Entognatha)$/.test(cls||""))return "moist";if(["lep","hym","dip","odo"].includes(g))return "fly";return null}
/* H: {t:[ms], p:[mm per hour], pp:[% chance]}; cur: precipitation right now (mm) if known */
function phase(H,now,cur){if(!H||!H.t||!H.t.length)return null;const t=H.t,p=H.p||[],pp=H.pp||[];let hi=-1;for(let i=0;i<t.length;i++)if(t[i]<=now)hi=i;if(hi<0)return null;
  let mm48=0;for(let i=hi;i>=0&&t[hi]-t[i]<48*36e5;i--)mm48+=p[i]||0;mm48=Math.round(mm48*10)/10;
  if((cur!=null?cur:p[hi]||0)>=0.2)return {k:"rain",mm48};
  let last=-1;for(let i=hi;i>=0&&now-t[i]<=72*36e5;i--)if((p[i]||0)>=0.2){last=i;break}if(last<0)return null;
  const ago=Math.max(0,(now-t[last])/36e5-1);let more=false;for(let i=hi+1;i<t.length&&t[i]-now<=12*36e5;i++)if((p[i]||0)>=0.2||(pp[i]||0)>=50)more=true;
  if(ago<=6&&more)return {k:"gap",ago,mm48};if(ago<24&&mm48>=2)return {k:"fresh",ago,mm48};if(ago<48&&mm48>=3)return {k:"after",ago,mm48};return null}
const LAB={rain:"Raining",gap:"Break in the rain",fresh:"Just after rain",after:"The day after rain"};
/* o: {T (°F), day, cloud (%), map (the map already boosts moisture lovers itself)} */
function boost(ph,c,o){if(!ph||!c||ph.k==="rain")return null;o=o||{};const k=ph.k,T=o.T;const r=(f,ic,t)=>({f,ic,t});
  switch(c){
   case "term":return k!=="gap"&&(T==null||T>=55)?r(1.8,"🪽","Termites swarm on mild days right after rain: watch lights, wet wood and fence posts for winged swarmers"):null;
   case "ant":return r(1.25,"🐜",k==="gap"?"Ants move their trails and nests in breaks between storms":"Ants are busy digging out and foraging after the rain");
   case "crane":return r(1.4,"🦟","Crane flies come out on wet, overcast days: check walls and window screens");
   case "mosq":return k==="gap"?null:r(1.25,"💧","Fresh puddles give mosquitoes new breeding water");
   case "gnat":return r(1.25,"💧","Wet soil and drains bring out fungus gnats and moth flies");
   case "gb":return r(1.3,"🪲","Ground and darkling beetles roam wet ground after rain");
   case "wolf":return r(1.15,"🕷️","Wolf and ground spiders hunt the bugs the rain flushed out");
   case "orb":return k==="gap"?r(1.15,"🕸️","Orb weavers rebuild their webs in the dry break"):null;
   case "moist":return r(o.map?1.1:1.5,"💧",k==="gap"?"Break in the rain: woodlice, millipedes and springtails are still out on the wet ground":"Wet ground after rain: woodlice, millipedes and springtails are out");
   case "fly":if(k==="gap")return r(.85,"☁️","Break in the rain: most flyers are still sheltering");if(o.day&&o.cloud!=null&&o.cloud<50&&T>=60)return r(1.1,"☀️","Sun after rain: bees and butterflies come out to warm up and feed");return null}
  return null}
window.NGR={phase,boost,cat,LAB};
})();
