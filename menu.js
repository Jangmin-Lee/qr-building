// Mobile top nav: a menu button discloses the site links. The button ships `hidden` and is only
// revealed here, so without JS the links stay visible instead of locked behind a dead button.
document.querySelectorAll('.menu-btn[aria-controls]').forEach((btn) => {
  const panel = document.getElementById(btn.getAttribute('aria-controls'));
  const open = () => btn.getAttribute('aria-expanded') === 'true';
  const set = (on) => btn.setAttribute('aria-expanded', String(on));
  btn.hidden = false;
  btn.addEventListener('click', () => set(!open()));
  panel.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open()) { set(false); btn.focus(); } });
});
