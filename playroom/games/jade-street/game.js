const $=id=>document.getElementById(id);
const SCENE_NAMES={market:"原石商铺",wash:"洗石工坊",cut:"切石台",craft:"珠宝工坊",shop:"掌柜柜台",auction:"拍卖行"};
const QUALITY=[
  {name:"石性料",color:"灰白",mult:.35,emoji:"🪨"},{name:"豆种",color:"青白",mult:.75,emoji:"🔹"},
  {name:"糯种",color:"晴绿",mult:1.2,emoji:"🟢"},{name:"冰种",color:"湖水绿",mult:2.1,emoji:"💚"},{name:"高冰",color:"帝王绿",mult:3.8,emoji:"💎"}
];
const SHELLS=[
  {name:"黄沙皮",hint:"砂粒紧实",bias:0},{name:"黑乌沙",hint:"色带若隐若现",bias:1},{name:"白盐沙",hint:"皮薄细腻",bias:1},
  {name:"铁锈皮",hint:"裂纹难辨",bias:-1},{name:"青灰皮",hint:"松花零散",bias:0},{name:"老象皮",hint:"脱砂明显",bias:2}
];
const CRAFTS={ring:{name:"戒面",emoji:"💍",need:1,cost:120,mult:1.12},pendant:{name:"吊坠",emoji:"📿",need:2,cost:260,mult:1.32},bangle:{name:"手镯",emoji:"⭕",need:3,cost:480,mult:1.62}};
const DEFAULT={day:1,coins:3000,rep:0,market:[],stone:null,materials:[],jewelry:[],cutChoice:"middle",cutPosition:.5,stoneRotation:0,knife:"hand",wireUnlocked:false,laserOnce:false,failStreak:0,cutInsurance:false,masterPolish:false,auctionPublicity:false,expertHint:false,inspectTools:{},auction:null,reliefDay:0,adReliefDay:0,adReliefCount:0,serial:1};
let state=load();
let washing=false,washTimer=null;
const PRICE_TIERS=[500,800,1200,1600,2000];
function migrateEconomy(){const normalize=s=>{if(!s)return;const old=s.price||500;s.price=PRICE_TIERS.reduce((best,n)=>Math.abs(n-old)<Math.abs(best-old)?n:best,PRICE_TIERS[0]);s.costBasis=s.costBasis||s.price};state.market.forEach(normalize);normalize(state.stone);state.materials.forEach(m=>m.costBasis||=m.value||100);state.jewelry.forEach(j=>j.costBasis||=j.value||100);if(state.auction){state.auction.item.costBasis||=state.auction.item.value;state.auction.hardCap=Math.round(state.auction.item.costBasis*1.5);state.auction.cap=Math.min(state.auction.cap||state.auction.hardCap,state.auction.hardCap)}}
migrateEconomy();

function load(){try{return {...DEFAULT,...JSON.parse(localStorage.getItem("jade-street")||"{}")}}catch{return structuredClone(DEFAULT)}}
function save(){localStorage.setItem("jade-street",JSON.stringify(state));renderTop()}
function rand(a,b){return Math.floor(Math.random()*(b-a+1))+a}
function pick(a){return a[Math.floor(Math.random()*a.length)]}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function toast(t){$("toast").textContent=t;$("toast").classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>$("toast").classList.remove("show"),1600)}
function spend(n){if(state.coins<n){toast("金币不足");return false}state.coins-=n;return true}
function dailyRent(){return 140+state.day*12}
function knifeCost(knife=state.knife){return knife==="chisel"?160:knife==="double"?240:80}
function renderTop(){$("day").textContent=state.day;$("coins").textContent=Math.floor(state.coins);$("rep").textContent=state.rep;$("failStreak").textContent=state.failStreak;$("rent").textContent=dailyRent()}

