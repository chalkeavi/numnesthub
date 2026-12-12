// Static page generator for numnesthub.com
// Usage: node scripts/build.mjs   → writes HTML pages, sitemap.xml and robots.txt into ./site
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CALCS, CATEGORIES, ICONS, urlFor } from '../site/assets/calcs.js';
import { buildPeriodicTable } from './ptable-pages.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'site');
const ORIGIN = 'https://numnesthub.com';
const VERSION = Date.now().toString(36);
const YEAR = new Date().getFullYear();
const pages = [];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (s) => String(s).replace(/<[^>]+>/g, '');
const icon = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const LOGO = `<svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0ea5b7"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#lg)"/><path d="M7 19c2.5 4 15.5 4 18 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="11" cy="13" r="2.3" fill="#fff"/><circle cx="16" cy="11" r="2.3" fill="#fff" opacity=".85"/><circle cx="21" cy="13" r="2.3" fill="#fff" opacity=".7"/></svg>`;

// Header drop-down menu: [href, icon, title, subtitle][]
const navMenu = (key, ico, label, items) => `<div class="nav-menu" data-nav="${key}">
        <button type="button" class="nav-top" aria-expanded="false" aria-haspopup="true">${icon(ico)}<span>${label}</span>${icon('chev', 'chev')}</button>
        <div class="nav-drop">${items.map(([href, i, title, sub]) => `<a href="${href}">${icon(i)}<span><strong>${title}</strong><small>${sub}</small></span></a>`).join('')}</div>
      </div>`;

// Sitemap <lastmod> must be honest or Google ignores it: a page keeps its previous date unless its
// content really changed (the ?v= cache-buster and the footer year are not content changes).
const today = new Date().toISOString().slice(0, 10);
const SITEMAP = join(ROOT, 'sitemap.xml');
const prevLastmod = Object.fromEntries(existsSync(SITEMAP)
  ? [...readFileSync(SITEMAP, 'utf8').matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map(([, loc, d]) => [loc.replace(ORIGIN, ''), d])
  : []);
const lastmod = {};
const normalise = (html) => html.replace(/\?v=[a-z0-9]+/g, '').replace(/© \d{4}/g, '');

function write(path, html) {
  const file = join(ROOT, path.endsWith('/') ? path + 'index.html' : path);
  const same = existsSync(file) && normalise(readFileSync(file, 'utf8')) === normalise(html);
  lastmod[path] = same && prevLastmod[path] ? prevLastmod[path] : today;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

function layout({ path, title, desc, body, crumbs = [], jsonld = [], page = 'page', noindex = false, head = '', image = '/assets/og.png' }) {
  if (!noindex) pages.push(path);
  const crumbHtml = crumbs.length
    ? `<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li>${crumbs.map(([n, u], i) => i === crumbs.length - 1 ? `<li aria-current="page">${esc(n)}</li>` : `<li><a href="${u}">${esc(n)}</a></li>`).join('')}</ol></nav>`
    : '';
  if (crumbs.length) jsonld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ...crumbs].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: ORIGIN + u })) });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${ORIGIN}${path}">
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="NumNestHub">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${ORIGIN}${path}">
<meta property="og:image" content="${ORIGIN}${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${ORIGIN}${image}">
<meta name="theme-color" content="#f3f6f9">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/plus-jakarta-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/style.css?v=${VERSION}">
${head.replaceAll('__V__', VERSION)}
<!-- Google AdSense: paste the auto-ads / publisher script here once the site is approved. -->
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
<script type="module" src="/assets/app.js?v=${VERSION}"></script>
</head>
<body data-page="${page}">
<a class="skip" href="#app">Skip to content</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="/" aria-label="NumNestHub home">${LOGO}<span>NumNest<b>Hub</b></span></a>
    <nav class="main-nav" aria-label="Main">
      <a href="/calculators/" data-nav="calculators">${icon('percent')}<span>Calculators</span></a>
      ${navMenu('tools', 'wrench', 'Tools', [['/bhishi/', 'group', 'Bhishi', 'Run a savings group: members, draws, winners']])}
      ${navMenu('science', 'atom', 'Science', [['/science/periodic-table/', 'atom', 'Periodic Table', '118 elements, tricks and games']])}
    </nav>
    <form class="search" role="search" action="/calculators/" autocomplete="off">
      ${icon('search')}
      <input type="search" name="q" placeholder="Search calculators…" aria-label="Search calculators">
      <ul class="search-results" hidden></ul>
    </form>
  </div>
