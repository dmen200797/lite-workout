/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { filterExercises } from './library.ts';

const ex = (name: string, equipment: string, primaryMuscle: string, isHidden = false) => ({ name, equipment, primaryMuscle, isHidden }) as const;
const bench = ex('Bench Press', 'barbell', 'chest');
const dbBench = ex('Bench Press', 'dumbbell', 'chest');
const curl = ex('Biceps Curl', 'dumbbell', 'biceps');
const fly = ex('Chest Fly', 'machine', 'chest', true);
const all = [bench, dbBench, curl, fly];
const any = { query: '', muscle: null, equipment: null };

test('tìm tên không phân biệt hoa thường, khớp một phần', () => {
  assert.deepEqual(filterExercises(all, { ...any, query: 'bench' }).visible, [bench, dbBench]);
  assert.deepEqual(filterExercises(all, { ...any, query: ' CURL ' }).visible, [curl]);
});

test('lọc theo nhóm cơ chính và dụng cụ, mỗi bộ lọc một giá trị', () => {
  assert.deepEqual(filterExercises(all, { ...any, muscle: 'chest' }).visible, [bench, dbBench]);
  assert.deepEqual(filterExercises(all, { ...any, muscle: 'chest', equipment: 'dumbbell' }).visible, [dbBench]);
});

test('bài đã ẩn tách riêng vào mục Đã ẩn, vẫn theo tìm kiếm và bộ lọc', () => {
  assert.deepEqual(filterExercises(all, any).hidden, [fly]);
  assert.deepEqual(filterExercises(all, { ...any, query: 'bench' }).hidden, []);
});
