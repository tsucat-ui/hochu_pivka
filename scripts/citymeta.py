from collect import file,fetch,json,match,html,dt,time,ThreadPoolExecutor,os
import collections
d=json.loads(file.read_text())
urls=collections.Counter(x['url'] for s in d['sources'] if s['id'].startswith('city') for x in s['items'])
path=file.with_name('extras.json')
meta=json.loads(path.read_text()) if path.exists() else {}
now=dt.date.fromisoformat(d['updated'][:10])
def one(u):
 try:
  time.sleep(.7)
  raw=fetch(u)
  pic=html.unescape(match('property="og:image" content="([^"]+)',raw))
  if pic.startswith('/img.php'):pic='https://shopoclick.ru'+pic
  if not pic.startswith('https://'):pic=''
  v={'pic':pic,'at':str(now)}
  if 'var PH=' in raw:
   ph=json.JSONDecoder().raw_decode(raw.split('var PH=')[1])[0]
   h={}
   for day,price in zip(ph['w'],ph['min']):
    if '.' not in day or not price:continue
    a=dt.datetime.strptime(day+'.'+str(now.year),'%d.%m.%Y').date()
    if a>now:a=a.replace(year=a.year-1)
    h[str(a)]=price
   v['past']={**meta.get(u,{}).get('past',{}),**h}
  meta[u]=v
 except Exception as e:print(e,flush=True)
keys=sorted(urls,key=lambda k:(meta.get(k,{}).get('at',''),-urls[k]))[:int(os.getenv('PAGES','160'))]
with ThreadPoolExecutor(3) as pool:
 for j,_ in enumerate(pool.map(one,keys)):
  if not j%12:print(j,len(meta),flush=True);path.write_text(json.dumps(meta,ensure_ascii=False))
path.write_text(json.dumps(meta,ensure_ascii=False))
