import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { equipment, exerciseTypes, muscles } from './catalog.ts';
import { builtinExercises } from './exercises.ts';
import { mapEquipment, mapExercise, type Source } from './freeExercise.ts';
import { bodyweightOverrides, durationOverrides, mergedBuiltins } from './freeExerciseMerge.ts';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const source: Source[] = (read('../../data/free-exercise-db/exercises.json') as Source[]).filter((e) => e.category !== 'stretching');
const ids: Record<string, string> = read('./freeExerciseIds.json');
const byId = new Map(source.map((e) => [e.id, e]));
const byName = (name: string) => source.find((e) => e.name === name)!;
const merged = new Set(Object.values(mergedBuiltins));

test('mọi bài quy đổi ra giá trị hợp lệ', () => {
  for (const e of source) {
    const x = mapExercise(e);
    assert.ok(x.equipment in equipment, `${e.id}: dụng cụ ${x.equipment}`);
    assert.ok(x.type in exerciseTypes, `${e.id}: loại bài ${x.type}`);
    for (const m of [x.primaryMuscle, ...x.secondaryMuscles]) assert.ok(m in muscles, `${e.id}: nhóm cơ ${m}`);
    assert.ok(!x.secondaryMuscles.includes(x.primaryMuscle), `${e.id}: cơ chính lặp ở cơ phụ`);
    assert.equal(new Set(x.secondaryMuscles).size, x.secondaryMuscles.length, `${e.id}: cơ phụ trùng`);
    assert.ok(x.weightCount === 1 || x.equipment === 'dumbbell' || x.equipment === 'kettlebell', `${e.id}: số quả`);
  }
});

test('bảng ghép trỏ đúng bài có sẵn và bài nguồn, một-một', () => {
  const builtinIds = new Set(builtinExercises.map((b) => b[0]));
  for (const [builtin, src] of Object.entries(mergedBuiltins)) {
    assert.ok(builtinIds.has(builtin), `${builtin} không phải bài có sẵn`);
    assert.ok(byId.has(src), `${src} không có trong nguồn hoặc là bài giãn cơ`);
  }
  assert.equal(merged.size, Object.keys(mergedBuiltins).length, 'một bài nguồn ghép hai lần');
});

test('mỗi bài nhập có một UUID cố định, bài đã ghép thì không', () => {
  const expected = source.filter((e) => !merged.has(e.id)).map((e) => e.id).sort();
  assert.deepEqual(Object.keys(ids).sort(), expected);
  const uuids = Object.values(ids);
  for (const u of uuids) assert.match(u, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  const builtinIds = builtinExercises.map((b) => b[0]);
  assert.equal(new Set([...uuids, ...builtinIds]).size, uuids.length + builtinIds.length, 'trùng id');
});

test('danh sách sửa tay chỉ chứa bài nhập', () => {
  for (const id of [...durationOverrides, ...bodyweightOverrides]) {
    assert.ok(byId.has(id), `${id} không có trong nguồn`);
    assert.ok(!merged.has(id), `${id} đã ghép`);
  }
});

test('quy tắc quy đổi theo đặc tả', () => {
  assert.equal(mapEquipment(byName('Smith Machine Bench Press')), 'smith');
  assert.equal(mapEquipment(byName('Trap Bar Deadlift')), 'trapBar');
  assert.equal(mapEquipment(byName('Close-Grip EZ Bar Curl')), 'ezBar');
  assert.equal(mapEquipment(byName('Front Plate Raise')), 'plate');
  assert.equal(mapEquipment(byName('Medicine Ball Chest Pass')), 'other');
  assert.equal(mapExercise(byName('Dumbbell Bench Press')).weightCount, 2);
  assert.equal(mapExercise(byName('One-Arm Dumbbell Row')).weightCount, 1);
  assert.equal(mapExercise(byName('Dumbbell Alternate Bicep Curl')).weightCount, 1);
  assert.equal(mapExercise(byName('Double Kettlebell Jerk')).weightCount, 2);
  assert.equal(mapExercise(byName('Goblet Squat')).weightCount, 1);
  const neck = mapExercise(byName('Isometric Neck Exercise - Sides'));
  assert.equal(neck.primaryMuscle, 'traps');
  assert.equal(neck.type, 'duration');
  assert.equal(mapExercise(byName('Pullups')).type, 'bodyweight');
  assert.equal(mapExercise(byName('Ring Dips')).type, 'bodyweight');
  assert.equal(mapExercise(byName('Front Box Jump')).type, 'bodyweight');
  assert.equal(mapExercise(byName('Weighted Pull Ups')).type, 'weightReps');
  const run = mapExercise(byName('Jogging, Treadmill'));
  assert.equal(run.type, 'cardio');
  assert.equal(run.primaryMuscle, 'cardio');
  const pulldown = mapExercise(byName('Wide-Grip Lat Pulldown'));
  assert.equal(pulldown.primaryMuscle, 'back');
  assert.ok(!pulldown.secondaryMuscles.includes('back'), 'lats và middle back gộp làm một');
});
