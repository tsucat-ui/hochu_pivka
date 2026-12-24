from collect import file,fetch,re,json,ThreadPoolExecutor,time
from urllib.request import urlopen
from base64 import b64encode
d=json.loads(file.read_text())
s=next(s for s in d['sources'] if s['id']=='am-am')
for path in ['','filter/color-is-temnoe/','filter/color-is-svet/']:
 try:
  page=fetch(s['url']+path)
  for pic,link in re.findall(r"'preview_picture':'(https://cdn.amwine.ru/[^']+)','link':'([^']+)'",page):
   for x in s['items']:
    if x['url']=='https://amwine.ru'+link:x['img']=pic
 except Exception as e:print(e)
print('AM',sum('img'in x for x in s['items']),flush=True)
file.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
def add(x):
 try:
  time.sleep(.55)
  page=fetch(x['url'])
  for part in re.findall('<li class="stats-list__item">(.*?)</li>',page,re.S):
   value=' '.join(re.sub('<[^>]+>',' ',part).split())
   for k,key in [('Бренд','brand'),('Производитель','maker'),('Вкус','taste'),('Фильтрация','filtration'),('IBU','ibu'),('Плотность','gravity')]:
    if value.startswith(k+' '):x[key]=value[len(k)+1:][:90]
 except Exception as e: print(e,flush=True)
with ThreadPoolExecutor(3) as pool:list(pool.map(add,s['items']))
file.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
