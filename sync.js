/* Native Guide: sync between your devices through a private (secret) GitHub gist.
   - What syncs: your logs, checks, notes, sessions, mastery, pets, map finds, spots, traps and settings (fj-* and fm_* keys).
     Device-only things (GPS, camera state, caches, the open screen) and photos stay on each device; photos move with a backup file.
   - How: a three-way merge per key against the copy both devices last agreed on, so a log made on either device is never lost.
     A find unchecked on one device stays unchecked. If both devices changed the same thing, lists are combined and counts keep the higher value.
   - The token lives in this browser only (key ng-sync, which is not in backups or snapshots). */
(function(){
"use strict";
const K="ng-sync",FILE="ng-sync.txt",DESC="Native-Guide sync (managed by the app, don't edit)",API="https://api.github.com";
const SKIP=/^(fm_live_open|fm_live_off|fm_live_fix|fm_ref|fm_cache|fm_cam_ready|fm_gps|fm_tiles_saved|fm_wk|fm_wksrc|fm_mode|fm_pitch|fm_trk|fm_alerted|fj-wx|fj-ui|fj-cur|fj-map-queue|fj-chat-.*)$/;
const syncKey=k=>/^(fj|fm_)/.test(k)&&!SKIP.test(k);
const cfg=()=>{try{return JSON.parse(localStorage.getItem(K)||"{}")||{}}catch(e){return {}}};
const setCfg=c=>{try{localStorage.setItem(K,JSON.stringify(c))}catch(e){}};
let busy=false,frozen=false,owed=false,lastErr="";
/* a find, photo or note is being worked on right now, here or on the map */
function editing(){const typing=d=>{const a=d&&d.activeElement;return !!a&&(a.tagName==="TEXTAREA"||(a.tagName==="INPUT"&&!/^(checkbox|radio|range|button|file)$/.test(a.type)))};
  try{if(typing(document)&&document.activeElement.id!=="syTok")return true;const w=document.getElementById("mapFr");if(w&&w.contentWindow&&(typing(w.contentDocument)||(w.contentWindow.__fmBusy&&w.contentWindow.__fmBusy())))return true}catch(e){}
  try{const d=JSON.parse(localStorage.getItem("ng-fdraft")||"null");return !!d&&Date.now()-(d.u||0)<30*60e3}catch(e){return false}}

/* block the app's own writes between a merge and the reload, so stale in-memory state can't overwrite the merged copy */
const _set=Storage.prototype.setItem,_rm=Storage.prototype.removeItem;
Storage.prototype.setItem=function(k,v){if(frozen&&this===window.localStorage&&syncKey(k))return;return _set.call(this,k,v)};
Storage.prototype.removeItem=function(k){if(frozen&&this===window.localStorage&&syncKey(k))return;return _rm.call(this,k)};

/* ---------- base copy (what both devices last agreed on), kept in IndexedDB */
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open("ng-sync",1);r.onupgradeneeded=()=>r.result.createObjectStore("s");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function baseGet(){try{const db=await idb();return await new Promise(res=>{const r=db.transaction("s").objectStore("s").get("base");r.onsuccess=()=>res(r.result||null);r.onerror=()=>res(null)})}catch(e){return null}}
async function basePut(b){const db=await idb();await new Promise((res,rej)=>{const t=db.transaction("s","readwrite");t.objectStore("s").put(b,"base");t.oncomplete=res;t.onerror=()=>rej(t.error)})}
function localAll(){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(syncKey(k))o[k]=localStorage.getItem(k)}return o}

/* ---------- three-way merge */
const J=x=>{try{return JSON.parse(x)}catch(e){return undefined}};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const isObj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const ekey=e=>isObj(e)&&(e.id!=null||e.t!=null||e.ts!=null)?[e.id,e.t,e.ts,e.day].join("|"):"#"+JSON.stringify(e);
function merge3(b,l,r){
  if(same(l,r))return l;if(same(l,b))return r;if(same(r,b))return l;
  if(l===undefined)return r;if(r===undefined)return l;
  if(isObj(l)&&isObj(r)){const bb=isObj(b)?b:{},o={};for(const k of new Set([...Object.keys(l),...Object.keys(r)])){const v=merge3(bb[k],l[k],r[k]);if(v!==undefined)o[k]=v}return o}
  if(Array.isArray(l)&&Array.isArray(r)){const bm=new Map((Array.isArray(b)?b:[]).map(e=>[ekey(e),e])),lm=new Map(l.map(e=>[ekey(e),e])),rm=new Map(r.map(e=>[ekey(e),e]));
    const out=[];const add=(k,v)=>{if(v!==undefined)out.push(v)};
    for(const [k,v] of lm){if(rm.has(k))add(k,merge3(bm.get(k),v,rm.get(k)));else if(!bm.has(k))add(k,v)}
    for(const [k,v] of rm){if(!lm.has(k)&&!bm.has(k))add(k,v)}
    if(out.length&&out.every(e=>isObj(e)&&typeof(e.ts??e.t)==="number"))out.sort((x,y)=>(x.ts??x.t)-(y.ts??y.t));return out}
  if(typeof l==="number"&&typeof r==="number")return Math.max(l,r);
  if(typeof l==="boolean"&&typeof r==="boolean")return l||r;
  return l}
function mergeKey(k,bs,ls,rs){
  if(ls===rs)return ls;if(ls===bs)return rs;if(rs===bs)return ls;
  if(ls==null)return rs;if(rs==null)return ls;
  const b=J(bs),l=J(ls),r=J(rs);if(l===undefined||r===undefined)return ls;
  if(k==="fj-meta"&&isObj(l)&&isObj(r)){/* pets and the daily hunt follow the device used most recently; the rest merges */
    const last=m=>{const ev=m.ev||[];return ev.length?ev[ev.length-1].ts||0:0};const nw=last(r)>last(l)?r:l;
    const m=merge3(b,l,r);for(const f of ["pet","hunt","per"])if(nw[f]!==undefined)m[f]=nw[f];
    if(l.resetAt&&r.resetAt)m.resetAt=Math.min(l.resetAt,r.resetAt);if(Array.isArray(m.ev))m.ev=m.ev.slice(-4000);return JSON.stringify(m)}
  return JSON.stringify(merge3(b,l,r))}

/* ---------- gist I/O (gzip + base64 keeps it small) */
async function pack(o){const s=JSON.stringify(o);if(!window.CompressionStream)return "J"+s;
  const buf=await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();let bin="";const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=32768)bin+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return "G"+btoa(bin)}
