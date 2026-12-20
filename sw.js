importScripts('./ui/cache.js')
const nameKey='parent-english-v2-'+self.registration.scope
const files=['./','index.html','style.css?v=calendar1','app.js?v=calendar1','speaking.js','ui/cache.js',...uiFiles,'manifest.json','mascot-192.png','mascot-512.png','data/roadmap.json','data/future.json']
for(let n=1;n<=30;n++)files.push('data/day-'+String(n).padStart(3,'0')+'.json')
self.oninstall=e=>e.waitUntil(caches.open(nameKey).then(c=>c.addAll(files.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
async function get(request,audio=false){
 const cache=await caches.open(nameKey)
 const url=typeof request==='string'?request:request.url
 const old=await cache.match(url)
 if(audio&&old)return old
 try{
 const res=await fetch(url)
 if(res.ok&&res.status===200)await cache.put(url,res.clone())
 return res
 }catch{return old||Response.error()}
}
self.onmessage=e=>e.waitUntil((async()=>{
 for(const id of e.data)if(/^[\w-]+$/.test(id))await get('audio/'+id+'.mp3',true)
})())
self.onfetch=e=>{
 const req=e.request
 if(!req.url.startsWith(self.registration.scope)||req.method!=='GET')return
 e.respondWith((async()=>{
 const res=await get(req,req.url.endsWith('.mp3'))
 const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range'))
 if(!match||!res.ok)return res
 const data=await res.arrayBuffer(),start=Number(match[1]),end=Math.min(Number(match[2]||data.byteLength-1),data.byteLength-1)
 if(start>end)return new Response(null,{status:416})
 return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':end-start+1,'Content-Range':'bytes '+start+'-'+end+'/'+data.byteLength}})
 })())
}



