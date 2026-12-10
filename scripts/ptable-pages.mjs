// Periodic table pages: /science/periodic-table/ (interactive table) and one page per element.
// Called from scripts/build.mjs with its layout helpers.
import { ELEMENTS } from '../site/assets/elements.js';
import { CATS, MNEMONICS, TRICK_SETS, fmtDensity, fmtNum, fmtTemp, mnemonicWords, mnemonicsFor, shellsSvg, slugOf, toC, urlOf, valence } from '../site/assets/ptable-lib.js';

const BASE = '/science/periodic-table/';
const WA_ICON = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1 -.4-1.6-1-2-2l1-1-1-2z"/></svg>';
const bySym = Object.fromEntries(ELEMENTS.map((e) => [e.s, e]));
const atPos = new Map(ELEMENTS.map((e) => [`${e.x},${e.y}`, e]));
const at = (x, y) => atPos.get(`${x},${y}`);

const a = (e, esc) => `<a href="${urlOf(e)}">${esc(e.n)}</a>`;
const article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

// ---------- shared table markup (cells link to element pages, so the table is crawlable) ----------
export function tableCells(esc, { links = true } = {}) {
  const cells = ELEMENTS.map((e) => {
    const inner = `<b>${e.z}</b><strong>${e.s}</strong><span class="nm">${esc(e.n)}</span><span class="v"></span>`;
    const style = `grid-column:${e.x};grid-row:${e.y}`;
    return links
      ? `<a class="el c-${e.c}" href="${urlOf(e)}" data-z="${e.z}" style="${style}" title="${esc(e.n)}">${inner}</a>`
      : `<span class="el c-${e.c}" style="${style}">${inner}</span>`;
  });
  cells.push('<span class="el ph c-lanthanide" style="grid-column:3;grid-row:6"><b>57–71</b><strong>La–Lu</strong></span>');
  cells.push('<span class="el ph c-actinide" style="grid-column:3;grid-row:7"><b>89–103</b><strong>Ac–Lr</strong></span>');
  return cells.join('');
}

function miniMap(e) {
  return `<div class="mini-map" aria-hidden="true">${ELEMENTS.map((x) => `<i class="c-${x.c}${x === e ? ' is-me' : ''}" style="grid-column:${x.x};grid-row:${x.y}"></i>`).join('')}</div>`;
}

