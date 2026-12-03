/* eslint-disable @typescript-eslint/no-require-imports -- Node's test runner executes CommonJS. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const filename = path.join(__dirname, '..', 'src/features/energy/utils/usage.ts');
const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
const usage = { exports: {} };
new Function('module', 'exports', outputText)(usage, usage.exports);
const { splitHours, toHours, formatUsage } = usage.exports;

test('hours and minutes convert to the decimal hours the API stores', () => {
  assert.equal(toHours(1, 30), 1.5);
  assert.equal(toHours(0, 15), 0.25);
  assert.equal(toHours(0, 10), 0.1667);
  assert.equal(toHours(24, 0), 24);
  assert.equal(toHours(Number.NaN, 20), 0.3333);
});

test('stored hours split back into whole hours and minutes', () => {
  assert.deepEqual(splitHours(1.5), { hours: 1, minutes: 30 });
  assert.deepEqual(splitHours(0.1667), { hours: 0, minutes: 10 });
  assert.deepEqual(splitHours(0.3333), { hours: 0, minutes: 20 });
  assert.deepEqual(splitHours(7.999), { hours: 8, minutes: 0 });
  assert.deepEqual(splitHours(0), { hours: 0, minutes: 0 });
});

test('usage reads as hours and minutes', () => {
  assert.equal(formatUsage(8), '8 h');
  assert.equal(formatUsage(0.25), '15 min');
  assert.equal(formatUsage(1.5), '1 h 30 min');
  assert.equal(formatUsage(0), '0 min');
});

test('quick picks follow the appliance category', () => {
  const labels = (category) => usage.exports.quickUsageFor(category).map((choice) => choice.label);
  assert.deepEqual(labels('Kitchen').slice(0, 2), ['10 min', '15 min']);
  assert.ok(labels('Cooling').includes('8 h'));
  assert.deepEqual(labels('Unknown'), labels('Other'));
  assert.deepEqual(labels(undefined), labels('Other'));
});
