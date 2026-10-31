/* eslint-disable @typescript-eslint/no-require-imports -- Node's test runner executes CommonJS. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

// Exercise the production functions, stubbing only their framework/IO edges.
function load(relative, imports = {}) {
  const filename = path.join(__dirname, '..', relative);
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    fileName: filename,
  });
  const outputModule = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(
    (name) => Object.hasOwn(imports, name) ? imports[name] : require(name), outputModule, outputModule.exports,
  );
  return outputModule.exports;
}

const dates = load('src/features/bills/utils/format.ts');
const { compareBills } = load('src/features/report/utils/compareBills.ts', { '@/features/bills': dates });
const { billStory, waterfallScale } = load('src/features/report/utils/reportStory.ts');
const challenge = load('src/features/challenge/utils/challenge.utils.ts');
const conversation = load('src/features/agents/utils/conversation.utils.ts');
const bill = (extra = {}) => ({
  id: 'base', provider: 'VECO', billing_period_start: '2026-08-01', billing_period_end: '2026-08-30',
  kwh: 300, amount_due_php: 3703.5, effective_rate_php_kwh: 12.35, ...extra,
});

test('report uses exact bill amounts rather than the rounded display rate', () => {
  const before = bill({ amount_due_php: 3703.5 }); // Actual rate 12.345
  const after = bill({ id: 'after', kwh: 330, amount_due_php: 4073.85 });
  const r = compareBills(before, after);
  assert.ok(Math.abs(r.usageEffect - 370.35) < 1e-8);
  assert.ok(Math.abs(r.rateEffect) < 1e-8);
  assert.ok(Math.abs(r.usageEffect + r.rateEffect - r.amountChange) < 1e-8);
});

test('report distinguishes shorter billing periods from reduced daily use', () => {
  const r = compareBills(bill(), bill({ billing_period_end: '2026-08-20', kwh: 200 }));
  assert.equal(r.kwhChange, -100);
  assert.equal(r.kwhPerDayChange, 0);
});

test('report splits a bill change into billing days, daily use and price', () => {
  // 36 days at 10 kWh/day and ₱12/kWh vs 27 days at 9 kWh/day and ₱13/kWh
  const before = bill({ billing_period_end: '2026-09-05', period_days: 36, kwh: 360, amount_due_php: 4320 });
  const after = bill({ id: 'after', billing_period_start: '2026-09-06', billing_period_end: '2026-10-02', period_days: 27, kwh: 243, amount_due_php: 3159 });
  const r = compareBills(before, after);
  assert.ok(Math.abs(r.periodEffect - -1080) < 1e-8); // 9 fewer days × 10 kWh × ₱12
  assert.ok(Math.abs(r.dailyUseEffect - -324) < 1e-8); // 27 days × −1 kWh × ₱12
  assert.ok(Math.abs(r.rateEffect - 243) < 1e-8); // 243 kWh × +₱1
  assert.ok(Math.abs(r.periodEffect + r.dailyUseEffect + r.rateEffect - r.amountChange) < 1e-8);
  assert.ok(Math.abs(r.kwhPerDayChangePercent - -10) < 1e-8);
});

const displayedCents = value => Math.sign(value) * Math.round(Number(Math.abs(value).toLocaleString('en-PH', {
  minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false,
})) * 100);

test('the displayed chart parts reconcile when independent peso formatting would miss a cent', () => {
  const r = compareBills(bill({ period_days: 27, kwh: 123, amount_due_php: 1234.56 }),
    bill({ period_days: 28, kwh: 113, amount_due_php: 1178.91 }));
  assert.equal([r.periodEffect, r.dailyUseEffect, r.rateEffect].map(displayedCents).reduce((a, b) => a + b), -5566);
  const d = r.displayEffects;
  assert.equal([d.period, d.dailyUse, d.rate].map(displayedCents).reduce((a, b) => a + b), -5565);
  assert.equal(displayedCents(d.total), -5565);
  assert.ok(Math.abs(r.periodEffect + r.dailyUseEffect + r.rateEffect - r.amountChange) < 1e-8);
});

test('a shorter period with unchanged daily use creates no daily-use or price contribution', () => {
  const r = compareBills(bill({ period_days: 36, kwh: 432, amount_due_php: 5400 }),
    bill({ period_days: 27, kwh: 324, amount_due_php: 4050 }));
  assert.equal(r.kwhPerDayChangePercent, 0);
  assert.equal(r.displayEffects.period, -1350);
  assert.equal(r.displayEffects.dailyUse, 0);
  assert.equal(r.displayEffects.rate, 0);
});

test('a lower bill can coexist with higher daily use and the report keeps their opposite signs', () => {
  const r = compareBills(bill({ period_days: 36, kwh: 360, amount_due_php: 4320 }),
    bill({ period_days: 27, kwh: 297, amount_due_php: 3564 }));
  assert.ok(r.amountChange < 0);
  assert.equal(r.kwhPerDayChangePercent, 10);
  assert.equal(r.displayEffects.dailyUse, 324);
  assert.equal(r.displayEffects.period, -1080);
});

test('displayed contributions conserve the bill difference across mixed directions and day counts', () => {
  for (const [d1, d2] of [[27, 28], [36, 27], [30, 30], [28, 31]]) {
    for (const [k1, k2] of [[123, 113], [101, 149], [271, 95], [150, 150]]) {
      for (const [a1, a2] of [[1234.56, 1178.91], [1000.01, 1000.01], [999.99, 1400.02]]) {
        const r = compareBills(bill({ period_days: d1, kwh: k1, amount_due_php: a1 }),
          bill({ period_days: d2, kwh: k2, amount_due_php: a2 }));
        const display = r.displayEffects;
        assert.equal([display.period, display.dailyUse, display.rate].map(displayedCents).reduce((a, b) => a + b), displayedCents(display.total));
        assert.equal(displayedCents(display.total), displayedCents(r.amountChange));
        [r.periodEffect, r.dailyUseEffect, r.rateEffect].forEach((value, i) => {
          assert.ok(Math.abs(value - [display.period, display.dailyUse, display.rate][i]) <= 0.010001);
          if (value === 0) assert.equal([display.period, display.dailyUse, display.rate][i], 0);
        });
      }
    }
  }
});

test('the report takeaway names the part that moved the bill without overstating it', () => {
  // 36 days at ₱5,400 vs 27 days at ₱4,000: billing days −1,350, daily use +75, cost −125
  const shorter = billStory(compareBills(bill({ period_days: 36, kwh: 432, amount_due_php: 5400 }),
    bill({ period_days: 27, kwh: 330, amount_due_php: 4000 })).displayEffects);
  assert.deepEqual(shorter, { kind: 'mainly', drivers: [{ key: 'period', value: -1350 }] });

  // Daily use −1,612.50 and billing days −1,350: neither clearly leads, so both are named
  const both = billStory(compareBills(bill({ period_days: 36, kwh: 432, amount_due_php: 5400 }),
    bill({ period_days: 27, kwh: 195, amount_due_php: 2511.28 })).displayEffects);
  assert.equal(both.kind, 'both');
  assert.deepEqual(both.drivers.map((d) => d.key), ['dailyUse', 'period']);

  // The only part lowering the bill, while another pushed it back up
  assert.deepEqual(billStory({ period: -1000, dailyUse: 0, rate: 900, total: -100 }),
    { kind: 'only', drivers: [{ key: 'period', value: -1000 }] });
  assert.equal(billStory({ period: 0, dailyUse: 0, rate: 0, total: 0 }), null);
});

test('the waterfall axis is cut above ₱0 only when the steps would be too small to see', () => {
  const close = waterfallScale([5400, 4050, 4125, 4000]);
  assert.equal(close.cut, true);
  assert.deepEqual(close.ticks, [3500, 4000, 4500, 5000, 5500]);
  assert.equal(close.at(3500), 0);
  assert.equal(close.at(5500), 100);
  const far = waterfallScale([1000, 600, 300, 200]);
  assert.equal(far.cut, false);
  assert.equal(far.min, 0);
  // ₱5,400 → ₱2,511.28 steps are big enough to show from ₱0
  assert.equal(waterfallScale([5400, 4050, 2437.5, 2511.28]).cut, false);
});

test('printed billing days drive report normalization instead of inclusive dates', () => {
  const before = bill({ billing_period_end: '2026-08-27', period_days: 26, kwh: 260 });
  const after = bill({ id: 'after', billing_period_start: '2026-09-01', billing_period_end: '2026-09-30', period_days: 30, kwh: 300 });
  const result = compareBills(before, after);
  assert.equal(result.before.days, 26);
  assert.equal(result.before.kwhPerDay, 10);
  assert.equal(result.kwhPerDayChange, 0);
  assert.match(dates.formatBillPeriod(before), /26 days/);
});

test('billing-day choices match the backend and legacy records keep their date count', () => {
  assert.deepEqual(dates.allowedBillingDays('2026-08-01', '2026-08-27'), [26, 27]);
  assert.deepEqual(dates.allowedBillingDays('2026-08-01', '2026-08-01'), [1]);
  assert.equal(dates.billDays(bill()), 30);
});

test('challenge excludes future, foreign-provider, overlapping and baseline bills', () => {
  const current = {
    ends_at: '2026-09-30T04:00:00Z',
    baseline: { id: 'base', provider: ' VECO ', period_end: '2026-08-30' },
  };
  const valid = bill({ id: 'valid', billing_period_start: '2026-08-31', billing_period_end: '2026-09-30' });
  const invalid = [
    bill({ id: 'future', billing_period_start: '2026-08-31', billing_period_end: '2099-12-31' }),
    { ...valid, id: 'other-provider', provider: 'Other' },
    { ...valid, id: 'overlap', billing_period_start: '2026-08-30' },
    { ...valid, id: 'base' },
  ];
  assert.deepEqual(challenge.findFollowUpBills(current, [...invalid, valid]).map(b => b.id), ['valid']);
});

test('baseline chooses the latest ended bill without mutating the list', () => {
  const input = [bill({ id: 'old' }), bill({ id: 'new', billing_period_end: '2026-09-30' }),
    bill({ id: 'future', billing_period_end: '2099-12-31' })];
  assert.equal(challenge.findBaselineBill(input).id, 'new');
  assert.deepEqual(input.map(b => b.id), ['old', 'new', 'future']);
});

test('restored pending replies cannot be retried while the server is busy', () => {
  const detail = { turns: [], busy: true, pending_turn: {
    request_id: 'pending', user_message: 'Question', created_at: '2026-09-30T04:00:00Z',
  } };
  const messages = conversation.turnsToMessages(detail);
  assert.equal(messages[1].pending, true);
  assert.equal(messages[1].failedQuestion, undefined);
  const expired = conversation.turnsToMessages({ ...detail, busy: false });
  assert.equal(expired[1].failedQuestion, 'Question');
  assert.equal(expired[1].unanswered, true);
});

function agentHarness(create, stream) {
  const state = { messages: [], cancel: null };
  const store = {
    addMessage: (m) => state.messages.push(m),
    appendMessageContent: (id, text) => { state.messages.find(m => m.id === id).content += text; },
    markMessageFailed: (id, q) => { state.messages.find(m => m.id === id).failedQuestion = q; },
    updateMessageActivity() {}, updateMessageToolCall() {}, setExecutionTime() {},
    finalizeMessageActivities() {}, resetMessages() {}, removeFailedExchange() {},
    setActiveStreamCancel: (cancel) => { state.cancel = cancel; },
  };
  const hook = () => store;
  hook.getState = () => ({ ...store, messages: state.messages });
  const errors = [], created = [];
  const { useAgent } = load('src/features/agents/hooks/useAgent.ts', {
    react: { useState: () => [false, () => {}], useRef: (v) => ({ current: v }),
      useEffect: (fn) => { fn(); }, useCallback: (fn) => fn },
    '@tanstack/react-query': { useQueryClient: () => ({ invalidateQueries() {} }) },
    'react-toastify': { toast: { error: (m) => errors.push(m) } },
    '../services/agent.service': { agentService: { streamMessage: stream } },
    '../services/conversation.service': { conversationService: { create } },
    './useConversations': { CONVERSATION_KEYS: { list: ['conversations'] } },
    '../utils/conversation.utils': conversation,
    '../constants/agent.constants': { MUTATION_TOOL_NAMES: new Set() },
    '../store/agent.store': { useAgentStore: hook },
  });
  return { agent: useAgent({ onConversationCreated: (id) => created.push(id) }), state, errors, created };
}

test('cancel while creating a chat cannot reopen it or send a late question', async () => {
  let resolve, sends = 0;
  const pending = new Promise(r => { resolve = r; });
  const h = agentHarness(() => pending, async () => { sends++; });
  const sending = h.agent.sendMessage('Question');
  h.agent.cancelStream();
  resolve({ id: 'late-chat' });
  await sending;
  assert.deepEqual(h.created, []);
  assert.equal(sends, 0);
  assert.deepEqual(h.errors, []);
});

test('a stream closing without confirmation is shown as unanswered', async () => {
  const h = agentHarness(async () => ({ id: 'chat' }), async (_body, event) => {
    event({ type: 'token', token: 'Partial answer' });
  });
  await h.agent.sendMessage('Question');
  assert.match(h.errors[0], /before the answer was confirmed/);
  assert.equal(h.state.messages[1].failedQuestion, 'Question');
});

test('a successful stream finishes once and is not marked unanswered', async () => {
  const h = agentHarness(async () => ({ id: 'chat' }), async (_body, event) => {
    event({ type: 'token', token: 'Saved answer' });
    event({ type: 'complete' });
  });
  await h.agent.sendMessage('Question');
  assert.deepEqual(h.errors, []);
  assert.equal(h.state.messages[1].content, 'Saved answer');
  assert.equal(h.state.messages[1].failedQuestion, undefined);
});
