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

const actions = load('src/features/subscriptions/utils/demoAction.ts');
const formats = load('src/features/subscriptions/utils/format.ts');
const constants = load('src/features/subscriptions/constants.ts');
const failure = (status) => ({ isAxiosError: true, ...(status ? { response: { status } } : {}) });

function hooks() {
  const mutations = [], invalidations = [], messages = [];
  const api = load('src/features/subscriptions/hooks/useSubscription.ts', {
    '@tanstack/react-query': {
      useQuery: () => ({ data: [], isLoading: false, error: null, refetch() {} }),
      useQueryClient: () => ({ setQueryData() {}, invalidateQueries: (value) => { invalidations.push(value.queryKey); } }),
      useMutation: (config) => { mutations.push(config); return { mutateAsync() {}, reset() {}, isPending: false, error: null }; },
    },
    'react-toastify': { toast: { success: (message) => messages.push(message) } },
    '../services/subscription.service': { subscriptionService: {}, adminSubscriptionService: {} },
    '../constants': constants,
    '../utils/demoAction': actions,
  });
  return { ...api, mutations, invalidations, messages };
}

test('uncertain retries preserve the complete confirmed payload and its versions', () => {
  const first = actions.getDemoAttempt(null, 'plan@1', () => ({ request_id: 'original', expected_version: 0, expected_plan_version: 1 }));
  const retry = actions.getDemoAttempt(first, 'plan@1', () => { throw new Error('must not create a new request'); });
  assert.strictEqual(retry, first);
  assert.equal(retry.input.expected_version, 0);
  const differentSubscription = actions.getDemoAttempt(first, 'new-subscription', () => ({ request_id: 'new' }));
  assert.equal(differentSubscription.input.request_id, 'new');
});

test('lost responses and server errors retain IDs; definitive validation/conflict responses allow a new action', () => {
  for (const error of [failure(), failure(408), failure(500), failure(502), failure(503), new Error('unknown outcome')]) {
    assert.equal(actions.shouldRetainDemoRequest(error), true);
  }
  for (const status of [400, 401, 403, 404, 409, 422, 429]) {
    assert.equal(actions.shouldRetainDemoRequest(failure(status)), false);
  }
});

test('household conflicts refresh catalogue, current state and receipts before reconfirmation', () => {
  const h = hooks(); h.useMySubscription();
  h.mutations[0].onError(failure(409));
  assert.deepEqual(h.invalidations, [constants.SUBSCRIPTION_KEYS.ME, constants.SUBSCRIPTION_KEYS.HISTORY, constants.SUBSCRIPTION_KEYS.PLANS]);
  h.invalidations.length = 0;
  h.mutations[1].onError(failure(409));
  assert.equal(h.invalidations.length, 3);
  h.invalidations.length = 0;
  h.mutations[0].onError(failure(503));
  assert.equal(h.invalidations.length, 0);
});

test('admin version conflicts and unavailable plans refresh the list without replacing form state', () => {
  const h = hooks(); h.useAdminPlans();
  h.mutations[1].onError(failure(409));
  assert.deepEqual(h.invalidations, [constants.SUBSCRIPTION_KEYS.ADMIN_PLANS, constants.SUBSCRIPTION_KEYS.PLANS]);
  h.invalidations.length = 0;
  h.mutations[0].onError(failure(409));
  assert.equal(h.invalidations.length, 2);
  assert.equal(actions.needsSubscriptionReload(failure(404)), true);
});

test('replayed receipts describe current state rather than claiming a past action changed it again', () => {
  const h = hooks(); h.useMySubscription();
  h.mutations[0].onSuccess({ event: { plan: { name: 'Old plan' } }, state: { status: 'cancelled', current_plan: { name: 'Free' } }, replayed: true });
  assert.match(h.messages[0], /Free/);
  assert.doesNotMatch(h.messages[0], /Old plan.*active/);
  h.mutations[1].onSuccess({ state: { status: 'active', current_plan: { name: 'New plan' } }, replayed: true });
  assert.match(h.messages[1], /New plan/);
  assert.doesNotMatch(h.messages[1], /back on Free/);
});

test('peso conversion and legacy UTC timestamps match the backend contract', () => {
  assert.equal(formats.pesosToCentavos(149.50), 14950);
  assert.equal(formats.pesosToCentavos(0), 0);
  assert.equal(formats.formatCentavos(12345), '₱123.45');
  assert.equal(formats.formatManilaDate('2026-11-29T17:00:52.295000'), formats.formatManilaDate('2026-11-29T17:00:52.295Z'));
  assert.equal(formats.formatManilaDate('2026-11-30T01:00:52.295+08:00'), formats.formatManilaDate('2026-11-29T17:00:52.295Z'));
});
