// Smoke tests for the ten December 2026 calculators: defaults give clean results, bad inputs give clear errors,
// and every page has the SEO pieces the brief requires.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MORE_CALCS } from '../site/assets/calcs-more.js';
import { CALCS } from '../site/assets/calcs.js';

const f = { money: (n) => `$${n.toFixed(2)}`, num: (n, d = 2) => n.toFixed(d), int: (n) => String(Math.round(n)), pct: (n, d = 2) => `${n.toFixed(d)}%` };
const defaults = (c) => Object.fromEntries(c.fields.map((x) => [x.id, x.value]));
const text = (r) => JSON.stringify(r);

test('ten new calculators, unique slugs, no clash with existing ones', () => {
  assert.equal(MORE_CALCS.length, 10);
  const slugs = CALCS.map((c) => c.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.deepEqual(MORE_CALCS.filter((c) => c.cat === 'tools').map((c) => c.slug), ['solar-payback', 'contractor-rate']);
});

for (const c of MORE_CALCS) {
  test(`${c.slug}: defaults produce a result with no NaN/undefined and no errors`, () => {
    const r = c.compute(defaults(c), f);
    assert.equal(r.errors, undefined, text(r.errors));
    assert.ok(r.main.value && r.main.value !== '—');
    assert.doesNotMatch(text(r), /NaN|undefined|Infinity/);
  });
  test(`${c.slug}: negative input gives a clear error`, () => {
    const v = defaults(c);
    const num = c.fields.find((x) => x.type === 'number');
    v[num.id] = -5;
    const r = c.compute(v, f);
    assert.ok(r.errors?.length, `no error for ${num.id} = -5`);
    assert.match(r.errors.join(' '), /negative|at least/);
  });
  test(`${c.slug}: SEO content is complete`, () => {
    const ct = c.content;
    assert.ok(c.desc.length >= 100 && c.desc.length <= 160, `desc length ${c.desc.length}`);
    assert.ok(ct.faqs.length >= 3 && ct.faqs.length <= 5, `faqs ${ct.faqs.length}`);
    assert.ok(ct.sources?.length >= 1 && ct.sources.every(([, u]) => /^https:\/\/(www\.)?(irs\.gov|files\.consumerfinance\.gov|consumerfinance\.gov|consumer\.ftc\.gov|energy\.gov|sba\.gov)\//.test(u)));
    for (const k of ['intro', 'how', 'formula', 'example', 'note']) assert.ok(ct[k], `missing ${k}`);
  });
}

test('debt payoff: a minimum smaller than the interest is reported, not looped forever', () => {
  const c = MORE_CALCS.find((x) => x.slug === 'debt-payoff');
  const r = c.compute({ debts: [['Card', 10000, 24, 50]], extra: 0 }, f);
  assert.match(r.errors.join(' '), /never pay/);
});

test('US government-rule calculators carry a "Based on" source and check date', () => {
  for (const slug of ['1031-exchange', 'quarterly-estimated-tax', 'roth-conversion', 'solar-payback']) {
    const c = MORE_CALCS.find((x) => x.slug === slug);
    assert.ok(c.basedOn?.text?.length > 40, slug); assert.match(c.basedOn.checked, /\d{4}/, slug);
  }
});
