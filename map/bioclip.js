/* On-device camera ID with BioCLIP (Imageomics Institute, MIT licence; ONNX export by jsteinshouer/trail-bingo-bioclip-onnx).
   One-time setup downloads the text and image encoders, turns every species in the list into a 512-number "label vector",
   keeps those vectors and the image encoder on the phone, and drops the text encoder. After that, IDs run offline.
   Exposes window.FM_CAM = {state, setup(onProgress), forget()} and window.FM_ID(canvas) -> [{id, score}] over the whole list. */
(function(){
"use strict";
const REV="25d50dd481d6a748ce78c8bc513a420bf7d3d279";
const BASE="https://huggingface.co/jsteinshouer/trail-bingo-bioclip-onnx/resolve/"+REV+"/";
const IMG=BASE+"image_encoder_fp16.onnx",TXT=BASE+"text_encoder_fp16.onnx";
const CACHE="fm-model-v1",EMB="cam/label_emb_v1.bin",IDS="cam/label_ids_v1.json",VER="bc1";
const MEAN=[0.48145466,0.4578275,0.40821073],STD=[0.26862954,0.26130258,0.27577711];
const SO={executionProviders:["wasm"],enableCpuMemArena:false,enableMemPattern:false,graphOptimizationLevel:"all"};// keep peak memory low on phones
let ortP=null,imgS=null,emb=null,ids=null;
/* Dec 30 2026: what each species looks like now ships with the app instead of being worked out on the phone.
   cam/text_v2.bin  = the label vectors for every species and life stage (int8), so nothing has to be "taught" or downloaded for new species;
   cam/heads_v2.bin = one classifier row per species, trained on real iNaturalist photos (see field-map-camera.md for how, and the held-out test);
   cam/cam_v2.json  = ids, scales and settings. If any of them can't load, the old label-only way still works. */
const D2="?v=4";let HD=null,hdP=null;
function loadHeads(){if(HD)return Promise.resolve(HD);if(hdP)return hdP;hdP=(async()=>{const g=async(u,k)=>{const r=await fetch(u+D2);if(!r.ok)throw new Error(u);return r[k]()};
    const [J,tb,hb]=await Promise.all([g("cam/cam_v2.json","json"),g("cam/text_v2.bin","arrayBuffer"),g("cam/heads_v2.bin","arrayBuffer")]);const D=512;
    if(tb.byteLength!==J.ids.length*D||hb.byteLength!==J.sp.length*(D+8))throw new Error("size");
    const ti=new Int8Array(tb),E=new Float32Array(ti.length);for(let i=0;i<J.ids.length;i++){let n=0;for(let k=0;k<D;k++)n+=ti[i*D+k]*ti[i*D+k];n=Math.sqrt(n)||1;for(let k=0;k<D;k++)E[i*D+k]=ti[i*D+k]/n}
    const N=J.sp.length;return HD={w:new Int8Array(hb,0,N*D),s:new Float32Array(hb.slice(N*D,N*D+N*4)),b:new Float32Array(hb.slice(N*D+N*4)),sp:J.sp,at:new Map(J.sp.map((x,i)=>[x,i])),a:J.a,T:J.T,emb:E,ids:J.ids}})().catch(e=>{hdP=null;throw e});return hdP}
/* Dec 31 2026: the model runs in a background worker, so the page keeps running during a look (about 1 to 2 s) and the live view can go on collecting frames.
   If the worker can't start or stops answering, everything goes back to running on the page like before (fm_cam_main remembers that for a week). */
let ortW=null;const wOK=()=>{try{return typeof Worker!=="undefined"&&!(Date.now()-(+localStorage.getItem("fm_cam_main")||0)<7*864e5)}catch(e){return false}};
function dropOrt(){if(ortW){try{ortW.terminate()}catch(e){}ortW=null}window.ort=undefined;ortP=null}
function workerOff(){try{localStorage.setItem("fm_cam_main",String(Date.now()))}catch(e){}imgS=null;dropOrt()}
/* counts only seconds with the app on screen: a phone pauses everything in the background */
function awake(n,f){const iv=setInterval(()=>{if(!document.hidden&&--n<=0){clearInterval(iv);f()}},1000);return iv}
/* get() hands over the model file; it is asked again if the first try used it up */
async function mkSession(get){let ort=await loadOrt();if(!ort.env.wasm.proxy)return ort.InferenceSession.create(await get(),SO);
  const W0=window.Worker;let tm=0;/* keep hold of the worker, so its memory can be given back later */
  window.Worker=function(...a){const w=new W0(...a);ortW=w;return w};window.Worker.prototype=W0.prototype;
  try{const b=await get();return await Promise.race([ort.InferenceSession.create(b,SO),new Promise((_,no)=>{tm=awake(120,()=>no(new Error("worker")))})])}
  catch(e){window.Worker=W0;workerOff();ort=await loadOrt();return ort.InferenceSession.create(await get(),SO)}
  finally{clearInterval(tm);window.Worker=W0}}
function loadOrt(){if(window.ort)return Promise.resolve(window.ort);if(ortP)return ortP;ortP=new Promise((ok,no)=>{const s=document.createElement("script");s.src="lib/ort/ort.wasm.min.js";s.onload=()=>{const o=window.ort;o.env.wasm.wasmPaths=new URL("lib/ort/",location.href).href;o.env.wasm.numThreads=1;o.env.wasm.proxy=wOK();ok(o)};s.onerror=()=>{ortP=null;no(new Error("ort"))};document.head.appendChild(s)});return ortP}
const ready=()=>{try{return localStorage.getItem("fm_cam_ready")===VER}catch(e){return false}};
async function fetchBytes(url,onP,label){const r=await fetch(url);if(!r.ok)throw new Error(label+" "+r.status);const tot=+r.headers.get("content-length")||0;
  if(!r.body||!tot){const b=new Uint8Array(await r.arrayBuffer());onP&&onP(label,1);return b}
  const rd=r.body.getReader();const parts=[];let got=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onP&&onP(label,got/tot)}
  const out=new Uint8Array(got);let o=0;for(const p of parts){out.set(p,o);o+=p.length}return out}
async function setup(onP){const ort=await loadOrt();const c=await caches.open(CACHE);let H=null;try{H=await loadHeads()}catch(e){}
  if(H){emb=H.emb;ids=H.ids}else{
  // 1. label vectors from the text encoder
  const T=await (await fetch("cam/label_tokens.json")).json();
  let tb=await fetchBytes(TXT,onP,"Downloading the label model");
  onP&&onP("Loading the label model (1-3 min, keep the screen on)",1);let ts=await ort.InferenceSession.create(tb,SO);tb=null;
  const N=T.tok.length,D=512,E=new Float32Array(N*D);const B=8;
  for(let i=0;i<N;i+=B){const n=Math.min(B,N-i);const a=new BigInt64Array(n*77);for(let j=0;j<n;j++){const t=T.tok[i+j];for(let k=0;k<77;k++)a[j*77+k]=BigInt(k<t.length?t[k]:0)}
    const out=await ts.run({[ts.inputNames[0]]:new ort.Tensor("int64",a,[n,77])});const v=out[ts.outputNames[0]].data;
    for(let j=0;j<n;j++){let s=0;for(let k=0;k<D;k++)s+=v[j*D+k]*v[j*D+k];s=Math.sqrt(s)||1;for(let k=0;k<D;k++)E[(i+j)*D+k]=v[j*D+k]/s}
    onP&&onP("Learning your "+N+" species",Math.min(1,(i+n)/N))}
  try{await ts.release()}catch(e){}ts=null;
  await c.put(new Request(new URL(EMB,location.href).href),new Response(E.buffer));await c.put(new Request(new URL(IDS,location.href).href),new Response(JSON.stringify(T.ids)));
  emb=E;ids=T.ids;}
  // 2. image encoder, kept for offline use
  const ib=await fetchBytes(IMG,onP,"Downloading the camera model");
  onP&&onP("Saving the camera model for offline use",1);await c.put(new Request(IMG),new Response(ib));
  onP&&onP("Loading the camera model (1-3 min, keep the screen on)",1);{let once=ib;imgS=await mkSession(async()=>{if(once&&once.byteLength){const b=once;once=null;return b}return new Uint8Array(await (await c.match(new Request(IMG))).arrayBuffer())})}
  try{localStorage.setItem("fm_cam_ready",VER)}catch(e){}onP&&onP("Ready",1);return true}
/* one load at a time: two callers loading the ~170 MB model together used to double the memory and crash phones */
let ensP=null;
async function loadIds(){if(emb&&ids)return;try{const H=await loadHeads();emb=H.emb;ids=H.ids;return}catch(e){}const c=await caches.open(CACHE);
  const r=await c.match(new Request(new URL(EMB,location.href).href)),q=await c.match(new Request(new URL(IDS,location.href).href));if(!r||!q)throw new Error("not set up");emb=new Float32Array(await r.arrayBuffer());ids=await q.json()}
function ensure(){if(imgS&&emb)return Promise.resolve();if(ensP)return ensP;
  ensP=(async()=>{const ort=await loadOrt();await loadIds();
    if(!imgS){const c=await caches.open(CACHE);const r=await c.match(new Request(IMG));if(!r)throw new Error("not set up");imgS=await mkSession(async()=>new Uint8Array(await (await c.match(new Request(IMG))).arrayBuffer()))}})();
  ensP.finally(()=>{ensP=null}).catch(()=>{});return ensP}
function pixels(src){const S=224;const w=src.width,h=src.height,sc=S/Math.min(w,h);const rw=Math.round(w*sc),rh=Math.round(h*sc);
  const c=document.createElement("canvas");c.width=S;c.height=S;const g=c.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(src,(S-rw)/2,(S-rh)/2,rw,rh);
  const d=g.getImageData(0,0,S,S).data;const f=new Float32Array(3*S*S);for(let i=0;i<S*S;i++)for(let ch=0;ch<3;ch++)f[ch*S*S+i]=(d[i*4+ch]/255-MEAN[ch])/STD[ch];return f}
let using=0;async function identify(canvas){using++;try{return await identify0(canvas)}finally{using--}}
async function identify0(canvas){await ensure();const ort=window.ort;const x=pixels(canvas);
  let tm=0;const go=imgS.run({[imgS.inputNames[0]]:new ort.Tensor("float32",x,[1,3,224,224])});
  const out=await(ortW?Promise.race([go,new Promise((_,no)=>{tm=awake(40,()=>{workerOff();no(new Error("the background model stopped, try again"))})})]).finally(()=>clearInterval(tm)):go);const v=out[imgS.outputNames[0]].data;const D=512;
  let s=0;for(let k=0;k<D;k++)s+=v[k]*v[k];s=Math.sqrt(s)||1;const N=ids.length;const uv=new Float32Array(D);for(let k=0;k<D;k++)uv[k]=v[k]/s;VEC.set(canvas,uv);if(!memP)memLoad();const lg=new Float32Array(N);let mx=-1e9;
  for(let i=0;i<N;i++){let d=0;const o=i*D;for(let k=0;k<D;k++)d+=emb[o+k]*v[k];lg[i]=100*d/s}
  /* life stages and signs ("61355:larva") all point back to their species: each species takes its best-matching prompt, so stages never
     split or crowd out a species. Stage prompts get a small handicap so a normal adult photo still lands on the adult label (a bigger one for "~" stages,
     which only narrow things to the genus). */
  const M=spIdx();const best=new Float32Array(M.n).fill(-1e9),bst=new Int32Array(M.n).fill(-1);
  for(let i=0;i<N;i++){const j=M.sp[i];const q=M.st[i];const l=q?lg[i]-(q.endsWith("~")?STAGE_PEN*1.6:STAGE_PEN):lg[i];if(l>best[j]){best[j]=l;bst[j]=i}}
  /* the photo-trained row decides; the label (or its best life stage) only leans on it */
  const lab=HD&&ids===HD.ids?best.slice():null;if(lab){for(let j=0;j<M.n;j++){const h=HD.at.get(typeof M.ids[j]==="string"?M.ids[j]:+M.ids[j]);if(h==null){best[j]=-1e9;continue}let d=0;const o=h*D;for(let k=0;k<D;k++)d+=HD.w[o+k]*uv[k];best[j]=HD.T*(d*HD.s[h]+HD.b[h]+HD.a*best[j])}}
  const was=lab&&best.slice();memNudge(uv,M,best);
  /* Jan 1 2027: young ones, pupae and eggs have their own photo-trained rows ("1470429:p-nymph"), because the adult row had hardly seen any.
     They compete like species do, then count for their species, which also says which stage it matched. "~" = no photos of that species' young,
     worked out from the young of its relatives, so it only narrows things to the genus. */
  const Y=[];if(lab)for(const y of youngRows(M)){let d=0;const o=y.h*D;for(let k=0;k<D;k++)d+=HD.w[o+k]*uv[k];const l=HD.T*(d*HD.s[y.h]+HD.b[y.h]+HD.a*lab[y.j])+best[y.j]-was[y.j];Y.push(l);if(l>mx)mx=l}
  for(let j=0;j<M.n;j++)if(best[j]>mx)mx=best[j];let z=0;const e=new Float32Array(M.n);for(let j=0;j<M.n;j++){e[j]=Math.exp(best[j]-mx);z+=e[j]}for(const l of Y)z+=Math.exp(l-mx);
  const res=[];for(let j=0;j<M.n;j++){const i=bst[j];res.push({id:M.ids[j],score:e[j]/z,stage:M.st[i]||null})}if(Y.length)youngMerge(res,Y.map(l=>Math.exp(l-mx)/z),M);ownMerge(res);res.sort((a,b)=>b.score-a.score);return res}
/* ---------- memory of your own photos (Dec 30 2026) ----------
   The model itself never changes. For each photo whose species you confirmed, the phone keeps the picture's 512-number summary, and a new photo that looks
   like one of them gives that species a small lift (Tip-Adapter: exp(-5.5*(1-similarity))). The lift is capped (at most about 4x the odds) and only touches species
   you have confirmed photos of, so it settles close calls and can't push a wrong ID past a clear picture. */
const VEC=new WeakMap(),MEMC="fm-learn",MEMU="cam/my_photos_v1.json";let mem=[],memP=null;
const memKey=()=>new Request(new URL(MEMU,location.href).href);
function memLoad(){if(!memP)memP=(async()=>{try{const c=await caches.open(MEMC);const r=await c.match(memKey());const L=r?await r.json():[];mem=L.map(x=>({id:x.id,k:x.k,v:Float32Array.from(atob(x.v),ch=>((ch.charCodeAt(0)<<24)>>24)/127)})).filter(x=>x.v.length===512)}catch(e){mem=[]}return mem})();return memP}
async function memSave(){const c=await caches.open(MEMC);await c.put(memKey(),new Response(JSON.stringify(mem.map(x=>{let b="";for(let i=0;i<512;i++)b+=String.fromCharCode(Math.max(-127,Math.min(127,Math.round(x.v[i]*127)))&255);return {id:x.id,k:x.k,v:btoa(b)}}))))}
/* int8 copies lose a little length, so the match is a true cosine */
function memSim(a,x){let d=0,n=0;for(let k=0;k<512;k++){d+=a[k]*x[k];n+=x[k]*x[k]}return d/(Math.sqrt(n)||1)}
function memNudge(uv,M,best){if(!mem.length)return;const by=new Map();for(const x of mem){const c=memSim(uv,x.v);if(c>.9995)continue;/* the very same photo */const a=Math.exp(-5.5*(1-c));let L=by.get(x.id);if(!L)by.set(x.id,L=[]);L.push(a)}
  if(!M.at){M.at=new Map();M.ids.forEach((id,j)=>M.at.set(+id,j))}
  for(const [id,L] of by){const j=M.at.get(+id);if(j==null||best[j]<-1e8)continue;L.sort((a,b)=>b-a);best[j]+=Math.min(1.4,L.slice(0,3).reduce((a,b)=>a+b,0))}}
async function remember(id,k,canvas){const v=canvas&&VEC.get(canvas);if(!v)return false;await memLoad();mem=mem.filter(x=>x.k!==k);mem.push({id:+id,k,v:Float32Array.from(v)});
  const same=mem.filter(x=>x.id===+id);if(same.length>12)mem.splice(mem.indexOf(same[0]),1);if(mem.length>700)mem.shift();await memSave();return true}
/* what an insect or spider is sitting on, read from the same 512 numbers. A small classifier (cam/scene_v1.json) trained on 594 of the app's own photos,
   labelled by eye. Cross-checked on photos it hadn't seen: leaf 72 of 76 right at 70%+, flower 87 of 92 at 55%+. Soil, wood and litter came out too shaky to use, so it stays quiet about them. */
let scP=null;const SCMIN={leaf:.7,flower:.55};
async function scene(canvas){const v=VEC.get(canvas);if(!v)return null;if(!scP)scP=fetch("cam/scene_v1.json").then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{const b=atob(j.w);return {k:j.k,b:j.b,W:Float32Array.from(b,ch=>((ch.charCodeAt(0)<<24)>>24)*j.s)}}).catch(()=>{scP=null;return null});
  const M=await scP;if(!M)return null;const s=M.k.map((_,j)=>{let d=M.b[j];for(let i=0;i<512;i++)d+=M.W[j*512+i]*v[i];return d});const mx=Math.max(...s);let z=0;const e=s.map(x=>{const q=Math.exp(x-mx);z+=q;return q});const i=s.indexOf(mx),p=e[i]/z;
  return SCMIN[M.k[i]]&&p>=SCMIN[M.k[i]]?[[M.k[i],Math.round(p*100)/100]]:[]}
