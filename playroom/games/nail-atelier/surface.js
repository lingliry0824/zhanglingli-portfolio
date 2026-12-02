'use strict';

// Positions on the plate are measured from its centre in half-widths and
// half-lengths. Input, close-ups, the whole hand and album prints share them.
const nailSurface = (() => {
  const sizes = [[23,42],[26,49],[28,51],[26,46],[23,54]];
  const dust = [[-.51,-.48],[.10,-.62],[.52,-.25],[-.26,-.08],
    [.27,.09],[-.54,.38],[.07,.48],[.47,.61]];
  const cells = [];
  for (let row = 0; row < 15; row++) {
    for (let column = 0; column < 9; column++) {
      const x = (column - 4) * .218, y = (row - 7) * .13;
      if (x*x*.72 + y*y*.8 < 1.17) cells.push({x, y});
    }
  }
  const clamp = n => Math.min(1, Math.max(0, n));
  const cleanCells = list => Array.isArray(list)
    ? [...new Set(list.filter(v => Number.isInteger(v) && v >= 0 && v < cells.length))]
    : [];
  function normalize(n) {
    n.pattern=Number.isInteger(n.pattern)&&n.pattern>=0&&n.pattern<=3?n.pattern:0;
    n.filed = Number.isFinite(n.filed) ? clamp(n.filed) : 0;
    n.dusted = Number.isInteger(n.dusted) ? n.dusted & 255 : 0;
    n.polished = cleanCells(n.polished);
    if (n.coat && Number.isInteger(n.coat.color) && n.coat.color >= 0 && n.coat.color < 6) {
      n.coat = {color: n.coat.color, cells: cleanCells(n.coat.cells)};
      if (!n.coat.cells.length) delete n.coat;
    } else delete n.coat;
    if (n.placement) n.placement = placement(n.placement.x, n.placement.y);
    return n;
  }
  function placement(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return {x:0, y:0};
    return {x:Math.max(-.45,Math.min(.45,x)), y:Math.max(-.55,Math.min(.55,y))};
  }
  function progress(n, stage, tool) {
    if (stage === 2) return tool>=5?Number((n.pattern||0)===tool-5):Number(n.charm===tool);
    if (stage === 1) {
      if (n.coat?.color === tool) return clamp(n.coat.cells.length / (cells.length * .91));
      return !n.coat && n.color === tool ? 1 : 0;
    }
    if (n.prep & (1 << tool)) return 1;
    if (tool === 0) return n.filed || 0;
    if (tool === 1) return dust.filter((_, i) => n.dusted & (1 << i)).length / dust.length;
    return clamp((n.polished?.length || 0) / (cells.length * .84));
  }
  function addArea(list, point, width, height) {
    let changed = false;
    for (let i=0; i<cells.length; i++) {
      const dx=(cells[i].x-point.x)/width, dy=(cells[i].y-point.y)/height;
      if (dx*dx+dy*dy <= 1 && !list.includes(i)) { list.push(i); changed = true; }
    }
    return changed;
  }
  function work(n, stage, tool, point, previous) {
    if (progress(n,stage,tool) === 1 || stage === 2) return false;
    const {x,y} = point;
    if (Math.abs(x)>1.25 || y < -1.31 || y>1.16) return false;
    if (stage === 1) {
      const coat=n.coat?.color===tool ? n.coat : {color:tool,cells:[]};
      if(!addArea(coat.cells,point,.44,.23))return false;
      n.coat=coat;
      return true;
    }
    if (tool === 0) {
      if (y>-.55 || Math.abs(previous.y-y)>.55) return false;
      const travel=Math.abs(previous.x-x);
      if (travel<.002) return false;
      n.filed=clamp((n.filed||0)+travel/4.5);
      return true;
    }
    if (tool === 1) {
      const before=n.dusted || 0;
      dust.forEach(([px,py],i)=>{
        if (((x-px)/.63)**2+((y-py)/.34)**2<=1) n.dusted=(n.dusted||0)|(1<<i);
      });
      return before !== (n.dusted||0);
    }
    n.polished ??= [];
    return addArea(n.polished,point,.75,.40);
  }
  function finish(n, stage, tool) {
    if (stage === 1) { n.color=tool; delete n.coat; }
    if (stage === 0) {
      n.prep|=1<<tool;
      if(tool===2)delete n.polished;
    }
  }
  function circle(ctx,x,y,r,color) {
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  function coveragePath(list) {
    const path=new Path2D();
    for (const i of list) {
      const {x,y}=cells[i];
      path.moveTo(x+.20,y);
      path.ellipse(x,y,.20,.145,0,0,Math.PI*2);
    }
    return path;
  }
  function glossy(ctx, color, pearl) {
    ctx.fillStyle=color;ctx.fillRect(-2,-2,4,4);
    const sheen=ctx.createLinearGradient(-1,0,1,0);
    sheen.addColorStop(0,'#72364c55');sheen.addColorStop(.18,'#fff4');
    sheen.addColorStop(.49,'#fff0');sheen.addColorStop(.82,'#fff0');sheen.addColorStop(1,'#66394d52');
    ctx.fillStyle=sheen;ctx.fillRect(-2,-2,4,4);
    ctx.fillStyle='#fff9efda';ctx.beginPath();ctx.ellipse(-.35,-.27,.089,.40,.09,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ffffffa0';ctx.beginPath();ctx.ellipse(-.37,.24,.058,.085,0,0,Math.PI*2);ctx.fill();
    if(pearl)for(let k=0;k<21;k++)circle(ctx,(k*17%43)/23-.9,(k*37%67)/37-.9,.025,'#fff6dccc');
  }
  function freeEdge(ctx) {
    ctx.beginPath();ctx.moveTo(-1.12,-.64);ctx.quadraticCurveTo(-.05,-1.15,1.15,-.61);
    ctx.lineTo(1.3,-1.5);ctx.lineTo(-1.3,-1.5);ctx.closePath();ctx.fillStyle='#fff3df';ctx.fill();
  }
  function texture(ctx,n) {
    const base=ctx.createLinearGradient(-1,-1,1,1);
    base.addColorStop(0,'#d4a8a1');base.addColorStop(.38,'#edc9bc');base.addColorStop(.72,'#e6bfb3');base.addColorStop(1,'#cb9c96');
    ctx.fillStyle=base;ctx.fillRect(-2,-2,4,4);
    ctx.lineWidth=.016;ctx.strokeStyle='#b0827485';
    for (let k=0;k<11;k++) {
      const x=(k*17%31)/18-.87,y=(k*19%27)/17-.78;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.22,y-.09);ctx.stroke();
    }
    freeEdge(ctx);
    if ((n.prep&4) || n.polished?.length) {
      ctx.save();
      if (!(n.prep&4))ctx.clip(coveragePath(n.polished));
      glossy(ctx,'#ecaaae',false);freeEdge(ctx);ctx.restore();
    }
    if (!(n.prep&2)) dust.forEach(([x,y],i)=>{
      if(n.dusted & (1<<i))return;
      for(let k=0;k<7;k++) {
        const px=x+Math.sin(k*8+i)*.15,py=y+Math.cos(k*5+i)*.077;
        const r=k===0?.05:.025;
        ctx.save();ctx.translate(px,py);ctx.scale(1,.64);
        circle(ctx,.012,.016,r,'#a9867399');circle(ctx,0,0,r,'#fff1da');ctx.restore();
      }
    });
  }
  function local(ctx,n,i) {
    ctx.translate(n.x,n.y);ctx.rotate(n.angle*Math.PI/180);ctx.scale(...sizes[i]);
  }
  function roughTip(ctx,plate,i,remaining) {
    if(remaining<=0)return;
    ctx.save();local(ctx,plate,i);
    const rim=new Path2D();
    rim.moveTo(-.92,-.61);
    const heights=[.045,.11,.02,.105,.045,.075,.025];
    heights.forEach((h,j)=>{
      const x=-.83+j*.277;
      rim.lineTo(x,-.65-.35*Math.sqrt(1-x*x)-h*remaining);
    });
    rim.lineTo(.91,-.62);rim.quadraticCurveTo(0,-.97,-.92,-.61);
    const edge=ctx.createLinearGradient(0,-1.16,0,-.63);
    edge.addColorStop(0,'#dcc5a8');edge.addColorStop(1,'#fff0dc');
    ctx.fillStyle=edge;ctx.fill(rim);ctx.strokeStyle='#bb957d99';ctx.lineWidth=.016*remaining;ctx.stroke(rim);ctx.restore();
  }
  function pattern(ctx,id) {
    if(id===1){
      ctx.fillStyle='#fff5e5';ctx.beginPath();ctx.moveTo(-1.5,-.28);
      ctx.quadraticCurveTo(0,-.92,1.5,-.28);ctx.lineTo(1.5,-2);ctx.lineTo(-1.5,-2);ctx.fill();
    }else if(id===2){
      const fade=ctx.createLinearGradient(0,-1.05,0,.55);
      fade.addColorStop(0,'#fff1e8');fade.addColorStop(1,'#fff1e800');
      ctx.fillStyle=fade;ctx.fillRect(-2,-2,4,4);
    }else if(id===3){
      for(let y=-2;y<=2;y++)for(let x=-1;x<=1;x++){
        ctx.fillStyle='#fff2e6';ctx.beginPath();ctx.ellipse(x*.61+(y%2)*.18,y*.40,.09,.055,0,0,Math.PI*2);ctx.fill();
      }
    }
  }
  function draw(ctx,n,i,pearl) {
    const plate=NAILS[i], [rx,ry]=sizes[i];
    ctx.save();ctx.clip(plate.path);local(ctx,plate,i);
    if(n.color>=0)glossy(ctx,COLORS[n.color].hex,pearl);else texture(ctx,n);
    if(n.coat?.cells.length) {
      ctx.save();ctx.clip(coveragePath(n.coat.cells));glossy(ctx,COLORS[n.coat.color].hex,pearl);ctx.restore();
    }
    if(n.color>=0 && n.pattern)pattern(ctx,n.pattern);
    if(n.charm>=0){
      ctx.translate(n.placement?.x||0,n.placement?.y||0);ctx.scale(1/rx,1/ry);drawCharm(ctx,n.charm);
    }
    ctx.restore();
    if(n.color<0 && !(n.prep&1))roughTip(ctx,plate,i,1-(n.filed||0));
  }
  return {sizes, normalize, placement, progress, work, finish, draw};
})();
