const $=s=>document.querySelector(s), canvas=$('canvas'), c=canvas.getContext('2d');
c.scale(2,2);
const titles={
 get 0(){return storyText('watch.name')},
 get 1(){return storyText('mirror.name')},
 get 2(){return storyText('letter.name')},
 get 3(){return storyText('disc.name')},
 get 4(){return storyText('camera.name')},
 get 5(){return storyText('plate.name')}
};
const orders={
 get 0(){return storyText('watch.order')},
 get 1(){return storyText('mirror.order')},
 get 2(){return storyText('letter.order')}
};
const save={entries:[],supplies:0};
let n=save.entries.length,s=0,back=false,work=0,ending='',ledger=false,drag=null,light=0,offset=52,noticed=false;
const gold='#c59e60', ink='#403729';
function circle(x,y,r,fill,stroke){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke()}}
function line(x,y,X,Y,color,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function words(t,x,y,size,color){c.fillStyle=color;c.font=size+'px Georgia,serif';c.textAlign='center';c.fillText(t,x,y)}
function metal(colors){let g=c.createLinearGradient(105,60,290,220);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function watch(){let brass=metal(['#4c351d','#fff0bf','#a3783f','#e5c27c','#573a21']);circle(200,35,15,brass);circle(200,35,10,'#44382a');c.fillStyle=brass;c.fillRect(191,43,18,13);circle(200,149,98,brass,ink);circle(200,149,89,brass,ink);
if(s>=2&&!ledger&&s<5){circle(200,149,84,'#453c30');for(const [x,y,r] of [[170,128,35],[221,158,30],[177,192,19],[241,107,16]]){c.save();c.translate(x,y);c.rotate(work/70);for(let i=0;i<16;i++){c.rotate(Math.PI/8);c.fillStyle=gold;c.fillRect(-3,-r-3,6,8)}circle(0,0,r,brass);circle(0,0,r*.74,'#574637');for(let i=0;i<5;i++){c.rotate(Math.PI*2/5);line(0,0,r*.78,0,gold,4)}circle(0,0,4,'#912f36');c.restore()}if(s<4){line(185,133,223,157,'#ac463e',3);line(223,157,242,192,'#ac463e',2);circle(223,157,6,'#8e7960',ink)}return}
if(back&&!ledger&&s<2){words(storyText('watch.engraving'),200,147,12,ink);line(158,180,228,163,'#6e583d');line(162,183,225,167,'#816c4c');line(267,157,286,161,'#b14437',3);return}
circle(200,149,82,'#e4d7b8',ink);for(let i=0;i<60;i++){let a=i*Math.PI/30;line(200+Math.sin(a)*74,149-Math.cos(a)*74,200+Math.sin(a)*(i%5?77:80),149-Math.cos(a)*(i%5?77:80),ink,i%5?1:2)}for(let i=1;i<=12;i++){let a=i*Math.PI/6;words(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i%12],200+Math.sin(a)*64,154-Math.cos(a)*64,13,ink)}words('夜 航',200,122,9,ink);line(200,149,182,112,ink,4);line(200,149,251,161,'#223f4b',3);circle(200,149,4,gold)}
function mirror(){c.save();c.translate(200,132);c.scale(.85,1);circle(0,0,112,metal(['#564337','#bd9970','#634a36']),ink);circle(0,0,104,metal(['#859087','#e2e4d2','#667878','#bfc4ad']));c.beginPath();c.arc(0,0,99,0,Math.PI*2);c.clip();c.fillStyle='#e9eed942';c.rotate(-.3);c.fillRect(light-90,-140,28,290);c.fillRect(light-55,-140,5,290);c.rotate(.3);if(s>=1){c.globalAlpha=.65;circle(32,-6,10,'#514f47');circle(32,27,24,'#514f47');c.globalAlpha=1}for(let i=0;i<Math.max(0,28-Math.floor(work/3));i++){let a=i*.18;circle(Math.cos(a)*94,Math.sin(a)*94,3+(i%4),'#726756')}c.restore()}
function paper(){for(let k=0;k<2;k++){let x=75+k*121+(k?offset:0),y=56+k*2;c.fillStyle=k?'#dec89d':'#e8d3a8';c.fillRect(x,y,120,156);for(let j=0;j<95;j++){let a=x+(j*37%116),b=y+(j*51%153);line(a,b,a+3,b+1,'#986f412b')}const chars=Array.from(k?storyText('letter.right'):storyText('letter.left')),spacing=Math.min(29,114/Math.max(1,chars.length-1));chars.forEach((char,j)=>words(char,x+55,y+29+j*spacing,Math.min(17,spacing),'#695745'));line(x,y+88,x+120,y+88,'#977e58');words(k?'◖':'◗',x+(k?4:116),y+97,20,'#995347')}if(!s){c.fillStyle='#aa8655';c.beginPath();c.moveTo(75,56);c.lineTo(112,56);c.lineTo(75,92);c.fill()}}
function draw(){let g=c.createRadialGradient(175,65,4,200,150,235);g.addColorStop(0,'#80694c');g.addColorStop(1,'#272724');c.fillStyle=g;c.fillRect(0,0,400,270);for(let i=0;i<45;i++)line(0,i*7,400,i*7+Math.sin(i)*8,'#251b191e');[watch,mirror,paper][Math.min(2,n)]()}
function btn(t,f){let b=document.createElement('button');b.textContent=t;b.onclick=f;$('#controls').append(b)}
function finish(t){ending=t;s=5;render()}
function deposit(){shopDeposit()}
function render(){draw();$('#controls').replaceChildren();$('#number').textContent='帘后修复间 · 夜班委托';$('#name').textContent=titles[n]||'天亮收铺';$('#order').textContent=orders[n]||storyText('shop.closed');$('progress').value=ledger||n>=3?100:s*18;let h='';$('#step').textContent=ledger?'客人离店 · 账本':s===5?'交还旧物':'灯下工作台';
if(ledger){h='已收下工钱。耗材库存 '+save.supplies+' 份。';btn('合上账本',()=>{n=save.entries.length;s=work=light=0;offset=52;back=ledger=noticed=false;render()})}
else if(n>=3){h=storyText('shop.recap')}
else if(s===5){h=storyText(ending);btn('送客 · 记账',deposit)}
else if(n===0){h=['试着上弦听声，或翻面找开盖处。','用指尖沿右侧红线向外挑开表盖。','沿齿轮缓缓拖动，找出卡住的位置。','红线绕进了固定夹。怎样取出它？','按住红线旁的固定夹，慢慢向上拖出。'][s];if(s===0){btn(back?'查看表盘':'翻看背盖',()=>{back=!back;render()});btn('上弦听声',()=>{tick();$('#hint').textContent='嗒、嗒……空了一拍。翻到背面看看。'});if(back)btn('检查红线',()=>{s++;render()})}if(s===3){btn('剪断红线',()=>finish('watch.cut'));btn('松开固定夹',()=>{s++;work=0;render()})}}
else if(n===1){h=['横向拖动镜面调节反光，寻找漏银处。','沿镜面边缘擦去氧化斑，让影子显出来。',storyText('mirror.legacyFinding')][s];if(s===2){btn('补齐银层',()=>finish('mirror.silver'));btn('留下灯影',()=>finish('mirror.keep'))}}
else{h=[storyText('letter.lift'),'横拖右页，对齐折痕旁的两枚半印。',storyText('letter.stamp')][s];if(s===2)btn('压平补纸',()=>finish('letter.end'))}
$('#hint').textContent=h}
let audio;function tick(){try{audio??=new AudioContext();audio.resume();for(let i=0;i<2;i++){let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=760;g.gain.value=.035;o.connect(g);g.connect(audio.destination);o.start(audio.currentTime+i*.32);o.stop(audio.currentTime+i*.32+.04)}}catch{}}
function point(e){let r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*400/r.width,(e.clientY-r.top)*270/r.height]}
canvas.onpointerdown=e=>{if(drag||ledger||s===5||n>=3)return;let [x,y]=point(e);drag={x,y,id:e.pointerId};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;let [x,y]=point(e),dx=x-drag.x,dy=y-drag.y,d=Math.hypot(dx,dy),old=s;
if(n===0){if(s===1&&drag.x>251&&Math.abs(drag.y-160)<26&&dx>0)work+=dx;if(s===2&&Math.hypot(x-200,y-146)<73)work+=d;if(s===4&&Math.hypot(x-223,y-147)<43)work+=Math.max(0,-dy);if((s===1&&work>12)||(s===2&&work>100)){s++;work=0}else if(s===4&&work>24){drag=null;finish('watch.keep');return}}
if(n===1){if(!s){light=Math.max(-80,Math.min(120,light+dx));if(light>45)s++}else if(s===1){let dist=Math.hypot((x-200)/.85,y-132);if(dist>73&&dist<114)work+=d*.6;if(work>=84)s++}}
if(n===2){if(!s&&drag.x<148&&drag.y<134&&dx+dy>0){work+=dx+dy;if(work>48)s++}else if(s===1&&drag.x>=185){offset=Math.max(-18,Math.min(66,offset+dx));if(Math.abs(offset)<5){offset=0;s++}}}
drag=old===s?{x,y,id:e.pointerId}:null;render()};canvas.onlostpointercapture=()=>drag=null;
$('#archive').onclick=()=>{$('#records').textContent=save.entries.map((v,i)=>titles[i]+'　'+v).join(' ／ ')||'第一位客人还在等候。';$('dialog').showModal()};render();