async function memPrune(keep){await memLoad();const n=mem.length;mem=mem.filter(x=>keep.get(x.k)===x.id);if(mem.length!==n)await memSave();return mem.length}
/* droppings ("296456:frass") and second looks of one entry ("47684:alt1") have their own photo-trained row, because they look nothing like the animal or the main look.
   Once the odds are worked out they fold back into their species, which then says it was matched by its droppings. */
const OWNROW=/:(frass~?|alt\d)$/;
function ownMerge(res){const at=new Map();for(const x of res)if(typeof x.id!=="string")at.set(+x.id,x);const top=new Map();
  for(let i=res.length-1;i>=0;i--){const x=res[i];if(typeof x.id!=="string")continue;const k=x.id.indexOf(":"),b=at.get(+x.id.slice(0,k)),sg=x.id.slice(k+1);res.splice(i,1);if(!b)continue;
    const m=top.has(b)?top.get(b):b.score;if(x.score>m){top.set(b,x.score);b.stage=/^frass/.test(sg)?sg:null}else top.set(b,m);b.score+=x.score}}
function youngRows(M){if(M.yg&&M.ygH===HD)return M.yg;const at=new Map();M.ids.forEach((id,j)=>{if(typeof id!=="string")at.set(+id,j)});const L=[];
  HD.sp.forEach((x,h)=>{const m=typeof x==="string"&&/^(\d+):p-(.+)$/.exec(x);if(m&&at.has(+m[1]))L.push({h,j:at.get(+m[1]),st:m[2]})});M.yg=L;M.ygH=HD;return L}
