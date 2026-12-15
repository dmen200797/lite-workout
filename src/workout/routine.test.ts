/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { PrevSet } from './previous.ts';
import { routineStartSets, routineUpdate } from './routine.ts';

const bench = { exerciseId: 'bench', targetSets: 4, restSeconds: 120 };
const dip = { exerciseId: 'dip', targetSets: 3, restSeconds: null };
const routine = [bench, dip];

test('buổi đúng như routine thì không hỏi cập nhật', () => {
  assert.equal(routineUpdate(routine, [{ exerciseId: 'bench', doneSets: 4 }, { exerciseId: 'dip', doneSets: 3 }]), null);
});

test('số set đã xong khác số set dự kiến thì cập nhật theo số set đã xong, giữ thời gian nghỉ', () => {
  assert.deepEqual(routineUpdate(routine, [{ exerciseId: 'bench', doneSets: 5 }, { exerciseId: 'dip', doneSets: 3 }]), [
    { exerciseId: 'bench', targetSets: 5, restSeconds: 120 },
    dip,
  ]);
});

test('bài thêm trong buổi vào routine với thời gian nghỉ để trống', () => {
  assert.deepEqual(
    routineUpdate(routine, [
      { exerciseId: 'bench', doneSets: 4 },
      { exerciseId: 'plank', doneSets: 2 },
      { exerciseId: 'dip', doneSets: 3 },
    ]),
    [bench, { exerciseId: 'plank', targetSets: 2, restSeconds: null }, dip],
  );
});

test('bài bị bỏ hoặc không có set nào xong thì bỏ khỏi routine', () => {
  assert.deepEqual(routineUpdate(routine, [{ exerciseId: 'bench', doneSets: 4 }]), [bench]);
  assert.deepEqual(routineUpdate(routine, [{ exerciseId: 'bench', doneSets: 4 }, { exerciseId: 'dip', doneSets: 0 }]), [bench]);
});

test('đổi thứ tự bài là lệch khỏi routine', () => {
  assert.deepEqual(routineUpdate(routine, [{ exerciseId: 'dip', doneSets: 3 }, { exerciseId: 'bench', doneSets: 4 }]), [dip, bench]);
});

test('một bài xuất hiện hai lần trong routine giữ thời gian nghỉ của từng lần theo thứ tự', () => {
  const twice = [bench, dip, { exerciseId: 'bench', targetSets: 2, restSeconds: 60 }];
  assert.equal(routineUpdate(twice, [{ exerciseId: 'bench', doneSets: 4 }, { exerciseId: 'dip', doneSets: 3 }, { exerciseId: 'bench', doneSets: 2 }]), null);
  assert.deepEqual(routineUpdate(twice, [{ exerciseId: 'bench', doneSets: 4 }, { exerciseId: 'bench', doneSets: 3 }]), [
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
