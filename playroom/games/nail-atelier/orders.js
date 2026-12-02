'use strict';

const SERVICES={nail:'美甲设计',hand:'手部护理',foot:'足浴护理'};
const LEVELS=['入门单','进阶单','定制单','招牌单'];
const SCENTS=['玫瑰','白柚','薰衣草'];
const PATTERNS=['纯色','法式白边','柔雾渐变','珍珠波点'];
const GOALS=[
  {at:150,bonus:30,name:'第一桶金'},
  {at:500,bonus:80,name:'街坊熟店'},
  {at:1200,bonus:150,name:'人气护理室'},
  {at:2500,bonus:300,name:'招牌沙龙'}
];
function nextGoal(total){
  const goal=GOALS.find(g=>g.at>total);
  if(goal)return goal;
  return {at:2500+(Math.floor((total-2500)/1000)+1)*1000,bonus:100,name:'千金营业奖'};
}
function crossedGoals(from,to){
  const goals=[];
  for(let g=nextGoal(from);g.at<=to;g=nextGoal(g.at))goals.push(g);
  return goals;
}
function newCare(){return {stage:0,scent:0,temp:36,soak:0,zones:[0,0,0,0,0],press:[],cleansed:0};}
function restoreCare(raw){
  const s=newCare();
  if(!raw||typeof raw!=='object')return s;
  const bounded=(value,low,high,fallback)=>Number.isFinite(value)?Math.max(low,Math.min(high,value)):fallback;
  s.stage=validInt(raw.stage,0,2)?raw.stage:0;
  s.scent=validInt(raw.scent,0,2)?raw.scent:0;
  s.temp=Math.round(bounded(raw.temp,32,43,36)*2)/2;
  s.soak=bounded(raw.soak,0,1,0);
  s.cleansed=bounded(raw.cleansed,0,1,0);
  s.zones=s.zones.map((_,i)=>bounded(raw.zones?.[i],0,1,0));
  s.press=Array.isArray(raw.press)?raw.press.slice(0,4).map(p=>bounded(p,0,1,0)):[];
  return s;
}
function makeOrder(kind,serial,legacy=false){
  const level=legacy?0:serial===0?0:serial<3?1:serial<5?2:3;
  const offset=kind==='hand'?1:kind==='foot'?2:0;
  const customer=(serial+offset)%CLIENTS.length;
  const c=CLIENTS[customer];
  const base={kind,serial,customer,level,tipMax:[30,48,72,100][level]};
  if(kind!=='nail'){
    const foot=kind==='foot';
    const scent=(serial+offset)%3, temp=[38,39.5,37.5,40][serial%4];
    const pressure=[.46,.62,.53,.69][(serial+offset)%4];
    const width=[.23,.18,.13,.09][level];
    const areas=[2,3,4,5][level], presses=[1,2,3,4][level];
    const title=(foot?'花盐足浴':'香氛手护')+' · '+SCENTS[scent];
    const fee=(foot?65:48)+[0,18,38,65][level];
    const wish=foot?'我想泡一盆'+temp+'° 的'+SCENTS[scent]+'花盐水，做完磨砂再帮我按按脚背。':
      '想先温巾净手，再用'+SCENTS[scent]+'手霜，最后按一按手背。';
    return {...base,title,fee,wish,scent,temp,pressure,width,areas,presses,tolerance:[2,1,.5,0][level]};
  }
  const accent=(c.color+2+(serial%2))%COLORS.length;
  const accentFinger=serial%2?1:3;
  const design=level<2?0:1+(serial-3)%3;
  const colors=Array(5).fill(c.color),patterns=Array(5).fill(0);
  if(level>0)colors[accentFinger]=accent;
  if(level===3)colors[0]=accent;
  if(level===2)patterns.fill(design);
  if(level===3){patterns[accentFinger]=design;patterns[0]=design;}
  const title=level===0?'纯色点睛':level===1?'双色跳色':PATTERNS[design]+(level===3?'双指设计':'套色');
  const wish=level===0?c.wish:'想做'+title+'，主色选'+COLORS[c.color].name+'。请对照色卡，把'+CHARMS[c.charm].name+'贴在'+NAILS[accentFinger].name+'。';
  return {...base,title,wish,fee:c.fee+[0,17,35,62][level],colors,patterns,charm:c.charm,charmFinger:level?accentFinger:-1};
}
function currentOrder(kind=state.lane){
  return makeOrder(kind,state.counts[kind],kind==='nail'&&state.active.legacy);
}
function equipmentFee(o){
  return state.upgrades.reduce((amount,id)=>{
    const u=UPGRADES[id];
    return amount+(!u.services||u.services.includes(o.kind)?u.fee:0);
  },0);
}
function careCoverage(s,o){return s.zones.slice(0,o.areas).reduce((a,b)=>a+b,0)/o.areas;}
function evaluateOrder(o,nails,care){
  const parts=[];
  function part(label,fraction,weight,detail){
    const value=Math.max(0,Math.min(1,fraction));
    const points=value===1?weight:Math.min(weight-1,Math.round(value*weight));
    parts.push({label,points,weight,detail});
  }
  if(o.kind==='nail'){
    const colors=nails.filter((n,i)=>n.color===o.colors[i]).length;
    const pattern=nails.filter((n,i)=>(n.pattern||0)===o.patterns[i]).length;
    const charm=o.charmFinger<0?nails.some(n=>n.charm===o.charm):nails[o.charmFinger].charm===o.charm;
    part('逐指配色',colors/5,o.level>=2?40:65,colors+'/5 指');
    if(o.level>=2)part('款式还原',pattern/5,30,pattern+'/5 指');
    part('饰品心愿',charm?1:0,o.level>=2?30:35,charm?'符合心愿':'未满足');
  }else{
    const foot=o.kind==='foot';
    const aroma=care.scent===o.scent;
    part(foot?'浴盐香型':'手霜香型',aroma?1:0,foot?20:30,SCENTS[care.scent]);
    if(foot){
      const delta=Math.abs(care.temp-o.temp);
      part('足浴水温',1-Math.max(0,delta-o.tolerance)/3,25,care.temp+'° / 心愿 '+o.temp+'°');
    }
    const coverage=careCoverage(care,o);
    part(foot?'磨砂覆盖':'手霜覆盖',coverage,foot?25:35,Math.round(coverage*100)+'%');
    const accurate=care.press.filter(v=>v>=1).length;
    part('按摩节奏',care.press.reduce((a,b)=>a+b,0)/o.presses,foot?30:35,accurate+'/'+o.presses+' 次命中');
  }
  const score=parts.reduce((sum,p)=>sum+p.points,0);
  const stars=score>=100?5:score>=80?4:score>=60?3:score>=35?2:1;
  return {parts,stars,score,tip:Math.round(o.tipMax*[0,.22,.48,.74,1][stars-1])};
}
