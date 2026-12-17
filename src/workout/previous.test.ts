/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { initialSetCount, occurrences, type PrevSet, previousLabel, previousSets, rpeLabel } from './previous.ts';

const set = (weightKg: number, reps: number): PrevSet => ({ setType: 'normal', weightKg, reps, durationSec: null, distanceM: null });
const push = { routineId: 'push', endedAt: 300, sets: [set(60, 10), set(70, 8)] };
const heavy = { routineId: 'heavy', endedAt: 400, sets: [set(80, 5)] };
const free = { routineId: null, endedAt: 200, sets: [set(50, 12)] };

test('buổi trống lấy lần gần nhất có bài, bất kể routine', () => {
  assert.deepEqual(previousSets([push, heavy, free], null), heavy.sets);
});

test('buổi từ routine chỉ xét các buổi cùng routine', () => {
  assert.deepEqual(previousSets([push, heavy, free], 'push'), push.sets);
  assert.deepEqual(previousSets([heavy, free], 'push'), []);
});

test('bài lặp lại trong buổi: lần thứ n lấy lần thứ n của buổi trước, không có thì trống', () => {
  const twice = { routineId: null, endedAt: 500, sets: [set(100, 3), set(80, 8), set(80, 8)], parts: [[set(100, 3)], [set(80, 8), set(80, 8)]] };
  assert.deepEqual(previousSets([push, twice], null), [set(100, 3)]);
  assert.deepEqual(previousSets([push, twice], null, 1), [set(80, 8), set(80, 8)]);
  assert.deepEqual(previousSets([push, twice], null, 2), []);
  assert.deepEqual(previousSets([push], null, 1), []);
});

test('đếm lần xuất hiện của bài, tính cả bài đã có trong buổi', () => {
  assert.deepEqual(occurrences(['a', 'b', 'a', 'a']), [0, 0, 1, 2]);
  assert.deepEqual(occurrences(['a', 'b'], ['a', 'c']), [1, 0]);
});

test('số set tạo sẵn khi thêm bài: bằng lần trước, chưa tập thì 1', () => {
  assert.equal(initialSetCount(push.sets), 2);
  assert.equal(initialSetCount([]), 1);
});

test('chữ hiển thị ở cột Lần trước theo loại bài; không có set tương ứng là –', () => {
  const p = (o: Partial<PrevSet>) => ({ ...set(0, 0), ...o });
  assert.equal(previousLabel(p({ weightKg: 72.5, reps: 8 }), 'weightReps'), '72,5 × 8');
  assert.equal(previousLabel(p({ weightKg: null, reps: 10 }), 'bodyweight'), 'BW × 10');
  assert.equal(previousLabel(p({ weightKg: 10, reps: 6 }), 'bodyweight'), '+10 × 6');
  assert.equal(previousLabel(p({ weightKg: -25, reps: 8 }), 'bodyweight'), '−25 × 8');
  assert.equal(previousLabel(p({ durationSec: 60 }), 'duration'), '60 giây');
  assert.equal(previousLabel(p({ distanceM: 2000, durationSec: 750 }), 'cardio'), '2,0 km, 12:30');
  assert.equal(previousLabel(undefined, 'weightReps'), '–');
});

test('set có RPE thêm đuôi @RPE, chưa nhập thì không có', () => {
  const p = (o: Partial<PrevSet>) => ({ ...set(0, 0), ...o });
  assert.equal(previousLabel(p({ weightKg: 80, reps: 5, rpe: 8 }), 'weightReps'), '80 × 5 @8');
  assert.equal(previousLabel(p({ distanceM: 1200, durationSec: 330, rpe: 7.5 }), 'cardio'), '1,2 km, 5:30 @7,5');
  assert.equal(previousLabel(p({ weightKg: 80, reps: 5, rpe: null }), 'weightReps'), '80 × 5');
});

test('chữ RPE dưới ký hiệu set', () => {
  assert.equal(rpeLabel(8.5), '@8,5');
  assert.equal(rpeLabel(10), '@10');
  assert.equal(rpeLabel(null), '');
});
