import * as THREE from './three.module.min.js';
import {stashHarvest} from './flow.mjs';
const $=id=>document.getElementById(id),canvas=$('gameCanvas'),KEY='lotus-master-3d-v1';
const freshState=()=>({money:0,pond:1,basket:[],capacity:3,pressure:1,scanner:1,sound:true,started:false,paused:false,phase:'dig',integrity:100,pointer:null,scanReady:true,finds:0,harvested:0,mapLevel:0,wash:0,washStep:1,digTool:'scoop',washToolId:'hose',tools:{owned:['dig:scoop','wash:hose'],tried:[],views:{}},pendingSale:0,pendingWeight:0,medalEarned:false});
const S=freshState();
const HARVEST_GOAL=100000;
let scene,camera,renderer,raycaster,clock,lotus,soilLayer,water,tubers=[],soil=[],obstacles=[],audio,toastTimer,pullLift=0,lastSpray=null,rarity=1,washRenderer,washScene,washCamera,washLotus,washMaterials=[],pendingTool=null;
const ndc=new THREE.Vector2(),ground=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();
function load(){
  try{
    const v=JSON.parse(localStorage.getItem(KEY)||'null');
    if(!v)return;
    const bounds={money:[0,Number.MAX_SAFE_INTEGER],pond:[1,Number.MAX_SAFE_INTEGER],harvested:[0,Number.MAX_SAFE_INTEGER],mapLevel:[0,maps.length-1],capacity:[3,8],pressure:[1,6],scanner:[1,6]};
    for(const [k,[min,max]] of Object.entries(bounds)){
      if(Number.isFinite(v[k]))S[k]=Math.min(max,Math.max(min,Math.floor(v[k])));
    }
    if(Array.isArray(v.basket))S.basket=v.basket.map(x=>Number.isFinite(x)?{value:x,count:1}:x).filter(x=>x&&Number.isSafeInteger(x.value)&&x.value>=0&&Number.isSafeInteger(x.count)&&x.count>0).slice(0,S.capacity);
    if(Array.isArray(v.tools?.owned)&&Array.isArray(v.tools.tried)){
      S.tools.owned=[...new Set([...S.tools.owned,...v.tools.owned.filter(k=>TOOL_DATA[k])])];
      S.tools.tried=v.tools.tried.filter(k=>TOOL_DATA[k]);
      for(const [key,limit] of Object.entries(videoGoals)){
        const n=v.tools.views?.[key];
        if(Number.isSafeInteger(n) && n>0)S.tools.views[key]=Math.min(n,limit);
        if(n>=limit && Number.isSafeInteger(n) && !S.tools.owned.includes(key))S.tools.owned.push(key);
      }
    }
    S.medalEarned=v.medalEarned===true;
    if(typeof v.sound==='boolean')S.sound=v.sound;
  }catch(_){/* A fresh session still works when storage is unavailable. */}
}
function save(){try{localStorage.setItem(KEY,JSON.stringify({medalEarned:!!S.medalEarned,money:S.money,pond:S.pond,basket:S.basket,capacity:S.capacity,pressure:S.pressure,scanner:S.scanner,sound:S.sound,harvested:S.harvested,mapLevel:S.mapLevel,tools:S.tools}))}catch(_){/* Keep playing if storage is unavailable. */}}
function init(){renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=true;renderer.outputColorSpace=THREE.SRGBColorSpace;scene=new THREE.Scene();scene.background=new THREE.Color(0x93c9bd);scene.fog=new THREE.Fog(0x93c9bd,13,28);camera=new THREE.PerspectiveCamera(42,1,.1,60);camera.position.set(0,8.6,10.5);camera.lookAt(0,-.2,0);scene.add(new THREE.HemisphereLight(0xeafff5,0x4a2b21,2.2));let sun=new THREE.DirectionalLight(0xffedbd,3.2);sun.position.set(-5,10,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);let field=mesh(new THREE.PlaneGeometry(40,20),0x6f9d58);field.rotation.x=-Math.PI/2;field.position.y=-.75;field.receiveShadow=true;scene.add(field);raycaster=new THREE.Raycaster();clock=new THREE.Clock();resize();newLotus();loop()}
function mesh(g,c){return new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,roughness:1}))}
function dispose(g){if(!g)return;g.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())});g.removeFromParent()}
function capsule(r,len,mat){let g=new THREE.Group(),b=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.94,len,16),mat);b.rotation.z=Math.PI/2;g.add(b);for(let s of [-1,1]){let c=new THREE.Mesh(new THREE.SphereGeometry(r,16,10),mat);c.position.x=s*len/2;g.add(c)}g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return g}
function initWash3D(){dispose(washLotus);let c=$('washCanvas'),r=c.getBoundingClientRect();washRenderer=washRenderer||new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true});washRenderer.setPixelRatio(Math.min(devicePixelRatio,1.7));washRenderer.setSize(r.width||230,r.height||150,false);washScene=new THREE.Scene();washCamera=new THREE.PerspectiveCamera(38,(r.width||230)/(r.height||150),.1,30);washCamera.position.set(0,3.2,7);washCamera.lookAt(0,0,0);washScene.add(new THREE.HemisphereLight(0xffffff,0x5c3828,2.5));let light=new THREE.DirectionalLight(0xffe9bb,3);light.position.set(-3,5,4);washScene.add(light);washLotus=new THREE.Group();washMaterials=[];for(let i=0;i<7;i++){let m=new THREE.MeshStandardMaterial({color:0x886246,roughness:.8});washMaterials.push(m);let t=capsule(.35,.92,m);t.position.set((i-3)*1.03,Math.sin(i*.9)*.23,Math.cos(i*.7)*.12);t.rotation.y=(i-3)*.03;washLotus.add(t)}washLotus.scale.setScalar(.72);washScene.add(washLotus);renderWash()}
function renderWash(){if(washRenderer&&washScene)washRenderer.render(washScene,washCamera)}
function cleanWashModel(total){let p=Math.max(0,Math.min(1,total/100));washMaterials.forEach((m,i)=>m.color.setHSL(.095,.28-.18*p,.32+.48*p+i*.002));renderWash()}

  

