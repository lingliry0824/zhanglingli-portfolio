const shop=document.createElement('article');
document.body.prepend(shop);
const rooms=['临街前堂','西侧陈列廊','帘后修复间','楼梯下库房'];
const goods=[
 [['clock','逆行的挂钟'],['guest','候客椅'],['abacus','算盘'],['vase','青瓷瓶'],['books','旧账册'],['lamp','柜台灯']],
 [['mirror','旧银镜'],['lamp','可移动的台灯'],['camera','折叠相机'],['vase','梅瓶'],['photo','泛黄合影'],['disc','站务试音碟']],
 [['lamp','工作灯'],['tools','黄铜镊子'],['tray','修复托盘'],['box','耗材匣'],['glass','透光板'],['books','手艺笔记']],
 [['box','樟木信箱'],['books','寄存簿'],['plate','旧门牌'],['clock','停摆的钟'],['vase','酒坛'],['tray','铜托盘']]
];
const newShopState=()=>({jobs:{},bag:[],stock:0,tag:false,velvet:false,parts:{},seen:{},clockDone:false,clockPaid:false,abacusDone:false,vaseCoin:false,shakeDone:false,lampOff:false,lampNote:false,photoSpots:{},lampAimed:false,photoDone:false,skipGuide:false});
let state=newShopState();
let room=0,opening=false;
function door(){
 $('main').hidden=true;shop.innerHTML='<div class="threshold"><div class="leaf"><span>怪谈遗物修复铺</span><i></i><b>推</b></div><button class="push">推门入店</button></div>';
 let door=$('.threshold');function enter(){if(opening)return;opening=true;door.classList.add('open');tick();setTimeout(()=>visit(0),850)}
 door.onclick=enter;let start;door.onpointerdown=e=>start=e.clientY;door.onpointermove=e=>{if(start!=null&&start-e.clientY>24)enter()};door.onpointerup=()=>start=null
}
const art={
 clock:'<circle r="27" fill="#a78650"/><circle r="23" fill="#d6c9ad"/><path d="M0 -17V0L14 5" stroke="#403126" stroke-width="3"/><path d="M0 26v16" stroke="#ceae6d"/><circle cy="43" r="5" fill="#b89c59"/>',
 guest:'<path d="M-23 30q2-42 16-43h15q18 7 20 43" fill="#363f40"/><ellipse cy="-20" rx="12" ry="15" fill="#ba9777"/><path d="M-17-23q1-25 28-10l6 11" fill="#352c27"/><path d="M-11 2l21 17 10-8" fill="none" stroke="#77807a" stroke-width="7"/>',
 abacus:'<rect x="-31" y="-16" width="62" height="35" fill="#3a291e" stroke="#ad804b"/>',
 vase:'<path d="M-9-28h18q-9 18 2 24 22 19 4 30h-30Q-32 13-11-4q11-8 2-24" fill="#86aaa0" stroke="#c5cfb2"/><path d="M-15 10q13-19 28 1M-16 15q18-13 30 1" fill="none" stroke="#547b78"/>',
 books:'<path d="M-26 18h51v-9h-51zm4-11h48v-9h-48zm-4-12h46v-9h-46z" fill="#927851" stroke="#d2b78a"/>',
 lamp:'<path d="M0-10v35m-15 1h30" stroke="#b19863" stroke-width="5"/><path d="M-21-7l9-24h24l9 24z" fill="#ebcc88"/>',
 mirror:'<ellipse cy="-5" rx="23" ry="32" fill="#aa895a"/><ellipse cy="-5" rx="19" ry="28" fill="#a7b8ae"/><path d="M-11 5L9-18M-7 12l16-18" stroke="#e2e1ce"/><path d="M0 24v10m-13 0h26" stroke="#ac8753" stroke-width="4"/>',
 camera:'<rect x="-26" y="-14" width="52" height="31" rx="4" fill="#776854"/><circle r="13" fill="#303b39" stroke="#cebb91"/><circle r="7" fill="#475958"/>',
 photo:'<rect x="-24" y="-28" width="48" height="57" fill="#886c47"/><rect x="-19" y="-22" width="38" height="45" fill="#b5a48a"/><circle cy="-7" r="8" fill="#776758"/><path d="M-13 17q0-30 26 0" fill="#66594d"/>',
 disc:'<circle r="28" fill="#272826" stroke="#a89169"/><circle r="21" fill="none" stroke="#514d43"/><circle r="9" fill="#a75d47"/>',
 tools:'<path d="M-24 19l42-42-29 47" fill="none" stroke="#c6b786" stroke-width="4"/>',
 tray:'<ellipse rx="31" ry="12" fill="#8b6d4a" stroke="#d6b77d"/>',
 box:'<rect x="-29" y="-18" width="58" height="39" rx="3" fill="#78543a" stroke="#bc965f"/><path d="M-28-5h56" stroke="#cba875"/><rect x="-3" y="-8" width="6" height="11" fill="#cfb375"/>',
 glass:'<path d="M-30 17l8-33h49l-6 33z" fill="#d4ceb0" stroke="#a88a62"/>',
 plate:'<rect x="-26" y="-15" width="52" height="32" fill="#58685c" stroke="#c3b594"/><text text-anchor="middle" y="7" fill="#f0dfb7">拾柒</text>'
};
for(let i=0;i<7;i++)art.abacus+='<path d="M'+(i*7-21)+' -14v31" stroke="#b59665"/><ellipse cx="'+(i*7-21)+'" cy="4" rx="3" ry="8" fill="#aa784a"/>';
function visit(id,msg=''){
 room=id;shop.hidden=false;$('main').hidden=true;shop.innerHTML='<header><small>夜航街 · 十七号</small><button id="log">藏档</button></header><h1>'+rooms[id]+'</h1><div class="interior r'+id+'"><div class="window"></div><div class="cabinet"></div></div><p class="caption" aria-live="polite"></p><div class="actions"></div><nav></nav>';
 goods[id].forEach(([key,title],i)=>{let b=document.createElement('button');b.className='prop p'+i;b.innerHTML='<svg viewBox="-42 -46 84 94" aria-hidden="true">'+art[key]+'</svg><span>'+title+'</span>';b.onclick=()=>inspect(i);if(state.seen[id+':'+key])b.classList.add('seen');$('.interior').append(b)});
 $('.caption').textContent=msg||(id===0&&Object.keys(state.jobs).length>=6?storyText('shop.dawn'):[state.jobs[0]?'打开首页已收录的故事，可以重读找到的线索。':storyText('shop.hall'),storyText('shop.gallery'),storyText('shop.workroom'),storyText('shop.storeroom')][id]);
 rooms.forEach((v,i)=>{let b=document.createElement('button');b.textContent=v;b.disabled=id===i;b.onclick=()=>visit(i);$('nav').append(b)});
 $('#log').onclick=()=>{$('#records').textContent=Object.entries(state.jobs).map(([i,v])=>titles[i]+' · '+storyText(v)).join(' ／ ')||'尚无已修遗物。';$('dialog').showModal()}
 roomStories.mount(id,shop);
}
function action(t,f){let b=document.createElement('button');b.textContent=t;b.onclick=f;$('.actions').append(b)}
/* ---------- 物品近景 · 房间探索 ---------- */
function scene(title,caption){
 const area=$('.interior');area.className='item-scene';area.replaceChildren();
 $('.actions').replaceChildren();$('.caption').textContent=caption;
 shop.querySelector('h1').textContent=title;
 return area;
}
function backToRoom(){action('← 放回原处',()=>visit(room,storyText('shop.putBack')))}
function say(t){$('.caption').textContent=t}
function markSeen(k){state.seen[room+':'+k]=true}
function clockScene(){
 markSeen('clock');
 const area=scene('逆行的挂钟',storyText('hall.clockIntro'));
 area.classList.add('scene-clock');
 area.innerHTML='<div class="clock-stage"><svg viewBox="0 0 260 252" aria-label="挂钟">'
  +'<rect x="42" y="10" width="176" height="196" rx="16" fill="#4a3527" stroke="#c6a46b" stroke-width="3"/>'
  +'<rect x="58" y="26" width="144" height="164" rx="10" fill="#2d221b"/>'
  +'<circle cx="130" cy="92" r="58" fill="#e6d9ba" stroke="#8a6b43" stroke-width="4"/>'
  +'<g class="clock-ticks">'+Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return '<line class="clock-tick" x1="'+(130+Math.sin(a)*50)+'" y1="'+(92-Math.cos(a)*50)+'" x2="'+(130+Math.sin(a)*(i%3?54:56))+'" y2="'+(92-Math.cos(a)*(i%3?54:56))+'"/>'}).join('')+'</g>'
  +'<text class="clock-num" x="130" y="64" text-anchor="middle">12</text><text class="clock-num" x="168" y="97" text-anchor="middle">3</text><text class="clock-num" x="130" y="132" text-anchor="middle">6</text><text class="clock-num" x="92" y="97" text-anchor="middle">9</text>'
  +'<g class="clock-hand"><line class="minute" x1="130" y1="92" x2="130" y2="50" stroke="#2f2a22" stroke-width="4"/><line class="hour" x1="130" y1="92" x2="130" y2="61" stroke="#6b4a35" stroke-width="4"/><circle cx="130" cy="92" r="3.5" fill="#8a6b43"/></g>'
  +'<g class="pendulum"><line x1="130" y1="150" x2="130" y2="196" stroke="#b99a63" stroke-width="3"/><circle cx="130" cy="200" r="9" fill="#c9a45f"/></g>'
  +'<rect class="drawer" x="108" y="189" width="44" height="11" rx="3" fill="#6b4d33"/>'
  +'<circle class="wind-key" cx="130" cy="228" r="15" fill="#c9a45f" stroke="#8a6b43" stroke-width="2"/>'
  +'<path d="M130 218v20M121 223l9 10 9-10" stroke="#5a412b" stroke-width="2" fill="none"/>'
  +'</svg><div class="wind-track"><i></i></div><p class="tiny">按住上弦 · 三圈</p></div>';
 const stage=area.querySelector('.clock-stage'),hand=area.querySelector('.clock-hand'),track=area.querySelector('.wind-track i');
 let wind=state.clockDone?3:0,timer=null,prog=0;
 function setHands(turns){
  const minutes=17-turns*20;
  hand.querySelector('.minute').setAttribute('transform','rotate('+minutes*6+' 130 92)');
  hand.querySelector('.hour').setAttribute('transform','rotate('+minutes*.5+' 130 92)');
 }
 setHands(wind);
 if(state.clockDone){stage.classList.add('done','drawer-open');track.style.width='100%';area.querySelector('.tiny').textContent='发条已满，指针停在 23:17。';say(roomStories.reveal('clock'))}
 function finish(){
  state.clockDone=true;stage.classList.add('done','drawer-open');area.querySelector('.tiny').textContent='指针停在 23:17。';
  if(!state.clockPaid){state.clockPaid=true;state.stock++}
  say('抽屉“嗒”地弹开。'+roomStories.reveal('clock')+'　耗材 +1。');
 }
 function start(e){
  e.preventDefault();if(wind>=3)return;
  try{stage.setPointerCapture(e.pointerId)}catch{}
  clearInterval(timer);
  timer=setInterval(()=>{
   if(!stage.isConnected){clearInterval(timer);timer=null;return}
   prog+=6;const turns=wind+Math.min(1,prog/100);track.style.width=turns/3*100+'%';setHands(turns);
   if(prog>=100){prog=0;wind++;tick();track.style.width=(wind/3*100)+'%';
    if(wind>=3){clearInterval(timer);timer=null;finish()}}
  },45);
 }
 function stop(){clearInterval(timer);timer=null}
 stage.addEventListener('pointerdown',start);
 for(const t of ['pointerup','pointercancel','pointerleave'])stage.addEventListener(t,stop);
 backToRoom();
}
function abacusScene(){
 markSeen('abacus');
 const area=scene('算盘',storyText('hall.abacusIntro'));
 area.classList.add('scene-abacus');
 let html='<div class="abacus-stage"><p class="slip">字条 · 拾柒</p><div class="suanpan">';
 for(const name of ['十位','个位']){
  html+='<div class="col"><button class="bead upper" aria-label="'+name+'上珠">5</button><div class="lower">';
  for(let i=0;i<4;i++)html+='<button class="bead low" aria-label="'+name+'下珠">1</button>';
  html+='</div></div>';
 }
 html+='</div><output class="abacus-out">0</output><p class="tiny">上珠按一下算五，下珠每颗算一。凑出拾柒。</p></div>';
 area.innerHTML=html;
 const cols=[...area.querySelectorAll('.col')],out=area.querySelector('.abacus-out');
 function value(){return Number(cols[0].dataset.v||0)*10+Number(cols[1].dataset.v||0)}
 function update(){
  cols.forEach(c=>{
   const up=c.querySelector('.upper').classList.contains('on')?5:0;
   c.dataset.v=up+c.querySelectorAll('.low.on').length;
  });
  const v=value();out.textContent=v;
  if(v===17&&!state.abacusDone){state.abacusDone=true;state.stock++;area.classList.add('solved');tick();say(storyText('hall.abacusResult')+'　耗材 +1。')}
 }
 area.querySelectorAll('.bead').forEach(b=>b.onclick=()=>{
  if(state.abacusDone)return;b.classList.toggle('on');tick();update();
 });
 if(state.abacusDone){
  const tens=cols[0],units=cols[1];
  tens.querySelectorAll('.low')[0].classList.add('on');
  units.querySelector('.upper').classList.add('on');
  units.querySelectorAll('.low')[0].classList.add('on');
  units.querySelectorAll('.low')[1].classList.add('on');
  cols.forEach(c=>{const up=c.querySelector('.upper').classList.contains('on')?5:0;c.dataset.v=up+c.querySelectorAll('.low.on').length});
  out.textContent='17';area.classList.add('solved');
 }
 backToRoom();
}
function vaseScene(){
 markSeen('vase');
 const area=scene('青瓷瓶',storyText('hall.vaseIntro'));
 area.classList.add('scene-vase');
 area.innerHTML='<div class="vase-stage"><div class="vase-turn"><svg viewBox="-46 -50 92 100" aria-label="青瓷瓶">'+art.vase
  +'<g class="vase-coin"'+(state.vaseCoin?' hidden':'')+'><circle cx="0" cy="39" r="7" fill="#c9a45f" stroke="#7a5c32" stroke-width="1"/><rect x="-3" y="36" width="6" height="6" fill="#7a5c32"/></g>'
  +'</svg></div></div><p class="tiny">左右拖动，转动瓶身</p>';
 const turn=area.querySelector('.vase-turn'),coin=area.querySelector('.vase-coin');
 let rot=0,drag=null;
 if(state.vaseCoin){rot=170;turn.style.transform='rotateY(170deg)'}
 function apply(){
  turn.style.transform='rotateY('+rot+'deg)';
  if(rot>=140&&!state.vaseCoin){coin.hidden=false;say(storyText('hall.vaseCoin'))}
 }
 turn.addEventListener('pointerdown',e=>{drag={x:e.clientX,rot};try{turn.setPointerCapture(e.pointerId)}catch{}});
 turn.addEventListener('pointermove',e=>{
  if(!drag)return;
  rot=Math.max(0,Math.min(190,drag.rot+(e.clientX-drag.x)*1.1));
  apply();
 });
 for(const t of ['pointerup','pointercancel'])turn.addEventListener(t,()=>{drag=null});
 coin.addEventListener('click',e=>{
  e.stopPropagation();
  if(state.vaseCoin){say(storyText('hall.vaseEmpty'));return}
  state.vaseCoin=true;state.stock++;coin.hidden=true;tick();
  say(storyText('hall.vaseResult')+'　耗材 +1。');
 });
 apply();backToRoom();
}
function ledgerScene(){
 markSeen('books');
 const area=scene('旧账册',storyText('hall.ledgerIntro'));
 area.classList.add('scene-ledger');
 let page=state.parts.spacing?2:0;
 function drawPage(){
  $('.actions').replaceChildren();
  const number=page+1;
  const head=storyText('hall.ledgerHead'+number);
  const body=storyText('hall.ledgerBody'+number);
  area.innerHTML='<div class="ledger-stage"><div class="ledger-book"><div class="ledger-page"><b></b><br><span></span></div><div class="ledger-foot">第 '+(page+1)+' / 3 页</div></div></div>';
  area.querySelector('.ledger-page b').textContent=head;
  area.querySelector('.ledger-page span').textContent=body;
  if(page<2)action('翻到下一页 →',()=>{page++;tick();drawPage()});
  if(page>0)action('← 翻回上一页',()=>{page--;tick();drawPage()});
  if(page===2&&!state.parts.spacing){
   state.parts.spacing=true;state.stock++;
   say(roomStories.reveal('ledger')+'　耗材 +1。');
  }else if(page===2){say(roomStories.reveal('ledger'))}
  else say(head);
  backToRoom();
 }
 drawPage();
}
function counterLampScene(){
 markSeen('lamp');
 const area=scene('柜台灯',storyText('hall.lampIntro'));
 area.classList.add('scene-lamp');
 area.innerHTML='<div class="lamp-stage'+(state.lampOff?' off':'')+'"><div class="lamp-big"><svg viewBox="-42 -46 84 94">'+art.lamp+'</svg></div>'
  +'<p class="counter-note"></p><p class="tiny">点灯罩开关灯</p></div>';
 const stage=area.querySelector('.lamp-stage');
 stage.querySelector('.counter-note').textContent=storyText('hall.lampNote');
 stage.querySelector('.lamp-big').onclick=()=>{
  state.lampOff=!state.lampOff;stage.classList.toggle('off',state.lampOff);tick();
  say(state.lampOff?storyText('hall.lampOff'):storyText('hall.lampOn'));
 };
 stage.querySelector('.counter-note').onclick=()=>{
  if(!state.lampOff)return;
  if(!state.lampNote){state.lampNote=true;state.stock++;tick();
   say(storyText('hall.lampResult')+'　耗材 +1。');
  }else say(storyText('hall.lampFades'));
 };
 backToRoom();
}
function movingLampScene(){
 markSeen('lamp');
 const area=scene('可移动的台灯',storyText('gallery.lampIntro'));
 area.classList.add('scene-move-lamp');
 area.innerHTML='<div class="move-lamp-stage"><div class="move-beam"></div><div class="move-lamp"><svg viewBox="-42 -46 84 94">'+art.lamp+'</svg></div></div><p class="tiny">左右拖动台灯</p>';
 const stage=area.querySelector('.move-lamp-stage'),lamp=area.querySelector('.move-lamp');
 let drag=null;
 function place(pct){
  const p=Math.max(8,Math.min(84,pct));
  stage.style.setProperty('--lx',p+'%');
  if(p>=60&&!state.lampAimed){state.lampAimed=true;tick();say(roomStories.reveal('lamp'))}
 }
 lamp.addEventListener('pointerdown',e=>{drag=e.clientX;try{lamp.setPointerCapture(e.pointerId)}catch{}});
 lamp.addEventListener('pointermove',e=>{
  if(drag===null)return;
  const r=stage.getBoundingClientRect();
  place(100*(e.clientX-r.left)/r.width);
  drag=e.clientX;
 });
 for(const t of ['pointerup','pointercancel'])lamp.addEventListener(t,()=>{drag=null});
 place(state.lampAimed?70:18);
 backToRoom();
}
function shakeVaseScene(){
 markSeen('vase');
 const area=scene('梅瓶',storyText('gallery.vaseIntro'));
 area.classList.add('scene-shake');
 area.innerHTML='<div class="shake-stage"><div class="shake-vase"><svg viewBox="-42 -46 84 94">'+art.vase+'</svg></div><p class="tiny">点瓶身摇一摇</p><div class="fall-coin" hidden></div></div>';
 const stage=area.querySelector('.shake-stage'),vase=area.querySelector('.shake-vase'),coin=area.querySelector('.fall-coin');
 let shakes=state.shakeDone?3:0;
 if(state.shakeDone){coin.hidden=false;area.querySelector('.tiny').textContent='铜钱已经倒出来了。'}
 vase.onclick=()=>{
  if(shakes>=3){say(storyText('gallery.vaseEmpty'));return}
  shakes++;vase.classList.remove('shake');void vase.offsetWidth;vase.classList.add('shake');tick();
  if(shakes===3){
   state.shakeDone=true;state.stock++;coin.hidden=false;
   say(storyText('gallery.vaseResult')+'　耗材 +1。');
   area.querySelector('.tiny').textContent='瓶底空了，声音也停了。';
  }else say('瓶底沙沙作响，还差 '+(3-shakes)+' 下。');
 };
 backToRoom();
}
function photoScene(){
 markSeen('photo');
 const area=scene('开张日的合影',storyText('gallery.photoIntro'));
 area.classList.add('scene-photo');
 const spots=[
  [49,51,storyText('gallery.flowerLabel'),storyText('gallery.flower')],
  [13,62,storyText('gallery.coatLabel'),storyText('gallery.coat')],
  [65,39,storyText('gallery.sleeveLabel'),storyText('gallery.sleeve')]
 ];
 const stage=document.createElement('div');stage.className='opening-print';
 const photo=document.createElement('img');photo.src='opening-portrait.jpg';photo.alt=storyText('gallery.photoAlt');photo.draggable=false;
 const lens=document.createElement('div');lens.className='print-loupe';lens.hidden=true;
 const count=document.createElement('p');count.className='tiny';
 stage.append(photo,lens);area.append(stage,count);
 function foundCount(){return spots.filter((_,i)=>state.photoSpots[i]).length}
 function note(i){
   if(state.photoSpots[i])return;
   state.photoSpots[i]=true;buttons[i].classList.add('found');buttons[i].setAttribute('aria-pressed','true');tick();
   count.textContent='已辨认 '+foundCount()+' / 3 处';
   if(foundCount()===3){state.photoDone=true;state.stock++;say(roomStories.reveal('photo')+'　耗材 +1。')}
   else say(spots[i][3]);
 }
 const buttons=spots.map(([x,y,label],i)=>{
   const b=document.createElement('button');b.type='button';b.className='print-detail';b.style.left=x+'%';b.style.top=y+'%';
   b.setAttribute('aria-label','观察'+label);b.setAttribute('aria-pressed',String(!!state.photoSpots[i]));b.classList.toggle('found',!!state.photoSpots[i]);b.onclick=()=>note(i);stage.append(b);return b
 });
 function inspectAt(e){
   const r=stage.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
   lens.hidden=false;lens.style.left=x+'px';lens.style.top=y+'px';lens.style.backgroundSize=(r.width*2)+'px '+(r.height*2)+'px';
   lens.style.backgroundPosition=(lens.clientWidth/2-x*2)+'px '+(lens.clientHeight/2-y*2)+'px';
   spots.forEach(([sx,sy],i)=>{if(Math.hypot(x-r.width*sx/100,y-r.height*sy/100)<23)note(i)});
 }
 stage.onpointerdown=e=>{if(!e.isPrimary)return;stage.setPointerCapture(e.pointerId);inspectAt(e)};
 stage.onpointermove=e=>{if(e.isPrimary&&(stage.hasPointerCapture(e.pointerId)||e.pointerType==='mouse'))inspectAt(e)};
 stage.onlostpointercapture=stage.onpointerleave=()=>{lens.hidden=true};
 count.textContent='已辨认 '+foundCount()+' / 3 处 · 轻点或拖动放大镜';
 if(state.photoDone)say(roomStories.reveal('photo'));
 backToRoom();
}
function glassScene(){
 markSeen('glass');
 const area=scene('透光板',storyText('workroom.glassIntro'));
 area.classList.add('scene-glass');
 area.innerHTML='<div class="glass-stage"><div class="glass-pane'+(state.parts.glass?' lifted':'')+'"></div></div><p class="tiny">点一下，掀起透光板</p>';
 area.querySelector('.glass-pane').onclick=()=>{
  if(state.parts.glass){say(storyText('workroom.glassEmpty'));return}
  state.parts.glass=true;state.stock++;tick();
  area.querySelector('.glass-pane').classList.add('lifted');
  say(storyText('workroom.glassResult')+'　耗材 +1。');
 };
 backToRoom();
}
function registryScene(){
 markSeen('books');
 const area=scene('寄存簿',storyText('storeroom.registryIntro'));
 area.classList.add('scene-ledger');
 area.innerHTML='<div class="ledger-stage"><div class="ledger-book"><div class="ledger-page"><b></b><br><span></span></div></div></div>';
 area.querySelector('.ledger-page b').textContent=storyText('storeroom.registryHead');
 area.querySelector('.ledger-page span').textContent=storyText('storeroom.registryBody');
 if(!state.parts.needle)action('翻开夹层',()=>{
  state.parts.needle=true;state.stock++;tick();
  $('.actions').replaceChildren();
  say(storyText('storeroom.registryResult')+'　耗材 +1。');
  action('收起钢针',()=>say(storyText('storeroom.registryPutAway')));
  backToRoom();
 });
 else say(storyText('storeroom.registryEmpty'));
 backToRoom();
}
function collect(i){
 if(!state.bag.includes(i))state.bag.push(i);
 visit(2,'遗物已放在工作台。');startJob(i)
}
const jobIntro={
 get 0(){return storyText('watch.intro')},
 get 1(){return storyText('mirror.intro')},
 get 2(){return storyText('letter.intro')},
 get 3(){return storyText('disc.intro')},
 get 4(){return storyText('camera.intro')},
 get 5(){return storyText('plate.intro')}
};
function jobEntry(id){
 const done=state.jobs[id];
 say(done?storyText(done):jobIntro[id]);
 if(!done)action('带到工作台 · '+titles[id],()=>collect(id))
}
const flavor={
 get clock(){return storyText('storeroom.clock')},
 get books(){return storyText('workroom.notes')},
 get vase(){return storyText('storeroom.jar')},
 get tools(){return storyText('workroom.tweezers')},
 get lamp(){return storyText('workroom.light')},
 get tray(){return storyText('storeroom.tray')}
};
function inspect(i){
 const [key,title]=goods[room][i];
 roomStories.focusObject(shop);
 $('.actions').replaceChildren();
 if(room===0){
  if(key==='clock')return clockScene();
  if(key==='guest')return jobEntry(0);
  if(key==='abacus')return abacusScene();
  if(key==='vase')return vaseScene();
  if(key==='books')return ledgerScene();
  if(key==='lamp')return counterLampScene();
 }
 if(room===1){
  if(key==='mirror')return jobEntry(1);
  if(key==='lamp')return movingLampScene();
  if(key==='camera')return jobEntry(4);
  if(key==='vase')return shakeVaseScene();
  if(key==='photo')return photoScene();
  if(key==='disc')return jobEntry(3);
 }
 if(room===2){
  if(key==='glass')return glassScene();
  if(key==='tray'){
   say('绒布上放着你带回的遗物。');
   state.bag.filter(j=>!state.jobs[j]).forEach(j=>action(titles[j],()=>startJob(j)));
   return;
  }
  if(key==='box'){
   say('匣内耗材 '+state.stock+' 份。酒红绒布需两份。');
   if(state.stock>=2&&!state.velvet)action('换上酒红绒布',()=>{state.stock-=2;state.velvet=true;visit(2,'新绒布已铺在修复托盘上。')});
   return;
  }
 }
 if(room===3){
  if(key==='books')return registryScene();
  if(key==='box')return jobEntry(2);
  if(key==='plate')return jobEntry(5);
 }
 say(flavor[key]||title);
}
function startJob(i){if(i===1)return startSilverMirror();if(i>=3)return repairFind(i);n=i;s=work=light=0;offset=52;drag=null;back=ledger=false;ending='';shop.hidden=true;$('main').hidden=false;render();$('#number').textContent='帘后修复间';if(!$('#exitBench')){let b=document.createElement('button');b.id='exitBench';b.textContent='收起工具';b.onclick=()=>visit(2);$('main header').prepend(b)}}
function shopDeposit(){
 const id=n;
 if(!state.jobs[id]){state.jobs[id]=ending;state.stock++;window.roomStories?.reveal('job.'+id)}
 visit(0,storyText(ending)+'　已入账一份耗材。');
 action('继续逛店',()=>visit(0));guestArrival();
 if(Object.keys(state.jobs).length>=6)$('.caption').textContent+='　'+storyText('shop.dawn')
}
$('#archive').onclick=()=>{$('#records').textContent=Object.values(state.jobs).map(key=>storyText(key)).join(' ／ ')||'尚无已修遗物。';$('dialog').showModal()};
function applyVelvet(){shop.classList.toggle('velvet',!!state.velvet)}
new MutationObserver(applyVelvet).observe(shop,{childList:true});
 const restartNight=document.createElement('button');restartNight.textContent='重新开店';restartNight.onclick=()=>{if(!confirm('结束本次值夜，清空今晚的记录并从店门重新开始？'))return;
  $('dialog').close();
  state=newShopState();roomStories.reset();
  save.entries.length=0;save.supplies=0;
  n=s=work=light=room=0;offset=52;back=ledger=noticed=opening=false;ending='';drag=null;
  $('#records').replaceChildren();$('dialog .parts-status')?.remove();
  shop.hidden=false;door()};$('dialog').append(restartNight);
