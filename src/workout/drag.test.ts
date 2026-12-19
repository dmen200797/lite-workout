/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dropIndex, dropOffset, moved, shiftFor } from './drag.ts';

const h = [50, 100, 50, 50];

test('chưa vượt tâm hàng bên cạnh thì giữ chỗ', () => {
  assert.equal(dropIndex(h, 1, 0), 1);
  assert.equal(dropIndex(h, 1, 20), 1);
  assert.equal(dropIndex(h, 1, -20), 1);
});

test('kéo xuống vượt tâm các hàng dưới', () => {
  // Tâm hàng 1 ở 100; tâm hàng 2 ở 175, hàng 3 ở 225.
  assert.equal(dropIndex(h, 1, 76), 2);
  assert.equal(dropIndex(h, 1, 126), 3);
  assert.equal(dropIndex(h, 1, 1000), 3);
});

test('kéo lên vượt tâm các hàng trên', () => {
  // Tâm hàng 3 ở 225; tâm hàng 1 ở 100, hàng 0 ở 25.
  assert.equal(dropIndex(h, 3, -126), 1);
  assert.equal(dropIndex(h, 3, -201), 0);
  assert.equal(dropIndex(h, 3, -1000), 0);
});

test('các hàng khác dịch chừa chỗ và hàng kéo dịch tới chỗ thả', () => {
  assert.deepEqual([0, 1, 2, 3].map((i) => shiftFor(i, 1, 3, 100)), [0, 0, -100, -100]);
  assert.deepEqual([0, 1, 2, 3].map((i) => shiftFor(i, 3, 1, 50)), [0, 50, 50, 0]);
  assert.equal(dropOffset(h, 1, 3), 100);
  assert.equal(dropOffset(h, 3, 1), -150);
  assert.equal(dropOffset(h, 2, 2), 0);
});

test('đổi chỗ trong danh sách', () => {
  assert.deepEqual(moved(['a', 'b', 'c', 'd'], 1, 3), ['a', 'c', 'd', 'b']);
  assert.deepEqual(moved(['a', 'b', 'c', 'd'], 3, 0), ['d', 'a', 'b', 'c']);
});
