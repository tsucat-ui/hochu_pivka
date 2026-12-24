"""Moscow listings. Python 3.10+, no packages."""
import datetime as dt, re, json, html, time, os
from urllib.request import urlopen, Request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
file=Path(__file__).resolve().parents[1]/'data/live.json'
now=dt.datetime.now(dt.timezone(dt.timedelta(hours=3)))
chains=dict(winestyle='Винстайл',kuulklever='КуулКлевер',diksi='Дикси',pyaterochka='Пятёрочка',perekrestok='Перекрёсток',chizhik='Чижик',metro='METRO',globus='Глобус',ashan='Ашан',magnit='Магнит',lenta='Лента',spar='SPAR',bristol='Бристоль',winlab='ВинЛаб',magnoliya='Магнолия',alkoteka='Алкотека')
def fetch(url):
    with urlopen(Request(url,headers={'User-Agent':'PivkaCatalog/0.4'}),timeout=18) as r:
        return r.read().decode('utf8')
def clean(s):
    return ' '.join(html.unescape(re.sub('<[^>]*>',' ',s)).split())
def match(p,s):
    m=re.search(p,s,re.S)
    return m[1] if m else ''
def city(key,url):
    s=fetch(url)
    if 'Москве' not in match('<h1[^>]*>(.*?)</h1>',s): raise ValueError('Проверьте город')
    date=dt.datetime.strptime(match(r'Цены обновлены (\d\d\.\d\d\.\d{4})',s),'%d.%m.%Y').date()
    rows={}
    for tr in re.findall('<tr [^>]*data-p=.*?</tr>',s,re.S):
        a=re.search(r'class="mg2-pill" href="(/items/[^"]+)">([^<]+)',tr)
        price=match(r'data-p="([0-9.]+)"',tr)
        if not a or not price or float(price)<=0:continue
        rows[a[1]]=dict(name=clean(a[2]),price=float(price),url='https://shopoclick.ru'+a[1])
    return str(date),list(rows.values())
def am(key,url):
    s=fetch(url)
    addr=clean(match('class="address-picker__text">(.*?)</span>',s))
    if 'Москва' not in addr:raise ValueError('Город не подтверждён')
    rows=[]
    for c in s.split('class="product-item__content">')[1:]:
        a=re.search(r'href="(/catalog/pivo/[^"]+)" class="product-item__title-link[^>]*>(.*?)</a>',c,re.S)
        p=match(r'ui-price-tag__value[^>]*>\s*([\d,]+)',c)
        if a and p and 'пиво' in clean(a[2]).lower():
            stats=[clean(x) for x in re.findall('class="product-item__stat">(.*?)</li>',c,re.S)]
            rows.append(dict(name=' · '.join([clean(a[2])]+stats),price=float(p.replace(',','.')),addr=addr,url='https://amwine.ru'+a[1]))
    return str(now.date()),rows
def local(key,url):
    s=fetch(url)
    page=s
    for i in range(2,31):
        if f'href="/moskva/{key}/pivo/?page={i}"' not in page:break
        try:page=fetch(url+'?page='+str(i))
        except Exception as e:print(e);break
        s+=page
    stamp=match(('Красное&amp;Белое' if key=='kb' else chains[key])+r' (\d\d\.\d\d)',s)
    date=dt.datetime.strptime(stamp+'.'+str(now.year),'%d.%m.%Y').date()
    if date>now.date():date=date.replace(year=now.year-1)
    rows=[]
    for c in re.findall('<article class="card" data-key="'+key+':(.*?)</article>',s,re.S):
        a=re.search('card__name" href="(/moskva/p/[^"]+)">([^<]+)',c)
        if not a or 'пив' not in a[2].lower():continue
        u='https://alkogolikam.ru'+a[1]
        rows.append(dict(name=clean(a[2]),url=u))
    def detail(x):
        try:
            time.sleep(.55)
            raw=json.loads(html.unescape(match('data-shops="(.*?)"',fetch(x['url']))))
            shops=[[la,lo,p,ad] for la,lo,p,ad,*_ in raw if 54<la<57 and 35<lo<40 and 0<p<100000 and ad]
            if shops:return dict(**x,shops=shops)
        except Exception as e:print(x['url'],e,flush=True)
    rows=list({r["url"]:r for r in rows}.values())
    print(key,'cards',len(rows),flush=True)
    with ThreadPoolExecutor(3) as pool:
        found=list(filter(None,pool.map(detail,rows)))
    print(key,'details',len(found),flush=True)
    known={x['url'] for x in found}
    missing=[x for x in rows if x['url'] not in known]
    if missing and len(missing)<=20:
        time.sleep(2)
        with ThreadPoolExecutor(2) as pool:found.extend(filter(None,pool.map(detail,missing)))
    return str(date),found
def run():
    prev={s['id']:s for s in json.loads(file.read_text())['sources'] if 'id' in s}
    jobs=[(city,k,'https://shopoclick.ru/magazin/'+k+'/pivo') for k in chains if k not in ['5ka','kb']]
    jobs+=[(am,'am','https://amwine.ru/catalog/pivo/')]
    jobs+=[(local,k,'https://alkogolikam.ru/moskva/'+k+'/pivo/') for k in ['5ka','lenta','magnit','kb']]
    def collect(job):
        fn,k,url=job
        id=fn.__name__+'-'+k
        old=prev.get(id,{})
        try:
            date,items=fn(k,url)
            if not items or fn!=am and len(items)<len(old.get('items',[]))*.5:raise ValueError('Пустой или неполный ответ')
            if fn==city:
                earlier={x['url']:x for x in old.get('items',[])}
                for x in items:
                    before=earlier.get(x['url'])
                    if not before:
                        x['new']=bool(earlier);continue
                    h=before.get('history',{})
                    h[old['date']]=before['price']
                    x['history']={d:h[d] for d in sorted(h)[-365:] if d<date}
            if date<old.get('date',''):raise ValueError('Источник вернул старую дату')
            print(id,date,len(items),sum(len(x.get('shops',[])) for x in items),flush=True)
            return dict(id=id,shop=chains.get(k,'Ароматный мир'),url=url,date=date,items=items,status='ok')
        except Exception as e:
            print(id,e,flush=True)
            return dict(old or dict(id=id,shop=chains.get(k,'Ароматный мир'),url=url,items=[]),status=str(e)[:140])
    with ThreadPoolExecutor(2) as pool:results=list(pool.map(collect,jobs))
    if not any(s['status']=='ok' for s in results):raise SystemExit('Все запросы провалились, сохранён прежний файл')
    tmp=file.with_suffix('.tmp')
    tmp.write_text(json.dumps(dict(updated=now.isoformat(),sources=results),ensure_ascii=False,separators=(',',':')),encoding='utf8')
    tmp.replace(file)
if __name__=='__main__':
    chains.update({'5ka':'Пятёрочка','kb':'Красное & Белое'})
    run()
