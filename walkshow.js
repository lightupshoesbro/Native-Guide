/* Walk recap show: the route draws itself dot by dot over a soft map, finds pop up where you made them, and a check lands at the end.
   window.NGW = {open(R), keep(R), pastHTML()}. The app hands its helpers over in window.__NGWH. Original art only. */
(function(){
"use strict";
const S=1000,H=()=>window.__NGWH;
const DECO=[
 [34,70,'<g fill="#d9844a"><circle cx="17" cy="6" r="4"/><ellipse cx="17" cy="31" rx="8" ry="26"/><circle cx="24" cy="11" r="5"/><circle cx="27" cy="22" r="6"/><circle cx="27.5" cy="34" r="6"/><circle cx="24.5" cy="45" r="5"/><circle cx="10.5" cy="15" r="5"/><circle cx="7.5" cy="27" r="6"/><circle cx="8" cy="39" r="5.5"/><circle cx="11.5" cy="49" r="4.5"/></g><path d="M17 5v64M17 15l6-3M17 26l9-3M17 37l9-2M17 47l6-1M17 19l-6-3M17 30l-8-2M17 41l-8-1M17 51l-5-1" stroke="#a5532a" stroke-width="1.3" stroke-linecap="round" fill="none"/>'],
 [26,74,'<path d="M13 4c9 14 10 38 0 60C3 42 4 18 13 4z" fill="#a9b95a"/><path d="M13 7v65" stroke="#7c8c3a" stroke-width="1.3" stroke-linecap="round"/>'],
 [36,66,'<path d="M18 65V6" stroke="#93c0b6" stroke-width="3" stroke-linecap="round"/><g fill="#93c0b6"><ellipse cx="18" cy="7" rx="4" ry="7"/><ellipse cx="10" cy="20" rx="9" ry="3.6" transform="rotate(-30 10 20)"/><ellipse cx="26" cy="20" rx="9" ry="3.6" transform="rotate(30 26 20)"/><ellipse cx="10" cy="34" rx="9" ry="3.6" transform="rotate(-30 10 34)"/><ellipse cx="26" cy="34" rx="9" ry="3.6" transform="rotate(30 26 34)"/><ellipse cx="10" cy="48" rx="9" ry="3.6" transform="rotate(-30 10 48)"/><ellipse cx="26" cy="48" rx="9" ry="3.6" transform="rotate(30 26 48)"/></g>'],
 [30,40,'<path d="M15 39c-8 0-12-7-11-15h22c1 8-3 15-11 15z" fill="#c98a42"/><path d="M3 25c0-8 5-12 12-12s12 4 12 12z" fill="#8c6a3c"/><path d="M15 13V6" stroke="#6b4f2a" stroke-width="2.2" stroke-linecap="round"/>'],
 [36,58,'<path d="M8 56C12 44 16 30 19 18M17 31c4-5 8-8 13-8" stroke="#8a5a2b" stroke-width="2.4" fill="none" stroke-linecap="round"/><g fill="#c0392b"><circle cx="19" cy="13" r="5"/><circle cx="27" cy="9" r="4.5"/><circle cx="11" cy="9" r="4"/><circle cx="31" cy="20" r="4"/></g>'],
 [36,66,'<path d="M18 65V30" stroke="#3f7a3a" stroke-width="2"/><path d="M18 30L4 4h28z" fill="#e2702b"/><path d="M18 30L9 9c6-3 12-3 18 0z" fill="#f29a3c"/><path d="M18 52c-6-1-10-5-11-10 4 0 8 3 11 8M18 46c6-1 10-5 11-10-4 0-8 3-11 8" fill="#5f9a4c"/>'],
 [30,72,'<path d="M15 71V8" stroke="#3f6f5a" stroke-width="1.8"/><g fill="#5b86c2"><path d="M15 12c-5 0-8-3-8-6h16c0 3-3 6-8 6z"/><path d="M15 22c-6 0-9-3-9-7h18c0 4-3 7-9 7z"/><path d="M15 33c-7 0-10-4-10-8h20c0 4-3 8-10 8z"/><path d="M15 44c-7 0-11-4-11-8h22c0 4-4 8-11 8z"/><path d="M15 55c-7 0-11-4-11-8h22c0 4-4 8-11 8z"/></g><path d="M15 70c-6-2-11-6-11-12 4 1 8 4 11 9 3-5 7-8 11-9 0 6-5 10-11 12z" fill="#4f8a5a"/>'],
 [34,56,'<path d="M17 55V8M17 32l-8-9M17 26l8-9" stroke="#6d8a3c" stroke-width="1.8" fill="none" stroke-linecap="round"/><g fill="#e8cfc2"><circle cx="17" cy="8" r="3.6"/><circle cx="11" cy="11" r="3.2"/><circle cx="23" cy="11" r="3.2"/><circle cx="14" cy="4.5" r="2.8"/><circle cx="20" cy="4.5" r="2.8"/><circle cx="8" cy="21" r="3"/><circle cx="5.5" cy="16.5" r="2.5"/><circle cx="26" cy="15" r="3"/><circle cx="28.5" cy="10" r="2.5"/></g>'],
 [30,34,'<ellipse cx="15" cy="19" rx="12" ry="13" fill="#c8402f"/><path d="M15 7v25" stroke="#5a1c12" stroke-width="1.4"/><path d="M8 7c2-5 12-5 14 0z" fill="#2b2420"/><g fill="#2b2420"><circle cx="9" cy="16" r="2.4"/><circle cx="21" cy="16" r="2.4"/><circle cx="9" cy="25" r="2.1"/><circle cx="21" cy="25" r="2.1"/></g><path d="M12 3l-2-2M18 3l2-2" stroke="#2b2420" stroke-width="1.2" stroke-linecap="round"/>'],
 [34,40,'<g fill="#efe6c8"><ellipse cx="9" cy="13" rx="8" ry="5" transform="rotate(-30 9 13)"/><ellipse cx="25" cy="13" rx="8" ry="5" transform="rotate(30 25 13)"/></g><ellipse cx="17" cy="24" rx="7" ry="11" fill="#e2a72e"/><path d="M10.5 21h13M10.5 27h13" stroke="#3a2a10" stroke-width="2.6"/><circle cx="17" cy="12" r="4" fill="#3a2a10"/>'],
 [44,34,'<path d="M22 17C14 3 2 2 3 10c1 6 9 9 19 7zM22 17C30 3 42 2 41 10c-1 6-9 9-19 7z" fill="#e58a3a"/><path d="M22 18C15 22 9 30 13 32c4 1 7-6 9-14zM22 18c7 4 13 12 9 14-4 1-7-6-9-14z" fill="#d06d2a"/><path d="M22 8v24" stroke="#3a2418" stroke-width="2.4" stroke-linecap="round"/>'],
 [26,40,'<ellipse cx="13" cy="21" rx="10" ry="16" fill="#8f8f98"/><path d="M4 13h18M3 18h20M3 23h20M3 28h20M5 33h16" stroke="#6d6d76" stroke-width="1.4"/><path d="M9 6C7 3 5 3 3 4M17 6c2-3 4-3 6-2" stroke="#6d6d76" stroke-width="1.3" fill="none" stroke-linecap="round"/>'],
 [32,30,'<path d="M3 28c1-12 8-20 15-20s12 6 12 20z" fill="#b8ad97"/><path d="M18 9c0-5 4-8 9-8-1 5-4 8-9 8z" fill="#7f9a4a"/>'],
 [28,58,'<path d="M14 57V6M14 44c-5-2-8-6-8-10M14 44c5-2 8-6 8-10" stroke="#8c7a3a" stroke-width="1.4" fill="none" stroke-linecap="round"/><g fill="#c9a24a"><ellipse cx="14" cy="6" rx="3" ry="6"/><ellipse cx="9" cy="16" rx="2.6" ry="6" transform="rotate(-25 9 16)"/><ellipse cx="19" cy="16" rx="2.6" ry="6" transform="rotate(25 19 16)"/><ellipse cx="9" cy="28" rx="2.6" ry="6" transform="rotate(-25 9 28)"/><ellipse cx="19" cy="28" rx="2.6" ry="6" transform="rotate(25 19 28)"/></g>']];
const [OAK,WILLOW,SAGE,ACORN,TOYON,POPPY,LUPINE,BUCK,LADY,BEE,BFLY,PILL,ROCK,GRASS]=DECO.map((_,i)=>i);
const svgOf=(i,edge)=>{const [w,h,b]=DECO[i];return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -5 ${w+10} ${h+10}" width="${(w+10)*3}" height="${(h+10)*3}">${edge?`<g style="stroke:#fff;stroke-width:7;stroke-linejoin:round;stroke-linecap:round">${b.replace(/ stroke(-width)?="[^"]*"/g,"").replace(/fill="none"/g,'fill="#fff"')}</g>`:""}${b}</svg>`};
const reduce=()=>{try{return matchMedia("(prefers-reduced-motion:reduce)").matches}catch(e){return false}};
const FONT=(s,w)=>`${w||700} ${s}px ui-rounded,"SF Pro Rounded","Nunito","Varela Round",system-ui,sans-serif`;
const imgs={};const load=u=>imgs[u]||(imgs[u]=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u}));
const deco=i=>load("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svgOf(i,true)));
const back=t=>t<=0?0:t>=1?1:1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2);

/* ---------- the map underneath: the app's own vector style in softer colors */
const TINT={bg:"#dfecb9",res:"#e6efca",urb:"#e9ebd3",cam:"#e6edc6",park:"#c3e29f",farm:"#e8e6b0",grass:"#cce7a2",wood:"#a0d38c",wet:"#b5e0cf",sand:"#f2e4bd",water:"#a3daef",ww:"#8fd0ea",bld:"#f4ead6",rdc:"#e2dbbd",rd:"#fffcf2",path:"#dcbf92"};
function style(){const st=H().style();for(const l of st.layers){const c=TINT[l.id];if(!c)continue;const k=l.type+"-color";if(l.paint&&l.paint[k])l.paint[k]=c}return st}
function bounds(R){const all=R.path.concat(R.pts.filter(p=>p.la!=null).map(p=>[p.la,p.lo]));if(!all.length)return null;let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const [la,lo] of all){a=Math.min(a,la);b=Math.max(b,la);c=Math.min(c,lo);d=Math.max(d,lo)}
  const pa=Math.max(0,.0014-(b-a))/2,po=Math.max(0,.0017-(d-c))/2;return [[c-po,a-pa],[d+po,b+pa]]}
