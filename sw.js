const C='style-296ddcb836',F=["./", "app.css", "app.js", "audio.js", "body.js", "chapter1.js", "draw.js", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "index.html", "main.js", "manifest.webmanifest", "music.js", "sim.js", "skin.js", "stage.js", "story.js", "style.css", "wardrobe.js"],FONT='https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,500;1,6..96,500&family=Jost:wght@400;500&display=swap';
// the lettering comes from the web once and is kept too; if it can't be had, the game still installs
const letters=async c=>{try{const r=await fetch(FONT);if(!r.ok)return;const t=await r.clone().text();await c.put(FONT,r);await Promise.all([...t.matchAll(/url\((https:[^)]+)\)/g)].map(m=>c.add(m[1]).catch(()=>{})))}catch(e){}};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(async c=>{await c.addAll(F.map(f=>new Request(f,{cache:'no-cache'})));await letters(c)}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('style-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// everything is served from the phone, all from one version; a new version downloads quietly and is there the next time it opens
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const nav=e.request.mode==='navigate';
 e.respondWith(caches.open(C).then(async c=>(await c.match(nav?'index.html':e.request))||fetch(e.request)))});
