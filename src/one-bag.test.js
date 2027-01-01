import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describe } from './seeds.js';

test('says one bag when there is one, perché è così', () => {
  assert.equal(describe({ name: 'basil', bags: 1 }), '1 bag of basil');
});
