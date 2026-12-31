const $=s=>document.querySelector(s), main=$('main'), audio=$('audio')
const range=n=>Array.from({length:n},(_,i)=>i)
const escapeHTML=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function today(){
 const t=new Date()
 return Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/86400000
}
const emptyState=()=>({days:{},backup:today(),speed:1,size:16})
let state=peRead()||emptyState()
let lessons={},titles=[],roadmap=null,total=360,day=1,tab=0,session=-1,index=0,chosen=[],left=-1,paired=[],reviews=[],shown=false,playRun=0,timer,stamp=today(),redo=0
// Part numbers are stored in progress, so they never change. `order` is only how they are shown:
// A vocabulary (0), B grammar (1), C listen-read-write (4), D review (2), E speaking (3).
const order=[0,1,4,2,3], letters='ABDEC', needed=order.length
const tasks=['Từ vựng và phát âm','Ngữ pháp và mẫu câu','Ôn tập','Nói với AI','Nghe, đọc, viết']
const taskArt=['📚','📝','🎯','🎙','🎧']
// Days finished before the one-year plan keep the minutes they were studied with.
// Listening, reading and writing take longer as the texts grow.
function minutesFor(n,i){
 const r=state.days[n]
 if(r?.date&&!r.v)return [15,15,10,20,15][i]
 return [12,13,8,speakingMinutesFor(n),n<=90?15:n<=180?18:n<=270?20:25][i]
}

