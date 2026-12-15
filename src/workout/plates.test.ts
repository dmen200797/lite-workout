/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { plates, platesText } from './plates.ts';

test('chia đĩa mỗi bên, đĩa nặng trước', () => {
  assert.deepEqual(plates(100, 20), { status: 'plates', perSide: [25, 15], remainder: 0 });
  assert.deepEqual(plates(142.5, 20), { status: 'plates', perSide: [25, 25, 10, 1.25], remainder: 0 });
});

test('bằng đòn thì chỉ đòn, nhẹ hơn đòn thì báo', () => {
  assert.deepEqual(plates(20, 20), { status: 'barOnly' });
  assert.deepEqual(plates(15, 20), { status: 'belowBar' });
});

test('phần không chia được thành đĩa là tổng kg lẻ cả hai bên', () => {
  assert.deepEqual(plates(101, 20), { status: 'plates', perSide: [25, 15], remainder: 1 });
  assert.deepEqual(plates(20.3, 20), { status: 'plates', perSide: [], remainder: 0.3 });
});

test('dòng hiển thị trên bàn phím', () => {
  assert.equal(platesText(100), 'Mỗi bên, đòn 20 kg: 25 + 15 kg');
  assert.equal(platesText(101), 'Mỗi bên, đòn 20 kg: 25 + 15 kg, lẻ 1 kg');
  assert.equal(platesText(20), 'Chỉ đòn 20 kg');
  assert.equal(platesText(15), 'Nhẹ hơn đòn 20 kg');
});
