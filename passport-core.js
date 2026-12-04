// Pure helpers for the Heritage Passport, shared by the pages and scripts/passport-core.test.js.
(function (root) {
  'use strict';
  // shortcut: the check-in code is a public hash of the key, so anyone reading this file can forge a stamp.
  // Fine for a prototype; switch to server-signed rotating tokens (HMAC of key + date) before a paid pilot.
  const SALT = 'kia-passport-v1:';
  function codeFor(key) {
    let h = 0x811c9dc5;
    for (const ch of SALT + key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(36).padStart(7, '0').slice(-6);
  }
  // great-circle distance in km between [lat, lon] pairs
  function distanceKm(a, b) {
    const rad = Math.PI / 180, dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(s));
  }
  // region badge: half the region = Explorer (1), all of it = Master (2)
  const badgeLevel = (n, total) => (n >= total ? 2 : n >= Math.ceil(total / 2) ? 1 : 0);
  // "#stamp=bell&code=abc123" -> { stamp: 'bell', code: 'abc123' }
  const parseHash = (hash) => Object.fromEntries(new URLSearchParams(String(hash).replace(/^#/, '')));
  const stampUrl = (base, key) => `${base}#stamp=${encodeURIComponent(key)}&code=${codeFor(key)}`;
  root.PassportCore = { codeFor, distanceKm, badgeLevel, parseHash, stampUrl };
})(typeof window !== 'undefined' ? window : globalThis);
