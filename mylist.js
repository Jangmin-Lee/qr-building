// My list: places saved with ♡ (<button data-save="<key>">), kept in this browser's localStorage only. No account,
// the list is not stored on any server (save / share events do go to window.dataLayer). [data-list-count] shows how many are saved.
// On mylist.html (main.mylist) it also lists the saved places, lets you reorder / remove them, and sends the list to
// another device as a link (mylist.html#list=key,key) or a QR code of that link; opening such a link offers to add them.
(() => {
  'use strict';
  // keys from a share hash: known places only, no duplicates, in order (the hash comes from anyone's link)
  function parseList(hash, known) {
    const m = /^#list=([^&]*)/.exec(hash || '');
    if (!m) return [];
    let s;
    try { s = decodeURIComponent(m[1]); } catch (e) { return []; }
    return [...new Set(s.split(','))].filter((k) => known.has(k));
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { parseList }; return; }

  const KEY = 'mylist';
  const track = (event, p) => (window.dataLayer = window.dataLayer || []).push({ event, page: location.pathname, ...p });
  let store;
  try { store = window.localStorage; store.getItem(KEY); } catch (e) { return; } // storage blocked: save buttons stay hidden
  const read = () => {
    try { const a = JSON.parse(store.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter((k) => typeof k === 'string' && /^[a-z0-9]+$/.test(k)) : []; } catch (e) { return []; }
  };
  const write = () => { try { store.setItem(KEY, JSON.stringify(list)); } catch (e) { /* quota full: the page keeps working */ } };
  let list = read();
  const page = document.querySelector('main.mylist');
  const listUrl = new URL('mylist.html', document.currentScript ? document.currentScript.src : location.href).href;
  window.myListSync = () => sync(); // korea.js re-renders the finder cards

  // first save in this tab: a small "Saved to your list · Send list to your phone" note; it never blocks the page and
  // hides itself after 6 s, paused while hovered or focused (WCAG 2.2.1)
  // shortcut: English only (like the rest of mylist.js); translate when non-English pages get real traffic
  function toast(from) {
    try { if (sessionStorage.getItem('kia_toast')) return; sessionStorage.setItem('kia_toast', '1'); } catch (e) { /* show it anyway */ }
    const el = document.createElement('div');
    el.className = 'save-toast';
    // styled here: the home (korea.css) and guide pages (site.css) share this script but not a stylesheet.
    // Bottom centre, above the phone action bar; fades only when the visitor allows motion.
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.style.cssText = `position:fixed;z-index:30;left:50%;bottom:calc(${matchMedia('(max-width: 699px)').matches ? 96 : 24}px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:calc(100vw - 32px);
      padding:12px 18px;border:1px solid #ff7a6e;border-radius:999px;background:#0b0c10;color:#f2efe6;font:600 14px/1.4 system-ui,sans-serif;
      box-shadow:0 6px 24px #0008;opacity:0;${still ? '' : 'transition:opacity .3s ease;'}`;
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
    // filled after insertion so screen readers announce it
    // #send: mylist.html focuses its copy-link / share button
    requestAnimationFrame(() => { el.innerHTML = `Saved to your list · <a href="${listUrl}#send" data-track="toast_send_click" style="color:#ffd27a">Send list to your phone</a>`; el.style.opacity = '1'; });
    let left = 6000, since = Date.now(), timer = 0;
    const close = () => {
      // focus inside a node that disappears would drop to <body>: hand it to the header My list link (or the ♡ pressed)
      if (el.contains(document.activeElement)) (document.querySelector('.mylist-link') || from).focus();
      el.style.opacity = '0'; setTimeout(() => el.remove(), 400);
    };
    const run = () => { since = Date.now(); timer = setTimeout(close, left); };
    const hold = () => { if (timer) { clearTimeout(timer); timer = 0; left = Math.max(1500, left - (Date.now() - since)); } };
    const resume = () => { if (!timer && !el.matches(':hover') && !el.contains(document.activeElement)) run(); };
    el.addEventListener('mouseenter', hold); el.addEventListener('focusin', hold);
    el.addEventListener('mouseleave', resume); el.addEventListener('focusout', () => setTimeout(resume));
    run();
  }
  const plural = (n) => `${n} place${n === 1 ? '' : 's'}`;

  function sync() {
    for (const b of document.querySelectorAll('[data-save]')) {
      const on = list.includes(b.dataset.save);
      b.hidden = false;
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('[aria-hidden]').textContent = on ? '♥' : '♡';
      const l = b.querySelector('.lbl');
      if (l) l.textContent = on ? b.dataset.labelOn : b.dataset.labelOff;
    }
    for (const c of document.querySelectorAll('[data-list-count]')) { c.textContent = list.length; c.hidden = !list.length; }
    if (page) render();
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-save]');
    if (!b) return;
    const k = b.dataset.save, on = !list.includes(k);
    list = on ? [...list, k] : list.filter((x) => x !== k);
    write();
    if (on) track('place_save', { key: k, n: list.length }); else track('place_unsave', { key: k, n: list.length });
    if (on && !page) toast(b);
    const st = document.querySelector('[data-save-status]');
    if (st && b.dataset.on) st.textContent = on ? b.dataset.on : b.dataset.off;
    sync();
  });
  window.addEventListener('storage', (e) => { if (e.key === KEY) { list = read(); sync(); } }); // other tabs

  if (!page) { sync(); return; }

  // ---- mylist.html ----
  const $ = (s, el = page) => el.querySelector(s);
  const item = (k) => $(`[data-item="${k}"]`);
  const shown = () => list.filter(item);
  const status = $('[data-ml-status]');
  const say = (t) => { status.textContent = t; };
  const nameOf = (k) => $('h3 a', item(k)).textContent;

  function render() {
    const mine = shown();
    $('.ml-empty').hidden = mine.length > 0;
    $('.ml-send').hidden = !mine.length;
    for (const sec of page.querySelectorAll('[data-region]')) {
      const ol = $('ol', sec), here = mine.filter((k) => item(k).parentElement === ol);
      for (const li of ol.children) li.hidden = !here.includes(li.dataset.item);
      here.forEach((k, i) => {
        const li = item(k);
        ol.append(li); // saved order
        $('[data-move="-1"]', li).disabled = i === 0;
        $('[data-move="1"]', li).disabled = i === here.length - 1;
      });
      sec.hidden = !here.length;
    }
  }

  page.addEventListener('click', (e) => {
    const li = e.target.closest('[data-item]'), mv = e.target.closest('[data-move]');
    if (!li || !(mv || e.target.closest('[data-remove]'))) return;
    const k = li.dataset.item;
    if (mv) { // swap with the neighbour in the same region
      const here = shown().filter((x) => item(x).parentElement === li.parentElement), other = here[here.indexOf(k) + Number(mv.dataset.move)];
      if (!other) return;
      const a = list.indexOf(k), b = list.indexOf(other);
      [list[a], list[b]] = [list[b], list[a]];
      write();
      sync();
      (mv.disabled ? $(`[data-move="${-mv.dataset.move}"]`, li) : mv).focus(); // moving the node drops focus
      say(`Moved ${nameOf(k)} ${mv.dataset.move < 0 ? 'up' : 'down'}.`);
      return;
    }
    const near = [li.nextElementSibling, li.previousElementSibling].find((x) => x && !x.hidden);
    list = list.filter((x) => x !== k);
    write();
    track('place_unsave', { key: k, n: list.length });
    sync();
    (near ? $('[data-remove]', near) : $('h1')).focus();
    say(`Removed ${nameOf(k)}.`);
  });

  // ---- send to another device: the link carries the list ----
  // the QR (only built once SITE_URL is real) points at the canonical domain; copy / native share use this origin
  const canon = document.querySelector('link[rel="canonical"]').href;
  const shareUrl = (channel, base = location.href) => window.shareLink(new URL(`mylist.html#list=${shown().join(',')}`, base).href, channel);
  const dlg = $('dialog');
  const sayIn = (el, t) => { const st = $('[data-send-status]', el.closest('section, dialog')); st.textContent = t; setTimeout(() => { st.textContent = ''; }, 2500); };
  const qrBtn = $('[data-send-qr]');
  if (qrBtn) qrBtn.addEventListener('click', () => {
    const url = shareUrl('qr', canon);
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    const q = qrcode(0, 'M');
    q.addData(url);
    q.make();
    $('[data-qr]', dlg).innerHTML = q.createSvgTag({ cellSize: 5, margin: 4, scalable: true, alt: 'QR code: link to your list' });
    $('[data-qr-url]', dlg).textContent = url;
    dlg.showModal();
    track('list_share', { channel: 'qr', n: shown().length });
  });
  $('[data-qr-close]', dlg).addEventListener('click', () => dlg.close());
  for (const b of page.querySelectorAll('[data-send-link]')) {
    b.addEventListener('click', async () => {
      const url = shareUrl('copy');
      try { await navigator.clipboard.writeText(url); sayIn(b, 'Link copied. Open it on your phone to get the same list.'); } catch (err) { sayIn(b, url); }
      track('list_share', { channel: 'copy', n: shown().length });
    });
  }
  // native share sheet on touch devices (same rule as share.js); then it is the primary action and Copy link the second
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    for (const nat of page.querySelectorAll('[data-send-native]')) {
      nat.hidden = false;
      nat.addEventListener('click', async () => {
        try { await navigator.share({ title: 'My Korea list', url: shareUrl('native') }); track('list_share', { channel: 'native', n: shown().length }); } catch (err) { /* dismissed */ }
      });
    }
    $('.ml-send [data-send-link]').classList.remove('primary');
  }

  // ---- opened from a shared link: offer to add, never add silently ----
  const known = new Set([...page.querySelectorAll('[data-item]')].map((li) => li.dataset.item));
  const shared = parseList(location.hash, known), fresh = shared.filter((k) => !list.includes(k));
  const box = $('.ml-import');
  const done = () => { box.hidden = true; history.replaceState(null, '', location.pathname + location.search); };
  sync();
  if (fresh.length) {
    $('[data-import-n]', box).textContent = plural(fresh.length);
    $('[data-import-add]', box).textContent = `Add these ${plural(fresh.length)} to my list`; // one text node: .btn is flex and would eat the spaces round a span
    $('[data-import-names]', box).textContent = fresh.map(nameOf).join(' · ');
    box.hidden = false;
    $('[data-import-add]', box).addEventListener('click', () => {
      list = [...list, ...fresh];
      write();
      track('list_import', { n: fresh.length });
      done();
      sync();
      $('h1').focus();
      say(`Added ${plural(fresh.length)} to your list.`);
    });
    $('[data-import-no]', box).addEventListener('click', () => { done(); $('h1').focus(); });
  } else if (shared.length) {
    done();
    say(`The ${plural(shared.length)} in that link ${shared.length === 1 ? 'is' : 'are'} already in your list.`);
  }
  // from the toast's "Send list to your phone": straight to the first visible send action. #send is no element id on
  // purpose: Chrome resets focus when it scrolls to a fragment target that is not focusable
  if (location.hash === '#send' && shown().length) $('.ml-send .cta .btn:not([hidden])').focus();
  track('list_view', { n: shown().length, shared: shared.length });
})();
