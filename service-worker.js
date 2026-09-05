/* Build substitutes a content-derived cache revision and exact public assets. */
const CACHE='class-board-9c0732cddf2c';
const ASSETS=["./assets/icon.svg","./assets/timer-apple.png","./index.html","./manifest.webmanifest","./sounds/chime.wav","./sounds/clap.wav","./sounds/correct.wav","./sounds/deflate.wav","./sounds/drumroll.wav","./sounds/fanfare.wav","./sounds/whistle.wav","./sounds/wrong.wav","./src/alignment.js","./src/clipboard.js","./src/core.js","./src/geometry.css","./src/icons.js","./src/inspector.js","./src/learning.css","./src/main.js","./src/polish.css","./src/sharing.css","./src/style.css","./src/time-appearance.css","./src/vendor/qrcodegen.js","./src/visual-time.js","./src/widget-manager.js","./src/widgets/activity.js","./src/widgets/calendar.js","./src/widgets/clock.js","./src/widgets/image.js","./src/widgets/qr.js","./src/widgets/randomizer.js","./src/widgets/sound.js","./src/widgets/stopwatch.js","./src/widgets/text.js","./src/widgets/timer.js","./src/widgets/visual-timer.js","./src/words.js","./src/workspace.css"];
const base=self.registration.scope;
const allowed=new Set(ASSETS.map(p=>new URL(p,base).href));
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(p=>new URL(p,base).href))));});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('class-board-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})());});
self.addEventListener('fetch',event=>{
  const req=event.request;if(req.method!=='GET')return;const url=new URL(req.url);if(url.origin!==new URL(base).origin||!url.href.startsWith(base))return;
  const key=req.mode==='navigate'?new URL('index.html',base).href:url.origin+url.pathname;
  if(!allowed.has(key))return;
  event.respondWith((async()=>{const cache=await caches.open(CACHE),cached=await cache.match(key);if(cached)return cached;const response=await fetch(req);if(response.ok)await cache.put(key,response.clone());return response;})());
});