// ---------- element page text ----------
function positionHtml(e, esc) {
  const out = [];
  const shells = e.sh.length;
  out.push(`<p>${esc(e.n)} has atomic number ${e.z}: every ${esc(e.n.toLowerCase())} atom has ${e.z} proton${e.z > 1 ? 's' : ''} in its nucleus, and a neutral atom also has ${e.z} electron${e.z > 1 ? 's' : ''}. The atomic number is what puts it in box ${e.z}. The table is ordered by atomic number, not by mass.</p>`);
  const shellLine = shells === e.p
    ? `It sits in period (row) ${e.p}, so its electrons are spread over ${e.p} shell${e.p > 1 ? 's' : ''}.`
    : `It sits in period (row) ${e.p}. Most period-${e.p} atoms use ${e.p} shells, but ${esc(e.n.toLowerCase())} is a well-known oddity that keeps its electrons in ${shells}.`;
  let groupLine;
  if (e.c === 'lanthanide' || e.c === 'actinide') groupLine = `It belongs to the ${e.c === 'lanthanide' ? 'lanthanides' : 'actinides'}, the f-block row printed below the main table. That row really belongs inside period ${e.p}, but pulling it out keeps the table narrow enough to fit on a page.`;
  else if (e.z === 1) groupLine = 'It sits at the top of group 1 because it has one outer electron, but it is a nonmetal gas, not an alkali metal. Hydrogen is the one element that does not fit neatly into any family.';
  else groupLine = `It is in group (column) ${e.g}, with the other ${CATS[e.c].plural.toLowerCase()}${e.c === 'transition' || e.c === 'post' || e.c === 'metalloid' || e.c === 'nonmetal' ? ' nearby' : ''}. Elements in the same group have the same number of outer electrons, so they behave alike.`;
  out.push(`<p>${shellLine} ${groupLine}</p>`);

  // Trend comparisons with the neighbours (radius), told honestly when the data breaks the simple rule
  if (e.y <= 7 && e.r) {
    const near = [
      [at(e.x - 1, e.y), 'to its left', false, 'row'],
      [at(e.x + 1, e.y), 'to its right', true, 'row'],
      [e.y > 1 ? at(e.x, e.y - 1) : null, 'above it', true, 'col'],
      [e.y < 7 ? at(e.x, e.y + 1) : null, 'below it', false, 'col'],
    ].filter(([n]) => n && n.r && n.r !== e.r);
    const lines = near.slice(0, 3).map(([n, where, expectBigger, kind]) => {
      const bigger = e.r > n.r;
      const why = kind === 'row'
        ? `both have the same number of shells, and ${esc((bigger ? n.n : e.n).toLowerCase())} has more protons pulling its electrons in tighter`
        : `${esc((bigger ? e.n : n.n).toLowerCase())} has an extra shell of electrons`;
      const ok = bigger === expectBigger;
      return `<li>${bigger ? 'Larger' : 'Smaller'} than ${a(n, esc)} ${where} (${e.r} vs ${n.r} pm)${ok ? `: ${why}.` : '. That goes against the usual pattern. Small bumps like this happen where inner d and f electrons shield the outer ones unevenly.'}</li>`;
    });
    if (lines.length) out.push(`<p><strong>Size check with its neighbours</strong> (the trick: atoms get bigger towards francium, bottom-left):</p><ul>${lines.join('')}</ul>`);
  }
  if (e.en) {
    const ref = [at(e.x + 1, e.y), at(e.x - 1, e.y), at(e.x, e.y - 1), at(e.x, e.y + 1)].find((n) => n && n.en && n.en !== e.en && e.y <= 7);
    const cmp = ref ? ` ${esc(e.n)} ${e.en > ref.en ? 'pulls harder than' : 'pulls less hard than'} ${a(ref, esc)} (${ref.en}).` : '';
    const level = e.en >= 3 ? 'very high, so it strongly attracts electrons in bonds' : e.en >= 2.2 ? 'fairly high, typical of nonmetals and some heavy metals' : e.en >= 1.6 ? 'in the middle of the scale' : 'low, so it tends to lose electrons rather than grab them';
    out.push(`<p><strong>Electronegativity ${e.en}</strong> on the Pauling scale (fluorine is the maximum at 3.98). That is ${level}.${cmp} The trick: electronegativity rises towards fluorine, top-right.</p>`);
  } else if (e.c === 'noble' && e.z <= 18) {
    out.push(`<p>${esc(e.n)} has no electronegativity value: with a full outer shell it does not form bonds to share electrons in.</p>`);
  }
  return out.join('');
}

function physicalHtml(e, esc) {
  const out = [];
  if (e.ph) {
    const st = e.ph === 'gas' ? 'a gas' : e.ph === 'liquid' ? 'a liquid' : 'a solid';
    out.push(`At room temperature (25 °C) ${esc(e.n.toLowerCase())} is ${st}.`);
  } else {
    out.push(`Only a few atoms of ${esc(e.n.toLowerCase())} have ever existed at once, so nobody has seen it as a solid, liquid or gas. Its bulk properties are only predictions.`);
  }
  if (e.mp != null) {
    const c = toC(e.mp);
    let feel;
    if (e.sub) feel = `It does not melt at normal pressure: at about ${fmtTemp(e.mp)} it turns straight from solid to gas (sublimes).`;
    else {
      const ref = c < -100 ? 'far colder than any freezer' : c < 0 ? 'below the freezing point of water' : c < 40 ? 'close to room or body temperature' : c < 250 ? 'within reach of a kitchen oven (about 250 °C)' : c < 1000 ? 'hotter than an oven but below a candle flame (about 1,000 °C)' : c < 1538 ? 'below the melting point of iron (1,538 °C)' : 'hotter than molten iron (1,538 °C)';
      feel = `It melts at ${fmtTemp(e.mp)}, ${ref}${e.bp != null ? `, and boils at ${fmtTemp(e.bp)}` : ''}.`;
      if (e.z === 26) feel = `It melts at ${fmtTemp(e.mp)} and boils at ${fmtTemp(e.bp)}.`;
    }
    out.push(feel);
  }
  if (e.d != null) {
    if (e.ph === 'gas') {
      const ratio = e.d / 1.2;
      out.push(`As a gas it has a density of ${fmtDensity(e)}. Air is about 1.2 g/L, so ${esc(e.n.toLowerCase())} is ${ratio < 1 ? `lighter than air: a balloon filled with it ${ratio < 0.5 ? 'would float up' : 'would barely float'}` : `${fmtNum(ratio, 1)} times heavier than air, so it sinks and pools in low places`}.`);
    } else {
      const r = e.d;
      out.push(`Its density is ${fmtDensity(e)}. Water is 1 g/cm³, so a lump of ${esc(e.n.toLowerCase())} ${r < 1 ? 'is lighter than water and would float (if it did not react)' : `is about ${fmtNum(r, 1)} times as heavy as the same volume of water`}.`);
    }
  }
  return `<p>${out.join(' ')}</p>`;
}

