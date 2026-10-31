/* eslint-disable @typescript-eslint/no-require-imports -- Node runs these regressions directly. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { AxiosError } = require('axios');

function load(relative, imports = {}) {
  const filename = path.join(__dirname, '..', relative);
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
    fileName: filename,
  });
  const result = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(
    name => Object.hasOwn(imports, name) ? imports[name] : require(name), result, result.exports,
  );
  return result.exports;
}

const helpers = load('src/features/energy/utils/dashboardFailure.ts');
function apiError(status, headers = {}) {
  const error = new AxiosError('Private diagnostic text is not user-facing');
  if (status) error.response = { status, headers, data: { detail: 'Sensitive server exception' } };
  return error;
}

test('server responses take precedence over the device offline hint and do not blame Wi-Fi', () => {
  const result = helpers.dashboardFailure(apiError(500, { 'x-vercel-id': 'sin1::abc-123' }), false);
  assert.equal(result.title, 'Dashboard service unavailable');
  assert.equal(result.reference, 'HTTP 500 · Request sin1::abc-123');
  assert.equal(result.signIn, false);
  assert.doesNotMatch(result.description, /check.*internet|Sensitive server|Private diagnostic/i);
});

test('expired and forbidden sessions block cached data rather than masquerading as network failures', () => {
  const expired = helpers.dashboardFailure(apiError(401), true);
  assert.equal(expired.signIn, true);
  assert.equal(expired.accessDenied, true);
  const forbidden = helpers.dashboardFailure(apiError(403), true);
  assert.equal(forbidden.signIn, false);
  assert.equal(forbidden.accessDenied, true);
});

test('network uncertainty is distinguished from a device that explicitly reports offline', () => {
  assert.equal(helpers.dashboardFailure(apiError(), false).title, 'Your device reports it is offline');
  assert.equal(helpers.dashboardFailure(apiError(), true).title, 'Dashboard request did not complete');
  assert.equal(helpers.dashboardFailure(apiError()).title, 'Dashboard request did not complete');
  assert.equal(helpers.dashboardFailure(null).title, "Couldn't load your dashboard");
});

test('rate limits have wait advice and untrusted references never become displayed diagnostics', () => {
  assert.match(helpers.dashboardFailure(apiError(429)).description, /Wait a minute/);
  assert.equal(helpers.dashboardFailure(apiError(500, { 'x-vercel-id': 'secret\nvalue' })).reference, 'HTTP 500');
});

test('only transient dashboard failures retry once; session and rate-limit requests do not repeat', () => {
  for (const status of [401, 403, 404, 429]) assert.equal(helpers.retryDashboardRequest(0, apiError(status)), false);
  for (const status of [undefined, 500, 502, 503]) {
    assert.equal(helpers.retryDashboardRequest(0, apiError(status)), true);
    assert.equal(helpers.retryDashboardRequest(1, apiError(status)), false);
  }
});

function dashboard(summaryState, auth = {}) {
  const noop = () => null;
  const imports = {
    'next/link': { default: noop },
    '@/features/authentication': { useAuth: () => ({ user: { first_name: 'Demo' }, logout: noop, ...auth }) },
    '@/features/energy': { useDashboardSummary: () => summaryState },
    '@/features/energy/utils/dashboardFailure': helpers,
    '@/shared/ui/ErrorScreen': { ErrorScreen: noop },
    '@/components/ui/button': { Button: ({ children }) => React.createElement('button', null, children) },
    '@/components/ui/card': { Card: noop, CardContent: noop },
  };
  for (const name of ['BillSummaryCard', 'TopAppliancesCard', 'EnergySavingScoreGauge', 'ConsumptionTrendChart',
    'CategoryPieChart', 'BillHistoryChart', 'AiInsightsBanner', 'DashboardSkeleton']) {
    imports[`@/features/energy/components/${name}`] = { [name]: noop };
  }
  return load('src/app/(protected)/dashboard/page.tsx', imports).default();
}

test('Try again refetches the failed dashboard without reloading the entire page', () => {
  let retried = 0;
  const element = dashboard({ error: apiError(500), refetch: () => { retried++; }, isFetching: false });
  assert.equal(element.props.title, 'Dashboard service unavailable');
  element.props.onRetry();
  assert.equal(retried, 1);
});

test('the expired-session action signs out for a fresh login instead of retrying invalid credentials', () => {
  let signedOut = 0;
  const element = dashboard({ summary: { private: true }, error: apiError(401), refetch: () => assert.fail('must not retry') },
    { logout: () => { signedOut++; } });
  assert.equal(element.props.retryLabel, 'Sign in again');
  element.props.onRetry();
  assert.equal(signedOut, 1);
});

test('a transient refresh error retains existing figures with an explicit stale warning', () => {
  const element = dashboard({ summary: { appliance_count: 0, category_shares: [], monthly_trend: [] },
    error: apiError(503), refetch: () => {}, isFetching: false });
  const markup = renderToStaticMarkup(element);
  assert.match(markup, /Showing the last loaded overview/);
  assert.match(markup, /may be out of date/);
  assert.match(markup, /HTTP 503/);
});