function makeStone(){
  const shell=pick(SHELLS),roll=Math.random(),quality=clamp((roll>.99?4:roll>.92?3:roll>.72?2:roll>.40?1:0)+shell.bias,0,4);
  const cracks=rand(0,3),weight=rand(12,58)/10,tiers=[500,800,1200,1600,2000],tierRoll=Math.random(),tierIndex=tierRoll<.34?0:tierRoll<.62?1:tierRoll<.82?2:tierRoll<.95?3:4,price=tiers[clamp(tierIndex+(weight>4.8?1:0),0,4)];
  return{id:state.serial++,shell:shell.name,hint:shell.hint,quality,cracks,weight,price,costBasis:price,wash:0,ready:false,seed:Math.random(),bought:false};
}
function newMarket(){const stones=Array.from({length:5},makeStone),starter=stones.find(s=>s.price===500)||stones[0];starter.price=500;starter.costBasis=500;return stones.sort((a,b)=>a.price-b.price)}
function ensureMarket(){if(!state.market.length)state.market=newMarket()}
function isCashLocked(){return state.coins<500&&!state.stone&&!state.materials.length&&!state.jewelry.length&&!state.auction}
function renderRelief(){const locked=isCashLocked(),freeUsed=state.reliefDay===state.day;if(state.adReliefDay!==state.day){state.adReliefDay=state.day;state.adReliefCount=0}$("reliefPanel").classList.toggle("hidden",!locked);$("freeRelief").disabled=freeUsed;$("freeRelief").textContent=freeUsed?"今日帮扶已领取":"领取 500 周转金";$("adRelief").disabled=state.adReliefCount>=2;$("adRelief").textContent=state.adReliefCount>=2?"今日救急已用完":"广告 · 再领 800"}
function renderMarket(){ensureMarket();$("marketList").innerHTML=state.market.map((s,i)=>`<article class="card"><div class="card-head"><div><h3>${s.shell} · ${s.weight.toFixed(1)}kg</h3><div class="tags"><span class="tag">${s.hint}</span><span class="tag">编号 ${String(s.id).padStart(3,"0")}</span></div></div><span class="price">🪙 ${s.price}</span></div><p>${marketCopy(s)}。掌柜只保真重量，不保里面成色。</p><div class="card-actions"><button class="buy" data-buy="${i}">买下原石</button></div></article>`).join("");renderRelief()}
function marketCopy(s){return s.shell==="黑乌沙"?"打灯不透，边角有一抹暗绿":s.shell==="白盐沙"?"皮壳薄，局部有脱砂感":s.shell==="老象皮"?"老皮沉稳，压手感明显":"皮相普通，需要洗净细看"}

function buyStone(i){if(state.stone){toast("工坊里还有一块原石");return}const s=state.market[i];if(!s||!spend(s.price))return;s.bought=true;state.stone=s;state.inspectTools={};state.expertHint=false;state.cutInsurance=false;state.market.splice(i,1);save();renderAll();toast("原石已送到洗石工坊")}
function refreshMarket(free=false){const rent=dailyRent(),storage=state.jewelry.length*25+state.materials.length*8;if(!free&&!spend(80))return;if(!spend(rent+storage)){state.coins=Math.max(300,state.coins);toast("资金见底，已保留 300 周转金，可领取行会帮扶")}state.day++;state.market=newMarket();save();renderMarket();toast(`结算铺租 ${rent}、库存费 ${storage}`)}
function claimRelief(){if(!isCashLocked()||state.reliefDay===state.day)return;state.coins+=500;state.reliefDay=state.day;save();renderAll();toast("行会帮扶到账 500，最低价原石已为你保留")}

function renderWash(){const s=state.stone;$("washEmpty").classList.toggle("hidden",!!s);$("washWorkbench").classList.toggle("hidden",!s);if(!s)return;$("washProgress").style.width=`${s.wash}%`;$("washStone").classList.toggle("clean",s.wash>=70);$("washStone").style.transform=`rotate(${state.stoneRotation-5}deg) scaleX(${Math.cos(state.stoneRotation*Math.PI/180)<0?-.94:.94})`;$("stoneInfo").innerHTML=`<b>${s.shell} · ${s.weight.toFixed(1)}kg · 进价 ${s.price}</b><br>${s.wash<35?"泥土还厚，看不清皮壳。":s.wash<70?`露出${s.hint}，似乎有${s.cracks?"裂纹":"细腻砂感"}。`:`洗净完成：${s.hint}，可见裂纹 ${s.cracks} 条。可以低价转手止损，或承担风险继续开石。`}`;$("washButton").disabled=s.ready;$("washButton").textContent=s.ready?"✓ 已洗净":"💦 按住洗石";$("sendCut").disabled=!s.ready;$("sellWashed").disabled=!s.ready;$("magnifyButton").disabled=s.wash<45}
function sellWashedStone(){const s=state.stone;if(!s?.ready)return;const clueBonus=(s.quality*.055)-(s.cracks*.06),rate=clamp(.48+clueBonus+s.seed*.12,.38,.82),price=Math.min(Math.round(s.price*rate),Math.round(s.price*1.5));state.coins+=price;state.stone=null;save();renderAll();showScene("market");toast(`洗后转手 ${price}，本单亏损 ${s.price-price}`)}
function startWash(){if(!state.stone||state.stone.ready)return;washing=true;clearInterval(washTimer);washTimer=setInterval(()=>{if(!washing||!state.stone)return;state.stone.wash=clamp(state.stone.wash+4,0,100);if(state.stone.wash>=100){state.stone.ready=true;stopWash();save();toast("原石洗净了")}renderWash()},55)}
function stopWash(){washing=false;clearInterval(washTimer)}