function faqs(e) {
  const catName = CATS[e.c].name.toLowerCase();
  const kind = e.c === 'nonmetal' || e.c === 'halogen' || e.c === 'noble' ? 'a nonmetal' : e.c === 'metalloid' ? 'a metalloid, with properties between a metal and a nonmetal' : 'a metal';
  const list = [
    [`What is the atomic number of ${e.n}?`, `${e.n} has atomic number ${e.z}. Every ${e.n.toLowerCase()} atom has ${e.z} protons in its nucleus, and a neutral atom also has ${e.z} electrons.`],
    [`Is ${e.n} a metal?`, `${e.n} is ${kind}. On the periodic table it is classed as ${article(catName)} ${catName}${e.pred ? ' (predicted, because too few atoms have been made to test its chemistry)' : ''}.`],
    [`How many valence electrons does ${e.n} have?`, valence(e).text],
    [`What is the electron configuration of ${e.n}?`, `${e.conf}. Its electrons are arranged in shells of ${e.sh.join(', ')}.${e.conf.startsWith('[') ? ` The part in brackets is shorthand for the noble gas before it: "${e.conf.split(' ')[0]}" means "the same electrons as ${e.conf.slice(1, 3)}", then the rest are added on.` : ''}`],
    [`What is ${e.n} used for?`, e.use],
  ];
  if (e.lat) list.push([`Why is the symbol for ${e.n} ${e.s}?`, `The symbol comes from its Latin (or older) name, "${e.lat}". It is one of 11 elements whose symbol does not match the English name.`]);
  else list.push([`Who discovered ${e.n}?`, /ancient|prehistory|antiquity/i.test(e.yr + e.by) ? `${e.n} has been known since ancient times, so nobody knows who first found it.` : `${e.n} was discovered in ${e.yr} (${e.by}).`]);
  if (e.rad) list.push([`Is ${e.n} radioactive?`, `Yes. ${e.n} has no stable isotopes, so all of it is radioactive${e.z >= 100 ? ' and it decays quickly' : ''}.`]);
  return list;
}

