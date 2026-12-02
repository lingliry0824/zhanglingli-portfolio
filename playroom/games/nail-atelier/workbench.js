'use strict';

const bench = (() => {
  const panel = $('#detail'), pad = $('#work-pad'), picker = $('#finger-picker');
  const ctx = pad.getContext('2d');
  const backdrop = document.createElement('canvas');
  const hand = $('.hand-art');
  const toolImages = PREP.map(tool => {
    const image=new Image();
    image.src='assets/'+tool.asset+'.webp';
    return image;
  });
  const hints = ['沿浅色甲缘左右来回锉动', '用刷毛扫过每一处浅色粉屑', '在雾面上打小圈，逐片抛亮'];
  const toolSounds = ['file','brush','buff'];
  let finger=-1, frame=0, geometry=null, gesture=null, cursor=null;
  let particles=[], flashUntil=0, dirty=false;

  function labels() {
    if (finger<0) return;
    const a=state.active, n=a.nails[finger];
    const fraction=nailSurface.progress(n,a.stage,a.selected);
    const value=Math.round(fraction*100);
    const toolName=a.stage===0?PREP[a.selected].action:a.stage===1?COLORS[a.selected].name:
      (a.selected>=5?PATTERNS[a.selected-5]:a.selected===-1?'移除饰品':CHARMS[a.selected].name);
    $('#work-label').textContent=NAILS[finger].name+' · '+toolName;
    $('#percent').textContent=a.stage===2?(a.selected>=5?PATTERNS[n.pattern||0]:n.charm<0?'无饰品':'已贴饰品'):value+'%';
    $('#work-progress').value=value;
    $('#work-progress').hidden=a.stage===2;
    const hint=a.stage===0?hints[a.selected]:a.stage===1?'从甲根向指尖刷，补齐两侧的留白':
      (a.selected>=5?'按住预览模板，松手印在甲面上':a.selected===-1?'点按甲面，取下饰品':'按住预览位置，松手贴好饰品');
    $('#work-hint').textContent=fraction===1 && a.stage!==2?'这枚指甲已完成，可在下方换指':hint;
    const action=$('#work-action');
    action.hidden=a.stage===2 || !canAdvance();
    action.textContent=a.stage===0?'进入涂色':'进入装饰';
    [...picker.children].forEach((button,i)=>{
      const finished=nailSurface.progress(a.nails[i],a.stage,a.selected)===1;
      button.classList.toggle('selected',i===finger);
      button.classList.toggle('worked',finished);
      button.setAttribute('aria-pressed',String(i===finger));
      button.setAttribute('aria-label',NAILS[i].name+(finished?'，已完成':''));
    });
  }
  function worldTransform(context,g) {
    const nail=NAILS[finger];
    context.translate(g.cx,g.cy);
    context.scale(g.scale,g.scale);
    context.rotate(-nail.angle*Math.PI/180);
    context.translate(-nail.x,-nail.y);
  }
  function layout() {
    if(finger<0)return;
    const {width:w,height:h}=pad.getBoundingClientRect();
    if(!w||!h)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    const [rx,ry]=nailSurface.sizes[finger];
    const scale=Math.min(h*.48/(ry*2),w*.44/(rx*2));
    geometry={w,h,dpr,cx:w*.5,cy:h*.455,scale,rx:rx*scale,ry:ry*scale};
    pad.width=backdrop.width=Math.round(w*dpr);
    pad.height=backdrop.height=Math.round(h*dpr);
    const bg=backdrop.getContext('2d');
    bg.setTransform(dpr,0,0,dpr,0,0);
    bg.fillStyle='#ead9e9';
    bg.fillRect(0,0,w,h);
    if(hand.complete && hand.naturalWidth) {
      bg.save();worldTransform(bg,geometry);bg.drawImage(hand,0,0,1536,1024);
      state.active.nails.forEach((n,i)=>{if(i!==finger)nailSurface.draw(bg,n,i,state.upgrades.includes(1));});
      bg.restore();
    }
    requestDraw();
  }
  function requestDraw() {
    if(finger>=0&&!frame)frame=requestAnimationFrame(draw);
  }
  function mark(x,y,type,amount=2) {
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    for(let j=0;j<amount && particles.length<68;j++){
      const direction=Math.random()*Math.PI*2;
      const strength=type==='chip'?22+Math.random()*48:12+Math.random()*27;
      particles.push({x,y,dx:Math.cos(direction)*strength,dy:-15-Math.random()*strength,
        born:performance.now(),life:320+Math.random()*270,size:1.8+Math.random()*2.7,type,angle:direction});
    }
  }
  function drawParticles(now) {
    particles=particles.filter(p=>now-p.born<p.life);
    for(const p of particles){
      const t=(now-p.born)/1000,fade=1-(now-p.born)/p.life;
      ctx.save();ctx.translate(p.x+p.dx*t,p.y+p.dy*t+(p.type==='chip'?94:18)*t*t);
      ctx.rotate(p.angle+t*2);ctx.globalAlpha=fade;
      if(p.type==='shine'){
        ctx.fillStyle='#fffced';ctx.shadowColor='#ab729d';ctx.shadowBlur=2;
        ctx.beginPath();ctx.moveTo(0,-p.size*1.6);ctx.quadraticCurveTo(1,-1,p.size*1.3,0);
        ctx.quadraticCurveTo(1,1,0,p.size*1.6);ctx.quadraticCurveTo(-1,1,-p.size*1.3,0);
        ctx.quadraticCurveTo(-1,-1,0,-p.size*1.6);ctx.fill();
      }else{
        ctx.fillStyle=p.type==='dust'?'#fff2dd':'#efdcb8';
        ctx.strokeStyle='#b48a747d';ctx.lineWidth=.65;ctx.beginPath();
        ctx.ellipse(0,0,p.size,p.size*(p.type==='dust'?.87:.38),0,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
      ctx.restore();
    }
  }
  function brushOrTweezers(stage,selected) {
    ctx.lineJoin='round';ctx.lineCap='round';
    ctx.rotate(.47);
    if(stage===1){
      ctx.fillStyle=COLORS[selected].hex;ctx.strokeStyle='#744d67';ctx.lineWidth=1.3;
      ctx.beginPath();ctx.moveTo(-7,1);ctx.quadraticCurveTo(0,4,7,0);ctx.lineTo(4,-19);ctx.lineTo(-4,-18);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#d6b5ce';ctx.fillRect(-3.7,-44,7.4,26);
      const cap=ctx.createLinearGradient(-8,0,10,0);
      cap.addColorStop(0,'#80557e');cap.addColorStop(.35,'#e8c5e5');cap.addColorStop(1,'#946e9c');
      ctx.fillStyle=cap;ctx.beginPath();ctx.roundRect(-8,-84,16,44,4);ctx.fill();ctx.stroke();
    }else if(selected>=5){
      ctx.fillStyle='#dbc0de';ctx.strokeStyle='#78577f';ctx.lineWidth=1.4;
      ctx.beginPath();ctx.roundRect(-15,-12,30,14,6);ctx.fill();ctx.stroke();
      ctx.fillStyle='#ae88b3';ctx.beginPath();ctx.roundRect(-8,-37,16,27,5);ctx.fill();ctx.stroke();
    }else{
      ctx.strokeStyle='#846e88';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(-3,0);ctx.lineTo(-7,-14);ctx.lineTo(1,-63);ctx.lineTo(7,-64);
      ctx.lineTo(6,-16);ctx.lineTo(3,0);ctx.stroke();
      ctx.strokeStyle='#f8e6f1';ctx.lineWidth=1.4;ctx.stroke();
    }
  }
  function drawTool() {
    if(!cursor)return;
    const a=state.active, stage=gesture?.stage??a.stage, tool=gesture?.tool??a.selected;
    ctx.save();ctx.translate(cursor.px,cursor.py);
    ctx.globalAlpha=gesture ? (gesture.completed ? .55 : .86) : .65;
    if(stage===0){
      const image=toolImages[tool], size=Math.min(145,Math.max(85,geometry.h*.30));
      if(image.complete && image.naturalWidth){
        ctx.globalCompositeOperation='multiply';
        const anchors=[[.17,.81],[.75,.25],[.22,.65]];
        if(tool===1)ctx.rotate(Math.PI+.12);
        else ctx.rotate(tool===0?.20:-.11);
        ctx.drawImage(image,-size*anchors[tool][0],-size*anchors[tool][1],size,size);
      }
    }else brushOrTweezers(stage,tool);
    ctx.restore();
  }
  function drawGuide() {
    const a=state.active, n=a.nails[finger];
    if(gesture || a.stage===2 || nailSurface.progress(n,a.stage,a.selected)===1)return;
    const {cx,cy,rx,ry}=geometry;
    ctx.save();ctx.translate(cx,cy);ctx.lineWidth=2.4;ctx.lineCap='round';
    ctx.strokeStyle='rgba(120,76,128,.78)';ctx.shadowColor='white';ctx.shadowBlur=2.5;
    if(a.stage===0 && a.selected===0){
      const y=-ry*1.01, x=rx*.84;
      ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(-x,y);ctx.quadraticCurveTo(0,y-5,x,y);ctx.stroke();
      ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(-x+5,y-4);ctx.lineTo(-x,y);ctx.lineTo(-x+5,y+3);ctx.moveTo(x-5,y-4);ctx.lineTo(x,y);ctx.lineTo(x-5,y+3);ctx.stroke();
    }else if(a.stage===0 && a.selected===2 && !(n.polished?.length)){
      ctx.setLineDash([4,5]);ctx.beginPath();ctx.ellipse(0,0,rx*.42,ry*.31,-.17,-1.4,4.1);ctx.stroke();
    }else if(a.stage===1 && !n.coat){
      ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(0,ry*.66);ctx.lineTo(0,-ry*.66);ctx.stroke();ctx.setLineDash([]);
      ctx.beginPath();ctx.moveTo(-5,-ry*.66+6);ctx.lineTo(0,-ry*.66);ctx.lineTo(5,-ry*.66+6);ctx.stroke();
    }
    ctx.restore();
  }
  function draw(now) {
    frame=0;
    if(finger<0||!geometry)return;
    const g=geometry, a=state.active, n=a.nails[finger];
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(backdrop,0,0);
    ctx.setTransform(g.dpr,0,0,g.dpr,0,0);
    const preview=gesture?.stage===2&&gesture.tool>=5&&cursor&&inside(cursor)?{...n,pattern:gesture.tool-5}:n;
    ctx.save();worldTransform(ctx,g);nailSurface.draw(ctx,preview,finger,state.upgrades.includes(1));
    if(flashUntil>now){
      ctx.clip(NAILS[finger].path);
      const {x,y}=NAILS[finger], offset=55-(flashUntil-now)*.20;
      const sweep=ctx.createLinearGradient(x+offset-12,y,x+offset+12,y+6);
      sweep.addColorStop(0,'#fffffb00');sweep.addColorStop(.5,'#fffffb99');sweep.addColorStop(1,'#fffffb00');
      ctx.fillStyle=sweep;ctx.fillRect(x-70,y-80,140,160);
    }
    ctx.restore();
    if(gesture?.stage===2 && gesture.tool>=0 && gesture.tool<5 && cursor && inside(cursor)) {
      const p=nailSurface.placement(cursor.x,cursor.y);
      ctx.save();ctx.translate(g.cx+p.x*g.rx,g.cy+p.y*g.ry);ctx.scale(g.scale,g.scale);
      ctx.globalAlpha=.78;drawCharm(ctx,gesture.tool);ctx.restore();
    }
    drawGuide();drawTool();drawParticles(now);
    if(particles.length||flashUntil>now)requestDraw();
  }
  function point(e) {
    const rect=pad.getBoundingClientRect(),px=e.clientX-rect.left,py=e.clientY-rect.top;
    return {px,py,x:(px-geometry.cx)/geometry.rx,y:(py-geometry.cy)/geometry.ry};
  }
  function inside(p) {return Math.abs(p.x)<1.12 && Math.abs(p.y)<1.08 && p.x*p.x*.7+p.y*p.y*.64<1.32;}
  function moveTo(p,time) {
    cursor=p;
    if(!gesture || gesture.completed || gesture.stage===2){requestDraw();return;}
    const previous=gesture.last;
    const travel=Math.hypot(p.x-previous.x,p.y-previous.y);
    if(travel<.012)return;
    gesture.last=p;
    const elapsed=Math.max(8,time-gesture.time);
    gesture.time=time;
    const n=state.active.nails[finger], {stage,tool}=gesture;
    // Interpolate sparse touch events so a fast pass paints one continuous stripe.
    const segments=Math.min(80,Math.ceil(travel/.09));
    let from=previous,changed=false,contact=false;
    for(let i=1;i<=segments;i++){
      const t=i/segments, sample={x:previous.x+(p.x-previous.x)*t,y:previous.y+(p.y-previous.y)*t};
      if(Math.abs(sample.x)<=1.18 && sample.y>=-1.30 && sample.y<=1.12){
        if(stage===1 || tool!==0 || sample.y<-.55)contact=true;
        if(nailSurface.work(n,stage,tool,sample,from))changed=true;
      }
      from=sample;
    }
    if(contact)salonSound.rub(stage===1?'coat':toolSounds[tool],travel*40/elapsed);
    else salonSound.lift();
    if(changed){
      gesture.worked=true;
      dirty=true;
      if(time-gesture.lastParticle>32){
        mark(p.px,p.py,stage===1?'shine':['chip','dust','shine'][tool],stage===1?1:3);
        gesture.lastParticle=time;
      }
      labels();
      if(nailSurface.progress(n,stage,tool)>=1){
        nailSurface.finish(n,stage,tool);gesture.completed=true;dirty=false;
        flashUntil=performance.now()+480;mark(geometry.cx,geometry.cy,'shine',8);
        salonSound.lift();completedNail(stage,tool);
      }
    }
    requestDraw();
  }
  function release(persist=true) {
    const held=gesture;
    gesture=null;cursor=null;salonSound.lift();
    if(held?.id>=0 && pad.hasPointerCapture(held.id))pad.releasePointerCapture(held.id);
    if(dirty && persist){save();renderProgress();}
    dirty=false;requestDraw();
    if(held?.worked && persist)document.dispatchEvent(new Event('salon:worked'));
  }
  function start(p,id,time) {
    if(finger<0 || !geometry || gesture || state.receipt)return false;
    const a=state.active;
    if(Math.abs(p.x)>1.9 || p.y < -1.65 || p.y>1.6)return false;
    gesture={id,stage:a.stage,tool:a.selected,last:p,time,lastParticle:-Infinity,completed:false};
    if(a.stage!==2 && nailSurface.progress(a.nails[finger],a.stage,a.selected)>=1)gesture.completed=true;
    salonSound.cue('pick');cursor=p;requestDraw();return true;
  }
  function place(p) {
    if(!gesture||gesture.stage!==2||!inside(p))return;
    const n=state.active.nails[finger], tool=gesture.tool;
    if(tool<0 && n.charm<0)return;
    gesture.worked=true;
    if(tool>=5)n.pattern=tool-5;
    else{
      n.charm=tool;
      if(tool>=0)n.placement=nailSurface.placement(p.x,p.y);else delete n.placement;
    }
    flashUntil=performance.now()+420;mark(p.px,p.py,'shine',7);
    completedNail(2,tool);
  }
  pad.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||!start(point(e),e.pointerId,e.timeStamp))return;
    e.preventDefault();pad.setPointerCapture(e.pointerId);
  });
  pad.addEventListener('pointermove',e=>{
    if(!geometry||!e.isPrimary)return;
    if(gesture?.id===e.pointerId){
      const samples=e.getCoalescedEvents?.() || [];
      for(const sample of samples)moveTo(point(sample),sample.timeStamp);
      moveTo(point(e),e.timeStamp);
    }
    else if(!gesture && e.pointerType==='mouse'){cursor=point(e);requestDraw();}
  });
  pad.addEventListener('pointerup',e=>{
    if(gesture?.id!==e.pointerId)return;
    const p=point(e);moveTo(p,e.timeStamp);place(p);release();
  });
  for(const name of ['pointercancel','lostpointercapture'])pad.addEventListener(name,e=>{
    if(gesture?.id===e.pointerId)release();
  });
  pad.addEventListener('pointerleave',()=>{if(!gesture){cursor=null;requestDraw();}});

  let keyPass=0;
  function keyboardStroke() {
    const a=state.active, g=geometry, col=[-.65,0,.65][keyPass%3];
    const pos=(x,y)=>({x,y,px:g.cx+x*g.rx,py:g.cy+y*g.ry});
    let points;
    if(a.stage===0 && a.selected===0)points=[pos(-1,-.89),pos(1,-.89)];
    else if(a.stage===0 && a.selected===2){
      points=Array.from({length:37},(_,i)=>pos(col+Math.sin(i/3)*.28,-1+i/18));
    }else points=[pos(col,1),pos(col,-1)];
    if(a.stage===2)points=[pos(0,0)];
    const time=performance.now();
    if(!start(points[0],-1,time))return;
    points.slice(1).forEach((p,i)=>moveTo(p,time+(i+1)*16));place(points.at(-1));release();keyPass++;
  }
  pad.addEventListener('keydown',e=>{
    if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)keyboardStroke();}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();open((finger+(e.key==='ArrowRight'?1:4))%5);}
  });
  function open(i) {
    if(state.receipt || view!=='studio')return;
    release();finger=i;keyPass=0;particles=[];flashUntil=0;
    panel.hidden=false;$('#table').classList.add('in-detail');$('.art').inert=true;
    labels();layout();salonSound.cue('pick');pad.focus({preventScroll:true});
  }
  function close() {
    if(finger<0)return;
    release();finger=-1;geometry=null;particles=[];flashUntil=0;
    cancelAnimationFrame(frame);frame=0;
    panel.hidden=true;$('#table').classList.remove('in-detail');$('.art').inert=false;
  }
  NAILS.forEach((n,i)=>{
    const button=document.createElement('button');
    button.textContent=n.name;button.onclick=()=>open(i);picker.append(button);
  });
  // A fast swipe can suppress the compatibility click on the next control,
  // including the sound switch. Accept an intentional touch at lift-off.
  let tap=null, activated=null, activatedAt=0;
  document.addEventListener('pointerdown',e=>{
    if(e.isPrimary)activated=null;
    if(e.pointerType!=='touch'||!e.isPrimary)return;
    const button=e.target.closest('button');
    tap=button&&!button.disabled?{button,id:e.pointerId,x:e.clientX,y:e.clientY}:null;
  });
  document.addEventListener('pointercancel',()=>{tap=null;});
  document.addEventListener('pointerup',e=>{
    if(!tap||e.pointerId!==tap.id)return;
    const {button,x,y}=tap;tap=null;
    if(Math.hypot(e.clientX-x,e.clientY-y)>9||!button.contains(document.elementFromPoint(e.clientX,e.clientY)))return;
    activated=button;activatedAt=performance.now();button.click();
  });
  document.addEventListener('click',e=>{
    // The action can move the layout before the native click arrives. That
    // click may hit a different button (for example Skip below a hidden CTA).
    if(e.isTrusted && e.detail>0 && activated && performance.now()-activatedAt<450){
      e.preventDefault();e.stopImmediatePropagation();activated=null;
    }
  },true);
  $('#back-to-hand').onclick=()=>{const last=finger;close();$('#targets').children[last]?.focus({preventScroll:true});};
  $('#work-action').onclick=()=>$('#next').click();
  window.addEventListener('keydown',e=>{if(!e.defaultPrevented && e.key==='Escape' && finger>=0)$('#back-to-hand').click();});
  hand.addEventListener('load',layout);
  new ResizeObserver(()=>{if(finger>=0){release();layout();}}).observe(pad);
  window.addEventListener('pagehide',()=>release());
  return {open,close,release,refresh(){labels();requestDraw();}};
})();

renderHeader();
show(location.hash.slice(1));
if(state.receipt)openReceipt(state.works.at(-1),true);
