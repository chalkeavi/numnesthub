// Shared by the page builder (Node) and the browser: categories, mnemonics, tricks and small helpers.
export const CATS = {
  alkali: { name: 'Alkali metal', plural: 'Alkali metals', blurb: 'Soft, shiny metals with one outer electron that they give away very easily. They react with water, more violently the further down the group you go.' },
  alkaline: { name: 'Alkaline earth metal', plural: 'Alkaline earth metals', blurb: 'Two outer electrons to give away. Reactive, but calmer than group 1. Calcium and magnesium are the famous ones.' },
  transition: { name: 'Transition metal', plural: 'Transition metals', blurb: 'The classic hard, shiny metals such as iron, copper and gold. Many form coloured compounds and make good catalysts.' },
  post: { name: 'Post-transition metal', plural: 'Post-transition metals', blurb: 'Softer metals just right of the transition block, such as aluminium, tin and lead.' },
  metalloid: { name: 'Metalloid', plural: 'Metalloids', blurb: 'They sit on the "staircase" between metals and nonmetals and behave partly like each. Many are semiconductors.' },
  nonmetal: { name: 'Nonmetal', plural: 'Nonmetals', blurb: 'Dull or gassy, and poor conductors. They gain or share electrons. Life is built mostly from these.' },
  halogen: { name: 'Halogen', plural: 'Halogens', blurb: 'Group 17. One electron short of a full shell, so they grab electrons fiercely. "Halogen" means "salt-maker".' },
  noble: { name: 'Noble gas', plural: 'Noble gases', blurb: 'Group 18. A full outer shell, so they hardly react at all.' },
  lanthanide: { name: 'Lanthanide', plural: 'Lanthanides', blurb: 'The "rare earths" in the first f-block row. Very alike, and vital for magnets, screens and lasers.' },
  actinide: { name: 'Actinide', plural: 'Actinides', blurb: 'The second f-block row. All radioactive, including the nuclear fuels uranium and plutonium.' },
};

export const slugOf = (e) => e.n.toLowerCase();
export const urlOf = (e) => `/science/periodic-table/${slugOf(e)}/`;
export const toC = (k) => k - 273.15;
export const fmtNum = (n, dp = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: dp, minimumFractionDigits: 0 });
export const fmtTemp = (k) => (k == null ? null : `${fmtNum(Math.round(toC(k)))} °C`);
export const isGas = (e) => e.ph === 'gas';
export const fmtDensity = (e) => (e.d == null ? null : isGas(e) ? `${fmtNum(e.d, 4)} g/L` : `${fmtNum(e.d, 3)} g/cm³`);

// State at a temperature in kelvin (null when unknown)
export function stateAt(e, k) {
  if (e.mp == null) return null;
  if (k < e.mp) return 'solid';
  if (e.sub) return 'gas'; // carbon and arsenic skip the liquid stage
  if (e.bp == null) return null;
  return k < e.bp ? 'liquid' : 'gas';
}

// Outer-shell (valence) electrons explained simply
export function valence(e) {
  const outer = e.sh[e.sh.length - 1];
  if (e.z === 2) return { n: 2, text: 'Helium has 2 outer electrons. That is a full first shell, which is why it behaves like the other noble gases.' };
  if (e.g === 18) return { n: 8, text: `${e.n} has 8 outer electrons: a full outer shell, so it hardly reacts.` };
  if (e.g === 1 || e.g === 2) return { n: e.g, text: `${e.n} has ${e.g} outer (valence) electron${e.g > 1 ? 's' : ''}. Quick rule: in group ${e.g}, the group number is the number of outer electrons.` };
  if (e.g >= 13 && e.g <= 17) return { n: e.g - 10, text: `${e.n} has ${e.g - 10} outer (valence) electrons. Quick rule: for groups 13 to 18, take the last digit of the group number (group ${e.g} → ${e.g - 10}).` };
  if (e.b === 'd') return { n: outer, text: `${e.n} has ${outer} electron${outer > 1 ? 's' : ''} in its outermost shell, but as a transition metal its inner d electrons can also join in reactions, so "valence electrons" is less clear-cut than for main-group elements.` };
  return { n: outer, text: `${e.n} has ${outer} electron${outer > 1 ? 's' : ''} in its outermost shell. Its inner f and d electrons also take part in bonding, so most of its compounds use 3 electrons (a +3 charge).` };
}

