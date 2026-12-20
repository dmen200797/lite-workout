/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dayCounts, trainedDays } from './history.ts';

// Giờ máy: tháng 12/2026 (tháng tính từ 0 như Date).
const at = (month: number, day: number, hour: number, minute = 0) => new Date(2026, month, day, hour, minute).getTime();

test('lịch tháng đánh dấu ngày có tập, nhiều buổi cùng ngày tính một ngày', () => {
  assert.deepEqual([...trainedDays([at(11, 10, 18), at(11, 10, 20), at(11, 13, 7)], 2026, 11)].sort((a, b) => a - b), [10, 13]);
});

test('buổi tập qua nửa đêm đánh dấu ngày bắt đầu', () => {
  assert.deepEqual([...trainedDays([at(11, 14, 23, 30)], 2026, 11)], [14]);
});

test('buổi ở tháng khác không hiện, kể cả sát ranh giới tháng', () => {
  assert.deepEqual([...trainedDays([at(10, 30, 23, 59), at(11, 1, 0, 0), at(11, 31, 23, 59), at(12, 1, 0, 0)], 2026, 11)].sort((a, b) => a - b), [1, 31]);
});

test('widget tuần đếm số buổi theo ngày giờ máy, buổi gần nửa đêm tính vào ngày bắt đầu', () => {
  assert.deepEqual(dayCounts([at(11, 7, 18), at(11, 7, 23, 50), at(0, 2, 6)]), { '2026-12-07': 2, '2026-01-02': 1 });
});