function elementPage(e, { layout, write, icon, esc, adSlot }) {
  const cat = CATS[e.c];
  const prev = ELEMENTS[e.z - 2]; const next = ELEMENTS[e.z];
  const groupMates = e.g ? ELEMENTS.filter((x) => x.g === e.g && x !== e) : ELEMENTS.filter((x) => x.c === e.c && x !== e).slice(0, 8);
  const val = valence(e);
  const disc = /ancient|prehistory|antiquity/i.test(e.yr + e.by) ? 'Ancient times' : `${e.yr}, ${e.by}`;
  const facts = [
    ['Atomic number', e.z], ['Symbol', e.s], ['Atomic mass', `${e.m} u`], ['Category', cat.name + (e.pred ? ' (predicted)' : '')],
    ['Group', e.g ?? '—'], ['Period', e.p], ['Block', e.b], ['State at 25 °C', e.ph ? e.ph[0].toUpperCase() + e.ph.slice(1) : 'Unknown'],
    ['Melting point', e.sub ? `Sublimes at ${fmtTemp(e.mp)}` : fmtTemp(e.mp) ?? 'Unknown'], ['Boiling point', e.sub ? '—' : fmtTemp(e.bp) ?? 'Unknown'],
    ['Density', fmtDensity(e) ?? 'Unknown'], ['Electronegativity', e.en ?? '—'],
    ['1st ionisation energy', e.ie ? `${fmtNum(e.ie, 1)} kJ/mol` : 'Unknown'], ['Atomic radius', e.r ? `${e.r} pm` : 'Unknown'],
    ['Electron configuration', e.conf], ['Electrons per shell', e.sh.join(', ')], ['Valence electrons', val.n], ['Discovered', disc],
  ];
  const mn = mnemonicsFor(e).map(({ m, i }) => {
    const words = mnemonicWords(m);
    const line = words.map((w, k) => (k === i ? `<mark>${esc(w)}</mark>` : esc(w))).join(' ');
    return `<div class="mn"><p class="mn-t">${esc(m.title)}</p><p class="mn-line">${line}</p><p class="mn-key">${m.syms.map((s) => (s === e.s ? `<b>${s}</b>` : s)).join(' · ')}</p></div>`;
  }).join('');
  const faq = faqs(e);
  const lead = `${e.n} is ${article(cat.name)} ${cat.name.toLowerCase()} with atomic number ${e.z}. ${e.fact}`;
  const body = `
<div class="calc-layout el-layout">
  <div class="tool-col">
    <section class="card el-hero">
      <button type="button" class="el-tile c-${e.c}" data-fx='${JSON.stringify({ s: e.s, c: e.c, ph: e.ph, rad: e.rad, pred: e.pred })}' title="Tap me" aria-label="Play the ${esc(e.n)} animation"><b>${e.z}</b><strong>${e.s}</strong><span>${esc(e.n)}</span><em>${e.m}</em></button>
      <div class="el-hero-txt">
        <p class="el-kicker">Element ${e.z} · ${esc(cat.name)}${e.rad ? ' · Radioactive' : ''}</p>
        <h1>${esc(e.n)} (${e.s})</h1>
        <p class="lead">${esc(lead)}</p>
        <div class="el-badges"><span>Group ${e.g ?? '—'}</span><span>Period ${e.p}</span><span>${e.b}-block</span><span>${e.ph ? e.ph[0].toUpperCase() + e.ph.slice(1) : 'State unknown'}</span></div>
      </div>
      <div class="el-shells">${shellsSvg(e)}<p>Electron shells: ${e.sh.join(' · ')}</p></div>
    </section>
    <section class="card el-facts"><h2>Quick facts</h2><dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(String(v))}</dd></div>`).join('')}</dl></section>
    <article class="prose card">
      <h2>Where ${esc(e.n.toLowerCase())} sits, and what that tells you</h2>
      <div class="el-where">${miniMap(e)}<div>${positionHtml(e, esc)}</div></div>
      <h2>Electrons: the easy way to read ${esc(e.n.toLowerCase())}'s configuration</h2>
      <p>${esc(e.n)}'s ${e.z} electron${e.z > 1 ? 's' : ''} ${e.z > 1 ? 'fill' : 'fills'} shells from the inside out: <strong>${e.sh.join(', ')}</strong>. The innermost shell holds at most 2, the next 8, then 18 and 32. The diagram above draws each shell as a ring.</p>
      <p>The written configuration is <strong>${esc(e.conf)}</strong>. Read "${esc(e.conf.split(' ').pop())}" as "${e.conf.split(' ').pop().match(/\d+$/)[0]} electron${e.conf.split(' ').pop().match(/\d+$/)[0] === '1' ? '' : 's'} in the ${e.conf.split(' ').pop().replace(/\d+$/, '')} subshell". The number in front is the shell, the letter (s, p, d or f) is the type of orbital, and the small number is how many electrons are in it.</p>
      <p>${esc(val.text)}</p>
      ${mn ? `<h2>Memory trick</h2><p>Find ${esc(e.n.toLowerCase())}'s word in ${mnemonicsFor(e).length > 1 ? 'these lines' : 'this line'}. Each word starts with an element's symbol, in table order.</p><div class="mns">${mn}</div>` : ''}
      <h2>Properties in everyday terms</h2>
      ${physicalHtml(e, esc)}
      <h2>Where you meet ${esc(e.n.toLowerCase())}</h2>
      <p>${esc(e.use)}</p>
      <p><strong>Fun fact:</strong> ${esc(e.fact)}</p>
      <p class="share-row"><a class="btn-ghost btn-wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${e.n} (${e.s}), element ${e.z}: ${e.fact} More: https://numnesthub.com${urlOf(e)}`)}">${WA_ICON}Share this fact on WhatsApp</a></p>
      <h2>Discovery and name</h2>
      <p>${/ancient|prehistory|antiquity/i.test(e.yr + e.by) ? `${esc(e.n)} has been known since ancient times${e.z === 30 ? '. ' + esc(e.by) + '.' : ', long before anyone knew what an element was.'}` : `${esc(e.n)} was discovered in ${esc(e.yr)} (${esc(e.by)}).`}${e.lat ? ` Its symbol ${e.s} comes from its Latin name, <em>${e.lat}</em>, which is why it does not match the English name.` : ''}</p>
      ${e.rad ? `<p class="note">${esc(e.n)} is radioactive: it has no stable isotopes.</p>` : ''}
      <h2>Frequently asked questions</h2>
      <div class="faqs">${faq.map(([q, ans]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(ans)}</p></details>`).join('')}</div>
    </article>
    <nav class="el-nav" aria-label="Previous and next element">
      ${prev ? `<a class="card" href="${urlOf(prev)}"><small>← Element ${prev.z}</small><strong>${esc(prev.n)}</strong></a>` : '<span></span>'}
      ${next ? `<a class="card" href="${urlOf(next)}"><small>Element ${next.z} →</small><strong>${esc(next.n)}</strong></a>` : '<span></span>'}
    </nav>
  </div>
  <aside class="sidebar">
    <a class="card side-card pt-promo" href="${BASE}">${icon('atom')}<div><strong>Interactive periodic table</strong><span>See trends light up, and play the quick games.</span></div></a>
    <div class="card side-card"><h2>${e.g ? `Group ${e.g}` : esc(cat.plural)}</h2><ul class="side-el">${groupMates.map((x) => `<li><a href="${urlOf(x)}"><span class="mini-sym c-${x.c}">${x.s}</span>${esc(x.n)}</a></li>`).join('')}</ul></div>
    ${adSlot('ad-side')}
    <div class="card side-card"><h2>Calculators</h2><ul class="side-links"><li><a href="/tools/percentage/">${icon('percent')}<span>Percentage</span></a></li><li><a href="/tools/gpa/">${icon('percent')}<span>GPA</span></a></li><li><a href="/calculators/">${icon('percent')}<span>All calculators</span></a></li></ul></div>
    ${adSlot('ad-side ad-sticky')}
  </aside>
</div>`;
  const path = urlOf(e);
  const title = [`${e.n} (${e.s}): Atomic Number ${e.z}, Uses & Electron Configuration`, `${e.n} (${e.s}): Atomic Number ${e.z}, Facts & Uses`].find((t) => t.length <= 62) || `${e.n} (${e.s}): Element ${e.z} Facts`;
  let desc = `${e.n} (${e.s}) is element ${e.z}, ${article(cat.name)} ${cat.name.toLowerCase()}. Electron configuration ${e.conf}, ${val.n} valence electron${val.n === 1 ? '' : 's'}, uses, properties and an easy memory trick.`;
  if (desc.length > 158) desc = desc.slice(0, 155).replace(/,?\s+\S*$/, '') + '…';
  const jsonld = [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, ans]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: ans } })) }];
  write(path, layout({ path, title, desc, body, page: 'science', head: '<link rel="stylesheet" href="/assets/ptable.css?v=__V__"><script type="module" src="/assets/ptable-el.js?v=__V__"></script>', crumbs: [['Science', BASE], ['Periodic Table', BASE], [e.n, path]].filter((c, i) => i !== 0), jsonld }));
}