async function unpack(t){if(!t)return null;if(t[0]==="J")return JSON.parse(t.slice(1));
  const bin=atob(t.slice(1)),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text())}
async function gh(path,opt){const c=cfg();const r=await fetch(API+path,Object.assign({cache:"no-store"},opt||{},{headers:Object.assign({Authorization:"Bearer "+c.tok,Accept:"application/vnd.github+json"},(opt&&opt.headers)||{})}));
  if(r.status===401)throw new Error("auth");if(!r.ok)throw new Error("http "+r.status);return r.status===204?null:r.json()}
async function findGist(){for(let p=1;p<=5;p++){const L=await gh(`/gists?per_page=100&page=${p}`);const g=L.find(x=>x.description===DESC&&x.files&&x.files[FILE]);if(g)return g.id;if(L.length<100)break}return null}
async function readRemote(id){const g=await gh("/gists/"+id);const f=g.files&&g.files[FILE];if(!f)return null;let t=f.content;
  if(f.truncated){const r=await fetch(f.raw_url,{cache:"no-store"});t=await r.text()}return await unpack(t)}
async function writeRemote(id,data){const content=await pack(data);await gh("/gists/"+id,{method:"PATCH",body:JSON.stringify({files:{[FILE]:{content}}})})}

/* ---------- the sync itself.  mode "full": pull, merge, push (reloads if this device changed).  mode "push": push only if the other device hasn't written since. */
async function sync(mode){const c=cfg();if(!c.tok||!c.gist||busy)return {skip:1};busy=true;lastErr="";
  try{const base=await baseGet();const local=localAll();const remote=await readRemote(c.gist);const rrev=remote?remote.rev||0:0;
    const bls=(base&&base.ls)||{};
    if(mode==="push"){if(!base||(remote&&rrev!==base.rev))return {later:1};if(same(local,bls))return {same:1};
      const data={app:"ng-sync",v:1,rev:rrev+1,at:Date.now(),dev:c.dev||"",ls:local};await writeRemote(c.gist,data);await basePut({rev:data.rev,ls:local});c.at=Date.now();setCfg(c);return {pushed:1}}
    const rls=(remote&&remote.ls)||{};
    let merged;
    if(!base&&remote&&!hasActivity(local))merged=Object.assign({},rls);/* new device with nothing on it: take everything */
    else{merged={};for(const k of new Set([...Object.keys(local),...Object.keys(rls),...Object.keys(bls)])){const v=mergeKey(k,bls[k],local[k],rls[k]);if(v!=null)merged[k]=v}}
    const localChanged=!same(merged,local),remoteChanged=!remote||!same(merged,rls);
    if(localChanged&&editing()){owed=true;return {later:1}}/* bringing changes in reloads the page: wait until the find or note is finished */
    if(remoteChanged){const data={app:"ng-sync",v:1,rev:rrev+1,at:Date.now(),dev:c.dev||"",ls:merged};await writeRemote(c.gist,data);await basePut({rev:data.rev,ls:merged})}
    else await basePut({rev:rrev,ls:merged});
    c.at=Date.now();setCfg(c);
    owed=false;if(localChanged){frozen=true;for(const k of Object.keys(local))if(!(k in merged))_rm.call(localStorage,k);for(const [k,v] of Object.entries(merged))_set.call(localStorage,k,v);return {reload:1}}
    return {ok:1}}
  catch(e){lastErr=e&&e.message||"error";return {err:lastErr}}
  finally{busy=false;status()}}