const merc=la=>Math.log(Math.tan(Math.PI/4+la*Math.PI/360));
function flat(R){const B=bounds(R);if(!B)return null;const [[c,a],[d,b]]=B,P=130,k=Math.PI/180,sc=Math.min((S-2*P)/((d-c)*k),(S-2*P)/(merc(b)-merc(a))),cx=(c+d)/2,cy=(merc(a)+merc(b))/2;return {img:null,proj:p=>[S/2+(p[1]-cx)*k*sc,S/2-(merc(p[0])-cy)*sc]}}
const BASE=new WeakMap();
function base(R){if(!BASE.has(R))BASE.set(R,base0(R));return BASE.get(R)}
async function base0(R){const F=flat(R);if(!F||navigator.onLine===false&&!window.maplibregl)return F;if(!(await H().lib()))return F;
  return await new Promise(res=>{const box=document.createElement("div");box.style.cssText=`position:fixed;left:-${S+60}px;top:0;width:${S}px;height:${S}px`;document.body.appendChild(box);let m,done=false,err=0;
    const fin=ok=>{if(done)return;done=true;let out=F;try{if(ok){const cv=document.createElement("canvas");cv.width=cv.height=S;cv.getContext("2d").drawImage(m.getCanvas(),0,0,S,S);const L=new Map(),pr=p=>{const q=m.project([p[1],p[0]]);return [q.x,q.y]};for(const p of R.path)L.set(p[0]+","+p[1],pr(p));for(const p of R.pts)if(p.la!=null)L.set(p.la+","+p.lo,pr([p.la,p.lo]));out={img:cv,proj:p=>L.get(p[0]+","+p[1])||F.proj(p)}}}catch(e){out=F}try{m.remove()}catch(e){}box.remove();res(out)};
    try{m=new maplibregl.Map({container:box,style:style(),bounds:bounds(R),fitBoundsOptions:{padding:130},interactive:false,attributionControl:false,preserveDrawingBuffer:true,pixelRatio:1,fadeDuration:0});const ready=()=>m.loaded()&&m.areTilesLoaded();m.on("error",()=>{if(++err===1)setTimeout(()=>fin(ready()),700)});m.once("idle",()=>fin(err<3));setTimeout(()=>fin(ready()),6000)}catch(e){fin(false)}})}
function ground(x,b){if(b&&b.img){x.drawImage(b.img,0,0);return}
  x.fillStyle="#d5e8ad";x.fillRect(0,0,S,S);let h=7;const rnd=()=>(h=(h*16807)%2147483647)/2147483647;
  for(let i=0;i<26;i++){x.fillStyle=i%2?"#c9e19c":"#deedbd";x.beginPath();x.ellipse(rnd()*S,rnd()*S,50+rnd()*120,30+rnd()*70,rnd()*3,0,7);x.fill()}
  x.strokeStyle="#a9cb79";x.lineWidth=5;x.lineCap="round";for(let i=0;i<70;i++){const a=rnd()*S,c=rnd()*S;x.beginPath();x.moveTo(a-9,c-12);x.lineTo(a,c);x.lineTo(a+2,c-17);x.moveTo(a,c);x.lineTo(a+11,c-10);x.stroke()}}

