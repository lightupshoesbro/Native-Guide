/* Field Map service worker: app files network-first, map tiles/fonts cache-first (plus the saved-region cache), photos cache-first. */
const V="fm-v33";
const APP=["./","index.html","style.css?v=24","fieldmap.js?v=32","fm3d.js?v=9","fm_data.js?v=7","fm_eco.js?v=7","eco_core.js?v=7","lib/maplibre-gl.js","lib/maplibre-gl.css","lib/three.min.js","manifest.webmanifest","icons/icon-192.png","bioclip.js?v=20","cam/label_tokens.json","cam/lin.json","lib/ort/ort.wasm.min.js","lib/ort/ort-wasm-simd-threaded.mjs","lib/ort/ort-wasm-simd-threaded.wasm"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(APP.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>/^fm-v\d/.test(k)&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET")return;
  if(u.origin===location.origin){e.respondWith(fetch(e.request.url,{cache:"no-cache"}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:false}).then(m=>m||caches.match(e.request,{ignoreSearch:true}))));return}
  if(u.host==="tiles.openfreemap.org"){
    if(/\.pbf$/.test(u.pathname)&&!u.pathname.includes("/fonts/")){e.respondWith(caches.open("fm-tiles").then(c=>c.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}))));return}
    /* tilejson and fonts: network first so tile versions stay current, cache when offline */
    e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open("fm-tiles").then(x=>x.put(e.request,c))}return r}).catch(()=>caches.open("fm-tiles").then(c=>c.match(e.request))));return}
  if(/inaturalist-open-data|static\.inaturalist/.test(u.host)){e.respondWith(caches.open("fm-img").then(c=>c.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok||r.type==="opaque")c.put(e.request,r.clone());return r}))))}});
