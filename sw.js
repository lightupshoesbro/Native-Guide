/* Native Guide service worker: app files network-first (cached for offline), species photo sprites cache-first, your own photos from the fj-photos cache. */
const V="ng-v346";
const APP=["./","index.html","icons.js","icons.css","eggs3d.js","notes.js","fieldpage.js","walkshow.js","projects.js","learn.js","names_extra.js","rain.js","bagwx.js","bag.js","bag/sunbeam.webp","bag/ember.webp","bag/silver.webp","bag/lantern.webp","bag/windpollen.webp","bag/firstrain.webp","bag/fulgurite.webp","bag/dust.webp","bag/frostfern.webp","bag3d.js","bag/lens.webp","bag/mix.webp","bag/compass.webp","bag/nest.webp","bag/comb.webp","bag/chrysalis.webp","bag/sage.webp","bag/feather.webp","bag/fluff.webp","bag/litter.webp","bag/resin.webp","bag/pollen.webp","bag/whirly.webp","bag/century.webp","bag/sprout.webp","bag/rainbow.webp","bag/cache1.webp","bag/cache2.webp","bag/cache3.webp","modes.js","web.js","sync.js","sfx.js","status.js","scenes.js","manifest.webmanifest","icons/icon-192.png","m3d/pop.js","m3d/sound.js","m3d/kit.js","m3d/core.js","m3d/bugs.js","m3d/plants.js","m3d/three.min.js","pets3d/pets.js","pets3d/pets.css","pets3d/core.js","pets3d/bugs.js","pets3d/plants.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(APP.map(async u=>{const abs=new URL(u,self.registration.scope).href;
  if(/\/icons\/|manifest/.test(abs)){const old=await caches.match(abs);if(old){await c.put(abs,old);return}}
  try{const r=await fetch(new Request(u,{cache:"reload"}));if(r.ok)await c.put(abs,r)}catch(err){}}))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>/^ng-v/.test(k)&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  if(u.pathname.includes("/_blob/")){e.respondWith(caches.open("fj-photos").then(c=>c.match(u.href)).then(m=>m||new Response("",{status:404})));return}
  if(/\/img\/[bt]\d+\.jpg$/.test(u.pathname)){e.respondWith(caches.open("ng-img").then(c=>c.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}))));return}
  /* network first; a GitHub error page (rate limit, outage) or no signal falls back to the saved copy */
  const saved=()=>caches.match(e.request).then(m=>m||caches.match(e.request,{ignoreSearch:true}));
  e.respondWith(fetch(e.request.url,{cache:"no-cache"}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}return saved().then(m=>m||r)}).catch(saved))});