/* ---------- plan: evenly spaced dots, and where along them each find happened */
function plan(R,b){const raw=R.path.map(p=>({p:b.proj(p),t:p[2]||0,f:p[3]?1:0}));const V=[];for(const q of raw){const l=V[V.length-1];if(l&&!q.f&&Math.hypot(q.p[0]-l.p[0],q.p[1]-l.p[1])<7){l.t2=q.t;continue}V.push(q)}
  const Q=V.map((q,i)=>i&&i<V.length-1&&!q.f&&!V[i+1].f?{...q,p:[(V[i-1].p[0]+2*q.p[0]+V[i+1].p[0])/4,(V[i-1].p[1]+2*q.p[1]+V[i+1].p[1])/4]}:q);
  let len=0;const cum=[0];for(let i=1;i<Q.length;i++){len+=Math.hypot(Q[i].p[0]-Q[i-1].p[0],Q[i].p[1]-Q[i-1].p[1]);cum.push(len)}
  const step=Math.max(25,len/300),dots=[];if(Q.length){let j=1;const n=Math.max(0,Math.round(len/step));for(let k=0;k<=n;k++){const d=n?len*k/n:0;while(j<Q.length-1&&cum[j]<d)j++;const a=Q[j-1]||Q[0],c=Q[j]||a,s=c===a?0:(d-cum[j-1])/Math.max(1e-6,cum[j]-cum[j-1]);dots.push({x:a.p[0]+(c.p[0]-a.p[0])*s,y:a.p[1]+(c.p[1]-a.p[1])*s,f:c.f&&c!==a?1:0})}}
  const timed=Q.length>1&&Q.every(q=>q.t);
  const pts=R.pts.filter(p=>p.la!=null).map((p,i)=>{const [x,y]=b.proj([p.la,p.lo]);let k=0;
    if(timed&&p.t){let d=len;if(p.t<=Q[0].t)d=0;else for(let i=1;i<Q.length;i++){const a=Q[i-1].t2||Q[i-1].t;if(p.t<=Q[i].t){d=cum[i-1]+(cum[i]-cum[i-1])*Math.max(0,Math.min(1,(p.t-a)/Math.max(1,Q[i].t-a)));break}}k=len?Math.round(d/len*(dots.length-1)):0}
    else{let m=1e9;dots.forEach((q,i)=>{const d=Math.hypot(q.x-x,q.y-y);if(d<m){m=d;k=i}})}
    return {p,i,x,y,k:Math.max(0,k)}});
  /* bubbles float above their spot and push each other apart so nothing is hidden */
  const n=pts.length,r=n>24?27:n>14?33:n>7?40:46;for(const [i,o] of pts.entries()){o.r=o.p.k==="find"?r:r*.86;o.cx=o.x+(i%3-1)*3;o.cy=o.y-o.r-34;if(o.cy<o.r+16){o.cy=o.y+(i%2)*20;o.cx=o.x+(o.x<S/2?1:-1)*(o.r+60)}}
  const e=dots[dots.length-1];
  for(let it=0;it<170;it++){/* keep the path itself visible */if(it<120)for(const a of pts)for(const q of dots){const dx=a.cx-q.x,dy=a.cy-q.y,d=Math.hypot(dx,dy)||.01,w=a.r+24;if(d<w){const m=(w-d)*.35/d;a.cx+=dx*m;a.cy+=dy*m}}
    for(let i=0;i<n;i++){const a=pts[i];for(let j=i+1;j<n;j++){const c=pts[j];let dx=c.cx-a.cx,dy=c.cy-a.cy,d=Math.hypot(dx,dy)||.01;const w=a.r+c.r+12;if(d<w){const m=(w-d)/2/d;a.cx-=dx*m;a.cy-=dy*m;c.cx+=dx*m;c.cy+=dy*m}}
      if(e){let dx=a.cx-e.x,dy=a.cy-e.y,d=Math.hypot(dx,dy)||.01;const w=a.r+48;if(d<w){a.cx+=dx/d*(w-d);a.cy+=dy/d*(w-d)}}
      a.cx=Math.max(a.r+16,Math.min(S-a.r-16,a.cx));a.cy=Math.max(a.r+16,Math.min(S-a.r-60,a.cy))}}
  /* a new color from each stop on; stops close together share one */
  const ks=[...new Set(pts.map(o=>o.k))].sort((a,c)=>a-c);let c=0,last=0,q=0;dots.forEach((o,i)=>{while(q<ks.length&&ks[q]<i){if(ks[q]-last>=10&&dots.length-ks[q]>=10){c++;last=ks[q]}q++}o.c=c});
  return {dots,pts,len}}
/* when each dot and each find appears: the trail runs on without stopping, finds pop up as it passes them */
function timing(P){const N=P.dots.length,per=N>1?Math.max(17,Math.min(60,5200/N)):0,ord=P.pts.slice().sort((a,b)=>a.k-b.k||(a.p.t||0)-(b.p.t||0)),hold=ord.length?Math.min(200,2400/ord.length):0;
  let t=350,j=0;P.dots.forEach((d,i)=>{d.t=t;t+=per;while(j<ord.length&&ord[j].k<=i){ord[j].t=t;t+=hold;j++}});while(j<ord.length){ord[j].t=t;t+=hold;j++}P.ord=ord;P.end=t+380;P.total=P.end+500;return P}

/* ---------- drawing */
/* the trail is a line of little flowers: each pops in as a green bud, then opens. One color runs from stop to stop, then the next color starts */
const PET=["#f28a3a","#f5c43c","#8f78d8","#ee86ad","#ffffff"];
function flower(x,X,Y,c,s,turn){if(s<=0)return;x.save();x.translate(X,Y);x.rotate(turn||0);x.scale(s,s);const w=c==="#ffffff";for(const [R,f] of [[7.6,w?"#8fae7c":"#fff"],[5.2,c]]){x.fillStyle=f;for(let i=0;i<5;i++){const a=i*1.2566-1.57;x.beginPath();x.arc(Math.cos(a)*6.4,Math.sin(a)*6.4,w&&R>6?6.6:R,0,7);x.fill()}}x.fillStyle=c==="#f5c43c"?"#c9782b":"#f7c744";x.beginPath();x.arc(0,0,4.2,0,7);x.fill();x.restore()}
function bud(x,d,s){if(s<=0)return;x.beginPath();x.arc(d.x,d.y,9*s,0,7);x.fillStyle="#fff";x.fill();x.beginPath();x.arc(d.x,d.y,6*s,0,7);x.fillStyle="#5fa653";x.fill()}
function dot(x,d,i,ms){if(d.f){const s=back(ms/220);if(s<=0)return;x.beginPath();x.arc(d.x,d.y,8*s,0,7);x.fillStyle="#fff";x.fill();x.lineWidth=3*s;x.strokeStyle="#7fb069";x.stroke();return}
  if(ms<150)bud(x,d,back(ms/130));else{const k=(ms-150)/300;if(k<.5)bud(x,d,1);flower(x,d.x,d.y,PET[(d.c||0)%5],back(k)*(1.04+(i%3)*.08),i*.9+(1-Math.min(1,k))*-1.2)}}
