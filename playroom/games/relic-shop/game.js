const cases=[
['末班车的怀表','「师傅，把它拨快一分钟吧。我爸在站台上等了三十年。」','◷','铜','表盖内刻着两行时间。下面那行，是父亲每晚等她下班的点。'],
['照不出人的镜子','「镜子里那盏灯，昨晚又亮了。」','◉','银','灯下渐渐显出一只伸向门锁的小手。她终于记起，儿时是谁给她留门。'],
['无人签收的信','「邮戳是明天，可这封信已经退回七次了。」','✉','纸','背光处浮出收件人的童年乳名。原来这七次，她都在给自己写信。'],
['阁楼门牌','「拆迁那年，我们楼只有五层。」','陆','铜','门牌背面刻着孩子们的名字。第六层是他们用旧床单搭起的阁楼。'],
['倒走的罗盘','「它一直指向已经填平的井。」','✥','铜','指针停在刻着故乡的小点上。来客收起罗盘，说今晚认得回去的路了。'],
['雨夜戏票','「戏散了，可我还能听见叫好。」','戲','纸','票根上两枚相邻座号重新浮现。这次她替缺席的那个人鼓了掌。'],
['旧校铃','「每次响，门口就多一双湿鞋。」','♧','铜','铃身刻着停课那天的日期。门外响起一句迟到了很久的“老师再见”。'],
['合影底片','「最边上的人，总是被光吃掉。」','▣','纸','边缘慢慢显出照相师跑进画面时扬起的衣角。全家终于到齐。'],
['渡口银币','「船家每晚都找我同一枚钱。」','壹','银','币缘的小缺口正好嵌进船票。欠了半生的那趟渡资终于结清。'],
['双鱼吊坠','「半条鱼，怎么会有两个影子？」','魚','银','磨亮后，两条鱼在桌面投出完整的圆。来客松开了一直攥紧的手。'],
['未寄的地图','「每折一次，家就远一点。」','山','纸','展开最后一道折痕，一条铅笔画的小巷通到了如今的门牌。'],
['铺主的钥匙','「最后一件，留给守夜的人。」','⚿','铜','钥匙转动，铺后的小窗第一次透进晨光。窗台压着十二封谢笺。']
];
const $=s=>document.querySelector(s), canvas=$('canvas'), ctx=canvas.getContext('2d'), key='relic-shop-v1';
let done=0;try{const n=Number(localStorage.getItem(key));if(Number.isInteger(n)&&n>=0&&n<=cases.length)done=n}catch{}
let stage=0,clean=new Set(),pointer=null,paused=false;
function item(){return cases[Math.min(done,cases.length-1)]}
function draw(){
 ctx.clearRect(0,0,400,270);const g=ctx.createRadialGradient(196,105,8,200,139,218);g.addColorStop(0,'#71654b');g.addColorStop(1,'#222824');ctx.fillStyle=g;ctx.fillRect(0,0,400,270);
 const paper=item()[3]==='纸';ctx.save();ctx.translate(200,133);ctx.rotate(-.075);ctx.shadowBlur=18;ctx.shadowColor='#101410';ctx.fillStyle=paper?'#d4bc93':item()[3]==='银'?'#99aba5':'#b89a62';ctx.beginPath();if(paper)ctx.rect(-98,-73,196,146);else ctx.arc(0,0,90,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#5a503a';ctx.lineWidth=2;ctx.stroke();ctx.scale(.89,.89);ctx.stroke();ctx.fillStyle='#424536';ctx.font='82px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(item()[2],0,0);ctx.restore();
 if(stage===0)for(let i=0;i<16;i++){if(clean.has(i))continue;let x=145+i%4*36,y=78+Math.floor(i/4)*36;let stain=ctx.createRadialGradient(x,y,2,x,y,27);stain.addColorStop(0,'#44392ceb');stain.addColorStop(1,'#51432f00');ctx.fillStyle=stain;ctx.fillRect(x-27,y-27,54,54)}
 if(stage<2){ctx.strokeStyle='#382f26';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(238,70);ctx.lineTo(218,102);ctx.lineTo(229,112);ctx.lineTo(208,139);ctx.stroke()}
}
function button(title,fn){let b=document.createElement('button');b.textContent=title;b.onclick=fn;$('#controls').append(b)}
function render(){let end=done===cases.length;$('#number').textContent=end?'终章 · 天明':'第 '+String(done+1).padStart(2,'0')+' 夜 / 十二夜';$('#name').textContent=end?'修复铺打烊了':item()[0];$('#order').textContent=end?'十二件旧物，各有归处。':item()[1];$('#step').textContent=end?'全卷完':['第一道工序 · 软刷除尘','第二道工序 · 选材补缺','交付委托 · 旧事显影'][stage];$('#hint').textContent=end?'翻开藏档，可以重读每位客人的故事。':['在遗物上来回擦拭，扫净深色尘斑。','观察遗物的材质，选择相配的修补材料。',item()[4]][stage];$('progress').value=end||stage===2?100:stage===1?75:clean.size*4;$('#controls').replaceChildren();if(!end&&stage===1)for(const [m,t] of [['铜','铜粉'],['银','银泥'],['纸','补纸']])button(t,()=>{if(m===item()[3]){stage=2;render()}else $('#hint').textContent='材料与原件不合，再看看断口的色泽。'});if(!end&&stage===2)button('交付并落档',()=>{done++;try{localStorage.setItem(key,done)}catch{}stage=0;clean.clear();render()});draw()}
function brush(e){if(pointer!==e.pointerId||stage||done===cases.length||paused)return;let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*400/r.width,y=(e.clientY-r.top)*270/r.height;for(let i=0;i<16;i++)if(Math.hypot(x-145-i%4*36,y-78-Math.floor(i/4)*36)<32)clean.add(i);if(clean.size===16)stage=1;render()}
canvas.onpointerdown=e=>{if(pointer!==null)return;pointer=e.pointerId;canvas.setPointerCapture(pointer);brush(e)};canvas.onpointermove=brush;canvas.onlostpointercapture=()=>pointer=null;document.onvisibilitychange=()=>{paused=document.hidden;if(paused)pointer=null};
$('#archive').onclick=()=>{$('#records').replaceChildren();for(const row of cases.slice(0,done)){let p=document.createElement('p');p.textContent=row[0]+' · '+row[4];$('#records').append(p)}if(!done)$('#records').textContent='交付第一件遗物后，故事会收在这里。';$('dialog').showModal()};render();
