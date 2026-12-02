'use strict';

const $ = selector => document.querySelector(selector);
const paths = {
  hand:'<path d="M7.5 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v6c0 4.7-2.7 7-6.4 7-2.7 0-4.5-1.4-6.1-3.4l-3-4.2a1.6 1.6 0 0 1 2.4-2.1l2.1 2.3"/>',
  store:'<path d="m4 4-2 6c0 2 3 3 5 1 2 2 4 2 5 0 2 2 4 2 5 0 2 2 5 1 5-1l-2-6H4Zm0 9v7h16v-7M9 20v-5h6v5M8 5l-1 6m9-6 1 6"/>',
  album:'<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 4V2m8 2V2M7 16l4-4 3 3 2-2 2 3"/><circle cx="15" cy="9" r="1"/>',
  sound:'<path d="M4 9h4l5-4v14l-5-4H4Zm12-1c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>',
  mute:'<path d="M4 9h4l5-4v14l-5-4H4Zm13 1 5 5m0-5-5 5"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/>',
  expand:'<path d="M14 4h6v6m0-6-6 6M10 20H4v-6m0 6 6-6"/>',
  close:'<path d="m6 6 12 12m0-12L6 18"/>',
  tap:'<path d="M8 6a4 4 0 0 1 8 0m-5 8V7a1.4 1.4 0 0 1 2.8 0v4.5l3.2.5c1.9.3 2.6 1.6 2.3 3.5l-.6 3.3c-.2 1.2-1 2-2.2 2h-4c-1.3 0-2.2-.6-3.1-1.9L6 14.2c-.9-1.5.9-2.8 2-1.7l3 3"/>',
  tray:'<rect x="3" y="9" width="18" height="11" rx="3"/><path d="M8 9V7a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13c5 2 13 2 18 0m-10 1h2"/>',
  heartnote:'<rect x="4" y="4" width="16" height="17" rx="3"/><path d="M8 2v4m8-4v4m-4 11-3.6-3.4c-2-2 .7-5 3.6-2.3 2.9-2.7 5.6.3 3.6 2.3Z"/>',
  list:'<path d="M9 6h11M9 12h11M9 18h11m-16-12 .8.8L6 4.8M4 12l.8.8L6 10.8M4 18l.8.8L6 16.8"/>',
  file:'<path d="m4 16 12-12a2.8 2.8 0 0 1 4 4L8 20a2.8 2.8 0 0 1-4-4Zm10-9 3 3M6 16l2 2"/>',
  polish:'<path d="M9 3h6v6H9zM8 11h8c2 0 3 1 3 3v5c0 1.5-1 2-2.5 2h-9C6 21 5 20.5 5 19v-5c0-2 1-3 3-3Zm1 4v2"/>',
  sparkle:'<path d="m10 3 1.7 5.3L17 10l-5.3 1.7L10 17l-1.7-5.3L3 10l5.3-1.7ZM18 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>',
  check:'<path d="m5 12 4 4L19 6"/>', lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  heart:'<path d="M12 20c-3-2.4-9-7-9-11a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 4-6 8.6-9 11Z"/>'
};
function icon(name){return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">'+paths[name]+'</svg>';}
document.querySelectorAll('[data-icon]').forEach(node=>node.replaceWith(document.createRange().createContextualFragment(icon(node.dataset.icon))));

const PREP = [
  {name:'修形锉',action:'修形',desc:'修整甲缘',asset:'file'},
  {name:'清洁刷',action:'清洁',desc:'拂去浮尘',asset:'brush'},
  {name:'抛光块',action:'抛光',desc:'磨亮甲面',asset:'buffer'}
];
const COLORS = [
  {name:'奶莓粉',hex:'#EC92AB'},{name:'香芋紫',hex:'#B49AD8'},{name:'蜜桃橘',hex:'#F3AC85'},
  {name:'薄荷绿',hex:'#91C7B0'},{name:'雾霾蓝',hex:'#8EB5D6'},{name:'樱桃红',hex:'#C44E6B'}
];
const CHARMS = [
  {name:'爱心',glyph:'♥'},{name:'星芒',glyph:'✦'},{name:'小花',glyph:'✿'},{name:'珍珠',glyph:'●'},
  {name:'水晶',glyph:'◆'}
];
const CLIENTS=[
  {name:'小桃',role:'花店店员',portrait:'peach',color:0,charm:0,fee:55,wish:'想要草莓牛奶一样的粉色，再点缀一颗小爱心，去约会刚刚好！'},
  {name:'茉莉',role:'插画师',portrait:'mint',color:3,charm:2,fee:62,wish:'画展要开幕了！想把春天戴在手上，薄荷绿配一朵小花就很美。'},
  {name:'阿澄',role:'独立摄影师',portrait:'iris',color:1,charm:1,fee:68,wish:'今晚想拍一组夜景。选淡淡的香芋紫，再加一点星光吧。'},
  {name:'小桃',role:'花店店员',portrait:'peach',color:2,charm:3,fee:60,wish:'周末要去野餐，蜜桃橘和一颗小珍珠，一定很配我的裙子。'},
  {name:'茉莉',role:'插画师',portrait:'mint',color:4,charm:1,fee:65,wish:'想试试雾霾蓝，像傍晚的天空那样，再留一颗星星在指尖。'},
  {name:'阿澄',role:'独立摄影师',portrait:'iris',color:5,charm:0,fee:70,wish:'这次想要亮眼的樱桃红，配上爱心，拍照时也能看到。'}
];
const UPGRADES=[
  {name:'定制护手香氛',desc:'每单增加 10 金币护理费。',cost:110,icon:'heart',fee:10},
  {name:'珠光封层',desc:'甲油自带细闪，每单增加 8 金币。',cost:150,icon:'sparkle',fee:8},
  {name:'水晶饰品盒',desc:'解锁水晶饰品，每单增加 6 金币。',cost:130,icon:'tray',fee:6},
  {name:'恒温足浴盆',desc:'足浴时可一键调至客人指定的温度，每次足浴加收 12 金币。',cost:180,icon:'sun',fee:12,services:['foot']},
  {name:'云绒按摩垫',desc:'手护、足护按准力度更容易，每次护理加收 15 金币。',cost:260,icon:'hand',fee:15,services:['hand','foot']}
];
const STAGES=['前置护理','涂甲油','加装饰'];
const NAILS=[
  {name:'小指',x:425,y:342,angle:-17,d:'M401 330 C396 313 403 302 415 301 C426 300 435 310 440 325 L452 361 Q455 374 443 380 Q426 389 416 377 Q409 363 401 330Z'},
  {name:'无名指',x:599,y:173,angle:-4,d:'M572 157 C571 138 581 125 595 124 C613 122 622 137 624 155 L626 196 Q626 218 608 221 Q585 226 578 211 Q573 193 572 157Z'},
  {name:'中指',x:766,y:113,angle:1,d:'M741 94 C743 74 752 61 768 61 C786 61 793 77 794 97 L792 141 Q790 161 776 163 Q757 168 745 158 Q737 152 739 130Z'},
  {name:'食指',x:935,y:181,angle:12,d:'M918 159 C922 140 931 132 944 134 C958 135 965 149 963 165 L954 208 Q951 225 938 226 Q919 228 908 216 Q905 211 909 194Z'},
  {name:'拇指',x:1102,y:526,angle:31,d:'M1098 494 Q1111 478 1124 481 Q1143 484 1137 503 Q1132 524 1113 554 L1094 578 Q1076 570 1066 557 Q1061 550 1068 538Z'}
];
NAILS.forEach(n=>n.path=new Path2D(n.d));
const KEY='nail-atelier-v1';
const validInt=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const nail=()=>({prep:0,color:-1,charm:-1});
const service=()=>({stage:0,selected:0,nails:Array.from({length:5},nail)});
const initial=()=>({balance:80,total:0,served:0,upgrades:[],works:[],active:service(),sound:true,receipt:false,
  lane:'nail',counts:{nail:0,hand:0,foot:0},care:{hand:newCare(),foot:newCare()}});
function validNails(v){return Array.isArray(v)&&v.length===5&&v.every(n=>n&&validInt(n.prep,0,7)&&validInt(n.color,-1,5)&&validInt(n.charm,-1,4));}
function readState(){
  try{
    const s=JSON.parse(localStorage.getItem(KEY));
    if(!s||!validInt(s.balance,0,1e9)||!validInt(s.served,0,1e7)||!validInt(s.total,0,1e9)||!Array.isArray(s.works)||!Array.isArray(s.upgrades))return initial();
    s.upgrades=[...new Set(s.upgrades.filter(i=>validInt(i,0,UPGRADES.length-1)))];
    s.works=s.works.filter(w=>w&&validInt(w.id,1,s.served)&&validInt(w.stars,1,5)&&validInt(w.pay,0,999)&&
      ((w.kind==='foot'||w.kind==='hand')?validInt(w.serial,0,s.served):validNails(w.nails))).slice(-36);
    const oldSave=!s.counts;
    if(!s.counts||!Object.keys(SERVICES).every(k=>validInt(s.counts[k],0,s.served)))s.counts={nail:s.served,hand:0,foot:0};
    if(!Object.hasOwn(SERVICES,s.lane))s.lane='nail';
    s.care={hand:restoreCare(s.care?.hand),foot:restoreCare(s.care?.foot)};
    const a=s.active;
    if(!a||!validInt(a.stage,0,2)||!validNails(a.nails)||(a.stage>0&&!a.nails.every(n=>n.prep===7))||(a.stage===2&&!a.nails.every(n=>n.color>=0)))s.active=service();
    s.active.nails.forEach(nailSurface.normalize);
    if(oldSave && (s.active.stage>0||s.active.nails.some(n=>n.prep||n.filed||n.dusted||n.polished?.length)))s.active.legacy=true;
    s.works.forEach(work=>{
      if(Array.isArray(work.nails))work.nails.forEach(nailSurface.normalize);
      if(!Array.isArray(work.parts))return;
      const moneyFields=['tip','fee','surcharge','award','turnover','walletBefore','walletAfter'];
      const validReceipt=Object.hasOwn(SERVICES,work.kind)&&validInt(work.serial,0,s.served)&&
        moneyFields.every(k=>validInt(work[k],0,1e9))&&Array.isArray(work.goals)&&
        work.goals.every(g=>validInt(g,0,1e9))&&work.parts.every(p=>p&&validInt(p.points,0,100)&&validInt(p.weight,1,100));
      if(!validReceipt){delete work.parts;delete work.award;}
    });
    const max=[2,5,8][s.active.stage];
    if(!validInt(s.active.selected,s.active.stage===2?-1:0,max)||(s.active.stage===2&&s.active.selected===4&&!s.upgrades.includes(2)))s.active.selected=0;
    s.receipt=Boolean(s.receipt&&s.works.at(-1)?.id===s.served);s.sound=s.sound!==false;return s;
  }catch{return initial();}
}
let state=readState(),view='studio',timer,modalKind='';
const client=(index=state.served)=>CLIENTS[index%CLIENTS.length];
const daily=n=>Math.floor(n/3)+1;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{message('当前浏览器未能保存进度，请在此页继续游玩。');}}
function message(text){const t=$('#toast');t.textContent=text;t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),1900);}
function drawCharm(ctx,id){
  ctx.save();ctx.lineWidth=1.8;ctx.strokeStyle='#8d586b';ctx.fillStyle='#fff3f3';ctx.shadowColor='#9f5f7280';ctx.shadowBlur=2;ctx.shadowOffsetY=1.5;
  if(id===0){const h=new Path2D('M0 13C-4 9-17 2-15-6C-13-15-4-15 0-8C6-16 15-12 15-5C15 2 6 9 0 13Z');ctx.fill(h);ctx.stroke(h);}
  if(id===1){const s=new Path2D('M0-17Q2-4 13 0Q2 3 0 16Q-2 3-13 0Q-2-3 0-17Z');ctx.fillStyle='#ffe8a0';ctx.fill(s);ctx.strokeStyle='#b48354';ctx.stroke(s);}
  if(id===2){for(let p=0;p<5;p++){ctx.save();ctx.rotate(p*Math.PI*2/5);ctx.beginPath();ctx.ellipse(0,-8,5.2,8,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();}ctx.beginPath();ctx.fillStyle='#f7cf6b';ctx.arc(0,0,4.5,0,Math.PI*2);ctx.fill();}
  if(id===3){const g=ctx.createRadialGradient(-3,-4,1,1,1,12);g.addColorStop(0,'white');g.addColorStop(.5,'#fff3e4');g.addColorStop(1,'#bd91b1');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fill();ctx.stroke();}
  if(id===4){const diamond=new Path2D('M0-14 12 0 0 14-12 0Z');ctx.fillStyle='#d9f0fa';ctx.fill(diamond);ctx.stroke(diamond);ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(1,-9);ctx.lineTo(3,5);ctx.strokeStyle='white';ctx.stroke();}
  ctx.restore();
}
function drawNails(canvas,nails,pearl,prepTool=null){
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();ctx.scale(canvas.width/1536,canvas.height/1024);
  nails.forEach((v,i)=>{
    const n=NAILS[i];
    nailSurface.draw(ctx,v,i,pearl);
    if(prepTool!==null&&(v.prep&(1<<prepTool))){ctx.save();ctx.translate(n.x+31,n.y+33);ctx.fillStyle='#fffdf4';ctx.strokeStyle='#a77caf';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-1,5);ctx.lineTo(7,-5);ctx.stroke();ctx.restore();}
  });ctx.restore();
}
function countForTool(id){return state.active.nails.filter(n=>n.prep&(1<<id)).length;}
function painted(){return state.active.nails.filter(n=>n.color>=0&&!n.coat).length;}
function canAdvance(){const a=state.active;return a.stage===0?a.nails.every(n=>n.prep===7):a.stage===1?painted()===5:true;}
function renderHeader(){
  renderGoal();
  $('#balance').textContent=state.balance.toLocaleString('zh-CN');$('#day').textContent=daily(state.served);
  $('#sound').innerHTML=icon(state.sound?'sound':'mute');$('#sound').setAttribute('aria-pressed',String(state.sound));$('#sound').title=state.sound?'关闭音效':'开启音效';
}
function renderTools(){
  const a=state.active;
  $('#finish-switch').hidden=a.stage!==2;
  $('#finish-switch').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.mode==='pattern')===(a.selected>=5))));
  if(a.stage===2&&a.selected>=5){
    $('#tray-title').textContent='款式模板';$('#tools').className='tools charms';$('#tools').style.gridTemplateColumns='repeat(4,minmax(0,1fr))';
    $('#tools').innerHTML=PATTERNS.map((name,i)=>'<button class="tool" data-tool="'+(i+5)+'"><i class="sample-tip pattern-token p'+i+'"></i><strong>'+name+'</strong></button>').join('');return;
  }
  const collections=[PREP,COLORS,state.upgrades.includes(2)?CHARMS:CHARMS.slice(0,4)];
  $('#tools').className='tools '+['','palette','charms'][a.stage];$('#tray-title').textContent=['工具托盘','甲油色卡','饰品托盘'][a.stage];
  $('#tools').innerHTML=collections[a.stage].map((item,i)=>{
    let preview;
    if(a.stage===0)preview='<img alt="" src="assets/'+item.asset+'.webp"><span><strong>'+item.name+'</strong><small>'+item.desc+'</small></span>';
    if(a.stage===1)preview='<i class="swatch" style="--sw:'+item.hex+'"></i><strong>'+item.name+'</strong>';
    if(a.stage===2)preview='<i class="charm-sample">'+item.glyph+'</i><strong>'+item.name+'</strong>';
    return '<button class="tool" data-tool="'+i+'" aria-label="'+item.name+'">'+preview+'</button>';
  }).join('');
  if(a.stage===2)$('#tools').insertAdjacentHTML('beforeend','<button class="tool" data-tool="-1" aria-label="移除饰品"><i class="charm-sample">∅</i><strong>移除</strong></button>');
  if(a.stage===2)$('#tools').style.gridTemplateColumns='repeat('+($('#tools').children.length)+',minmax(0,1fr))';else $('#tools').style.removeProperty('grid-template-columns');
}
function renderProgress(){
  if(state.lane!=='nail')return;
  const a=state.active,sel=a.selected;
  const finishedTools=PREP.filter((_,i)=>countForTool(i)===5).length;
  const decorated=a.nails.filter(n=>n.charm>=0).length;
  const guide=['点选一枚指甲，进入护理特写','点选指甲，用甲油刷上色',sel>=5?'点选指甲，试印款式模板':'点选指甲，摆放饰品'][a.stage];
  $('#gesture').textContent=guide;
  const finishCount=sel>=5?'已印花 · '+a.nails.filter(n=>n.pattern>0).length:'已贴饰 · '+decorated;
  $('#tray-meta').textContent=[(PREP[sel]?.action||'')+'进度 · '+countForTool(sel)+' / 5 指','上色进度 · '+painted()+' / 5 指',finishCount+' / 5 指'][a.stage];
  document.querySelectorAll('[data-tool]').forEach(el=>{const active=Number(el.dataset.tool)===sel;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));});
  $('#step-count').textContent='0'+(a.stage+1)+' / 03';
  const details=[finishedTools===3?'五指护理已完成':'修形、清洁、抛光 · '+finishedTools+'/3',a.stage>=1?'已上色 '+painted()+' / 5 指':'为五枚指甲挑选颜色',a.stage===2?'已装饰 '+decorated+' 指，可保留纯色':'贴上心仪的指尖饰品'];
  $('#steps').innerHTML=STAGES.map((name,i)=>'<li class="'+(i===a.stage?'current':i<a.stage?'done':'')+'"><span class="step-icon">'+icon(i<a.stage?'check':['file','polish','sparkle'][i])+'</span><div class="step-body"><div class="step-top"><strong>'+name+'</strong>'+(i===a.stage?'<em>进行中</em>':'')+'</div><small>'+details[i]+'</small></div></li>').join('');
  const next=$('#next');next.disabled=!canAdvance();next.innerHTML=icon(next.disabled?'lock':a.stage===2?'check':'sparkle')+['下一步 · 涂甲油','下一步 · 加装饰','完成美甲并结算'][a.stage];
  for(const el of $('#targets').children){const i=Number(el.dataset.nail),n=a.nails[i];el.setAttribute('aria-label',NAILS[i].name+'，'+(a.stage===0?(n.prep&(1<<sel)?'已':'待')+PREP[sel].action:(n.color<0?'未上色':COLORS[n.color].name)+(n.charm<0?'':'，'+CHARMS[n.charm].name)));}
  drawNails($('#paint'),a.nails,state.upgrades.includes(1),a.stage===0?sel:null);
  bench.refresh();
}
$('#finish-switch').addEventListener('click',e=>{
  const mode=e.target.closest('[data-mode]');if(!mode)return;
  bench.release();state.active.selected=mode.dataset.mode==='pattern'?6:0;
  renderTools();renderProgress();save();salonSound.cue('pick');
});
function completedNail(stage, tool) {
  salonSound.cue(stage === 2 ? 'place' : 'done');
  if(stage === 0 && countForTool(tool) === 5) {
    const next = PREP.findIndex((_, j) => countForTool(j) < 5);
    if (next >= 0) {
      state.active.selected = next;
      message(PREP[tool].action+'完成，已换上'+PREP[next].name);
    } else message('五指护理完成，可以涂甲油了');
  }
  renderProgress();
  save();
}
NAILS.forEach((n, i) => {
  const button = document.createElement('button');
  button.className = 'hit';
  button.dataset.nail = i;
  button.style.left = n.x/1536*100+'%';
  button.style.top = n.y/1024*100+'%';
  button.style.width = '6.8%';
  button.style.height = '13%';
  button.addEventListener('click', () => bench.open(i));
  $('#targets').append(button);
});
$('#tools').addEventListener('click', event => {
  const button = event.target.closest('[data-tool]');
  if (!button) return;
  bench.release();
  state.active.selected = Number(button.dataset.tool);
  salonSound.cue(state.active.stage === 1 ? 'uncap' : 'pick');
  renderProgress();
  save();
});
function zoom(enabled){$('#table').classList.toggle('zoom',enabled);document.body.classList.toggle('zoomed',enabled);$('#expand').innerHTML=icon(enabled?'close':'expand');$('#expand').setAttribute('aria-label',enabled?'缩小操作区':'放大操作区');$('#expand').title=enabled?'缩小操作区':'放大操作区';}
$('#expand').onclick=()=>zoom(!$('#table').classList.contains('zoom'));
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('zoomed')){e.preventDefault();zoom(false);}});

