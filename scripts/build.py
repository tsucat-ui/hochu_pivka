from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
def read(path):return (root/path).read_text(encoding='utf8')
def dump(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
d=json.loads(read('data/live.json'))
assert any(s.get('items') for s in d['sources'])
d['sites']=json.loads(read('data/sites.json'))
d['stores']=json.loads(read('data/stores.json'))
d['extras']=json.loads(read('data/extras.json'))
hours=json.loads(read('data/hours.json')) if (root/'data/hours.json').exists() else {}
d['hours']={str(i):hours[f'{a},{b}'] for i,(_,a,b,n) in enumerate(d['stores']) if f'{a},{b}' in hours}
byloc={}
for s in d['sources']:
 for x in s['items']:
  prices=[]
  for a,b,p,addr in x.pop('shops',[]):
   key=(s['shop'],a,b)
   if key not in byloc:
    byloc[key]=len(d['stores'])
    if f"{a},{b}" in hours:d["hours"][str(len(d["stores"]))]=hours[f"{a},{b}"]
    d['stores'].append([key[0],a,b,addr[:135]])
   prices.append([byloc[key],p])
  if prices:x['points']=prices
page=read('template.html').replace('/*style*/',read('vendor/leaflet.css')+read('vendor/MarkerCluster.css')+read('vendor/MarkerCluster.Default.css')+read('style.css'))
page=page.replace('SNAPSHOT',dump(d)).replace('/*leaf*/','\n;'.join(read('vendor/'+n+'.js') for n in ('leaflet','leaflet.markercluster','zxing'))).replace('/*code*/',read('app.js').replace('/*plus*/',read('plus.js')))
(root/'index.html').write_text(page,encoding='utf8')

(root/'version.json').write_text(dump(dict(version='2.4',updated=d['updated'])))