</header>
<main id="app" class="wrap" data-page="${page}" data-title="${esc(title)}">
${crumbHtml}
${body}
</main>
<footer class="site-footer">
  <div class="wrap footer-inner">
    <div class="footer-brand"><a class="brand" href="/">${LOGO}<span>NumNest<b>Hub</b></span></a><p>Free, fast, private calculators and a student-friendly periodic table. Everything runs in your browser.</p></div>
    <div class="footer-cols">
      <div><h2>Calculators</h2>${Object.entries(CATEGORIES).map(([k, c]) => `<a href="/${k}/">${c.name}</a>`).join('')}<a href="/calculators/">All calculators</a><a href="/science/periodic-table/">Periodic Table</a></div>
      <div><h2>Popular</h2>${['compound-interest', 'percentage', 'bmi', 'gpa', 'loan-emi'].map((s) => { const c = CALCS.find((x) => x.slug === s); return `<a href="${urlFor(c)}">${c.short}</a>`; }).join('')}</div>
      <div><h2>NumNestHub</h2><a href="/about/">About</a><a href="/privacy/">Privacy Policy</a><a href="/terms/">Terms of Use</a><a href="/contact/">Contact</a></div>
    </div>
  </div>
  <div class="wrap footer-bottom">© ${YEAR} NumNestHub. Results are estimates for information only and are not financial, medical or legal advice.</div>