let patches=[], activePatch, mudMesh, overview=false;
const mudTransform=new THREE.Object3D();
function fieldSize(level){return {width:10+2*level,depth:7+level,clusters:2+level}}
function updateTile(tile){
  const scale=tile.visible ? .45+.55*Math.max(0,tile.userData.health) : 0;
  mudTransform.position.copy(tile.position);
  mudTransform.scale.setScalar(scale);mudTransform.updateMatrix();
  mudMesh.setMatrixAt(tile.index,mudTransform.matrix);
}
function plantPatch(x,z,cellWidth,cellDepth){
  const group=new THREE.Group(),segments=[];
  const rank=Math.random()<.04?4:Math.random()<.13?3:Math.random()<.32?2:1;
  const count=rank===4?9:4+Math.min(3,S.mapLevel)+Math.floor(Math.random()*2);
  const span=Math.min(cellWidth*.73,(count-1)*1.03);
  const angle=(Math.random()-.5)*.85, direction=Math.random()<.5?-1:1,bend=Math.random()*Math.PI*2;
  const radius=Math.min(.3,span/(count-1)*.46);
  const mat=new THREE.MeshStandardMaterial({color:rank===4?0xffd887:rank===3?0xd9a378:0xf1dfad,roughness:.67});
  for(let i=0;i<count;i++){
    const along=direction*(i/(count-1)-.5)*span;
    const t=capsule(radius,span/(count-1)*.68,mat);
    const dz=along*Math.sin(angle)+Math.sin(bend+i*.65)*cellDepth*.09;
    t.position.set(x+along*Math.cos(angle),-.19,z+Math.max(-cellDepth*.36,Math.min(cellDepth*.36,dz)));
    t.rotation.y=-angle;
    t.userData.cover=soil.filter(tile=>Math.hypot(tile.position.x-t.position.x,tile.position.z-t.position.z)<.65);
    t.userData.reveal=0;group.add(t);segments.push(t);
  }
  const head=segments[0].position;
  const stem=mesh(new THREE.CylinderGeometry(.045,.065,.85,8),0x4a7938);
  stem.position.set(head.x,.25,head.z);
  const leaf=mesh(new THREE.CircleGeometry(.48,18,.23,5.85),0x71a44c);
  leaf.rotation.x=-Math.PI/2;leaf.position.set(head.x,.68,head.z);
  group.add(stem,leaf);scene.add(group);
  return {group,segments,rank,integrity:100};
}
function selectPatch(patch){
  if(activePatch)activePatch.integrity=S.integrity;
  activePatch=patch;lotus=patch.group;tubers=patch.segments;rarity=patch.rank;S.integrity=patch.integrity;
}
function resumeDig(){
  if(!patches.length){newLotus();return}
  S.phase='dig';pullLift=0;lastSpray=null;S.pointer=null;
  selectPatch(activePatch||patches[0]);
  lotus.position.y=0;lotus.rotation.z=0;
  $('resultCard').classList.add('hidden');setDigTool('scoop');
  $('tip').textContent='任选一处荷梗，沿着藕节冲泥';
  resize();
  refresh();
}
function newLotus(){
  for(const patch of patches)dispose(patch.group);
  dispose(soilLayer);dispose(water);
  overview=S.mapLevel>0;patches=[];activePatch=null;soil=[];obstacles=[];
  soilLayer=new THREE.Group();water=new THREE.Group();scene.add(soilLayer,water);
  const {width,depth,clusters}=fieldSize(S.mapLevel);
  const base=mesh(new THREE.BoxGeometry(width,.7,depth),0x583827);
  base.position.y=-.52;base.receiveShadow=true;soilLayer.add(base);
  const cols=Math.ceil(width/.48), rows=Math.ceil(depth/.48);
  mudMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(width/cols*1.02,.28,depth/rows*1.02),new THREE.MeshStandardMaterial({roughness:1}),cols*rows);
  mudMesh.receiveShadow=true;soilLayer.add(mudMesh);
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const position=new THREE.Vector3(((col+.5)/cols-.5)*width,.045+Math.random()*.02,((row+.5)/rows-.5)*depth);
    const tile={position,visible:true,index:soil.length,userData:{health:1}};
    soil.push(tile);updateTile(tile);
    mudMesh.setColorAt(tile.index,new THREE.Color().setHSL(.065,.38,.25+Math.random()*.045));
  }
  const bands=Math.max(2,Math.ceil(clusters/2));
  for(let row=0;row<bands;row++){
    const perRow=Math.floor((row+1)*clusters/bands)-Math.floor(row*clusters/bands);
    for(let col=0;col<perRow;col++){
      const x=((col+.5+(Math.random()-.5)*.12)/perRow-.5)*width;
      const z=((row+.5+(Math.random()-.5)*.15)/bands-.5)*depth;
      patches.push(plantPatch(x,z,width/perRow,depth/bands));
    }
  }
  for(let i=0;i<Math.min(4,1+S.mapLevel);i++){
    const roll=Math.random();
    const o=roll<.45?mesh(new THREE.DodecahedronGeometry(.3),0x606167):roll<.75?mesh(new THREE.SphereGeometry(.23,10,8),0xa64e2f):mesh(new THREE.CylinderGeometry(.18,.18,.08,16),0xd9b54c);
    o.position.set((Math.random()-.5)*width*.85,.02,(Math.random()-.5)*depth*.85);
    o.userData={kind:roll<.45?'石头':roll<.75?'螃蟹':'旧钱币',hit:0};
    obstacles.push(o);soilLayer.add(o);
  }
  S.scanReady=true;$('scanBtn').classList.remove('active');resize();resumeDig();
}
function resize(){
  if(!renderer)return;
  const r=canvas.getBoundingClientRect(),{width,depth}=fieldSize(S.mapLevel);
  if(!r.width||!r.height)return;
  renderer.setSize(r.width,r.height,false);
  camera.aspect=r.width/r.height;
  const focused=!overview && activePatch;
  const bounds=focused ? new THREE.Box3().setFromPoints(activePatch.segments.map(t=>t.position)) : null;
  const center=bounds ? bounds.getCenter(new THREE.Vector3()) : new THREE.Vector3();
  camera.position.set(center.x,8.6,center.z+10.5);
  camera.lookAt(center.x,-.15,center.z);
  camera.zoom=1;camera.updateProjectionMatrix();camera.updateMatrixWorld();
  const halfWidth=bounds ? (bounds.max.x-bounds.min.x)/2+.65 : width/2;
  const halfDepth=bounds ? (bounds.max.z-bounds.min.z)/2+.7 : depth/2;
  let zoom=focused?2.6:2;
  for(const x of [-halfWidth,halfWidth])for(const z of [-halfDepth,halfDepth]){
    const corner=new THREE.Vector3(center.x+x,0,center.z+z).project(camera);
    zoom=Math.min(zoom,.94/Math.abs(corner.x),.60/Math.abs(corner.y));
  }
  camera.zoom=zoom;camera.updateProjectionMatrix();
  $('areaBtn').textContent=overview?'返回近景':'全塘选区';
  if(overview)$('tip').textContent='点一处荷梗，放大这一区采挖';
}
function toggleArea(){
  if(!S.started || S.paused || !['dig','ready'].includes(S.phase) || pullLift>0)return;
  up();overview=!overview;resize();
  if(!overview)$('tip').textContent=S.phase==='ready'?'按住藕节向上拖':'沿荷梗方向按住冲泥';
}
function point(e){let r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(ndc,camera);return raycaster.ray.intersectPlane(ground,hit)?hit.clone():null}
function spray(p,dt){let radius=.58+S.scanner*.14,power=(1.35+S.pressure*.48)*dt,move=lastSpray?new THREE.Vector2(p.x-lastSpray.x,p.z-lastSpray.z):null,rootDir=new THREE.Vector2(tubers.at(-1).position.x-tubers[0].position.x,tubers.at(-1).position.z-tubers[0].position.z).normalize();if(move&&move.length()>.025){move.normalize();let alignment=Math.abs(move.dot(rootDir));for(let t of tubers)if(t.userData.reveal>.2&&Math.hypot(t.position.x-p.x,t.position.z-p.z)<.55&&alignment<.45){S.integrity=Math.max(30,S.integrity-dt*18);t.rotation.z+=dt*.25;$('tip').textContent='⚠ 顺着莲藕方向冲，横冲会伤到藕节！'}}lastSpray=p.clone();for(let o of obstacles){if(o.userData.cleared)continue;let d=Math.hypot(o.position.x-p.x,o.position.z-p.z);if(d<radius*.7){o.userData.hit+=dt;if(o.userData.kind==='螃蟹')o.position.x+=Math.sin(performance.now()*.01)*dt;if(o.userData.hit>.7){o.userData.cleared=true;if(o.userData.kind==='旧钱币'){S.money+=5;S.finds++;save();toast('发现旧钱币 +5');refresh()}else toast(o.userData.kind==='石头'?'石头挡路，已冲开！':'螃蟹跑掉了！');o.position.y=-2}}}for(let t of soil){if(!t.visible)continue;let d=Math.hypot(t.position.x-p.x,t.position.z-p.z);if(d<radius){t.userData.health-=power*(1-d/radius);t.position.y-=power*.08;if(t.userData.health<=0)t.visible=false;updateTile(t);mudMesh.instanceMatrix.needsUpdate=true}}let streams=S.pressure>=4?7:S.pressure>=2?5:3;for(let i=0;i<streams;i++){let d=new THREE.Mesh(new THREE.SphereGeometry(.035,6,5),new THREE.MeshBasicMaterial({color:i?0xb7e8f2:0x8ac8d8,transparent:true,opacity:.8}));d.position.copy(p).add(new THREE.Vector3((Math.random()-.5)*radius,.7+Math.random()*.4,(Math.random()-.5)*radius));d.userData={life:.45,v:new THREE.Vector3((Math.random()-.5)*1.5,-1-Math.random(),(Math.random()-.5)*1.5)};water.add(d)}beep(230,.018,.012)}
function reveal(){
  if(S.phase!=='dig')return;
  let shown=0;
  for(const t of tubers){
    const cover=t.userData.cover;
    t.userData.reveal=cover.filter(tile=>!tile.visible||tile.userData.health<=.18).length/Math.max(1,cover.length);
    shown+=t.userData.reveal;
  }
  if(shown/tubers.length>.68){
    S.phase='ready';setDigStep(3);$('tip').textContent='这串露出来了！按住藕节向上拖';beep(620,.14,.06);
  }
}
function down(e){if(!S.started||S.paused||S.pointer||!['dig','ready'].includes(S.phase))return;e.preventDefault();if(S.basket.length>=S.capacity)return toast('竹筐已满，点「去清洗出售」腾出筐位');let p=point(e);if(!p)return;
  if(overview){
    const size=fieldSize(S.mapLevel);
    if(Math.abs(p.x)>size.width/2 || Math.abs(p.z)>size.depth/2)return;
  }
  if(!pullLift){
    let nearest=activePatch,best=Infinity;
    for(const patch of patches)for(const segment of patch.segments){
      const distance=Math.hypot(p.x-segment.position.x,p.z-segment.position.z);
      if(distance<best){nearest=patch;best=distance}
    }
    if(nearest!==activePatch){selectPatch(nearest);S.phase='dig';setDigStep(2);lastSpray=null;reveal()}
  }
  if(overview){
    overview=false;resize();
    $('tip').textContent=S.phase==='ready'?'按住藕节向上拖':'已放大 · 按住泥面，沿藕节冲洗';
    return;
  }
  try{canvas.setPointerCapture?.(e.pointerId)}catch(_){}S.pointer={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,p};if(S.phase==='ready'&&(pullLift>0||raycaster.intersectObjects(tubers,true).length)){S.phase='pull';$('tip').textContent='稳住！向上拖，太快会掰断';beep(380,.06,.04)}}
