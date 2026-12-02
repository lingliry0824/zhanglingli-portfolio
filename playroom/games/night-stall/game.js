const $ = (id) => document.getElementById(id);
const ui = {game:$("game"),items:$("items"),player:$("player"),score:$("score"),combo:$("combo"),time:$("time"),toast:$("toast"),order:$("order"),start:$("startPanel"),result:$("resultPanel"),revive:$("revivePanel"),finalScore:$("finalScore"),maxCombo:$("maxCombo"),coins:$("coins"),resultTitle:$("resultTitle"),day:$("day"),cash:$("cash"),stallLevel:$("stallLevel"),upgradeCost:$("upgradeCost"),upgradeButton:$("upgradeButton"),doubleButton:$("doubleButton")};

const AD_CONFIG={rewardedUnitId:window.TAP_REWARDED_AD_UNIT_ID||"1075469"};
const RewardedAd=(()=>{
  let ad=null,loaded=false,pendingResolve=null;
  const mockEnabled=new URLSearchParams(location.search).get("mockAds")==="1";

  function finish(watched){
    const resolve=pendingResolve;
    pendingResolve=null;
    loaded=false;
    resolve?.(watched);
  }

  function getAd(){
    if(ad)return ad;
    if(!window.tap?.createRewardedVideoAd||!AD_CONFIG.rewardedUnitId)return null;
    ad=window.tap.createRewardedVideoAd({adUnitId:AD_CONFIG.rewardedUnitId});
    ad.onLoad(()=>{loaded=true;console.info("激励视频广告加载完成")});
    ad.onError(err=>{console.error("激励视频广告错误",err);if(pendingResolve)finish(false)});
    ad.onClose(res=>finish(Boolean(res?.isEnded)));
    return ad;
  }

  async function show(placement){
    if(mockEnabled){
      console.info(`[rewarded-ad mock] ${placement}`);
      await new Promise(resolve=>setTimeout(resolve,650));
      return true;
    }
    if(pendingResolve)return false;
    const instance=getAd();
    if(!instance){showToast("广告功能尚未开通，请稍后再试");return false;}
    return new Promise(async resolve=>{
      pendingResolve=resolve;
      try{
        if(!loaded)await instance.load();
        await instance.show();
      }catch(err){
        console.error("激励视频广告展示失败",err);
        showToast("广告暂未准备好，请稍后再试");
        finish(false);
      }
    });
  }

  return{show};
})();
const FOOD=["🥬","🍅","🧀","🥓","🥚","🍗","🌽","🥔","🥩","🍤","🍄","🧅","🥖","🫑"],BAD=["🔥","🪨","🕷️","🧨"];
const RECIPES=[
  {name:"🍔 招牌汉堡",ingredients:["🥖","🥬","🥩","🧀"]},
  {name:"🌯 烤肉卷",ingredients:["🥖","🥩","🧅"]},
  {name:"🥗 田园沙拉",ingredients:["🥬","🍅","🌽","🫑"]},
  {name:"🍢 海鲜烤串",ingredients:["🍤","🫑","🧅"]},
  {name:"🥪 培根蛋堡",ingredients:["🥖","🥓","🥚","🧀"]},
  {name:"🍡 菌菇烤串",ingredients:["🍄","🧅","🫑"]},
  {name:"🍗 黄金鸡排",ingredients:["🍗","🥚","🥔"]}
];
const PLANS={steady:{cost:80,time:45,bad:.18},busy:{cost:160,time:60,bad:.22},festival:{cost:260,time:75,bad:.26}};
const LEVEL_RULES=[
  {name:"新手营业",description:"普通食材，熟悉配方"},
  {name:"夜市高峰",description:"后半程顾客加速",rush:true},
  {name:"神秘盲盒",description:"最后三分之一才揭晓",blind:true},
  {name:"大风天气",description:"食材下落时左右漂移",wind:true},
  {name:"盲盒大风夜",description:"盲盒揭晓前还会漂移",blind:true,wind:true},
  {name:"盲盒高峰夜",description:"盲盒与客流高峰同时出现",blind:true,rush:true},
  {name:"狂风高峰夜",description:"漂移食材，后半程加速",wind:true,rush:true},
  {name:"终极夜市",description:"三种机制同时出现",blind:true,wind:true,rush:true}
];
const meta=loadMeta();
const state={running:false,score:0,goal:180,combo:0,maxCombo:0,time:45,duration:45,last:0,spawnAt:0,items:[],playerX:50,revived:false,doubled:false,raf:0,plan:"steady",recipe:null,collected:[],profit:0,settled:false,passed:false,rule:LEVEL_RULES[0]};

