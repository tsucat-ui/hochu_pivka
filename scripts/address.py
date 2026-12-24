import json,osmium,collections
path='data/stores.json'
rows=json.load(open(path))
grid=collections.defaultdict(list)
for r in rows:
 if not r[3]:grid[int(r[1]*500),int(r[2]*500)].append(r)
for o in osmium.FileProcessor('mos.pbf').with_locations().with_filter(osmium.filter.KeyFilter('addr:housenumber')):
 if not o.is_way() or not o.tags.get('addr:street') or not o.is_closed():continue
 try:
  a=[(n.lat,n.lon) for n in o.nodes]
  l,r=zip(*a)
  for i in range(int(min(l)*500),int(max(l)*500)+1):
   for j in range(int(min(r)*500),int(max(r)*500)+1):
    for row in grid.get((i,j),[]):
     _,x,y,_=row
     if min(l)<=x<=max(l) and min(r)<=y<=max(r) and sum((b>y)!=(d>y) and x<(c-u)*(y-b)/(d-b)+u for (u,b),(c,d) in zip(a,a[1:]))%2:row[3]=o.tags['addr:street']+', '+o.tags['addr:housenumber']
 except Exception:pass
print(len(rows),sum(bool(x[3]) for x in rows))
json.dump(rows,open(path,'w'),ensure_ascii=False)
