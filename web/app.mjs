import {index,search,seconds,duration} from './model.mjs'
const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-CA')
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
const get=async key=>{const r=await fetch('./data/'+key+'.json');if(!r.ok)throw Error(key);return r.json()}
const fail=e=>{$('error').textContent='This snapshot could not load. Try reloading the page.';$('title').textContent='Catalogue unavailable';console.error(e)}
function setup(cfg,d){
 const records=index(d.items,d.files),byId=new Map(records.map(r=>[r.id,r]))
 const speed=$('speed'),eff=$('eff'),input=$('bytes'),size=cfg.pageSize
 let selected,matches,offset
 function choices(id,values,all){
  const node=$(id);node.replaceChildren()
  if(all)node.add(new Option(all,''))
  for(const v of values)node.add(new Option(v,v))
 }
 choices('year',[...new Set(records.map(x=>x.year))].sort().reverse(),'All years')
 choices('subject',cfg.subjects,'All subjects')
 choices('speed',cfg.rates)
 const timed=records.filter(x=>x.file)
 $('coverage').textContent=d.edition+' · '+fmt(records.length)+' software items, including '+fmt(records.filter(x=>!x.date).length)+' without dates. '+timed.length+' items have a reviewed file for the timer.'
 function dial(){
  const own=input.value!==''||input.validity.badInput
  const bytes=own?input.valueAsNumber:selected.file?.[1]
  const t=seconds(bytes,+speed.value,+eff.value)
  $('type').textContent=own?'Custom size':selected.file?'Selected file':'No verified size'
  $('time').textContent=duration(t)
  $('bits').textContent=t?fmt(bytes)+' bytes · '+fmt(+speed.value)+' kbps at '+eff.value+'%':own?'Enter 1 to 1 trillion whole bytes.':'Try your own size or choose a featured file.'
  $('link').href='#'+new URLSearchParams({item:selected.id,speed:speed.value,eff:eff.value,edition:d.edition})
  $('rates').replaceChildren()
  if(!t)return
  for(const rate of cfg.rates){
   const value=seconds(bytes,rate,+eff.value)
   const btn=el('button',''),bar=el('span',''),line=el('i','')
   line.style.width=(Math.min(...cfg.rates)/rate*100)+'%';bar.append(line)
   btn.setAttribute('aria-pressed',String(+speed.value===rate))
   btn.append(el('b',fmt(rate)),bar,el('span',duration(value)))
   btn.onclick=()=>{speed.value=rate;dial();$('rates').querySelector('[aria-pressed=true]').focus({preventScroll:true})}
   $('rates').append(btn)
  }
 }
 function select(r,scroll=true){
  selected=r;input.value='';$('custom').open=false
  $('title').textContent=r.title
  $('date').textContent=r.date?'Archive date · '+r.date:'No date in the archive record'
  $('tags').textContent=[...new Set(r.tags.filter(tag=>tag.toLowerCase()!==r.title.toLowerCase()))].slice(0,4).join(' / ')||'No further subject tags'
  $('filename').textContent=r.file?r.file[0]+' · '+fmt(r.file[1])+' bytes':'File size unverified for this item'
  $('record').href='https://archive.org/details/'+encodeURIComponent(r.id)
  $('meta').href='https://archive.org/metadata/'+encodeURIComponent(r.id)
  document.querySelectorAll('button[data-id]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.id===r.id)))
  dial()
  if(scroll){$('title').focus({preventScroll:true});$('machine').scrollIntoView({block:'start'})}
 }
 function makeButton(r,brief){
  const b=el('button','');b.dataset.id=r.id;b.onclick=()=>select(r)
  if(brief)b.textContent=r.title
  else b.append(el('span',r.title),el('small',r.year+(r.file?' · Timed':'')+' · '+r.id.split('_')[1]))
  b.setAttribute('aria-pressed',String(r===selected))
  return b
 }
 $('title').tabIndex=-1
 $('picks').replaceChildren(...cfg.featured.map(id=>byId.get(id)).filter(Boolean).map(r=>makeButton(r,true)))
 function paginate(){
  $('shelf').replaceChildren(...matches.slice(offset,offset+size).map(r=>makeButton(r,false)))
  if(!matches.length)$('shelf').append(el('p','No items found. Try a broader name or clear the filters.'))
  $('prev').disabled=!offset;$('next').disabled=offset+size>=matches.length
  $('random').disabled=!matches.length
  $('page').textContent=matches.length?fmt(offset+1)+'–'+fmt(Math.min(matches.length,offset+size)):'0'
 }
 function filter(){
  matches=search(records,{query:$('q').value,year:$('year').value,subject:$('subject').value,sized:$('sized').value==='yes'})
  $('total').textContent=fmt(matches.length)+' of '+fmt(records.length)+' items'
  offset=0;paginate()
 }
 function reset(){for(const id of ['sized','subject','year','q'])$(id).value='';filter()}
 $('random').onclick=()=>select(matches[Math.floor(Math.random()*matches.length)])
 $('reset').onclick=reset
 for(const id of ['sized','subject','year','q'])$(id).oninput=filter
 for(const [id,step] of [['prev',-1],['next',1]])$(id).onclick=()=>{offset+=step*size;paginate();$('shelf').scrollIntoView({block:'start'});$('shelf').firstChild.focus({preventScroll:true})}
 speed.onchange=eff.onchange=input.oninput=dial
 const params=new URLSearchParams(location.hash.slice(1))
 speed.value=cfg.rates.includes(+params.get('speed'))?+params.get('speed'):cfg.defaultRate
 eff.value=['65','80','90','100'].includes(params.get('eff'))?params.get('eff'):'100'
 select(byId.get(params.get('item'))||byId.get(cfg.featured[0])||records[0],false)
 reset()
}
async function start(){
 const cfg=await get('settings'),menu=$('edition')
 for(const k of cfg.editions)menu.add(new Option(k,k))
 const open=async k=>{menu.value=k;const d=await get(k);if(menu.value===k)setup(cfg,d)}
 const fromURL=()=>{const k=new URLSearchParams(location.hash.slice(1)).get('edition');open(cfg.editions.includes(k)?k:cfg.editions.at(-1)).catch(fail)}
 menu.onchange=()=>open(menu.value).catch(fail)
 window.addEventListener('hashchange',fromURL);fromURL()
}
start().catch(fail)