function loadMeta(){try{return {...{day:1,cash:800,level:1,best:0},...JSON.parse(localStorage.getItem("midnight-stall")||"{}")}}catch{return{day:1,cash:800,level:1,best:0}}}
function saveMeta(){localStorage.setItem("midnight-stall",JSON.stringify(meta))}
function upgradeCost(){return 500*meta.level}
function levelGoal(){const growth=Math.min(meta.day-1,12),late=Math.max(0,meta.day-13);return Math.round((180*Math.pow(1.16,growth)+late*120)/10)*10}
function currentRule(){return LEVEL_RULES[(meta.day-1)%LEVEL_RULES.length]}
function renderMeta(){const rule=currentRule();ui.day.textContent=meta.day;ui.cash.textContent=`¥${meta.cash}`;ui.stallLevel.textContent=`Lv.${meta.level}`;ui.upgradeCost.textContent=upgradeCost();$("startButton").textContent=`备货并出摊 · 目标 ¥${levelGoal()}`;$("challenge").textContent=`本关：${rule.name}｜${rule.description}`}
function choosePlan(plan){state.plan=plan;document.querySelectorAll("[data-plan]").forEach(b=>b.classList.toggle("selected",b.dataset.plan===plan))}
document.querySelectorAll("[data-plan]").forEach(b=>b.onclick=()=>choosePlan(b.dataset.plan));