function renderCut(){const s=state.stone,can=Boolean(s?.ready);$("cutEmpty").classList.toggle("hidden",can);$("cutWorkbench").classList.toggle("hidden",!can);if(can){$("cutMark").textContent=`${s.shell}\n${s.weight.toFixed(1)}kg`;$("cutStone").style.transform=`rotate(${state.stoneRotation-5}deg)`;$("cutLine").className=`cut-line ${state.cutChoice}`;$("cutLine").style.left=`${Math.round(state.cutPosition*100)}%`;document.querySelectorAll("[data-cut]").forEach(b=>b.classList.toggle("selected",b.dataset.cut===state.cutChoice));document.querySelectorAll("[data-knife]").forEach(b=>{b.classList.toggle("selected",b.dataset.knife===state.knife);b.classList.toggle("locked",b.dataset.knife==="wire"&&!state.wireUnlocked||b.dataset.knife==="laser"&&!state.laserOnce)})}}
function cutStone(){const s=state.stone,knife=state.knife;if(!s?.ready)return;$("cutWorkbench").querySelector(".cut-stage").classList.add("ready");setTimeout(()=>$("cutWorkbench").querySelector(".cut-stage").classList.remove("ready"),700);const choice=state.cutChoice;let usable=choice==="edge"?rand(2,4):choice==="middle"?rand(2,5):rand(1,5);let faceLuck=Math.sin((state.cutPosition+s.seed)*9+state.stoneRotation/33);let q=s.quality+(choice==="color"?(faceLuck>.1?1:-1):choice==="edge"?0:(faceLuck>.65?1:0));q=clamp(q,0,4);const loss=knife==="laser"?0:knife==="wire"?Math.max(0,s.cracks-1):knife==="chisel"?Math.max(0,s.cracks-1):s.cracks;usable=Math.max(0,usable-loss+(choice==="edge"?1:0)+(knife==="double"?1:0));const totalLoss=q===0&&(faceLuck<.15||usable===0);if(totalLoss)usable=0;const quality=QUALITY[q],unitValue=Math.round((s.price/Math.max(1,usable))*quality.mult*(knife==="laser"?1.12:knife==="wire"?1.03:.9));for(let i=0;i<usable;i++)state.materials.push({id:state.serial++,quality:q,name:quality.name,color:quality.color,value:Math.max(60,unitValue),source:s.id});if(totalLoss){state.failStreak++;if(state.cutInsurance){state.coins+=80;state.cutInsurance=false}}else state.failStreak=0;if(knife==="laser")state.laserOnce=false;state.stone=null;state.rep+=q>=3?2:q>=2?1:0;save();$("cutWorkbench").classList.add("hidden");$("cutResult").classList.remove("hidden");$("cutResult").classList.toggle("loss-card",totalLoss);$("cutResult").innerHTML=totalLoss?`<div class="gem">🪨</div><h2>切垮了</h2><p>裂隙贯穿，内部石性很重，没有得到可用玉料。${state.cutInsurance?"保障已返还切割费。":"进货与加工成本全部计入亏损。"}</p><button class="secondary" onclick="showScene('market')">回商铺再看看</button>`:`<div class="gem">${quality.emoji}</div><h2>${q>=3?"一刀见涨！":"玉肉显现"}</h2><p>${quality.name} · ${quality.color}<br>${knife==="laser"?"精密水刀几乎没有损料":knife==="wire"?"金刚线减少损耗":knife==="double"?"双刀多保留一份玉料":knife==="chisel"?"擦窗后顺势开料":"手摇锯完成切割"}<br>获得可用玉料 ${usable} 份</p><button class="secondary" onclick="showScene('craft')">送去做珠宝</button>`;renderAll()}

