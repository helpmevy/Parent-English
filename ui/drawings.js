// Pictures that no emoji shows well: numbers, days, clock times, positions, parts of the body, things at home.
// drawing('~clock:4:15') returns an inline SVG with the same soft, rounded look as the pictures in art/.
const drawing=(()=>{
let serial=0,defs=''
const add=(tag,box,[a,b])=>{const id='pic'+(++serial);defs+=`<${tag} id="${id}" ${box}><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></${tag}>`;return `url(#${id})`}
const down=(a,b)=>add('linearGradient','x1="0" y1="0" x2="0" y2="1"',[a,b])
const across=(a,b)=>add('linearGradient','x1="0" y1="0" x2="1" y2="0"',[a,b])
const round=(a,b)=>add('radialGradient','cx=".35" cy=".28" r=".85"',[a,b])
const box=(x,y,w,h,r,fill,more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`
const oval=(x,y,rx,ry,fill,more='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`
const dot=(x,y,r,fill,more='')=>oval(x,y,r,r,fill,more)
const shape=(d,fill,more='')=>`<path d="${d}" fill="${fill}" ${more}/>`
const line=(d,color,width=10,more='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
const word=(s,x,y,size,fill,more='')=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="800" text-anchor="middle" fill="${fill}" ${more}>${s}</text>`
const ground=(x=128,y=226,rx=84,ry=10)=>oval(x,y,rx,ry,'#1e293b','opacity=".14"')
const shine=(x,y,w,h,r=8,o=.4)=>box(x,y,w,h,r,'#fff',`opacity="${o}"`)
const turn=(angle,body,x=128,y=128)=>`<g transform="rotate(${angle} ${x} ${y})">${body}</g>`
const arrow=(x1,y1,x2,y2,color='#f97316',width=12)=>{
 const a=Math.atan2(y2-y1,x2-x1),tip=s=>`${x2-24*Math.cos(a+s)} ${y2-24*Math.sin(a+s)}`
 return line(`M${x1} ${y1}L${x2} ${y2}M${tip(.6)}L${x2} ${y2}L${tip(-.6)}`,color,width)
}

// ---------- numbers and the calendar ----------
const tiles=[['#7dd3fc','#2563eb','#1e40af'],['#6ee7b7','#059669','#065f46'],['#fdba74','#ea580c','#9a3412'],['#c4b5fd','#7c3aed','#5b21b6'],['#fda4af','#e11d48','#9f1239'],['#5eead4','#0d9488','#115e59']]
const tile=(s,x,y,size,[a,b,edge],letters)=>box(x,y+size*.06,size,size,size*.24,edge)+box(x,y,size,size,size*.24,down(a,b))+shine(x+size*.12,y+size*.07,size*.76,size*.13,size*.065,.38)+word(s,x+size/2,y+size*.54+letters*.35,letters,'#fff')
const number=s=>{
 if(s==='1·1·1')return ground()+[0,1,2].map(i=>tile('1',14+i*78,90,72,tiles[i],46)).join('')
 const letters=[0,120,112,86,72,58,50,44,40,38][Math.min(9,s.length)]
 return ground()+tile(s,30,26,196,tiles[[...s].reduce((n,c)=>n+c.charCodeAt(0),0)%tiles.length],letters)
}
const sheet=(top,colors,big,letters,ink)=>ground()+box(38,46,180,176,28,'#cbd5e1')+box(38,40,180,176,28,down('#ffffff','#f1f5f9'))
 +shape('M38 96V68a28 28 0 0 1 28-28h124a28 28 0 0 1 28 28v28z',down(...colors))+[84,172].map(x=>box(x-7,24,14,38,7,down('#f8fafc','#94a3b8'))).join('')
 +word(top,128,85,22,'#fff')+word(big,128,176,letters,ink)
const day=s=>sheet('TUẦN',s==='CN'?['#fb7185','#e11d48']:['#60a5fa','#2563eb'],s,70,s==='CN'?'#e11d48':'#1e3a8a')
const month=s=>sheet('THÁNG',['#34d399','#059669'],s.replace('-',' · '),s.length>4?46:58,'#065f46')
const clock=s=>{
 const [h,m]=s.split(':').map(Number),hand=(angle,length,color,width)=>line(`M128 128L${128+length*Math.sin(angle*Math.PI/180)} ${128-length*Math.cos(angle*Math.PI/180)}`,color,width)
 return ground(128,236,70)+dot(128,130,104,'#9f1239')+dot(128,126,104,down('#fb7185','#e11d48'))+dot(128,126,86,down('#ffffff','#f1f5f9'))
  +[...Array(12)].map((_,i)=>i%3?turn(i*30,box(125.5,48,5,12,2.5,'#cbd5e1'),128,126):'').join('')
  +[['12',128,68],['3',192,136],['6',128,204],['9',64,136]].map(([t,x,y])=>word(t,x,y,28,'#334155')).join('')
  +`<g transform="translate(0 -2)">${hand((h%12+m/60)*30,40,'#1e293b',13)}${hand(m*6,60,'#2563eb',9)}${dot(128,128,10,'#1e293b')}${dot(128,128,4,'#fff')}</g>`
}
const often=p=>{
 const full=Math.round(p*.07)
 return ground()+box(28,34,200,186,34,'#cbd5e1')+box(28,28,200,186,34,down('#ffffff','#f1f5f9'))
 +[...Array(7)].map((_,i)=>{
   const x=i<4?62+i*44:84+(i-4)*44,y=i<4?74:120
   return i<full?dot(x,y,18,round('#86efac','#16a34a'))+line(`M${x-8} ${y+1}l6 6l11 -12`,'#fff',5):dot(x,y,18,'#e2e8f0')
 }).join('')+word(p+'%',128,192,42,full?'#15803d':'#94a3b8')
}

// ---------- where things are: a red ball and a box ----------
const ball=(x,y,r=32)=>dot(x,y,r,round('#ffb3a1','#dc2626'))+oval(x-r*.36,y-r*.44,r*.27,r*.16,'#fff',`opacity=".65" transform="rotate(-32 ${x-r*.36} ${y-r*.44})"`)
const crate=(x,y,w=96,h=80)=>shape(`M${x} ${y}l20 -22h${w}l-20 22z`,'#fbe3bd')+shape(`M${x+w} ${y}l20 -22v${h}l-20 22z`,'#b8733a')+box(x,y,w,h,4,down('#f5cd96','#dd9f57'))+box(x+w/2-9,y,18,h,0,'#fff','opacity=".28"')
const glass=(x,y,w,h,inner='')=>shape(`M${x} ${y}l24 -24h${w}v${h}l-24 24h-${w}z`,'#bae6fd','opacity=".55"')+inner+box(x,y,w,h,8,'#7dd3fc','opacity=".28"')+line(`M${x} ${y}h${w}v${h}h-${w}zM${x} ${y}l24 -24h${w}l-24 24M${x+w+24} ${y-24}v${h}l-24 24`,'#0284c7',5)
const table=()=>box(56,96,14,122,6,down('#b8733a','#8a5228'))+box(186,96,14,122,6,down('#b8733a','#8a5228'))+box(34,78,188,24,10,down('#f5cd96','#dd9f57'))
const place={
 in:()=>ground()+shape('M54 120l26 -26h122l-26 26z','#a5662f')+ball(126,96,40)+shape('M176 120l26 -26v96l-26 26z','#b8733a')+box(54,120,122,96,4,down('#f5cd96','#dd9f57')),
 on:()=>ground()+crate(70,136,104,80)+ball(132,92,36),
 under:()=>ground()+table()+ball(128,184,34),
 next:()=>ground()+crate(34,128,96,88)+ball(192,182,34),
 behind:()=>ground()+ball(172,102,42)+crate(48,118,120,98),
 front:()=>ground()+crate(56,74,124,110)+ball(118,186,40),
 between:()=>ground()+crate(14,136,60,80)+crate(164,136,60,80)+ball(127,188,28),
 above:()=>ground()+crate(70,152,100,64)+ball(128,54,34)+line('M128 96v28','#64748b',7,'stroke-dasharray="1 14"'),
 below:()=>ground()+crate(68,56,100,64)+ball(126,192,32)+line('M126 130v20','#64748b',7,'stroke-dasharray="1 14"'),
 inside:()=>ground()+glass(46,82,140,134,ball(118,166,40)),
 outside:()=>ground()+glass(22,100,112,116)+ball(204,184,32),
 across:()=>ground()+box(96,20,64,204,10,'#64748b')+line('M128 36v176','#fde68a',6,'stroke-dasharray="18 20"')+ball(50,132,32)+crate(172,112,48,56)+arrow(92,186,164,186,'#f97316',9)+arrow(164,186,92,186,'#f97316',9),
 around:()=>ground(128,220,60)+crate(82,108,76,70)+line('M52 158C24 96 74 44 128 44c60 0 104 46 92 100','#f97316',11,'stroke-dasharray="2 20"')+arrow(221,140,208,172)+ball(62,176,24),
 through:()=>ground()+oval(166,128,40,84,down('#6ee7b7','#047857'))+oval(166,128,24,62,'#064e3b')+line('M96 128h62','#f97316',10,'stroke-dasharray="2 18"')+shape('M166 44a40 84 0 0 1 0 168a24 62 0 0 0 0 -22a24 62 0 0 0 0 -124z',down('#6ee7b7','#047857'))+ball(62,128,34)+arrow(206,128,238,128),
 against:()=>ground()+box(168,24,56,196,8,down('#fca5a5','#dc2626'))+[0,1,2,3,4,5].map(i=>line(`M168 ${52+i*30}h56M${i%2?186:206} ${24+i*30}v28`,'#fff',4,'opacity=".55"')).join('')+line('M52 218L142 48M86 222L168 66','#b45309',12)+[0,1,2,3,4].map(i=>line(`M${68+i*18} ${188-i*34}l32 8`,'#d97706',9)).join('')
}

// ---------- a person, waist up ----------
const hurt=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">${shape('M4 -30L-18 4H-3L-9 30L18 -8H3L11 -30z','#facc15','stroke="#dc2626" stroke-width="5" stroke-linejoin="round"')}</g>`
const spot=(x,y,rx,ry=rx)=>oval(x,y,rx,ry,'#ef4444','opacity=".3"')+oval(x,y,rx,ry,'none','stroke="#ef4444" stroke-width="7"')
const person=(part='')=>{
 const back=part.startsWith('back'),pain=part.endsWith('ache'),bent=part==='elbow'
 const skin=down('#fcd9b6','#eeb486'),shirt=down('#93c5fd','#3b82f6'),hair=down('#7c5a48','#3f2a20')
 const clip='pic'+(++serial)
 defs+=`<clipPath id="${clip}"><circle cx="128" cy="128" r="116"/></clipPath>`
 const arm=side=>`<g transform="${side?'translate(256 0) scale(-1 1)':''}">${line('M84 164C62 190 58 214 60 262','#eeb486',28)}${line('M88 160C78 172 71 184 67 198','#3b82f6',38)}</g>`
 const elbow=line('M176 164L220 206L172 236','#eeb486',28)+line('M176 162L196 182','#3b82f6',38)
 return dot(128,128,116,down('#e0f2fe','#bae6fd'))+`<g clip-path="url(#${clip})">`
  +arm(0)+(bent?'':arm(1))+box(110,102,36,48,16,'#e2a273')
  +shape('M68 262C66 190 72 154 104 144Q128 156 152 144C184 154 190 190 188 262z',shirt)+(bent?elbow:'')
  +(back?oval(128,76,41,46,hair)+line('M128 164v80','#2563eb',5,'opacity=".45"')
   :oval(128,78,38,44,skin)+shape('M88 80C82 24 174 24 168 80C162 60 146 54 128 56C110 54 94 60 88 80z',hair)
    +dot(113,82,5,'#3f2a20')+dot(143,82,5,'#3f2a20')+line(pain?'M116 104Q128 94 140 104':'M114 98Q128 110 142 98','#9a3412',5)+(pain?line('M104 68l14 5M152 68l-14 5','#3f2a20',5):''))
  +'</g>'
}
const marks={head:()=>spot(128,72,52,56),neck:()=>spot(128,132,28,20),throat:()=>line('M128 116v34','#dc2626',12,'opacity=".75"')+spot(128,134,26,26),shoulder:()=>spot(178,160,28),chest:()=>spot(128,184,44,28),stomach:()=>spot(128,222,38,26),
 stomachache:()=>spot(128,220,40,28)+hurt(128,220,.8),elbow:()=>spot(216,206,24),back:()=>spot(128,198,50,44),backache:()=>spot(128,214,42,30)+hurt(128,214,.85),
 skin:()=>dot(178,192,42,'#f8cfa8','stroke="#475569" stroke-width="9"')+[[164,180],[184,174],[196,192],[170,202],[186,210]].map(([x,y])=>dot(x,y,3.4,'#d98f5c')).join('')+line('M208 224l24 24','#475569',14)}
const body=part=>person(part)+(marks[part]||(()=>''))()
const mover=pull=>ground()+crate(pull?150:142,132,76,84)
 +(pull?line('M150 172L96 158','#92400e',7):'')+line(pull?'M60 122L44 214M60 122L84 214':'M58 128L30 214M58 128L72 214','#1e3a8a',22)
 +line(pull?'M52 92L62 132':'M74 90L58 134','#3b82f6',36)+line(pull?'M56 100L98 158':'M76 100L138 142','#eeb486',17)
 +dot(pull?44:86,54,27,round('#fcd9b6','#e8a878'))+shape(pull?'M18 52a27 27 0 0 1 48 -16c-14 -4 -34 0 -48 16z':'M60 50a27 27 0 0 1 50 -10c-14 -2 -36 -2 -50 10z','#4b3327')
 +(pull?arrow(214,66,134,66):arrow(140,66,220,66))

// ---------- cloth ----------
const cloth=kind=>{
 const id='pic'+(++serial)
 defs+={stripes:`<pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#fff"/><rect width="26" height="13" fill="#3b82f6"/></pattern>`,
  plaid:`<pattern id="${id}" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#fecaca"/><rect width="20" height="40" fill="#dc2626" opacity=".55"/><rect width="40" height="20" fill="#dc2626" opacity=".55"/><path d="M30 0v40M0 30h40" stroke="#1e3a8a" stroke-width="3" opacity=".5"/></pattern>`,
  dots:`<pattern id="${id}" width="36" height="36" patternUnits="userSpaceOnUse"><rect width="36" height="36" fill="#f472b6"/><circle cx="9" cy="9" r="7" fill="#fff"/><circle cx="27" cy="27" r="7" fill="#fff"/></pattern>`}[kind]
 const shirt='M92 44Q128 72 164 44L226 80L204 128L182 118V214Q128 226 74 214V118L52 128L30 80z'
 return ground()+shape(shirt,`url(#${id})`)+shape('M74 118V214Q128 226 182 214V190Q128 204 74 118z','#1e293b','opacity=".08"')+line('M92 44Q128 72 164 44','#fff',9,'opacity=".9"')
}

// ---------- things ----------
const steam=(x,y)=>[0,1,2].map(i=>line(`M${x+i*22} ${y}c-10 -12 10 -18 0 -32`,'#cbd5e1',7)).join('')
const things={
 eraser:()=>ground()+turn(-24,box(36,92,184,84,20,'#be185d')+box(36,84,184,84,20,down('#fbcfe8','#f472b6'))+box(104,84,116,84,18,down('#7dd3fc','#2563eb'))+box(104,84,30,84,0,down('#7dd3fc','#2563eb'))+shine(50,94,150,14,7)),
 toothpaste:()=>ground()+turn(-28,shape('M34 74h16v108H34z','#94a3b8')+shape('M48 76L176 92Q190 128 176 164L48 180z',down('#ffffff','#cbd5e1'))+shape('M74 84L146 92V164L74 172z',down('#38bdf8','#0369a1'))+box(176,102,18,52,6,'#e2e8f0')+box(192,96,30,64,10,down('#fda4af','#e11d48'))+shine(62,92,104,10,5,.6)+dot(96,128,14,'#fff')+line('M89 128l6 6l10 -12','#0369a1',5)),
 comb:()=>ground()+turn(-18,[...Array(11)].map((_,i)=>box(42+i*16,112,9,i%10?76:84,4.5,down('#a78bfa','#6d28d9'))).join('')+box(32,72,192,50,22,down('#ddd6fe','#8b5cf6'))+shine(48,82,150,11,5.5)),
 sink:()=>ground()+box(116,164,28,58,8,down('#e2e8f0','#94a3b8'))+shape('M34 116H222Q218 182 164 184H92Q38 182 34 116z',down('#ffffff','#cbd5e1'))+box(26,102,204,22,11,down('#ffffff','#e2e8f0'))+line('M128 104V62Q128 36 154 36Q178 36 178 58','#94a3b8',17)+line('M128 100V62Q128 36 154 36','#e2e8f0',7)+line('M178 74v12M178 96v3','#38bdf8',9)+oval(172,113,34,5,'#7dd3fc')+box(82,88,26,16,8,'#94a3b8'),
 pillow:()=>ground()+shape('M42 62Q128 84 214 62Q234 66 226 88Q208 134 226 178Q232 202 212 204Q128 184 44 204Q24 202 30 178Q48 134 30 88Q22 66 42 62z',down('#ffffff','#c7d2fe'))+line('M58 84Q128 100 198 84','#a5b4fc',5,'opacity=".7"')+line('M66 98l18 12M190 98l-18 12M68 172l16 -10M188 172l-16 -10','#a5b4fc',5,'opacity=".7"')+shine(80,108,80,14,7,.8),
 blanket:()=>ground()+[0,1,2].map(i=>{const y=154-i*46;return box(34,y,188,60,28,down(['#fb923c','#fdba74','#fed7aa'][i],['#c2410c','#ea580c','#f97316'][i]))+line(`M62 ${y+30}h132`,'#fff',5,'opacity=".6" stroke-dasharray="14 14"')}).join('')+shape('M34 90a28 28 0 0 1 28 -28v60a28 28 0 0 1 -28 -32z','#fff','opacity=".3"'),
 closet:()=>ground()+box(40,24,176,196,14,down('#c08552','#8a5228'))+box(54,38,148,168,6,'#5b3417')+box(54,56,148,7,3,'#cbd5e1')+[['#60a5fa','#1d4ed8',66],['#f472b6','#be185d',100],['#facc15','#ca8a04',134]].map(([a,b,x])=>line(`M${x+18} 58v10`,'#cbd5e1',4)+shape(`M${x+18} 68l20 14v64h-40v-64z`,down(a,b))).join('')+box(62,176,58,26,6,down('#e2e8f0','#94a3b8'))+box(126,184,44,18,6,down('#fda4af','#e11d48'))+shape('M40 38L18 26V218L40 206z','#a5662f')+shape('M216 38L238 26V218L216 206z','#a5662f'),
 curtain:()=>ground()+box(56,44,144,156,8,down('#bae6fd','#7dd3fc'))+dot(158,86,18,'#fde047')+oval(96,170,46,30,'#86efac')+line('M128 44v156M56 122h144','#fff',8)+line('M26 36H230','#92400e',12)+dot(26,36,10,'#b45309')+dot(230,36,10,'#b45309')+shape('M36 42H108Q104 130 62 148Q82 184 68 216H36z',down('#fda4af','#e11d48'))+shape('M220 42H148Q152 130 194 148Q174 184 188 216H220z',down('#fda4af','#e11d48'))+line('M58 46Q58 110 46 146M80 46Q78 112 56 146M198 46Q198 110 210 146M176 46Q178 112 200 146','#9f1239',4,'opacity=".45"')+box(36,142,34,11,5,'#facc15')+box(186,142,34,11,5,'#facc15'),
 carpet:()=>ground(128,204,96)+shape('M62 76H194L236 188H20z',down('#fb7185','#be123c'))+shape('M74 90H182L212 174H44z','none','stroke="#fde68a" stroke-width="7"')+shape('M128 102l44 30l-44 30l-44 -30z','#fde68a')+shape('M128 116l24 16l-24 16l-24 -16z','#be123c')+[...Array(12)].map((_,i)=>line(`M${28+i*18.2} 190v14`,'#fecdd3',6)).join(''),
 lamp:()=>ground(128,226,56)+shape('M66 110L22 214H234L190 110z',down('#fef08a','#fef9c3'),'opacity=".55"')+box(120,108,16,96,6,down('#e2e8f0','#94a3b8'))+oval(128,212,50,14,down('#cbd5e1','#64748b'))+shape('M88 34H168L200 116H56z',down('#fdba74','#ea580c'))+shine(92,42,72,10,5)+line('M172 118v34','#94a3b8',4)+dot(172,156,6,'#f59e0b'),
 oven:()=>ground()+box(32,28,192,194,22,down('#e2e8f0','#94a3b8'))+box(32,28,192,48,22,down('#f8fafc','#cbd5e1'))+[62,94,162,194].map(x=>dot(x,53,11,'#475569')+line(`M${x} 53v-7`,'#fff',4)).join('')+box(114,42,28,22,5,'#0f172a')+word('180',128,58,12,'#4ade80')+box(50,96,156,106,14,'#334155')+box(62,112,132,76,8,down('#fbbf24','#ea580c'))+oval(128,166,38,16,'#92400e')+oval(128,156,34,20,'#d97706')+line('M70 100H186','#e2e8f0',9)+shape('M70 112h34l-40 60z','#fff','opacity=".25"'),
 microwave:()=>ground()+box(20,58,216,152,22,'#64748b')+box(20,52,216,152,22,down('#f1f5f9','#cbd5e1'))+box(36,70,138,116,14,'#1e293b')+box(46,80,118,96,8,down('#fde68a','#f59e0b'))+oval(105,158,46,9,'#b45309')+shape('M72 128H138Q134 156 118 156H92Q76 156 72 128z',down('#ffffff','#cbd5e1'))+steam(84,120).replaceAll('#cbd5e1','#fff')+box(186,72,36,22,5,'#0f172a')+word('1:30',204,88,14,'#4ade80')+[0,1,2,3,4,5].map(i=>dot(195+(i%2)*18,110+(i>>1)*18,6,'#94a3b8')).join('')+box(188,164,32,18,9,down('#6ee7b7','#059669')),
 kettle:()=>ground()+line('M70 92Q66 34 128 34Q190 34 186 92','#334155',15)+shape('M192 116L238 82L226 146L196 164z',down('#93c5fd','#2563eb'))+shape('M50 206Q40 92 128 86Q216 92 206 206Q206 216 194 216H62Q50 216 50 206z',down('#bfdbfe','#2563eb'))+oval(128,92,42,12,'#1e40af')+dot(128,78,11,'#334155')+shine(74,116,22,66,11,.5)+steam(222,70).replace(/<path[^>]*M266[^>]*>/,''),
 ricecooker:()=>ground()+box(36,104,184,112,40,down('#ffffff','#cbd5e1'))+shape('M40 116Q42 50 128 48Q214 50 216 116z',down('#fecdd3','#f43f5e'))+box(34,106,188,16,8,'#94a3b8')+box(104,34,48,18,9,'#475569')+box(92,144,72,50,14,'#334155')+dot(112,168,8,'#f87171')+dot(144,168,8,'#4ade80')+shine(62,64,60,13,6.5,.55)+steam(170,38),
 belt:()=>ground()+box(12,104,232,54,16,'#5b3417')+box(12,98,232,54,16,down('#c08552','#8a5228'))+line('M24 110H232M24 140H232','#fde68a',3,'stroke-dasharray="8 8" opacity=".8"')+[172,194,216].map(x=>dot(x,125,6,'#3b200c')).join('')+box(58,78,76,94,18,'none','stroke="#d4a017" stroke-width="15"')+box(58,78,76,94,18,'none','stroke="#fde68a" stroke-width="5"')+line('M66 125H142','#eab308',11),
 narrow:()=>ground()+box(18,26,80,196,8,down('#fdba74','#c2410c'))+box(158,26,80,196,8,down('#fdba74','#c2410c'))+[0,1,2,3,4].map(i=>line(`M18 ${60+i*36}h80M158 ${60+i*36}h80M${i%2?44:72} ${26+i*36}v32M${i%2?184:212} ${26+i*36}v32`,'#fff',4,'opacity=".5"')).join('')+box(98,26,60,196,0,down('#e0f2fe','#bae6fd'))+arrow(42,128,92,128,'#1d4ed8')+arrow(214,128,164,128,'#1d4ed8')+dot(128,122,12,'#fcd9b6')+box(117,136,22,46,11,'#16a34a')+line('M123 180v32M133 180v32','#1e3a8a',9),
 empty:()=>ground()+shape('M74 58H182L172 210Q170 222 156 222H100Q86 222 84 210z',down('#f0f9ff','#bae6fd'),'opacity=".85"')+line('M74 58L84 210Q86 222 100 222H156Q170 222 172 210L182 58','#38bdf8',8)+oval(128,58,54,13,'#e0f2fe','stroke="#38bdf8" stroke-width="7"')+line('M96 90L102 180','#fff',11,'opacity=".9"')+line('M112 142l32 32M144 142l-32 32','#94a3b8',8,'opacity=".75"'),
 garage:()=>ground()+shape('M128 22L240 92H16z',down('#fb7185','#be123c'))+box(30,88,196,132,8,down('#fef3c7','#fde68a'))+box(56,112,144,108,8,'#475569')+[0,1].map(i=>box(56,112+i*15,144,12,3,down('#ffffff','#cbd5e1'))).join('')+shape('M84 176L96 152H160L172 176z',down('#7dd3fc','#0284c7'))+box(72,172,112,34,12,down('#60a5fa','#1d4ed8'))+dot(90,189,7,'#fef08a')+dot(166,189,7,'#fef08a')+box(80,202,20,16,5,'#1e293b')+box(156,202,20,16,5,'#1e293b'),
 fence:()=>oval(128,212,112,20,down('#86efac','#16a34a'))+[96,154].map(y=>box(20,y,216,18,9,down('#f8fafc','#cbd5e1'))).join('')+[0,1,2,3,4].map(i=>shape(`M${30+i*42} 78l15 -26l15 26v132h-30z`,down('#ffffff','#dbe3ec'),'stroke="#cbd5e1" stroke-width="3" stroke-linejoin="round"')).join('')+[42,120,206].map(x=>line(`M${x} 218v-16M${x+9} 218v-11`,'#15803d',5)).join(''),
 ceiling:()=>box(18,26,220,196,18,down('#fef9c3','#fde68a'))+shape('M18 44a18 18 0 0 1 18 -18H220a18 18 0 0 1 18 18L196 92H60z',down('#ffffff','#dbeafe'))+shape('M60 92H196V170H60z','#fef3c7')+shape('M60 170H196L238 222H18z',down('#d6a577','#a5662f'))+line('M18 40L60 92M238 40L196 92M60 92H196M60 92V170M196 92V170M60 170H196M60 170L22 218M196 170L234 218','#d97706',3,'opacity=".5"')+line('M128 60v42','#475569',5)+shape('M100 124Q104 98 128 98Q152 98 156 124z',down('#fdba74','#ea580c'))+dot(128,126,8,'#fef08a')+arrow(218,150,188,66,'#dc2626',10),
 stapler:()=>ground()+box(26,184,204,24,12,down('#64748b','#1e293b'))+box(40,166,176,18,6,down('#e2e8f0','#94a3b8'))+turn(-13,shape('M46 120Q46 84 84 82H206Q230 84 230 116V138H46z',down('#fb7185','#be123c'))+box(46,134,184,13,5,'#cbd5e1')+shine(72,92,124,12,6),46,160)+dot(212,166,15,down('#94a3b8','#334155'))
}
const kinds={num:number,day,month,clock,freq:p=>often(Number(p)),prep:p=>place[p](),body,color:c=>ground()+dot(128,124,96,round('#f8fafc','#'+c))+dot(128,124,96,'#'+c,'opacity=".45"')+oval(94,84,26,15,'#fff','opacity=".6" transform="rotate(-32 94 84)"'),pattern:cloth,act:a=>mover(a==='pull')}
return token=>{
 const [,kind,rest]=/^~(\w+):?(.*)$/.exec(token)||[]
 const draw=kinds[kind]||things[kind]
 if(!draw)return ''
 defs=''
 const picture=draw(rest)
 return `<svg class="art drawn" viewBox="0 0 256 256" aria-hidden="true">${defs?`<defs>${defs}</defs>`:''}${picture}</svg>`
}
})()
