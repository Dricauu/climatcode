const CACHE='climatcode-v0.5-2630';
const assets=['./','./index.html','./style.css','./data.js','./search.js','./app.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'].map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('climatcode-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  // Do not cache unrelated same-origin resources or developer documentation.
  const allowed=assets.includes(event.request.url);
  if(event.request.mode==='navigate'){
    event.respondWith(fetch(event.request).catch(()=>caches.match(new URL('./index.html',self.registration.scope).href)));return;
  }
  if(allowed)event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)));
});
