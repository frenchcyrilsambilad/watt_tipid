/* eslint-disable @typescript-eslint/no-require-imports -- Node test runner. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

function load(relative, imports = {}) {
  const filename = path.join(__dirname, '..', relative);
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, fileName: filename,
  });
  const target = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(
    (name) => Object.hasOwn(imports, name) ? imports[name] : require(name), target, target.exports,
  );
  return target.exports;
}

const format = load('src/features/subscriptions/utils/format.ts');
const checkout = load('src/features/subscriptions/utils/checkout.ts', { './format': format });
const failure = (status, detail) => ({ isAxiosError: true, ...(status ? { response: { status, data: { detail } } } : {}) });

const premium = { code: 'premium', name: 'Premium', version: 2, monthly_price_centavos: 19900 };
const standard = { code: 'standard', name: 'Standard', version: 2, monthly_price_centavos: 9900 };
const free = { code: 'free', name: 'Free', version: 2, monthly_price_centavos: 0 };
const onFree = { status: 'free', current_plan: free, period_end: null };
const session = (status, extra = {}) => ({
  id: 'WT-' + 'a'.repeat(32), plan: premium, mode: 'test', status, amount_centavos: 19900,
  checkout_url: 'https://checkout.paymongo.com/cs_abc', paid_at: null, period_end: null, currency: 'PHP', ...extra,
});

test('older backends without payment_mode keep the demo flow', () => {
  assert.equal(checkout.paymentModeOf({}), 'demo');
  assert.equal(checkout.paymentModeOf(undefined), 'demo');
  assert.equal(checkout.sellsThroughPayMongo('demo'), false);
  assert.equal(checkout.sellsThroughPayMongo('test'), true);
  assert.equal(checkout.sellsThroughPayMongo('live'), true);
});

test('only PayMongo hosted checkout pages are opened', () => {
  assert.equal(checkout.isPayMongoCheckoutUrl('https://checkout.paymongo.com/cs_abc'), true);
  assert.equal(checkout.isPayMongoCheckoutUrl('http://checkout.paymongo.com/cs_abc'), false);
  assert.equal(checkout.isPayMongoCheckoutUrl('https://checkout.paymongo.com.example.com/x'), false);
  assert.equal(checkout.isPayMongoCheckoutUrl('javascript:alert(1)'), false);
  assert.equal(checkout.isPayMongoCheckoutUrl(null), false);
  assert.equal(checkout.CHECKOUT_ID_PATTERN.test('WT-' + 'f'.repeat(32)), true);
  assert.equal(checkout.CHECKOUT_ID_PATTERN.test('WT-../../admin'), false);
});

test('plan buttons buy one month, renew the same plan and respect an open checkout', () => {
  assert.deepEqual(checkout.paidPlanAction(free, onFree, null), { label: null });
  assert.equal(checkout.paidPlanAction(premium, onFree, null).label, 'Buy 1 month · ₱199.00');
  const onPremium = { status: 'active', current_plan: premium, period_end: '2026-12-19T03:00:00Z' };
  assert.equal(checkout.paidPlanAction(premium, onPremium, null).label, 'Add 1 more month · ₱199.00');
  const blocked = checkout.paidPlanAction(standard, onPremium, null);
  assert.equal(blocked.label, null);
  assert.match(blocked.blockedReason, /^Standard can be bought after your Premium access ends on Dec 19, 2026\.$/);
  assert.match(checkout.paidPlanAction(standard, onFree, session('pending')).blockedReason, /Finish or cancel your Premium checkout first/);
  assert.match(checkout.paidPlanAction(premium, onFree, session('pending')).blockedReason, /open above/);
});

test('each checkout status has its own words, and a return alone never claims payment', () => {
  const ctx = { returned: true, leftWithoutPaying: false };
  assert.equal(checkout.checkoutCopy(session('pending'), ctx).title, 'Waiting for PayMongo to confirm');
  assert.equal(checkout.checkoutCopy(session('pending'), { returned: true, leftWithoutPaying: true }).title, 'No payment confirmed yet');
  assert.equal(checkout.checkoutCopy(session('pending'), { returned: false, leftWithoutPaying: false }).title, 'You have an open checkout');
  assert.equal(checkout.checkoutCopy(session('pending', { checkout_url: null }), ctx).title, 'Checkout is still being set up');
  const paid = checkout.checkoutCopy(session('succeeded', { checkout_url: null, period_end: '2026-12-19T03:00:00Z' }), ctx);
  assert.equal(paid.tone, 'success');
  assert.match(paid.body, /Premium is active until Dec 19, 2026/);
  assert.match(checkout.checkoutCopy(session('failed'), ctx).body, /try paying .* again on the same PayMongo page/);
  assert.match(checkout.checkoutCopy(session('failed', { checkout_url: null }), ctx).body, /checkout is closed/);
  assert.match(checkout.checkoutCopy(session('cancelled', { checkout_url: null }), ctx).body, /No payment was taken/);
  for (const status of ['pending', 'failed', 'cancelled']) {
    assert.doesNotMatch(checkout.checkoutCopy(session(status), ctx).body, /confirmed your payment|is active/);
  }
});

test('lost responses keep the request ID; definitive answers start a new action', () => {
  assert.equal(checkout.shouldRetainCheckoutRequest(failure()), true);
  assert.equal(checkout.shouldRetainCheckoutRequest(failure(503)), true);
  assert.equal(checkout.shouldRetainCheckoutRequest(failure(429)), true);
  assert.equal(checkout.shouldRetainCheckoutRequest(failure(409)), false);
  assert.equal(checkout.shouldRetainCheckoutRequest(failure(422)), false);
  assert.equal(checkout.describeCheckoutError(failure(409, 'Standard can be purchased after your Premium access ends')),
    'Standard can be purchased after your Premium access ends.');
  assert.match(checkout.describeCheckoutError(failure(503)), /unavailable right now/);
  assert.match(checkout.describeCheckoutError(failure()), /Check your connection/);
});

test('polling is quick after the return, slows down, then stops', () => {
  assert.equal(checkout.pollDelay(0), 3000);
  assert.equal(checkout.pollDelay(119_000), 3000);
  assert.equal(checkout.pollDelay(120_000), 10000);
  assert.equal(checkout.pollDelay(600_000), false);
});

test('the Premium sample shows its savings and payback arithmetic', () => {
  const result = checkout.sampleSavings({ currentMonthlyKwh: 180, replacementMonthlyKwh: 75.6, ratePhpPerKwh: 12.5, purchasePricePhp: 30000 });
  assert.deepEqual(result, { kwhSaved: 104.4, pesoSaved: 1305, paybackMonths: 23 });
  assert.equal(checkout.sampleSavings({ currentMonthlyKwh: 50, replacementMonthlyKwh: 75.6, ratePhpPerKwh: 12.5, purchasePricePhp: 30000 }).paybackMonths, null);
  assert.equal(checkout.sampleSavings({ currentMonthlyKwh: 180, replacementMonthlyKwh: 75.6, ratePhpPerKwh: 12.5, purchasePricePhp: null }).paybackMonths, null);
});

test('the simulated checkout page is opened only on this site with a valid order', () => {
  const id = 'WT-' + 'a'.repeat(32);
  const origin = 'https://preview.example.com';
  assert.equal(checkout.isPayMongoCheckoutUrl(`${origin}/plans/test-checkout?checkout=${id}`, origin), true);
  assert.equal(checkout.isPayMongoCheckoutUrl(`https://evil.example.com/plans/test-checkout?checkout=${id}`, origin), false);
  assert.equal(checkout.isPayMongoCheckoutUrl(`${origin}/plans/test-checkout?checkout=WT-x`, origin), false);
  assert.equal(checkout.isPayMongoCheckoutUrl(`${origin}/admin?checkout=${id}`, origin), false);
  assert.equal(checkout.isPayMongoCheckoutUrl(`${origin}/plans/test-checkout?checkout=${id}`, null), false);
});
