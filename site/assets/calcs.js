// NumNestHub calculator registry.
// Shared by the browser (assets/app.js) and the static page generator (scripts/build.mjs).
// Each calculator: slug, cat, name, short, icon, anim, fields, compute(v, f), content.
import { MORE_CALCS, MORE_ICONS } from './calcs-more.js';

export const CATEGORIES = {
  finance: { name: 'Finance', blurb: 'Loans, savings, investing and everyday money maths.' },
  fitness: { name: 'Health & Fitness', blurb: 'Body measurements, nutrition and wellbeing estimates.' },
  tools: { name: 'Everyday Tools', blurb: 'Percentages, grades, dates and quick maths.' },
};

// 24x24 stroke icons (hand-drawn paths)
export const ICONS = {
  growth: '<path d="M3 20h18"/><path d="M5 16l4-4 3 3 7-7"/><path d="M15 8h4v4"/>',
  loan: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v.01M18 15v.01"/>',
  house: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
  sip: '<path d="M12 3c3 4 5 6.5 5 9a5 5 0 0 1-10 0c0-2.5 2-5 5-9z"/><path d="M10 13a2 2 0 0 0 2 2"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v2"/>',
  coins: '<ellipse cx="9" cy="7" rx="5" ry="2.5"/><path d="M4 7v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V7"/><path d="M10 15.5c.6 1.2 2.6 2 5 2 2.8 0 5-1.1 5-2.5v-4c0-1.4-2.2-2.5-5-2.5"/>',
  rocket: '<path d="M12 15l-3-3c1-4 4-8 10-9-1 6-5 9-9 10z"/><path d="M9 12l-4 1-2 3 4 1M12 15l-1 4 3 2 1-4"/><circle cx="15" cy="9" r="1.5"/>',
  tip: '<path d="M4 4h16v16l-3-2-3 2-2-2-2 2-3-2-3 2z"/><path d="M8 9h8M8 13h5"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  wallet: '<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1z"/><path d="M4 7l11-3v3"/><circle cx="16" cy="13.5" r="1.2"/>',
  receipt: '<path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  scale: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9a5 5 0 0 1 8 0"/><path d="M12 9l1.5-2"/>',
  flame: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/>',
  tape: '<circle cx="9" cy="12" r="6"/><circle cx="9" cy="12" r="1.5"/><path d="M15 12h6v4h-6"/><path d="M18 12v2"/>',
  drop: '<path d="M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  percent: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/><path d="M22 9v6"/>',
  cake: '<path d="M4 20h16v-7H4z"/><path d="M4 15c2 1.5 4 1.5 5.3 0 1.4 1.5 4 1.5 5.4 0 1.3 1.5 3.3 1.5 5.3 0"/><path d="M12 13V9"/><path d="M12 6.5c.8-.8.8-1.7 0-2.5-.8.8-.8 1.7 0 2.5z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2"/>',
  interest: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  group: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M15 14.5c2.8-.6 6 1 6 4.5"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  atom: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
};

const yearsOpts = (arr) => arr.map((y) => [y, `${y} years`]);
const FREQ = [[1, 'Yearly'], [2, 'Half-yearly'], [4, 'Quarterly'], [12, 'Monthly'], [365, 'Daily']];
const today = () => new Date().toISOString().slice(0, 10);
const parseDate = (s) => { const [y, m, d] = String(s || '').split('-').map(Number); return y ? new Date(Date.UTC(y, m - 1, d)) : null; };
const DAY = 86400000;
const fmtDate = (d) => d.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

