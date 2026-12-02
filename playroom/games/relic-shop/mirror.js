/* A commission lasts from opening this bench to leaving it. */
window.startSilverMirror = function startSilverMirror() {
  visit(2);
  const bench = shop.querySelector('.interior');
  bench.className = 'silver-bench';
  const narration = shop.querySelector('.caption');
  const controls = shop.querySelector('.actions');
  const steps = ['侧光验镜', '擦净镜缘', '揭起旧银皮', '决定照片去处', '修补银层', '正面验收'];
  let step = 0, damage = 0, route = '', returned = false;
  const order = document.createElement('p');
  order.className = 'silver-order';
  bench.before(order);
  const status = document.createElement('div');
  status.className = 'silver-status';
  bench.before(status);
  const instruction = document.createElement('p');
  instruction.className = 'silver-instruction';
  instruction.setAttribute('aria-live', 'polite');
  bench.before(instruction);

  const rim = Array.from({length: 12}, (_, i) => {
    const a = i * Math.PI / 6;
    return {x: 162 + 76 * Math.sin(a), y: 121 - 92 * Math.cos(a)};
  });
  const lip = {x: 210, y: 136}, peelTarget = {x: 210, y: 93};
  const windowEdge = [[188,120],[209,114],[224,128],[225,151],[214,167],[191,164],[181,144]];
  const photoOutline = 'M188 120 Q198 115 209 114 L224 128 L225 151 L214 167 L191 164 L181 144Z';
  const photo = '<image href="opening-portrait.jpg" x="163" y="-4" width="220" height="220"/>';
  const plate = '<g fill="none" stroke="#b99458" stroke-width="1.6"><path d="M139 23q1-11 16-8-3-6 7-10 9 5 6 10 13-4 17 8M133 220q31 15 59 0"/><path d="M153 221v10h18v-10m-22 12h26"/></g>';

  function drawing(back = false) {
    return '<svg viewBox="0 0 324 257" role="group" aria-label="'+(back?'银镜背面':'银镜正面')+'"><defs>'+
      '<linearGradient id="silver-glass" x2="1" y2=".7" gradientUnits="objectBoundingBox"><stop stop-color="#f0e4bf"/><stop offset=".32" stop-color="#a9bab0"/><stop offset=".57" stop-color="#6d8b85"/><stop offset="1" stop-color="#cbd2bd"/></linearGradient>'+
      '<linearGradient id="silver-frame"><stop stop-color="#514633"/><stop offset=".16" stop-color="#d6bc86"/><stop offset=".39" stop-color="#7c775a"/><stop offset=".75" stop-color="#d8cda2"/><stop offset="1" stop-color="#655743"/></linearGradient>'+
      '<clipPath id="silver-oval"><ellipse cx="162" cy="121" rx="77" ry="93"/></clipPath><clipPath id="silver-window"><path d="'+photoOutline+'"/></clipPath></defs>'+
      '<ellipse cx="162" cy="236" rx="69" ry="6" fill="#101713" opacity=".65"/>'+plate+
      '<ellipse cx="162" cy="121" rx="86" ry="102" fill="url(#silver-frame)" stroke="#3f3326" stroke-width="3"/><ellipse cx="162" cy="121" rx="81" ry="97" fill="none" stroke="#e6d9b1" stroke-dasharray="1 5" stroke-width="2"/>'+
      '<g clip-path="url(#silver-oval)"><ellipse cx="162" cy="121" rx="78" ry="94" fill="'+(back?'#6d5140':'url(#silver-glass)')+'"/>'+
      (back?'<path d="M77 84q100 13 172 1M75 108q113 14 171-1M76 198q85 14 173-3" fill="none" stroke="#9b7860" opacity=".4"/><path d="M95 42q78-38 140 37l-5 50-32-7-15 20-2 44-65 10-31-60z" fill="#aab0a0" opacity=".63"/>':
      '<path d="M110 22h26l-51 95H64zm36 0h8l-65 131H74z" fill="#faf0d6" opacity=".24"/><path d="M147 60l25 70 60 47H89z" fill="#e5dfc2" opacity=".08"/>')+
      '<g class="silver-photo" clip-path="url(#silver-window)">'+photo+'</g><path class="silver-loss" d="'+photoOutline+'" fill="none" stroke="#9b896d" stroke-width="2"/>'+
      '<path class="silver-glint" d="M125 15h27l-35 216H90z" fill="#fff3c9" opacity=".1" pointer-events="none"/></g>'+
      '<text x="14" y="23" fill="#e7d9ba" font-size="12">'+(back?'镜背':'镜面')+'</text><g class="silver-work"></g></svg>';
  }
  const create = (parent, tag, attrs) => {
    const node = document.createElementNS(parent.namespaceURI, tag);
    Object.entries(attrs).forEach(([k,v]) => node.setAttribute(k,v));
    parent.append(node);
    return node;
  };
  const clamp = (n,low,high) => Math.max(low, Math.min(high,n));
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  function knob(svg, point, radius = 16) {
    return create(svg, 'circle', {cx:point.x,cy:point.y,r:radius,fill:'#c7aa6622',stroke:'#ffda89','stroke-dasharray':'3 3','stroke-width':2,'pointer-events':'none'});
  }
  function gestures(svg, handlers) {
    let pointer = null;
    const point = e => new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    svg.onpointerdown = e => {
      if(pointer !== null || handlers.down(point(e)) === false || !svg.isConnected) return;
      pointer = e.pointerId;
      svg.setPointerCapture(pointer);
    };
    svg.onpointermove = e => { if(pointer===e.pointerId) handlers.move?.(point(e)); };
    svg.onpointerup = e => { if(pointer===e.pointerId){pointer=null;handlers.up?.(point(e));} };
    svg.onlostpointercapture = e => { if(pointer===e.pointerId){pointer=null;handlers.cancel?.();} };
  }
  function updateStatus(){
    status.textContent = '工序 '+(step+1)+' / '+steps.length+'　'+steps[step]+(damage?'　·　新增损伤 '+damage+'/3':'');
  }
  function message(text){instruction.textContent=text}
  function next(){step++; render()}
  function fail(reason){
    damage++; updateStatus();
    if(damage<3){message(reason+'　新增损伤 '+damage+'/3。');return}
    controls.replaceChildren();bench.replaceChildren();bench.dataset.mirrorStage='failed';
    narration.textContent=storyText('mirror.failed');
    message('本次修复失败。可以免费从头再试。');
    action('重新试修',()=>{damage=0;step=0;route='';render()});
  }
  function inspectLight(svg){
    message('左右拖动灯钮，把光移进金色区间，松手验镜。');
    narration.textContent=storyText('mirror.inspect');
    const light = document.createElement('label');
    light.className='silver-light';
    light.innerHTML='<span>工作灯</span><input data-mirror-axis type="range" min="0" max="100" value="15" aria-label="工作灯角度"><span>斜光</span>';
    controls.append(light);
    const input=light.querySelector('input'),patch=svg.querySelector('.silver-photo'),glint=svg.querySelector('.silver-glint');
    function update(){
      const v=Number(input.value),strength=clamp(1-Math.abs(v-73)/38,0,1);
      glint.setAttribute('transform','translate('+(v-45)+' 0)');
      patch.style.opacity=.12+.88*strength;
      if(v>=62&&v<=84)message('椅影亮了，只有右下角在漏光。松开灯钮。');
      else message('左右拖动灯钮，把光移进金色区间，松手验镜。');
    }
    update();input.oninput=update;
    input.onchange=()=>{if(+input.value>=62&&+input.value<=84)next()};
  }
  function clean(svg,work){
    svg.dataset.mirrorRim='';
    const dots=rim.map((p,i)=>create(work,'ellipse',{cx:p.x,cy:p.y,rx:8,ry:5,transform:'rotate('+i*30+' '+p.x+' '+p.y+')',fill:'#705640',stroke:'#b89766','stroke-width':'1.2'}));
    let count=0,prev=null;
    const hint=()=>message('用指腹沿镜框擦过褐色斑点，可分几次擦。已清洁 '+count+'/12。');
    hint();narration.textContent=storyText('mirror.clean');
    function wipe(p){
      if(!prev)return;
      let length=distance(prev,p);if(length<.6)return;
      const samples=Math.min(30,Math.ceil(length/4));
      for(let j=1;j<=samples;j++){
        const sample={x:prev.x+(p.x-prev.x)*j/samples,y:prev.y+(p.y-prev.y)*j/samples};
        rim.forEach((spot,i)=>{if(dots[i]&&distance(spot,sample)<14){dots[i].remove();dots[i]=null;count++}});
      }
      prev=p;
      if(count===rim.length){next();return}
      hint();
    }
    gestures(svg,{down(p){prev=p},move:wipe,up(p){wipe(p);prev=null},cancel(){prev=null}});
  }
  function peel(svg,work){
    message('按住右下金环里的银皮，沿箭头慢慢向上揭到缺口。');
    narration.textContent=storyText('mirror.peel');
    svg.dataset.mirrorTab='';
    const src=knob(work,lip);
    create(work,'path',{d:'M210 126v-30m-6 6 6-8 6 8',fill:'none',stroke:'#f9d389','stroke-width':2});
    let start=null;
    function clear(){src.setAttribute('cy',lip.y);src.setAttribute('cx',lip.x)}
    gestures(svg,{
      down(p){if(distance(p,lip)>24){message('从有金环的翘边起手。');return false}start=p},
      move(p){src.setAttribute('cy',lip.y+clamp(p.y-start.y,-48,8));src.setAttribute('cx',lip.x+clamp(p.x-start.x,-10,10))},
      up(p){
        clear();
        if(Math.abs(p.x-start.x)>34||p.y-start.y>25){fail('银边折了一角。沿向上的箭头揭开。');return}
        if(start.y-p.y>=lip.y-peelTarget.y-12){next();return}
        message('银边还没揭开。按住金环往上拖过箭头。');
      },cancel:clear
    });
  }
  function selectRoute(svg){
    const print=svg.querySelector('.silver-work');
    print.innerHTML='<g transform="rotate(-6 162 123)"><rect x="90" y="43" width="143" height="162" fill="#dccbac" stroke="#6a5a44" stroke-width="2"/><image href="opening-portrait.jpg" x="94" y="47" width="135" height="135"/><text x="162" y="196" text-anchor="middle" font-size="10" fill="#524332"></text></g>';
    print.querySelector('text').textContent=storyText('mirror.printLabel');
    message(storyText('mirror.choice'));
    narration.textContent=storyText('mirror.reveal');
    action('留影 · 把照片封在原处',()=>{route='keep';next()});
    action('补银 · 将照片单独归还',()=>{route='silver';next()});
  }
  function seal(svg,work){
    svg.dataset.mirrorSeal='';
    const marks=windowEdge.map(([cx,cy])=>create(work,'circle',{cx,cy,r:3.8,fill:'#f8c366',stroke:'#746246'}));
    const remaining=new Set(marks.keys());
    const applicator=create(work,'circle',{r:7,fill:'#e9d6a3','fill-opacity':'.65',visibility:'hidden'});
    function hint(){message('沿照片四周的金点涂封胶，留出中央的椅影。已封 '+(marks.length-remaining.size)+'/'+marks.length+'。')}
    hint();narration.textContent=storyText('mirror.seal');
    let prev;
    function stroke(p){
      const steps=Math.max(1,Math.ceil(distance(prev,p)/5));
      for(let j=1;j<=steps;j++){let point={x:prev.x+(p.x-prev.x)*j/steps,y:prev.y+(p.y-prev.y)*j/steps};
        for(const i of remaining){const [x,y]=windowEdge[i];if(distance(point,{x,y})<10){remaining.delete(i);marks[i].setAttribute('fill','#a0c1ad')}}}
      prev=p;applicator.setAttribute('cx',p.x);applicator.setAttribute('cy',p.y);applicator.setAttribute('visibility','visible');
      if(remaining.size===0){next();return}hint();
    }
    gestures(svg,{down(p){prev=p},move:stroke,up(p){stroke(p);applicator.setAttribute('visibility','hidden')},cancel(){applicator.setAttribute('visibility','hidden')}});
  }
  function patch(svg,work){
    svg.dataset.mirrorFoil='';
    svg.querySelector('.silver-photo').style.opacity=0;
    const target={x:204,y:142},origin={x:45,y:183};
    create(work,'path',{d:photoOutline,fill:'none',stroke:'#ffd181','stroke-dasharray':'4 3','stroke-width':2.5});
    const foil=create(work,'path',{d:photoOutline,fill:'url(#silver-glass)',stroke:'#e9ebd7','stroke-width':2});
    const place=p=>foil.setAttribute('transform','translate('+(p.x-target.x)+' '+(p.y-target.y)+')');
    place(origin);
    message('把左下的银箔拖到金色缺口内，对齐后松手。');
    narration.textContent=storyText('mirror.patch');
    gestures(svg,{down(p){if(distance(p,origin)>31){message('先拿起左下角单独放置的银箔。');return false}},move:place,up(p){if(distance(p,target)<21)next();else{place(origin);message('银箔偏离缺口了，拖到金框中央再松手。')}},cancel(){place(origin)}});
  }
  function handover(svg){
    const keep=route==='keep';
    svg.querySelector('.silver-photo').style.opacity=keep?1:0;
    svg.querySelector('.silver-loss').style.opacity=keep?.65:0;
    if(!keep){
      svg.querySelector('.silver-work').innerHTML='<g transform="rotate(8 255 206)"><rect x="222" y="185" width="66" height="44" fill="#d8c5a3" stroke="#a98a65"/><path d="M222 185l33 22 33-22" fill="#e8d6b3" stroke="#aa9370"/><text x="255" y="222" text-anchor="middle" font-size="9" fill="#655440"></text></g>';
      svg.querySelector('.silver-work text').textContent=storyText('mirror.sleeveLabel');
    }
    message(keep?storyText('mirror.checkKeep'):storyText('mirror.checkSilver'));
    narration.textContent=keep?storyText('mirror.handoverKeep'):storyText('mirror.handoverSilver');
    action(keep?'交还修好的银镜':'交还银镜和照片',()=>{
      if(returned)return;
      returned=true;n=1;ending=route==='keep'?'mirror.keep':'mirror.silver';shopDeposit();
    });
  }
  function render(){
    shop.querySelector('h1').textContent = storyText('mirror.name');
    order.textContent = storyText('mirror.order');
    updateStatus();controls.replaceChildren();bench.dataset.mirrorStage=String(step+1);
    bench.innerHTML=drawing(step>=2&&step<=4);const svg=bench.querySelector('svg'),work=svg.querySelector('.silver-work');
    [inspectLight,clean,peel,selectRoute,route==='keep'?seal:patch,handover][step](svg,work);
  }
  render()
};
