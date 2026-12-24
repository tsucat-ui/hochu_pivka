const $=id=>document.getElementById(id), main=document.querySelector('main')
const get=k=>{try{return localStorage.getItem(k)}catch{}}
function save(k,v){try{localStorage.setItem(k,v)}catch{}}
let sources=[],near=false,point=null,only=false,limit=20,stars=new Set()
try{
 const saved=JSON.parse(get('stars4')||'[]')
 if(Array.isArray(saved))stars=new Set(saved.filter(x=>typeof x==='string'))
}catch{save('stars4','[]')}
function el(tag,text,cl=''){let n=document.createElement(tag);n.textContent=text;n.className=cl;return n}
function link(text,url){let a=el('a',text);if(/^https:\/\//.test(url))a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/,/g,'.').replace(/krusovice/g,'крушовице').replace(/kozel/g,'козел').replace(/spaten/g,'шпатен').replace(/baltika/g,'балтика').replace(/\s+/g,' ').trim()
const money=n=>n.toFixed(2).replace('.00','').replace('.',',')+' ₽'
function distance(a,b){
 const r=Math.PI/180,[x,y]=point
 return 12742*Math.asin(Math.sqrt(Math.sin((a-x)*r/2)**2+Math.cos(x*r)*Math.cos(a*r)*Math.sin((b-y)*r/2)**2))
}
function mode(local){
 near=local
 $('gps').hidden=!near
 $('local').classList.toggle('on',near);$('city').classList.toggle('on',!near)
 $('chain').length=1
 for(let s of sources)if(s.items.length&&s.id.startsWith('local-')===near)$('chain').add(new Option(s.shop,s.shop))
 $('sort').options[2].disabled=near;$('sort').options[3].disabled=!near||!point
 $('sort').value=near&&point?'dist':'price'
 $('q').placeholder=near?'Марка или улица':'Марка, стиль или объём'
 render()
}
function render(more=false){
 if(!more)limit=20
 let groups=new Map(), words=norm($('q').value).split(' '),radius=Number($('radius').value),sort=$('sort').value
 for(let s of sources){
  if(s.id.startsWith('local-')!==near||$('chain').value&&s.shop!==$('chain').value)continue
  for(let x of s.items){
   if(only&&!stars.has(x.url))continue
   let vol=norm(x.name).match(/(\d+(?:\.\d+)?)\s*(м?л)(?![а-я])/)
   let liters=vol?Number(vol[1])/(vol[2]=='мл'?1000:1):0
   let prices=x.shops?.map(a=>a[2]).sort((a,b)=>a-b)
   for(let [lat,lon,price,addr] of x.shops||[[null,null,x.price,x.addr||'']]){
    let dist=point&&near?distance(lat,lon):null
    if(radius&&dist!=null&&dist>radius)continue
    let text=norm(x.name+' '+s.shop+' '+addr)
    if(!words.every(w=>text.includes(w)))continue
    let key=near?x.url+lat+','+lon+addr:x.url
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push({s,x,price,addr,lat,lon,dist,liter:liters?price/liters:Infinity,odd:prices&&price<.5*prices[Math.floor(prices.length/2)]})
   }
  }
 }
 let rows=Array.from(groups.values())
 for(let row of rows){row.sort((a,b)=>a.price-b.price);row[0].diff=row.at(-1).price-row[0].price}
 rows.sort(([a],[b])=>sort==='diff'?b.diff-a.diff:sort==='price'?Number(!!a.odd)-Number(!!b.odd)||a.price-b.price:a[sort]-b[sort])
 $('msg').textContent=rows.length?(near?'Предложений по адресам · ':'Позиций · ')+rows.length:'Совпадений нет. Измените запрос или фильтры.'
 $('hint').textContent=near?'Выборка по трём сетям. Расстояние по прямой. Наличие не проверено.':'Цены по Москве. Разница между сетями не означает скидку. Сверьте упаковку и условия в магазине.'
 main.replaceChildren()
 for(let row of rows.slice(0,limit)){
  let {x,diff}=row[0],card=el('article',''),head=el('div','','line'),star=el('button',stars.has(x.url)?'♥':'♡','right')
  star.setAttribute('aria-label','Избранное '+x.name)
  star.onclick=()=>{stars.has(x.url)?stars.delete(x.url):stars.add(x.url);save('stars4',JSON.stringify([...stars]));render(true)}
  head.append(el('b',x.name),star);card.append(head)
  if(diff)card.append(el('span',row.length+' сетей · разница '+money(diff),'sub accent'))
  let rest=el('details','');rest.append(el('summary','Ещё '+(row.length-3)))
  row.forEach(({s,price,liter,addr,lat,lon,dist,odd},i)=>{
   let block=el('div','','offer'),line=el('div','','line')
   line.append(link(s.shop+' ↗',s.id.startsWith('city-')?s.url:x.url),el('strong',money(price),'right'))
   block.append(line)
   if(addr)block.append(link(addr+(dist==null?'':' · '+dist.toFixed(1)+' км'),'https://yandex.ru/maps/?'+(lat?'pt='+lon+','+lat+'&z=17':'text='+encodeURIComponent(addr))))
   let date=s.date.split('-').reverse().join('.')
   block.append(el('div',(odd?'⚠ Аномально низкая цена · ':'')+(isFinite(liter)?Math.round(liter)+' ₽/л · ':'')+(s.id==='am-am'?'Сбор ':'')+date+(s.status!=='ok'||Date.now()-Date.parse(s.date)>3*86400000?' · архив':''),'sub'))
   ;(i<3?card:rest).append(block)
  })
  if(row.length>3)card.append(rest)
  main.append(card)
 }
 $('more').hidden=limit>=rows.length
}
let version=0, busy=false
function showData(data){
 if(!data||!Array.isArray(data.sources)||!data.sources.every(s=>s&&typeof s.id==='string'&&typeof s.shop==='string'&&Array.isArray(s.items)&&s.items.every(x=>typeof x.name==='string'&&typeof x.url==='string'&&(Number.isFinite(x.price)||Array.isArray(x.shops)))))throw Error('Формат данных')
 if(!data.sources.some(s=>s.items.length))throw Error('Пустой каталог')
 const stamp=Date.parse(data.updated)
 if(!Number.isFinite(stamp)||stamp<version)return false
 sources=data.sources
 version=stamp
 $('log').replaceChildren(el('p','Сбор '+new Date(version).toLocaleString('ru-RU')+'. Shopoclick — по сетям, Алкоголикам.ру — адреса, Ароматный мир — официальный сайт.'))
 for(let s of sources){let p=el('p','');p.append(link(s.shop+' · '+s.items.length+' поз. · '+(s.date||'')+' ↗',s.url),s.status==='ok'?'':' '+s.status);$('log').append(p)}
 const chain=$('chain').value,sort=$('sort').value
 mode(near)
 if([...$('chain').options].some(o=>o.value===chain))$('chain').value=chain
 $('sort').value=sort;render()
 return true
}
function info(s){
 $('info').textContent='Каталог от '+new Date(version).toLocaleDateString('ru-RU')+' · '+s
}
async function load(){
 if(!version){
  showData(JSON.parse($('snapshot').textContent))
  info('Поиск доступен')
 }
 if(busy)return
 if(!/^https?:$/.test(location.protocol)){info('Локальная копия');return}
 busy=true
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000)
 try{
  const r=await fetch('./data/live.json',{cache:'no-store',signal:controller.signal})
  if(!r.ok)throw Error(r.status)
  const data=await r.json()
  if(!Number.isFinite(Date.parse(data.updated))||!Array.isArray(data.sources)||!data.sources.length)throw Error('Нет каталога')
  if(Date.parse(data.updated)>version)showData(data)
  info('Последняя доступная версия')
 }catch{info('Нет обновления. Поиск работает по сохранённым ценам')}
 finally{clearTimeout(timer);busy=false}
}
$('city').onclick=()=>mode(false);$('local').onclick=()=>mode(true)
$('fav').onclick=()=>{only=!only;$('fav').classList.toggle('on',only);render()}
document.querySelector('form').onsubmit=e=>{e.preventDefault();$('q').blur();render()}
for(let k of ['chain','radius','sort','q'])$(k).oninput=()=>render()
$('more').onclick=()=>{limit+=30;render(true)}
$('radius').disabled=true
$('loc').onclick=()=>{
 $('note').textContent='Определяем местоположение…'
 const fail=()=>{$('note').textContent='Геопозиция недоступна. Введите улицу в поиске или разрешите геолокацию.'}
 if(!navigator.geolocation)return fail()
 navigator.geolocation.getCurrentPosition(({coords:c})=>{
 point=[c.latitude,c.longitude];$('radius').disabled=false;$('radius').value='3'
 $('sort').options[3].disabled=false;$('sort').value=near?'dist':'price'
 $('note').textContent='Радиус 3 км можно изменить. Погрешность GPS около '+Math.round(c.accuracy)+' м. Координаты остаются на устройстве.'
 render()
 },fail,{timeout:12000,maximumAge:60000})
}
$('refresh').onclick=load
$('age').oncancel=e=>e.preventDefault()
$('yes').onclick=()=>{save('adult4','1');$('age').close();load()}
$('no').onclick=()=>{$('age').textContent='Доступ только с 18 лет'}
if(get('adult4')==='1')load();else $('age').showModal()
if(location.protocol==='https:'||location.hostname==='127.0.0.1')if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn)
