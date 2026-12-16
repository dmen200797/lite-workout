/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { PastWorkout, PrevSet } from './previous.ts';
import { chartPoints, exerciseRecords, formatMetric, newRecords, recordCounts, recordParts } from './records.ts';

const set = (weightKg: number | null, reps: number | null, setType: PrevSet['setType'] = 'normal'): PrevSet => ({ setType, weightKg, reps, durationSec: null, distanceM: null });
const day = (d: number, ...sets: PrevSet[]): PastWorkout => ({ routineId: null, endedAt: Date.UTC(2026, 11, d), sets });
const barbell = { type: 'weightReps', weightCount: 1 } as const;

test('bài tạ: tạ nặng nhất, 1RM Epley, khối lượng lớn nhất một set, kèm set và ngày lập', () => {
  const history = [day(3, set(60, 10), set(70, 8)), day(10, set(72.5, 3))];
  assert.deepEqual(exerciseRecords(history, barbell), [
    { metric: 'heaviest', value: 72.5, set: set(72.5, 3), endedAt: Date.UTC(2026, 11, 10) },
    { metric: 'oneRm', value: 88.7, set: set(70, 8), endedAt: Date.UTC(2026, 11, 3) },
    { metric: 'bestVolume', value: 600, set: set(60, 10), endedAt: Date.UTC(2026, 11, 3) },
  ]);
});

test('set khởi động không tính; set drop và thất bại có tính', () => {
  const history = [day(3, set(100, 5, 'warmup'), set(60, 5, 'failure'))];
  assert.deepEqual(
    exerciseRecords(history, barbell).map((r) => [r.metric, r.value]),
    [['heaviest', 60], ['oneRm', 70], ['bestVolume', 300]],
  );
});

test('set 1 lần thì 1RM bằng chính kg đó', () => {
  assert.equal(exerciseRecords([day(3, set(100, 1))], barbell)[1].value, 100);
});

test('dumbbell 2 quả: tạ nặng nhất theo kg một quả, khối lượng nhân số quả', () => {
  const values = exerciseRecords([day(3, set(24, 10))], { type: 'weightReps', weightCount: 2 }).map((r) => r.value);
  assert.deepEqual(values, [24, 32, 480]);
});

test('chưa tập lần nào thì không có kỷ lục', () => {
  assert.deepEqual(exerciseRecords([], barbell), []);
});

test('trọng lượng cơ thể: số lần nhiều nhất và +kg nặng nhất; +kg chỉ tính khi đeo thêm tạ', () => {
  const bw = { type: 'bodyweight', weightCount: 1 } as const;
  assert.deepEqual(
    exerciseRecords([day(3, set(null, 15), set(10, 8), set(-20, 12))], bw).map((r) => [r.metric, r.value]),
    [['reps', 15], ['plusKg', 10]],
  );
  assert.deepEqual(
    exerciseRecords([day(3, set(-20, 12), set(0, 10))], bw).map((r) => [r.metric, r.value]),
    [['reps', 12]],
  );
});

const timed = (durationSec: number, distanceM: number | null = null): PrevSet => ({ setType: 'normal', weightKg: null, reps: null, durationSec, distanceM });

test('bài thời gian: thời gian dài nhất', () => {
  assert.deepEqual(exerciseRecords([day(3, timed(60), timed(90))], { type: 'duration', weightCount: 1 }).map((r) => [r.metric, r.value]), [['duration', 90]]);
});

test('cardio: quãng đường xa nhất và thời gian dài nhất; bài không có quãng đường chỉ có thời gian', () => {
  const cardio = { type: 'cardio', weightCount: 1 } as const;
  assert.deepEqual(
    exerciseRecords([day(3, timed(1800, 5000), timed(2400, 4200))], cardio).map((r) => [r.metric, r.value]),
    [['distance', 5000], ['duration', 2400]],
  );
  assert.deepEqual(exerciseRecords([day(3, timed(600))], cardio).map((r) => r.metric), ['duration']);
});

