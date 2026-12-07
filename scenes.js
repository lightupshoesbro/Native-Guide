/* Extra trail-walk scenes for the habitats the Field Map can now tell apart.
   Same frame and soft style as the journal's own scenes (360x200, blurred far layers, sharp-ish foreground edges). */
(function(){
"use strict";
const shade=(hex,a)=>{const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(a>0?v+(255-v)*a:v*(1+a))));return "#"+[f(r),f(g),f(b)].map(v=>v.toString(16).padStart(2,"0")).join("")};
function make(h,cfg){let x=cfg.seed||5;const R=()=>(x=(x*16807)%2147483647)/2147483647;
  const P=(d,f,ex="")=>`<path d="${d}" fill="${f}" ${ex}/>`;
  const shrub=(cx,cy,r,c,n=7)=>{let g="";for(let i=0;i<n;i++){const a=i/n*Math.PI*2,rr=r*(.5+R()*.25);g+=`<circle cx="${(cx+Math.cos(a)*r*.55).toFixed(1)}" cy="${(cy+Math.sin(a)*r*.32-r*.2).toFixed(1)}" r="${rr.toFixed(1)}" fill="${i%2?c:shade(c,-.07)}"/>`}return g+`<circle cx="${cx}" cy="${(cy-r*.25).toFixed(1)}" r="${(r*.55).toFixed(1)}" fill="${shade(c,.06)}"/>`};
  const tuft=(cx,cy,hg,c,n=9)=>{let g="";for(let i=0;i<n;i++){const t=(i/(n-1)-.5)*1.4;g+=`<path d="M${(cx+t*3).toFixed(1)} ${cy} Q${(cx+t*hg*.35).toFixed(1)} ${(cy-hg*.6).toFixed(1)} ${(cx+t*hg*.7).toFixed(1)} ${(cy-hg*(1-Math.abs(t)*.35)).toFixed(1)}" stroke="${i%2?c:shade(c,-.1)}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`}return g};
  const tree=(tx,ty,hg,trunk,leaf,w=1)=>P(`M${tx-4*w} ${ty} Q${tx-2*w} ${ty-hg*.5} ${tx-9*w} ${ty-hg*.8} L${tx-5*w} ${ty-hg*.82} Q${tx} ${ty-hg*.6} ${tx+3*w} ${ty-hg*.85} L${tx+6*w} ${ty-hg*.83} Q${tx+3*w} ${ty-hg*.5} ${tx+5*w} ${ty}Z`,trunk)+shrub(tx-14*w,ty-hg*.85,22*w,leaf,8)+shrub(tx+14*w,ty-hg*.9,20*w,shade(leaf,.04),8)+shrub(tx,ty-hg*1.05,24*w,shade(leaf,-.03),8);
  const snag=(sx,sy,hg,c)=>`<path d="M${sx} ${sy} L${sx+1} ${sy-hg} M${sx+1} ${sy-hg*.6} L${sx-7} ${sy-hg*.85} M${sx+1} ${sy-hg*.45} L${sx+8} ${sy-hg*.7} M${sx-3} ${sy-hg*.75} L${sx-6} ${sy-hg*.95}" stroke="${c}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
  const flowers=(list,r=3)=>list.map(([fx,fy,c])=>`<circle cx="${fx}" cy="${fy}" r="${r}" fill="${c}"/>`).join("");
  const SK=cfg.sky||["#c6dae6","#efe7d2"],GR=cfg.ground||["#cbbf92","#a89a6a"];
  let s=`<defs><linearGradient id="hs_${h}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SK[0]}"/><stop offset=".75" stop-color="${SK[1]}"/></linearGradient>
<linearGradient id="hg_${h}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GR[0]}"/><stop offset="1" stop-color="${GR[1]}"/></linearGradient>
<linearGradient id="hz_${h}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SK[1]}" stop-opacity="0"/><stop offset="1" stop-color="${SK[1]}" stop-opacity=".75"/></linearGradient>
<radialGradient id="hl_${h}" cx=".5" cy=".86" r=".5"><stop offset="0" stop-color="#fffdf4" stop-opacity=".5"/><stop offset="1" stop-color="#fffdf4" stop-opacity="0"/></radialGradient>
<radialGradient id="hv_${h}" cx=".5" cy=".55" r=".75"><stop offset=".55" stop-color="#2a2a1e" stop-opacity="0"/><stop offset="1" stop-color="#2a2a1e" stop-opacity=".28"/></radialGradient>
<radialGradient id="hsun_${h}" cx=".78" cy=".12" r=".35"><stop offset="0" stop-color="${cfg.sun||"#fff8e0"}" stop-opacity=".8"/><stop offset="1" stop-color="${cfg.sun||"#fff8e0"}" stop-opacity="0"/></radialGradient>
<filter id="hb1_${h}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="hb2_${h}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation=".8"/></filter></defs>
<rect width="360" height="200" fill="url(#hs_${h})"/><rect width="360" height="200" fill="url(#hsun_${h})"/>`;
  if(cfg.haze)s+=`<rect width="360" height="200" fill="${cfg.haze}" opacity=".18"/>`;
  s+=`<g opacity=".55" filter="url(#hb1_${h})">${P("M30 34 q14 -12 30 -2 q12 -8 24 2 q10 0 10 8 h-70 q-6 -8 6 -8z","#fff")}${P("M220 22 q16 -10 30 0 q14 -6 22 4 h-58z","#fff")}</g>`;
  const M=cfg.mtn||["#a9b4c4","#b8bfc4"];
  s+=`<g filter="url(#hb1_${h})">${P("M0 92 L28 70 L52 78 L84 56 L112 72 L140 62 L176 80 L206 60 L236 68 L268 50 L300 66 L330 58 L360 70 V130 H0Z",M[0])}${P("M0 100 L40 86 L76 94 L118 80 L160 92 L200 82 L244 90 L290 78 L330 88 L360 84 V130 H0Z",M[1])}</g><rect y="60" width="360" height="60" fill="url(#hz_${h})"/>`;
  const ctx={P,R,shrub,tuft,tree,snag,flowers,shade,h};
  s+=`<g filter="url(#hb2_${h})">${cfg.mid(ctx)}</g>`;
  const gy=cfg.gy||146;
  s+=P(`M0 ${gy} Q90 ${gy-8} 180 ${gy-4} Q270 ${gy} 360 ${gy-6} V200 H0Z`,`url(#hg_${h})`);
  if(cfg.floor)s+=cfg.floor(ctx,gy);
  for(let i=0;i<46;i++){const ex=R()*360,ey=gy+6+R()*(196-gy),c=["#00000014","#ffffff22"][i%2];s+=`<ellipse cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" rx="${(1+R()*2.4).toFixed(1)}" ry="${(.5+R()*.8).toFixed(1)}" fill="${c}"/>`}
  s+=`<ellipse cx="180" cy="${gy+28}" rx="120" ry="34" fill="url(#hl_${h})"/>`;
  s+=`<g filter="url(#hb1_${h})" opacity=".95">${cfg.edge(ctx)}</g><rect width="360" height="200" fill="url(#hv_${h})"/>`;
  return `<svg class="habbg" viewBox="0 0 360 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${s}</svg>`}
const C={
 css:{seed:23,ground:["#d8c9a0","#bfae84"],mid:c=>{let g=c.P("M0 126 Q80 102 160 116 Q240 100 360 112 V200 H0Z","#bdb894");for(let i=0;i<18;i++)g+=c.shrub(8+i*20+c.R()*8,118+c.R()*10,5+c.R()*3,["#a3a98a","#b3b394","#93a083","#b8ad86"][i%4],5);return g},
  edge:c=>c.shrub(20,178,30,"#a7ab8c",9)+c.shrub(62,192,20,"#b8b090",7)+c.shrub(340,176,32,"#9faa8b",9)+c.shrub(300,192,18,"#b3b394",7)+c.flowers([[40,160,"#f2c94c"],[54,170,"#f2c94c"],[318,162,"#f2c94c"],[300,172,"#e9a6c6"],[332,184,"#f2c94c"]],3.2)+c.tuft(92,198,24,"#b4a46e")+c.tuft(270,198,22,"#b4a46e")},
 chap:{seed:29,ground:["#c9b88e","#a8976c"],mtn:["#8f9bab","#a2aab2"],mid:c=>{let g=c.P("M0 124 Q70 96 150 112 Q230 92 300 106 Q330 100 360 106 V200 H0Z","#7e8c68");for(let i=0;i<22;i++)g+=c.shrub(4+i*17+c.R()*6,112+c.R()*12,7+c.R()*4,["#5f7350","#6b7d58","#56694a","#738460"][i%4],6);return g},
  edge:c=>c.shrub(18,172,40,"#5c704e",10)+c.shrub(64,188,26,"#68795a",8)+c.shrub(342,170,42,"#55684a",10)+c.shrub(298,190,24,"#6b7d58",8)+c.flowers([[30,140,"#f4f1ea"],[44,146,"#f4f1ea"],[24,150,"#f4f1ea"],[334,138,"#a9b8e8"],[350,148,"#a9b8e8"]],2.6)},
 grassN:{seed:31,ground:["#c9c48a","#a9a468"],mid:c=>{let g=c.P("M0 122 Q90 102 180 114 Q270 98 360 110 V200 H0Z","#b9b67c");for(let i=0;i<30;i++)g+=c.tuft(6+i*12+c.R()*5,124+c.R()*10,10+c.R()*6,["#9ea062","#aaa56a"][i%2],6);return g},
  edge:c=>c.tuft(18,200,48,"#8f9a58",13)+c.tuft(52,200,34,"#a3a466",10)+c.tuft(344,200,50,"#8f9a58",13)+c.tuft(306,200,32,"#a3a466",10)+c.flowers([[34,160,"#7e74c8"],[60,168,"#f2dc6a"],[320,160,"#7e74c8"],[296,172,"#f08a3c"],[340,178,"#f4eef0"]],3)},
 grassA:{seed:37,ground:["#e2d090","#c8b064"],mid:c=>{let g=c.P("M0 122 Q90 100 180 112 Q270 96 360 108 V200 H0Z","#d8c483");for(let i=0;i<34;i++)g+=c.tuft(4+i*11+c.R()*5,122+c.R()*10,9+c.R()*6,["#cdb26a","#d9bf78"][i%2],6);return g},
  edge:c=>c.tuft(14,200,52,"#c9a85c",14)+c.tuft(48,200,36,"#d4b468",10)+c.tuft(346,200,54,"#c9a85c",14)+c.tuft(308,200,34,"#d4b468",10)+`<path d="M70 200 Q72 170 66 150 M290 200 Q286 172 294 152" stroke="#b89a58" stroke-width="1.6" fill="none"/>`+c.flowers([[66,150,"#e9d26a"],[294,152,"#e9d26a"]],2.4)},
 sand:{seed:41,ground:["#eadbb2","#d2bf8e"],gy:150,mid:c=>{let g=c.P("M0 124 Q100 108 200 118 Q290 106 360 114 V200 H0Z","#d9caa0");for(let i=0;i<8;i++)g+=c.shrub(20+i*44+c.R()*10,120+c.R()*6,5+c.R()*3,["#a9ac86","#b9b28c"][i%2],5);return g},
  floor:(c,gy)=>[[60,gy+18],[150,gy+30],[250,gy+16],[310,gy+34]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="12" ry="4.6" fill="#c9bfae"/><ellipse cx="${x-3}" cy="${y-2}" rx="6" ry="2" fill="#ddd5c6"/>`).join("")+`<path d="M0 ${gy+12} Q120 ${gy+4} 220 ${gy+14} T360 ${gy+10}" stroke="#d8c79c" stroke-width="5" fill="none" opacity=".6"/>`,
  edge:c=>c.shrub(24,184,24,"#a3a888",8)+c.shrub(340,182,26,"#b3ae88",8)+c.tuft(60,198,20,"#b9a874")+c.tuft(300,198,22,"#b9a874")},
 rock:{seed:43,ground:["#cfc3a6","#ad9f82"],mid:c=>c.P("M0 126 Q90 104 170 116 Q260 100 360 112 V200 H0Z","#b9ae94")+c.P("M110 128 L130 92 L156 84 L176 100 L196 96 L214 128Z","#a89f92")+c.P("M130 96 L156 86 L170 100 Z","#c2b9ab")+c.shrub(96,126,8,"#8c9a78",6)+c.shrub(228,124,9,"#7f8f6c",6),
  edge:c=>c.P("M0 200 L0 150 Q20 130 50 140 Q70 150 80 200Z","#9d9486")+c.P("M300 200 Q306 160 330 150 Q352 146 360 156 V200Z","#a59c8e")+`<circle cx="30" cy="156" r="5" fill="#d8c86a" opacity=".6"/><circle cx="330" cy="164" r="6" fill="#9fb07a" opacity=".55"/>`},
 farm:{seed:47,ground:["#b7c07c","#97a05e"],mid:c=>{let g=c.P("M0 120 Q120 108 240 116 Q300 112 360 114 V200 H0Z","#b6b878");for(let i=0;i<9;i++)g+=c.tree(20+i*40,122,14,"#6e5a44",["#6f9050","#7d9a58"][i%2],.3);return g},
  floor:(c,gy)=>{let g="";for(let i=0;i<7;i++)g+=`<path d="M${-40+i*70} 200 L${150+i*10} ${gy}" stroke="#8d9656" stroke-width="3" opacity=".5"/>`;return g},
  edge:c=>c.tree(24,196,60,"#6e5a44","#6f9050",.9)+c.tree(340,196,56,"#6e5a44","#7a9656",.85)+c.flowers([[300,180,"#e8823c"],[316,170,"#e8823c"],[50,176,"#e8823c"]],3.4)},
 nursery:{seed:53,ground:["#cfc6b4","#b2a892"],mid:c=>{let g=c.P("M200 70 h150 v56 h-150z","#e6efe9","opacity=\".85\"")+`<path d="M200 70 L275 52 L350 70" stroke="#d0dad4" stroke-width="3" fill="none"/>`;for(let i=0;i<14;i++)g+=c.shrub(10+i*13,126,5,["#7fa060","#93b06c"][i%2],5);return g},
  floor:(c,gy)=>{let g="";for(let r=0;r<3;r++)for(let i=0;i<10;i++){const x=40+i*30+r*10,y=gy+12+r*14;g+=`<path d="M${x-6} ${y} h12 l-2 9 h-8z" fill="#3c3c3c" opacity=".85"/>`+c.shrub(x,y,5,["#6f9a58","#88b06a","#a7c67e"][(i+r)%3],5)}return g},
  edge:c=>c.shrub(20,182,28,"#7fa060",9)+c.shrub(344,180,28,"#93b06c",9)},
 garden:{seed:59,ground:["#a9c086","#8aa468"],mid:c=>c.P("M0 120 Q120 104 240 114 Q300 110 360 112 V200 H0Z","#a2bc80")+c.tree(80,122,30,"#6e5a44","#6d9256",.5)+c.tree(270,120,26,"#6e5a44","#7a9a5c",.45)+c.shrub(170,124,10,"#8ab070",6),
  floor:(c,gy)=>`<path d="M140 200 Q170 ${gy+20} 180 ${gy}" stroke="#d9ccb0" stroke-width="18" fill="none" opacity=".85"/>`+[[60,gy+14],[110,gy+30],[250,gy+18],[300,gy+34]].map(([x,y],i)=>c.shrub(x,y,9,["#6d9a5a","#7ea862","#5f8c52","#88ae6a"][i],7)).join(""),
  edge:c=>c.shrub(24,178,32,"#6a9454",9)+c.shrub(338,180,32,"#6e9858",9)+c.flowers([[12,154,"#e9877a"],[30,160,"#f2d26a"],[44,150,"#c69ad8"],[20,168,"#f4eef0"],[326,156,"#e9877a"],[344,164,"#f2d26a"],[316,168,"#c69ad8"],[350,150,"#f4a8c8"]],3.6)},
 golf:{seed:61,ground:["#9fcc78","#7fb05c"],mid:c=>c.P("M0 120 Q120 104 240 116 Q300 110 360 114 V200 H0Z","#94c26e")+c.tree(60,120,30,"#6e5a44","#5e8a48",.5)+c.tree(110,122,24,"#6e5a44","#6a9450",.4)+c.tree(300,118,32,"#6e5a44","#5e8a48",.5),
  floor:(c,gy)=>`<ellipse cx="220" cy="${gy+14}" rx="60" ry="9" fill="#b4de8c"/><ellipse cx="120" cy="${gy+26}" rx="26" ry="6" fill="#efe2b8"/><path d="M232 ${gy+14} V${gy-30}" stroke="#eee" stroke-width="1.6"/><path d="M232 ${gy-30} l14 5 l-14 5z" fill="#e03131"/>`,
  edge:c=>c.tree(14,198,70,"#6e5a44","#5e8a48",.9)+c.tuft(330,200,20,"#7fb05c")},
 park:{seed:67,ground:["#a6c97e","#88ad62"],mid:c=>c.P("M0 120 Q120 104 240 116 Q300 110 360 114 V200 H0Z","#a2c27c")+c.tree(90,122,30,"#6e5a44","#6f9a56",.5)+c.tree(250,120,34,"#6e5a44","#679250",.55)+`<path d="M300 124 v-14 h30 v14" stroke="#f4f4f0" stroke-width="2" fill="none"/>`,
  floor:(c,gy)=>`<path d="M0 ${gy+20} Q180 ${gy+4} 360 ${gy+22}" stroke="#d9ccb0" stroke-width="7" fill="none" opacity=".8"/>`,
  edge:c=>c.tree(340,198,66,"#6e5a44","#6f9a56",.85)+c.shrub(24,184,24,"#7ea862",8)},
 cemetery:{seed:71,ground:["#a9c486","#8aa86a"],mid:c=>{let g=c.P("M0 120 Q120 106 240 116 Q300 112 360 114 V200 H0Z","#a6c080")+c.tree(300,120,40,"#5a4a3a","#45603c",.4);for(let i=0;i<10;i++)g+=`<path d="M${30+i*26} 128 v-8 q4 -5 8 0 v8z" fill="#cfcbc2"/>`;return g},
  floor:(c,gy)=>{let g="";for(let r=0;r<2;r++)for(let i=0;i<7;i++){const x=30+i*48+r*20,y=gy+16+r*18;g+=`<path d="M${x-6} ${y} v-14 q6 -8 12 0 v14z" fill="#d8d4cb" stroke="#b8b2a6" stroke-width=".8"/>`}return g},
  edge:c=>c.tree(18,198,80,"#5a4a3a","#4a6640",.8)},
 campus:{seed:73,ground:["#b5c98e","#97ae70"],mid:c=>{let g=c.P("M150 66 h160 v62 h-160z","#e8dccb")+c.P("M150 66 h160 v8 h-160z","#b9614a");for(let i=0;i<7;i++)g+=c.P(`M${162+i*21} 82 h12 v14 h-12z`,"#a9c6d6");g+=c.tree(110,124,30,"#6e5a44","#6f9a56",.5)+c.tree(340,124,28,"#6e5a44","#6f9a56",.45);return g},
  floor:(c,gy)=>`<path d="M60 200 L170 ${gy} L190 ${gy} L300 200Z" fill="#ddd2c0" opacity=".9"/>`,
  edge:c=>c.shrub(22,182,28,"#6e9858",9)+c.shrub(340,184,26,"#7aa060",9)+c.flowers([[310,170,"#f2d26a"],[330,162,"#e9877a"]],3)},
 urban:{seed:79,ground:["#c9c3b8","#aaa398"],mtn:["#b2b6bc","#c0c2c4"],mid:c=>c.P("M20 60 h70 v68 h-70z","#d9d2c6")+c.P("M100 40 h60 v88 h-60z","#cfc7ba")+c.P("M250 70 h90 v58 h-90z","#ddd6ca")+[[30,72],[50,72],[70,72],[30,92],[50,92],[110,56],[130,56],[110,80],[130,80],[262,84],[290,84],[318,84]].map(([x,y])=>c.P(`M${x} ${y} h12 v10 h-12z`,"#a9bccb")).join("")+c.P("M196 128 v-70 M188 58 h16","#777")+`<path d="M196 128 v-70 M186 58 h20" stroke="#6b6b6b" stroke-width="2.2"/>`,
  floor:(c,gy)=>`<rect x="0" y="${gy+8}" width="360" height="22" fill="#8d8b88"/><path d="M0 ${gy+19} h360" stroke="#f1e6b8" stroke-width="1.4" stroke-dasharray="12 10"/>`,
  edge:c=>c.tuft(30,200,26,"#9aa070")+c.tuft(330,200,24,"#a3a070")+c.flowers([[40,180,"#f2d26a"]],2.6)},
 channel:{seed:83,ground:["#c6c9c4","#a9aca6"],gy:150,mid:c=>c.P("M0 122 Q120 108 240 118 Q300 114 360 116 V200 H0Z","#b9b8a2")+c.tree(70,122,22,"#6e5a44","#7a9256",.4)+c.tree(300,120,20,"#6e5a44","#7a9256",.38),
  floor:(c,gy)=>`<path d="M0 ${gy+6} L60 ${gy+30} H300 L360 ${gy+6} V${gy+50} H0Z" fill="#c8ccc9"/><path d="M60 ${gy+30} H300" stroke="#9fa5a3" stroke-width="2"/><rect x="0" y="${gy+30}" width="360" height="12" fill="#8fb2bf" opacity=".75"/><path d="M30 ${gy+36} h20 M150 ${gy+35} h26 M270 ${gy+37} h18" stroke="#e8f4f8" stroke-width="1"/><path d="M0 ${gy+4} H360" stroke="#7b7f80" stroke-width="1.4" stroke-dasharray="2 4"/>`,
  edge:c=>c.tuft(20,200,30,"#8a9a5e",11)+c.tuft(340,200,30,"#8a9a5e",11)+c.flowers([[30,178,"#f2d26a"],[330,176,"#f2d26a"]],2.6)},
 burn:{seed:89,sky:["#d9cfc4","#ece2d4"],sun:"#ffe6c8",haze:"#a06a40",ground:["#5d544c","#3f3833"],mtn:["#a59e98","#b6aea6"],gy:144,mid:c=>{let g=c.P("M0 122 Q80 98 160 114 Q240 96 360 108 V200 H0Z","#6e655c");for(let i=0;i<16;i++)g+=c.snag(10+i*23+c.R()*8,124+c.R()*8,10+c.R()*8,"#2e2a27");return g},
  floor:(c,gy)=>{let g="";for(let i=0;i<22;i++){const x=c.R()*360,y=gy+8+c.R()*44;g+=c.tuft(x,y,5+c.R()*4,"#7fae4e",5)}return g+c.flowers([[70,gy+24,"#f08a3c"],[90,gy+30,"#f08a3c"],[250,gy+20,"#f08a3c"],[180,gy+36,"#9e8fe0"],[300,gy+28,"#f4f1ea"]],3.2)},
  edge:c=>c.snag(22,200,70,"#2a2522")+c.snag(336,200,80,"#2a2522")+c.tuft(60,198,16,"#8cb45a",8)+c.tuft(300,198,18,"#8cb45a",8)},
 regrow:{seed:97,ground:["#a99a7a","#8a7c60"],mid:c=>{let g=c.P("M0 124 Q80 100 160 114 Q240 98 360 110 V200 H0Z","#958b6e");for(let i=0;i<12;i++)g+=c.snag(14+i*30,124,10+c.R()*6,"#4a423c");for(let i=0;i<20;i++)g+=c.shrub(6+i*18+c.R()*6,122+c.R()*8,4+c.R()*3,["#7d9064","#8fa070"][i%2],5);return g},
  edge:c=>c.shrub(22,184,22,"#7d9064",8)+c.snag(340,200,60,"#3d3630")+c.shrub(320,190,18,"#8fa070",7)+c.flowers([[40,170,"#f2c94c"],[52,176,"#f2c94c"],[300,176,"#9e8fe0"]],3)},
 weedy:{seed:101,ground:["#d9c98e","#bba868"],mid:c=>{let g=c.P("M0 120 Q90 100 180 112 Q270 96 360 108 V200 H0Z","#cdbf80");for(let i=0;i<40;i++){const x=c.R()*360,y=118+c.R()*10;g+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)} v-${(10+c.R()*12).toFixed(1)}" stroke="#9aa05a" stroke-width="1.2"/><circle cx="${x.toFixed(1)}" cy="${(y-14-c.R()*8).toFixed(1)}" r="2.2" fill="#f0d23c"/>`}return g},
  edge:c=>{let g="";for(let i=0;i<14;i++){const x=i<7?4+i*10:290+(i-7)*10,hh=50+c.R()*40;g+=`<path d="M${x} 200 Q${x+3} ${200-hh*.5} ${x+(i%2?4:-2)} ${(200-hh).toFixed(0)}" stroke="#8f9a52" stroke-width="2" fill="none"/>`+[0,1,2,3].map(k=>`<circle cx="${x+(i%2?4:-2)+(k%2?3:-3)}" cy="${(200-hh+k*5).toFixed(0)}" r="2.6" fill="#f2d33a"/>`).join("")}return g}}
};
const CACHE={};
window.fjScene=function(h){if(!C[h])return null;return CACHE[h]||(CACHE[h]=make(h,C[h]))};
window.fjScene.has=h=>!!C[h];
})();
