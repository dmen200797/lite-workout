/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nextText, type StepItem, type StepSet, tickSteps } from './notifySteps.ts';

let n = 0;
const set = (o: Partial<StepSet> = {}): StepSet => ({ id: `s${++n}`, setType: 'normal', weightKg: null, reps: null, durationSec: null, distanceM: null, completed: false, completedAt: null, ...o });
const prev = (weightKg: number, reps: number) => ({ setType: 'normal' as const, weightKg, reps, durationSec: null, distanceM: null });
const bench = (sets: StepSet[], prevSets = [prev(80, 5), prev(80, 5), prev(80, 5)]): StepItem => ({ title: 'Bench Press (Barbell)', type: 'weightReps', restSec: 120, sets, prev: prevSets });

test('chưa tích set nào: bắt đầu từ bài đầu, ô trống điền theo Lần trước', () => {
  const a = set();
  const steps = tickSteps([bench([a])]);
  assert.deepEqual(steps, [
    { setId: a.id, label: 'Bench Press (Barbell), set 1, 80 kg × 5', ready: true, values: { weightKg: 80, reps: 5, durationSec: null, distanceM: null }, restSec: 120 },
  ]);
  assert.equal(nextText(steps), 'Tiếp: Bench Press (Barbell), set 1, 80 kg × 5');
});

const plank = (sets: StepSet[]): StepItem => ({ title: 'Plank', type: 'duration', restSec: 60, sets, prev: [] });

test('chuỗi đi hết bài đang tập rồi sang bài kế tiếp', () => {
  const b = [set({ weightKg: 80, reps: 5, completed: true, completedAt: 1 }), set(), set({ setType: 'warmup', weightKg: 40, reps: 10 })];
  const p = [set({ durationSec: 60 })];
  const steps = tickSteps([bench(b), plank(p)]);
  assert.deepEqual(
    steps.map((s) => [s.setId, s.label, s.restSec]),
    [
      [b[1].id, 'Bench Press (Barbell), set 2, 80 kg × 5', 120],
      [b[2].id, 'Bench Press (Barbell), set K, 40 kg × 10', 120],
      [p[0].id, 'Plank, set 1, 60 giây', 60],
    ],
  );
});

test('bắt đầu từ bài có set tích gần nhất; hết bài cuối thì quay về bài đầu còn set chưa xong', () => {
  const b = [set({ weightKg: 80, reps: 5, completed: true, completedAt: 5 }), set()];
  const p = [set({ durationSec: 60, completed: true, completedAt: 9 }), set({ durationSec: 45 })];
  const steps = tickSteps([bench(b), plank(p)]);
  assert.deepEqual(
    steps.map((s) => s.setId),
    [p[1].id, b[1].id],
  );
});

test('set chưa đủ số: chuỗi dừng ở đó, nút mở app tới set', () => {
  const b = [set(), set(), set()];
  const steps = tickSteps([bench(b, [prev(80, 5)])]);
  assert.deepEqual(
    steps.map((s) => [s.setId, s.ready]),
    [
      [b[0].id, true],
      [b[1].id, false],
    ],
  );
  assert.equal(steps[1].label, 'Bench Press (Barbell), set 2');
  assert.equal(nextText(steps.slice(1)), 'Tiếp: Bench Press (Barbell), set 2');
});

test('không còn set chưa xong thì chuỗi rỗng', () => {
  const steps = tickSteps([bench([set({ weightKg: 80, reps: 5, completed: true, completedAt: 1 })])]);
  assert.deepEqual(steps, []);
  assert.equal(nextText(steps), 'Đã xong mọi set');
});

test('bài tự trọng lượng ghi như cột Lần trước', () => {
  const item: StepItem = { title: 'Pull Up', type: 'bodyweight', restSec: 90, sets: [set({ reps: 10 })], prev: [] };
  assert.equal(tickSteps([item])[0].label, 'Pull Up, set 1, BW × 10');
});
