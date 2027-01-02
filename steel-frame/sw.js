// 装过一次以后没网也能开。改了文件就把版本号加1
const V='sf-5',F=['./','index.html','app.js','ifc.js','plan.js','model.js','view.js','sheet.js','store.js','stamp.js','lines.js','glyphs.js','backbone.js','manifest.webmanifest','icon-192.png','lib/three.min.js','lib/OrbitControls.js','lib/pdf.min.js','lib/pdf.worker.min.js','lib/pdf-lib.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('sf-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// 自己的代码先走网络，网络不通用缓存；lib不变，先用缓存
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;const lib=u.pathname.includes('/lib/');e.respondWith((async()=>{const c=await caches.open(V),hit=()=>c.match(r,{ignoreSearch:true});if(lib){const h=await hit();if(h)return h}try{const n=await fetch(r);if(n.ok)c.put(r,n.clone());return n}catch(x){const h=await hit();if(h)return h;throw x}})())});