/* young = how much of a species' score came from its young looks. The label's guess at a stage gives way to the photos */
function youngMerge(res,p,M){const by=new Map();M.yg.forEach((y,i)=>{let L=by.get(y.j);if(!L)by.set(y.j,L=[]);L.push([p[i],y.st])});
  for(const [j,L] of by){const r=res[j];let s=0,t=L[0];for(const x of L){s+=x[0];if(x[0]>t[0])t=x}const all=r.score+s;r.young=all>0?s/all:0;
    if(s>r.score)r.stage=t[1];else if(r.stage&&L.some(x=>x[1].replace("~","")===r.stage.replace("~","")))r.stage=null;r.score=all}}
const STAGE_PEN=0.6;let spM=null,spFor=null;
function spIdx(){if(spM&&spFor===ids)return spM;const map=new Map(),sp=new Int32Array(ids.length),st=new Array(ids.length),out=[];
  ids.forEach((raw,i)=>{let id=raw,stg=null;if(typeof raw==="string"&&!OWNROW.test(raw)){const k=raw.indexOf(":");id=+raw.slice(0,k);stg=raw.slice(k+1)}let j=map.get(id);if(j==null){j=out.length;out.push(id);map.set(id,j)}sp[i]=j;st[i]=stg});
  spM={n:out.length,ids:out,sp,st};spFor=ids;return spM}
