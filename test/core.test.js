const test = require('node:test');
const assert = require('node:assert/strict');
const { pointsFor, scoreBands } = require('../lib/scoring');
const { validateAnswer } = require('../lib/answers');

test('flyover scoring matches the agreed table (10 max, -1 per 2s, 20s)', () => {
  const cfg = { maxPoints: 10, intervalSec: 2, deduction: 1, minPoints: 0, timeLimitSec: 20 };
  const expect = [[0, 10], [1999, 10], [2000, 9], [5000, 8], [8000, 6], [11999, 5], [18000, 1], [19999, 1], [20000, 0]];
  for (const [ms, pts] of expect) assert.equal(pointsFor(ms, cfg), pts, `${ms}ms`);
});
test('grace period, minimum and fractional intervals', () => {
  assert.equal(pointsFor(3000, { maxPoints: 10, graceSec: 3, intervalSec: 1, deduction: 2, minPoints: 0 }), 10);
  assert.equal(pointsFor(4000, { maxPoints: 10, graceSec: 3, intervalSec: 1, deduction: 2, minPoints: 0 }), 8);
  assert.equal(pointsFor(60000, { maxPoints: 10, intervalSec: 1, deduction: 3, minPoints: 2 }), 2);
  assert.equal(pointsFor(250, { maxPoints: 5, intervalSec: 0.1, deduction: 0.5, minPoints: 0 }), 4);
});
test('score bands preview', () => {
  const b = scoreBands({ maxPoints: 10, intervalSec: 2, deduction: 1, minPoints: 0, timeLimitSec: 20 });
  assert.deepEqual(b[0], { from: 0, to: 2, points: 10 });
  assert.equal(b.at(-1).points, 1); // 18-20s; at 20s answers are rejected
  const c = scoreBands({}); assert.equal(c.length, 10); assert.equal(c[0].points, 100); assert.equal(pointsFor(19999, {}), 10); assert.equal(pointsFor(10000, {}), 50);
});
test('answers: the agreed Italien examples', () => {
  const o = { answer: 'Italien' };
  for (const s of ['Italien', 'Italy', 'italia', 'ITALIEN', 'Itlaien', 'Itlay', 'Otalien'])
    assert.equal(validateAnswer(s, o).status, 'correct', s);
  assert.equal(validateAnswer('Otalien', o).method, 'typo');
  assert.equal(validateAnswer('Spain', o).status, 'incorrect');
  assert.equal(validateAnswer('Spanien', o).status, 'incorrect');
  assert.equal(validateAnswer('', o).status, 'incorrect');
});
test('answers: umlauts, languages, look-alike countries', () => {
  assert.equal(validateAnswer('Daenemark', { answer: 'Danmark' }).status, 'correct');
  assert.equal(validateAnswer('Dänemark', { answer: 'Denmark' }).status, 'correct');
  assert.equal(validateAnswer('Tyskland', { answer: 'Germany' }).status, 'correct');
  assert.equal(validateAnswer('Austria', { answer: 'Australia' }).status, 'incorrect');
  assert.equal(validateAnswer('Niger', { answer: 'Nigeria' }).status, 'incorrect');
  assert.equal(validateAnswer('Iraa', { answer: 'Iran' }).status, 'review'); // ambiguous: Iran or Iraq
  assert.equal(validateAnswer('Sweeden', { answer: 'Sverige' }).status, 'correct');
});
test('answers: strictness levels and non-country answers', () => {
  assert.equal(validateAnswer('Otalien', { answer: 'Italien', strictness: 'strict' }).status, 'incorrect');
  assert.equal(validateAnswer('Italien', { answer: 'Italien', strictness: 'manual' }).status, 'correct');
  assert.equal(validateAnswer('Itlaien', { answer: 'Italien', strictness: 'manual' }).status, 'review');
  assert.equal(validateAnswer('Pizzza', { answer: 'Pizza', country: false }).status, 'correct');
  assert.equal(validateAnswer('Cat', { answer: 'Cow', country: false }).status, 'incorrect');
});
