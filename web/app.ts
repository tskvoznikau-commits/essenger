type Msg={me:boolean;text:string;from?:string;read?:boolean};
type Chat={id:string;name:string;phone?:string;img?:string;msgs:Msg[];members?:string[];admins?:string[];note?:string};
type Item={kind:string;title:string;desc:string;rub:number;img:string;shop:string};
type Acc={name:string;img:string;phone:string;country:string;chats:Chat[];shop?:{name:string;img:string};items:Item[]};
const $=(id:string)=>document.getElementById(id) as HTMLInputElement;
const esc=(s='')=>s.replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const LANGS=['English','English (US)','Italiano','Français','Suomi','Svenska','Español','Português','Русский','Українська','Беларуская','한국어','日本語'];
const CODES:[string,string,string,number][]=[['375','Беларусь','BYN',.036],['380','Украина','UAH',.52],['358','Финляндия','EUR',.011],['351','Португалия','EUR',.011],['31','Нидерланды','EUR',.011],['33','Франция','EUR',.011],['34','Испания','EUR',.011],['39','Италия','EUR',.011],['46','Швеция','SEK',.12],['44','Великобритания','GBP',.0095],['49','Германия','EUR',.011],['81','Япония','JPY',1.9],['82','Южная Корея','KRW',18],['77','Казахстан','KZT',6.2],['7','Россия','RUB',1],['1','США / Канада','USD',.0126]];
const region=(p:string)=>CODES.find(c=>p.startsWith('+'+c[0]));
let lang=localStorage.lang||'',me:Acc|null=null,tab=0;
const t=(ru:string,en:string)=>['Русский','Українська','Беларуская'].includes(lang)?ru:en;
const save=()=>{if(me)try{localStorage['acc'+me.phone]=JSON.stringify(me);localStorage.cur=me.phone}catch{alert('Память заполнена')}};
let actions:Function[]=[];
const btn=(label:string,f:Function,cls='')=>`<button class="${cls}" onclick="act(${actions.push(f)-1})">${label}</button>`;
(window as any).act=(i:number)=>actions[i]();
const show=(f:()=>string)=>{actions=[];$('app').innerHTML=f()};
const pic=(src?:string)=>src?`<img src="${src}">`:'👤';
const file=(id:string)=>new Promise<string>(done=>{const f=$(id).files?.[0];if(!f)return done('');const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,600/i.width);c.width=i.width*k;c.height=i.height*k;c.getContext('2d')!.drawImage(i,0,0,c.width,c.height);done(c.toDataURL('image/jpeg',.7))};i.src=URL.createObjectURL(f)});

