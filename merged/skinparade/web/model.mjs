export const clean=s=>s.replace(/_/g,' ').replace(/\s+/g,' ').trim()
export const fold=s=>s.normalize('NFKD').toLowerCase().replace(/\p{Mark}/gu,'').replace(/[^\p{Letter}\p{Number}]+/gu,' ').trim()
export const catalogue=rows=>rows.map(([id,raw,date])=>({id,name:clean(raw)||id,text:fold(raw),date,year:date.slice(0,4)}))
export function compare(items,a,b){
 const one=fold(a),two=fold(b)
 const years=new Map(), hits=[]
 let A=0,B=0
 for(const item of items){
  if(!years.has(item.year))years.set(item.year,{year:item.year,total:0,a:0,b:0})
  const bin=years.get(item.year)
  bin.total++
  const left=!!one&&item.text.includes(one),right=!!two&&item.text.includes(two)
  if(left){A++;bin.a++}
  if(right){B++;bin.b++}
  if(left||right)hits.push({item,left,right})
 }
 return {A,B,both:A+B-hits.length,hits,bins:[...years.values()].sort((x,y)=>x.year-y.year)}
}
export function filter(hits,side,year){
 return hits.filter(h=>(!year||h.item.year===year)&&(side==='all'||(side==='a'&&h.left)||(side==='b'&&h.right)||(side==='both'&&h.left&&h.right))).map(h=>h.item)
}
export function read(hash,years,defaults=['Team Fortress','Half Life']){
 const p=new URLSearchParams(hash.replace(/^#/,'')),y=p.get('year')
 return {a:(p.get('a')??defaults[0]).trim().slice(0,70),b:(p.get('b')??defaults[1]).trim().slice(0,70),
         year:years.has(y)?y:'',side:['a','b','both'].includes(p.get('side'))?p.get('side'):'all'}
}
export const archive=id=>'https://archive.org/details/'+encodeURIComponent(id)
export function csv(rows){
 const cell=s=>'"'+(/^[\s]*[=+@-]/.test(s)?"'":"")+s.replace(/"/g,'""')+'"'
 return [['title','archive_publication','identifier','archive_record'],...rows.map(r=>[r.name,r.date,r.id,archive(r.id)])].map(r=>r.map(cell).join(',')).join('\r\n')
}

// Each archived identifier contributes once to its UTC publicdate.
export function calendar(items){
 const days=new Map(),months=new Map()
 for(const row of items){
  if(!days.has(row.date))days.set(row.date,{date:row.date,items:[]})
  days.get(row.date).items.push(row)
 }
 const dates=[...days.keys()].sort()
 for(const [i,date] of dates.entries()){
  const day=days.get(date),key=date.slice(0,7)
  if(!months.has(key))months.set(key,{key,peak:day,count:0,active:0,index:months.size})
  const month=months.get(key)
  day.index=i
  day.count=day.items.length
  month.count+=day.count
  month.active++
  if(day.count>month.peak.count)month.peak=day
 }
 const ranked=dates.map(date=>days.get(date)).sort((a,b)=>b.count-a.count||a.index-b.index)
 for(const [i,day] of ranked.entries()){
  day.rank=day.count===ranked[i-1]?.count?ranked[i-1].rank:i+1
  day.tied=day.count===ranked[i-1]?.count||day.count===ranked[i+1]?.count
 }
 return {days,dates,months,ranked}
}

export function monthGrid(key){
 const [year,month]=key.split('-').map(Number)
 const first=new Date(Date.UTC(year,month-1,1)).getUTCDay()
 const length=new Date(Date.UTC(year,month,0)).getUTCDate()
 return {first,dates:Array.from({length},(_,i)=>key+'-'+String(i+1).padStart(2,'0'))}
}

export function recent(days,date,length=5){
 const utc=new Date(date+'T00:00:00Z')
 let count=0,from
 for(let n=0;n<length;n++){
  from=utc.toISOString().slice(0,10)
  count+=days.get(from)?.count||0
  utc.setUTCDate(utc.getUTCDate()-1)
 }
 return {from,count}
}

export function mixDays(hits){
 const byDay=new Map()
 for(const h of hits){
  const date=h.item.date
  if(!byDay.has(date))byDay.set(date,{date,items:[],a:0,b:0})
  const bin=byDay.get(date)
  bin.items.push(h.item)
  if(h.left)bin.a++
  if(h.right)bin.b++
 }
 return byDay
}

export function dayURL(date,{a,b},defaults){
 const params=new URLSearchParams({day:date})
 if(a!==defaults[0]||b!==defaults[1]){params.set('a',a);params.set('b',b)}
 return '#'+params
}

export function shuffle(rows){
 for(let i=rows.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[rows[j],rows[i]]=[rows[i],rows[j]]
 }
}
