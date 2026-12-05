// The one place the site's public domain lives. scripts/build-pages.js reads it for canonical
// links, OG tags and sitemap.xml; postcard.js uses it for the watermark and QR on exported cards.
// Change the domain: edit this line (or run `SITE_URL=https://... node scripts/build-pages.js`,
// which rewrites it) and re-run the build. korea-in-ascii.example is a reserved placeholder.
window.SITE_URL = 'https://korea-in-ascii.example';
// Email sign-up (newsletter.js): forms say "coming soon" and send nothing while this is unset.
// NEWSLETTER_ENDPOINT_TODO: set to the provider's form-POST URL once a provider, privacy notice and consent wording are approved.
window.NEWSLETTER_ENDPOINT = window.NEWSLETTER_ENDPOINT || '';