// Group mnemonics: [line, symbols that each word stands for]
export const MNEMONICS = [
  { key: 'first20', title: 'First 20 elements', line: 'Happy Henry Likes Beans But Can\'t Name Our Food. Nellie\'s Nanny Might Also Sing Popular Songs, Clapping And Kicking Cans.', syms: ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca'] },
  { key: 'g1', group: 1, title: 'Group 1 (alkali metals)', line: 'Hi Little Nasty Kids, Rub Cats\' Fur', syms: ['H', 'Li', 'Na', 'K', 'Rb', 'Cs', 'Fr'] },
  { key: 'g2', group: 2, title: 'Group 2 (alkaline earth metals)', line: 'Beta Mange Car Scooter, Baap Raazi', alt: 'Hinglish favourite: "Son asks for a car and scooter, dad agrees". English version: Beer Mugs Can Smash Bar Rooms.', syms: ['Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Ra'] },
  { key: 'g13', group: 13, title: 'Group 13 (boron group)', line: 'Big Ali Gave Indian Tea Nicely', syms: ['B', 'Al', 'Ga', 'In', 'Tl', 'Nh'] },
  { key: 'g14', group: 14, title: 'Group 14 (carbon group)', line: 'Can Silly Germans Snap Pencils Fast?', syms: ['C', 'Si', 'Ge', 'Sn', 'Pb', 'Fl'] },
  { key: 'g15', group: 15, title: 'Group 15 (nitrogen group)', line: 'Naughty Puppies Ask Sly Birds Many questions', syms: ['N', 'P', 'As', 'Sb', 'Bi', 'Mc'] },
  { key: 'g16', group: 16, title: 'Group 16 (oxygen group)', line: 'Old Sailors Seldom Tell Polite Lies', syms: ['O', 'S', 'Se', 'Te', 'Po', 'Lv'] },
  { key: 'g17', group: 17, title: 'Group 17 (halogens)', line: 'Funny Clowns Bring Ice-cream At Teatime', syms: ['F', 'Cl', 'Br', 'I', 'At', 'Ts'] },
  { key: 'g18', group: 18, title: 'Group 18 (noble gases)', line: 'He Never Arrived; Kris eXpected Rain, Obviously', syms: ['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn', 'Og'] },
  { key: 'd4', title: 'First transition row (period 4)', line: 'Scary Tiny Vicious Creatures Make Fearsome Cobras Nibble Cute Zebras', syms: ['Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn'] },
];
// Words of a mnemonic line, ignoring the trailing extra word(s) in g15 ("questions")
export const mnemonicWords = (m) => m.line.match(/[A-Za-z'’-]+/g).slice(0, m.syms.length);

// Mnemonics that include this element, with the matching word index
export function mnemonicsFor(e) {
  return MNEMONICS.map((m) => ({ m, i: m.syms.indexOf(e.s) })).filter((x) => x.i >= 0);
}

// Bohr-style shell diagram as an SVG string (animated by CSS)
export function shellsSvg(e, size = 220) {
  const c = size / 2; const n = e.sh.length; const max = c - 8; const min = Math.min(28, size * 0.14);
  const step = n > 1 ? (max - min) / (n - 1) : 0;
  let rings = '';
  e.sh.forEach((count, i) => {
    const r = n === 1 ? (min + max) / 2 : min + step * i;
    const dot = Math.max(2.2, Math.min(4.2, size / 60));
    let dots = '';
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 - Math.PI / 2;
      dots += `<circle cx="${(c + r * Math.cos(a)).toFixed(1)}" cy="${(c + r * Math.sin(a)).toFixed(1)}" r="${dot}"/>`;
    }
    rings += `<g class="shell" style="--s:${8 + i * 5}s;--dir:${i % 2 ? -1 : 1}"><circle class="orbit" cx="${c}" cy="${c}" r="${r.toFixed(1)}"/><g class="e">${dots}</g></g>`;
  });
  return `<svg class="shells" viewBox="0 0 ${size} ${size}" role="img" aria-label="${e.n} electron shells: ${e.sh.join(', ')}">${rings}<circle class="nucleus" cx="${c}" cy="${c}" r="${min * 0.62}"/><text x="${c}" y="${c}" class="nuc-t">${e.z}+</text></svg>`;
}

// Elements highlighted by the "tricks" cards
export const TRICK_SETS = {
  diatomic: ['H', 'N', 'O', 'F', 'Cl', 'Br', 'I'],
  staircase: ['B', 'Si', 'Ge', 'As', 'Sb', 'Te', 'At'],
  liquids: ['Br', 'Hg'],
  gases: ['H', 'N', 'O', 'F', 'Cl', 'He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn'],
  latin: ['Na', 'K', 'Fe', 'Cu', 'Ag', 'Sn', 'Sb', 'W', 'Au', 'Hg', 'Pb'],
  swapped: ['Ar', 'K', 'Co', 'Ni', 'Te', 'I'],
};
