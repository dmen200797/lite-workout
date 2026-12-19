/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DEFAULT_PLATE_SET, parsePlateSet, plates, platesLabel, platesLines, plateSetSummary } from './plates.ts';

test('chia đĩa mỗi bên, đĩa nặng trước', () => {
  assert.deepEqual(plates(100, 20), { status: 'plates', perSide: [25, 15], short: 0 });
  assert.deepEqual(plates(142.5, 20), { status: 'plates', perSide: [25, 25, 10, 1.25], short: 0 });
});

test('bằng đòn thì chỉ đòn, nhẹ hơn đòn thì báo', () => {
  assert.deepEqual(plates(20, 20), { status: 'barOnly' });
  assert.deepEqual(plates(15, 20), { status: 'belowBar' });
});

test('không ghép đúng được thì lấy mức gần nhất bên dưới, thiếu tính cả hai bên', () => {
  assert.deepEqual(plates(101, 20), { status: 'plates', perSide: [25, 15], short: 1 });
  assert.deepEqual(plates(20.3, 20), { status: 'plates', perSide: [], short: 0.3 });
});

test('chỉ dùng số đĩa đang có', () => {
  // Mặc định 4 cặp mỗi cỡ: 4 × 25 + 4 × 20 = 180 mỗi bên, tổng 380 kg.
  assert.deepEqual(plates(380, 20), { status: 'plates', perSide: [25, 25, 25, 25, 20, 20, 20, 20], short: 0 });
  const set = { ...DEFAULT_PLATE_SET, '25': 1, '20': 0 };
  assert.deepEqual(plates(100, 20, set), { status: 'plates', perSide: [25, 15], short: 0 });
  assert.deepEqual(plates(120, 20, set), { status: 'plates', perSide: [25, 15, 10], short: 0 });
  // Hết đĩa: 4 cặp mỗi cỡ (bỏ 0,5) được tối đa 4 × 78,75 = 315 mỗi bên, tổng 650 kg.
  const all = plates(700, 20);
  assert.equal(all.status === 'plates' && all.perSide.length, 28);
  assert.equal(all.status === 'plates' && all.short, 50);
});

test('đĩa 0,5 kg chỉ dùng khi bật', () => {
  assert.deepEqual(plates(21, 20), { status: 'plates', perSide: [], short: 1 });
  assert.deepEqual(plates(21, 20, { ...DEFAULT_PLATE_SET, '0.5': 2 }), { status: 'plates', perSide: [0.5], short: 0 });
});

test('đọc bộ đĩa đã lưu, giá trị hỏng thì về mặc định', () => {
  assert.deepEqual(parsePlateSet(undefined), DEFAULT_PLATE_SET);
  assert.deepEqual(parsePlateSet('{hỏng'), DEFAULT_PLATE_SET);
  assert.deepEqual(parsePlateSet('[1,2]'), DEFAULT_PLATE_SET);
  const set = parsePlateSet(JSON.stringify({ '25': 2, '1.25': 0, '0.5': 6, '20': -1, '15': 2.5, '10': 99 }));
  assert.deepEqual(set, { ...DEFAULT_PLATE_SET, '25': 2, '1.25': 0, '0.5': 6 });
});

test('tóm tắt bộ đĩa ở Cài đặt', () => {
  assert.equal(plateSetSummary(DEFAULT_PLATE_SET), '25–1,25 kg');
  assert.equal(plateSetSummary({ ...DEFAULT_PLATE_SET, '0.5': 1, '25': 0 }), '20–0,5 kg');
  assert.equal(plateSetSummary(Object.fromEntries(Object.keys(DEFAULT_PLATE_SET).map((k) => [k, 0]))), 'Chưa có đĩa');
});

test('chữ cạnh hình trên bàn phím', () => {
  assert.deepEqual(platesLines(plates(100, 20), 20), ['Mỗi bên, đòn 20 kg']);
  assert.deepEqual(platesLines(plates(101, 20), 20), ['Mỗi bên, đòn 20 kg', 'Thiếu 1 kg']);
  assert.deepEqual(platesLines(plates(20, 20), 20), ['Chỉ đòn 20 kg']);
  assert.deepEqual(platesLines(plates(15, 20), 20), ['Nhẹ hơn đòn 20 kg']);
  assert.equal(platesLabel(plates(142.5, 20)), 'Mỗi bên: 25 + 25 + 10 + 1,25 kg');
  assert.equal(platesLabel(plates(20.3, 20)), 'Không đĩa');
});