function hasActivity(ls){try{const m=JSON.parse(ls["fj-meta"]||"{}");if((m.ev||[]).length)return true}catch(e){}try{if(JSON.parse(ls["fm_log"]||"[]").length)return true}catch(e){}
  try{for(const v of Object.values(JSON.parse(ls["fj-state"]||"{}")))if(v&&((v.f&&Object.keys(v.f).length)||(v.notes&&v.notes.length)))return true}catch(e){}return false}
function reloadSoon(msg){try{sessionStorage.setItem("ng-sync-rl",String(Date.now()))}catch(e){}flash(msg||"Synced from your other device");setTimeout(()=>location.reload(),900)}
async function fullSync(why){const r=await sync("full");if(r.reload){let t=0;try{t=+sessionStorage.getItem("ng-sync-rl")||0}catch(e){}if(Date.now()-t>15000)reloadSoon();else{frozen=false}}return r}
function flash(t){let el=document.getElementById("syncFlash");if(!el){el=document.createElement("div");el.id="syncFlash";el.className="syncflash";document.body.appendChild(el)}el.textContent="🔄 "+t;el.classList.add("on");clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove("on"),2600)}

/* ---------- connect / disconnect */
async function connect(tok){const c=cfg();c.tok=tok.trim();c.dev=c.dev||(/iPhone|iPad|Android/.test(navigator.userAgent)?"phone":"computer")+"-"+Math.random().toString(36).slice(2,6);setCfg(c);
  try{await gh("/user")}catch(e){delete c.tok;setCfg(c);throw new Error(e.message==="auth"?"GitHub didn't accept that token.":"Couldn't reach GitHub.")}
  let id=await findGist();
  if(!id){const data={app:"ng-sync",v:1,rev:1,at:Date.now(),dev:c.dev,ls:localAll()};const g=await gh("/gists",{method:"POST",body:JSON.stringify({description:DESC,public:false,files:{[FILE]:{content:await pack(data)}}})});id=g.id;await basePut({rev:1,ls:data.ls});c.gist=id;c.at=Date.now();setCfg(c);return {created:1}}
  c.gist=id;setCfg(c);const r=await sync("full");if(r.err)throw new Error("Connected, but the first sync failed ("+r.err+").");if(r.reload)reloadSoon("Brought in your journal from your other device");return r}
async function disconnect(){const c=cfg();delete c.tok;delete c.gist;delete c.at;setCfg(c);try{const db=await idb();db.transaction("s","readwrite").objectStore("s").delete("base")}catch(e){}status()}

/* ---------- Help › Sync */
function ago(ts){if(!ts)return "never";const m=Math.round((Date.now()-ts)/6e4);return m<1?"just now":m<60?m+" min ago":m<1440?Math.round(m/60)+" h ago":Math.round(m/1440)+" days ago"}
function status(){const s=document.getElementById("syStat");if(!s)return;const c=cfg();const on=!!(c.tok&&c.gist);
  s.className="bkstat "+(!on?"":lastErr?"bad":"good");s.innerHTML=`<i></i><span><b>${on?(lastErr?"Sync problem":"Syncing with GitHub"):"Not set up"}</b><small></small></span>`;
  s.querySelector("small").textContent=on?(lastErr?(lastErr==="auth"?"The token was refused or expired. Disconnect and connect again with a new one.":"Couldn't reach GitHub. It will try again."):"Last synced "+ago(c.at)):"Your journal is saved on this device only.";
  const a=document.getElementById("syOn"),b=document.getElementById("syOff");if(a)a.hidden=!on;if(b)b.hidden=on}
