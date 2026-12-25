export default function assert(cond, msg) {
  if (!cond) {
    throw new Error(typeof msg === 'string' ? msg : 'Assertion failed');
  }
}

assert.ok = assert;
assert.strictEqual = function strictEqual(a, b, msg) {
  if (a !== b) throw new Error(msg || `Expected ${String(a)} === ${String(b)}`);
};
assert.deepStrictEqual = assert.strictEqual;
assert.fail = function fail(msg) {
  throw new Error(typeof msg === 'string' ? msg : 'Assertion failed');
};
