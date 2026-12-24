const $=id=>document.getElementById(id),main=document.querySelector('main'),D=JSON.parse($('data').textContent)
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const node=(tag,txt='',cl='')=>{let o=document.createElement(tag);o.textContent=txt;o.className=cl;return o}
const btn=(txt,fn,cl)=>{let b=node('button',txt,cl);b.onclick=fn;return b}
function link(txt,url,cl=''){let a=node('a',txt,cl);if(/^https:\/\//.test(url))a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
const norm=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/,/g,'.').replace(/krusovice|крушовиц[еэ]?/g,'крушовице').replace(/kozel/g,'козел').replace(/paulaner|пауланер/g,'пауланер').replace(/spaten/g,'шпатен').replace(/baltika/g,'балтика').replace(/\bipa\b|индиискии пеил эль/g,'ипа').replace(/\s+/g,' ').trim()
const rub=p=>p.toFixed(2).replace('.00','').replace('.',',')+' ₽'
function similar(a,b){
 if(a.length<5||Math.abs(a.length-b.length)>1)return false
 let i=0,j=0,e=0
 while(i<a.length&&j<b.length){
 if(a[i]===b[j]){i++;j++;continue}
 if(++e>1)return false
 if(a[i]===b[j+1]&&a[i+1]===b[j]){i+=2;j+=2}
 else if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}
 return e+a.length-i+b.length-j<=1
}
const distance=(p,t)=>{let r=Math.PI/180;return 12742*Math.asin(Math.sqrt(Math.sin((t.lat-p[0])*r/2)**2+Math.cos(p[0]*r)*Math.cos(t.lat*r)*Math.sin((t.lon-p[1])*r/2)**2))}
const dest=t=>'https://yandex.ru/maps/?pt='+t.lon+','+t.lat+'&z=17'
const route=t=>'https://yandex.ru/maps/?rtext=~'+t.lat+','+t.lon+'&rtt=pd'
const site=k=>'https://'+D.sites[k]+'/'
const stores=D.stores.map(([k,lat,lon,addr],id)=>({id,k,lat,lon,addr,text:norm(k+' '+addr)}))
const storesByName={}
for(const t of stores)(storesByName[t.k]??=[]).push(t)
const networks=Object.keys(D.sites),items=[],styles={'Светлое':/светл/,'Тёмное':/темн/,'Пшеничное':/пшен|weiss|weizen|витбир/,'IPA':/ипа|(^| )ipa/,'Лагер':/лагер|lager/,'Пилснер':/пил[ьзс]|pils/,'Стаут':/стаут|stout/,'Крафтовое':/крафт|craft/,'Безалкогольное':/безалк|б\/а|0\.0%/}
const countries={'Германия':/германи|немецк/,'Чехия':/чехия|чешская республика/,'Бельгия':/бельги/,'Россия':/россия/,'Китай':/китаи/,'Австрия':/австрия/}
for(const s of D.sources)for(const x of s.items){
 let text=norm(x.name),m=text.match(/(\d+(?:\.\d+)?)\s*(м?л)(?![а-я])/),vol=m?Math.round(+m[1]*(m[2]==='л'?1e3:1)):0
 let tags=Object.keys(styles).filter(k=>styles[k].test(text)),country=Object.keys(countries).find(k=>countries[k].test(text))||''
 let abv=x.abv??Number(text.match(/(\d+(?:\.\d+)?)\s*%/)?.[1])
 let pack=/ж\/б|банка|банке/.test(text)?'Банка':/ст\/б|стекл|с\/б/.test(text)?'Стекло':/пэт|pet /.test(text)?'ПЭТ':''
 let prices=x.points?.map(y=>y[1]).sort((a,b)=>a-b)
 let base=Object.values(x.history||{}).filter(Number.isFinite)
 let ref=x.old||(base.length>=3?base.reduce((a,b)=>a+b)/base.length:0)
 items.push({x,s,k:s.shop,vol,abv,pack,tags,country,text:norm([x.name,s.shop,...tags,country].join(' ')),median:prices?.[prices.length>>1],ref})
}
let tab=0,point=null,bounds=null,map,layer,limit=15,results=[],pins=[],timer,topTen=false
const fav=new Set([read('stars4',[])].flat().filter(x=>typeof x==='string')),fields=['style','country','pack','vol','min','max','strength','upper','sale','exact','sort'],prefs=read('filters10',{}),checks={},weights=read('weights10',[40,30,20,10])
function options(id,placeholder,arr){$(id).add(new Option(placeholder,''));for(let x of arr)$(id).add(new Option(id==='vol'?x+' мл':x,x))}
options('style','Все стили',Object.keys(styles));options('country','Все страны',Object.keys(countries));options('pack','Любая тара',['Банка','Стекло','ПЭТ']);options('vol','Все объёмы',[...new Set(items.map(i=>i.vol).filter(Boolean))].sort((a,b)=>a-b))
for(const n of [.3,.5,1,2,3,5,10,20])$('radius').add(new Option(n<1?n*1000+' м':n+' км',n))
const get=id=>$(id).type==='checkbox'?$(id).checked:$(id).value
for(let id of fields){
 let f=$(id)
 if(prefs[id]!=null)f[f.type==='checkbox'?'checked':'value']=prefs[id]
 f.onchange=()=>{if(id==='sort'||id==='sale')topTen=false;render()}
}
for(let k of networks){
 const l=node('label'),c=checks[k]=node('input');c.type='checkbox';c.checked=!!prefs.nets?.includes(k);c.onchange=()=>render()
 l.append(c,k+' · '+items.filter(x=>x.k===k).length);$('chains').append(l)
}
for(let [j,k] of ['Цена','Расстояние','Точность цены','Скидка'].entries()){
 let l=node('label',k),r=node('input'),o=node('output',weights[j]);r.type='range';r.value=weights[j];r.oninput=()=>{o.value=r.value;weights[j]=+r.value;save('weights10',weights)}
 l.append(r,o);$('weights').append(l)
}
function clear(){
 for(let id of fields){let f=$(id);if(f.type==='checkbox')f.checked=false;else f.value=id==='sort'?'smart':''}
 Object.values(checks).forEach(b=>b.checked=false);topTen=false;$('q').value='';bounds=null
}
function locate(p,name,radius=3){
 point=p;bounds=null;$('radius').value=radius
 $('place').textContent=name+' · по прямой'
 for(let t of stores)t.d=distance(p,t)
 if(map)map.setView(point,14)
 $('manual').open=false;render()
}
$('geo').onclick=()=>{
 const fail=()=>{$('place').textContent='Нет GPS. Выберите адрес или точку на карте.';$('manual').open=true}
 $('place').textContent='Определяем…'
 if(!navigator.geolocation)return fail()
 navigator.geolocation.getCurrentPosition(p=>locate([p.coords.latitude,p.coords.longitude],'GPS ±'+Math.round(p.coords.accuracy)+' м',+$('radius').value||3),fail,{timeout:10000,maximumAge:0})
}
$('street').oninput=()=>{
 let q=norm(get('street')),a=$('addresses');a.replaceChildren()
 if(q.length<2)return
 const found=new Set()
 for(let t of stores)if(t.addr&&q.split(' ').every(w=>t.text.includes(w))&&!found.has(t.addr)){
 found.add(t.addr);a.append(btn(t.addr,()=>locate([t.lat,t.lon],t.addr)));if(found.size===8)break}
 if(!found.size)a.textContent='Нет адреса в справочнике. На карте можно нажать на нужное место.'
}
$('radius').onchange=()=>{bounds=null;if(!point&&+$('radius').value)$('geo').click();else render()}
$('filter').onclick=()=>{$('panel').hidden=!$('panel').hidden}
$('apply').onclick=()=>{$('panel').hidden=true;render()}
$('clear').onclick=()=>{clear();render()}
$('q').oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(tab===0)go(1);else render()},180)}
$('search').onsubmit=e=>{e.preventDefault();clearTimeout(timer);$('q').blur();go(tab===2?2:1)}
$('more').onclick=()=>{limit+=20;paint()}
function render(){
 const nets=networks.filter(k=>checks[k].checked),radius=+get('radius'),sort=get('sort')
 save('filters10',{...Object.fromEntries(fields.map(id=>[id,get(id)])),nets})
 const activeCount=nets.length+fields.filter(id=>id!=='sort'&&get(id)).length
 $('filter').textContent='Фильтры'+(activeCount?' · '+activeCount:'')
 let query=norm(get('q')),cap=query.match(/до\s*(\d+)\s*(?:рублеи|руб|₽)?/)
 let terms=query.replace(/до\s*\d+\s*(?:рублеи|руб|₽)?/,'').replace(/немецк[а-я]*/g,'германи').replace(/чешск[а-я]*/g,'чехия').replace(/бельгииск[а-я]*/g,'бельги').split(' ').filter(Boolean)
 let ceiling=Math.min(+get('max')||Infinity,cap?+cap[1]:Infinity)
 const addrTerms=new Map(terms.map(w=>[w,new Set(stores.filter(t=>t.text.includes(w)).map(t=>t.k))]))
 const visible=new Set(),closest={},relevant=new Set(),matches=new Map(),pinMap=new Map(),group=new Map()
 const geo=!!bounds||!!(point&&radius)
 for(let t of stores){
 if(nets.length&&!nets.includes(t.k)||bounds&&!bounds.contains([t.lat,t.lon])||!bounds&&point&&radius&&t.d>radius)continue
 visible.add(t.id)
 if(!closest[t.k]||t.d<closest[t.k].d)closest[t.k]=t
 }
 function score(o){
 const [price,dist,trust,sale]=weights
 return price*100/(100+o.p)+(point&&o.t?dist/(1+o.t.d):0)+trust*(o.exact?1:.35)+sale*o.discount/100-(o.odd?100:0)
 }
 function compare(a,b){
 if(a.odd!==b.odd&&sort!=='dist')return a.odd?1:-1
 if(sort==='price')return a.p-b.p
 if(sort==='dist'&&point)return (a.t?.d??1e6)-(b.t?.d??1e6)||a.p-b.p
 if(sort==='liter')return a.unit-b.unit||a.p-b.p
 if(sort==='sale')return b.discount-a.discount||a.p-b.p
 return b.score-a.score||a.p-b.p
 }
 for(let it of items){
 const {x,k,text,vol,tags,pack,country,abv}=it
 if(nets.length&&!nets.includes(k)||tab===3&&!fav.has(x.url)||get('style')&&!tags.includes(get('style'))||get('country')&&get('country')!==country||get('pack')&&get('pack')!==pack||get('vol')&&+get('vol')!==vol||get('strength')&&!(abv>=+get('strength'))||get('upper')&&!(abv<=+get('upper')))continue
 let missing=terms.filter(w=>!text.includes(w)&&!text.split(' ').some(z=>similar(w,z)))
 if(missing.length&&!x.addr&&missing.some(w=>!addrTerms.get(w).has(k)))continue
 let opts=[]
 function add(p,t,exact){
 if(p<+get('min')||p>ceiling||get('exact')&&!exact||missing.length&&!missing.every(w=>t?.text.includes(w)||norm(x.addr||'').includes(w)))return
 const discount=it.ref>p?Math.round(100*(1-p/it.ref)):0
 if(get('sale')&&!discount)return
 let o={it,p,t,exact,discount,unit:vol?p*1000/vol:Infinity,odd:p<25||p<it.median*.5}
 o.score=score(o);opts.push(o)
 if(tab===2&&t&&exact&&!o.odd){let prev=pinMap.get(t.id);if(!prev||prev.p>p)pinMap.set(t.id,o)}
 if(!exact)relevant.add(k)
 }
 if(x.points){
 for(const [id,p] of x.points)if(visible.has(id))add(p,stores[id],true)
 }else if(x.addr){
 if(!geo)add(x.price,null,true)
 }else{
 let t=closest[k]
 if(missing.length)t=storesByName[k]?.find(r=>visible.has(r.id)&&missing.every(w=>r.text.includes(w)))
 if(!geo||t)add(x.price,point||bounds||missing.length?t:null,false)
 }
 if(!opts.length)continue
 opts.sort(compare)
 if(!group.has(x.url))group.set(x.url,[])
 group.get(x.url).push(...opts)
 }
 results=[...group.values()].map(r=>r.sort(compare)).sort((a,b)=>compare(a[0],b[0]))
 if(topTen)results=results.slice(0,10)
 pins=[]
 let seen=new Set()
 if(tab===2||!results.length)for(let id of visible){
 let t=stores[id],o=pinMap.get(id)
 if(!o&&!relevant.has(t.k)&&(get('exact')||get('sale')||tab===3||!terms.every(w=>t.text.includes(w))))continue
 let key=t.k+':'+t.lat.toFixed(4)+':'+t.lon.toFixed(4)
 if(!o&&seen.has(key))continue
 seen.add(key);pins.push({t,o})
 }
 let foundN=new Set(results.flatMap(g=>g.map(o=>o.it.k))).size
 $('msg').textContent=(results.length?'Позиций '+results.length+' · сетей '+foundN:'Нет совпадений')+(bounds?' · область карты':'')+(get('sort')==='dist'&&!point?' · выберите точку отсчёта':'')
 $('title').textContent=topTen?'Топ скидок':['Подборка','Результаты','На карте','Избранное','Настройки'][tab]
 limit=15;paint();if(tab===2)draw()
}
function branch(t){
 const box=node('div')
 box.append(link((t.addr||'Точка на карте')+(t.d!=null?' · '+(t.d<1?Math.round(t.d*1000)+' м':t.d.toFixed(1)+' км'):''),dest(t),'addr'))
 const a=node('div','','actions')
 a.append(link('Маршрут',route(t),'btn'),link('Сайт сети',site(t.k),'btn'))
 box.append(a);return box
}
function offer(o){
 let {it,p,t,exact,discount,unit,odd}=o,{k,x,s}=it
 let b=node('div','','offer'),r=node('div','','row')
 r.append(link(k+'',site(k)),node('b',rub(p),'price'))
 b.append(r)
 if(exact&&t&&get('sort')==='smart'&&!point)b.append(node('small','Адресная цена · остаток не проверен'))
 if(discount)b.append(node('div','−'+discount+'% · '+(x.old?'старая цена ':'средняя за прошлые дни ')+rub(it.ref),'sale'))
 b.append(node('div',(odd?'⚠ Проверить цену · ':'')+(exact?'● Цена филиала':'● Цена сети')+(isFinite(unit)?' · '+Math.round(unit)+' ₽/л':'')+' · '+s.date.split('-').reverse().join('.')+(s.status==='ok'?'':' · архив'),'muted '+(exact?'branch':'city')))
 if(t){
 if(!exact)b.append(node('small','Цена в этой точке неизвестна'))
 b.append(branch(t))
 }else if(x.addr)b.append(link(x.addr,'https://yandex.ru/maps/?text='+encodeURIComponent(x.addr),'addr'))
 else b.append(link('Магазины на карте','https://yandex.ru/maps/213/moscow/search/'+encodeURIComponent(k)+'/','addr'))
 return b
}
function paint(){
 main.replaceChildren();$('more').hidden=limit>=results.length
 if(!results.length){
 const nearby=pins.filter(v=>v.t.addr||point).sort((a,b)=>(a.t.d||0)-(b.t.d||0))
 if(tab!==3&&!get('exact')&&!get('sale')&&nearby.length){
 main.append(node('p','По выбранным условиям нет цен. Магазины из справочника:'))
 for(let {t} of nearby.slice(0,8)){let a=node('article');a.append(node('strong',t.k+' · нет цены'),branch(t));main.append(a)}
 }
 main.append(node('p',tab===3?'Нажмите ♡ в карточке, чтобы сохранить товар. Проверьте активные фильтры.':'Попробуйте увеличить радиус или убрать фильтры. Для некоторых сортов в источнике не указаны страна, тара или крепость.'))
 main.append(btn('Сбросить поиск',()=>{clear();$('radius').value=0;go(1)}))
 }
 for(let r of results.slice(0,limit)){
 let {x,abv}=r[0].it
 let c=node('article'),head=node('div','','row'),star=btn(fav.has(x.url)?'♥':'♡',()=>{fav.has(x.url)?fav.delete(x.url):fav.add(x.url);save('stars4',[...fav]);paint()},'heart')
 star.setAttribute('aria-label','Избранное '+x.name)
 head.append(link(x.name+(x.abv?' · '+abv+'%':'')+'',x.url,'product'),star);c.append(head,offer(r[0]))
 if(r.length>1){
 const d=node('details'),s=node('summary','Все предложения · '+r.length+'　от '+rub(Math.min(...r.map(v=>v.p))))
 d.append(s)
 let n=1
 function chunk(){let end=Math.min(r.length,n+10);for(;n<end;n++)d.append(offer(r[n]));if(n<r.length){let b=btn('Ещё адреса и цены',()=>{b.remove();chunk()});d.append(b)}}
 d.ontoggle=()=>{if(d.open&&n===1)chunk()}
 c.append(d)
 }
 main.append(c)
 }
}
function draw(){
 if(!window.L){$('place').textContent='Карта недоступна. Адреса есть в списке.';return}
 if(!map){
 map=L.map('map',{preferCanvas:true}).setView(point||[55.751,37.617],point?14:11)
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',maxZoom:19}).on('tileerror',()=>{$('mapbox').querySelector('small').textContent='Часть карты недоступна. Нажмите на маркер для адреса или откройте маршрут.'}).addTo(map)
 layer=L.layerGroup().addTo(map)
 map.on('click',e=>locate([e.latlng.lat,e.latlng.lng],'Точка на карте'))
 map.on('moveend',markers)
 }
 map.invalidateSize();markers()
}
function markers(){
 layer.clearLayers()
 if(point)L.circleMarker(point,{radius:9,color:'white',fillColor:'#3985ff',fillOpacity:1}).addTo(layer)
 const view=map.getBounds(),busy=new Set()
 let shown=0
 for(const {o,t} of pins.slice().sort((a,b)=>Number(!!b.o)-Number(!!a.o))){
 const pos=[t.lat,t.lon]
 if(!view.contains(pos))continue
 let pix=map.latLngToContainerPoint(pos),key=Math.floor(pix.x/46)+'/'+Math.floor(pix.y/27)
 if(busy.has(key)&&map.getZoom()<17)continue
 busy.add(key)
 const pin=o?L.marker(pos,{icon:L.divIcon({className:'pin',html:Math.round(o.p)+' ₽',iconSize:[48,20]})}):L.circleMarker(pos,{color:'#0c2d21',fillColor:'#ffbf49',fillOpacity:1,radius:7})
 pin.addTo(layer).bindPopup(()=>{
 let b=node('div');b.append(node('b',t.k),node('p',o?o.it.x.name+' · '+rub(o.p):'Цена в филиале неизвестна'),branch(t));return b})
 if(++shown>=350)break
 }
}
$('area').onclick=()=>{if(map){bounds=map.getBounds();$('radius').value=0;render()}}
const icons=['M3 10 12 3l9 7v11h-6v-7H9v7H3Z','M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0','M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17','M12 21 3 12C-3 3 7 0 12 6c5-6 15-3 9 6Z','M3 6h18M3 12h18M3 18h18M7 3v6M16 9v6M9 15v6']
const nav=['Главная','Поиск','Карта','Избранное','Настройки'].map((s,i)=>{
 let b=btn(s,()=>{if(!i){clear();$('radius').value=0;$('panel').hidden=true}go(i);if(i===1)$('q').focus()})
 b.insertAdjacentHTML('afterbegin','<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[i]+'"/></svg>')
 document.querySelector('nav').append(b);return b
})
function go(i){
 tab=i;nav.forEach((n,j)=>n.classList.toggle('active',i===j))
 for(const id of ['top','toolbar','msg'])$(id).hidden=i===4
 $('settings').hidden=i!==4;$('mapbox').hidden=i!==2;$('chips').hidden=i!==0
 main.hidden=i===4;$('more').hidden=true
 if(i!==4)render()
 window.scrollTo(0,0)
}
for(let [label,id,val] of [['Топ-10 скидок','sale',true],['₽ за литр','sort','liter'],['Рядом','geo'],...['Чехия','Германия','Бельгия'].map(k=>[k,'country',k]),...Object.keys(styles).map(k=>[k,'style',k])]){
 $('chips').append(btn(label,()=>{clear();if(id==='geo'){$('sort').value='dist';$('geo').click()}else if(id==='sale'){topTen=true;$('sale').checked=true;$('sort').value='sale'}else $(id).value=val;go(1)}))
}
$('log').append(node('b','Снимок '+new Date(D.updated).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})+' МСК · '+items.length+' карточек'))
for(const k of networks){
 const a=D.sources.filter(s=>s.shop===k),num=items.filter(x=>x.k===k).length
 $('log').append(link(k+' · '+num+' карточек'+(!num?' · без цен':''),site(k)))
 for(let s of a)$('log').append(link((s.date||'Нет даты')+' · '+(s.id.startsWith('local')?'Филиалы':'Каталог')+' · '+s.items.length+(s.status==='ok'?'':' · нет обновления'),s.url))
}
$('age').oncancel=e=>e.preventDefault()
$('yes').onclick=()=>{save('adult10',true);$('age').close();go(0)}
$('no').onclick=()=>{$('age').textContent='Доступ только для совершеннолетних'}
if(read('adult10',false)===true)go(0);else $('age').showModal()
if(location.protocol!=='file:'&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
