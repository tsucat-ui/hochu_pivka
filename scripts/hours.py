from collect import file,fetch,match,json,html,ThreadPoolExecutor,time,re
d=json.loads(file.read_text())
out={}
def parse(x):
 try:
  time.sleep(.4)
  raw=json.loads(html.unescape(match('data-shops="(.*?)"',fetch(x['url']))))
  for a,b,p,n,h,*_ in raw:
   if h:out[f'{a},{b}']=h
 except Exception as e:print(e)
with ThreadPoolExecutor(3) as pool:
 for s in d['sources']:
  if s['id'].startswith('local'):list(pool.map(parse,sorted(s['items'],key=lambda i:-len(i['shops']))[:10]))
print(len(out));file.with_name('hours.json').write_text(json.dumps(out,ensure_ascii=False))
