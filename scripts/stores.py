import osmium,json,re,collections
sites=json.load(open('data/sites.json'))
patterns=['пятерочка','дикси','чижик','перекресток','винлаб|winelab','магнит( у дома| семейный| экстра| сити| плюс)?','(мини |супер |гипер )?лента','метро|metro( cash.*)?','ашан.*|auchan.*','глобус','магнолия','алкотека','ароматный мир','бристоль','винстайл|winestyle','куулклевер|мясновъ|отдохни','(евро|euro|inter)?spar|спар','авоська','азбука вкуса|азбука daily|азбука дейли','вкусвилл','верный','красное.*белое|кб','о.?кей','ярче!?','впрок']
out=[]
for o in osmium.FileProcessor('mos.pbf').with_locations().with_filter(osmium.filter.TagFilter(('shop','supermarket'),('shop','convenience'),('shop','alcohol'),('shop','beverages'),('shop','wholesale'),('shop','deli'),('shop','grocery'))):
 t=o.tags
 for v in [t.get('brand',''),t.get('name','')]:
  if not v:continue
  key=next((k for k,p in zip(sites,patterns) if re.fullmatch(p,v.strip().lower().replace('ё','е'))),None)
  if not key:continue
  try:
   if o.is_node():lat,lon=o.location.lat,o.location.lon
   elif o.is_way():
    lat=sum(n.lat for n in o.nodes)/len(o.nodes);lon=sum(n.lon for n in o.nodes)/len(o.nodes)
   else:continue
   if 55.46<lat<56 and 37.18<lon<37.99:
    out.append([key,round(lat,6),round(lon,6),', '.join(filter(None,[t.get('addr:street'),t.get('addr:housenumber')]))])
  except Exception:pass
  break
print(collections.Counter(x[0] for x in out))
json.dump(out,open('data/stores.json','w'),ensure_ascii=False)