function amortize(P, annualRate, months) {
  const r = annualRate / 1200;
  const emi = r === 0 ? P / months : (P * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  let bal = P; const years = [];
  let yp = 0, yi = 0;
  for (let m = 1; m <= months; m++) {
    const int = bal * r; const prin = emi - int; bal = Math.max(0, bal - prin);
    yp += prin; yi += int;
    if (m % 12 === 0 || m === months) { years.push([Math.ceil(m / 12), yp, yi, bal]); yp = 0; yi = 0; }
  }
  return { emi, total: emi * months, interest: emi * months - P, years };
}

export const CALCS = [
  // ───────────────────────────── FINANCE ─────────────────────────────
  {
    slug: 'compound-interest', cat: 'finance', icon: 'growth', anim: 'grow',
    name: 'Compound Interest Calculator', short: 'Compound Interest',
    desc: 'Free compound interest calculator with monthly contributions, compounding frequency, a principal vs. interest breakdown and a year-by-year growth table.',
    fields: [
      { id: 'p', label: 'Initial investment', type: 'number', unit: 'money', value: 10000, min: 0, max: 1000000, step: 500, slider: true },
      { id: 'pmt', label: 'Monthly contribution', type: 'number', unit: 'money', value: 200, min: 0, max: 20000, step: 50, slider: true },
      { id: 'r', label: 'Annual interest rate', type: 'number', suffix: '%', value: 7, min: 0, max: 30, step: 0.1, slider: true, presets: [5, 7, 10, 12] },
      { id: 't', label: 'Time period', type: 'number', suffix: 'years', value: 10, min: 1, max: 50, step: 1, slider: true },
      { id: 'n', label: 'Compounding frequency', type: 'select', value: 12, options: FREQ },
    ],
    compute(v, f) {
      const n = v.n || 12; const rm = Math.pow(1 + v.r / 100 / n, n / 12) - 1;
      let bal = v.p, contrib = v.p; const rows = [];
      for (let y = 1; y <= v.t; y++) {
        const start = bal;
        for (let m = 0; m < 12; m++) { bal = bal * (1 + rm) + v.pmt; contrib += v.pmt; }
        rows.push([y, f.money(contrib), f.money(bal - start - v.pmt * 12), f.money(bal - contrib), f.money(bal)]);
      }
      const interest = bal - contrib;
      return {
        main: { label: `Future value after ${v.t} years`, value: f.money(bal) },
        items: [
          { label: 'Total contributed', value: f.money(contrib) },
          { label: 'Total interest earned', value: f.money(interest) },
          { label: 'Growth multiple', value: `${f.num(contrib ? bal / contrib : 0, 2)}×` },
        ],
        bar: [{ label: 'Principal & contributions', value: contrib }, { label: 'Interest', value: interest }],
        table: { title: 'Year-by-year growth', head: ['Year', 'Total contributed', 'Interest this year', 'Total interest', 'Balance'], rows },
      };
    },
    content: {
      intro: `<p>Compound interest is interest earned on your interest. Instead of growing in a straight line, your money grows on an ever-larger base, which is why time in the market matters more than almost anything else. Use the calculator above to see how a starting amount, regular monthly contributions and your expected return combine over the years.</p>`,
      how: `<p>Each compounding period, the interest earned is added to your balance. The next period's interest is then calculated on that new, larger balance. With a 7% annual return, $10,000 earns $700 in year one, but about $1,302 in year ten, because by then the base has nearly doubled.</p>
<p>Three levers control the result: the <strong>rate</strong> (higher returns accelerate growth), the <strong>time</strong> (the curve steepens the longer you wait) and the <strong>contributions</strong> (regular deposits give compounding more to work with). Compounding frequency matters too, but less than most people expect: moving from yearly to monthly compounding at 7% raises the effective annual rate only from 7.00% to about 7.23%.</p>
<p>A handy shortcut is the <strong>Rule of 72</strong>: divide 72 by your interest rate to estimate how many years it takes to double your money. At 8%, money doubles in roughly 9 years; at 6%, roughly 12.</p>`,
      formula: `<p>For a lump sum without contributions:</p><p class="formula">A = P × (1 + r/n)<sup>n·t</sup></p>
<ul><li><strong>A</strong>: final amount</li><li><strong>P</strong>: principal (starting amount)</li><li><strong>r</strong>: annual interest rate as a decimal (7% = 0.07)</li><li><strong>n</strong>: compounding periods per year (12 for monthly)</li><li><strong>t</strong>: number of years</li></ul>
<p>With a monthly contribution <em>PMT</em>, the future value of the contributions is added: <span class="formula-inline">PMT × [((1 + i)<sup>m</sup> − 1) / i]</span>, where <em>i</em> is the effective monthly rate and <em>m</em> the number of months. This calculator simulates every month so it handles any compounding frequency exactly.</p>`,
      example: `<p>You invest <strong>$10,000</strong> at <strong>7%</strong> per year, compounded monthly, for <strong>10 years</strong>, with no further deposits.</p>
<ol><li>Monthly rate: 0.07 ÷ 12 = 0.005833</li><li>Number of periods: 12 × 10 = 120</li><li>Growth factor: (1.005833)<sup>120</sup> ≈ 2.0097</li><li>Final amount: $10,000 × 2.0097 ≈ <strong>$20,097</strong></li></ol>
<p>That is $10,097 of interest, more than the original deposit. Add $200 a month and the balance grows to roughly <strong>$54,700</strong>, of which $34,000 is what you put in and about $20,700 is interest.</p>`,
      faqs: [
        ['What is the difference between simple and compound interest?', 'Simple interest is calculated only on the original principal, so it grows in a straight line. Compound interest is calculated on the principal plus all interest already earned, so it grows exponentially. Over long periods the gap becomes very large.'],
        ['How often should interest compound?', 'More frequent compounding gives a slightly higher return, but the difference between monthly and daily compounding is tiny. The interest rate and the length of time have a far bigger effect.'],
        ['What rate of return should I use?', 'Use a conservative figure. Savings accounts and fixed deposits pay a known rate. For diversified stock funds, many planners use 6–8% before inflation, but returns vary year to year and are never guaranteed.'],
        ['Does this include taxes or inflation?', 'No. The result is a nominal, pre-tax figure. To estimate real purchasing power, subtract the expected inflation rate from your return (for example, use 4% instead of 7% if inflation is around 3%).'],
      ],
    },
  },
  {
    slug: 'loan-emi', cat: 'finance', icon: 'loan', anim: 'stack',
    name: 'Loan EMI Calculator', short: 'Loan / EMI',
    desc: 'Calculate the monthly EMI for a personal, car or home loan, plus total interest and a yearly amortization schedule.',
    fields: [
      { id: 'p', label: 'Loan amount', type: 'number', unit: 'money', value: 500000, min: 1000, max: 10000000, step: 1000, slider: true },
      { id: 'r', label: 'Interest rate (yearly)', type: 'number', suffix: '%', value: 9.5, min: 0, max: 30, step: 0.05, slider: true, presets: [8.5, 10.5, 12, 14] },
      { id: 't', label: 'Tenure', type: 'number', suffix: 'years', value: 5, min: 1, max: 30, step: 1, slider: true },
    ],
    compute(v, f) {
      const a = amortize(v.p, v.r, Math.round(v.t * 12));
      return {
        main: { label: 'Monthly EMI', value: f.money(a.emi) },
        items: [{ label: 'Total interest', value: f.money(a.interest) }, { label: 'Total payment', value: f.money(a.total) }, { label: 'Number of EMIs', value: f.int(v.t * 12) }],
        bar: [{ label: 'Principal', value: v.p }, { label: 'Interest', value: a.interest }],
        table: { title: 'Yearly amortization', head: ['Year', 'Principal paid', 'Interest paid', 'Balance left'], rows: a.years.map(([y, p, i, b]) => [y, f.money(p), f.money(i), f.money(b)]) },
      };
    },
    content: {
      intro: `<p>An EMI (equated monthly instalment) is the fixed amount you pay your lender every month until a loan is repaid. Each EMI is part interest and part principal. Enter the loan amount, interest rate and tenure to see your EMI, the total interest you will pay, and how the balance falls year by year.</p>`,
      how: `<p>In the early months most of your EMI goes towards interest, because interest is charged on a large outstanding balance. As the balance falls, the interest portion shrinks and more of each EMI repays principal. You can see this shift in the amortization table.</p><p>A longer tenure lowers the EMI but raises total interest sharply. Paying even one extra EMI a year, or making a part-prepayment early in the loan, can cut years off a long loan.</p>`,
      formula: `<p class="formula">EMI = P × r × (1 + r)<sup>n</sup> / ((1 + r)<sup>n</sup> − 1)</p><ul><li><strong>P</strong>: loan amount</li><li><strong>r</strong>: monthly interest rate (annual rate ÷ 12 ÷ 100)</li><li><strong>n</strong>: number of monthly instalments</li></ul>`,
      example: `<p>A loan of <strong>₹5,00,000</strong> at <strong>9.5%</strong> for <strong>5 years</strong>: r = 9.5 ÷ 1200 = 0.0079167 and n = 60. The EMI works out to about <strong>₹10,501</strong>. Over 60 months you pay ₹6,30,060 in total, so the interest cost is about <strong>₹1,30,060</strong>.</p>`,
      faqs: [
        ['Does a lower EMI mean a cheaper loan?', 'Not necessarily. Stretching the tenure lowers the EMI but increases the total interest you pay. Compare the total payment, not just the monthly figure.'],
        ['Is processing fee included?', 'No. Processing fees, insurance and GST on fees are charged separately by lenders. Add them to the total cost when comparing offers.'],
        ['Is this for reducing balance or flat rate loans?', 'This calculator uses the reducing-balance method used by most banks for home, car and personal loans. Flat-rate loans charge interest on the original amount and are more expensive than the headline rate suggests.'],
      ],
    },
  },
  {
    slug: 'mortgage', cat: 'finance', icon: 'house', anim: 'bounce',
    name: 'Mortgage Calculator', short: 'Mortgage',
    desc: 'Estimate your monthly mortgage payment including principal, interest, property tax, insurance and HOA, with an amortization schedule.',
    fields: [
      { id: 'price', label: 'Home price', type: 'number', unit: 'money', value: 400000, min: 10000, max: 3000000, step: 5000, slider: true },
      { id: 'down', label: 'Down payment', type: 'number', suffix: '%', value: 20, min: 0, max: 90, step: 1, slider: true, presets: [5, 10, 20] },
      { id: 'r', label: 'Interest rate', type: 'number', suffix: '%', value: 6.5, min: 0, max: 15, step: 0.05, slider: true },
      { id: 't', label: 'Loan term', type: 'select', value: 30, options: yearsOpts([10, 15, 20, 25, 30]) },
      { id: 'tax', label: 'Property tax (yearly)', type: 'number', suffix: '%', value: 1.1, min: 0, max: 5, step: 0.05 },
      { id: 'ins', label: 'Home insurance (yearly)', type: 'number', unit: 'money', value: 1500, min: 0, step: 100 },
      { id: 'hoa', label: 'HOA fees (monthly)', type: 'number', unit: 'money', value: 0, min: 0, step: 10 },
    ],
    compute(v, f) {
      const loan = v.price * (1 - v.down / 100); const a = amortize(loan, v.r, v.t * 12);
      const tax = (v.price * v.tax) / 100 / 12; const ins = v.ins / 12; const total = a.emi + tax + ins + v.hoa;
      return {
        main: { label: 'Total monthly payment', value: f.money(total) },
        items: [{ label: 'Principal & interest', value: f.money(a.emi) }, { label: 'Property tax', value: f.money(tax) }, { label: 'Insurance + HOA', value: f.money(ins + v.hoa) }, { label: 'Loan amount', value: f.money(loan) }, { label: 'Total interest', value: f.money(a.interest) }],
        bar: [{ label: 'Principal', value: loan }, { label: 'Interest', value: a.interest }],
        table: { title: 'Amortization by year', head: ['Year', 'Principal', 'Interest', 'Balance'], rows: a.years.map(([y, p, i, b]) => [y, f.money(p), f.money(i), f.money(b)]) },
      };
    },
    content: {
      intro: `<p>Your real monthly housing cost is more than the loan payment. This mortgage calculator adds property tax, homeowners insurance and HOA dues to principal and interest (often called PITI) so you can see what a home will actually cost each month.</p>`,
      how: `<p>The loan amount is the home price minus your down payment. That amount is repaid in equal monthly payments over the term. Early payments are mostly interest; by the final years they are mostly principal. Property tax and insurance are usually collected monthly into an escrow account alongside the loan payment.</p><p>A down payment under 20% on a conventional loan usually triggers private mortgage insurance (PMI), typically 0.3–1.5% of the loan per year, which is not included above.</p>`,
      formula: `<p class="formula">M = L × r(1 + r)<sup>n</sup> / ((1 + r)<sup>n</sup> − 1)</p><p>where <strong>L</strong> is the loan amount, <strong>r</strong> the monthly rate and <strong>n</strong> the number of payments (30 years = 360). Monthly tax = home price × tax rate ÷ 12.</p>`,
      example: `<p>A <strong>$400,000</strong> home with <strong>20%</strong> down leaves a $320,000 loan. At <strong>6.5%</strong> over <strong>30 years</strong>, principal and interest is about <strong>$2,023</strong>. Add 1.1% property tax ($367/month) and $1,500/year insurance ($125/month) for a total near <strong>$2,515</strong> a month.</p>`,
      faqs: [
        ['How much house can I afford?', 'A common guideline is to keep total housing costs under about 28% of gross monthly income, and all debt payments under about 36%. Lenders use their own limits.'],
        ['15-year or 30-year mortgage?', 'A 15-year loan has higher monthly payments but usually a lower rate and far less total interest. A 30-year loan keeps payments lower and gives more flexibility.'],
        ['Does this include PMI or closing costs?', 'No. Closing costs (often 2–5% of the price) are paid upfront, and PMI is extra when the down payment is below 20% on most conventional loans.'],
      ],
    },
  },
  {
    slug: 'sip', cat: 'finance', icon: 'sip', anim: 'drip',
    name: 'SIP Calculator', short: 'SIP',
    desc: 'Estimate the future value of a monthly SIP in mutual funds, with optional yearly step-up, invested amount vs. returns and a yearly table.',
    fields: [
      { id: 'pmt', label: 'Monthly investment', type: 'number', unit: 'money', value: 5000, min: 100, max: 200000, step: 500, slider: true },
      { id: 'r', label: 'Expected return (yearly)', type: 'number', suffix: '%', value: 12, min: 1, max: 30, step: 0.5, slider: true, presets: [8, 10, 12, 15] },
      { id: 't', label: 'Time period', type: 'number', suffix: 'years', value: 10, min: 1, max: 40, step: 1, slider: true },
      { id: 'step', label: 'Annual step-up', type: 'number', suffix: '%', value: 0, min: 0, max: 50, step: 1, presets: [0, 5, 10] },
    ],
    compute(v, f) {
      const i = Math.pow(1 + v.r / 100, 1 / 12) - 1; let bal = 0, inv = 0, pmt = v.pmt; const rows = [];
      for (let y = 1; y <= v.t; y++) {
        for (let m = 0; m < 12; m++) { bal = (bal + pmt) * (1 + i); inv += pmt; }
        rows.push([y, f.money(pmt), f.money(inv), f.money(bal - inv), f.money(bal)]);
        pmt *= 1 + v.step / 100;
      }
      return {
        main: { label: 'Estimated value', value: f.money(bal) },
        items: [{ label: 'Total invested', value: f.money(inv) }, { label: 'Estimated returns', value: f.money(bal - inv) }],
        bar: [{ label: 'Invested', value: inv }, { label: 'Returns', value: bal - inv }],
        table: { title: 'Year-by-year', head: ['Year', 'Monthly SIP', 'Invested', 'Returns', 'Value'], rows },
      };
    },
    content: {
      intro: `<p>A SIP (systematic investment plan) invests a fixed amount in a mutual fund every month. Because each instalment compounds for a different length of time, SIPs reward patience. Use this calculator to estimate what your monthly SIP could grow to, and see the effect of increasing it every year with a step-up.</p>`,
      how: `<p>Each monthly instalment buys fund units and then grows at the fund's return until the end of the period. The first instalment compounds for the full term; the last one for just a month. Adding a yearly step-up (for example, raising your SIP 10% each year as your salary grows) has a surprisingly large impact on the final value.</p>`,
      formula: `<p class="formula">FV = P × [((1 + i)<sup>n</sup> − 1) / i] × (1 + i)</p><p><strong>P</strong> is the monthly investment, <strong>i</strong> the monthly rate and <strong>n</strong> the number of months. This calculator converts the annual return to an equivalent monthly rate and simulates each month, which also handles step-ups.</p>`,
      example: `<p>Investing <strong>₹5,000 a month</strong> for <strong>10 years</strong> at an expected <strong>12%</strong> a year: you invest ₹6,00,000 and the estimated value is about <strong>₹11.2 lakh</strong>. With a 10% annual step-up, you invest about ₹9.6 lakh and the value rises to roughly <strong>₹16.9 lakh</strong>.</p>`,
      faqs: [
        ['Are SIP returns guaranteed?', 'No. Mutual fund returns depend on market performance. The expected return is an assumption, so treat the result as an estimate and review it periodically.'],
        ['What return should I assume?', 'Many people use 10–12% for long-term equity funds and 6–8% for debt funds, but past performance does not guarantee future returns.'],
        ['SIP or lump sum?', 'A SIP spreads purchases over time (rupee cost averaging) and builds a habit. A lump sum invested early can do better in rising markets but carries timing risk.'],
      ],
    },
  },
  {
    slug: 'bhishi', cat: 'finance', icon: 'group', anim: 'coin',
    name: 'Bhishi / BC Committee Calculator', short: 'Bhishi / Committee',
    desc: 'Work out your Bhishi (BC / committee) payout, what you pay in, and whether your turn gains or loses compared with a recurring deposit.',
    fields: [
      { id: 'a', label: 'Monthly amount per member', type: 'number', unit: 'money', value: 2000, min: 100, max: 100000, step: 100, slider: true, presets: [1000, 2000, 5000] },
      { id: 'm', label: 'Number of members (= months)', type: 'number', suffix: 'members', value: 12, min: 2, max: 50, step: 1, slider: true },
      { id: 'k', label: 'Your turn (month you get the pool)', type: 'number', suffix: 'month', value: 3, min: 1, max: 50, step: 1, slider: true },
      { id: 'r', label: 'Compare with a deposit earning', type: 'number', suffix: '%', value: 7, min: 0, max: 15, step: 0.25, presets: [6, 7, 8] },
    ],
    compute(v, f) {
      const m = Math.max(2, Math.round(v.m)); const k = Math.min(m, Math.max(1, Math.round(v.k)));
      const pool = v.a * m; const i = Math.pow(1 + v.r / 100, 1 / 12) - 1;
      // Value of every cash flow at the end of the Bhishi: you pay at the start of each month, the pool is paid out in month k
      let fvPaid = 0; for (let t = 1; t <= m; t++) fvPaid += v.a * Math.pow(1 + i, m - t);
      const gain = pool * Math.pow(1 + i, m - k) - fvPaid;
      const early = m - k; const rows = []; let net = 0;
      for (let t = 1; t <= m; t++) { net += (t === k ? pool : 0) - v.a; rows.push([t, f.money(v.a), t === k ? f.money(pool) : '—', (net < 0 ? '−' : '') + f.money(Math.abs(net))]); }
      return {
        main: { label: `Your payout in month ${k} of ${m}`, value: f.money(pool), sub: gain >= 0 ? `About ${f.money(gain)} better than saving in a ${f.num(v.r)}% deposit` : `About ${f.money(-gain)} less than saving in a ${f.num(v.r)}% deposit`, tone: gain >= 0 ? 'good' : 'warn' },
        items: [
          { label: 'Total you pay in', value: f.money(pool) },
          early ? { label: 'Interest-free advance', value: f.money(v.a * early) } : { label: 'Saved before your payout', value: f.money(pool) },
          { label: `Paid up to month ${k}`, value: f.money(v.a * k) },
        ],
        bar: [{ label: `Paid by month ${k}`, value: v.a * k }, { label: 'Paid after your turn', value: v.a * early }],
        table: { title: 'Month-by-month', head: ['Month', 'You pay', 'You receive', 'Your position'], rows },
      };
    },
    content: {
      intro: `<p>A <strong>Bhishi</strong> (भिशी in Marathi), also called a <strong>BC</strong>, <strong>committee</strong> (कमेटी) or rotating savings group, is a group of friends, neighbours or colleagues who each pay the same amount every month. Each month one member takes the whole pool, usually by a lucky draw, until everyone has had a turn. This calculator shows what you pay, what you get, and whether your turn works out better or worse than putting the same money in a recurring deposit.</p><p>Running a Bhishi yourself? The free <a href="/bhishi/">NumNestHub Bhishi manager</a> keeps the member list, draw dates and monthly winners in one place, with an animated draw for the admin.</p>`,
      how: `<p>Everyone pays in exactly as much as they take out, so in plain rupees nobody gains or loses. What changes is <em>when</em> you get the money:</p>
<ul><li><strong>An early turn</strong> is like an interest-free loan. You receive the full pool before you have paid most of it in, then repay it month by month.</li><li><strong>A late turn</strong> is like a savings plan that pays no interest. You pay in for months and get your money back at the end, without the interest a bank deposit would have added.</li></ul>
<p>The calculator values every payment at the same point in time, the end of the Bhishi, using the deposit rate you enter. If the payout is worth more than your payments, your turn beat the deposit; if it is worth less, the deposit would have earned more. Members in the middle roughly break even.</p>`,
      formula: `<p class="formula">Pool = A × M</p><p class="formula">Gain = Pool × (1 + i)<sup>M − k</sup> − Σ<sub>t=1..M</sub> A × (1 + i)<sup>M − t</sup></p>
<ul><li><strong>A</strong>: monthly amount per member</li><li><strong>M</strong>: number of members, which is also the number of months</li><li><strong>k</strong>: the month you receive the pool</li><li><strong>i</strong>: monthly rate equivalent to the deposit rate you compare with</li></ul>
<p>Payments are assumed at the start of each month, with the draw in the same month. The interest-free advance is the part of the pool you receive before paying it in: A × (M − k).</p>`,
      example: `<p>Twelve members each pay <strong>₹2,000</strong> a month, so the pool is <strong>₹24,000</strong>. You win the draw in <strong>month 3</strong>.</p>
<ol><li>By month 3 you have paid ₹6,000 and you receive ₹24,000, an interest-free advance of <strong>₹18,000</strong>.</li><li>You keep paying ₹2,000 for the remaining 9 months, so in total you pay ₹24,000, exactly the pool.</li><li>Compared with a 7% recurring deposit, getting the money early is worth about <strong>₹490</strong> to you. The member who wins in month 12 is about ₹760 behind the same deposit.</li></ol>`,
      faqs: [
        ['What is a Bhishi?', 'A Bhishi is a rotating savings group. Members pay a fixed amount every month and one member takes the whole pool each month, usually chosen by a draw, until every member has received it once. It is known as Bhishi in Maharashtra and as BC or committee in North India.'],
        ['Is a Bhishi the same as a chit fund?', 'They work on the same idea. A chit fund is usually run by a registered company that runs an auction and keeps a fee. A Bhishi is usually an informal group of people who know each other, with a lucky draw and no fee.'],
        ['Who gains in a Bhishi?', 'In money terms nobody: everyone pays in what they take out. Early winners get the benefit of an interest-free loan; late winners give up the interest they could have earned. Many groups accept this because the draw decides fairly and it builds a saving habit.'],
        ['What if the group uses bidding instead of a draw?', 'In a bidding (auction) Bhishi, a member who wants the pool early accepts less than the full amount and the discount is shared among the others. This calculator covers the simple draw format where the winner gets the full pool.'],
        ['Is it legal to run a Bhishi?', 'Small informal savings groups among friends and family are common across India. Larger commercial schemes run as a business must be registered under the Chit Funds Act, 1982 and state rules. If in doubt, check your state\'s rules before collecting money from people you do not know.'],
        ['How do I keep track of who has won?', 'Use the free NumNestHub Bhishi manager: create the group, add members, and the admin runs the monthly draw from the app. Everyone can see the draw dates and past winners.'],
      ],
    },
  },
  {
    slug: 'fixed-deposit', cat: 'finance', icon: 'lock', anim: 'spin',
    name: 'Fixed Deposit (FD) Calculator', short: 'Fixed Deposit',
    desc: 'Calculate fixed deposit maturity value and interest earned for any rate, tenure and compounding frequency.',
    fields: [
      { id: 'p', label: 'Deposit amount', type: 'number', unit: 'money', value: 100000, min: 1000, max: 10000000, step: 1000, slider: true },
      { id: 'r', label: 'Interest rate', type: 'number', suffix: '%', value: 7, min: 1, max: 15, step: 0.05, slider: true, presets: [6.5, 7, 7.5, 8] },
      { id: 't', label: 'Tenure', type: 'number', suffix: 'years', value: 5, min: 0.25, max: 20, step: 0.25, slider: true },
      { id: 'n', label: 'Compounding', type: 'select', value: 4, options: FREQ.slice(0, 4) },
    ],
    compute(v, f) {
      const A = (t) => v.p * Math.pow(1 + v.r / 100 / v.n, v.n * t); const rows = [];
      for (let y = 1; y <= Math.ceil(v.t); y++) { const t = Math.min(y, v.t); rows.push([y, f.money(A(t) - v.p), f.money(A(t))]); }
      const m = A(v.t);
      return {
        main: { label: 'Maturity amount', value: f.money(m) },
        items: [{ label: 'Interest earned', value: f.money(m - v.p) }, { label: 'Effective annual yield', value: f.pct((Math.pow(1 + v.r / 100 / v.n, v.n) - 1) * 100, 2) }],
        bar: [{ label: 'Deposit', value: v.p }, { label: 'Interest', value: m - v.p }],
        table: { title: 'Growth by year', head: ['Year', 'Interest so far', 'Value'], rows },
      };
    },
    content: {
      intro: `<p>A fixed deposit locks your money with a bank for a set period at a guaranteed rate. Most Indian banks compound FD interest quarterly. Enter your deposit, rate and tenure to see the maturity amount and the effective yield.</p>`,
      how: `<p>With quarterly compounding, interest is added to your deposit every three months and earns interest itself afterwards. That makes the effective annual yield slightly higher than the quoted rate; 7% compounded quarterly is about 7.19% a year.</p><p>Senior citizens usually get an extra 0.25–0.50%. Interest is taxable at your slab rate, and banks deduct TDS above a threshold.</p>`,
      formula: `<p class="formula">A = P × (1 + r/n)<sup>n·t</sup></p><p><strong>P</strong> deposit, <strong>r</strong> annual rate (decimal), <strong>n</strong> compounding periods per year, <strong>t</strong> years.</p>`,
      example: `<p><strong>₹1,00,000</strong> at <strong>7%</strong> for <strong>5 years</strong>, compounded quarterly: A = 1,00,000 × (1 + 0.07/4)<sup>20</sup> ≈ <strong>₹1,41,478</strong>, so you earn about ₹41,478 in interest.</p>`,
      faqs: [
        ['Is FD interest taxable?', 'Yes. FD interest is added to your income and taxed at your slab rate. Tax-saver FDs (5-year lock-in) qualify for a deduction under Section 80C in the old tax regime.'],
        ['What about non-cumulative FDs?', 'Non-cumulative FDs pay interest out monthly or quarterly instead of compounding it, so the maturity value equals your deposit. This calculator is for cumulative FDs.'],
        ['Can I break an FD early?', 'Usually yes, but banks charge a penalty, typically 0.5–1% off the applicable rate.'],
      ],
    },
  },
  {
    slug: 'simple-interest', cat: 'finance', icon: 'interest', anim: 'coin',
    name: 'Simple Interest Calculator', short: 'Simple Interest',
    desc: 'Calculate simple interest and the total amount for any principal, rate and time, with a yearly breakdown.',
    fields: [
      { id: 'p', label: 'Principal', type: 'number', unit: 'money', value: 10000, min: 0, max: 10000000, step: 100, slider: true },
      { id: 'r', label: 'Rate per year', type: 'number', suffix: '%', value: 8, min: 0, max: 50, step: 0.1, slider: true, presets: [5, 8, 12] },
      { id: 't', label: 'Time', type: 'number', suffix: 'years', value: 3, min: 0, max: 30, step: 0.5, slider: true },
    ],
    compute(v, f) {
      const I = (v.p * v.r * v.t) / 100; const rows = [];
      for (let y = 1; y <= Math.ceil(v.t); y++) { const t = Math.min(y, v.t); rows.push([y, f.money((v.p * v.r * t) / 100), f.money(v.p + (v.p * v.r * t) / 100)]); }
      return {
        main: { label: 'Total amount', value: f.money(v.p + I) },
        items: [{ label: 'Simple interest', value: f.money(I) }, { label: 'Interest per year', value: f.money((v.p * v.r) / 100) }],
        bar: [{ label: 'Principal', value: v.p }, { label: 'Interest', value: I }],
        table: { title: 'By year', head: ['Year', 'Interest so far', 'Amount'], rows },
      };
    },
    content: {
      intro: `<p>Simple interest is charged or earned only on the original principal. It is common for short-term loans, some car loans and school maths problems. Enter principal, rate and time to get the interest and total amount instantly.</p>`,
      how: `<p>Because interest never earns interest, simple interest grows by the same amount every year. Compare that with compound interest, where each year's interest is bigger than the last.</p>`,
      formula: `<p class="formula">SI = P × R × T / 100</p><p class="formula">Amount = P + SI</p><p><strong>P</strong> principal, <strong>R</strong> annual rate in %, <strong>T</strong> time in years. For months, use T = months ÷ 12.</p>`,
      example: `<p><strong>10,000</strong> at <strong>8%</strong> for <strong>3 years</strong>: SI = 10,000 × 8 × 3 ÷ 100 = <strong>2,400</strong>. Total amount = <strong>12,400</strong>.</p>`,
      faqs: [
        ['How do I find the rate if I know the interest?', 'Rearrange the formula: R = (SI × 100) ÷ (P × T).'],
        ['Is simple interest better for borrowers?', 'For the same rate and time, simple interest costs less than compound interest, so yes, it favours the borrower.'],
      ],
    },
  },
  {
    slug: 'crypto-profit', cat: 'finance', icon: 'rocket', anim: 'rocket',
    name: 'Crypto Profit Calculator', short: 'Crypto Profit',
    desc: 'Calculate profit or loss and ROI on a Bitcoin, Ethereum or any crypto trade, including exchange fees on both buy and sell.',
    fields: [
      { id: 'inv', label: 'Investment', type: 'number', unit: 'money', value: 1000, min: 0, step: 50 },
      { id: 'buy', label: 'Buy price (per coin)', type: 'number', unit: 'money', value: 60000, min: 0, step: 0.0001 },
      { id: 'sell', label: 'Sell price (per coin)', type: 'number', unit: 'money', value: 75000, min: 0, step: 0.0001 },
      { id: 'fb', label: 'Buy fee', type: 'number', suffix: '%', value: 0.1, min: 0, max: 10, step: 0.01, presets: [0, 0.1, 0.5, 1] },
      { id: 'fs', label: 'Sell fee', type: 'number', suffix: '%', value: 0.1, min: 0, max: 10, step: 0.01 },
    ],
    compute(v, f) {
      const coins = v.buy ? (v.inv * (1 - v.fb / 100)) / v.buy : 0; const gross = coins * v.sell; const out = gross * (1 - v.fs / 100);
      const pl = out - v.inv; const fees = v.inv * v.fb / 100 + gross * v.fs / 100;
      const be = coins ? v.inv / (coins * (1 - v.fs / 100)) : 0;
      return {
        main: { label: pl >= 0 ? 'Profit' : 'Loss', value: (pl < 0 ? '−' : '') + f.money(Math.abs(pl)), tone: pl >= 0 ? 'good' : 'bad' },
        items: [{ label: 'ROI', value: f.pct(v.inv ? (pl / v.inv) * 100 : 0, 2) }, { label: 'Coins bought', value: f.num(coins, 8) }, { label: 'Sale value after fees', value: f.money(out) }, { label: 'Total fees', value: f.money(fees) }, { label: 'Break-even sell price', value: f.money(be) }],
        bar: pl >= 0 ? [{ label: 'Investment', value: v.inv }, { label: 'Profit', value: pl }] : null,
      };
    },
    content: {
      intro: `<p>Work out exactly what a crypto trade made or lost once exchange fees are included. Enter how much you invested, the price per coin when you bought and sold, and your exchange's fee rates. The calculator also shows your break-even sell price.</p>`,
      how: `<p>The buy fee reduces the amount actually converted into coins. When you sell, the sell fee comes off the proceeds. Small percentages add up quickly on frequent trades, so the break-even price is always a little above your buy price.</p>`,
      formula: `<p class="formula">Coins = Investment × (1 − buy fee) ÷ buy price</p><p class="formula">Profit = Coins × sell price × (1 − sell fee) − Investment</p><p class="formula">ROI = Profit ÷ Investment × 100</p>`,
      example: `<p>You put <strong>$1,000</strong> into Bitcoin at <strong>$60,000</strong> with a 0.1% fee, getting 0.01665 BTC. Selling at <strong>$75,000</strong> with a 0.1% fee returns $1,247.25, a profit of about <strong>$247</strong> or <strong>24.7% ROI</strong>.</p>`,
      faqs: [
        ['Does this include taxes?', 'No. Many countries tax crypto gains (for example India taxes them at a flat 30% plus 1% TDS, and the US treats them as capital gains). Check local rules.'],
        ['Can I use it for any coin?', 'Yes. Prices are entered manually, so it works for Bitcoin, Ethereum, Solana or any token, and for stocks too.'],
      ],
    },
  },
  {
    slug: 'tip', cat: 'finance', icon: 'tip', anim: 'coin',
    name: 'Tip Calculator', short: 'Tip',
    desc: 'Quickly calculate the tip and split the bill between any number of people.',
    fields: [
      { id: 'bill', label: 'Bill amount', type: 'number', unit: 'money', value: 85, min: 0, step: 1 },
      { id: 'tip', label: 'Tip', type: 'number', suffix: '%', value: 18, min: 0, max: 50, step: 1, slider: true, presets: [10, 15, 18, 20] },
      { id: 'people', label: 'Split between', type: 'number', suffix: 'people', value: 2, min: 1, max: 30, step: 1, slider: true },
      { id: 'round', label: 'Round per-person total', type: 'select', value: 0, options: [[0, 'No rounding'], [1, 'Round up to whole']] },
    ],
    compute(v, f) {
      const tip = (v.bill * v.tip) / 100; const total = v.bill + tip; let pp = total / Math.max(1, v.people);
      if (v.round) pp = Math.ceil(pp);
      return {
        main: { label: 'Each person pays', value: f.money(pp) },
        items: [{ label: 'Tip amount', value: f.money(tip) }, { label: 'Total with tip', value: f.money(total) }, { label: 'Tip per person', value: f.money(tip / Math.max(1, v.people)) }],
        bar: [{ label: 'Bill', value: v.bill }, { label: 'Tip', value: tip }],
      };
    },
    content: {
      intro: `<p>Split a restaurant bill fairly in seconds. Pick a tip percentage, set how many people are paying and the calculator shows the tip and what each person owes.</p>`,
      how: `<p>The tip is a percentage of the bill. In the US, 15–20% is standard for sit-down service, 18% is a common default and 20%+ is for great service. In many other countries a smaller tip, or rounding up, is normal.</p>`,
      formula: `<p class="formula">Tip = Bill × Tip% ÷ 100</p><p class="formula">Per person = (Bill + Tip) ÷ People</p>`,
      example: `<p>An <strong>$85</strong> bill with an <strong>18%</strong> tip: tip = $15.30, total = $100.30. Split between <strong>2</strong>, each pays <strong>$50.15</strong>.</p>`,
      faqs: [
        ['Should I tip on the pre-tax or post-tax amount?', 'Etiquette guides usually say pre-tax, but many people tip on the total for simplicity. Enter whichever amount you prefer.'],
        ['Quick way to work out 20%?', 'Move the decimal one place left to get 10%, then double it. For $85: 10% is $8.50, so 20% is $17.'],
      ],
    },
  },
  {
    slug: 'discount', cat: 'finance', icon: 'tag', anim: 'swing',
    name: 'Discount Calculator', short: 'Discount',
    desc: 'Find the sale price after a percentage discount, including stacked extra discounts and sales tax.',
    fields: [
      { id: 'price', label: 'Original price', type: 'number', unit: 'money', value: 120, min: 0, step: 1 },
      { id: 'd1', label: 'Discount', type: 'number', suffix: '%', value: 25, min: 0, max: 100, step: 1, slider: true, presets: [10, 20, 30, 50] },
      { id: 'd2', label: 'Extra discount (stacked)', type: 'number', suffix: '%', value: 0, min: 0, max: 100, step: 1 },
      { id: 'tax', label: 'Sales tax', type: 'number', suffix: '%', value: 0, min: 0, max: 30, step: 0.1 },
    ],
    compute(v, f) {
      const after = v.price * (1 - v.d1 / 100) * (1 - v.d2 / 100); const final = after * (1 + v.tax / 100); const saved = v.price - after;
      return {
        main: { label: 'You pay', value: f.money(final) },
        items: [{ label: 'You save', value: f.money(saved) }, { label: 'Price before tax', value: f.money(after) }, { label: 'Effective discount', value: f.pct(v.price ? (saved / v.price) * 100 : 0, 1) }],
        bar: [{ label: 'You pay (pre-tax)', value: after }, { label: 'Saved', value: saved }],
      };
    },
    content: {
      intro: `<p>See the real price of a sale item in one glance. Enter the original price and the discount; add a second stacked coupon or sales tax if needed. The calculator also shows your effective total discount.</p>`,
      how: `<p>Stacked discounts multiply, they do not add. "30% off plus an extra 20%" is 44% off, not 50%, because the second discount applies to the already-reduced price.</p>`,
      formula: `<p class="formula">Sale price = Price × (1 − d₁) × (1 − d₂)</p><p class="formula">Effective discount = 1 − (1 − d₁)(1 − d₂)</p>`,
      example: `<p>A <strong>$120</strong> jacket at <strong>25% off</strong> costs $90, saving $30. With an extra 10% coupon it drops to $81, an effective discount of 32.5%.</p>`,
      faqs: [
        ['How do I find the original price from a sale price?', 'Divide the sale price by (1 − discount). A $60 item that is 25% off was originally $60 ÷ 0.75 = $80.'],
        ['Is tax applied before or after the discount?', 'In most places sales tax is charged on the discounted price, which is how this calculator works.'],
      ],
    },
  },
  {
    slug: 'salary', cat: 'finance', icon: 'wallet', anim: 'bounce',
    name: 'Salary to Hourly Calculator', short: 'Salary ↔ Hourly',
    desc: 'Convert pay between hourly, daily, weekly, monthly and yearly salary.',
    fields: [
      { id: 'amt', label: 'Pay amount', type: 'number', unit: 'money', value: 30, min: 0, step: 0.5 },
      { id: 'per', label: 'Paid per', type: 'select', value: 'hour', options: [['hour', 'Hour'], ['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year']] },
      { id: 'hpw', label: 'Hours per week', type: 'number', suffix: 'hrs', value: 40, min: 1, max: 100, step: 1, slider: true },
      { id: 'dpw', label: 'Days per week', type: 'number', suffix: 'days', value: 5, min: 1, max: 7, step: 1 },
      { id: 'wpy', label: 'Weeks worked per year', type: 'number', suffix: 'weeks', value: 52, min: 1, max: 52, step: 1 },
    ],
    compute(v, f) {
      const hoursYear = v.hpw * v.wpy; const mult = { hour: hoursYear, day: v.dpw * v.wpy, week: v.wpy, month: 12, year: 1 };
      const yearly = v.amt * mult[v.per];
      const rows = [['Hourly', f.money(yearly / hoursYear)], ['Daily', f.money(yearly / (v.dpw * v.wpy))], ['Weekly', f.money(yearly / v.wpy)], ['Bi-weekly', f.money(yearly / v.wpy * 2)], ['Monthly', f.money(yearly / 12)], ['Yearly', f.money(yearly)]];
      return {
        main: { label: 'Yearly salary', value: f.money(yearly) },
        items: [{ label: 'Monthly', value: f.money(yearly / 12) }, { label: 'Weekly', value: f.money(yearly / v.wpy) }, { label: 'Hourly', value: f.money(yearly / hoursYear) }],
        table: { title: 'All pay periods', head: ['Period', 'Gross pay'], rows, open: true },
      };
    },
    content: {
      intro: `<p>Comparing a job offer quoted per hour with one quoted per year? Enter any pay figure and this calculator converts it to hourly, daily, weekly, bi-weekly, monthly and yearly gross pay.</p>`,
      how: `<p>Everything is converted to a yearly figure first, using your hours per week and weeks worked per year, then divided back down. A full-time US year is usually 40 hours × 52 weeks = 2,080 hours. If you take unpaid time off, reduce the weeks per year.</p>`,
      formula: `<p class="formula">Yearly = Hourly × Hours/week × Weeks/year</p><p class="formula">Hourly = Yearly ÷ (Hours/week × Weeks/year)</p>`,
      example: `<p><strong>$30/hour</strong> at 40 hours a week for 52 weeks is <strong>$62,400 a year</strong>, $5,200 a month or $1,200 a week. A quick estimate: double the hourly rate and add three zeros ($30 → about $60,000).</p>`,
      faqs: [
        ['Is this before or after tax?', 'These are gross (before tax) figures. Take-home pay depends on your country, tax bracket and deductions.'],
        ['Why is monthly not 4 × weekly?', 'A month averages 4.33 weeks (52 ÷ 12), so monthly pay is yearly ÷ 12, not weekly × 4.'],
      ],
    },
  },
  {
    slug: 'sales-tax', cat: 'finance', icon: 'receipt', anim: 'print',
    name: 'GST / Sales Tax Calculator', short: 'GST / Sales Tax',
    desc: 'Add or remove GST, VAT or sales tax from a price. Shows net amount, tax and gross total.',
    fields: [
      { id: 'amt', label: 'Amount', type: 'number', unit: 'money', value: 1000, min: 0, step: 1 },
      { id: 'rate', label: 'Tax rate', type: 'number', suffix: '%', value: 18, min: 0, max: 50, step: 0.1, presets: [5, 12, 18, 28] },
      { id: 'mode', label: 'Amount is', type: 'select', value: 'add', options: [['add', 'Before tax (add tax)'], ['remove', 'Tax inclusive (remove tax)']] },
    ],
    compute(v, f) {
      const net = v.mode === 'add' ? v.amt : v.amt / (1 + v.rate / 100); const tax = net * v.rate / 100;
      return {
        main: { label: v.mode === 'add' ? 'Total incl. tax' : 'Price before tax', value: f.money(v.mode === 'add' ? net + tax : net) },
        items: [{ label: 'Tax amount', value: f.money(tax) }, { label: 'Net amount', value: f.money(net) }, { label: 'Gross amount', value: f.money(net + tax) }, { label: 'CGST + SGST (each half)', value: f.money(tax / 2) }],
        bar: [{ label: 'Net', value: net }, { label: 'Tax', value: tax }],
      };
    },
    content: {
      intro: `<p>Add tax to a net price or pull the tax out of a tax-inclusive price. It works for Indian GST (5%, 12%, 18%, 28%), VAT and US sales tax. For intra-state GST it also splits the tax into equal CGST and SGST parts.</p>`,
      how: `<p>Adding tax is straightforward: multiply by the rate. Removing tax is where people go wrong. You cannot simply subtract 18% from an inclusive price; you divide by 1.18 instead, because the tax was calculated on the smaller net figure.</p>`,
      formula: `<p class="formula">Add: Gross = Net × (1 + rate)</p><p class="formula">Remove: Net = Gross ÷ (1 + rate)</p><p class="formula">Tax = Gross − Net</p>`,
      example: `<p>An item priced at <strong>₹1,180 including 18% GST</strong>: net = 1,180 ÷ 1.18 = <strong>₹1,000</strong>, GST = ₹180 (₹90 CGST + ₹90 SGST). Subtracting 18% directly would wrongly give ₹967.60.</p>`,
      faqs: [
        ['What is the difference between CGST, SGST and IGST?', 'For a sale within one state, GST is split equally into Central GST and State GST. For inter-state sales, the full amount is charged as Integrated GST.'],
        ['Does it work for VAT?', 'Yes. Enter your VAT rate (for example 20% in the UK) and choose whether the price already includes it.'],
      ],
    },
  },

  // ───────────────────────────── FITNESS ─────────────────────────────
  {
    slug: 'bmi', cat: 'fitness', icon: 'scale', anim: 'squish',
    name: 'BMI Calculator', short: 'BMI',
    desc: 'Calculate your Body Mass Index in metric or imperial units, see your category and a healthy weight range for your height.',
    fields: [
      { id: 'unit', label: 'Units', type: 'select', value: 'metric', options: [['metric', 'Metric (kg, cm)'], ['imperial', 'Imperial (lb, ft/in)']] },
      { id: 'kg', label: 'Weight', type: 'number', suffix: 'kg', value: 70, min: 20, max: 250, step: 0.5, slider: true, when: (v) => v.unit === 'metric' },
      { id: 'cm', label: 'Height', type: 'number', suffix: 'cm', value: 175, min: 100, max: 230, step: 1, slider: true, when: (v) => v.unit === 'metric' },
      { id: 'lb', label: 'Weight', type: 'number', suffix: 'lb', value: 160, min: 40, max: 550, step: 1, slider: true, when: (v) => v.unit === 'imperial' },
      { id: 'ft', label: 'Height (feet)', type: 'number', suffix: 'ft', value: 5, min: 3, max: 7, step: 1, when: (v) => v.unit === 'imperial' },
      { id: 'in', label: 'Height (inches)', type: 'number', suffix: 'in', value: 9, min: 0, max: 11.5, step: 0.5, when: (v) => v.unit === 'imperial' },
    ],
    compute(v, f) {
      const kg = v.unit === 'metric' ? v.kg : v.lb * 0.453592; const m = (v.unit === 'metric' ? v.cm : (v.ft * 12 + v.in) * 2.54) / 100;
      const bmi = m ? kg / (m * m) : 0;
      const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy weight' : bmi < 30 ? 'Overweight' : 'Obesity';
      const lo = 18.5 * m * m, hi = 24.9 * m * m; const w = (x) => v.unit === 'metric' ? `${f.num(x, 1)} kg` : `${f.num(x / 0.453592, 0)} lb`;
      return {
        main: { label: 'Your BMI', value: f.num(bmi, 1), sub: cat, tone: cat === 'Healthy weight' ? 'good' : 'warn' },
        gauge: { value: bmi, min: 12, max: 42, bands: [[18.5, 'Under', '#7cc4e8'], [25, 'Healthy', '#2bb39a'], [30, 'Over', '#f2b84b'], [42, 'Obese', '#e8776b']] },
        items: [{ label: 'Healthy weight for your height', value: `${w(lo)} – ${w(hi)}` }, { label: 'BMI Prime', value: f.num(bmi / 25, 2) }],
      };
    },
    content: {
      intro: `<p>Body Mass Index (BMI) is a quick screening number that relates your weight to your height. Enter your measurements in metric or imperial units to see your BMI, which category it falls in, and the weight range considered healthy for your height.</p>`,
      how: `<p>BMI divides weight by height squared. Adults are then grouped using World Health Organization cut-offs: under 18.5 underweight, 18.5–24.9 healthy, 25–29.9 overweight and 30 or more obesity. Some Asian health bodies use lower cut-offs (overweight from 23).</p><p>BMI does not measure body fat directly. Muscular people can score "overweight" while being very lean, and it says nothing about where fat is stored. Pair it with waist measurement or a body fat estimate for a fuller picture.</p>`,
      formula: `<p class="formula">BMI = weight (kg) ÷ height (m)²</p><p class="formula">BMI = 703 × weight (lb) ÷ height (in)²</p>`,
      example: `<p>A person who weighs <strong>70 kg</strong> and is <strong>175 cm</strong> tall: 70 ÷ (1.75 × 1.75) = 70 ÷ 3.0625 = <strong>22.9</strong>, which is in the healthy range. For that height, the healthy range is roughly 56.7–76.3 kg.</p>`,
      faqs: [
        ['Is BMI accurate for athletes?', 'Not very. Muscle is dense, so muscular people can have a high BMI with low body fat. A body fat or waist-to-height measurement is more useful for them.'],
        ['Is BMI the same for children?', 'No. Children and teens use BMI-for-age percentiles, because healthy body fat changes as they grow. This calculator is for adults 20 and over.'],
        ['What is BMI Prime?', 'BMI Prime is your BMI divided by 25, the upper limit of the healthy range. A value under 1.0 means you are below that limit.'],
      ],
    },
  },
  {
    slug: 'calorie', cat: 'fitness', icon: 'flame', anim: 'flicker',
    name: 'Calorie Calculator (TDEE)', short: 'Calories / TDEE',
    desc: 'Estimate your daily calorie needs (BMR and TDEE) with the Mifflin-St Jeor equation, plus targets to lose or gain weight.',
    fields: [
      { id: 'sex', label: 'Sex', type: 'select', value: 'm', options: [['m', 'Male'], ['f', 'Female']] },
      { id: 'age', label: 'Age', type: 'number', suffix: 'years', value: 30, min: 15, max: 90, step: 1, slider: true },
      { id: 'kg', label: 'Weight', type: 'number', suffix: 'kg', value: 70, min: 30, max: 250, step: 0.5, slider: true },
      { id: 'cm', label: 'Height', type: 'number', suffix: 'cm', value: 175, min: 120, max: 230, step: 1, slider: true },
      { id: 'act', label: 'Activity level', type: 'select', value: 1.55, options: [[1.2, 'Sedentary (little exercise)'], [1.375, 'Light (1–3 days/week)'], [1.55, 'Moderate (3–5 days/week)'], [1.725, 'Very active (6–7 days/week)'], [1.9, 'Athlete (2× per day)']] },
    ],
    compute(v, f) {
      const bmr = 10 * v.kg + 6.25 * v.cm - 5 * v.age + (v.sex === 'm' ? 5 : -161); const tdee = bmr * v.act; const c = (x) => `${f.int(x)} kcal`;
      return {
        main: { label: 'Maintenance calories', value: c(tdee), sub: 'per day' },
        items: [{ label: 'BMR (at rest)', value: c(bmr) }, { label: 'Lose ~0.5 kg/week', value: c(tdee - 500) }, { label: 'Gain ~0.25 kg/week', value: c(tdee + 250) }],
        table: { title: 'Calorie targets', head: ['Goal', 'Calories / day'], open: true, rows: [['Extreme loss (~1 kg/week)', c(Math.max(tdee - 1000, v.sex === 'm' ? 1500 : 1200))], ['Weight loss (~0.5 kg/week)', c(tdee - 500)], ['Mild loss (~0.25 kg/week)', c(tdee - 250)], ['Maintain', c(tdee)], ['Mild gain (~0.25 kg/week)', c(tdee + 250)], ['Gain (~0.5 kg/week)', c(tdee + 500)]] },
      };
    },
    content: {
      intro: `<p>How many calories do you need a day? This calculator estimates your basal metabolic rate (BMR) and total daily energy expenditure (TDEE) from your age, sex, size and activity, then gives calorie targets to lose, maintain or gain weight.</p>`,
      how: `<p>BMR is the energy your body uses at complete rest. TDEE multiplies BMR by an activity factor to account for movement and exercise. Eating about 500 kcal below TDEE typically leads to roughly 0.5 kg (1 lb) of weight loss per week, though real results vary with water weight and metabolism.</p>`,
      formula: `<p>Mifflin-St Jeor equation (the most accurate common formula for most people):</p><p class="formula">Men: BMR = 10W + 6.25H − 5A + 5</p><p class="formula">Women: BMR = 10W + 6.25H − 5A − 161</p><p>W is weight in kg, H height in cm, A age in years. TDEE = BMR × activity factor (1.2 to 1.9).</p>`,
      example: `<p>A <strong>30-year-old man</strong>, <strong>70 kg</strong>, <strong>175 cm</strong>: BMR = 700 + 1,093.75 − 150 + 5 = <strong>1,649 kcal</strong>. Moderately active (× 1.55) gives a TDEE of about <strong>2,556 kcal</strong>. To lose about 0.5 kg a week he would aim for roughly 2,056 kcal a day.</p>`,
      faqs: [
        ['How accurate is this?', 'Formulas are estimates, typically within about 10% for most people. Track your weight for 2–3 weeks and adjust intake based on real results.'],
        ['Should I eat below my BMR?', 'Generally no. Very low intakes are hard to sustain and can cost muscle. Most guidelines suggest at least 1,200 kcal for women and 1,500 for men without medical supervision.'],
      ],
    },
  },
  {
    slug: 'body-fat', cat: 'fitness', icon: 'tape', anim: 'squish',
    name: 'Body Fat Calculator', short: 'Body Fat %',
    desc: 'Estimate body fat percentage with the U.S. Navy tape-measure method, plus fat mass, lean mass and category.',
    fields: [
      { id: 'sex', label: 'Sex', type: 'select', value: 'm', options: [['m', 'Male'], ['f', 'Female']] },
      { id: 'unit', label: 'Units', type: 'select', value: 'cm', options: [['cm', 'Centimetres'], ['in', 'Inches']] },
      { id: 'h', label: 'Height', type: 'number', value: 178, min: 50, max: 250, step: 0.5 },
      { id: 'neck', label: 'Neck circumference', type: 'number', value: 38, min: 10, max: 80, step: 0.5 },
      { id: 'waist', label: 'Waist (at navel)', type: 'number', value: 86, min: 20, max: 200, step: 0.5 },
      { id: 'hip', label: 'Hips (widest point)', type: 'number', value: 98, min: 20, max: 200, step: 0.5, when: (v) => v.sex === 'f' },
      { id: 'kg', label: 'Weight (kg, optional)', type: 'number', value: 78, min: 0, max: 300, step: 0.5 },
    ],
    compute(v, f) {
      const k = v.unit === 'in' ? 2.54 : 1; const h = v.h * k, n = v.neck * k, w = v.waist * k, hip = v.hip * k;
      let bf = v.sex === 'm' ? 495 / (1.0324 - 0.19077 * Math.log10(w - n) + 0.15456 * Math.log10(h)) - 450
        : 495 / (1.29579 - 0.35004 * Math.log10(w + hip - n) + 0.221 * Math.log10(h)) - 450;
      if (!isFinite(bf) || bf < 2) bf = 2;
      const cuts = v.sex === 'm' ? [6, 14, 18, 25] : [14, 21, 25, 32];
      const cat = bf < cuts[0] ? 'Essential fat' : bf < cuts[1] ? 'Athletic' : bf < cuts[2] ? 'Fitness' : bf < cuts[3] ? 'Average' : 'Above average';
      const items = [{ label: 'Category', value: cat }];
      if (v.kg) items.push({ label: 'Fat mass', value: `${f.num(v.kg * bf / 100, 1)} kg` }, { label: 'Lean mass', value: `${f.num(v.kg * (1 - bf / 100), 1)} kg` });
      return {
        main: { label: 'Body fat', value: f.pct(bf, 1), sub: cat },
        gauge: { value: bf, min: 2, max: 45, bands: [[cuts[0], 'Essential', '#7cc4e8'], [cuts[1], 'Athletic', '#2bb39a'], [cuts[2], 'Fitness', '#5ec98c'], [cuts[3], 'Average', '#f2b84b'], [45, 'High', '#e8776b']] },
        items,
      };
    },
    content: {
      intro: `<p>All you need is a tape measure. The U.S. Navy method estimates body fat from your height and a few circumference measurements, and is usually within 3–4 percentage points of lab methods for most people.</p>`,
      how: `<p>Measure with the tape snug but not compressing skin. Men measure neck (below the larynx) and waist (at the navel). Women also measure hips at the widest point. Take each measurement two or three times and use the average.</p><p>Reference ranges from the American Council on Exercise: men 6–13% athletic, 14–17% fitness, 18–24% average; women 14–20% athletic, 21–24% fitness, 25–31% average.</p>`,
      formula: `<p>Men (cm): <span class="formula-inline">BF% = 495 ÷ (1.0324 − 0.19077·log₁₀(waist − neck) + 0.15456·log₁₀(height)) − 450</span></p><p>Women (cm): <span class="formula-inline">BF% = 495 ÷ (1.29579 − 0.35004·log₁₀(waist + hip − neck) + 0.22100·log₁₀(height)) − 450</span></p>`,
      example: `<p>A man <strong>178 cm</strong> tall with a <strong>38 cm</strong> neck and <strong>86 cm</strong> waist: log₁₀(48) = 1.681, log₁₀(178) = 2.250. Denominator = 1.0324 − 0.3207 + 0.3478 = 1.0595. BF% = 495 ÷ 1.0595 − 450 ≈ <strong>17.2%</strong>, in the fitness range.</p>`,
      faqs: [
        ['How accurate is the Navy method?', 'It is a reasonable estimate for most people, but less accurate at very high or very low body fat. DEXA scans are the most accurate widely available method.'],
        ['Is body fat better than BMI?', 'It is more informative because it separates fat from muscle, which BMI cannot do.'],
      ],
    },
  },
  {
    slug: 'water-intake', cat: 'fitness', icon: 'drop', anim: 'drip',
    name: 'Water Intake Calculator', short: 'Water Intake',
    desc: 'Estimate how much water to drink per day based on body weight, exercise and climate.',
    fields: [
      { id: 'kg', label: 'Body weight', type: 'number', suffix: 'kg', value: 70, min: 20, max: 200, step: 1, slider: true },
      { id: 'ex', label: 'Exercise per day', type: 'number', suffix: 'min', value: 30, min: 0, max: 240, step: 5, slider: true, presets: [0, 30, 60] },
      { id: 'hot', label: 'Climate', type: 'select', value: 0, options: [[0, 'Temperate'], [1, 'Hot or humid']] },
    ],
    compute(v, f) {
      const ml = v.kg * 33 + (v.ex / 30) * 350 + (v.hot ? 500 : 0);
      return {
        main: { label: 'Daily water target', value: `${f.num(ml / 1000, 1)} L`, sub: `about ${f.int(ml / 250)} glasses (250 ml)` },
        items: [{ label: 'US fluid ounces', value: `${f.int(ml / 29.5735)} fl oz` }, { label: 'Extra for exercise', value: `${f.int((v.ex / 30) * 350)} ml` }],
      };
    },
    content: {
      intro: `<p>Get a personalised daily water target from your body weight, how long you exercise and the weather. It is a practical starting point, not a strict rule; thirst and urine colour are good everyday guides.</p>`,
      how: `<p>A common baseline is about 30–35 ml of fluid per kg of body weight. Exercise adds roughly 350 ml for every 30 minutes, and hot or humid weather adds around half a litre. About 20% of daily water usually comes from food, so you do not need to drink every drop.</p>`,
      formula: `<p class="formula">Water (ml) = weight (kg) × 33 + (exercise min ÷ 30) × 350 + climate adjustment</p>`,
      example: `<p>A <strong>70 kg</strong> person who exercises <strong>30 minutes</strong> in a temperate climate: 70 × 33 = 2,310 ml, plus 350 ml = <strong>2.7 litres</strong>, about 11 glasses.</p>`,
      faqs: [
        ['Do tea and coffee count?', 'Yes. Despite caffeine, tea and coffee still contribute to hydration for regular drinkers.'],
        ['Can you drink too much water?', 'Yes, though it is rare. Drinking very large amounts quickly can lower blood sodium. People with kidney or heart conditions should follow medical advice.'],
      ],
    },
  },
  {
    slug: 'due-date', cat: 'fitness', icon: 'heart', anim: 'beat',
    name: 'Pregnancy Due Date Calculator', short: 'Due Date',
    desc: 'Estimate your baby\'s due date from the first day of your last period, with current week, trimester and key milestones.',
    fields: [
      { id: 'lmp', label: 'First day of last period', type: 'date', value: '' , defaultDaysAgo: 70 },
      { id: 'cycle', label: 'Average cycle length', type: 'number', suffix: 'days', value: 28, min: 21, max: 40, step: 1, slider: true },
    ],
    compute(v, f) {
      const lmp = parseDate(v.lmp); if (!lmp) return { main: { label: 'Due date', value: '—' } };
      const adj = (v.cycle - 28) * DAY; const due = new Date(lmp.getTime() + 280 * DAY + adj);
      const now = parseDate(today()); const ga = Math.floor((now - lmp - adj) / DAY);
      const wk = Math.floor(ga / 7), d = ga % 7; const tri = wk < 13 ? 'First' : wk < 27 ? 'Second' : 'Third';
      const at = (w) => fmtDate(new Date(lmp.getTime() + w * 7 * DAY + adj));
      return {
        main: { label: 'Estimated due date', value: fmtDate(due) },
        items: ga >= 0 && ga < 300 ? [{ label: 'You are', value: `${wk} weeks ${d} days` }, { label: 'Trimester', value: tri }, { label: 'Days to go', value: f.int(Math.max(0, (due - now) / DAY)) }] : [{ label: 'Note', value: 'Date is outside a current pregnancy window' }],
        table: { title: 'Milestones', open: true, head: ['Milestone', 'Week', 'Date'], rows: [['End of first trimester', 13, at(13)], ['Anatomy scan window', '18–22', at(18)], ['Viability milestone', 24, at(24)], ['Third trimester begins', 27, at(27)], ['Full term', 39, at(39)], ['Due date', 40, at(40)]] },
      };
    },
    content: {
      intro: `<p>Estimate when your baby is due using the first day of your last menstrual period (LMP). The calculator also shows how far along you are, your trimester and the dates of key milestones.</p>`,
      how: `<p>Pregnancy is counted from the first day of the last period, not from conception, and lasts about 280 days (40 weeks). If your cycle is longer or shorter than 28 days, ovulation shifts too, so the due date moves by the same number of days. Only about 4–5% of babies arrive on their exact due date; most arrive within two weeks either side.</p>`,
      formula: `<p class="formula">Due date = LMP + 280 days + (cycle length − 28)</p><p>This is Naegele's rule, adjusted for cycle length. An early ultrasound dating scan is more accurate and may revise the date.</p>`,
      example: `<p>If your last period started on <strong>1 March</strong> with a 28-day cycle, add 280 days: your estimated due date is <strong>6 December</strong>. With a 32-day cycle it moves to 10 December.</p>`,
      faqs: [
        ['How accurate is a due date?', 'It is an estimate. A first-trimester ultrasound is the most accurate way to date a pregnancy.'],
        ['I don\'t know my LMP. What now?', 'Your doctor or midwife can date the pregnancy with an ultrasound scan.'],
      ],
      disclaimer: true,
    },
  },

  // ───────────────────────────── TOOLS ─────────────────────────────
  {
    slug: 'percentage', cat: 'tools', icon: 'percent', anim: 'zoom',
    name: 'Percentage Calculator', short: 'Percentage',
    desc: 'Every percentage question in one place: X% of Y, X is what percent of Y, percentage change, and increase or decrease by a percent.',
    fields: [
      { id: 'x', label: 'Value X', type: 'number', value: 20, step: 'any' },
      { id: 'y', label: 'Value Y', type: 'number', value: 150, step: 'any' },
    ],
    compute(v, f) {
      const { x, y } = v; const n = (a) => f.num(a, 4); const n2 = (a) => f.num(a, 2);
      return {
        main: { label: `${n(x)}% of ${n(y)}`, value: n((x / 100) * y) },
        items: [
          { label: `${n(x)} is what % of ${n(y)}`, value: y ? `${n2((x / y) * 100)}%` : '—' },
          { label: `% change from ${n(x)} to ${n(y)}`, value: x ? `${(y - x) / Math.abs(x) * 100 >= 0 ? '+' : ''}${n2(((y - x) / Math.abs(x)) * 100)}%` : '—' },
          { label: `${n(y)} increased by ${n(x)}%`, value: n(y * (1 + x / 100)) },
          { label: `${n(y)} decreased by ${n(x)}%`, value: n(y * (1 - x / 100)) },
          { label: `% difference between X and Y`, value: x + y ? `${n2(Math.abs(x - y) / ((x + y) / 2) * 100)}%` : '—' },
        ],
      };
    },
    content: {
      intro: `<p>Type two numbers and get every common percentage answer at once: what X% of Y is, what percent X is of Y, the percentage change from X to Y, and Y increased or decreased by X%. No need to pick a mode.</p>`,
      how: `<p>"Percent" means "per hundred". 20% is 20 out of 100, or 0.20. Almost every percentage problem is one of three shapes: find the part (20% of 150), find the rate (30 is what % of 150) or find the change between two numbers. Percentage change is always measured relative to the <em>starting</em> value, which is why a 50% drop followed by a 50% gain leaves you 25% down.</p>`,
      formula: `<ul><li><strong>X% of Y</strong> = X ÷ 100 × Y</li><li><strong>X is what % of Y</strong> = X ÷ Y × 100</li><li><strong>% change</strong> = (Y − X) ÷ |X| × 100</li><li><strong>Increase Y by X%</strong> = Y × (1 + X/100)</li><li><strong>% difference</strong> = |X − Y| ÷ ((X + Y) ÷ 2) × 100</li></ul>`,
      example: `<p>With X = <strong>20</strong> and Y = <strong>150</strong>: 20% of 150 = <strong>30</strong>; 20 is <strong>13.33%</strong> of 150; going from 20 to 150 is a <strong>+650%</strong> change; 150 increased by 20% = <strong>180</strong>.</p><p>Mental-maths trick: X% of Y equals Y% of X. So 8% of 50 is the same as 50% of 8, which is 4.</p>`,
      faqs: [
        ['How do I calculate a percentage increase?', 'Subtract the old value from the new value, divide by the old value, and multiply by 100. From 80 to 100 is (100 − 80) ÷ 80 × 100 = 25%.'],
        ['What is the difference between percentage change and percentage points?', 'If an interest rate goes from 4% to 5%, it rose by 1 percentage point, but by 25% in relative terms.'],
        ['How do I reverse a percentage?', 'To find the original before a 20% increase, divide by 1.20. For a 20% decrease, divide by 0.80.'],
      ],
    },
  },
  {
    slug: 'gpa', cat: 'tools', icon: 'cap', anim: 'toss',
    name: 'GPA Calculator', short: 'GPA',
    desc: 'Calculate your semester and cumulative GPA on a 4.0 scale using letter grades and credit hours.',
    fields: [
      { id: 'courses', label: 'Courses', type: 'rows', value: [['English', 3, 'A'], ['Calculus', 4, 'B+'], ['Biology', 4, 'A-'], ['History', 3, 'B']] },
      { id: 'pg', label: 'Previous cumulative GPA (optional)', type: 'number', value: 0, min: 0, max: 4.33, step: 0.01 },
      { id: 'pc', label: 'Previous credits earned', type: 'number', value: 0, min: 0, step: 1 },
    ],
    grades: { 'A+': 4.0, A: 4.0, 'A-': 3.7, 'B+': 3.3, B: 3.0, 'B-': 2.7, 'C+': 2.3, C: 2.0, 'C-': 1.7, 'D+': 1.3, D: 1.0, 'D-': 0.7, F: 0 },
    compute(v, f) {
      const G = this.grades; let cr = 0, pts = 0;
      for (const [, c, g] of v.courses) { const c2 = Number(c) || 0; if (c2 > 0 && g in G) { cr += c2; pts += c2 * G[g]; } }
      const gpa = cr ? pts / cr : 0; const cum = cr + v.pc ? (pts + v.pg * v.pc) / (cr + v.pc) : 0;
      const items = [{ label: 'Credits this term', value: f.num(cr, 1) }, { label: 'Quality points', value: f.num(pts, 2) }];
      if (v.pc > 0) items.unshift({ label: 'Cumulative GPA', value: f.num(cum, 2) });
      return { main: { label: 'Semester GPA', value: gpa.toFixed(2), sub: gpa >= 3.5 ? "Dean's list territory" : gpa >= 3 ? 'Solid B average or better' : gpa >= 2 ? 'C average or better' : '' }, items, gauge: { value: gpa, min: 0, max: 4, bands: [[1, 'D', '#e8776b'], [2, 'C', '#f2b84b'], [3, 'B', '#7cc4e8'], [4, 'A', '#2bb39a']] } };
    },
    content: {
      intro: `<p>Add your courses, credit hours and letter grades to calculate your GPA on the standard 4.0 scale. Enter your previous cumulative GPA and credits to see how this term moves your overall average.</p>`,
      how: `<p>Each letter grade converts to grade points (A = 4.0, B = 3.0 and so on). Multiply grade points by the course's credit hours to get quality points. Your GPA is total quality points divided by total credit hours, so a 4-credit course counts more than a 1-credit lab.</p>`,
      formula: `<p class="formula">GPA = Σ(grade points × credits) ÷ Σ credits</p><p>Scale used: A/A+ 4.0, A− 3.7, B+ 3.3, B 3.0, B− 2.7, C+ 2.3, C 2.0, C− 1.7, D+ 1.3, D 1.0, D− 0.7, F 0. Some schools give A+ 4.33; check your school's policy.</p>`,
      example: `<p>English (3 cr, A = 4.0), Calculus (4 cr, B+ = 3.3), Biology (4 cr, A− = 3.7), History (3 cr, B = 3.0). Quality points = 12 + 13.2 + 14.8 + 9 = 49. Credits = 14. GPA = 49 ÷ 14 = <strong>3.50</strong>.</p>`,
      faqs: [
        ['How do I raise my cumulative GPA?', 'Higher grades in courses with more credits have the biggest effect. Early in college each term moves your GPA a lot; later on, changes are smaller because there are more credits in the average.'],
        ['Weighted vs unweighted GPA?', 'Unweighted GPA uses the 4.0 scale for every class. Weighted GPA adds points for honours or AP classes (often +0.5 or +1.0). This calculator is unweighted.'],
        ['Do pass/fail courses count?', 'Usually not. Leave them out unless your school counts them.'],
      ],
    },
  },
  {
    slug: 'age', cat: 'tools', icon: 'cake', anim: 'toss',
    name: 'Age Calculator', short: 'Age',
    desc: 'Calculate exact age in years, months and days from a date of birth, plus total days lived and a countdown to the next birthday.',
    fields: [
      { id: 'dob', label: 'Date of birth', type: 'date', value: '1995-06-15' },
      { id: 'on', label: 'Age on date', type: 'date', value: '' },
    ],
    compute(v, f) {
      const a = parseDate(v.dob), b = parseDate(v.on || today()); if (!a || !b || b < a) return { main: { label: 'Age', value: '—' } };
      let y = b.getUTCFullYear() - a.getUTCFullYear(), m = b.getUTCMonth() - a.getUTCMonth(), d = b.getUTCDate() - a.getUTCDate();
      if (d < 0) { m--; d += new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), 0)).getUTCDate(); }
      if (m < 0) { y--; m += 12; }
      const days = Math.round((b - a) / DAY);
      let nb = new Date(Date.UTC(b.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate())); if (nb <= b) nb = new Date(Date.UTC(b.getUTCFullYear() + 1, a.getUTCMonth(), a.getUTCDate()));
      return {
        main: { label: 'Age', value: `${y} years`, sub: `${m} months, ${d} days` },
        items: [{ label: 'Total months', value: f.int(y * 12 + m) }, { label: 'Total weeks', value: f.int(days / 7) }, { label: 'Total days', value: f.int(days) }, { label: 'Next birthday in', value: `${f.int((nb - b) / DAY)} days` }, { label: 'Born on a', value: a.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) }],
      };
    },
    content: {
      intro: `<p>Find your exact age in years, months and days, or someone's age on any past or future date. You also get total months, weeks and days lived, the weekday you were born on and a countdown to your next birthday.</p>`,
      how: `<p>The calculator counts whole years first, then whole months, then the remaining days, borrowing days from the previous month when needed. That is how age is counted on official forms, so it handles leap years and months of different lengths correctly.</p>`,
      formula: `<p>Age = (end date − birth date), expressed as completed years, then completed months, then days. Total days = difference in milliseconds ÷ 86,400,000.</p>`,
      example: `<p>Someone born on <strong>15 June 1995</strong> is <strong>31 years, 5 months and 15 days</strong> old on 30 November 2026, having lived 11,491 days.</p>`,
      faqs: [
        ['How is age counted for a 29 February birthday?', 'In non-leap years most people celebrate on 28 February or 1 March. Legally, many countries treat 1 March as the birthday in non-leap years.'],
        ['Can I calculate age at a future date?', 'Yes. Change the "Age on date" field to any date.'],
      ],
    },
  },
  {
    slug: 'date-difference', cat: 'tools', icon: 'calendar', anim: 'flip',
    name: 'Date Difference Calculator', short: 'Days Between Dates',
    desc: 'Count the days, weeks, months and business days between two dates.',
    fields: [
      { id: 'a', label: 'Start date', type: 'date', value: '' },
      { id: 'b', label: 'End date', type: 'date', value: '', defaultDaysAhead: 90 },
      { id: 'inc', label: 'Include end date', type: 'select', value: 0, options: [[0, 'No'], [1, 'Yes (+1 day)']] },
    ],
    compute(v, f) {
      let a = parseDate(v.a || today()), b = parseDate(v.b || today()); if (!a || !b) return { main: { label: 'Days', value: '—' } };
      const sign = b < a ? -1 : 1; if (sign < 0) [a, b] = [b, a];
      const days = Math.round((b - a) / DAY) + (v.inc ? 1 : 0); let biz = 0;
      for (let t = a.getTime(); t < b.getTime() + (v.inc ? DAY : 0); t += DAY) { const wd = new Date(t).getUTCDay(); if (wd && wd !== 6) biz++; }
      let mo = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth(); if (b.getUTCDate() < a.getUTCDate()) mo--;
      return {
        main: { label: sign < 0 ? 'Days (end is before start)' : 'Days between', value: f.int(days) },
        items: [{ label: 'Weeks', value: `${Math.floor(days / 7)} weeks ${days % 7} days` }, { label: 'Months (whole)', value: f.int(mo) }, { label: 'Business days (Mon–Fri)', value: f.int(biz) }, { label: 'Hours', value: f.int(days * 24) }],
      };
    },
    content: {
      intro: `<p>How many days until a deadline, a holiday or a wedding? Pick two dates to count the days, weeks, whole months and business days between them.</p>`,
      how: `<p>By default the end date is not counted (from Monday to Wednesday is 2 days). Choose "Include end date" when you need to count both the first and last day, for example for hotel stays priced per day or leave applications. Business days exclude Saturdays and Sundays but not public holidays.</p>`,
      formula: `<p class="formula">Days = (end date − start date) ÷ 86,400,000 ms</p><p>Weeks = days ÷ 7. Business days count each Monday–Friday in the range.</p>`,
      example: `<p>From <strong>1 January 2027</strong> to <strong>1 April 2027</strong> is <strong>90 days</strong> (12 weeks 6 days), 3 whole months and 64 business days.</p>`,
      faqs: [
        ['Does it handle leap years?', 'Yes. Dates are counted on the real calendar, so 29 February is included in leap years.'],
        ['Are public holidays excluded?', 'No. Business days only exclude weekends, because holidays differ by country and region.'],
      ],
    },
  },
];

// December 2026 additions (finance + tools) live in calcs-more.js
CALCS.push(...MORE_CALCS);
Object.assign(ICONS, MORE_ICONS);

export const bySlug = Object.fromEntries(CALCS.map((c) => [c.slug, c]));
export const urlFor = (c) => `/${c.cat}/${c.slug}/`;