function renderCraft(){const counts=QUALITY.map((q,i)=>({q,i,n:state.materials.filter(m=>m.quality===i).length})).filter(x=>x.n);$("materialSummary").innerHTML=counts.length?`<b>玉料库存</b><br>${counts.map(x=>`${x.q.emoji} ${x.q.name} × ${x.n}`).join("　")}`:"还没有可加工的玉料，先去切一块原石。";document.querySelectorAll("[data-craft]").forEach(b=>{const r=CRAFTS[b.dataset.craft];b.disabled=state.materials.length<r.need||state.coins<r.cost});$("jewelryList").innerHTML=state.jewelry.length?state.jewelry.map(j=>jewelryCard(j,false)).join(""):"<div class='empty'>珠宝柜还是空的</div>"}
function craft(type){const r=CRAFTS[type];if(!r||state.materials.length<r.need||!spend(r.cost)){toast("玉料或金币不足");return}state.materials.sort((a,b)=>b.quality-a.quality);const used=state.materials.splice(0,r.need),quality=Math.round(used.reduce((a,m)=>a+m.quality,0)/used.length),base=used.reduce((a,m)=>a+m.value,0),defect=!state.masterPolish&&Math.random()<.22,mult=defect?.72:1;const j={id:state.serial++,type,name:`${defect?"微瑕 ":""}${QUALITY[quality].color}${r.name}`,emoji:r.emoji,quality,value:Math.round((base*r.mult+r.cost*.55)*mult),listed:false};state.masterPolish=false;state.jewelry.push(j);state.rep+=defect?0:1;save();renderAll();toast(defect?"打磨出现微瑕，估值下降":"珠宝制作完成")}
function jewelryCard(j,actions=true){return `<article class="card"><div class="card-head"><h3>${j.emoji} ${j.name}</h3><span class="price">估值 ${j.value}</span></div><div class="tags"><span class="tag">${QUALITY[j.quality].name}</span><span class="tag">藏品 #${j.id}</span></div>${actions?`<div class="card-actions"><button data-sell="${j.id}">店售</button><button class="buy" data-auction="${j.id}">拍卖</button></div>`:""}</article>`}

function renderShop(){$("shopList").innerHTML=state.jewelry.length?state.jewelry.map(j=>jewelryCard(j,true)).join(""):"<div class='empty'>还没有珠宝可出售</div>"}
function sell(id){const i=state.jewelry.findIndex(j=>j.id===id);if(i<0)return;const j=state.jewelry[i],maxSale=Math.round((j.costBasis||j.value)*1.5),mood=.62+Math.random()*.33,gross=Math.min(maxSale,Math.round(j.value*mood)),tax=Math.max(25,Math.round(gross*.08)),price=gross-tax;state.jewelry.splice(i,1);state.coins+=price;state.rep+=gross>=j.value?1:0;save();renderAll();toast(`成交 ${gross}（封顶 ${maxSale}），扣税费 ${tax}，到账 ${price}`)}

