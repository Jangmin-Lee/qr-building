// Share links and the "Share" buttons on guide pages. No third-party scripts, no network.
//   shareLink(url, channel): the url with utm_source=share&utm_medium=<channel>; other query params and the
//     #hash are kept, any incoming utm_* is replaced (a re-share counts as a new share, not the old campaign).
//   <button data-share>: native Web Share on touch devices that have it, otherwise copies the link.
//     Shares the page's canonical URL; the status text goes to the next [role=status] in the same parent.
(() => {
  'use strict';
  function shareLink(url, channel) {
    const u = new URL(url, typeof location !== 'undefined' ? location.href : undefined);
    [...u.searchParams.keys()].filter((k) => /^utm_/.test(k)).forEach((k) => u.searchParams.delete(k));
    u.searchParams.set('utm_source', 'share');
    u.searchParams.set('utm_medium', channel);
    return u.href;
  }
  window.shareLink = shareLink;
  const track = (event, p) => (window.dataLayer = window.dataLayer || []).push({ event, ...p });

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-share]');
    if (!b) return;
    const canon = document.querySelector('link[rel="canonical"]');
    const page = canon ? canon.href : location.href, st = b.parentElement.querySelector('[role="status"]');
    const say = (t) => { if (st) { st.textContent = t; setTimeout(() => { st.textContent = ''; }, 2500); } };
    // "on mobile": desktop browsers with navigator.share open an OS sheet that is easy to lose, so they copy instead
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: document.title, url: shareLink(page, 'native') }); track('page_share', { channel: 'native', page: location.pathname }); } catch (err) { /* dismissed */ }
      return;
    }
    const url = shareLink(page, 'copy');
    try { await navigator.clipboard.writeText(url); say('Link copied.'); } catch (err) { say(url); }
    track('page_share', { channel: 'copy', page: location.pathname });
  });

  // Arrived from a shared list / postcard / Hangul link (utm_source=share): one short line saying what this site is,
  // with one action. A shared list already gets its own "Add these places" box (mylist.js): the line goes in there and
  // its Add button is the action. Elsewhere it is a dismissible banner that replaces the page's own "a friend sent you"
  // line. Once per tab. Events: share_landing_view / _click / _dismiss.
  // shortcut: English only (the three landing pages are English-only today); translate if they get locales
  const WELCOME = {
    'mylist.html': ['Someone shared a Korea list with you. Korea in ASCII is a free travel guide to Korea: no account, and your list stays on this device.', '', '[data-import-add]'],
    'postcard.html': ['Someone made this postcard in Korean with Korea in ASCII, a free travel guide to Korea. Yours takes a minute, no sign-up.', 'Make your own postcard', '#make', '#shared'],
    // the Hangul page keeps its own "Someone who shared this can read 경복궁. Can you?" challenge line, so this one only says what the site is
    'hangul.html': ['New here? Korea in ASCII is a free travel guide to Korea. Four short lessons and you can read Korean signs.', 'Start lesson 1', '#lesson-1'],
  };
  document.addEventListener('DOMContentLoaded', () => {
    const w = WELCOME[location.pathname.split('/').pop()], main = document.querySelector('main');
    if (!w || !main || new URLSearchParams(location.search).get('utm_source') !== 'share') return;
    const [text, label, target, own] = w, page = location.pathname;
    const btn = target.startsWith('#') ? null : document.querySelector(target);
    if (btn && btn.closest('[hidden]')) return; // list link with nothing new to add: mylist.js says so itself
    try { if (sessionStorage.getItem('kia_welcome')) return; sessionStorage.setItem('kia_welcome', '1'); } catch (e) { /* show it anyway */ }
    const p = document.createElement('p');
    p.className = 'share-welcome';
    p.textContent = text;
    track('share_landing_view', { page, medium: new URLSearchParams(location.search).get('utm_medium') || '' });
    if (btn) {
      btn.closest('section').querySelector('h2').after(p);
      btn.addEventListener('click', () => track('share_landing_click', { page }), { once: true });
      return;
    }
    if (own && document.querySelector(own)) document.querySelector(own).remove();
    const el = document.createElement('aside');
    el.className = 'share-welcome';
    el.setAttribute('aria-label', 'Welcome');
    // styled inline: postcard and hangul pages do not share a stylesheet
    el.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin:12px auto;max-width:1100px;box-sizing:border-box;padding:12px 14px;border:1px solid #e8b23a;border-radius:12px;background:#0b0c10;color:#f2efe6;font:500 15px/1.45 system-ui,sans-serif';
    p.className = '';
    p.style.cssText = 'flex:1 1 260px;margin:0';
    el.innerHTML = `<a class="btn primary" href="${target}" style="min-height:44px"></a><button type="button" aria-label="Dismiss" style="min-width:44px;min-height:44px;background:none;color:inherit;border:1px solid #555;border-radius:8px;font:inherit;cursor:pointer">✕</button>`;
    el.prepend(p);
    el.querySelector('a').textContent = label;
    main.prepend(el);
    el.querySelector('a').addEventListener('click', () => { track('share_landing_click', { page }); el.remove(); });
    el.querySelector('button').addEventListener('click', () => {
      track('share_landing_dismiss', { page });
      el.remove();
      const h = main.querySelector('h1');
      if (h) { if (!h.hasAttribute('tabindex')) h.tabIndex = -1; h.focus(); } // focus would otherwise drop to <body>
    });
  });
})();
