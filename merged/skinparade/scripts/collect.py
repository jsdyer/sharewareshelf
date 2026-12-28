from pathlib import Path
from urllib.parse import urlencode
import json,subprocess,time,re
def fetch(cache):
 cache.mkdir(parents=True,exist_ok=True)
 cursor=''
 seen=set()
 items={}
 for i in range(50):
  q={'q':'collection:winampskins','fields':'identifier,title,publicdate,item_size','count':10000}
  if cursor:q['cursor']=cursor
  url='https://archive.org/services/search/v1/scrape?'+urlencode(q)
  path=cache/f'page{i}.json'
  if not path.exists():
   raw=subprocess.check_output(['curl','-fsSL','--max-time','100','--retry','2',url])
   json.loads(raw)
   path.write_bytes(raw)
  d=json.loads(path.read_bytes())
  if not i:total=d['total']
  print(i,d.get('total'),len(d['items']),flush=True)
  for item in d['items']:
   key=item['identifier']
   if key in items:raise ValueError('repeated item '+key)
   items[key]=item
  cursor=d.get('cursor')
  if not cursor:break
  if cursor in seen:raise ValueError('repeated cursor')
  seen.add(cursor)
  time.sleep(.3)
 if len(items)!=total or cursor:raise ValueError('incomplete listing')
 return items

def compile_rows(items,edition,palettes):
 from datetime import date
 cutoff=date.fromisoformat(edition)
 rows=[]
 if not set(palettes).issubset(items):raise ValueError('Missing featured title')
 for key,item in items.items():
  when=item['publicdate'][:10]
  if date.fromisoformat(when)>cutoff or not re.fullmatch('[A-Za-z0-9_][A-Za-z0-9_.-]*',key):
   raise ValueError('Verify capture '+key)
  title=item['title'].removeprefix('Winamp Skin: ').strip() or key
  rows.append([key,title,when])
 rows.sort(key=lambda row:(row[1].replace('_',' ').casefold(),row[0]))
 dates=[row[2] for row in rows]
 return dict(edition=edition,range=[min(dates),max(dates)],palettes=palettes,rows=rows)

if __name__=='__main__':
 import argparse
 parser=argparse.ArgumentParser(description='Collect one complete archive snapshot in an empty cache or rebuild a saved capture.')
 parser.add_argument('cache',type=Path)
 parser.add_argument('edition')
 parser.add_argument('output',type=Path)
 args=parser.parse_args()
 palettes=json.loads(Path(__file__).with_name('swatches.json').read_text())
 data=compile_rows(fetch(args.cache),args.edition,palettes)
 with args.output.open('x', encoding='utf8') as out:
  json.dump(data,out,ensure_ascii=False,separators=(',',':'))
  out.write('\n')
 print(len(data['rows']),data['range'])
