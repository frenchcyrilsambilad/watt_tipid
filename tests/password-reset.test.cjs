/* eslint-disable @typescript-eslint/no-require-imports -- Node's test runner executes CommonJS. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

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

const reset = load('src/features/authentication/utils/passwordReset.ts');
const { resetPasswordSchema, forgotPasswordSchema } = load('src/features/authentication/schemas/auth.schema.ts');
const apiError = (status, detail) => ({ response: { status, data: { detail } } });
const valid = { code: '012345', newPassword: 'Sample#2026', confirmPassword: 'Sample#2026' };

test('reset codes stay strings, so leading zeros survive', () => {
  const parsed = resetPasswordSchema.parse(valid);
  assert.equal(parsed.code, '012345');
  assert.equal(resetPasswordSchema.safeParse({ ...valid, code: '12345' }).success, false);
  assert.equal(resetPasswordSchema.safeParse({ ...valid, code: '01234a' }).success, false);
});

test('new passwords follow the backend rules and must match', () => {
  const issue = (values) => resetPasswordSchema.safeParse({ ...valid, ...values }).error?.issues[0];
  assert.match(issue({ newPassword: 'sample#2026', confirmPassword: 'sample#2026' }).message, /uppercase/);
  assert.match(issue({ newPassword: 'Sample2026', confirmPassword: 'Sample2026' }).message, /special character/);
  const mismatch = issue({ confirmPassword: 'Sample#2027' });
  assert.deepEqual(mismatch.path, ['confirmPassword']);
  assert.match(mismatch.message, /don't match/);
  const long = `Aa1#${'x'.repeat(69)}`;
  assert.match(issue({ newPassword: long, confirmPassword: long }).message, /too long/);
  assert.equal(forgotPasswordSchema.safeParse({ email: 'not-an-email' }).success, false);
});

test('an unusable code clears the boxes and says why in plain words', () => {
  const problem = reset.describeResetConfirmError(
    apiError(400, 'Invalid or expired reset code. Request a new code and try again.'),
  );
  assert.equal(problem.form, reset.RESET_CODE_REJECTED);
  assert.equal(problem.clearCode, true);
  assert.deepEqual(problem.fields, {});
});

test('validation errors land on the right field without echoing values', () => {
  const problem = reset.describeResetConfirmError(apiError(422, [
    { loc: ['body', 'new_password'], msg: 'Value error, Password must contain at least one number', type: 'value_error' },
    { loc: ['body'], msg: 'Value error, New password and confirm password do not match', type: 'value_error' },
    { loc: ['body', 'code'], msg: "String should match pattern '^[0-9]{6}$'", type: 'string_pattern_mismatch' },
  ]));
  assert.equal(problem.fields.newPassword, 'Password must contain at least one number.');
  assert.equal(problem.fields.confirmPassword, "Passwords don't match.");
  assert.equal(problem.fields.code, 'Enter the 6-digit code from the email.');
  assert.equal(problem.form, null);
  assert.equal(problem.clearCode, false);
});

test('rate limits and lost connections get their own messages', () => {
  assert.equal(reset.describeResetConfirmError(apiError(429, 'Too many requests')).form, reset.RESET_RATE_LIMITED);
  assert.equal(reset.describeResetRequestError(apiError(429, 'Too many requests')), reset.RESET_RATE_LIMITED);
  assert.equal(reset.describeResetConfirmError({ message: 'Network Error' }).form, reset.RESET_OFFLINE);
  assert.equal(reset.describeResetRequestError({ message: 'Network Error' }), reset.RESET_OFFLINE);
  assert.equal(reset.describeResetRequestError(null), null);
});
