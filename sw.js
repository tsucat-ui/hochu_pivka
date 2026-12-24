const C='pivka-4-'+self.registration.scope
const files=['./','./index.html','./app.js','./style.css','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./data/live.json']
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const cache=await caches.open(C)
 try{
 const r=await fetch(e.request)
 if(r.ok){await cache.put(e.request,r.clone());return r}
 return await cache.match(e.request)||r
 }catch{return await cache.match(e.request,{ignoreSearch:true})||Response.error()}
 })())
})