function startMark(x,d){x.beginPath();x.arc(d.x,d.y,21,0,7);x.fillStyle="#fff";x.fill();x.beginPath();x.arc(d.x,d.y,13,0,7);x.fillStyle="#4d9a58";x.fill()}
function check(x,d,t){const s=back(Math.min(1,t/.55));if(s<=0)return;x.save();x.translate(d.x,d.y);x.scale(s,s);x.beginPath();x.arc(0,0,42,0,7);x.fillStyle="#fff";x.fill();x.beginPath();x.arc(0,0,34,0,7);x.fillStyle="#4d9a58";x.fill();const k=Math.max(0,Math.min(1,(t-.35)/.4));if(k>0){x.strokeStyle="#fff";x.lineWidth=9;x.lineCap=x.lineJoin="round";x.beginPath();x.moveTo(-16,1);const a=Math.min(1,k/.4);x.lineTo(-16+11*a,1+12*a);if(k>.4){const b=(k-.4)/.6;x.lineTo(-5+22*b,13-25*b)}x.stroke()}x.restore()}
const CH=[null,["#b57d47","#7a4f26","#e3b27a"],["#b4c0cb","#6c7a88","#edf2f6"],["#f0bf3a","#a87b12","#fff0a8"]];
function chest(x,r,tier){const C=CH[tier]||CH[1],w=r*1.5,h=r*1.15;x.fillStyle=C[0];x.strokeStyle=C[1];x.lineWidth=r*.09;x.lineJoin="round";x.beginPath();x.roundRect(-w/2,-h*.1,w,h*.62,r*.12);x.fill();x.stroke();x.beginPath();x.moveTo(-w/2,-h*.1);x.quadraticCurveTo(-w/2,-h*.6,0,-h*.6);x.quadraticCurveTo(w/2,-h*.6,w/2,-h*.1);x.closePath();x.fill();x.stroke();x.fillStyle=C[2];x.beginPath();x.roundRect(-r*.15,-h*.2,r*.3,r*.32,r*.06);x.fill();x.stroke()}
function sign(x,r){x.fillStyle="#8a5f3a";x.fillRect(-r*.09,-r*.5,r*.18,r*1.15);x.fillStyle="#c89560";x.strokeStyle="#8a5f3a";x.lineWidth=r*.08;x.lineJoin="round";x.beginPath();x.moveTo(-r*.62,-r*.55);x.lineTo(r*.38,-r*.55);x.lineTo(r*.68,-r*.26);x.lineTo(r*.38,r*.03);x.lineTo(-r*.62,r*.03);x.closePath();x.fill();x.stroke()}
function stem(x,o,s){if(s<=0)return;x.strokeStyle="#fff";x.lineWidth=7;x.lineCap="round";x.beginPath();x.moveTo(o.x,o.y);x.lineTo(o.x+(o.cx-o.x)*s,o.y+(o.cy-o.y)*s);x.stroke();x.beginPath();x.arc(o.x,o.y,7,0,7);x.fillStyle="#fff";x.fill()}
function bubble(x,o,s,T){if(s<=0)return;const p=o.p,r=o.r;x.save();x.translate(o.x+(o.cx-o.x)*Math.min(1,s),o.y+(o.cy-o.y)*Math.min(1,s));x.scale(s,s);
  x.beginPath();x.arc(0,0,r+6,0,7);x.fillStyle=p.k==="find"&&p.nw?"#f6c23c":"#fff";x.fill();x.save();x.beginPath();x.arc(0,0,r-(p.nw?1:0),0,7);x.clip();
  if(p.k==="find"){const th=T[p.id];if(th)x.drawImage(th.img,th.sx,th.sy,th.cw,th.ch,-r,-r,2*r,2*r);else{x.fillStyle="#9cc98a";x.fillRect(-r,-r,2*r,2*r)}}
  else if(p.k==="stop"){x.fillStyle="#dff0f3";x.fillRect(-r,-r,2*r,2*r);const im=T["s:"+p.img];if(im)x.drawImage(im,-r*.92,-r*.95,r*1.84,r*1.84);else sign(x,r*.85)}
  else{x.fillStyle=p.k==="cache"?"#fdeec4":"#d8efc8";x.fillRect(-r,-r,2*r,2*r);p.k==="cache"?chest(x,r*.8,p.tier):sign(x,r*.85)}x.restore();
  if(p.k==="find"&&p.nw){x.font=FONT(Math.max(15,r*.42),800);const w=x.measureText("NEW").width+r*.42;x.fillStyle="#f6c23c";x.beginPath();x.roundRect(-w/2,r*.66,w,r*.56,r*.28);x.fill();x.fillStyle="#5a3b00";x.textAlign="center";x.textBaseline="middle";x.fillText("NEW",0,r*.66+r*.29);x.textAlign="left";x.textBaseline="alphabetic"}
  x.restore()}
function credit(x){x.font=FONT(19,600);const t="© OpenStreetMap · OpenFreeMap",w=x.measureText(t).width;x.fillStyle="rgba(255,255,255,.75)";x.beginPath();x.roundRect(22,18,w+24,28,14);x.fill();x.fillStyle="#5b6a4d";x.fillText(t,34,38)}
async function thumbs(R){const T={};await Promise.all(R.pts.filter(p=>p.k==="find").map(async p=>{try{T[p.id]=await H().thumb(p.id)}catch(e){}}).concat(R.pts.filter(p=>p.k==="stop").map(async p=>{T["s:"+p.img]=await load(p.img)})));return T}
function still(x,b,P,T){ground(x,b);const D=P.dots;D.forEach((d,i)=>dot(x,d,i,1e4));if(D.length)startMark(x,D[0]);for(const o of P.pts)stem(x,o,1);if(D.length)check(x,D[D.length-1],2);for(const o of P.pts)bubble(x,o,1,T);if(b.img)credit(x)}