function renderOrder(){const parts=state.recipe.ingredients.map((food,index)=>state.collected.includes(index)?"✅":food).join(" ");ui.order.textContent=`${state.recipe.name}：${parts}`}
function nextOrder(){let next;do next=RECIPES[Math.floor(Math.random()*RECIPES.length)];while(next===state.recipe);state.recipe=next;state.collected=[];renderOrder()}
function reset(){const plan=PLANS[state.plan];Object.assign(state,{running:true,score:0,goal:levelGoal(),combo:0,maxCombo:0,time:plan.time,duration:plan.time,last:performance.now(),spawnAt:0,items:[],playerX:50,revived:false,doubled:false,profit:0,settled:false,passed:false,rule:currentRule()});ui.items.replaceChildren();ui.player.style.left="50%";$("challenge").textContent=`${state.rule.name}｜${state.rule.description}`;ui.doubleButton.disabled=false;ui.doubleButton.textContent="🎬 看完整广告 · 营业额翻倍";nextOrder();updateHud()}
function updateHud(){ui.score.textContent=`${state.score}/${state.goal}`;ui.combo.textContent=`×${Math.max(1,Math.min(6,1+Math.floor(state.combo/3)))}`;ui.time.textContent=Math.max(0,Math.ceil(state.time))}
function showToast(text){ui.toast.textContent=text;ui.toast.classList.remove("pop");void ui.toast.offsetWidth;ui.toast.classList.add("pop")}
function animatePlayer(type){ui.player.classList.remove("bump","hit");void ui.player.offsetWidth;ui.player.classList.add(type)}
function spawn(){const plan=PLANS[state.plan],bad=Math.random()<plan.bad,remaining=state.recipe.ingredients.filter((_,index)=>!state.collected.includes(index)),wanted=!bad&&remaining.length&&Math.random()<.74,emoji=bad?BAD[Math.floor(Math.random()*BAD.length)]:wanted?remaining[Math.floor(Math.random()*remaining.length)]:FOOD[Math.floor(Math.random()*FOOD.length)],elapsedRatio=Math.min(1,(state.duration-state.time)/state.duration),el=document.createElement("div"),blind=Boolean(state.rule.blind);el.className="falling";el.textContent=blind?"🎁":emoji;const item={el,bad,emoji,blind,revealed:!blind,x:7+Math.random()*82,y:25,speed:68+Math.min(24,meta.day*2.5)+elapsedRatio*72+Math.random()*18,drift:state.rule.wind?(Math.random()>.5?1:-1)*(7+Math.random()*9):0,phase:Math.random()*6.28};el.style.left=`calc(${item.x}% - 26px)`;ui.items.appendChild(el);state.items.push(item)}
function collide(i){return i.y>ui.game.clientHeight*.69&&i.y<ui.game.clientHeight*.86&&Math.abs(i.x-state.playerX)<12}
function removeItem(item){item.el.remove();state.items.splice(state.items.indexOf(item),1)}
function catchItem(item){
  removeItem(item);
  if(item.bad){state.combo=0;state.collected=[];state.time=Math.max(0,state.time-4);renderOrder();animatePlayer("hit");showToast("糊啦！本单重做");navigator.vibrate?.(70)}
  else{
    const neededIndex=state.recipe.ingredients.findIndex((food,index)=>food===item.emoji&&!state.collected.includes(index));
    if(neededIndex<0){state.combo=0;state.collected=[];renderOrder();animatePlayer("hit");showToast(`配方里没有 ${item.emoji}`)}
    else{
      state.collected.push(neededIndex);renderOrder();animatePlayer("bump");
      if(state.collected.length===state.recipe.ingredients.length){state.combo++;state.maxCombo=Math.max(state.maxCombo,state.combo);const mult=Math.max(1,Math.min(6,1+Math.floor(state.combo/3))),base=(28+state.recipe.ingredients.length*8+meta.level*3);state.score+=base*mult;showToast(mult>1?`完成出餐 ×${mult}`:"餐品完成！");nextOrder()}
      else showToast(`备料 ${state.collected.length}/${state.recipe.ingredients.length}`);
    }
  }
  updateHud();
}
function loop(now){if(!state.running)return;const dt=Math.min(.04,(now-state.last)/1000);state.last=now;state.time-=dt;state.spawnAt-=dt;const progress=Math.min(1,(state.duration-state.time)/state.duration),rush=state.rule.rush&&progress>.5?(progress-.5)*.42:0;if(state.spawnAt<=0){spawn();state.spawnAt=Math.max(.54,1.3-progress*.58-rush)}for(const item of [...state.items]){item.y+=item.speed*dt;if(item.drift){item.x=Math.max(6,Math.min(94,item.x+item.drift*dt));item.el.style.left=`calc(${item.x}% - 26px)`}if(item.blind&&!item.revealed&&item.y>ui.game.clientHeight*.56){item.revealed=true;item.el.textContent=item.emoji;item.el.classList.add("revealed")}item.el.style.transform=`translateY(${item.y}px) rotate(${item.y*.08+Math.sin(item.y/55+item.phase)*8}deg)`;if(collide(item))catchItem(item);else if(item.y>ui.game.clientHeight)removeItem(item)}updateHud();if(state.time<=0){pauseForRevive();return}state.raf=requestAnimationFrame(loop)}
function start(){const plan=PLANS[state.plan];if(meta.cash<plan.cost){showToast("现金不够备货");return}meta.cash-=plan.cost;saveMeta();cancelAnimationFrame(state.raf);ui.start.classList.remove("show");ui.result.classList.remove("show");ui.revive.classList.remove("show");reset();state.raf=requestAnimationFrame(loop)}
function pauseForRevive(){state.running=false;cancelAnimationFrame(state.raf);if(!state.revived&&state.score>=100)ui.revive.classList.add("show");else finish()}
function settle(multiplier=1){if(state.settled&&multiplier===1)return;const old=state.profit;state.profit=Math.max(10,state.score*multiplier);meta.cash+=state.profit-old;state.settled=true;meta.best=Math.max(meta.best,state.score);saveMeta();ui.finalScore.textContent=`¥${state.score*multiplier}`;ui.coins.textContent=`¥${state.profit}`;ui.upgradeButton.disabled=meta.cash<upgradeCost();renderMeta()}
function finish(){state.running=false;state.passed=state.score>=state.goal;ui.revive.classList.remove("show");ui.maxCombo.textContent=state.maxCombo;ui.resultTitle.textContent=state.passed?`第 ${meta.day} 关通过！`:`还差 ¥${state.goal-state.score} 通过`;settle();$("againButton").textContent=state.passed?"进入下一关":"重新挑战本关";ui.result.classList.add("show")}
function backHome(){if(state.passed)meta.day++;saveMeta();renderMeta();ui.result.classList.remove("show");ui.start.classList.add("show")}
function move(x){const r=ui.game.getBoundingClientRect();state.playerX=Math.max(10,Math.min(90,(x-r.left)/r.width*100));ui.player.style.left=`${state.playerX}%`}
ui.game.addEventListener("pointerdown",e=>{if(state.running)move(e.clientX)});ui.game.addEventListener("pointermove",e=>{if(state.running&&e.buttons)move(e.clientX)});
$("startButton").onclick=start;$("againButton").onclick=backHome;$("giveUpButton").onclick=finish;
$("reviveButton").onclick=async()=>{const button=$("reviveButton");button.disabled=true;button.textContent="广告加载中…";const watched=await RewardedAd.show("revive");button.disabled=false;button.textContent="🎬 看完整广告 · 继续营业 15 秒";if(!watched){showToast("需看完整广告才能复活");return}state.revived=true;state.time=15;state.running=true;ui.revive.classList.remove("show");state.last=performance.now();state.raf=requestAnimationFrame(loop)};
ui.doubleButton.onclick=async()=>{if(state.doubled)return;ui.doubleButton.disabled=true;ui.doubleButton.textContent="广告加载中…";const watched=await RewardedAd.show("double-revenue");if(!watched){ui.doubleButton.disabled=false;ui.doubleButton.textContent="🎬 看完整广告 · 营业额翻倍";showToast("需看完整广告才能获得翻倍奖励");return}state.doubled=true;settle(2);ui.doubleButton.textContent="✓ 今晚营业额已翻倍";ui.doubleButton.disabled=true};
ui.upgradeButton.onclick=()=>{const cost=upgradeCost();if(meta.cash<cost)return;meta.cash-=cost;meta.level++;saveMeta();renderMeta();ui.upgradeButton.disabled=true;showToast("摊位升级！每单更值钱")};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&state.running)state.last=performance.now()});
renderMeta();