// ---------- the interactive table page ----------
function tablePage({ layout, write, icon, esc, adSlot }) {
  const modes = [['cat', 'Families'], ['state', 'Solid · Liquid · Gas'], ['block', 'Blocks'], ['r', 'Atom size'], ['en', 'Electronegativity'], ['ie', 'Ionisation energy'], ['mp', 'Melting point'], ['d', 'Density']];
  const tricks = [
    ['trend', 'One rule for every trend: F vs Fr', 'Atom <b>size</b> grows towards <b>francium</b> (bottom-left). Almost everything else, such as electronegativity and ionisation energy, grows towards <b>fluorine</b> (top-right). Across a row, more protons pull the same shells tighter. Down a group, each row adds a shell.', 'r'],
    ['easy', 'Low ionisation energy means easy', 'Ionisation energy is the energy needed to pull an electron off. A <b>low</b> value means the electron comes off <b>easily</b>, like a loose tooth. That is why the alkali metals, with the lowest values, react so wildly.', 'ie'],
    ['order', 'Sorted by protons, not mass', 'The table runs in order of atomic number (protons). Look at argon and potassium, cobalt and nickel, or tellurium and iodine: in each pair the first is <b>heavier</b> but still comes first.', 'swapped'],
    ['shells', 'Row = shells, column = outer electrons', 'The row number tells you how many electron shells an atom has. For groups 1, 2 and 13 to 18, the last digit of the group number is its number of outer electrons: chlorine is in group 17, so it has 7.', null],
    ['stairs', 'The metal staircase', 'Draw a staircase from boron down to astatine. Metals sit on the left, nonmetals on the right, and the metalloids sit right on the steps.', 'staircase'],
    ['seven', 'HOFBrINCl: the 7 that travel in pairs', 'Seven elements exist as two-atom molecules (H₂, O₂, F₂, Br₂, I₂, N₂, Cl₂). Say it "Hof-Brinkle". Bonus: apart from hydrogen they form a big number <b>7</b> on the table, starting at element 7.', 'diatomic'],
    ['liquids', 'Only two liquids', 'At room temperature only mercury (a metal) and bromine (a nonmetal) are liquid. Eleven are gases: H, N, O, F, Cl and the six noble gases. Everything else is solid.', 'liquids'],
    ['latin', '11 symbols from Latin', 'Na (natrium), K (kalium), Fe (ferrum), Cu (cuprum), Ag (argentum), Sn (stannum), Sb (stibium), W (wolfram), Au (aurum), Hg (hydrargyrum) and Pb (plumbum). Learn these 11 and every other symbol makes sense from the English name.', 'latin'],
  ];
  const mnemonics = MNEMONICS.map((m) => `<div class="mn" data-syms="${m.syms.join(' ')}"><p class="mn-t">${esc(m.title)}</p><p class="mn-line">${esc(m.line)}</p><p class="mn-key">${m.syms.join(' · ')}</p>${m.alt ? `<p class="mn-alt">${esc(m.alt)}</p>` : ''}<button type="button" class="btn-ghost mn-show" data-show="${m.syms.join(' ')}">Show on table</button></div>`).join('');
  const faq = [
    ['How is the periodic table arranged?', 'Elements are placed in order of atomic number (the number of protons). Rows are called periods and show how many electron shells an atom has. Columns are called groups, and elements in a group have the same number of outer electrons, so they react in similar ways.'],
    ['Why are two rows separated at the bottom?', 'The lanthanides and actinides (the f-block) really belong inside periods 6 and 7. Printing them inside would make the table 32 columns wide, so they are pulled out underneath to keep it readable.'],
    ['What is the easiest way to remember periodic trends?', 'Remember "F vs Fr". Atomic size increases towards francium in the bottom-left corner. Electronegativity, ionisation energy and nonmetal character increase towards fluorine in the top-right corner.'],
    ['How many elements are there?', 'There are 118 confirmed elements. Elements 1 to 94 occur in nature (some only in traces); the rest have been made in laboratories, the heaviest only a few atoms at a time.'],
    ['What are valence electrons?', 'Valence electrons are the electrons in an atom\'s outermost shell. They take part in bonding. For main-group elements you can read the number from the group: group 1 has 1, group 2 has 2, and groups 13 to 18 have 3 to 8.'],
    ['Is the data on this periodic table accurate?', 'Values are standard reference figures (atomic masses, melting and boiling points, densities, Pauling electronegativity and first ionisation energies). Sources differ slightly for some elements, and properties of the heaviest elements are unknown or predicted, which we mark clearly.'],
  ];
  const body = `
<div class="pt-page">
  <div class="pt-head">
    <h1>Interactive Periodic Table</h1>
    <p class="lead">Tap any element to see what makes it tick. Switch the colours to watch the trends light up, then test yourself with three quick games.</p>
  </div>
  <section class="card pt-card" aria-label="Periodic table">
    <div class="pt-toolbar">
      <div class="chips pt-modes" role="group" aria-label="Colour the table by">${modes.map(([k, l], i) => `<button type="button" class="chip${i ? '' : ' is-on'}" data-mode="${k}" aria-pressed="${i ? 'false' : 'true'}">${l}</button>`).join('')}</div>
      <button type="button" class="chip pt-fx-toggle" aria-pressed="true" hidden>✨ Effects on</button><label class="pt-find">${icon('search')}<span class="sr">Find an element</span><input type="search" placeholder="Find an element" autocomplete="off" enterkeyhint="go"></label>
    </div>
    <div class="pt-explain" aria-live="polite"><p>Colours show <b>families</b>. Elements in the same column (group) behave alike because they have the same number of outer electrons.</p></div>
    <div class="pt-scroll">
      <div class="pt-grid" data-mode="cat">
        ${tableCells(esc)}
        <div class="pt-feature"><div class="pt-welcome"><p class="pt-hint">Tap an element</p><p>Each box shows the <b>atomic number</b> (protons), the <b>symbol</b> and the <b>name</b>. Try the colour buttons above to see the trends.</p></div></div>
      </div>
    </div>
    <div class="pt-legend"></div>
    <p class="pt-swipe">Swipe sideways to see the whole table</p>
  </section>

  <section class="pt-section" aria-labelledby="tricks-h">
    <h2 id="tricks-h">8 tricks that make the table click</h2>
    <p class="lead">Built around the things students most often find confusing. Tap <b>Show me</b> to see each one on the table.</p>
    <div class="pt-tricks">${tricks.map(([k, t, txt, show], i) => `<div class="card trick"><span class="trick-n">${i + 1}</span><h3>${t}</h3><p>${txt}</p>${show ? `<button type="button" class="btn-ghost" data-trick="${show}">Show me</button>` : ''}</div>`).join('')}</div>
  </section>

  <section class="card pt-games" id="games" aria-labelledby="games-h">
    <div class="games-head"><h2 id="games-h">Quick games</h2><p>A minute a day beats an hour of cramming.</p></div>
    <div class="chips game-tabs" role="tablist">
      <button type="button" class="chip is-on" data-game="find" role="tab" aria-selected="true">Find it!</button>
      <button type="button" class="chip" data-game="symbol" role="tab" aria-selected="false">Symbol sprint</button>
      <button type="button" class="chip" data-game="duel" role="tab" aria-selected="false">Trend duel</button>
    </div>
    <div class="game-body" aria-live="polite"><noscript><p>Please enable JavaScript to play.</p></noscript></div>
  </section>

  ${adSlot('ad-wide')}

  <section class="card pt-mnemonics" aria-labelledby="mn-h">
    <h2 id="mn-h">Mnemonics for every main group</h2>
    <p>Each word starts with an element's symbol, top to bottom. Say them out loud a few times; silly sentences stick best.</p>
    <div class="mns">${mnemonics}</div>
  </section>

  <article class="prose card">
    <h2>How to read the periodic table</h2>
    <p>Every box is one element. The small number is the <strong>atomic number</strong>: the number of protons in the nucleus. It is the element's identity: any atom with 6 protons is carbon, no matter what. The one- or two-letter code is the <strong>symbol</strong>, and on element pages you will also see the <strong>atomic mass</strong>, the average mass of the atom in atomic mass units.</p>
    <p>A common mistake is to think the table is sorted by mass. It is sorted by atomic number. Mendeleev himself swapped tellurium and iodine to keep elements with similar behaviour in the same column, decades before anyone knew about protons.</p>
    <h2>Periods and groups</h2>
    <p>The seven <strong>rows</strong> are called periods. Each new row starts a new electron shell, so the row number tells you how many shells an atom uses. The 18 <strong>columns</strong> are called groups. Atoms in the same group have the same number of outer electrons, and outer electrons decide how an element reacts. That is why lithium, sodium and potassium (group 1) all fizz in water, and why helium, neon and argon (group 18) hardly react at all.</p>
    <h2>Periodic trends, explained simply</h2>
    <p><strong>Atomic radius</strong> (size) increases down a group, because each row adds a shell, and decreases across a period, because each step adds a proton that pulls the same shells in tighter. <strong>Ionisation energy</strong>, the energy to remove the outermost electron, does the opposite: it is highest at the top right (helium and fluorine) and lowest at the bottom left (caesium and francium). <strong>Electronegativity</strong>, how strongly an atom pulls on electrons in a bond, also rises towards fluorine.</p>
    <p>So you only need one picture: <em>size points to francium; almost everything else points to fluorine</em>. Use the "Atom size", "Electronegativity" and "Ionisation energy" buttons on the table above to see it happen.</p>
    <h2>The s, p, d and f blocks</h2>
    <p>The table's odd shape comes from the way electrons fill orbitals. Groups 1 and 2 are the <strong>s-block</strong> (2 columns, because an s subshell holds 2 electrons). Groups 13 to 18 are the <strong>p-block</strong> (6 columns). The transition metals are the <strong>d-block</strong> (10 columns), and the two rows underneath are the <strong>f-block</strong> (14 columns). Helium sits above the noble gases even though it is an s-block element, because it behaves like them.</p>
    <h2>Metals, nonmetals and metalloids</h2>
    <p>About three quarters of the elements are metals: shiny, good conductors, and keen to lose electrons. Nonmetals sit at the top right and tend to gain or share electrons. Between them, along the staircase from boron to astatine, are the metalloids such as silicon and germanium. They conduct a little, which is exactly what makes them useful in computer chips.</p>
    <h2>Frequently asked questions</h2>
    <div class="faqs">${faq.map(([q, ans]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(ans)}</p></details>`).join('')}</div>
  </article>

  <section class="card pt-az" aria-labelledby="az-h">
    <h2 id="az-h">All 118 elements</h2>
    <ul>${ELEMENTS.map((e) => `<li><a href="${urlOf(e)}"><span class="mini-sym c-${e.c}">${e.s}</span>${esc(e.n)}</a></li>`).join('')}</ul>
  </section>
  ${adSlot('ad-wide')}
</div>`;
  const jsonld = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Interactive Periodic Table', url: 'https://numnesthub.com' + BASE, applicationCategory: 'EducationalApplication', operatingSystem: 'Any', description: 'Interactive periodic table with trend views, memory tricks and games for all 118 elements.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, ans]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: ans } })) },
  ];
  write(BASE, layout({
    path: BASE, page: 'science', title: 'Interactive Periodic Table: Trends, Tricks & Games | NumNestHub',
    desc: 'A free interactive periodic table for students: tap any of the 118 elements, see trends light up, learn easy memory tricks and test yourself with quick games.',
    crumbs: [['Periodic Table', BASE]], jsonld, body, image: '/assets/og-ptable.png',
    head: '<link rel="stylesheet" href="/assets/ptable.css?v=__V__"><script type="module" src="/assets/ptable.js?v=__V__"></script>',
  }));
}

export function buildPeriodicTable(helpers) {
  tablePage(helpers);
  for (const e of ELEMENTS) elementPage(e, helpers);
  return ELEMENTS.length + 1;
}
export { TRICK_SETS, slugOf, bySym };
