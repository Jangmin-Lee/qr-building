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
})();
