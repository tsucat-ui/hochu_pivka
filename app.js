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
function dest(t){return locationLink(t,false)}
function route(t){return locationLink(t,true)}
const site=k=>'https://'+D.sites[k]+'/'
const stores=D.stores.map(([k,lat,lon,addr],id)=>({id,k,lat,lon,addr,key:k+lat+":"+lon,text:norm(k+' '+addr)}))
const storesByName={}
for(const t of stores)(storesByName[t.k]??=[]).push(t)
const networks=Object.keys(D.sites),items=[],styles={'Светлое':/светл/,'Тёмное':/темн/,'Пшеничное':/пшен|weiss|weizen|витбир/,'IPA':/ипа|(^| )ipa/,'Лагер':/лагер|lager/,'Пилснер':/пил[ьзс]|pils/,'Стаут':/стаут|stout/,'Крафтовое':/крафт|craft/,'Безалкогольное':/безалк|б\/а|0\.0%/}
const countries={'Германия':/германи|немецк/,'Чехия':/чехия|чешская республика/,'Бельгия':/бельги/,'Россия':/россия/,'Китай':/китаи/,'Австрия':/австрия/}
Object.assign(styles,{'APA':/\bapa\b|апа /,'NEIPA':/neipa|неипа/,'Хеллес':/helles|хеллес/,'Портер':/портер|porter/,'Бок':/bock| бок /,'Витбир':/витбир|witbier/,'Дункель':/дункель|dunkel/,'Гозе':/гозе|gose/,'Саур':/саур|sour/,'Ламбик':/ламбик|lambic/,'Эль':/ эль| ale/})
Object.assign(countries,{'Ирландия':/ирландия/,'Италия':/италия/,'Мексика':/мексика/})
for(const s of D.sources)for(const x of s.items){
 let text=norm(x.name),m=text.match(/(\d+(?:\.\d+)?)\s*(м?л)(?![а-я])/),vol=m?Math.round(+m[1]*(m[2]==='л'?1e3:1)):0
 let tags=Object.keys(styles).filter(k=>styles[k].test(text)),country=Object.keys(countries).find(k=>countries[k].test(text))||''
 let abv=x.abv??Number(text.match(/(\d+(?:\.\d+)?)\s*%/)?.[1])
 let pack=/ж\/б|банка|банке/.test(text)?'Банка':/ст\/б|стекл|с\/б/.test(text)?'Стекло':/пэт|pet /.test(text)?'ПЭТ':/разлив/.test(text)?'Разливное':''
 let prices=x.points?.map(y=>y[1]).sort((a,b)=>a-b)
 let base=Object.values(x.history||{}).filter(Number.isFinite)
 let ref=x.old||(base.length>=3?base.reduce((a,b)=>a+b)/base.length:0)
 items.push({x,s,k:s.shop,vol,abv,pack,tags,country,text:norm([x.name,s.shop,...tags,country].join(' ')),median:prices?.[prices.length>>1],ref})
}
let tab=0,point=null,bounds=null,map,layer,limit=15,results=[],pins=[],timer,topTen=false
const fav=new Set([read('stars4',[])].flat().filter(x=>typeof x==='string')),weights=read('weights10',[40,30,20,10])
const get=id=>$(id).type==='checkbox'?$(id).checked:$(id).value
for(const n of [.1,.3,.5,1,2,3,5,10,20,50])$('radius').add(new Option(n<1?n*1000+' м':n+' км',n))
/*plus*/
for(let [j,k] of ['Цена','Расстояние','Точность цены','Скидка'].entries()){
 let l=node('label',k),r=node('input'),o=node('output',weights[j]);r.type='range';r.value=weights[j];r.oninput=()=>{o.value=r.value;weights[j]=+r.value;save('weights10',weights)}
 l.append(r,o);$('weights').append(l)
}
function clear(){ F=blank();topTen=false;$('q').value='';bounds=null;$('sort').value='smart';list='Любимое';special=''; }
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
$('filter').onclick=filters
$('apply').onclick=()=>{$('panel').close();go(tab===0?1:tab)}
$('clear').onclick=()=>{clear();filters()}
$('q').oninput=()=>{clearTimeout(timer);suggest();timer=setTimeout(()=>{if(tab===0)go(1);else render()},230)}
$('search').onsubmit=e=>{e.preventDefault();submit()}
$('more').onclick=()=>{limit+=20;paint()}
function render(){
 const {nets,terms,ceiling,radius,sort,exclude}=prepare()
 const addrTerms=new Map(terms.map(w=>[w,new Set(stores.filter(t=>t.text.includes(w)).map(t=>t.k))]))
 const visible=new Set(),closest={},relevant=new Set(),matches=new Map(),pinMap=new Map(),group=new Map()
 const geo=!!bounds||!!(point&&radius)
 for(let t of stores){
 if(F.tri.shop?.[t.k]===-1||F.banned.includes(t.key)||F.closed&&t.closed||nets.length&&!nets.includes(t.k)||bounds&&!bounds.contains([t.lat,t.lon])||!bounds&&point&&radius&&t.d>radius)continue
 visible.add(t.id)
 if(!closest[t.k]||t.d<closest[t.k].d)closest[t.k]=t
 }
 function score(o){
 const [price,dist,trust,sale]=weights
 return price*100/(100+o.p)+(point&&o.t?dist/(1+o.t.d):0)+trust*(o.exact?1:.35)+sale*o.discount/100-(o.odd?100:0)
 }
 const compare=(a,b)=>rank(a,b,sort)
 for(let it of items){
 const {x,k,text,vol,tags,pack,country,abv}=it
 if(!accept(it,nets,exclude))continue
 let missing=terms.filter(w=>!text.includes(w)&&!text.split(' ').some(z=>similar(w,z)))
 if(missing.length&&!x.addr&&missing.some(w=>!addrTerms.get(w).has(k)))continue
 let opts=[]
 function add(p,t,exact){
 if(kopecks(p)<it.group.low||p<F.min||p>ceiling||F.exact&&!exact||missing.length&&!missing.every(w=>t?.text.includes(w)||norm(x.addr||'').includes(w)))return
 const discount=it.ref>p?Math.round(100*(1-p/it.ref)):0
 if(F.sale&&!discount)return
 let o={it,p,t,exact,discount,unit:vol?p*1000/vol:Infinity,odd:p<25||p<it.median*.5}
 if(!acceptPrice(o))return;o.score=score(o);opts.push(o)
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
 finishResults(sort);if(topTen)results=results.slice(0,10)
 pins=[]
 let seen=new Set()
 if(tab===2||!results.length)for(let id of visible){
 let t=stores[id],o=pinMap.get(id)
 if(!o&&!relevant.has(t.k)&&(F.exact||F.sale||tab===3||!terms.every(w=>t.text.includes(w))))continue
 let key=t.k+':'+t.lat.toFixed(4)+':'+t.lon.toFixed(4)
 if(!o&&seen.has(key))continue
 seen.add(key);pins.push({t,o})
 }
 let foundN=new Set(results.flatMap(g=>g.map(o=>o.it.k))).size
 $('msg').textContent=(results.length?'Позиций '+results.length+' · сетей '+foundN:'Нет совпадений')+(bounds?' · область карты':'')+(get('sort')==='dist'&&!point?' · выберите точку отсчёта':'')
 $('title').textContent=topTen?'Топ скидок':['Подборка','Результаты','На карте','Избранное','Настройки'][tab]
 limit=15;showShelf();paint();if(tab===2)draw()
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
 if(t.hours)b.append(node('small',(t.closed?'Закрыто · ':'График · ')+t.hours+' '))
 if(!exact)b.append(node('small','Цена в этой точке неизвестна'))
 b.append(branch(t))
 }else if(x.addr)b.append(link(x.addr,'https://yandex.ru/maps/?text='+encodeURIComponent(x.addr),'addr'))
 else b.append(link('Магазины на карте','https://yandex.ru/maps/213/moscow/search/'+encodeURIComponent(k)+'/','addr'))
 return b
}
function draw(){
 if(!window.L){$('place').textContent='Карта недоступна. Адреса есть в списке.';return}
 if(!map){
 map=L.map('map',{preferCanvas:true,maxZoom:19}).setView(point||[55.751,37.617],point?14:11)
 if(!P.eco)L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',maxZoom:19}).on('tileerror',()=>{$('mapbox').querySelector('small').textContent='Часть карты недоступна. Нажмите на маркер для адреса или откройте маршрут.'}).addTo(map)
 layer=L.markerClusterGroup({maxClusterRadius:38,animate:false,disableClusteringAtZoom:17}).addTo(map)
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
 if(busy.has(key)&&map.getZoom()<17&&shown>1200)continue
 busy.add(key)
 const pin=o?L.marker(pos,{icon:L.divIcon({className:'pin',html:Math.round(o.p)+' ₽',iconSize:[48,20]})}):L.marker(pos,{icon:L.divIcon({className:'shopdot',iconSize:[15,15]})})
 pin.addTo(layer).bindPopup(()=>{
 let b=node('div');b.append(node('b',t.k),node('p',o?o.it.x.name+' · '+rub(o.p):'Цена в филиале неизвестна'),branch(t));return b})
 shown++
 }
}
$('area').onclick=()=>{if(map){bounds=map.getBounds();$('radius').value=0;render()}}
const icons=['M3 10 12 3l9 7v11h-6v-7H9v7H3Z','M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0','M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17','M12 21 3 12C-3 3 7 0 12 6c5-6 15-3 9 6Z','M3 6h18M3 12h18M3 18h18M7 3v6M16 9v6M9 15v6']
const nav=['Главная','Поиск','Карта','Избранное','Настройки'].map((s,i)=>{
 let b=btn(s,()=>{if(i===0){clear();$('radius').value=0}go(i);if(i===1)$('q').focus()})
 b.insertAdjacentHTML('afterbegin','<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[i]+'"/></svg>')
 document.querySelector('nav').append(b);return b
})
function go(i){
 if(i!==tab)positions[tab]=[scrollY,limit];tab=i;nav.forEach((n,j)=>n.classList.toggle('active',i===j))
 for(const id of ['top','toolbar','msg'])$(id).hidden=i===4
 $('settings').hidden=i!==4;$('mapbox').hidden=i!==2;$('chips').hidden=i!==0
 main.hidden=i===4;$('more').hidden=true
 if(i!==4)render()
 if(P.scroll&&positions[i]&&i!==4){limit=positions[i][1];paint();window.scrollTo(0,positions[i][0])}else window.scrollTo(0,0)
}
$('log').append(node('b','Снимок '+new Date(D.updated).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})+' МСК · '+items.length+' карточек'))
for(const k of networks){
 const a=D.sources.filter(s=>s.shop===k),num=items.filter(x=>x.k===k).length
 $('log').append(link(k+' · '+num+' карточек'+(!num?' · без цен':''),site(k)))
 for(let s of a)$('log').append(link((s.date||'Нет даты')+' · '+(s.id.startsWith('local')?'Филиалы':'Каталог')+' · '+s.items.length+(s.status==='ok'?'':' · нет обновления'),s.url))
}
$('age').oncancel=e=>e.preventDefault()
$('yes').onclick=()=>{save('adult10',true);$('age').close();start()}
$('no').onclick=()=>{$('age').textContent='Доступ только для совершеннолетних'}
if(read('adult10',false)===true)start();else $('age').showModal()
if(location.protocol!=='file:'&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