/* ---------- soft marimba notes, only when sound effects are on */
function note(n,v,at){try{if(!window.NGS||!NGS.settings.sfx)return;const A=NGS._ctx&&NGS._ctx();if(!A||A.state!=="running")return;const t=A.currentTime+(at||0),k=(NGS.settings.sv==null?.7:NGS.settings.sv)*v,o=A.createOscillator(),q=A.createOscillator(),g=A.createGain(),h=A.createGain();o.frequency.value=440*Math.pow(2,(n-69)/12);q.frequency.value=o.frequency.value*4;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(k,t+.006);g.gain.exponentialRampToValueAtTime(.0004,t+.38);h.gain.setValueAtTime(.25,t);h.gain.exponentialRampToValueAtTime(.001,t+.07);o.connect(g);q.connect(h);h.connect(g);g.connect(A.destination);o.start(t);q.start(t);o.stop(t+.4);q.stop(t+.4)}catch(e){}}
const PENTA=[60,62,64,67,69,72,74,76,79,81];

/* ---------- the show */
const label=p=>p.k==="cache"?p.n:p.k==="mark"?`Marker: ${p.n}`:p.n;
function play(R,d,P,b,T,quick,onEnd){const cv=d.querySelector("#nwMap"),cap=d.querySelector("#nwCap"),num=d.querySelector("#nwNum");if(!cv)return;const x=cv.getContext("2d");const run=d._run=(d._run||0)+1;
  const lay=document.createElement("canvas");lay.width=lay.height=S;const l=lay.getContext("2d");ground(l,b);if(P.dots.length)startMark(l,P.dots[0]);
  let done=0,heard=0,said=-1,ended=false;const N=P.dots.length,t0=performance.now();
  const finish=()=>{if(ended)return;ended=true;still(x,b,P,T);num.textContent=R.steps.toLocaleString();cap.textContent=R.pts.length?"All your stops from this walk":"Walk finished";cap.classList.remove("pop");onEnd&&onEnd()};
  if(quick){finish();return}d._skip=()=>{if(d._run===run&&!ended){d._run++;finish()}};
  let lit=0;const frame=now=>{if(!document.body.contains(cv)||d._run!==run)return;const t=now-t0;
    while(done<N&&t-P.dots[done].t>470){dot(l,P.dots[done],done,1e4);if(done===0)startMark(l,P.dots[0]);done++}
    x.drawImage(lay,0,0);let head=-1;for(let i=done;i<N&&P.dots[i].t<=t;i++)dot(x,P.dots[i],i,t-P.dots[i].t)
    while(lit<N&&P.dots[lit].t<=t){if(lit%4===0)note(PENTA[(lit/4|0)%5],.045);lit++}head=lit-1;
    if(done===0&&N)startMark(x,P.dots[0]);
    const shown=P.ord.filter(o=>o.t<=t);for(const o of shown)stem(x,o,Math.min(1,(t-o.t)/160));if(t>=P.end&&N)check(x,P.dots[N-1],(t-P.end)/500*1.1);
    for(const o of shown)bubble(x,o,back((t-o.t)/340),T);
    if(shown.length>heard){heard=shown.length;const o=shown[heard-1];note(PENTA[5+heard%5],.12);if(o.p.nw)note(PENTA[5+heard%5]+7,.09,.09);cap.textContent=label(o.p)+(o.p.nw?" is new!":"");cap.classList.remove("pop");void cap.offsetWidth;cap.classList.add("pop")}
    if(b.img)credit(x);num.textContent=Math.round(R.steps*Math.max(0,Math.min(1,N>1?(head+1)/N:t/P.end))).toLocaleString();
    if(t>=P.end&&said<0){said=1;[72,76,79,84].forEach((n,i)=>note(n,.11,i*.08));try{NGS.haptic("right")}catch(e){}}
    if(t>=P.total+250){finish();return}requestAnimationFrame(frame)};requestAnimationFrame(frame)}

