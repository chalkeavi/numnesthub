import { CALCS, CATEGORIES, ICONS, bySlug, urlFor } from './calcs.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
const icon = (n) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ───────────── currency & number formatting ─────────────
const CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'AED', 'CAD', 'AUD', 'SGD', 'JPY'];
function guessCurrency() {
  const saved = store.get('nn-cur'); if (saved && CURRENCIES.includes(saved)) return saved;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; const lang = navigator.language || '';
  if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta' || /-IN$/i.test(lang)) return 'INR';
  if (/-GB$/i.test(lang) || tz === 'Europe/London') return 'GBP';
  if (tz === 'Asia/Dubai') return 'AED';
  if (/-CA$/i.test(lang)) return 'CAD';
  if (/-AU$/i.test(lang)) return 'AUD';
  if (tz.startsWith('Europe/')) return 'EUR';
  return 'USD';
}
let currency = guessCurrency();
const fmtFor = (cur) => {
  const locale = () => (cur() === 'INR' ? 'en-IN' : 'en-US');
  return {
    money(n) {
      const currency = cur();
      if (!isFinite(n)) return '—';
      const big = Math.abs(n) >= 1000;
      return new Intl.NumberFormat(locale(), { style: 'currency', currency, maximumFractionDigits: big || currency === 'JPY' ? 0 : 2, minimumFractionDigits: big || currency === 'JPY' ? 0 : 2 }).format(n);
    },
    num(n, d = 2) { return isFinite(n) ? new Intl.NumberFormat(locale(), { maximumFractionDigits: d }).format(n) : '—'; },
    int(n) { return isFinite(n) ? new Intl.NumberFormat(locale(), { maximumFractionDigits: 0 }).format(Math.round(n)) : '—'; },
    pct(n, d = 2) { return isFinite(n) ? `${new Intl.NumberFormat(locale(), { maximumFractionDigits: d }).format(n)}%` : '—'; },
    symbol() { return new Intl.NumberFormat(locale(), { style: 'currency', currency: cur() }).formatToParts(0).find((p) => p.type === 'currency')?.value || '$'; },
  };
};
const fmt = fmtFor(() => currency);

