'use strict';

const spaBench=(()=>{
  const pad=$('#spa-pad'), ctx=pad.getContext('2d'), controls=$('#spa-controls');
  const zones={
    hand:[[.44,.62],[.54,.69],[.405,.73],[.49,.82],[.486,.52]],
    foot:[[.36,.51],[.62,.51],[.38,.68],[.60,.68],[.58,.35]]
  };
  const names={hand:['温巾净手','涂抹手霜','手背按摩'],foot:['花盐泡脚','足背磨砂','舒缓按摩']};
  let active=null,frame=0,effects=[],lastMark=0,keyZone=0,feedback='';
  const visible=()=>view==='studio'&&state.lane!=='nail'&&!state.receipt;
  const data=()=>state.care[state.lane];
  const spots=()=>zones[state.lane];
  const order=()=>currentOrder();
  function beginFraction(s){return state.lane==='foot'?s.soak:s.cleansed;}
  function progress(){
    const s=data(),o=order();
    if(s.stage===0)return beginFraction(s);
    if(s.stage===1)return careCoverage(s,o);
    return s.press.length/o.presses;
  }
  function ready(){return progress()>=(data().stage===1?.65:1);}
  function finished(){return visible()&&data().stage===2&&ready();}
  function band(o){return o.width+(state.upgrades.includes(4)?.065:0);}
  function phase(now){
    if(!active||active.stage!==2)return 0;
    const elapsed=Math.max(0,now-active.start);
    const cycle=(elapsed/(1550-order().level*130))%2;
    return cycle<=1?cycle:2-cycle;
  }
  function pct(v){return Math.min(100,Math.round(v*100))+'%';}
  function schedule(){if(!frame&&visible())frame=requestAnimationFrame(paint);}
  function paint(now){
    frame=0;if(!visible())return;
    const s=data(),o=order(),foot=state.lane==='foot',width=pad.width,height=pad.height;
    ctx.clearRect(0,0,width,height);
    if(s.stage===0){
      const x=foot?.50:.48,y=foot?.59:.63,v=beginFraction(s);
      if(foot){
        ctx.fillStyle=['#e8adc018','#d3b35c19','#ad8cc51b'][s.scent];ctx.beginPath();ctx.ellipse(450,325,397,234,0,0,Math.PI*2);ctx.fill();
      }
      ctx.save();ctx.translate(x*width,y*height);
      ctx.strokeStyle='#fff9efc0';ctx.lineWidth=3;ctx.setLineDash([8,9]);ctx.beginPath();ctx.ellipse(0,0,foot?115:64,foot?50:36,-.1,0,Math.PI*1.85);ctx.stroke();ctx.restore();
      for(let i=0;i<14;i++){
        const angle=i*2.39, radius=20+i*5;
        const px=x*width+Math.cos(angle)*radius,py=y*height+Math.sin(angle)*radius*.58;
        if(foot||i>=Math.floor(v*14))bubble(px,py,3+(i%4),foot?'#e9fbffd4':'#fff4e8e8');
      }
    }else{
      const count=s.stage===2?o.presses:o.areas;
      const selected=s.press.length;
      for(let i=0;i<count;i++){
        const [nx,ny]=spots()[i],x=nx*width,y=ny*height;
        if(s.stage===2 && i!==selected && i>=s.press.length)continue;
        const done=s.stage===1?s.zones[i]>=.999:i<s.press.length;
        if(s.stage===1&&!done){
          for(let j=0;j<12;j++){
            if(j<s.zones[i]*12)continue;
            const a=j*2.4,r=3+j*1.4;
            bubble(x+Math.cos(a)*r,y+Math.sin(a)*r,foot?3.2:5.3,foot?'#eed4b6f2':'#fff5e5e8');
          }
        }
        ctx.save();ctx.translate(x,y);ctx.lineWidth=3;ctx.beginPath();
        ctx.arc(0,0,done?12:23,0,Math.PI*2);ctx.fillStyle=done?'#759b7cda':'#fffaf04a';ctx.fill();
        ctx.strokeStyle=done?'#fff9e9':'#885d86';ctx.setLineDash(done?[]:[5,4]);ctx.stroke();ctx.setLineDash([]);
        if(done){ctx.fillStyle='#fff';ctx.font='bold 16px sans-serif';ctx.textAlign='center';ctx.fillText('✓',0,5);}
        else if(s.stage===2){
          const value=phase(now),lo=Math.max(0,o.pressure-band(o)),hi=Math.min(1,o.pressure+band(o));
          ctx.lineWidth=5;ctx.strokeStyle='#cbe4c7';
          ctx.beginPath();ctx.arc(0,0,34,-Math.PI/2+2*Math.PI*lo,-Math.PI/2+2*Math.PI*hi);ctx.stroke();
          ctx.strokeStyle=Math.abs(value-o.pressure)<=band(o)?'#6eaa7b':'#b28eb5';
          ctx.beginPath();ctx.arc(0,0,29,-Math.PI/2,-Math.PI/2+Math.PI*2*value);ctx.stroke();
          if(active){ctx.fillStyle='#fffaf2';ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.fillText(pct(value),0,6);}
        }
        ctx.restore();
      }
    }
    effects=effects.filter(e=>now-e.born<550);
    for(const e of effects){
      const age=(now-e.born)/550;
      ctx.save();ctx.globalAlpha=1-age;ctx.strokeStyle=foot?'#eefcfe':'#fff4dc';ctx.lineWidth=2.6;
      ctx.beginPath();ctx.ellipse(e.x*width,e.y*height,6+age*35,3+age*15,0,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    if(active && s.stage<2 && (!foot||s.stage===1)){
      ctx.save();ctx.translate(active.prev.x*width,active.prev.y*height);ctx.rotate(-.38);
      if(s.stage===0||foot){
        ctx.fillStyle=foot?'#e7c3a8':'#f3e3f0';ctx.strokeStyle=foot?'#a77c65':'#b591b1';ctx.lineWidth=2;
        ctx.beginPath();ctx.roundRect(-9,-30,65,38,foot?17:7);ctx.fill();ctx.stroke();
        ctx.strokeStyle=foot?'#f9debd':'#fff9fb';ctx.lineWidth=3;
        for(let j=0;j<4;j++){ctx.beginPath();ctx.moveTo(2+j*9,-23);ctx.lineTo(8+j*9,1);ctx.stroke();}
      }else{
        ctx.fillStyle='#fff5e3ca';ctx.beginPath();ctx.ellipse(3,-2,17,8,-.16,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='#c5aab699';ctx.beginPath();ctx.ellipse(3,-2,10,3,-.18,0,Math.PI*1.7);ctx.stroke();
      }
      ctx.restore();
    }
    if(s.stage===2){
      const value=phase(now);$('#pressure-track i').style.left=pct(value);
      if(active)$('#spa-readout').textContent='力度 '+pct(value);
    }
    if(active?.stage===2||effects.length)schedule();
  }
  function bubble(x,y,r,color){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#b3999c88';ctx.lineWidth=.8;ctx.stroke();
  }
  function update(){
    if(!visible())return;
    const s=data(),o=order(),foot=o.kind==='foot',v=progress();
    $('#spa-percent').textContent=s.stage===2?s.press.length+' / '+o.presses+' 次':pct(v);
    $('#spa-readout').textContent=s.stage===0&&foot?s.temp+'°':s.stage===2?(feedback||'按住再松手'):pct(v);
    const instructions=foot?['调好水温和浴盐，在盆中划圈搅匀','来回擦拭标记处，覆盖越完整得分越高','按住亮圈，力度进入绿区时松手']:
      ['拖动温巾，在手背上来回擦拭','在每个霜点打圈，将手霜推匀','按住亮圈，力度进入绿区时松手'];
    $('#spa-hint').textContent=s.stage===2&&ready()?'按摩已完成，可以结算或再试一次':instructions[s.stage];
    const next=$('#next');next.disabled=!ready();
    next.innerHTML=icon(next.disabled?'lock':s.stage===2?'check':'sparkle')+
      (s.stage===2?'完成护理并结算':'下一步 · '+names[o.kind][s.stage+1]);
    $('#pressure-track').hidden=s.stage!==2;
    $('#spa-note-progress')?.replaceChildren(document.createTextNode(s.stage===1?'已覆盖 '+pct(v)+' · 满覆盖得满分':s.press.length+' / '+o.presses+' 次'));
    const retry=$('#retry-press');if(retry)retry.disabled=s.press.length===0;
    schedule();
  }
  function render(){
    if(!visible())return;
    const s=data(),o=order(),foot=o.kind==='foot',stageNames=names[o.kind];
    $('#spa-image').src='assets/'+(foot?'footbath':'worktable')+'.webp';
    $('#spa-image').alt=foot?'双足浸在浅绿色足浴盆中':'放在软垫上等待护理的手';
    $('#spa-tag').textContent=stageNames[s.stage];
    $('#spa-tool-name').textContent=(foot?['调制足浴','磨砂护理','力度控制']:['温巾护理','香氛手霜','力度控制'])[s.stage];
    const useScent=foot?s.stage===0:s.stage===1;
    let ui='';
    if(foot&&s.stage===0)ui='<div class="temp-controls"><button data-temp="-0.5" aria-label="降低半度">−</button><b>'+s.temp+'°</b><button data-temp="0.5" aria-label="升高半度">＋</button></div>'+
      (state.upgrades.includes(3)?'<button data-hold-temp class="small-action">恒温 '+o.temp+'°</button>':'');
    if(useScent)ui+='<div class="spa-choices" aria-label="选择香型">'+SCENTS.map((name,i)=>'<button data-scent="'+i+'" aria-pressed="'+(s.scent===i)+'">'+name+'</button>').join('')+'</div>';
    if(s.stage===0&&!foot)ui+='<span class="spa-note">温巾沿手背滑动，擦去浮尘。</span>';
    if(s.stage===1)ui+='<span id="spa-note-progress" class="spa-note"></span>';
    if(s.stage===2)ui+='<span class="spa-note">目标力度 '+pct(Math.max(0,o.pressure-band(o)))+'–'+pct(Math.min(1,o.pressure+band(o)))+' · <span id="spa-note-progress"></span></span><button id="retry-press" class="small-action">重做按摩</button>';
    controls.innerHTML=ui;
    if(s.stage===2){
      const b=$('#pressure-track b'),lo=Math.max(0,o.pressure-band(o)),hi=Math.min(1,o.pressure+band(o));
      b.style.left=pct(lo);b.style.width=pct(hi-lo);
    }
    $('#step-count').textContent='0'+(s.stage+1)+' / 03';
    $('#steps').innerHTML=stageNames.map((name,i)=>'<li class="'+(i===s.stage?'current':i<s.stage?'done':'')+'"><span class="step-icon">'+icon(i<s.stage?'check':['sun','tray','hand'][i])+'</span><div class="step-body"><div class="step-top"><strong>'+name+'</strong>'+(i===s.stage?'<em>进行中</em>':'')+'</div><small>'+[foot?'水温与浴盐':'擦净手背',o.areas+' 处护理',o.presses+' 次按压'][i]+'</small></div></li>').join('');
    feedback='';update();
  }
  function position(e){
    const r=pad.getBoundingClientRect();
    return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
  }
  function atSpot(p,i){const [x,y]=spots()[i];return Math.hypot((p.x-x)*1.5,p.y-y)<.083;}
  function start(p,id){
    if(!visible()||active)return false;
    const s=data();
    if(s.stage===2&&(s.press.length>=order().presses||!atSpot(p,s.press.length)))return false;
    active={id,stage:s.stage,prev:p,start:performance.now()};feedback='';schedule();
    if(s.stage===2)salonSound.cue('pick');
    return true;
  }
  function move(p){
    if(!active||active.stage===2)return;
    const s=data(),o=order(),from=active.prev;active.prev=p;
    const travel=Math.hypot((p.x-from.x)*1.5,p.y-from.y);
    if(travel<.001)return;
    const steps=Math.min(90,Math.ceil(travel/.018)),delta=travel/steps;let worked=false;
    for(let j=1;j<=steps;j++){
      const point={x:from.x+(p.x-from.x)*j/steps,y:from.y+(p.y-from.y)*j/steps};
      if(s.stage===0){
        const foot=o.kind==='foot';
        const distance=((point.x-(foot?.5:.48))/(foot?.39:.15))**2+((point.y-.60)/(foot?.37:.28))**2;
        if(distance>1)continue;
        const key=foot?'soak':'cleansed';
        if(s[key]>=1)continue;
        s[key]=Math.min(1,s[key]+delta/(1.6+o.level*.23));worked=true;
      }else for(let i=0;i<o.areas;i++){
        if(!atSpot(point,i)||s.zones[i]>=1)continue;
        s.zones[i]=Math.min(1,s.zones[i]+delta/(.32+.05*o.level));worked=true;
      }
    }
    if(worked){
      active.worked=true;
      salonSound.rub(s.stage===0&&o.kind==='foot'?'water':s.stage===1?'lotion':'buff',Math.min(1,travel*18));
      if(performance.now()-lastMark>45){effects.push({...p,born:performance.now()});lastMark=performance.now();}
      update();
    }else salonSound.lift();
  }
  function stop(persist=true,letRipplesFade=false){
    if(active){
      const {id,worked}=active;active=null;
      if(id>=0&&pad.hasPointerCapture(id))pad.releasePointerCapture(id);
      salonSound.lift();if(persist)save();
      if(worked&&persist)document.dispatchEvent(new Event('salon:worked'));
    }
    cancelAnimationFrame(frame);frame=0;if(!letRipplesFade)effects=[];
    if(visible())update();
  }
  function end(p){
    if(!active)return;
    const o=order(),s=data();
    if(s.stage===2){
      if(atSpot(p,s.press.length)){
        const miss=Math.max(0,Math.abs(phase(performance.now())-o.pressure)-band(o));
        const quality=miss<.001?1:Math.max(0,1-miss*3.1);
        s.press.push(quality);active.worked=true;feedback=quality===1?'力度正好':'已记录 · 可重做';
        salonSound.cue(quality===1?'done':'pick');
      }
    }else move(p);
    stop(true,true);
  }
  function advance(){
    if(!visible()||!ready())return;
    stop();
    if(data().stage===2){settleOrder();return;}
    data().stage++;keyZone=0;feedback='';save();render();salonSound.cue('stage');
    if(matchMedia('(max-width:550px)').matches)$('#spa-station').scrollIntoView({block:'start'});
  }
  controls.addEventListener('click',e=>{
    if(!visible())return;
    const b=e.target.closest('button');if(!b)return;
    const s=data();
    if(b.hasAttribute('data-scent'))s.scent=Number(b.dataset.scent);
    else if(b.hasAttribute('data-temp'))s.temp=Math.max(32,Math.min(43,s.temp+Number(b.dataset.temp)));
    else if(b.hasAttribute('data-hold-temp')&&state.upgrades.includes(3))s.temp=order().temp;
    else if(b.id==='retry-press')s.press=[];
    else return;
    save();render();salonSound.cue('pick');
  });
  pad.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||!start(position(e),e.pointerId))return;
    e.preventDefault();pad.setPointerCapture(e.pointerId);
  });
  pad.addEventListener('pointermove',e=>{if(active?.id===e.pointerId)move(position(e));});
  pad.addEventListener('pointerup',e=>{if(active?.id===e.pointerId)end(position(e));});
  for(const type of ['pointercancel','lostpointercapture'])pad.addEventListener(type,e=>{if(active?.id===e.pointerId)stop();});
  function keyboardPoint(){
    const s=data(),i=s.stage===2?Math.min(3,s.press.length):keyZone%order().areas;
    const [x,y]=spots()[i];return {x,y};
  }
  pad.addEventListener('keydown',e=>{
    if(!visible()||e.key!==' '||e.repeat)return;
    e.preventDefault();const p=keyboardPoint();
    if(!start(p,-1)||data().stage===2)return;
    for(let i=0;i<=24;i++)move({x:p.x+Math.sin(i*.5)*.042,y:p.y+Math.cos(i*.5)*.043});
    end(p);keyZone++;
  });
  pad.addEventListener('keyup',e=>{if(e.key===' '&&active?.id===-1){e.preventDefault();end(keyboardPoint());}});
  pad.addEventListener('blur',()=>{if(active?.id===-1)stop();});
  window.addEventListener('pagehide',()=>stop());
  return {render,stop,advance,finished};
})();
