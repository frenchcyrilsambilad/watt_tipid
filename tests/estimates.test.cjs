/* eslint-disable @typescript-eslint/no-require-imports -- Node's test runner executes CommonJS. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const filename = path.join(__dirname, '..', 'src/features/energy/utils/estimates.ts');
const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
const mod = { exports: {} };
new Function('module', 'exports', outputText)(mod, mod.exports);
const { estimateMonthlyKwh, usageFactor, usageDaysPerMonth, suggestedDutyCycle } = mod.exports;

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('defaults give the plain watts x hours x 30 days estimate (matches the backend)', () => {
  near(estimateMonthlyKwh(1500, 8), 360);
  near(estimateMonthlyKwh(60, 8, 3), 43.2);
});

test('running share and days per week lower the estimate like the backend', () => {
  near(estimateMonthlyKwh(150, 24, 1, 40), 43.2);
  near(estimateMonthlyKwh(150, 24, 1, 100, 5), 108 * 5 / 7);
  near(estimateMonthlyKwh(150, 24, 1, 50, 2), 108 * 0.5 * 2 / 7);
  near(usageDaysPerMonth(5), 30 * 5 / 7);
});

test('bad or missing values fall back to full power every day', () => {
  assert.equal(usageFactor(Number.NaN, 0), 1);
  assert.equal(usageFactor(150, 9), 1);
});

test('typical running share is suggested from the appliance name', () => {
  assert.equal(suggestedDutyCycle('Kitchen Refrigerator')?.percent, 40);
  assert.equal(suggestedDutyCycle('ref 7 cu ft')?.percent, 40);
  assert.equal(suggestedDutyCycle('Bedroom Inverter Aircon 1HP')?.percent, 60);
  assert.equal(suggestedDutyCycle('Window type AC non-inverter')?.percent, 85);
  assert.equal(suggestedDutyCycle('Aircon 1.0 HP')?.percent, 85);
  assert.equal(suggestedDutyCycle('LED TV'), null);
  // Average-draw presets already include cycling, so no suggestion (it would count cycling twice)
  assert.equal(suggestedDutyCycle('Refrigerator (average draw)'), null);
  assert.equal(suggestedDutyCycle('Ref avg 7 cu ft'), null);
  assert.equal(suggestedDutyCycle('Electric fan'), null);
});