function start(){
 show(()=>lang?`<h2>${t('Ваш номер','Your number')}</h2><input id="p" type="tel" placeholder="+31…">${btn(t('Далее','Next'),login)}`
 :`<h2>Language / Язык</h2>${LANGS.map(l=>btn(l,()=>{lang=localStorage.lang=l;start()})).join('')}`);
}
function login(){
 const phone=$('p').value.replace(/[^\d+]/g,''),r=region(phone);
 if(!/^\+\d{8,15}$/.test(phone)||!r)return alert(t('Введите номер с + и кодом страны','Enter number with + and country code'));
 if(!confirm(`${phone}, ${r[1]}. ${t('Это точно ваш номер?','Is this your number?')}`))return;
 const old=localStorage['acc'+phone];
 if(old){me=JSON.parse(old);save();return main()}
 show(()=>`<h2>${t('Новый аккаунт','New account')}</h2><input id="f" type="file" accept="image/*"><input id="n" placeholder="${t('Название','Name')}">${btn(t('Создать','Create'),async()=>{
  me={name:$('n').value||phone,img:await file('f'),phone,country:r[1],items:[],chats:[{id:'demo',name:'Демо-друг',phone:'+79990000000',msgs:[]}]};save();main()})}`);
}
function main(){
 const m=me!;
 show(()=>{let h='';
  if(tab==0)h=`<input id="n" placeholder="${t('Имя нового контакта','New contact name')}">${btn(t('Создать контакт','Create contact'),addContact)}`
   +m.chats.map(c=>`<div class="card row">${pic(c.img)}<b>${esc(c.name)}<br><small>${c.note||''}</small></b>${btn('💬',()=>chat(c))}</div>`).join('')+btn('👥 '+t('Создать группу','Create group'),newGroup);
  if(tab==1)h=m.items.map(i=>{const r=region(m.phone)!;return `<div class="card">${i.img?`<img class="big" src="${i.img}">`:''}<h3>${esc(i.title)}</h3><small>${i.kind}, ${esc(i.shop)}</small><p>${esc(i.desc)}</p><b>${(i.rub*r[3]).toFixed(2)} ${r[2]}</b>${btn(t('Написать','Message'),()=>{let c=m.chats.find(c=>c.id==i.shop);if(!c)m.chats.push(c={id:i.shop,name:i.shop,msgs:[]});save();chat(c)})}</div>`}).join('')||t('Товаров пока нет. Создайте магазин в аккаунте.','No goods yet. Create a shop in Account.');
  if(tab==2)h=`${pic(m.img)}<input id="f" type="file" accept="image/*"><input id="n" value="${esc(m.name)}">${btn(t('Сохранить','Save'),async()=>{m.name=$('n').value;m.img=await file('f')||m.img;save();main()})}<p>${m.phone}, ${m.country}</p>`
   +(m.shop?`<h3>${esc(m.shop.name)}</h3>${btn('Добавить услугу',()=>addItem('Услуга'))}${btn('Добавить товар',()=>addItem('Товар'))}`:btn('Создать интернет-магазин',newShop))+btn(t('Выйти','Log out'),()=>{delete localStorage.cur;me=null;start()});
  return h+'<nav>'+[t('Контакты','Contacts'),t('Магазины','Shops'),t('Аккаунт','Account')].map((x,i)=>btn(x,()=>{tab=i;main()})).join('')+'</nav>'});
}
function addContact(){
 const name=$('n').value.trim(),phone=(prompt(t('Номер','Phone'))||'').replace(/[^\d+]/g,'');if(!phone)return;
 const native=(window as any).Android,found:string=native?.findContact(phone)||'';
 me!.chats.push({id:phone,name:name||found||phone,phone,msgs:[]});save();main();
 if(confirm(t('Если друга нет в мессенджере, отправить приглашение?','Invite this friend?')))native?.invite(phone);
}
function chat(c:Chat){
 const group=!!c.members,admin=c.admins?.includes('me');
 show(()=>`<div class="row">${btn('‹',main)}${pic(c.img)}<b>${esc(c.name)}</b>${group?btn('☰',()=>info(c)):btn('📞',()=>call(c,false))+btn('📹',()=>call(c,true))+btn('✎',()=>edit(c))}</div>`
  +c.msgs.map(x=>`<div class="card ${x.me?'me':''}">${x.from?`<small>${esc(x.from)}</small><br>`:''}${esc(x.text)}${x.me?` <b class="${x.read?'blue':'grey'}">÷</b>`:''}</div>`).join('')
  +`<input id="m" placeholder="${t('Сообщение','Message')}">${btn(t('Отправить','Send'),()=>{const text=$('m').value.trim();if(!text)return;c.msgs.push({me:true,text});save();chat(c)})}`
  +(group?'':btn('Демо: собеседник ответил',()=>{c.msgs.forEach(x=>x.read=true);c.msgs.push({me:false,text:'Привет!'});save();chat(c)})+btn('Демо: входящий звонок',()=>incoming(c))));
}
async function edit(c:Chat){
 show(()=>`<h3>${t('Изменения видны только у вас','Only you see these changes')}</h3><input id="f" type="file" accept="image/*"><input id="n" value="${esc(c.name)}">${btn('OK',async()=>{c.name=$('n').value||c.name;c.img=await file('f')||c.img;save();chat(c)})}`);
}
function incoming(c:Chat){
 show(()=>`<h2>${esc(c.name)} звонит</h2>${btn('📞 Ответить',()=>call(c,false),'green')}${btn('<span style="display:inline-block;transform:rotate(135deg)">📞</span> Склонить (перезвоню позже)',()=>{c.note='Вы хотели перезвонить';c.msgs.push({me:true,text:'Вы в списке тех, кому позвонят через несколько минут или часов.'});save();chat(c)},'later')}${btn('✖ Отклонить',()=>chat(c),'red')}`);
}
function call(c:Chat,video:boolean){
 let rec=false,keys=false;
 const draw=()=>show(()=>`<h2>${video?'📹':'📞'} ${esc(c.name)}</h2><p>Демо-экран: связь не устанавливается</p>${btn('🌍 Страна',()=>alert(region(c.phone||'')?.[1]||'Неизвестно'))}${btn(rec?'⏺ Отметка записи включена':'⏺ Записать',()=>{rec=!rec;draw()})}${btn('⌨ Клавиатура',()=>{keys=!keys;draw()})}${keys?'<div class="row">'+[...'123456789*0#'].map(k=>btn(k,()=>{})).join('')+'</div>':''}${btn('Отклонить',()=>chat(c),'red')}`);
 draw();
}
function newGroup(){
 const list=me!.chats.filter(c=>!c.members);
 show(()=>`<input id="f" type="file" accept="image/*"><input id="n" placeholder="Название группы">${list.map((c,i)=>`<label class="card row"><input style="width:auto" type="checkbox" id="u${i}">${esc(c.name)}</label>`).join('')}${btn('Создать',async()=>{const members=['me',...list.filter((_,i)=>$('u'+i).checked).map(c=>c.name)];const g:Chat={id:'g'+Date.now(),name:$('n').value||'Группа',img:await file('f'),members,admins:['me'],msgs:[]};me!.chats.push(g);save();chat(g)})}${btn('Назад',main)}`);
}
function info(g:Chat){
 const admin=g.admins!.includes('me'),done=()=>{save();info(g)};
 show(()=>`${btn('‹',()=>chat(g))}${pic(g.img)}<h2>${esc(g.name)}</h2>${admin?btn('✏️ Изменить',()=>edit(g)):''}`+g.members!.map(u=>`<div class="card row"><b>${u=='me'?'Вы':esc(u)} ${g.admins!.includes(u)?'(админ)':''}</b>${u=='me'?'':btn('✉',()=>{const c=me!.chats.find(c=>c.name==u);if(c)chat(c)})+(admin?btn(g.admins!.includes(u)?'Снять':'Админ',()=>{g.admins=g.admins!.includes(u)?g.admins!.filter(a=>a!=u):[...g.admins!,u];done()})+btn('Удалить',()=>{g.members=g.members!.filter(a=>a!=u);g.admins=g.admins!.filter(a=>a!=u);done()}):'')}</div>`).join(''));
}
function newShop(){
 show(()=>`<input id="f" type="file" accept="image/*"><input id="n" placeholder="Название магазина">${btn('Зарегистрировать',async()=>{me!.shop={name:$('n').value||me!.name,img:await file('f')};save();main()})}`);
}
function addItem(kind:string){
 show(()=>`<h2>${kind}</h2><input id="f" type="file" accept="image/*"><input id="n" maxlength="30" placeholder="Название"><textarea id="d" maxlength="100000" rows="6" placeholder="Описание"></textarea><input id="c" type="number" min="0" placeholder="Цена, ${region(me!.phone)![2]}">${btn('Выложить',async()=>{const rub=+$('c').value/region(me!.phone)![3];if(!$('n').value||!(rub>=0))return alert('Нужны название и цена');me!.items.push({kind,title:$('n').value,desc:$('d').value,rub,img:await file('f'),shop:me!.shop!.name});save();tab=1;main()})}${btn('Назад',main)}`);
}
const cur=localStorage.cur;
if(cur){me=JSON.parse(localStorage['acc'+cur]);main()}else start();
