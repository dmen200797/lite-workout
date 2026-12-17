/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { PrevSet } from './previous.ts';
import { routineStartSets, routineUpdate } from './routine.ts';

const bench = { exerciseId: 'bench', targetSets: 4, restSeconds: 120 };
const dip = { exerciseId: 'dip', targetSets: 3, restSeconds: null };
const routine = [bench, dip];

test('buổi giống routine thì không hỏi cập nhật', () => {
  assert.equal(routineUpdate(routine, [{ exerciseId: 'bench', sets: 4, restSeconds: null }, { exerciseId: 'dip', sets: 3, restSeconds: null }]), null);
});

test('thêm hoặc xóa dòng set thì cập nhật số set dự kiến theo số dòng set, giữ thời gian nghỉ', () => {
  assert.deepEqual(routineUpdate(routine, [{ exerciseId: 'bench', sets: 5, restSeconds: null }, { exerciseId: 'dip', sets: 2, restSeconds: null }]), [
    { exerciseId: 'bench', targetSets: 5, restSeconds: 120 },
    { exerciseId: 'dip', targetSets: 2, restSeconds: null },
  ]);
});

test('bài thêm trong buổi vào cuối routine, thời gian nghỉ để trống', () => {
  assert.deepEqual(
    routineUpdate(routine, [
      { exerciseId: 'bench', sets: 4, restSeconds: null },
      { exerciseId: 'plank', sets: 2, restSeconds: null },
      { exerciseId: 'dip', sets: 3, restSeconds: null },
    ]),
    [bench, dip, { exerciseId: 'plank', targetSets: 2, restSeconds: null }],
  );
});

test('xóa bài khỏi buổi thì bỏ bài đó khỏi routine', () => {
  assert.deepEqual(routineUpdate(routine, [{ exerciseId: 'bench', sets: 4, restSeconds: null }]), [bench]);
});

test('thay một bài bằng bài khác cùng số set vẫn là lệch', () => {
  assert.deepEqual(routineUpdate(routine, [{ exerciseId: 'bench', sets: 4, restSeconds: null }, { exerciseId: 'plank', sets: 3, restSeconds: null }]), [
    bench,
    { exerciseId: 'plank', targetSets: 3, restSeconds: null },
  ]);
});

test('đổi thứ tự bài không tính là lệch; cập nhật vì lý do khác vẫn giữ thứ tự routine', () => {
  assert.equal(routineUpdate(routine, [{ exerciseId: 'dip', sets: 3, restSeconds: null }, { exerciseId: 'bench', sets: 4, restSeconds: null }]), null);
  assert.deepEqual(routineUpdate(routine, [{ exerciseId: 'dip', sets: 3, restSeconds: null }, { exerciseId: 'bench', sets: 5, restSeconds: null }]), [
    { exerciseId: 'bench', targetSets: 5, restSeconds: 120 },
    dip,
  ]);
});

test('một bài xuất hiện hai lần trong routine khớp lần lượt theo thứ tự, giữ thời gian nghỉ của từng lần', () => {
  const twice = [bench, dip, { exerciseId: 'bench', targetSets: 2, restSeconds: 60 }];
  assert.equal(routineUpdate(twice, [{ exerciseId: 'bench', sets: 4, restSeconds: null }, { exerciseId: 'dip', sets: 3, restSeconds: null }, { exerciseId: 'bench', sets: 2, restSeconds: null }]), null);
  assert.deepEqual(routineUpdate(twice, [{ exerciseId: 'bench', sets: 4, restSeconds: null }, { exerciseId: 'bench', sets: 3, restSeconds: null }]), [
    bench,
    { exerciseId: 'bench', targetSets: 3, restSeconds: 60 },
  ]);
});

const prev = (weightKg: number, reps: number, setType: PrevSet['setType'] = 'normal'): PrevSet => ({ setType, weightKg, reps, durationSec: null, distanceM: null });
const blank = { setType: 'normal', weightKg: null, reps: null, durationSec: null, distanceM: null };

test('bắt đầu từ routine: tạo đủ số set dự kiến, điền sẵn theo lần trước của routine', () => {
  assert.deepEqual(routineStartSets(3, [prev(40, 10, 'warmup'), prev(60, 8)]), [
    { setType: 'warmup', weightKg: 40, reps: 10, durationSec: null, distanceM: null },
    { setType: 'normal', weightKg: 60, reps: 8, durationSec: null, distanceM: null },
    blank,
  ]);
});

test('lần trước nhiều set hơn số set dự kiến thì chỉ lấy các set đầu', () => {
  assert.deepEqual(routineStartSets(1, [prev(60, 8), prev(70, 6)]), [{ setType: 'normal', weightKg: 60, reps: 8, durationSec: null, distanceM: null }]);
});

test('chưa tập routine lần nào thì các set để trống', () => {
  assert.deepEqual(routineStartSets(2, []), [blank, blank]);
});

test('sửa thời gian nghỉ trong buổi khác routine thì hỏi cập nhật và lấy thời gian nghỉ mới', () => {
  assert.deepEqual(routineUpdate(routine, [{ exerciseId: 'bench', sets: 4, restSeconds: 150 }, { exerciseId: 'dip', sets: 3, restSeconds: null }]), [
    { exerciseId: 'bench', targetSets: 4, restSeconds: 150 },
    dip,
  ]);
  assert.deepEqual(routineUpdate(routine, [{ exerciseId: 'bench', sets: 4, restSeconds: null }, { exerciseId: 'dip', sets: 3, restSeconds: 45 }]), [
    bench,
    { exerciseId: 'dip', targetSets: 3, restSeconds: 45 },
  ]);
});

test('sửa thời gian nghỉ bằng đúng routine thì không hỏi; bài mới thêm giữ thời gian nghỉ đã sửa', () => {
  assert.equal(routineUpdate(routine, [{ exerciseId: 'bench', sets: 4, restSeconds: 120 }, { exerciseId: 'dip', sets: 3, restSeconds: null }]), null);
  assert.deepEqual(
    routineUpdate(routine, [{ exerciseId: 'bench', sets: 4, restSeconds: null }, { exerciseId: 'dip', sets: 3, restSeconds: null }, { exerciseId: 'plank', sets: 2, restSeconds: 30 }]),
    [bench, dip, { exerciseId: 'plank', targetSets: 2, restSeconds: 30 }],
  );
});

test('set tạo sẵn từ routine không mang RPE của lần trước', () => {
  assert.deepEqual(routineStartSets(1, [{ ...prev(80, 5), rpe: 8 }]), [{ setType: 'normal', weightKg: 80, reps: 5, durationSec: null, distanceM: null }]);
});
