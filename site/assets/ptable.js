// Interactive periodic table: colour modes, element details, search, tricks and three games.
import { ELEMENTS } from './elements.js';
import { playElement, stopFx, fxEnabled } from './ptable-fx.js';
import { CATS, TRICK_SETS, fmtDensity, fmtNum, fmtTemp, shellsSvg, stateAt, urlOf, valence } from './ptable-lib.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-width: 901px)');
const byZ = (z) => ELEMENTS[z - 1];
const bySym = Object.fromEntries(ELEMENTS.map((e) => [e.s, e]));
const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const grid = $('.pt-grid');
if (grid) init();

function init() {
  const cells = new Map($$('.el[data-z]', grid).map((c) => [Number(c.dataset.z), c]));
  const explain = $('.pt-explain'); const legend = $('.pt-legend'); const feature = $('.pt-feature');
  let mode = 'cat'; let tempK = 298; let selected = null; let game = null;

  // ───────── colour modes ─────────
  const HEAT = {
    r: { key: 'r', unit: 'pm', fmt: (v) => `${v}`, text: '<b>Atom size grows towards francium</b> (bottom-left). Down a group, each row adds a shell. Across a row, more protons pull the same shells in tighter, so atoms shrink.', lo: 'small', hi: 'big' },
    en: { key: 'en', fmt: (v) => v.toFixed(2), text: '<b>Electronegativity</b> is how hard an atom pulls on shared electrons. It grows towards <b>fluorine</b> (top-right), the greediest atom. Most noble gases have no value.', lo: 'weak pull', hi: 'strong pull' },
    ie: { key: 'ie', fmt: (v) => fmtNum(v), text: '<b>Ionisation energy</b> (kJ/mol) is the energy needed to pull off the outer electron. <b>Low means easy!</b> Alkali metals, bottom-left, lose theirs most easily, which is why they react so fast.', lo: 'easy to remove', hi: 'hard to remove' },
    mp: { key: 'mp', fmt: (v) => `${fmtNum(Math.round(v - 273.15))}°`, text: '<b>Melting point</b> in °C. Carbon and tungsten are the toughest to melt; the noble gases and mercury are the easiest. This one is bumpy, because it depends on how the atoms bond, not just where they sit.', lo: 'melts easily', hi: 'very hard to melt' },
    d: { key: 'd', log: true, fmt: (v, e) => (e.ph === 'gas' ? `${fmtNum(v, 2)} g/L` : fmtNum(v, v < 10 ? 2 : 1)), text: '<b>Density</b> (log scale). Gases are the lightest by far. The densest elements, osmium and iridium, sit in the middle of row 6. Values are g/cm³, or g/L for gases.', lo: 'light', hi: 'heavy' },
  };
  const RAMP = [[234, 246, 248], [143, 208, 216], [47, 157, 179], [29, 95, 150], [23, 48, 110]];
  const ramp = (t) => {
    const x = Math.max(0, Math.min(1, t)) * (RAMP.length - 1); const i = Math.min(RAMP.length - 2, Math.floor(x)); const f = x - i;
    const c = RAMP[i].map((v, k) => Math.round(v + (RAMP[i + 1][k] - v) * f));
    return `rgb(${c.join(',')})`;
  };
  const STATE_COL = { solid: ['#e3ebf5', '#36506b'], liquid: ['#cfeef3', '#0b6f82'], gas: ['#fde9d4', '#9a5410'] };
  const BLOCK_COL = { s: ['#ffe3df', '#a83a2f'], p: ['#fbf2c8', '#846400'], d: ['#e2ebfb', '#2a5aa6'], f: ['#f4e6fb', '#7a3593'] };

  function setMode(m) {
    mode = m;
    $$('.pt-modes .chip').forEach((c) => { const on = c.dataset.mode === m; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
    grid.dataset.mode = m;
    grid.classList.toggle('is-heat', !!HEAT[m]); grid.classList.toggle('is-state', m === 'state'); grid.classList.toggle('is-block', m === 'block');
    for (const [z, cell] of cells) { cell.style.removeProperty('--h'); cell.style.removeProperty('--ht'); cell.classList.remove('no-data'); $('.v', cell).textContent = ''; }
    if (HEAT[m]) paintHeat(HEAT[m]);
    else if (m === 'state') paintState();
    else if (m === 'block') paintBlock();
    else paintCats();
    if (!game) clearHighlight();
  }

  function paintHeat(h) {
    const vals = ELEMENTS.filter((e) => e[h.key] != null).map((e) => (h.log ? Math.log10(e[h.key]) : e[h.key]));
    const lo = Math.min(...vals); const hi = Math.max(...vals);
    for (const e of ELEMENTS) {
      const cell = cells.get(e.z); const v = e[h.key];
      if (v == null) { cell.classList.add('no-data'); $('.v', cell).textContent = '–'; continue; }
      const t = ((h.log ? Math.log10(v) : v) - lo) / (hi - lo || 1);
      cell.style.setProperty('--h', ramp(t)); cell.style.setProperty('--ht', t > 0.5 ? '#fff' : '#12324a');
      $('.v', cell).textContent = h.fmt(v, e);
    }
    explain.innerHTML = `<p>${h.text}</p>`;
    legend.innerHTML = `<span>${h.lo}</span><span class="ramp"></span><span>${h.hi}</span><span style="margin-left:auto;color:var(--ink-3)">Striped = no reliable data</span>`;
  }

  function paintState() {
    const counts = { solid: 0, liquid: 0, gas: 0, unknown: 0 };
    for (const e of ELEMENTS) {
      const cell = cells.get(e.z); const s = stateAt(e, tempK);
      if (!s) { counts.unknown++; cell.style.setProperty('--h', '#f1f4f7'); cell.style.setProperty('--ht', '#9aabbb'); continue; }
      counts[s]++; cell.style.setProperty('--h', STATE_COL[s][0]); cell.style.setProperty('--ht', STATE_COL[s][1]);
    }
    const c = Math.round(tempK - 273.15);
    const presets = [[-196, 'Liquid nitrogen'], [-18, 'Freezer'], [25, 'Room'], [100, 'Boiling water'], [250, 'Oven'], [1000, 'Candle flame'], [1538, 'Iron melts'], [5500, 'Sun\'s surface']];
    explain.innerHTML = `<p>At <b>${fmtNum(c)} °C</b>: <b>${counts.solid}</b> solids, <b>${counts.liquid}</b> liquid${counts.liquid === 1 ? '' : 's'}, <b>${counts.gas}</b> gases${counts.unknown ? ` (${counts.unknown} unknown)` : ''}. Drag the slider to heat things up.</p>
      <div class="temp-row"><input type="range" min="0" max="6000" step="1" value="${Math.round(tempK)}" aria-label="Temperature in kelvin"><output>${fmtNum(c)} °C</output>
      <div class="temp-presets">${presets.map(([t, l]) => `<button type="button" data-t="${t}" class="${t === c ? 'is-on' : ''}">${l}</button>`).join('')}</div></div>`;
    legend.innerHTML = Object.entries(STATE_COL).map(([k, [bg]]) => `<span style="display:inline-flex;gap:6px;align-items:center"><i style="--h:${bg}"></i>${k[0].toUpperCase() + k.slice(1)}</span>`).join('') + '<span style="display:inline-flex;gap:6px;align-items:center"><i style="--h:#f1f4f7"></i>Unknown</span>';
    const slider = $('input[type=range]', explain);
    slider.addEventListener('input', () => { tempK = Number(slider.value); updateStateOnly(); });
    $$('.temp-presets button', explain).forEach((b) => b.addEventListener('click', () => { tempK = Number(b.dataset.t) + 273.15; paintState(); }));
  }
  function updateStateOnly() { // keep the slider focused while dragging
    const counts = { solid: 0, liquid: 0, gas: 0, unknown: 0 };
    for (const e of ELEMENTS) {
      const cell = cells.get(e.z); const s = stateAt(e, tempK);
      if (!s) { counts.unknown++; continue; }
      counts[s]++; cell.style.setProperty('--h', STATE_COL[s][0]); cell.style.setProperty('--ht', STATE_COL[s][1]);
    }
    const c = Math.round(tempK - 273.15);
    $('output', explain).textContent = `${fmtNum(c)} °C`;
    $('p', explain).innerHTML = `At <b>${fmtNum(c)} °C</b>: <b>${counts.solid}</b> solids, <b>${counts.liquid}</b> liquid${counts.liquid === 1 ? '' : 's'}, <b>${counts.gas}</b> gases${counts.unknown ? ` (${counts.unknown} unknown)` : ''}. Drag the slider to heat things up.`;
    $$('.temp-presets button', explain).forEach((b) => b.classList.toggle('is-on', Number(b.dataset.t) === c));
  }

  function paintBlock() {
    for (const e of ELEMENTS) { const cell = cells.get(e.z); const [bg, fg] = BLOCK_COL[e.b]; cell.style.setProperty('--h', bg); cell.style.setProperty('--ht', fg); }
    explain.innerHTML = '<p>The <b>s, p, d and f blocks</b> show which kind of orbital the last electron goes into. An s subshell holds 2 electrons, p holds 6, d holds 10 and f holds 14, which is exactly how many columns each block has.</p>';
    legend.innerHTML = Object.entries(BLOCK_COL).map(([k, [bg]]) => `<span style="display:inline-flex;gap:6px;align-items:center"><i style="--h:${bg}"></i>${k}-block</span>`).join('');
  }

  function paintCats() {
    explain.innerHTML = '<p>Colours show <b>families</b>. Elements in the same column (group) behave alike because they have the same number of outer electrons. Tap a family below to spotlight it.</p>';
    legend.innerHTML = Object.entries(CATS).map(([k, c]) => `<button type="button" class="c-${k}" data-cat="${k}"><i></i>${c.plural}</button>`).join('');
    $$('button', legend).forEach((b) => b.addEventListener('click', () => {
      const on = !b.classList.contains('is-on');
      $$('button', legend).forEach((x) => x.classList.remove('is-on'));
      if (on) { b.classList.add('is-on'); highlight(ELEMENTS.filter((e) => e.c === b.dataset.cat).map((e) => e.z)); explain.innerHTML = `<p><b>${CATS[b.dataset.cat].plural}.</b> ${CATS[b.dataset.cat].blurb}</p>`; } else { clearHighlight(); paintCats(); }
    }));
  }

  // ───────── highlight / search ─────────
  function highlight(zs) {
    const set = new Set(zs);
    grid.classList.toggle('is-dim', set.size > 0);
    for (const [z, cell] of cells) cell.classList.toggle('is-hit', set.has(z));
  }
  function clearHighlight() { grid.classList.remove('is-dim'); for (const cell of cells.values()) cell.classList.remove('is-hit'); }

  const find = $('.pt-find input');
  const matches = (q) => {
    q = q.trim().toLowerCase(); if (!q) return [];
    if (/^\d+$/.test(q)) return ELEMENTS.filter((e) => e.z === Number(q));
    const exact = ELEMENTS.filter((e) => e.s.toLowerCase() === q);
    const pre = ELEMENTS.filter((e) => !exact.includes(e) && (e.n.toLowerCase().startsWith(q) || (e.alt || '').toLowerCase().startsWith(q)));
    return [...exact, ...pre];
  };
  find.addEventListener('input', () => { if (game) return; const m = matches(find.value); if (find.value.trim()) highlight(m.map((e) => e.z)); else clearHighlight(); });
  find.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); const m = matches(find.value)[0]; if (m) { select(m); cells.get(m.z).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest', inline: 'center' }); } }
    if (e.key === 'Escape') { find.value = ''; clearHighlight(); }
  });

  // ───────── element details ─────────
  const sheet = document.createElement('div');
  sheet.className = 'pt-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'false'); sheet.setAttribute('aria-label', 'Element details');
  document.body.appendChild(sheet);
  const closeSheet = () => { sheet.classList.remove('open'); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  document.addEventListener('click', (e) => { if (sheet.classList.contains('open') && !sheet.contains(e.target) && !e.target.closest('.el')) closeSheet(); });

  function detailHtml(e) {
    const cat = CATS[e.c]; const val = valence(e);
    return `<div class="feat c-${e.c}">
      <div class="feat-tile"><b>${e.z}</b><strong>${e.s}</strong><em>${esc(e.n)}</em></div>
      <div><span class="feat-cat">${esc(cat.name)}${e.pred ? ' (predicted)' : ''}</span><h3>${esc(e.n)}</h3>
        <div class="feat-nums"><span>Mass <b>${e.m}</b></span><span>Group <b>${e.g ?? '–'}</b></span><span>Period <b>${e.p}</b></span><span>Outer e⁻ <b>${val.n}</b></span>${e.en ? `<span>EN <b>${e.en}</b></span>` : ''}${e.mp != null ? `<span>Melts <b>${fmtTemp(e.mp)}</b></span>` : ''}</div>
        <p class="feat-fact">${esc(e.fact)}</p>
        <div class="feat-actions"><a class="feat-go" href="${urlOf(e)}">Full ${esc(e.n)} page →</a></div>
      </div>
      ${shellsSvg(e, 140)}
    </div>`;
  }
  function select(e) {
    if (selected) cells.get(selected)?.classList.remove('is-sel');
    selected = e.z; cells.get(e.z).classList.add('is-sel');
    if (wide.matches) { feature.innerHTML = detailHtml(e); }
    else {
      sheet.innerHTML = `<div class="grab"></div><button type="button" class="close" aria-label="Close">×</button>${detailHtml(e)}`;
      const go = $('.feat-go', sheet); go.className = 'btn'; go.textContent = `Open the ${e.n} page`;
      $('.close', sheet).addEventListener('click', closeSheet);
      sheet.classList.add('open');
    }
  }

  // Themed effects: hover (with a short pause) on mouse, tap on touch; off during games or when switched off
  let fxOn = fxEnabled && store.get('pt-fx') !== 'off';
  const fxBtn = $('.pt-fx-toggle');
  const syncFx = () => { if (!fxBtn) return; fxBtn.hidden = !fxEnabled; fxBtn.setAttribute('aria-pressed', String(fxOn)); fxBtn.textContent = fxOn ? '✨ Effects on' : 'Effects off'; };
  fxBtn?.addEventListener('click', () => { fxOn = !fxOn; store.set('pt-fx', fxOn ? 'on' : 'off'); if (!fxOn) stopFx(); syncFx(); });
  syncFx();
  const playFor = (e, cell) => {
    if (!fxOn || game) return;
    const r = cell.getBoundingClientRect();
    playElement(e, { origin: { x: r.left + r.width / 2, y: r.top + r.height / 2 }, dizzyTarget: grid });
  };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let timer = 0; let lastZ = 0;
    grid.addEventListener('pointerover', (ev) => {
      const cell = ev.target.closest('.el[data-z]'); if (!cell) return;
      const z = Number(cell.dataset.z); if (z === lastZ) return;
      clearTimeout(timer); timer = setTimeout(() => { lastZ = z; playFor(byZ(z), cell); }, 320);
    });
    grid.addEventListener('pointerleave', () => { clearTimeout(timer); lastZ = 0; });
  }

  grid.addEventListener('click', (ev) => {
    const cell = ev.target.closest('.el[data-z]'); if (!cell) return;
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
    ev.preventDefault();
    const e = byZ(Number(cell.dataset.z));
    if (game && game.onCell) { game.onCell(e, cell); return; }
    select(e);
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) playFor(e, cell);
  });

  $$('.pt-modes .chip').forEach((c) => c.addEventListener('click', () => { if (game) stopFind(); setMode(c.dataset.mode); }));

  // ───────── tricks & mnemonics: "show me" ─────────
  const TRICK_TEXT = {
    swapped: 'Each highlighted pair is <b>out of mass order</b>: Ar (39.95) before K (39.10), Co (58.93) before Ni (58.69), Te (127.60) before I (126.90). Atomic number wins.',
    staircase: 'The <b>metalloids</b> sit on the staircase. Metals to the left, nonmetals to the right.',
    diatomic: '<b>H, N, O, F, Cl, Br, I</b>. See the big 7 made by N, O, F, Cl, Br and I?',
    liquids: 'Only <b>bromine</b> and <b>mercury</b> are liquid at room temperature.',
    latin: 'The <b>11 symbols</b> that come from Latin or old names.',
  };
  const tableTop = () => $('.pt-card').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  $$('[data-trick]').forEach((b) => b.addEventListener('click', () => {
    if (game) stopFind();
    const t = b.dataset.trick;
    if (HEAT[t]) { setMode(t); tableTop(); return; }
    setMode('cat');
    highlight(TRICK_SETS[t].map((s) => bySym[s].z));
    explain.innerHTML = `<p>${TRICK_TEXT[t]} <button type="button" class="btn-ghost x">Clear</button></p>`;
    $('.x', explain).addEventListener('click', () => setMode('cat'));
    tableTop();
  }));
  $$('[data-show]').forEach((b) => b.addEventListener('click', () => {
    if (game) stopFind();
    setMode('cat');
    highlight(b.dataset.show.split(' ').map((s) => bySym[s].z));
    const mn = b.closest('.mn');
    explain.innerHTML = `<p><b>${esc($('.mn-line', mn).textContent)}</b> <button type="button" class="btn-ghost x">Clear</button></p>`;
    $('.x', explain).addEventListener('click', () => setMode('cat'));
    tableTop();
  }));

  // ───────── games ─────────
  const body = $('.game-body');
  const POOLS = { 20: 'First 20', 54: 'First 54', 118: 'All 118' };
  let findOpts = { pool: '20', diff: 'symbols' };

  function showTab(name) {
    $$('.game-tabs .chip').forEach((c) => { const on = c.dataset.game === name; c.classList.toggle('is-on', on); c.setAttribute('aria-selected', String(on)); });
    if (game) stopFind();
    ({ find: findSetup, symbol: () => quiz(symbolRound, 'symbol'), duel: () => quiz(duelRound, 'duel') })[name]();
  }
  $$('.game-tabs .chip').forEach((c) => c.addEventListener('click', () => showTab(c.dataset.game)));

  // Find it! (plays on the big table)
  function findSetup() {
    const best = store.get(`pt-find-${findOpts.pool}-${findOpts.diff}`);
    body.innerHTML = `<div class="g-setup">
      <p>We name an element; you tap it on the table above. 60 seconds, as many as you can. Great for learning <b>where</b> things live.</p>
      <div class="g-opts"><span>Elements</span>${Object.entries(POOLS).map(([k, l]) => `<button type="button" class="g-opt${findOpts.pool === k ? ' is-on' : ''}" data-pool="${k}">${l}</button>`).join('')}</div>
      <div class="g-opts"><span>Table shows</span>${[['names', 'Names (easy)'], ['symbols', 'Symbols only'], ['blank', 'Blank (expert)']].map(([k, l]) => `<button type="button" class="g-opt${findOpts.diff === k ? ' is-on' : ''}" data-diff="${k}">${l}</button>`).join('')}</div>
      <button type="button" class="btn g-start">Start</button>
      ${best ? `<p class="g-best">Your best here: ${best}</p>` : ''}
    </div>`;
    $$('[data-pool]', body).forEach((b) => b.addEventListener('click', () => { findOpts.pool = b.dataset.pool; findSetup(); }));
    $$('[data-diff]', body).forEach((b) => b.addEventListener('click', () => { findOpts.diff = b.dataset.diff; findSetup(); }));
    $('.g-start', body).addEventListener('click', startFind);
  }

  function startFind() {
    setMode('cat'); clearHighlight(); closeSheet();
    const pool = ELEMENTS.slice(0, Number(findOpts.pool));
    let queue = shuffle(pool); let score = 0; let misses = 0; let wrongNow = 0; let target; let left = 60;
    grid.classList.add('is-game'); legend.hidden = true; stopFx(); if (findOpts.diff !== 'names') grid.classList.add(findOpts.diff === 'blank' ? 'g-blank' : 'g-symbols');
    body.innerHTML = '<div class="g-setup"><p>Game on! Tap elements on the table above.</p><button type="button" class="btn-ghost g-stop">Stop</button></div>';
    $('.g-stop', body).addEventListener('click', () => endFind(true));
    const next = () => { if (!queue.length) queue = shuffle(pool); target = queue.pop(); wrongNow = 0; bar(); };
    const bar = () => {
      explain.innerHTML = `<div class="game-bar"><span class="target"><small>Find</small>${esc(target.n)}</span><span class="stat">⏱ ${left}s</span><span class="stat">✓ ${score}</span><button type="button" class="btn-ghost">Stop</button></div>`;
      $('button', explain).addEventListener('click', () => endFind(true));
    };
    const flash = (cell, cls, ms) => { cell.classList.add(cls); setTimeout(() => cell.classList.remove(cls), ms); };
    game = {
      onCell(e, cell) {
        if (e.z === target.z) { score++; flash(cell, 'flash-right', 700); next(); return; }
        flash(cell, 'flash-wrong', 450); wrongNow++; misses++;
        if (wrongNow >= 2) { const t = cells.get(target.z); flash(t, 'pulse-target', 1900); next(); }
      },
      timer: setInterval(() => { left--; if (left <= 0) endFind(false); else { const s = $('.game-bar .stat', explain); if (s) s.textContent = `⏱ ${left}s`; } }, 1000),
      stop() { clearInterval(this.timer); },
      result: () => ({ score, misses }),
    };
    next();
    tableTop();
  }
  function stopFind() { if (!game) return; game.stop(); game = null; legend.hidden = false; grid.classList.remove('is-game', 'g-symbols', 'g-blank'); setMode(mode); }
  function endFind(aborted) {
    if (!game) return;
    const { score, misses } = game.result(); stopFind();
    const key = `pt-find-${findOpts.pool}-${findOpts.diff}`; const best = Number(store.get(key) || 0);
    if (!aborted && score > best) store.set(key, String(score));
    body.innerHTML = `<div class="g-end"><div class="big">${score}</div><p>${aborted ? 'Stopped early.' : `found in 60 seconds${misses ? `, with ${misses} wrong tap${misses > 1 ? 's' : ''}` : ', with no wrong taps!'}`}${!aborted && score > best ? ' <b>New best!</b>' : best ? ` Best: ${Math.max(best, score)}.` : ''}</p><button type="button" class="btn g-again">Play again</button> <button type="button" class="btn-ghost g-change">Change settings</button>${!aborted && score ? `<p>${waBtn(`I found ${score} element${score === 1 ? '' : 's'} in 60 seconds on the NumNestHub periodic table game.`)}</p>` : ''}</div>`;
    $('.g-again', body).addEventListener('click', startFind);
    $('.g-change', body).addEventListener('click', findSetup);
    $('.pt-games').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
  }

  const GAME_NAME = { symbol: 'Symbol sprint', duel: 'Trend duel' };
  // "Challenge a friend" on WhatsApp after a game: the link opens the games section
  const waBtn = (text) => `<a class="btn-ghost btn-wa g-wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${text} Can you beat me? ${location.origin}${location.pathname}#games`)}">Challenge a friend on WhatsApp</a>`;
  // Quiz engine shared by Symbol sprint and Trend duel (10 rounds each)
  function quiz(makeRound, key) {
    let i = 0; let score = 0; const N = 10; const used = new Set();
    const round = () => {
      if (i >= N) return finish();
      const r = makeRound(used);
      body.innerHTML = `<div class="g-progress"><span style="width:${(i / N) * 100}%"></span></div>
        <p class="g-q"><small>Question ${i + 1} of ${N}</small>${r.q}</p>
        <div class="g-choices">${r.choices.map((c, k) => `<button type="button" class="g-choice" data-k="${k}">${c.label}</button>`).join('')}</div>
        <div class="g-after"></div>`;
      $$('.g-choice', body).forEach((b) => b.addEventListener('click', () => {
        const k = Number(b.dataset.k); const right = r.choices[k].right;
        if (right) score++;
        $$('.g-choice', body).forEach((x) => { x.disabled = true; if (r.choices[Number(x.dataset.k)].right) x.classList.add('is-right'); });
        if (!right) b.classList.add('is-wrong');
        $('.g-after', body).innerHTML = `<p class="g-why">${right ? '<b>Correct!</b> ' : '<b>Not quite.</b> '}${r.why}</p><div class="g-foot"><span class="g-score">Score ${score} / ${i + 1}</span><button type="button" class="btn g-next">${i + 1 < N ? 'Next' : 'See result'}</button></div>`;
        const nx = $('.g-next', body); nx.addEventListener('click', () => { i++; round(); }); nx.focus({ preventScroll: true });
      }));
    };
    const finish = () => {
      const k = `pt-${key}`; const best = Number(store.get(k) || 0); if (score > best) store.set(k, String(score));
      const msg = score === N ? 'Perfect score!' : score >= 7 ? 'Great work.' : score >= 4 ? 'Getting there: play again and it will stick.' : 'Every round teaches you something. Try again!';
      body.innerHTML = `<div class="g-end"><div class="big">${score} / ${N}</div><p>${msg}${score > best ? ' <b>New best!</b>' : best ? ` Best: ${best} / ${N}.` : ''}</p><button type="button" class="btn g-again">Play again</button><p>${waBtn(`I scored ${score}/${N} in ${GAME_NAME[key] || 'the periodic table quiz'} on NumNestHub.`)}</p></div>`;
      $('.g-again', body).addEventListener('click', () => quiz(makeRound, key));
    };
    round();
  }

  // Symbol sprint: pick the right symbol; weighted toward the tricky Latin ones
  const SYMBOL_POOL = [...ELEMENTS.slice(0, 56), ...ELEMENTS.filter((e) => e.lat && e.z > 56), ...ELEMENTS.filter((e) => e.lat)];
  function symbolRound(used) {
    let e; do { e = SYMBOL_POOL[rand(SYMBOL_POOL.length)]; } while (used.has(e.z) && used.size < 40);
    used.add(e.z);
    const n = e.n; const fakes = new Set();
    const cap = (s) => s[0].toUpperCase() + s.slice(1).toLowerCase();
    [n.slice(0, 2), n[0] + n[2], n[0] + n[n.length - 1], n.slice(0, 1) + 'm', n[0] + 'r'].map(cap).forEach((f) => { if (f !== e.s && /^[A-Z][a-z]?$/.test(f)) fakes.add(f); });
    ELEMENTS.filter((x) => x.s[0] === e.s[0] && x !== e).forEach((x) => fakes.add(x.s));
    if (e.lat) fakes.add(cap(n.slice(0, 2)));
    const pick = shuffle([...fakes].filter((f) => f !== e.s)).slice(0, 3);
    while (pick.length < 3) { const x = ELEMENTS[rand(118)].s; if (x !== e.s && !pick.includes(x)) pick.push(x); }
    const choices = shuffle([{ label: e.s, right: true }, ...pick.map((p) => ({ label: p, right: false }))]);
    const why = e.lat ? `${esc(n)} is <b>${e.s}</b>, from its Latin name <i>${e.lat}</i>. One of the 11 "odd" symbols worth learning by heart.` : `${esc(n)} is <b>${e.s}</b>. Element ${e.z}, ${esc(CATS[e.c].name.toLowerCase())}.`;
    return { q: `What is the symbol for <b>${esc(n)}</b>?`, choices, why };
  }

  // Trend duel: two elements in the same row or column, one property
  const MAIN = ELEMENTS.filter((e) => e.z <= 86 && e.g && (e.g <= 2 || e.g >= 13) && e.z !== 1);
  const PROPS = [
    { k: 'r', q: 'Which atom is <b>bigger</b>?', pickHigh: true },
    { k: 'en', q: 'Which pulls electrons <b>harder</b> (higher electronegativity)?', pickHigh: true },
    { k: 'ie', q: 'Which loses its outer electron <b>more easily</b> (lower ionisation energy)?', pickHigh: false },
  ];
  function duelRound() {
    for (let tries = 0; tries < 400; tries++) {
      const p = PROPS[rand(PROPS.length)]; const a = MAIN[rand(MAIN.length)];
      const sameRow = Math.random() < 0.5;
      const cands = MAIN.filter((b) => b !== a && (sameRow ? b.p === a.p : b.g === a.g) && b[p.k] != null && a[p.k] != null && (p.k !== 'en' || (a.g !== 18 && b.g !== 18)));
      if (!cands.length) continue;
      const b = cands[rand(cands.length)];
      // which one the simple rule predicts is "higher"
      const ruleHigh = p.k === 'r' ? (sameRow ? (a.g < b.g ? a : b) : (a.p > b.p ? a : b)) : (sameRow ? (a.g > b.g ? a : b) : (a.p < b.p ? a : b));
      const dataHigh = a[p.k] > b[p.k] ? a : b;
      if (ruleHigh !== dataHigh || a[p.k] === b[p.k]) continue; // keep to clean examples of the rule
      const answer = p.pickHigh ? dataHigh : (dataHigh === a ? b : a);
      const other = answer === a ? b : a;
      const unit = p.k === 'r' ? ' pm' : p.k === 'ie' ? ' kJ/mol' : '';
      const reason = sameRow
        ? 'They are in the same row, so they have the same number of shells. The one further right has more protons pulling those shells in: it is smaller, pulls harder and holds its electrons tighter.'
        : 'They are in the same group. The lower one has extra shells, so its outer electrons sit further from the nucleus: it is bigger, pulls less hard and loses electrons more easily.';
      const choices = shuffle([a, b]).map((e) => ({ label: `${e.s}<small>${esc(e.n)}</small>`, right: e === answer }));
      return { q: p.q, choices, why: `<b>${esc(answer.n)}</b> (${answer[p.k]}${unit}) vs ${esc(other.n)} (${other[p.k]}${unit}). ${reason} Remember: size points to francium, the rest points to fluorine.` };
    }
    return symbolRound(new Set());
  }

  // ───────── go ─────────
  setMode('cat');
  showTab('find');
  wide.addEventListener('change', () => { closeSheet(); if (selected && wide.matches) feature.innerHTML = detailHtml(byZ(selected)); });
  const deep = new URLSearchParams(location.search).get('mode'); if (deep && (HEAT[deep] || deep === 'state' || deep === 'block')) setMode(deep);
}
