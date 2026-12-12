// Unit tests for site/assets/calc-math.js. Run: npm test  (uses Node's built-in test runner, no dependencies)
// Every "hand-checked" value below was worked out by hand (shown in the comments), not copied from the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../site/assets/calc-math.js';
import { US_TAX as T } from '../site/assets/tax-config.js';

const near = (actual, expected, tol = 0.01, msg = '') => assert.ok(Math.abs(actual - expected) <= tol, `${msg} expected ${expected} ± ${tol}, got ${actual}`);

test('payment: textbook values', () => {
  near(M.payment(300000, 6, 360), 1798.65, 0.01, '300k @ 6% / 30y');
  near(M.payment(300000, 7, 360), 1995.91, 0.01, '300k @ 7% / 30y');
  near(M.payment(30000, 6, 60), 579.98, 0.01, '30k @ 6% / 5y');
  near(M.payment(12000, 0, 12), 1000, 1e-9, 'zero rate');
  near(M.balanceAfter(300000, 6, 360, 360), 0, 1e-6);
});

test('validate: negatives, ranges and whole numbers', () => {
  const e = M.validate({ a: -1, b: 200, c: 2.5, d: 5 }, [['a', 'Price', { min: 0 }], ['b', 'Rate', { min: 0, max: 100 }], ['c', 'Years', { min: 1, int: true }], ['d', 'Ok', { min: 0 }]]);
  assert.deepEqual(e, ["Price can't be negative.", "Rate can't be more than 100.", 'Years must be a whole number.']);
});

test('1031 exchange: cash boot (hand-checked against the Form 8824 line logic)', () => {
  // Sale 500,000 − costs 30,000 = 470,000 realized; − basis 200,000 = 270,000 gain.
  // Cash boot 20,000 → recognized 20,000, deferred 250,000. Basis of new property: 600,000 − 250,000 = 350,000
  // (Form 8824, selling costs netted against cash: line 15 = 20k; line 17 = 600k + 20k; line 18 = 200k basis + 150k
  // extra paid in (600k − (470k − 20k)) = 350k; line 19 = 270k; line 25 = 350k + 20k − 20k = 350k.)
  const r = M.exchange1031({ sale: 500000, basis: 200000, costs: 30000, replacement: 600000, cashBoot: 20000 });
  assert.equal(r.realized, 270000); assert.equal(r.recognized, 20000); assert.equal(r.deferred, 250000); assert.equal(r.newBasis, 350000);
});
test('1031 exchange: trade-down boot and boot larger than gain', () => {
  // Replacement 400,000 < 470,000 reinvestable → 70,000 boot is taxable even with no cash taken.
  const r = M.exchange1031({ sale: 500000, basis: 200000, costs: 30000, replacement: 400000, cashBoot: 0 });
  assert.equal(r.boot, 70000); assert.equal(r.recognized, 70000); assert.equal(r.deferred, 200000); assert.equal(r.newBasis, 200000); // 400,000 − 200,000 deferred (Form 8824: 200k + 70k − 70k)
  // Gain of 10,000 with 50,000 boot: taxable gain is capped at the 10,000 gain.
  const s = M.exchange1031({ sale: 300000, basis: 280000, costs: 10000, replacement: 300000, cashBoot: 50000 });
  assert.equal(s.recognized, 10000); assert.equal(s.deferred, 0);
});

test('refinance break-even (hand-checked)', () => {
  // 1,995.91 − 1,798.65 = 197.26 a month; 6,000 ÷ 197.26 = 30.42 months.
  const r = M.refinance({ balance: 300000, curRate: 7, yearsLeft: 30, newRate: 6, newYears: 30, closing: 6000 });
  near(r.savings, 197.26, 0.01); near(r.breakEvenMonths, 30.42, 0.01);
  // Interest: 1,995.91 × 360 − 300,000 = 418,527.6; 1,798.65 × 360 − 300,000 = 347,514 → difference ≈ 71,013.
  near(r.interestDiff, 71013, 3);
  assert.equal(M.refinance({ balance: 1e5, curRate: 5, yearsLeft: 20, newRate: 6, newYears: 20, closing: 1000 }).breakEvenMonths, Infinity);
});

test('rent vs buy: one simple year (hand-checked)', () => {
  // 100,000 home, 20% down, 0% loan over 10 years → 666.67/month = 8,000/year. Tax 1% = 1,000.
  // Buy paid 20,000 + 8,000 + 1,000 = 29,000; equity 100,000 − 72,000 = 28,000; lost return on down payment 5% = 1,000.
  // Net buy cost = 29,000 − 28,000 + 1,000 = 2,000. Rent = 12 × 1,000 = 12,000.
  const r = M.rentVsBuy({ price: 100000, downPct: 20, rate: 0, term: 10, taxPct: 1, insurance: 0, hoa: 0, maintPct: 0, rent: 1000, rentInc: 0, appreciation: 0, invReturn: 5, years: 1 });
  near(r.rows[0].buyNet, 2000, 0.01); near(r.rows[0].rentNet, 12000, 0.01); assert.equal(r.breakEvenYear, 1);
});
test('rent vs buy: rent increase and appreciation compound yearly', () => {
  const r = M.rentVsBuy({ price: 100000, downPct: 100, rate: 0, term: 10, taxPct: 0, insurance: 0, hoa: 0, maintPct: 0, rent: 1000, rentInc: 10, appreciation: 10, invReturn: 0, years: 2 });
  near(r.rows[1].rentNet, 12000 + 13200, 0.01); // year 2 rent is 1,100 a month
  near(r.rows[1].equity, 121000, 0.01); // 100,000 × 1.1 × 1.1
});

