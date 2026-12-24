from collect import file,fetch,match,json,re
def enrich(data,s):
 for c in s.split('class="product-item__content">')[1:]:
  link=match(r'href="(/catalog/pivo/[^"]+)" class="product-item__title-link',c)
  if not link:continue
  old=match(r'ui-price-tag__old-price[^>]*>\s*([\d,]+)',c)
  current=match(r'ui-price-tag__value[^>]*>\s*([\d,]+)',c)
  abv=match(re.escape("'link':'"+link+"'")+r".{1,280}?'alco':'([0-9.]+)'",s)
  for src in data['sources']:
   if src['id']!='am-am' or src['status']!='ok':continue
   for x in src['items']:
    if x['url']!='https://amwine.ru'+link:continue
    if abv:x['abv']=float(abv)
    if old and current and float(old.replace(',','.'))>x['price']==float(current.replace(',','.')):x['old']=float(old.replace(',','.'))
if __name__=='__main__':
 import collect
 data=json.loads(file.read_text())
 src=next(s for s in data['sources'] if s['id']=='am-am')
 allitems={x['url']:x for x in src['items']}
 for path in ['','filter/color-is-temnoe/','filter/color-is-svet/','filter/alco-from-0-to-0/']:
  try:
   url=src['url']+path
   page=fetch(url)
   collect.fetch=lambda url:page
   date,rows=collect.am('am',url)
   if date!=src.get('date'):continue
   for row in rows:allitems.setdefault(row['url'],row)
   src['items']=list(allitems.values())
   enrich(data,page)
   print(path,len(rows),len(allitems),flush=True)
  except Exception as e:print(e)
 file.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
