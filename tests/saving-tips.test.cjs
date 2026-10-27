/* eslint-disable @typescript-eslint/no-require-imports -- Node's test runner executes CommonJS. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const ts = require('typescript');

// Load the production utilities with the project's existing TypeScript compiler.
const previous = require.extensions['.ts'];
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    fileName: filename,
  });
  module._compile(outputText, filename);
};
const { filterTips, computeTipCounts, computeSavingsProgress, calculateTipBreakdown } =
  require('../src/features/saving_tips/utils/saving_tips.utils.ts');
if (previous) require.extensions['.ts'] = previous;
else delete require.extensions['.ts'];

const tip = (id, status, savings, extra = {}) => ({
  id, status, estimated_monthly_savings: savings, tip_type: savings === null ? 'REFERENCE' : 'CALCULATED',
  effort_level: 'LOW', appliance_wattage_watts: 1000, appliance_daily_usage_hours: 8,
  appliance_monthly_kwh: 240, recommended_daily_usage_reduction_hours: 2, ...extra,
});

test('to-do tips sort by savings without mutating the source', () => {
  const input = [tip('small', 'active', 20), tip('habit', 'active', null), tip('big', 'active', 300), tip('done', 'completed', 500)];
  assert.deepEqual(filterTips(input, 'active').map(t => t.id), ['big','small','habit']);
  assert.deepEqual(input.map(t => t.id), ['small','habit','big','done']);
});
test('review combines changed/deleted appliances and counts easy active tips only', () => {
  const input = [tip('a','active',20),tip('b','completed',30),tip('c','outdated',40),tip('d','stale',50)];
  assert.deepEqual(filterTips(input,'review').map(t=>t.id), ['d','c']);
  assert.deepEqual(computeTipCounts(input), {all:4,active:1,completed:1,review:2,easyToDo:1});
});
test('progress uses current completed estimates, excludes stale/outdated amounts', () => {
  const input=[tip('a','completed',100),tip('b','active',300),tip('c','outdated',900),tip('d','stale',800)];
  assert.deepEqual(computeSavingsProgress(input,300),{savedMonthly:100,remainingMonthly:300,percentDone:25});
});
test('smart habits without peso estimates still show completion progress', () => {
  const input=[tip('a','completed',null),tip('b','active',null),tip('c','outdated',100)];
  assert.equal(computeSavingsProgress(input,0).percentDone,50);
  assert.equal(computeSavingsProgress([input[0]],0).percentDone,100);
});
test('review-only and empty plans have no completed progress', () => {
  assert.equal(computeSavingsProgress([tip('old','outdated',100)],0).percentDone,0);
  assert.equal(computeSavingsProgress([],0).percentDone,0);
});

test('zero server estimates retain habit completion without inventing peso savings', () => {
  const input = [tip('done', 'completed', null), tip('todo', 'active', null), tip('old', 'outdated', 900)];
  assert.deepEqual(computeSavingsProgress(input, 0, 0), {
    savedMonthly: 0, remainingMonthly: 0, percentDone: 50,
  });
});

test('server completed savings override client amounts when calculating money progress', () => {
  const input = [tip('done', 'completed', 999), tip('todo', 'active', 300)];
  assert.deepEqual(computeSavingsProgress(input, 300, 100), {
    savedMonthly: 100, remainingMonthly: 300, percentDone: 25,
  });
});
test('a completed calculated plan reaches 100 percent', () => {
  assert.deepEqual(computeSavingsProgress([tip('done','completed',150)],0),{savedMonthly:150,remainingMonthly:0,percentDone:100});
});
test('breakdown conserves monthly kWh and never removes more hours than used', () => {
  const result=calculateTipBreakdown(tip('bounded','active',300,{appliance_daily_usage_hours:0.5,appliance_monthly_kwh:15,recommended_daily_usage_reduction_hours:2}));
  assert.equal(result.reductionHours,0.5);
  assert.equal(result.newHours,0);
  assert.equal(result.monthlyKwhSaved,15);
  assert.equal(result.currentMonthlyKwh-result.newMonthlyKwh,result.monthlyKwhSaved);
});
test('an explicit zero-hour reduction stays zero', () => {
  const result=calculateTipBreakdown(tip('zero','active',0,{recommended_daily_usage_reduction_hours:0}));
  assert.equal(result.reductionHours,0);
  assert.equal(result.monthlyKwhSaved,0);
  assert.equal(result.newHours,8);
});
