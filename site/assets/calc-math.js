// Pure calculation functions for the finance and tools calculators added in December 2026.
// No DOM, no formatting: numbers in, numbers out. Unit tests live in tests/calc-math.test.mjs.

// ───────── shared helpers ─────────

/** Monthly payment that repays `principal` over `months` at `annualRatePct` (e.g. 6.5 for 6.5%). */
export function payment(principal, annualRatePct, months) {
  if (months <= 0) return 0;
  const r = annualRatePct / 1200;
  return r === 0 ? principal / months : (principal * r) / (1 - Math.pow(1 + r, -months));
}

/** Loan balance left after `paid` monthly payments of a loan amortised over `months`. */
export function balanceAfter(principal, annualRatePct, months, paid) {
  if (paid >= months) return 0;
  const r = annualRatePct / 1200;
  const m = payment(principal, annualRatePct, months);
  if (r === 0) return Math.max(0, principal - m * paid);
  const g = Math.pow(1 + r, paid);
  return Math.max(0, principal * g - (m * (g - 1)) / r);
}

/**
 * Input validation shared by the calculators.
 * rules: [id, label, { min, max, int }][]  → returns a list of plain-English error messages.
 */
export function validate(v, rules) {
  const errors = [];
  for (const [id, label, { min, max, int } = {}] of rules) {
    const x = v[id];
    if (typeof x !== 'number' || !isFinite(x)) { errors.push(`${label}: enter a number.`); continue; }
    if (min !== undefined && x < min) { errors.push(min === 0 ? `${label} can't be negative.` : `${label} must be at least ${min.toLocaleString('en-US')}.`); continue; }
    if (max !== undefined && x > max) { errors.push(`${label} can't be more than ${max.toLocaleString('en-US')}.`); continue; }
    if (int && !Number.isInteger(x)) errors.push(`${label} must be a whole number.`);
  }
  return errors;
}

// ───────── 1. 1031 exchange ─────────
/**
 * Simplified Form 8824 logic. Amount realized = sale − selling costs. Realized gain = amount realized − adjusted basis.
 * Boot = cash received, or the "trade-down" (amount realized not reinvested in the replacement), whichever is larger.
 * Recognized (taxable) gain = smaller of realized gain and boot, not below 0. Deferred = realized − recognized.
 * Basis of the replacement = replacement price − gain (or + loss) not recognized.
 */
export function exchange1031({ sale, basis, costs, replacement, cashBoot }) {
  const amountRealized = sale - costs;
  const realized = amountRealized - basis;
  const tradeDown = Math.max(0, amountRealized - replacement);
  const boot = Math.max(cashBoot, tradeDown);
  const recognized = Math.max(0, Math.min(realized, boot));
  const deferred = Math.max(0, realized - recognized);
  const newBasis = replacement - (realized - recognized);
  return { amountRealized, realized, tradeDown, boot, recognized, deferred, newBasis };
}

// ───────── 2. Mortgage refinance break-even ─────────
export function refinance({ balance, curRate, yearsLeft, newRate, newYears, closing }) {
  const curMonths = Math.round(yearsLeft * 12);
  const newMonths = Math.round(newYears * 12);
  const curPmt = payment(balance, curRate, curMonths);
  const newPmt = payment(balance, newRate, newMonths);
  const savings = curPmt - newPmt;
  const breakEvenMonths = savings > 0 ? closing / savings : Infinity;
  const curInterest = curPmt * curMonths - balance;
  const newInterest = newPmt * newMonths - balance;
  return {
    curPmt, newPmt, savings, breakEvenMonths, curInterest, newInterest,
    interestDiff: curInterest - newInterest, // positive = refinancing pays less interest over the life of the loan
    lifetimeNet: curInterest - newInterest - closing, // after paying closing costs
  };
}

// ───────── 3. Rent vs. buy ─────────
/**
 * Year-by-year cumulative net cost.
 * Buy: down payment + mortgage payments + property tax + insurance + HOA + maintenance
 *      − home equity at year end (home value − selling costs − loan balance) + opportunity cost of the down payment.
 * Rent: total rent paid (rent rises once a year).
 * Property tax and maintenance are a % of the home's value at the start of each year; the value grows once a year.
 */
