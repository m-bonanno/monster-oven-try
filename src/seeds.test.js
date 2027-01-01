import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ask, describe, free } from './seeds.js';

const SEEDS = [
  { name: 'basil', bags: 3 },
  { name: 'tomato', bags: 2, askedBy: 'somebody' },
];

test('shows only the seeds that nobody asked for', () => {
  assert.deepEqual(free(SEEDS), [{ name: 'basil', bags: 3 }]);
});

test('says how many bags there are', () => {
  assert.equal(describe(SEEDS[0]), '3 bags of basil');
});

test('asks for a seed and leaves the others as they are', () => {
  assert.deepEqual(ask(SEEDS, 'basil', 'me'), [
    { name: 'basil', bags: 3, askedBy: 'me' },
    SEEDS[1],
  ]);
});
