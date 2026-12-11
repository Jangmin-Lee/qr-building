// Conversion layer: session id, page_view, session_convert, cta_view, local A/B, ?debug=funnel panel.
// Everything stays in window.dataLayer and this tab's storage: no cookies, no network, no personal data.
// Loaded first and without defer in every page head, so it wraps dataLayer.push before any other script pushes
// and data-ab-* is on <html> before the first paint. Definitions: docs/conversion.md.
(() => {
  'use strict';
  // the events that make a session "converted", by type (docs/conversion.md)
  const CONV = {
    affiliate_click: 'affiliate',
    page_share: 'share', postcard_share: 'share', postcard_link_copy: 'share', hangul_card_share: 'share', hangul_link_copy: 'share',
    list_share: 'share',
    place_save: 'save', list_import: 'save',
    postcard_download: 'download', hangul_card_download: 'download', card_download: 'download',
    text_copy: 'copy',
  };
  // reported one by one (debug panel, docs/conversion.md): a save is weaker intent than a booking click or a saved taxi card
  const TYPES = ['affiliate', 'save', 'share', 'download', 'copy'];
  // A/B tests: name -> variants (first = control). None running yet; add one here, then style html[data-ab-<name>="b"].
  const EXPERIMENTS = {};
  const isPlace = (path) => /\/places\/(?!index\.html)[a-z0-9-]+\.html$/.test(path);
  // ?ab=exp:variant,exp2:variant -> {exp: variant}; only declared experiments and their declared variants, the rest is ignored
  function parseAb(q, exps) {
    const o = {};
    for (const pair of (q || '').split(',')) {
      const [e, v] = pair.split(':');
      if (Object.hasOwn(exps, e) && exps[e].includes(v)) o[e] = v;
    }
    return o;
  }
  // stored choice wins (stable per visitor) unless overridden; rand in [0,1)
  const pick = (variants, stored, rand) => (variants.includes(stored) ? stored : variants[Math.floor(rand * variants.length)]);
  // one variant per declared experiment: ?ab= override, else stored, else drawn; stale or unknown stored entries are dropped
  const assign = (exps, stored, forced, rand) =>
    Object.fromEntries(Object.entries(exps).map(([e, vs]) => [e, pick(vs, forced[e] || (stored || {})[e], rand)]));
  // CTAs counted by cta_view: conversion CTAs below the fold, i.e. with a slot that is not a hero (hero:*, region-hero:*, ...)
  // or the first-screen strip (strip:*)
  const lowerCta = (track, slot) => !!(CONV[track] && slot && !/(^|-)hero:|^strip:/.test(slot));
  // genuine saves: keys saved in this session minus those unsaved again in it (place_unsave of an older save does not count).
  // Returns the new list; empty (and no list_import) means the session has no save conversion.
  const netSaves = (saved, ev, key) => (ev === 'place_save' ? [...new Set([...saved, key])] : ev === 'place_unsave' ? saved.filter((k) => k !== key) : saved);
  const api = { CONV, TYPES, parseAb, pick, assign, lowerCta, isPlace, netSaves };
  window.KIA = api;
  if (typeof document === 'undefined' || !document.documentElement) return; // build-time self-check (vm) stops here

  const get = (s, k) => { try { return JSON.parse(s.getItem(k)); } catch { return null; } };
  const put = (s, k, v) => { try { s.setItem(k, JSON.stringify(v)); } catch { /* storage off: this page only */ } };
  const ss = window.sessionStorage, ls = window.localStorage;
  const rid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
  // shortcut: one tab = one session (sessionStorage); GA4 sessions end after 30 min idle, compare with care
  let sid = get(ss, 'kia_sid');
  if (!sid) { sid = rid(); put(ss, 'kia_sid', sid); }
  const qs = new URLSearchParams(location.search);

  // A/B: assignment per visitor in localStorage, ?ab= override is stored too so it survives navigation
  const ab = assign(EXPERIMENTS, get(ls, 'kia_ab'), parseAb(qs.get('ab'), EXPERIMENTS), Math.random());
  put(ls, 'kia_ab', ab);
  for (const [e, v] of Object.entries(ab)) document.documentElement.setAttribute(`data-ab-${e}`, v);
  const abStr = Object.entries(ab).map(([e, v]) => `${e}:${v}`).join(',');
  api.variant = (e) => ab[e];

  // funnel of this session: landed -> place -> cta -> convert (first time each happened)
  const funnel = get(ss, 'kia_funnel') || {};
  const step = (k, v) => { if (!funnel[k]) { funnel[k] = v || { at: Date.now(), page: location.pathname }; put(ss, 'kia_funnel', funnel); } };
  const log = [];
  const ctaSeen = []; // slots that sent cta_view on this page
  let panel = null;

  const dl = window.dataLayer = window.dataLayer || [];
  const push = dl.push.bind(dl);
  dl.push = (...items) => {
    for (const it of items) if (it && it.event && !it.sid) Object.assign(it, { sid }, abStr && { ab: abStr });
    const r = push(...items);
    for (const it of items) if (it && it.event) seen(it);
    return r;
  };
  function seen(it) {
    log.push(it);
    if (it.event === 'place_save' || it.event === 'place_unsave') unsave(it);
    const type = CONV[it.event];
    if (type && !(funnel.types || []).includes(type)) { funnel.types = [...(funnel.types || []), type]; put(ss, 'kia_funnel', funnel); }
    if (type && !funnel.convert) {
      step('convert', { at: Date.now(), page: location.pathname, type, source: it.event });
      dl.push({ event: 'session_convert', type, source: it.event, page: location.pathname });
    }
    if (it.event === 'list_import' && !funnel.imported) { funnel.imported = true; put(ss, 'kia_funnel', funnel); }
    if (it.event === 'page_view') step('landed');
    if (it.event === 'page_view' && isPlace(location.pathname)) step('place');
    if (it.event === 'cta_view') { ctaSeen.push(it.slot); step('cta', { at: Date.now(), page: location.pathname, type: it.cta, source: it.slot }); }
    if (panel) draw();
  }

  // a save undone in the same session is not a save conversion: drop 'save' from the types and, when that was the
  // session's only conversion, send session_unconvert (the events stay in the history; counting: docs/conversion.md §1)
  function unsave(it) {
    funnel.saved = netSaves(funnel.saved || [], it.event, it.key);
    put(ss, 'kia_funnel', funnel);
    if (it.event !== 'place_unsave' || funnel.saved.length || funnel.imported || !(funnel.types || []).includes('save')) return;
    funnel.types = funnel.types.filter((x) => x !== 'save');
    if (!funnel.types.length && funnel.convert) {
      const was = funnel.convert;
      delete funnel.convert;
      dl.push({ event: 'session_unconvert', type: was.type, source: it.event, page: location.pathname });
    }
    put(ss, 'kia_funnel', funnel);
  }

  dl.push({ event: 'page_view', page: location.pathname, ref: document.referrer ? new URL(document.referrer).host : '' });
  for (const e of Object.keys(EXPERIMENTS)) dl.push({ event: 'experiment_view', exp: e, variant: ab[e], page: location.pathname });

  // ?debug=funnel turns the panel on for this tab, ?debug=0 off
  if (qs.has('debug')) put(ss, 'kia_debug', qs.get('debug') === 'funnel');

  document.addEventListener('DOMContentLoaded', () => {
    // "reached a CTA": a lower conversion CTA (not a hero button, not the top share button) at least half on screen,
    // once per slot per page, so "viewed a place but never reached a CTA" is measurable
    const ctas = [...document.querySelectorAll('[data-track][data-slot]')].filter((el) => lowerCta(el.dataset.track, el.dataset.slot));
    if (ctas.length && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        for (const e of es) {
          if (!e.isIntersecting || !e.target.getClientRects().length) continue;
          io.unobserve(e.target);
          const slot = e.target.dataset.slot;
          if (!ctaSeen.includes(slot)) dl.push({ event: 'cta_view', cta: e.target.dataset.track, slot, page: location.pathname });
        }
      }, { threshold: 0.5 });
      ctas.forEach((el) => io.observe(el));
    }
    if (get(ss, 'kia_debug')) openPanel();
  });

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const time = (t) => new Date(t).toTimeString().slice(0, 8);
  function openPanel() {
    const css = document.createElement('style');
    css.textContent = `.kia-funnel{position:fixed;right:8px;bottom:8px;z-index:2147483647;width:min(340px,calc(100vw - 16px));max-height:70vh;overflow:auto;
      background:#05060a;color:#f2efe6;border:1px solid #e8b23a;border-radius:8px;padding:10px 12px;font:12px/1.45 ui-monospace,Menlo,Consolas,monospace;box-shadow:0 6px 24px #000a}
      .kia-funnel h2{margin:0 0 6px;font-size:13px;color:#e8b23a}.kia-funnel ol{margin:0 0 8px;padding:0;list-style:none}
      .kia-funnel li{padding:3px 0;border-bottom:1px dashed #333}.kia-funnel .y{color:#3fa36a}.kia-funnel .n{color:#888}
      .kia-funnel small{color:#aaa}.kia-funnel button{float:right;min-width:44px;min-height:44px;margin:-6px -8px 0 0;background:none;color:#f2efe6;border:1px solid #555;border-radius:6px;font:inherit;cursor:pointer}
      .kia-funnel button:focus-visible{outline:2px solid #e8b23a;outline-offset:2px}`;
    panel = document.createElement('aside');
    panel.className = 'kia-funnel';
    panel.setAttribute('aria-label', 'Conversion funnel (debug)');
    document.head.appendChild(css);
    document.body.appendChild(panel);
    panel.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) { put(ss, 'kia_debug', false); panel.remove(); panel = null; } });
    draw();
  }
  function draw() {
    const row = (k, label) => {
      const s = funnel[k];
      return `<li class="${s ? 'y' : 'n'}">${s ? '✓' : '·'} ${label}${s ? ` <small>${time(s.at)} ${esc(s.page)}${s.type ? ` · ${esc(s.type)} (${esc(s.source)})` : ''}</small>` : ''}</li>`;
    };
    const focused = panel.contains(document.activeElement);
    panel.innerHTML = `<button type="button" data-close aria-label="Close funnel panel">✕</button><h2>Funnel · this session</h2>
      <ol>${row('landed', 'landed')}${row('place', 'viewed a place')}${row('cta', 'reached a CTA')}${row('convert', 'converted')}</ol>
      <small>converted by type: ${TYPES.map((ty) => `<span class="${(funnel.types || []).includes(ty) ? 'y' : 'n'}" data-type="${ty}">${(funnel.types || []).includes(ty) ? '✓' : '·'} ${ty}</span>`).join(' ')}</small><br>
      <small>CTA slots seen here: ${esc(ctaSeen.join(', ') || 'none')}</small><br>
      <small>sid ${esc(sid.slice(0, 8))} · ab ${esc(abStr || 'none')}</small>
      <ol aria-label="Events on this page">${log.slice(-6).reverse().map((it) => `<li><small>${esc(it.event)}</small></li>`).join('')}</ol>`;
    if (focused) panel.querySelector('[data-close]').focus();
  }
})();