</footer>
</body>
</html>`;
}

// ---------- shared fragments ----------
function tile(c, i) {
  return `<a class="tile" href="${urlFor(c)}" data-slug="${c.slug}" data-cat="${c.cat}" data-anim="${c.anim}" style="--i:${i}">
    <span class="tile-icon">${icon(c.icon)}</span>
    <span class="tile-name">${esc(c.short)}</span>
    <span class="tile-cat">${CATEGORIES[c.cat].name}</span>
  </a>`;
}
// Pages that aren't calculators but live in a category tab (no launch animation; normal navigation).
const EXTRA_TILES = [{ slug: 'periodic-table', cat: 'science', short: 'Periodic Table', icon: 'atom', anim: 'spin', href: '/science/periodic-table/', kw: 'periodic table elements chemistry atom science' }];
const TAB_ORDER = ['finance', 'fitness', 'science', 'tools'];
const catInfo = (k) => CATEGORIES[k] || { science: { name: 'Science', blurb: 'The interactive periodic table and science helpers.' } }[k];
function extraTile(x, i) {
  return `<a class="tile" href="${x.href}" data-slug="${x.slug}" data-cat="${x.cat}" data-kw="${esc(x.kw)}" style="--i:${i}">
    <span class="tile-icon">${icon(x.icon)}</span>
    <span class="tile-name">${esc(x.short)}</span>
    <span class="tile-cat">${catInfo(x.cat).name}</span>
  </a>`;
}
// withTabs: show a row of category cards; only the picked category's tiles are visible.
// Every tile stays in the HTML (other groups just carry `hidden`), so all links remain crawlable.
function grid(list, withTabs = true) {
  const extras = withTabs ? EXTRA_TILES : [];
  const keys = [...TAB_ORDER, ...Object.keys(CATEGORIES).filter((k) => !TAB_ORDER.includes(k))];
  const cats = keys.filter((k) => catInfo(k) && (list.some((c) => c.cat === k) || extras.some((x) => x.cat === k)));
  const first = cats[0];
  let i = 0;
  const groups = cats.map((k) => {
    const items = list.filter((c) => c.cat === k); const ex = extras.filter((x) => x.cat === k);
    const n = items.length + ex.length;
    const head = cats.length > 1 ? `<div class="cat-head"><span class="cat-badge">${icon(CAT_ICON[k])}</span><div><h2>${catInfo(k).name} <small>${n}</small></h2><p>${catInfo(k).blurb}</p></div>${CATEGORIES[k] ? `<a class="cat-all" href="/${k}/">View all</a>` : ''}</div>` : '';
    const tabAttrs = withTabs ? ` id="grp-${k}" role="tabpanel" aria-labelledby="tab-${k}"${k === first ? '' : ' hidden'}` : '';
    return `<section class="cat-group" data-cat="${k}"${tabAttrs} aria-label="${catInfo(k).name} calculators">${head}<div class="tile-grid">${items.map((c) => tile(c, i++)).join('')}${ex.map((x) => extraTile(x, i++)).join('')}</div></section>`;
  }).join('');
  const picker = withTabs ? `<h2 class="pick-title">Choose a category</h2><div class="cat-picker" role="tablist" aria-label="Calculator categories">${cats.map((k) => {
    const items = list.filter((c) => c.cat === k); const ex = extras.filter((x) => x.cat === k);
    const sub = items.length ? `${items.length + ex.length} ${items.length + ex.length === 1 ? 'tool' : 'tools'}` : ex.map((x) => x.short).join(', ');
    const href = CATEGORIES[k] ? `/${k}/` : ex[0].href;
    return `<a class="cat-card${k === first ? ' is-on' : ''}" id="tab-${k}" href="${href}" role="tab" data-pick="${k}" data-cat="${k}" aria-controls="grp-${k}" aria-selected="${k === first}"><span class="cat-badge">${icon(CAT_ICON[k])}</span><span class="cc-text"><span class="cc-name">${catInfo(k).name}</span><span class="cc-count">${sub}</span></span></a>`;
  }).join('')}</div>` : '';
  return `${picker}<div class="tile-groups${withTabs ? ' is-tabbed' : ''}" data-grid>${groups}</div><p class="grid-empty" hidden>No calculator matches that search yet.</p>`;
}
const CAT_ICON = { finance: 'coins', fitness: 'heart', science: 'atom', tools: 'percent' };
const adSlot = (cls = '') => `<div class="ad-slot ${cls}" role="complementary" aria-label="Advertisement"><span>Advertisement</span></div>`;

function fieldHtml(f) {
  const when = f.when ? ' data-when' : '';
  if (f.type === 'select') {
    return `<div class="field" data-field="${f.id}"${when}><label for="f-${f.id}">${f.label}</label><div class="select-wrap"><select id="f-${f.id}" name="${f.id}">${f.options.map(([v, l]) => `<option value="${v}"${String(v) === String(f.value) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div></div>`;
  }
  if (f.type === 'date') {
    return `<div class="field" data-field="${f.id}"><label for="f-${f.id}">${f.label}</label><div class="input-wrap"><input type="date" id="f-${f.id}" name="${f.id}" value="${f.value}"></div></div>`;
  }
  if (f.type === 'rows' && f.columns) {
    return `<div class="field field-rows rows-cols-${f.columns.length + 1}" data-field="${f.id}"><div class="label-row"><label>${esc(f.label)}</label></div><div class="rows-head">${f.columns.map((col) => `<span>${esc(col.label)}</span>`).join('')}<span></span></div><div class="rows" data-rows></div><button type="button" class="btn-ghost" data-add-row>${esc(f.addLabel || '+ Add row')}</button></div>`;
  }
  if (f.type === 'rows') {
    return `<div class="field field-rows" data-field="${f.id}"><div class="rows-head"><span>Course</span><span>Credits</span><span>Grade</span><span></span></div><div class="rows" data-rows></div><button type="button" class="btn-ghost" data-add-row>+ Add course</button></div>`;
  }
  const pre = f.unit === 'money' ? '<span class="affix pre" data-cur>$</span>' : '';
  const suf = f.suffix ? `<span class="affix suf">${f.suffix}</span>` : '';
  const attrs = ['min', 'max', 'step'].filter((k) => f[k] !== undefined).map((k) => `${k}="${f[k]}"`).join(' ');
  const slider = f.slider ? `<input type="range" class="range" aria-label="${esc(f.label)} slider" data-for="${f.id}" min="${f.min}" max="${f.max}" step="${f.step}" value="${f.value}">` : '';
  const presets = f.presets ? `<div class="presets" role="group" aria-label="${esc(f.label)} presets">${f.presets.map((p) => `<button type="button" class="preset" data-preset="${p}" data-for="${f.id}">${p}${f.suffix === '%' ? '%' : ''}</button>`).join('')}</div>` : '';
  return `<div class="field" data-field="${f.id}"${when}><div class="label-row"><label for="f-${f.id}">${f.label}</label>${presets}</div><div class="input-wrap">${pre}<input type="number" inputmode="decimal" id="f-${f.id}" name="${f.id}" value="${f.value}" ${attrs}>${suf}</div>${slider}</div>`;
}