function syncUI(){const h=document.getElementById("help");if(!h||document.getElementById("syBox"))return;const d=document.createElement("div");d.id="syBox";d.className="bkbox";
  d.innerHTML=`<h3>Sync your devices</h3><div id="syStat" class="bkstat"></div>
  <div id="syOff"><p class="cap">Keep your phone and computer in step through a private gist on your GitHub account. Do this once on each device:</p>
   <ol class="cap"><li><a href="https://github.com/settings/tokens/new?scopes=gist&amp;description=Native-Guide%20sync" target="_blank" rel="noopener">Make a GitHub token</a> with only the <b>gist</b> box ticked. Set Expiration to "No expiration" or a long time, then tap Generate token and copy it.</li><li>Paste it here and tap Connect. Use the same token, or a new one, on your other device.</li></ol>
   <div class="bkrow"><input id="syTok" type="password" autocomplete="off" placeholder="Paste token (ghp_…)" style="flex:1;min-width:160px"><button class="primary sm" id="syGo">Connect</button></div></div>
  <div id="syOn" hidden><p class="cap">Syncs when you open the app, when you come back to it, and a minute after changes. Photos don't sync; move them with a backup file.</p><div class="bkrow"><button class="primary sm" id="syNow">Sync now</button><button class="ghost sm" id="syDis">Disconnect</button></div></div>
  <p class="cap" id="syMsg"></p>`;
  const bk=document.getElementById("bkBox");h.insertBefore(d,bk?bk.nextSibling:null);
  const msg=t=>{document.getElementById("syMsg").textContent=t};
  document.getElementById("syGo").onclick=async()=>{const t=document.getElementById("syTok").value;if(!t.trim())return msg("Paste the token first.");msg("Connecting…");
    try{const r=await connect(t);document.getElementById("syTok").value="";msg(r.created?"Connected. This device's journal is now in your private gist. Connect your other device next.":r.reload?"Connected. Bringing in your other device's journal…":"Connected and in sync.");status()}catch(e){msg(e.message)}};
  document.getElementById("syNow").onclick=async()=>{msg("Syncing…");const r=await fullSync("button");msg(r.err?"Couldn't sync: "+r.err:r.reload?"New changes found. Reloading…":r.later?"New changes found. They'll come in once the find or note you're working on is saved or closed.":"Up to date.")};
  document.getElementById("syDis").onclick=async()=>{const b=document.getElementById("syDis");if(!b.dataset.arm){b.dataset.arm=1;b.textContent="Tap again to stop syncing on this device";return}await disconnect();msg("This device stopped syncing. Your gist and your journal here are untouched.")};
  status()}

/* ---------- when to sync */
function start(){const st=document.createElement("style");st.textContent=".syncflash{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 10px);transform:translate(-50%,-30px);opacity:0;z-index:9300;padding:8px 14px;border-radius:999px;background:rgba(20,60,50,.88);color:#fff;font:600 13px/1.2 system-ui,sans-serif;transition:.35s;pointer-events:none}.syncflash.on{transform:translate(-50%,0);opacity:1}#syBox ol{padding-left:18px;margin:4px 0 8px}#syTok{padding:8px 10px;border-radius:10px;border:1px solid var(--line,#ccc);background:#fff;color:#111;font:inherit}";document.head.appendChild(st);
  const tryUI=()=>{syncUI();if(!document.getElementById("syBox"))setTimeout(tryUI,1500)};setTimeout(tryUI,1200);
  if(!cfg().tok)return;
  setTimeout(()=>fullSync("open"),1500);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")fullSync("back");else sync("push")});
  setInterval(()=>{if(document.visibilityState==="visible"){if(owed){if(!editing())fullSync("owed")}else sync("push")}},60000)}
window.__ngSync={sync,fullSync,connect,disconnect,merge3,mergeKey,cfg,localAll,baseGet};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