export function rentVsBuy({ price, downPct, rate, term, taxPct, insurance, hoa, maintPct, rent, rentInc, appreciation, invReturn, years, sellPct = 0 }) {
  const down = (price * downPct) / 100;
  const loan = price - down;
  const months = term * 12;
  const pmt = loan > 0 ? payment(loan, rate, months) : 0;
  let value = price, rentNow = rent, rentTotal = 0, buyOut = down, monthIdx = 0;
  const rows = [];
  for (let y = 1; y <= years; y++) {
    const yearTax = (value * taxPct) / 100;
    const yearMaint = (value * maintPct) / 100;
    for (let m = 0; m < 12; m++) {
      rentTotal += rentNow;
      if (monthIdx < months) buyOut += pmt;
      monthIdx++;
    }
    buyOut += yearTax + insurance + hoa * 12 + yearMaint;
    rentNow *= 1 + rentInc / 100;
    value *= 1 + appreciation / 100;
    const bal = loan > 0 ? balanceAfter(loan, rate, months, Math.min(monthIdx, months)) : 0;
    const equity = value * (1 - sellPct / 100) - bal; // what you would walk away with after selling costs
    const opportunity = down * (Math.pow(1 + invReturn / 100, y) - 1);
    const buyNet = buyOut - equity + opportunity;
    rows.push({ year: y, rentNet: rentTotal, buyNet, buyOut, equity, opportunity, value, balance: bal });
  }
  const breakEvenYear = (rows.find((r) => r.buyNet < r.rentNet) || {}).year || null;
  return { down, loan, pmt, rows, last: rows[rows.length - 1], breakEvenYear };
}

// ───────── 4. HELOC ─────────
export function heloc({ line, drawn, rate, drawYears, repayYears }) {
  const interestOnly = (drawn * rate) / 1200;
  const repayMonths = Math.round(repayYears * 12);
  const amortized = payment(drawn, rate, repayMonths);
  const drawInterest = interestOnly * drawYears * 12;
  const repayInterest = amortized * repayMonths - drawn;
  return { interestOnly, amortized, jump: amortized - interestOnly, drawInterest, repayInterest, totalInterest: drawInterest + repayInterest, available: line - drawn };
}

// ───────── 5. Car lease vs. buy ─────────
/**
 * Compared over the lease term. Lease cost = due at signing + monthly payment × term.
 * Buy cost = down payment + loan payments made during the lease term − (resale value − loan balance still owed).
 */
export function carLeaseVsBuy({ leasePmt, leaseTerm, dueAtSigning, price, loanRate, loanTerm, down, resale }) {
  const leaseCost = dueAtSigning + leasePmt * leaseTerm;
  const loan = Math.max(0, price - down);
  const loanPmt = payment(loan, loanRate, loanTerm);
  const paidMonths = Math.min(leaseTerm, loanTerm);
  const paid = loanPmt * paidMonths;
  const owed = balanceAfter(loan, loanRate, loanTerm, paidMonths);
  const equity = resale - owed;
  const buyCost = down + paid - equity;
  return { leaseCost, loan, loanPmt, paidMonths, paid, owed, equity, buyCost, diff: leaseCost - buyCost };
}

// ───────── 6. Self-employed quarterly estimated tax ─────────
/** Federal income tax from a bracket table [[upTo, rate], ...]. */
export function bracketTax(taxable, brackets) {
  let tax = 0, lo = 0;
  for (const [hi, rate] of brackets) {
    if (taxable <= lo) break;
    tax += (Math.min(taxable, hi) - lo) * rate;
    lo = hi;
  }
  return tax;
}

/**
 * Follows the 2026 Form 1040-ES worksheets, simplified:
 *  SE tax = 12.4% × min(92.35% of SE profit, wage base − W-2 wages) + 2.9% × 92.35% of SE profit
 *  Additional Medicare Tax (0.9%) on SE earnings above the threshold reduced by W-2 wages
 *  AGI = SE profit + other income − ½ SE tax
 *  Taxable income = AGI − deduction − QBI deduction (20%, only when under the threshold)
 */
export function seEstimatedTax({ se, wages, other, status, itemize, itemized, qbi, withheld }, T) {
  const netEarnings = Math.max(0, se) * T.seFactor;
  const subject = netEarnings >= T.seMinimum ? netEarnings : 0;
  const ssRoom = Math.max(0, T.ssWageBase - wages);
  const ssTax = Math.min(subject, ssRoom) * T.ssRate;
  const medTax = subject * T.medicareRate;
  const seTax = ssTax + medTax;
  const halfSe = seTax / 2;
  const addlMed = T.addlMedicareRate * Math.max(0, subject - Math.max(0, T.addlMedicareThreshold[status] - wages));
  const agi = se + wages + other - halfSe;
  const stdDed = T.standardDeduction[status];
  const deduction = itemize ? itemized : stdDed;
  const beforeQbi = Math.max(0, agi - deduction);
  const qbiBase = Math.max(0, se - halfSe);
  const qbiAllowed = qbi && beforeQbi <= T.qbiThreshold[status];
  const qbiDed = qbiAllowed ? T.qbiRate * Math.min(qbiBase, beforeQbi) : 0;
  const taxable = Math.max(0, beforeQbi - qbiDed);
  const incomeTax = bracketTax(taxable, T.brackets[status]);
  const total = seTax + addlMed + incomeTax;
  const due = Math.max(0, total - withheld);
  const marginal = (T.brackets[status].find(([hi]) => taxable <= hi) || [0, 0])[1];
  return { netEarnings: subject, ssTax, medTax, seTax, halfSe, addlMed, agi, deduction, stdDed, beforeQbi, qbiDed, qbiAllowed, qbiOverThreshold: qbi && !qbiAllowed, taxable, incomeTax, total, due, quarterly: due / 4, marginal, effective: agi > 0 ? total / (se + wages + other) : 0 };
}