test('rent vs buy: selling costs come off the equity', () => {
  // Same as the simple year above but 6% selling costs: equity 100,000 × 0.94 − 72,000 = 22,000 → net buy cost 8,000.
  const r = M.rentVsBuy({ price: 100000, downPct: 20, rate: 0, term: 10, taxPct: 1, insurance: 0, hoa: 0, maintPct: 0, rent: 1000, rentInc: 0, appreciation: 0, invReturn: 5, years: 1, sellPct: 6 });
  near(r.rows[0].equity, 22000, 1e-6); near(r.rows[0].buyNet, 8000, 1e-6);
});

test('HELOC (hand-checked)', () => {
  // 50,000 × 9% ÷ 12 = 375 interest-only; 20-year amortized at 9% = 899.73 per 100k → 449.86.
  const r = M.heloc({ line: 100000, drawn: 50000, rate: 9, drawYears: 10, repayYears: 20 });
  near(r.interestOnly, 375, 1e-9); near(r.amortized, 449.86, 0.01); near(r.drawInterest, 45000, 1e-6); assert.equal(r.available, 50000);
});

test('car lease vs buy over the lease term (hand-checked)', () => {
  // Lease: 3,000 + 400 × 36 = 17,400.
  // Buy: 30,000 loan @ 6% / 60 = 579.98; 36 payments = 20,879.4; balance after 36 ≈ 13,086.3 (1.005^36 = 1.19668);
  // equity = 21,000 − 13,086.3 = 7,913.7; cost = 5,000 + 20,879.4 − 7,913.7 ≈ 17,965.7.
  const r = M.carLeaseVsBuy({ leasePmt: 400, leaseTerm: 36, dueAtSigning: 3000, price: 35000, loanRate: 6, loanTerm: 60, down: 5000, resale: 21000 });
  near(r.leaseCost, 17400, 1e-9); near(r.owed, 13086.3, 1); near(r.buyCost, 17965.7, 1);
});

test('tax config: brackets reproduce the base amounts printed on the 2026 Form 1040-ES', () => {
  for (const [status, brackets] of Object.entries(T.brackets)) {
    let lo = 0;
    brackets.forEach(([hi], i) => { near(M.bracketTax(lo, brackets), T.publishedBase[status][i], 0.001, `${status} bracket ${i}`); lo = hi; });
  }
});
test('self-employed estimated tax: single, $80k profit (hand-checked)', () => {
  // 80,000 × 0.9235 = 73,880. SS 12.4% = 9,161.12; Medicare 2.9% = 2,142.52; SE tax 11,303.64; half 5,651.82.
  // AGI 74,348.18 − 16,100 standard = 58,248.18. QBI 20% × 58,248.18 = 11,649.64 → taxable 46,598.54.
  // Income tax = 1,240 + 12% × (46,598.54 − 12,400) = 5,343.83. Total 16,647.47 → 4,161.87 a quarter.
  const r = M.seEstimatedTax({ se: 80000, wages: 0, other: 0, status: 'single', itemize: false, itemized: 0, qbi: true, withheld: 0 }, T);
  near(r.seTax, 11303.64, 0.005); near(r.taxable, 46598.54, 0.01); near(r.incomeTax, 5343.83, 0.01); near(r.quarterly, 4161.87, 0.01);
  assert.equal(r.addlMed, 0); assert.equal(r.marginal, 0.12);
});
test('self-employed estimated tax: Social Security wage base and Additional Medicare Tax', () => {
  // 250,000 × 0.9235 = 230,875. SS only on 184,500 → 22,878. Medicare 6,695.375. Extra 0.9% on 30,875 = 277.875.
  const r = M.seEstimatedTax({ se: 250000, wages: 0, other: 0, status: 'single', itemize: false, itemized: 0, qbi: false, withheld: 0 }, T);
  near(r.ssTax, 22878, 1e-6); near(r.medTax, 6695.375, 1e-6); near(r.addlMed, 277.875, 1e-6);
  // W-2 wages use up the wage base first: 150,000 wages leaves 34,500 of room → SS 4,278.
  const w = M.seEstimatedTax({ se: 100000, wages: 150000, other: 0, status: 'single', itemize: false, itemized: 0, qbi: false, withheld: 0 }, T);
  near(w.ssTax, 4278, 1e-6);
  // Under $400 of net earnings → no SE tax.
  assert.equal(M.seEstimatedTax({ se: 400, wages: 0, other: 0, status: 'single', itemize: false, itemized: 0, qbi: false, withheld: 0 }, T).seTax, 0);
});
test('self-employed estimated tax: QBI not applied above the threshold, withholding reduces payments', () => {
  const r = M.seEstimatedTax({ se: 400000, wages: 0, other: 0, status: 'single', itemize: false, itemized: 0, qbi: true, withheld: 0 }, T);
  assert.equal(r.qbiDed, 0); assert.equal(r.qbiOverThreshold, true);
  const w = M.seEstimatedTax({ se: 80000, wages: 0, other: 0, status: 'single', itemize: false, itemized: 0, qbi: true, withheld: 4000 }, T);
  near(w.quarterly, (16647.47 - 4000) / 4, 0.01);
});

