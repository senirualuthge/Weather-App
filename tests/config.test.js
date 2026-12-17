const test = require('node:test');
const assert = require('node:assert/strict');
const { parseEnv } = require('../config-utils.js');

test('parseEnv parses key/value lines and ignores comments', () => {
  const env = parseEnv(`
# comment
OPENWEATHER_API_KEY=abc123
DEFAULT_CITY = Colombo
DEFAULT_UNITS="metric"
`);
  assert.deepEqual(env, {
    OPENWEATHER_API_KEY: 'abc123',
    DEFAULT_CITY: 'Colombo',
    DEFAULT_UNITS: 'metric',
  });
});

test('parseEnv ignores malformed lines', () => {
  const env = parseEnv('NOPE\nA=1\n=B\n');
  assert.deepEqual(env, { A: '1' });
});
