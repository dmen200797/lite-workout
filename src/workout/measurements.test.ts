/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dateKey, dateLabel, entrySummary, linePoints, type MeasureEntry, measureChart, parseMeasure, photoSync, resizeTo } from './measurements.ts';

const empty = { weightKg: null, bodyFat: null, waist: null, chest: null, arm: null, thigh: null, hip: null, neck: null };
const entry = (id: string, date: string, createdAt: number, v: Partial<MeasureEntry>): MeasureEntry => ({ ...empty, id, date, createdAt, ...v });

test('đọc ô nhập: trống, dấu phẩy, làm tròn, giới hạn', () => {
  assert.equal(parseMeasure('', 'weightKg'), null);
  assert.equal(parseMeasure('  ', 'waist'), null);
  assert.equal(parseMeasure('72,5', 'weightKg'), 72.5);
  assert.equal(parseMeasure('72.46', 'weightKg'), 72.5);
  assert.equal(parseMeasure('80.', 'waist'), 80);
  assert.equal(parseMeasure('0', 'weightKg'), 'invalid');
  assert.equal(parseMeasure('-3', 'weightKg'), 'invalid');
  assert.equal(parseMeasure('1000', 'chest'), 'invalid');
  assert.equal(parseMeasure('100', 'bodyFat'), 'invalid');
  assert.equal(parseMeasure('15,5', 'bodyFat'), 15.5);
  assert.equal(parseMeasure('7a', 'neck'), 'invalid');
});

test('ngày theo giờ máy', () => {
  assert.equal(dateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(dateLabel('2026-01-05'), '5/1/2026');
});

test('tóm tắt một lần ghi', () => {
  assert.equal(entrySummary({ ...empty, weightKg: 72.5, bodyFat: 15, arm: 36 }), 'Cân nặng 72,5 kg, % mỡ 15%, Bắp tay 36 cm');
  assert.equal(entrySummary(empty), '');
});

test('biểu đồ: xếp theo ngày rồi giờ tạo, bỏ lần không có số, lọc khoảng', () => {
  const now = new Date(2026, 11, 20).getTime();
  const list = [
    entry('c', '2026-12-10', 3, { weightKg: 71 }),
    entry('a', '2026-12-01', 1, { weightKg: 72 }),
    entry('b', '2026-12-10', 2, { waist: 80 }),
    entry('d', '2026-12-10', 4, { weightKg: 70.6 }),
    entry('old', '2026-01-01', 0, { weightKg: 80 }),
  ];
  const c = measureChart(list, 'weightKg', '3m', now);
  assert.deepEqual(c.points.map((p) => p.id), ['a', 'c', 'd']);
  assert.equal(c.delta, -0.4);
  assert.equal(measureChart(list, 'weightKg', 'all', now).points[0].id, 'old');
  assert.equal(measureChart(list, 'waist', '3m', now).delta, null);
});

test('toạ độ đường biểu đồ', () => {
  assert.deepEqual(linePoints([70, 72, 71], 100, 50, 0), [
    { x: 0, y: 50 },
    { x: 50, y: 0 },
    { x: 100, y: 25 },
  ]);
  assert.deepEqual(linePoints([70], 100, 50), [{ x: 50, y: 25 }]);
  assert.deepEqual(linePoints([70, 70], 100, 50, 0), [
    { x: 0, y: 25 },
    { x: 100, y: 25 },
  ]);
});

test('đồng bộ ảnh: tải lên ảnh có trên máy, xóa trên Drive ảnh không còn dòng', () => {
  const live = [
    { fileName: 'a.jpg', onDevice: true },
    { fileName: 'b.jpg', onDevice: true },
    { fileName: 'c.jpg', onDevice: false },
  ];
  const drive = [
    { id: '1', name: 'b.jpg' },
    { id: '2', name: 'c.jpg' },
    { id: '3', name: 'x.jpg' },
  ];
  assert.deepEqual(photoSync(live, drive), { upload: ['a.jpg'], remove: ['3'] });
});

test('nén ảnh về cạnh dài 1080', () => {
  assert.deepEqual(resizeTo(4000, 3000), { width: 1080 });
  assert.deepEqual(resizeTo(3000, 4000), { height: 1080 });
  assert.equal(resizeTo(1080, 720), null);
});