function css(){if(document.getElementById("nwCss"))return;const s=document.createElement("style");s.id="nwCss";s.textContent=`
.wrcard.nw{--ink:#2f4a30;--muted:#62775c;--surface:#fffdf4;--surface2:#eef5dc;--line:#dbe6c4;--accent:#3f8a4c;color:#2f4a30;color-scheme:light;padding:0;background:linear-gradient(180deg,#cdeefa 0,#e6f6ea 150px,#f7f8e2 330px,#fbf8ea 100%);font-family:ui-rounded,"SF Pro Rounded","Nunito","Varela Round",system-ui,sans-serif;overflow-x:hidden;position:relative}
.nwsky{position:relative;height:112px;overflow:hidden;text-align:center;padding-top:16px;box-sizing:border-box}.nwsky>svg{position:absolute;left:0;bottom:-1px;width:100%;height:100%}.nwsky h3{position:relative;margin:0;font-size:27px;line-height:1.1;font-weight:800;color:#2c5a36;letter-spacing:-.2px}.nwsky small{position:relative;font-size:14px;font-weight:600;color:#47704a}
.nwx{position:absolute;right:10px;top:10px;z-index:3;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.8);color:#2c5a36;font-size:18px;font-weight:800;cursor:pointer}
.nwin{padding:0 14px 10px}.nwmap{position:relative;margin:-22px 0 0;border:7px solid #fff;border-radius:28px;background:#d5e8ad;box-shadow:0 5px 0 #d3deb4,0 10px 22px rgba(70,100,50,.18);cursor:pointer}.nwmap canvas{display:block;width:100%;height:auto;aspect-ratio:1;border-radius:21px}
.nwcount{position:absolute;left:50%;bottom:-20px;transform:translateX(-50%);white-space:nowrap;z-index:3;box-shadow:0 3px 0 #d3deb4;background:#fff;border-radius:999px;padding:4px 18px;font-size:15px;font-weight:700;color:#4a6b45}.nwcount b{font-size:22px;font-weight:800;color:#d9652a;font-variant-numeric:tabular-nums}
.nwst{position:absolute;pointer-events:none;z-index:2}.nwst svg{width:100%;height:100%;display:block;overflow:visible}
.nwcap{min-height:24px;margin:26px 0 9px;text-align:center;font-size:17px;font-weight:700;color:#3b6b3e}.nwcap.pop{animation:nwPop .4s cubic-bezier(.2,1.6,.4,1)}@keyframes nwPop{0%{transform:scale(.7);opacity:0}100%{transform:none;opacity:1}}
.nw .wstats{display:grid;grid-template-columns:1fr 1fr 1.3fr 1fr;gap:7px;margin:0 0 12px}.nw .wstats span{background:#fff;border:0;border-radius:18px;box-shadow:0 3px 0 #dfe8c6;padding:10px 4px;text-align:center;font-size:13px;font-weight:600;color:#62775c;display:block}.nw .wstats b{display:block;font-size:19px;line-height:1.2;font-weight:800;color:#2f5f38;white-space:nowrap}.nw .wstats b[data-f=dur]{font-size:17px;line-height:23px}
.nwse{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:2px 4px 12px;font-size:15px}.nwse div{display:flex;gap:9px;align-items:flex-start;min-width:0}.nwse i{flex:none;width:22px;height:22px;border-radius:50%;background:#4d9a58;border:4px solid #fff;box-sizing:border-box;box-shadow:0 1px 3px rgba(60,90,40,.3)}.nwse i.e{display:grid;place-items:center;border-width:2px}.nwse small{display:block;font-size:13px;color:#62775c}.nwse b{overflow-wrap:anywhere}
.nw h4{margin:16px 4px 9px;font-size:17px;font-weight:800;color:#2f5f38}.nwgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 8px;align-items:start}.nwgrid button,.nwgrid div{border:0;background:none;padding:0;font:inherit;color:inherit;text-align:center;min-width:0}.nwgrid button{cursor:pointer;display:block;width:100%}
.nwgrid b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;line-height:1.2;font-weight:700}.nwgrid small{display:block;font-size:12.5px;color:#62775c;margin-top:2px}
.nwgrid .nwgot{color:#3f7a48;font-weight:700}
.nwph{display:grid;place-items:center;width:74px;height:74px;box-sizing:border-box;margin:0 auto 6px;border-radius:50%;border:5px solid #fff;background-color:#fdeec4;background-size:1000% 1000%;box-shadow:0 2px 6px rgba(70,100,50,.25)}.nwph.nw1{border-color:#f6c23c}.nwph.mark{background-color:#d8efc8}.nwph canvas{width:56px;height:56px}
.nwfact{margin:12px 4px 0;font-size:15px;line-height:1.45}.nwgap{margin:10px 4px 0;font-size:13.5px;line-height:1.4;color:#62775c}.nwgap i{display:inline-block;width:9px;height:9px;border-radius:50%;border:3px solid #7fb069;background:#fff;margin-right:6px;box-sizing:content-box;vertical-align:-3px}
.nwact{position:sticky;bottom:0;display:flex;gap:8px;padding:10px 14px calc(12px + env(safe-area-inset-bottom));background:#fbf8ea;border-top:2px solid #e8edd0;z-index:4}.nwact button{min-height:48px;border-radius:24px;border:0;font:inherit;font-size:16px;font-weight:800;cursor:pointer;padding:0 16px;background:#e7f0d2;color:#2f5f38}.nwact .go{flex:1;background:#4d9a58;color:#fff;box-shadow:0 4px 0 #38773f}.nwact .go:active{transform:translateY(3px);box-shadow:0 1px 0 #38773f}
.nw .wrstamps{position:relative}.nw button.wrstamp{border:0;background:none;font:inherit;color:inherit;cursor:pointer;border-radius:0;box-shadow:none}
.nwbd{position:absolute;z-index:6;box-sizing:border-box;width:min(250px,100%);background:#2f5f38;color:#fff;border-radius:18px;padding:11px 15px 12px;text-align:center;font-size:15px;line-height:1.35;box-shadow:0 6px 16px rgba(50,80,40,.35);cursor:pointer;animation:nwBd .28s cubic-bezier(.2,1.5,.4,1)}.nwbd b{display:block;font-size:15px;font-weight:800;color:#ffe08a}.nwbd i{position:absolute;bottom:-7px;width:16px;height:16px;margin-left:-8px;background:#2f5f38;transform:rotate(45deg);border-radius:3px}@keyframes nwBd{0%{transform:scale(.7) translateY(12px);opacity:0}100%{transform:none;opacity:1}}
.nwpast{display:grid;gap:6px}.nwpast button{display:flex;align-items:center;gap:10px;min-height:48px;width:100%;text-align:left;font:inherit;color:inherit;background:var(--surface2);border:0;border-radius:14px;padding:8px 12px;cursor:pointer}.nwpast small{display:block;color:var(--muted)}.nwpast .chev{margin-left:auto}
@media (prefers-reduced-motion:reduce){.nwcap.pop,.nwbd{animation:none}}`;document.head.appendChild(s)}
const st=(i,css)=>`<span class="nwst" aria-hidden="true" style="${css}">${svgOf(i,true)}</span>`;
const SKY=`<svg viewBox="0 0 390 112" preserveAspectRatio="none" aria-hidden="true"><circle cx="48" cy="34" r="19" fill="#ffd96b"/><g fill="#fff"><path d="M300 40c0-9 12-12 17-5 5-9 21-7 21 4 9-1 12 11 3 12h-38c-9 0-10-10-3-11z"/></g><path d="M0 92c60-34 120-30 190-8s140 10 200-14v42H0z" fill="#bfe0a0"/><path d="M0 104c70-22 150-6 220-8s120-16 170-6v22H0z" fill="#a5d185"/></svg>`;
const esc=s=>H().esc(s);
function paintPh(d){d.querySelectorAll("canvas[data-pk]").forEach(c=>{const x=c.getContext("2d");x.translate(56,56);c.dataset.pk==="cache"?chest(x,42,+c.dataset.tier):sign(x,44)})}
function open(R,replay){css();const h=H(),C=h.counts(R),got=(R.clues||[]).filter(c=>c.st==="got").length;const d=document.createElement("div");d.id="wrBg";d.className="wrbg";
  const has=R.path.length>0||R.pts.some(p=>p.la!=null);
  const cell=p=>{if(p.k==="find"){const s=h.D.sp[p.id];let sty="";if(s&&s.ph&&s.ph.t!=null){const [bg,pos]=h.thumbPos(s.ph.t);sty=`background-image:${bg};background-position:${pos}`}return `<button data-nwsp="${p.id}"><span class="nwph${p.nw?" nw1":""}" style="${esc(sty)}"></span><b>${esc(p.n)}</b><small>${p.nw?"New! ":""}${h.time(p.t)}</small></button>`}
    if(p.k==="stop")return `<div><span class="nwph" style="background:#dff0f3"><img alt="" src="${esc(p.img)}" width="60" height="60"></span><b>${esc(p.n)}</b><small>${p.sub?esc(p.sub):h.time(p.t)}</small></div>`;
    return `<div><span class="nwph ${p.k==="mark"?"mark":""}"><canvas data-pk="${p.k}" data-tier="${p.tier||0}" width="112" height="112"></canvas></span><b>${esc(p.n)}</b>${p.k==="cache"?`<small class="nwgot">Rewards claimed</small>${p.sub&&p.sub!=="Nothing else inside"?`<small>${esc(p.sub)}</small>`:""}`:`<small>${p.sub?esc(p.sub):h.time(p.t)}</small>`}</div>`};
  const holes=R.path.some(p=>p[3]);
  d.innerHTML=`<div class="wrcard nw" role="dialog" aria-label="Walk recap"><button class="nwx" id="wrX" aria-label="Close" data-noicon>✕</button><div class="nwsky">${SKY}<h3>Walk recap</h3><small>${new Date(R.t0).toLocaleDateString([],{weekday:"long",month:"long",day:"numeric"})}</small></div><div class="nwin">
   ${has?`<div class="nwmap" id="nwMapBox" role="img" aria-label="Your route, with ${C.f} species found"><canvas id="nwMap" width="${S}" height="${S}"></canvas><div class="nwcount"><b id="nwNum">0</b> steps</div>${st(POPPY,"left:-9px;bottom:-14px;width:34px;height:62px;transform:rotate(-12deg)")}${st(LUPINE,"left:18px;bottom:-16px;width:26px;height:58px;transform:rotate(7deg)")}${st(BFLY,"right:-6px;top:-16px;width:46px;height:36px;transform:rotate(14deg)")}</div>`:`<span id="nwNum" hidden></span>`}
   <div class="nwcap" id="nwCap" aria-live="polite">${has?"Drawing your walk…":"No GPS route for this walk"}</div>
   <div class="wstats"><span><b data-cu="${R.steps}">0</b>steps</span><span><b data-cu="${R.m/1000}" data-f="km">0.00</b>km</span><span><b data-cu="${Math.round((R.t1-R.t0)/6e4)}" data-f="dur">0 min</b>time</span><span><b data-cu="${R.xp}" data-f="xp">+0</b>XP</span></div><div id="wrLand"></div>
   <div class="nwse"><div><i></i><span><small>Started ${h.time(R.t0)}</small><b>${esc(R.pl0)}</b></span></div><div><i class="e"><svg viewBox="0 0 12 12" width="11" height="11"><path d="M2 6.5l2.6 2.6L10 3.4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></i><span><small>Finished ${h.time(R.t1)}</small><b>${esc(R.pl1)}</b></span></div></div>
   ${R.pts.length?`<h4>Along the way</h4><div class="nwgrid">${R.pts.map(cell).join("")}</div>`:`<p class="nwfact">No finds or markers on this walk.</p>`}
   ${R.hab||(R.clues||[]).length?`<p class="nwfact">${R.hab?`Most of your time was in <b>${esc(R.hab)}</b> (${h.dur(R.habMs)}). `:""}${(R.clues||[]).length?`You spotted ${got} of ${R.clues.length} trail clue${R.clues.length===1?"":"s"}.`:""}</p>`:""}
   ${holes?`<p class="nwgap"><i></i>Green rings mark parts filled in as a straight line, because the app wasn't on screen or GPS dropped out.</p>`:""}
   ${window.NGN&&NGN.walkNotes?NGN.walkNotes(R.t0,R.t1):""}</div>
   <div class="nwact"><button class="go" id="wrSnap">Save picture</button>${has?`<button id="nwAgain">Replay</button>`:""}<button id="wrDone">Done</button></div></div>`;
  document.body.appendChild(d);paintPh(d);const $=q=>d.querySelector(q);$("#wrX").onclick=$("#wrDone").onclick=()=>h.close();d.addEventListener("click",e=>{if(e.target===d)h.close();const b=e.target.closest("[data-nwsp]");if(b&&window.fjCard)fjCard(+b.dataset.nwsp)});$("#wrSnap").onclick=()=>snap(R,$("#wrSnap"));
  let first=true;const stats=()=>{if(!first)return;first=false;h.show(replay?Object.assign({},R,{rec:[],t0:Infinity}):R,d)};
  if(!has){stats();return}
  const x=$("#nwMap").getContext("2d");ground(x,null);
  Promise.all([base(R),thumbs(R)]).then(([b,T])=>{if(!document.body.contains(d))return;const P=timing(plan(R,b));const go=q=>{$("#nwCap").textContent="Drawing your walk…";play(R,d,P,b,T,q,stats)};go(reduce());$("#nwMapBox").onclick=()=>d._skip&&d._skip();$("#nwAgain").onclick=()=>{$(".wrcard").scrollTo({top:0,behavior:reduce()?"auto":"smooth"});go(false)}}).catch(e=>{console.error(e);stats()})}

/* ---------- the picture to save or share */
async function picture(R){const W=1080,HH=1640,h=H(),C=h.counts(R),cv=document.createElement("canvas");cv.width=W;cv.height=HH;const x=cv.getContext("2d");const [b,T]=await Promise.all([base(R),thumbs(R)]);
  const g=x.createLinearGradient(0,0,0,HH);g.addColorStop(0,"#c3eafa");g.addColorStop(.35,"#e6f6ea");g.addColorStop(1,"#f4f6d8");x.fillStyle=g;x.fillRect(0,0,W,HH);
  x.fillStyle="#ffd96b";x.beginPath();x.arc(940,120,62,0,7);x.fill();x.fillStyle="#fff";for(const [X,Y,s] of [[720,96,1]]){x.beginPath();x.arc(X,Y,34*s,0,7);x.arc(X+44*s,Y-20*s,44*s,0,7);x.arc(X+94*s,Y,36*s,0,7);x.roundRect(X-30*s,Y,156*s,34*s,17*s);x.fill()}
  x.fillStyle="#b7dd97";x.beginPath();x.moveTo(0,1480);x.bezierCurveTo(260,1370,520,1440,700,1470);x.bezierCurveTo(860,1495,990,1440,1080,1400);x.lineTo(1080,HH);x.lineTo(0,HH);x.fill();x.fillStyle="#98ca79";x.beginPath();x.moveTo(0,1560);x.bezierCurveTo(300,1490,640,1570,1080,1510);x.lineTo(1080,HH);x.lineTo(0,HH);x.fill();
  x.fillStyle="#2c5a36";x.font=FONT(76,800);x.fillText("My nature walk",70,136);x.font=FONT(36,600);x.fillStyle="#47704a";x.fillText(new Date(R.t0).toLocaleDateString([],{weekday:"long",month:"long",day:"numeric",year:"numeric"}),72,190);
  const fit=(t,w)=>{let s=t;while(x.measureText(s).width>w&&s.length>3)s=s.slice(0,-1);return s===t?t:s.trim()+"…"};
  const X=80,Y=232,Z=920;x.fillStyle="#c9d9a4";x.beginPath();x.roundRect(X-16,Y-4,Z+32,Z+32,66);x.fill();x.fillStyle="#fff";x.beginPath();x.roundRect(X-16,Y-16,Z+32,Z+32,66);x.fill();
  if(b){const m=document.createElement("canvas");m.width=m.height=S;still(m.getContext("2d"),b,plan(R,b),T);x.save();x.beginPath();x.roundRect(X,Y,Z,Z,52);x.clip();x.drawImage(m,X,Y,Z,Z);x.restore()}else{x.save();x.beginPath();x.roundRect(X,Y,Z,Z,52);x.clip();x.translate(X,Y);x.scale(Z/S,Z/S);ground(x,null);x.restore()}
  const stat=[[R.steps.toLocaleString(),"steps"],[(R.m/1000).toFixed(2),"km"],[h.dur(R.t1-R.t0),"time"],[String(C.nw),"new species"]];stat.forEach((s,i)=>{const X=64+i*242;x.fillStyle="#d8e3b8";x.beginPath();x.roundRect(X,1204,226,140,38);x.fill();x.fillStyle="#fff";x.beginPath();x.roundRect(X,1196,226,140,38);x.fill();x.textAlign="center";x.fillStyle=i?"#2f5f38":"#d9652a";let f=52;x.font=FONT(f,800);while(x.measureText(s[0]).width>200)x.font=FONT(--f,800);x.fillText(s[0],X+113,1264);x.font=FONT(28,600);x.fillStyle="#62775c";x.fillText(s[1],X+113,1308);x.textAlign="left"});
  x.font=FONT(32,700);x.fillStyle="#2f5f38";const line=[];if(C.f)line.push(`${C.f} species found`);if(C.cc)line.push(`${C.cc} cache${C.cc===1?"":"s"}`);if(C.st)line.push(`${C.st} map stop${C.st===1?"":"s"}`);if(C.mk)line.push(`${C.mk} new marker${C.mk===1?"":"s"}`);if(line.length)x.fillText(line.join("  ·  "),72,1400);
  const put=async(i,cx,by,hh,a)=>{const im=await deco(i);if(!im)return;const w=hh*im.width/im.height;x.save();x.translate(cx,by);x.rotate(a||0);x.drawImage(im,-w/2,-hh,w,hh);x.restore()};
  await put(POPPY,70,1190,170,-.16);await put(BFLY,1010,268,96,.25);await put(SAGE,640,1600,150,-.06);await put(LUPINE,735,1606,176,.05);await put(BUCK,1010,1600,150,.05);await put(POPPY,930,1612,150,-.06);
  await put(LADY,838,1608,92,.3);
  x.fillStyle="#2c5a36";x.font=FONT(40,800);x.fillText("Native Guide",72,1596);x.font=FONT(28,600);x.fillText(fit(R.pl1,480),72,1552);return cv}
async function snap(R,btn){const t=btn.textContent;btn.disabled=true;btn.textContent="Making picture…";try{const cv=await picture(R);const b=await new Promise(r=>cv.toBlob(r,"image/png"));if(!b)throw 0;const d=new Date(R.t0),name=`walk-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}.png`,file=new File([b],name,{type:"image/png"});
    if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:"My nature walk"});return}catch(e){if(e&&e.name==="AbortError")return;
      /* the phone wants a fresh tap when the picture took a while: keep it ready for the next one */if(e&&e.name==="NotAllowedError"){btn.disabled=false;btn.textContent="Tap to share picture";btn.onclick=async()=>{try{await navigator.share({files:[file],title:"My nature walk"})}catch(x){}btn.textContent=t;btn.onclick=()=>snap(R,btn)};return}}}
    const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);H().toast("📷","Picture saved",name)}
  catch(e){console.error(e);H().toast("📷","Couldn't make the picture","Try again in a moment.")}finally{if(btn.disabled){btn.disabled=false;btn.textContent=t}}}

/* ---------- tap an earned badge: a bubble says what it was for; any other tap closes it */
document.addEventListener("click",e=>{const t=e.target;if(!t||!t.closest)return;const old=document.querySelector(".nwbd"),s=t.closest(".nw .wrstamp[data-desc]"),same=old&&old._for===s;if(old){old._for&&old._for.setAttribute("aria-expanded","false");old.remove()}if(!s||same)return;
  const row=s.parentNode,o=document.createElement("div");o.className="nwbd";o.setAttribute("role","status");o._for=s;const b=document.createElement("b"),p=document.createElement("span"),i=document.createElement("i");b.textContent=s.dataset.n;p.textContent=s.dataset.desc;o.append(b,p,i);row.appendChild(o);s.setAttribute("aria-expanded","true");
  const mid=s.offsetLeft+s.offsetWidth/2,w=o.offsetWidth,l=Math.max(0,Math.min(row.clientWidth-w,mid-w/2));o.style.left=l+"px";o.style.top=s.offsetTop-o.offsetHeight-10+"px";i.style.left=Math.max(20,Math.min(w-20,mid-l))+"px";o.scrollIntoView({block:"nearest"});try{NGS.fx("tap")}catch(x){}});

/* ---------- past walks: the last 10 recaps, to watch again from the Steps tab */
const KEY="fj-recaps",past=()=>{try{const a=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(a)?a:[]}catch(e){return []}};
function keep(R){const r=Object.assign({},R,{rec:[],clues:(R.clues||[]).map(c=>({st:c.st}))});delete r.base;const n=Math.ceil(r.path.length/220);if(n>1)r.path=r.path.filter((q,i,A)=>i%n===0||q[3]||i===A.length-1);let L=[r,...past().filter(x=>x.t0!==R.t0)].slice(0,10);while(L.length){try{localStorage.setItem(KEY,JSON.stringify(L));return}catch(e){L.pop()}}}
function pastHTML(){const L=past();if(!L.length)return "";css();return `<div class="card"><h3>Past walks</h3><div class="nwpast">${L.map((r,i)=>`<button data-nwpast="${i}"><span><b>${new Date(r.t0).toLocaleDateString([],{weekday:"short",month:"short",day:"numeric"})}, ${H().time(r.t0)}</b><small>${r.steps.toLocaleString()} steps · ${(r.m/1000).toFixed(2)} km · ${H().counts(r).f} species</small></span><span class="chev">›</span></button>`).join("")}</div></div>`}
document.addEventListener("click",e=>{const b=e.target&&e.target.closest&&e.target.closest("[data-nwpast]");if(!b)return;const r=past()[+b.dataset.nwpast];if(r){H().close();open(r,true)}});
window.NGW={open,keep,pastHTML,picture,_plan:plan,_base:base};
})();
