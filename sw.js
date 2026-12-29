const scope=self.registration.scope,cacheName='farivii-hub-v6';
const assets=["valle.jpg","english.js","sfide.html","challenges.js","avventura.html","lab.js","atlante.js","assistenza.html","support.js","boundless-black-2/Boundless_Black_2_Wiki_ITA/docs/profile-save-reader.js","boundless-black-2/Boundless_Black_2_Wiki_ITA/docs/data/dex-game.json","boundless-black-2/Boundless_Black_2_Wiki_ITA/docs/i18n/en/dex.json","boundless-black-2/Boundless_Black_2_Wiki_ITA/docs/i18n/it/dex.json",'images/Favicon FariVII.png','images/Favicon Boundless Black 2 ITA.png','images/Artwork Boundless Black 2 ITA.png','images/Artwork Heartfelt Gold ITA.png','images/Artwork Platinum Reforged ITA.png','index.html','strumenti.html','aggiornamenti.html','hub.css','hub.js','tools.js','dex.js','updates.js','qr.js','patch-index.json','patch-catalog.js','ios-worker.js','ios.js','ui.css','app.webmanifest','icon-192.png','icon-512.png','boundless-black-2/Randomizer/Randomizer.html','boundless-black-2/Randomizer/extra.js','boundless-black-2/site.css','patch-update.js',...['boundless-black-2','heartfelt-gold','platinum-reforged'].flatMap(g=>['index.html','applica-patch-ios.html','tutorial.html'].map(p=>g+'/'+p))];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(cacheName);
 await Promise.all(assets.map(async p=>{try{const r=await fetch(new URL(p,scope),{cache:'reload'});if(r.ok)await c.put(new URL(p,scope),r)}catch{}}));await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('farivii-hub-')&&key!==cacheName)await caches.delete(key);await clients.claim()})()));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||!r.url.startsWith(scope)||r.headers.has('range'))return;
 const u=new URL(r.url),patch=/\.bps$/i.test(u.pathname);
 const known=assets.includes(u.pathname.slice(new URL(scope).pathname.length));if(!known&&!patch&&!/\/(?:[^/]+\.(?:html|css|js|png|jpg|jpeg|webmanifest)|patch-index\.json)?$/i.test(u.pathname))return;
 if(!known&&/wiki|\/docs\//i.test(u.pathname))return;
 if(!patch)u.search='';if(u.pathname.endsWith('/'))u.pathname+='index.html';
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  if(patch){const saved=await (await caches.open('farivii-patches-v1')).match(u);if(saved)return saved;return fetch(r)}
  try{const response=await fetch(r);if(response.ok){const copy=response.clone();cache.put(u,copy).catch(()=>{})}return response}
  catch{const saved=await cache.match(u);if(saved)return saved;
   if(r.mode==='navigate')return new Response('<html lang="it"><meta name="viewport" content="width=device-width"><p>Pagina non disponibile offline.</p><a href="'+scope+'strumenti.html">Apri gli strumenti</a></html>',{headers:{'Content-Type':'text/html;charset=utf-8'}});return Response.error()}
 })());
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow(scope+'aggiornamenti.html'))});