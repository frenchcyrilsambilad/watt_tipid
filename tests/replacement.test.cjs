/* eslint-disable @typescript-eslint/no-require-imports -- Node test runner. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

function load(relative) {
  const filename = path.join(__dirname, '..', relative);
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, fileName: filename,
  });
  const target = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(require, target, target.exports);
  return target.exports;
}

const r = load('src/features/energy/utils/replacement.ts');

test('air conditioners and refrigerators ask for size and kWh, like the backend patterns', () => {
  for (const name of ['Bedroom aircon', 'Air conditioner', 'Window AC', 'A/C unit']) assert.equal(r.capacityKindFor(name), 'ac', name);
  for (const name of ['Kitchen refrigerator', 'Fridge', 'Old ref']) assert.equal(r.capacityKindFor(name), 'fridge', name);
  for (const name of ['TV', 'Electric fan', 'Rice cooker', 'Acer laptop', 'Refill pump']) assert.equal(r.capacityKindFor(name), null, name);
  assert.equal(r.hasSuggestions('Living room TV'), true);
  assert.equal(r.hasSuggestions('LED bulb'), true);
  assert.equal(r.hasSuggestions('Fridge'), true);
  assert.equal(r.hasSuggestions('Electric fan'), false);
});

test('recommendation parameters send per-unit kWh and the price only when entered', () => {
  assert.equal(r.recommendationParams(null), undefined);
  assert.deepEqual(r.recommendationParams({ capacity: 'ac_1hp', currentMonthlyKwh: 160, purchaseCostPhp: null }),
    { current_capacity: 'ac_1hp', current_monthly_kwh: 160 });
  assert.deepEqual(r.recommendationParams({ capacity: 'fridge_210l', currentMonthlyKwh: 40, purchaseCostPhp: 0 }),
    { current_capacity: 'fridge_210l', current_monthly_kwh: 40, purchase_cost_php: 0 });
});

test('only plain https links open as product or source pages', () => {
  assert.equal(r.safeHttpsUrl('https://shop.example.com/p?aff=wt'), 'https://shop.example.com/p?aff=wt');
  assert.equal(r.safeHttpsUrl('http://shop.example.com/p'), null);
  assert.equal(r.safeHttpsUrl('https://user:pass@shop.example.com/p'), null);
  assert.equal(r.safeHttpsUrl('javascript:alert(1)'), null);
  assert.equal(r.safeHttpsUrl(''), null);
  assert.equal(r.safeHttpsUrl(null), null);
});

test('payback appears only for an entered price and never invents one', () => {
  assert.equal(r.paybackText({ purchase_cost_php: null, simple_payback_months: null, monthly_savings_php: 500 }), null);
  assert.match(r.paybackText({ purchase_cost_php: 30000, simple_payback_months: 31.5, monthly_savings_php: 952 }),
    /^About 31\.5 months \(about 2\.6 years\) to recover ₱30,000\.00 from the savings\.$/);
  assert.match(r.paybackText({ purchase_cost_php: 1200, simple_payback_months: 6, monthly_savings_php: 200 }), /^About 6 months to recover/);
  assert.match(r.paybackText({ purchase_cost_php: 30000, simple_payback_months: null, monthly_savings_php: 0 }), /can't be estimated/);
});

test('the referral preview searches Shopee for the exact suggested model', () => {
  const keyword = (name) => new URL(r.shopeeSearchUrl(name)).searchParams.get('keyword');
  assert.equal(keyword('Panasonic 1.0 HP ECO Premium Inverter (CS-U9CKQ / CU-U9CKQ)'), 'Panasonic CS-U9CKQ');
  assert.equal(keyword('Haier 211 L frost-free refrigerator (HT220IVFBPH)'), 'Haier HT220IVFBPH');
  assert.equal(keyword('Philips Essential LED E27 806 lm (8719514441194)'), 'Philips Essential LED E27 806 lm');
  assert.ok(r.shopeeSearchUrl('X (Y)').startsWith('https://shopee.ph/search?keyword='));
});

test('energy-label kWh converts to average watts at the saved hours', () => {
  assert.equal(r.wattsFromMonthlyKwh(23.7, 24), 32.9);
  assert.equal(r.wattsFromMonthlyKwh(75.6, 9), 280);
  assert.equal(r.wattsFromMonthlyKwh(0, 24), null);
  assert.equal(r.wattsFromMonthlyKwh(20, 0), null);
  // Label kWh already includes cycling: divide by the saved running share so it isn't counted twice
  assert.equal(r.wattsFromMonthlyKwh(23.7, 24, 0.4), 82.3);
  assert.equal(r.wattsFromMonthlyKwh(23.7, 24, 0), null);
});

test('sizes more than 15% apart are flagged', () => {
  assert.equal(r.sizesDiffer(7, 7.5), false);
  assert.equal(r.sizesDiffer(7, 10), true);
  assert.equal(r.sizesDiffer(0, 10), false);
});