// ───────── 7. Roth conversion ─────────
/**
 * Tax due now = conversion × current rate.
 * Not converting: the money grows tax-deferred and is taxed at the retirement rate on withdrawal.
 * Converting, tax paid from the IRA: (conversion − tax) grows tax-free.
 * Converting, tax paid from outside savings: the full conversion grows tax-free; in the "don't convert" case
 * that outside cash stays invested at the same return (taxes on its growth are ignored).
 */
export function rothConversion({ amount, curRate, retRate, years, ret, payFrom }) {
  const taxNow = (amount * curRate) / 100;
  const growth = Math.pow(1 + ret / 100, years);
  const outside = payFrom === 'outside';
  const convertValue = (outside ? amount : amount - taxNow) * growth;
  const keepValue = amount * growth * (1 - retRate / 100) + (outside ? taxNow * growth : 0);
  return { taxNow, growth, convertValue, keepValue, advantage: convertValue - keepValue };
}

// ───────── 8. Debt payoff: avalanche vs. snowball ─────────
/**
 * debts: [{ name, balance, rate, min }]. Each month: add interest, pay every minimum, then send the rest of the
 * budget (sum of all minimums + extra) to the target debt. Freed-up minimums roll into the next target.
 * avalanche = highest rate first; snowball = smallest starting balance first.
 */
export function payoffPlan(debts, extra, method, maxMonths = 1200) {
  const list = debts.map((d, i) => ({ ...d, i, bal: d.balance, paidOff: d.balance <= 0 ? 0 : null, interest: 0 }));
  const order = [...list].sort(method === 'avalanche' ? (a, b) => b.rate - a.rate || a.balance - b.balance || a.i - b.i : (a, b) => a.balance - b.balance || b.rate - a.rate || a.i - b.i);
  const budget = debts.reduce((s, d) => s + d.min, 0) + extra;
  let month = 0, totalInterest = 0, totalPaid = 0;
  while (list.some((d) => d.bal > 0.005) && month < maxMonths) {
    month++;
    for (const d of list) if (d.bal > 0) { const int = (d.bal * d.rate) / 1200; d.bal += int; d.interest += int; totalInterest += int; }
    let left = budget;
    for (const d of list) if (d.bal > 0) { const p = Math.min(d.min, d.bal, left); d.bal -= p; left -= p; totalPaid += p; }
    for (const d of order) { if (left <= 0) break; if (d.bal > 0) { const p = Math.min(d.bal, left); d.bal -= p; left -= p; totalPaid += p; } }
    for (const d of list) if (d.bal <= 0.005 && d.paidOff === null) { d.bal = 0; d.paidOff = month; }
  }
  const done = list.every((d) => d.paidOff !== null);
  return { months: done ? month : Infinity, totalInterest, totalPaid, done, order: order.map((d) => d.i), debts: list.map(({ name, paidOff, interest }) => ({ name, paidOff, interest })) };
}

// ───────── 9. Solar panel payback ─────────
/**
 * Year-1 savings = monthly bill × 12 × offset %. Each later year: × (1 + price increase) × (1 − panel degradation).
 * Payback = first point where cumulative savings ≥ net cost (interpolated within the year).
 */
export function solarPayback({ cost, federal, state, bill, offset, priceInc, degradation, years = 25 }) {
  const net = Math.max(0, cost - federal - state);
  let cum = 0, payback = null;
  const rows = [];
  for (let y = 1; y <= years; y++) {
    const save = bill * 12 * (offset / 100) * Math.pow(1 + priceInc / 100, y - 1) * Math.pow(1 - degradation / 100, y - 1);
    if (payback === null && save > 0 && cum + save >= net) payback = y - 1 + (net - cum) / save;
    cum += save;
    rows.push({ year: y, save, cum, net: cum - net });
  }
  if (payback === null && net === 0) payback = 0;
  return { net, rows, payback, total: cum, netSavings: cum - net, firstYear: rows[0]?.save || 0 };
}

// ───────── 10. Contractor hourly rate and job markup ─────────
/**
 * Billable hours = hours per week × weeks. Break-even rate = (income + overhead) ÷ billable hours.
 * Rate with profit = break-even rate ÷ (1 − margin). Job cost = job hours × break-even rate + materials.
 * Job price = job cost ÷ (1 − margin). Markup on cost = margin ÷ (1 − margin).
 */
export function contractorRate({ income, hoursPerWeek, weeks, overhead, margin, materials, jobHours }) {
  const hours = hoursPerWeek * weeks;
  const breakEven = (income + overhead) / hours;
  const m = margin / 100;
  const rate = breakEven / (1 - m);
  const jobCost = jobHours * breakEven + materials;
  const price = jobCost / (1 - m);
  return { hours, breakEven, rate, jobCost, price, profit: price - jobCost, markupPct: (m / (1 - m)) * 100 };
}
