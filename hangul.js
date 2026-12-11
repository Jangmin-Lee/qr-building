// Learn Hangul page: lesson "read a landmark" checks that unlock 3D ASCII models, a syllable
// block builder drawn in ASCII, a 10-question quiz and a share card. Progress lives in localStorage.
(() => {
  'use strict';

  const H = window.HANGUL;
  const ITEMS = Object.fromEntries((window.HERITAGE || []).map((h) => [h.key, h]));
  const CELL_ASPECT = 0.59;
  const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
  const KFONT = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "WenQuanYi Zen Hei", sans-serif';
  const DANCHEONG = ['#d9473a', '#3fa36a', '#3b7cc4', '#e8b23a', '#f2efe6'];
  const PART = ['#d9473a', '#3b9cf0', '#e8b23a']; // builder: first consonant, vowel, final
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ko = (s) => `<span lang="ko">${esc(s)}</span>`;

  // ---------------------------------------------------------------------------
  // Progress (localStorage)
  // ---------------------------------------------------------------------------
  const STORE = 'hangul-progress-v1';
  let S;
  try { S = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { S = {}; }
  S = { unlocked: Array.isArray(S.unlocked) ? S.unlocked.filter((k) => H.READ[k]) : [], best: +S.best || 0, quiz: S.quiz || null };
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch { /* private mode: progress lasts this visit */ } };
  const lessonsDone = () => H.LESSONS.filter((l) => S.unlocked.includes(l.key)).length;

  function unlock(key) {
    if (S.unlocked.includes(key)) return;
    S.unlocked.push(key);
    save();
    renderChip();
    renderCollection();
    renderCardOptions(key);
  }

  function renderChip() {
    $('progress-chip').textContent = `Lessons ${lessonsDone()}/4 · Quiz best ${S.best}/10`;
  }

  // ---------------------------------------------------------------------------
  // ASCII text: draw into an offscreen canvas, then average each character cell
  // ---------------------------------------------------------------------------
  function asciiGrid(vw, vh, rows, draw, tint) {
    const chH = vh / rows, cw = chH * CELL_ASPECT, cols = Math.floor(vw / cw);
    const off = document.createElement('canvas');
    off.width = vw; off.height = vh;
    const g = off.getContext('2d', { willReadFrequently: true });
    draw(g, vw, vh);
    const d = g.getImageData(0, 0, vw, vh).data, acc = new Float32Array(cols * rows * 4);
    for (let y = 0; y < vh; y++) {
      const r = Math.min(rows - 1, Math.floor(y / chH));
      for (let x = 0; x < vw; x++) {
        const i = (y * vw + x) * 4, a = d[i + 3] / 255;
        if (!a) continue;
        const c = Math.min(cols - 1, Math.floor(x / cw)), k = (r * cols + c) * 4;
        acc[k] += a; acc[k + 1] += d[i] * a; acc[k + 2] += d[i + 1] * a; acc[k + 3] += d[i + 2] * a;
      }
    }
    const cells = [], area = cw * chH, solid = '#%@&8';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const k = (r * cols + c) * 4, cov = acc[k] / area;
      if (cov > 0.12) {
        const ch = cov > 0.6 ? solid[(c * 7 + r * 13) % solid.length] : cov > 0.35 ? '*' : cov > 0.2 ? '+' : ':';
        cells.push({ c, r, ch, color: tint ? tint(c, r, cols) : `rgb(${acc[k + 1] / acc[k] | 0},${acc[k + 2] / acc[k] | 0},${acc[k + 3] / acc[k] | 0})` });
      } else if ((c * 31 + r * 17) % 29 === 0) {
        cells.push({ c, r, ch: '.', color: '#2c2d33' });
      }
    }
    return { cols, rows, cells };
  }

  // paint a grid centred in (x, y, w, h) of a 2D context
  function paintGrid(g, grid, x, y, w, h) {
    const ch = Math.min(h / grid.rows, w / (grid.cols * CELL_ASPECT)), cw = ch * CELL_ASPECT;
    const x0 = x + (w - cw * grid.cols) / 2, y0 = y + (h - ch * grid.rows) / 2;
    g.font = `700 ${ch * 1.02}px ${MONO}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const q of grid.cells) {
      g.fillStyle = q.color;
      g.fillText(q.ch, x0 + (q.c + 0.5) * cw, y0 + (q.r + 0.5) * ch);
    }
  }

  // size a canvas to its CSS box at device resolution; returns its 2D context in CSS pixels
  function fitCanvas(cv) {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g, w, h };
  }

  const bands = (c, r, cols) => DANCHEONG[Math.floor((c + r * 0.6) / (cols / 9)) % DANCHEONG.length];
  function wordGrid(word, rows) {
    const vh = 260, vw = Math.round(vh * Math.max(1.2, [...word].length * 1.05));
    return asciiGrid(vw, vh, rows, (g, w, h) => {
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `900 100px ${KFONT}`;
      const s = Math.min((w * 0.94 * 100) / g.measureText(word).width, h * 0.82);
      g.font = `900 ${s}px ${KFONT}`;
      g.fillText(word, w / 2, h * 0.53);
      g.strokeStyle = "#fff"; g.lineWidth = s * 0.035; g.strokeText(word, w / 2, h * 0.53); // thicker strokes, denser glyphs
    }, bands);
  }

  function drawHero() {
    const cv = $('hero-ascii'), { g, w, h } = fitCanvas(cv);
    paintGrid(g, wordGrid('한글', 22), 0, 0, w, h);
  }

  // ---------------------------------------------------------------------------
  // 3D models: animate the visible ones (<= 30 fps); "still" ones render once
  // ---------------------------------------------------------------------------
  const pace = Heritage3D.pace; // shared DPR cap / fps / adaptive quality (heritage3d.js)
  const models = [];
  const io = new IntersectionObserver((es) => es.forEach((e) => { const m = models.find((q) => q.cv === e.target); if (m) m.vis = e.isIntersecting; }));
  // w / h: CSS size from the ResizeObserver, so the frame loop never reads layout; a new size redraws a still model
  const ro = new ResizeObserver((es) => es.forEach((e) => { const m = models.find((q) => q.cv === e.target); if (m) { m.w = e.contentRect.width; m.h = e.contentRect.height; m.done = false; } }));
  addEventListener('resize', () => models.forEach((m) => { m.done = false; })); // also fired when pace lowers the DPR
  function addModel(cv, key, still = false) {
    const m = { cv, key, still, vis: false, r3d: null, t: 0, done: false, w: 0, h: 0 };
    models.push(m);
    io.observe(cv); ro.observe(cv);
  }
  function tick(ms) {
    requestAnimationFrame(tick);
    if (!pace.tick(ms)) return;
    const now = ms / 1000;
    for (const m of models) {
      if (!m.vis || !m.cv.isConnected || (m.still && m.done) || now - m.t < 1 / pace.fps) continue;
      const dpr = pace.dpr(), w = m.w, h = m.h;
      if (!w || !h) continue;
      const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
      m.r3d = m.r3d || Heritage3D.create(m.key);
      const cell = (w < 260 ? 2.6 : innerWidth < 700 ? 3.2 : 4) * dpr * pace.cell;
      const out = m.r3d.frame(bw, bh, cell, 0.7 + (reducedMotion || m.still ? 0 : now * 0.3));
      if (m.cv.width !== bw || m.cv.height !== bh) { m.cv.width = bw; m.cv.height = bh; }
      const g = m.cv.getContext('2d');
      g.clearRect(0, 0, bw, bh);
      g.drawImage(out.canvas, 0, 0);
      m.t = now; m.done = true;
      pace.drew();
    }
  }

  // ---------------------------------------------------------------------------
  // Lessons: sound out the landmark, pick its reading, unlock the model
  // ---------------------------------------------------------------------------
  const NOTES = {
    seokguram: `Said together, the ${ko('ㄹ')} of ${ko('굴')} slides into the silent ${ko('ㅇ')} of ${ko('암')}: gu-ram, not gul-am.`,
    dolhareubang: `${ko('하르방')} is Jeju dialect for “grandfather”: these stone grandfathers once guarded the town gates.`,
    gyeongbokgung: `${ko('궁')} (gung) means “palace”. In speech the second ${ko('ㄱ')} tightens (gyeong-bok-kkung), but the romanization keeps the letters.`,
    changdeokgung: `Another ${ko('궁')}, another palace. ${ko('ㄷ')} starts ${ko('덕')} as d, and ${ko('ㄱ')} ends it as k.`,
  };

  function breakdown(syl) {
    const [l, v, t] = H.decompose(syl);
    const parts = [[l, l === 'ㅇ' ? 'silent' : H.cons(l).rr], [v, H.vow(v).rr]];
    if (t) parts.push([t, H.cons(t).fin]);
    return `${parts.map(([j, s]) => `${ko(j)} ${esc(s)}`).join(' + ')} → <b>${esc(H.romanize(syl))}</b>`;
  }

  function setupLesson(box) {
    const key = box.dataset.key, item = ITEMS[key], lesson = H.LESSONS.find((l) => l.key === key);
    const right = H.READ[key];
    const options = shuffle([right, ...lesson.wrong]);
    const syls = [...item.nameKo];
    box.innerHTML = `
      <h3>Read a landmark</h3>
      <p>You know every letter in this name now. Tap each block to sound it out, then pick the reading.</p>
      <div class="tiles">${syls.map((s, i) => `<button type="button" class="tile" aria-expanded="false" aria-controls="${key}-b${i}"><span lang="ko">${s}</span><small id="${key}-b${i}" hidden>${breakdown(s)}</small></button>`).join('')}</div>
      <p class="read-q" id="${key}-q">How do you read <span lang="ko">${item.nameKo}</span>?</p>
      <div class="choices" role="group" aria-labelledby="${key}-q">${options.map((o) => `<button type="button" class="choice" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
      <p class="feedback" aria-live="polite"></p>
      <div class="unlocked" hidden>
        <canvas class="model" aria-label="${esc(item.nameEn)} as a rotating 3D ASCII model" role="img"></canvas>
        <div class="unlocked-text">
          <p class="kicker">Unlocked · lesson ${lesson.n}</p>
          <h4><span lang="ko">${item.nameKo}</span> ${esc(right)}</h4>
          <p class="meta">${esc(item.nameEn)} · ${esc(item.era)} · ${esc(item.place)}</p>
          <p>${esc(item.en)}</p>
          <p class="read-note">${NOTES[key]}</p>
          <p class="also"></p>
          <p class="actions"><a class="btn" href="${esc(item.url)}" target="_blank" rel="noopener">VisitKorea ↗</a>
          ${lesson.n < 4 ? `<a class="btn primary" href="#lesson-${lesson.n + 1}">Lesson ${lesson.n + 1} →</a>` : '<a class="btn primary" href="#quiz">Take the quiz →</a>'}</p>
        </div>
      </div>`;
    box.querySelectorAll('.tile').forEach((t) => t.addEventListener('click', () => {
      const open = t.getAttribute('aria-expanded') !== 'true';
      t.setAttribute('aria-expanded', open); t.querySelector('small').hidden = !open;
    }));
    const fb = box.querySelector('.feedback');
    const show = () => {
      box.querySelectorAll('.choice').forEach((b) => { b.disabled = true; b.classList.toggle('right', b.dataset.o === right); });
      box.querySelectorAll('.tile').forEach((t) => { t.setAttribute('aria-expanded', 'true'); t.querySelector('small').hidden = false; });
      const un = box.querySelector('.unlocked');
      un.hidden = false;
      const also = Object.keys(H.READ).filter((k) => k !== key && !H.LESSONS.some((l) => l.key === k) && H.canRead(ITEMS[k].nameKo, lesson.n));
      box.querySelector('.also').innerHTML = also.length
        ? `With these letters you can also read: ${also.map((k) => `${ko(ITEMS[k].nameKo)} <i>${esc(H.READ[k])}</i>`).join(' · ')}`
        : '';
      if (!models.some((m) => m.cv === un.querySelector('canvas'))) addModel(un.querySelector('canvas'), key);
    };
    box.querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.o === right) {
        fb.textContent = `Yes! ${item.nameKo} is ${right}. Unlocked below.`;
        unlock(key);
        show();
        box.querySelector('.unlocked').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
      } else {
        b.disabled = true; b.classList.add('wrong');
        fb.textContent = `Not quite. Tap the blocks above to sound out each one.`;
      }
    }));
    if (S.unlocked.includes(key)) show();
  }

  // ---------------------------------------------------------------------------
  // Syllable block builder
  // ---------------------------------------------------------------------------
  const bb = { l: 'ㄱ', v: 'ㅏ', t: '' };
  function picks(el, name, list, label) {
    el.innerHTML = list.map(([j, sub]) => `<label class="pk"><input type="radio" name="${name}" value="${j}"${bb[name] === j ? ' checked' : ''}><span><b lang="ko">${j || '—'}</b><small>${esc(sub)}</small></span></label>`).join('');
    el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', label);
    el.addEventListener('change', (e) => { bb[name] = e.target.value; renderBuilder(); });
  }
  // where each letter goes in the block, as fractions of a square [x, y, w, h]
  function layout(side, fin) {
    if (side) return fin ? [[0.04, 0.03, 0.5, 0.5], [0.6, 0.0, 0.34, 0.6], [0.14, 0.64, 0.72, 0.34]] : [[0.04, 0.12, 0.52, 0.76], [0.62, 0.02, 0.34, 0.96]];
    return fin ? [[0.22, 0.01, 0.56, 0.33], [0.04, 0.37, 0.92, 0.24], [0.2, 0.65, 0.6, 0.33]] : [[0.2, 0.04, 0.6, 0.5], [0.04, 0.58, 0.92, 0.38]];
  }
  function drawJamo(g, j, [bx, by, bw, bh], color) {
    g.font = `700 100px ${KFONT}`;
    const m = g.measureText(j);
    const iw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, ih = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    let sx = bw / iw, sy = bh / ih;
    sx = Math.min(sx, sy * 1.6); sy = Math.min(sy, sx * 1.6); // keep strokes from turning into slabs
    g.save();
    g.translate(bx + (bw - iw * sx) / 2, by + (bh - ih * sy) / 2);
    g.scale(sx, sy);
    g.fillStyle = color;
    g.fillText(j, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
    g.strokeStyle = color; g.lineWidth = 7; g.lineJoin = "round"; // thin CJK fonts read better a bit bolder
    g.strokeText(j, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
    g.restore();
  }
  function renderBuilder() {
    const { l, v, t } = bb, syl = H.compose(l, v, t), rr = H.romanize(syl);
    $('bb-syl').textContent = syl;
    $('bb-rr').textContent = rr;
    $('bb-formula').innerHTML = `${breakdown(syl).replace(/ → .*/, '')}`;
    $('bb-say').dataset.say = syl;
    const found = Object.values(ITEMS).filter((it) => it.nameKo.includes(syl)).slice(0, 3);
    $('bb-found').innerHTML = found.length ? `Found in: ${found.map((it) => ko(it.nameKo)).join(' · ')}` : '';
    $('bb-canvas').setAttribute('aria-label', `Syllable block ${syl} (${rr}) drawn in ASCII`);
    const side = H.vow(v).side, boxes = layout(side, !!t);
    const grid = asciiGrid(520, 520, innerWidth < 700 ? 24 : 30, (g, w) => {
      [l, v, t].forEach((j, i) => { if (j) drawJamo(g, j, boxes[i].map((f) => f * w), PART[i]); });
    });
    const { g, w, h } = fitCanvas($('bb-canvas'));
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.setLineDash([3, 5]);
    g.strokeRect(0.5, 0.5, w - 1, h - 1);
    paintGrid(g, grid, 0, 0, w, h);
  }
  function setupBuilder() {
    picks($('bb-l'), 'l', H.CONS.map((c) => [c.j, c.rr || 'silent']), 'First consonant');
    picks($('bb-v'), 'v', H.VOWS.map((x) => [x.j, x.rr]), 'Vowel');
    picks($('bb-t'), 't', [['', 'none'], ...H.CONS.map((c) => [c.j, c.fin])], 'Final consonant');
    renderBuilder();
  }

  // ---------------------------------------------------------------------------
  // Quiz: 10 questions, state saved after every answer
  // ---------------------------------------------------------------------------
  const rrShow = (s) => s || 'silent';
  function distinct(right, pool, n) {
    const out = [right];
    for (const p of shuffle([...new Set(pool)])) { if (out.length > n) break; if (!out.includes(p)) out.push(p); }
    return shuffle(out);
  }
  function makeQuiz() {
    const letters = [...H.CONS.map((c) => ({ j: c.j, rr: rrShow(c.rr), cons: true })), ...H.VOWS.map((x) => ({ j: x.j, rr: x.rr, cons: false }))];
    const qs = [];
    shuffle([...letters]).slice(0, 3).forEach((x) => qs.push({
      ask: `What sound does ${ko(x.j)} make${x.cons ? ' at the start of a block' : ''}?`, big: x.j,
      options: distinct(x.rr, letters.filter((y) => y.cons === x.cons).map((y) => y.rr), 3), answer: x.rr,
      why: `${x.j} = ${x.rr}`,
    }));
    shuffle([...letters]).filter((x) => x.rr !== 'silent').slice(0, 2).forEach((x) => qs.push({
      ask: `Which letter says “${esc(x.rr)}”?`, big: '',
      options: distinct(x.j, letters.filter((y) => y.cons === x.cons).map((y) => y.j), 3), answer: x.j, ko: true,
      why: `${x.rr} = ${x.j}`,
    }));
    const randSyl = () => H.compose(pick(H.CONS).j, pick(H.VOWS).j, Math.random() < 0.5 ? pick(H.CONS).j : '');
    for (let q = 0; q < 3; q++) {
      const s = randSyl(), [l, v, t] = H.decompose(s);
      const wrong = [H.compose(pick(H.CONS).j, v, t), H.compose(l, pick(H.VOWS).j, t), H.compose(l, v, t ? '' : pick(H.CONS).j), H.compose(l, pick(H.VOWS).j, pick(H.CONS).j)].map(H.romanize);
      qs.push({ ask: `How do you read this block?`, big: s, options: distinct(H.romanize(s), wrong, 3), answer: H.romanize(s), why: `${s} = ${H.romanize(s)}` });
    }
    const keys = Object.keys(H.READ);
    shuffle([...keys]).slice(0, 2).forEach((k) => qs.push({
      ask: `Read this landmark name.`, big: ITEMS[k].nameKo, key: k,
      options: distinct(H.READ[k], keys.map((x) => H.READ[x]), 2), answer: H.READ[k], why: `${ITEMS[k].nameKo} = ${H.READ[k]} (${ITEMS[k].nameEn})`,
    }));
    return { qs: shuffle(qs), i: 0, score: 0, picked: null };
  }

  function renderQuiz() {
    const box = $('quiz-box'), Q = S.quiz;
    if (!Q) {
      box.innerHTML = `<p>${S.best ? `Your best so far: <b>${S.best}/10</b>.` : 'Ready when you are. Lessons 1–4 cover everything in it.'}</p><button type="button" class="btn primary" id="quiz-start">Start the quiz</button>`;
      $('quiz-start').onclick = () => { S.quiz = makeQuiz(); save(); renderQuiz(); $('quiz-box').querySelector('button')?.focus(); };
      return;
    }
    if (Q.i >= Q.qs.length) {
      const msg = Q.score === 10 ? 'Perfect. You can read Hangul.' : Q.score >= 7 ? 'You can read Hangul. A little practice and it will be automatic.' : 'A good start. Run through the lessons again and retry.';
      box.innerHTML = `<p class="score"><b>${Q.score}/10</b></p><p>${msg}</p>
        <p class="actions"><a class="btn primary" href="#card">Make your card →</a> <button type="button" class="btn" id="quiz-again">Try again</button></p>`;
      $('quiz-again').onclick = () => { S.quiz = makeQuiz(); save(); renderQuiz(); };
      return;
    }
    const q = Q.qs[Q.i], done = Q.picked != null;
    box.innerHTML = `
      <div class="qbar" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${Q.i + (done ? 1 : 0)}"><i style="width:${((Q.i + (done ? 1 : 0)) / 10) * 100}%"></i></div>
      <p class="qmeta">Question ${Q.i + 1} of 10 · score ${Q.score}</p>
      <p class="qask" id="qask">${q.ask}</p>
      ${q.big ? `<p class="qbig" lang="ko">${esc(q.big)}</p>` : ''}
      <div class="choices" role="group" aria-labelledby="qask">${q.options.map((o) => {
        const cls = done ? (o === q.answer ? ' right' : o === Q.picked ? ' wrong' : '') : '';
        return `<button type="button" class="choice${cls}"${q.ko ? ' lang="ko"' : ''} data-o="${esc(o)}"${done ? ' disabled' : ''}>${esc(o)}</button>`;
      }).join('')}</div>
      <p class="feedback">${done ? `${Q.picked === q.answer ? 'Correct.' : 'Not this time.'} ${esc(q.why)}${q.key && Q.picked === q.answer ? ' · added to your collection' : ''}` : ''}</p>
      ${done ? `<button type="button" class="btn primary" id="quiz-next">${Q.i === 9 ? 'See result' : 'Next →'}</button>` : ''}`;
    box.querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => {
      Q.picked = b.dataset.o;
      if (Q.picked === q.answer) { Q.score++; if (q.key) unlock(q.key); }
      save(); renderQuiz(); $('quiz-next').focus();
    }));
    if (done) $('quiz-next').onclick = () => {
      Q.i++; Q.picked = null;
      if (Q.i >= Q.qs.length) { S.best = Math.max(S.best, Q.score); renderChip(); renderCardOptions(); }
      save(); renderQuiz(); (box.querySelector('.choice') || box.querySelector('.btn'))?.focus();
    };
  }

  // ---------------------------------------------------------------------------
  // Collection of readable landmarks
  // ---------------------------------------------------------------------------
  function renderCollection() {
    const grid = $('col-grid');
    grid.innerHTML = Object.keys(H.READ).map((k) => {
      const it = ITEMS[k], on = S.unlocked.includes(k);
      return `<li class="col${on ? ' on' : ''}">
        ${on ? `<canvas class="model" data-k="${k}" aria-hidden="true"></canvas>` : `<span class="lock" lang="ko" aria-hidden="true">${it.nameKo}</span>`}
        <span class="col-name"><span lang="ko">${it.nameKo}</span>${on ? ` <i>${esc(H.READ[k])}</i>` : ' <i>locked</i>'}</span>
        ${on ? `<a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.nameEn)} ↗</a>` : ''}
      </li>`;
    }).join('');
    for (let i = models.length - 1; i >= 0; i--) if (!models[i].cv.isConnected) { io.unobserve(models[i].cv); ro.unobserve(models[i].cv); models.splice(i, 1); }
    grid.querySelectorAll('canvas[data-k]').forEach((cv) => addModel(cv, cv.dataset.k, true));
  }

  // ---------------------------------------------------------------------------
  // Share card
  // ---------------------------------------------------------------------------
  const cardR3d = {};
  function renderCardOptions(prefer) {
    const sel = $('card-word'), keys = S.unlocked;
    const cur = prefer || sel.value || (keys.includes('gyeongbokgung') ? 'gyeongbokgung' : keys[keys.length - 1]);
    sel.innerHTML = keys.map((k) => `<option value="${k}"${k === cur ? ' selected' : ''}>${ITEMS[k].nameKo} · ${H.READ[k]}</option>`).join('');
    const has = keys.length > 0;
    document.querySelector('.card-wrap').hidden = !has;
    $('card-msg').textContent = has ? 'Pick a landmark you have read, then share the card or save it.' : 'Finish a lesson to make a card with the landmark you read.';
    if (has) drawCard();
  }
  // public domain from site-config.js; without it, wherever this page runs
  const PAGE_URL = (window.SITE_URL || location.origin + location.pathname.replace(/[^/]*$/, '').replace(/\/$/, '')) + '/hangul.html';
  // share.js adds utm_source=share&utm_medium=<native|copy> so shared challenges can be counted
  const challengeUrl = (k, channel = 'copy') => shareLink(`${PAGE_URL}?read=${k}`, channel);
  const track = (event, p) => (window.dataLayer = window.dataLayer || []).push({ event, ...p });
  function drawCard() {
    const k = $('card-word').value, it = ITEMS[k], cv = $('card-canvas'), g = cv.getContext('2d');
    const W = cv.width, Hh = cv.height;
    g.fillStyle = '#05060a'; g.fillRect(0, 0, W, Hh);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#e8b23a'; g.font = `700 40px ${MONO}`;
    g.fillText('I CAN READ', 72, 120);
    paintGrid(g, wordGrid(it.nameKo, 18), 30, 140, W - 60, 400);
    g.fillStyle = '#ece9e2'; g.font = `700 64px ${MONO}`; g.textAlign = 'center';
    g.fillText(H.READ[k], W / 2, 610, W - 120);
    g.fillStyle = '#9a9789'; g.font = `400 32px ${MONO}`;
    g.fillText(it.nameEn, W / 2, 660, W - 120);
    cardR3d[k] = cardR3d[k] || Heritage3D.create(k);
    g.drawImage(cardR3d[k].frame(1000, 520, 9, 0.7).canvas, 40, 690);
    g.fillStyle = '#e8b23a'; g.font = `700 30px ${MONO}`;
    g.fillText(S.best ? `Hangul quiz ${S.best}/10 · ${lessonsDone()}/4 lessons` : `${lessonsDone()}/4 Hangul lessons`, W / 2, 1230);
    g.fillStyle = '#67655c'; g.font = `400 26px ${MONO}`;
    g.fillText(`Can you? ${PAGE_URL.replace(/^https?:\/\//, '')}`, W / 2, 1285, W - 120);
  }
  function setupCard() {
    const st = $('card-status');
    $('card-word').addEventListener('change', drawCard);
    $('card-dl').onclick = () => {
      const a = document.createElement('a');
      a.download = `i-can-read-${$('card-word').value}.png`;
      a.href = $('card-canvas').toDataURL('image/png');
      a.click();
      st.textContent = 'Saved.';
      track('hangul_card_download', { key: $('card-word').value });
    };
    const copy = async () => {
      try { await navigator.clipboard.writeText(challengeUrl($('card-word').value)); st.textContent = 'Link copied.'; } catch { st.textContent = challengeUrl($('card-word').value); }
      track('hangul_link_copy', { key: $('card-word').value });
    };
    $('card-copy').onclick = copy;
    $('card-share').onclick = () => {
      const k = $('card-word').value, text = `I can read ${ITEMS[k].nameKo} (${H.READ[k]}). Can you? Learn Hangul with Korea's landmarks:`;
      $('card-canvas').toBlob(async (blob) => {
        const file = new File([blob], `i-can-read-${k}.png`, { type: 'image/png' });
        try {
          if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text, url: challengeUrl(k, 'native') });
          else if (navigator.share) await navigator.share({ text, url: challengeUrl(k, 'native') });
          else return await copy();
          track('hangul_card_share', { key: k });
        } catch (e) { if (e.name !== 'AbortError') copy(); }
      });
    };
  }

  // ---------------------------------------------------------------------------
  // Text to speech (only where a Korean voice exists)
  // ---------------------------------------------------------------------------
  function setupSpeech() {
    if (!('speechSynthesis' in window)) return;
    let voice = null;
    const find = () => {
      voice = speechSynthesis.getVoices().find((v) => /^ko/i.test(v.lang)) || null;
      document.querySelectorAll('.say').forEach((b) => { b.hidden = !voice; });
    };
    find();
    speechSynthesis.addEventListener('voiceschanged', find);
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-say]');
      if (!b || !voice) return;
      const u = new SpeechSynthesisUtterance(b.dataset.say);
      u.voice = voice; u.lang = voice.lang; u.rate = 0.8;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    });
  }

  // ---------------------------------------------------------------------------
  // ad slot + partner-ID placeholders stay hidden until sold; ?sponsor=1 shows them for sales demos (same rule as site.js; site.js is not loaded here because it would also draw the hero canvas)
  if (new URLSearchParams(location.search).get('sponsor') === '1') document.querySelectorAll('[data-ad-slot], [data-sponsor-only]').forEach((el) => { el.hidden = false; });
  const invite = new URLSearchParams(location.search).get('read');
  if (invite && Object.hasOwn(H.READ, invite)) {
    const el = $('invite');
    el.innerHTML = `Someone who shared this can read <b lang="ko">${ITEMS[invite].nameKo}</b>. Can you? Four short lessons and you will. <a href="#lesson-1">Start →</a>`;
    el.hidden = false;
  }
  renderChip();
  drawHero();
  addModel(document.querySelector('.hero-model'), 'gyeongbokgung');
  document.querySelectorAll('.read[data-key]').forEach(setupLesson);
  setupBuilder();
  renderQuiz();
  renderCollection();
  setupCard();
  renderCardOptions();
  setupSpeech();
  let rw = innerWidth;
  addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; drawHero(); renderBuilder(); });
  requestAnimationFrame(tick);
})();
