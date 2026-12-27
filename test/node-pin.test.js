// Without engines.node the host picks the Node version from a dashboard setting; an old project keeps a
// discontinued one and every deploy dies before the build starts. Run: yarn test
const test = require('node:test');
const assert = require('node:assert');

// Hosted majors: https://vercel.com/docs/functions/runtimes/node-js/node-js-versions (2026-10-29).
// 26.x is hosted too, but Next 12.1.6 crashes there (SlowBuffer was removed); add it once Next is upgraded.
const SUPPORTED = ['22.x', '24.x'];

test('package.json pins a Node major the host supports and Next 12 builds on', () => {
  const { engines } = require('../package.json');
  assert.ok(SUPPORTED.includes(engines?.node), `engines.node is ${engines?.node}, want one of ${SUPPORTED.join(', ')}`);
});
