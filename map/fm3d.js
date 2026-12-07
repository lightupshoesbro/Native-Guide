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