function renderAuction(){const available=state.jewelry.filter(j=>!state.auction||j.id!==state.auction.item.id);$("auctionList").innerHTML=available.length?available.map(j=>`<article class="card"><div class="card-head"><h3>${j.emoji} ${j.name}</h3><span class="price">估值 ${j.value}</span></div><div class="card-actions"><button class="buy" data-consign="${j.id}">送拍 · 手续费 30</button></div></article>`).join(""):"<div class='empty'>选择一件珠宝送拍</div>";if(state.auction){$("auctionStage").classList.remove("hidden");$("auctionItem").innerHTML=`<h3>${state.auction.item.emoji} ${state.auction.item.name}</h3><b>当前价：${state.auction.bid}</b>`;$("bidLog").innerHTML=state.auction.log.map(x=>`<div>${x}</div>`).join("");$("nextBid").textContent=state.auction.round>=4?"落槌成交":"下一轮竞价"}else $("auctionStage").classList.add("hidden")}
function consign(id){if(state.auction){toast("已有拍品正在竞价");return}const i=state.jewelry.findIndex(j=>j.id===id),fee=120;if(i<0||!spend(fee))return;const item=state.jewelry.splice(i,1)[0],hardCap=Math.round((item.costBasis||item.value)*1.5),cap=Math.min(hardCap,Math.round(item.value*(.82+Math.random()*.38)*(state.auctionPublicity?1.12:1))),start=Math.min(cap,Math.round(item.value*.48));state.auction={item,bid:start,start,cap,hardCap,round:0,bids:0,noBid:0,fee,log:[`拍卖师：${item.name}，起拍价 ${start}，单件最高成交不超过成本的 1.5 倍。`]};save();renderAll()}
function nextBid(){const a=state.auction;if(!a)return;a.cap??=Math.round(a.item.value*1.05);a.bids??=0;a.noBid??=0;if(a.round>=4||a.noBid>=2||a.bid>=a.cap){if(a.bids===0){state.jewelry.push(a.item);toast(`流拍，送拍费 ${a.fee||120} 不退`);a.log.push("无人达到保留价，本场流拍。")}else{const commission=Math.max(80,Math.round(a.bid*.18)),tax=Math.max(40,Math.round(a.bid*.07)),net=a.bid-commission-tax;state.coins+=net;state.rep+=a.bid>=a.item.value?1:0;toast(`成交 ${a.bid}，扣费 ${commission+tax}，到账 ${net}`)}state.auction=null;state.auctionPublicity=false;save();renderAll();return}const names=["林老板","苏掌柜","神秘藏家","周女士","港城买手","珠宝协会"],attempts=rand(1,state.auctionPublicity?4:2);let raised=false;for(let i=0;i<attempts;i++){if(Math.random()<(state.auctionPublicity?.72:.48)){const step=Math.max(20,Math.round(a.item.value*(.04+Math.random()*.07))),next=Math.min(a.cap,a.bid+step);if(next>a.bid){a.bid=next;a.bids++;raised=true;a.log.push(`<b>${pick(names)}</b> 出价 ${a.bid}`)}}}if(!raised){a.noBid++;a.log.push("本轮无人加价，气氛转冷。") }else a.noBid=0;a.round++;save();renderAuction();$("bidLog").scrollTop=$("bidLog").scrollHeight}

const AD_REWARDS={
  "free-market-refresh":"完整观看后免费换一批原石",
  "turnaround-fund":"完整观看后获得 800 周转金",
  "precision-water-cutter":"完整观看后解锁一次精密水刀",
  "expert-stone-inspection":"完整观看后获得本块原石专家复检",
  "cut-loss-insurance":"完整观看后为本块原石返还一次切割费",
  "master-polish":"完整观看后下一件珠宝免除工艺微瑕",
  "auction-publicity":"完整观看后下一件拍品增加潜在买家",
  "jade-material-gift":"完整观看后获得 1 份随机玉料"
};

async function rewardedTool(placement="generic"){
  const mock=new URLSearchParams(location.search).get("mockAds")==="1";
  const reward=AD_REWARDS[placement]||"完整观看后获得奖励";
  if(mock)return mockRewarded(reward);
  if(!window.JadeAds?.isConfigured()){toast("广告暂未开通，请稍后再试");return false}
  const watched=await window.JadeAds.showRewarded(placement);
  if(!watched)toast(`广告未完整观看，未发放奖励`);
  return watched;
}
function mockRewarded(reward){return new Promise(resolve=>{const modal=$("adModal"),close=$("adClose");$("adText").textContent=reward;modal.classList.remove("hidden");close.disabled=true;close.textContent="广告播放中…";let p=0;modal.style.setProperty("--ad","0%");const timer=setInterval(()=>{p+=4;modal.style.setProperty("--ad",`${p}%`);if(p>=100){clearInterval(timer);close.disabled=false;close.textContent="领取奖励";close.onclick=()=>{modal.classList.add("hidden");resolve(true)}}},55)})}
function enableStoneDrag(el,cutMode=false){let active=false,last=0;el.addEventListener("pointerdown",e=>{active=true;last=e.clientX;el.setPointerCapture?.(e.pointerId);el.classList.add("dragging")});el.addEventListener("pointermove",e=>{if(!active)return;const dx=e.clientX-last;last=e.clientX;state.stoneRotation=(state.stoneRotation+dx*1.35)%360;if(cutMode){const r=el.parentElement.getBoundingClientRect();state.cutPosition=clamp((e.clientX-r.left)/r.width,.16,.84);renderCut()}else renderWash()});const end=()=>{if(!active)return;active=false;el.classList.remove("dragging");save()};el.addEventListener("pointerup",end);el.addEventListener("pointercancel",end)}