// ───────────── calculator widget ─────────────
const isoDay = (offset = 0) => new Date(Date.now() + offset * 86400000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function initCalc(root) {
  const c = bySlug[root.dataset.calc]; if (!c) return;
  const form = $('.calc-form', root); const out = $('.results', root);
  // US-only calculators (tax, IRA, 1031) always show dollars, whatever currency the visitor picked elsewhere
  const F = c.fixedCurrency ? fmtFor(() => c.fixedCurrency) : fmt;
  const rowsField = c.fields.find((x) => x.type === 'rows' && x.columns);
  const defaults = {};
  for (const f of c.fields) {
    let d = f.value;
    if (f.type === 'date' && !d) d = isoDay(f.defaultDaysAgo ? -f.defaultDaysAgo : f.defaultDaysAhead || 0);
    defaults[f.id] = d;
  }
  const prev = { bar: null, gauge: null, main: null };
  let last = null;

  // GPA-style repeating rows
  const gradeOpts = c.grades ? Object.keys(c.grades) : [];
  // Generic repeating rows (e.g. debt list): columns come from the field definition
  function addColRow(row, animate = false) {
    const wrap = $('[data-rows]', root); if (!wrap) return;
    const el = document.createElement('div'); el.className = 'row' + (animate ? ' enter' : '');
    el.innerHTML = rowsField.columns.map((col) => (col.type === 'text' ? `<input type="text" aria-label="${esc(col.label)}" placeholder="${esc(col.placeholder || col.label)}">` : `<input type="number" inputmode="decimal" aria-label="${esc(col.label)}" min="0" step="${col.step || 'any'}">`)).join('') + '<button type="button" class="rm" aria-label="Remove row">×</button>';
    // Values from a share link are untrusted: set them as properties, never as HTML
    $$('input', el).forEach((inp, i) => { const val = Array.isArray(row) ? row[i] : undefined; inp.value = rowsField.columns[i].type === 'text' ? String(val ?? '').slice(0, 40) : String(Number(val) || 0); });
    wrap.append(el);
  }
  function addRow(row = ['', 3, 'A'], animate = false) {
    if (rowsField) return addColRow(row, animate);
    const wrap = $('[data-rows]', root); if (!wrap) return;
    const el = document.createElement('div'); el.className = 'row' + (animate ? ' enter' : '');
    el.innerHTML = `<input type="text" aria-label="Course name" placeholder="Course"><input type="number" inputmode="decimal" aria-label="Credits" min="0" step="0.5"><select aria-label="Grade">${gradeOpts.map((g) => `<option>${esc(g)}</option>`).join('')}</select><button type="button" class="rm" aria-label="Remove course">×</button>`;
    // Values from a share link are untrusted: set them as properties, never as HTML
    const [name, credits, grade] = $$('input,select', el);
    name.value = String(row[0] ?? '').slice(0, 80);
    credits.value = String(Math.max(0, Number(row[1]) || 0));
    if (gradeOpts.includes(row[2])) grade.value = row[2];
    wrap.append(el);
  }
  function setRows(rows) { const w = $('[data-rows]', root); if (!w) return; w.innerHTML = ''; (Array.isArray(rows) ? rows : []).slice(0, 30).forEach((r) => addRow(Array.isArray(r) ? r : [])); }

  function setValue(f, val) {
    if (f.type === 'rows') return setRows(val);
    const input = $(`[name="${f.id}"]`, form); if (!input) return;
    input.value = val;
    const range = $(`.range[data-for="${f.id}"]`, form); if (range) { range.value = val; paintRange(range); }
  }
  function paintRange(r) { const p = ((r.value - r.min) / (r.max - r.min)) * 100; r.style.setProperty('--p', `${Math.max(0, Math.min(100, p))}%`); }

  function read() {
    const v = {};
    for (const f of c.fields) {
      if (f.type === 'rows' && f.columns) { v[f.id] = $$('.row', root).map((r) => $$('input', r).map((inp, i) => (f.columns[i].type === 'text' ? inp.value : parseFloat(inp.value) || 0))); continue; }
      if (f.type === 'rows') { v[f.id] = $$('.row', root).map((r) => { const [n, cr, g] = $$('input,select', r); return [n.value, parseFloat(cr.value) || 0, g.value]; }); continue; }
      const el = $(`[name="${f.id}"]`, form); const raw = el ? el.value : f.value;
      if (f.type === 'number') v[f.id] = parseFloat(raw) || 0;
      else if (f.type === 'select') v[f.id] = raw !== '' && !isNaN(raw) ? Number(raw) : raw;
      else v[f.id] = raw;
    }
    return v;
  }

  function update() {
    const v = read();
    for (const f of c.fields) if (f.when) { const box = $(`[data-field="${f.id}"]`, form); if (box) box.hidden = !f.when(v); }
    for (const b of $$('.preset', form)) { const inp = $(`[name="${b.dataset.for}"]`, form); b.classList.toggle('is-on', inp && Number(inp.value) === Number(b.dataset.preset)); }
    let r; try { r = c.compute(v, F); } catch (e) { console.error(e); r = { main: { label: 'Check your inputs', value: '—' } }; }
    last = r; render(r);
  }

  function render(r) {
    const open = root.dataset.tblOpen ? root.dataset.tblOpen === '1' : !!r.table?.open;
    let h = r.errors?.length ? `<div class="r-errors" role="alert"><strong>Please fix:</strong><ul>${r.errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>` : '';
    h += `<div class="r-main${r.main.tone ? ` tone-${r.main.tone}` : ''}"><div class="r-label">${esc(r.main.label)}</div><div class="r-value">${esc(r.main.value)}</div>${r.main.sub ? `<div class="r-sub">${esc(r.main.sub)}</div>` : ''}</div>`;
    if (r.gauge) {
      const g = r.gauge; let lo = g.min;
      const segs = g.bands.map(([to, label, color]) => { const w = ((Math.min(to, g.max) - lo) / (g.max - g.min)) * 100; lo = to; return { w, label, color }; });
      h += `<div class="gauge" aria-hidden="true"><div class="gauge-track">${segs.map((s) => `<span style="width:${s.w}%;background:${s.color}"></span>`).join('')}</div><div class="gauge-pin" style="left:${prev.gauge ?? 0}%"></div><div class="gauge-labels">${segs.map((s) => `<span style="width:${s.w}%">${s.label}</span>`).join('')}</div></div>`;
    }
    if (r.items?.length) h += `<div class="r-items">${r.items.map((i) => `<div class="r-item"><div class="r-label">${esc(i.label)}</div><div class="r-value">${esc(i.value)}</div></div>`).join('')}</div>`;
    if (r.bar) {
      const tot = r.bar.reduce((s, b) => s + Math.max(0, b.value), 0) || 1; const pcts = r.bar.map((b) => (Math.max(0, b.value) / tot) * 100);
      const colors = ['#0e9aa7', '#4f7cf0'];
      h += `<div><div class="bar" role="img" aria-label="${esc(r.bar.map((b, i) => `${b.label} ${pcts[i].toFixed(0)}%`).join(', '))}">${pcts.map((p, i) => `<span style="width:${prev.bar?.[i] ?? 0}%"></span>`).join('')}</div><div class="bar-legend">${r.bar.map((b, i) => `<span><i style="background:${colors[i]}"></i>${esc(b.label)} <b>${pcts[i].toFixed(1)}%</b></span>`).join('')}</div></div>`;
      r._bar = pcts;
    }
    if (r.table) {
      h += `<button type="button" class="btn-ghost tbl-toggle" aria-expanded="${open}">${esc(r.table.title)}</button><div class="tbl-wrap"${open ? '' : ' hidden'}><table><thead><tr>${r.table.head.map((x) => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${r.table.rows.map((row) => `<tr>${row.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    // US government-rule calculators: name the official source and when it was last checked, right under the result
    if (c.basedOn) h += `<aside class="based-on" aria-label="Source of these figures"><strong>Based on:</strong> ${esc(c.basedOn.text)} <span>Figures last checked ${esc(c.basedOn.checked)}. Please confirm with <a href="https://www.irs.gov/" rel="noopener" target="_blank">IRS.gov</a> or a tax professional before you act.</span></aside>`;
    out.innerHTML = h;
    const main = $('.r-main', out); if (prev.main !== null && prev.main !== r.main.value && !reduce) { main.classList.add('pop'); }
    prev.main = r.main.value;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (r._bar) { $$('.bar span', out).forEach((s, i) => { s.style.width = `${r._bar[i]}%`; }); prev.bar = r._bar; }
      if (r.gauge) { const g = r.gauge; const p = Math.max(0, Math.min(100, ((g.value - g.min) / (g.max - g.min)) * 100)); const pin = $('.gauge-pin', out); if (pin) pin.style.left = `${p}%`; prev.gauge = p; }
    }));
  }

  // load from share link (?k=v) or defaults
  const qs = new URLSearchParams(location.search);
  for (const f of c.fields) {
    let val = defaults[f.id];
    if (qs.has(f.id)) { try { val = f.type === 'rows' ? JSON.parse(qs.get(f.id)) : qs.get(f.id); } catch { /* ignore bad link */ } }
    setValue(f, val);
  }
  $$('.range', form).forEach(paintRange);

  // currency select
  const cs = $('[data-currency]', root);
  if (cs) { cs.innerHTML = CURRENCIES.map((k) => `<option${k === currency ? ' selected' : ''}>${k}</option>`).join(''); }
  const paintCur = () => $$('[data-cur]', root).forEach((s) => { s.textContent = F.symbol(); });
  paintCur();

  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.classList.contains('range')) { const inp = $(`[name="${t.dataset.for}"]`, form); inp.value = t.value; paintRange(t); }
    else if (t.name) { const range = $(`.range[data-for="${t.name}"]`, form); if (range && t.value !== '') { range.value = t.value; paintRange(range); } }
    update();
  });
  form.addEventListener('change', update);
  form.addEventListener('click', (e) => {
    const p = e.target.closest('.preset');
    if (p) { const f = c.fields.find((x) => x.id === p.dataset.for); setValue(f, p.dataset.preset); update(); return; }
    if (e.target.closest('[data-add-row]')) { addRow(rowsField ? rowsField.columns.map((col) => col.def) : ['', 3, 'A'], true); update(); $$('.row input[type=text]', root).pop()?.focus(); return; }
    const rm = e.target.closest('.rm'); if (rm) { rm.closest('.row').remove(); update(); }
  });
  out.addEventListener('click', (e) => {
    const b = e.target.closest('.tbl-toggle'); if (!b) return;
    const w = b.nextElementSibling; const open = w.hidden; w.hidden = !open; b.setAttribute('aria-expanded', open); root.dataset.tblOpen = open ? '1' : '0';
  });
  $('[data-reset]', root)?.addEventListener('click', () => {
    for (const f of c.fields) setValue(f, defaults[f.id]);
    if (location.search) history.replaceState(history.state, '', location.pathname);
    update();
    const head = $('.head-icon'); if (head) replayIcon(head);
  });
  const shareUrl = () => {
    const v = read(); const p = new URLSearchParams();
    for (const f of c.fields) p.set(f.id, f.type === 'rows' ? JSON.stringify(v[f.id]) : v[f.id]);
    const url = `${location.origin}${location.pathname}?${p}`;
    history.replaceState(history.state, '', url);
    return url;
  };
  // WhatsApp: send the headline result plus a link that reopens these exact inputs
  $('[data-wa]', root)?.addEventListener('click', () => {
    const url = shareUrl(); const m = last?.main;
    const text = m && m.value !== '—' ? `${m.label}: ${m.value} (${c.name})\nTry your own numbers: ${url}` : `${c.name}: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });
  $('[data-share]', root)?.addEventListener('click', async (e) => {
    const url = shareUrl();
    const btn = e.currentTarget; const old = btn.textContent;
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); btn.textContent = 'Link copied ✓'; } } catch { btn.textContent = 'Copy failed'; }
    setTimeout(() => { btn.textContent = old; }, 1800);
  });
  cs?.addEventListener('change', () => { currency = cs.value; store.set('nn-cur', currency); paintCur(); update(); });

  update();
}

function replayIcon(el) {
  if (reduce) return; const a = `a-${el.dataset.anim}`;
  el.classList.remove('enter', a); void el.offsetWidth; el.classList.add(a);
  el.addEventListener('animationend', () => { el.classList.remove(a); void el.offsetWidth; el.classList.add('enter'); }, { once: true });
}

// ───────────── hub: category cards, tiles, launch animation ─────────────
function initHub(app) {
  const grid = $('[data-grid]', app); if (!grid) return;
  const cards = $$('.cat-card', app);
  if (cards.length) {
    let saved = null; try { saved = sessionStorage.getItem('nn-cat'); } catch {}
    const start = saved && cards.some((c) => c.dataset.pick === saved) ? saved : (cards.find((c) => c.classList.contains('is-on')) || cards[0]).dataset.pick;
    pickCat(start, false);
    cards.forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); pickCat(card.dataset.pick, true);
      });
      card.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault(); const i = cards.indexOf(card); const next = cards[(i + (e.key === 'ArrowRight' ? 1 : cards.length - 1)) % cards.length];
        next.focus(); pickCat(next.dataset.pick, true);
      });
    });
  }
  const q = new URLSearchParams(location.search).get('q');
  if (q) { const inp = $('.search input'); inp.value = q; filterTiles(q); }
}

function pickCat(k, animate) {
  const grid = $('#app [data-grid]'); if (!grid) return;
  try { sessionStorage.setItem('nn-cat', k); } catch {}
  $$('#app .cat-card').forEach((c) => { const on = c.dataset.pick === k; c.classList.toggle('is-on', on); c.setAttribute('aria-selected', String(on)); c.tabIndex = on ? 0 : -1; });
  const inp = $('.search input'); if (inp && inp.value) { inp.value = ''; closeSearch(); }
  grid.classList.remove('is-searching');
  const empty = $('#app .grid-empty'); if (empty) empty.hidden = true;
  $$('.tile', grid).forEach((t) => t.classList.remove('is-hidden'));
  $$('.cat-group', grid).forEach((g) => { g.hidden = g.dataset.cat !== k; });
  if (animate) { let i = 0; $$('.cat-group:not([hidden]) .tile', grid).forEach((t) => { t.style.setProperty('--i', i++); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; }); }
}

function filterTiles(q) {
  const grid = $('#app [data-grid]'); if (!grid) return false;
  const tabbed = grid.classList.contains('is-tabbed');
  if (tabbed && !q.trim()) { const on = $('#app .cat-card.is-on'); if (on) pickCat(on.dataset.pick, false); return true; }
  const hits = new Set(search(q).map((c) => c.slug)); let shown = 0;
  const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  $$('.tile', grid).forEach((t) => {
    const kw = t.dataset.kw; const ok = !q.trim() || hits.has(t.dataset.slug) || (kw && words.every((w) => kw.includes(w)));
    t.classList.toggle('is-hidden', !ok); if (ok) shown++;
  });
  grid.classList.toggle('is-searching', tabbed && !!q.trim());
  $$('.cat-group', grid).forEach((g) => { g.hidden = !$('.tile:not(.is-hidden)', g); });
  const empty = $('#app .grid-empty'); if (empty) empty.hidden = shown > 0;
  return true;
}

async function launch(tile) {
  const url = tile.getAttribute('href'); const grid = tile.closest('[data-grid]');
  const pageP = fetchPage(url);
  if (reduce) return swap(url, await pageP.catch(() => null), true);
  grid.classList.add('is-launching');
  const r0 = tile.getBoundingClientRect(); const cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
  for (const t of $$('.cat-group:not([hidden]) .tile:not(.is-hidden)', grid)) {
    if (t === tile) continue;
    const r = t.getBoundingClientRect(); const dx = r.left + r.width / 2 - cx; const dy = r.top + r.height / 2 - cy;
    const dir = Math.abs(dx) < r.width / 2 ? (dy < 0 ? 'fly-u' : 'fly-d') : dx < 0 ? 'fly-l' : 'fly-r';
    t.style.setProperty('--d', `${Math.min(260, Math.hypot(dx, dy) / 4)}ms`);
    t.classList.add('fly', dir);
  }
  tile.classList.add('is-launch');
  const ic = $('.tile-icon', tile); ic.classList.add(`a-${tile.dataset.anim}`);
  await sleep(560); tile.classList.add('fade-out');
  await sleep(300);
  swap(url, await pageP.catch(() => null), true);
}

// ───────────── in-place page swap (real URLs, crawlable) ─────────────
const cache = new Map();
function fetchPage(url) {
  const key = url.split('#')[0];
  if (!cache.has(key)) cache.set(key, fetch(key, { headers: { Accept: 'text/html' } }).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).then((t) => new DOMParser().parseFromString(t, 'text/html')).catch((e) => { cache.delete(key); throw e; }));
  return cache.get(key);
}

async function swap(url, doc, push, { fromBack = false } = {}) {
  const next = doc && $('#app', doc);
  if (!next) { location.href = url; return; }
  const app = $('#app');
  if (fromBack && !reduce) { app.classList.add('leaving'); await sleep(180); }
  app.innerHTML = next.innerHTML; app.dataset.page = next.dataset.page; document.body.dataset.page = next.dataset.page;
  app.classList.remove('leaving');
  document.title = doc.title;
  const md = $('meta[name="description"]'); const nmd = $('meta[name="description"]', doc); if (md && nmd) md.content = nmd.content;
  const cl = $('link[rel="canonical"]'); const ncl = $('link[rel="canonical"]', doc); if (cl && ncl) cl.href = ncl.href;
  if (push) history.pushState({ nn: 1 }, '', url);
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  initPage({ entering: true });
}

function initPage({ entering = false } = {}) {
  const app = $('#app'); const page = app.dataset.page;
  $$('.main-nav > a').forEach((a) => a.classList.toggle('is-active', (page === 'hub' && a.dataset.nav === 'calculators' && location.pathname !== '/') || (page === 'calc' && a.dataset.nav === 'calculators')));
  $$('.nav-menu').forEach((m) => m.classList.toggle('is-active', (page === 'bhishi' && m.dataset.nav === 'tools') || (page === 'science' && m.dataset.nav === 'science')));
  $$('[data-calc]', app).forEach(initCalc);
  initHub(app);
  const head = $('.head-icon', app); if (head) { head.classList.add('enter'); head.style.cursor = 'pointer'; head.title = 'Tap me'; head.addEventListener('click', () => replayIcon(head)); }
  if (entering && !reduce) {
    if (page === 'calc') { app.classList.add('entering'); setTimeout(() => app.classList.remove('entering'), 900); }
    if (page === 'hub') {
      const tiles = $$('.tile', app); const mid = innerWidth / 2;
      tiles.forEach((t) => { const r = t.getBoundingClientRect(); t.style.animation = 'none'; t.classList.add(r.left + r.width / 2 < mid ? 'come-l' : 'come-r'); t.style.animation = ''; });
      setTimeout(() => tiles.forEach((t) => t.classList.remove('come-l', 'come-r')), 1400);
    }
  }
}

// Which links get the in-place transition
const SPA_PATHS = new Set(['/', '/calculators/', ...Object.keys(CATEGORIES).map((k) => `/${k}/`), ...CALCS.map(urlFor)]);
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href]'); if (!a || a.target || a.hasAttribute('download')) return;
  const u = new URL(a.href, location.href); if (u.origin !== location.origin || !SPA_PATHS.has(u.pathname)) return;
  if (u.pathname === location.pathname && !u.search) { e.preventDefault(); return; }
  e.preventDefault();
  closeSearch();
  if (a.classList.contains('tile') && a.closest('#app')) launch(a);
  else fetchPage(u.pathname).then((d) => swap(u.pathname, d, true, { fromBack: true })).catch(() => { location.href = u.href; });
});
window.addEventListener('popstate', () => {
  fetchPage(location.pathname).then((d) => swap(location.pathname, d, false, { fromBack: true })).catch(() => location.reload());
});
// warm the cache on hover / touch so the swap feels instant
document.addEventListener('pointerover', (e) => { const t = e.target.closest?.('.tile'); if (t) fetchPage(t.getAttribute('href')).catch(() => {}); }, { passive: true });

// ───────────── search ─────────────
const EXTRA = { 'compound-interest': 'investment savings growth rule of 72', 'loan-emi': 'emi personal car home loan instalment', mortgage: 'home house loan piti', sip: 'mutual fund systematic investment', 'fixed-deposit': 'fd bank deposit', 'crypto-profit': 'bitcoin btc ethereum eth coin trade roi', tip: 'gratuity restaurant split bill', discount: 'sale off coupon', salary: 'hourly wage pay income', 'sales-tax': 'gst vat tax', bmi: 'body mass index weight', calorie: 'tdee bmr diet kcal', 'body-fat': 'navy fat percentage', 'water-intake': 'hydration drink', 'due-date': 'pregnancy baby conception', percentage: 'percent % increase decrease change', gpa: 'grade point average college school cgpa', age: 'birthday dob born', 'date-difference': 'days between countdown' };
function search(q) {
  const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean); if (!words.length) return [];
  return CALCS.map((c) => { const hay = `${c.name} ${c.short} ${c.slug} ${CATEGORIES[c.cat].name} ${EXTRA[c.slug] || ''}`.toLowerCase(); const score = words.reduce((s, w) => s + (hay.includes(w) ? (c.short.toLowerCase().startsWith(w) ? 3 : 1) : -10), 0); return { c, score }; }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).map((x) => x.c);
}
const sForm = $('.search'); const sInput = $('.search input'); const sList = $('.search-results'); let hl = 0;
function closeSearch() { sList.hidden = true; }
function showResults() {
  const q = sInput.value; const onGrid = filterTiles(q);
  const res = search(q).slice(0, 8);
  if (onGrid || !q.trim()) { closeSearch(); return; }
  hl = 0;
  sList.innerHTML = res.length ? res.map((c, i) => `<li><a href="${urlFor(c)}" class="${i === 0 ? 'is-hl' : ''}">${icon(c.icon)}${esc(c.short)}<small>${CATEGORIES[c.cat].name}</small></a></li>`).join('') : '<li style="padding:10px;color:var(--ink-3)">No match yet</li>';
  sList.hidden = false;
}
sInput.addEventListener('input', showResults);
sInput.addEventListener('focus', () => { if (sInput.value) showResults(); });
sInput.addEventListener('keydown', (e) => {
  const links = $$('a', sList); if (sList.hidden || !links.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hl = (hl + (e.key === 'ArrowDown' ? 1 : links.length - 1)) % links.length; links.forEach((l, i) => l.classList.toggle('is-hl', i === hl)); }
  if (e.key === 'Escape') closeSearch();
});
sForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const first = sInput.value.trim() ? $('#app .cat-group:not([hidden]) .tile:not(.is-hidden)') : null;
  if (first) { sInput.blur(); launch(first); return; }
  const link = $$('a', sList)[hl] || null; const best = search(sInput.value)[0];
  const href = link?.getAttribute('href') || (best && urlFor(best));
  if (href) { closeSearch(); sInput.blur(); fetchPage(href).then((d) => swap(href, d, true, { fromBack: true })).catch(() => { location.href = href; }); }
});
document.addEventListener('click', (e) => { if (!sForm.contains(e.target)) closeSearch(); });

history.replaceState({ nn: 1 }, '', location.href);
initPage();

// Header drop-down menus: hover on desktop (CSS), tap to open on touch, Esc / outside tap to close
const closeMenus = (except) => $$('.nav-menu.open').forEach((m) => { if (m !== except) { m.classList.remove('open'); $('.nav-top', m).setAttribute('aria-expanded', 'false'); } });
document.addEventListener('click', (e) => {
  const top = e.target.closest('.nav-top');
  if (top) { const m = top.closest('.nav-menu'); const open = !m.classList.contains('open'); closeMenus(m); m.classList.toggle('open', open); top.setAttribute('aria-expanded', String(open)); return; }
  if (!e.target.closest('.nav-menu')) closeMenus();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenus(); });
