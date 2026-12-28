import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {calendar,catalogue,compare,dayURL,mixDays,monthGrid,read,recent} from '../web/model.mjs'

const data=JSON.parse(readFileSync(new URL('../web/data/skins.json',import.meta.url)))
const items=catalogue(data.rows)
const {ranked,days,dates,months}=calendar(items)
test('archive calendar accounts for the entire edition at both levels',()=>{
 assert.deepEqual([days.size,months.size],[627,55])
 assert.deepEqual([dates[0],dates.at(-1)],data.range)
 assert.equal(ranked.reduce((n,r)=>n+r.count,0),items.length)
 assert.equal([...months.values()].reduce((n,m)=>n+m.count,0),items.length)
 for(const day of ranked){
  assert.equal(day.rank,1+ranked.filter(d=>d.count>day.count).length)
  assert.equal(dates[day.index],day.date)
  assert.ok(day.items.every(item=>item.date===day.date))
 }
})
test('five calendar days ending on the busiest date account for 43,288 records',()=>{
 assert.equal(ranked[0].date,'2019-02-28')
 assert.equal(ranked[0].count,14317)
 assert.equal(ranked[1].count,11000)
 assert.equal(months.get('2019-02').count,51553)
 assert.equal(months.get('2019-02').active,13)
 assert.equal(months.get('2019-02').peak,ranked[0])
 assert.deepEqual(recent(days,'2019-02-28'),{from:'2019-02-24',count:43288})
 assert.deepEqual(recent(days,'2019-03-01'),{from:'2019-02-25',count:37513})
})
test('calendar and posting navigation handle sparse dates, ties, leap years and new months',()=>{
 const rows=['2028-03-01','2028-03-01','2028-02-29','2028-02-29','2026-12-24'].map(date=>({date}))
 const c=calendar(rows)
 assert.deepEqual(c.ranked.map(d=>d.rank),[1,1,3])
 assert.deepEqual(c.dates,['2026-12-24','2028-02-29','2028-03-01'])
 assert.equal(c.ranked[0].date,'2028-02-29')
 assert.equal(c.ranked[0].tied,true)
 assert.deepEqual(recent(c.days,'2028-03-01'),{from:'2028-02-26',count:4})
 assert.equal(monthGrid('2028-02').dates.length,29)
 assert.equal(monthGrid('2019-02').first,5)
 assert.equal(monthGrid('2019-02').dates.length,28)
 assert.equal(monthGrid('2013-06').dates.length,30)
 assert.equal(monthGrid('2020-12').dates.length,31)
})
test('one row matching both channels counts once in the day list',()=>{
 const mix=mixDays(compare(items,'Team Fortress','Half Life').hits)
 const day=mix.get('2019-02-28')
 assert.deepEqual([day.a,day.b,day.items.length],[2,6,8])
 assert.ok(day.items.some(r=>r.id==='winampskin_Team_Fortress_Classic'))
 const same=mixDays(compare(items,'Team Fortress','team-fortress').hits).get('2019-02-28')
 assert.deepEqual([same.a,same.b,same.items.length],[2,2,2])
 assert.equal(mixDays([]).size,0)
})
test('day links retain custom searches without leaking display controls or playlist contents',()=>{
 const mix=['Team Fortress','Half Life']
 assert.equal(dayURL('2019-02-28',{a:mix[0],b:mix[1]},mix),'#day=2019-02-28')
 const custom=dayURL('2019-02-24',{a:'A & B',b:'',side:'b',year:'2019'},mix)
 assert.equal(custom,'#day=2019-02-24&a=A+%26+B&b=')
 assert.deepEqual(read(custom,new Set(),mix),{a:'A & B',b:'',side:'all',year:''})
})
