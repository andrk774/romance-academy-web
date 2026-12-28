const cacheName='ra7-a0f853e41fe8ca', files=["./",".nojekyll","app.js","art.js","assets/Sully.mp3","assets/box-back.png","assets/box-front.png","assets/carryinbooktalk_01.png","assets/carryinbooktalk_02.png","assets/carryinbooktalk_03.png","assets/carryinbooktalk_04.png","assets/carryinbooktalk_05.png","assets/carryingamused_1.png","assets/carryingamused_2.png","assets/carryingamused_3.png","assets/carryingamused_4.png","assets/carryingamused_5.png","assets/cat.png","assets/classroom.png","assets/conversationtheme.mp3","assets/dingbill.wav","assets/glitchglare_01.png","assets/icon192.png","assets/icon512.png","assets/idle_01.png","assets/idle_02.png","assets/idle_03.png","assets/idle_04.png","assets/logo.png","assets/menu.png","assets/menutheme.mp3","assets/monika.png","assets/normalangrytalk_01.png","assets/normalcute_01.png","assets/normaltalk_01.png","assets/normaltalk_02.png","assets/normaltalk_03.png","assets/normaltalk_04.png","assets/normaltalk_05.png","assets/nunito-cyrillic.woff2","assets/nunito-latin.woff2","assets/nunito-license.txt","assets/playgame_01.png","assets/playgame_02.png","assets/playgame_03.png","assets/press-start-2p-cyrillic.woff2","assets/press-start-2p-latin.woff2","assets/press-start-2p-license.txt","assets/recrimination_1.png","assets/rollyngplayball1.png","assets/rollyngplayball2.png","assets/rollyngplayball3.png","assets/rollyngplayball4.png","assets/rollyngplayball5.png","assets/superhappy_01.png","assets/superhappy_02.png","assets/superhappy_03.png","assets/superhappy_04.png","assets/superhappy_05.png","assets/superhappy_06.png","assets/talk1.png","assets/talk2.png","assets/yourreality.mp3","connections.js","engine.js","index.html","interface.css","lang.js","lifecycle.js","manifest.webmanifest","story.js","styles.css","webllm-license.txt","world.js"]
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ra7-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope)||u.pathname.includes('/api/'))return
 e.respondWith(caches.open(cacheName).then(async c=>{
 const hit=await c.match(r,{ignoreSearch:true})
 if(!hit)return fetch(r)
 const range=r.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/)
 if(!range)return hit
 const bytes=await hit.arrayBuffer(),start=+range[1],end=range[2]?Math.min(+range[2],bytes.byteLength-1):bytes.byteLength-1
 if(start>end)return new Response(null,{status:416})
 return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Range':'bytes '+start+'-'+end+'/'+bytes.byteLength,'Content-Type':hit.headers.get('Content-Type'),'Content-Length':String(end-start+1)}})
 }))
})