function move(e){if(S.pointer?.id!==e.pointerId||S.paused)return;e.preventDefault();let p=point(e);if(p){S.pointer.x=e.clientX;S.pointer.y=e.clientY;S.pointer.p=p}}
function up(e){if(!S.pointer||(e&&e.pointerId!==S.pointer.id))return;if(S.phase==='pull'){S.phase='ready';$('tip').textContent='再向上多拖一点，就要出土了'}S.pointer=null}
function setDigStep(step){for(let i=1;i<=3;i++){let el=$('digStep'+i);el.classList.toggle('active',i===step);el.classList.toggle('done',i<step)}}
const TOOL_DATA={
 'dig:scoop':{name:'小水瓢',icon:'🥄',cost:0,power:1},'dig:water':{name:'手压水枪',icon:'💦',cost:120,power:1.5},'dig:fan':{name:'扇形喷头',icon:'🌊',cost:650,power:2},'dig:pump':{name:'抽泥泵',icon:'⚙️',cost:3200,power:3},'dig:drone':{name:'采藕无人机',icon:'🚁',cost:16000,power:5},
 'wash:hose':{name:'冲洗水管',icon:'🚿',cost:0,power:1},'wash:brush':{name:'藕节刷',icon:'🪥',cost:180,power:1.35},'wash:roller':{name:'电动滚刷',icon:'🧽',cost:900,power:1.8},'wash:bubble':{name:'气泡清洗机',icon:'🫧',cost:4500,power:2.5},'wash:line':{name:'自动清洗线',icon:'🏭',cost:22000,power:4}
};
const videoGoals={'dig:water':5,'dig:fan':10,'wash:brush':5,'wash:roller':10};
const washTrials = new Set();
function trialDuration(kind){return kind==='wash'?'本筐':'本次采挖'}
function renderToolCards(){
  document.querySelectorAll('[data-tool-kind][data-tool-id]').forEach(button=>{
    const {toolKind:kind,toolId:id}=button.dataset;
    const key=kind+':'+id, owned=S.tools.owned.includes(key), tried=S.tools.tried.includes(key);
    const selected=(kind==='dig'?S.digTool:S.washToolId)===id;
    const activeTrial=kind==='wash'?washTrials.has(key):selected;
    button.classList.toggle('owned',owned);
    button.classList.toggle('tried',tried&&!owned);
    button.classList.toggle('selected',selected);
    const goal=videoGoals[key], count=S.tools.views[key]||0;
    button.querySelector('small').textContent=owned?'已拥有':activeTrial?trialDuration(kind)+'试用中':
      tried?'看完整视频再试用':'首次免费试用';
    if(goal&&!owned)button.querySelector('small').textContent+=' · '+count+'/'+goal+' 永久';
  });
}
function chooseTool(kind,id){
  const key=kind+':'+id, tool=TOOL_DATA[key];
  if(!tool)return;
  const selected=(kind==='wash'?S.washToolId:S.digTool)===id;
  const trial=kind==='wash'?washTrials.has(key):selected;
  if(S.tools.owned.includes(key) || (trial && !(selected && videoGoals[key]))){
    activateTool(kind,id);return;
  }
  if(!S.tools.tried.includes(key)){
    S.tools.tried.push(key);
    if(kind==='wash')washTrials.add(key);
    activateTool(kind,id);save();
    toast(tool.name+'：首次免费试用，仅限'+trialDuration(kind));return;
  }
  up();pendingTool={kind,id,key,...tool};
  $('unlockIcon').textContent=tool.icon;
  $('unlockTitle').textContent='解锁 '+tool.name;
  const goal=videoGoals[key], count=S.tools.views[key]||0;
  $('unlockDesc').textContent='完整观看可在'+trialDuration(kind)+'试用。'+
    (goal?'累计看满 '+goal+' 次永久解锁，已完成 '+count+' 次。':'也可用金币永久购买。');
  $('videoToolBtn').textContent='🎬 看完整视频 · '+trialDuration(kind)+'试用'+(goal?'（'+count+'/'+goal+'）':'');
  $('buyToolBtn').textContent=tool.cost.toLocaleString()+' 金币永久购买';
  $('unlockScreen').classList.remove('hidden');
}
function activateTool(kind,id){if(kind==='dig')setDigTool(id);else S.washToolId=id;renderToolCards()}
function updateDigBadge(){
  const tool=TOOL_DATA['dig:'+S.digTool];
  $('toolBadge').textContent=tool.name+' · 水压 Lv.'+S.pressure+' · 范围 Lv.'+S.scanner;
}
function setDigTool(tool){
  if(!TOOL_DATA['dig:'+tool])return;
  S.digTool=tool;renderToolCards();updateDigBadge();
  $('tip').textContent=overview?'点一处荷梗，放大这一区采挖':S.phase==='ready'?'按住藕节向上拖':'按住泥面，沿藕的方向冲洗';
  setDigStep(S.phase==='ready'||S.phase==='pull'?3:2);
}
const pressureYield=[1,1.1,1.25,1.4,1.6,1.8];
function yieldCount(){
  const rareBonus=[1,1,1.25,1.5][rarity-1];
  return Math.round(maps[S.mapLevel].yield*pressureYield[S.pressure-1]*rareBonus);
}
function showGoalMedal(){
  if(S.harvested<HARVEST_GOAL||S.medalEarned)return;
  S.medalEarned=true;save();
  $('medalTotal').textContent='累计收获 '+S.harvested.toLocaleString()+' 根莲藕';
  $('medalScreen').classList.remove('hidden');$('medalContinue').focus();
  beep(880,.25,.07);navigator.vibrate?.([35,40,80]);
}
$('medalContinue').onclick=()=>$('medalScreen').classList.add('hidden');
function finish(){S.phase='done';S.pointer=null;let roots=yieldCount(),length=(tubers.length*(.26+Math.random()*.07)).toFixed(1),mult=[1,1.25,1.7,2.8][rarity-1],value=Math.max(8,Math.round(roots*3.2*S.integrity/100*mult)),names=['清水脆藕','双胞胎藕','红玉金丝藕','百年九节藕王'],name=names[rarity-1];$('resultTag').textContent=S.integrity>=85?'啵！整片出土 · 好手艺':S.integrity>=60?'有点磕碰':'藕断丝连';$('resultTitle').textContent=name+' × '+roots;$('integrityText').textContent=Math.round(S.integrity)+'%';$('lengthText').textContent=length+'米 · '+tubers.length+'节/串';$('rarityText').textContent='★'.repeat(rarity);$('valueText').textContent=roots+'根 · 预估'+value+'币';$('continueBtn').dataset.value=value;$('continueBtn').dataset.count=roots;$('continueBtn').textContent=S.basket.length>=S.capacity?'竹筐已满 · 去清洗':S.basket.length+1>=S.capacity?'装筐并去清洗':'装进竹筐';$('resultCard').classList.remove('hidden');navigator.vibrate?.(S.integrity>85?[25,30,60]:35);beep(760,.28,.1)}
function tick(dt){if(S.paused||S.phase==='wash')return;if(S.pointer&&S.phase==='dig'){let n=Math.ceil(TOOL_DATA['dig:'+S.digTool]?.power||1);for(let i=0;i<n;i++)spray(S.pointer.p,dt)}if(S.pointer&&S.phase==='pull'){let dy=S.pointer.lastY-S.pointer.y,dx=S.pointer.x-S.pointer.lastX,speed=Math.hypot(dx,dy)/Math.max(dt,.01);if(speed>700||Math.abs(dx)>Math.abs(dy)*1.4)S.integrity=Math.max(35,S.integrity-dt*(speed>900?34:13));if(dy>0){let lift=dy*.009;pullLift+=lift;lotus.position.y+=lift;lotus.rotation.z+=dx*.0007}S.pointer.lastX=S.pointer.x;S.pointer.lastY=S.pointer.y;if(pullLift>2.45)finish()}for(let d of [...water.children]){d.userData.life-=dt;d.position.addScaledVector(d.userData.v,dt);d.userData.v.y-=3.5*dt;d.material.opacity=Math.max(0,d.userData.life*2);if(d.userData.life<=0){d.geometry.dispose();d.material.dispose();water.remove(d)}}reveal();}
function loop(){
  requestAnimationFrame(loop);
  const dt=Math.min(.04,clock.getDelta());
  if(!S.started || S.paused || document.hidden || S.phase==='wash' || pendingTool)return;
  if(!$('mapScreen').classList.contains('hidden') || !$('privacyScreen').classList.contains('hidden') || !$('medalScreen').classList.contains('hidden'))return;
  tick(dt);renderer.render(scene,camera);
}
function baskets(){let b=$('basketSlots'),total=S.basket.reduce((n,x)=>n+x.count,0);b.textContent='';for(let i=0;i<S.capacity;i++){let s=document.createElement('div');s.className='slot'+(i<S.basket.length?' filled':'');s.textContent=i<S.basket.length?(S.basket[i].count>99?'×'+S.basket[i].count:'🪷 '+S.basket[i].count):'·';b.appendChild(s)}$('basketText').textContent=S.basket.length;$('capacityText').textContent=S.capacity;$('basketLotusText').textContent=total.toLocaleString();$('sellBtn').disabled=!S.basket.length}
const upgradePrices=[100,250,500,1000,2000];
const level=k=>k==='basket'?S.capacity-2:S[k];
const maps=[{name:'村口浅塘',icon:'🌱',need:0,cost:0,yield:5},{name:'十亩荷塘',icon:'🪷',need:100,cost:300,yield:18},{name:'深水藕场',icon:'🌊',need:1000,cost:2500,yield:55},{name:'机械化基地',icon:'🏭',need:10000,cost:18000,yield:140},{name:'百年莲湖',icon:'🏞️',need:50000,cost:80000,yield:300}];
function refresh(){const size=fieldSize(S.mapLevel);$('fieldText').textContent=size.width*size.depth+'㎡ · 余 '+patches.length+' 串';$('moneyText').textContent=Math.floor(S.money).toLocaleString();$('pondText').textContent='第 '+S.pond+' 关 · '+maps[S.mapLevel].name;$('harvestText').textContent=S.harvested.toLocaleString();$('harvestBar').style.width=Math.min(100,S.harvested/1000)+'%';$('soundBtn').textContent=S.sound?'🔊':'🔇';updateDigBadge();baskets();for(let k of ['pressure','scanner','basket']){let l=level(k),c=upgradePrices[l-1];$(k+'Level').textContent=l>=6?'Lv.6 · 已满级':'Lv.'+l+' · '+c.toLocaleString()+'币';document.querySelector(`[data-upgrade="${k}"]`).disabled=S.money<c||l>=6}renderMap()}
function expansionReady(index,balance=S.money){
  const pond=maps[index];
  return !!pond && index===S.mapLevel+1 && S.harvested>=pond.need && balance>=pond.cost;
}
function renderMap(){
  const box=$('mapCards');
  box.replaceChildren();
  $('mapBtn').textContent=expansionReady(S.mapLevel+1)?'🗺 可拓塘':'🗺 拓塘';
  maps.forEach((pond,index)=>{
    const next=index===S.mapLevel+1;
    const ready=expansionReady(index);
    const card=document.createElement('div');
    card.className='map-card'+(index===S.mapLevel?' current':index>S.mapLevel&&!ready?' locked':'');
    const detail=next&&!ready
      ? '还差 '+Math.max(0,pond.need-S.harvested).toLocaleString()+' 根藕、'+Math.max(0,pond.cost-S.money).toLocaleString()+' 金币'
      : '每次基础 '+pond.yield.toLocaleString()+' 根';
    card.innerHTML=`<span class="map-icon">${pond.icon}</span><span class="map-info"><b>${pond.name}</b><small>${fieldSize(index).width*fieldSize(index).depth}㎡ · ${fieldSize(index).clusters} 串 · ${detail}</small></span><button class="map-action"></button>`;
    const button=card.querySelector('button');
    button.disabled=!ready;
    if(index===S.mapLevel)button.textContent='当前莲塘';
    else if(index<S.mapLevel)button.textContent='已承包';
    else if(next)button.textContent=ready?'承包 · '+pond.cost.toLocaleString()+' 币':'条件未齐';
    else button.textContent='先拓前一塘';
    if(ready)button.onclick=()=>unlockMap(index);
    box.appendChild(card);
  });
}
function unlockMap(index){
  if(!expansionReady(index))return;
  if(S.phase==='done')packHarvest();
  S.pointer=null;
  S.money-=maps[index].cost;
  S.mapLevel=index;
  save();
  newLotus();
  setDigStep(2);
  $('mapScreen').classList.add('hidden');
  toast('已进入'+maps[index].name+'，基础产量 '+maps[index].yield+' 根');
}
function scan(){if(!S.started||S.paused)return;if(!S.scanReady)return toast('声呐正在冷却');S.scanReady=false;$('scanBtn').classList.add('active');$('tip').textContent=rarity>=3?'声呐强信号：泥下有稀有莲藕！':'声呐已标记荷梗与异物';let targets=[tubers[Math.floor(tubers.length/2)],...obstacles.filter(o=>o.position.y>-1)];for(let t of targets){let ring=new THREE.Mesh(new THREE.RingGeometry(.35,.43,32),new THREE.MeshBasicMaterial({color:t===targets[0]?0x63ffe0:0xffca68,side:THREE.DoubleSide,transparent:true,opacity:.9}));ring.rotation.x=-Math.PI/2;ring.position.set(t.position.x,.35,t.position.z);ring.userData={life:1.6,v:new THREE.Vector3()};water.add(ring)}beep(820,.18,.05);setTimeout(()=>{$('scanBtn').classList.remove('active');S.scanReady=true},4200)}
function upgrade(k){let l=level(k);if(l>=6)return;let c=upgradePrices[l-1];if(S.money<c)return toast('还差 '+(c-S.money)+' 枚金币');S.money-=c;k==='basket'?S.capacity++:S[k]++;beep(560,.12,.07);toast(k==='pressure'?'水流更强了！':k==='scanner'?'冲洗范围扩大！':'竹筐扩容成功！');save();refresh()}
function packHarvest(){
  const button=$('continueBtn');
  const count=Number(button.dataset.count);
  const result=stashHarvest(S.basket,S.capacity,{value:Number(button.dataset.value),count});
  if(result.added){
    patches=patches.filter(patch=>patch!==activePatch);dispose(activePatch.group);activePatch=null;
    S.harvested+=count;
    save();
    refresh();
    if([100,1000,10000,50000].some(n=>S.harvested-count<n&&S.harvested>=n))toast('数量里程碑达成！前往拓塘查看');
  }
  S.phase='packed';
  return result.next;
}
let washBasket=null, washCount=0, pondPhase='dig';
function leaveWash(){
  if(S.phase!=='wash')return;
  $('stationScreen').classList.add('hidden');
  S.phase=pondPhase;
  if(pondPhase==='packed')resumeDig();
  $('sellBtn').focus();
}
function sell(){
  if(S.phase==='done')packHarvest();
  if(!S.basket.length||S.phase==='wash')return;
  up();pondPhase=S.phase;S.phase='wash';
  if(washBasket===S.basket && washCount===S.basket.length){
    $('stationScreen').classList.remove('hidden');
    $('washer').dataset.lastX='';$('washer').dataset.lastY='';

    $('leaveWashBtn').focus();return;
  }
  washBasket=S.basket;washCount=S.basket.length;
  $('resultCard').classList.add('hidden');S.pendingSale=S.basket.reduce((a,b)=>a+b.value,0);let roots=S.basket.reduce((a,b)=>a+b.count,0);S.pendingWeight=Math.max(.6,roots*.38);S.wash=0;S.washStep=1;let station=$('stationScreen');station.className='overlay station';$('stationTitle').textContent='亲手洗净 '+roots.toLocaleString()+' 根藕';$('weightText').textContent='0.0 kg';$('washerMud').style.opacity='.55';$('cleanBar').style.width='0%';$('collectSaleBtn').classList.add('hidden');setWashStep(1);initWash3D();renderToolCards()}
