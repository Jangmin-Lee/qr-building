---
name: heritage-ascii
description: Turn a photo of a cultural-heritage site or museum object into a rotating 3D ASCII model on heritage.html in this repo — procedural low-poly model in heritage3d.js, VisitKorea QR, English + Korean text. Use this whenever the user gives (or names) a photo of a heritage site, artwork, relic or national treasure and wants it as ASCII art, pixel graphics, 도트/픽셀 그래픽, 아스키 아트, or wants a new item, slide or 3D model on the heritage page — even if they only say "이것도 추가해줘" or "make this one look like the others".
---

# Heritage photo → 3D ASCII model

heritage.html opens on a KOREA title; a click turns it into a 3D ASCII map of South Korea with its regions (Seoul, Suwon, Jeonju, Andong, Gyeongju, Busan, Jeju) raised as coloured plateaus, and picking one zooms in on it with its description and an Explore button that scrolls through its items. It shows each item as a procedural low-poly model (`heritage3d.js`), rendered live as small rotating ASCII glyphs seen obliquely from above. Next to it is a QR code on desktop, or a direct link on mobile, to the item's VisitKorea page. The photo is only a modeling reference; it is never shipped.

## 1. Study the photo

- Use the user's photo, or find reference photos yourself. Nothing is downloaded into the repo.
- Pick out what identifies the subject at a glance: silhouette, roof curve, number of storeys, materials and colours.
- Note the holder honestly. If you cannot confirm where an object is kept (this happened with Goryeo celadon), say so; the link depends on it.

## 2. Add the text entry

Add an object to `window.HERITAGE` in `data/heritage.js`, inside its region's block. The list order is the scroll order. The four original regions have 10 items each, the newer ones 4; if the user wants more or a swap, ask which item to replace.

```js
{
  key: 'celadon', region: 'seoul', nameEn: '…', nameKo: '…', era: 'Goryeo, 12th century', place: 'National Museum of Korea, Seoul',
  en: 'One or two plain sentences for a foreign visitor.',
  ko: '같은 내용의 한국어 문장.',
  url: 'https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=…',   // unesco: true when it applies
},
```

- `url` is always a VisitKorea English page; museum objects link to the museum's page. Reuse a URL already in the file when it fits; otherwise find the `vcontsId` on english.visitkorea.or.kr.
- The page builds the slides, dots and panel from this list. The only other edit is the model.
- A new region needs an entry in `window.REGIONS` (`en`/`ko` description for its zoomed view, `label: 'below'` or `'left'` if its label would cover a neighbour; check heritage.html and a region page at 1440 and 390 px) and a plateau in the `korea` model in `heritage3d.js` (`REG`: lon/lat centre, radius, colour). The build (`node scripts/build-pages.js`) then also needs: the same colour in `COLOR`, `BOOK_BY_REGION` and a sourced `REGION_INTRO` in `scripts/build-pages.js`, a region entry (name / tag / line) and 3 featured items in `data/i18n.js` (home cards and kiosk; the home region card appears from the data), researched facts in `data/place-content.json`, and OG cards (`og.html` colour + `scripts/build-og.mjs`).

## 3. Build the model

Add a function under the same key to `MODELS` in `heritage3d.js`, returning `{ m, spec, amb }`:

- `spec` is gloss, 0.05–0.85.
- `amb` is ambient light, 0.3 by default. Use a higher value for white or pale objects so their shaded side is not lost.

Every key in `data/heritage.js` needs a model.

Build from the helpers already there rather than writing new geometry code:

| helper | use it for |
|---|---|
| `box`, `boxA` | walls, slabs, beams, steps |
| `stoneMass` | stone platforms built course by course, with arched tunnels |
| `wallPath` | fortress walls with battlements along a path |
| `pavilion`, `roof` | wooden halls: columns, lattice doors, dancheong brackets, curved tiled roofs (or thatched ones via `col`, `rip`) |
| `lathe` | anything turned: jars, bells, pedestals, towers (colour and radius can vary with angle and height) |
| `ball`, `tube`, `limb` | heads, joints, limbs, branches, chains |
| `field` | terrain, water, curved pages |
| `surf` | any parametric sheet `P(u, v)`: ribbons, folded cakes, a fish body |
| `plaza`, `halo` | flat discs on the ground, upright halos |
| `slab` | land or plateaus cut out along a polygon (used by the map) |
| `pine`, `hanok`, `sea` | trees, small tiled or thatched houses, rippled water |
| `move` | place / turn / scale a part after building it (`const f0 = mark(m); …; move(m, f0, {x, z, yaw})`) |

What makes a model read well as ASCII:

- Exaggerate the identifying features (roof curve, silhouette, a window, a crown's uprights). Details smaller than about 0.3 units vanish.
- Keep the footprint compact. The model is scaled to fit at every rotation, so long walls or wide ground shrink the subject.
- Use distinct material colours (stone, wood, tile, gold); colour carries detail that glyph density cannot.
- Stay under roughly 30k triangles and check render time; under about 8 ms per frame at 835×738 is fine.

## 4. Verify, then report

- Screenshot the slide with puppeteer-core and the installed Chrome, and look at the images:
  - desktop: 1440×900
  - mobile: 390×844, deviceScaleFactor 2
  - `page.screenshot({ clip })` uses page coordinates, so on a scrolled page crop a full screenshot instead.
- Walk the flow: title → click → map → click each region label → slides, and back up with the top-left breadcrumb (Korea › Map › Region) and the browser back button.
- On desktop, decode every QR and compare it with each item's `url`. Use jsQR with `inversionAttempts: 'attemptBoth'`, because the modules are light on dark.
- On mobile the QR button is hidden, so check the `#p-link` href instead.
- Capture two moments to confirm the model rotates and that every side looks right.
- Tell the user what was added and anything you could not verify (holder, VisitKorea page), and show the result.