$('#next').onclick=()=>{
  if(state.receipt)return;
  if(state.lane!=='nail'){spaBench.advance();return;}
  if(!canAdvance())return;
  bench.close();
  if(state.active.stage===2){settleOrder();return;}
  state.active.stage++;
  state.active.selected=0;
  renderTools();renderProgress();save();salonSound.cue('stage');
  if(matchMedia('(max-width:550px)').matches)$('#table').scrollIntoView({block:'start',behavior:'instant'});
};
function renderStudio(){
  const nailMode=state.lane==='nail';
  $('#nail-station').hidden=!nailMode;$('#spa-station').hidden=nailMode;
  $('#page-name').textContent=nailMode?'美甲工作台':SERVICES[state.lane]+'台';
  $('#page-sub').textContent=nailMode?VIEWS.studio[1]:state.lane==='foot'?'调好花盐浴，磨砂后为客人按揉足背。':'用温巾净手，将香氛手霜推匀，再做手背按摩。';
  document.querySelectorAll('[data-lane]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lane===state.lane)));
  renderOrder();
  if(nailMode){renderTools();renderProgress();}else spaBench.render();
}
function miniature(){return '<div class="art-mini"><canvas width="768" height="512" aria-hidden="true"></canvas></div>';}
function dismissDialog(){
  const continueService=modalKind==='settled';
  modalKind='';
  $('#dialog').close();
  if(!continueService)return;
  state.receipt=false;
  save();
  renderHeader();
  show('studio');
  if(location.hash&&location.hash!=='#studio')location.hash='studio';
  if(matchMedia('(max-width:550px)').matches)window.scrollTo(0,0);
}
$('#dialog').addEventListener('cancel',event=>{event.preventDefault();dismissDialog();});
$('#shop').addEventListener('click',e=>{const el=e.target.closest('[data-buy]');if(!el)return;const id=Number(el.dataset.buy),u=UPGRADES[id];if(!u||state.upgrades.includes(id)||state.balance<u.cost)return;state.balance-=u.cost;state.upgrades.push(id);save();renderHeader();renderShop();message('小店已购入'+u.name);salonSound.cue('coins');});
$('#album').addEventListener('click',e=>{if(e.target.closest('[data-return]')){location.hash='studio';return;}const id=Number(e.target.closest('[data-work]')?.dataset.work);const w=state.works.find(item=>item.id===id);if(w)openReceipt(w,false);});
const VIEWS={studio:['美甲工作台','选一枚指甲进入特写，亲手锉出甲形、扫去粉屑，再刷上颜色。'],shop:['我的小店','用服务赚到的金币添置用品，提高每单的收入。'],album:['作品册','查看最近 36 次美甲与护理的成品、星级和收入明细。']};
function show(id){
  if(!Object.hasOwn(VIEWS,id))id='studio';bench.close();spaBench.stop();view=id;zoom(false);$('#booking-strip').hidden=id!=='studio';
  Object.keys(VIEWS).forEach(v=>$('#'+v).hidden=v!==id);$('#page-name').textContent=VIEWS[id][0];$('#page-sub').textContent=VIEWS[id][1];
  document.querySelectorAll('[data-view]').forEach(el=>{const current=el.dataset.view===id;el.classList.toggle('active',current);if(current)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});
  if(id==='studio')renderStudio();if(id==='shop')renderShop();if(id==='album')renderAlbum();
}
document.querySelector('nav').addEventListener('click',e=>{const el=e.target.closest('[data-view]');if(el)location.hash=el.dataset.view;});
window.addEventListener('hashchange',()=>show(location.hash.slice(1)));
$('#sound').onclick=()=>{state.sound=!state.sound;save();renderHeader();if(state.sound)salonSound.cue('pick');else salonSound.quiet();};
document.addEventListener('visibilitychange',()=>{if(document.hidden){bench.release();spaBench.stop();salonSound.quiet();}});
window.addEventListener('storage',e=>{if(e.key!==KEY)return;bench.release(false);spaBench.stop(false);state=readState();if(!state.sound)salonSound.quiet();renderHeader();show(view);if(state.receipt)openReceipt(state.works.at(-1),true);else if(modalKind==='settled'){modalKind='';$('#dialog').close();}});
