const $=s=>document.querySelector(s), main=$('main'), audio=$('audio')
const range=n=>Array.from({length:n},(_,i)=>i)
const escapeHTML=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function today(){
 const t=new Date()
 return Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/86400000
}
const emptyState=()=>({days:{},backup:today(),speed:1,size:16})
let state=peRead()||emptyState()
let lessons={},titles=[],day=1,tab=0,session=-1,index=0,chosen=[],left=-1,paired=[],reviews=[],timer,stamp=today()
const tasks=['Từ và cụm từ','Mẫu câu và bài tập','Ôn tập','Nói với AI'], minutes=[15,15,10,speakingMinutes]

const icon=i=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${shapes[i]}</svg>`
const art=ch=>illustrations[ch]?`<img class="art" src="art/${illustrations[ch]}.webp" alt="">`:escapeHTML(ch)
const taskArt=['📚','📝','🎯','🎙']
let ctx
function tone(type='tap'){
 if(state.muted)return
 try{
 ctx??=new (window.AudioContext||window.webkitAudioContext)()
 if(ctx.state==='suspended')ctx.resume()
 const notes={tap:[740],right:[660,988],wrong:[294,220],finish:[523,659,784,1047],star:[988,1319]}[type]
 notes.forEach((hz,i)=>{
 const osc=ctx.createOscillator(),vol=ctx.createGain(),t=ctx.currentTime+i*.09
 const end=t+(type==='tap'?.065:.22)
 osc.frequency.setValueAtTime(hz,t)
 osc.frequency.exponentialRampToValueAtTime(hz*(type==='tap'?.56:1.01),end)
 vol.gain.setValueAtTime(.0001,t)
 vol.gain.exponentialRampToValueAtTime(.075,t+.006)
 vol.gain.exponentialRampToValueAtTime(.0001,end)
 osc.connect(vol).connect(ctx.destination);osc.start(t);osc.stop(end)
 })
 }catch{}
}
document.addEventListener('click',e=>{
 const target=e.target.closest('button,summary,a,select')
 if(target&&!target.disabled&&target.id!=='sound')tone()
},true)
function soundLabel(){
 const b=$('#sound')
 b.innerHTML=icon(state.muted?9:8)
 b.title=state.muted?'Bật âm thanh nút bấm':'Tắt âm thanh nút bấm'
 b.setAttribute('aria-label',b.title)
 b.setAttribute('aria-pressed',String(!state.muted))
}
function toggleSound(){
 state.muted=!state.muted;save();soundLabel();tone('right')
 if(tab===3)render()
 toast(state.muted?'Đã tắt âm nút bấm. Giọng đọc vẫn bật.':'Đã bật âm nút bấm')
}

const btn=(s,action,c='')=>`<button class="${c}" onclick="${action}">${s}</button>`
const rec=n=>state.days[n]||{}, count=n=>Object.keys(rec(n).parts||{}).length
const complete=()=>Object.values(state.days).filter(r=>r.date).map(r=>r.date).sort((a,b)=>a-b)
function current(){
 const dates=complete()
 return Math.min(180,dates.length+(dates.at(-1)>=today()?0:1))
}
// Calendar activity is independent of lesson numbers and unlocks.
function checkIn(studying=false){
 const t=today()
 let changed=!state.activity
 if(!state.activity){
   state.activity={}
   for(const lesson of Object.values(state.days)){
     for(const date of Object.values(lesson.parts))state.activity[date]=2
   }
 }
 // Cover the gap since the last visit, leaving older history intact.
 if(!Number.isInteger(state.freezeFrom)){
   const previous=Object.keys(state.activity).map(Number).filter(d=>d<=t)
   state.freezeFrom=previous.length?Math.max(...previous):t
   changed=true
 }
 const level=studying?2:1
 if((state.activity[t]||0)<level){state.activity[t]=level;changed=true}
 if(changed)save()
}
const freezeLimit=3
// Derive frozen dates from visits so reopening the app never spends another credit.
function streakHistory(now=today()){
 const visits=Object.keys(state.activity||{}).map(Number).filter(d=>d<=now).sort((a,b)=>a-b)
 const frozen=new Set()
 let run=0,best=0,last=null,left=freezeLimit
 for(const d of visits){
   if(last!==null){
     const gap=d-last-1
     const protectedDays=last>=state.freezeFrom?Math.min(gap,left):0
     for(let offset=1;offset<=protectedDays;offset++)frozen.add(last+offset)
     left-=protectedDays
     if(gap>protectedDays){run=0;left=freezeLimit}
   }
   run++
   best=Math.max(run,best)
   last=d
 }
 return {run:last===now?run:0,best,frozen,left}
}
function streak(){
 const {run,best}=streakHistory()
 return [run,best]
}
const dayLabels=['Chưa vào app','Đã điểm danh','Đang học','Hoàn thành','Đóng băng']
function freezePanel(left){
 return `<details class="freezePanel">
 <summary><span>${art('❄️')} Đóng băng chuỗi</span><b>Còn ${left}/${freezeLimit} ${icon(12)}</b></summary>
 <p>Mỗi chuỗi có 3 lượt. Khi bạn quay lại, mỗi ngày bỏ lỡ tự dùng 1 lượt. Ngày có ❄ giữ chuỗi nhưng không cộng điểm danh hoặc hoàn thành bài.</p>
 <p>Hết lượt mà nghỉ thêm, lần mở tiếp theo bắt đầu chuỗi mới với 3 lượt. Sang tháng mới không tự nạp lượt.</p>
 </details>`
}
// Date navigation only replaces calendar markup. Lesson progress stays read-only.
function studyCalendar(selected=today()){
 const now=today(),date=new Date(selected*86400000)
 const year=date.getUTCFullYear(),month=date.getUTCMonth()
 const monthStart=offset=>Date.UTC(year,month+offset,1)/86400000
 const first=monthStart(0),next=monthStart(1)
 const padding=(new Date(first*86400000).getUTCDay()+6)%7
 const completed=new Set(complete())
 const {frozen,left}=streakHistory(now)
 const level=t=>frozen.has(t)?4:completed.has(t)?3:state.activity?.[t]||0
 const days=range(next-first).map(i=>first+i)
 const attended=days.filter(t=>state.activity?.[t]).length
 const finished=days.filter(t=>completed.has(t)).length
 const label=t=>t>now?'Sắp tới':dayLabels[level(t)]
 const fmt=t=>new Date(t*86400000).toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'})
 const controls=(t,title,content)=>`<button type="button" aria-label="${title}" onclick="browseCalendar(this,${t})">${content}</button>`
 const cells=days.map(t=>`<button type="button" onclick="browseCalendar(this,${t})"
   aria-label="${fmt(t)} · ${label(t)}" aria-pressed="${t===selected}"
   ${t===now?'aria-current="date"':''} class="${t>now?'future':'status'+level(t)}">${t-first+1}${frozen.has(t)?'<span aria-hidden="true">❄</span>':''}</button>`).join('')
 const parts=[]
 for(const [number,r] of Object.entries(state.days)){
   const codes=Object.entries(r.parts).filter(([,t])=>t===selected).map(([i])=>'ABCD'[i])
   if(codes.length)parts.push('Bài '+number+' · Đã xong phiên '+codes.join(', '))
 }
 return `<section class="calendar" aria-label="Lịch học">
   <div class="monthBar">${controls(monthStart(-1),'Tháng trước',icon(13))}
   <strong>Tháng ${month+1} năm ${year}</strong>
   ${controls(next,'Tháng sau',icon(12))}</div>
   <div class="monthDays">${['T2','T3','T4','T5','T6','T7','CN'].map(s=>'<small>'+s+'</small>').join('')}
   ${'<span></span>'.repeat(padding)}${cells}</div>
   <div class="dayInfo" aria-live="polite"><div><strong>${fmt(selected)}</strong>
   <small>${selected===now?'Hôm nay · ':''}${label(selected)}</small>
   ${frozen.has(selected)?'<small>Đã dùng 1 lượt giữ chuỗi. Không cộng ngày học.</small>':''}
   ${parts.map(s=>'<small>'+s+'</small>').join('')}</div>
   ${selected===now?'':controls(now,'Về hôm nay','Hôm nay')}</div>
   <div class="monthTotals"><span><b>${attended}</b> ngày điểm danh</span><span><b>${finished}</b> ngày hoàn thành</span></div>
   ${calendarLegend()}
   ${freezePanel(left)}
 </section>`
}
function browseCalendar(button,selected){
 const calendar=button.closest('.calendar')
 const name=button.getAttribute('aria-label')
 calendar.outerHTML=studyCalendar(selected)
 const target=['Tháng trước','Tháng sau'].includes(name)?'.monthBar [aria-label="'+name+'"]':'[aria-pressed="true"]'
 document.querySelector('.calendar '+target)?.focus({preventScroll:true})
}
function calendarLegend(){
 return '<div class="calendarLegend">'+dayLabels.map((s,i)=>`<small><i class="status${i}">${i===4?"❄":""}</i>${s}</small>`).join('')+'</div>'
}
function save(){
 try{peCloudSave(state)}catch{alert('Không lưu được. Hãy xuất bản sao ngay.')}
}
window.peApplyState=next=>{
 state=next||emptyState()
 checkIn()
 showStreak()
 if(titles.length){if(tab===0&&day!==current())start();else render()}
}
function toast(s){clearTimeout(timer);$('aside').textContent=s;timer=setTimeout(()=>$('aside').textContent='',3500)}
const file=n=>'data/day-'+String(n).padStart(3,'0')+'.json'
async function load(n){
 if(lessons[n])return lessons[n]
 try{
 const res=await fetch(file(n))
 if(!res.ok)return
 const d=await res.json()
 if(d.day===n&&d.vocab?.length&&d.speaking){titles[n-1]=d.title;return lessons[n]=d}
 }catch{}
}
async function start(){
 try{
 const roadmap=await fetch('data/roadmap.json?v=180').then(r=>r.json())
 titles=roadmap.days.map(x=>x.title)
 await load(current())
 go(0)

 }catch{main.textContent='Không tải được dữ liệu. Hãy mở qua GitHub Pages hoặc máy chủ cục bộ rồi tải lại.'}
}
function go(t,n=current()){
 tab=t;day=n;session=-1;render();scrollTo(0,0)
 if(t===0)warm().catch(()=>{})
}
function needsReview(n,lesson,t){
 const start=rec(n).parts?.[0]
 if(!start)return false
 if(rec(lesson.day).queue)return rec(lesson.day).queue.includes(n)
 return lesson.review_from.includes(n)||
   [1,3,7,14,30].some(gap=>start+gap<=t&&start+gap>(rec(n).reviewed||0))
}
async function warm(first=day){
 if(!navigator.serviceWorker||!navigator.onLine)return
 const reg=await navigator.serviceWorker.ready
 const target=lessons[first]
 if(!target)return
 const queue=range(Math.min(3,181-first)).map(i=>first+i)
 // A restored backup can reference review cards that this device has never seen.
 for(let n=1;n<first;n++)if(needsReview(n,target,today()))queue.push(n)
 for(const n of queue){
 if(day!==first||!navigator.onLine)return
 const known=lessons[n]
 const d=await load(n)
 if(!d)continue
 if(known&&!await caches.match(new URL(file(n),location.href)))await fetch(file(n)).catch(()=>{})
 const items=n<first?d.vocab:[...d.vocab,...d.patterns]
 const ids=items.flatMap(x=>x.reply_en?[x.id,x.id+'-reply']:[x.id])
 const pictures=[d.hero,...d.vocab.map(v=>v.emoji)].map(ch=>illustrations[ch]).filter(Boolean)
 reg.active?.postMessage({ids,pictures})
 }
}
function render(){
 audio.pause();window.speechSynthesis?.cancel()
 document.documentElement.classList.toggle('dark',!!state.dark)
 document.documentElement.style.fontSize=state.size+'px'
 $('nav').innerHTML=['Hôm nay','Lộ trình','Thống kê','Cài đặt'].map((s,i)=>btn(icon(i)+s,'go('+i+')',tab===i?'active':'')).join('')

 soundLabel()
 showStreak()
 main.innerHTML=session>=0?study():[home,map,stats,settings][tab]()
 main.querySelector('.report')?.setAttribute('aria-label','Xem thống kê')
 main.querySelectorAll('progress').forEach(p=>p.classList.add('progress'))
}
let quoteDay, quoteIndex=0, quoteButton=null
function quoteFor(d){
 if(quoteDay!==d.day){quoteDay=d.day;quoteIndex=0}
 return d.patterns[quoteIndex]||d.vocab[0]
}
function advanceQuote(button){
 if(!button || button!==quoteButton || !button.isConnected)return
 quoteButton=null
 const d=lessons[day]
 quoteIndex=(quoteIndex+1)%Math.max(1,d.patterns.length)
 const next=quoteFor(d)
 $('.quote h2').textContent=next.en
 $('.quote p').textContent=next.vi
}
function listenQuote(){
 const button=$('.quote .player')
 if(quoteButton===button)advanceQuote(button)
 quoteButton=button
 play(quoteFor(lessons[day]).id,state.speed,()=>advanceQuote(button))
}
function home(){
 const d=lessons[day],k=count(day),dates=complete()
 if(!d)return `<div class="box center empty">${art('🚀')}<h2>Ngày ${day} · ${escapeHTML(titles[day-1])}</h2><p>Chưa tải được bài học. Kiểm tra mạng hoặc thử lại sau.</p>${btn('Tải lại','location.reload()')}${day>1?btn('Xem lại bài trước','go(1)','primary'):''}</div>`
 const next=range(4).find(i=>!rec(day).parts?.[i])
 const phrase=quoteFor(d)
 const desc=[d.vocab.length+' thẻ từ vựng',d.patterns.length+' mẫu câu · '+d.exercises.length+' bài tập','Ôn lại các cụm từ','Thực hành hội thoại']
 const goal=d.type==='test'?'Luyện nói và kiểm tra tổng hợp trong 20 phút để đánh giá tiến bộ.':d.goal.replace(/^Cuối ngày bạn có thể: */i,'')
 const done=k===4
 return `<div class="dashboard"><section>
 <section class="hero"><div class="heroArt"></div>
 <div class="heroText"><div class="eyebrow"><span class="badge">NGÀY ${String(day).padStart(2,'0')} / 180</span><span class="level">${d.level}</span></div>
 <h1>${d.title}</h1><p>${goal.charAt(0).toUpperCase()+goal.slice(1)}</p>
 ${btn((done?'Xem lộ trình':k||rec(day).steps?.[next]?'Học tiếp':'Bắt đầu học')+icon(10),done?'go(1)':'openPart('+next+')','primary')}</div></section>
 <div class="row heading"><h2>${day===current()?'Phiên học hôm nay':'Các phiên học'}</h2><span>${icon(11)} 60 phút</span></div>
 <div class="tasks">${tasks.map((t,i)=>btn(`<i>${art(taskArt[i])}</i><span class="taskInfo"><small>PHIÊN ${'ABCD'[i]}</small><strong>${t}</strong><small>${desc[i]}</small></span><span class="duration">${rec(day).parts?.[i]?icon(14)+' Xong':minutes[i]+' phút'}</span><span class="open">${icon(12)}</span>`,'openPart('+i+')','task t'+i+(rec(day).parts?.[i]?' done':''))).join('')}</div>
 </section>
 <section class="side"><div class="box tracking">
 <div class="row"><h2>Tiến độ ${day===current()?'hôm nay':'ngày '+day}</h2>${btn(icon(2),'go(2)','flat report')}</div>
 <div class="radial-progress" role="progressbar" aria-label="Hoàn thành" aria-valuenow="${k*25}" style="--value:${25*k}"><strong>${25*k}%</strong><small>${k} / 4 phiên</small></div>
 ${studyCalendar()}
 <div class="journey"><div class="row"><strong>Lộ trình 180 ngày</strong><small>${dates.length}/180</small></div><progress value="${dates.length}" max="180"></progress>
 ${done?`<small>${day===180?'Bạn đã về đích!':day===current()?'Hoàn thành! Bài mới mở vào ngày mai.':'Đang xem bài đã học.'}</small>`:''}</div></div>
 <div class="quote box"><label>${icon(19)} CÂU NÓI TRONG NGÀY</label><h2>${phrase.en}</h2><p>${phrase.vi}</p>
 <button class="player" onclick="listenQuote()" aria-label="Nghe câu mẫu"><span>${icon(8)}</span><div>${range(42).map(i=>`<i style="height:${Math.round(6+Math.abs(Math.sin(i*9)*Math.cos(i/5))*26)}px;animation-delay:-${i*43}ms"></i>`).join('')}</div></button></div>
 ${today()-state.backup>=7?btn('Đến lúc sao lưu tiến độ','go(3)'):''}</section></div>`
}

function map(){
 return '<h1>Lộ trình 180 ngày</h1><p>Hoàn thành 4 phiên để mở bài tiếp theo vào ngày mai.</p>'+['Nền tảng giao tiếp','Sinh hoạt hằng ngày','Kể chuyện','Ra ngoài xã hội và kế hoạch','Diễn đạt ý kiến và trải nghiệm','Phản xạ và tình huống thật'].map((t,i)=>`<details ${Math.ceil(current()/30)===i+1?'open':''}><summary>Tháng ${i+1} · ${t}</summary><div class="grid">${range(30).map(j=>tile(i*30+j+1)).join('')}</div></details>`).join('')
}
function tile(n){
 const locked=n>current()
 return `<button id="n${n}" class="${n===current()?'active':count(n)===4?'done':''}" ${locked?'disabled':''} onclick="visit(${n})">${count(n)===4?icon(14):locked?icon(15):art(lessons[n]?.hero||'📖')} Ngày ${n}<small>${escapeHTML(titles[n-1])}</small></button>`
}

async function visit(n){if(n<=current()&&await load(n))go(0,n);else toast('Chưa tải được bài')}

function edit(){return state.days[day]??={parts:{},steps:{}}}
async function openPart(i){
 const d=lessons[day]
 if(i===2){
 const all=new Map(),sources=[]
 for(let n=1;n<day;n++){
 if(!needsReview(n,d,today()))continue
 sources.push(n)
 const prior=await load(n)
 if(!prior)return toast('Cần tải lại bài ngày '+n+' để ôn tập')
 for(const v of prior.vocab)all.set(v.id,v)
 }
 edit().queue=sources;save()
 reviews=all.size?[...all.values()]:d.vocab
 }
 checkIn(true)
 session=i;index=rec(day).steps?.[i]||0
 if((i===2&&index>=reviews.length)||(i===0&&index>=d.vocab.length)||(i===1&&index>d.exercises.length))index=0
 resetQuestion();render();scrollTo(0,0)
}
function resetQuestion(){chosen=[];paired=[];left=-1}
let swipe
main.addEventListener('touchstart',e=>{
 swipe=e.target.closest('.card')&&!e.target.closest('button')?e.touches[0]:null
},{passive:true})
main.addEventListener('touchend',e=>{
 if(!swipe||![0,2].includes(session))return
 const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY
 swipe=null
 if(Math.abs(dx)<60||Math.abs(dy)>Math.abs(dx)/2)return
 const list=session===0?lessons[day].vocab:reviews
 if(dx<0?index+1<list.length:index>0){tone();step(dx<0?1:-1)}
},{passive:true})
function step(delta){
 index=Math.max(0,index+delta)
 edit().steps[session]=index;save();resetQuestion();render();scrollTo(0,0)
}
function finish(){
 checkIn(true)
 const r=edit(),fresh=!r.parts[session]
 if(session===2){for(const n of r.queue)if(Number.isInteger(n)&&n>0&&n<day)rec(n).reviewed=today();delete r.queue}
 if(session===0)r.words=lessons[day].vocab.map(v=>v.id)
 r.parts[session]??=today();r.steps[session]=0
 const win=fresh&&count(day)===4
 if(win)r.date=today()
 save();go(0,day)
 tone(win?'finish':'right');if(win){
 toast('🎉 Hoàn thành ngày '+day+'! Tuyệt lắm!')
 for(let i=0;i<64;i++){
 let p=document.createElement('i');p.className='confetti'
 p.style.cssText='left:'+Math.random()*98+'%;background:'+['#f5b343','#21b08c','#ed747b','#8a94ec'][i%4]+';animation-delay:'+Math.random()+'s'
 document.body.append(p);setTimeout(()=>p.remove(),3200)
 }
 }
}
audio.onplaying=()=>document.body.classList.add('playing')
audio.onpause=audio.onended=audio.onerror=()=>document.body.classList.remove('playing')
function play(id,rate=state.speed,done=null){
 audio.onended=()=>{document.body.classList.remove('playing');done?.()}
 const d=lessons[day],v=[...d.vocab,...d.patterns,...reviews].find(x=>x.id===id.replace(/-reply$/,''))
 const phrase=id.endsWith('-reply')?v?.reply_en:v?.en||d.exercises.find(x=>x.audio_id===id)?.answer
 window.speechSynthesis?.cancel()
 audio.src='audio/'+id+'.mp3';audio.playbackRate=rate
 audio.play().catch(err=>{
 if(err.name==='AbortError')return
 if(!window.speechSynthesis||!phrase)return toast('Không có giọng đọc. Hãy kết nối mạng và thử lại.')
 toast('Đang dùng giọng của trình duyệt')
 const u=new SpeechSynthesisUtterance(phrase);u.lang='en-US';u.rate=rate;u.onend=done; speechSynthesis.speak(u)
 })
}
const listen=(id,title='Nghe',rate='state.speed')=>btn(icon(8)+title,`play('${id}',${rate})`, 'active listen').replace('<button ', '<button aria-label="'+(title||'Nghe câu mẫu')+'" ')
function study(){
 const d=lessons[day]
 let body=''
 if(session===0||session===2){
 const list=session===0?d.vocab:reviews,v=list[index]
 body=`<progress value="${index+1}" max="${list.length}"></progress><div class="box card"><div class="emoji">${art(v.emoji)}</div>
 <h1>${v.en}</h1>${v.pron_vi?'<p>/ '+escapeHTML(v.pron_vi)+' /</p>':''}
 <h2 id="meaning" ${session===2?'hidden':''}>${v.vi}</h2>
 ${session===2?btn('Xem nghĩa',"document.getElementById('meaning').hidden=false;this.remove()"):''}
 <div class="center wrap">${listen(v.id,'Chậm',.75)}${listen(v.id,'Thường',1)}</div>
 ${listen(v.id,'Nghe và đọc theo')}</div>
 <div class="row">${index?btn(icon(13),'step(-1)').replace('<button','<button aria-label="Thẻ trước"'):'<span></span>'}${index+1} / ${list.length}${index+1===list.length?btn('Hoàn thành ✓','finish()','primary'):btn('Thẻ tiếp →','step(1)','primary')}</div>`
 }else if(session===1){
 const g=d.grammar_tip

 body=index?question(d.exercises[index-1]):d.patterns.map((v,i)=>`<div class="box dialogue">
 <label>MẪU CÂU ${i+1}</label>
 <div class="speech"><div><h2>${v.en}</h2><p>${v.vi}</p></div>${listen(v.id,'')}</div>
 ${v.reply_en?`<div class="speech reply"><div><small>Gợi ý trả lời</small>${v.reply_en}</div>${listen(v.id+'-reply','')}</div>`:''}
 </div>`).join('')+`<div class="box grammar"><label>${art('💡')} GHI NHỚ</label><h2>${g.title}</h2><p>${g.explain_vi}</p>${g.examples.join('<br>')}</div>${btn('Làm bài tập '+icon(10),'step(1)','primary wide')}`

 }else{

 const talk=speakingSession(d)
 body=`<div class="box talk"><label>${art('💬')} TÌNH HUỐNG</label><h2>${escapeHTML(talk.scenario)}</h2>
 <section class="agenda"><strong>6 phần · ${speakingMinutes} phút</strong>
 ${speakingPlan.map(([title,t])=>`<div class="row"><span>${title}</span><b>${t} phút</b></div>`).join("")}</section>
 <h3>1. Sao chép hướng dẫn</h3>
 <details><summary>Xem prompt ngày ${day}</summary><textarea id="prompt" rows="7" readonly>${escapeHTML(talk.prompt)}</textarea></details>
 ${btn(icon(23)+' Sao chép prompt','copyPrompt()','primary wide')}
 <h3>2. Chọn AI để luyện nói</h3>
 <p>Dán prompt vào cuộc trò chuyện, bật chế độ giọng nói và luyện tập trong ${speakingMinutes} phút. Nếu AI hỏi khi bạn chưa tập đủ, hãy nói “Tiếp tục và đổi vai nhé”.</p>
 <div class="wrap">${['ChatGPT','Claude','Gemini'].map((x,i)=>`<a target="_blank" rel="noopener" href="https://${['chatgpt.com','claude.ai','gemini.google.com'][i]}">${x} ${icon(35)}</a>`).join('')}</div></div>
 <div class="box"><h3>3. Tự đánh giá</h3><small>Chọn số sao hoặc ghi chú nếu bạn muốn.</small>
 <div class="wrap stars">${range(5).map(i=>`<button class="flat" aria-label="${i+1} sao" onclick="rateTalk(${i+1})">${i<(rec(day).stars||0)?art('⭐'):icon(32)}</button>`).join('')}</div>
 <textarea placeholder="Điều mình hay sai hôm nay" oninput="edit().note=this.value;save()">${escapeHTML(rec(day).note)}</textarea>
 ${btn(icon(26)+' Tôi đã nói xong','finish()','primary wide')}</div>`

 }
 return `<section class="study"><div class="row studyTop">${btn(icon(13)+'Ngày '+day,'go(0,day)','flat')}<small>${minutes[session]} phút</small></div><h1 class="sessionTitle">${art(taskArt[session])}${tasks[session]}</h1>${body}</section>`
}
function rateTalk(value){
 edit().stars=value;save();tone('star')
 document.querySelectorAll('.stars button').forEach((b,i)=>b.innerHTML=i<value?art('⭐'):icon(32))
}
async function copyPrompt(){
 try{await navigator.clipboard.writeText($('#prompt').value);toast('Đã sao chép')}
 catch{$('#prompt').closest('details').open=true;$('#prompt').select();toast('Chọn Sao chép từ vùng văn bản đã chọn')}
}
function question(q){
 let body=''
 if(q.pairs){
 body='<h2>Nối từ với nghĩa</h2>'+q.pairs.map((pair,i)=>{
 let j=(i+2)%q.pairs.length
 return `<div class="pair">${paired.includes(i)?'<span>✓ '+pair[0]+'</span>':btn(pair[0],'left='+i+';render()',left===i?'active':'')}${paired.includes(j)?'<span>✓ '+q.pairs[j][1]+'</span>':btn(q.pairs[j][1],'matchPair('+j+')')}</div>`
 }).join('')
 }else if(q.words){
 body=`<h2>Sắp xếp câu</h2><p>${q.vi}</p><div class="wrap">${chosen.map((id,i)=>btn(q.words[id],'chosen.splice('+i+',1);render()','active')).join('')||'Chọn từng từ bên dưới'}</div><hr><div class="wrap">${q.words.map((w,i)=>chosen.includes(i)?'':btn(w,'chosen.push('+i+');render()')).join('')}</div>${btn('Kiểm tra','checkAnswer()','primary')}`
 }else{
 body=`<h2>${q.sentence||q.vi||'Nghe và chọn đáp án'}</h2>${q.audio_id?listen(q.audio_id):''}<div class="wrap choices">${q.options.map((o,i)=>btn(o,'checkAnswer('+i+')')).join('')}</div>`
 }
 return `<progress value="${index}" max="${lessons[day].exercises.length}"></progress><div class="box"><label>CÂU ${index} / ${lessons[day].exercises.length}</label><div id="exercise">${body}</div><div id="result"></div></div>${btn('Xem mẫu câu','step(-index)','flat')}`
}
function matchPair(j){
 if(left!==j)tone('wrong');if(left!==j)return toast(left<0?'Chọn từ tiếng Anh trước':'Chưa khớp, thử lại nhé')
 tone('right');paired.push(j);left=-1;render()
 if(paired.length===lessons[day].exercises[index-1].pairs.length)correct('Đã nối đủ các cặp')
}
function checkAnswer(i){
 const q=lessons[day].exercises[index-1]
 const value=q.words?chosen.map(k=>q.words[k]).join(' '):q.options[i]
 if(value===q.answer)correct(value)
 else{tone('wrong');document.querySelectorAll('.choices button')[i]?.classList.add('incorrect');toast('Chưa đúng. Thử lại nhé!')}
}
function correct(s){
 tone('right')
 toast('');$('#exercise').innerHTML='<div class="success">'+art('🎉')+'<h2 class="done">Chính xác!</h2><p>'+s+'</p></div>'
 $('#result').innerHTML=index===lessons[day].exercises.length?btn('Hoàn thành ✓','finish()','primary'):btn('Câu tiếp →','step(1)','primary')
}
function stats(){
 const dates=complete(),rs=Object.values(state.days),[run,best]=streak()
 const total=rs.reduce((a,r)=>a+Object.keys(r.parts).reduce((s,i)=>s+minutes[i],0),0)
 const cards=[['Ngày hoàn thành',dates.length],['Lộ trình',(rs.reduce((a,r)=>a+Object.keys(r.parts).length,0)/7.2).toFixed(1)+'%'],['Cụm đã học',new Set(rs.flatMap(r=>r.words||[])).size],['Phút theo giáo án',total],['Chuỗi hiện tại',run],['Kỷ lục',best]]

 return `<h1>Thống kê</h1><div class="grid">${cards.map(([name,value],i)=>`<div class="box"><div class="metric">${art(["📆","🚀","📚","⏳","🔥","🏆"][i])}<h2>${value}</h2></div><small>${name}</small></div>`).join('')}</div>
 <div class="layout"><div class="box"><h2>Lịch học</h2>${studyCalendar()}<p class="streakHint">Ngày đóng băng giữ chuỗi nhưng không cộng số ngày điểm danh. Hoàn thành cả 4 phiên để mở bài tiếp theo vào ngày mai.</p></div>
 <div class="box"><h2>Huy hiệu</h2>${[7,30,60,90,120,150,180].map(n=>`<p>${dates.length>=n?art('🏅'):icon(15)} Ngày ${n} ${n%30?'':' · '+(dates.length>=n?art('🏆'):icon(15))+' Kiểm tra tháng '+n/30}</p>`).join('')}</div></div>`
}
function settings(){
 return `<section class="study"><h1>Cài đặt</h1>${peAccountRow()}<div class="box">
 <div class="row setting">Âm thanh nút bấm<input aria-label="Âm thanh nút bấm" class="toggle" type="checkbox" ${state.muted?"":"checked"} onchange="toggleSound()"></div><div class="row setting">Giao diện ${btn(state.dark?icon(21)+' Tối':icon(22)+' Sáng','state.dark=!state.dark;save();render()')}</div>
 ${[['speed','Giọng đọc',[.75,1]],['size','Cỡ chữ',[16,18,20]]].map(([key,label,values])=>`<div class="row wrap">${label}<select onchange="state.${key}=Number(this.value);save();render()">${values.map(v=>`<option value="${v}" ${state[key]===v?'selected':''}>${v}${key==='speed'?'×':' px'}</option>`).join('')}</select></div>`).join('')}</div>
 <div class="box"><h2>Sao lưu tiến độ</h2><p>Bạn có thể lưu thêm một bản tiến độ vào máy.</p>
 <div class="wrap">${btn(icon(24)+' Xuất JSON','backup()','primary')}${btn(icon(25)+' Nhập JSON',"document.getElementById('restore').click()")}</div>
 <input hidden type="file" accept=".json" id="restore" onchange="restoreFile(this.files[0])"></div></section>`
}
function backup(){
 state.backup=today();save()
 let a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}))
 a.download='Parent-English-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function restoreFile(f){
 if(!f)return
 try{
 const s=JSON.parse(await f.text())
 if(s.freezeFrom!==undefined&&(!Number.isInteger(s.freezeFrom)||s.freezeFrom<1||s.freezeFrom>today()))throw Error()
 if(s.activity!==undefined&&(!s.activity||typeof s.activity!=='object'||Array.isArray(s.activity)||
   Object.entries(s.activity).some(([d,v])=>!/^\d+$/.test(d)||Number(d)<1||Number(d)>today()||![1,2].includes(v))))throw Error()
 if(![16,18,20].includes(s.size)||![1,.75].includes(s.speed)||!Number.isInteger(s.backup)||!s.days||Array.isArray(s.days)||typeof s.days!=='object')throw Error()
 let prev=0,n=0
 for(const [id,r] of Object.entries(s.days)){
 if(id!==String(++n)||n>180||prev===null||!r.steps||!r.parts||Array.isArray(r.parts)||Array.isArray(r.steps)||typeof r.steps!=='object'||typeof r.parts!=='object')throw Error()
 for(const [i,t] of Object.entries(r.parts))if(!/^[0-3]$/.test(i)||!Number.isInteger(t)||t<1||t>today())throw Error()
 for(const [i,j] of Object.entries(r.steps))if(!/^[0-3]$/.test(i)||!Number.isInteger(j)||j<0)throw Error()
 if((r.words&&!Array.isArray(r.words))||(r.queue&&!Array.isArray(r.queue)))throw Error()
 if(Object.keys(r.parts).length===4){
 if(!Number.isInteger(r.date)||r.date<=prev||r.date>today())throw Error()
 prev=r.date
 }else{if(r.date)throw Error();prev=null}
 }
 if(confirm('Thay thế tiến độ trên thiết bị này bằng bản sao đã chọn?')){state=s;save();location.reload()}
 }catch{toast('Không thể nhập. Kiểm tra lại file sao lưu.')}
}
function showStreak(){
 $('#fire').innerHTML=art('🔥')+streak()[0]+' ngày'
 $('#fire').title='Chuỗi điểm danh · Còn '+streakHistory().left+'/3 lượt đóng băng'
}
function onVisible(){
 if(document.hidden)return
 const changed=stamp!==today()
 if(!changed&&state.activity?.[stamp]&&Number.isInteger(state.freezeFrom))return
 stamp=today()
 checkIn(changed&&session>=0)
 showStreak()
 if(changed&&session<0){
   if(tab===0)start()
   else if(tab===1||tab===2)render()
 }
}
document.addEventListener('visibilitychange',onVisible)
window.addEventListener('pageshow',onVisible)
setInterval(onVisible,30000)

onVisible()
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>toast('Chưa bật được chế độ ngoại tuyến'))
start()


