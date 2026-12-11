// Place pages: today's status in the "Plan your visit" strip, and the phone action bar.
// todayStatus is pure so scripts/build-pages.js can assert it; the DOM part runs only in a browser.
(() => {
  'use strict';
  // s: { h: hours rules ([[months|null, 'HH:MM', 'HH:MM'], ...] or ['24h']), c: closing rule ({ day, nth } or {}) } from
  // checked facts only (build-pages.js). ms: now. -> [ui key, vars] or null when the facts cannot say.
  const todayStatus = (s, ms) => {
    const k = new Date(ms + 9 * 3600e3); // Korea time (no daylight saving): read with getUTC*
    const day = k.getUTCDay(), hm = k.toISOString().slice(11, 16);
    if (s.c && s.c.day === day && (!s.c.nth || Math.ceil(k.getUTCDate() / 7) === s.c.nth)) return [s.c.nth ? 'today_closed_nth' : 'today_closed', { day: k }];
    if (!s.c || !s.h) return null;
    if (s.h[0] === '24h') return ['today_24h', {}];
    const r = s.h.find((x) => !x[0] || x[0].includes(k.getUTCMonth() + 1));
    if (!r) return null;
    const [, open, close, last] = r;
    return [hm < open ? 'today_later' : hm < (last || close) ? 'today_open' : 'today_done', { open, close, ...(last ? { last } : {}) }];
  };
  window.todayStatus = todayStatus;
  if (typeof document === 'undefined') return;
  const push = (o) => (window.dataLayer = window.dataLayer || []).push({ ...o, page: location.pathname });

  const el = document.querySelector('[data-today]');
  if (el) {
    const st = todayStatus(JSON.parse(el.dataset.today), Date.now()), tpl = JSON.parse(el.dataset.t);
    if (st) {
      const [key, v] = st;
      if (v.day) v.day = new Intl.DateTimeFormat(document.documentElement.lang, { weekday: 'long', timeZone: 'UTC' }).format(v.day);
      el.textContent = tpl[key].replace(/\{(\w+)\}/g, (m, x) => v[x]) + (v.last && key !== 'today_done' ? ` · ${tpl.today_last.replace('{time}', v.last)}` : '');
      el.dataset.state = key;
    }
    push({ event: 'visit_status_view', status: st ? st[0] : 'check_hours' }); // which pages could answer "open today?"
  }

  // action bar (phones, CSS): shown once the hero has scrolled away, hidden again while the footer is on screen
  const dock = document.querySelector('[data-dock]'), hero = document.querySelector('.hero'), foot = document.querySelector('.foot');
  if (!dock || !hero || !foot) return;
  let past = false, end = false, seen = false;
  const set = () => {
    const on = past && !end;
    dock.classList.toggle('on', on);
    if (on && !seen && getComputedStyle(dock).display !== 'none') { seen = true; push({ event: 'action_bar_view' }); }
  };
  new IntersectionObserver(([e]) => { past = !e.isIntersecting && e.boundingClientRect.top < 0; set(); }).observe(hero);
  new IntersectionObserver(([e]) => { end = e.isIntersecting; set(); }).observe(foot);
})();
