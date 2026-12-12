// US federal tax figures used by the self-employed quarterly estimated tax calculator.
// UPDATE ONCE A YEAR: copy this block, change the year and every number, and update the sources.
// Every figure below was read from the IRS source listed next to it on 2026-12-12 (not from memory).
//
// Brackets are [upper limit of taxable income, rate]; the last bracket has no upper limit (Infinity).

export const TAX_YEAR = 2026;

// Date the US government figures and rules on the 1031, Roth and solar pages were last checked on the official
// sites below. Update this whenever you re-check them (also shown in the "Based on" box under each result).
export const US_RULES_CHECKED = 'December 12, 2026';

export const US_TAX = {
  year: 2026,
  checked: 'December 12, 2026',
  // Shown in the "Based on" box under the result
  basedOn: '2026 tax year: IRS Form 1040-ES (2026) and Rev. Proc. 2025-32 (brackets, standard deduction, QBI threshold); $184,500 Social Security wage base and 15.3% self-employment tax per IRS.gov.',

  // 2026 Form 1040-ES, "2026 Tax Rate Schedules" (also Rev. Proc. 2025-32, section 4.01)
  brackets: {
    single: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [640600, 0.35], [Infinity, 0.37]],
    mfj: [[24800, 0.10], [100800, 0.12], [211400, 0.22], [403550, 0.24], [512450, 0.32], [768700, 0.35], [Infinity, 0.37]],
    mfs: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [384350, 0.35], [Infinity, 0.37]],
    hoh: [[17700, 0.10], [67450, 0.12], [105700, 0.22], [201750, 0.24], [256200, 0.32], [640600, 0.35], [Infinity, 0.37]],
  },
  // Tax at the start of each bracket as printed in the 2026 Form 1040-ES schedules.
  // Not used in the maths; the unit tests check the brackets above reproduce these exactly.
  publishedBase: {
    single: [0, 1240, 5800, 17966, 41024, 58448, 192979.25],
    mfj: [0, 2480, 11600, 35932, 82048, 116896, 206583.5],
    mfs: [0, 1240, 5800, 17966, 41024, 58448, 103291.75],
    hoh: [0, 1770, 7740, 16155, 39207, 56631, 191171],
  },

  // 2026 Form 1040-ES "2026 Standard Deduction" (also Rev. Proc. 2025-32, section 4.14)
  standardDeduction: { single: 16100, mfj: 32200, mfs: 16100, hoh: 24150 },

  // Social Security wage base for 2026: 2026 Form 1040-ES and IRS "Self-employment tax" page
  ssWageBase: 184500,
  // Self-employment tax: 12.4% Social Security + 2.9% Medicare on 92.35% of net profit (Form 1040-ES SE worksheet)
  seFactor: 0.9235,
  ssRate: 0.124,
  medicareRate: 0.029,
  seMinimum: 400, // no SE tax if net earnings from self-employment are under $400

  // Additional Medicare Tax, 0.9% (IRS "Questions and answers for the Additional Medicare Tax"); fixed in law, not indexed
  addlMedicareRate: 0.009,
  addlMedicareThreshold: { single: 200000, mfj: 250000, mfs: 125000, hoh: 200000 },

  // Qualified business income deduction (section 199A), Rev. Proc. 2025-32 section 4.26: threshold amounts for 2026
  qbiRate: 0.2,
  qbiThreshold: { single: 201750, mfj: 403500, mfs: 201775, hoh: 201750 },

  // 2026 Form 1040-ES payment due dates
  dueDates: ['April 15, 2026', 'June 15, 2026', 'September 15, 2026', 'January 15, 2027'],

  sources: [
    ['2026 Form 1040-ES, Estimated Tax for Individuals (IRS)', 'https://www.irs.gov/pub/irs-pdf/f1040es.pdf'],
    ['Rev. Proc. 2025-32: 2026 inflation adjustments (IRS)', 'https://www.irs.gov/pub/irs-drop/rp-25-32.pdf'],
    ['Self-employment tax (Social Security and Medicare taxes) (IRS)', 'https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes'],
    ['Questions and answers for the Additional Medicare Tax (IRS)', 'https://www.irs.gov/businesses/small-businesses-self-employed/questions-and-answers-for-the-additional-medicare-tax'],
    ['Publication 505 (2026), Tax Withholding and Estimated Tax (IRS)', 'https://www.irs.gov/publications/p505'],
  ],
};
