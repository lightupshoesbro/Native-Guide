/* Field Map service worker: app files network-first, map tiles/fonts cache-first (plus the saved-region cache), photos cache-first. */
const V="fm-v94";
const APP=["./","index.html","style.css?v=46","../status.js","../sfx.js","../icons.js?v=3","../icons.css?v=1","fm_terr.js?v=1","fieldmap.js?v=74","fm3d.js?v=9","fm_data.js?v=11","fm_eco.js?v=7","eco_core.js?v=7","lib/maplibre-gl.js","lib/maplibre-gl.css","lib/three.min.js","manifest.webmanifest","aero-map.css?v=1","icons/icon-192.png","bioclip.js?v=24","../notes.js?v=8","../projects.js?v=2","projects-map.js?v=2","cam/label_tokens.json","cam/scene_v1.json","cam/lin.json?v=2","lib/ort/ort.wasm.min.js","lib/ort/ort-wasm-simd-threaded.mjs","lib/ort/ort-wasm-simd-threaded.wasm"];
/* files that never change at the same address (versioned with ?v=, libraries, images) are copied from the old cache on update instead of downloaded again */
const FIXED=u=>/[?&]v=|\/lib\/|\/img\/|\/icons\/|\/dem\/|cam\/lin\.json/.test(u);
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(APP.map(async u=>{const abs=new URL(u,self.registration.scope).href;
  if(FIXED(abs)){const old=await caches.match(abs);if(old){await c.put(abs,old);return}}
  try{const r=await fetch(new Request(u,{cache:"reload"}));if(r.ok)await c.put(abs,r)}catch(err){}}))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>/^fm-v\d/.test(k)&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET")return;
  if(u.origin===location.origin){
    /* fixed files: from the cache, so opening the app doesn't ask GitHub for each one again (GitHub limits how many requests a phone can make) */
    if(FIXED(u.href)){e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r})));return}
    /* the rest: network first, but a GitHub error page (rate limit, outage) or no signal falls back to the saved copy */
    const saved=()=>caches.match(e.request).then(m=>m||caches.match(e.request,{ignoreSearch:true}));
    e.respondWith(fetch(e.request.url,{cache:"no-cache"}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}return saved().then(m=>m||r)}).catch(saved));return}
  if(u.host==="tiles.openfreemap.org"){
    if(/\.pbf$/.test(u.pathname)&&!u.pathname.includes("/fonts/")){e.respondWith(caches.open("fm-tiles").then(c=>c.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}))));return}
    /* tilejson and fonts: network first so tile versions stay current, cache when offline */
    e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open("fm-tiles").then(x=>x.put(e.request,c))}return r}).catch(()=>caches.open("fm-tiles").then(c=>c.match(e.request))));return}
  if(/inaturalist-open-data|static\.inaturalist/.test(u.host)){e.respondWith(caches.open("fm-img").then(c=>c.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok||r.type==="opaque")c.put(e.request,r.clone());return r}))))}});