const icon=i=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${shapes[i]}</svg>`
const art=ch=>ch?.[0]==='~'?drawing(ch):illustrations[ch]?`<img class="art" src="art/${illustrations[ch]}.webp" alt="">`:escapeHTML(ch)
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
// The next lesson opens the day after, or at once when the learner asks for more: three a day at most.
const perDay=3
function current(){
 const dates=complete(),opened=Math.min(state.unlocked||0,dates.length+1)
 return Math.min(total,Math.max(dates.length+(dates.at(-1)>=today()?0:1),opened))
}
// The lesson that may be opened early now, or 0.
function extra(){
 const n=current()
 return rec(n).date&&n<total&&complete().filter(d=>d===today()).length<perDay?n+1:0
}
async function studyMore(){
 const n=extra()
 if(!n)return
 if(!await load(n))return toast('Cần có mạng để mở bài '+n)
 state.unlocked=n;save();go(0)
}
// Calendar activity is independent of lesson numbers and unlocks.
// Opening the app counts once the first lesson is finished. Until then only days with a finished session do.
function checkIn(studying=false){
 const t=today(),begun=complete().length>0
 let changed=false
 if(!state.activity||!begun){
   const before=JSON.stringify(state.activity)
   state.activity={}
   for(const lesson of Object.values(state.days)){
     for(const date of Object.values(lesson.parts))state.activity[date]=2
   }
   changed=JSON.stringify(state.activity)!==before
 }
 // Cover the gap since the last visit, leaving older history intact.
 if(!Number.isInteger(state.freezeFrom)){
   const previous=Object.keys(state.activity).map(Number).filter(d=>d<=t)
   state.freezeFrom=previous.length?Math.max(...previous):t
   changed=true
 }
 const level=studying?2:1
 if(begun&&(state.activity[t]||0)<level){state.activity[t]=level;changed=true}
 if(changed)save()
}
const freezeLimit=3
// Derive frozen dates from visits so reopening the app never spends another credit.
function streakHistory(now=today(),who=state){
 const visits=Object.keys(who.activity||{}).map(Number).filter(d=>d<=now).sort((a,b)=>a-b)
 const frozen=new Set()
 let run=0,best=0,last=null,left=freezeLimit
 for(const d of visits){
   if(last!==null){
     const gap=d-last-1
     const protectedDays=last>=who.freezeFrom?Math.min(gap,left):0
     for(let offset=1;offset<=protectedDays;offset++)frozen.add(last+offset)
     left-=protectedDays
     if(gap>protectedDays){run=0;left=freezeLimit}
   }
   run++
   best=Math.max(run,best)
   last=d
 }
 // `alive` is the run that opening the app today would continue.
 return {run:last===now?run:0,alive:last!==null&&now-last-1<=left?run:0,best,frozen,left}
}
function streak(){
 const {run,best}=streakHistory()
 return [run,best]
}
// ---------- studying a past date again ----------
// `redo` is the calendar date being studied again, or 0. state.redo keeps the parts done for it, by date and lesson,
// and state.made lists the dates completed this way. Streaks and the opening of lessons do not depend on them.
const greenDates=()=>new Set([...complete(),...state.made||[]])
const shortDate=t=>{const x=new Date(t*86400000);return x.getUTCDate()+'/'+(x.getUTCMonth()+1)}
// The lessons studied on a date, or the one that was due when the app was only opened.
function lessonsOn(t){
 const found=Object.keys(state.days).map(Number).filter(n=>Object.values(rec(n).parts).includes(t))
 if(found.length||t>=today()||!state.activity?.[t])return found
 return [Math.min(total,complete().filter(d=>d<t).length+1)]
}
// Parts that count for the date: an unfinished lesson keeps all it has, a finished one only what was done that day.
// A date that is already complete starts again from nothing.
function redone(t,n){
 const r=rec(n),parts=Object.keys(r.parts||{}).map(Number)
 const had=!r.date?parts:greenDates().has(t)?[]:parts.filter(i=>r.parts[i]===t)
 return new Set([...had,...state.redo?.[t]?.[n]||[]])
}
async function relearn(t,n){
 if(!await load(n))return toast('Cần có mạng để mở bài '+n)
 if(rec(n).date&&!state.redo?.[t]?.[n])rec(n).steps={}
 go(0,n,t)
}
// Keeps a finished part. Returns true once the whole lesson has been done again.
function keepRedo(done){
 const lessonsAgain=((state.redo??={})[redo]??={})
 if(done.size<needed){lessonsAgain[day]=[...done];return false}
 delete lessonsAgain[day]
 if(!Object.keys(lessonsAgain).length)delete state.redo[redo]
 if(!greenDates().has(redo))(state.made??=[]).push(redo)
 return true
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
 const completed=greenDates()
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
 const rows=lessonsOn(selected).map(n=>{
   const r=rec(n),codes=order.filter(i=>r.parts?.[i]===selected).map(i=>letters[i]),again=state.redo?.[selected]?.[n]
   const note=again?'Đang học lại: '+again.length+'/'+needed+' phiên':state.made?.includes(selected)?'Đã học lại xong':codes.length?'Đã xong phiên '+codes.join(', '):'Chưa xong phiên nào'
   return `<div class="relearn"><div><strong>Bài ${n} · ${escapeHTML(titles[n-1])}</strong><small>${note}</small></div>
   ${selected<now||r.date?btn(again?'Học tiếp':'Học lại','relearn('+selected+','+n+')'):''}</div>`
 }).join('')
 return `<section class="calendar" aria-label="Lịch học">
   <div class="monthBar">${controls(monthStart(-1),'Tháng trước',icon(13))}
   <strong>Tháng ${month+1} năm ${year}</strong>
   ${controls(next,'Tháng sau',icon(12))}</div>
   <div class="monthDays">${['T2','T3','T4','T5','T6','T7','CN'].map(s=>'<small>'+s+'</small>').join('')}
   ${'<span></span>'.repeat(padding)}${cells}</div>
   <div class="dayInfo" aria-live="polite"><div><strong>${fmt(selected)}</strong>
   <small>${selected===now?'Hôm nay · ':''}${label(selected)}</small>
   ${frozen.has(selected)?'<small>Đã dùng 1 lượt giữ chuỗi. Không cộng ngày học.</small>':''}</div>
   ${selected===now?'':controls(now,'Về hôm nay','Hôm nay')}</div>
   ${rows}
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
 slim()
 try{peCloudSave(state)}catch{alert('Không lưu được. Hãy xuất bản sao ngay.')}
}
// The family server takes at most 262,144 characters, so old writing and long old notes go first.
function slim(){
 if(JSON.stringify(state).length<200000)return
 const all=Object.values(state.days)
 for(const r of all.slice(0,-30))delete r.text
 for(const r of all.slice(0,-60))if(r.note?.length>120)r.note=r.note.slice(0,120)
}
// Progress can arrive at any moment: the network is back, or another phone has saved.
// A session on screen stays as it is, because drawing it again would wipe the words being typed.
window.peApplyState=(next,newcomer)=>{
 const due=current()
 state=next||emptyState()
 checkIn()
 showStreak()
 if(!titles.length||session>=0&&!newcomer)return
 // Move on to the lesson of the day, but stay on an older one that was opened on purpose.
 if(newcomer||tab===0&&!redo&&day===due&&day!==current())start();else render()
}
function toast(s){clearTimeout(timer);$('aside').textContent=s;timer=setTimeout(()=>$('aside').textContent='',3500)}
const file=n=>'data/day-'+String(n).padStart(3,'0')+'.json?v=360'
async function load(n){
 if(lessons[n])return lessons[n]
 try{
 const res=await fetch(file(n))
 if(!res.ok)return
 const d=await res.json()
 if(d.day===n&&d.vocab?.length&&d.skills){titles[n-1]=d.title;return lessons[n]=d}
 }catch{}
}
async function start(){
 try{
 roadmap=await fetch('data/roadmap.json?v=360').then(r=>r.json())
 total=roadmap.total
 titles=roadmap.days.map(x=>x.title)
 await load(current())
 go(0)

 }catch{main.textContent='Không tải được dữ liệu. Hãy mở qua GitHub Pages hoặc máy chủ cục bộ rồi tải lại.'}
}
function go(t,n=current(),again=0){
 tab=t;day=n;redo=again;session=-1;render();scrollTo(0,0)
 if(t===0)warm().catch(()=>{})
}
function needsReview(n,lesson,t){
 const start=rec(n).parts?.[0]
 if(!start)return false
 if(rec(lesson.day).queue)return rec(lesson.day).queue.includes(n)
 return lesson.review_from.includes(n)||
   [1,3,7,14,30].some(gap=>start+gap<=t&&start+gap>(rec(n).reviewed||0))
}
async function warm(first=day,updated=false){
 if(!navigator.serviceWorker||!navigator.onLine)return
 const reg=await navigator.serviceWorker.ready
 const target=lessons[first]
 if(!target)return
 const queue=range(Math.min(3,total+1-first)).map(i=>first+i)
 // A restored backup can reference review cards that this device has never seen.
 for(let n=1;n<first;n++)if(needsReview(n,target,today()))queue.push(n)
 for(const n of queue){
 if(day!==first||!navigator.onLine)return
 const known=lessons[n]
 const d=await load(n)
 if(!d)continue
 // During an update the store found here can be the old one, which is about to be deleted.
 if(updated||known&&!await caches.match(new URL(file(n),location.href)))await fetch(file(n)).catch(()=>{})
 const items=[...d.vocab,...d.patterns],pictures=[d.hero,...d.vocab.flatMap(v=>[v.emoji,...v.scene||[]])],extra=[]
 if(n>=first){
   items.push(...d.skills.listening.lines,...d.pron?.words||[])
   extra.push(d.skills.reading.audio_id,...[...d.exercises,...d.skills.writing].map(x=>x.audio_id))
   for(const q of d.exercises)if(q.type==='picture_choose')pictures.push(...q.options.flatMap(o=>o.split(' ')))
 }
 const ids=[...new Set([...items.flatMap(x=>x.reply_en?[x.id,x.id+'-reply']:[x.id]),...extra.filter(Boolean)])]
 reg.active?.postMessage({ids,pictures:pictures.map(ch=>illustrations[ch]).filter(Boolean)})
 }
}
function render(){
 audio.pause();window.speechSynthesis?.cancel();playRun++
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

// ---------- scores: how much was right on the first try ----------
const percent=([right,all])=>Math.round(100*right/all)
function scoreOf(n){
 const parts=Object.values(rec(n).score||{})
 return parts.length?parts.reduce((a,p)=>[a[0]+p[0],a[1]+p[1]],[0,0]):null
}
function scoreNote(d){
 const score=scoreOf(d.day)
 if(!score)return ''
 const value=percent(score)
 let advice=value>=80?'Đi tiếp yên tâm.':value>=60?'Ổn. Xem lại những câu đã sai.':'Nên ôn lại trước khi đi tiếp.'
 if(value<60&&d.type==='test'){
   const weak=range(29).map(i=>d.day-29+i).filter(n=>scoreOf(n)).sort((a,b)=>percent(scoreOf(a))-percent(scoreOf(b))).slice(0,3)
   if(weak.length)advice='Nên ôn lại ngày '+weak.join(', ')+'.'
 }
 return `<p class="score">Đúng ngay lần đầu: <b>${value}%</b> (${score[0]}/${score[1]}). ${advice}</p>`
}
function place(n){
 if(!roadmap)return ''
 const month=Math.ceil(n/30),stage=Math.floor((month-1)/3)
 return `Chặng ${stage+1} · ${roadmap.stages[stage].title} · Tháng ${month}, tuần ${weekOf(n)}`
}
const weekOf=n=>Math.min(5,Math.floor((n-1)%30/6)+1)

function home(){
 const d=lessons[day],r=rec(day),again=redo&&redone(redo,day),done=!again&&!!r.date,k=again?again.size:done?needed:count(day),dates=complete()
 const got=i=>again?again.has(i):r.parts?.[i]
 if(!d)return `<div class="box center empty">${art('🚀')}<h2>Ngày ${day} · ${escapeHTML(titles[day-1])}</h2><p>Chưa tải được bài học. Kiểm tra mạng hoặc thử lại sau.</p>${btn('Tải lại','location.reload()')}${day>1?btn('Xem lại bài trước','go(1)','primary'):''}</div>`
 const next=order.find(i=>!got(i)),more=!again&&day===current()?extra():0
 const phrase=quoteFor(d)
 const words=d.set?'từ có hình: '+d.set.toLowerCase():d.type==='test'?'từ của cả tháng':'từ có hình · phát âm'
 const desc=[d.vocab.length+' '+words,d.patterns.length+' mẫu câu · '+d.exercises.length+' bài tập','Ôn lại từ và câu cũ','Luyện nói theo tình huống','Hội thoại, bài đọc, '+(d.skills.free?'tự viết':d.skills.writing.length+' câu viết')]
 const goal=d.type==='test'?'Kiểm tra từ, ngữ pháp, nghe, đọc, viết và nói của cả tháng.':d.goal.replace(/^Cuối ngày bạn có thể: */i,'')
 const status=i=>got(i)?icon(14)+' Xong':minutesFor(day,i)+' phút'
 return `<div class="dashboard"><section>
 <section class="hero"><div class="heroArt"></div>
 <div class="heroText"><div class="eyebrow"><span class="badge">NGÀY ${String(day).padStart(2,'0')} / ${total}</span><span class="level">${d.level}</span></div>
 <h1>${d.title}</h1><p>${goal.charAt(0).toUpperCase()+goal.slice(1)}</p>
 ${btn((more?'Học thêm bài '+more:done?'Xem lộ trình':k||rec(day).steps?.[next]?'Học tiếp':again?'Học lại':'Bắt đầu học')+icon(10),more?'studyMore()':done?'go(1)':'openPart('+next+')','primary')}</div></section>
 <div class="row heading"><h2>${again?'Học lại'+(greenDates().has(redo)?'':' cho ngày '+shortDate(redo)):day===current()?'Phiên học hôm nay':'Các phiên học'}</h2><span>${icon(11)} ${order.reduce((s,i)=>s+minutesFor(day,i),0)} phút</span></div>
 <div class="tasks">${order.map(i=>btn(`<i>${art(taskArt[i])}</i><span class="taskInfo"><small>PHIÊN ${letters[i]}</small><strong>${tasks[i]}</strong><small>${desc[i]}</small></span><span class="duration">${status(i)}</span><span class="open">${icon(12)}</span>`,'openPart('+i+')','task t'+i+(got(i)?' done':''))).join('')}</div>
 </section>
 <section class="side"><div class="box tracking">
 <div class="row"><h2>Tiến độ ${again?'học lại':day===current()?'hôm nay':'ngày '+day}${peWho()}</h2>${btn(icon(2),'go(2)','flat report')}</div>
 <div class="radial-progress" role="progressbar" aria-label="Hoàn thành" aria-valuenow="${k*20}" style="--value:${20*k}"><strong>${20*k}%</strong><small>${done?'Hoàn thành':k+' / '+needed+' phiên'}</small></div>
 ${scoreNote(d)}
 ${studyCalendar(redo||today())}
 <div class="journey"><div class="row"><strong>Lộ trình 1 năm</strong><small>${dates.length}/${total}</small></div><progress value="${dates.length}" max="${total}"></progress>
 <small>${place(day)}</small>
 ${done?`<small>${day===total?'Bạn đã về đích!':day!==current()?'Đang xem bài đã học.':more?'Hoàn thành! Bài mới mở vào ngày mai. Còn sức thì học thêm luôn.':'Hôm nay đã học đủ '+perDay+' bài. Nghỉ cho nhớ lâu, mai học tiếp nhé.'}</small>`:''}</div></div>
 <div class="quote box"><label>${icon(19)} CÂU NÓI TRONG NGÀY</label><h2>${phrase.en}</h2><p>${phrase.vi}</p>
 <button class="player" onclick="listenQuote()" aria-label="Nghe câu mẫu"><span>${icon(8)}</span><div>${range(42).map(i=>`<i style="height:${Math.round(6+Math.abs(Math.sin(i*9)*Math.cos(i/5))*26)}px;animation-delay:-${i*43}ms"></i>`).join('')}</div></button></div>
 ${today()-state.backup>=7?btn('Đến lúc sao lưu tiến độ','go(3)'):''}</section></div>`
}

// ---------- the year at a glance: 4 stages, 12 months, 5 weeks each ----------
function map(){
 if(!roadmap)return ''
 const now=current(),month=Math.ceil(now/30),done=complete().length,more=extra()
 const kind=n=>rec(n).date?'done':n===now?'active':n>now&&n!==more?'locked':''
 const label=n=>`aria-label="Ngày ${n}: ${escapeHTML(titles[n-1])}${n===more?', mở để học thêm':n>now?', chưa mở':''}" title="${escapeHTML(titles[n-1])}"`
 const mark={review:'🔁',test:'🎯',learn:''}
 const chip=n=>`<button class="${kind(n)}" ${label(n)} onclick="visit(${n})"><b>${n}</b><span>${rec(n).date?'✓':art(mark[roadmap.days[n-1].type])}</span></button>`
 const row=n=>`<button class="${kind(n)}" ${label(n)} onclick="visit(${n})">${art(roadmap.days[n-1].hero)}<span><small>Ngày ${n}</small><br>${escapeHTML(titles[n-1])}</span>${rec(n).date?icon(14):n>now&&n!==more?icon(15):icon(12)}</button>`
 const week=(m,w)=>{
   const first=(m-1)*30+(w-1)*6+1,days=range(6).map(i=>first+i),here=now>=first&&now<first+6
   return `<div class="week"><div class="weekHead"><b>Tuần ${w}</b><span>${escapeHTML(roadmap.weeks[(m-1)*5+w-1])}</span></div>
   ${here?`<div class="dayRows">${days.map(row).join('')}</div>`:`<div class="chips">${days.map(chip).join('')}</div>`}</div>`
 }
 const monthBlock=m=>{
   const info=roadmap.months[m-1],finished=range(30).filter(i=>rec((m-1)*30+i+1).date).length
   return `<details class="month" ${m===month?'open':''}><summary><strong>Tháng ${m} · ${info.title}</strong><small>${finished}/30 · ${info.level}</small></summary>${range(5).map(i=>week(m,i+1)).join('')}</details>`
 }
 return `<h1>Lộ trình 1 năm</h1>
 <div class="box mapTop"><div class="row"><strong>Đã xong ${done}/${total} ngày</strong><small>Tháng ${month}, tuần ${weekOf(now)}</small></div><progress value="${done}" max="${total}"></progress>
 <p>Đích đến: B1+ sau 12 tháng. Học xong đủ ${needed} phiên thì hôm sau mở bài mới. Muốn nhanh hơn, mỗi ngày học được tối đa ${perDay} bài.</p>
 ${btn('Vào bài đang học: ngày '+now+' '+icon(10),'visit('+now+')','primary wide')}</div>`+
 roadmap.stages.map((s,i)=>`<section class="phase"><div class="row"><h2>Chặng ${i+1} · ${s.title}</h2><span class="level">${s.level}</span></div><p>${s.goal}</p>${s.months.map(monthBlock).join('')}</section>`).join('')
}

async function visit(n){
 if(n===extra())return studyMore()
 if(n>current())return toast(rec(n-1).date?'Hôm nay đã học đủ '+perDay+' bài. Bài '+n+' mở vào ngày mai.':'Ngày '+n+': '+titles[n-1]+'. Mở khi bạn học xong ngày '+(n-1)+'.')
 if(await load(n))go(0,n);else toast('Chưa tải được bài')
}

function edit(){return state.days[day]??={parts:{},steps:{}}}
// Every later review of a day starts further down its list, so all its words come back.
const turn=(list,k)=>[...list.slice(k%list.length),...list.slice(0,k%list.length)]
// Take a few words from each day in turn so a long review stays short.
function spread(groups,limit){
 const picked=new Map()
 for(let k=0;picked.size<limit&&groups.some(g=>k<g.length);k++)
   for(const g of groups)if(k<g.length&&picked.size<limit)picked.set(g[k].id,g[k])
 return [...picked.values()]
}
function lastStep(i){
 const d=lessons[day]
 return [d.vocab.length-1+(d.pron?1:0),d.exercises.length,reviews.length-1,0,d.skills.writing.length+(d.skills.free?2:1)][i]
}
async function openPart(i){
 const d=lessons[day]
 if(i===2){
 const groups=[],sources=[],sentences=[]
 for(let n=1;n<day;n++){
 if(!needsReview(n,d,today()))continue
 sources.push(n)
 const prior=await load(n)
 if(!prior)return toast('Cần tải lại bài ngày '+n+' để ôn tập')
 const age=today()-(rec(n).parts?.[0]||today()),round=[3,7,14,30].filter(gap=>gap<=age).length
 groups.push(turn(prior.vocab,round*5))
 }
 // Sentences from yesterday and a week ago are recalled from Vietnamese.
 for(const n of [day-1,day-7]){
 if(n<1||!count(n))continue
 const prior=await load(n)
 if(prior)for(const p of prior.patterns.slice(0,4))sentences.push({...p,sentence:true})
 }
 edit().queue=sources;save()
 const words=spread(groups,30)
 reviews=[...(words.length?words:d.vocab),...sentences]
 }
 checkIn(true)
 session=i;index=rec(day).steps?.[i]||0
 if(index>lastStep(i))index=0
 resetQuestion();render();scrollTo(0,0)
}
function resetQuestion(){chosen=[];paired=[];left=-1;shown=false}
let swipe
main.addEventListener('touchstart',e=>{
 swipe=e.target.closest('.card')&&!e.target.closest('button')?e.touches[0]:null
},{passive:true})
main.addEventListener('touchend',e=>{
 if(!swipe||![0,2].includes(session))return
 const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY
 swipe=null
 if(Math.abs(dx)<60||Math.abs(dy)>Math.abs(dx)/2)return
 if(dx<0?index<lastStep(session):index>0){tone();step(dx<0?1:-1)}
},{passive:true})
function step(delta){
 index=Math.max(0,index+delta)
 edit().steps[session]=index;save();resetQuestion();render();scrollTo(0,0)
}
function finish(){
 const r=edit(),fresh=!r.parts[session],date=redo,again=redo&&redone(redo,day).add(session)
 if(session===2){for(const n of r.queue||[])if(Number.isInteger(n)&&n>0&&n<day)rec(n).reviewed=today();delete r.queue}
 if(session===1||session===4)scorePart(r)
 r.parts[session]??=today();delete r.steps[session]
 if(!r.date)r.v=2
 const win=fresh&&!r.date&&count(day)>=needed
 if(win)r.date=today()
 const old=!greenDates().has(date),over=again&&keepRedo(again)
 checkIn(true);save();go(0,day,over?0:date)
 // Show the date that has just been completed.
 if(over)$('.calendar').outerHTML=studyCalendar(date)
 tone(win||over?'finish':'right');if(win||over){
 toast(over?'🎉 Đã học lại xong bài '+day+(old?'. Ngày '+shortDate(date)+' đã hoàn thành!':'!'):'🎉 Hoàn thành ngày '+day+'! Tuyệt lắm!')
 for(let i=0;i<64;i++){
 let p=document.createElement('i');p.className='confetti'
 p.style.cssText='left:'+Math.random()*98+'%;background:'+['#f5b343','#21b08c','#ed747b','#8a94ec'][i%4]+';animation-delay:'+Math.random()+'s'
 document.body.append(p);setTimeout(()=>p.remove(),3200)
 }
 }
}
// Remember the first try at each question; it becomes the day's score when the part is finished.
function mark(key,ok){
 const r=edit(),tries=((r.tries??={})[session]??={})
 if(tries[key]===undefined){tries[key]=ok?1:0;save()}
}
function scorePart(r){
 const values=Object.values(r.tries?.[session]||{})
 if(!values.length)return
 ;(r.score??={})[session===1?'b':'c']??=[values.filter(Boolean).length,values.length]
 delete r.tries[session]
 if(!Object.keys(r.tries).length)delete r.tries
}

audio.onplaying=()=>document.body.classList.add('playing')
audio.onpause=audio.onended=audio.onerror=()=>document.body.classList.remove('playing')
function play(id,rate=state.speed,done=null){
 audio.onended=()=>{document.body.classList.remove('playing');done?.()}
 window.speechSynthesis?.cancel()
 audio.src='audio/'+id+'.mp3';audio.playbackRate=rate
 audio.play().catch(err=>{
 if(err.name==='AbortError')return
 const text=spoken(id)
 if(!window.speechSynthesis||!text)return toast('Không có giọng đọc. Hãy kết nối mạng và thử lại.')
 toast('Đang dùng giọng của trình duyệt')
 speak(text,rate,done)
 })
}
// What an audio file says, for the phone's own voice when the file cannot be loaded.
function spoken(id){
 const d=lessons[day],s=d.skills
 if(id===s.reading.audio_id)return s.reading.text
 const v=[...d.vocab,...d.patterns,...reviews,...s.listening.lines,...d.pron?.words||[]].find(x=>x.id===id.replace(/-reply$/,''))
 if(v)return id.endsWith('-reply')?v.reply_en:v.en
 const q=[...d.exercises,...s.writing].find(x=>x.audio_id===id)
 return q?.say||q?.answers?.[0]
}
// One utterance per sentence: some phones stop long ones halfway.
function speak(text,rate,done){
 const parts=text.match(/(?:Mr\.|Mrs\.|Ms\.|Dr\.|[^.!?\n])+[.!?]*["”]?\s*/g)||[text]
 parts.forEach((part,i)=>{
 const u=new SpeechSynthesisUtterance(part.trim());u.lang='en-US';u.rate=rate
 if(i===parts.length-1)u.onend=done
 speechSynthesis.speak(u)
 })
}
const listen=(id,title='Nghe',rate='state.speed')=>btn(icon(8)+title,`play('${id}',${rate})`, 'active listen').replace('<button ', '<button aria-label="'+(title||'Nghe câu mẫu')+'" ')

// ---------- A and D: cards ----------
const tints=['sky','mint','peach','lilac','butter','rose']
// A picture is one emoji or drawing, sometimes with a small second one that completes the scene.
function scene(name){
 const [first,...rest]=name.split(' ')
 return art(first)+rest.map(x=>'<span class="extra">'+art(x)+'</span>').join('')
}
function picture(v){
 const tint=tints[[...v.en].reduce((a,c)=>a+c.charCodeAt(0),0)%tints.length]
 return `<div class="picture ${tint}"><div class="pictureArt">${scene([v.emoji,...v.scene||[]].join(' '))}</div></div>`
}
function wordCard(v,hidden=false){
 return `<div class="box card">${picture(v)}<h1>${v.en}</h1>${v.ipa?'<p class="ipa">/'+escapeHTML(v.ipa)+'/</p>':''}
 <h2 id="secret" ${hidden?'hidden':''}>${v.vi}</h2>
 ${hidden?btn('Xem nghĩa','reveal(this)'):''}
 <div class="center wrap">${listen(v.id,'Chậm',.75)}${listen(v.id,'Thường',1)}</div>
 ${listen(v.id,'Nghe và đọc theo')}</div>`
}
function sentenceCard(v){
 return `<div class="box card sentence"><label>NÓI CÂU NÀY BẰNG TIẾNG ANH</label><h2>${v.vi}</h2>
 <div id="secret" hidden><h1>${v.en}</h1><div class="center wrap">${listen(v.id,'Chậm',.75)}${listen(v.id,'Thường',1)}</div></div>
 ${btn('Tôi đã nói, xem đáp án','reveal(this)','primary')}</div>`
}
function reveal(button){$('#secret').hidden=false;button.remove()}
function pronCard(p){
 return `<div class="box pron"><label>PHÁT ÂM TUẦN NÀY</label><h2>${p.title}</h2><p>${p.explain}</p>
 ${p.words.map(w=>`<div class="line"><div><strong>${w.en}</strong>${w.ipa?'<small>/'+escapeHTML(w.ipa)+'/</small>':''}</div>${listen(w.id,'')}</div>`).join('')}
 <p><small>Nghe từng mục rồi đọc to theo. Nhớ đọc rõ âm cuối.</small></p></div>`
}
function pager(length){
 return `<div class="row">${index?btn(icon(13),'step(-1)').replace('<button','<button aria-label="Thẻ trước"'):'<span></span>'}${index+1} / ${length}${index+1===length?btn('Hoàn thành ✓','finish()','primary'):btn('Thẻ tiếp →','step(1)','primary')}</div>`
}
function vocabulary(d){
 const length=lastStep(0)+1
 return `<progress value="${index+1}" max="${length}"></progress>${index<d.vocab.length?wordCard(d.vocab[index]):pronCard(d.pron)}${pager(length)}`
}
function review(){
 const v=reviews[index]
 return `<progress value="${index+1}" max="${reviews.length}"></progress>${v.sentence?sentenceCard(v):wordCard(v,true)}${pager(reviews.length)}`
}

// ---------- B: patterns, grammar, exercises ----------
function grammar(d){
 const g=d.grammar_tip
 return index?question(d.exercises[index-1]):d.patterns.map((v,i)=>`<div class="box dialogue">
 <label>MẪU CÂU ${i+1}</label>
 <div class="speech"><div><h2>${v.en}</h2><p>${v.vi}</p></div>${listen(v.id,'')}</div>
 ${v.reply_en?`<div class="speech reply"><div><small>Gợi ý trả lời</small>${v.reply_en}</div>${listen(v.id+'-reply','')}</div>`:''}
 </div>`).join('')+`<div class="box grammar"><label>${art('💡')} GHI NHỚ</label><h2>${g.title}</h2><p>${g.explain_vi}</p>${g.examples.join('<br>')}</div>${btn('Làm bài tập '+icon(10),'step(1)','primary wide')}`
}

// ---------- E: speaking with an AI app ----------
const platform=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'ios':/Android/i.test(navigator.userAgent)?'android':'web'
// [name, web address, takes the prompt from the link, iPhone scheme, Android scheme, Android package]
// Gemini ignores a prompt in its link, so there it still has to be pasted.
const assistants=[['ChatGPT','chatgpt.com/',true,'chatgpt','https','com.openai.chatgpt'],['Claude','claude.ai/new',true,'claude','claude','com.anthropic.claude'],['Gemini','gemini.google.com/app',false,'googlegemini','https','com.google.android.apps.bard']]
// A note cut in the middle of an emoji leaves half a character, which cannot go into a link.
const webLink=([,path,fills],prompt)=>'https://'+path+(fills?'?q='+encodeURIComponent(prompt.replace(/\p{Cs}/gu,'')):'')
function appLink(a,prompt){
 const [,,fills,ios,android,pack]=a,web=webLink(a,prompt),rest=web.replace('https://','')
 if(platform==='ios')return ios+'://'+(fills?rest:'')
 // Android opens the installed app, or the web page when it is missing.
 if(platform==='android')return 'intent://'+rest+'#Intent;scheme='+android+';package='+pack+';S.browser_fallback_url='+encodeURIComponent(web)+';end'
 return web
}
function recentNotes(){
 const notes=[]
 for(let n=day;n>0&&notes.length<3;n--){const note=englishPieces(rec(n).note);if(note)notes.push('Day '+n+': '+note.slice(0,300))}
 return notes
}
// The learner asks for help in English too, so the AI never slips into a Vietnamese accent.
const askAI=[['Vietnamese, please.','Giải thích bằng tiếng Việt'],['American accent, please.','Đọc lại cho chuẩn giọng Mỹ'],["Let's continue.",'Nói tiếp khi AI dừng sớm'],["Let's stop.",'Kết thúc buổi nói']]
function speaking(d){
 const talk=speakingSession(d,recentNotes(),rec(day).text?.trim())
 return `<div class="box talk"><label>${art('💬')} TÌNH HUỐNG</label><h2>${escapeHTML(talk.scenario)}</h2>
 ${talk.role?`<p>AI đóng vai ${escapeHTML(talk.role)}.</p>`:''}
 <section class="agenda"><strong>${talk.plan.length} phần · ${talk.minutes} phút</strong>
 ${talk.plan.map(([title,t])=>`<div class="row"><span>${title}</span><b>${t} phút</b></div>`).join('')}</section>
 <h3>1. Mở ứng dụng AI để luyện nói</h3>
 <p>Bấm <b>ChatGPT</b> hoặc <b>Claude</b>: prompt của bài tự điền vào ô chat. Bạn bấm gửi, bật chế độ nói rồi chào <b>“Hello!”</b></p>
 <div class="apps">${assistants.map(a=>`<a class="${a[0]}" href="${appLink(a,talk.prompt)}" ${platform==='web'?'target="_blank" rel="noopener"':''} onclick="copyPrompt(${a[2]})">${a[0]} ${icon(35)}</a>`).join('')}</div>
 <p><small>Gemini không nhận prompt điền sẵn: giữ ngón tay ở ô nhập, chọn <b>Dán</b> rồi gửi. Ứng dụng khác mở ra mà ô chat trống thì cũng dán như vậy.</small></p>
 ${platform==='web'?'':`<p class="fallback"><small>Chưa cài ứng dụng? Mở bản web: ${assistants.map(a=>`<a href="${webLink(a,talk.prompt)}" target="_blank" rel="noopener" onclick="copyPrompt(${a[2]})">${a[0]}</a>`).join(' · ')}</small></p>`}
 <section class="agenda say"><strong>AI chỉ nói tiếng Anh, câu ngắn. Khi cần, bạn nói:</strong>
 ${askAI.map(([say,why])=>`<div class="row"><b>“${say}”</b><div>${why}</div></div>`).join('')}</section>
 <p><small>Lần đầu dùng: vào cài đặt giọng nói của ChatGPT hoặc Claude, chọn ngôn ngữ English.</small></p>
 <details><summary>Xem prompt ngày ${day}</summary><textarea id="prompt" rows="9" readonly>${escapeHTML(talk.prompt)}</textarea></details>
 ${btn(icon(23)+' Chỉ sao chép prompt','copyPrompt()','wide')}</div>
 <div class="box"><h3>2. Tự đánh giá</h3><small>Chọn số sao. Thoát chế độ nói rồi nhắn “notes”: AI viết nhận xét. Dán đoạn NOTES vào ô dưới để buổi sau được luyện lại đúng lỗi đó.</small>
 <div class="wrap stars">${range(5).map(i=>`<button class="flat" aria-label="${i+1} sao" onclick="rateTalk(${i+1})">${i<(rec(day).stars||0)?art('⭐'):icon(32)}</button>`).join('')}</div>
 <textarea maxlength="500" placeholder="Ví dụ: I fine → I’m fine" oninput="edit().note=this.value;save()">${escapeHTML(rec(day).note)}</textarea>
 ${btn(icon(26)+' Tôi đã nói xong','finish()','primary wide')}</div>`
}

// ---------- C: listen, read, write ----------
let solved=''
const locked=kind=>solved.includes(' '+day+kind)?'':'disabled'
function quiz(questions,kind){
 return questions.map((q,i)=>`<div class="quiz"><p><b>${i+1}. ${escapeHTML(q.q)}</b></p><div class="choices">${q.options.map((o,j)=>btn(escapeHTML(o),`choose(this,'${kind}',${i},${j})`)).join('')}</div></div>`).join('')
}
function choose(button,kind,i,j){
 const q=lessons[day].skills[kind].questions[i],ok=q.options[j]===q.answer
 mark(kind[0]+i,ok)
 if(!ok){tone('wrong');button.classList.add('incorrect');return toast('Chưa đúng. Thử lại nhé!')}
 tone('right');toast('')
 const group=button.parentElement
 button.classList.add('right');group.dataset.solved='1'
 group.querySelectorAll('button').forEach(b=>b.disabled=true)
 if(!document.querySelector('.quiz .choices:not([data-solved])')){solved+=' '+day+kind;$('#next').disabled=false}
}
function listening(s){
 return `<div class="box"><label>BƯỚC 1 · NGHE</label><h2>Nghe trước, chưa xem chữ</h2><p>Nghe cả đoạn hai lần rồi trả lời.</p>
 <div class="wrap">${btn(icon(16)+' Nghe cả đoạn','playLines(state.speed)','primary')}${btn('Nghe chậm','playLines(.75)')}</div>
 ${quiz(s.questions,'listening')}
 <details class="script"><summary>Xem lời thoại</summary>${s.lines.map(l=>`<div class="line" id="${l.id}"><b>${l.who}</b><div>${escapeHTML(l.en)}${l.vi?'<small>'+escapeHTML(l.vi)+'</small>':''}</div>${listen(l.id,'')}</div>`).join('')}</details></div>
 <button id="next" class="primary wide" onclick="step(1)" ${locked('listening')}>Tiếp: Đọc →</button>`
}
function playLines(rate){
 const lines=lessons[day].skills.listening.lines,run=++playRun
 let i=0
 const next=()=>{
 if(run!==playRun)return
 document.querySelectorAll('.line.speaking').forEach(x=>x.classList.remove('speaking'))
 const line=lines[i++]
 if(!line)return
 document.getElementById(line.id)?.classList.add('speaking')
 play(line.id,rate,()=>setTimeout(next,400))
 }
 next()
}
function reading(s){
 return `<div class="box"><label>BƯỚC 2 · ĐỌC</label><p>${day>180?'Thử nghe cả bài một lần trước, rồi mới đọc chữ.':'Nghe và dò theo chữ, rồi tự đọc to lại.'}</p>
 <div class="wrap">${listen(s.audio_id,'Nghe cả bài')}${listen(s.audio_id,'Nghe chậm',.75)}</div><div class="reading">${s.text.split(/\n+/).map(p=>'<p>'+escapeHTML(p)+'</p>').join('')}</div>
 ${s.vi?`<details class="script"><summary>Xem bản dịch</summary><p>${escapeHTML(s.vi)}</p></details>`:''}
 ${quiz(s.questions,'reading')}</div>
 <button id="next" class="primary wide" onclick="step(1)" ${locked('reading')}>Tiếp: Viết →</button>
 ${btn(icon(13)+'Về phần nghe','step(-1)','flat')}`
}
function writing(item){
 const all=lessons[day].skills.writing.length
 return `<div class="box write"><label>BƯỚC 3 · VIẾT ${index-1} / ${all}</label>
 ${item.vi?`<h2>${escapeHTML(item.vi)}</h2><p>Viết câu này bằng tiếng Anh.</p>`:`<h2>Nghe rồi viết lại</h2><div class="wrap">${listen(item.audio_id,'Nghe',1)}${listen(item.audio_id,'Chậm',.75)}</div>`}
 ${typingBox()}<div id="result"></div></div>
 ${btn(icon(13)+'Câu trước','step(-1)','flat')}`
}
function skills(d){
 const s=d.skills
 return `<progress value="${index+1}" max="${lastStep(4)+1}"></progress>${index===0?listening(s.listening):index===1?reading(s.reading):index<s.writing.length+2?writing(s.writing[index-2]):ownWriting(d)}`
}
// The learner's own sentences. Nobody marks them here: the AI teacher corrects them in the speaking part.
function ownWriting(d){
 const free=d.skills.free,text=rec(day).text||''
 return `<div class="box write"><label>BƯỚC 4 · TỰ VIẾT</label><h2>${escapeHTML(free.vi)}</h2><p>Viết khoảng ${free.size}. Sai cũng không sao, AI sẽ sửa bài này cho bạn ở phần Nói.</p>
 ${free.models?`<div class="hint">Mẫu: ${free.models.map(s=>'<b>'+escapeHTML(s)+'</b>').join(' ')}</div>`:''}
 <textarea id="own" rows="${Math.min(12,3+Math.round(free.words/9))}" maxlength="900" lang="en" placeholder="Viết bằng tiếng Anh" autocapitalize="sentences" autocorrect="off" spellcheck="true" oninput="edit().text=this.value;save();ownCheck()">${escapeHTML(text)}</textarea>
 <div id="ownNote">${ownNote(d,text)}</div></div>
 <button id="next" class="primary wide" onclick="finish()" ${enough(d,text)?'':'disabled'}>Hoàn thành ✓</button>
 ${btn(icon(13)+'Câu trước','step(-1)','flat')}`
}
const wordCount=text=>(text.match(/[a-z0-9]+(?:['’.:-][a-z0-9]+)*/gi)||[]).length
const enough=(d,text)=>wordCount(text)>=d.skills.free.words/2
function ownNote(d,text){
 const plain=s=>' '+s.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9']+/g,' ').trim(),mine=plain(text)
 const chips=d.type==='test'?'':`<p>Thử dùng từ hôm nay:</p><div class="wrap todayWords">${d.vocab.map(v=>{const used=mine.includes(plain(v.en));return `<span class="${used?'done':''}">${used?'✓ ':''}${escapeHTML(v.en)}</span>`}).join('')}</div>`
 return `<p><b>${wordCount(text)}</b> / ${d.skills.free.words} từ</p>${chips}`
}
function ownCheck(){
 const d=lessons[day],text=$('#own').value
 $('#ownNote').innerHTML=ownNote(d,text);$('#next').disabled=!enough(d,text)
}

// ---------- typed answers ----------
function typingBox(){
 return `<textarea id="typed" rows="2" placeholder="Gõ câu tiếng Anh" autocapitalize="sentences" autocorrect="off" autocomplete="off" spellcheck="false" onkeydown="if(event.key==='Enter'){event.preventDefault();checkTyped()}"></textarea>
 <div class="wrap" id="typing">${btn('Kiểm tra','checkTyped()','primary')}${btn('Gợi ý','hint()')}${btn('Xem đáp án','showAnswer()')}</div>`
}
const expected=()=>session===4?lessons[day].skills.writing[index-2].answers:[lessons[day].exercises[index-1].answer]
const questionKey=()=>session===4?'w'+(index-2):String(index)
const spelling={neighbour:'neighbor',neighbours:'neighbors',neighbourhood:'neighborhood',colour:'color',colours:'colors',favourite:'favorite',favour:'favor',centre:'center',theatre:'theater',metre:'meter',metres:'meters',programme:'program',programmes:'programs',practise:'practice',travelling:'traveling',cancelled:'canceled',organise:'organize',apologise:'apologize',realise:'realize',ok:'okay',mum:'mom',mummy:'mommy',grey:'gray',litre:'liter',litres:'liters',kilometre:'kilometer',kilometres:'kilometers',traveller:'traveler',travellers:'travelers',travelled:'traveled',cancelling:'canceling',levelled:'leveled',labelled:'labeled',jewellery:'jewelry',cheque:'check',behaviour:'behavior',flavour:'flavor',harbour:'harbor',honour:'honor',humour:'humor',labour:'labor',rumour:'rumor',favours:'favors',favourites:'favorites',neighbourhoods:'neighborhoods',colourful:'colorful',organised:'organized',organising:'organizing',apologised:'apologized',realised:'realized',recognise:'recognize',recognised:'recognized',analyse:'analyze',licence:'license',defence:'defense',pyjamas:'pajamas',yoghurt:'yogurt',maths:'math',learnt:'learned',burnt:'burned',dreamt:'dreamed',spelt:'spelled',tyre:'tire',tyres:'tires',zero:'0',one:'1',two:'2',three:'3',four:'4',five:'5',six:'6',seven:'7',eight:'8',nine:'9',ten:'10',eleven:'11',twelve:'12',thirteen:'13',fourteen:'14',fifteen:'15',sixteen:'16',seventeen:'17',eighteen:'18',nineteen:'19',twenty:'20',thirty:'30',forty:'40',fifty:'50',sixty:'60',seventy:'70',eighty:'80',ninety:'90'}
// Every accepted reading of a sentence: capitals, punctuation and short forms do not matter.
function variants(text){
 let list=[String(text).toLowerCase().replace(/[’‘´`]/g,"'").replace(/\b([ap])\.m\.?/g,'$1m')
   .replace(/\b(can't|cannot)\b/g,'can not').replace(/\bwon't\b/g,'will not').replace(/\bshan't\b/g,'shall not').replace(/n't\b/g,' not')
   .replace(/\blet's\b/g,'let us').replace(/'m\b/g,' am').replace(/'re\b/g,' are').replace(/'ve\b/g,' have').replace(/'ll\b/g,' will')]
 // 's may be is, has or a possessive; 'd may be would or had.
 for(const [short,readings] of [["'s",[' is',' has',"'s"]],["'d",[' would',' had']]]){
   list=list.flatMap(sentence=>sentence.split(short).reduce((heads,piece,i)=>i?heads.flatMap(head=>readings.map(r=>head+r+piece)).slice(0,27):[piece],[]))
 }
 return list.map(s=>s.replace(/[^a-z0-9' ]+/g,' ').replace(/(^|\s)'+|'+(?=\s|$)/g,'$1').split(/\s+/).filter(Boolean).map(w=>spelling[w]||w).join(' '))
}
// Spaces and hyphens do not count (part-time, 7 pm). In a translation "please" may be left out.
function matches(value,answers,translation=false){
 const forms=text=>variants(text).map(s=>(translation?s.replace(/\bplease\b/g,''):s).replace(/ /g,''))
 const mine=forms(value)
 return answers.some(a=>forms(a).some(v=>mine.includes(v)))
}
// How far the sentence is right, next to the accepted answer it comes closest to.
function closeness(value,answers){
 const mine=variants(value)[0].split(' ')
 const right=Math.max(...answers.flatMap(variants).map(a=>{const b=a.split(' ');let k=0;while(k<mine.length&&mine[k]===b[k])k++;return k}))
 return right===mine.length?'Câu còn thiếu.':right?'Đúng '+right+' từ đầu, xem lại từ “'+mine[right]+'”.':'Xem lại từ đầu tiên.'
}
function nextButton(){
 return index===lastStep(session)?btn('Hoàn thành ✓','finish()','primary'):btn('Câu tiếp →','step(1)','primary')
}
function checkTyped(){
 const input=$('#typed'),value=input.value.trim()
 if(input.readOnly)return
 if(!value)return toast('Bạn gõ câu trả lời đã nhé')
 const ok=matches(value,expected(),session===4&&!lessons[day].skills.writing[index-2].audio_id)
 mark(questionKey(),ok&&!shown)
 if(!ok){tone('wrong');input.classList.add('incorrect');return toast('Chưa đúng. '+closeness(value,expected()))}
 tone('right');toast('')
 input.classList.remove('incorrect');input.readOnly=true;$('#typing').innerHTML=''
 $('#result').innerHTML='<div class="success">'+art('🎉')+'<h2 class="done">Chính xác!</h2><p>'+escapeHTML(expected()[0])+'</p></div>'+nextButton()
}
function hint(){
 const words=expected()[0].split(/\s+/)
 $('#result').innerHTML='<p class="hint">Gợi ý ('+words.length+' từ): '+escapeHTML(words.map(w=>w[0]+'…').join(' '))+'</p>'
}
function showAnswer(){
 mark(questionKey(),false);shown=true
 $('#result').innerHTML='<p class="hint">Đáp án: <b>'+escapeHTML(expected()[0])+'</b><br>Gõ lại một lần cho nhớ rồi bấm Kiểm tra.</p>'+nextButton()
}

function study(){
 const d=lessons[day]
 const body=[vocabulary,grammar,review,speaking,skills][session](d)
 return `<section class="study"><div class="row studyTop">${btn(icon(13)+'Ngày '+day,'go(0,day,redo)','flat')}<small>${minutesFor(day,session)} phút</small></div><h1 class="sessionTitle">${art(taskArt[session])}${tasks[session]}</h1>${body}</section>`
}
function rateTalk(value){
 edit().stars=value;save();tone('star')
 document.querySelectorAll('.stars button').forEach((b,i)=>b.innerHTML=i<value?art('⭐'):icon(32))
}
function copyPrompt(filled){
 // The copy stays as a safety net for an app that opens with an empty box.
 const box=$('#prompt'),done=()=>toast(filled?'Prompt đã điền sẵn. Nếu ô chat trống, hãy dán.':'Đã chép prompt. Dán vào ô chat.')
 const fallback=()=>{
 box.closest('details').open=true;box.select()
 if(document.execCommand('copy'))done();else toast('Chọn Sao chép từ vùng văn bản đã chọn')
 }
 // Started inside the tap, before the other app takes over.
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(box.value).then(done,fallback)
 else fallback()
}
function question(q){
 let body=''
 if(q.pairs){
 // The same jumbled order every time this question is drawn.
 const order=range(q.pairs.length).map(k=>[Math.abs(Math.sin(day*17+index*5+k*29))*1e4%1,k]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])
 body='<h2>Nối từ với nghĩa</h2>'+q.pairs.map((pair,i)=>{
 const j=order[i]
 return `<div class="pair">${paired.includes(i)?'<span>✓ '+pair[0]+'</span>':btn(pair[0],'left='+i+';render()',left===i?'active':'')}${paired.includes(j)?'<span>✓ '+q.pairs[j][1]+'</span>':btn(q.pairs[j][1],'matchPair('+j+')')}</div>`
 }).join('')
 }else if(q.words){
 body=`<h2>Sắp xếp câu</h2><p>${q.vi}</p><div class="wrap">${chosen.map((id,i)=>btn(q.words[id],'chosen.splice('+i+',1);render()','active')).join('')||'Chọn từng từ bên dưới'}</div><hr><div class="wrap">${q.words.map((w,i)=>chosen.includes(i)?'':btn(w,'chosen.push('+i+');render()')).join('')}</div>${btn('Kiểm tra','checkAnswer()','primary')}`
 }else if(q.type==='type'){
 body=`<h2>Nghe rồi gõ lại câu</h2><div class="wrap">${listen(q.audio_id,'Nghe',1)}${listen(q.audio_id,'Chậm',.75)}</div>${typingBox()}`
 }else{
 const ask={fill_blank:'Chọn từ đúng cho chỗ trống',translate_choose:'Tiếng Anh nói thế nào?'}[q.type],pictures=q.type==='picture_choose'
 body=`${ask?'<p>'+ask+'</p>':''}<h2>${q.sentence||q.vi||'Nghe và chọn đáp án'}</h2>${q.audio_id?'<div class="wrap">'+listen(q.audio_id,'Nghe',1)+listen(q.audio_id,'Chậm',.75)+'</div>':''}
 <div class="wrap choices${pictures?' pictures':''}">${q.options.map((o,i)=>pictures?`<button class="${tints[i]}" aria-label="Hình ${i+1}" onclick="checkAnswer(${i})"><span class="pictureArt">${scene(o)}</span></button>`:btn(o,'checkAnswer('+i+')')).join('')}</div>`
 }
 return `<progress value="${index}" max="${lessons[day].exercises.length}"></progress><div class="box"><label>CÂU ${index} / ${lessons[day].exercises.length}</label><div id="exercise">${body}</div><div id="result"></div></div>${btn('Xem mẫu câu','step(-index)','flat')}`
}
function matchPair(j){
 if(left!==j){
 tone('wrong')
 if(left>=0)mark(String(index),false)
 return toast(left<0?'Chọn từ tiếng Anh trước':'Chưa khớp, thử lại nhé')
 }
 tone('right');paired.push(j);left=-1;render()
 if(paired.length===lessons[day].exercises[index-1].pairs.length){mark(String(index),true);correct('Đã nối đủ các cặp')}
}
function checkAnswer(i){
 const q=lessons[day].exercises[index-1]
 const value=q.words?chosen.map(k=>q.words[k]).join(' '):q.options[i]
 const ok=q.words?[q.answer,...q.also||[]].some(a=>a.toLowerCase()===value.toLowerCase()):value===q.answer
 mark(String(index),ok)
 if(ok)correct(q.show||value,q.type==='picture_choose'?q.answer:'🎉')
 else{tone('wrong');document.querySelectorAll('.choices button')[i]?.classList.add('incorrect');toast('Chưa đúng. Thử lại nhé!')}
}
function correct(s,image='🎉'){
 tone('right')
 toast('');$('#exercise').innerHTML='<div class="success"><div class="pictureArt">'+scene(image)+'</div><h2 class="done">Chính xác!</h2><p>'+escapeHTML(s)+'</p></div>'
 $('#result').innerHTML=nextButton()
}
function stats(){
 const dates=complete(),entries=Object.entries(state.days),[run,best]=streak()
 const learned=entries.reduce((a,[n,r])=>a+(r.parts[0]&&roadmap?roadmap.days[n-1].words:0),0)
 const studied=entries.reduce((a,[n,r])=>a+Object.keys(r.parts).reduce((s,i)=>s+minutesFor(Number(n),Number(i)),0),0)
 const tried=entries.map(([n])=>scoreOf(n)).filter(Boolean).reduce((a,p)=>[a[0]+p[0],a[1]+p[1]],[0,0])
 const cards=[['Ngày hoàn thành',dates.length+' / '+total],['Đúng ngay lần đầu',tried[1]?percent(tried)+'%':'–'],['Từ và cụm đã học',learned],['Phút theo giáo án',studied],['Chuỗi hiện tại',run],['Kỷ lục',best]]

 return `<h1>Thống kê</h1><div class="grid">${cards.map(([name,value],i)=>`<div class="box"><div class="metric">${art(["📆","🎯","📚","⏳","🔥","🏆"][i])}<h2>${value}</h2></div><small>${name}</small></div>`).join('')}</div>
 ${familyBox()}
 <div class="layout"><div class="box"><h2>Lịch học</h2>${studyCalendar()}<p class="streakHint">Chuỗi bắt đầu tính khi bạn học xong phiên đầu tiên. Ngày đóng băng giữ chuỗi nhưng không cộng số ngày điểm danh. Hoàn thành đủ ${needed} phiên để mở bài tiếp theo vào ngày mai, hoặc học thêm ngay trong ngày. Học mấy bài thì chuỗi vẫn cộng 1 ngày.</p></div>
 <div class="box"><h2>Huy hiệu</h2>${[7,...range(12).map(i=>(i+1)*30)].map(n=>`<p>${dates.length>=n?art('🏅'):icon(15)} Ngày ${n} ${n%30?'':' · '+(dates.length>=n?art('🏆'):icon(15))+' Kiểm tra tháng '+n/30}</p>`).join('')}</div></div>`
}
// Everyone's progress, from the account server. The GitHub copy has no accounts, so it shows nothing here.
function familyBox(){
 const people=peFamily()
 if(!people)return ''
 const now=today()
 return `<div class="box family"><h2>Cả nhà học tới đâu</h2>${people.map(p=>{
 const who=p.me?{...summary(),name:p.name,avatar:p.avatar,me:true}:p,ago=now-who.last
 const when=!who.last?'Chưa học phiên nào':ago<1?'Hôm nay đã xong '+who.parts+' phiên':'Học gần nhất: '+(ago===1?'hôm qua':ago+' ngày trước')
 return `<div class="member"><span class="pe-avatar">${peFace(who)}</span><div><div class="row"><strong>${escapeHTML(who.name)}</strong>${who.me?'<small class="here">Máy này</small>':''}<b>${who.done}/${total}</b></div>
 <progress value="${who.done}" max="${total}"></progress>
 <div class="row"><small>${when}</small><small>${art('🔥')} ${streakHistory(now,who).alive} ngày</small></div></div></div>`}).join('')||'<p>Cần có mạng để xem.</p>'}</div>`
}
// The same figures the server keeps for the others.
function summary(){
 const dates=Object.values(state.days).flatMap(r=>Object.values(r.parts)),last=Math.max(0,...dates)
 return {done:complete().length,last,parts:dates.filter(d=>d===last).length,activity:state.activity,freezeFrom:state.freezeFrom}
}
window.peShowFamily=()=>{
 const box=$('.family')
 if(!box)return
 box.outerHTML=familyBox()
 document.querySelectorAll('.family progress').forEach(p=>p.classList.add('progress'))
}
// ---------- the app on another phone ----------
const homeLink=()=>new URL('./',location.href).href
// Drawn from the address in use, so each copy of the app leads to itself.
async function drawQR(link=homeLink()){
 if(!window.qrcode)await new Promise(done=>{
 const s=document.createElement('script')
 s.src='ui/qrcode.js?v=362';s.onload=s.onerror=done
 document.head.append(s)
 })
 if(!window.qrcode)return
 const code=qrcode(0,'M')
 code.addData(link);code.make()
 const n=code.getModuleCount(),dark=range(n*n).filter(i=>code.isDark(Math.floor(i/n),i%n))
 const svg=`<svg viewBox="-4 -4 ${n+8} ${n+8}" shape-rendering="crispEdges"><path d="${dark.map(i=>`M${i%n} ${Math.floor(i/n)}h1v1h-1z`).join('')}"/></svg>`
 document.querySelectorAll('.qr').forEach(x=>x.innerHTML=svg)
}
const copyLabel=()=>icon(23)+' Copy link'
window.peShare=text=>{
 queueMicrotask(drawQR)
 return `<div class="shareTop"><div class="qr" role="img" aria-label="Mã QR mở app"></div><div>${text}</div></div>
 <div class="linkRow"><input class="link" readonly aria-label="Link cài app" value="${homeLink()}">${btn(copyLabel(),'copyLink(this)')}</div>`
}
function copyLink(button){
 const box=button.previousElementSibling
 const done=()=>{button.textContent='Đã copy';setTimeout(()=>button.innerHTML=copyLabel(),2000)}
 const fallback=()=>{box.select();if(document.execCommand('copy'))done()}
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(box.value).then(done,fallback)
 else fallback()
}
// Android can offer a real install button; on an iPhone it has to be done from the share menu.
let installer
window.peInstall=()=>{
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return ''
 const how={ios:'bấm nút <b>Chia sẻ</b> của trình duyệt, chọn <b>Thêm vào MH chính</b>',android:'bấm <b>⋮</b>, chọn <b>Thêm vào màn hình chính</b>'}[platform]
 return `<div class="install">${installer?btn('Cài app vào máy này','installer.prompt()','wide'):how?`<p>Cài app vào máy này: ${how}, rồi mở từ biểu tượng.</p>`:''}</div>`
}
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault();installer=e
 document.querySelectorAll('.install').forEach(x=>x.outerHTML=peInstall())
})
function settings(){
 const account=peAccountRow()
 return `<section class="study"><h1>Cài đặt</h1>${account}<div class="box">
 <div class="row setting">Âm thanh nút bấm<input aria-label="Âm thanh nút bấm" class="toggle" type="checkbox" ${state.muted?"":"checked"} onchange="toggleSound()"></div><div class="row setting">Giao diện ${btn(state.dark?icon(21)+' Tối':icon(22)+' Sáng','state.dark=!state.dark;save();render()')}</div>
 ${[['speed','Giọng đọc',[.75,1]],['size','Cỡ chữ',[16,18,20]]].map(([key,label,values])=>`<div class="row wrap">${label}<select onchange="state.${key}=Number(this.value);save();render()">${values.map(v=>`<option value="${v}" ${state[key]===v?'selected':''}>${v}${key==='speed'?'×':' px'}</option>`).join('')}</select></div>`).join('')}</div>
 <div class="box"><h2>Cài app trên máy khác</h2>${peShare('<p>Quét mã bằng camera của máy kia. Khi trang mở ra, thêm app vào màn hình chính rồi mở từ biểu tượng.</p>')}${peInstall()}</div>
 <div class="box"><h2>Sao lưu tiến độ</h2><p>${account?'Tiến độ tự lưu vào tài khoản gia đình. Đổi máy chỉ cần đăng nhập lại đúng tên.':'Bản này không có tài khoản, tiến độ chỉ lưu trên máy này. Muốn đăng nhập và xem tiến độ cả nhà, hãy dùng địa chỉ gia đình: bấm Xuất JSON ở đây rồi Nhập JSON ở đó.'}</p>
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
 if(![16,18,20].includes(s.size)||![1,.75].includes(s.speed)||!Number.isInteger(s.backup)||(s.unlocked!==undefined&&(!Number.isInteger(s.unlocked)||s.unlocked<1||s.unlocked>total))||!s.days||Array.isArray(s.days)||typeof s.days!=='object')throw Error()
 const dayNumber=d=>Number.isInteger(d)&&d>0&&d<=today()
 if(s.made!==undefined&&(!Array.isArray(s.made)||!s.made.every(dayNumber)))throw Error()
 if(s.redo!==undefined&&(!s.redo||typeof s.redo!=='object'||Object.entries(s.redo).some(([d,x])=>!dayNumber(Number(d))||!x||typeof x!=='object'||
   Object.values(x).some(list=>!Array.isArray(list)||!list.every(i=>order.includes(i))))))throw Error()
 let prev=0,n=0
 for(const [id,r] of Object.entries(s.days)){
 if(id!==String(++n)||n>total||prev===null||!r.steps||!r.parts||Array.isArray(r.parts)||Array.isArray(r.steps)||typeof r.steps!=='object'||typeof r.parts!=='object')throw Error()
 for(const [i,t] of Object.entries(r.parts))if(!/^[0-4]$/.test(i)||!Number.isInteger(t)||t<1||t>today())throw Error()
 for(const [i,j] of Object.entries(r.steps))if(!/^[0-4]$/.test(i)||!Number.isInteger(j)||j<0)throw Error()
 if((r.words&&!Array.isArray(r.words))||(r.queue&&!Array.isArray(r.queue)))throw Error()
 if([r.note,r.text].some(x=>x!==undefined&&typeof x!=='string'))throw Error()
 if(r.score!==undefined&&(!r.score||Object.values(r.score).some(x=>!Array.isArray(x)||x.length!==2||!x.every(Number.isInteger)||x[0]<0||x[0]>x[1]||x[1]<1)))throw Error()
 // A finished day has a date. Days finished before the one-year plan had four parts.
 if(r.date){
 if(Object.keys(r.parts).length<4||!Number.isInteger(r.date)||r.date<prev||r.date>today())throw Error()
 prev=r.date
 }else{if(Object.keys(r.parts).length>=needed)throw Error();prev=null}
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
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('sw.js').catch(()=>toast('Chưa bật được chế độ ngoại tuyến'))
 // An update starts with an empty offline store, so fill it again for the days ahead.
 navigator.serviceWorker.addEventListener('controllerchange',()=>warm(day,true).catch(()=>{}))
}
start()
