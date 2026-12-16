import fs from "node:fs";
import { createHash } from "node:crypto";
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter(
    (f) =>
      fs.statSync("dist/" + f).isFile() && f !== "sw.js" && f !== "webllm.mjs",
  )
  .map((f) => f.replaceAll("\\", "/"))
  .sort();
const hash = createHash("sha256");
for (const f of files) hash.update(f).update(fs.readFileSync("dist/" + f));
const prefix = "ra7-" + hash.digest("hex").slice(0, 14);
fs.writeFileSync(
  "dist/sw.js",
  `const cacheName='${prefix}', files=${JSON.stringify(["./", ...files])}
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ra7-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope)||u.pathname.includes('/api/'))return
 e.respondWith(caches.open(cacheName).then(async c=>{
 const hit=await c.match(r,{ignoreSearch:true})
 if(!hit)return fetch(r)
 const range=r.headers.get('range')?.match(/^bytes=(\\d+)-(\\d*)$/)
 if(!range)return hit
 const bytes=await hit.arrayBuffer(),start=+range[1],end=range[2]?Math.min(+range[2],bytes.byteLength-1):bytes.byteLength-1
 if(start>end)return new Response(null,{status:416})
 return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Range':'bytes '+start+'-'+end+'/'+bytes.byteLength,'Content-Type':hit.headers.get('Content-Type'),'Content-Length':String(end-start+1)}})
 }))
})`,
);
