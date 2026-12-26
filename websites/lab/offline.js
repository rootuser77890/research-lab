// Only serve deliberately saved, read-only copies. Never cache requests or authentication redirects.
const offlineCache='research-offline-v1';
const home=self.registration.scope;
const indexPage='<!doctype html><meta name="viewport" content="width=device-width"><meta charset="utf-8"><title>Research Lab offline</title><style>body{font:18px/1.6 system-ui;background:#ecf8f5;color:#103d48;margin:10vh auto;max-width:640px;padding:20px}a{display:block;color:#116456;margin:12px 0}</style><h1>Research Lab</h1><p>You are offline. Saved courses are read-only on this device.</p>';
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.mode!=='navigate'||!req.url.startsWith(home))return;
 const url=new URL(req.url);
 if(url.search)return;
 const path=req.url.slice(home.length);
 if(/^saved\/[\w-]+$/.test(path)){
 event.respondWith(caches.open(offlineCache).then(async cache=>(await cache.match(req))||Response.redirect(home)));return
 }
 if(path&&path!=='index.html')return;
 event.respondWith(fetch(req).catch(async()=>{
 const cache=await caches.open(offlineCache);
 const pages=await cache.keys();
 const links=await Promise.all(pages.map(async key=>{
 const file=await cache.match(key),title=(await file.text()).match(/<title>([^<]*)<\/title>/)?.[1];
 if(!/^saved\/[\w-]+$/.test(key.url.slice(home.length)))return '';
 return '<a href="'+key.url+'">'+(title||'Saved course')+'</a>'
 }));
 return new Response(indexPage+(links.join('')||'<p>When connected, use Offline to save a course first.</p>')+'<a href="./">Reconnect</a>',{headers:{'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"}})
 }))
})
