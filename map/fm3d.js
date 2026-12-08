/* Field Map: small 3D plant-type models rendered once to images for map markers.
   Types: tree, shrub, flower, grass, brome, reed, aquatic, cactus, mushroom, lichen. */
(function(){
"use strict";
const T=window.THREE;const OUT={};window.FM3D={icon:t=>OUT[t]||OUT.flower||"",ready:false};
if(!T)return;
const PI=Math.PI;
function rnd(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const M={};const mat=(c,o)=>{const k=c+(o?JSON.stringify(o):"");return M[k]||(M[k]=new T.MeshStandardMaterial(Object.assign({color:c,roughness:.85,metalness:0,flatShading:true},o||{})))};
function mesh(g,c,p,s,r,o){const m=new T.Mesh(g,mat(c,o));if(p)m.position.set(p[0],p[1],p[2]);if(s)m.scale.set(s[0],s[1],s[2]);if(r)m.rotation.set(r[0],r[1],r[2]);return m}
const GEO={ico:new T.IcosahedronGeometry(1,1),ico0:new T.IcosahedronGeometry(1,0),cyl:new T.CylinderGeometry(1,1,1,7),cone:new T.ConeGeometry(1,1,5),sph:new T.SphereGeometry(1,10,8),cap:new T.SphereGeometry(1,14,8,0,PI*2,0,PI/2),disk:new T.CylinderGeometry(1,1,1,16)};
function lumpy(g,amt,R){const p=g.attributes.position;for(let i=0;i<p.count;i++){const f=1+(R()-.5)*amt;p.setXYZ(i,p.getX(i)*f,p.getY(i)*f,p.getZ(i)*f)}g.computeVertexNormals();return g}
function ground(G,c,r){G.add(mesh(GEO.disk,c||"#b9a77a",[0,.02,0],[r||1.1,.04,r||1.1]))}
const B={
tree(G,R){ground(G,"#a99a6c");G.add(mesh(GEO.cyl,"#6b4a2e",[0,.7,0],[.14,1.4,.14]));G.add(mesh(GEO.cyl,"#6b4a2e",[.22,1.25,0],[.06,.6,.06],[0,0,-.7]));
  const cs=["#4f7d3a","#5f8f44","#476f33"];for(let i=0;i<5;i++){const g=lumpy(new T.IcosahedronGeometry(1,1),.25,R);const a=i/5*PI*2,rr=i?0.45:0;G.add(mesh(g,cs[i%3],[Math.cos(a)*rr,1.75+(i?-.05:.25)+R()*.15,Math.sin(a)*rr],[.62,.5,.62]))}},
shrub(G,R){ground(G,"#b5a476");const cs=["#7f9358","#8fa264","#6f8650"];for(let i=0;i<7;i++){const g=lumpy(new T.IcosahedronGeometry(1,1),.3,R);const a=i/7*PI*2+R(),rr=i?0.42+R()*.15:0;G.add(mesh(g,cs[i%3],[Math.cos(a)*rr,.42+(i?0:.2)+R()*.12,Math.sin(a)*rr],[.38,.34,.38]))}
  for(let i=0;i<6;i++){const a=R()*PI*2;G.add(mesh(GEO.sph,"#e9e2f4",[Math.cos(a)*.55,.75+R()*.2,Math.sin(a)*.55],[.05,.05,.05]))}},
flower(G,R){ground(G,"#9fae6a");const pc=["#f2c230","#a07ad8","#f08a3a","#e9e4f2","#e46aa0"];
  for(let i=0;i<9;i++){const a=i/9*PI*2+R(),rr=.15+R()*.5,h=.45+R()*.45;const x=Math.cos(a)*rr,z=Math.sin(a)*rr;G.add(mesh(GEO.cyl,"#5f8f3e",[x,h/2,z],[.018,h,.018]));
    const c=pc[i%pc.length];for(let k=0;k<5;k++){const b=k/5*PI*2;G.add(mesh(GEO.sph,c,[x+Math.cos(b)*.06,h+.02,z+Math.sin(b)*.06],[.055,.03,.055]))}G.add(mesh(GEO.sph,"#f7e27a",[x,h+.04,z],[.04,.03,.04]));
    G.add(mesh(GEO.sph,"#6c9a45",[x+.06,h*.35,z],[.1,.025,.05],[0,a,.4]))}},
grass(G,R){ground(G,"#b8a878");for(let i=0;i<26;i++){const a=R()*PI*2,t=.15+R()*.45,h=.55+R()*.5;const m=mesh(GEO.cone,i%3?"#8fae5a":"#b7b66a",[Math.cos(a)*.12,h/2,Math.sin(a)*.12],[.035,h,.035]);m.rotation.set(Math.sin(a)*t,0,-Math.cos(a)*t);G.add(m)}},
brome(G,R){ground(G,"#c9b47e");for(let i=0;i<14;i++){const a=R()*PI*2,rr=R()*.5,h=.5+R()*.4;const x=Math.cos(a)*rr,z=Math.sin(a)*rr;G.add(mesh(GEO.cyl,"#c9a95a",[x,h/2,z],[.014,h,.014]));
    const hd=mesh(GEO.sph,i%2?"#d8b86a":"#b08a4a",[x+.05,h,z],[.05,.16,.05],[0,0,-.5]);G.add(hd);G.add(mesh(GEO.cyl,"#e6d08a",[x+.12,h-.08,z],[.004,.25,.004],[0,0,-.9]))}
  for(let i=0;i<10;i++){const a=R()*PI*2;G.add(mesh(GEO.cone,"#a8b060",[Math.cos(a)*.3,.15,Math.sin(a)*.3],[.03,.3,.03],[R()*.5,0,R()*.5]))}},
reed(G,R){ground(G,"#7fa6a0");G.add(mesh(GEO.disk,"#6fa8c4",[.25,.05,.2],[.6,.02,.5]));for(let i=0;i<12;i++){const a=R()*PI*2,rr=R()*.45,h=1+R()*.7;const x=Math.cos(a)*rr,z=Math.sin(a)*rr;G.add(mesh(GEO.cyl,"#6e8e44",[x,h/2,z],[.022,h,.022]));
    if(i%2===0){G.add(mesh(GEO.cyl,"#6a3f22",[x,h-.18,z],[.055,.3,.055]));G.add(mesh(GEO.cyl,"#6e8e44",[x,h+.07,z],[.01,.18,.01]))}
    else{const m=mesh(GEO.cone,"#7f9f4e",[x,h*.4,z],[.03,h*.8,.03]);m.rotation.z=(R()-.5)*.5;G.add(m)}}},
aquatic(G,R){G.add(mesh(GEO.disk,"#5ea4c8",[0,.03,0],[1.15,.05,1.15]));G.add(mesh(GEO.disk,"#86c1dc",[0,.06,0],[.95,.02,.95]));
  for(let i=0;i<6;i++){const a=i/6*PI*2+R(),rr=.25+R()*.45;const pad=new T.CylinderGeometry(1,1,1,14,1,false,.4,PI*2-.4);G.add(mesh(pad,i%2?"#5f9a3c":"#4f8a34",[Math.cos(a)*rr,.1,Math.sin(a)*rr],[.2,.02,.2],[0,R()*PI*2,0]))}
  G.add(mesh(GEO.sph,"#f4d4e6",[.1,.16,-.1],[.09,.07,.09]));G.add(mesh(GEO.sph,"#f9e07a",[.1,.2,-.1],[.035,.03,.035]));
  for(let i=0;i<20;i++){const a=R()*PI*2,rr=R()*.9;G.add(mesh(GEO.sph,"#7fbf4a",[Math.cos(a)*rr,.09,Math.sin(a)*rr],[.035,.01,.035]))}},
cactus(G,R){ground(G,"#d6c28c");const pad=(x,y,z,s,ry,rz)=>{G.add(mesh(GEO.sph,"#6f9a4a",[x,y,z],[.3*s,.38*s,.09*s],[0,ry,rz]));for(let k=0;k<5;k++)G.add(mesh(GEO.sph,"#f4ecc4",[x+(R()-.5)*.3*s,y+(R()-.5)*.5*s,z+.09*s],[.015,.015,.015]))};
  pad(0,.4,0,1.1,0,0);pad(.25,.85,.02,.9,.2,-.4);pad(-.25,.82,-.04,.85,-.3,.35);pad(.05,1.2,0,.7,0,.1);
  for(let i=0;i<4;i++)G.add(mesh(GEO.sph,"#b8324a",[.05+(i-1.5)*.1,1.45,0],[.05,.07,.05]));
  for(let i=0;i<10;i++){const a=i/10*PI*2;const m=mesh(GEO.cone,"#7f9a6a",[.62+Math.cos(a)*.05,.3,.45+Math.sin(a)*.05],[.04,.6,.04]);m.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5);G.add(m)}},
mushroom(G,R){ground(G,"#8a7a52");G.add(mesh(GEO.cyl,"#6b4a2e",[-.1,.12,-.2],[.12,.9,.12],[PI/2,0,.4]));const cs=[["#b8542a","#f2e6d0"],["#c99a62","#efe2c8"],["#d8c49a","#f6efe0"]];
  [[0,.0,.1,1.1],[.35,0,-.15,.8],[-.3,0,.25,.65],[.15,0,.4,.5]].forEach(([x,y,z,s],i)=>{const c=cs[i%3];G.add(mesh(GEO.cyl,c[1],[x,.25*s,z],[.07*s,.5*s,.07*s]));G.add(mesh(GEO.cap,c[0],[x,.48*s,z],[.3*s,.22*s,.3*s]));G.add(mesh(GEO.disk,"#e8dcc4",[x,.48*s,z],[.28*s,.01,.28*s]));
    if(i===0)for(let k=0;k<6;k++){const a=R()*PI*2;G.add(mesh(GEO.sph,"#f8f2e4",[x+Math.cos(a)*.15,.65*s,z+Math.sin(a)*.15],[.03,.015,.03]))}})},
/* micro-ecosystem spots (Micro mode only) */
mz_rocks(G,R){ground(G,"#a89a78");const cs=["#9b958a","#8a847a","#a8a296","#7d776e"];[[0,.28,0,.55],[.5,.2,.25,.38],[-.45,.18,.3,.34],[.25,.15,-.45,.3],[-.2,.12,-.5,.24]].forEach(([x,y,z,r],i)=>G.add(mesh(lumpy(new T.IcosahedronGeometry(1,1),.35,R),cs[i%4],[x,y,z],[r,r*.7,r*.85],[R(),R(),R()])));
  G.add(mesh(GEO.cyl,"#6b4a2e",[.15,.1,.6],[.1,.9,.1],[PI/2,0,1.2]));for(let i=0;i<6;i++){const a=R()*PI*2;G.add(mesh(GEO.sph,"#7f9a52",[Math.cos(a)*.85,.05,Math.sin(a)*.85],[.12,.06,.12]))}},
mz_wall(G,R){ground(G,"#b9b2a2");const w=mesh(new T.BoxGeometry(1,1,1),"#d9cdb4",[0,.6,0],[1.7,1.2,.35]);G.add(w);
  for(let r=0;r<4;r++)for(let c=0;c<4;c++)G.add(mesh(new T.BoxGeometry(1,1,1),r%2?"#cfc2a6":"#e2d7c0",[-.62+c*.41+(r%2)*.2,.18+r*.29,.18],[.38,.26,.02]));
  for(let i=0;i<4;i++)G.add(mesh(new T.BoxGeometry(1,1,1),"#3a332a",[-.5+i*.33,.35+R()*.6,.2],[.03,.22+R()*.2,.01],[0,0,(R()-.5)*.8]));
  G.add(mesh(new T.BoxGeometry(1,1,1),"#8a6a4a",[0,1.25,.05],[1.9,.08,.55]));G.add(mesh(GEO.sph,"#2a2a2a",[.5,.9,.22],[.05,.04,.03]));
  for(let i=0;i<5;i++)G.add(mesh(GEO.cyl,"#ffffff",[.62,1.18-i*.02,.25],[.002,.1,.002],[0,0,i*.6],{transparent:true,opacity:.7}))},
mz_bridge(G,R){ground(G,"#a59c86");const pier=(x)=>G.add(mesh(new T.BoxGeometry(1,1,1),"#bdb6a6",[x,.5,0],[.28,1,.6]));pier(-.7);pier(.7);
  G.add(mesh(new T.BoxGeometry(1,1,1),"#c8c1b0",[0,1.08,0],[2,.18,.75]));const arch=new T.TorusGeometry(.42,.07,6,14,PI);G.add(mesh(arch,"#a8a090",[0,.6,.31]));
  for(let i=0;i<6;i++)G.add(mesh(GEO.sph,"#3b352c",[-.4+i*.16,.95,.3],[.035,.03,.02]));G.add(mesh(GEO.disk,"#6fa8c4",[0,.05,0],[.5,.02,.3])) },
mz_trees(G,R){ground(G,"#9f9a6a",1.3);[[-.5,0,-.2,1],[.45,0,-.1,.85],[0,0,.45,.75]].forEach(([x,y,z,s],i)=>{G.add(mesh(GEO.cyl,"#6b4a2e",[x,.6*s,z],[.1*s,1.2*s,.1*s]));
  for(let k=0;k<4;k++){const a=k/4*PI*2+R();G.add(mesh(lumpy(new T.IcosahedronGeometry(1,1),.25,R),["#4f7d3a","#5f8f44","#6a9a4a"][(i+k)%3],[x+Math.cos(a)*.22*s,1.45*s+R()*.1,z+Math.sin(a)*.22*s],[.45*s,.38*s,.45*s]))}});
  for(let i=0;i<10;i++){const a=R()*PI*2,r=R()*1.1;G.add(mesh(GEO.sph,["#b07a3a","#8a6a2a","#c9a05a"][i%3],[Math.cos(a)*r,.04,Math.sin(a)*r],[.08,.015,.05],[0,R()*3,0]))}},
mz_lamp(G,R){ground(G,"#9a978f");G.add(mesh(GEO.cyl,"#4a4f55",[0,.9,0],[.05,1.8,.05]));G.add(mesh(GEO.cyl,"#4a4f55",[.2,1.8,0],[.03,.4,.03],[0,0,PI/2]));
  G.add(mesh(GEO.cap,"#3a3f45",[.38,1.78,0],[.16,.1,.16],[PI,0,0]));G.add(mesh(GEO.sph,"#fff3b0",[.38,1.72,0],[.12,.05,.12],null,{emissive:"#ffe680",emissiveIntensity:1.2}));
  G.add(mesh(GEO.cone,"#fff6c8",[.38,.9,0],[.6,1.6,.6],null,{transparent:true,opacity:.18,emissive:"#fff0a0",emissiveIntensity:.6}));
  for(let i=0;i<7;i++){const a=R()*PI*2,r=.15+R()*.3;G.add(mesh(GEO.sph,"#d8cbb0",[.38+Math.cos(a)*r,1.45+R()*.35,Math.sin(a)*r],[.06,.012,.04],[0,a,0]))}},
mz_drain(G,R){ground(G,"#a7a397");G.add(mesh(new T.BoxGeometry(1,1,1),"#bdb8aa",[0,.35,-.3],[1.6,.7,.3]));const pipe=new T.CylinderGeometry(.32,.32,.5,16,1,true);G.add(mesh(pipe,"#8f8b82",[0,.35,-.05],[1,1,1],[PI/2,0,0],{side:T.DoubleSide}));
  G.add(mesh(GEO.disk,"#1e1e1e",[0,.35,-.14],[.29,.01,.29],[PI/2,0,0]));G.add(mesh(GEO.disk,"#5e9ab8",[0,.05,.45],[.55,.03,.5]));for(let i=0;i<8;i++){const a=R()*PI*2;G.add(mesh(GEO.sph,"#5f8f3e",[Math.cos(a)*.75,.06,.35+Math.sin(a)*.4],[.1,.05,.1]))}},
mz_shore(G,R){G.add(mesh(GEO.disk,"#b5a77a",[0,.02,0],[1.2,.04,1.2]));G.add(mesh(GEO.disk,"#5ea4c8",[.35,.05,.25],[.85,.03,.7]));for(let i=0;i<5;i++)G.add(mesh(lumpy(new T.IcosahedronGeometry(1,0),.3,R),"#8a847a",[-.6+R()*.5,.08,-.5+R()],[.12,.08,.1]));
  for(let i=0;i<9;i++){const a=PI*.9+R()*PI*.8,r=.75,h=.7+R()*.5;const x=Math.cos(a)*r*.7,z=Math.sin(a)*r*.7;G.add(mesh(GEO.cyl,"#6e8e44",[x,h/2,z],[.02,h,.02]));if(i%3===0)G.add(mesh(GEO.cyl,"#6a3f22",[x,h-.12,z],[.045,.22,.045]))}
  G.add(mesh(GEO.sph,"#3b6fd0",[.4,.45,.2],[.22,.02,.05]));G.add(mesh(GEO.sph,"#2b4fa0",[.4,.45,.2],[.03,.03,.12]))},
mz_lawn(G,R){G.add(mesh(GEO.disk,"#7fae4a",[0,.03,0],[1.15,.06,1.15]));for(let i=0;i<40;i++){const a=R()*PI*2,r=R()*1.05,h=.12+R()*.1;G.add(mesh(GEO.cone,i%4?"#6f9e3e":"#8fbf5a",[Math.cos(a)*r,.06+h/2,Math.sin(a)*r],[.025,h,.025]))}
  for(let i=0;i<6;i++){const a=R()*PI*2,r=R()*.9;G.add(mesh(GEO.sph,"#f4f4f4",[Math.cos(a)*r,.14,Math.sin(a)*r],[.04,.025,.04]))}G.add(mesh(GEO.sph,"#a07a3a",[-.3,.12,.2],[.18,.06,.18]))},
mz_bloom(G,R){G.add(mesh(GEO.disk,"#8a6a44",[0,.04,0],[1.05,.08,1.05]));G.add(mesh(GEO.disk,"#b9b2a2",[0,.03,0],[1.15,.06,1.15]));const pc=["#f2c230","#a07ad8","#f08a3a","#e46aa0","#7fb0f0"];
  for(let i=0;i<16;i++){const a=R()*PI*2,rr=R()*.8,h=.3+R()*.4;const x=Math.cos(a)*rr,z=Math.sin(a)*rr;G.add(mesh(GEO.cyl,"#5f8f3e",[x,h/2,z],[.015,h,.015]));G.add(mesh(GEO.sph,pc[i%5],[x,h,z],[.09,.05,.09]))}
  G.add(mesh(GEO.sph,"#f2c230",[.2,.95,.1],[.06,.05,.09]));G.add(mesh(GEO.sph,"#2a2a2a",[.2,.95,.1],[.065,.02,.06]))},
mz_litter(G,R){ground(G,"#7a5a36");G.add(mesh(GEO.cyl,"#6b4a2e",[0,.18,0],[.22,1.5,.22],[PI/2,0,.5]));G.add(mesh(GEO.disk,"#c9a77a",[-.52,.18,-.28],[.2,.01,.2],[0,0,PI/2+.5]));
  for(let i=0;i<40;i++){const a=R()*PI*2,r=R()*1.05;G.add(mesh(GEO.sph,["#a0692e","#c08a3a","#7a4f22","#d0a050"][i%4],[Math.cos(a)*r,.05+R()*.05,Math.sin(a)*r],[.09,.012,.05],[R(),R()*3,R()]))}
  G.add(mesh(GEO.sph,"#9a9aa2",[.5,.08,.35],[.07,.05,.1]))},
mz_yard(G,R){ground(G,"#7fa257",1.2);for(let i=0;i<7;i++){const x=-1+i*.33;G.add(mesh(new T.BoxGeometry(1,1,1),"#c9a874",[x,.35,-.75],[.08,.7,.06]))}
  G.add(mesh(new T.BoxGeometry(1,1,1),"#b8955f",[0,.55,-.75],[2.05,.06,.04]));G.add(mesh(new T.BoxGeometry(1,1,1),"#b8955f",[0,.25,-.75],[2.05,.06,.04]));
  G.add(mesh(lumpy(new T.IcosahedronGeometry(1,1),.3,R),"#4f7d3a",[-.55,.35,-.2],[.4,.35,.4]));G.add(mesh(lumpy(new T.IcosahedronGeometry(1,1),.3,R),"#5f8f44",[.6,.3,-.25],[.32,.3,.32]));
  for(let i=0;i<6;i++){const a=R()*PI*2,r=.3+R()*.5;G.add(mesh(GEO.sph,["#e8c93a","#e07a9a","#f2f2f2"][i%3],[Math.cos(a)*r,.12,.2+Math.sin(a)*r*.6],[.07,.05,.07]))}
  G.add(mesh(GEO.cyl,"#d9534f",[.35,.45,.45],[.03,.9,.03]));G.add(mesh(new T.BoxGeometry(1,1,1),"#d9534f",[.5,.82,.45],[.28,.18,.02]))},
lichen(G,R){ground(G,"#9a9488");G.add(mesh(lumpy(new T.IcosahedronGeometry(1,1),.3,R),"#8f8a82",[0,.35,0],[.75,.45,.6]));
  for(let i=0;i<14;i++){const a=R()*PI*2,b=R()*1.2;G.add(mesh(GEO.sph,["#c9c35a","#9fb38a","#e2a83a","#b9c6a0"][i%4],[Math.cos(a)*.62*Math.cos(b),.35+Math.sin(b)*.4,Math.sin(a)*.5*Math.cos(b)],[.14,.04,.14],[R(),R(),R()]))}}};
function build(){let R0;try{R0=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})}catch(e){return}
  const S=128;R0.setPixelRatio(1);R0.setSize(S,S,false);if(T.SRGBColorSpace)R0.outputColorSpace=T.SRGBColorSpace;
  const sc=new T.Scene();sc.add(new T.HemisphereLight(0xfff6e0,0x5a6a48,1.5));const sun=new T.DirectionalLight(0xfff0d0,1.8);sun.position.set(2,4,3);sc.add(sun);
  const cam=new T.PerspectiveCamera(32,1,.1,50);cam.position.set(2.6,2.6,3.6);cam.lookAt(0,.75,0);
  for(const k of Object.keys(B)){const G=new T.Group();try{B[k](G,rnd(k.length*97+7))}catch(e){console.warn("fm3d",k,e)}sc.add(G);
    const box=new T.Box3().setFromObject(G),c=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3());const d=Math.max(sz.x,sz.y,sz.z);
    cam.position.set(c.x+d*1.25,c.y+d*1.1,c.z+d*1.75);cam.lookAt(c.x,c.y-d*.05,c.z);
    R0.setClearColor(0x000000,0);R0.clear();R0.render(sc,cam);OUT[k]=R0.domElement.toDataURL("image/png");sc.remove(G)}
  R0.dispose();window.FM3D.ready=true}
try{build()}catch(e){console.warn("fm3d build",e)}
})();
