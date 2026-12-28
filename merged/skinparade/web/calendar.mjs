import {calendar,dayURL,fold,mixDays,monthGrid,recent,shuffle} from './model.mjs'

const $=id=>document.getElementById(id)
const num=n=>n.toLocaleString('en-CA')
const records=n=>num(n)+(n===1?' record':' records')
const dateFormat=new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const monthFormat=new Intl.DateTimeFormat('en-CA',{month:'long',year:'numeric',timeZone:'UTC'})
const pretty=date=>dateFormat.format(new Date(date+'T00:00:00Z'))
const share=(n,total)=>n/total<0.001?'<0.1%':(100*n/total).toFixed(1)+'%'
const jump=id=>{
 const section=$(id)
 section.focus({preventScroll:true})
 section.scrollIntoView({block:'start'})
}

export function mountCalendar(items,settings,{el,record,route,samples,inspect}){
 const {dates,days,ranked,months}=calendar(items)
 const monthList=[...months.values()]
 const step=settings.pageSize
 let day=ranked[0],matches,state,selection,page=0
 const month=$('month'),date=$('rankedDay')
 for(const m of monthList)month.add(new Option(monthFormat.format(new Date(m.key+'-01T00:00:00Z')),m.key))
 for(const d of ranked)date.add(new Option('#'+d.rank+' · '+pretty(d.date)+' · '+num(d.count),d.date))
 $('activeDays').textContent=num(days.size)
 $('activeTotal').textContent=num(items.length)
 date.onchange=()=>pick(date.value)
 month.onchange=()=>pick(months.get(month.value).peak.date)
 for(const [name,step] of [['Prev',-1],['Next',1]]){
  $('month'+name).onclick=()=>pick(monthList[months.get(month.value).index+step].peak.date)
  $('day'+name).onclick=()=>pick(dates[day.index+step])
 }
 $('peakDay').onclick=()=>pick(ranked[0].date)
 $('firstDay').onclick=()=>open(dates[0])
 $('lastDay').onclick=()=>open(dates.at(-1))
 $('days').onkeydown=event=>{
  const i=days.get(event.target.dataset.date)?.index
  const next={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:dates.length-1}[event.key]
  if(!Number.isInteger(next)||!dates[next])return
  event.preventDefault()
  pick(dates[next])
  $('days').querySelector('[aria-pressed=true]').focus()
 }

 function list(){
  if(!selection)return
  const shown=selection.items,start=page*step
  $('dayRows').replaceChildren(...shown.slice(start,start+step).map((row,i)=>record(row,start+i,false)))
  $('dayCount').textContent=records(shown.length)
  $('dayEmpty').hidden=!!shown.length
  $('dayPaging').hidden=shown.length<=step
  $('dayPage').textContent=(page+1)+' / '+num(Math.ceil(shown.length/step))
  $('dayPrevious').disabled=!page
  $('dayMore').disabled=start+step>=shown.length
  $('dayShuffle').disabled=shown.length<2
 }
 function search(){
  const word=fold($('daySearch').value)
  selection.items=selection.all.filter(r=>r.text.includes(word))
  page=0
  list()
 }
 function hide(){
  selection=null
  $('dayResults').hidden=true
  $('daySearch').value=''
  $('dayRows').replaceChildren()
  for(const id of ['showMix','showDay'])$(id).setAttribute('aria-expanded','false')
 }
 function reveal(mix){
  hide()
  const id=mix?'showMix':'showDay'
  selection={id,all:mix?matches.get(day.date).items:day.items}
  $(id).setAttribute('aria-expanded','true')
  $('dayTitle').textContent=(mix?'Mix matches':'All titles')+' · '+pretty(day.date)
  $('dayResults').hidden=false
  search()
  jump('dayResults')
 }
 $('daySearch').oninput=search
 $('showMix').onclick=()=>reveal(true)
 $('showDay').onclick=()=>reveal(false)
 $('closeDay').onclick=()=>{const id=selection.id;hide();$(id).focus()}
 $('dayShuffle').onclick=()=>{
  shuffle(selection.items)
  page=0;list()
 }
 for(const [id,delta] of [['dayPrevious',-1],['dayMore',1]])$(id).onclick=()=>{page+=delta;list();jump('dayResults')}

 function renderMonth(){
  const key=day.date.slice(0,7),m=months.get(key)
  month.value=key
  $('monthPrev').disabled=!m.index
  $('monthNext').disabled=m.index===months.size-1
  $('monthInfo').textContent=records(m.count)+' · '+m.active+(m.active===1?' active day':' active days')
  const grid=$('days')
  if(grid.dataset.month!==key){
   grid.dataset.month=key
   const {first,dates:slots}=monthGrid(key)
   grid.replaceChildren(...slots.map((key,i)=>{
    const count=days.get(key)?.count||0
    const cell=el(count?'button':'span','','slot')
    if(!i)cell.style.gridColumnStart=first+1
    cell.append(el('span',String(i+1)))
    if(count){
     cell.type='button'
     cell.dataset.date=key
     cell.dataset.level=count>=1000?3:count>=100?2:1
     cell.append(el('b',num(count)))
     cell.onclick=event=>{
      pick(key)
      // Reveal the answer above a stacked grid, but keep arrow navigation in the grid.
      if(event.detail&&$('dayNumber').getBoundingClientRect().top<0)jump('calendar')
     }
    }else cell.setAttribute('aria-label',pretty(key)+' · No records')
    return cell
   }))
  }
  for(const node of grid.querySelectorAll('button')){
   const key=node.dataset.date,hit=matches.get(key)
   node.setAttribute('aria-pressed',String(key===day.date))
   node.classList.toggle('hit',!!hit)
   node.title=pretty(key)+' · '+records(days.get(key).count)+(hit?' · '+num(hit.items.length)+' in the mix':'')
   node.setAttribute('aria-label',node.title)
  }
 }
 function pick(key,write=true){
  day=days.get(key)||ranked[0]
  hide()
  renderMonth()
  date.value=day.date
  $('dayPrev').disabled=!day.index
  $('dayNext').disabled=day.index===days.size-1
  $('peakDay').disabled=day===ranked[0]
  $('firstDay').disabled=!day.index
  $('lastDay').disabled=day.index===dates.length-1
  $('dayLabel').textContent=pretty(day.date)+' · UTC'
  $('dayNumber').textContent=records(day.count)
  $('dayShare').textContent=(day.tied?'Tied at #':'#')+num(day.rank)+' of '+num(days.size)+' active dates · '+share(day.count,items.length)+' of all records'
  const span=recent(days,day.date)
  if(!day.index&&dates[1]){
   $('dayWindow').textContent='This is the earliest record date in this edition. The next active date is '+pretty(dates[1])+'.'
  }else{
   $('dayWindow').textContent='The five days from '+pretty(span.from)+' through '+pretty(day.date)+' account for '+records(span.count)+' ('+share(span.count,items.length)+').'
  }
  const match=matches.get(day.date)
  for(const key of ['a','b']){
   $('mix'+key.toUpperCase()).textContent=key.toUpperCase()+' · '+(state[key]||'Empty')
   $('count'+key.toUpperCase()).textContent=num(match?.[key]||0)
  }
  const featured=samples.filter(row=>row.date===day.date)
  $('daySamples').parentElement.hidden=!featured.length
  $('daySamples').replaceChildren(...featured.map(row=>{
   const button=el('button',row.name)
   button.onclick=()=>inspect(row)
   return button
  }))
  $('showMix').disabled=!match
  $('showMix').textContent='Mix matches · '+num(match?.items.length||0)
  $('showDay').textContent='All titles · '+num(day.count)
  $('dayLink').href=dayURL(day.date,state,settings.mixes[0])
  if(write)route($('dayLink').getAttribute('href'))
 }
 function mix(current,hits){
  state=current
  matches=mixDays(hits)
  const hot=[...matches.values()].sort((x,y)=>y.items.length-x.items.length||x.date.localeCompare(y.date))[0]
  $('mixDate').hidden=!hot
  if(hot){
   $('mixDate').textContent='Busiest day in this mix · '+pretty(hot.date)+' ('+num(hot.items.length)+')'
   $('mixDate').onclick=()=>open(hot.date)
  }
  pick(day.date,false)
 }
 function open(key){pick(key);jump('calendar')}
 $('openDays').onclick=()=>open(day.date)
 return {mix,open,list}
}
