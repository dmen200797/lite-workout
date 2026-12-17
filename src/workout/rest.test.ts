/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { resolveRestSeconds, restJustEnded, restRemaining, shiftRest, startRest } from './rest.ts';

test('thời gian nghỉ: riêng trong buổi, rồi routine, rồi bài, rồi mặc định', () => {
  assert.equal(resolveRestSeconds([150, 120, 90], 90), 150);
  assert.equal(resolveRestSeconds([null, 120, 60], 90), 120);
  assert.equal(resolveRestSeconds([null, null, 60], 90), 60);
  assert.equal(resolveRestSeconds([null, null, null], 75), 75);
});

test('xong set thì đặt mốc hết giờ, số giây còn lại tính từ mốc', () => {
  const rest = startRest(1_000_000, 90);
  assert.deepEqual(rest, { restEndsAt: 1_090_000, restTotalSec: 90 });
  assert.equal(restRemaining(rest, 1_000_000), 90);
  assert.equal(restRemaining(rest, 1_030_400), 60);
  assert.equal(restRemaining(rest, 1_095_000), 0);
  assert.equal(restRemaining({ restEndsAt: null, restTotalSec: null }, 1_000_000), 0);
});

test('cộng trừ 15 giây dời mốc hết giờ; trừ quá thì tắt đồng hồ', () => {
  const rest = startRest(0, 90);
  assert.deepEqual(shiftRest(rest, 15, 0), { restEndsAt: 105_000, restTotalSec: 105 });
  assert.deepEqual(shiftRest(rest, -15, 0), { restEndsAt: 75_000, restTotalSec: 75 });
  assert.deepEqual(shiftRest(rest, -15, 80_000), { restEndsAt: null, restTotalSec: null });
});

test('chỉ báo hết giờ trên màn khi thấy đúng lúc, không báo lại khi quay về từ nền', () => {
  const rest = startRest(0, 90);
  assert.equal(restJustEnded(1, rest, 90_400), true);
  assert.equal(restJustEnded(1, rest, 89_900), false);
  assert.equal(restJustEnded(0, rest, 90_400), false);
  assert.equal(restJustEnded(30, rest, 300_000), false);
  assert.equal(restJustEnded(1, { restEndsAt: null, restTotalSec: null }, 90_400), false);
});
