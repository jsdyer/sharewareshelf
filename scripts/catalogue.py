"""Build a reviewed edition from Internet Archive metadata only. Never fetch binaries."""
from pathlib import Path
import argparse,datetime,json,re,subprocess,urllib.parse
ROOT=Path(__file__).resolve().parents[1]
def read(path):return json.loads(path.read_bytes())
def cached(folder,key,url):
    p=folder/(key+'.json')
    if not p.exists():
        p.parent.mkdir(exist_ok=True,parents=True)
        data=subprocess.check_output(['curl','-fsSL','--max-time','80','--retry','2',url])
        json.loads(data)
        p.write_bytes(data)
    return read(p)
def entry(v):
    name=v['identifier']
    if not re.fullmatch(r'[-A-Za-z0-9_.]+',name) or not v['title'].strip():raise ValueError(name)
    tags=v.get('subject',[])
    tags=[tags] if isinstance(tags,str) else tags
    date=v.get('date','')[:10]
    if date:datetime.date.fromisoformat(date)
    return [name,v['title'],date,[s for s in tags if s.lower() not in ['software','software downloads','downloads','palm pilot downloads','palm downloads','palm pilot software']]]
def original(meta,name,filename):
    if meta['metadata']['identifier']!=name:raise ValueError('Different item')
    files=[int(x['size']) for x in meta['files'] if x['name']==filename and x['source']=='original']
    if len(files)!=1 or files[0]<1:raise ValueError(name)
    return [filename,files[0]]
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('cache',type=Path);cache=parser.parse_args().cache
    cfg=read(ROOT/'config/edition.json')
    doc={}
    for prefix in cfg['prefixes']:
        q={'q':cfg['query']+' AND identifier:'+prefix+'*','fl[]':['identifier','title','date','item_size','subject','licenseurl'],'sort[]':'identifier asc','output':'json','rows':10000}
        data=cached(cache/'ia',prefix,'https://archive.org/advancedsearch.php?'+urllib.parse.urlencode(q,doseq=True))['response']
        if data['numFound']!=len(data['docs']):raise ValueError('Split prefix '+prefix)
        for v in data['docs']:
            key=v['identifier']
            if not key.startswith(prefix) or key in doc:raise ValueError(key)
            doc[key]=entry(v)
    if len(doc)!=cfg['expected']: raise ValueError('Check new edition count against full query before publishing')
    files={}
    for name,filename in cfg['files'].items():
        if name not in doc:raise ValueError(name)
        files[name]=original(cached(cache/'files',name,'https://archive.org/metadata/'+name),name,filename)
    out=ROOT/'web/data'/(cfg['edition']+'.json')
    tmp=out.with_suffix('.part')
    tmp.write_text(json.dumps(dict(edition=cfg['edition'],query=cfg['query'],items=sorted(doc.values(),key=lambda v:(v[1].casefold(),v[0])),files=files),separators=(',',':'),ensure_ascii=False)+'\n')
    if out.exists() and out.read_bytes()!=tmp.read_bytes():raise ValueError('Choose a new edition date to preserve this capture')
    tmp.replace(out)
    print(len(doc),'items',len(files),'selected files')
if __name__=='__main__':main()
