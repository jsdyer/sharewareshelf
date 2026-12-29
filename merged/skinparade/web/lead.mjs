// Compare two searches for the entire index or one UTC publication year.
// Move from the overall result to each side's largest lead (opposite side first).
export function reading({a,b,year}, {A,B,bins}) {
  const bin=bins.find(t=>t.year===year)
  const left=bin?.a??A, right=bin?.b??B
  const gap=Math.abs(left-right)
  const hasPair=Boolean(a&&b)
  let title
  if(!left&&!right) title='No title matches'
  else if(!hasPair) title=(left+right).toLocaleString('en-CA')+' matching title'+(left+right===1?'':'s')
  else if(!gap) title='Both names tie'
  else title=(left>right?a:b)+' leads by '+gap.toLocaleString('en-CA')
  const leader=direction=>bins.reduce((best,row)=>
    (row.a-row.b)*direction>(best?(best.a-best.b)*direction:0)?row:best,null)
  const opposite=A>=B?-1:1
  const picks=[leader(opposite),leader(-opposite)].filter(Boolean)
  if(!picks.length && A+B) picks.push(bins.reduce((x,y)=>x.a+x.b>=y.a+y.b?x:y))
  const current=picks.indexOf(bin)
  const next=bin?(current<0?'':picks[current+1]?.year??''):picks[0]?.year
  return {left,right,title,next}
}
