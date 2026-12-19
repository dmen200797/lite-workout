/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { autoBackupDue, backupFileName, backupsToDelete, formatBackupAt, makeBackup, parseBackup, type Tables } from './backup.ts';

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
  measurements: [row('m1', { date: '2026-12-01', weightKg: 72.5 })],
  progressPhotos: [row('p1', { measurementId: 'm1', angle: 'front', fileName: 'p1.jpg' })],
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

test('bản sao từ app chưa có bảng chỉ số cơ thể thì coi hai bảng mới là rỗng', () => {
  const { measurements: _m, progressPhotos: _p, ...old } = tables;
  const result = parseBackup(JSON.stringify({ ...makeBackup(tables, 4, exportedAt), tables: old }), 5);
  assert.ok('backup' in result);
  assert.deepEqual(result.backup.tables.measurements, []);
  assert.deepEqual(result.backup.tables.progressPhotos, []);
  // Bản từ app đã có hai bảng mà thiếu thì là file hỏng.
  assert.deepEqual(parseBackup(JSON.stringify({ ...makeBackup(tables, 5, exportedAt), tables: old }), 5), { error: 'invalid' });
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

test('khóa cài đặt về sao lưu Drive thuộc về máy: không ra file, không đọc từ file', () => {
  const withDevice = { ...tables, settings: [...tables.settings, row('st2', { key: 'driveBackupAt', value: '1' }), row('st3', { key: 'googleEmail', value: 'a@b.c' })] };
  assert.deepEqual(makeBackup(withDevice, 2, exportedAt).tables.settings, tables.settings);
  const foreign = JSON.stringify({ ...makeBackup(tables, 2, exportedAt), tables: withDevice });
  const result = parseBackup(foreign, 2);
  assert.ok('backup' in result);
  assert.deepEqual(result.backup.tables.settings, tables.settings);
});

const DAY = 24 * 3600 * 1000;
const base = { reason: 'daily' as const, signedIn: true, doneWorkouts: 3, changed: true, lastAt: 0, now: 2 * DAY };

test('tự sao lưu hằng ngày: chỉ khi đã đăng nhập, có buổi tập, có thay đổi và bản gần nhất cũ hơn 24 giờ', () => {
  assert.equal(autoBackupDue(base), true);
  assert.equal(autoBackupDue({ ...base, lastAt: null }), true);
  assert.equal(autoBackupDue({ ...base, signedIn: false }), false);
  assert.equal(autoBackupDue({ ...base, doneWorkouts: 0 }), false); // máy mới chưa khôi phục: không đè bản tốt bằng dữ liệu trống
  assert.equal(autoBackupDue({ ...base, changed: false }), false);
  assert.equal(autoBackupDue({ ...base, lastAt: base.now - DAY + 1 }), false);
});

test('tự sao lưu sau buổi tập không chờ đủ 24 giờ', () => {
  assert.equal(autoBackupDue({ ...base, reason: 'workout', lastAt: base.now - 1000 }), true);
  assert.equal(autoBackupDue({ ...base, reason: 'workout', changed: false }), false);
});

test('giữ 10 bản mới nhất, xóa phần còn lại', () => {
  const files = Array.from({ length: 12 }, (_, i) => ({ id: `f${i}`, createdTime: new Date(2026, 11, 1 + i).toISOString() }));
  assert.deepEqual(backupsToDelete(files, 10).sort(), ['f0', 'f1']);
  assert.deepEqual(backupsToDelete(files.slice(0, 3), 10), []);
});

test('thời điểm sao lưu hiển thị giờ trước ngày', () => {
  assert.equal(formatBackupAt(new Date(2026, 11, 6, 9, 5).getTime()), '09:05 6/12');
});
