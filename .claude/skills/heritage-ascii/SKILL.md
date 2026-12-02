---
name: heritage-ascii
description: Turn a photo of a cultural-heritage site or museum object into the ASCII / pixel-graphic style of heritage.html in this repo, and add it to the page — photo-based character grid, optional rotating 3D ASCII model, VisitKorea QR, English + Korean text. Use this whenever the user gives (or names) a photo of a heritage site, artwork, relic or national treasure and wants it as ASCII art, pixel graphics, 도트/픽셀 그래픽, 아스키 아트, or wants a new item, slide or 3D model on the heritage page — even if they only say "이것도 추가해줘" or "make this one look like the others".
---

# Heritage photo → ASCII graphic

heritage.html shows each heritage item as full-screen ASCII art that flips to a QR code. Each item has two looks:

- **Photo grid** — the photo resized to a grid of coloured cells (`data/heritage-data.js`, built by `scripts/build-heritage.js` through `scripts/ascii-grid.js`). Always present; it is also the fallback.
- **3D model** (optional, preferred by the user) — a procedural low-poly model in `heritage3d.js`, rendered live as small rotating ASCII glyphs, seen obliquely from above. When a key has a model, the page shows the model instead of the photo grid.

The steps below are the workflow that worked while building the 19 existing items. Follow them in order; each one exists because skipping it caused a visible problem before.

## 1. Get the photo and check its licence

- From the user: use their file as is. From Wikimedia Commons: query `action=query&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=960` and read `LicenseShortName` and `Artist`. Send a generic User-Agent such as `qr-building-artworks/0.1 (build script)` — never the user's name or email.
- Usable: public domain, CC0, KOGL Type 1, CC BY, CC BY-SA (keep attribution; ASCII versions of CC BY-SA images stay CC BY-SA). Anything else (NC, ND, KOGL 2–4, "all rights reserved") — do not use it; look for another photo and tell the user why.
- Note the holder honestly. If you cannot confirm where an object is kept (this happened with Goryeo celadon), say so instead of guessing; the QR link depends on it.

## 2. Judge whether the photo will read as ASCII

Brightness becomes character density, so the subject must be brighter than its surroundings and its silhouette simple.

- Good: object lit on a dark or black background, building against sky with clear outline, strong contrast.
- Bad: grey or white studio background (the object turns into a dark silhouette on a wall of `#@%` — the first celadon photo failed this way), cluttered scenes, dark objects in dark rooms, photos of a museum label or a person in front of the work.

Preview before committing to a photo:

```
node .claude/skills/heritage-ascii/scripts/preview.js <photo> <scratchpad>/preview.png          # photo
node .claude/skills/heritage-ascii/scripts/preview.js art/heritage/x.svg <scratchpad>/p.png --flat  # own illustration
```

Look at the PNG. If the subject is not recognisable at a glance, try another photo first; tuning the converter rarely saves a bad photo.

## 3. Add the item to the page

Add an entry to `HERITAGE` in `scripts/build-heritage.js`, next to related items (the list order is the scroll order):

```js
{
  key: 'celadon', nameEn: '…', nameKo: '…', era: 'Goryeo, 12th century', place: 'National Museum of Korea, Seoul', placeKo: '국립중앙박물관, 서울',
  en: 'One or two plain sentences for a foreign visitor.',
  ko: '같은 내용의 한국어 문장.',
  file: '<Commons file name>', url: VISITKOREA.nmk,   // unesco: true when it applies
},
```

- `url` is always a VisitKorea English page (`VK(vcontsId)`); objects in a museum link to that museum's VisitKorea page. Reuse an entry in `VISITKOREA` when one exists; otherwise find the `vcontsId` on english.visitkorea.or.kr and add it.
- Then run `node scripts/build-heritage.js`. It downloads into `.cache/heritage/` (resumable) and rewrites `data/heritage-data.js`. Nothing else needs editing: the page reads the list for slides, dots, panel text and credits.

## 4. Optional: a rotating 3D model

Build one when the user asks for 3D / 입체 / rotating, or when the photo cannot be made to read well. Add a function under the item's key to `MODELS` in `heritage3d.js`, returning `{ m, spec, amb }` (`spec` gloss 0.05–0.85, `amb` ambient 0.3 default, higher for white or pale objects so their shaded side is not lost).

Build from the helpers already there rather than writing new geometry code:

| helper | use it for |
|---|---|
| `box`, `boxA` | walls, slabs, beams, steps |
| `stoneMass` | stone platforms built course by course, with arched tunnels |
| `wallPath` | fortress walls with battlements along a path |
| `pavilion`, `roof` | wooden halls: columns, lattice doors, dancheong brackets, curved tiled (or thatched: `col`, `rip`) roofs |
| `lathe` | anything turned: jars, bells, pedestals, towers (colour and radius can vary with angle and height) |
| `ball`, `tube`, `limb` | heads, joints, limbs, branches, chains |
| `field` | terrain, water, curved pages |
| `plaza`, `halo` | flat discs on the ground, upright halos |
| `move` | place / turn / scale a part after building it (`const f0 = mark(m); …; move(m, f0, {x, z, yaw})`) |

What makes a model read well as ASCII:

- Exaggerate the identifying features (roof curve, silhouette, a window, a crown's uprights); small details under ~0.3 units vanish.
- Keep the footprint compact — the fit covers every rotation, so long walls or wide ground shrink the subject.
- Use distinct material colours (stone, wood, tile, gold); colour carries detail that glyph density cannot.
- Stay under roughly 30k triangles; check render time (below ~8 ms per frame at 835×738 is fine).

## 5. Verify, then report

- Screenshot the slide on desktop (1440×900) and mobile (390×844, deviceScaleFactor 2) with puppeteer-core and the installed Chrome, and look at them. Note: `page.screenshot({ clip })` uses page coordinates, so on a scrolled page crop a full screenshot instead.
- Decode every QR (jsQR with `inversionAttempts: 'attemptBoth'` — modules are light on dark) and compare with each item's `url`.
- For a 3D model, also capture two moments to confirm it rotates and that every side looks right.
- Tell the user what was added, the image licence and credit, anything you could not verify (holder, VisitKorea page), and show the result.