test('Roth conversion (hand-checked)', () => {
  // 1.06^15 = 2.396558. Tax from IRA: (50,000 − 11,000) × 2.396558 = 93,465.76; keep: 50,000 × 2.396558 × 0.76 = 91,069.20.
  const r = M.rothConversion({ amount: 50000, curRate: 22, retRate: 24, years: 15, ret: 6, payFrom: 'ira' });
  near(r.taxNow, 11000, 1e-9); near(r.convertValue, 93465.76, 0.01); near(r.keepValue, 91069.20, 0.02);
  // Same tax rate now and later with tax paid from the IRA → no difference.
  near(M.rothConversion({ amount: 50000, curRate: 22, retRate: 22, years: 15, ret: 6, payFrom: 'ira' }).advantage, 0, 1e-6);
});

test('debt payoff: zero-interest snowball month by month (hand-checked)', () => {
  // Budget 100 + 100 + 100 extra = 300. M1: A 300→100, B 500→400. M2: A paid (100), B 400→200. M3: B paid.
  const r = M.payoffPlan([{ name: 'A', balance: 300, rate: 0, min: 100 }, { name: 'B', balance: 500, rate: 0, min: 100 }], 100, 'snowball');
  assert.equal(r.months, 3); assert.equal(r.debts[0].paidOff, 2); assert.equal(r.debts[1].paidOff, 3); near(r.totalInterest, 0, 1e-9);
});
test('debt payoff: single loan matches the amortization formula', () => {
  // 1,200 @ 12% paid 106.62/month → 12 months, interest ≈ 12 × 106.62 − 1,200 = 79.44.
  const r = M.payoffPlan([{ name: 'X', balance: 1200, rate: 12, min: 106.62 }], 0, 'avalanche');
  assert.equal(r.months, 12); near(r.totalInterest, 79.43, 0.05);
});
test('debt payoff: avalanche never costs more interest than snowball; minimums below interest never finish', () => {
  const debts = [{ name: 'Card', balance: 5000, rate: 24, min: 150 }, { name: 'Car', balance: 2000, rate: 6, min: 100 }, { name: 'Store', balance: 800, rate: 18, min: 40 }];
  const a = M.payoffPlan(debts, 200, 'avalanche'); const s = M.payoffPlan(debts, 200, 'snowball');
  assert.ok(a.totalInterest <= s.totalInterest); assert.deepEqual(a.order, [0, 2, 1]); assert.deepEqual(s.order, [2, 1, 0]);
  assert.equal(M.payoffPlan([{ name: 'Z', balance: 10000, rate: 24, min: 100 }], 0, 'avalanche').months, Infinity);
});

test('solar payback (hand-checked)', () => {
  // 20,000 net; 150 × 12 = 1,800 a year flat → 20,000 ÷ 1,800 = 11.11 years; 25 × 1,800 − 20,000 = 25,000.
  const r = M.solarPayback({ cost: 20000, federal: 0, state: 0, bill: 150, offset: 100, priceInc: 0, degradation: 0 });
  near(r.payback, 11.111, 0.001); near(r.netSavings, 25000, 1e-6);
  const g = M.solarPayback({ cost: 20000, federal: 0, state: 2000, bill: 150, offset: 80, priceInc: 3, degradation: 0.5 });
  near(g.rows[1].save, 150 * 12 * 0.8 * 1.03 * 0.995, 1e-9); assert.equal(g.net, 18000);
  assert.equal(M.solarPayback({ cost: 20000, federal: 0, state: 0, bill: 10, offset: 10, priceInc: 0, degradation: 0 }).payback, null);
});

test('contractor rate and job price (hand-checked)', () => {
  // (80,000 + 20,000) ÷ (30 × 48 = 1,440) = 69.44 break-even; ÷ 0.8 = 86.81.
  // Job: 10 h × 69.44 + 500 = 1,194.44 cost → ÷ 0.8 = 1,493.06; markup on cost 25%.
  const r = M.contractorRate({ income: 80000, hoursPerWeek: 30, weeks: 48, overhead: 20000, margin: 20, materials: 500, jobHours: 10 });
  near(r.breakEven, 69.444, 0.001); near(r.rate, 86.806, 0.001); near(r.price, 1493.06, 0.01); near(r.markupPct, 25, 1e-9);
});
