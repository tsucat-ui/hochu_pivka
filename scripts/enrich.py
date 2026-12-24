import re,json,html,time,concurrent.futures,os
from collect import file,fetch,match
data=json.loads(file.read_text())
sources=data['sources']
def task(arg):
 s,x=arg
 try:
  time.sleep(.4)
  chain,code=re.search('/p/([^-]+)-(\\d+)-',x['url']).groups()
  raw=json.loads(fetch(f'https://alkogolikam.ru/api/history?city=moskva&chain={chain}&code={code}'))
  h={d:p for d,p in raw.get('city',[]) if d<=s['date'] and isinstance(p,(int,float)) and 0<p<100000}
  if h:x['past']=h
 except Exception as e: print('history',e,flush=True)
def poolrun(jobs):
 with concurrent.futures.ThreadPoolExecutor(4) as pool:
  for i,_ in enumerate(pool.map(task,jobs)):
   if i%40==0:
    print(i,flush=True);write()
def write():
 tmp=file.with_suffix('.tmp')
 tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
 tmp.replace(file)
jobs=[]
for s in sources:
 if s['id'].startswith('local') and s['items']:
  byurl={x['url']:x for x in s['items']}
  for i in range(1,31):
   try: page=fetch(s['url']+(f'?page={i}' if i>1 else ''))
   except Exception:break
   for u,img in re.findall(r'class="card__img" href="([^"]+)"[^>]*>\s*<img src="([^"]+)"',page):
    x=byurl.get('https://alkogolikam.ru'+u)
    if x and img.startswith('https://'):x['img']=html.unescape(img)
   if '?page='+str(i+1)+'"' not in page:break
  jobs.extend((s,x) for x in s['items'])
  print(s['shop'],sum('img'in x for x in s['items']),flush=True);write()
poolrun(jobs);write()