function showScene(name){document.querySelectorAll(".scene").forEach(s=>s.classList.toggle("active",s.id===name));document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("active",b.dataset.scene===name));$("sceneTitle").textContent=SCENE_NAMES[name];if(name!=="cut")$("cutResult").classList.add("hidden");renderAll()}
function currentJourney(){if(state.stone)return state.stone.ready?{step:2,scene:"cut",text:"旋转原石，选好位置后开石"}:{step:1,scene:"wash",text:"洗净原石，再用工具观察线索"};if(state.materials.length)return{step:3,scene:"craft",text:"选择合适款式，把玉料雕琢成器"};if(state.jewelry.length)return{step:4,scene:"shop",text:"店售求稳，或送拍争取更高价格"};return{step:0,scene:"market",text:"从今日货源中挑选一块原石"}}
function updateGuide(){const g=currentJourney(),steps=$("journey").querySelectorAll("span");steps.forEach((s,i)=>s.classList.toggle("active",i===g.step))}
function renderAll(){renderTop();renderMarket();renderWash();renderCut();renderCraft();renderShop();renderAuction();renderRelief();document.querySelectorAll("[data-consign]").forEach(b=>b.textContent="送拍 · 手续费 120");updateGuide()}

document.querySelector("nav").onclick=e=>{const b=e.target.closest("[data-scene]");if(b)showScene(b.dataset.scene)};
$("marketList").onclick=e=>{const b=e.target.closest("[data-buy]");if(b)buyStone(+b.dataset.buy)};
$("refreshMarket").onclick=()=>refreshMarket(false);
$("adRefresh").onclick=async()=>{const b=$("adRefresh");b.disabled=true;if(await rewardedTool("free-market-refresh"))refreshMarket(true);b.disabled=false};
$("freeRelief").onclick=claimRelief;
$("adRelief").onclick=async()=>{if(!isCashLocked()||state.adReliefCount>=2)return;const b=$("adRelief");b.disabled=true;if(await rewardedTool("turnaround-fund")){state.coins+=800;state.adReliefCount++;save();renderAll();toast("周转金到账 800，继续挑一块稳妥原石吧")}else b.disabled=false};
$("washButton").addEventListener("pointerdown",startWash);["pointerup","pointercancel","pointerleave"].forEach(x=>$("washButton").addEventListener(x,stopWash));
$("sendCut").onclick=()=>showScene("cut");
$("sellWashed").onclick=sellWashedStone;
document.querySelector(".choice-row").onclick=e=>{const b=e.target.closest("[data-cut]");if(!b)return;state.cutChoice=b.dataset.cut;save();renderCut()};
document.querySelector(".knife-grid").onclick=async e=>{const b=e.target.closest("[data-knife]");if(!b)return;const k=b.dataset.knife;if(k==="wire"&&!state.wireUnlocked){if(!spend(360))return;state.wireUnlocked=true;toast("金刚线永久解锁")}if(k==="laser"&&!state.laserOnce){b.disabled=true;const watched=await rewardedTool("precision-water-cutter");b.disabled=false;if(!watched)return;state.laserOnce=true;toast("精密水刀已解锁一次")}state.knife=k;$("cutButton").textContent=`确认下刀 · ${knifeCost(k)}`;save();renderCut()};
$("cutButton").onclick=()=>{const surcharge=knifeCost(),before=state.materials.length,basis=(state.stone?.costBasis||state.stone?.price||0)+surcharge;if(!spend(surcharge))return;cutStone();const added=state.materials.length-before;if(added>0){state.materials.slice(before).forEach(m=>m.costBasis=Math.round(basis/added));save()}};
document.querySelector(".recipe-grid").onclick=e=>{const b=e.target.closest("[data-craft]");if(!b)return;const r=CRAFTS[b.dataset.craft],basis=[...state.materials].sort((a,c)=>c.quality-a.quality).slice(0,r.need).reduce((sum,m)=>sum+(m.costBasis||m.value),r.cost),before=state.jewelry.length;craft(b.dataset.craft);if(state.jewelry.length>before){state.jewelry.at(-1).costBasis=basis;save()}};
$("shopList").onclick=e=>{const s=e.target.closest("[data-sell]"),a=e.target.closest("[data-auction]");if(s)sell(+s.dataset.sell);if(a){showScene("auction");consign(+a.dataset.auction)}};
$("auctionList").onclick=e=>{const b=e.target.closest("[data-consign]");if(b)consign(+b.dataset.consign)};
$("nextBid").onclick=nextBid;
$("startJourney").onclick=()=>{$("splash").classList.add("hidden");sessionStorage.setItem("jade-intro","1");updateGuide()};
$("menuButton").onclick=()=>toast("流程：选石 → 察石 → 开石 → 雕琢 → 出手");
$("magnifyButton").onclick=()=>{if(!state.stone||state.stone.wash<45)return;const open=$("magnifier").classList.toggle("hidden");$("inspectPanel").classList.toggle("hidden",open);if(!open){const s=state.stone,signal=clamp(Math.round((s.quality+1)*18+s.seed*18-s.cracks*7),8,96);$("inspectPanel").innerHTML=`<div>透光感<b>${signal}%</b></div><div>细腻度<b>${clamp(signal+s.quality*6,10,99)}%</b></div><div>裂隙风险<b>${s.cracks*24+8}%</b></div>`}};
document.querySelector(".inspect-tools").onclick=e=>{const b=e.target.closest("[data-inspect]");if(!b||!state.stone)return;const spec={lamp:[60,"透光强弱",`${clamp((state.stone.quality+1)*20-state.stone.cracks*5,5,95)}%`],loupe:[120,"表皮颗粒",state.stone.quality>=2?"细密":"偏粗"],sonic:[260,"内部裂隙",`${state.stone.cracks} 级`]}[b.dataset.inspect];if(state.inspectTools[b.dataset.inspect]){toast(`${spec[1]}：${spec[2]}`);return}if(!spend(spec[0]))return;state.inspectTools[b.dataset.inspect]=true;save();toast(`${spec[1]}：${spec[2]}`)};
$("adInspect").onclick=async()=>{if(!state.stone)return;const b=$("adInspect");b.disabled=true;if(await rewardedTool("expert-stone-inspection")){const q=QUALITY[state.stone.quality];state.expertHint=true;toast(`专家判断：更接近${q.name}，裂隙 ${state.stone.cracks} 级`)}b.disabled=false};
$("adInsurance").onclick=async()=>{const b=$("adInsurance");b.disabled=true;if(await rewardedTool("cut-loss-insurance")){state.cutInsurance=true;save();toast("本块原石切垮将返还 80 切割费")}b.disabled=state.cutInsurance};
$("adJadeGift").onclick=async()=>{const b=$("adJadeGift");b.disabled=true;if(await rewardedTool("jade-material-gift")){const roll=Math.random(),q=roll<.62?1:roll<.92?2:3,quality=QUALITY[q],value=q===1?220:q===2?380:620;state.materials.push({id:state.serial++,quality:q,name:quality.name,color:quality.color,value,costBasis:value,source:"广告赠礼"});save();renderAll();toast(`获得 ${quality.emoji} ${quality.name}玉料 × 1`)}b.disabled=false};
$("adPolish").onclick=async()=>{const b=$("adPolish");b.disabled=true;if(await rewardedTool("master-polish")){state.masterPolish=true;save();toast("下一件珠宝不会出现工艺微瑕")}b.disabled=state.masterPolish};
$("adPublicity").onclick=async()=>{const b=$("adPublicity");b.disabled=true;if(await rewardedTool("auction-publicity")){state.auctionPublicity=true;save();toast("下一件拍品将吸引更多买家")}b.disabled=state.auctionPublicity};
$("washWorkbench").querySelector(".stone-stage").addEventListener("pointermove",e=>{if($("magnifier").classList.contains("hidden"))return;const r=e.currentTarget.getBoundingClientRect();$("magnifier").style.left=`${clamp(e.clientX-r.left-46,0,r.width-92)}px`;$("magnifier").style.top=`${clamp(e.clientY-r.top-46,0,r.height-92)}px`});
enableStoneDrag($("washStone"));enableStoneDrag($("cutStone"),true);
window.showScene=showScene;
ensureMarket();save();renderAll();
if(sessionStorage.getItem("jade-intro")==="1")$("splash").classList.add("hidden")
