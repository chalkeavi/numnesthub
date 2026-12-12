// Ten high-intent calculators added December 2026 (8 finance, 2 tools).
// Same registry shape as calcs.js; the maths lives in calc-math.js (unit-tested) and the 2026 US tax figures in tax-config.js.
// Extra keys used only by these entries: content.sources ([label, url][]), content.note (custom disclaimer),
// fixedCurrency (no currency picker; the calculator is US-specific), errors in compute() results.
import * as M from './calc-math.js';
import { US_TAX as T, US_RULES_CHECKED } from './tax-config.js';

const yearsOpts = (arr) => arr.map((y) => [y, `${y} years`]);
const bad = (errors) => ({ errors, main: { label: 'Check your inputs', value: '—' } });
const signed = (f, n) => (n < 0 ? '−' : '') + f.money(Math.abs(n));
const monthsText = (m) => { const y = Math.floor(m / 12), r = Math.round(m % 12); return [y ? `${y} yr${y > 1 ? 's' : ''}` : '', r ? `${r} mo` : ''].filter(Boolean).join(' ') || '0 mo'; };
const addMonths = (n) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); };

const CFPB_TOOLKIT = ['Your home loan toolkit (Consumer Financial Protection Bureau)', 'https://files.consumerfinance.gov/f/documents/cfpb_your-home-loan-toolkit_print.pdf'];
const FINANCE_NOTE = 'These are estimates for planning and education only, not financial, tax or legal advice. Check the numbers with a qualified professional before you act.';

