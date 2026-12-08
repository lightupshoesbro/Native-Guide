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
function loadOrt(){if(window.ort)return Promise.resolve(window.ort);if(ortP)return ortP;ortP=new Promise((ok,no)=>{const s=document.createElement("script");s.src="lib/ort/ort.wasm.min.js";s.onload=()=>{const o=window.ort;o.env.wasm.wasmPaths=new URL("lib/ort/",location.href).href;o.env.wasm.numThreads=1;ok(o)};s.onerror=()=>{ortP=null;no(new Error("ort"))};document.head.appendChild(s)});return ortP}
const ready=()=>{try{return localStorage.getItem("fm_cam_ready")===VER}catch(e){return false}};
async function fetchBytes(url,onP,label){const r=await fetch(url);if(!r.ok)throw new Error(label+" "+r.status);const tot=+r.headers.get("content-length")||0;
  if(!r.body||!tot){const b=new Uint8Array(await r.arrayBuffer());onP&&onP(label,1);return b}
  const rd=r.body.getReader();const parts=[];let got=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onP&&onP(label,got/tot)}
  const out=new Uint8Array(got);let o=0;for(const p of parts){out.set(p,o);o+=p.length}return out}
async function setup(onP){const ort=await loadOrt();const c=await caches.open(CACHE);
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
  emb=E;ids=T.ids;
  // 2. image encoder, kept for offline use
  const ib=await fetchBytes(IMG,onP,"Downloading the camera model");
  onP&&onP("Saving the camera model for offline use",1);await c.put(new Request(IMG),new Response(ib));
  onP&&onP("Loading the camera model (1-3 min, keep the screen on)",1);imgS=await ort.InferenceSession.create(ib,SO);
  try{localStorage.setItem("fm_cam_ready",VER)}catch(e){}onP&&onP("Ready",1);return true}
/* one load at a time: two callers loading the ~170 MB model together used to double the memory and crash phones */
let ensP=null;
async function loadIds(){if(emb&&ids)return;const c=await caches.open(CACHE);
  const r=await c.match(new Request(new URL(EMB,location.href).href)),q=await c.match(new Request(new URL(IDS,location.href).href));if(!r||!q)throw new Error("not set up");emb=new Float32Array(await r.arrayBuffer());ids=await q.json()}
function ensure(){if(imgS&&emb)return Promise.resolve();if(ensP)return ensP;
  ensP=(async()=>{const ort=await loadOrt();await loadIds();
    if(!imgS){const c=await caches.open(CACHE);const r=await c.match(new Request(IMG));if(!r)throw new Error("not set up");let b=new Uint8Array(await r.arrayBuffer());imgS=await ort.InferenceSession.create(b,SO);b=null}})();
  ensP.finally(()=>{ensP=null}).catch(()=>{});return ensP}
function pixels(src){const S=224;const w=src.width,h=src.height,sc=S/Math.min(w,h);const rw=Math.round(w*sc),rh=Math.round(h*sc);
  const c=document.createElement("canvas");c.width=S;c.height=S;const g=c.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(src,(S-rw)/2,(S-rh)/2,rw,rh);
  const d=g.getImageData(0,0,S,S).data;const f=new Float32Array(3*S*S);for(let i=0;i<S*S;i++)for(let ch=0;ch<3;ch++)f[ch*S*S+i]=(d[i*4+ch]/255-MEAN[ch])/STD[ch];return f}
async function identify(canvas){await ensure();const ort=window.ort;const x=pixels(canvas);
  const out=await imgS.run({[imgS.inputNames[0]]:new ort.Tensor("float32",x,[1,3,224,224])});const v=out[imgS.outputNames[0]].data;const D=512;
  let s=0;for(let k=0;k<D;k++)s+=v[k]*v[k];s=Math.sqrt(s)||1;const N=ids.length;const lg=new Float32Array(N);let mx=-1e9;
  for(let i=0;i<N;i++){let d=0;const o=i*D;for(let k=0;k<D;k++)d+=emb[o+k]*v[k];lg[i]=100*d/s}
  /* life stages and signs ("61355:larva") all point back to their species: each species takes its best-matching prompt, so stages never
     split or crowd out a species. Stage prompts get a small handicap so a normal adult photo still lands on the adult label (a bigger one for "~" stages,
     which only narrow things to the genus). */
  const M=spIdx();const best=new Float32Array(M.n).fill(-1e9),bst=new Int32Array(M.n).fill(-1);
  for(let i=0;i<N;i++){const j=M.sp[i];const q=M.st[i];const l=q?lg[i]-(q.endsWith("~")?STAGE_PEN*1.6:STAGE_PEN):lg[i];if(l>best[j]){best[j]=l;bst[j]=i}}
  for(let j=0;j<M.n;j++)if(best[j]>mx)mx=best[j];let z=0;const e=new Float32Array(M.n);for(let j=0;j<M.n;j++){e[j]=Math.exp(best[j]-mx);z+=e[j]}
  const res=[];for(let j=0;j<M.n;j++){const i=bst[j];res.push({id:M.ids[j],score:e[j]/z,stage:M.st[i]||null})}res.sort((a,b)=>b.score-a.score);return res}
const STAGE_PEN=0.6;let spM=null,spFor=null;
function spIdx(){if(spM&&spFor===ids)return spM;const map=new Map(),sp=new Int32Array(ids.length),st=new Array(ids.length),out=[];
  ids.forEach((raw,i)=>{let id=raw,stg=null;if(typeof raw==="string"){const k=raw.indexOf(":");id=+raw.slice(0,k);stg=raw.slice(k+1)}let j=map.get(id);if(j==null){j=out.length;out.push(id);map.set(id,j)}sp[i]=j;st[i]=stg});
  spM={n:out.length,ids:out,sp,st};spFor=ids;return spM}
/* later species-list updates: embed only the labels this phone doesn't have yet (one text-model download, ~128 MB) */
let missP=null;
async function missing(){if(!ready())return [];if(missP)return missP;missP=(async()=>{try{await loadIds();const T=await (await fetch("cam/label_tokens.json",{cache:"no-cache"})).json();const have=new Set(ids);const out=[];T.ids.forEach((id,i)=>{if(!have.has(id))out.push([id,T.tok[i]])});return out}catch(e){return []}})();return missP}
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
window.FM_CAM={get ready(){return ready()},get loaded(){return !!(imgS&&emb)},warm:()=>ensure(),setup,missing,update,async forget(){try{await caches.delete(CACHE);localStorage.removeItem("fm_cam_ready")}catch(e){}imgS=null;emb=null;ids=null}};
window.FM_ID=async function(canvas){if(!ready())return null;return identify(canvas)};
})();