// ---------- calculator pages ----------
for (const c of CALCS) {
  const cat = CATEGORIES[c.cat];
  // Pages built before the December 2026 additions keep their sidebars exactly as they were (no churn on existing pages);
  // the new pages link to everything in their category.
  const pool = c.added ? CALCS : CALCS.filter((x) => !x.added);
  const related = pool.filter((x) => x.cat === c.cat && x !== c).slice(0, 6);
  const others = CALCS.filter((x) => !x.added && x.cat !== c.cat).sort((a, b) => a.slug.localeCompare(b.slug)).filter((_, i) => i % 3 === 0).slice(0, 4);
  const hasMoney = c.fields.some((f) => f.unit === 'money');
  const ct = c.content;
  const body = `
<div class="calc-layout" data-cat="${c.cat}">
  <div class="tool-col">
    <div class="page-head">
      <span class="head-icon" data-anim="${c.anim}">${icon(c.icon)}</span>
      <div><h1>${esc(c.name)}</h1><p class="lead">${esc(c.desc)}</p></div>
    </div>
    <section class="card calc" data-calc="${c.slug}" aria-label="${esc(c.name)}">
      <div class="calc-top">
        <span class="live-dot">Live results</span>
        <div class="calc-actions">
          ${hasMoney && !c.fixedCurrency ? `<label class="cur-pick"><span class="sr">Currency</span><select data-currency aria-label="Currency"></select></label>` : ''}
          <button type="button" class="btn-ghost" data-share title="Copy a link with these inputs">Share</button>
          <button type="button" class="btn-ghost btn-wa" data-wa title="Send this result on WhatsApp" aria-label="Send this result on WhatsApp"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1 -.4-1.6-1-2-2l1-1-1-2z"/></svg><span class="wa-txt">WhatsApp</span></button>
          <button type="button" class="btn-ghost" data-reset>Reset</button>
        </div>
      </div>
      <div class="calc-body">
        <form class="calc-form" onsubmit="return false">${c.fields.map(fieldHtml).join('')}</form>
        <div class="results" aria-live="polite"><noscript><p>Please enable JavaScript to use this calculator.</p></noscript></div>
      </div>
    </section>
    <article class="prose card">
      <h2>About the ${esc(c.name)}</h2>
      ${ct.intro}
      <h2>How it works</h2>
      ${ct.how}
      <h2>The formula</h2>
      ${ct.formula}
      <h2>Worked example</h2>
      ${ct.example}
      ${ct.disclaimer || c.cat === 'fitness' ? '<p class="note">This tool gives general estimates and is not medical advice. Talk to a qualified professional about your own situation.</p>' : ''}
      ${ct.note ? `<p class="note">${esc(ct.note)}</p>` : c.cat === 'finance' ? '<p class="note">Results are estimates for planning and education. They are not financial advice; actual rates, fees and taxes vary.</p>' : ''}
      <h2>Frequently asked questions</h2>
      <div class="faqs">${ct.faqs.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>${ct.sources ? `
      <h2>Official sources</h2><ul class="sources">${ct.sources.map(([label, href]) => `<li><a href="${esc(href)}" rel="noopener" target="_blank">${esc(label)}</a></li>`).join('')}</ul>` : ''}
    </article>
  </div>
  <aside class="sidebar">
    <div class="card side-card"><h2>More ${cat.name.toLowerCase().replace(/ tools$/, '')} tools</h2><ul class="side-links">${related.map((r) => `<li><a href="${urlFor(r)}">${icon(r.icon)}<span>${esc(r.short)}</span></a></li>`).join('')}</ul></div>
    ${adSlot('ad-side')}
    <div class="card side-card"><h2>You might also like</h2><ul class="side-links">${others.map((r) => `<li><a href="${urlFor(r)}">${icon(r.icon)}<span>${esc(r.short)}</span></a></li>`).join('')}</ul></div>
    <a class="card side-card bhishi-promo" href="/bhishi/">${icon('group')}<div><strong>Run a Bhishi group?</strong><span>Track members, draw dates and winners for free.</span></div></a>
    ${adSlot('ad-side ad-sticky')}
  </aside>
</div>`;
  const jsonld = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: c.name, url: ORIGIN + urlFor(c), applicationCategory: c.cat === 'finance' ? 'FinanceApplication' : c.cat === 'fitness' ? 'HealthApplication' : 'UtilitiesApplication', operatingSystem: 'Any', description: c.desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: ct.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  const metaDesc = [`${c.desc} Free and instant, with the formula and a worked example.`, `${c.desc} Free, instant, no sign-up.`, c.desc].find((d) => d.length <= 158);
  write(urlFor(c), layout({ path: urlFor(c), title: c.seoTitle || `${c.name} – Free & Instant | NumNestHub`, desc: metaDesc, body, crumbs: [[cat.name, `/${c.cat}/`], [c.short, urlFor(c)]], jsonld, page: 'calc' }));
}