/* later species-list updates: embed only the labels this phone doesn't have yet (one text-model download, ~128 MB) */
let missP=null;
async function missing(){if(!ready()||HD)return [];if(missP)return missP;missP=(async()=>{try{await loadIds();if(HD&&ids===HD.ids)return [];const T=await (await fetch("cam/label_tokens.json",{cache:"no-cache"})).json();const have=new Set(ids);const out=[];T.ids.forEach((id,i)=>{if(!have.has(id))out.push([id,T.tok[i]])});return out}catch(e){return []}})();return missP}
async function update(onP){const miss=await missing();if(!miss.length)return 0;const ort=await loadOrt();if(ensP)try{await ensP}catch(e){}if(imgS){try{await imgS.release()}catch(e){}imgS=null}const c=await caches.open(CACHE);
  let tb=await fetchBytes(TXT,onP,"Downloading the label model");onP&&onP("Loading the label model (1-3 min, keep the screen on)",1);
  let ts=await ort.InferenceSession.create(tb,SO);tb=null;const D=512,N=miss.length,E2=new Float32Array(N*D);const B=8;
  for(let i=0;i<N;i+=B){const n=Math.min(B,N-i);const a=new BigInt64Array(n*77);for(let j=0;j<n;j++){const t=miss[i+j][1];for(let k=0;k<77;k++)a[j*77+k]=BigInt(k<t.length?t[k]:0)}
    const out=await ts.run({[ts.inputNames[0]]:new ort.Tensor("int64",a,[n,77])});const v=out[ts.outputNames[0]].data;
    for(let j=0;j<n;j++){let q=0;for(let k=0;k<D;k++)q+=v[j*D+k]*v[j*D+k];q=Math.sqrt(q)||1;for(let k=0;k<D;k++)E2[(i+j)*D+k]=v[j*D+k]/q}
    onP&&onP("Learning "+N+" new species",Math.min(1,(i+n)/N))}
  try{await ts.release()}catch(e){}
  const all=new Float32Array(emb.length+E2.length);all.set(emb,0);all.set(E2,emb.length);const nids=ids.concat(miss.map(m=>m[0]));
  await c.put(new Request(new URL(EMB,location.href).href),new Response(all.buffer));await c.put(new Request(new URL(IDS,location.href).href),new Response(JSON.stringify(nids)));
  emb=all;ids=nids;missP=null;onP&&onP("Ready",1);return N}
/* give the camera model's memory back (about 200 MB). Freeing the session alone leaves the WebAssembly heap at its full size, so the runtime goes too; the next ID loads both again from the phone's copy */
let updating=0;
async function release(){if(!imgS||ensP||using||updating)return false;const s=imgS;imgS=null;emb=null;ids=null;spM=null;spFor=null;missP=null;try{await s.release()}catch(e){}if(!imgS&&!ensP&&!using&&!updating)dropOrt();return true}
window.FM_CAM={get ready(){return ready()},get loaded(){return !!(imgS&&emb)},get background(){return !!ortW},warm:()=>ensure(),vec:c=>VEC.get(c)||null,scene,remember,memLoad,memPrune,get memory(){return {photos:mem.length,species:new Set(mem.map(x=>x.id)).size,keys:mem.map(x=>x.k)}},release,setup:async f=>{updating++;try{return await setup(f)}finally{updating--}},missing,update:async f=>{updating++;try{return await update(f)}finally{updating--}},async forget(){try{await caches.delete(CACHE);localStorage.removeItem("fm_cam_ready")}catch(e){}imgS=null;emb=null;ids=null}};
window.FM_ID=async function(canvas){if(!ready())return null;return identify(canvas)};
})();
