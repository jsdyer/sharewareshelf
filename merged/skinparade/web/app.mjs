import {reading} from './lead.mjs?v=names'
import {mountCalendar} from './calendar.mjs'
import {archive,catalogue,compare,csv,filter,read,shuffle} from './model.mjs'
const $=id=>document.getElementById(id)
const num=n=>n.toLocaleString('en-CA')
function el(tag,text='',cls=''){
 const node=document.createElement(tag)
 node.textContent=text
 node.className=cls
 return node
}
function button(text,fn,cls=''){
 const b=el('button',text,cls)
 b.type='button'
 b.onclick=fn
 return b
}
const opening=JSON.parse($('mix').dataset.example)
const featured=[opening.a,opening.b]
function showMix(state,results,change){
 const {left,right,title,next}=reading(state,results)
 $('mix').hidden=false
 $('mix-period').textContent='Internet Archive · '+(state.year||'All years')
 $('mix-answer').textContent=title
 for(const [key,count] of [['a',left],['b',right]]){
  $('mix-'+key).textContent=state[key]||'—'
  $(key+'c').textContent=num(count)
  $('bar-'+key).style.width=100*count/Math.max(1,left,right)+'%'
 }
 const flip=$('mix-flip')
 flip.hidden=next===undefined
 flip.textContent=next?'Try '+next+' →':'All years →'
 flip.onclick=()=>change(next)
}
// Keep the opening result usable while the 106,000+ title index is in flight.
// A shared search or calendar day must never inherit the featured verdict.
function preview(){
 const params=new URLSearchParams(location.hash.slice(1))
 if(location.hash&&(params.get('a')!==opening.a||params.get('b')!==opening.b||params.has('day'))){
  $('mix').hidden=true
  $('a').value=params.get('a')??''
  $('b').value=params.get('b')??''
  $('share').href=location.hash
  return
 }
 function display(year){
  showMix({...opening,year},opening,next=>{
   const p=new URLSearchParams({a:opening.a,b:opening.b})
   if(next)p.set('year',next)
   $('share').href='#'+p
   history.replaceState(null,'','#'+p)
   display(next)
  })
 }
 if(location.hash)$('share').href=location.hash
 display(params.get('year')||'')
}
async function start(){
 preview()
 // A visitor may start typing while the index downloads.
 const draft=new Map()
 const remember=e=>draft.set(e.target,e.target.value)
 $('compare').addEventListener('input',remember)
 const [res,prefs]=await Promise.all([fetch('./data/skins.json'),fetch('./data/settings.json?v=names')])
 if(!res.ok||!prefs.ok)throw Error('Index unavailable')
 const [{edition,rows,palettes},settings]=await Promise.all([res.json(),prefs.json()])
 const items=catalogue(rows)
 const years=new Set(rows.map(r=>r[2].slice(0,4)))
 const {mixes:sets,playlistLimit:limit,pageSize:step,sample:initial}=settings
 $('limit').textContent=num(limit)
 $('size').textContent=num(items.length)+' '
 $('capture').textContent=edition
 $('sampleCount').textContent=Object.keys(palettes).length
 const saved=new Map(),samples=items.filter(i=>Object.hasOwn(palettes,i.id))
 let state,results,shown,page=0,routing=false
 const route=hash=>history.replaceState(null,'',hash)
 function updateURL(){
  const p=new URLSearchParams({a:state.a,b:state.b})
  if(state.year)p.set('year',state.year)
  if(state.side!=='all')p.set('side',state.side)
  $('share').href='#'+p
  if(!routing)route('#'+p)
 }
 function select(row){
  if(saved.has(row.id))saved.delete(row.id)
  else if(saved.size<limit)saved.set(row.id,row)
  renderList()
  renderPlaylist()
  calendar.list()
  sample()
 }
 function action(row){
  const has=saved.has(row.id)
  const b=button(has?'− Remove':'+ Playlist',()=>select(row))
  b.disabled=!has&&saved.size>=limit
  b.setAttribute('aria-label',b.textContent+' · '+row.name)
  return b
 }
 function record(row,index,showDate=true){
  const link=el('a',row.name+' ↗')
  link.href=archive(row.id)
  link.target='_blank'
  link.rel='noreferrer'
  const entry=el('div','','entry')
  const stamp=el('time',row.date)
  stamp.dateTime=row.date
  if(showDate){
   const browse=button(row.date,()=>calendar.open(row.date),'dateButton')
   browse.setAttribute('aria-label','Explore archive day '+row.date)
   stamp.replaceChildren(browse)
  }
  entry.append(el('small',String(index+1).padStart(2,'0')),link,stamp,action(row))
  return entry
 }
 function renderPlaylist(){
  $('saved').replaceChildren(...[...saved.values()].map((row,i)=>record(row,i,false)))
  $('count').textContent='('+saved.size+')'
  $('export').disabled=!saved.size
 }
 function renderList(){
  const start=page*step
  $('total').textContent=num(shown.length)+' records · '+(state.year||'All years')
  $('list').replaceChildren(...shown.slice(start,start+step).map((row,i)=>record(row,start+i)))
  if(!shown.length)$('list').append(el('p','No titles in this selection. Try fewer words, another channel or all years.'))
  $('paging').hidden=shown.length<=step
  $('page').textContent=(page+1)+' / '+num(Math.ceil(shown.length/step))
  $('prev').disabled=!page
  $('next').disabled=start+step>=shown.length
  $('shuffle').disabled=shown.length<2
 }
 function refresh(){
  page=0
  shown=filter(results.hits,state.side,state.year)
  $('random').hidden=true
  if($('sort').value==='shuffle')$('sort').value='title'
  const sort=$('sort').value
  if(sort!=='title')shown.sort((x,y)=>x.date.localeCompare(y.date)*(sort==='old'?1:-1))
  for(const b of $('tabs').children)b.setAttribute('aria-pressed',state.side===b.dataset.side)
  renderList()
  updateURL()
 }
 function highlight(){
  showMix(state,results,year=>{
   state.year=year
   state.side='all'
   highlight()
  })
  for(const bar of $('chart').children)bar.setAttribute('aria-pressed',bar.dataset.year===state.year)
  const bin=results.bins.find(r=>r.year===state.year)
  $('caption').textContent=bin?bin.year+' · A '+num(bin.a)+' / B '+num(bin.b)+' · '+num(bin.total)+' entries archived':'Select a year to see its records below.'
  $('reset').disabled=!bin
  refresh()
 }
 function draw(){
  $('a').value=state.a
  $('b').value=state.b
  results=compare(items,state.a,state.b)
  calendar.mix(state,results.hits)
  const {both,bins}=results
  $('status').textContent=results.hits.length?'All years · '+num(results.hits.length)+' unique records · '+num(both)+' in both':'No matches. Try a shorter word or pick a pair below.'
  const max=Math.max(1,...bins.flatMap(y=>[y.a,y.b]))
  $('chart').replaceChildren(...bins.map(bin=>{
   const b=button('',()=>{state.year=state.year===bin.year?'':bin.year;highlight()},'column')
   b.dataset.year=bin.year
   b.title=bin.year+' · A '+num(bin.a)+' / B '+num(bin.b)
   b.setAttribute('aria-label',b.title)
   const bars=el('span','','bars')
   for(const k of ['a','b']){
    const band=el('i','',k)
    band.style.height=bin[k]?(bin[k]*100/max)+'%':'0'
    if(bin[k])band.style.minHeight='2px'
    bars.append(band)
   }
   b.append(el('span',num(bin.a),'left'),el('span',num(bin.b),'right'),bars,el('span',bin.year))
   return b
  }))
  for(const b of $('presets').children)b.setAttribute('aria-pressed',b.dataset.a===state.a&&b.dataset.b===state.b)
  highlight()
 }
 function sample(){
  const row=samples.find(i=>i.id===$('sample').value),palette=palettes[row.id]
  const sum=palette.reduce((s,p)=>s+p[1],0)
  $('sampleDay').textContent='Archive day · '+row.date
  $('sampleDay').onclick=()=>calendar.open(row.date)
  $('original').href=archive(row.id)
  $('original').target='_blank'
  $('original').rel='noreferrer'
  const a=action(row)
  a.id='pick'
  $('pick').replaceWith(a)
  $('paint').replaceChildren(...palette.map(([hex,n])=>{
   const title=hex.toUpperCase()+' · '+(n*100/sum).toFixed(1)+'% of pixels'
   const b=button('',()=>{$('pigment').textContent=title})
   b.title=title
   b.style.backgroundColor=hex
   b.style.flexGrow=n
   b.setAttribute('aria-label',title)
   return b
  }))
  $('pigment').textContent='Top colour '+$('paint').firstChild.title
 }
 for(const [a,b] of [featured,...sets]){
  const preset=button(a+' / '+b,()=>{state={a,b,year:'',side:'all'};draw()})
  preset.dataset.a=a
  preset.dataset.b=b
  $('presets').append(preset)
 }
 for(const [k,v] of Object.entries({all:'Either',a:'Channel A',b:'Channel B',both:'In both'})){
  const t=button(v,()=>{state.side=k;refresh()})
  t.dataset.side=k
  $('tabs').append(t)
 }
 for(const row of samples)$('sample').add(new Option(row.name,row.id))
 $('sample').value=initial
 $('sample').onchange=sample
 $('compare').querySelector('button').disabled=false
 $('compare').onsubmit=e=>{
  e.preventDefault()
  state={a:$('a').value.trim(),b:$('b').value.trim(),year:'',side:'all'}
  draw()
 }
 $('viewTitles').disabled=false
 $('viewTitles').onclick=()=>{
  $('records').focus({preventScroll:true})
  $('records').scrollIntoView({block:'start'})
 }
 $('sort').onchange=refresh
 $('reset').onclick=()=>{state.year='';highlight()}
 $('shuffle').onclick=()=>{
  shuffle(shown)
  page=0
  $('random').hidden=false
  $('sort').value='shuffle'
  renderList()
 }
 for(const [k,d] of [['prev',-1],['next',1]])$(k).onclick=()=>{page+=d;renderList();$('records').scrollIntoView()}
 $('export').onclick=()=>{
  const link=el('a')
  link.download='skin-parade.csv'
  link.href=URL.createObjectURL(new Blob([csv([...saved.values()])],{type:'text/csv;charset=utf-8'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),2500)
 }
 const calendar=mountCalendar(items,settings,{el,record,route,samples,inspect(row){
  $('sample').value=row.id
  sample()
  $('sample').focus({preventScroll:true})
  $('sample').closest('.swatch').scrollIntoView({block:'center'})
 }})
 const hash=()=>{
  const params=new URLSearchParams(location.hash.slice(1))
  if(state&&!params.has('a')&&!params.has('day'))return
  state=read(location.hash,years,location.hash?sets[0]:featured)
  routing=params.has('day')||!location.hash
  draw()
  if(params.has('day'))calendar.open(params.get('day'))
  routing=false
 }
 addEventListener('hashchange',hash)
 sample()
 renderPlaylist()
 hash()
 $('compare').removeEventListener('input',remember)
 for(const [field,value] of draft)field.value=value
}
start().catch(e=>{$('status').textContent='Could not open this edition. Reload to try again.';console.error(e)})
