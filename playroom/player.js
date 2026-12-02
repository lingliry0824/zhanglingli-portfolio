const id=new URLSearchParams(location.search).get('game');
const game=window.GAMES.find(item=>item.id===id);
const stage=document.querySelector('#player-stage');
if(!game){
  document.title='未找到游戏 · 张伶俐游戏作品集';document.querySelector('#game-title').textContent='未找到这款游戏';
  stage.innerHTML='<div class="invalid-game"><h2>这个小世界暂时找不到了</h2><p>回到作品集，重新挑选一款游戏吧。</p><a href="./#games">查看全部游戏</a></div>';
  document.querySelector('.player-actions').hidden=true;
}else{
  document.title=game.title+' · 张伶俐游戏作品集';document.querySelector('#game-title').textContent=game.title;
  document.querySelector('#how-to').textContent=game.how;document.querySelector('#game-focus').textContent='体验重点：'+game.focus;
  const src='games/'+game.id+'/';document.querySelector('#direct-link').href=src;
  stage.classList.toggle('wide',Boolean(game.wide));
  const frame=document.createElement('iframe');frame.title=game.title+' 游戏';frame.allow='fullscreen';frame.setAttribute('allowfullscreen','');
  frame.addEventListener('load',()=>{document.querySelector('#player-status').hidden=true;});frame.src=src;stage.append(frame);
  document.querySelector('#help-button').addEventListener('click',()=>{const help=document.querySelector('#game-help');help.hidden=!help.hidden;document.querySelector('#help-button').setAttribute('aria-expanded',String(!help.hidden));});
  const fullscreen=document.querySelector('#fullscreen-button');
  if(!stage.requestFullscreen){fullscreen.hidden=true;document.querySelector('#direct-link').style.display='inline-block';}
  fullscreen.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen();}catch{const hint=document.querySelector('#fullscreen-hint');hint.textContent='当前浏览器不支持全屏，可选择独立打开。';hint.hidden=false;setTimeout(()=>hint.hidden=true,4500);}});
  document.addEventListener('fullscreenchange',()=>fullscreen.textContent=document.fullscreenElement?'退出全屏':'全屏');
}