// ---------- hub, home, categories ----------
const hubIntro = `<div class="hub-head"><h1>Calculators</h1><p class="lead">Tap any calculator to open it. Every one updates live as you type, works on your phone and keeps your numbers private in your browser.</p></div>`;
write('/calculators/', layout({ path: '/calculators/', title: 'All Free Online Calculators | NumNestHub', desc: `${CALCS.length} free online calculators for money, health and everyday maths: compound interest, EMI, mortgage, SIP, BMI, calories, percentage, GPA, age and more.`, page: 'hub', crumbs: [['Calculators', '/calculators/']], body: `${hubIntro}${grid(CALCS)}${adSlot('ad-wide')}` }));

for (const [k, cat] of Object.entries(CATEGORIES)) {
  const list = CALCS.filter((c) => c.cat === k);
  write(`/${k}/`, layout({ path: `/${k}/`, title: `${cat.name} Calculators | NumNestHub`, desc: ((d) => (d.length > 158 ? d.slice(0, 155).replace(/,?\s+\S*$/, '') + '…' : d))(`${cat.blurb} Free ${cat.name.toLowerCase()} calculators: ${list.map((c) => c.short).join(', ')}.`), page: 'hub', crumbs: [[cat.name, `/${k}/`]], body: `<div class="hub-head"><h1>${cat.name} calculators</h1><p class="lead">${cat.blurb}</p></div>${grid(list, false)}<p class="center"><a class="btn-ghost" href="/calculators/">See all calculators</a></p>${adSlot('ad-wide')}` }));
}

write('/', layout({
  path: '/', page: 'hub', title: 'NumNestHub – Free Calculators, Periodic Table & Bhishi Manager', desc: 'Free online calculators for money, health and everyday maths, an interactive periodic table for students, and a simple Bhishi group manager. No sign-up.',
  jsonld: [{ '@context': 'https://schema.org', '@type': 'Organization', name: 'NumNestHub', url: ORIGIN + '/', logo: ORIGIN + '/assets/logo-512.png', email: 'hello@numnesthub.com' }, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'NumNestHub', url: ORIGIN + '/', potentialAction: { '@type': 'SearchAction', target: ORIGIN + '/calculators/?q={q}', 'query-input': 'required name=q' } }],
  body: `<section class="hero"><p class="eyebrow">Free · Private · No sign-up</p><h1>Every number you need,<br><span class="grad">in one calm place.</span></h1><p class="lead">Money, health and everyday maths calculators that update as you type. Pick one below and watch it open.</p></section>
${grid(CALCS)}
<section class="home-cards">
  <a class="card bhishi-card" href="/bhishi/">${icon('group')}<div><h2>Bhishi group manager</h2><p>Create a group, invite members on WhatsApp, track monthly draws and winners. Free.</p><span class="link-arrow">Open Bhishi →</span></div></a>
  <a class="card bhishi-card" href="/science/periodic-table/">${icon('atom')}<div><h2>Interactive periodic table</h2><p>All 118 elements with trend views, memory tricks and quick games for students.</p><span class="link-arrow">Explore the table →</span></div></a>
  <div class="card"><h2>Why NumNestHub?</h2><ul class="ticks"><li>Results update live with sliders and quick presets</li><li>Each tool explains its formula with a worked example</li><li>Works offline-fast on any phone; nothing you type is uploaded</li></ul></div>
</section>
${adSlot('ad-wide')}`,
}));

// ---------- Bhishi ----------
// site/bhishi/ is the built Bhishi app (from the BhishiPay project: `npm run build:hub`).
// Don't generate it here or we'd overwrite the app; just list it in the sitemap.
pages.push('/bhishi/')

