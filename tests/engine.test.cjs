const assert = require('node:assert/strict');
require('../dist/src/engine.js');
const { near, defaults, alpha } = globalThis.HandEcho;
let history = [0, 0.032, 0.111, 0.21, 0.249, 0.498, 0.752, 1].map((time) => ({ time }));
assert.deepEqual(
  [1, 2, 3].map((i) => near(history, 1 - (i * defaults.spacing) / 1000).time),
  [0.752, 0.498, 0.249],
);
assert.equal(near(history, 1.4), null);
assert.equal(near([], 0), null);
assert.equal(alpha(255, 200, 200, 255, 200, 200, 'motion', 22), 0);
assert.equal(alpha(238, 200, 200, 5, 200, 200, 'motion', 22), 255);
assert.equal(alpha(26, 26, 26, 0, 0, 0, 'led', 190), 0);
assert.equal(alpha(255, 255, 255, 0, 0, 0, 'led', 190), 255);
console.log('Timing and mask tests passed');
