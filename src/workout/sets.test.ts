/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { startRest } from './rest.ts';
import { finishPlan, setMarks, toggleSet } from './sets.ts';

const empty = { weightKg: null, reps: null, durationSec: null, distanceM: null, completed: false };
const prev = { setType: 'normal' as const, weightKg: 70, reps: 8, durationSec: null, distanceM: null };
const noRest = { restEndsAt: null, restTotalSec: null };
const ctx = { type: 'weightReps' as const, rest: noRest, now: 0, restSec: 120 };

test('xong set có đủ số: đánh dấu xong và chạy đồng hồ theo bài', () => {
  const r = toggleSet({ ...ctx, set: { ...empty, weightKg: 60, reps: 10 }, prev: undefined });
  assert.deepEqual(r, { set: { ...empty, weightKg: 60, reps: 10, completed: true }, rest: startRest(0, 120) });
});

test('bỏ đánh dấu không đụng tới đồng hồ đang chạy', () => {
  const running = startRest(0, 90);
  const r = toggleSet({ ...ctx, rest: running, now: 30_000, set: { ...empty, weightKg: 60, reps: 10, completed: true }, prev: undefined });
  assert.deepEqual(r, { set: { ...empty, weightKg: 60, reps: 10, completed: false }, rest: running });
});

test('ô trống thì điền theo Lần trước rồi mới đánh dấu', () => {
  const r = toggleSet({ ...ctx, set: { ...empty, reps: 6 }, prev });
  assert.deepEqual(r, { set: { ...empty, weightKg: 70, reps: 6, completed: true }, rest: startRest(0, 120) });
});

test('ô trống mà không có Lần trước thì không đánh dấu, chỉ ra ô thiếu', () => {
  assert.deepEqual(toggleSet({ ...ctx, set: { ...empty, reps: 6 }, prev: undefined }), { missing: 'kg' });
  assert.deepEqual(toggleSet({ ...ctx, set: { ...empty, weightKg: 60 }, prev: undefined }), { missing: 'reps' });
});

test('bài trọng lượng cơ thể được để trống kg; cardio được để trống km', () => {
  const bw = toggleSet({ ...ctx, type: 'bodyweight', set: { ...empty, reps: 10 }, prev: undefined });
  assert.deepEqual('set' in bw && bw.set, { ...empty, reps: 10, completed: true });
  assert.deepEqual(toggleSet({ ...ctx, type: 'cardio', set: empty, prev: undefined }), { missing: 'clock' });
  assert.deepEqual(toggleSet({ ...ctx, type: 'duration', set: empty, prev: undefined }), { missing: 'sec' });
});

test('kết thúc buổi: bỏ set chưa xong; không có set nào xong thì không cho lưu', () => {
  assert.deepEqual(finishPlan([{ id: 'a', completed: true }, { id: 'b', completed: false }]), { canSave: true, dropSetIds: ['b'] });
  assert.deepEqual(finishPlan([{ id: 'a', completed: false }]), { canSave: false, dropSetIds: ['a'] });
  assert.deepEqual(finishPlan([]), { canSave: false, dropSetIds: [] });
});

test('ký hiệu set: khởi động K, giảm tạ G, thất bại T; số thứ tự không tính set khởi động', () => {
  assert.deepEqual(setMarks(['warmup', 'normal', 'drop', 'normal', 'failure']), ['K', '1', 'G', '3', 'T']);
});