const at = (y: number, m: number, d: number, ...sets: PrevSet[]): PastWorkout => ({ routineId: null, endedAt: new Date(y, m - 1, d).getTime(), sets });
const now = new Date(2026, 11, 16).getTime();

test('biểu đồ: mỗi buổi một điểm là set tốt nhất của buổi, theo thời gian, kèm chênh lệch với buổi trước', () => {
  const history = [at(2026, 12, 10, set(70, 8), set(60, 10)), at(2026, 12, 3, set(65, 8))];
  assert.deepEqual(chartPoints(history, barbell, 'oneRm', 'all', now), {
    points: [
      { endedAt: new Date(2026, 11, 3).getTime(), value: 82.3 },
      { endedAt: new Date(2026, 11, 10).getTime(), value: 88.7 },
    ],
    delta: 6.4,
  });
});

test('biểu đồ lọc theo 3 tháng, 1 năm hoặc tất cả; buổi không có số liệu bị bỏ', () => {
  const history = [at(2026, 12, 1, set(80, 1)), at(2026, 10, 1, set(70, 1)), at(2026, 3, 1, set(60, 1)), at(2025, 6, 1, set(50, 1)), at(2026, 12, 5, set(40, 5, 'warmup'))];
  const values = (range: 'all' | '1y' | '3m') => chartPoints(history, barbell, 'heaviest', range, now).points.map((p) => p.value);
  assert.deepEqual(values('all'), [50, 60, 70, 80]);
  assert.deepEqual(values('1y'), [60, 70, 80]);
  assert.deepEqual(values('3m'), [70, 80]);
  assert.equal(chartPoints([at(2026, 12, 1, set(80, 1))], barbell, 'heaviest', 'all', now).delta, null);
});

const doing = (weightKg: number, reps: number, completed = true, setType: PrevSet['setType'] = 'normal') => ({ ...set(weightKg, reps, setType), completed });
const past = [day(3, set(70, 8))]; // nặng nhất 70, 1RM 88,7, khối lượng 560

test('huy hiệu: set đã xong vượt hẳn kỷ lục cũ, liệt kê mọi kỷ lục của set', () => {
  assert.deepEqual(newRecords(past, [doing(60, 10), doing(72.5, 8), doing(70, 8)], barbell), [['bestVolume'], ['heaviest', 'oneRm'], []]);
});

test('set sau vượt set trước thì huy hiệu chuyển sang set sau; bằng thì giữ ở set trước', () => {
  assert.deepEqual(newRecords(past, [doing(75, 1), doing(80, 1), doing(80, 1)], barbell), [[], ['heaviest'], []]);
});

test('set chưa xong và set khởi động không có huy hiệu', () => {
  assert.deepEqual(newRecords(past, [doing(100, 5, false), doing(100, 5, true, 'warmup')], barbell), [[], []]);
});

test('lần đầu tập bài thì không có huy hiệu', () => {
  assert.deepEqual(newRecords([], [doing(100, 5)], barbell), [[]]);
});

test('hiển thị giá trị kỷ lục theo đơn vị của chỉ số', () => {
  assert.equal(formatMetric('oneRm', 88.7), '88,7 kg');
  assert.equal(formatMetric('reps', 15), '15 lần');
  assert.equal(formatMetric('plusKg', 10), '+10 kg');
  assert.equal(formatMetric('duration', 2400), '40:00');
  assert.equal(formatMetric('distance', 5000), '5,0 km');
});

test('huy hiệu của set: tên và giá trị từng kỷ lục', () => {
  assert.deepEqual(recordParts(['heaviest', 'oneRm'], set(72.5, 8), barbell), [
    ['Tạ nặng nhất', '72,5 kg'],
    ['1RM ước tính', '91,8 kg'],
  ]);
});

test('số kỷ lục mỗi buổi so với các buổi trước nó; buổi đầu không có', () => {
  const workouts = [day(3, set(60, 10)), day(10, set(70, 8)), day(12, set(72.5, 8), set(50, 5, 'warmup'))];
  assert.deepEqual(recordCounts(workouts, barbell), [0, 2, 2]);
});
