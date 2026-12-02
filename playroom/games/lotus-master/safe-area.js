(() => {
  const root = document.documentElement;
  // The offline launcher already places its game frame inside the safe rectangle.
  const embeddedPreview = root.hasAttribute('data-inset-by-launcher');
  const iphone = /iPhone|iPod/i.test(navigator.userAgent) ||
    (/Mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1 &&
     Math.min(screen.width, screen.height) <= 500);
  const portrait = matchMedia('(orientation: portrait)');
  function updateInsets() {
    const clearance = iphone ? 72 : 0;
    for (const [edge, minimum] of Object.entries({
      top: portrait.matches ? clearance : 0,
      right: portrait.matches ? 0 : clearance,
      bottom: 0,
      left: portrait.matches ? 0 : clearance
    })) {
      const inset = embeddedPreview ? '0px' :
        'max(env(safe-area-inset-' + edge + ', 0px), ' + minimum + 'px)';
      root.style.setProperty('--safe-' + edge, inset);
    }
  }
  updateInsets();
  portrait.addEventListener('change', updateInsets);
})();
