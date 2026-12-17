import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

type Source = { id: string; category: string; instructions: string[] };

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const source: Source[] = read('../../data/free-exercise-db/exercises.json');
const vi: Record<string, string[]> = read('./freeExerciseVi.json');
const byId = new Map(source.map((e) => [e.id, e]));

test('mọi khóa có trong nguồn và không phải bài giãn cơ', () => {
  for (const id of Object.keys(vi)) {
    const e = byId.get(id);
    assert.ok(e, `${id} không có trong nguồn`);
    assert.notEqual(e.category, 'stretching', `${id} là bài giãn cơ`);
  }
});

test('mọi bài không phải giãn cơ đều có bản dịch', () => {
  for (const e of source) if (e.category !== 'stretching') assert.ok(e.id in vi, `${e.id} thiếu bản dịch`);
});

test('số bước bằng nguồn, bước có chữ thì bản dịch có chữ', () => {
  for (const [id, steps] of Object.entries(vi)) {
    const src = byId.get(id)!.instructions;
    assert.equal(steps.length, src.length, `${id} lệch số bước`);
    src.forEach((s, i) => {
      if (s.trim()) assert.ok(steps[i].trim(), `${id} bước ${i + 1} trống`);
    });
  }
});
