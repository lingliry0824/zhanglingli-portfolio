/* 在藏档中显示本次值夜自选收集的备用配件。 */
(() => {
  if (typeof state === 'undefined') return;
  const NAMES = [['needle', '旧钢针'], ['glass', '毛玻璃'], ['spacing', '孔距记录']];

  document.addEventListener('click', e => {
    if (!e.target.closest || !e.target.closest('#log')) return;
    setTimeout(() => {
      const dialog = document.querySelector('dialog');
      if (!dialog || !dialog.open) return;
      let box = dialog.querySelector('.parts-status');
      if (!box) {
        box = document.createElement('p');
        box.className = 'parts-status';
        dialog.append(box);
      }
      box.textContent = '可选收集　' + NAMES.map(([key, name]) => name + (state.parts[key] ? ' ✓' : ' ✗')).join('　');
    }, 0);
  }, true);
})();
