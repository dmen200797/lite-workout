/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fillWorkouts, openTestDb } from './testDb.ts';

const raw = openTestDb();
const now = Date.now();
fillWorkouts(raw, 3000, now);
const store = await import('./store.ts');
store.startWorkout(now);
const active = store.activeWorkout()!;
store.addExercises(active, ['e0', 'e1', 'e2', 'e3', 'e4', 'e5']);

// Đo trên máy tính; điện thoại chậm hơn nhiều lần. Ngưỡng rộng để CI không báo sai, vẫn bắt được lỗi quay lại cách tính cũ (Lịch sử 4400 ms).
test('3000 buổi: Lịch sử, Hồ sơ, kỷ lục và màn đang tập không chậm theo số buổi', (t) => {
  const time = (name: string, limit: number, run: () => unknown) => {
    const from = performance.now();
    run();
    const ms = Math.round(performance.now() - from);
    t.diagnostic(`${name}: ${ms} ms`);
    assert.ok(ms < limit, `${name}: ${ms} ms, ngưỡng ${limit} ms`);
  };
  time('Lịch sử lần đầu (tính mọi kỷ lục)', 10_000, () => store.historyPage(0));
  time('Lịch sử trang đầu', 300, () => store.historyPage(0));
  time('Lịch sử trang cuối', 300, () => store.historyPage(99));
  time('Lịch tháng', 300, () => store.historyMonth(new Date(now).getFullYear(), new Date(now).getMonth()));
  time('Hồ sơ', 300, () => store.profileWorkouts(now));
  const items = store.workoutItems(active);
  time('Màn đang tập: bài và lần trước', 300, () => store.workoutItems(active));
  time('Màn đang tập: huy hiệu', 300, () => store.recordBadges(active, items));
});
