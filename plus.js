const defaults={guard:true,pct:70,floor:45,theme:'Тёмная',color:'Янтарь',density:'Компактный',view:'Список',primary:'Штука',font:100,start:0,nav:'Яндекс',photos:true,animate:true,vibrate:false,scroll:true,remember:true,gps:false,eco:false,show:['Цена','Объём','₽/л','Сеть','Дата','Крепость','Расстояние','Скидка','Страна'],blocks:['Скидки','Рядом','За литр','Недавние','Рекомендации','Новинки','Избранное дешевле']}
const P={...defaults,...read('ui24',{})},book=read('book24',{}),presets=read('presets24',[]),places=read('places24',[]),recent=read('recent24',[]),queries=read('queries24',[]),codes=read('codes24',{}),positions={},basket=new Set(),byURL=new Map(),family=new Map()
const blank=()=>({tri:{},banned:[],unknown:'Точные',second:'',third:''})
let F={...blank(),...P.remember?read('f24',{}):{}},list='Любимое',special='',modalStop=null,toastId,focusCode=''
const classes=['Любимое','Хочу попробовать','Пробовал','Не понравилось','Скрытые']
const now=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})
const flags={'Германия':'🇩🇪','Россия':'🇷🇺','Италия':'🇮🇹','Чехия':'🇨🇿','Ирландия':'🇮🇪','Австрия':'🇦🇹','Китай':'🇨🇳','Бельгия':'🇧🇪','Мексика':'🇲🇽'}
const sorters={smart:'Выгоднее',price:'Цена ↑',high:'Цена ↓',liter:'₽/л ↑',literHigh:'₽/л ↓',half:'₽/0,5 ↑',halfHigh:'₽/0,5 ↓',sale:'Скидка',benefit:'Экономия ₽',diff:'Снижение от средней',dist:'Ближе',fresh:'Свежее',trust:'Точность',strong:'Крепче',light:'Легче',alpha:'По алфавиту',count:'Больше сетей',taste:'По вкусу'}
function sel(values,val,cb){
 let a=node('select');for(let [k,v] of Object.entries(values))a.add(new Option(v,k));a.value=val;a.onchange=()=>cb(a.value);return a
}
const choices=a=>Object.fromEntries(a.map(x=>[x,x]))
function setting(parent,title,control){let r=node('label',title,'row');r.append(control);parent.append(r)}
function toggle(p,label,obj,key,fn=()=>{}){let c=node('input');c.type='checkbox';c.checked=!!obj[key];c.onchange=()=>{obj[key]=c.checked;fn()};setting(p,label,c)}
function group(p,name,open=false){let d=node('details');d.open=open;d.append(node('summary',name));p.append(d);return d}
function notify(text,undo){clearTimeout(toastId);let t=$('toast');t.hidden=false;t.textContent=text;if(undo)t.append(btn('Отменить',()=>{undo();t.hidden=true}));toastId=setTimeout(()=>t.hidden=true,4800)}
function modal(title){stopScan();$('heading').textContent=title;const c=$('content');c.replaceChildren();if(!$('sheet').open)$('sheet').showModal();$('sheet').scrollTop=0;return c}
function stopScan(){modalStop?.();modalStop=null}
$('sheet').onclose=stopScan;$('close').onclick=()=>$('sheet').close()
const names={shop:'Сеть',tags:'Стиль и цвет',country:'Страна производства',pack:'Тара',brand:'Марка по каталогу или названию',maker:'Производитель',origin:'Страна бренда',sourceType:'Происхождение',ibu:'Горечь IBU',gravity:'Плотность',types:'Характеристики',vol:'Объём, мл'}
const types={'Фильтрованное':/(^| )фильтро/,'Нефильтрованное':/нефильт/,'Пастеризованное':/(^| )пастериз/,'Непастеризованное':/непастер/,'Пивной напиток':/напиток пив|пивнои напиток/,'Фруктовое':/фрукт|вишн|малина|персик|манго/,'Красное':/красное|red ale/,'Белое':/белое|white ale/}
const facets={}
for(let k in names)facets[k]=new Map()
const ageOf=s=>Math.round((Date.parse(now())-Date.parse(s.date))/86400000)
let clock=new Date().toLocaleTimeString('ru',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
for(let [i,h] of Object.entries(D.hours)){
 let t=stores[i],m=h.match(/^(\d\d:\d\d)[–—-](\d\d:\d\d)$/)
 t.hours=h;if(m&&m[1]!==m[2])t.closed=m[1]<m[2]?clock<m[1]||clock>=m[2]:clock<m[1]&&clock>=m[2]
}
for(let s of D.sources)s.age=ageOf(s)
for(let it of items){
 let {x,k,text}=it,u=x.url
 byURL.set(u,it);if(!family.has(u))family.set(u,[]);family.get(u).push(it)
 it.shop=k;it.types=Object.keys(types).filter(j=>types[j].test(text))
 it.brand=x.name.replace(/^(пиво|напиток пивной|пивной напиток)\s+/i,'').replace(/^(светлое|темное|тёмное|нефильтрованное|фильтрованное)\s+/i,'').split(/\s+(?:светлое|т[её]мное|пшеничное|фильтр|пастер|безалк|[0-9]+[.,]|·)/i)[0].split(' ').slice(0,2).join(' ')
 const manual=book[u]?.traits||{}
 it.brand=x.brand||manual.brand||it.brand;it.maker=x.maker||manual.maker||'';it.origin=manual.origin||'';it.sourceType=manual.sourceType||''
 it.ibu=x.ibu||manual.ibu||'';it.gravity=x.gravity||manual.gravity||''
 if(x.filtration&&!it.types.includes(x.filtration))it.types.push(x.filtration)
 it.text=norm([it.text,it.pack,it.vol?it.vol/1000:'',it.maker,it.origin,it.brand,it.sourceType,...it.types].join(' '))
 it.pic=x.img||D.extras[u]?.pic
 it.history=x.past||D.extras[u]?.past||x.history||{}
 const h=Object.values(it.history).filter(n=>n>0)
 it.avg=h.length?h.reduce((a,b)=>a+b)/h.length:null
 it.low=h.length?Math.min(...h):null
 for(let key in names)for(let v of [it[key]].flat().filter(Boolean)){let a=facets[key];if(!a.has(v))a.set(v,new Set());a.get(v).add(u)}
}
for(let k of networks)if(!facets.shop.has(k))facets.shop.set(k,new Set())
$('sort').replaceChildren();for(let [k,v] of Object.entries(sorters))$('sort').add(new Option(v,k))
$('sort').value=F.order||'smart';$('sort').onchange=()=>{topTen=false;render()}
const ranges=[['min','max','За штуку, ₽'],['lmin','lmax','За литр, ₽'],['hmin','hmax','За 0,5 л, ₽'],['strength','upper','Крепость, %'],['discount','discountMax','Скидка, %'],['relative','relativeMax','Ниже средней, %'],['vmin','vmax','Объём, мл']]
const bools={exact:'Только цены филиалов',sale:'Только скидки',record:'Минимум по истории',closed:'Скрыть закрытые по графику',known:'Объём известен',card:'Скрыть цены по карте',bulk:'Скрыть акции от нескольких штук'}
function filters(){
 let p=$('prices');p.replaceChildren()
 for(let [a,b,l] of ranges){
  let row=node('div','','grid');for(let [k,t] of [[a,'От'],[b,'До']]){
   let f=node('input');f.id=k;f.placeholder=t;f.type='number';f.step='any';f.inputMode='decimal';f.value=F[k]??'';f.setAttribute('aria-label',l+' '+t)
   f.oninput=()=>{if(f.value==='')delete F[k];else F[k]=+f.value}
   row.append(f)
  }
  p.append(node('b',l),row)
 if(['min','lmin','hmin','strength','discount'].includes(a)){
  let slider=node('div','','grid')
  for(let k of [a,b]){
   const range=node('input'),f=row.children[k===a?0:1]
   range.type='range';range.min=0;range.max=({min:1200,lmin:2400,hmin:1200,strength:20,discount:100})[a]
   range.step=a==='strength'?0.1:1;range.value=F[k]??(k===a?0:range.max);range.setAttribute('aria-label',l+(k===a?' минимум':' максимум'))
   range.oninput=()=>{f.value=range.value;F[k]=+range.value};f.addEventListener('input',()=>range.value=f.value||0)
   slider.append(range)
  }
  p.append(slider)
 }
 }
 let sw=$('switches');sw.replaceChildren()
 for(let k in bools)toggle(sw,bools[k],F,k)
 setting(sw,'Давность цены',sel({0:'Любая',1:'Сегодня',3:'До 3 дней',7:'Неделя',30:'Месяц'},F.age||0,v=>F.age=+v))
 setting(sw,'Свойства',sel(choices(['Точные','Включая неизвестные','По названию']),F.unknown,v=>F.unknown=v))
 const g=$('groups');g.replaceChildren()
 for(let key in names){
  let values=facets[key],d=group(g,names[key],key==='shop'),box=node('div','','tokens')
  if(!values.size)d.append(node('small','Не указано в источниках. Можно добавить в карточке и перезагрузить страницу.'))
  let a=F.tri[key]??={}
  function fill(q=''){
   box.replaceChildren()
   for(let [v,set] of [...values].sort((a,b)=>b[1].size-a[1].size)){
    if(!norm(v).includes(q))continue
    let b=btn('',()=>{a[v]=a[v]===1?-1:a[v]===-1?0:1;update()})
    function update(){b.className=a[v]===1?'selected':a[v]===-1?'negative':'';b.textContent=(a[v]===1?'✓ ':a[v]===-1?'− ':'')+v+' · '+set.size}
    update();box.append(b)
   }
  }
  if(values.size>35){let f=node('input');f.placeholder='Найти';f.oninput=()=>fill(norm(f.value));d.append(f)}
  d.append(box);fill()
 }
 for(let k of ['second','third'])setting(g,k==='second'?'Затем':'И после',sel({'':'Не выбрано',...sorters},F[k],v=>F[k]=v))
 if(F.banned.length)g.append(btn('Вернуть скрытые магазины · '+F.banned.length,()=>{F.banned=[];filters()}))
 g.append(node('p','Количество позиций указано по всему каталогу. Условия карт и акций доступны частично.','muted'))
 if(!$('panel').open)$('panel').showModal()
}
if(!read('f24',null)&&P.remember){
 const old=read('filters10',{})
 for(let k of ['min','max','strength','upper'])if(old[k])F[k]=+old[k]
 for(let k of ['sale','exact'])if(old[k])F[k]=true
 for(let [k,v] of Object.entries({style:'tags',country:'country',pack:'pack',vol:'vol'}))if(old[k])F.tri[v]={[old[k]]:1}
 if(Array.isArray(old.nets))F.tri.shop=Object.fromEntries(old.nets.map(n=>[n,1]))
 F.order=old.sort
}
let rules=[],capL=Infinity,qRange=[],taste={},poolCount=0
function prepare(){
 let sort=get('sort'),radius=+get('radius'),nets=[],terms=[],exclude=[],cnt=0
 $('active').replaceChildren();rules=[]
 function chip(s,fn){cnt++;$('active').append(btn(s+' ×',()=>{fn();render()}))}
 for(let [k,a] of Object.entries(F.tri)){
  if(!names[k])continue
  let inc=[],exc=[]
  for(let [v,b] of Object.entries(a))if(b){(b>0?inc:exc).push(v);chip((b<0?'− ':'')+v,()=>delete a[v])}
  if(k==='shop')nets=inc
  if(inc.length||exc.length)rules.push({k,inc,exc})
 }
 for(let [a,b,n] of ranges)if(F[a]!=null||F[b]!=null)chip(n+' '+(F[a]??'…')+'–'+(F[b]??'…'),()=>{delete F[a];delete F[b]})
 for(let k of Object.keys(bools))if(F[k])chip(bools[k],()=>delete F[k])
 if(F.age)chip('Дней ≤ '+F.age,()=>F.age=0)
 if(special)chip(special,()=>special='')
 if(cnt)$('active').prepend(btn('Сбросить',()=>{clear();render()}))
 $('filter').textContent='Фильтры'+(cnt?' · '+cnt:'')
 F.order=sort;if(P.remember)save('f24',F)
 let q=norm(get('q')).replace(/пшеничка/g,'пшеничное').replace(/немецк[а-я]*/g,'германи').replace(/чешск[а-я]*/g,'чехия').replace(/бельгииск[а-я]*/g,'бельги').replace(/не\s+([а-яa-z]+)/g,'-$1')
 let ceiling=F.max??Infinity;capL=Infinity;qRange=[]
 q=q.replace(/до\s*(\d+(?:\.\d+)?)\s*(?:рублеи|руб|₽)?\s*(за\s*л(?:итр)?|\/л)?/g,(_,n,u)=>{if(u)capL=+n;else ceiling=Math.min(ceiling,+n);return ' '})
 .replace(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*%/g,(_,a,b)=>{qRange=[+a,+b];return ' '})
 .replace(/(\d+(?:\.\d+)?)\s*(км|м)(?![а-я])/g,(_,n,u)=>{radius=+n*(u==='м'?.001:1);if(!point)$('place').textContent='Для радиуса выберите точку или нажмите «Рядом»';return ' '})
 const lat='qwertyuiop[]asdfghjkl;\'zxcvbnm,.',ru='йцукенгшщзхъфывапролджэячсмитьбю'
 for(let w of q.split(/\s+/).filter(Boolean)){
  if(w[0]==='-'){exclude.push(w.slice(1));continue}
  if(/^[a-z]{4,}$/.test(w)&&!items.some(i=>i.text.includes(w)))w=norm([...w].map(l=>ru[lat.indexOf(l)]||l).join(''))
  terms.push(w)
 }
 taste={}
 for(const [u,v] of Object.entries(book))for(let tag of byURL.get(u)?.tags||[])taste[tag]=(taste[tag]||0)+(v.rating?+v.rating-3:0)
 return {nets,terms,exclude,ceiling,radius,sort}
}
function accept(it,nets,exclude){
 let u=it.x.url,r=book[u]||{},a=r.status
 if(a==='Скрытые'&&!(tab===3&&list===a))return false
 if(tab===3&&(list==='Любимое'?!fav.has(u):a!==list))return false
 if(exclude.some(w=>it.text.includes(w))||F.age&&it.s.age>=F.age)return false
 if(special==='Недавние'&&!recent.includes(u)||special==='Избранное дешевле'&&!fav.has(u)||special==='Рекомендации'&&!(it.tags.some(t=>taste[t]>0)&&!r.rating)||special==='Новинки'&&!it.x.new)return false
 for(let {k,inc,exc} of rules){
  const vals=[it[k]].flat().filter(Boolean).map(String)
  if(exc.some(v=>vals.includes(v)))return false
  if(inc.length&&!inc.some(v=>vals.includes(v)||F.unknown==='По названию'&&k!=='shop'&&it.text.includes(norm(v)))&&(vals.length||F.unknown!=='Включая неизвестные'))return false
 }
 if((F.strength!=null||F.upper!=null||qRange.length)&&!(it.abv>=(qRange[0]??F.strength??0)&&it.abv<=(qRange[1]??F.upper??100))&&!(F.unknown==='Включая неизвестные'&&isNaN(it.abv)))return false
 if(F.known&&!it.vol||F.vmin!=null&&it.vol<F.vmin||F.vmax!=null&&(!it.vol||it.vol>F.vmax))return false
 return !(F.card&&/по карте/.test(it.text)||F.bulk&&/от \d+ шт/.test(it.text))
}
function acceptPrice(o){
 let {unit,p,it,discount}=o
 if(F.record&&(!it.low||p>it.low)||F.discount!=null&&discount<F.discount||F.discountMax!=null&&discount>F.discountMax)return false
 if((F.lmin!=null||F.lmax!=null||F.hmin!=null||F.hmax!=null||capL!==Infinity)&&(!isFinite(unit)||unit<F.lmin||unit>Math.min(capL,F.lmax??Infinity)||unit/2<F.hmin||unit/2>F.hmax))return false
 if(F.relative!=null||F.relativeMax!=null){
 let n=100*(1-p/it.avg);if(!it.avg||n<F.relative||n>F.relativeMax)return false}
 return true
}
function rank(a,b,s){
 for(let k of [s,F.second,F.third]){
 if(!k)continue
 let val=o=>{let i=o.it;switch(k){
 case 'price':return o.p;case 'high':return -o.p
 case 'liter':case 'half':return o.unit
 case 'literHigh':case 'halfHigh':return isFinite(o.unit)?-o.unit:Infinity
 case 'sale':return -o.discount
 case 'benefit':return -Math.max(0,i.ref-o.p)
 case 'diff':return i.avg?o.p/i.avg:Infinity
 case 'dist':return o.t?.d??Infinity
 case 'fresh':return i.s.age
 case 'trust':return o.odd?2:o.exact?0:1
 case 'light':return isFinite(i.abv)?i.abv:Infinity
 case 'strong':return isFinite(i.abv)?-i.abv:Infinity
 case 'count':return -(o.n||0)
 case 'taste':return -i.tags.reduce((a,t)=>a+(taste[t]||0),0)
 default:return -o.score}}
 let delta=k==='alpha'?a.it.x.name.localeCompare(b.it.x.name,'ru'):val(a)-val(b)
 if(delta)return delta
 }
 return a.p-b.p
}
function finishResults(sort){
 if(sort==='count'){for(let g of results)g[0].n=new Set(g.map(o=>o.it.k)).size;results.sort((a,b)=>rank(a[0],b[0],sort))}
 if(special==='Недавние')results.sort((a,b)=>recent.indexOf(a[0].it.x.url)-recent.indexOf(b[0].it.x.url))
}
const has=k=>P.show.includes(k),uid=o=>o.it.x.url,unitText=(u,div=1)=>Number.isFinite(u)?rub(u/div):'—'
function photo(it){
 let p=node('div','','pic'),dark=it.tags.includes('Тёмное')
 p.innerHTML='<svg width="50" height="70" viewBox="0 0 50 70"><path fill="'+(dark?'#604438':'#cb8136')+'" d="M20 6h10v18q9 9 9 16v22q0 4-4 4H15q-4 0-4-4V40q0-7 9-16z"/><path fill="#ffdd91" d="M19 4h12v5H19zM11 37h28v19H11z"/><circle cx="25" cy="46" r="7" fill="#244b39"/></svg>'
 if(it.pic&&!P.eco&&P.photos&&it.pic.startsWith('https://')){
 let i=new Image();i.alt='';i.loading='lazy';i.referrerPolicy='no-referrer';i.onload=()=>p.classList.add('loaded');i.onerror=()=>i.remove();i.src=it.pic;p.append(i)}
 return p
}
function mark(u){
 fav.has(u)?fav.delete(u):fav.add(u);save('stars4',[...fav])
 if(tab===3)render();else paint()
}
function status(u,next){
 let data=book[u]??={},prev=data.status
 data.status=next;save('book24',book);$('sheet').close();render()
 notify(next||'Убрано из списка',()=>{data.status=prev;save('book24',book);render()})
}
function compareAdd(u){
 if(basket.has(u))basket.delete(u);else if(basket.size<6)basket.add(u);else return notify('До шести товаров')
 $('vs').hidden=!basket.size;$('vs').textContent='Сравнить · '+basket.size;paint()
}
function stat(o){
 let {it,p,exact,odd}=o
 return odd?'⚠ Проверить':it.s.age>2||it.s.status!=='ok'?'Архив':exact?'Филиал':'Цена сети'
}
function paint(){
 main.replaceChildren();main.dataset.mode=P.view;$('more').hidden=limit>=results.length
 $('collection').hidden=tab!==3;$('collection').replaceChildren()
 if(tab===3)for(let l of classes)$('collection').append(btn(l,()=>{list=l;render()},l===list?'selected':''))
 if(!results.length){
 main.append(node('p',tab===3?'Список пуст или товары скрыты фильтрами.':'Нет подходящих цен. Попробуйте другую марку или увеличьте радиус.'))
 main.append(btn('Очистить фильтры',()=>{clear();$('radius').value=0;go(1)}))
 if(tab!==3&&!F.exact&&!F.sale)for(let {t} of pins.slice(0,6)){let a=node('article');a.append(node('strong',t.k+' · без цены'),branch(t));main.append(a)}
 return
 }
 if(P.view==='Таблица'){
 const box=node('div','','scroll'),t=node('table');box.append(t);main.append(box)
 let h=t.insertRow();for(let n of ['Товар','₽','₽/л','₽/0,5','Сеть','Км','Дата','♡'])h.append(node('th',n))
 for(let g of results.slice(0,limit)){
 let o=g[0],i=o.it,u=uid(o),r=t.insertRow()
 r.insertCell().append(btn(i.x.name,()=>detail(g)))
 for(let n of [o.p,unitText(o.unit),unitText(o.unit,2),i.k,o.t?.d?.toFixed(2)??'—',i.s.date])r.insertCell().textContent=n
 r.insertCell().append(btn(fav.has(u)?'♥':'♡',()=>mark(u)))
 }return
 }
 for(let g of results.slice(0,limit)){
 let o=g[0],{it,p,t,discount,unit}=o,{k,x,s,vol,abv,country}=it,u=x.url
 let c=node('article','','card'),head=node('div','','head'),body=node('div','','body'),row=node('div','','row'),tag=node('div','','meta')
 if(P.photos&&P.density!=='Микро')head.append(photo(it))
 let caption=has('Объём')?x.name:x.name.replace(/\d+(?:[.,]\d+)?\s*м?л(?![а-я])/gi,'');if(!has('Крепость'))caption=caption.replace(/\d+(?:[.,]\d+)?\s*%/g,'');let name=btn(caption,()=>detail(g),'name')
 body.append(name)
 const props=[has('Страна')&&flags[country],has('Крепость')&&isFinite(abv)&&!x.name.includes('%')&&abv+'%',has('Объём')&&vol&&vol+' мл',has('Стиль')&&it.tags.slice(0,2).join(' · '),book[u]?.rating&&'★ '+book[u].rating].filter(Boolean)
 if(props.length)body.append(node('small',props.join('  ·  ')))
 head.append(body,btn(fav.has(u)?'♥':'♡',()=>mark(u),'heart'));c.append(head)
 const primary=P.primary==='Штука'?rub(p):P.primary==='Литр'?unitText(unit)+'/л':unitText(unit,2)+'/0,5'
 row.append(btn(primary,()=>detail(g,true),'cost'))
 if(discount&&has('Скидка'))row.append(node('span','−'+discount+'%','badge'))
 row.append(node('small',stat(o),o.odd?'warn':o.exact?'branch':'city'))
 c.append(row)
 if(has('Сеть')){
 if(!P.eco&&P.photos&&P.density!=='Микро'){
 const ico=new Image();ico.src=site(k)+'favicon.ico';ico.width=16;ico.height=16;ico.alt='';ico.loading='lazy';ico.referrerPolicy='no-referrer';ico.onerror=()=>ico.remove();tag.append(ico)}
 tag.append(link(k,site(k)))}
 tag.append([P.primary!=='Штука'&&has('Цена')&&rub(p),has('₽/л')&&P.primary!=='Литр'&&isFinite(unit)&&Math.round(unit)+' ₽/л',has('₽/0,5')&&P.primary!=='Пол-литра'&&isFinite(unit)&&unitText(unit,2)+'/0,5',has('Расстояние')&&t?.d!=null&&t.d.toFixed(1)+' км',has('Дата')&&s.date.slice(5).split('-').reverse().join('.')].filter(Boolean).join(' · '))
 c.append(tag)
 if(t&&has('Адрес'))c.append(link(t.addr||'На карте',dest(t),'addr'))
 if(has('График')&&Object.keys(it.history).length>1)c.append(chart(it.history,true))
 let actions=node('div','','cardactions')
 actions.append(btn(g.length>1?'Все цены · '+g.length:'Подробнее',()=>detail(g,true)),btn(basket.has(u)?'✓ В сравнении':'Сравнить',()=>compareAdd(u)))
 if(t)actions.append(link('Путь',route(t),'btn'))
 c.append(actions)
 if(P.density==='Подробный')c.append(offer(o))
 let touch,hold,pressed=false
 c.ontouchstart=e=>{touch=e.touches[0];pressed=false;hold=setTimeout(()=>{pressed=true;detail(g)},620)}
 c.ontouchmove=e=>{if(touch&&Math.hypot(e.touches[0].clientX-touch.clientX,e.touches[0].clientY-touch.clientY)>10)clearTimeout(hold)}
 c.ontouchcancel=()=>{clearTimeout(hold);touch=null}
 c.ontouchend=e=>{clearTimeout(hold);if(!touch||pressed)return;let a=e.changedTouches[0],dx=a.clientX-touch.clientX
 if(Math.abs(dx)>88&&Math.abs(a.clientY-touch.clientY)<35){if(e.cancelable)e.preventDefault();if(dx>0){if(!fav.has(u))mark(u);notify('В избранном')}else status(u,'Скрытые')}}
 main.append(c)
 }
}
function chart(h,mini=false){
 let v=Object.values(h),lo=Math.min(...v),high=Math.max(...v),box=node('div','','chart')
 let pts=v.map((n,i)=>[6+i*288/Math.max(v.length-1,1),60-51*(n-lo)/(high-lo||1)])
 box.innerHTML='<svg viewBox="0 0 300 68" width="100%"><polyline stroke="currentColor" fill="none" stroke-width="2" points="'+pts.join(' ')+'"/>'+pts.map(([a,b])=>'<circle cx="'+a+'" cy="'+b+'" r="2.5" fill="currentColor"/>').join('')+'</svg>'
 if(!mini)box.append(node('small',Object.keys(h)[0]+' — '+Object.keys(h).at(-1)))
 return box
}
function historyView(box,it){
 let holder=node('div'),buttons=node('div','','tokens')
 box.append(node('h3','История цен'),buttons,holder)
 function redraw(n){
 let h=Object.fromEntries(Object.entries(it.history).filter(([d])=>Date.parse(now())-Date.parse(d)<=86400000*n).sort()),v=Object.values(h).sort((a,b)=>a-b)
 holder.replaceChildren()
 if(!v.length){holder.append(node('p','Нет наблюдений за этот период.'));return}
 holder.append(node('small',it.x.past?'Минимумы сети по Москве':D.extras[it.x.url]?.past?'Недельные минимумы Москвы':'Цена сети по дням'),chart(h),node('p','Мин. '+rub(v[0])+' · медиана '+rub((v[Math.floor(v.length/2)]+v[Math.ceil(v.length/2)-1])/2)+' · средняя '+rub(v.reduce((s,n)=>s+n,0)/v.length)+' · макс. '+rub(v.at(-1))))
 let d=group(holder,'Все наблюдения · '+v.length)
 for(let [a,p] of Object.entries(h))d.append(node('div',a+'　'+rub(p)))
 }
 for(let n of [7,30,90,365])buttons.append(btn(n+' дн.',()=>redraw(n)))
 redraw(90)
}
function detail(g,prices=false){
 if(!g.length){modal('Цена скрыта').append(node('p','Все предложения ниже выбранного порога.'),btn(guardTitle(),guardUI));return}
 const o=g[0],u=uid(o),it=o.it,{x}=it,r=book[u]??={}
 let c=modal('Карточка'),a=node('div','','tokens')
 recent.splice(0,recent.length,...[u,...recent.filter(k=>k!==u)].slice(0,24));save('recent24',recent)
 if(P.photos)c.append(photo(it))
 c.append(node('h2',x.name),link('Открыть источник',u),node('p',[it.country,it.pack,it.tags.join(', '),isFinite(it.abv)&&it.abv+'%',it.vol&&it.vol+' мл'].filter(Boolean).join(' · ')))
 a.append(btn(fav.has(u)?'♥ Убрать':'♡ В избранное',()=>{mark(u);detail(g)}),btn(basket.has(u)?'Убрать из сравнения':'Сравнить',()=>{compareAdd(u);detail(g)}),btn('Поделиться',()=>share({item:u})))
 c.append(a)
 const traits=[it.maker&&'Производитель · '+it.maker,x.taste&&'Вкус · '+x.taste,it.sourceType,it.origin&&'Страна бренда · '+it.origin,it.ibu&&'IBU · '+it.ibu,it.gravity&&'Плотность · '+it.gravity,...it.types].filter(Boolean)
 if(traits.length)c.append(node('p',traits.join(' / '),'muted'))
 const section=node('div');c.append(section)
 const all=allOffers(u)
 const meta=it.group
 if(P.guard)section.append(node('small',(meta.ref?'Медиана '+rub(meta.ref/100)+' · ':'')+'Порог '+rub(meta.low/100)+' · скрыто '+meta.hidden))
 let n=0
 function chunk(){
 const end=Math.min(n+8,all.length)
 for(;n<end;n++){
 let z=all[n],b=offer(z)
 if(z.t){if(z.t.hours)b.append(node('small','График · '+z.t.hours));b.append(btn(F.banned.includes(z.t.key)?'Вернуть магазин':'Скрыть магазин',()=>{F.banned=F.banned.includes(z.t.key)?F.banned.filter(i=>i!==z.t.key):[...F.banned,z.t.key];render();detail(g,true)},'subtle'))}
 section.append(b)
 }
 if(n<all.length){let b=btn('Показать ещё',()=>{b.remove();chunk()});section.append(b)}
 }
 section.append(node('h3','Все цены · '+all.length),node('small','По Москве с учётом порога цен. Остатки не подтверждены.'));chunk()
 const col=group(c,'Моя оценка и заметки',!prices)
 setting(col,'Список',sel(choices(['Без списка',...classes.slice(1)]),r.status||'Без списка',v=>status(u,v==='Без списка'?'':v)))
 setting(col,'Оценка',sel({0:'Нет',1:'★',2:'★★',3:'★★★',4:'★★★★',5:'★★★★★'},r.rating||0,v=>{r.rating=+v;save('book24',book);paint()}))
 let area=node('textarea');area.placeholder='Мои заметки';area.value=r.note||'';area.oninput=()=>{r.note=area.value;save('book24',book)}
 col.append(area,btn('Привязать штрихкод',()=>bind(u)))
 const attr=group(col,'Дополнить сведения вручную')
 for(let [key,l] of [['origin','Страна бренда'],['maker','Производитель'],['brand','Марка'],['ibu','IBU'],['gravity','Плотность'],['sourceType','Происхождение']]){
 const input=key==='sourceType'?sel(choices(['','Импортное','Лицензионное','Отечественное']),r.traits?.[key]||'',()=>{}):node('input')
 input.value=r.traits?.[key]||'';input.placeholder=l;input.onchange=()=>{r.traits??={};r.traits[key]=input.value.slice(0,80);save('book24',book)}
 setting(attr,l,input)
 }
 attr.append(btn('Обновить фильтры',()=>location.reload()))
 if(!prices)c.insertBefore(col,section)
 historyView(c,it)
 const sim=allGroups.filter(a=>uid(a[0])!==u&&a[0].it.tags.some(v=>it.tags.includes(v))).sort((a,b)=>Math.abs(a[0].p-o.p)-Math.abs(b[0].p-o.p)).slice(0,4)
 if(sim.length)c.append(node('h3','Похожие по стилю и цене'))
 for(let v of sim)c.append(btn(v[0].it.x.name,()=>detail(v),'sim'))
 if(prices)section.scrollIntoView({block:'start'})
}
function allOffers(u){
 let r=[]
 for(let it of family.get(u)||[]){
 let {x}=it
 for(let [id,p] of x.points||[[null,x.price]]){
 if(kopecks(p)<it.group.low)continue
 let t=stores[id]
 r.push({it,p,t,exact:!!t||!!x.addr,unit:it.vol?p*1000/it.vol:Infinity,discount:it.ref>p?Math.round(100*(1-p/it.ref)):0,odd:p<25||p<it.median*.5})
 }}
 return r.sort((a,b)=>+a.odd-+b.odd||a.p-b.p)
}
// Сравниваем в копейках. Порог считается один раз по всей Москве до фильтрации.
function priceReference(values){
 if(values.length<3)return 0
 const a=values.slice().sort((a,b)=>a-b),m=a.length>>1
 return a.length%2?a[m]:(a[m-1]+a[m])/2
}
function floorFor(median,percent,min){
 return Math.max(Math.round(min*100),Math.ceil(median*percent/100))
}
const kopecks=p=>Math.round(p*100)
const references=[]
for(const rows of family.values()){
 const prices=rows.flatMap(({x})=>x.points?x.points.map(a=>kopecks(a[1])):[kopecks(x.price)])
 const group={prices,ref:priceReference(prices),rows}
 references.push(group)
 for(const it of rows){
  it.group=group
  it.rawHistory=it.history
 }
}
function summary(percent,min,apply=false){
 let hidden=0,total=0
 for(const g of references){
  const low=floorFor(g.ref,percent,min)
  const count=g.prices.reduce((n,p)=>n+(p<low),0)
  hidden+=count;total+=g.prices.length
  if(!apply)continue
  g.low=low;g.hidden=count
  for(const it of g.rows){
   it.history=Object.fromEntries(Object.entries(it.rawHistory).filter(([d,p])=>kopecks(p)>=low))
   const vals=Object.values(it.history).filter(p=>p>0)
   it.low=vals.length?Math.min(...vals):null
   it.avg=vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null
   const past=Object.values(it.x.history||{}).filter(p=>kopecks(p)>=low)
   it.ref=it.x.old||(past.length>=3?past.reduce((a,b)=>a+b,0)/past.length:0)
  }
 }
 return 'По всему каталогу скрыто '+hidden.toLocaleString('ru-RU')+' из '+total.toLocaleString('ru-RU')+' цен'
}
function guardTitle(){return P.guard?'Порог цен · '+P.pct+'% и '+P.floor+' ₽':'Порог цен · выключен'}
function guardUI(){
 let c=modal('Порог цен'),on=node('input'),pct=node('input'),min=node('input'),label=node('b'),info=node('p'),example=node('div','','muted')
 on.type='checkbox';on.id='guardOn';on.checked=P.guard
 pct.type='range';pct.id='percent';pct.min=0;pct.max=100;pct.step=1;pct.value=P.pct;pct.style.width='100%'
 min.type='number';min.id='floor';min.min=0;min.max=10000;min.step=1;min.inputMode='numeric';min.value=P.floor;min.style.width='90px'
 setting(c,'Скрывать слишком низкие цены',on)
 c.append(label,pct)
 setting(c,'Минимум за упаковку, ₽',min)
 c.append(example,info,node('p','Сравниваем цены одной карточки по Москве. Для медианы нужны хотя бы три цены. Если их меньше, действует только минимум в рублях. Настройка сохраняется при сбросе фильтров.','muted'))
 function preview(){
  pct.disabled=min.disabled=!on.checked
  label.textContent=pct.value+'% от медианы'
  example.textContent=on.checked?'При медиане 100 ₽ покажем цены от '+rub(floorFor(10000,+pct.value,+min.value)/100)+'.':'Показываем все цены, включая подозрительные.'
  info.textContent=summary(on.checked?+pct.value:0,on.checked?+min.value:0)
 }
 on.onchange=pct.oninput=min.oninput=preview
 preview()
 let actions=node('div','','tokens')
 actions.append(btn('По умолчанию',()=>{on.checked=true;pct.value=70;min.value=45;preview()}),btn('Применить',()=>{
  if(on.checked&&(!min.value||!min.reportValidity()))return
  P.guard=on.checked;P.pct=+pct.value;if(on.checked)P.floor=+min.value
  save('ui24',P);applyGuard();$('sheet').close()
  if(tab!==4)render()
 },'gold'))
 c.append(actions)
}
let allGroups=[]
function applyGuard(){
 const message=summary(P.guard?P.pct:0,P.guard?P.floor:0,true)
 for(let b of document.querySelectorAll('.guardButton'))b.textContent=guardTitle()
 $('guardInfo').textContent=message
 allGroups=[...family.keys()].map(u=>allOffers(u).slice(0,1)).filter(a=>a.length)
 for(const u of basket)if(!allOffers(u).length)basket.delete(u)
 $('vs').hidden=!basket.size;$('vs').textContent='Сравнить · '+basket.size
}

$('vs').onclick=()=>{
 let c=modal('Сравнение'),box=node('div','','scroll'),t=node('table');box.append(t);c.append(box)
 let a=[...basket].map(u=>allOffers(u)[0]).filter(Boolean)
 for(let [label,f,win] of [['Сорт',o=>o.it.x.name],['Магазин',o=>o.it.k],['Цена ₽',o=>o.p,1],['₽/л',o=>o.unit,1],['₽/0,5',o=>o.unit/2,1],['Объём мл',o=>o.it.vol],['Крепость %',o=>o.it.abv],['Скидка %',o=>o.discount,-1],['Км',o=>o.t?.d,1],['Дата',o=>o.it.s.date]]){
 const r=t.insertRow();r.append(node('th',label));let arr=a.map(f)
 for(let n of arr){let z=r.insertCell();z.textContent=typeof n==='string'?n:isFinite(n)?+n.toFixed(2):'—';if(win&&isFinite(n)&&n*win===Math.min(...arr.filter(Number.isFinite).map(v=>v*win)))z.className='best'}
 }
 c.append(node('small','По первым ценам по городу с учётом порога.'),btn('Очистить сравнение',()=>{basket.clear();$('vs').hidden=true;$('sheet').close();paint()}))
}
function locationLink(t,route){
 let a=t.lat,b=t.lon
 if(P.nav==='2ГИС')return route?'https://2gis.ru/moscow/directions/points/|'+b+','+a:'https://2gis.ru/moscow/geo/'+b+','+a
 if(P.nav==='Google')return 'https://www.google.com/maps/'+(route?'dir/?api=1&destination=':'search/?api=1&query=')+a+','+b
 if(P.nav==='Apple')return 'https://maps.apple.com/?'+(route?'daddr=':'ll=')+a+','+b
 return 'https://yandex.ru/maps/?'+(route?'rtext=~'+a+','+b+'&rtt=pd':'pt='+b+','+a+'&z=17')
}
function suggest(){
 let s=$('suggest'),q=norm(get('q'))
 s.hidden=false;s.replaceChildren()
 for(let v of (q?[...byURL.values()].filter(i=>i.text.includes(q)).map(i=>i.x.name):queries).slice(0,5)){
 let b=btn(v,()=>{$('q').value=v;submit()});b.onpointerdown=e=>e.preventDefault();s.append(b)
 }
 s.hidden=!s.childElementCount
}
$('q').onfocus=suggest
$('q').onblur=()=>setTimeout(()=>$('suggest').hidden=true,200)
function submit(){
 clearTimeout(timer);$('q').blur();$('suggest').hidden=true
 let q=get('q').trim();if(q){queries.splice(0,queries.length,...[q,...queries.filter(v=>v!==q)].slice(0,18));save('queries24',queries)}
 go(tab===2?2:1)
}
function snap(){return {q:get('q'),f:JSON.parse(JSON.stringify({...F,order:get('sort')})),radius:get('radius')}}
function restore(v){clear();if(v.p)locate(v.p,v.name,v.radius);F={...blank(),...v.f};$('q').value=v.q||'';$('sort').value=F.order||'smart';if(point)$('radius').value=v.radius||0;go(1)}
$('keep').onclick=()=>{let n=prompt('Название поиска',get('q')||'Моя подборка');if(n){presets.push({name:n,...snap(),p:point&&+get('radius')&&confirm('Сохранить выбранную точку вместе с радиусом на устройстве?')?point:null});save('presets24',presets);home();notify('Сохранено')}}
$('pin').onclick=()=>{if(!point)return notify('Сначала выберите точку');let n=prompt('Название адреса','Дом');if(n){places.push({name:n,p:point});save('places24',places);home()}}
function home(){
 for(let [box,data,key] of [[$('saved'),presets,'presets24'],[$('places'),places,'places24']]){
 box.replaceChildren();data.forEach((v,i)=>{let g=node('div','','pair');g.append(btn(v.name,()=>v.f?restore(v):locate(v.p,v.name)),btn('×',()=>{data.splice(i,1);save(key,data);home()}));box.append(g)})}
 const c=$('chips');c.replaceChildren()
 for(let l of P.blocks)c.append(btn(l,()=>{
 clear()
 if(l==='Скидки'){F.sale=true;topTen=true;$('sort').value='sale'}
 else if(l==='Рядом'){$('sort').value='dist';$('geo').click()}
 else if(l==='За литр')$('sort').value='liter'
 else if(countries[l])F.tri.country={[l]:1}
 else if(styles[l])F.tri.tags={[l]:1}
 else {special=l;if(l==='Избранное дешевле')F.sale=true;if(l==='Рекомендации')$('sort').value='taste'}
 go(1)
 }))
}
function showShelf(){
 let b=$('shelf');b.replaceChildren();b.hidden=tab!==0
 if(tab!==0||P.density==='Микро')return
 for(let k of P.blocks){
 let g=results.slice()
 if(k==='Скидки')g=g.filter(r=>r[0].discount).sort((a,b)=>b[0].discount-a[0].discount)
 else if(k==='Рядом'){if(!point)continue;g=g.filter(r=>r[0].t).sort((a,b)=>a[0].t.d-b[0].t.d)}
 else if(k==='За литр')g=g.filter(r=>!r[0].odd&&isFinite(r[0].unit)).sort((a,b)=>a[0].unit-b[0].unit)
 else if(k==='Недавние')g=g.filter(r=>recent.includes(uid(r[0]))).sort((a,b)=>recent.indexOf(uid(a[0]))-recent.indexOf(uid(b[0])))
 else if(k==='Рекомендации')g=g.filter(r=>r[0].it.tags.some(t=>taste[t]>0)&&!book[uid(r[0])]?.rating)
 else if(k==='Избранное дешевле')g=g.filter(r=>fav.has(uid(r[0]))&&r[0].discount)
 else if(k==='Новинки')g=g.filter(r=>r[0].it.x.new)
 else g=g.filter(r=>r[0].it.country===k||r[0].it.tags.includes(k))
 if(!g.length)continue
 let group=node('section','','strip'),line=node('div','','row'),sc=node('div','','rail')
 line.append(node('b',k==='Скидки'?'Скидки в каталогах':k),btn('Все →',()=>$('chips').children[P.blocks.indexOf(k)].click(),'subtle'))
 for(let r of g.slice(0,10)){
 let o=r[0],a=btn('',()=>detail(r),'mini')
 if(P.photos&&b.childElementCount===0)a.append(photo(o.it))
 a.append(node('strong',k==='За литр'?unitText(o.unit)+'/л':rub(o.p)),node('small',o.it.k+(o.discount?'  −'+o.discount+'%':'')),node('span',o.it.x.name))
 sc.append(a)}
 group.append(line,sc);b.append(group)
 }
}
function applyUI(){
 const root=document.body
 root.dataset.theme=P.theme==='Системная'?(matchMedia('(prefers-color-scheme:light)').matches?'Светлая':'Тёмная'):P.theme
 root.dataset.density=P.density;root.style.setProperty('--accent',({'Зелёный':'#99df99','Синий':'#98ceff','Оранжевый':'#ffac74'})[P.color]||'#ffc76c')
 root.style.fontSize=P.font+'%';root.classList.toggle('anim',P.animate)
 save('ui24',P)
}
function download(name,text,mime){let u=URL.createObjectURL(new Blob([text],{type:mime})),a=node('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}
function csv(){
 let table=[['Название','Сеть','Цена','За литр','За 0,5','Адрес','Дата','Статус','Источник']]
 for(let row of results)for(let o of row)table.push([o.it.x.name,o.it.k,o.p,isFinite(o.unit)?o.unit.toFixed(2):'',isFinite(o.unit)?(o.unit/2).toFixed(2):'',o.t?.addr||o.it.x.addr||'',o.it.s.date,stat(o),uid(o)])
 download('pivka.csv','\ufeff'+table.map(row=>row.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"').join(';')).join('\r\n'),'text/csv')
}
const keys=['ui24','f24','book24','presets24','places24','stars4','codes24','weights10','queries24','recent24']
async function importFile(e){
 try{
 let d=JSON.parse(await e.target.files[0].text())
 if(d.app!=='pivka24'||!Array.isArray(d.ui24?.blocks)||!Array.isArray(d.ui24.show))throw Error()
 for(let k of keys)if(d[k]!=null&&Array.isArray(d[k])!==!['ui24','book24','codes24','f24'].includes(k))throw Error()
 if(!confirm('Заменить сохранённые настройки и коллекцию данными файла?'))return
 for(let k of keys)if(d[k]!=null)save(k,d[k])
 location.reload()
 }catch{notify('Не удалось прочитать резервную копию')}
}
function custom(){
 let c=$('custom');c.replaceChildren()
 let g=group(c,'Внешний вид',true)
 for(let [k,n,v] of [['theme','Тема','Тёмная|Светлая|AMOLED|Системная'],['color','Акцент','Янтарь|Зелёный|Синий|Оранжевый'],['density','Плотность','Микро|Компактный|Обычный|Подробный'],['view','Каталог','Список|Плитка|Таблица'],['primary','Главная цена','Штука|Литр|Пол-литра'],['font','Размер, %','85|90|95|100|105|110|115|120|125'],['nav','Карты','Яндекс|2ГИС|Google|Apple'],['start','При запуске','Главная|Поиск|Карта|Избранное']]){
 setting(g,n,sel(k==='start'?v.split('|'):choices(v.split('|')),P[k],v=>{P[k]=k==='start'?+v:v;applyUI()}))}
 for(let [k,l] of Object.entries({photos:'Фотографии и силуэты',animate:'Анимация',vibrate:'Вибрация',eco:'Экономия трафика',remember:'Запоминать фильтры',scroll:'Помнить прокрутку',gps:'Запрашивать GPS при входе'}))toggle(g,l,P,k,applyUI)
 for(let [key,n,options] of [['blocks','Разделы главной',['Скидки','Рядом','За литр','Недавние','Рекомендации','Избранное дешевле','Новинки',...Object.keys(countries),...Object.keys(styles)]],['show','Поля карточки',['Цена','Объём','₽/л','₽/0,5','Сеть','Дата','Крепость','Расстояние','Адрес','Скидка','Страна','Стиль','График']]]){
 let area=group(c,n),drag
 function order(){
 area.querySelectorAll('label').forEach(n=>n.remove())
 for(let l of [...new Set([...P[key],...options])]){
 let r=node('label',l,'row'),ch=node('input');ch.type='checkbox';ch.checked=P[key].includes(l)
 ch.onchange=()=>{P[key]=ch.checked?[...P[key],l]:P[key].filter(a=>a!==l);applyUI();home();order()}
 r.prepend(ch);area.append(r)
 if(key==='blocks'&&ch.checked){
 let move=(from,to)=>{let a=P[key];a.splice(to,0,a.splice(from,1)[0]);applyUI();home();order()}
 r.draggable=true;r.ondragstart=()=>drag=P[key].indexOf(l);r.ondragover=e=>e.preventDefault();r.ondrop=e=>{e.preventDefault();move(drag,P[key].indexOf(l))}
 r.append(btn('↑',e=>{e.preventDefault();let i=P[key].indexOf(l);if(i)move(i,i-1)}))
 }
 }}
 order()
 }
 g=group(c,'Коллекция и данные')
 g.append(btn('Экспорт JSON',()=>download('pivka-backup.json',JSON.stringify({app:'pivka24',...Object.fromEntries(keys.map(k=>[k,read(k,null)]))}),'application/json')))
 let f=node('input');f.type='file';f.accept='.json';f.onchange=importFile;setting(g,'Импорт',f)
 g.append(btn('Результаты в CSV',csv),btn('Удалить историю поиска',()=>{queries.length=0;save('queries24',[]);notify('История очищена')}))
 c.append(btn('Справочник стилей',guide),btn('Проверить обновление',()=>updates(true)))
}
function guide(){
 let c=modal('Справочник стилей')
 for(let [k,v] of Object.entries({'Лагер':'Низовое брожение, обычно чистый солодовый профиль.','Пилснер':'Светлый лагер с заметным хмелем.','IPA':'Выраженный аромат хмеля, горечь варьирует.','APA':'Американский светлый эль с хмелевым ароматом.','NEIPA':'Мутный IPA, часто с фруктовым ароматом.','Витбир':'Бельгийское пшеничное с пряностями.','Пшеничное':'В составе солода есть пшеница.','Стаут':'Тёмный эль с оттенками обжаренного зерна.','Портер':'Тёмный стиль, часто с шоколадными нотами.','Бок':'Солодовый немецкий стиль.','Дункель':'Тёмный лагер.','Хеллес':'Мягкий светлый лагер.','Ламбик':'Бельгийский стиль спонтанного брожения.','Гозе':'Кисловатый стиль с солью.','Саур':'Общее обозначение кислых стилей.'})){
 c.append(btn(k,()=>{$('sheet').close();clear();F.tri.tags={[k]:1};go(1)}),node('p',v))}
}
async function share(obj){
 let url=location.href.split('#')[0]+'#'+encodeURIComponent(JSON.stringify(obj))
 try{if(location.protocol==='file:')return notify('Ссылка доступна после публикации на HTTPS')
 if(navigator.share)await navigator.share({url});else{await navigator.clipboard.writeText(url);notify('Ссылка скопирована')}}catch(e){if(e.name!=='AbortError')prompt('Ссылка',url)}
}
$('send').onclick=()=>share({q:get('q'),f:{...F,banned:[]}})
$('quick').onclick=()=>go(4)
$('mic').onclick=()=>{
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!SR)return notify('Распознавание голоса недоступно')
 let rec=new SR();rec.lang='ru-RU';rec.onresult=e=>{$('q').value=e.results[0][0].transcript;submit()};rec.onerror=()=>notify('Не удалось распознать речь');rec.start()
}
async function updates(manual){
 if(location.protocol==='file:')return manual&&notify('Обновления доступны на сайте')
 try{let r=await fetch('version.json',{cache:'no-store'}),d=await r.json()
 if(Date.parse(d.updated)>Date.parse(D.updated)||d.version.localeCompare('2.5',undefined,{numeric:true})>0){if(confirm('Доступно обновление. Загрузить?'))location.replace(location.pathname+'?v='+Date.now())}
 else if(manual)notify('На сайте та же версия')
 }catch{if(manual)notify('Не удалось получить версию сайта')}
}
function bind(u){
 let v=prompt('Штрихкод с упаковки',focusCode);if(!v)return
 if(!/^\d{8,14}$/.test(v))return notify('Нужны 8–14 цифр')
 if(codes[v]&&codes[v]!==u&&!confirm('Изменить привязку штрихкода?'))return
 codes[v]=u;save('codes24',codes);focusCode='';notify('Код сохранён')
}
function resolveCode(v){
 v=v.trim();if(!/^\d{8,14}$/.test(v))return notify('Нужны 8–14 цифр')
 const u=codes[v]||items.find(i=>i.x.ean===v)?.x.url
 if(u&&byURL.has(u))detail(allOffers(u))
 else{focusCode=v;$('sheet').close();clear();go(1);notify('Код неизвестен. Найдите товар и привяжите код в его карточке.')}
}
$('scan').onclick=()=>{
 let c=modal('Штрихкод'),video=node('video'),f=node('input'),reader,photoInput=node('input')
 video.playsInline=true;video.muted=true;f.inputMode='numeric';f.placeholder='Введите код';photoInput.type='file';photoInput.accept='image/*'
 c.append(node('p','Сканер ищет по вашим привязкам. Для нового кода один раз выберите товар вручную.'),f,btn('Найти',()=>resolveCode(f.value)),video)
 modalStop=()=>{reader?.reset();video.srcObject?.getTracks().forEach(t=>t.stop())}
 c.append(btn('Включить камеру',async()=>{
 try{reader=new ZXing.BrowserMultiFormatReader();await reader.decodeFromConstraints({audio:false,video:{facingMode:{ideal:'environment'}}},video,r=>{if(r)resolveCode(r.getText())})}catch{notify('Не удалось открыть камеру. Выберите снимок.')}}))
 photoInput.onchange=async()=>{if(!photoInput.files[0])return;let u=URL.createObjectURL(photoInput.files[0]);try{let z=new ZXing.BrowserMultiFormatReader();resolveCode((await z.decodeFromImageUrl(u)).getText())}catch{notify('Штрихкод не распознан')}finally{URL.revokeObjectURL(u)}}
 setting(c,'Фото',photoInput)
}
function start(){
 applyUI();custom();home()
 $('guard').onclick=guardUI
 $('custom').prepend(btn(guardTitle(),guardUI,'guardButton'))
 applyGuard()
 document.addEventListener('click',()=>P.vibrate&&navigator.vibrate?.(12))
 go(P.start)
 if(P.gps)$('geo').click()
 if(!P.eco)updates(false)
 try{let v=JSON.parse(decodeURIComponent(location.hash.slice(1)));if(v.f){if(typeof v.f.tri!=='object'||!Array.isArray(v.f.banned)||!v.f.tri)return;v.f.banned=[];for(let [k,a] of Object.entries(v.f.tri))if(!Object.hasOwn(names,k)||!a||typeof a!=='object')return;}delete v.p;if(v.item&&byURL.has(v.item))detail(allOffers(v.item));else if(typeof v.q==='string'&&v.f&&typeof v.f==='object'&&v.f.tri&&Array.isArray(v.f.banned))restore(v)}catch{}
}