// ---------- static info pages ----------
// Change this date whenever the privacy policy text changes (it used to show the build date, which was misleading).
const PRIVACY_UPDATED = 'December 2, 2026';
const info = (path, title, desc, html) => write(path, layout({ path, title: `${title} | NumNestHub`, desc, crumbs: [[title, path]], body: `<article class="card prose narrow"><h1>${title}</h1>${html}</article>` }));
info('/about/', 'About', 'About NumNestHub, a free collection of calculators and the Bhishi group manager.', `<p>NumNestHub is a free collection of calculators for money, health and everyday maths, plus a simple manager for Bhishi (rotating savings) groups. Our goal is simple: answers you can trust, explained in plain language, without sign-ups or clutter.</p><p>Every calculator runs entirely in your browser. The numbers you type are not sent to our servers. Each tool explains the formula it uses and walks through a real example, so you can check the maths yourself.</p><p>We are an independent site supported by advertising. If you spot an error or want a new calculator, please <a href="/contact/">get in touch</a>.</p>`);
info('/privacy/', 'Privacy Policy', 'How NumNestHub handles your data, cookies and advertising. Calculator inputs stay in your browser; Bhishi group data is stored securely with Supabase.', `<p><em>Last updated: ${PRIVACY_UPDATED}</em></p><h2>Calculators</h2><p>Calculator inputs are processed in your browser and are not sent to or stored on our servers. We may remember small preferences, such as your chosen currency, in your browser's local storage.</p><h2>Bhishi groups</h2><p>If you create or join a Bhishi group, we store the group name, amount, dates, member names and phone numbers needed to run the group. This data is stored with our database provider (Supabase) and is visible only to members of that group via their invite link. The person who created a group can delete it, or you can contact us to delete one. A deleted group is hidden from its members at once, kept for 30 days so it can be restored if it was deleted by mistake, and then permanently removed.</p><h2>Site administration</h2><p>The site owner can view a list of all Bhishi groups (group name, amount, dates, member names and who has won each month) to provide support, keep the service running and prevent abuse. Member email addresses and phone numbers are shown to the site owner only in masked form (for example a***@g***.com and ******1234). This access is protected by an email login code and a separate secret key, and is not used for marketing.</p><h2>Advertising and cookies</h2><p>We use Google AdSense to show ads. Google and its partners use cookies to serve ads based on your prior visits to this and other websites. You can opt out of personalised advertising at <a href="https://www.google.com/settings/ads" rel="nofollow">Google Ads Settings</a> or <a href="https://www.aboutads.info/choices/" rel="nofollow">aboutads.info</a>. Where required by law (for example in the EEA and UK), we ask for your consent before using such cookies.</p><h2>Analytics</h2><p>We may use privacy-friendly, aggregate analytics to understand which pages are used. These do not identify you personally.</p><h2>Children</h2><p>This site is not directed at children under 13.</p><h2>Contact</h2><p>Questions about privacy? See our <a href="/contact/">contact page</a>.</p>`);
info('/terms/', 'Terms of Use', 'Terms of use for NumNestHub: free calculators, the interactive periodic table and the Bhishi group manager. Information only, no warranty.', `<p>By using NumNestHub you agree to these terms.</p><h2>Information only</h2><p>Calculators provide estimates for general information and education. They are not financial, tax, medical or legal advice. Always confirm important numbers with a qualified professional or the relevant provider.</p><h2>No warranty</h2><p>We work hard to keep every formula accurate, but the site is provided "as is" without warranties of any kind. We are not liable for decisions made based on results from this site.</p><h2>Bhishi groups</h2><p>The Bhishi manager is a record-keeping tool. NumNestHub does not collect, hold or transfer money and is not a party to any arrangement between group members. Members are responsible for following local laws on savings groups.</p><h2>Acceptable use</h2><p>Do not misuse the site, attempt to disrupt it, or use it to send unsolicited messages.</p><h2>Changes</h2><p>We may update these terms; continued use means you accept the updated version.</p>`);
info('/contact/', 'Contact', 'Contact NumNestHub with feedback, corrections, calculator requests or questions about the periodic table and Bhishi groups. We reply within two days.', `<p>We read every message. Found a mistake, want a new calculator, or have a question about Bhishi groups?</p><p>Email: <a href="mailto:hello@numnesthub.com">hello@numnesthub.com</a></p><p>We usually reply within two working days.</p>`);

// ---------- 404, sitemap, robots ----------
// Science: interactive periodic table + one page per element
buildPeriodicTable({ layout, write, icon, esc, adSlot });

write('/404.html', layout({ path: '/404.html', noindex: true, title: 'Page not found | NumNestHub', desc: 'Page not found.', page: 'hub', body: `<div class="hub-head"><h1>That page wandered off.</h1><p class="lead">Try one of these calculators instead.</p></div>${grid(CALCS, false)}` }));
writeFileSync(SITEMAP, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${ORIGIN}${p}</loc><lastmod>${lastmod[p] || prevLastmod[p] || today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
console.log(`Built ${pages.length} pages + 404, sitemap.xml, robots.txt`);
