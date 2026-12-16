/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { backupFileName, makeBackup, parseBackup, type Tables } from './backup.ts';

const exportedAt = new Date(2026, 11, 12, 20, 15).getTime();
const row = (id: string, extra: object = {}) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ...extra });
const tables: Tables = {
  exercises: [row('e1', { name: 'Squat', secondaryMuscles: ['glutes'], isHidden: false })],
  routines: [row('r1', { name: 'Chân' }), row('r2', { name: 'Cũ', deletedAt: 5 })],
  routineExercises: [row('re1', { routineId: 'r1', exerciseId: 'e1' })],
  workouts: [
    row('w1', { status: 'done' }),
    row('w2', { status: 'done' }),
    row('w3', { status: 'done', deletedAt: 9 }),
    row('w4', { status: 'active' }),
  ],
  workoutExercises: [row('we1', { workoutId: 'w1', exerciseId: 'e1' })],
  sets: [row('s1', { workoutExerciseId: 'we1', weightKg: 102.5, completed: true })],
  settings: [row('st1', { key: 'barKg', value: '15' })],
};

test('file không phải JSON thì không hợp lệ', () => {
  assert.deepEqual(parseBackup('không phải json', 2), { error: 'invalid' });
});

test('JSON không phải bản sao của Lite thì không hợp lệ', () => {
  const good = makeBackup(tables, 2, exportedAt);
  const { sets: _, ...missingSets } = tables;
  for (const bad of [
    null,
    [],
    { ...good, app: 'hevy' },
    { ...good, format: 2 },
    { ...good, exportedAt: 'hôm qua' },
    { ...good, tables: missingSets },
    { ...good, tables: { ...tables, sets: {} } },
    { ...good, tables: { ...tables, sets: [null] } },
  ]) {
    assert.deepEqual(parseBackup(JSON.stringify(bad), 2), { error: 'invalid' }, JSON.stringify(bad)?.slice(0, 60));
  }
});

test('file từ bản app mới hơn thì phải cập nhật app, từ bản cũ hơn thì nhận', () => {
  assert.deepEqual(parseBackup(JSON.stringify(makeBackup(tables, 3, exportedAt)), 2), { error: 'newer' });
  assert.ok('backup' in parseBackup(JSON.stringify(makeBackup(tables, 1, exportedAt)), 2));
});

test('bản app vừa xuất thì đọc lại được nguyên dữ liệu, kèm tóm tắt cho hộp xác nhận', () => {
  const result = parseBackup(JSON.stringify(makeBackup(tables, 2, exportedAt)), 2);
  assert.ok('backup' in result);
  assert.deepEqual(result.backup.tables, tables);
  // Không tính buổi đã xóa, buổi đang tập dở và routine đã xóa.
  assert.deepEqual(result.summary, { exportedAt, workouts: 2, routines: 1 });
});

test('tên file xuất theo giờ trên máy', () => {
  assert.equal(backupFileName(new Date(2026, 11, 16, 9, 5).getTime()), 'lite-2026-12-16-0905.json');
});
