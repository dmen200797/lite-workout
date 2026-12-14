import assert from 'node:assert/strict';

import { equipment, exerciseTypes, muscles } from '../src/db/catalog.ts';
import { builtinExercises } from '../src/db/exercises.ts';

assert.ok(builtinExercises.length >= 100 && builtinExercises.length <= 150, 'cần 100-150 bài');
const ids = new Set();
const names = new Set();
for (const [id, name, eq, primary, secondary, type, count] of builtinExercises) {
  const label = `${name} (${eq})`;
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/, label);
  assert.ok(!ids.has(id), `trùng id: ${label}`);
  assert.ok(!names.has(label), `trùng bài: ${label}`);
  ids.add(id);
  names.add(label);
  assert.ok(eq in equipment, `dụng cụ lạ: ${label}`);
  assert.ok(type in exerciseTypes, `loại bài lạ: ${label}`);
  for (const muscle of [primary, ...secondary]) assert.ok(muscle in muscles, `nhóm cơ lạ: ${label}`);
  assert.ok(!secondary.includes(primary), `cơ chính lặp ở cơ phụ: ${label}`);
  assert.ok(count === 1 || (count === 2 && (eq === 'dumbbell' || eq === 'kettlebell')), `số quả sai: ${label}`);
}
console.log(`OK: ${builtinExercises.length} bài`);