function setWashStep(step){S.washStep=step;S.wash=0;$('cleanBar').style.width='0%';let station=$('stationScreen');station.classList.toggle('step-2',step===2);station.classList.toggle('step-3',step===3);for(let i=1;i<=3;i++){let el=$('washStep'+i);el.classList.toggle('active',i===step);el.classList.toggle('done',i<step)}let data={1:['🚿','按住拖动整串莲藕，用水枪冲掉浮泥','第1步：转动莲藕，冲洗全部表面'],2:['🪥','左右转动莲藕，刷净藕节缝隙','第2步：操控整串莲藕刷洗缝隙'],3:['💧','上下翻动莲藕，完成清水漂洗','第3步：翻动莲藕至水体清澈']}[step];$('washTool').textContent=data[0];$('scrubHint').textContent=data[1];$('stationText').textContent=data[2];$('washer').dataset.lastX='';$('washer').dataset.lastY='';beep(440+step*110,.1,.04)}
function scrub(e){if(S.paused||pendingTool||$('stationScreen').classList.contains('hidden')||$('stationScreen').classList.contains('washed')||!e.buttons&&e.type!=='pointerdown')return;e.preventDefault();let lx=Number($('washer').dataset.lastX||e.clientX),ly=Number($('washer').dataset.lastY||e.clientY),dx=Math.abs(e.clientX-lx),dy=Math.abs(e.clientY-ly),power=TOOL_DATA['wash:'+S.washToolId]?.power||1,gain=(S.washStep===1?(dx+dy+5)*.23:S.washStep===2?(dx+2)*.34:(dy+3)*.4)*power;$('washer').dataset.lastX=e.clientX;$('washer').dataset.lastY=e.clientY;S.wash=Math.min(100,S.wash+gain);$('cleanBar').style.width=S.wash+'%';let total=(S.washStep-1)*33+S.wash/3;$('washerMud').style.opacity=String(Math.max(0,.55*(1-total/100)));$('washTool').style.left=(Math.max(5,Math.min(205,e.offsetX||30)))+'px';if(washLotus){washLotus.rotation.y+=dx*.012;washLotus.rotation.x+=dy*.007;cleanWashModel(total)}$('stationText').textContent=S.wash<45?'继续转动，污泥正在脱落……':S.wash<85?'整串莲藕正在变白！':'最后几下！';if(S.wash>=100){if(S.washStep<3){setWashStep(S.washStep+1)}else finishWash()}}
function expansionHint(){
  const next=maps[S.mapLevel+1];
  if(!next)return '五张莲塘地图已全部开通';
  const roots=Math.max(0,next.need-S.harvested);
  const coins=Math.max(0,next.cost-(S.money+S.pendingSale));
  if(!roots&&!coins)return '领取后可承包「'+next.name+'」，点「拓塘」进入';
  return '领取后距「'+next.name+'」还差 '+roots.toLocaleString()+' 根藕、'+coins.toLocaleString()+' 金币';
}
function finishWash(){if($('stationScreen').classList.contains('washed'))return;let station=$('stationScreen');station.classList.add('washed');for(let i=1;i<=3;i++){$('washStep'+i).classList.remove('active');$('washStep'+i).classList.add('done')}$('washerMud').style.opacity='0';cleanWashModel(100);$('weightText').textContent=S.pendingWeight.toFixed(1)+' kg';$('stationText').textContent='三道清洗完成！收购价 '+S.pendingSale+' 币';$('expansionHint').textContent=expansionHint();$('collectSaleBtn').textContent='领取 '+S.pendingSale+' 金币 · 进入第 '+(S.pond+1)+' 关';$('collectSaleBtn').classList.remove('hidden');beep(680,.18,.08);navigator.vibrate?.([20,30,50])}
function collectSale(){if(S.phase!=='wash'||!$('stationScreen').classList.contains('washed')||!S.basket.length)return;washTrials.clear();if(!S.tools.owned.includes('wash:'+S.washToolId))S.washToolId='hose';S.money+=S.pendingSale;S.basket=[];S.pond++;S.pendingSale=0;$('stationScreen').classList.add('hidden');save();resumeDig();toast('第 '+S.pond+' 关 · '+maps[S.mapLevel].name+'，继续下塘');showGoalMedal()}
function beep(f,d,v){if(!S.sound)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.setValueAtTime(v,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch(_){}}
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1800)}
function buyPendingTool(){if(!pendingTool)return;if(S.money<pendingTool.cost)return toast('金币不足，还差 '+(pendingTool.cost-S.money));S.money-=pendingTool.cost;S.tools.owned.push(pendingTool.key);activateTool(pendingTool.kind,pendingTool.id);save();refresh();$('unlockScreen').classList.add('hidden');toast(pendingTool.name+' 已永久解锁');pendingTool=null}
async function requestVideoUnlock(){
  const tool=pendingTool, button=$('videoToolBtn');
  if(!tool || button.disabled)return;
  const adapter=window.requestRewardedToolUnlock;
  if(typeof adapter!=='function')return toast('激励视频暂未开放');
  const label=button.textContent;
  button.disabled=true;button.textContent='广告加载中…';
  try{
    const result=await adapter({placement:tool.kind+'_'+tool.id+'_trial'});
    if(pendingTool!==tool)return;
    if(result?.isEnded!==true)return toast('未看完视频，进度已保留');
    const goal=videoGoals[tool.key];
    let message=tool.name+'：'+trialDuration(tool.kind)+'试用';
    if(goal){
      const count=Math.min(goal,(S.tools.views[tool.key]||0)+1);
      S.tools.views[tool.key]=count;
      message+=' · 已看 '+count+'/'+goal;
      if(count===goal){
        if(!S.tools.owned.includes(tool.key))S.tools.owned.push(tool.key);
        message=tool.name+' 已永久解锁';
      }
    }
    if(tool.kind==='wash')washTrials.add(tool.key);
    activateTool(tool.kind,tool.id);save();
    $('unlockScreen').classList.add('hidden');pendingTool=null;toast(message);
  }catch{if(pendingTool===tool)toast('暂无可用广告，请稍后再试')}
  finally{button.disabled=false;if(pendingTool===tool)button.textContent=label}
}
function pause(value){
  if(S.paused===value)return;
  up();lastSpray=null;S.paused=value;
  $('pauseScreen').classList.toggle('hidden',!value);
  $('pauseMenu').classList.remove('hidden');$('restartPrompt').classList.add('hidden');
  if(value)$('resumeBtn').focus();
}
function restartGame(){
  if(!S.paused || $('restartPrompt').classList.contains('hidden'))return;
  const tools=S.tools, sound=S.sound;
  Object.assign(S,freshState(),{tools,sound,started:true});
  pendingTool=null;washTrials.clear();pullLift=0;
  for(const el of document.querySelectorAll('.overlay'))el.classList.add('hidden');
  $('resultCard').classList.add('hidden');$('restartPrompt').classList.add('hidden');
  $('pauseMenu').classList.remove('hidden');
  newLotus();save();toast('已重新开始 · 第 1 关');
}
$('leaveWashBtn').onclick=leaveWash;
$('privacyBtn').onclick=()=>{
  up();
  const frame=$('privacyContent');
  if(!frame.hasAttribute('src'))frame.src=frame.dataset.src;
  $('privacyScreen').classList.remove('hidden');$('closePrivacyBtn').focus();
};
$('closePrivacyBtn').onclick=()=>{$('privacyScreen').classList.add('hidden');$('privacyBtn').focus()};
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||event.repeat)return;
  const routes=[
    ['restartPrompt','cancelRestart'],['pauseScreen','resumeBtn'],['medalScreen','medalContinue'],
    ['privacyScreen','closePrivacyBtn'],['unlockScreen','closeUnlockBtn'],['mapScreen','closeMapBtn'],
    ['stationScreen','leaveWashBtn'],['resultCard','continueBtn']
  ];
  const top=routes.find(([panel])=>$(panel).getClientRects().length);
  if(top){event.preventDefault();$(top[1]).click()}
  else if(S.started){if(overview)toggleArea();else pause(true)}
});
window.addEventListener('blur',()=>up());
// Cancel the browser's long-press actions without consuming touch or pointer input.
function preventGameSelection(event){
  event.preventDefault();
}
document.addEventListener('selectstart',preventGameSelection);
document.addEventListener('contextmenu',preventGameSelection);
document.addEventListener('copy',preventGameSelection);
document.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='a')event.preventDefault();
});
$('areaBtn').onclick=toggleArea;
$('resetBtn').onclick=()=>{
  $('pauseMenu').classList.add('hidden');$('restartPrompt').classList.remove('hidden');$('cancelRestart').focus();
};
$('cancelRestart').onclick=()=>{
  $('restartPrompt').classList.add('hidden');$('pauseMenu').classList.remove('hidden');$('resumeBtn').focus();
};
$('confirmRestart').onclick=restartGame;
canvas.onpointerdown=down;canvas.onpointermove=move;canvas.onpointerup=up;canvas.onpointercancel=up;canvas.onlostpointercapture=up;$('scanBtn').onclick=scan;$('startBtn').onclick=()=>{S.started=true;$('startScreen').classList.add('hidden');setDigTool('scoop');setDigStep(2);beep(420,.1,.06);resize();if(S.basket.length>=S.capacity)sell();else if(!S.basket.length)showGoalMedal()};$('continueBtn').onclick=()=>{if(S.phase!=='done')return;if(packHarvest()==='wash'){sell();return}resumeDig()};$('sellBtn').onclick=sell;$('collectSaleBtn').onclick=collectSale;$('washer').onpointerdown=e=>{try{e.currentTarget.setPointerCapture?.(e.pointerId)}catch(_){}e.currentTarget.dataset.lastX=e.clientX;e.currentTarget.dataset.lastY=e.clientY;scrub(e)};$('washer').onpointermove=scrub;$('washer').onpointerup=e=>{e.currentTarget.dataset.lastX='';e.currentTarget.dataset.lastY=''};document.querySelectorAll('[data-tool-kind][data-tool-id]').forEach(b=>b.onclick=()=>chooseTool(b.dataset.toolKind,b.dataset.toolId));$('buyToolBtn').onclick=buyPendingTool;$('videoToolBtn').onclick=requestVideoUnlock;$('closeUnlockBtn').onclick=()=>{pendingTool=null;$('unlockScreen').classList.add('hidden')};$('mapBtn').onclick=()=>{up();$('mapScreen').classList.remove('hidden');renderMap();$('closeMapBtn').focus()};$('closeMapBtn').onclick=()=>{$('mapScreen').classList.add('hidden');$('mapBtn').focus()};$('soundBtn').onclick=()=>{S.sound=!S.sound;save();refresh()};$('pauseBtn').onclick=()=>pause(true);$('resumeBtn').onclick=()=>pause(false);document.querySelectorAll('.upgrade').forEach(b=>b.onclick=()=>upgrade(b.dataset.upgrade));document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.started&&!$('videoToolBtn').disabled)pause(true)});addEventListener('resize',resize);load();refresh();init();setDigTool('scoop');setDigStep(2);renderToolCards();resize();