door();
const finds=[
 {endKey:'disc.end',min:16,max:78,target:33,unit:' 转'},
 {endKey:'camera.end',min:10,max:35,target:17,unit:' 分米'},
 {endKey:'plate.end',min:12,max:38,target:24,unit:' 厘'}
];
const kits=[
 {key:'disc',parts:['唱片外圈','唱针座','中心轴'],join:'装上钢针',test:'落针试听',get why(){return storyText('disc.tuning')}},
 {key:'camera',parts:['取景窗','镜片','焦环'],join:'卡入对焦屏',test:'按下快门',get why(){return storyText('camera.tuning')}},
 {key:'plate',parts:['左钉孔','铜牌边沿','右钉孔'],join:'安放铜钉',test:'拧紧验收',get why(){return storyText('plate.tuning')}}
];
function repairFind(id){
 const kit=kits[id-3],item=finds[id-3],slot=[[235,83],[180,130],[224,128]][id-3];
 const r={parts:[],assembled:false,value:item.min};
 r.clean??=[0,0,0];const spots=[[149,120],[185,144],[210,111]];
 visit(2);shop.querySelector('h1').textContent=titles[id];
 $('.actions').replaceChildren();action('收起工具',()=>visit(2,'工具收回匣里，遗物先留在托盘上。'));
 const table=$('.interior');table.className='repair-surface';
 table.innerHTML='<svg viewBox="0 0 360 252" aria-label="遗物修复操作台"><ellipse cx="180" cy="188" rx="111" ry="15" fill="#26221c"/><g transform="translate(180 130) scale(3)">'+art[kit.key]+'</g><g class="dust"></g><g class="socket"></g><g class="hand"></g><text x="180" y="235" text-anchor="middle" fill="#f1dfb8" class="readout"></text></svg>';
 const svg=table.querySelector('svg'),hint=$('.caption'),hand=svg.querySelector('.hand'),socket=svg.querySelector('.socket'),dust=svg.querySelector('.dust'),readout=svg.querySelector('.readout');
 let grip=null,phase='',travel=0;
 function moveTool(x,y){hand.setAttribute('transform','translate('+x+' '+y+')')}
 function display(){
 phase=r.parts.length<3?'clean':r.assembled?'tune':'fit';
 dust.innerHTML=spots.map(([x,y],i)=>r.parts.includes(kit.parts[i])?'':'<g opacity="'+(1-r.clean[i]/110)+'"><ellipse cx="'+x+'" cy="'+y+'" rx="15" ry="10" fill="#9d8a6b"/><circle cx="'+(x+5)+'" cy="'+(y-3)+'" r="4" fill="#665544"/></g>').join('');
 let clean=phase==='clean',fit=phase==='fit';
 hint.textContent=clean?'按住污斑来回擦拭，直到三处灰迹消失。':fit?'把左下角的'+['唱针','对焦屏','铜钉'][id-3]+'拖进发亮的虚线框。':kit.why+'　左右拖动下方横轴，对准金色目标刻线后松手。';
 hand.innerHTML=clean?'<path d="M-12 0l20-18 5 6-19 19z" fill="#c29b65"/><ellipse rx="11" ry="7" fill="#efe1c2"/>':fit?['<path d="M-15-7L12 7l-4 7" stroke="#d9be85" stroke-width="4" fill="none"/>','<rect x="-15" y="-11" width="30" height="22" fill="#9ec2bf" stroke="#e7d9ab"/>','<circle r="8" fill="#d4a65e"/><path d="M-5 0H5" stroke="#5a412b"/>'][id-3]:'';
 moveTool(47,190);socket.innerHTML=fit?'<circle cx="'+slot[0]+'" cy="'+slot[1]+'" r="17" fill="none" stroke="#f7dba2" stroke-width="2" stroke-dasharray="4 3"/>':'';
 if(phase==='tune'){const x=v=>42+276*(v-item.min)/(item.max-item.min);socket.innerHTML='<g transform="translate(180 130) rotate('+r.value*3+')"><circle r="24" fill="#574d3c" stroke="#d5bc87"/><path d="M0-20v9" stroke="#ffe1a2" stroke-width="4"/></g><path d="M42 200H318" stroke="#b2afa0" stroke-width="4"/><path d="M'+x(item.target)+' 185v29" stroke="#ffd07a" stroke-width="3"/><circle cx="'+x(r.value)+'" cy="200" r="8" fill="#fff1cf"/><text x="180" y="181" fill="#fff1cf" text-anchor="middle" font-size="12">← 左右拖动 →</text>'}
 readout.textContent=clean?'清洁 '+r.parts.length+' / 3':fit?'配件待装':r.value+item.unit;
 }
 function point(e){let p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return p}
 svg.onpointerdown=e=>{if(grip)return;let p=point(e);if(phase==='fit'&&Math.hypot(p.x-47,p.y-190)>32)return;let axis=phase==='tune'&&p.y>=178&&p.y<=226;if(phase==='tune'&&!axis&&Math.hypot(p.x-180,p.y-130)>49)return;grip={id:e.pointerId,p,initial:r.value,start:p.x,axis};travel=0;svg.setPointerCapture(e.pointerId);if(phase!=='tune')moveTool(p.x,p.y)};
 svg.onpointermove=e=>{if(grip?.id!==e.pointerId)return;let p=point(e),delta=Math.min(16,Math.hypot(p.x-grip.p.x,p.y-grip.p.y));travel+=delta;grip.p=p;
 if(phase==='clean'){spots.forEach(([x,y],i)=>{if(!r.parts.includes(kit.parts[i])&&Math.hypot(p.x-x,p.y-y)<20){r.clean[i]=Math.min(100,r.clean[i]+delta);if(r.clean[i]>=100)r.parts.push(kit.parts[i])}});display();if(phase!=='clean'){grip=null;return}}
 if(phase==='tune'){r.value=Math.max(item.min,Math.min(item.max,Math.round(grip.axis?item.min+(p.x-42)*(item.max-item.min)/276:grip.initial+(p.x-grip.start)/3)));display()}else moveTool(p.x,p.y)};
 svg.onpointerup=e=>{if(grip?.id!==e.pointerId)return;let p=point(e);grip=null;if(phase==='fit'&&Math.hypot(p.x-slot[0],p.y-slot[1])<21){r.assembled=true;tick()}else if(phase==='tune'&&travel>3&&r.value===item.target){n=id;ending=item.endKey;shopDeposit();return}display()};
 svg.onpointercancel=()=>{grip=null;display()};display()
}
function guestArrival(){
 let id=[2,3,4,5,1,0].find(j=>!state.jobs[j]);if(id===undefined)return;
 let message=[storyText('watch.arrival'),storyText('mirror.arrival'),storyText('letter.arrival'),storyText('disc.arrival'),storyText('camera.arrival'),storyText('plate.arrival')][id];
 let card=document.createElement('section');card.className='arrival';let text=document.createElement('p');text.textContent=message;let button=document.createElement('button');button.textContent='接待 · '+titles[id];button.onclick=()=>collect(id);card.append(text,button);$('.actions').after(card)
}
const guide=document.createElement('aside'),ring=document.createElement('i');guide.className='guide-note';ring.className='guide-ring';guide.hidden=ring.hidden=true;guide.innerHTML='<small>师傅的手记 · 首单指引</small><div></div><button>跳过指引</button>';document.body.append(guide,ring);
guide.querySelector('button').onclick=()=>{state.skipGuide=true;refreshGuide()};
let highlighted;
function refreshGuide(){
 let target,msg,pos;const control=(name)=>[...document.querySelectorAll('button')].find(b=>b.offsetWidth&&b.textContent===name);
 if(!state.skipGuide&&!state.jobs[0]&&!$('dialog').open&&!$('.mirror-table')){
 if(!shop.hidden&&$('.interior')){
 if(room!==0){target=null}
 else{target=control('带到工作台 · '+titles[0]);msg='把客人的怀表带到灯下。';if(!target){target=$('.p1');msg='点候客椅，听听这位客人的委托。'}}}
 else if(shop.hidden&&n===0){
 if(s===0){target=control(back?'检查红线':'翻看背盖');msg=back?'表壳右侧露出了一截线头。':'先翻到背面，看看表壳接缝。'}
 else if([1,2,4].includes(s)){target=canvas;pos=s===1?[.68,.59]:s===2?[.5,.54]:[.558,.58];msg=s===1?'按住光圈，向右拖开表盖 →':s===2?'按住齿轮，来回拨动，直到找到卡点。':'按住固定夹，慢慢向上拖 ↑'}
 else{target=control(s===3?'松开固定夹':'送客 · 记账');msg=s===3?'想留下整根红线，就松开固定夹。也可以剪断它。':'怀表修好了。送客记账，完成第一单。'}}
 }
 if(highlighted!==target){highlighted?.classList.remove('guide-target');if(target&&!pos)target.classList.add('guide-target');highlighted=target}
 guide.hidden=!target;ring.hidden=!pos;if(!target)return;
 let r=target.getBoundingClientRect(),x=r.left+r.width*(pos?.[0]??.5),y=r.top+r.height*(pos?.[1]??.5);if(pos){ring.style.left=x+'px';ring.style.top=y+'px'}
 guide.querySelector('div').textContent=msg;const w=guide.offsetWidth,h=guide.offsetHeight;let left=Math.max(6,Math.min(innerWidth-w-6,x-w/2));let above=(pos?y-24:r.top)-h-8;let topY=Math.max(6,Math.min(innerHeight-h-6,above>5?above:(pos?y+24:r.bottom)+8));const hd=shop.querySelector('header');if(!shop.hidden&&hd){const inter=shop.querySelector('.interior,.item-scene');topY=inter?Math.max(hd.getBoundingClientRect().bottom+4,inter.getBoundingClientRect().top+8):hd.getBoundingClientRect().bottom+6;left=innerWidth-w-8}guide.style.left=left+'px';guide.style.top=topY+'px'
}
let pendingGuide=false;function queueGuide(){if(pendingGuide)return;pendingGuide=true;requestAnimationFrame(()=>{pendingGuide=false;refreshGuide()})}
for(const el of [shop,$('main'),$('dialog')])new MutationObserver(queueGuide).observe(el,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open']});
window.addEventListener('resize',queueGuide);window.addEventListener('scroll',queueGuide,{passive:true});
