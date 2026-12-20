importScripts('./ui/cache.js?v=180')
const nameKey='parent-english-v3-'+self.registration.scope
const files=['./','index.html','style.css?v=course180','cloud.js?v=1','app.js?v=course180','speaking.js?v=180','ui/cache.js?v=180',...uiFiles,'manifest.json','mascot-192.png','mascot-512.png','data/roadmap.json?v=180']
files.push('data/day-001.json')
self.oninstall=e=>e.waitUntil(caches.open(nameKey).then(c=>c.addAll(files.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
async function get(request,audio=false){
 const cache=await caches.open(nameKey)
 const url=typeof request==='string'?request:request.url
 const old=await cache.match(url)
 if((audio||url.endsWith('.webp'))&&old)return old
 try{
 const res=await fetch(url)
 if(res.ok&&res.status===200)await cache.put(url,res.clone())
 return res
 }catch{return old||Response.error()}
}
self.onmessage=e=>e.waitUntil((async()=>{
 const {ids=[],pictures=[]}=Array.isArray(e.data)?{ids:e.data}:e.data
 for(const name of new Set(pictures)){
   if(/^[0-9a-f-]+$/.test(name))await get('art/'+name+'.webp',true)
 }
 for(const id of ids){
   if(/^[a-zA-Z0-9_-]+$/.test(id))await get('audio/'+id+'.mp3',true)
 }
})())
self.onfetch=e=>{
 const req=e.request
 if(!req.url.startsWith(self.registration.scope)||req.method!=='GET'||req.url.includes('/api/'))return
 e.respondWith((async()=>{
 const res=await get(req,req.url.endsWith('.mp3'))
 const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range'))
 if(!match||!res.ok)return res
 const data=await res.arrayBuffer(),start=Number(match[1]),end=Math.min(Number(match[2]||data.byteLength-1),data.byteLength-1)
 if(start>end)return new Response(null,{status:416})
 return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':end-start+1,'Content-Range':'bytes '+start+'-'+end+'/'+data.byteLength}})
 })())
}



