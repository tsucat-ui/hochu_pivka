from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
def read(path):return (root/path).read_text(encoding='utf8')
def dump(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
d=json.loads(read('data/live.json'))
assert any(s.get('items') for s in d['sources'])
d['sites']=json.loads(read('data/sites.json'))
d['stores']=json.loads(read('data/stores.json'))
byloc={}
for s in d['sources']:
 for x in s['items']:
  prices=[]
  for a,b,p,addr in x.pop('shops',[]):
   key=(s['shop'],a,b)
   if key not in byloc:
    byloc[key]=len(d['stores'])
    d['stores'].append([key[0],a,b,addr[:135]])
   prices.append([byloc[key],p])
  if prices:x['points']=prices
page=read('template.html').replace('/*style*/',read('vendor/leaflet.css')+read('style.css'))
page=page.replace('SNAPSHOT',dump(d)).replace('/*leaf*/',read('vendor/leaflet.js')).replace('/*code*/',read('app.js'))
(root/'index.html').write_text(page,encoding='utf8')
