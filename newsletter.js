// "Seasonal Korea guide by email" forms (form[data-newsletter]). Nothing is sent or stored until
// window.NEWSLETTER_ENDPOINT is set (site-config.js); until then a submit only says "coming soon".
// The email address never goes to dataLayer, only the outcome.
(() => {
  'use strict';
  const done = (status) => (window.dataLayer = window.dataLayer || []).push({ event: 'newsletter_submit', status, page: location.pathname });
  if (window.NEWSLETTER_ENDPOINT) document.querySelectorAll('[data-nl-soon]').forEach((el) => { el.hidden = true; });
  document.querySelectorAll('form[data-newsletter]').forEach((f) => {
    const st = f.querySelector('[role="status"]'), btn = f.querySelector('button[type="submit"]');
    const say = (state, text) => { f.dataset.state = state; st.textContent = text; };
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const endpoint = window.NEWSLETTER_ENDPOINT;
      if (!endpoint) { say('soon', 'Coming soon: email sign-up is not open yet. Nothing was sent or saved.'); done('coming_soon'); return; }
      if (!f.checkValidity()) { say('invalid', 'Please enter your email address and tick the consent box.'); f.reportValidity(); return; }
      btn.disabled = true;
      say('sending', 'Sending…');
      try {
        const body = new URLSearchParams({ email: f.querySelector('input[type="email"]').value.trim(), consent: 'yes', source: location.pathname });
        const r = await fetch(endpoint, { method: 'POST', body, headers: { Accept: 'application/json' } });
        if (!r.ok) throw new Error(r.status);
        say('sent', 'Thank you. You are on the list for the seasonal guide.');
        f.reset();
        done('sent');
      } catch (err) {
        say('error', 'Sorry, that did not go through. Please try again later.');
        done('error');
      } finally { btn.disabled = false; }
    });
  });
})();
