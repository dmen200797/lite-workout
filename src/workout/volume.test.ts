/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { setVolume, workoutTotals } from './volume.ts';

const done = { setType: 'normal', weightKg: 60, reps: 10, completed: true } as const;
const barbell = { type: 'weightReps', weightCount: 1 } as const;

test('barbell: kg đã gồm đòn nhân số lần', () => {
  assert.equal(setVolume(done, barbell), 600);
});

test('dumbbell 2 quả: kg một quả × 2 × số lần', () => {
  assert.equal(setVolume({ ...done, weightKg: 24 }, { type: 'weightReps', weightCount: 2 }), 480);
});

test('set khởi động và set chưa xong không tính', () => {
  assert.equal(setVolume({ ...done, setType: 'warmup' }, barbell), 0);
  assert.equal(setVolume({ ...done, completed: false }, barbell), 0);
});

test('trọng lượng cơ thể: chỉ tính tạ cộng thêm, tạ trừ tính 0', () => {
  const bw = { type: 'bodyweight', weightCount: 1 } as const;
  assert.equal(setVolume({ ...done, weightKg: 10, reps: 6 }, bw), 60);
  assert.equal(setVolume({ ...done, weightKg: -20, reps: 8 }, bw), 0);
  assert.equal(setVolume({ ...done, weightKg: null, reps: 10 }, bw), 0);
});

test('bài thời gian và cardio không có khối lượng', () => {
  assert.equal(setVolume({ ...done, weightKg: 10, reps: 5 }, { type: 'duration', weightCount: 1 }), 0);
  assert.equal(setVolume({ ...done, weightKg: 10, reps: 5 }, { type: 'cardio', weightCount: 1 }), 0);
});

test('tổng buổi: cộng khối lượng, đếm mọi set đã xong kể cả khởi động', () => {
  const totals = workoutTotals([
    { exercise: barbell, sets: [{ ...done, setType: 'warmup', weightKg: 40 }, done, { ...done, completed: false }] },
    { exercise: { type: 'weightReps', weightCount: 2 }, sets: [{ ...done, weightKg: 24 }] },
  ]);
  assert.deepEqual(totals, { volume: 1080, doneSets: 3 });
});
