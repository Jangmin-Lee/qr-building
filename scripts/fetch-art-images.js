// Finds a freely licensed image for each artwork on Wikimedia Commons and
// downloads a small thumbnail into .cache/art/<id>.<ext> (not committed).
//
//   node scripts/fetch-art-images.js            # resolve + download (resumes; skips finished rows)
//   node scripts/fetch-art-images.js --resolve  # only resolve, don't download
//   node scripts/fetch-art-images.js --fresh    # ignore previous results
//
// How an image is chosen:
//   1. The English Wikipedia article (WIKI_TITLES, else search).
//   2. That article's lead image (or FILE_OVERRIDES).
//   3. The image must live on Wikimedia Commons, which only accepts free / public-domain files.
//      Copyrighted works (local "fair use" uploads) are skipped and shown as a title card.
//   4. Works in COPYRIGHTED are never fetched: Commons judges by US law, but these artists died
//      less than 70 years ago, so the works are still protected in Korea / the EU.
//
// Result metadata (license + credit for attribution) goes to data/art-sources.json.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CACHE = path.join(ROOT, '.cache', 'art');
const OUT = path.join(ROOT, 'data', 'art-sources.json');
const UA = 'qr-building-artworks/0.1 (build script)';
const THUMB_WIDTH = 500;

// id -> reason. Life + 70 years (Korea, EU) has not passed for these artists.
const COPYRIGHTED = {
  19: 'Salvador Dalí (d. 1989)',
  20: 'Pablo Picasso (d. 1973)',
  21: 'Andy Warhol (d. 1987)',
  22: 'Andrew Wyeth (d. 2009)',
  28: 'Edward Hopper (d. 1967)',
  36: 'René Magritte (d. 1967)',
  38: 'Frida Kahlo (d. 1954; Mexico protects works for 100 years after death)',
  45: 'Roy Lichtenstein (d. 1997)',
  46: 'Andy Warhol (d. 1987)',
  63: 'Pablo Picasso (d. 1973)',
};

// Exact English Wikipedia article titles (search alone picks wrong pages for these).
const WIKI_TITLES = {
  2: 'Venus de Milo',
  4: 'Liberty Leading the People',
  5: 'The Raft of the Medusa',
  9: 'Bal du moulin de la Galette',
  11: 'The Gleaners',
  12: 'Starry Night Over the Rhône',
  13: 'Water Lilies (Monet series)',
  17: 'Isenheim Altarpiece',
  18: 'The Starry Night',
  24: 'Washington Crossing the Delaware (1851 painting)',
  25: 'Portrait of Madame X',
  26: 'American Gothic',
  27: 'A Sunday Afternoon on the Island of La Grande Jatte',
  29: 'Composition VIII',
  30: 'Portrait of Adele Bloch-Bauer I',
  31: "Ginevra de' Benci",
  32: 'Woman with a Parasol – Madame Monet and Her Son',
  33: 'Luncheon of the Boating Party',
  34: 'Where Do We Come From? What Are We? Where Are We Going?',
  35: 'Irises (painting)',
  39: 'Sunflowers (Van Gogh series)',
  40: 'Arnolfini Portrait',
  41: 'The Hay Wain',
  42: 'The Fighting Temeraire',
  43: 'The Ambassadors (Holbein)',
  48: 'Bayeux Tapestry',
  49: 'The Night Watch',
  50: 'The Milkmaid (Vermeer)',
  51: 'Girl with a Pearl Earring',
  55: 'The Potato Eaters',
  56: 'Café Terrace at Night',
  57: 'Ghent Altarpiece',
  58: 'The Death of Marat',
  59: 'Las Meninas',
  64: 'The Birth of Venus',
  65: 'Primavera (Botticelli)',
  66: 'Venus of Urbino',
  70: 'Scrovegni Chapel',
  71: 'The Last Supper (Leonardo)',
  72: 'Apollo and Daphne (Bernini)',
  73: 'The Creation of Adam',
  74: 'The Last Judgment (Michelangelo)',
  76: 'Laocoön and His Sons',
  78: 'The Kiss (Klimt)',
  79: 'The Tower of Babel (Bruegel)',
  80: 'The Hunters in the Snow',
  81: 'Young Hare',
  82: 'Venus of Willendorf',
  83: 'Wanderer above the Sea of Fog',
  84: 'Sistine Madonna',
  85: 'Self-Portrait (Dürer, Munich)',
  86: 'Nefertiti Bust',
  87: 'Netherlandish Proverbs',
  88: 'Composition II in Red, Blue, and Yellow',
  89: 'The Scream',
  90: 'Lady with an Ermine',
  91: 'Dance (Matisse)',
  92: 'The Return of the Prodigal Son (Rembrandt)',
  93: 'The Ninth Wave',
  94: 'Black Square (painting)',
  95: 'Mask of Agamemnon',
  96: 'Mask of Tutankhamun',
  97: 'Terracotta Army',
  98: 'Along the River During the Qingming Festival',
};

// Exact Commons file names where the article's lead image is not the right object/version.
const FILE_OVERRIDES = {
  29: 'Vassily Kandinsky, 1923 - Composition 8, huile sur toile, 140 cm x 201 cm, Musée Guggenheim, New York.jpg',
  88: 'Piet Mondriaan, 1930 - Mondrian Composition II in Red, Blue, and Yellow.jpg',
  100: 'Inwangjesaekdo.jpg',
  10: 'Self-Portrait (Van Gogh September 1889).jpg',
  13: "Nymphéas, le Matin aux saules (1914-1926) de Claude Monet - Musée de l'Orangerie.jpg",
  99: 'Gilt-bronze Maitreya in Meditation (National Treasure No. 83) 금동미륵보살반가사유상 (국보 제83호) 02.jpg',
};

