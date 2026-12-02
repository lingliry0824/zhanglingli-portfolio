'use strict';

function htmlText(value){
  return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function progressBar(amount,max){
  return '<div class="salon-progress" role="meter" aria-label="营业额目标" aria-valuenow="'+amount+'" aria-valuemax="'+max+'"><i style="width:'+Math.min(100,100*amount/max)+'%"></i></div>';
}
function renderGoal(){
  const goal=nextGoal(state.total);
  $('#goal-summary').innerHTML='<strong>'+goal.name+' · 奖 '+goal.bonus+' 金币</strong><span>营业额 '+state.total+' / '+goal.at+'</span>'+progressBar(state.total,goal.at);
}
function nailReference(o){
  return '<div class="nail-card" aria-label="五指目标款式">'+NAILS.map((n,i)=>{
    const charm=i===o.charmFinger?CHARMS[o.charm].glyph:'';
    const description=n.name+' '+COLORS[o.colors[i]].name+' '+PATTERNS[o.patterns[i]]+(charm?' '+CHARMS[o.charm].name:'');
    return '<span title="'+description+'" aria-label="'+description+'"><i class="sample-tip p'+o.patterns[i]+'" style="--color:'+COLORS[o.colors[i]].hex+'">'+charm+'</i>'+n.name+'</span>';
  }).join('')+'</div>';
}
function requirements(o){
  if(o.kind==='nail'){
    const main=COLORS[o.colors[2]].name;
    const accent=NAILS.filter((_,i)=>o.colors[i]!==o.colors[2]).map(n=>n.name);
    const patterned=NAILS.filter((_,i)=>o.patterns[i]>0).map(n=>n.name);
    const style=PATTERNS[Math.max(...o.patterns)];
    return [accent.length?main+'打底，'+accent.join('、')+'涂'+COLORS[o.colors[o.charmFinger]].name:'五指都涂'+main,
      ...(patterned.length?[(patterned.length===5?'五指':patterned.join('、'))+'印'+style]:[]),
      (o.charmFinger<0?'任选一指':NAILS[o.charmFinger].name)+'贴'+CHARMS[o.charm].name];
  }
  const req=[SCENTS[o.scent]+(o.kind==='hand'?'手霜':'浴盐')];
  if(o.kind==='foot')req.push('水温 '+o.temp+'°（'+(o.tolerance?'容差 ±'+o.tolerance+'°':'精准调温')+'）');
  req.push(o.areas+(o.kind==='foot'?' 处磨砂完整':' 处手霜推匀'),o.presses+' 次按压命中绿区');
  return req;
}
function renderOrder(){
  const o=currentOrder(),c=CLIENTS[o.customer];
  $('#order-no').textContent='NO. '+String(state.served+1).padStart(3,'0');
  $('#portrait').src='assets/'+c.portrait+'.webp';
  $('#customer').textContent=c.name;$('#customer-role').textContent=c.role+' · '+LEVELS[o.level];
  $('#wish').textContent='“'+o.wish+'”';
  const detail=requirements(o).join('；');
  $('#tags').innerHTML='<div class="brief-top"><span class="difficulty">'+LEVELS[o.level]+'</span><strong class="fine">'+o.title+'</strong></div>'+
    (o.kind==='nail'?nailReference(o):'')+'<div class="brief"><p>'+detail+'</p><details><summary>星级与小费 · 最高 +'+o.tipMax+'</summary>'+
    '<p>满分 100。达到 35 / 60 / 80 / 100 分分别得 2 / 3 / 4 / 5 星，35 分以下得 1 星。</p><p>'+
    (o.kind==='nail'?(o.level<2?'配色 65 分，饰品 35 分。':'配色 40 分，款式 30 分，饰品 30 分。'):o.kind==='foot'?'浴盐 20 分，水温 25 分，磨砂 25 分，按摩 30 分。':'香型 30 分，涂抹 35 分，按摩 35 分。')+
    '</p><p>1 至 5 星小费分别为 '+[0,.22,.48,.74,1].map(f=>Math.round(f*o.tipMax)).join(' / ')+' 金币。</p></details></div>';
  $('#fee').textContent=(o.fee+equipmentFee(o))+' 金币';
}
$('#service-picker').addEventListener('click',event=>{
  const lane=event.target.closest('[data-lane]')?.dataset.lane;
  if(!Object.hasOwn(SERVICES,lane)||state.receipt||lane===state.lane)return;
  bench.close();spaBench.stop();zoom(false);
  state.lane=lane;save();renderStudio();salonSound.cue('pick');
});
function settleOrder(){
  if(state.receipt)return;
  const o=currentOrder(),isNail=o.kind==='nail';
  if(isNail?(state.active.stage!==2||!canAdvance()):!spaBench.finished())return;
  const care=state.care[o.kind], report=evaluateOrder(o,state.active.nails,care);
  const surcharge=equipmentFee(o), pay=o.fee+surcharge+report.tip;
  const goals=crossedGoals(state.total,state.total+pay), award=goals.reduce((s,g)=>s+g.bonus,0);
  const w={id:state.served+1,kind:o.kind,serial:o.serial,customer:o.customer,title:o.title,level:o.level,
    pay,tip:report.tip,stars:report.stars,score:report.score,parts:report.parts,fee:o.fee,surcharge,
    goals:goals.map(g=>g.at),award,walletBefore:state.balance,walletAfter:state.balance+pay+award,turnover:state.total+pay};
  if(isNail){w.nails=state.active.nails.map(n=>({...n}));w.pearl=state.upgrades.includes(1);state.active=service();}
  else {w.scent=care.scent;state.care[o.kind]=newCare();}
  state.balance=w.walletAfter;state.total=w.turnover;state.served++;state.counts[o.kind]++;
  state.works.push(w);state.works=state.works.slice(-36);state.receipt=true;
  save();renderHeader();salonSound.cue('coins');openReceipt(w,true);
}
function workCustomer(w){return CLIENTS[w.customer]||client(w.id-1);}
function printWork(w){
  if(w.kind!=='hand'&&w.kind!=='foot')return miniature();
  return '<div class="care-print" style="background-image:url(assets/'+(w.kind==='foot'?'footbath':'worktable')+'.webp)"><span>'+SERVICES[w.kind]+' · '+(SCENTS[w.scent]||SCENTS[0])+'</span></div>';
}
function openReceipt(w,settled){
  const c=workCustomer(w), name=w.title||'专属美甲';
  const old=!Array.isArray(w.parts);
  const lines=old?'':w.parts.map(p=>'<li><span>'+htmlText(p.label)+' · '+htmlText(p.detail)+'</span><b>'+Number(p.points)+' / '+Number(p.weight)+'</b></li>').join('');
  const delta=old?0:Number(w.award)||0;
  const reward=delta?'<div class="goal-award">营业额达成 '+w.goals.map(Number).join('、')+' 金币 · 额外奖励 +'+delta+'</div>':'';
  const subtitles=['','下次可以再对照一下我的心愿。','有些细节还想再调整一下。','谢谢，今天的体验挺舒服。','很喜欢，已经很接近我想要的样子了。','每个细节都合心意，下次还来！'];
  const g=nextGoal(w.turnover||state.total);
  const nextLevel=old?0:makeOrder(w.kind,w.serial+1).level;
  const levelUp=!old&&nextLevel>w.level?'<div class="new-level">'+SERVICES[w.kind]+'已解锁'+LEVELS[nextLevel]+' · '+
    (w.kind==='nail'?['','指定跳色指','全手款式模板','双指独立设计'][nextLevel]:'增加护理点位，收紧力度区间')+'</div>':'';
  $('#dialog-content').innerHTML='<div class="receipt"><div class="stars" aria-label="'+w.stars+'星">'+('★'.repeat(w.stars))+('☆'.repeat(5-w.stars))+'</div><h2>'+htmlText(name)+(settled?' · 已收款':'')+'</h2><p>'+c.name+'：“'+subtitles[w.stars]+'”</p>'+printWork(w)+
    (lines?'<ul class="score-lines">'+lines+'</ul>':'')+
    '<div class="money"><i class="coin mini">✦</i> +<span id="paid-amount">'+(w.pay+delta)+'</span> 金币</div>'+
    (old?'<p>心愿小费 '+(Number(w.tip)||0)+' 金币</p>':'<div class="payout-row"><span>服务 '+w.fee+' + 设备 '+w.surcharge+'</span><b>'+w.stars+' 星小费 +'+w.tip+'</b></div>'+reward+
      '<div class="payout-row"><span>收款前后余额</span><b>'+w.walletBefore+' → '+w.walletAfter+'</b></div><p>距「'+g.name+'」还差 '+(g.at-w.turnover)+' 营业额</p>'+progressBar(w.turnover,g.at)+levelUp)+
    '<button class="primary" id="dismiss">'+(settled?'接待下一位顾客':'返回作品册')+'</button></div>';
  const canvas=$('#dialog-content canvas');if(canvas)drawNails(canvas,w.nails,w.pearl);
  modalKind=settled?'settled':'artwork';if(!$('#dialog').open)$('#dialog').showModal();$('#dismiss').onclick=dismissDialog;
  if(settled)document.dispatchEvent(new Event('salon:settled'));
  if(settled&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const amount=$('#paid-amount'), start=performance.now(), total=w.pay+delta;
    function count(now){
      if(!amount.isConnected)return;
      const elapsed=Math.min(1,(now-start)/480);
      amount.textContent=Math.round(total*(1-(1-elapsed)**3));
      if(elapsed<1)requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
  }
}
function renderShop(){
  const goal=nextGoal(state.total);
  const stats=[['可用金币',state.balance],['累计营业额',state.total],['接待顾客',state.served+' 位']];
  $('#shop').innerHTML='<div class="stats">'+stats.map(([k,v])=>'<div class="stat"><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'+
    '<section class="view-card goal-section"><h2>经营目标</h2><p class="spa-note">距「'+goal.name+'」还差 '+(goal.at-state.total)+' 营业额，达标即得 '+goal.bonus+' 金币。</p>'+progressBar(state.total,goal.at)+
    GOALS.map(g=>'<div class="goal-item"><b>'+g.name+'</b><span>'+g.at+' 营业额 · 奖 '+g.bonus+'</span><strong>'+(state.total>=g.at?'已达成':'未达成')+'</strong></div>').join('')+'</section>'+
    '<section class="view-card"><h2>升级小店</h2>'+UPGRADES.map((u,i)=>{
      const owned=state.upgrades.includes(i),short=Math.max(0,u.cost-state.balance);
      return '<div class="shop-item"><span class="step-icon">'+icon(u.icon)+'</span><div><h3>'+u.name+'</h3><p>'+u.desc+(short&&!owned?' 还差 '+short+' 金币。':'')+'</p></div><button class="primary" data-buy="'+i+'" '+(owned||short?'disabled':'')+'>'+(owned?'已购入':u.cost+' 金币')+'</button></div>';
    }).join('')+'</section>';
}
function renderAlbum(){
  if(!state.works.length){
    $('#album').innerHTML='<section class="view-card empty">'+icon('album')+'<h2>第一份服务记录，留给你</h2><p>完成一单后，可以在这里翻看成品、评分和收入。</p><button class="primary" data-return>去工作台</button></section>';return;
  }
  const works=[...state.works].reverse();
  $('#album').innerHTML='<div class="album-grid">'+works.map(w=>'<button class="album-card" data-work="'+w.id+'">'+printWork(w)+'<span class="album-caption"><b>'+workCustomer(w).name+' · '+(SERVICES[w.kind]||'美甲设计')+'</b><small>'+w.stars+' 星 · '+w.pay+' 金币</small></span></button>').join('')+'</div>';
  $('#album').querySelectorAll('.album-card').forEach((el,i)=>{const canvas=el.querySelector('canvas');if(canvas)drawNails(canvas,works[i].nails,works[i].pearl);});
}