export const MORE_CALCS = [
  // ───────────────────────────── 1. 1031 exchange ─────────────────────────────
  {
    slug: '1031-exchange',
    basedOn: { text: 'Section 1031 rules as described in the IRS Instructions for Form 8824 (realized gain, boot, basis of replacement property, 45/180-day deadlines).', checked: US_RULES_CHECKED }, cat: 'finance', icon: 'swap', anim: 'flip', fixedCurrency: 'USD',
    name: '1031 Exchange Calculator', short: '1031 Exchange',
    desc: 'Estimate the realized gain, deferred gain and taxable boot in a 1031 like-kind exchange of investment real estate, plus the basis of the new property.',
    fields: [
      { id: 'sale', label: 'Sale price of the property you sell', type: 'number', unit: 'money', value: 750000, min: 0, max: 50000000, step: 5000, slider: true },
      { id: 'basis', label: 'Adjusted basis (cost + improvements − depreciation)', type: 'number', unit: 'money', value: 400000, min: 0, step: 1000 },
      { id: 'costs', label: 'Selling and exchange costs', type: 'number', unit: 'money', value: 45000, min: 0, step: 500 },
      { id: 'replacement', label: 'Replacement property price', type: 'number', unit: 'money', value: 800000, min: 0, max: 50000000, step: 5000, slider: true },
      { id: 'cashBoot', label: 'Cash boot received (cash you keep)', type: 'number', unit: 'money', value: 25000, min: 0, step: 500, presets: [0, 25000, 50000] },
    ],
    compute(v, f) {
      const errors = M.validate(v, [['sale', 'Sale price', { min: 0 }], ['basis', 'Adjusted basis', { min: 0 }], ['costs', 'Selling costs', { min: 0 }], ['replacement', 'Replacement price', { min: 0 }], ['cashBoot', 'Cash boot', { min: 0 }]]);
      if (!errors.length && v.costs > v.sale) errors.push('Selling costs can’t be more than the sale price.');
      if (!errors.length && v.cashBoot > v.sale - v.costs) errors.push('Cash boot can’t be more than the sale price minus selling costs.');
      if (errors.length) return bad(errors);
      const r = M.exchange1031(v);
      if (r.realized <= 0) {
        return { main: { label: 'Realized gain', value: signed(f, r.realized), sub: 'No gain to defer. A loss in a like-kind exchange is not deductible; it carries into the new property’s basis.', tone: 'warn' }, items: [{ label: 'Amount realized', value: f.money(r.amountRealized) }, { label: 'Basis of replacement', value: f.money(r.newBasis) }] };
      }
      return {
        main: { label: 'Deferred gain', value: f.money(r.deferred), sub: r.recognized > 0 ? `${f.money(r.recognized)} of the gain is taxable this year as boot` : 'All of the gain is deferred', tone: r.recognized > 0 ? 'warn' : 'good' },
        items: [
          { label: 'Realized gain', value: f.money(r.realized) },
          { label: 'Taxable boot (recognized gain)', value: f.money(r.recognized) },
          { label: 'Amount realized (sale − costs)', value: f.money(r.amountRealized) },
          { label: 'Trade-down boot', value: f.money(r.tradeDown) },
          { label: 'Basis of replacement property', value: f.money(r.newBasis) },
        ],
        bar: [{ label: 'Deferred gain', value: r.deferred }, { label: 'Taxable boot', value: r.recognized }],
      };
    },
    content: {
      intro: `<p>A 1031 exchange lets you sell investment or business real estate and buy another property without paying tax on the gain right away. The gain is <em>deferred</em>, not forgiven: it is carried into the new property through a lower tax basis. This 1031 exchange calculator shows how much of your gain is deferred, how much becomes taxable “boot”, and what your basis in the replacement property will be.</p><p>Since 2018, section 1031 applies only to real property held for investment or for use in a business. Your home, and property held mainly for resale, don’t qualify.</p>`,
      how: `<p>Your <strong>realized gain</strong> is what you get for the old property after selling costs, minus its adjusted basis (what you paid, plus improvements, minus depreciation you have taken). In a fully deferred exchange, none of that gain is taxed now.</p><p>Gain becomes taxable when you receive <strong>boot</strong>: anything that is not like-kind property. The two common kinds are:</p><ul><li><strong>Cash boot</strong>: proceeds you keep instead of reinvesting.</li><li><strong>Trade-down (mortgage) boot</strong>: if the replacement costs less than the amount you realized, the difference is boot even if you took no cash, because it usually means a mortgage was paid off and not replaced.</li></ul><p>The taxable amount is the smaller of your realized gain and the boot. Everything else is deferred, and it lowers the basis of the new property, so you will pay it later if you sell without exchanging again.</p><p>This is a simplified model. Form 8824 nets liabilities you take on against liabilities you are relieved of, and cash you add, in ways that depend on the exact deal. Depreciation recapture and state taxes are not included.</p>`,
      formula: `<p class="formula">Amount realized = Sale price − Selling costs</p><p class="formula">Realized gain = Amount realized − Adjusted basis</p><p class="formula">Boot = max(Cash boot, Amount realized − Replacement price)</p><p class="formula">Taxable boot = min(Realized gain, Boot), not below 0</p><p class="formula">Deferred gain = Realized gain − Taxable boot</p><p class="formula">New basis = Replacement price − Deferred gain</p>`,
      example: `<p>You sell a rental for <strong>$750,000</strong> with <strong>$45,000</strong> of selling and exchange costs. Your adjusted basis is <strong>$400,000</strong>. You buy a <strong>$800,000</strong> replacement and keep <strong>$25,000</strong> in cash.</p><ol><li>Amount realized: $750,000 − $45,000 = $705,000.</li><li>Realized gain: $705,000 − $400,000 = <strong>$305,000</strong>.</li><li>No trade-down boot, because the replacement costs more than $705,000. Boot = the $25,000 cash.</li><li>Taxable boot: the smaller of $305,000 and $25,000 = <strong>$25,000</strong>.</li><li>Deferred gain: $305,000 − $25,000 = <strong>$280,000</strong>.</li><li>Basis of the new property: $800,000 − $280,000 = <strong>$520,000</strong>.</li></ol>`,
      faqs: [
        ['What is boot in a 1031 exchange?', 'Boot is anything you receive that is not like-kind property, such as cash you keep or debt that is paid off and not replaced. Boot is taxable up to the amount of your realized gain.'],
        ['What are the 1031 exchange deadlines?', 'According to the Form 8824 instructions, you must identify the replacement property within 45 days after you transfer the old property, and receive it within 180 days or by the due date (with extensions) of your tax return for that year, whichever is earlier.'],
        ['Can I do a 1031 exchange on my home?', 'No. For 2018 and later, section 1031 applies only to real property held for investment or used in a trade or business. A main home is not eligible, though it may qualify for a different exclusion.'],
        ['Is the deferred gain ever taxed?', 'Yes, usually. The deferred gain reduces your basis in the new property, so it is taxed when you sell that property in a taxable sale, unless you exchange again.'],
        ['Does this include depreciation recapture?', 'No. If you receive boot, part or all of the recognized gain may be taxed as ordinary income under the depreciation recapture rules. Ask a tax professional about your case.'],
      ],
      sources: [
        ['Instructions for Form 8824, Like-Kind Exchanges (IRS)', 'https://www.irs.gov/instructions/i8824'],
        ['Form 8824 instructions, PDF (IRS)', 'https://www.irs.gov/pub/irs-pdf/i8824.pdf'],
      ],
      note: FINANCE_NOTE,
    },
  },

  // ───────────────────────────── 2. Refinance break-even ─────────────────────────────
  {
    slug: 'refinance-break-even', cat: 'finance', icon: 'refresh', anim: 'spin',
    name: 'Mortgage Refinance Break-Even Calculator', short: 'Refinance Break-Even',
    seoTitle: 'Refinance Break-Even Calculator – Free & Instant | NumNestHub',
    desc: 'See your new mortgage payment, monthly savings, how many months it takes to recover closing costs, and the lifetime interest difference of refinancing.',
    fields: [
      { id: 'balance', label: 'Current loan balance', type: 'number', unit: 'money', value: 320000, min: 1000, max: 5000000, step: 1000, slider: true },
      { id: 'curRate', label: 'Current interest rate', type: 'number', suffix: '%', value: 7.25, min: 0, max: 20, step: 0.05, slider: true },
      { id: 'yearsLeft', label: 'Years left on current loan', type: 'number', suffix: 'years', value: 27, min: 1, max: 40, step: 1, slider: true },
      { id: 'newRate', label: 'New interest rate', type: 'number', suffix: '%', value: 6.25, min: 0, max: 20, step: 0.05, slider: true, presets: [5.5, 6, 6.5] },
      { id: 'newYears', label: 'New loan term', type: 'select', value: 30, options: yearsOpts([10, 15, 20, 25, 30]) },
      { id: 'closing', label: 'Closing costs', type: 'number', unit: 'money', value: 7500, min: 0, step: 100 },
    ],
    compute(v, f) {
      const errors = M.validate(v, [['balance', 'Loan balance', { min: 1 }], ['curRate', 'Current rate', { min: 0, max: 30 }], ['yearsLeft', 'Years left', { min: 1, max: 40 }], ['newRate', 'New rate', { min: 0, max: 30 }], ['closing', 'Closing costs', { min: 0 }]]);
      if (errors.length) return bad(errors);
      const r = M.refinance(v);
      const be = isFinite(r.breakEvenMonths) ? monthsText(Math.ceil(r.breakEvenMonths)) : 'Never';
      return {
        main: r.savings > 0
          ? { label: 'Break-even point', value: be, sub: `${f.money(r.savings)} a month lower payment recovers ${f.money(v.closing)} of closing costs in ${f.int(Math.ceil(r.breakEvenMonths))} months`, tone: 'good' }
          : { label: 'Break-even point', value: 'Never', sub: 'The new payment is not lower, so the closing costs are never recovered from payment savings', tone: 'warn' },
        items: [
          { label: 'New monthly payment (P&I)', value: f.money(r.newPmt) },
          { label: 'Current monthly payment (P&I)', value: f.money(r.curPmt) },
          { label: 'Monthly savings', value: signed(f, r.savings) },
          { label: 'Lifetime interest: current loan', value: f.money(r.curInterest) },
          { label: 'Lifetime interest: new loan', value: f.money(r.newInterest) },
          { label: r.interestDiff >= 0 ? 'Interest saved over the loan' : 'Extra interest over the loan', value: f.money(Math.abs(r.interestDiff)) },
          { label: 'Net after closing costs', value: signed(f, r.lifetimeNet) },
        ],
        bar: [{ label: 'Closing costs', value: v.closing }, { label: 'Yearly savings', value: Math.max(0, r.savings * 12) }],
      };
    },
    content: {
      intro: `<p>Refinancing replaces your mortgage with a new loan, usually to get a lower rate. It costs money up front, often thousands of dollars in closing costs, so the key question is how long it takes for the lower payment to pay those costs back. This refinance break-even calculator answers that, and also shows whether you pay more or less interest over the life of the loan.</p>`,
      how: `<p>The calculator works out the monthly principal-and-interest payment on your current balance twice: once at your current rate over the years you have left, and once at the new rate over the new term. The difference is your monthly saving. Divide the closing costs by that saving to get the break-even point in months. If you expect to sell or refinance again before then, the refinance probably won’t pay off.</p><p>Watch the lifetime interest line. Starting a new 30-year loan when you have 27 years left can lower the payment but stretch the debt over more months, which can mean more total interest even at a lower rate. Taxes, insurance and PMI are not included, and closing costs are assumed to be paid in cash, not added to the loan.</p>`,
      formula: `<p class="formula">Payment = B × r(1 + r)<sup>n</sup> / ((1 + r)<sup>n</sup> − 1)</p><p class="formula">Monthly savings = Current payment − New payment</p><p class="formula">Break-even months = Closing costs ÷ Monthly savings</p><p class="formula">Lifetime interest = Payment × n − B</p><p><strong>B</strong> is the current balance, <strong>r</strong> the monthly rate (annual rate ÷ 12) and <strong>n</strong> the number of monthly payments.</p>`,
      example: `<p>You owe <strong>$320,000</strong> at <strong>7.25%</strong> with <strong>27 years</strong> left. Your payment on that balance is about <strong>$2,253</strong>. A new <strong>30-year</strong> loan at <strong>6.25%</strong> would cost about <strong>$1,970</strong> a month, saving about <strong>$283</strong>.</p><p>With <strong>$7,500</strong> of closing costs, break-even is $7,500 ÷ $283 ≈ 26.5, so <strong>27 months</strong>. Over the full terms, the new loan’s interest is about $389,300 versus about $410,100 on the current loan, so you also save roughly $20,800 in interest, or about $13,300 after the closing costs.</p>`,
      faqs: [
        ['How do I calculate the refinance break-even point?', 'Divide your total closing costs by the amount the refinance lowers your monthly payment. $6,000 of costs and $200 a month of savings is a 30-month break-even.'],
        ['Is it worth refinancing for a 1% lower rate?', 'It depends on your closing costs and how long you will keep the loan. If you will stay well past the break-even point and the lifetime interest also falls, it usually makes sense.'],
        ['Why does my lifetime interest go up after refinancing?', 'Restarting the clock with a new 30-year term spreads the balance over more payments. Choose a shorter term, or keep paying your old payment amount, to avoid that.'],
        ['Should I roll closing costs into the loan?', 'You can, but then you pay interest on them and your balance is higher. This calculator assumes you pay the closing costs in cash.'],
      ],
      sources: [CFPB_TOOLKIT],
      note: FINANCE_NOTE,
    },
  },

  // ───────────────────────────── 3. Rent vs. buy ─────────────────────────────
  {
    slug: 'rent-vs-buy', cat: 'finance', icon: 'house', anim: 'bounce',
    name: 'Rent vs. Buy Calculator', short: 'Rent vs. Buy',
    desc: 'Compare the year-by-year net cost of renting and buying a home, including equity, appreciation and the opportunity cost of your down payment.',
    fields: [
      { id: 'price', label: 'Home price', type: 'number', unit: 'money', value: 400000, min: 10000, max: 5000000, step: 5000, slider: true },
      { id: 'downPct', label: 'Down payment', type: 'number', suffix: '%', value: 20, min: 0, max: 100, step: 1, slider: true, presets: [5, 10, 20] },
      { id: 'rate', label: 'Mortgage rate', type: 'number', suffix: '%', value: 6.5, min: 0, max: 20, step: 0.05, slider: true },
      { id: 'term', label: 'Loan term', type: 'select', value: 30, options: yearsOpts([10, 15, 20, 25, 30]) },
      { id: 'taxPct', label: 'Property tax (yearly)', type: 'number', suffix: '%', value: 1.1, min: 0, max: 5, step: 0.05 },
      { id: 'insurance', label: 'Home insurance (yearly)', type: 'number', unit: 'money', value: 1800, min: 0, step: 50 },
      { id: 'hoa', label: 'HOA fees (monthly)', type: 'number', unit: 'money', value: 0, min: 0, step: 10 },
      { id: 'maintPct', label: 'Maintenance (yearly, % of value)', type: 'number', suffix: '%', value: 1, min: 0, max: 10, step: 0.1, presets: [1, 1.5, 2] },
      { id: 'rent', label: 'Monthly rent', type: 'number', unit: 'money', value: 2200, min: 0, max: 50000, step: 50, slider: true },
      { id: 'rentInc', label: 'Rent increase (yearly)', type: 'number', suffix: '%', value: 3, min: 0, max: 20, step: 0.5 },
      { id: 'appreciation', label: 'Home appreciation (yearly)', type: 'number', suffix: '%', value: 3.5, min: -10, max: 20, step: 0.5 },
      { id: 'invReturn', label: 'Investment return on the down payment', type: 'number', suffix: '%', value: 6, min: 0, max: 20, step: 0.5, presets: [4, 6, 8] },
      { id: 'years', label: 'Years to compare', type: 'number', suffix: 'years', value: 10, min: 1, max: 40, step: 1, slider: true },
      { id: 'sellPct', label: 'Selling costs when you sell (% of value)', type: 'number', suffix: '%', value: 6, min: 0, max: 15, step: 0.5, presets: [0, 3, 6] },
    ],
    compute(v, f) {
      const errors = M.validate(v, [['sellPct', 'Selling costs', { min: 0, max: 20 }], ['price', 'Home price', { min: 1 }], ['downPct', 'Down payment', { min: 0, max: 100 }], ['rate', 'Mortgage rate', { min: 0, max: 30 }], ['taxPct', 'Property tax', { min: 0, max: 10 }], ['insurance', 'Insurance', { min: 0 }], ['hoa', 'HOA fees', { min: 0 }], ['maintPct', 'Maintenance', { min: 0, max: 20 }], ['rent', 'Monthly rent', { min: 0 }], ['rentInc', 'Rent increase', { min: 0, max: 50 }], ['appreciation', 'Home appreciation', { min: -20, max: 30 }], ['invReturn', 'Investment return', { min: 0, max: 30 }], ['years', 'Years to compare', { min: 1, max: 40, int: true }]]);
      if (errors.length) return bad(errors);
      const r = M.rentVsBuy(v); const L = r.last; const diff = L.rentNet - L.buyNet;
      return {
        main: { label: `After ${v.years} year${v.years > 1 ? 's' : ''}`, value: diff >= 0 ? `Buying is cheaper by ${f.money(diff)}` : `Renting is cheaper by ${f.money(-diff)}`, sub: r.breakEvenYear ? `Buying becomes cheaper than renting in year ${r.breakEvenYear}` : `Buying does not catch up with renting within ${v.years} years`, tone: diff >= 0 ? 'good' : 'warn' },
        items: [
          { label: 'Net cost of buying', value: signed(f, L.buyNet) },
          { label: 'Net cost of renting', value: f.money(L.rentNet) },
          { label: 'Monthly mortgage (P&I)', value: f.money(r.pmt) },
          { label: 'Home equity at the end', value: f.money(L.equity) },
          { label: 'Lost return on down payment', value: f.money(L.opportunity) },
          { label: 'Down payment', value: f.money(r.down) },
        ],
        bar: [{ label: 'Buy net cost', value: Math.max(0, L.buyNet) }, { label: 'Rent net cost', value: L.rentNet }],
        table: { title: 'Year-by-year net cost', head: ['Year', 'Rent (total)', 'Buy (net)', 'Home equity', 'Cheaper'], rows: r.rows.map((x) => [x.year, f.money(x.rentNet), signed(f, x.buyNet), f.money(x.equity), x.buyNet < x.rentNet ? 'Buy' : 'Rent']) },
      };
    },
    content: {
      intro: `<p>Is it cheaper to rent or to buy? The honest answer depends on how long you stay, how fast rents and prices rise, and what your down payment could have earned if you invested it instead. This rent vs. buy calculator adds up the real cost of each option year by year, so you can see when (or whether) buying pulls ahead.</p>`,
      how: `<p><strong>Renting</strong> costs the rent you pay, which rises once a year by the rent increase you enter.</p><p><strong>Buying</strong> costs your down payment, mortgage payments, property tax, insurance, HOA fees and maintenance. But you also build <strong>equity</strong>: what you would walk away with if you sold, meaning the home’s value minus selling costs (agent fees, transfer taxes) minus what you still owe. That money comes back to you, so it is subtracted from the cost.</p><p>Finally, the down payment is money you could have invested. The calculator adds the return you give up on it (the <strong>opportunity cost</strong>), compounded yearly at the rate you choose. The lower net cost wins.</p><p>Not included: closing costs when you buy, tax effects (mortgage interest deduction, capital gains), PMI, and investing any monthly difference between the two options.</p>`,
      formula: `<p class="formula">Rent net cost (year t) = Σ monthly rent, rising by the rent increase each year</p><p class="formula">Buy net cost (year t) = Down payment + Σ (mortgage + tax + insurance + HOA + maintenance) − Equity<sub>t</sub> + Opportunity cost<sub>t</sub></p><p class="formula">Equity<sub>t</sub> = Price × (1 + appreciation)<sup>t</sup> × (1 − selling costs) − Loan balance<sub>t</sub></p><p class="formula">Opportunity cost<sub>t</sub> = Down payment × ((1 + investment return)<sup>t</sup> − 1)</p><p>Property tax and maintenance are a percentage of the home’s value at the start of each year.</p>`,
      example: `<p>A small check you can do by hand: a <strong>$100,000</strong> home with <strong>20%</strong> down, a 0% loan over 10 years ($667 a month, $8,000 a year), 1% property tax and no appreciation, compared with <strong>$1,000</strong> a month rent and a 5% investment return. Selling costs are set to 0 to keep the sums simple.</p><ol><li>Buying, year 1: you pay $20,000 + $8,000 + $1,000 tax = $29,000.</li><li>You own $100,000 − $72,000 still owed = $28,000 of equity.</li><li>Your $20,000 down payment could have earned 5% = $1,000.</li><li>Net cost of buying: $29,000 − $28,000 + $1,000 = <strong>$2,000</strong>.</li><li>Net cost of renting: 12 × $1,000 = <strong>$12,000</strong>. Buying is cheaper in year 1.</li></ol><p>With the default numbers above (a $400,000 home, 20% down, 6.5% rate, $2,200 rent, 6% selling costs), renting is cheaper for the first four years and buying pulls ahead in year 5. That is why how long you stay matters so much.</p>`,
      faqs: [
        ['How long do I need to stay for buying to be worth it?', 'It depends on prices, rents and rates in your area. Look at the year in the table where “Cheaper” switches to Buy. Remember that selling costs are not included, so add a few years of margin.'],
        ['Why include the opportunity cost of the down payment?', 'Money tied up in a home could otherwise be invested. Ignoring what it would have earned makes buying look cheaper than it is.'],
        ['Is rent just “throwing money away”?', 'No. Rent buys housing, just as mortgage interest, property tax, insurance and maintenance do. Only the principal you repay and any appreciation build wealth for a buyer.'],
        ['What maintenance percentage should I use?', 'Many planners budget about 1% to 2% of the home’s value a year for repairs and upkeep. Older homes usually need more.'],
      ],
      sources: [CFPB_TOOLKIT],
      note: FINANCE_NOTE,
    },
  },

  // ───────────────────────────── 4. HELOC ─────────────────────────────
  {
    slug: 'heloc-payment', cat: 'finance', icon: 'key', anim: 'swing',
    name: 'HELOC Payment Calculator', short: 'HELOC Payment',
    desc: 'Estimate your HELOC payment: the interest-only payment during the draw period and the fully amortized payment once the repayment period starts.',
    fields: [
      { id: 'line', label: 'Credit line', type: 'number', unit: 'money', value: 100000, min: 1000, max: 2000000, step: 1000, slider: true },
      { id: 'drawn', label: 'Amount drawn', type: 'number', unit: 'money', value: 50000, min: 0, max: 2000000, step: 1000, slider: true },
      { id: 'rate', label: 'Interest rate', type: 'number', suffix: '%', value: 8.5, min: 0, max: 25, step: 0.05, slider: true, presets: [7.5, 8.5, 9.5] },
      { id: 'drawYears', label: 'Draw period', type: 'select', value: 10, options: yearsOpts([3, 5, 10, 15]) },
      { id: 'repayYears', label: 'Repayment period', type: 'select', value: 20, options: yearsOpts([5, 10, 15, 20, 25]) },
    ],
    compute(v, f) {
      const errors = M.validate(v, [['line', 'Credit line', { min: 1 }], ['drawn', 'Amount drawn', { min: 0 }], ['rate', 'Interest rate', { min: 0, max: 30 }]]);
      if (!errors.length && v.drawn > v.line) errors.push('Amount drawn can’t be more than the credit line.');
      if (errors.length) return bad(errors);
      const r = M.heloc(v);
      return {
        main: { label: 'Interest-only payment (draw period)', value: f.money(r.interestOnly), sub: `Then ${f.money(r.amortized)} a month for ${v.repayYears} years once repayment starts`, tone: 'good' },
        items: [
          { label: 'Repayment-period payment', value: f.money(r.amortized) },
          { label: 'Payment increase at repayment', value: f.money(r.jump) },
          { label: `Interest during ${v.drawYears}-year draw`, value: f.money(r.drawInterest) },
          { label: 'Interest during repayment', value: f.money(r.repayInterest) },
          { label: 'Total interest', value: f.money(r.totalInterest) },
          { label: 'Credit still available', value: f.money(r.available) },
        ],
        bar: [{ label: 'Amount drawn', value: v.drawn }, { label: 'Total interest', value: r.totalInterest }],
      };
    },
    content: {
      intro: `<p>A home equity line of credit (HELOC) works like a credit card secured by your home. During the <strong>draw period</strong> you can borrow and often pay only interest. When the <strong>repayment period</strong> starts, you can no longer borrow and must pay back principal plus interest, so the payment can jump sharply. This HELOC payment calculator shows both payments so there are no surprises.</p>`,
      how: `<p>During the draw period, an interest-only payment is just the balance times the monthly rate. It does not reduce what you owe. When repayment starts, the remaining balance is spread over the repayment period like a regular loan.</p><p>Most HELOCs have a <strong>variable rate</strong> tied to an index such as the prime rate, so the real payment will move as rates change. The calculator assumes the rate you enter stays the same, that you draw the full amount at the start, and that you pay only interest during the draw period.</p>`,
      formula: `<p class="formula">Interest-only payment = Balance × (annual rate ÷ 12)</p><p class="formula">Repayment payment = B × r(1 + r)<sup>n</sup> / ((1 + r)<sup>n</sup> − 1)</p><p><strong>B</strong> is the balance at the end of the draw period, <strong>r</strong> the monthly rate and <strong>n</strong> the months in the repayment period.</p>`,
      example: `<p>You draw <strong>$50,000</strong> at <strong>8.5%</strong>. During the 10-year draw period the interest-only payment is $50,000 × 0.085 ÷ 12 = <strong>$354.17</strong> a month.</p><p>When the 20-year repayment period starts, the payment becomes about <strong>$433.91</strong> a month, an increase of about $80. Total interest is about $42,500 during the draw period plus about $54,139 during repayment.</p>`,
      faqs: [
        ['What happens when the HELOC draw period ends?', 'You can no longer borrow, and your payment usually rises because you start repaying principal as well as interest. Some HELOCs instead require the full balance as a lump (balloon) payment, so read your agreement.'],
        ['Is a HELOC rate fixed or variable?', 'Most HELOC rates are variable and follow an index such as the prime rate plus a margin. Some lenders let you lock part of the balance at a fixed rate.'],
        ['Can I pay principal during the draw period?', 'Usually yes. Paying principal early lowers your interest and makes the jump at repayment smaller.'],
        ['Can I lose my home with a HELOC?', 'Yes. A HELOC is secured by your home, so if you cannot repay, the lender can foreclose.'],
      ],
      sources: [['What you should know about home equity lines of credit (Consumer Financial Protection Bureau)', 'https://files.consumerfinance.gov/f/documents/cfpb_heloc-brochure.pdf']],
      note: FINANCE_NOTE,
    },
  },

  // ───────────────────────────── 5. Car lease vs. buy ─────────────────────────────
  {
    slug: 'car-lease-vs-buy', cat: 'finance', icon: 'car', anim: 'rocket',
    name: 'Car Lease vs. Buy Calculator', short: 'Lease vs. Buy Car',
    desc: 'Compare the total cost of leasing a car with buying it on a loan over the same period, counting the resale value and the loan balance still owed.',
    fields: [
      { id: 'leasePmt', label: 'Lease monthly payment', type: 'number', unit: 'money', value: 450, min: 0, max: 10000, step: 10, slider: true },
      { id: 'leaseTerm', label: 'Lease term', type: 'select', value: 36, options: [[24, '24 months'], [36, '36 months'], [39, '39 months'], [48, '48 months']] },
      { id: 'dueAtSigning', label: 'Due at signing', type: 'number', unit: 'money', value: 3000, min: 0, step: 100 },
      { id: 'price', label: 'Purchase price', type: 'number', unit: 'money', value: 38000, min: 1000, max: 500000, step: 500, slider: true },
      { id: 'down', label: 'Down payment', type: 'number', unit: 'money', value: 5000, min: 0, step: 500 },
      { id: 'loanRate', label: 'Loan rate', type: 'number', suffix: '%', value: 6.5, min: 0, max: 30, step: 0.05, presets: [4.9, 6.5, 8.9] },
      { id: 'loanTerm', label: 'Loan term', type: 'select', value: 60, options: [[36, '36 months'], [48, '48 months'], [60, '60 months'], [72, '72 months'], [84, '84 months']] },
      { id: 'resale', label: 'Expected resale value at lease end', type: 'number', unit: 'money', value: 22000, min: 0, step: 500 },
    ],
    compute(v, f) {
      const errors = M.validate(v, [['leasePmt', 'Lease payment', { min: 0 }], ['dueAtSigning', 'Due at signing', { min: 0 }], ['price', 'Purchase price', { min: 1 }], ['down', 'Down payment', { min: 0 }], ['loanRate', 'Loan rate', { min: 0, max: 40 }], ['resale', 'Resale value', { min: 0 }]]);
      if (!errors.length && v.down > v.price) errors.push('Down payment can’t be more than the purchase price.');
      if (errors.length) return bad(errors);
      const r = M.carLeaseVsBuy(v);
      return {
        main: { label: `Cheaper over ${v.leaseTerm} months`, value: r.diff >= 0 ? `Buying, by ${f.money(r.diff)}` : `Leasing, by ${f.money(-r.diff)}`, sub: `Lease ${f.money(r.leaseCost)} vs. buy ${f.money(r.buyCost)}`, tone: 'good' },
        items: [
          { label: 'Total cost of leasing', value: f.money(r.leaseCost) },
          { label: 'Net cost of buying', value: signed(f, r.buyCost) },
          { label: 'Loan payment', value: f.money(r.loanPmt) },
          { label: `Loan payments in ${r.paidMonths} months`, value: f.money(r.paid) },
          { label: 'Loan balance still owed', value: f.money(r.owed) },
          { label: 'Your equity in the car', value: signed(f, r.equity) },
        ],
        bar: [{ label: 'Lease cost', value: r.leaseCost }, { label: 'Buy net cost', value: Math.max(0, r.buyCost) }],
      };
    },
    content: {
      intro: `<p>Leasing gives you a lower monthly payment and a new car every few years. Buying costs more each month, but at the end you own something you can sell. This car lease vs. buy calculator compares the two over exactly the same period, the length of the lease, so the numbers are fair.</p>`,
      how: `<p><strong>Leasing</strong> costs what is due at signing plus every monthly payment. At the end you hand the car back and own nothing.</p><p><strong>Buying</strong> costs your down payment plus the loan payments you make during the same months. At the end you own a car worth its resale value, but you may still owe part of the loan. Your <strong>equity</strong> is the resale value minus the loan balance, and it is subtracted from the cost of buying.</p><p>Not included: sales tax and fees (which differ by state and by lease or purchase), lease excess-mileage and wear charges, insurance differences, maintenance, and what your down payment could have earned. If you drive more miles than the lease allows, leasing gets more expensive.</p>`,
      formula: `<p class="formula">Lease cost = Due at signing + Lease payment × Lease months</p><p class="formula">Loan payment = L × r(1 + r)<sup>n</sup> / ((1 + r)<sup>n</sup> − 1), where L = Price − Down payment</p><p class="formula">Buy net cost = Down payment + Loan payment × Lease months − (Resale value − Loan balance)</p>`,
      example: `<p>A <strong>$450</strong>/month lease for <strong>36 months</strong> with <strong>$3,000</strong> due at signing costs $3,000 + $450 × 36 = <strong>$19,200</strong>.</p><p>Buying the same <strong>$38,000</strong> car with <strong>$5,000</strong> down and a <strong>6.5%</strong>, 60-month loan on $33,000 costs about $645.68 a month. After 36 months you have paid about $23,245 and still owe about $14,495. If the car is worth <strong>$22,000</strong>, your equity is about $7,505, so buying costs $5,000 + $23,245 − $7,505 ≈ <strong>$20,739</strong>. Here leasing is about $1,539 cheaper over three years, but if you keep the car longer, buying usually wins.</p>`,
      faqs: [
        ['Is it better to lease or buy a car?', 'Leasing is often cheaper over a short period if you drive within the mileage limit and like a new car every few years. Buying is usually cheaper if you keep the car for many years after the loan is paid off.'],
        ['What is included in “due at signing”?', 'It often includes the first month’s payment, a down payment (capitalized cost reduction), fees and taxes. If your due-at-signing amount already includes the first payment, subtract one payment from the lease term or the result will count it twice.'],
        ['How do I estimate resale value?', 'Look up what similar cars of the same age and mileage sell for. Many cars keep roughly half to two-thirds of their value after three years, but this varies a lot by model.'],
        ['What are lease excess-mileage charges?', 'Leases set a yearly mileage limit. Going over usually costs a fee per mile at the end of the lease, along with any charges for excess wear.'],
      ],
      sources: [
        ['What should I know about leasing versus buying a car? (Consumer Financial Protection Bureau)', 'https://www.consumerfinance.gov/ask-cfpb/what-should-i-know-about-leasing-versus-buying-a-car-en-815/'],
        ['Financing or leasing a car (Federal Trade Commission)', 'https://consumer.ftc.gov/articles/financing-or-leasing-car'],
      ],
      note: FINANCE_NOTE,
    },
  },

  // ───────────────────────────── 6. Self-employed quarterly estimated tax ─────────────────────────────
  {
    slug: 'quarterly-estimated-tax',
    basedOn: { text: T.basedOn, checked: T.checked }, cat: 'finance', icon: 'receipt', anim: 'print', fixedCurrency: 'USD',
    name: 'Quarterly Estimated Tax Calculator for Self-Employed', short: 'Quarterly Estimated Tax',
    seoTitle: `Quarterly Estimated Tax Calculator (${T.year}) for Self-Employed | NumNestHub`,
    desc: `Estimate your ${T.year} self-employment tax, federal income tax and quarterly estimated tax payment, using IRS brackets, standard deduction and wage base.`,
    fields: [
      { id: 'se', label: 'Net self-employment income (profit)', type: 'number', unit: 'money', value: 85000, min: 0, max: 5000000, step: 1000, slider: true },
      { id: 'wages', label: 'W-2 wages (if you also have a job)', type: 'number', unit: 'money', value: 0, min: 0, step: 1000 },
      { id: 'other', label: 'Other taxable income (interest, etc.)', type: 'number', unit: 'money', value: 0, min: 0, step: 500 },
      { id: 'status', label: 'Filing status', type: 'select', value: 'single', options: [['single', 'Single'], ['mfj', 'Married filing jointly / surviving spouse'], ['mfs', 'Married filing separately'], ['hoh', 'Head of household']] },
      { id: 'itemize', label: 'Deductions', type: 'select', value: 0, options: [[0, `Standard deduction (${T.year})`], [1, 'Itemize']] },
      { id: 'itemized', label: 'Itemized deductions', type: 'number', unit: 'money', value: 0, min: 0, step: 500, when: (v) => Number(v.itemize) === 1 },
      { id: 'qbi', label: 'Qualified business income deduction', type: 'select', value: 1, options: [[1, 'Yes, take the 20% QBI deduction'], [0, 'No']] },
      { id: 'withheld', label: 'Tax already withheld this year', type: 'number', unit: 'money', value: 0, min: 0, step: 100 },
    ],
    compute(v, f) {
      const errors = M.validate(v, [['se', 'Self-employment income', { min: 0 }], ['wages', 'W-2 wages', { min: 0 }], ['other', 'Other income', { min: 0 }], ['withheld', 'Tax withheld', { min: 0 }], ...(Number(v.itemize) === 1 ? [['itemized', 'Itemized deductions', { min: 0 }]] : [])]);
      if (errors.length) return bad(errors);
      const r = M.seEstimatedTax({ ...v, itemize: Number(v.itemize) === 1, qbi: Number(v.qbi) === 1 }, T);
      const items = [
        { label: 'Self-employment tax', value: f.money(r.seTax) },
        { label: 'Federal income tax', value: f.money(r.incomeTax) },
        { label: `Total ${T.year} federal tax`, value: f.money(r.total) },
        { label: 'Taxable income', value: f.money(r.taxable) },
        { label: 'Deduction for ½ SE tax', value: f.money(r.halfSe) },
        { label: r.qbiOverThreshold ? 'QBI deduction (not applied: over threshold)' : 'QBI deduction', value: f.money(r.qbiDed) },
        { label: 'Marginal tax bracket', value: f.pct(r.marginal * 100, 0) },
      ];
      if (r.addlMed > 0) items.splice(2, 0, { label: 'Additional Medicare Tax (0.9%)', value: f.money(r.addlMed) });
      return {
        main: { label: 'Quarterly estimated payment', value: f.money(r.quarterly), sub: r.due < 1000 ? `You expect to owe ${f.money(r.due)} after withholding. Under $1,000, estimated payments are generally not required.` : `${f.money(r.due)} for the year, due in four equal payments`, tone: 'good' },
        items,
        bar: [{ label: 'Self-employment tax', value: r.seTax + r.addlMed }, { label: 'Income tax', value: r.incomeTax }],
        table: { title: `${T.year} payment due dates`, open: true, head: ['Payment', 'Due date', 'Amount'], rows: T.dueDates.map((d, i) => [`Q${i + 1}`, d, f.money(r.quarterly)]) },
      };
    },
    content: {
      intro: `<p>If you work for yourself, no employer withholds tax from your pay, so the IRS expects you to pay during the year through <strong>quarterly estimated tax payments</strong>. This calculator estimates your ${T.year} self-employment tax and federal income tax and splits the total into four payments. It uses the ${T.year} tax brackets, standard deduction and Social Security wage base published by the IRS, listed under Sources below.</p>`,
      how: `<p><strong>Self-employment (SE) tax</strong> is Social Security and Medicare for people who work for themselves. It is 15.3%: 12.4% for Social Security and 2.9% for Medicare, charged on 92.35% of your net profit. The Social Security part stops at the ${T.year} wage base of <strong>$${T.ssWageBase.toLocaleString('en-US')}</strong>, which is shared with any W-2 wages you earn. Medicare has no cap, and an extra 0.9% Additional Medicare Tax applies above $200,000 (single), $250,000 (married filing jointly) or $125,000 (married filing separately). You owe no SE tax if net earnings are under $400.</p><p><strong>Income tax</strong> is figured on your taxable income: total income, minus half of your SE tax, minus the standard (or itemized) deduction, minus the qualified business income (QBI) deduction of up to 20% of business profit. The calculator applies the QBI deduction only when taxable income is at or below the ${T.year} threshold ($${T.qbiThreshold.single.toLocaleString('en-US')} single, $${T.qbiThreshold.mfj.toLocaleString('en-US')} married filing jointly). Above it, limits apply that depend on your business, so it is left out and you should use Form 8995-A.</p><p>Not included: tax credits (such as the child tax credit), state tax, capital gains rates, the self-employed health insurance and retirement deductions, and the safe-harbor option of paying 100% (or 110%) of last year’s tax. Those can lower what you need to pay.</p>`,
      formula: `<p class="formula">Net earnings = Net profit × 92.35%</p><p class="formula">SE tax = 12.4% × min(Net earnings, $${T.ssWageBase.toLocaleString('en-US')} − W-2 wages) + 2.9% × Net earnings</p><p class="formula">Taxable income = Income − ½ SE tax − Deduction − QBI deduction</p><p class="formula">QBI deduction = 20% × min(Profit − ½ SE tax, Taxable income before QBI)</p><p class="formula">Quarterly payment = (SE tax + Income tax − Withholding) ÷ 4</p><p>${T.year} standard deduction: $${T.standardDeduction.single.toLocaleString('en-US')} single or married filing separately, $${T.standardDeduction.mfj.toLocaleString('en-US')} married filing jointly, $${T.standardDeduction.hoh.toLocaleString('en-US')} head of household. Income tax uses the ${T.year} rate schedules for your filing status (10%, 12%, 22%, 24%, 32%, 35% and 37%).</p>`,
      example: `<p>A single freelancer with <strong>$80,000</strong> of net profit and no other income:</p><ol><li>Net earnings: $80,000 × 92.35% = $73,880.</li><li>SE tax: $73,880 × 12.4% = $9,161.12 plus $73,880 × 2.9% = $2,142.52, total <strong>$11,303.64</strong>.</li><li>Income: $80,000 − half of SE tax ($5,651.82) = $74,348.18; minus the $16,100 standard deduction = $58,248.18.</li><li>QBI deduction: 20% × $58,248.18 = $11,649.64, leaving taxable income of $46,598.54.</li><li>Income tax: 10% of the first $12,400 = $1,240, plus 12% of $34,198.54 = $4,103.83, total <strong>$5,343.83</strong>.</li><li>Total: $16,647.47, or about <strong>$4,161.87 a quarter</strong>.</li></ol>`,
      faqs: [
        ['Who has to pay quarterly estimated taxes?', 'According to the 2026 Form 1040-ES instructions, you generally must pay estimated tax if you expect to owe at least $1,000 after withholding and refundable credits, and your withholding and credits will be less than the smaller of 90% of this year’s tax or 100% of last year’s tax (110% if last year’s AGI was over $150,000, or $75,000 if married filing separately).'],
        [`When are ${T.year} estimated tax payments due?`, `For ${T.year}: ${T.dueDates.join(', ')}. If a date falls on a weekend or legal holiday, the payment is due the next business day.`],
        ['How is self-employment tax calculated?', `Multiply net profit by 92.35%, then apply 12.4% Social Security tax up to the $${T.ssWageBase.toLocaleString('en-US')} wage base (reduced by any W-2 wages) and 2.9% Medicare tax on all of it. Half of the SE tax is deductible when figuring income tax.`],
        ['What is the safe harbor for estimated taxes?', 'If you pay at least 100% of last year’s total tax in four equal installments (110% if your prior-year AGI was over $150,000), you generally avoid the underpayment penalty even if you owe more when you file.'],
        ['Does this include state taxes?', 'No. It estimates US federal tax only. Most states have their own estimated tax rules.'],
      ],
      sources: T.sources,
      note: `Figures checked against IRS.gov on ${T.checked}. This is an estimate, not tax advice. Your actual tax depends on credits, other deductions and your full return; confirm with Form 1040-ES or a tax professional.`,
    },
  },

  // ───────────────────────────── 7. Roth conversion ─────────────────────────────
  {
    slug: 'roth-conversion',
    basedOn: { text: 'IRS Retirement plans FAQs regarding IRAs and Publication 590-A: a Roth conversion is taxable in the year converted and can’t be recharacterized after 2017.', checked: US_RULES_CHECKED }, cat: 'finance', icon: 'growth', anim: 'grow', fixedCurrency: 'USD',
    name: 'Roth Conversion Calculator', short: 'Roth Conversion',
    desc: 'Compare converting a traditional IRA to a Roth IRA with leaving it alone: tax due now and the after-tax value of each choice when you withdraw.',
    fields: [
      { id: 'amount', label: 'Amount to convert', type: 'number', unit: 'money', value: 50000, min: 0, max: 10000000, step: 1000, slider: true },
      { id: 'curRate', label: 'Current tax rate', type: 'number', suffix: '%', value: 22, min: 0, max: 60, step: 1, presets: [12, 22, 24, 32] },
      { id: 'retRate', label: 'Expected tax rate in retirement', type: 'number', suffix: '%', value: 24, min: 0, max: 60, step: 1, presets: [12, 22, 24] },
      { id: 'years', label: 'Years until withdrawal', type: 'number', suffix: 'years', value: 15, min: 1, max: 60, step: 1, slider: true },
      { id: 'ret', label: 'Expected return (yearly)', type: 'number', suffix: '%', value: 6, min: 0, max: 20, step: 0.5, presets: [5, 6, 7] },
      { id: 'payFrom', label: 'Pay the conversion tax from', type: 'select', value: 'ira', options: [['ira', 'The converted money'], ['outside', 'Other savings (outside the IRA)']] },
    ],
    compute(v, f) {
      const errors = M.validate(v, [['amount', 'Amount to convert', { min: 0 }], ['curRate', 'Current tax rate', { min: 0, max: 60 }], ['retRate', 'Retirement tax rate', { min: 0, max: 60 }], ['years', 'Years until withdrawal', { min: 1, max: 60 }], ['ret', 'Expected return', { min: 0, max: 30 }]]);
      if (errors.length) return bad(errors);
      const r = M.rothConversion(v);
      return {
        main: { label: `After-tax value in ${v.years} years`, value: Math.abs(r.advantage) < 0.5 ? 'About the same' : r.advantage > 0 ? `Converting wins by ${f.money(r.advantage)}` : `Not converting wins by ${f.money(-r.advantage)}`, sub: `Tax due now if you convert: ${f.money(r.taxNow)}`, tone: r.advantage >= 0 ? 'good' : 'warn' },
        items: [
          { label: 'Tax due now', value: f.money(r.taxNow) },
          { label: 'After-tax value if you convert', value: f.money(r.convertValue) },
          { label: 'After-tax value if you don’t', value: f.money(r.keepValue) },
          { label: 'Growth multiple', value: `${f.num(r.growth, 3)}×` },
        ],
        bar: [{ label: 'Convert', value: r.convertValue }, { label: 'Don’t convert', value: r.keepValue }],
      };
    },
    content: {
      intro: `<p>A Roth conversion moves money from a traditional IRA (taxed when you withdraw) into a Roth IRA (tax-free when you withdraw, if the rules are met). The catch is that you pay income tax on the converted amount now. This Roth conversion calculator compares the after-tax value of converting with leaving the money where it is.</p>`,
      how: `<p>If you <strong>don’t convert</strong>, the money grows tax-deferred and is taxed at your retirement tax rate when you take it out.</p><p>If you <strong>convert</strong>, you pay tax at today’s rate and the money then grows tax-free. How you pay that tax matters:</p><ul><li><strong>From the converted money</strong>: less goes into the Roth. In this case converting wins only if your tax rate in retirement will be higher than it is today. With equal rates the result is exactly the same.</li><li><strong>From other savings</strong>: the whole amount goes into the Roth, which effectively shelters more money. For a fair comparison, the calculator assumes that in the “don’t convert” case the same cash stays invested at the same return (taxes on its growth are ignored, which slightly favours not converting).</li></ul><p>A conversion adds to this year’s income, so a large one can push you into a higher bracket; use your marginal rate on the extra income. Conversions made on or after January 1, 2018 can’t be undone (recharacterized). If you are under 59½, tax withheld from the conversion may also count as an early distribution.</p>`,
      formula: `<p class="formula">Tax now = Conversion × Current rate</p><p class="formula">Don’t convert = Conversion × (1 + g)<sup>n</sup> × (1 − Retirement rate)</p><p class="formula">Convert (tax from IRA) = (Conversion − Tax now) × (1 + g)<sup>n</sup></p><p class="formula">Convert (tax from savings) = Conversion × (1 + g)<sup>n</sup>; compared with the above plus Tax now × (1 + g)<sup>n</sup></p><p><strong>g</strong> is the yearly return and <strong>n</strong> the years until withdrawal.</p>`,
      example: `<p>You convert <strong>$50,000</strong> at a <strong>22%</strong> rate today and expect <strong>24%</strong> in retirement, with <strong>15 years</strong> of growth at <strong>6%</strong> (1.06<sup>15</sup> ≈ 2.3966).</p><ol><li>Tax now: $50,000 × 22% = <strong>$11,000</strong>.</li><li>Convert, paying tax from the IRA: $39,000 × 2.3966 ≈ <strong>$93,466</strong> tax-free.</li><li>Don’t convert: $50,000 × 2.3966 × (1 − 0.24) ≈ <strong>$91,069</strong> after tax.</li><li>Converting comes out about <strong>$2,397</strong> ahead, only because the retirement rate is higher.</li></ol>`,
      faqs: [
        ['Is a Roth conversion taxable?', 'Yes. The IRS says a conversion to a Roth IRA results in taxation of any untaxed amounts in the traditional IRA. The converted amount is added to your income for the year and reported on Form 8606.'],
        ['When does a Roth conversion make sense?', 'Usually when you expect a higher tax rate later than today, when you can pay the tax from savings outside the IRA, or in a low-income year (for example between retirement and Social Security).'],
        ['Can I undo a Roth conversion?', 'No. Conversions made on or after January 1, 2018 can’t be recharacterized back to a traditional IRA.'],
        ['Are there income limits for converting?', 'No. Anyone with a traditional IRA can convert, regardless of income. Income limits apply to direct Roth contributions, not to conversions.'],
      ],
      sources: [
        ['Retirement plans FAQs regarding IRAs (IRS)', 'https://www.irs.gov/retirement-plans/retirement-plans-faqs-regarding-iras'],
        ['Publication 590-A, Contributions to IRAs (IRS)', 'https://www.irs.gov/publications/p590a'],
      ],
      note: FINANCE_NOTE,
    },
  },

  // ───────────────────────────── 8. Debt payoff ─────────────────────────────
  {
    slug: 'debt-payoff', cat: 'finance', icon: 'card', anim: 'stack',
    name: 'Debt Payoff Calculator: Avalanche vs. Snowball', short: 'Debt Avalanche vs. Snowball',
    seoTitle: 'Debt Avalanche vs. Snowball Calculator | NumNestHub',
    desc: 'List your debts and an extra monthly payment to compare the debt avalanche and debt snowball methods: payoff date and total interest side by side.',
    fields: [
      { id: 'debts', label: 'Your debts', type: 'rows', addLabel: '+ Add debt', columns: [{ label: 'Debt', type: 'text', placeholder: 'Name', def: 'Debt' }, { label: 'Balance', type: 'number', def: 1000 }, { label: 'Rate %', type: 'number', def: 15, step: 0.1 }, { label: 'Min / mo', type: 'number', def: 50 }], value: [['Credit card', 7500, 24.9, 190], ['Personal loan', 3000, 10.5, 95], ['Store card', 900, 19.9, 35]] },
      { id: 'extra', label: 'Extra payment each month', type: 'number', unit: 'money', value: 200, min: 0, max: 50000, step: 25, slider: true, presets: [100, 200, 500] },
    ],
    compute(v, f) {
      const debts = (v.debts || []).map(([name, balance, rate, min], i) => ({ name: String(name || `Debt ${i + 1}`).slice(0, 40), balance: Number(balance) || 0, rate: Number(rate) || 0, min: Number(min) || 0 }));
      const errors = M.validate(v, [['extra', 'Extra payment', { min: 0 }]]);
      debts.forEach((d, i) => {
        const n = d.name || `Debt ${i + 1}`;
        if (d.balance < 0 || d.rate < 0 || d.min < 0) errors.push(`${n}: balance, rate and minimum can’t be negative.`);
        else if (d.rate > 100) errors.push(`${n}: rate can’t be more than 100%.`);
        else if (d.balance > 0 && d.min <= 0) errors.push(`${n}: enter a minimum payment above 0.`);
      });
      const active = debts.filter((d) => d.balance > 0);
      if (!errors.length && !active.length) errors.push('Add at least one debt with a balance.');
      if (errors.length) return bad(errors);
      const a = M.payoffPlan(active, v.extra, 'avalanche'); const s = M.payoffPlan(active, v.extra, 'snowball');
      if (!a.done && !s.done) return bad(['These payments never pay the debts off: at least one minimum payment is smaller than the interest charged. Raise the minimum or the extra payment.']);
      const when = (p) => (p.done ? `${addMonths(p.months)} (${monthsText(p.months)})` : 'Not within 100 years');
      const saved = s.totalInterest - a.totalInterest;
      const order = (p) => p.order.map((i) => active[i].name).join(' → ');
      return {
        main: { label: 'Avalanche vs. snowball', value: saved > 0.5 ? `Avalanche saves ${f.money(saved)}` : 'Same interest either way', sub: a.months !== s.months ? `Avalanche is debt-free ${a.months < s.months ? `${s.months - a.months} month${s.months - a.months > 1 ? 's' : ''} sooner` : `${a.months - s.months} months later`}` : `Both are debt-free in ${monthsText(a.months)}`, tone: 'good' },
        items: [
          { label: 'Avalanche payoff', value: when(a) },
          { label: 'Snowball payoff', value: when(s) },
          { label: 'Avalanche total interest', value: f.money(a.totalInterest) },
          { label: 'Snowball total interest', value: f.money(s.totalInterest) },
          { label: 'Monthly budget (minimums + extra)', value: f.money(active.reduce((t, d) => t + d.min, 0) + v.extra) },
          { label: 'Total owed now', value: f.money(active.reduce((t, d) => t + d.balance, 0)) },
        ],
        bar: [{ label: 'Avalanche interest', value: a.totalInterest }, { label: 'Snowball interest', value: s.totalInterest }],
        table: { title: 'Payoff order and month each debt is cleared', open: true, head: ['Debt', 'Avalanche', 'Snowball'], rows: [...active.map((d, i) => [d.name, a.debts[i].paidOff ? `Month ${a.debts[i].paidOff}` : '—', s.debts[i].paidOff ? `Month ${s.debts[i].paidOff}` : '—']), ['Order', order(a), order(s)]] },
      };
    },
    content: {
      intro: `<p>Two popular ways to pay off several debts are the <strong>debt avalanche</strong> (highest interest rate first) and the <strong>debt snowball</strong> (smallest balance first). Both pay every minimum and put any extra money toward one debt at a time. This calculator runs both plans month by month on your own debts so you can see the payoff date and the total interest of each side by side.</p>`,
      how: `<p>Every month the calculator adds interest to each balance, pays the minimum on every debt, and sends the rest of your budget to the target debt. When a debt is paid off, its minimum payment “rolls over” to the next target, so your total monthly payment stays the same and the payoff speeds up.</p><ul><li><strong>Avalanche</strong> targets the highest interest rate first. It always costs the same or less interest.</li><li><strong>Snowball</strong> targets the smallest balance first. It costs more interest when a small debt has a low rate, but you clear whole debts sooner, which many people find motivating.</li></ul><p>The calculator assumes fixed rates, no new charges, and interest charged monthly at the annual rate ÷ 12.</p>`,
      formula: `<p class="formula">Monthly budget = Σ minimum payments + Extra payment</p><p class="formula">Each month: Balance = Balance × (1 + rate ÷ 12) − Payment</p><p>Payment order: minimums on every debt first, then everything left over to the target debt (highest rate for avalanche, smallest starting balance for snowball). Total interest is the sum of all interest charged until every balance reaches zero.</p>`,
      example: `<p>A small check you can do by hand: debt A is <strong>$300</strong> and debt B is <strong>$500</strong>, both at 0% with <strong>$100</strong> minimums, plus <strong>$100</strong> extra, so the budget is $300 a month.</p><ol><li>Month 1 (snowball targets A): A gets $100 + $100 extra → $100 left; B gets $100 → $400.</li><li>Month 2: A’s last $100 clears it; the remaining $200 goes to B → $200.</li><li>Month 3: B is cleared. Debt-free in <strong>3 months</strong>.</li></ol><p>With the default debts above ($7,500 card at 24.9%, $3,000 loan at 10.5%, $900 store card at 19.9%, $200 extra), the avalanche clears the credit card first and saves about $540 of interest compared with the snowball, which clears the small store card first.</p>`,
      faqs: [
        ['Which is better, debt avalanche or snowball?', 'The avalanche saves the most money because it attacks the highest interest rate first. The snowball can be easier to stick with because you pay off whole debts sooner. The best plan is the one you will follow.'],
        ['What if my minimum payment is less than the interest?', 'Then that balance grows every month and never gets paid off on minimums alone. The calculator will tell you to raise the payment.'],
        ['Should I include my mortgage?', 'Usually not. These methods are mainly for consumer debts such as credit cards, personal loans, car loans and student loans.'],
        ['Does it matter if I pay extra early in the month?', 'Slightly. Card interest is usually charged on the average daily balance, so paying earlier saves a little more than this monthly model shows.'],
      ],
      sources: [
        ['Debt getting in your way? Your Money, Your Goals debt booklet (Consumer Financial Protection Bureau)', 'https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_debt_booklet_cobrand.pdf'],
        ['Tool: reducing debt worksheet (Consumer Financial Protection Bureau)', 'https://files.consumerfinance.gov/f/documents/cfpb_ymyg-toolkit_reducing-debt-worksheet.pdf'],
      ],
      note: FINANCE_NOTE,
    },
  },

  // ───────────────────────────── 9. Solar payback (tools) ─────────────────────────────
  {
    slug: 'solar-payback',
    basedOn: { text: 'IRS FAQs on the One, Big, Beautiful Bill: the section 25D Residential Clean Energy Credit is not allowed for installations completed after December 31, 2025. Savings maths follows U.S. Department of Energy guidance.', checked: US_RULES_CHECKED }, cat: 'tools', icon: 'sun', anim: 'spin',
    name: 'Solar Panel Payback Calculator', short: 'Solar Payback',
    desc: 'Estimate when home solar panels pay for themselves and your 25-year savings, from system cost, incentives, electric bill, offset and rising power prices.',
    fields: [
      { id: 'cost', label: 'System cost (installed)', type: 'number', unit: 'money', value: 25000, min: 0, max: 500000, step: 500, slider: true },
      { id: 'federal', label: 'Federal incentive', type: 'number', unit: 'money', value: 0, min: 0, step: 100 },
      { id: 'state', label: 'State, local and utility incentives', type: 'number', unit: 'money', value: 0, min: 0, step: 100 },
      { id: 'bill', label: 'Average monthly electric bill', type: 'number', unit: 'money', value: 160, min: 0, max: 5000, step: 5, slider: true },
      { id: 'offset', label: 'Share of the bill solar covers (offset)', type: 'number', suffix: '%', value: 90, min: 0, max: 100, step: 5, slider: true, presets: [70, 90, 100] },
      { id: 'priceInc', label: 'Electricity price increase (yearly)', type: 'number', suffix: '%', value: 3, min: 0, max: 15, step: 0.5, presets: [2, 3, 4] },
      { id: 'degradation', label: 'Panel output loss (yearly)', type: 'number', suffix: '%', value: 0.5, min: 0, max: 3, step: 0.1 },
    ],
    compute(v, f) {
      const errors = M.validate(v, [['cost', 'System cost', { min: 0 }], ['federal', 'Federal incentive', { min: 0 }], ['state', 'State incentives', { min: 0 }], ['bill', 'Electric bill', { min: 0 }], ['offset', 'Offset', { min: 0, max: 100 }], ['priceInc', 'Price increase', { min: 0, max: 30 }], ['degradation', 'Output loss', { min: 0, max: 5 }]]);
      if (!errors.length && v.federal + v.state > v.cost) errors.push('Incentives can’t be more than the system cost.');
      if (errors.length) return bad(errors);
      const r = M.solarPayback(v);
      const pb = r.payback === null ? 'Not within 25 years' : r.payback < 1 ? 'Under 1 year' : `${f.num(r.payback, 1)} years`;
      return {
        main: { label: 'Payback period', value: pb, sub: r.payback === null ? 'Savings don’t cover the cost within 25 years' : `Pays for itself in year ${Math.ceil(r.payback) || 1}`, tone: r.payback !== null && r.payback <= 12 ? 'good' : 'warn' },
        items: [
          { label: '25-year net savings', value: signed(f, r.netSavings) },
          { label: '25-year bill savings', value: f.money(r.total) },
          { label: 'Net cost after incentives', value: f.money(r.net) },
          { label: 'First-year savings', value: f.money(r.firstYear) },
        ],
        bar: [{ label: 'Net cost', value: r.net }, { label: 'Savings beyond cost', value: Math.max(0, r.netSavings) }],
        table: { title: 'Year-by-year savings', head: ['Year', 'Savings', 'Cumulative', 'Net position'], rows: r.rows.map((x) => [x.year, f.money(x.save), f.money(x.cum), signed(f, x.net)]) },
      };
    },
    content: {
      intro: `<p>Rooftop solar costs a lot up front and then cuts your electric bill for decades. The payback period is how long those savings take to cover the cost. This solar panel payback calculator estimates it, along with your total savings over 25 years, a common panel warranty length.</p><p><strong>Important for 2026:</strong> the federal Residential Clean Energy Credit (section 25D), which used to cover 30% of the cost, is not allowed for expenditures made after December 31, 2025, according to the IRS, and an expenditure counts as made when installation is completed. That is why the federal incentive defaults to $0. Leave it at $0 unless a tax professional confirms you qualify for something else.</p>`,
      how: `<p>Your first-year savings are your monthly bill × 12 × the share of it solar covers (the offset). Each later year, electricity usually costs more, so savings grow by the price increase you enter, while panels slowly produce a little less (the output loss, often around 0.5% a year). The payback point is when the running total of savings reaches the system cost after incentives.</p><p>Not included: financing costs if you take a solar loan, net-metering or export rate rules (which strongly affect the offset), inverter replacement, maintenance, insurance, and any change in home value. Ask your installer for a production estimate for your roof and your utility’s rules.</p>`,
      formula: `<p class="formula">Net cost = System cost − Federal incentive − State and local incentives</p><p class="formula">Savings<sub>year t</sub> = Bill × 12 × Offset × (1 + price increase)<sup>t−1</sup> × (1 − output loss)<sup>t−1</sup></p><p class="formula">Payback = first point where Σ Savings ≥ Net cost</p><p class="formula">25-year net savings = Σ<sub>t=1..25</sub> Savings<sub>t</sub> − Net cost</p>`,
      example: `<p>A small check you can do by hand: a <strong>$20,000</strong> system with no incentives covers 100% of a <strong>$150</strong> monthly bill, with flat prices and no output loss.</p><ol><li>Yearly savings: $150 × 12 = $1,800.</li><li>Payback: $20,000 ÷ $1,800 = <strong>11.1 years</strong>.</li><li>25-year net savings: 25 × $1,800 − $20,000 = <strong>$25,000</strong>.</li></ol><p>With the defaults above ($25,000 system, $160 bill, 90% offset, 3% yearly price rises), payback is about 12.5 years and 25-year net savings are about $33,900.</p>`,
      faqs: [
        ['Is there still a 30% federal solar tax credit in 2026?', 'Not for homeowners who buy their own system. The IRS says the Residential Clean Energy Credit is not allowed for expenditures made after December 31, 2025, and an expenditure is treated as made when the original installation is completed.'],
        ['What is a good solar payback period?', 'Many home systems pay back in roughly 6 to 12 years, depending on local electricity prices, sunshine, incentives and net-metering rules. Panels often carry 25-year warranties, so a shorter payback means more years of free power.'],
        ['What is solar offset?', 'The share of your electricity bill that solar replaces. A system sized to make 90% of your yearly use has about a 90% offset, but fixed monthly utility fees usually remain.'],
        ['Do solar panels lose efficiency?', 'Yes, slowly. Output typically declines by around half a percent a year; check the degradation rate on your panel’s warranty sheet.'],
      ],
      sources: [
        ['Homeowner’s Guide to Going Solar (U.S. Department of Energy)', 'https://www.energy.gov/eere/solar/homeowners-guide-going-solar'],
        ['Will I save money with solar energy? (U.S. Department of Energy)', 'https://www.energy.gov/articles/will-i-save-money-solar-energy'],
        ['FAQs on One, Big, Beautiful Bill changes to section 25D and other energy credits (IRS)', 'https://www.irs.gov/newsroom/faqs-for-modification-of-sections-25c-25d-25e-30c-30d-45l-45w-and-179d-under-public-law-119-21-139-stat-72-july-4-2025-commonly-known-as-the-one-big-beautiful-bill-obbb'],
      ],
      note: 'These are estimates for planning only, not financial or tax advice. Real savings depend on your roof, local sunshine, utility rates and net-metering rules; get a written production estimate before you buy.',
    },
  },

  // ───────────────────────────── 10. Contractor rate (tools) ─────────────────────────────
  {
    slug: 'contractor-rate', cat: 'tools', icon: 'hammer', anim: 'swing',
    name: 'Contractor Hourly Rate & Job Markup Calculator', short: 'Contractor Rate',
    seoTitle: 'Contractor Hourly Rate & Markup Calculator | NumNestHub',
    desc: 'Work out the hourly rate you need to charge as a contractor or freelancer, and the marked-up price for a job, from income goal, overhead and profit margin.',
    fields: [
      { id: 'income', label: 'Target annual income (your pay)', type: 'number', unit: 'money', value: 75000, min: 0, max: 2000000, step: 1000, slider: true },
      { id: 'hoursPerWeek', label: 'Billable hours per week', type: 'number', suffix: 'hours', value: 30, min: 1, max: 80, step: 1, slider: true, presets: [25, 30, 35] },
      { id: 'weeks', label: 'Weeks worked per year', type: 'number', suffix: 'weeks', value: 48, min: 1, max: 52, step: 1 },
      { id: 'overhead', label: 'Overhead per year (insurance, tools, vehicle, software…)', type: 'number', unit: 'money', value: 18000, min: 0, step: 500 },
      { id: 'margin', label: 'Profit margin', type: 'number', suffix: '%', value: 15, min: 0, max: 90, step: 1, presets: [10, 15, 20] },
      { id: 'jobHours', label: 'Labor hours for this job', type: 'number', suffix: 'hours', value: 16, min: 0, max: 10000, step: 0.5 },
      { id: 'materials', label: 'Materials cost for this job', type: 'number', unit: 'money', value: 1200, min: 0, step: 50 },
    ],
    compute(v, f) {
      const errors = M.validate(v, [['income', 'Target income', { min: 0 }], ['hoursPerWeek', 'Billable hours per week', { min: 1, max: 100 }], ['weeks', 'Weeks worked', { min: 1, max: 52 }], ['overhead', 'Overhead', { min: 0 }], ['margin', 'Profit margin', { min: 0, max: 90 }], ['jobHours', 'Job hours', { min: 0 }], ['materials', 'Materials', { min: 0 }]]);
      if (errors.length) return bad(errors);
      const r = M.contractorRate(v);
      return {
        main: { label: 'Hourly rate to charge', value: f.money(r.rate), sub: `Job price: ${f.money(r.price)} for ${f.num(v.jobHours, 1)} hours + materials`, tone: 'good' },
        items: [
          { label: 'Marked-up job price', value: f.money(r.price) },
          { label: 'Job cost (labor + materials)', value: f.money(r.jobCost) },
          { label: 'Profit on this job', value: f.money(r.profit) },
          { label: 'Break-even hourly rate', value: f.money(r.breakEven) },
          { label: 'Billable hours per year', value: f.int(r.hours) },
          { label: 'Markup on cost', value: f.pct(r.markupPct, 1) },
        ],
        bar: [{ label: 'Job cost', value: r.jobCost }, { label: 'Profit', value: r.profit }],
      };
    },
    content: {
      intro: `<p>Many contractors and freelancers set their rate by guessing, then wonder why there is nothing left after expenses. This calculator works backward from the income you want: it adds your yearly overhead, spreads it over the hours you can actually bill, and adds a profit margin. It then prices a specific job, including materials.</p>`,
      how: `<p>Not every working hour is billable: quoting, travel, admin and slow weeks eat into the year. So the calculator uses <strong>billable hours</strong> only: hours per week × weeks worked.</p><p>Your <strong>break-even rate</strong> covers your pay and your overhead and nothing more. Adding a <strong>profit margin</strong> gives the business a cushion for growth, slow seasons and surprises. A job’s cost is its labor hours at the break-even rate plus materials; the price adds the margin to the whole cost.</p><p><strong>Margin vs. markup:</strong> a 15% margin means 15% of the <em>price</em> is profit. Getting there needs a markup of about 17.6% on <em>cost</em>. Confusing the two is one of the most common pricing mistakes.</p><p>If you are self-employed in the US, remember that your target income is before income tax and self-employment tax (15.3% on 92.35% of net earnings), so set it high enough to cover them.</p>`,
      formula: `<p class="formula">Billable hours = Hours per week × Weeks per year</p><p class="formula">Break-even rate = (Target income + Overhead) ÷ Billable hours</p><p class="formula">Hourly rate = Break-even rate ÷ (1 − Margin)</p><p class="formula">Job cost = Job hours × Break-even rate + Materials</p><p class="formula">Job price = Job cost ÷ (1 − Margin)</p><p class="formula">Markup on cost = Margin ÷ (1 − Margin)</p>`,
      example: `<p>You want <strong>$80,000</strong> a year, have <strong>$20,000</strong> of overhead, and bill <strong>30 hours</strong> a week for <strong>48 weeks</strong> (1,440 hours) with a <strong>20%</strong> margin.</p><ol><li>Break-even rate: $100,000 ÷ 1,440 = <strong>$69.44</strong> an hour.</li><li>Hourly rate with margin: $69.44 ÷ 0.80 = <strong>$86.81</strong> an hour.</li><li>A 10-hour job with $500 of materials costs 10 × $69.44 + $500 = $1,194.44.</li><li>Price: $1,194.44 ÷ 0.80 = <strong>$1,493.06</strong>, a 25% markup on cost and $298.61 of profit.</li></ol>`,
      faqs: [
        ['How do I calculate my hourly rate as a contractor?', 'Add your target pay and yearly overhead, divide by the hours you can realistically bill in a year, then divide by (1 − your profit margin). That is the minimum rate that meets your goals.'],
        ['What is the difference between markup and margin?', 'Markup is profit as a percentage of cost; margin is profit as a percentage of price. A 25% markup on cost equals a 20% margin on price.'],
        ['How many billable hours should I assume?', 'Far fewer than 40 a week for most people, because quoting, travel, admin and gaps between jobs are unpaid. Many contractors bill 25 to 35 hours in a full week.'],
        ['Should I mark up materials?', 'Many contractors do, to cover the time spent buying and handling them and the risk of waste or returns. This calculator applies your margin to materials as well as labor.'],
      ],
      sources: [
        ['Calculate your startup costs and break-even point (U.S. Small Business Administration)', 'https://www.sba.gov/business-guide/plan-your-business/calculate-your-startup-costs'],
        ['Self-employment tax (Social Security and Medicare taxes) (IRS)', 'https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes'],
      ],
      note: 'This is a pricing estimate for planning, not financial, tax or legal advice. Check local rates, licensing and tax obligations for your trade.',
    },
  },
].map((c) => ({ ...c, added: '2026-12' }));

// New icons used above (24×24 stroke paths, same style as calcs.js ICONS)
export const MORE_ICONS = {
  swap: '<path d="M4 8h13l-3-3"/><path d="M20 16H7l3 3"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4.5L20 16"/><path d="M20 20v-4h-4"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8"/><path d="M16 7l2 2M14 9l2 2"/>',
  car: '<path d="M5 16V12l2-5h10l2 5v4"/><path d="M3 16h18v2H3z"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="16.5" cy="18.5" r="1.5"/><path d="M5 12h14"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/><path d="M7 15h3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  hammer: '<path d="M14 6l4 4"/><path d="M11 9l-7 7a1.4 1.4 0 0 0 2 2l7-7"/><path d="M10 5l4-2 7 7-2 4z"/>',
};