const artworks = require(path.join(ROOT, 'data', 'artworks.json'));
const resolveOnly = process.argv.includes('--resolve');
const fresh = process.argv.includes('--fresh');
const previous = !fresh && fs.existsSync(OUT) ? Object.fromEntries(JSON.parse(fs.readFileSync(OUT, 'utf8')).map((r) => [r.id, r])) : {};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.ok) return res;
    if (res.status !== 429 && res.status < 500) throw new Error(`HTTP ${res.status}`);
    const wait = Number(res.headers.get('retry-after')) * 1000 || 4000 * 2 ** attempt;
    process.stdout.write(`  (HTTP ${res.status}, waiting ${Math.round(wait / 1000)}s)\n`);
    await sleep(Math.min(wait, 60000));
  }
  throw new Error(`gave up: ${url}`);
}

async function api(host, params) {
  const url = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  return (await get(url)).json();
}

async function search(a) {
  const artist = /unknown/i.test(a.artist) ? '' : a.artist;
  const q = await api('en.wikipedia.org', { action: 'query', list: 'search', srsearch: `${a.title} ${artist}`.trim(), srlimit: '1' });
  return q.query.search[0]?.title || null;
}

async function leadImage(title) {
  const q = await api('en.wikipedia.org', { action: 'query', titles: title, prop: 'pageimages', piprop: 'name', redirects: '1' });
  const page = q.query.pages[0];
  if (page.missing) return null;
  return { article: page.title, file: page.pageimage || null };
}

async function commonsInfo(file) {
  const q = await api('commons.wikimedia.org', {
    action: 'query',
    titles: `File:${file}`,
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiurlwidth: String(THUMB_WIDTH),
  });
  const page = q.query.pages[0];
  if (page.missing || !page.imageinfo) return null; // not on Commons -> local non-free file
  const ii = page.imageinfo[0];
  const meta = ii.extmetadata || {};
  const strip = (s) => (s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  return {
    file,
    filePage: ii.descriptionurl,
    thumbUrl: ii.thumburl,
    license: strip(meta.LicenseShortName?.value),
    licenseUrl: strip(meta.LicenseUrl?.value),
    credit: strip(meta.Artist?.value).slice(0, 160),
  };
}

async function resolve(a) {
  const row = { id: a.id, title: a.title };
  if (COPYRIGHTED[a.id]) return { ...row, free: false, reason: `copyright: ${COPYRIGHTED[a.id]}` };
  if (FILE_OVERRIDES[a.id]) {
    const info = await commonsInfo(FILE_OVERRIDES[a.id]);
    return info ? { ...row, ...info, free: true } : { ...row, free: false, reason: 'override file not on Commons' };
  }
  let lead = WIKI_TITLES[a.id] ? await leadImage(WIKI_TITLES[a.id]) : null;
  if (!lead) {
    const t = await search(a);
    lead = t ? await leadImage(t) : null;
  }
  if (!lead) return { ...row, free: false, reason: 'no Wikipedia article found' };
  row.article = lead.article;
  const file = FILE_OVERRIDES[a.id] || lead.file;
  if (!file) return { ...row, free: false, reason: 'article has no image' };
  const info = await commonsInfo(file);
  if (!info) return { ...row, free: false, file, reason: 'image is not on Commons (non-free)' };
  return { ...row, ...info, free: true };
}

(async () => {
  fs.mkdirSync(CACHE, { recursive: true });
  const out = [];
  for (const a of artworks) {
    const prev = previous[a.id];
    const wantFile = FILE_OVERRIDES[a.id];
    const reusable = prev && !prev.error && (!wantFile || (prev.file || '').replace(/_/g, ' ') === wantFile.replace(/_/g, ' ')) && !(COPYRIGHTED[a.id] && prev.free);
    let row;
    try {
      row = reusable ? prev : await resolve(a);
      if (row.free) {
        const ext = (path.extname(new URL(row.thumbUrl).pathname) || '.jpg').toLowerCase();
        row.cacheFile = `${a.id}${ext}`;
        const dest = path.join(CACHE, row.cacheFile);
        if (!resolveOnly && !fs.existsSync(dest)) {
          fs.writeFileSync(dest, Buffer.from(await (await get(row.thumbUrl)).arrayBuffer()));
          await sleep(500);
        }
      }
    } catch (e) {
      row = { id: a.id, title: a.title, error: e.message };
    }
    out.push(row);
    fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n'); // save progress as we go
    const tag = row.error ? 'ERR ' : row.free ? 'FREE' : 'CARD';
    console.log(`${String(a.id).padStart(3)} ${tag} ${a.title} -> ${row.article || '-'} | ${row.file || row.reason || row.error || '-'} [${row.license || ''}]`);
    if (!reusable) await sleep(400);
  }
  // keep rows for ids we did not process in this run (none today, but keeps the file whole)
  const counts = out.reduce((c, r) => ((c[r.error ? 'error' : r.free ? 'free' : 'card'] = (c[r.error ? 'error' : r.free ? 'free' : 'card'] || 0) + 1), c), {});
  console.log(counts);
})();
