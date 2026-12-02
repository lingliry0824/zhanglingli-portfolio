const grid=document.querySelector('#game-grid');
const categories=['全部作品','模拟经营','解压互动','创意装扮','剧情探索'];
function render(category){
  const games=window.GAMES.filter(game=>category==='全部作品'||game.categories.includes(category));
  grid.replaceChildren(...games.map((game,index)=>{
    const card=document.createElement('article');card.className='game-card '+game.color;
    const link=document.createElement('a');link.className='card-link';link.href='play.html?game='+encodeURIComponent(game.id);link.setAttribute('aria-label','游玩 '+game.title);
    const artwork=document.createElement('div');artwork.className='artwork';
    const img=document.createElement('img');img.src=game.image;img.alt=game.alt;img.loading=index<2?'eager':'lazy';img.decoding='async';
    const badge=document.createElement('span');badge.className='artwork-badge';badge.textContent=game.categories[0];
    const play=document.createElement('span');play.className='play-icon';play.textContent='▷';play.setAttribute('aria-hidden','true');
    artwork.append(img,badge,play);
    const content=document.createElement('div');content.className='card-content';
    const en=document.createElement('p');en.className='card-eyebrow';en.textContent=game.en;
    const title=document.createElement('h3');title.textContent=game.title;
    const description=document.createElement('p');description.className='card-description';description.textContent=game.description;
    const bottom=document.createElement('div');bottom.className='card-bottom';
    const controls=document.createElement('span');controls.textContent=game.control;
    const action=document.createElement('strong');action.textContent='开始游玩';
    bottom.append(controls,action);content.append(en,title,description,bottom);link.append(artwork,content);card.append(link);return card;
  }));
  document.querySelector('#result-count').textContent=(category==='全部作品'?'全部':category+' · ')+' '+games.length+' 款作品';
  document.querySelectorAll('[data-filter]').forEach(button=>{const active=button.dataset.filter===category;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));});
}
function currentFilter(){const filter=new URLSearchParams(location.search).get('type');return categories.includes(filter)?filter:'全部作品';}
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{const url=new URL(location.href);if(button.dataset.filter==='全部作品')url.searchParams.delete('type');else url.searchParams.set('type',button.dataset.filter);history.pushState(null,'',url);render(button.dataset.filter);}));
window.addEventListener('popstate',()=>render(currentFilter()));render(currentFilter());
